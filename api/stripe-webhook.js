// Stripe Webhook — met à jour le plan dans Firestore après paiement
// Variables d'environnement : STRIPE_WEBHOOK_SECRET, FIREBASE_PROJECT_ID, FIREBASE_API_KEY

import crypto from "crypto";
import { sendEmail, templates } from "./_email.js";
import { getUserByUid, getAdminToken } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

function verifyStripeSignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const parts = Object.fromEntries(signature.split(",").map(p => p.split("=")));
  if (!parts.t || !parts.v1) return false;
  // Anti-replay : reject signatures plus vieilles que 5 minutes
  const ts = parseInt(parts.t, 10);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const payload = parts.t + "." + rawBody;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  // Comparaison timing-safe pour éviter les attaques par mesure de temps
  try {
    const a = Buffer.from(expected, "hex");
    const b = Buffer.from(parts.v1, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}

const PLAN_LEVEL = { gratuit: 0, essential: 1, pro: 2 };

// Ecrit trialEnd (epoch sec) au top-level du doc user, non-bloquant
async function writeTrialEnd(uid, trialEndEpoch, adminToken) {
  if (!trialEndEpoch) return;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=trialEnd`;
  try {
    await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
      body: JSON.stringify({ fields: { trialEnd: { integerValue: String(trialEndEpoch) } } }),
    });
  } catch (e) { console.error("writeTrialEnd", uid, e.message); }
}

async function updatePlan(uid, plan, preventDowngrade = false) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  // Service account requis pour ne PAS dépendre des règles Firestore qui doivent
  // bloquer toute écriture non-authentifiée sur users/{uid}.
  const adminToken = await getAdminToken();
  if (!adminToken) { console.error("FIREBASE_SERVICE_ACCOUNT manquant"); return; }
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}`;
  const getRes = await fetch(base, { headers: { Authorization: "Bearer " + adminToken } });
  if(!getRes.ok){ console.error("Firestore GET failed",getRes.status,await getRes.text()); return; }
  const doc = await getRes.json();
  const existingProfile = doc.fields?.profile?.mapValue?.fields || {};
  if (preventDowngrade) {
    const currentPlan = existingProfile?.plan?.stringValue || "gratuit";
    if ((PLAN_LEVEL[plan] || 0) < (PLAN_LEVEL[currentPlan] || 0)) {
      console.log("Webhook: downgrade ignoré", uid, currentPlan, "→", plan);
      return;
    }
  }
  const updatedFields = Object.assign({}, existingProfile, { plan: { stringValue: plan } });
  const patchUrl = `${base}?updateMask.fieldPaths=profile`;
  const patchRes = await fetch(patchUrl, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
    body: JSON.stringify({
      fields: Object.assign({}, doc.fields||{}, {
        profile: { mapValue: { fields: updatedFields } }
      })
    })
  });
  if(!patchRes.ok) console.error("Firestore PATCH failed",patchRes.status,await patchRes.text());
  else console.log("Plan mis à jour:",uid,"→",plan);
}

export const config = { api: { bodyParser: false } };

async function _handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const rawBody = Buffer.concat(chunks).toString("utf8");

  const sig = req.headers["stripe-signature"];
  if (!process.env.STRIPE_WEBHOOK_SECRET || !verifyStripeSignature(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET)) {
    return res.status(400).json({ error: "Signature invalide" });
  }

  const event = JSON.parse(rawBody);

  // ── Idempotency : ignorer les événements déjà traités ──────────────────────
  const adminToken = await getAdminToken();
  if (!adminToken) { console.error("FIREBASE_SERVICE_ACCOUNT manquant"); return res.status(500).json({ error: "Config manquante" }); }
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const evUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/webhook_events/${event.id}`;
    const evGet = await fetch(evUrl, { headers: { Authorization: "Bearer " + adminToken } });
    if (evGet.ok) {
      const evDoc = await evGet.json();
      if (evDoc.fields?.processed?.booleanValue) {
        console.log("Webhook: event déjà traité", event.id);
        return res.status(200).json({ received: true, duplicate: true });
      }
    }
    fetch(evUrl + `?updateMask.fieldPaths=processed&updateMask.fieldPaths=type&updateMask.fieldPaths=ts`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + adminToken },
      body: JSON.stringify({ fields: {
        processed: { booleanValue: true },
        type:      { stringValue: event.type },
        ts:        { integerValue: String(Date.now()) },
      }}),
    }).catch(() => {});
  } catch (e) { console.error("Idempotency check failed:", e.message); }

  const sub = event.data?.object;
  const uid = sub?.metadata?.uid;
  const plan = sub?.metadata?.plan;

  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
    if (uid && plan) {
      const active = sub.status === "active" || sub.status === "trialing";
      const newPlan = active ? plan : "gratuit";
      // preventDowngrade=true pour les abonnements actifs (évite qu'un vieil event "essential" écrase "pro")
      await updatePlan(uid, newPlan, active);
      // Stocke trialEnd pour les emails de rappel fin d'essai (si trial en cours)
      if (sub.trial_end && sub.status === "trialing") {
        await writeTrialEnd(uid, sub.trial_end, adminToken);
      }
      if (active && event.type === "customer.subscription.created") {
        try {
          const user = await getUserByUid(uid);
          if (user?.email) {
            await sendEmail({
              to: user.email,
              subject: `Ton abonnement FuelRun ${plan} est activé 🎉`,
              html: templates.subscription({ name: user.name, sex: user.sex, plan }),
            });
          }
        } catch (e) { console.error("Email abonnement:", e.message); }
      }
    }
  }
  if (event.type === "customer.subscription.deleted") {
    if (uid) await updatePlan(uid, "gratuit");
  }

  res.status(200).json({ received: true });
}


export default withSentry(_handler, { route: "stripe-webhook" });
