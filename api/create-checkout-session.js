// Stripe — Checkout / Upgrade / Cancel / Portal / Syncplan
// Body { plan, uid } → checkout ou upgrade ; { cancel:true, uid } → résiliation
// Body { portal:true, uid } → portail ; { syncplan:true, uid } → vérif plan
// Variables : STRIPE_SECRET_KEY, STRIPE_PRICE_ESSENTIAL, STRIPE_PRICE_PRO, FIREBASE_API_KEY

import { checkRateLimit } from "./_ratelimit.js";
import { withSentry } from "./_sentry.js";

const PLAN_LEVEL = { gratuit: 0, essential: 1, pro: 2 };
const VALID_STATUS = ["active", "trialing"];

async function verifyToken(idToken) {
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) }
  );
  if (!r.ok) return null;
  const d = await r.json();
  return d.users?.[0]?.localId || null;
}

// Trouve l'abonnement actif d'un utilisateur. Utilise Stripe Search API qui supporte
// les filtres metadata (contrairement à `list?metadata[k]=v` qui les ignore silencieusement).
async function findActiveSub(uid, stripeKey) {
  // 1. Recherche par metadata.uid (Stripe Search API)
  const escaped = uid.replace(/"/g, '\\"');
  const query = `metadata["uid"]:"${escaped}"`;
  const searchRes = await fetch(
    `https://api.stripe.com/v1/subscriptions/search?query=${encodeURIComponent(query)}&limit=10`,
    { headers: { Authorization: "Bearer " + stripeKey } }
  );
  const searchData = await searchRes.json();
  let sub = searchData.data?.find(s => VALID_STATUS.includes(s.status)) || null;
  if (sub) return sub;

  // 2. Fallback : sessions de checkout avec client_reference_id
  const sessRes = await fetch(
    `https://api.stripe.com/v1/checkout/sessions?client_reference_id=${encodeURIComponent(uid)}&limit=10`,
    { headers: { Authorization: "Bearer " + stripeKey } }
  );
  const sessData = await sessRes.json();
  const customerId = sessData.data?.find(s => s.customer)?.customer;
  if (!customerId) return null;

  // 3. Liste tous les abonnements de ce customer
  const custSubRes = await fetch(
    `https://api.stripe.com/v1/subscriptions?customer=${encodeURIComponent(customerId)}&limit=10`,
    { headers: { Authorization: "Bearer " + stripeKey } }
  );
  const custSubData = await custSubRes.json();
  return custSubData.data?.find(s => VALID_STATUS.includes(s.status)) || null;
}

async function _handler(req, res) {
  const allowed = ["https://fuelrun.fr", "https://fuelrun.vercel.app"];
  const origin = req.headers.origin || "";
  if (allowed.includes(origin)) res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (!checkRateLimit(req, res, { key: "checkout", windowMs: 60_000, max: 15 })) return;

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return res.status(500).json({ error: "Stripe non configuré" });

  const { plan, uid, portal, syncplan, cancel, billing } = req.body || {};
  if (!uid) return res.status(400).json({ error: "uid requis" });

  const PROPRICES = {
    pro:  [(process.env.STRIPE_PRICE_PRO || "").trim(), (process.env.STRIPE_PRICE_PRO_YEARLY || "").trim()],
    essential: [(process.env.STRIPE_PRICE_ESSENTIAL || "").trim(), (process.env.STRIPE_PRICE_ESSENTIAL_YEARLY || "").trim()],
  };
  function detectPlanFromPrice(priceId) {
    if (!priceId) return "gratuit";
    if (PROPRICES.pro.includes(priceId)) return "pro";
    if (PROPRICES.essential.includes(priceId)) return "essential";
    return "gratuit";
  }

  // ── Mode syncplan ──────────────────────────────────────────────────────────
  if (syncplan) {
    const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!idToken) return res.status(401).json({ error: "Non authentifié" });
    const tokenUid = await verifyToken(idToken);
    if (!tokenUid || tokenUid !== uid) return res.status(401).json({ error: "Token invalide" });
    try {
      const activeSub = await findActiveSub(uid, stripeKey);
      if (!activeSub) return res.status(200).json({ plan: "gratuit" });
      const priceId = (activeSub.items?.data?.[0]?.price?.id || "").trim();
      return res.status(200).json({ plan: detectPlanFromPrice(priceId) });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  const base = allowed.includes(origin) ? origin : "https://fuelrun.fr";

  // ── Mode cancel (résiliation abonnement) ───────────────────────────────────
  if (cancel) {
    const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!idToken) return res.status(401).json({ error: "Non authentifié" });
    const tokenUid = await verifyToken(idToken);
    if (!tokenUid || tokenUid !== uid) return res.status(401).json({ error: "Token invalide" });
    try {
      const activeSub = await findActiveSub(uid, stripeKey);
      if (!activeSub) return res.status(404).json({ error: "Aucun abonnement actif trouvé" });
      const cancelRes = await fetch(`https://api.stripe.com/v1/subscriptions/${activeSub.id}`, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + stripeKey },
      });
      if (!cancelRes.ok) {
        const err = await cancelRes.json();
        return res.status(400).json({ error: err.error?.message || "Erreur Stripe" });
      }
      return res.status(200).json({ cancelled: true });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // ── Mode portail ───────────────────────────────────────────────────────────
  if (portal) {
    const idToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!idToken) return res.status(401).json({ error: "Non authentifié" });
    const tokenUid = await verifyToken(idToken);
    if (!tokenUid || tokenUid !== uid) return res.status(401).json({ error: "Token invalide" });
    const { email } = req.body || {};
    try {
      let customerId = null;
      // Stripe Search API pour filtrer par metadata.uid (la liste classique ignore les metadata filters)
      const escaped = uid.replace(/"/g, '\\"');
      const subRes = await fetch(
        `https://api.stripe.com/v1/subscriptions/search?query=${encodeURIComponent(`metadata["uid"]:"${escaped}"`)}&limit=10`,
        { headers: { Authorization: "Bearer " + stripeKey } }
      );
      const subData = await subRes.json();
      const subFound = subData.data?.find(s => s.customer);
      if (subFound?.customer) customerId = subFound.customer;

      if (!customerId) {
        const sessRes = await fetch(
          `https://api.stripe.com/v1/checkout/sessions?client_reference_id=${encodeURIComponent(uid)}&limit=10`,
          { headers: { Authorization: "Bearer " + stripeKey } }
        );
        const sessData = await sessRes.json();
        const sessFound = sessData.data?.find(s => s.customer);
        if (sessFound?.customer) customerId = sessFound.customer;
      }
      if (!customerId && email) {
        const custRes = await fetch(
          `https://api.stripe.com/v1/customers?email=${encodeURIComponent(email)}&limit=5`,
          { headers: { Authorization: "Bearer " + stripeKey } }
        );
        const custData = await custRes.json();
        if (custData.data?.length) customerId = custData.data[0].id;
      }
      if (!customerId) return res.status(404).json({ error: "Aucun abonnement Stripe trouvé. Vérifie que ton paiement a bien été complété." });

      const portalRes = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
        method: "POST",
        headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ customer: customerId, return_url: base + "/profile?portal=done" }).toString(),
      });
      const portalData = await portalRes.json();
      if (portalData.error) return res.status(400).json({ error: portalData.error.message });
      return res.status(200).json({ url: portalData.url });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // ── Mode checkout / upgrade — token obligatoire ────────────────────────────
  if (!plan) return res.status(400).json({ error: "plan requis" });
  const checkoutToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
  if (!checkoutToken) return res.status(401).json({ error: "Non authentifié" });
  const tokenUid = await verifyToken(checkoutToken);
  if (!tokenUid || tokenUid !== uid) return res.status(401).json({ error: "Token invalide" });
  const isYearly = billing === "yearly";
  const priceMap = {
    essential: isYearly ? process.env.STRIPE_PRICE_ESSENTIAL_YEARLY : process.env.STRIPE_PRICE_ESSENTIAL,
    pro:       isYearly ? process.env.STRIPE_PRICE_PRO_YEARLY       : process.env.STRIPE_PRICE_PRO,
  };
  const priceId = (priceMap[plan] || "").trim();
  if (!priceId) return res.status(400).json({ error: "Plan inconnu ou tarif annuel indisponible : " + plan });

  try {
    // Vérifie si l'utilisateur a déjà un abonnement actif → upgrade en place
    const existingSub = await findActiveSub(uid, stripeKey);
    if (existingSub) {
      const currentPriceId = (existingSub.items?.data?.[0]?.price?.id || "").trim();
      const currentPlan = detectPlanFromPrice(currentPriceId);

      // Déjà sur ce plan ET même rythme de facturation
      if (currentPlan === plan && currentPriceId === priceId) return res.status(200).json({ upgraded: true, plan });

      // Upgrade ou downgrade en place
      const subItemId = existingSub.items?.data?.[0]?.id;
      if (!subItemId) return res.status(500).json({ error: "Impossible de mettre à jour l'abonnement" });
      // Pas de proration pour les trials ni pour les downgrades (pas de remboursement partiel)
      const isUpgrade = (PLAN_LEVEL[plan] || 0) > (PLAN_LEVEL[currentPlan] || 0);
      const proration = (isUpgrade && existingSub.status !== "trialing") ? "always_invoice" : "none";
      const updateParams = new URLSearchParams({
        "items[0][id]": subItemId,
        "items[0][price]": priceId,
        "metadata[plan]": plan,
        "metadata[uid]": uid,
        "proration_behavior": proration,
      });
      const updateRes = await fetch(`https://api.stripe.com/v1/subscriptions/${existingSub.id}`, {
        method: "POST",
        headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
        body: updateParams.toString(),
      });
      const updatedSub = await updateRes.json();
      if (updatedSub.error) return res.status(400).json({ error: updatedSub.error.message });
      return res.status(200).json({ upgraded: true, plan });
    }
  } catch (e) { /* ignore, fall through to new checkout session */ }

  // Pas d'abonnement existant → nouvelle session Stripe Checkout
  const params = new URLSearchParams({
    mode: "subscription",
    "payment_method_types[0]": "card",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    "subscription_data[trial_period_days]": "14",
    "subscription_data[metadata][uid]": uid,
    "subscription_data[metadata][plan]": plan,
    "client_reference_id": uid,
    "success_url": base + "/profile?checkout=success&plan=" + plan,
    "cancel_url":  base + "/profile?checkout=cancel",
  });

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: "Bearer " + stripeKey, "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });
  const session = await r.json();
  if (session.error) return res.status(400).json({ error: session.error.message });
  res.status(200).json({ url: session.url });
}


export default withSentry(_handler, { route: "checkout" });
