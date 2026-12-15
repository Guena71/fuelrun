// Blog FuelRun — articles pour SEO longue traine
// Format HTML directement (pas de parser markdown en runtime)
// Les meta OG/title sont gerees par BlogPostScreen via React 19 hoist.

export var POSTS = [
  {
    slug: "plan-marathon-16-semaines-debutant",
    title: "Plan d'entraînement marathon 16 semaines (débutant)",
    description: "Un plan complet pour préparer son premier marathon en 16 semaines, avec 3 à 4 séances par semaine. Volume progressif, sorties longues, VMA et aiguisage.",
    date: "2026-12-15",
    readingMin: 7,
    keywords: ["marathon", "plan marathon", "débutant", "16 semaines", "préparation marathon"],
    html: `
      <p>Préparer son premier marathon en 16 semaines, c'est ambitieux mais faisable, à condition d'avoir une base cardio de 3 mois minimum (30 min de course facile sans marcher). Voici le plan FuelRun, structuré en 4 blocs de 4 semaines.</p>

      <h2>Bloc 1 — Fondation (semaines 1-4)</h2>
      <p>Objectif : établir un volume hebdomadaire régulier sans forcer. 3 séances par semaine, 100 % en endurance fondamentale (EF).</p>
      <ul>
        <li><strong>Séance 1 :</strong> 45-50 min EF</li>
        <li><strong>Séance 2 :</strong> 40 min EF + 4 lignes droites de 100 m</li>
        <li><strong>Sortie longue :</strong> 1h → 1h15 progressive sur 4 semaines</li>
      </ul>
      <p>Volume cible fin de bloc : <strong>35 km/semaine</strong>.</p>

      <h2>Bloc 2 — Développement (semaines 5-8)</h2>
      <p>On introduit le travail de VMA et le seuil. 4 séances par semaine.</p>
      <ul>
        <li><strong>VMA courte :</strong> 10×400 m à 100 % VMA, récup 1 min</li>
        <li><strong>Seuil :</strong> 2×15 min à allure semi-marathon, récup 3 min</li>
        <li><strong>Sortie longue :</strong> 1h30 → 2h, derniers 20 min à allure marathon</li>
        <li><strong>Footing de récupération :</strong> 40 min très lent</li>
      </ul>
      <p>Volume cible : <strong>45-55 km/semaine</strong>. Une semaine de décharge en semaine 8 (-30 % de volume).</p>

      <h2>Bloc 3 — Spécifique marathon (semaines 9-12)</h2>
      <p>Le cœur de la prépa. Objectif : habituer le corps à l'allure marathon et au volume.</p>
      <ul>
        <li><strong>Allure marathon :</strong> 3×20 min à allure cible, récup 3 min footing</li>
        <li><strong>VMA longue :</strong> 5×1000 m à 95 % VMA, récup 2 min</li>
        <li><strong>Sortie longue :</strong> 2h15 → 3h, avec 45-60 min à allure marathon</li>
        <li><strong>Footing :</strong> 50 min EF</li>
      </ul>
      <p>Volume cible : <strong>55-70 km/semaine</strong>, pic en semaine 11.</p>

      <h2>Bloc 4 — Affûtage (semaines 13-16)</h2>
      <p>On réduit le volume mais on garde l'intensité pour arriver frais le jour J.</p>
      <ul>
        <li><strong>Semaine 13 :</strong> -20 % de volume, 2×20 min allure marathon</li>
        <li><strong>Semaine 14 :</strong> -35 % de volume, rappels VMA légers</li>
        <li><strong>Semaine 15 :</strong> -50 % de volume, dernière sortie moyenne (1h30)</li>
        <li><strong>Semaine 16 :</strong> footings très courts, J-3 à J-1 au repos</li>
      </ul>

      <h2>3 règles d'or</h2>
      <ol>
        <li><strong>80 / 20</strong> : 80 % de ton volume en endurance fondamentale, 20 % en intensité. L'erreur classique du débutant, c'est de courir trop vite sur les footings.</li>
        <li><strong>Jamais 2 séances dures consécutives</strong>. Entre une VMA et une sortie longue, laisse au minimum une journée de récup ou un footing lent.</li>
        <li><strong>Teste la nutrition pendant les sorties longues</strong>. Gels, barres, boisson isotonique : ce que tu utiliseras le jour J doit avoir été validé à l'entraînement.</li>
      </ol>

      <p>Ce plan est modélisé dans FuelRun : crée ton compte, choisis « Marathon » comme objectif, et l'application génère automatiquement les séances dans ton calendrier en fonction de ta VMA et de ton niveau.</p>
    `,
  },
  {
    slug: "calculer-sa-vma-methode-test",
    title: "Comment calculer sa VMA en 2 tests simples (et pourquoi c'est la clé)",
    description: "La VMA (Vitesse Maximale Aérobie) détermine toutes tes allures d'entraînement. Deux méthodes faciles pour la calculer soi-même, et comment l'utiliser pour construire ton plan.",
    date: "2026-12-14",
    readingMin: 5,
    keywords: ["VMA", "calcul VMA", "vitesse maximale aérobie", "test VMA", "plan entraînement"],
    html: `
      <p>La VMA, c'est la vitesse à laquelle ton organisme utilise le maximum d'oxygène. C'est la donnée la plus importante pour construire un plan d'entraînement cohérent : elle détermine ton allure de VMA, de seuil, et même ton allure marathon.</p>

      <h2>Test 1 : le demi-Cooper (6 minutes)</h2>
      <p>Le plus simple, le plus rapide, et étonnamment fiable.</p>
      <ul>
        <li>Après <strong>15 min d'échauffement progressif</strong>, cours le plus loin possible en <strong>exactement 6 minutes</strong>, sur piste ou route plate.</li>
        <li>Mesure la distance (en mètres) parcourue.</li>
        <li><strong>VMA (km/h) = distance (m) ÷ 100</strong></li>
      </ul>
      <p>Exemple : 1 650 m parcourus → VMA = 16,5 km/h.</p>

      <h2>Test 2 : le VAMEVAL (progressif)</h2>
      <p>Plus précis mais nécessite une piste de 400 m et quelqu'un pour te signaler les paliers (ou l'app FuelRun).</p>
      <ul>
        <li>Départ à <strong>8 km/h</strong>, palier d'1 minute.</li>
        <li>+ <strong>0,5 km/h chaque palier</strong>.</li>
        <li>On s'arrête quand on n'arrive plus à suivre la cadence.</li>
        <li>La vitesse du dernier palier terminé = VMA.</li>
      </ul>

      <h2>Les 4 allures qui découlent de ta VMA</h2>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr style="background:#f9f9f9"><th style="padding:8px;text-align:left;border:1px solid #ddd">Allure</th><th style="padding:8px;text-align:left;border:1px solid #ddd">% de VMA</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Usage</th></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">Endurance fondamentale</td><td style="padding:8px;border:1px solid #ddd">60-70 %</td><td style="padding:8px;border:1px solid #ddd">Footing, récup, sorties longues</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">Allure marathon</td><td style="padding:8px;border:1px solid #ddd">75-82 %</td><td style="padding:8px;border:1px solid #ddd">Spécifique marathon</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">Seuil (semi)</td><td style="padding:8px;border:1px solid #ddd">85-90 %</td><td style="padding:8px;border:1px solid #ddd">Travail du seuil lactique</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">VMA</td><td style="padding:8px;border:1px solid #ddd">95-105 %</td><td style="padding:8px;border:1px solid #ddd">Fractionné court, développement VO2max</td></tr>
      </table>

      <h2>Quand retester ?</h2>
      <p>Tous les <strong>2-3 mois</strong> si tu t'entraînes régulièrement. Une VMA qui progresse de 0,5 à 1 km/h en 2 mois est un excellent signe. Si elle stagne, revois le plan (volume insuffisant, trop d'intensité, manque de récup).</p>

      <p>Dans FuelRun, tes allures sont recalculées automatiquement à chaque mise à jour de ta VMA, et chaque séance t'indique à quelle allure courir.</p>
    `,
  },
  {
    slug: "preparer-trail-coureur-route",
    title: "Préparer son premier trail quand on court sur route",
    description: "Passer de la route au trail demande d'adapter son entraînement : D+, descentes, allure cardio au lieu de montre. Le guide pour éviter les erreurs classiques.",
    date: "2026-12-13",
    readingMin: 6,
    keywords: ["trail", "premier trail", "entraînement trail", "course montagne", "D+"],
    html: `
      <p>Tu cours sur route depuis 1-2 ans et tu veux tester le trail ? Bonne idée — mais ne t'inscris pas à un 30 km avec 1500 m de D+ en pensant que c'est juste « un marathon sur chemin ». Voici ce qui change vraiment.</p>

      <h2>1. Oublie l'allure, écoute ton cardio</h2>
      <p>En trail, ton allure varie du simple au triple selon la pente. Regarder sa montre pour maintenir « 5:30/km » n'a aucun sens. Deux repères utiles :</p>
      <ul>
        <li><strong>Zone 2 cardio</strong> (70-80 % FCmax) pour toute la première moitié de la course</li>
        <li><strong>Marche rapide</strong> dès que la pente dépasse 15-20 % — c'est souvent plus efficace que courir</li>
      </ul>

      <h2>2. Intègre du dénivelé à l'entraînement</h2>
      <p>Si ton trail a 1 000 m D+, tu dois avoir fait <strong>au moins 3 sorties dépassant 60 % de ce D+</strong> dans les 2 mois précédents. Pas besoin d'habiter en montagne :</p>
      <ul>
        <li>Côtes répétées : 10×2 min de montée raide, récup en redescendant</li>
        <li>Escaliers : 3×500 marches à allure soutenue</li>
        <li>Routes vallonnées : une sortie de 1h30 enchaînant 15-20 côtes courtes</li>
      </ul>

      <h2>3. Entraîne-toi en descente aussi</h2>
      <p>Les cuisses explosent en descente, pas en montée. Les premières descentes raides ruinent des coureurs expérimentés qui n'ont jamais travaillé ça.</p>
      <ul>
        <li>Inclus 2-3 <strong>descentes techniques</strong> par semaine sur tes sorties longues</li>
        <li>Fais du <strong>renforcement quadriceps</strong> : squats, fentes bulgares, box step-downs</li>
      </ul>

      <h2>4. Teste tout en situation</h2>
      <p>Chaussures de trail (pas tes running route), bâtons si tu en utiliseras, sac d'hydratation, gels et barres : rien ne doit être testé pour la première fois le jour J. Prévois au moins <strong>une sortie longue en conditions complètes</strong> 3 semaines avant.</p>

      <h2>5. Respecte la règle du D+ = km ajoutés</h2>
      <p>Une règle approximative mais utile : <strong>100 m de D+ équivalent à 1 km supplémentaire à plat</strong> en termes d'effort. Un trail de 25 km avec 1 500 m D+ équivaut donc à un marathon à plat (25 + 15 = 40 km effort). Dimensionne ta prépa en conséquence.</p>

      <p>FuelRun bascule automatiquement sur un plan trail dès que tu choisis « trail » comme type de course : les séances intègrent côtes, descentes et renforcement spécifique.</p>
    `,
  },
];

export function getPost(slug) {
  return POSTS.find(function(p){ return p.slug === slug; }) || null;
}
