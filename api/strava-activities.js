// Strava activities — retourne les 10 dernières courses de l'utilisateur
// Variables Vercel : STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, FIREBASE_PROJECT_ID, FIREBASE_API_KEY, STRAVA_ENCRYPT_KEY

import { encrypt, decrypt } from "./_crypto.js";
import { withSentry } from "./_sentry.js";

const FS_BASE = () =>
  `https://firestore.googleapis.com/v1/projects/${process.env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

async function verifyToken(idToken) {
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }
  );
  if (!r.ok) return null;
  const d = await r.json();
  return d.users?.[0]?.localId || null;
}

async function fsGet(path, idToken) {
  const r = await fetch(`${FS_BASE()}/${path}`, { headers: { Authorization: "Bearer " + idToken } });
  return r.ok ? r.json() : null;
}

async function fsPatch(path, fields, idToken) {
  const mask = Object.keys(fields).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  await fetch(`${FS_BASE()}/${path}?${mask}`, {
    method:  "PATCH",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + idToken },
    body:    JSON.stringify({ fields }),
  });
}

function fsStr(f) { return f?.stringValue ?? null; }
function fsInt(f) { return f?.integerValue ? parseInt(f.integerValue, 10) : null; }

function msToPace(mps) {
  if (!mps || mps <= 0) return null;
  const s = 1000 / mps;
  return `${Math.floor(s / 60)}'${String(Math.round(s % 60)).padStart(2, "0")}"`;
}

function fetchWithTimeout(url, options, ms = 8000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(id));
}

async function _handler(req, res) {
  const _allowed = ["https://fuelrun.fr", "https://fuelrun.vercel.app"];
  const _origin = req.headers.origin || "";
  if (_allowed.includes(_origin)) res.setHeader("Access-Control-Allow-Origin", _origin);
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();

  const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!idToken) return res.status(401).json({ error: "Non authentifié" });

  const uid = await verifyToken(idToken);
  if (!uid) return res.status(401).json({ error: "Token invalide" });

  const doc = await fsGet(`users/${uid}`, idToken);
  // Format actuel : users/{uid}.strava (server-side, tokens chiffrés)
  // Format legacy : users/{uid}.profile.strava (client-side, tokens en clair) — pour les anciens comptes
  let sf = doc?.fields?.strava?.mapValue?.fields;
  let isLegacy = false;
  if (!sf) {
    sf = doc?.fields?.profile?.mapValue?.fields?.strava?.mapValue?.fields;
    isLegacy = !!sf;
  }
  if (!sf) return res.status(404).json({ error: "Strava non connecté" });

  let accessToken  = decrypt(fsStr(sf.accessToken));
  let refreshToken = decrypt(fsStr(sf.refreshToken));
  let expiresAt    = fsInt(sf.expiresAt) || 0;
  if (!accessToken || !refreshToken) return res.status(404).json({ error: "Tokens Strava manquants — reconnecte Strava" });

  // Rafraîchir le token si expiré
  if (Date.now() / 1000 > expiresAt - 60) {
    try {
      const r = await fetchWithTimeout("https://www.strava.com/oauth/token", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id:     process.env.STRAVA_CLIENT_ID,
          client_secret: process.env.STRAVA_CLIENT_SECRET,
          refresh_token: refreshToken,
          grant_type:    "refresh_token",
        }),
      });
      const refreshed = await r.json();
      if (!refreshed.access_token) {
        // Refresh token invalide/expiré → l'utilisateur doit reconnecter Strava
        console.error("Strava refresh returned no token:", JSON.stringify(refreshed));
        return res.status(401).json({ error: "Connexion Strava expirée — reconnecte Strava dans Profil", needsReconnect: true });
      }
      accessToken  = refreshed.access_token;
      refreshToken = refreshed.refresh_token;
      expiresAt    = refreshed.expires_at;
      await fsPatch(`users/${uid}`, {
        strava: {
          mapValue: {
            fields: {
              accessToken:  { stringValue: encrypt(accessToken) },
              refreshToken: { stringValue: encrypt(refreshToken) },
              expiresAt:    { integerValue: String(expiresAt) },
              athleteId:    sf.athleteId,
              athleteName:  sf.athleteName,
            },
          },
        },
      }, idToken);
      if (isLegacy) console.log("Strava tokens migrated from legacy profile.strava for uid:", uid);
    } catch (e) {
      console.error("Strava token refresh failed:", e.message);
      return res.status(502).json({ error: "Impossible de rafraîchir le token Strava : "+e.message });
    }
  }

  try {
    const r = await fetchWithTimeout(
      "https://www.strava.com/api/v3/athlete/activities?per_page=10&page=1",
      { headers: { Authorization: "Bearer " + accessToken } }
    );
    if (!r.ok) {
      let body = "";
      let bodyParsed = null;
      try { bodyParsed = await r.json(); body = JSON.stringify(bodyParsed); } catch {}
      console.error("Strava API error", r.status, body);
      // 401 = token invalide → demander reconnexion
      if (r.status === 401) return res.status(401).json({ error: "Token Strava invalide — reconnecte Strava dans Profil", needsReconnect: true });
      // 403 + Application Inactive → l'app Strava elle-même n'est pas active (owner non-abonné).
      // Message explicite pour que les users comprennent qu'il faut un compte Strava Premium.
      const inactive = bodyParsed?.errors?.some(e => e.resource === "Application" && e.code === "Inactive");
      if (r.status === 403 && inactive) {
        return res.status(403).json({ error: "Strava nécessite un abonnement Strava Premium pour fonctionner." });
      }
      return res.status(r.status).json({ error: "Erreur API Strava ("+r.status+")" });
    }
    const activities = await r.json();

    const runs = activities
      .filter(a => a.type === "Run" || a.sport_type === "Run")
      .map(a => ({
        id:        a.id,
        name:      a.name,
        date:      a.start_date_local.slice(0, 10),
        km:        +(a.distance / 1000).toFixed(2),
        duration:  Math.round(a.moving_time / 60),
        pace:      msToPace(a.average_speed),
        elevation: Math.round(a.total_elevation_gain),
      }));

    res.status(200).json({ runs, athleteName: fsStr(sf.athleteName) });
  } catch (e) {
    if (e.name === "AbortError") return res.status(504).json({ error: "Strava ne répond pas" });
    return res.status(502).json({ error: "Erreur Strava" });
  }
}


export default withSentry(_handler, { route: "strava-activities" });
