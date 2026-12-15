// Envoie une notification push à un utilisateur (ou tous)
// Variables d'environnement configurées dans Vercel :
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, FIREBASE_PROJECT_ID, FIREBASE_API_KEY

import webpush from "web-push";
import { getAdminToken } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

// Init VAPID lazy : si les env vars sont absentes, on ne crash pas au module-load
// (sinon le check d'auth ne tournait jamais et on renvoyait 500 au lieu de 401).
let vapidReady = false;
function ensureVapid() {
  if (vapidReady) return true;
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return false;
  try {
    webpush.setVapidDetails("mailto:contact@fuelrun.fr", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    vapidReady = true;
    return true;
  } catch { return false; }
}

async function getSubscriptions(uid) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  // Service account requis : les règles Firestore strictes bloquent les lectures
  // non-authentifiées sur push_subscriptions.
  const adminToken = await getAdminToken();
  if (!adminToken) return [];
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const headers = { Authorization: "Bearer " + adminToken };

  if (uid) {
    const r = await fetch(`${base}/push_subscriptions/${uid}`, { headers });
    if (!r.ok) return [];
    const doc = await r.json();
    if (!doc.fields) return [];
    return [JSON.parse(doc.fields.subscription.stringValue)];
  }

  const r = await fetch(`${base}/push_subscriptions?pageSize=300`, { headers });
  if (!r.ok) return [];
  const data = await r.json();
  if (!data.documents) return [];
  return data.documents
    .filter(d => d.fields?.subscription)
    .map(d => JSON.parse(d.fields.subscription.stringValue));
}

async function _handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  // Auth obligatoire : seuls les crons internes (CRON_SECRET) peuvent envoyer des push.
  // Empêche le spam/phishing par envoi de push arbitraires.
  if (req.headers.authorization !== "Bearer " + process.env.CRON_SECRET) {
    return res.status(401).json({ error: "Non autorisé" });
  }

  if (!ensureVapid()) return res.status(500).json({ error: "VAPID non configuré" });

  const { uid, title, body, url } = req.body || {};
  const payload = JSON.stringify({
    title: title || "FuelRun",
    body:  body  || "Consulte ton plan du jour !",
    url:   url   || "/"
  });

  try {
    const subs = await getSubscriptions(uid);
    const results = await Promise.allSettled(
      subs.map(sub => webpush.sendNotification(sub, payload))
    );
    const sent   = results.filter(r => r.status === "fulfilled").length;
    const failed = results.filter(r => r.status === "rejected").length;
    res.status(200).json({ sent, failed, total: subs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}


export default withSentry(_handler, { route: "send-push" });
