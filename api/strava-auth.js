// Strava OAuth — endpoint multi-rôle :
//  - POST + Firebase token → génère un state HMAC-signé pour le client (pré-redirect)
//  - GET ?code=...&state=... → callback OAuth (server-side, résout le bug iOS PWA)
//
// Flow complet :
//  1. Client POST /api/strava-auth avec token Firebase → reçoit { state }
//  2. Client redirige vers Strava avec redirect_uri=/api/strava-auth & state=signature
//  3. Strava redirige vers GET /api/strava-auth?code=...&state=...
//  4. On vérifie le state, échange le code, chiffre les tokens, stocke dans Firestore
//  5. On redirige vers fuelrun.fr/?strava=connected → la PWA détecte et reload

import crypto from "crypto";
import { encrypt } from "./_crypto.js";
import { getAdminToken } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

const APP_URL = "https://fuelrun.fr";
// Page de retour après callback : /suivi (où l'utilisateur attend de voir ses imports)
const RETURN_PATH = "/suivi";

async function verifyToken(idToken) {
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }
  );
  if (!r.ok) return null;
  const d = await r.json();
  return d.users?.[0]?.localId || null;
}

function verifyState(state) {
  if (!state) return null;
  try {
    const parts = state.split(".");
    if (parts.length !== 3) return null;
    const [uid, ts, sig] = parts;
    const tsNum = parseInt(ts, 10);
    if (!uid || !tsNum) return null;
    if (Math.abs(Date.now() - tsNum) > 10 * 60 * 1000) return null;
    const secret = process.env.CRON_SECRET || "";
    if (!secret) return null;
    const expected = crypto.createHmac("sha256", secret).update(uid + "." + ts).digest("hex");
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    return uid;
  } catch { return null; }
}

async function _handler(req, res) {
  // ── Mode POST : génération du state pour le client ──────────────────────────
  if (req.method === "POST") {
    const allowed = ["https://fuelrun.fr", "https://fuelrun.vercel.app"];
    const origin = req.headers.origin || "";
    if (allowed.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

    const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!idToken) return res.status(401).json({ error: "Non authentifié" });
    const uid = await verifyToken(idToken);
    if (!uid) return res.status(401).json({ error: "Token invalide" });

    const secret = process.env.CRON_SECRET || "";
    if (!secret) return res.status(500).json({ error: "Secret non configuré" });

    const ts = String(Date.now());
    const sig = crypto.createHmac("sha256", secret).update(uid + "." + ts).digest("hex");
    return res.status(200).json({ state: uid + "." + ts + "." + sig });
  }

  if (req.method === "OPTIONS") return res.status(200).end();

  // ── Mode GET : callback OAuth depuis Strava ─────────────────────────────────
  const { code, state, error } = req.query || {};
  if (error) return res.redirect(`${APP_URL}${RETURN_PATH}?strava=${encodeURIComponent(error)}`);
  if (!code || !state) return res.redirect(`${APP_URL}${RETURN_PATH}?strava=missing_params`);

  const uid = verifyState(state);
  if (!uid) return res.redirect(`${APP_URL}${RETURN_PATH}?strava=invalid_state`);

  const clientId     = (process.env.STRAVA_CLIENT_ID     || "").trim();
  const clientSecret = (process.env.STRAVA_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return res.redirect(`${APP_URL}${RETURN_PATH}?strava=config_error`);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const tokenRes = await fetch("https://www.strava.com/oauth/token", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id:     clientId,
        client_secret: clientSecret,
        code,
        grant_type:    "authorization_code",
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.access_token) {
      console.error("Strava token exchange failed:", data);
      return res.redirect(`${APP_URL}/?strava=exchange_failed`);
    }

    const adminToken = await getAdminToken();
    if (!adminToken) return res.redirect(`${APP_URL}/?strava=admin_error`);
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const athleteName = [data.athlete?.firstname, data.athlete?.lastname].filter(Boolean).join(" ");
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

    return res.redirect(`${APP_URL}${RETURN_PATH}?strava=connected`);
  } catch (e) {
    clearTimeout(timeout);
    console.error("strava-auth error:", e.message);
    return res.redirect(`${APP_URL}${RETURN_PATH}?strava=error`);
  }
}


export default withSentry(_handler, { route: "strava-auth" });
