// Leaderboard public : top 50 coureurs par km (semaine, mois, total).
// Agrege via stats du user + entries recentes. Anonyme (prenom + initiale).
import { getAdminToken, listUsers, parseUser } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

const WEEK_MS  = 7 * 86400000;
const MONTH_MS = 30 * 86400000;

function num(f) {
  if (!f) return 0;
  if (f.integerValue != null) return parseInt(f.integerValue, 10) || 0;
  if (f.doubleValue  != null) return f.doubleValue || 0;
  return 0;
}

// Parse les entries d'un user et agrege le km sur periode
function sumKmSince(doc, sinceMs) {
  const entries = doc.fields?.entries?.mapValue?.fields || {};
  let total = 0;
  for (const dateKey in entries) {
    const d = Date.parse(dateKey);
    if (!d || d < sinceMs) continue;
    const e = entries[dateKey]?.mapValue?.fields || {};
    if (e?.done?.booleanValue !== true) continue;
    total += num(e.km);
  }
  return total;
}

function displayName(u) {
  // Pseudo custom prioritaire s'il est defini
  if (u.leaderboardPseudo && u.leaderboardPseudo.trim()) {
    return u.leaderboardPseudo.trim().slice(0, 24);
  }
  const n = (u.name || "").trim();
  if (!n || n === "Champion") return "Coureur " + (u.uid || "").slice(-4);
  const parts = n.split(/\s+/);
  const first = parts[0];
  const last  = parts[1] ? parts[1][0] + "." : "";
  return (first + (last ? " " + last : "")).slice(0, 24);
}

async function _handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();
  // Cache CDN 5 min — peu couteux et evite de scanner tous les users a chaque visite
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=60");

  const adminToken = await getAdminToken();
  if (!adminToken) return res.status(500).json({ error: "Config manquante" });

  const docs = await listUsers(adminToken);
  const now = Date.now();
  const sinceWeek  = now - WEEK_MS;
  const sinceMonth = now - MONTH_MS;

  const rows = docs.map((d) => {
    const u = parseUser(d);
    if (u.leaderboardOptIn === false) return null; // user opt-out
    const wk = sumKmSince(d, sinceWeek);
    const mo = sumKmSince(d, sinceMonth);
    return {
      name:    displayName(u),
      weekKm:  Math.round(wk * 10) / 10,
      monthKm: Math.round(mo * 10) / 10,
      totalKm: Math.round(u.statsKm * 10) / 10,
      streak:  u.statsStreak || 0,
      sessions: u.statsSessions || 0,
    };
  }).filter(r => r && (r.totalKm > 0 || r.weekKm > 0));

  const topN = (key, max = 50) =>
    [...rows].sort((a, b) => b[key] - a[key]).slice(0, max);

  res.status(200).json({
    updatedAt: now,
    week:    topN("weekKm"),
    month:   topN("monthKm"),
    total:   topN("totalKm"),
    streak:  topN("streak"),
    count:   rows.length,
  });
}

export default withSentry(_handler, { route: "leaderboard" });
