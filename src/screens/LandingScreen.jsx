// Page landing orientée SEO + conversion.
// Rendu statique pour les crawlers par scripts/prerender-landing.mjs
// (title, meta, JSON-LD). Le JS hydrate ensuite normalement.
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { BG, SURF, SURF2, BORD, TXT, SUB, MUT, OR, BL, GR } from "../data/constants.js";
import { findLanding } from "../data/landing.js";
import { RunnerHero } from "../components/RunnerHero.jsx";

export function LandingScreen() {
  var location = useLocation();
  var slug = location.pathname.replace(/^\/+/, "");
  var page = findLanding(slug);
  var navigate = useNavigate();

  if (!page) {
    return (
      <main style={{ minHeight:"100vh", background:BG, color:TXT, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:18, fontWeight:700, marginBottom:8 }}>Page introuvable</div>
          <button onClick={function(){navigate("/");}} style={{ marginTop:12, padding:"10px 16px", borderRadius:10, background:OR, color:"#fff", border:"none", fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Retour à l'accueil</button>
        </div>
      </main>
    );
  }

  function handleCta() { navigate("/"); }

  return (
    <main style={{ minHeight:"100vh", background:BG, color:TXT, fontFamily:"inherit" }}>
      {/* React 19 : balises hoistées vers <head> au rendu */}
      <title>{page.title + " | FuelRun"}</title>
      <meta name="description" content={page.description} />
      <link rel="canonical" href={"https://fuelrun.fr/" + page.slug} />
      <meta property="og:title" content={page.title + " | FuelRun"} />
      <meta property="og:description" content={page.description} />
      <meta property="og:url" content={"https://fuelrun.fr/" + page.slug} />
      <meta property="og:type" content="website" />
      <script type="application/ld+json">{JSON.stringify({
        "@context":"https://schema.org",
        "@type":"Product",
        name: page.title,
        description: page.description,
        brand: { "@type":"Brand", name:"FuelRun" },
        url: "https://fuelrun.fr/" + page.slug,
        image: "https://fuelrun.fr/og-image.svg",
        offers: { "@type":"Offer", price:"0", priceCurrency:"EUR", availability:"https://schema.org/InStock", url:"https://fuelrun.fr/" },
      })}</script>

      {/* Header */}
      <header style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 20px", borderBottom:"1px solid "+BORD }}>
        <div onClick={function(){navigate("/");}} style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer" }}>
          <RunnerHero size={32} />
          <span style={{ fontSize:22, fontWeight:800, letterSpacing:"-0.4px" }}>FuelRun</span>
        </div>
        <button onClick={handleCta} style={{ padding:"8px 14px", borderRadius:10, background:OR, color:"#fff", border:"none", fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"inherit" }}>Essayer gratuit</button>
      </header>

      {/* Hero */}
      <section style={{ padding:"48px 20px 40px", textAlign:"center", maxWidth:720, margin:"0 auto" }}>
        <div style={{ fontSize:12, fontWeight:800, color:OR, textTransform:"uppercase", letterSpacing:1.5, marginBottom:12 }}>{page.hero.kicker}</div>
        <h1 style={{ fontSize:36, fontWeight:800, letterSpacing:"-0.8px", lineHeight:1.15, margin:"0 0 16px" }}>{page.hero.h1}</h1>
        <p style={{ fontSize:16, color:SUB, lineHeight:1.5, margin:"0 0 28px" }}>{page.hero.sub}</p>
        <button onClick={handleCta} style={{ padding:"14px 28px", borderRadius:14, background:OR, color:"#fff", border:"none", fontWeight:800, fontSize:15, cursor:"pointer", fontFamily:"inherit", boxShadow:"0 6px 20px "+OR+"44" }}>{page.cta} →</button>
        <div style={{ fontSize:12, color:MUT, marginTop:12 }}>Essai gratuit 14 jours · Sans CB</div>
      </section>

      {/* Bénéfices */}
      <section style={{ padding:"24px 20px 48px", maxWidth:900, margin:"0 auto" }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(240px, 1fr))", gap:16 }}>
          {page.benefits.map(function(b, i){
            return (
              <div key={i} style={{ padding:20, borderRadius:14, background:SURF, border:"1px solid "+BORD }}>
                <div style={{ fontSize:28, marginBottom:10 }}>{b.icon}</div>
                <div style={{ fontSize:15, fontWeight:700, marginBottom:6 }}>{b.title}</div>
                <div style={{ fontSize:13, color:SUB, lineHeight:1.5 }}>{b.body}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Structure du plan */}
      <section style={{ padding:"24px 20px 48px", maxWidth:720, margin:"0 auto" }}>
        <h2 style={{ fontSize:24, fontWeight:800, letterSpacing:"-0.4px", marginBottom:18 }}>{page.plan.title}</h2>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {page.plan.rows.map(function(r, i){
            return (
              <div key={i} style={{ padding:"14px 16px", borderRadius:12, background:SURF2, border:"1px solid "+BORD }}>
                <div style={{ fontSize:13, fontWeight:700, color:OR, marginBottom:4 }}>{r.label}</div>
                <div style={{ fontSize:13, color:TXT, lineHeight:1.5 }}>{r.body}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Témoignage */}
      <section style={{ padding:"24px 20px 48px", maxWidth:720, margin:"0 auto" }}>
        <div style={{ padding:24, borderRadius:16, background:"linear-gradient(135deg,"+OR+"14,"+BL+"08)", border:"1px solid "+OR+"44" }}>
          <div style={{ fontSize:16, color:TXT, lineHeight:1.5, fontStyle:"italic", marginBottom:12 }}>&ldquo;{page.testimonial.quote}&rdquo;</div>
          <div style={{ fontSize:13, color:SUB, fontWeight:600 }}>— {page.testimonial.author}</div>
        </div>
      </section>

      {/* CTA final */}
      <section style={{ padding:"24px 20px 64px", textAlign:"center", maxWidth:600, margin:"0 auto" }}>
        <h2 style={{ fontSize:22, fontWeight:800, marginBottom:16 }}>Prêt à commencer ?</h2>
        <p style={{ fontSize:14, color:SUB, marginBottom:20 }}>Crée ton compte, choisis ta course, FuelRun construit ton plan en 30 secondes.</p>
        <button onClick={handleCta} style={{ padding:"14px 28px", borderRadius:14, background:OR, color:"#fff", border:"none", fontWeight:800, fontSize:15, cursor:"pointer", fontFamily:"inherit", boxShadow:"0 6px 20px "+OR+"44" }}>{page.cta} →</button>
        <div style={{ fontSize:12, color:MUT, marginTop:12 }}>Essai gratuit 14 jours · Sans CB</div>
      </section>

      <footer style={{ padding:"24px 20px", borderTop:"1px solid "+BORD, textAlign:"center", color:MUT, fontSize:12 }}>
        <a href="/" style={{ color:MUT, textDecoration:"none", margin:"0 10px" }}>Accueil</a>·
        <a href="/blog" style={{ color:MUT, textDecoration:"none", margin:"0 10px" }}>Blog</a>·
        <a href="/privacy" style={{ color:MUT, textDecoration:"none", margin:"0 10px" }}>Confidentialité</a>
      </footer>
    </main>
  );
}
