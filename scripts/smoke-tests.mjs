// Smoke tests : vérifie que les endpoints critiques répondent correctement.
// Ne teste PAS l'UX, juste la disponibilité + l'auth + le format des réponses.
// Usage : node scripts/smoke-tests.mjs

const BASE = "https://fuelrun.fr";
let pass = 0, fail = 0;
const failures = [];

function logResult(name, ok, detail) {
  const icon = ok ? "✅" : "❌";
  console.log(`${icon} ${name}${detail ? "  ·  " + detail : ""}`);
  if (ok) pass++; else { fail++; failures.push(name); }
}

async function test(name, fn) {
  try {
    const detail = await fn();
    logResult(name, true, detail);
  } catch (e) {
    logResult(name, false, e.message);
  }
}

async function expectStatus(url, expected, options = {}) {
  const r = await fetch(url, options);
  if (Array.isArray(expected) ? !expected.includes(r.status) : r.status !== expected) {
    throw new Error(`got ${r.status}, expected ${expected}`);
  }
  return `HTTP ${r.status}`;
}

console.log("🧪 Smoke tests · " + BASE);
console.log("");

// ── Endpoints publics
await test("GET / (PWA shell)", () => expectStatus(BASE, 200));
await test("GET /manifest.json", async () => {
  const r = await fetch(BASE + "/manifest.json");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const m = await r.json();
  if (m.name !== "FuelRun — Coach running IA") throw new Error("wrong name");
  return `name="${m.name}"`;
});
await test("GET /sw.js (service worker)", () => expectStatus(BASE + "/sw.js", 200));
await test("GET /icon-192.png", () => expectStatus(BASE + "/icon-192.png", 200));

// ── Headers de sécurité
await test("Security headers présents", async () => {
  const r = await fetch(BASE);
  const required = ["content-security-policy", "strict-transport-security", "x-content-type-options", "x-frame-options", "referrer-policy"];
  const missing = required.filter(h => !r.headers.get(h));
  if (missing.length) throw new Error("manquant: " + missing.join(", "));
  return required.length + " headers OK";
});

// ── API : auth obligatoire
await test("POST /api/coach sans token → 401", () => expectStatus(BASE + "/api/coach", 401, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
}));
await test("POST /api/strava-token sans token → 401", () => expectStatus(BASE + "/api/strava-token", 401, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
}));
await test("POST /api/strava-activities sans token → 401", () => expectStatus(BASE + "/api/strava-activities", [401, 405], { method: "GET" }));
await test("POST /api/create-checkout-session sans token → 401", () => expectStatus(BASE + "/api/create-checkout-session", 401, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: "test", plan: "pro" }),
}));
await test("POST /api/send-email sans token → 401", () => expectStatus(BASE + "/api/send-email", 401, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
}));
await test("POST /api/send-push sans CRON_SECRET → 401", () => expectStatus(BASE + "/api/send-push", 401, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
}));

// ── API : webhook Stripe rejette signature invalide
await test("POST /api/stripe-webhook sans signature → 400", () => expectStatus(BASE + "/api/stripe-webhook", 400, {
  method: "POST", body: "{}",
}));

// ── API : cron sans secret → 401
await test("GET /api/cron-daily sans token → 401", () => expectStatus(BASE + "/api/cron-daily", 401));
await test("GET /api/cron-weekly sans token → 401", () => expectStatus(BASE + "/api/cron-weekly", 401));

// ── API : endpoint dormant désactivé
await test("GET /api/strava-auth → 410 (déprécié)", () => expectStatus(BASE + "/api/strava-auth", 410));

// ── API : endpoint public OK (races)
await test("GET /api/races (public)", async () => {
  const r = await fetch(BASE + "/api/races");
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  if (!Array.isArray(data)) throw new Error("not array");
  return `${data.length} courses`;
});

// ── API : generate-plan accepte sans auth (preview gratuit)
await test("POST /api/generate-plan sans auth → 200 (preview)", async () => {
  const r = await fetch(BASE + "/api/generate-plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      race: { date: "2026-12-31", dist: 10, name: "Test" },
      profile: { level: "beginner", kmWeek: 20 },
    }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  if (!data.plan) throw new Error("no plan returned");
  return `${data.plan.weeks?.length || 0} semaines générées`;
});

// ── CORS
await test("CORS allow fuelrun.fr origin", async () => {
  const r = await fetch(BASE + "/api/coach", {
    method: "OPTIONS",
    headers: { Origin: BASE, "Access-Control-Request-Method": "POST" },
  });
  const allowed = r.headers.get("access-control-allow-origin");
  if (allowed !== BASE) throw new Error(`got origin=${allowed}`);
  return `allow=${allowed}`;
});

console.log("");
console.log("─────────────────────────────────");
console.log(`Résultat : ${pass}/${pass + fail} passent`);
if (fail > 0) {
  console.log(`Échecs : ${failures.join(", ")}`);
  process.exit(1);
}
