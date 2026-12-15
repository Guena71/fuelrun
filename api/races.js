// Vercel serverless function — retourne la liste des courses.
// Fusionne : Google Sheet (curation manuelle, optionnel) + Firestore `races_auto` (FFA, scrapé hebdo).
// Cache en mémoire 1h.
import { getAdminToken } from "./_firestore.js";
import { withSentry } from "./_sentry.js";

var cache = { data: null, ts: 0 };
var TTL = 60 * 60 * 1000;

function parseCsv(text) {
  var lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  var headers = lines[0].split(",").map(function(h) { return h.trim().replace(/^"|"$/g, ""); });
  return lines.slice(1).map(function(line) {
    var cols = [], cur = "", inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) { cols.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    cols.push(cur.trim());
    var obj = {};
    headers.forEach(function(h, i) {
      obj[h] = (cols[i] || "").replace(/^"|"$/g, "").trim();
    });
    return obj;
  });
}

function rowToRace(row, idx) {
  if (!row.name || !row.date) return null;
  return {
    id: parseInt(row.id) || (1000 + idx),
    name: row.name,
    dist: parseFloat(row.dist) || 10,
    type: row.type === "trail" ? "trail" : "route",
    date: row.date,
    city: row.city || "",
    lat: parseFloat(row.lat) || null,
    lng: parseFloat(row.lng) || null,
    star: row.star === "true" || row.star === "1" || row.star === "TRUE",
  };
}

async function fetchSheetRaces() {
  var url = process.env.RACES_SHEET_URL;
  if (!url) return [];
  try {
    var r = await fetch(url);
    if (!r.ok) return [];
    var text = await r.text();
    return parseCsv(text).map(rowToRace).filter(Boolean);
  } catch (e) {
    return [];
  }
}

function docToRace(doc, idx) {
  var f = doc.fields || {};
  function s(k) { return (f[k] && f[k].stringValue) || ""; }
  function n(k) {
    if (!f[k]) return null;
    if (f[k].integerValue != null) return parseInt(f[k].integerValue, 10);
    if (f[k].doubleValue != null) return f[k].doubleValue;
    return null;
  }
  var name = s("name"), date = s("date");
  if (!name || !date) return null;
  return {
    id: 2000 + idx,
    name: name,
    dist: n("dist") || 10,
    type: s("type") === "trail" ? "trail" : "route",
    date: date,
    city: s("city"),
    lat: null,
    lng: null,
    star: false,
    denivM: n("denivM"),
    source: s("source") || "ffa",
  };
}

async function fetchAutoRaces() {
  var projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) return [];
  try {
    var token = await getAdminToken();
    if (!token) return [];
    var races = [];
    var pageToken = null, pages = 0;
    do {
      var url = "https://firestore.googleapis.com/v1/projects/" + projectId +
                "/databases/(default)/documents/races_auto?pageSize=300" +
                (pageToken ? "&pageToken=" + pageToken : "");
      var r = await fetch(url, { headers: { Authorization: "Bearer " + token } });
      if (!r.ok) break;
      var data = await r.json();
      if (data.documents) {
        data.documents.forEach(function(doc) {
          var race = docToRace(doc, races.length);
          if (race) races.push(race);
        });
      }
      pageToken = data.nextPageToken || null;
      pages++;
    } while (pageToken && pages < 10);
    return races;
  } catch (e) {
    return [];
  }
}

function dedup(races) {
  var seen = {};
  var out = [];
  races.forEach(function(r) {
    var key = r.name.toLowerCase().replace(/[^a-z0-9]+/g, "") + "_" + r.date;
    if (seen[key]) return;
    seen[key] = true;
    out.push(r);
  });
  return out;
}

async function _handler(_req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (cache.data && Date.now() - cache.ts < TTL) {
    return res.status(200).json(cache.data);
  }
  try {
    var results = await Promise.all([fetchSheetRaces(), fetchAutoRaces()]);
    var sheetRaces = results[0];
    var autoRaces = results[1];
    // Sheet en premier (curation prime sur l'auto-scrape)
    var all = dedup(sheetRaces.concat(autoRaces));
    var today = new Date().toISOString().slice(0, 10);
    var races = all.filter(function(r) { return r && r.date >= today; });
    cache = { data: races, ts: Date.now() };
    return res.status(200).json(races);
  } catch (e) {
    return res.status(200).json([]);
  }
}


export default withSentry(_handler, { route: "races" });
