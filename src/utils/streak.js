// Streak fragile — mécanique avec freeze tokens.
// Un freeze permet de "sauver" un jour manqué (au lieu de tout perdre).
// Les jours de repos planifiés par le programme ne consomment pas de freeze.

function dayKey(d) { return new Date(d).toDateString(); }
function ymdKey(d) {
  d = new Date(d);
  return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
}

// Construit un Set des YMD où le plan a programmé un repos
function getPlannedRestDays(planWeeks) {
  var set = new Set();
  (planWeeks || []).forEach(function(w) {
    (w.sessions || []).forEach(function(s) {
      if (s && s.type === "rest" && s.date) set.add(ymdKey(s.date));
    });
  });
  return set;
}

// Calcule la streak — consécutif strict (séances validées + rest planifiés).
// Les freezes ne sont PAS auto-consommés ici : ils restent dans la banque de
// l'utilisateur, visibles, prêts à être utilisés explicitement (Phase 2).
//
// Retourne { streak, freezesRemaining } où freezesRemaining = banque persistée.
export function calcStreakFragile(entries, planWeeks, availableFreezes) {
  var avail = (availableFreezes == null) ? 2 : availableFreezes;
  var restDays = getPlannedRestDays(planWeeks);
  var s = 0;
  var d = new Date(); d.setHours(0, 0, 0, 0);
  // Si aujourd'hui pas encore validé, on démarre la marche depuis hier
  if (!(entries && entries[dayKey(d)] && entries[dayKey(d)].done)) {
    d.setDate(d.getDate() - 1);
  }
  for (var i = 0; i < 365; i++) {
    var k = dayKey(d);
    var ymd = ymdKey(d);
    if (entries && entries[k] && entries[k].done) {
      s++;
    } else if (restDays.has(ymd)) {
      // rest planifié → on saute sans casser ni compter
    } else {
      // gap non sauvé → fin de la streak
      break;
    }
    d.setDate(d.getDate() - 1);
  }
  return {
    streak: s,
    freezesRemaining: avail,
  };
}

// Calcule combien de freezes l'utilisateur a gagnés en plus (1 par palier de 7 jours
// atteint depuis previousEarned). Cap à 3 freezes max stockés (anti-stockpiling).
export var MAX_FREEZES = 3;
export function freezesEarnedDelta(streak, previousEarnedCount) {
  var milestone = Math.floor(streak / 7);
  return Math.max(0, milestone - (previousEarnedCount || 0));
}
