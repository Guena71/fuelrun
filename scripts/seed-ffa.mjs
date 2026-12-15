// Script de bootstrap : scrape le calendrier FFA et peuple Firestore races_auto.
// À lancer une fois en local pour seeder la base, puis le cron-weekly prend le relais.
//
// Pré-requis : avoir un fichier .env.vercel-prod (généré par `npx vercel env pull`)
// avec FIREBASE_SERVICE_ACCOUNT et FIREBASE_PROJECT_ID.
//
// Usage : node scripts/seed-ffa.mjs

import crypto from "crypto";
import { readFileSync } from "fs";

// --- Charge les env vars depuis .env.vercel-prod ------------------------------
// L'export Vercel décode les \n en vrais newlines, ce qui casse les valeurs JSON
// contenant des escapes \n (comme private_key). On re-échappe les newlines
// littéraux qui se trouvent À L'INTÉRIEUR des chaînes JSON.
function fixJsonNewlines(s) {
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (esc) { out += c; esc = false; continue; }
    if (c === "\\") { out += c; esc = true; continue; }
    if (c === '"') { inStr = !inStr; out += c; continue; }
    if (inStr && c === "\n") { out += "\\n"; continue; }
    if (inStr && c === "\r") { out += "\\r"; continue; }
    out += c;
  }
  return out;
}
function loadEnv(path) {
  const text = readFileSync(path, "utf-8");
  for (const line of text.split(/\r?\n/)) {
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.substring(0, eq).trim();
    if (!/^[A-Z_][A-Z0-9_]*$/.test(key)) continue;
    let val = line.substring(eq + 1);
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1)
        .replace(/\\n/g, "\n")
        .replace(/\\r/g, "\r")
        .replace(/\\"/g, '"')
        .replace(/\\\\/g, "\\");
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
try { loadEnv(".env.vercel-prod"); }
catch (e) {
  console.error("❌ .env.vercel-prod absent. Exécute :  npx vercel env pull .env.vercel-prod --environment=production --yes");
  process.exit(1);
}
if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.error("❌ FIREBASE_SERVICE_ACCOUNT manquant"); process.exit(1); }
if (!process.env.FIREBASE_PROJECT_ID) { console.error("❌ FIREBASE_PROJECT_ID manquant"); process.exit(1); }

// --- getAdminToken (réplique de api/_firestore.js) ---------------------------
function b64url(str) {
  return Buffer.from(str).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}
async function getAdminToken() {
  let sa;
  try { sa = JSON.parse(fixJsonNewlines(process.env.FIREBASE_SERVICE_ACCOUNT)); }
  catch (e) {
    // Ne JAMAIS logger la valeur — c'est une clé privée
    console.error("❌ FIREBASE_SERVICE_ACCOUNT n'est pas un JSON valide (parse error masqué pour sécurité)");
    process.exit(1);
  }
  // Sanity check sur le format PEM (sans exposer le contenu)
  const pk = sa.private_key || "";
  const lines = pk.split("\n");
  console.log("  PEM lines:", lines.length, "starts with BEGIN:", lines[0]?.startsWith("-----BEGIN"), "ends with END:", lines[lines.length-2]?.startsWith("-----END") || lines[lines.length-1]?.startsWith("-----END"));
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${payload}`);
  const sig = b64url(sign.sign(sa.private_key));
  const jwt = `${header}.${payload}.${sig}`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const d = await r.json();
  if (!d.access_token) {
    console.error("Token endpoint response:", r.status, d.error || "no error field", d.error_description || "");
  }
  return d.access_token || null;
}

// --- Run -----------------------------------------------------------------------
const adminToken = await getAdminToken();
if (!adminToken) { console.error("❌ Impossible d'obtenir admin token"); process.exit(1); }
console.log("✓ Admin token OK");

const { scrapeAndStoreFFA } = await import("../api/_scrape-ffa.js");
const t0 = Date.now();
const result = await scrapeAndStoreFFA(adminToken, (msg) => console.log("  " + msg));
const elapsed = Date.now() - t0;

console.log("\n=========================================");
console.log("✓ Seed FFA terminé en " + (elapsed / 1000).toFixed(1) + "s");
console.log("=========================================");
console.log(JSON.stringify(result, null, 2));
