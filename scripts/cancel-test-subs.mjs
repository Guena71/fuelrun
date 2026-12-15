// Résilie en masse les abonnements TEST actifs/trialing dans Stripe.
// Mode AUDIT par défaut (n'écrit rien). Avec --apply pour résilier vraiment.
//
// Refuse de tourner si la clé est en mode LIVE (sk_live_...) — sécurité.

import { config } from "dotenv";
config({ path: ".env.production" });

const key = process.env.STRIPE_SECRET_KEY;
const APPLY = process.argv.includes("--apply");

if (!key) { console.error("STRIPE_SECRET_KEY manquante"); process.exit(1); }
if (key.startsWith("sk_live")) {
  console.error("⛔ Clé Stripe en mode LIVE — refus de résilier en masse. Édite le script si tu sais ce que tu fais.");
  process.exit(1);
}
if (!key.startsWith("sk_test")) {
  console.error("⛔ Clé Stripe de format inattendu :", key.slice(0, 10));
  process.exit(1);
}

const ACTIVE_STATUSES = ["active", "trialing", "past_due", "unpaid"];

async function listAll() {
  const docs = [];
  let starting_after = null;
  do {
    const url = "https://api.stripe.com/v1/subscriptions?limit=100&status=all" + (starting_after ? "&starting_after=" + starting_after : "");
    const r = await fetch(url, { headers: { Authorization: "Bearer " + key } });
    const d = await r.json();
    if (!d.data) break;
    docs.push(...d.data);
    starting_after = d.has_more && d.data.length > 0 ? d.data[d.data.length - 1].id : null;
  } while (starting_after);
  return docs;
}

async function cancel(id) {
  const r = await fetch(`https://api.stripe.com/v1/subscriptions/${id}`, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + key },
  });
  return r.ok;
}

const all = await listAll();
const toCancel = all.filter(s => ACTIVE_STATUSES.includes(s.status));

console.log(`🔑 Mode : TEST`);
console.log(`📋 ${all.length} abonnements au total, ${toCancel.length} actifs/trialing à résilier\n`);

if (toCancel.length === 0) {
  console.log("✅ Rien à résilier.");
  process.exit(0);
}

for (const s of toCancel) {
  const uid = s.metadata?.uid || "?";
  const plan = s.metadata?.plan || "?";
  const price = s.items?.data?.[0]?.price?.unit_amount/100 || "?";
  console.log(`  · ${s.id} · ${s.status} · ${plan} (${price}€) · uid=${uid.slice(0,12)}…`);
}

if (!APPLY) {
  console.log("\n→ Pour résilier réellement : node scripts/cancel-test-subs.mjs --apply");
  process.exit(0);
}

console.log("\n🧹 Résiliation en cours...");
let ok = 0, fail = 0;
for (const s of toCancel) {
  const success = await cancel(s.id);
  if (success) ok++; else fail++;
  process.stdout.write(success ? "✓" : "✗");
}
console.log(`\n\n✅ ${ok} résiliés · ❌ ${fail} échecs`);
