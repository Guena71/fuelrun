// Génération d'une carte image de run partageable (format 4:5 Instagram-friendly).
// Utilisée pour le partage post-séance : chaque run validé devient un visuel
// autonome avec FuelRun branding, utilisable sur Instagram / X / Strava.
import { fmtDuration } from "./date.js";

var APP_URL = "https://fuelrun.fr";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hashIdx(s) {
  var h = 0; s = s || "";
  for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

var AVATAR_COLORS = ["#FF5A1F", "#3B82F6", "#22C55E", "#A855F7", "#F59E0B", "#EF4444", "#14B8A6", "#F97316"];

// Construit la carte dans un <canvas> et retourne une Promise<Blob PNG>.
// Paramètres :
//   km, min, sec   — chiffres de la sortie
//   name           — prénom du coureur (pour le "Félicitations <nom>")
//   colorIndex     — couleur avatar (facultatif)
//   label          — intitulé séance ("Endurance fondamentale" etc, facultatif)
export function buildRunCard(opts) {
  return new Promise(function (resolve, reject) {
    try {
      var W = 1080, H = 1350;
      var canvas = document.createElement("canvas");
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext("2d");

      var km = parseFloat(opts.km) || 0;
      var min = parseFloat(opts.min) || 0;
      var sec = parseFloat(opts.sec) || 0;
      var hasDur = min > 0;
      var paceSec = km > 0 && min > 0 ? Math.round(((min * 60 + sec) / km)) : null;
      var paceStr = paceSec != null ? Math.floor(paceSec / 60) + "'" + (paceSec % 60 < 10 ? "0" : "") + (paceSec % 60) + '"' : "--'--";
      var durStr = hasDur ? (fmtDuration(min, sec) || "--") : "--";
      var kmStr = km.toFixed(km >= 10 ? 1 : 2);
      var name = opts.name || "Coureur";
      var avatarColor = typeof opts.colorIndex === "number" ? AVATAR_COLORS[opts.colorIndex % AVATAR_COLORS.length] : AVATAR_COLORS[hashIdx(name) % AVATAR_COLORS.length];
      var dateStr = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

      // Background dégradé sombre vers orange en bas
      var grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#0a0a0a");
      grad.addColorStop(0.55, "#120a05");
      grad.addColorStop(1, "#1f0a00");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Aura orange en haut à droite
      var aura = ctx.createRadialGradient(W * 0.85, H * 0.15, 20, W * 0.85, H * 0.15, 520);
      aura.addColorStop(0, "rgba(255,90,31,0.35)");
      aura.addColorStop(1, "rgba(255,90,31,0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);

      // Header : avatar + prénom + date
      var ax = 80, ay = 100, aSize = 90;
      ctx.beginPath();
      ctx.arc(ax + aSize / 2, ay + aSize / 2, aSize / 2, 0, Math.PI * 2);
      var ag = ctx.createLinearGradient(ax, ay, ax + aSize, ay + aSize);
      ag.addColorStop(0, avatarColor);
      ag.addColorStop(1, avatarColor + "cc");
      ctx.fillStyle = ag;
      ctx.fill();
      var initials = (function () {
        var parts = String(name).trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return "?";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      })();
      ctx.fillStyle = "#fff";
      ctx.font = "800 42px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(initials, ax + aSize / 2, ay + aSize / 2 + 2);

      ctx.textAlign = "left";
      ctx.fillStyle = "#fff";
      ctx.font = "800 44px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText(name, ax + aSize + 24, ay + 32);
      ctx.fillStyle = "#a8a8a8";
      ctx.font = "500 24px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText(dateStr, ax + aSize + 24, ay + 68);

      // Stat principale : distance
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#FF5A1F";
      ctx.font = "800 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("DISTANCE", 80, 340);

      // On mesure la largeur du grand chiffre AVEC sa propre font avant
      // de changer de taille — sinon le "km" se dessine chevauchant.
      ctx.fillStyle = "#fff";
      ctx.font = "900 220px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      var kmBigW = ctx.measureText(kmStr).width;
      ctx.fillText(kmStr, 80, 520);
      ctx.fillStyle = "#a8a8a8";
      ctx.font = "700 60px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText(" km", 80 + kmBigW, 520);

      // Label séance
      if (opts.label) {
        ctx.fillStyle = "#e5e5e5";
        ctx.font = "600 32px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
        ctx.fillText(opts.label, 80, 600);
      }

      // Stats secondaires
      var statY = 760, statH = 220, statGap = 24;
      var statW = (W - 160 - statGap) / 2;
      // Durée
      roundRect(ctx, 80, statY, statW, statH, 24);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#a8a8a8";
      ctx.font = "700 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("DURÉE", 108, statY + 42);
      ctx.fillStyle = "#fff";
      ctx.font = "800 88px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText(durStr, 108, statY + 140);
      ctx.fillStyle = "#6a6a6a";
      ctx.font = "500 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("temps de course", 108, statY + 180);

      // Allure
      var p2x = 80 + statW + statGap;
      roundRect(ctx, p2x, statY, statW, statH, 24);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#a8a8a8";
      ctx.font = "700 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("ALLURE", p2x + 28, statY + 42);
      ctx.fillStyle = "#fff";
      ctx.font = "800 88px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText(paceStr, p2x + 28, statY + 140);
      ctx.fillStyle = "#6a6a6a";
      ctx.font = "500 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("par kilomètre", p2x + 28, statY + 180);

      // Footer : logo + brand + URL
      ctx.fillStyle = "#FF5A1F";
      ctx.beginPath();
      ctx.moveTo(80, H - 110);
      ctx.lineTo(120, H - 150);
      ctx.lineTo(160, H - 110);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fff";
      ctx.font = "900 50px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.fillText("FuelRun", 180, H - 102);
      ctx.fillStyle = "#a8a8a8";
      ctx.font = "600 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("fuelrun.fr", W - 80, H - 102);

      canvas.toBlob(function (blob) {
        if (!blob) reject(new Error("toBlob failed"));
        else resolve(blob);
      }, "image/png", 0.95);
    } catch (e) {
      reject(e);
    }
  });
}

// Partage la carte image via Web Share API Level 2 (fichiers). Fallback :
// télécharge le PNG pour que l'utilisateur le publie manuellement.
export async function shareRunImage(opts) {
  var blob;
  try { blob = await buildRunCard(opts); }
  catch (e) { return { ok: false, reason: "build_failed", error: e }; }
  var file = new File([blob], "fuelrun-run.png", { type: "image/png" });
  var payload = {
    title: "FuelRun",
    text: "Ma sortie du jour sur FuelRun 🏃",
    url: APP_URL,
    files: [file],
  };
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
      await navigator.share(payload);
      return { ok: true, mode: "share" };
    }
  } catch (e) {
    if (e.name === "AbortError") return { ok: false, reason: "aborted" };
  }
  // Fallback : téléchargement
  try {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "fuelrun-run.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return { ok: true, mode: "download" };
  } catch (e) {
    return { ok: false, reason: "download_failed", error: e };
  }
}
