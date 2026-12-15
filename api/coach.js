// Coach IA — proxy multi-fournisseurs avec vérification Firebase + rate-limit serveur
// Priorité : GEMINI_API_KEY > GROQ_API_KEY > MISTRAL_KEY (fallback)
// Variables : GEMINI_API_KEY, FIREBASE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT

import { getAdminToken } from "./_firestore.js";
import { checkRateLimit } from "./_ratelimit.js";
import { withSentry } from "./_sentry.js";

const LIMITS = { gratuit: 7, essential: 30 }; // pro = illimité

function fsBase() {
  return `https://firestore.googleapis.com/v1/projects/${process.env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

async function verifyToken(idToken) {
  const key = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }
  );
  if (!r.ok) return null;
  const d = await r.json();
  return d.users?.[0]?.localId || null;
}

async function getUserPlan(uid, idToken) {
  try {
    const r = await fetch(`${fsBase()}/users/${uid}`, { headers: { Authorization: "Bearer " + idToken } });
    if (!r.ok) return "gratuit";
    const doc = await r.json();
    return doc?.fields?.profile?.mapValue?.fields?.plan?.stringValue || "gratuit";
  } catch { return "gratuit"; }
}

async function getDailyCount(uid, adminToken) {
  try {
    const r = await fetch(`${fsBase()}/coach_daily/${uid}`, {
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
    });
    if (!r.ok) return { date: "", count: 0 };
    const doc = await r.json();
    return {
      date:  doc.fields?.date?.stringValue  || "",
      count: parseInt(doc.fields?.count?.integerValue || "0", 10),
    };
  } catch { return { date: "", count: 0 }; }
}

async function setDailyCount(uid, date, count, adminToken) {
  try {
    await fetch(`${fsBase()}/coach_daily/${uid}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
      body: JSON.stringify({
        fields: {
          date:  { stringValue: date },
          count: { integerValue: String(count) },
        },
      }),
    });
  } catch {}
}

async function _handler(req, res) {
  const _allowed = ["https://fuelrun.fr", "https://fuelrun.vercel.app"];
  const _origin = req.headers.origin || "";
  if (_allowed.includes(_origin)) res.setHeader("Access-Control-Allow-Origin", _origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  // Rate-limit IP : 30 requêtes/minute (en plus du rate-limit par UID/plan plus bas)
  if (!checkRateLimit(req, res, { key: "coach", windowMs: 60_000, max: 30 })) return;

  const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!idToken) return res.status(401).json({ error: "Non authentifié" });
  const uid = await verifyToken(idToken);
  if (!uid) return res.status(401).json({ error: "Token invalide" });

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const mistralKey = process.env.MISTRAL_KEY || process.env.VITE_MISTRAL_KEY;
  const provider = geminiKey ? "gemini" : groqKey ? "groq" : "mistral";
  const apiKey = geminiKey || groqKey || mistralKey;
  if (!apiKey) return res.status(500).json({ error: "Service indisponible" });

  // ── Rate-limit côté serveur ─────────────────────────────────────────────────
  const userPlan = await getUserPlan(uid, idToken);
  const maxMsg = userPlan === "pro" ? Infinity : (LIMITS[userPlan] ?? LIMITS.gratuit);

  if (maxMsg !== Infinity) {
    const today = new Date().toISOString().slice(0, 10);
    const adminToken = await getAdminToken();
    if (adminToken) {
      const daily = await getDailyCount(uid, adminToken);
      const count = daily.date === today ? daily.count : 0;
      if (count >= maxMsg) {
        return res.status(429).json({ error: "Limite journalière atteinte", limit: maxMsg });
      }
      // Incrémenter en background (non bloquant)
      setDailyCount(uid, today, count + 1, adminToken);
    }
  }

  const { messages, system } = req.body || {};
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages requis" });
  }
  // Limiter la taille des messages pour éviter les abus
  if (messages.length > 50) return res.status(400).json({ error: "Trop de messages" });
  // Limite par message (8 KB) pour éviter l'injection de prompts massifs / DoS
  for (const m of messages) {
    if (typeof m?.content !== "string") return res.status(400).json({ error: "Message invalide" });
    if (m.content.length > 8000) return res.status(400).json({ error: "Message trop long" });
  }
  if (system && (typeof system !== "string" || system.length > 20000)) {
    return res.status(400).json({ error: "System prompt invalide" });
  }

  const models = {
    gemini:  "gemini-flash-lite-latest",
    groq:    "llama-3.3-70b-versatile",
    mistral: "mistral-small-latest",
  };
  const urls = {
    gemini:  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    groq:    "https://api.groq.com/openai/v1/chat/completions",
    mistral: "https://api.mistral.ai/v1/chat/completions",
  };

  const payload = {
    model: models[provider],
    messages: system ? [{ role: "system", content: system }, ...messages] : messages,
    max_tokens: 400,
  };

  const apiUrl = urls[provider];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const upstream = await fetch(apiUrl, {
      method:  "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body:    JSON.stringify(payload),
      signal:  controller.signal,
    });
    clearTimeout(timeout);
    const data = await upstream.json();
    if (!upstream.ok) {
      console.error(provider + " error:", upstream.status, data?.error?.message);
      return res.status(503).json({ error: "Service indisponible, réessaie dans un instant." });
    }
    return res.status(200).json(data);
  } catch (err) {
    clearTimeout(timeout);
    if (err.name === "AbortError") return res.status(504).json({ error: "Délai dépassé, réessaie." });
    return res.status(502).json({ error: "Service indisponible." });
  }
}


export default withSentry(_handler, { route: "coach" });
