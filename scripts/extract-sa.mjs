// Extrait FIREBASE_SERVICE_ACCOUNT depuis .env.production vers firebase-sa.json
// via dotenv (qui gère correctement les multi-lignes et échappements).
import { config } from "dotenv";
import { writeFileSync } from "fs";

const envFile = process.argv[2] || ".env.production";
config({ path: envFile, override: true });
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.error("FIREBASE_SERVICE_ACCOUNT introuvable dans", envFile); process.exit(1); }
// Vercel stocke la JSON avec des newlines littéraux dans la valeur de private_key
// (ET entre les tokens structurels). On échappe UNIQUEMENT les newlines à l'intérieur
// des strings, puis JSON.parse fonctionne.
function escapeStringNewlines(s) {
  let out = "";
  let inStr = false;
  let escape = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (escape) { out += ch; escape = false; continue; }
    if (ch === "\\") { out += ch; escape = true; continue; }
    if (ch === '"') { inStr = !inStr; out += ch; continue; }
    if (inStr && (ch === "\n" || ch === "\r" || ch === "\t")) {
      out += ch === "\n" ? "\\n" : ch === "\r" ? "\\r" : "\\t";
      continue;
    }
    out += ch;
  }
  return out;
}
let parsed;
try {
  parsed = JSON.parse(raw);
} catch {
  try { parsed = JSON.parse(escapeStringNewlines(raw)); }
  catch (e) { console.error("JSON invalide:", e.message); process.exit(1); }
}
writeFileSync("firebase-sa.json", JSON.stringify(parsed, null, 2));
console.log("OK · firebase-sa.json écrit · project_id =", parsed.project_id);
