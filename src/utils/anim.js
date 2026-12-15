// Petits helpers d'animation + feedback haptique
// Volontairement minimaux (pas de lib externe).

// Vibration haptique courte (iOS + Android si supporté, ignore sinon)
export function haptic(ms) {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(ms || 10);
    }
  } catch (_) {}
}

// Confetti simple en DOM pur, ~20 particules. Aucune dep.
// Appel : celebrate() -> joue une anim puis se nettoie tout seul.
export function celebrate(opts) {
  if (typeof document === "undefined") return;
  const colors = (opts && opts.colors) || ["#FF5A1F", "#FFD166", "#22C55E", "#3B82F6", "#A855F7"];
  const count = (opts && opts.count) || 24;
  const root = document.createElement("div");
  root.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;";
  document.body.appendChild(root);
  const particles = [];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    const size = 6 + Math.random() * 6;
    const left = 40 + Math.random() * 20; // centre %
    const color = colors[i % colors.length];
    const angle = (Math.random() - 0.5) * 120; // -60° → 60°
    const distance = 150 + Math.random() * 200;
    const dx = Math.sin((angle * Math.PI) / 180) * distance;
    const dy = -Math.cos((angle * Math.PI) / 180) * distance - 40;
    const rot = (Math.random() - 0.5) * 720;
    p.style.cssText = `position:absolute;top:60%;left:${left}%;width:${size}px;height:${size * 0.4}px;background:${color};border-radius:2px;transform:translate(-50%,-50%);opacity:1;`;
    root.appendChild(p);
    particles.push({ el: p, dx, dy, rot });
  }
  const duration = 1100;
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    const easeOut = 1 - Math.pow(1 - t, 2);
    for (const p of particles) {
      const y = p.dy * easeOut + 220 * t * t; // gravité
      const x = p.dx * easeOut;
      const r = p.rot * easeOut;
      p.el.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${r}deg)`;
      p.el.style.opacity = t < 0.75 ? 1 : (1 - (t - 0.75) / 0.25).toString();
    }
    if (t < 1) requestAnimationFrame(tick);
    else root.remove();
  }
  requestAnimationFrame(tick);
}

// Scale pop sur un element (on peut y attacher une ref et appeler ici)
export function pop(el) {
  if (!el) return;
  el.style.transition = "transform .18s ease-out";
  el.style.transform = "scale(1.12)";
  setTimeout(function () { el.style.transform = "scale(1)"; }, 180);
}
