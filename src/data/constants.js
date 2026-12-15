// ── Palette de couleurs ──────────────────────────────────────────────────
export var BG="#0a0a0a",SURF="#161616",SURF2="#222222",BORD="#383838";
// MUT remonte à #9a9a9a (contre #0a0a0a BG, ratio ~5.0:1 — conforme WCAG AA).
// Avant : #686868 = ratio 3.2:1, échec Lighthouse color-contrast.
export var TXT="#f0f0f0",SUB="#a0a0a0",MUT="#9a9a9a";
export var OR="#FF5A1F",GR="#22C55E",BL="#3B82F6",PU="#A855F7",YE="#F59E0B",RE="#EF4444";

// ── Feature flags ────────────────────────────────────────────────────────
// Strava : nécessite un compte Strava Premium (politique Strava fin 2026).
// Flag conservé pour pouvoir désactiver proprement si besoin un jour.
export var STRAVA_ENABLED=true;

// ── Localisation date ────────────────────────────────────────────────────
export var MONTHS_F=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
export var MONTHS_S=["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Août","Sept","Oct","Nov","Déc"];
export var WDAYS=["L","M","M","J","V","S","D"];
