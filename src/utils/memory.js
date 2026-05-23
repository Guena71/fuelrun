// Coach à mémoire — analyse les sessions passées et génère des insights contextuels.
// Pas de gamification, juste de la donnée intelligente surfacée au bon moment.

function entryDate(key) { return new Date(key); }
function entryPaceSec(e) {
  var km = parseFloat(e.km); var min = parseFloat(e.min);
  if (!km || km <= 0 || !min || min <= 0) return null;
  return Math.round((min * 60) / km);
}
function fmtPace(sec) {
  if (sec == null) return "—";
  var m = Math.floor(sec / 60); var s = sec % 60;
  return m + ":" + (s < 10 ? "0" : "") + s;
}
function fmtDelta(sec) {
  if (sec == null) return "";
  var abs = Math.abs(sec);
  return (sec >= 0 ? "+" : "−") + abs + "s/km";
}

// Liste des séances DONE triées par date (la + récente d'abord)
function doneEntries(entries) {
  var list = [];
  Object.entries(entries || {}).forEach(function (pair) {
    if (pair[1] && pair[1].done) list.push({ key: pair[0], date: entryDate(pair[0]), data: pair[1] });
  });
  list.sort(function (a, b) { return b.date - a.date; });
  return list;
}

// ─── INSIGHTS ────────────────────────────────────────────────────────────────

// Allure moyenne des N dernières sorties avec allure mesurable
function avgPaceLastN(done, n) {
  var paces = [];
  for (var i = 0; i < done.length && paces.length < n; i++) {
    var p = entryPaceSec(done[i].data);
    if (p != null) paces.push(p);
  }
  if (paces.length < 2) return null;
  return { avg: Math.round(paces.reduce(function (a, b) { return a + b; }, 0) / paces.length), count: paces.length };
}

// RPE moyen des N dernières sorties
function avgRpeLastN(done, n) {
  var rpes = [];
  for (var i = 0; i < Math.min(n, done.length); i++) {
    var r = parseFloat(done[i].data.rpe);
    if (!isNaN(r)) rpes.push(r);
  }
  if (rpes.length < 2) return null;
  return Math.round((rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length) * 10) / 10;
}

// Jours depuis la dernière séance
function daysSinceLast(done) {
  if (!done.length) return null;
  var last = done[0].date; last.setHours(0, 0, 0, 0);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((today - last) / 86400000);
}

// Meilleur jour de la semaine (allure la + rapide)
function bestWeekday(done) {
  var byDay = {}; // 0=dim, 1=lun...
  done.forEach(function (e) {
    var p = entryPaceSec(e.data);
    if (p == null) return;
    var d = e.date.getDay();
    if (!byDay[d]) byDay[d] = [];
    byDay[d].push(p);
  });
  var days = Object.keys(byDay).filter(function (d) { return byDay[d].length >= 2; });
  if (days.length < 2) return null;
  var sorted = days.map(function (d) {
    var avg = byDay[d].reduce(function (a, b) { return a + b; }, 0) / byDay[d].length;
    return { day: parseInt(d), avg: Math.round(avg), count: byDay[d].length };
  }).sort(function (a, b) { return a.avg - b.avg; });
  return { fast: sorted[0], slow: sorted[sorted.length - 1] };
}

// Progression : moyenne 5 récents vs 10 d'avant
function progressTrend(done) {
  var paces = done.map(function (e) { return entryPaceSec(e.data); }).filter(function (p) { return p != null; });
  if (paces.length < 8) return null;
  var recent = paces.slice(0, 5);
  var older = paces.slice(5, 15);
  if (older.length < 3) return null;
  var recentAvg = recent.reduce(function (a, b) { return a + b; }, 0) / recent.length;
  var olderAvg = older.reduce(function (a, b) { return a + b; }, 0) / older.length;
  return Math.round(recentAvg - olderAvg); // négatif = + rapide
}

// ─── SÉLECTION DE L'INSIGHT LE PLUS PERTINENT ──────────────────────────────

var DAY_NAMES = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

// Retourne { icon, text, tone } ou null si pas assez de data
export function pickInsight(entries, nextSess) {
  var done = doneEntries(entries);
  if (done.length < 2) return null;

  var since = daysSinceLast(done);
  var avgRpe = avgRpeLastN(done, 3);
  var avgPace = avgPaceLastN(done, 5);
  var trend = progressTrend(done);
  var weekday = bestWeekday(done);

  // 1) Reprise après gap : prioritaire si > 5j
  if (since != null && since >= 5) {
    return {
      icon: "🌱",
      text: "Tu n'as pas couru depuis " + since + " jours. Démarre 20-30s/km plus lent que d'habitude pour réveiller les jambes en douceur.",
      tone: "soft",
    };
  }

  // 2) Surentraînement : RPE moyen élevé
  if (avgRpe != null && avgRpe >= 7) {
    return {
      icon: "⚠️",
      text: "Tes 3 dernières séances : effort moyen " + avgRpe + "/10. Une sortie facile (RPE ≤ 5) aujourd'hui te fera du bien.",
      tone: "warn",
    };
  }

  // 3) Progression : trend récent + rapide que l'historique
  if (trend != null && trend <= -8) {
    return {
      icon: "📈",
      text: "Tes 5 dernières sorties : " + Math.abs(trend) + "s/km plus rapide que ton historique. Tu progresses — capitalise sans te griller.",
      tone: "good",
    };
  }

  // 4) Allure moyenne vs cible séance prévue
  if (avgPace && nextSess && nextSess.pace) {
    var paceParts = String(nextSess.pace).split(":");
    var targetSec = (parseInt(paceParts[0]) || 0) * 60 + (parseInt(paceParts[1]) || 0);
    if (targetSec > 0) {
      var delta = avgPace.avg - targetSec;
      if (Math.abs(delta) >= 5) {
        return {
          icon: "🎯",
          text: "Moyenne " + avgPace.count + " dernières : " + fmtPace(avgPace.avg) + "/km. Cible aujourd'hui " + nextSess.pace + "/km (" + fmtDelta(-delta) + "). " +
                (delta > 0 ? "Cap atteignable." : "Tu peux pousser un peu plus aujourd'hui."),
          tone: "info",
        };
      }
    }
  }

  // 5) Pattern jour de la semaine
  if (weekday && weekday.fast.count >= 3 && (weekday.slow.avg - weekday.fast.avg) >= 10) {
    var today = new Date().getDay();
    if (today === weekday.fast.day) {
      return {
        icon: "⚡",
        text: "Le " + DAY_NAMES[today] + " est ton meilleur jour : " + fmtPace(weekday.fast.avg) + "/km en moyenne. Profite-en.",
        tone: "good",
      };
    }
  }

  // 6) Fallback : récap simple
  if (avgPace) {
    return {
      icon: "🧠",
      text: "Tes " + avgPace.count + " dernières sorties : allure moyenne " + fmtPace(avgPace.avg) + "/km.",
      tone: "info",
    };
  }

  return null;
}
