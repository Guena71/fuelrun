// Vérifie et ajoute les domaines autorisés dans Firebase Auth
// (Identity Platform / Identity Toolkit Admin API).
// Lecture sans args, écriture avec --apply.

import { readFileSync } from "fs";
import { createSign } from "crypto";

const sa = JSON.parse(readFileSync("firebase-sa.json", "utf8"));
const projectId = sa.project_id;
const APPLY = process.argv.includes("--apply");

const REQUIRED_DOMAINS = ["fuelrun.fr", "fuelrun.vercel.app", `${projectId}.firebaseapp.com`, "localhost"];

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const sign = createSign("RSA-SHA256");
  sign.update(`${header}.${payload}`);
  const sig = b64url(sign.sign(sa.private_key));
  const jwt = `${header}.${payload}.${sig}`;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  const data = await r.json();
  if (!data.access_token) throw new Error("Token error: " + JSON.stringify(data));
  return data.access_token;
}

async function main() {
  const token = await getAccessToken();
  const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const url = `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`;

  // 1. GET config actuelle
  const getRes = await fetch(url, { headers });
  if (!getRes.ok) {
    console.error("GET config failed:", getRes.status, await getRes.text());
    process.exit(1);
  }
  const config = await getRes.json();
  const current = config.authorizedDomains || [];
  console.log("📋 Authorized domains actuels :");
  current.forEach(d => console.log("   ·", d));
  console.log("");

  const missing = REQUIRED_DOMAINS.filter(d => !current.includes(d));
  if (missing.length === 0) {
    console.log("✅ Tous les domaines requis sont déjà configurés.");
    return;
  }
  console.log("❌ Domaines manquants :");
  missing.forEach(d => console.log("   ·", d));

  if (!APPLY) {
    console.log("\n→ Pour les ajouter : node scripts/fix-auth-domains.mjs --apply");
    return;
  }

  // 2. PATCH avec la nouvelle liste
  const newDomains = current.concat(missing);
  console.log("\n🔧 Application de la mise à jour…");
  const patchRes = await fetch(url + "?updateMask=authorizedDomains", {
    method: "PATCH",
    headers,
    body: JSON.stringify({ authorizedDomains: newDomains }),
  });
  if (!patchRes.ok) {
    console.error("PATCH failed:", patchRes.status, await patchRes.text());
    process.exit(1);
  }
  console.log("✅ Domaines ajoutés. Nouvelle liste :");
  newDomains.forEach(d => console.log("   ·", d));
}

main().catch((e) => { console.error("Erreur:", e.message); process.exit(1); });
