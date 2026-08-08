import { useState, useEffect } from "react";
import { OR, BORD } from "../data/constants.js";

// Bulle flottante qui propose d'installer FuelRun comme app native.
// - Chrome / Android : utilise l'event beforeinstallprompt (install natif)
// - iOS Safari : affiche les instructions manuelles (Share → Sur l'écran d'accueil)
// Cachée si déjà installée (display-mode: standalone) ou si dismissée pour cette session.
export function InstallPrompt() {
  var [deferredEvent, setDeferredEvent] = useState(null);
  var [open, setOpen] = useState(false);
  var [dismissed, setDismissed] = useState(
    sessionStorage.getItem("fr_install_dismissed") === "1"
  );

  // Détecte iOS Safari (qui ne supporte pas beforeinstallprompt mais accepte les PWA via Share)
  var isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  var isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone);

  useEffect(function () {
    function handler(e) {
      e.preventDefault();
      setDeferredEvent(e);
    }
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", function () {
      setDeferredEvent(null);
      setDismissed(true);
    });
    return function () {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  if (isStandalone || dismissed) return null;
  // Sur navigateur desktop non-Chromium, l'event n'arrive jamais → on ne montre rien
  if (!isIOS && !deferredEvent) return null;

  function installAndroid() {
    if (!deferredEvent) return;
    deferredEvent.prompt();
    deferredEvent.userChoice.then(function (choice) {
      if (choice.outcome === "accepted") {
        setDeferredEvent(null);
        setDismissed(true);
      }
    });
  }

  function dismiss() {
    sessionStorage.setItem("fr_install_dismissed", "1");
    setDismissed(true);
  }

  var bottomPos = "calc(92px + env(safe-area-inset-bottom, 0px))";

  if (!open) {
    return (
      <button
        onClick={function () { setOpen(true); }}
        aria-label="Installer FuelRun"
        style={{ position: "fixed", bottom: bottomPos, left: 16, zIndex: 120, height: 40, padding: "0 14px", borderRadius: 20, background: OR, border: "none", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(255,90,31,.4)", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 }}
      >
        <span style={{ fontSize: 16 }}>📲</span>Installer l'app
      </button>
    );
  }

  return (
    <div style={{ position: "fixed", bottom: bottomPos, left: 16, right: 16, maxWidth: 380, zIndex: 120, background: "#1a1a1a", border: "1px solid " + OR + "55", borderRadius: 14, padding: "14px 16px", boxShadow: "0 8px 28px rgba(0,0,0,.6)" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 22, flexShrink: 0, marginTop: 1 }}>📲</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#f0f0f0", marginBottom: 4 }}>Installer FuelRun sur ton téléphone</div>
          <div style={{ fontSize: 12, color: "#a0a0a0", lineHeight: 1.5 }}>
            {isIOS
              ? <>Appuie sur <strong style={{ color: "#f0f0f0" }}>Partager</strong> <span style={{ display: "inline-block", padding: "0 4px" }}>⎙</span> en bas de Safari, puis <strong style={{ color: "#f0f0f0" }}>"Sur l'écran d'accueil"</strong>.</>
              : <>Accède à FuelRun comme une vraie app, hors-ligne et plein écran.</>
            }
          </div>
        </div>
        <button onClick={function () { setOpen(false); }} aria-label="Réduire" style={{ background: "transparent", border: "none", color: "#a0a0a0", fontSize: 18, cursor: "pointer", lineHeight: 1, padding: "0 2px" }}>×</button>
      </div>
      {!isIOS && deferredEvent && (
        <button onClick={installAndroid} style={{ width: "100%", background: OR, border: "none", color: "#fff", padding: "10px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginBottom: 8 }}>
          Installer maintenant
        </button>
      )}
      <button onClick={dismiss} style={{ width: "100%", background: "none", border: "1px solid " + BORD, color: "#686868", fontSize: 12, padding: "8px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit" }}>
        Plus tard
      </button>
    </div>
  );
}
