import { BG, TXT, MUT, OR, SURF, BORD } from "../data/constants.js";

var SECTIONS = [
  {
    title: "Politique de Confidentialité",
    isTitle: true,
  },
  {
    label: "Dernière mise à jour : décembre 2026",
    isSub: true,
  },
  { title: "1. Responsable du traitement" },
  { text: "GAP APP — entrepreneur individuel (EI), régime de la micro-entreprise" },
  { text: "SIRET : 791 640 766 00022" },
  { text: "Adresse : 16 rue Louis Pasteur, 35220 Châteaubourg" },
  { text: "Contact : contact@fuelrun.fr" },
  { title: "2. Données collectées" },
  { text: "Dans le cadre de l'utilisation de l'application, FuelRun collecte :" },
  { bullet: "Données de compte : adresse e-mail, méthode d'authentification" },
  { bullet: "Profil sportif : prénom, âge, poids, taille, sexe, niveau de pratique" },
  { bullet: "Données d'entraînement : séances, distances, temps, statistiques" },
  { bullet: "Données de course : objectifs, résultats" },
  { bullet: "Données techniques : identifiant anonyme Firebase, logs d'erreur" },
  { title: "3. Finalités du traitement" },
  { text: "Les données sont utilisées pour :" },
  { bullet: "Personnaliser le plan d'entraînement et les recommandations nutritionnelles" },
  { bullet: "Calculer les statistiques et le suivi de progression" },
  { bullet: "Assurer le fonctionnement du service et la synchronisation multi-appareils" },
  { bullet: "Répondre aux demandes de support" },
  { title: "4. Base légale" },
  { text: "Le traitement est fondé sur l'exécution du contrat (service souscrit) et, pour les communications, sur votre consentement." },
  { title: "5. Hébergement et sous-traitants" },
  { text: "Les données sont hébergées sur Firebase (Google LLC, USA) dans le cadre du programme EU-US Data Privacy Framework, offrant un niveau de protection adéquat." },
  { title: "6. Durée de conservation" },
  { text: "Les données sont conservées pendant toute la durée d'utilisation du compte. En cas de suppression du compte, les données sont effacées sous 30 jours." },
  { title: "7. Vos droits (RGPD)" },
  { text: "Conformément au RGPD, vous disposez des droits suivants :" },
  { bullet: "Droit d'accès à vos données" },
  { bullet: "Droit de rectification" },
  { bullet: "Droit à l'effacement (« droit à l'oubli »)" },
  { bullet: "Droit à la portabilité (export JSON disponible dans l'application)" },
  { bullet: "Droit d'opposition au traitement" },
  { text: "Pour exercer vos droits, contactez : contact@fuelrun.fr" },
  { title: "8. Sécurité" },
  { text: "L'accès aux données est protégé par authentification Firebase. Les données en transit sont chiffrées (HTTPS/TLS). Les tokens d'accès aux services tiers sont chiffrés au repos (AES-256-GCM)." },
  { title: "9. Cookies" },
  { text: "L'application utilise le stockage local (localStorage) uniquement pour les préférences utilisateur et le cache applicatif. Aucun cookie publicitaire n'est utilisé." },
  { title: "Contact" },
  { text: "DPO / Responsable protection des données : contact@fuelrun.fr" },
];

export function PrivacyScreen() {
  return (
    <div style={{ background: BG, minHeight: "100vh", display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 680, padding: "40px 24px 80px" }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: OR, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>FuelRun</div>
          <div style={{ width: 40, height: 3, background: OR, borderRadius: 2 }} />
        </div>

        {SECTIONS.map(function (s, i) {
          if (s.isTitle) return (
            <h1 key={i} style={{ fontSize: 28, fontWeight: 800, color: TXT, marginBottom: 6, lineHeight: 1.2 }}>{s.title}</h1>
          );
          if (s.isSub) return (
            <div key={i} style={{ fontSize: 13, color: MUT, marginBottom: 36 }}>{s.label}</div>
          );
          if (s.title) return (
            <h2 key={i} style={{ fontSize: 15, fontWeight: 700, color: TXT, marginTop: 28, marginBottom: 8 }}>{s.title}</h2>
          );
          if (s.bullet) return (
            <div key={i} style={{ display: "flex", gap: 10, marginBottom: 6 }}>
              <span style={{ color: OR, flexShrink: 0, marginTop: 2 }}>•</span>
              <span style={{ fontSize: 14, color: MUT, lineHeight: 1.6 }}>{s.bullet}</span>
            </div>
          );
          return (
            <p key={i} style={{ fontSize: 14, color: MUT, lineHeight: 1.7, marginBottom: 8 }}>{s.text}</p>
          );
        })}

        <div style={{ marginTop: 48, paddingTop: 24, borderTop: "1px solid " + BORD, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <span style={{ fontSize: 12, color: MUT }}>© 2026 FuelRun</span>
          <a href="/" style={{ fontSize: 12, color: OR, textDecoration: "none", fontWeight: 600 }}>← Retour à l'application</a>
        </div>
      </div>
    </div>
  );
}
