// Pages de landing par distance — orientées conversion (SEO + inscription).
// Prerendered par scripts/prerender-landing.mjs pour les crawlers.

export var LANDINGS = [
  {
    slug: "preparer-10km",
    title: "Préparer un 10 km : plan d'entraînement adapté à ton niveau",
    description: "Programme personnalisé pour courir un 10 km — 6 à 12 semaines selon ton niveau. Nutrition, allures, séances clés, tout est inclus dans l'app.",
    keywords: ["plan 10km", "préparer 10 km", "entrainement 10km", "programme 10 km", "coach running"],
    dist: 10,
    hero: {
      kicker: "Préparer un 10 km",
      h1: "Ton premier (ou meilleur) 10 km commence ici",
      sub: "Plan sur-mesure 6 à 12 semaines selon ton niveau. Allures, nutrition et séances calibrées, directement dans l'app.",
    },
    benefits: [
      { icon: "📅", title: "Plan semaine par semaine", body: "De 3 à 5 séances par semaine selon ton emploi du temps. Chaque séance a son rôle : endurance, seuil, fractionné, récup." },
      { icon: "⏱️", title: "Allures calculées pour toi", body: "L'app calcule les bonnes allures d'entraînement à partir de ton niveau ou de ton test VMA. Pas de surentraînement." },
      { icon: "🥗", title: "Nutrition par séance", body: "Avant, pendant, après : ce que tu manges est adapté à chaque type d'entraînement. Rien à calculer." },
      { icon: "🏃", title: "Coach IA 24h/24", body: "Pose tes questions quand tu veux. Le coach connaît ton plan, ton niveau et ton objectif." },
    ],
    plan: {
      title: "À quoi ressemble ton plan 10 km ?",
      rows: [
        { label: "Semaines 1–3 (Base)", body: "Construction de la base aérobie : footings en endurance fondamentale + côtes courtes. Volume modéré." },
        { label: "Semaines 4–6 (Développement)", body: "Introduction du seuil (allure que tu peux tenir ~45 min). Sortie longue qui monte à 8–10 km." },
        { label: "Semaine 7+ (Spécifique)", body: "Fractionnés longs à l'allure 10 km. Préparation mentale et nutrition le jour J." },
        { label: "Dernière semaine (Affûtage)", body: "Volume divisé par 2, on garde juste quelques accélérations pour rester affûté sans se fatiguer." },
      ],
    },
    testimonial: {
      quote: "Mon premier 10 km en 54 min après 8 semaines de plan FuelRun. L'app m'a dit exactement quoi faire chaque jour.",
      author: "Nicolas, 42 ans",
    },
    cta: "Commencer mon plan 10 km",
  },
  {
    slug: "preparer-semi-marathon",
    title: "Préparer un semi-marathon : plan 10 à 16 semaines",
    description: "Plan d'entraînement pour semi-marathon (21 km) adapté à ton niveau. Débutant ou expérimenté, le programme s'ajuste à ton allure cible et ton emploi du temps.",
    keywords: ["plan semi marathon", "préparer un semi", "programme 21 km", "entrainement semi"],
    dist: 21,
    hero: {
      kicker: "Préparer un semi-marathon",
      h1: "Finis ton semi en forme, pas en souffrance",
      sub: "Plan progressif 10 à 16 semaines. Sorties longues qui montent jusqu'à 16 km, séances au seuil et plan nutrition intégré.",
    },
    benefits: [
      { icon: "📈", title: "Progression maîtrisée", body: "Montée en charge calibrée par semaine. Zéro risque de blessure par surcharge si tu respectes le plan." },
      { icon: "🎯", title: "Allure cible personnalisée", body: "L'app calcule l'allure que tu peux viser le jour J selon tes tests ou tes temps récents." },
      { icon: "🍌", title: "Ravito testé en amont", body: "Nutrition spécifique sortie longue : ce que tu dois tester AVANT le jour J, pas pendant." },
      { icon: "📊", title: "Suivi fatigue & forme", body: "L'app détecte quand tu es en surcharge et te propose une séance allégée automatiquement." },
    ],
    plan: {
      title: "Structure d'un plan semi-marathon",
      rows: [
        { label: "Phase Base (4–6 sem.)", body: "Volume modéré, 3–4 séances/semaine, sortie longue qui monte à 12 km." },
        { label: "Phase Développement (4 sem.)", body: "Introduction des fractions longues (3×2 km, 2×3 km). Sortie longue à 14 km." },
        { label: "Phase Spécifique (3 sem.)", body: "Travail à l'allure semi (seuil). Sortie longue qui plafonne à 16 km." },
        { label: "Affûtage (2 sem.)", body: "Volume -50%. On reste frais pour le jour J." },
      ],
    },
    testimonial: {
      quote: "1h52 pour mon premier semi, j'avais peur de m'écrouler. Grâce au plan, j'ai fini plus fort que je n'ai commencé.",
      author: "Sophie, 36 ans",
    },
    cta: "Démarrer ma préparation semi",
  },
  {
    slug: "preparer-marathon",
    title: "Préparer un marathon : plan 12 à 32 semaines",
    description: "Programme marathon complet — débutant ou expérimenté. Sorties longues jusqu'à 32 km, nutrition pendant la course, stratégie d'allure et affûtage.",
    keywords: ["plan marathon", "préparer marathon", "programme 42 km", "entrainement marathon"],
    dist: 42,
    hero: {
      kicker: "Préparer un marathon",
      h1: "42 km. Un seul objectif : passer la ligne.",
      sub: "Plan progressif 12 à 32 semaines selon ton expérience. Sorties longues jusqu'à 32 km, plan nutrition course et stratégie d'allure.",
    },
    benefits: [
      { icon: "🏔️", title: "Sorties longues progressives", body: "De 15 km en début de plan à 30–32 km au pic. On habitue le corps aux heures d'effort." },
      { icon: "⛽", title: "Nutrition course détaillée", body: "Combien de glucides par heure, quand prendre un gel, quand boire — testé en sortie longue." },
      { icon: "🧠", title: "Gestion de la fatigue", body: "L'app repère les signaux (sommeil, forme, RPE) et ajuste si tu es dans le rouge." },
      { icon: "🎽", title: "Stratégie d'allure", body: "Tableau d'allure sur 42 km selon ton objectif et ton VDOT. Pas de mur au 30e." },
    ],
    plan: {
      title: "À quoi ressemble ton plan marathon ?",
      rows: [
        { label: "Phase Base (6–10 sem.)", body: "Volume en douceur. Objectif : courir 4–5 fois/semaine sans fatigue, sortie longue qui monte à 18 km." },
        { label: "Phase Développement (4–8 sem.)", body: "Seuil + fractionné long. Sortie longue à 22–26 km, avec blocs à allure marathon." },
        { label: "Phase Spécifique (3–5 sem.)", body: "Allure marathon dans la sortie longue. Pic à 30–32 km (~3h30 d'effort)." },
        { label: "Affûtage (3 sem.)", body: "Volume divisé, intensité maintenue. Nutrition testée. Prêt." },
      ],
    },
    testimonial: {
      quote: "4h08 pour mon premier marathon à 41 ans. Je n'ai jamais pensé toucher le mur. Le plan a tout pensé pour moi.",
      author: "Thomas, 41 ans",
    },
    cta: "Lancer ma préparation marathon",
  },
];

export function findLanding(slug) {
  for (var i = 0; i < LANDINGS.length; i++) if (LANDINGS[i].slug === slug) return LANDINGS[i];
  return null;
}
