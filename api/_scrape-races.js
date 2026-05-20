// Scraper Klikego + Finishers → Firestore collection `races_auto`
// Lancé depuis cron-weekly.js. Best-effort : un échec ne doit pas faire planter le cron.
//
// Stratégie d'extraction (du plus fiable au plus fragile) :
//   1. JSON-LD schema.org/Event embarqué dans le HTML (la plupart des plateformes en publient)
//   2. Microdata itemtype="...Event"
//   3. Regex de secours sur balises spécifiques (selectors à ajuster après 1er run)
//
// Env vars optionnelles :
//   KLIKEGO_SEARCH_URLS  liste séparée par virgules de pages à scraper (défaut: /recherche?type=running)
//   FINISHERS_SEARCH_URLS liste séparée par virgules (défaut: page trail)
//   SCRAPE_LIMIT_PER_SOURCE  nb max d'événements pris par source (défaut 50)

import crypto from "crypto";

const UA = "Mozilla/5.0 (compatible; FuelRunBot/1.0; +https://fuelrun.fr)";
const TIMEOUT_MS = 15000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error("timeout " + ms + "ms")), ms)),
  ]);
}

async function fetchHtml(url) {
  const r = await withTimeout(
    fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,*/*" } }),
    TIMEOUT_MS
  );
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url);
  return await r.text();
}

// Extrait les blocs JSON-LD schema.org/Event d'une page HTML
function extractJsonLdEvents(html) {
  const events = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      const txt = m[1].trim();
      if (!txt) continue;
      const json = JSON.parse(txt);
      const collect = (item) => {
        if (!item || typeof item !== "object") return;
        const t = item["@type"];
        const isEvent =
          t === "Event" ||
          t === "SportsEvent" ||
          (Array.isArray(t) && (t.includes("Event") || t.includes("SportsEvent")));
        if (isEvent) events.push(item);
        if (item["@graph"] && Array.isArray(item["@graph"])) {
          item["@graph"].forEach(collect);
        }
      };
      if (Array.isArray(json)) json.forEach(collect);
      else collect(json);
    } catch (_) {
      // JSON-LD invalide → on ignore
    }
  }
  return events;
}

// Normalise un événement JSON-LD vers le schéma FuelRun
function normalizeEvent(ev, source) {
  const name = (ev.name || "").trim();
  const startDate = ev.startDate || ev.startTime || null;
  if (!name || !startDate) return null;

  const date = String(startDate).slice(0, 10); // YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  // Type : trail vs route depuis le nom
  const lc = name.toLowerCase();
  const isTrail =
    lc.includes("trail") ||
    lc.includes("ultra") ||
    lc.includes("skyrace") ||
    lc.includes("montagne") ||
    lc.includes("vertical");

  // Distance : heuristique sur le nom (10km, 21km, semi, marathon, etc.)
  let dist = 10;
  const km = lc.match(/(\d{1,3})\s*(?:km|k\b)/);
  if (km) dist = parseInt(km[1], 10);
  else if (lc.includes("marathon") && !lc.includes("semi") && !lc.includes("demi")) dist = 42;
  else if (lc.includes("semi") || lc.includes("demi-marathon") || lc.includes("21,1")) dist = 21;
  else if (lc.includes(" 5 km") || lc.endsWith(" 5km") || lc.includes(" 5k ")) dist = 5;

  // Lieu
  let city = "";
  let lat = null;
  let lng = null;
  const loc = ev.location;
  if (loc && typeof loc === "object") {
    const l = Array.isArray(loc) ? loc[0] : loc;
    if (l) {
      const addr = l.address;
      if (typeof addr === "string") city = addr;
      else if (addr && typeof addr === "object") {
        city = addr.addressLocality || addr.addressRegion || "";
      }
      if (l.name && !city) city = l.name;
      if (l.geo && typeof l.geo === "object") {
        lat = parseFloat(l.geo.latitude) || null;
        lng = parseFloat(l.geo.longitude) || null;
      }
    }
  }

  // URL d'inscription
  let regUrl = ev.url || (ev.offers && ev.offers.url) || "";
  if (Array.isArray(ev.offers) && ev.offers[0]) regUrl = regUrl || ev.offers[0].url;

  return {
    name,
    date,
    dist,
    type: isTrail ? "trail" : "route",
    city: String(city).slice(0, 80),
    lat,
    lng,
    regUrl: String(regUrl || "").slice(0, 500),
    source,
  };
}

async function scrapeSource(urls, label) {
  const out = [];
  const limit = parseInt(process.env.SCRAPE_LIMIT_PER_SOURCE || "50", 10);
  for (const url of urls) {
    try {
      const html = await fetchHtml(url);
      const events = extractJsonLdEvents(html);
      for (const ev of events) {
        const r = normalizeEvent(ev, label);
        if (r) out.push(r);
        if (out.length >= limit) break;
      }
      if (out.length >= limit) break;
    } catch (e) {
      console.error("scrape " + label + " error", url, e.message);
    }
  }
  return out;
}

// ID déterministe pour dédup : hash sur nom normalisé + date
function raceDocId(r) {
  const key = r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "_" + r.date;
  return crypto.createHash("sha1").update(key).digest("hex").slice(0, 24);
}

function toFirestoreFields(r) {
  const f = {
    name: { stringValue: r.name },
    date: { stringValue: r.date },
    dist: { integerValue: String(r.dist) },
    type: { stringValue: r.type },
    city: { stringValue: r.city || "" },
    regUrl: { stringValue: r.regUrl || "" },
    source: { stringValue: r.source },
    scrapedAt: { timestampValue: new Date().toISOString() },
  };
  if (r.lat !== null && !isNaN(r.lat)) f.lat = { doubleValue: r.lat };
  if (r.lng !== null && !isNaN(r.lng)) f.lng = { doubleValue: r.lng };
  return f;
}

async function writeRacesToFirestore(adminToken, races) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const today = new Date().toISOString().slice(0, 10);
  let written = 0;
  let skipped = 0;

  for (const r of races) {
    if (r.date < today) { skipped++; continue; }
    const id = raceDocId(r);
    const url =
      `https://firestore.googleapis.com/v1/projects/${projectId}` +
      `/databases/(default)/documents/races_auto/${id}`;
    try {
      const resp = await fetch(url, {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + adminToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields: toFirestoreFields(r) }),
      });
      if (resp.ok) written++;
      else {
        const txt = await resp.text();
        console.error("firestore write fail", id, resp.status, txt.slice(0, 200));
      }
    } catch (e) {
      console.error("firestore write error", id, e.message);
    }
  }
  return { written, skipped };
}

const DEFAULT_KLIKEGO = [
  "https://www.klikego.com/recherche?type=running",
  "https://www.klikego.com/recherche?type=trail",
];
const DEFAULT_FINISHERS = [
  "https://finishers.com/fr/recherche?q=trail",
];

export async function scrapeAndStoreRaces(adminToken) {
  const klikegoUrls = (process.env.KLIKEGO_SEARCH_URLS || DEFAULT_KLIKEGO.join(","))
    .split(",").map((s) => s.trim()).filter(Boolean);
  const finishersUrls = (process.env.FINISHERS_SEARCH_URLS || DEFAULT_FINISHERS.join(","))
    .split(",").map((s) => s.trim()).filter(Boolean);

  const [klikego, finishers] = await Promise.all([
    scrapeSource(klikegoUrls, "klikego"),
    scrapeSource(finishersUrls, "finishers"),
  ]);

  // Dédup intra-batch par nom+date (les deux sources peuvent référencer la même course)
  const seen = new Set();
  const merged = [];
  for (const r of [...klikego, ...finishers]) {
    const k = r.name.toLowerCase().replace(/[^a-z0-9]+/g, "") + "_" + r.date;
    if (seen.has(k)) continue;
    seen.add(k);
    merged.push(r);
  }

  const { written, skipped } = await writeRacesToFirestore(adminToken, merged);
  return {
    klikego: klikego.length,
    finishers: finishers.length,
    merged: merged.length,
    written,
    skipped,
  };
}
