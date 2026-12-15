// Blog FuelRun — articles pour SEO longue traine
// Format HTML directement (pas de parser markdown en runtime)
// Les meta OG/title sont gerees par BlogPostScreen via React 19 hoist.

export var POSTS = [
  {
    slug: "plan-10km-6-semaines-debutant",
    title: "Plan 10 km en 6 semaines pour débutant (sans courir plus de 3 fois/semaine)",
    description: "Tu veux finir ton premier 10 km dans 6 semaines ? Voici un plan réaliste basé sur 3 séances hebdo. Progression, allures, et ce qu'il faut éviter.",
    date: "2026-12-15",
    readingMin: 5,
    keywords: ["10 km", "plan 10 km", "débutant", "6 semaines", "première course"],
    html: `
      <p>Le 10 km est la distance idéale pour une première course : assez longue pour en être fier, assez courte pour s'y préparer en 6 semaines sans se blesser. Prérequis : être capable de courir 20 minutes sans marcher. Si ce n'est pas le cas, consacre d'abord 3-4 semaines à construire cette base avec une méthode d'alternance marche-course.</p>

      <h2>Le principe du plan : 80 / 20</h2>
      <p>80 % de ton temps de course en <strong>allure très facile</strong> (tu dois pouvoir tenir une conversation), 20 % en travail de qualité. L'erreur numéro 1 du débutant, c'est de courir trop vite sur les footings.</p>

      <h2>Semaine par semaine</h2>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
        <tr style="background:#f9f9f9"><th style="padding:8px;text-align:left;border:1px solid #ddd">Semaine</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Séance 1</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Séance 2</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Sortie longue</th></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">1</td><td style="padding:8px;border:1px solid #ddd">30 min EF</td><td style="padding:8px;border:1px solid #ddd">25 min EF + 4 lignes droites</td><td style="padding:8px;border:1px solid #ddd">45 min</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">2</td><td style="padding:8px;border:1px solid #ddd">30 min EF</td><td style="padding:8px;border:1px solid #ddd">6×1 min allure soutenue (récup 1 min)</td><td style="padding:8px;border:1px solid #ddd">50 min</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">3</td><td style="padding:8px;border:1px solid #ddd">35 min EF</td><td style="padding:8px;border:1px solid #ddd">8×1 min allure soutenue</td><td style="padding:8px;border:1px solid #ddd">55 min</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">4</td><td style="padding:8px;border:1px solid #ddd">30 min EF (récup)</td><td style="padding:8px;border:1px solid #ddd">4×2 min allure 10 km (récup 1 min)</td><td style="padding:8px;border:1px solid #ddd">1h00 — test 8 km</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">5</td><td style="padding:8px;border:1px solid #ddd">35 min EF</td><td style="padding:8px;border:1px solid #ddd">5×3 min allure 10 km</td><td style="padding:8px;border:1px solid #ddd">1h05</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">6</td><td style="padding:8px;border:1px solid #ddd">25 min EF</td><td style="padding:8px;border:1px solid #ddd">3×2 min allure 10 km (léger)</td><td style="padding:8px;border:1px solid #ddd">COURSE</td></tr>
      </table>

      <h2>Comment estimer ton allure 10 km</h2>
      <p>Si tu n'as jamais couru 10 km, fais le <strong>test des 2 km en fin de semaine 3</strong> : cours 2 km le plus vite possible après 15 min d'échauffement. Ton allure 10 km sera environ <strong>+ 30 à 45 secondes par km</strong> plus lente que ton allure 2 km.</p>

      <h2>3 règles d'or</h2>
      <ol>
        <li><strong>Prends tes jours de repos au sérieux</strong>. C'est pendant le repos que ton corps progresse, pas pendant l'effort. Un jour de récup entre chaque séance, minimum.</li>
        <li><strong>Mange une banane ou une poignée de dattes 1h avant</strong> la sortie longue. Hydrate-toi normalement — pas besoin de boisson spéciale pour moins d'1h.</li>
        <li><strong>Ne teste rien de nouveau le jour J</strong>. Pas de nouvelles chaussures, pas de nouveau gel, pas de nouvelle tenue. Ce que tu portes, tu l'as déjà testé en sortie longue.</li>
      </ol>

      <p>Ce plan est généré automatiquement dans FuelRun quand tu choisis « 10 km » comme objectif : les séances apparaissent dans ton calendrier avec les allures calibrées sur ta VMA.</p>
    `,
  },
  {
    slug: "nutrition-sortie-longue-running",
    title: "Nutrition avant et pendant une sortie longue : règles simples",
    description: "Que manger la veille, le matin et pendant une sortie longue de 1h30+ ? Un guide concret pour éviter le mur et récupérer plus vite, sans complications.",
    date: "2026-12-15",
    readingMin: 6,
    keywords: ["nutrition running", "sortie longue", "ravitaillement", "gel énergétique", "glucides running"],
    html: `
      <p>Au-delà d'1h30 d'effort, tes réserves de glycogène commencent à chuter. Si tu ne manges rien, tu finis au mur. Mais pas besoin de devenir obsessionnel : voici les règles qui marchent pour 90 % des coureurs.</p>

      <h2>La veille : pâtes, oui, mais pas trop</h2>
      <p>Le mythe du « plat de pâtes énorme » vient des années 80. La science actuelle est claire : <strong>300 à 400 g de féculents cuits</strong> au dîner de la veille suffisent amplement. Ce qui compte, c'est d'avoir maintenu un apport normal en glucides les 3 derniers jours, pas de faire une orgie la veille.</p>
      <ul>
        <li><strong>Féculents</strong> : pâtes, riz, pomme de terre, pain. Au choix.</li>
        <li><strong>Peu de fibres</strong> : évite les légumes crus ou très fibreux (chou, brocoli) qui fermentent.</li>
        <li><strong>Protéines modérées</strong> : un filet de poulet ou poisson, pas plus.</li>
        <li><strong>Pas d'alcool, pas d'épices fortes</strong>.</li>
      </ul>

      <h2>Le matin (2-3h avant)</h2>
      <p>Petit-déjeuner glucidique, pauvre en graisses et en fibres.</p>
      <ul>
        <li><strong>Options rapides :</strong> pain blanc + miel, flocons d'avoine + banane écrasée, galettes de riz + compote</li>
        <li><strong>Évite :</strong> lait entier, œufs, viennoiseries grasses (digestion lente)</li>
        <li><strong>Café :</strong> OK si tu as l'habitude, surtout pas une première fois le jour de la course</li>
        <li><strong>Hydratation :</strong> 500 mL d'eau au réveil, puis 100-200 mL toutes les 30 min jusqu'au départ</li>
      </ul>

      <h2>Juste avant (15-30 min)</h2>
      <p>Si le petit-déj est à plus de 2h, prends un snack rapide : <strong>1 banane, 2-3 dattes, ou 1 gel énergétique</strong>. 30 à 50 g de glucides, pas plus, pour éviter l'hypoglycémie réactionnelle au début de l'effort.</p>

      <h2>Pendant la sortie</h2>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px">
        <tr style="background:#f9f9f9"><th style="padding:8px;text-align:left;border:1px solid #ddd">Durée</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Glucides</th><th style="padding:8px;text-align:left;border:1px solid #ddd">Eau</th></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">1h - 1h30</td><td style="padding:8px;border:1px solid #ddd">Rien ou 1 gel à 1h</td><td style="padding:8px;border:1px solid #ddd">1-2 gorgées toutes les 20 min</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">1h30 - 2h30</td><td style="padding:8px;border:1px solid #ddd">30-40 g/h (1 gel toutes les 45 min)</td><td style="padding:8px;border:1px solid #ddd">400-500 mL/h</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd">2h30+</td><td style="padding:8px;border:1px solid #ddd">50-70 g/h (gel + boisson iso)</td><td style="padding:8px;border:1px solid #ddd">500-700 mL/h</td></tr>
      </table>
      <p><strong>Les gels à la caféine</strong> (75-100 mg) sont très efficaces après 1h30. Attention à ne pas en abuser : max 2 sur une sortie longue, sinon risque d'excitation puis d'effondrement.</p>

      <h2>Après : la fenêtre des 30 minutes</h2>
      <p>Dans les 30 minutes qui suivent l'arrêt, ton corps absorbe les nutriments 2 à 3 fois plus efficacement. C'est le moment où une collation glucides + protéines (ratio 3:1) relance la récupération.</p>
      <ul>
        <li><strong>Simple :</strong> banane + yaourt grec</li>
        <li><strong>Pratique :</strong> boisson de récup (poudre à mixer avec eau)</li>
        <li><strong>Maison :</strong> lait au chocolat (étonnamment efficace)</li>
      </ul>

      <h2>Les 3 erreurs classiques</h2>
      <ol>
        <li><strong>Tester un nouveau gel le jour J.</strong> Chaque marque, chaque arôme, chaque formule se teste à l'entraînement. Un gel qui ne passe pas = course gâchée.</li>
        <li><strong>Boire trop d'un coup.</strong> 500 mL en une gorgée à mi-course = crampes d'estomac assurées. Par petites gorgées régulières.</li>
        <li><strong>Attendre d'avoir faim.</strong> Quand tu as la sensation de faim ou de « coup de barre », il est déjà trop tard. L'apport glucidique se fait en préventif.</li>
      </ol>

      <p>Dans FuelRun Pro, le Coach te propose un plan nutrition personnalisé selon ta durée de sortie et ton objectif de course (route ou trail).</p>
    `,
  },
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
