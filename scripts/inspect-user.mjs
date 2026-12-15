// Inspecte le state Firestore d'un user (par email). Affiche gamification + stats sans
// jamais logger de données sensibles (tokens, etc).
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

const token = await getAdminToken();
const pid = process.env.FIREBASE_PROJECT_ID;
const TARGET_UID = "6gcT0uR8";
const EMAIL = "__NONE__"; // bypass

// List all users (admin via REST)
const r = await fetch(`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents/users?pageSize=300`, {
  headers: { Authorization: "Bearer " + token },
});
const data = await r.json();
const docs = data.documents || [];
const matches = TARGET_UID
  ? docs.filter((d) => d.name.split("/").pop().startsWith(TARGET_UID))
  : docs.filter((d) => d.fields?.email?.stringValue === EMAIL);
console.log("Matches:", matches.length, TARGET_UID ? `(uid prefix '${TARGET_UID}')` : `(email '${EMAIL}')`);
const match = matches[matches.length - 1];
if (!match) {
  console.log("User not found by email. All accounts (uid -> email | profile.name | streak):");
  docs.forEach((d) => {
    const e = d.fields?.email?.stringValue || "(no email)";
    const name = d.fields?.profile?.mapValue?.fields?.name?.stringValue || "(no name)";
    const streak = d.fields?.stats?.mapValue?.fields?.streak?.integerValue || "0";
    const freezes = d.fields?.gamification?.mapValue?.fields?.freezes?.integerValue || "(undef)";
    const uid = d.name.split("/").pop();
    console.log("  ", uid.substring(0, 8) + "...", "->", e, "|", name, "| streak", streak, "| freezes", freezes);
  });
  process.exit(0);
}

console.log("Found user uid:", match.name.split("/").pop());
const gam = match.fields?.gamification?.mapValue?.fields || {};
console.log("\ngamification keys:", Object.keys(gam));
console.log("\nFull gamification map:");
for (const [k, v] of Object.entries(gam)) {
  const val = v.integerValue ?? v.doubleValue ?? v.stringValue ?? v.booleanValue ??
              (v.arrayValue ? `[array ${v.arrayValue.values?.length || 0} items]` :
               v.mapValue ? `[map ${Object.keys(v.mapValue.fields || {}).length} keys]` :
               v.nullValue !== undefined ? "null" : "?");
  console.log("  " + k + ":", val);
}
const stats = match.fields?.stats?.mapValue?.fields || {};
console.log("\nstats:", Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v.integerValue ?? v.doubleValue ?? v.stringValue])));

const entriesMap = match.fields?.entries?.mapValue?.fields || {};
const entriesCount = Object.keys(entriesMap).length;
console.log("\nentries count:", entriesCount);
console.log("\nDone entries (most recent first):");
const doneList = [];
for (const [k, v] of Object.entries(entriesMap)) {
  const done = v.mapValue?.fields?.done?.booleanValue;
  if (!done) continue;
  const km = v.mapValue?.fields?.km?.doubleValue || v.mapValue?.fields?.km?.integerValue || "?";
  doneList.push({ date: k, km });
}
doneList.sort((a, b) => new Date(b.date) - new Date(a.date));
doneList.slice(0, 15).forEach((e) => console.log("  ", e.date, "·", e.km, "km"));

// Print all matching accounts to find which one matches the streak shown
console.log("\nAll matching accounts:");
matches.forEach((d) => {
  const uid = d.name.split("/").pop();
  const s = d.fields?.stats?.mapValue?.fields || {};
  const g = d.fields?.gamification?.mapValue?.fields || {};
  console.log("  uid:", uid.substring(0, 16) + "...",
    "streak:", s.streak?.integerValue || "0",
    "sessions:", s.sessions?.integerValue || "0",
    "freezes:", g.freezes?.integerValue || "(undefined)");
});
