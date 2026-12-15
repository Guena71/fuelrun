// Post-build : genere un HTML statique par article blog avec les bonnes meta.
// Les crawlers (Google, Facebook, Twitter) voient les bons meta sans executer JS.
// Le bundle React charge ensuite et hydrate normalement avec useParams.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");
const srcData = path.join(root, "src", "data", "blog.js");

if (!fs.existsSync(distDir)) {
  console.error("dist/ introuvable — lance `npm run build` d'abord");
  process.exit(1);
}

// Extraction ultra-simple des articles depuis blog.js (eval partielle)
const blogJs = fs.readFileSync(srcData, "utf8");
const match = blogJs.match(/export var POSTS\s*=\s*(\[[\s\S]*?\n\]);/);
if (!match) { console.error("POSTS introuvable dans blog.js"); process.exit(1); }

// On exploite le fait que blog.js est pur ES data litteral : eval sandbox
const POSTS = Function(`"use strict";return (${match[1]})`)();
console.log(`${POSTS.length} article(s) a prerender`);

const templatePath = path.join(distDir, "index.html");
const template = fs.readFileSync(templatePath, "utf8");

function esc(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function rewriteHead(html, { title, description, url, type, keywords, date }) {
  let out = html;
  // <title>
  out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  // meta description
  out = out.replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}"/>`);
  // canonical
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}"/>`);
  // og:title / og:description / og:url / og:type
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}"/>`);
  out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}"/>`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${esc(url)}"/>`);
  if (/<meta property="og:type" content="[^"]*"\s*\/?>/.test(out)) {
    out = out.replace(/<meta property="og:type" content="[^"]*"\s*\/?>/, `<meta property="og:type" content="${type}"/>`);
  } else {
    out = out.replace("</head>", `<meta property="og:type" content="${type}"/>\n</head>`);
  }
  // twitter
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(title)}"/>`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(description)}"/>`);
  // Injection JSON-LD + meta article:published_time
  const extra = date ? `<meta property="article:published_time" content="${date}"/>` : "";
  const jsonld = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: description,
    datePublished: date,
    author: { "@type": "Organization", name: "FuelRun", url: "https://fuelrun.fr" },
    publisher: {
      "@type": "Organization",
      name: "GAP APP",
      logo: { "@type": "ImageObject", url: "https://fuelrun.fr/icon-512.png" },
    },
    mainEntityOfPage: url,
    image: "https://fuelrun.fr/og-image.svg",
    keywords: (keywords || []).join(", "),
  };
  const jsonldTag = `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>`;
  out = out.replace("</head>", `${extra}\n${jsonldTag}\n</head>`);
  return out;
}

for (const post of POSTS) {
  const url = `https://fuelrun.fr/blog/${post.slug}`;
  const html = rewriteHead(template, {
    title: `${post.title} | FuelRun`,
    description: post.description,
    url,
    type: "article",
    keywords: post.keywords,
    date: post.date,
  });
  const outDir = path.join(distDir, "blog", post.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  console.log(`  ${post.slug} -> dist/blog/${post.slug}/index.html`);
}

// Page /blog (liste)
const listHtml = rewriteHead(template, {
  title: "Blog running — plans, VMA, trail, nutrition | FuelRun",
  description: "Conseils, plans d'entraînement et guides pour progresser en running, trail et sur la route. Marathon, semi-marathon, VMA, nutrition.",
  url: "https://fuelrun.fr/blog",
  type: "website",
  keywords: ["blog running", "plans entraînement", "marathon", "trail", "VMA"],
  date: null,
});
fs.mkdirSync(path.join(distDir, "blog"), { recursive: true });
fs.writeFileSync(path.join(distDir, "blog", "index.html"), listHtml, "utf8");
console.log(`  (liste) -> dist/blog/index.html`);

// Pages landing produit (par distance)
const landingSrc = path.join(root, "src", "data", "landing.js");
const landingJs = fs.readFileSync(landingSrc, "utf8");
const landingMatch = landingJs.match(/export var LANDINGS\s*=\s*(\[[\s\S]*?\n\]);/);
if (landingMatch) {
  const LANDINGS = Function(`"use strict";return (${landingMatch[1]})`)();
  console.log(`\n${LANDINGS.length} landing(s) a prerender`);
  for (const lp of LANDINGS) {
    const url = `https://fuelrun.fr/${lp.slug}`;
    const html = rewriteHead(template, {
      title: `${lp.title} | FuelRun`,
      description: lp.description,
      url,
      type: "website",
      keywords: lp.keywords,
      date: null,
    });
    const outDir = path.join(distDir, lp.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
    console.log(`  ${lp.slug} -> dist/${lp.slug}/index.html`);
  }
}

console.log("\nPrerender termine.");
