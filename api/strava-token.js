// Strava OAuth code exchange — tokens chiffrés stockés server-side dans Firestore.
// Le client ne reçoit JAMAIS les tokens Strava — seulement l'info publique de l'athlète.
// Variables Vercel : STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_ENCRYPT_KEY,
//                    FIREBASE_PROJECT_ID, FIREBASE_API_KEY, FIREBASE_SERVICE_ACCOUNT

import { encrypt } from "./_crypto.js";
import { getAdminToken } from "./_firestore.js";
import { checkRateLimit } from "./_ratelimit.js";
import { withSentry } from "./_sentry.js";

async function verifyToken(idToken) {
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }
  );
  if (!r.ok) return null;
  const d = await r.json();
  return d.users?.[0]?.localId || null;
}

async function _handler(req, res) {
  const allowed = ["https://fuelrun.fr", "https://fuelrun.vercel.app"];
  const origin = req.headers.origin || "";
  if (allowed.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end("Method Not Allowed");
  }

  if (!checkRateLimit(req, res, { key: "strava-token", windowMs: 60_000, max: 10 })) return;

  // Auth Firebase obligatoire
  const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!idToken) return res.status(401).json({ error: "Non authentifié" });
  const uid = await verifyToken(idToken);
  if (!uid) return res.status(401).json({ error: "Token invalide" });

  const clientId     = (process.env.STRAVA_CLIENT_ID     || "").trim();
  const clientSecret = (process.env.STRAVA_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return res.status(500).json({ error: "Strava non configuré" });
  }

  const { code, action } = req.body || {};

  // ── Déconnexion : efface les tokens dans Firestore ───────────────────────────
  if (action === "disconnect") {
    const adminToken = await getAdminToken();
    if (!adminToken) return res.status(500).json({ error: "Service indisponible" });
    const projectId = process.env.FIREBASE_PROJECT_ID;
    // PATCH avec strava: null
    await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=strava`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
        body: JSON.stringify({ fields: { strava: { nullValue: null } } }),
      }
    );
    return res.status(200).json({ disconnected: true });
  }

  // ── Échange du code Strava ──────────────────────────────────────────────────
  if (!code) return res.status(400).json({ error: "code requis" });

  try {
    const params = new URLSearchParams({
      client_id:     clientId,
      client_secret: clientSecret,
      grant_type:    "authorization_code",
      code,
    });
    const stravaRes = await fetch("https://www.strava.com/oauth/token", {
      method:  "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body:    params.toString(),
    });
    const data = await stravaRes.json();
    if (!stravaRes.ok || !data.access_token) {
      return res.status(400).json({ error: data.message || "Échange Strava échoué" });
    }

    // Stocker tokens CHIFFRÉS dans Firestore via service account
    const adminToken = await getAdminToken();
    if (!adminToken) return res.status(500).json({ error: "Service indisponible" });
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const athleteFirst = data.athlete?.firstname || "";
    const athleteLast  = data.athlete?.lastname  || "";
    const athleteName  = [athleteFirst, athleteLast].filter(Boolean).join(" ");
    const stravaFields = {
      accessToken:   { stringValue: encrypt(data.access_token) },
      refreshToken:  { stringValue: encrypt(data.refresh_token) },
      expiresAt:     { integerValue: String(data.expires_at) },
      athleteId:     { integerValue: String(data.athlete?.id || 0) },
      athleteName:   { stringValue: athleteName },
      athleteAvatar: { stringValue: data.athlete?.profile_medium || "" },
    };
    await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=strava`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
        body: JSON.stringify({ fields: { strava: { mapValue: { fields: stravaFields } } } }),
      }
    );

    // Retourner UNIQUEMENT l'info publique au client (pas de tokens)
    return res.status(200).json({
      connected: true,
      athlete: {
        id:     data.athlete?.id || null,
        name:   athleteName,
        avatar: data.athlete?.profile_medium || null,
      },
    });
  } catch (err) {
    console.error("strava-token error:", err.message);
    return res.status(500).json({ error: "Erreur Strava" });
  }
}


export default withSentry(_handler, { route: "strava-token" });
