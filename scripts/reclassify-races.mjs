// Re-classifie les races_auto existantes en route/trail basé sur le nom + dénivelé.
// Pas de re-scrape FFA — juste lecture/écriture Firestore.
import crypto from "crypto";
import { readFileSync } from "fs";

function fixJsonNewlines(s) {
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (esc) { out += c; esc = false; continue; }
    if (c === "\\") { out += c; esc = true; continue; }
    if (c === '"') { inStr = !inStr; out += c; continue; }
    if (inStr && c === "\n") { out += "\\n"; continue; }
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
      val = val.slice(1, -1).replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnv(".env.vercel-prod");

function b64url(s) { return Buffer.from(s).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ""); }
async function getAdminToken() {
  const sa = JSON.parse(fixJsonNewlines(process.env.FIREBASE_SERVICE_ACCOUNT));
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  }));
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${payload}`);
  const sig = b64url(sign.sign(sa.private_key));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${payload}.${sig}` }),
  });
  return (await r.json()).access_token;
}

function isTrailName(name) {
  return /\b(trail|ultra|sky\s?race|vertical\s+km|\bkv\b|raid)\b/i.test(name);
}

const token = await getAdminToken();
const pid = process.env.FIREBASE_PROJECT_ID;

// Liste tous les docs
const docs = [];
let pageToken = null;
do {
  const url = `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents/races_auto?pageSize=300${pageToken ? "&pageToken=" + pageToken : ""}`;
  const r = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  const data = await r.json();
  if (data.documents) docs.push(...data.documents);
  pageToken = data.nextPageToken;
} while (pageToken);

console.log("Loaded", docs.length, "races_auto docs");

// Pour chaque doc, recalcule le type et patch si changé
let updates = [];
let routeToTrail = 0, trailToRoute = 0, unchanged = 0;
for (const doc of docs) {
  const f = doc.fields;
  const name = f.name?.stringValue || "";
  const currentType = f.type?.stringValue || "route";
  const denivM = f.denivM?.integerValue ? parseInt(f.denivM.integerValue) : null;
  const newType = (isTrailName(name) || (denivM !== null && denivM > 200)) ? "trail" : "route";
  if (newType === currentType) { unchanged++; continue; }
  if (currentType === "route" && newType === "trail") routeToTrail++;
  else trailToRoute++;
  updates.push({
    update: { name: doc.name, fields: { ...f, type: { stringValue: newType } } },
    updateMask: { fieldPaths: ["type"] },
  });
}

console.log(`To update: ${updates.length} (route→trail: ${routeToTrail}, trail→route: ${trailToRoute}, unchanged: ${unchanged})`);

let written = 0;
for (let i = 0; i < updates.length; i += 400) {
  const chunk = updates.slice(i, i + 400);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents:commit`, {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: chunk }),
  });
  if (r.ok) written += chunk.length;
  else console.error("commit fail", r.status, (await r.text()).slice(0, 200));
}
console.log("✓ Updated", written, "docs");
