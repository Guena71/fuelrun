// Scraper du calendrier FFA → Firestore `races_auto`
// Étapes :
//   1. Scrape le listing FFA mois par mois (13 mois glissants)
//   2. Pour chaque event listé, calcule son ID (hash nom+date)
//   3. Pour les events NOUVEAUX (pas encore en DB), fetch la fiche détaillée
//      pour récupérer la vraie distance + dénivelé
//   4. Batch upsert Firestore races_auto
//   5. Supprime les courses passées
//
// Le cache (skip detail fetch pour events déjà en DB) rend le run hebdo léger :
// seulement les ~50-100 nouveaux events de la semaine déclenchent un fetch détail.

import crypto from "crypto";

const UA = "Mozilla/5.0 (compatible; FuelRunBot/1.0; +https://fuelrun.fr)";
const LISTING_BASE = "https://bases.athle.fr/asp.net/liste.aspx";
const DETAIL_BASE = "https://www.athle.fr";
const TIMEOUT_MS = 20000;
const DETAIL_CONCURRENCY = 20;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout " + ms + "ms")), ms)),
  ]);
}

function stripHtml(s) {
  if (!s) return "";
  return s.replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&([a-z]+);/gi, (m) => ({eacute:"é",egrave:"è",ecirc:"ê",agrave:"à",acirc:"â",ccedil:"ç",ocirc:"ô",ucirc:"û",icirc:"î",iuml:"ï",euml:"ë",uuml:"ü",oelig:"œ",quot:'"',apos:"'"}[m.slice(1,-1)] || m))
    .replace(/\s+/g, " ").trim();
}

function extractCity(lieuRaw) {
  const cleaned = stripHtml(lieuRaw);
  const m = cleaned.match(/^(.+?)\s+\d{3}\s*-/);
  return m ? m[1].trim() : cleaned.split(/\s{2,}/)[0].trim();
}

async function fetchMonth(year, month) {
  const lastDay = new Date(year, month, 0).getDate();
  const url = `${LISTING_BASE}?frmpostback=true&frmbase=calendrier&frmmode=1&frmespace=0` +
              `&frmdate_j1=01&frmdate_m1=${String(month).padStart(2,"0")}&frmdate_a1=${year}` +
              `&frmdate_j2=${lastDay}&frmdate_m2=${String(month).padStart(2,"0")}&frmdate_a2=${year}`;
  const r = await withTimeout(
    fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" } }),
    TIMEOUT_MS
  );
  if (!r.ok) throw new Error("FFA listing " + year + "-" + month + " HTTP " + r.status);
  return await r.text();
}

// Parse le HTML du listing : ligne du tableau calendrier avec date + fiche
function parseListing(html) {
  // Capture incluant le 9e <td> qui contient le lien fiche
  const rowRe = /<tr[^>]*><td><a[^>]*frmdate_j1=(\d+)[^>]*[Ff]rmdate_m1=(\d+)[^>]*frmdate_a1=(\d{4})[^>]*>[^<]+<\/a><\/td><td>([^<]+)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td><a href="(\/competitions\/[^"]+)"/g;
  const races = [];
  let m;
  while ((m = rowRe.exec(html)) !== null) {
    const date = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const name = stripHtml(m[4]);
    const type = stripHtml(m[6]);
    if (/Stade/i.test(type)) continue;
    if (!/Running|Trail|Marathon|Route|Hors\s*Stade|Course/i.test(type)) continue;
    // Skip kids/marche/relais dès le listing
    const lc = name.toLowerCase();
    if (/\b(enfant|kids?|baby|poussin|eveil|école|ecole)\b/.test(lc)) continue;
    if (/\b(marche|nordique|raquette|cyclisme|cyclo|vtt|swimrun|triathlon|aquathlon)\b/.test(lc)) continue;
    races.push({
      name,
      date,
      city: extractCity(m[5]),
      ficheUrl: DETAIL_BASE + m[9],
    });
  }
  return races;
}

function isTrailName(name) {
  return /\b(trail|ultra|sky\s?race|vertical\s+km|\bkv\b|raid)\b/i.test(name);
}

// Fallback quand la fiche détail FFA ne contient pas la distance parsable.
// Devine distance + type depuis le nom : "10 km de X", "Semi de X", "Marathon de X",
// "Trail X 42 km", etc.
function guessFromName(name) {
  if (!name) return null;
  const n = name.toLowerCase();
  const kmMatch = n.match(/(\d+(?:[.,]\d+)?)\s*km\b/);
  if (kmMatch) {
    const d = parseFloat(kmMatch[1].replace(",", "."));
    if (d >= 4 && d <= 300) return { dist: Math.round(d), type: isTrailName(name) ? "trail" : "route", denivM: null };
  }
  if (/\bmarathon\b/.test(n) && !/semi/.test(n)) return { dist: 42, type: isTrailName(name) ? "trail" : "route", denivM: null };
  if (/\bsemi(?:[-\s]?marathon)?\b/.test(n)) return { dist: 21, type: "route", denivM: null };
  return null;
}

// Parse la fiche détaillée pour extraire la distance + dénivelé.
// Format observé : "épreuves [heure -] [nom épreuve] - [type] [CAT/CAT] - DIST m / DENIV m D+ / EFFORT m effort"
function parseFicheDetail(html, eventName) {
  const i = html.toLowerCase().indexOf("épreuve");
  if (i < 0) return null;
  const block = stripHtml(html.substring(i, i + 6000));
  const epreuves = [];
  const re = /(\d+(?:[.,]\d+)?)\s*m(?:\s*\/\s*(\d+(?:[.,]\d+)?)\s*m\s*D\+)?/gi;
  let m;
  while ((m = re.exec(block)) !== null) {
    const dist_m = parseFloat(m[1].replace(",", "."));
    const denivM = m[2] ? parseFloat(m[2].replace(",", ".")) : null;
    if (dist_m < 4000 || dist_m > 300000) continue;
    epreuves.push({ dist_m, denivM });
  }
  if (epreuves.length === 0) return null;
  const main = epreuves.reduce((a, b) => (b.dist_m > a.dist_m ? b : a));
  // Type : trail si le nom le dit OU si dénivelé significatif
  const isTrail = isTrailName(eventName || "") || (main.denivM !== null && main.denivM > 200);
  return {
    dist: Math.round(main.dist_m / 1000),
    type: isTrail ? "trail" : "route",
    denivM: main.denivM,
  };
}

async function fetchDetail(url) {
  try {
    const r = await withTimeout(
      fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" } }),
      TIMEOUT_MS
    );
    if (!r.ok) return null;
    return await r.text();
  } catch (_) {
    return null;
  }
}

// Pool de promesses avec concurrence limitée
async function withConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const i = idx++;
      try { results[i] = await worker(items[i], i); }
      catch (e) { results[i] = null; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, next));
  return results;
}

function raceDocId(name, date) {
  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "_" + date;
  return crypto.createHash("sha1").update(key).digest("hex").slice(0, 24);
}

function toFirestoreFields(r) {
  const f = {
    name:   { stringValue: r.name },
    date:   { stringValue: r.date },
    dist:   { integerValue: String(r.dist) },
    type:   { stringValue: r.type },
    city:   { stringValue: r.city || "" },
    source: { stringValue: "ffa" },
    scrapedAt: { timestampValue: new Date().toISOString() },
  };
  if (r.denivM !== null && r.denivM !== undefined) {
    f.denivM = { integerValue: String(r.denivM) };
  }
  return f;
}

async function batchCommit(projectId, adminToken, writes) {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit`;
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + adminToken, "Content-Type": "application/json" },
    body: JSON.stringify({ writes }),
  });
  if (!r.ok) {
    const txt = await r.text();
    throw new Error("Firestore commit " + r.status + ": " + txt.slice(0, 300));
  }
  return await r.json();
}

// Liste les IDs déjà présents en Firestore races_auto (pour skip le fetch détail si déjà connu)
async function listExistingIds(projectId, adminToken) {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/races_auto?pageSize=300&mask.fieldPaths=date`;
  const map = new Map(); // docId -> date
  let pageToken = null;
  let pages = 0;
  do {
    const url = baseUrl + (pageToken ? "&pageToken=" + pageToken : "");
    const r = await fetch(url, { headers: { Authorization: "Bearer " + adminToken } });
    if (!r.ok) break;
    const data = await r.json();
    if (data.documents) {
      for (const doc of data.documents) {
        const id = doc.name.split("/").pop();
        const date = doc.fields?.date?.stringValue || null;
        map.set(id, date);
      }
    }
    pageToken = data.nextPageToken || null;
    pages++;
  } while (pageToken && pages < 20);
  return map;
}

// Supprime : (a) les courses dont la date est passée, et (b) les orphelines
// — docs en DB qui ne sont plus listées côté FFA (ex : date FFA corrigée,
// évènement retiré). Pour éviter un purge massif en cas de listing partiel,
// safeOrphans doit valoir true (passé par l'appelant quand aucun mois n'a
// échoué). listedIds = Set des docIds présents dans le listing courant.
async function cleanupStaleRaces(projectId, adminToken, existing, listedIds, safeOrphans) {
  const today = new Date().toISOString().slice(0, 10);
  const toDelete = [];
  let past = 0, orphans = 0;
  for (const [id, date] of existing.entries()) {
    if (date && date < today) {
      toDelete.push(`projects/${projectId}/databases/(default)/documents/races_auto/${id}`);
      past++;
    } else if (safeOrphans && !listedIds.has(id)) {
      toDelete.push(`projects/${projectId}/databases/(default)/documents/races_auto/${id}`);
      orphans++;
    }
  }
  let deleted = 0;
  for (let i = 0; i < toDelete.length; i += 400) {
    const chunk = toDelete.slice(i, i + 400);
    const writes = chunk.map((name) => ({ delete: name }));
    try { await batchCommit(projectId, adminToken, writes); deleted += chunk.length; }
    catch (e) { console.error("delete chunk error", e.message); }
  }
  return { deleted, past, orphans };
}

// Point d'entrée. Si onProgress fourni, callback appelé périodiquement.
export async function scrapeAndStoreFFA(adminToken, onProgress) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID manquant");
  const log = onProgress || (() => {});

  // 1) Fetch listings (13 mois glissants)
  const today = new Date();
  const months = [];
  for (let i = 0; i < 13; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  log("step 1/4: fetch listings (" + months.length + " months)");
  const listingResults = await Promise.allSettled(
    months.map((t) => fetchMonth(t.year, t.month).then(parseListing))
  );

  const allListed = [];
  const seen = new Set();
  let listingErrors = 0;
  listingResults.forEach((res, i) => {
    if (res.status === "rejected") { listingErrors++; console.error("listing fail", months[i], res.reason.message); return; }
    for (const r of res.value) {
      const k = r.name.toLowerCase().replace(/[^a-z0-9]+/g, "") + "_" + r.date;
      if (seen.has(k)) continue;
      seen.add(k);
      allListed.push(r);
    }
  });
  log("  listed " + allListed.length + " events (" + listingErrors + " month errors)");

  // 2) Garde uniquement les courses futures
  const todayIso = today.toISOString().slice(0, 10);
  const future = allListed.filter((r) => r.date >= todayIso);
  log("  future events: " + future.length);

  // 3) Cache hit : skip détail pour events déjà en DB
  log("step 2/4: read existing Firestore IDs");
  const existing = await listExistingIds(projectId, adminToken);
  log("  existing in DB: " + existing.size);

  const toFetch = [];
  const fromCache = [];
  for (const r of future) {
    const id = raceDocId(r.name, r.date);
    if (existing.has(id)) fromCache.push(r);
    else toFetch.push({ ...r, id });
  }
  log("  cache hit: " + fromCache.length + ", to fetch: " + toFetch.length);

  // 4) Fetch fiches détaillées en parallèle
  log("step 3/4: fetch " + toFetch.length + " detail pages (parallel " + DETAIL_CONCURRENCY + ")");
  const t0 = Date.now();
  const enriched = await withConcurrency(toFetch, DETAIL_CONCURRENCY, async (r) => {
    const html = await fetchDetail(r.ficheUrl);
    // Essaie la fiche détail, puis un fallback basé sur le nom si la fiche KO
    const parsed = (html && parseFicheDetail(html, r.name)) || guessFromName(r.name);
    if (!parsed) return null;
    return { name: r.name, date: r.date, city: r.city, dist: parsed.dist, type: parsed.type, denivM: parsed.denivM };
  });
  const validNew = enriched.filter(Boolean);
  log("  enriched OK: " + validNew.length + "/" + toFetch.length + " in " + (Date.now() - t0) + "ms");

  // 5) Batch writes Firestore (par 400)
  log("step 4/4: write " + validNew.length + " new docs to Firestore");
  let written = 0;
  for (let i = 0; i < validNew.length; i += 400) {
    const chunk = validNew.slice(i, i + 400);
    const writes = chunk.map((r) => ({
      update: {
        name: `projects/${projectId}/databases/(default)/documents/races_auto/${raceDocId(r.name, r.date)}`,
        fields: toFirestoreFields(r),
      },
    }));
    try { await batchCommit(projectId, adminToken, writes); written += chunk.length; }
    catch (e) { console.error("write chunk error", e.message); }
  }

  // 6) Cleanup : passées + orphelines (si listing complet)
  log("cleanup: delete past + orphan races");
  const listedIds = new Set(future.map((r) => raceDocId(r.name, r.date)));
  const safeOrphans = listingErrors === 0;
  const cleanup = await cleanupStaleRaces(projectId, adminToken, existing, listedIds, safeOrphans);
  log("  deleted " + cleanup.deleted + " (past: " + cleanup.past + ", orphans: " + cleanup.orphans + ", safeOrphans=" + safeOrphans + ")");

  return {
    listingErrors,
    listed: allListed.length,
    future: future.length,
    cacheHit: fromCache.length,
    fetched: toFetch.length,
    enriched: validNew.length,
    written,
    deletedPast: cleanup.past,
    deletedOrphans: cleanup.orphans,
  };
}
