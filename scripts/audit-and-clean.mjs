// Audit + nettoyage des fuites cross-user dans Firestore.
//
// Usage :
//   node scripts/extract-sa.mjs    # génère firebase-sa.json
//   node scripts/audit-and-clean.mjs           # AUDIT seulement (dry-run, n'écrit rien)
//   node scripts/audit-and-clean.mjs --clean   # APPLIQUE : supprime les entries Strava de tous les users
//
// Le mode --clean retire UNIQUEMENT les entries qui ont un `stravaId`
// (re-syncables via Strava de chaque user). Les saisies manuelles sont préservées.

import { readFileSync } from "fs";
import { createSign } from "crypto";

const sa = JSON.parse(readFileSync("firebase-sa.json", "utf8"));
const projectId = sa.project_id;
const APPLY = process.argv.includes("--clean");

function b64url(buf) {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/datastore",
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

async function listUsers(token) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users`;
  const docs = [];
  let pageToken = null;
  do {
    const url = base + `?pageSize=300${pageToken ? "&pageToken=" + pageToken : ""}`;
    const r = await fetch(url, { headers: { Authorization: "Bearer " + token } });
    if (!r.ok) { console.error("listUsers HTTP", r.status); break; }
    const data = await r.json();
    if (data.documents) docs.push(...data.documents);
    pageToken = data.nextPageToken || null;
  } while (pageToken);
  return docs;
}

function parseEntries(entriesField) {
  // Format Firestore : { mapValue: { fields: { "Mon May 12 2025": { mapValue: {...} } } } }
  if (!entriesField?.mapValue?.fields) return {};
  const out = {};
  for (const [k, v] of Object.entries(entriesField.mapValue.fields)) {
    const f = v?.mapValue?.fields || {};
    out[k] = {
      done: f.done?.booleanValue ?? false,
      km: f.km?.stringValue || f.km?.doubleValue || null,
      min: f.min?.stringValue || null,
      stravaId: f.stravaId?.integerValue || f.stravaId?.stringValue || null,
      note: f.note?.stringValue || "",
      hasTrack: !!f.track,
      raw: v,
    };
  }
  return out;
}

async function patchEntries(token, uid, cleanedEntries) {
  // Reconstruit le map Firestore en repartant des `raw` (préserve les champs non-modifiés)
  const fields = {};
  for (const [k, e] of Object.entries(cleanedEntries)) {
    fields[k] = e.raw;
  }
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=entries`;
  const body = {
    fields: {
      entries: { mapValue: { fields } },
    },
  };
  const r = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
  });
  if (!r.ok) console.error("PATCH failed", uid, r.status, await r.text());
}

async function main() {
  const token = await getAccessToken();
  console.log(APPLY ? "🧹 MODE NETTOYAGE — les entries Strava vont être supprimées." : "🔍 MODE AUDIT — aucune écriture.");
  console.log("");

  const docs = await listUsers(token);
  console.log(`${docs.length} user(s) trouvé(s) dans Firestore\n`);

  let totalStrava = 0;
  let totalManual = 0;
  let usersWithStrava = 0;

  for (const doc of docs) {
    const uid = doc.name.split("/").pop();
    const f = doc.fields || {};
    const email = f.email?.stringValue || "?";
    const name = f.profile?.mapValue?.fields?.name?.stringValue || "?";
    const entries = parseEntries(f.entries);
    const entryKeys = Object.keys(entries);
    const stravaEntries = entryKeys.filter(k => entries[k].stravaId);
    const manualEntries = entryKeys.filter(k => !entries[k].stravaId);

    if (entryKeys.length === 0) continue;

    totalStrava += stravaEntries.length;
    totalManual += manualEntries.length;
    if (stravaEntries.length > 0) usersWithStrava++;

    console.log(`👤 ${name} <${email}> [${uid.slice(0, 8)}…]`);
    console.log(`   📋 ${entryKeys.length} entrées · 🟠 ${stravaEntries.length} Strava · ✍️  ${manualEntries.length} manuelles`);

    if (APPLY && stravaEntries.length > 0) {
      const cleaned = {};
      for (const k of manualEntries) cleaned[k] = entries[k];
      await patchEntries(token, uid, cleaned);
      console.log(`   ✅ ${stravaEntries.length} entrées Strava supprimées`);
    } else if (stravaEntries.length > 0) {
      console.log(`   ℹ️  En mode --clean, ces ${stravaEntries.length} entrées Strava seraient supprimées (re-syncables)`);
    }
    console.log("");
  }

  console.log("─────────────────────────────────");
  console.log(`TOTAL : ${docs.length} users · ${totalStrava} entrées Strava · ${totalManual} entrées manuelles`);
  console.log(`${usersWithStrava} user(s) avec des entrées Strava`);
  if (!APPLY) console.log("\n→ Pour appliquer le nettoyage : node scripts/audit-and-clean.mjs --clean");
}

main().catch((e) => { console.error("Erreur:", e); process.exit(1); });
