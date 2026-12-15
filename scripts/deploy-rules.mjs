// Déploie firestore.rules via l'API Firebase Rules directement avec un service account.
// Plus fiable que firebase-tools si le SA n'a pas l'API Service Usage.
import { readFileSync } from "fs";
import { createSign } from "crypto";

const sa = JSON.parse(readFileSync("firebase-sa.json", "utf8"));
const projectId = sa.project_id;
const rulesContent = readFileSync("firestore.rules", "utf8");

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase https://www.googleapis.com/auth/cloud-platform",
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
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const data = await r.json();
  if (!data.access_token) throw new Error("Token error: " + JSON.stringify(data));
  return data.access_token;
}

async function main() {
  const token = await getAccessToken();
  const headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };

  // 1. Créer un ruleset
  const rulesetRes = await fetch(
    `https://firebaserules.googleapis.com/v1/projects/${projectId}/rulesets`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        source: { files: [{ name: "firestore.rules", content: rulesContent }] },
      }),
    }
  );
  const ruleset = await rulesetRes.json();
  if (!rulesetRes.ok) { console.error("Ruleset create error:", JSON.stringify(ruleset, null, 2)); process.exit(1); }
  console.log("Ruleset créé:", ruleset.name);

  // 2. Mettre à jour la release cloud.firestore vers ce ruleset
  const releaseRes = await fetch(
    `https://firebaserules.googleapis.com/v1/projects/${projectId}/releases/cloud.firestore`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        release: { name: `projects/${projectId}/releases/cloud.firestore`, rulesetName: ruleset.name },
      }),
    }
  );
  const release = await releaseRes.json();
  if (!releaseRes.ok) { console.error("Release update error:", JSON.stringify(release, null, 2)); process.exit(1); }
  console.log("Règles déployées · release:", release.name);
}

main().catch((e) => { console.error("Erreur:", e.message); process.exit(1); });
