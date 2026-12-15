// Avatar coureur simple et personnalisable
// Rendu SVG : forme ronde + initiale + couleur dérivée (hash du nom ou choix user)
// Pas de 🤖 pas d'emoji "bot", juste du typo + couleur.

var PALETTE = [
  { bg: "#FF5A1F", fg: "#fff" }, // orange
  { bg: "#3B82F6", fg: "#fff" }, // bleu
  { bg: "#22C55E", fg: "#fff" }, // vert
  { bg: "#A855F7", fg: "#fff" }, // violet
  { bg: "#F59E0B", fg: "#0a0a0a" }, // jaune
  { bg: "#EF4444", fg: "#fff" }, // rouge
  { bg: "#14B8A6", fg: "#fff" }, // teal
  { bg: "#F97316", fg: "#fff" }, // orange profond
];

function hashIndex(s) {
  var h = 0;
  for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h) % PALETTE.length;
}

function initials(name) {
  if (!name) return "?";
  var parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// name: string (requis), size: int px (default 40), colorIndex: 0..7 (facultatif)
// ring: couleur d'un contour (facultatif, pour niveau/statut)
export function Avatar(props) {
  var name = props.name || "Coureur";
  var size = props.size || 40;
  var idx = typeof props.colorIndex === "number" && props.colorIndex >= 0 && props.colorIndex < PALETTE.length
    ? props.colorIndex
    : hashIndex(name);
  var c = PALETTE[idx];
  var ring = props.ring;
  var inner = size - (ring ? 4 : 0);
  var fontSize = Math.round(inner * 0.4);
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: ring ? ring : "transparent",
      padding: ring ? 2 : 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      flexShrink: 0,
      boxShadow: props.shadow ? "0 2px 8px " + c.bg + "55" : "none",
    }}>
      <div style={{
        width: inner, height: inner, borderRadius: "50%",
        background: "linear-gradient(135deg, " + c.bg + ", " + c.bg + "cc)",
        color: c.fg,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: fontSize, fontWeight: 800, letterSpacing: "-0.5px",
        fontFamily: "inherit",
        userSelect: "none",
      }}>
        {initials(name)}
      </div>
    </div>
  );
}

export var AVATAR_PALETTE = PALETTE;
