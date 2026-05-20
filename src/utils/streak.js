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

// Calcule la streak avec freezes.
// Marche en arrière depuis aujourd'hui (ou hier si pas encore validé) :
//   - séance validée    → streak++ continue
//   - jour de repos     → skip (ni cassure ni count)
//   - jour manqué + freeze dispo → consomme, streak++ continue
//   - jour manqué + 0 freeze     → break
//
// Retourne { streak, freezesUsed, freezesRemaining }
export function calcStreakFragile(entries, planWeeks, availableFreezes) {
  var avail = (availableFreezes == null) ? 2 : availableFreezes;
  var restDays = getPlannedRestDays(planWeeks);
  var s = 0;
  var freezesUsed = 0;
  var d = new Date(); d.setHours(0, 0, 0, 0);
  // Si aujourd'hui pas encore validé, on démarre la marche depuis hier
  // (sinon on afficherait 0 dès le matin alors que la streak est en cours)
  if (!(entries && entries[dayKey(d)] && entries[dayKey(d)].done)) {
    d.setDate(d.getDate() - 1);
  }
  // Garde-fou : 365 jours max pour éviter boucle infinie
  for (var i = 0; i < 365; i++) {
    var k = dayKey(d);
    var ymd = ymdKey(d);
    if (entries && entries[k] && entries[k].done) {
      s++;
    } else if (restDays.has(ymd)) {
      // rest planifié → on saute sans casser ni compter
    } else if (freezesUsed < avail) {
      freezesUsed++;
      s++;
    } else {
      break;
    }
    d.setDate(d.getDate() - 1);
  }
  return {
    streak: s,
    freezesUsed: freezesUsed,
    freezesRemaining: Math.max(0, avail - freezesUsed),
  };
}

// Calcule combien de freezes l'utilisateur a gagnés en plus (1 par palier de 7 jours
// atteint depuis previousEarned). Cap à 3 freezes max stockés (anti-stockpiling).
export var MAX_FREEZES = 3;
export function freezesEarnedDelta(streak, previousEarnedCount) {
  var milestone = Math.floor(streak / 7);
  return Math.max(0, milestone - (previousEarnedCount || 0));
}
