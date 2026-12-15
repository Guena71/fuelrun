// Checklist d'onboarding : 3 étapes clés pour engager les nouveaux users
//   1) Choisir une course objectif  → /courses
//   2) Valider sa 1re séance        → /training (ou scroll vers la carte)
//   3) Activer les notifications    → prompt push
// Disparaît quand les 3 sont faites OU quand l'utilisateur ferme (localStorage).
import { useState } from "react";
import { SURF, SURF2, BORD, TXT, SUB, MUT, OR, GR } from "../data/constants.js";
import { ls, lsSet } from "../utils/storage.js";

var DISMISS_KEY = "fr_onboarding_dismissed";

function Step(props) {
  var done = props.done;
  return (
    <div onClick={done ? null : props.onClick} style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "10px 12px", borderRadius: 10,
      background: done ? GR + "10" : SURF2,
      border: "1px solid " + (done ? GR + "33" : BORD),
      cursor: done ? "default" : "pointer",
      opacity: done ? 0.75 : 1,
      transition: "background 180ms",
    }}>
      <div style={{
        width: 22, height: 22, borderRadius: "50%",
        background: done ? GR : "transparent",
        border: "1.5px solid " + (done ? GR : MUT),
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0, fontSize: 13, fontWeight: 800, color: "#fff",
      }}>{done ? "✓" : ""}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: done ? SUB : TXT, textDecoration: done ? "line-through" : "none" }}>{props.label}</div>
        {!done && props.hint ? <div style={{ fontSize: 11, color: MUT, marginTop: 2 }}>{props.hint}</div> : null}
      </div>
      {!done ? <div style={{ fontSize: 16, color: OR, flexShrink: 0 }}>›</div> : null}
    </div>
  );
}

export function OnboardingChecklist(p) {
  var [dismissed, setDismissed] = useState(function () { return !!ls(DISMISS_KEY, false); });

  var hasRace = !!p.race;
  var firstSessionDone = (function () {
    if (!p.entries) return false;
    var keys = Object.keys(p.entries);
    for (var i = 0; i < keys.length; i++) {
      if (p.entries[keys[i]] && p.entries[keys[i]].done) return true;
    }
    return false;
  })();
  var pushOn = !!p.pushEnabled;
  var allDone = hasRace && firstSessionDone && pushOn;

  if (allDone || dismissed) return null;

  function dismiss() { lsSet(DISMISS_KEY, true); setDismissed(true); }

  var doneCount = (hasRace ? 1 : 0) + (firstSessionDone ? 1 : 0) + (pushOn ? 1 : 0);

  return (
    <div style={{
      margin: "0 16px 16px", padding: 14,
      borderRadius: 14, background: SURF,
      border: "1px solid " + OR + "33",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: OR, textTransform: "uppercase", letterSpacing: 1 }}>
            Pour bien démarrer
          </div>
          <div style={{ fontSize: 11, color: MUT, marginTop: 2 }}>
            {doneCount}/3 étapes
          </div>
        </div>
        <button onClick={dismiss} title="Cacher" style={{
          width: 24, height: 24, borderRadius: "50%",
          background: "transparent", border: "none",
          color: MUT, fontSize: 16, cursor: "pointer",
          fontFamily: "inherit",
        }}>×</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Step
          done={hasRace}
          label="Choisir une course objectif"
          hint="Le plan s'adapte à ta date et distance"
          onClick={p.onGoToCourses}
        />
        <Step
          done={firstSessionDone}
          label="Valider ta 1re séance"
          hint="Marque une sortie comme faite pour débloquer ta série"
          onClick={p.onGoToTraining}
        />
        <Step
          done={pushOn}
          label="Activer les notifications"
          hint="Rappel discret pour tes séances clés"
          onClick={p.onEnablePush}
        />
      </div>
    </div>
  );
}
