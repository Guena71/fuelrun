import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { BG, SURF2, BORD, TXT, SUB, MUT, OR } from "../data/constants.js";
import { getPost, POSTS } from "../data/blog.js";
import { LogoBar } from "../components/HeroScreen.jsx";

export function BlogPostScreen(){
  var location = useLocation();
  var navigate = useNavigate();
  // L'écran est monté directement depuis App.jsx (indexOf("/blog/")===0),
  // pas via <Route path="/blog/:slug">, donc useParams ne fonctionne pas :
  // on parse le slug depuis le pathname.
  var slug = location.pathname.replace(/^\/blog\//, "").replace(/\/+$/, "");
  var post = getPost(slug);

  useEffect(function(){
    if (window.scrollTo) window.scrollTo(0, 0);
    var el = document.getElementById("main-scroll");
    if (el) el.scrollTop = 0;
  }, [slug]);

  if (!post) {
    return (
      <main style={{minHeight:"100vh",background:BG,padding:"40px 20px",textAlign:"center"}}>
        <LogoBar/>
        <div style={{marginTop:60,fontSize:18,color:SUB,fontWeight:600}}>Article introuvable.</div>
        <button onClick={function(){navigate("/blog");}} style={{marginTop:24,background:OR,color:"#fff",border:"none",borderRadius:12,padding:"12px 24px",fontSize:14,fontWeight:700,cursor:"pointer"}}>Voir tous les articles</button>
      </main>
    );
  }

  var url = "https://fuelrun.fr/blog/" + post.slug;
  var ogImage = "https://fuelrun.fr/og-image.svg";
  var jsonld = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    author: { "@type": "Organization", name: "FuelRun", url: "https://fuelrun.fr" },
    publisher: {
      "@type": "Organization",
      name: "GAP APP",
      logo: { "@type": "ImageObject", url: "https://fuelrun.fr/icon-512.png" }
    },
    mainEntityOfPage: url,
    image: ogImage,
    keywords: (post.keywords||[]).join(", "),
  };

  var related = POSTS.filter(function(p){return p.slug!==post.slug;}).slice(0,2);

  return (
    <main style={{minHeight:"100vh",background:BG,padding:"0 20px 40px"}}>
      <title>{post.title} | FuelRun</title>
      <meta name="description" content={post.description}/>
      <link rel="canonical" href={url}/>
      <meta property="og:type" content="article"/>
      <meta property="og:title" content={post.title}/>
      <meta property="og:description" content={post.description}/>
      <meta property="og:url" content={url}/>
      <meta property="og:image" content={ogImage}/>
      <meta property="og:locale" content="fr_FR"/>
      <meta property="article:published_time" content={post.date}/>
      <meta name="twitter:card" content="summary_large_image"/>
      <meta name="twitter:title" content={post.title}/>
      <meta name="twitter:description" content={post.description}/>
      <meta name="twitter:image" content={ogImage}/>
      <script type="application/ld+json">{JSON.stringify(jsonld)}</script>

      <LogoBar/>
      <div style={{paddingTop:16,marginBottom:10}}>
        <button onClick={function(){navigate("/blog");}} style={{background:"none",border:"none",color:OR,fontSize:14,fontWeight:600,cursor:"pointer",padding:0}}>← Tous les articles</button>
      </div>
      <article style={{maxWidth:720,margin:"0 auto"}}>
        <div style={{fontSize:11,fontWeight:700,color:OR,textTransform:"uppercase",letterSpacing:0.6,marginTop:20,marginBottom:8}}>
          {new Date(post.date).toLocaleDateString("fr-FR",{year:"numeric",month:"long",day:"numeric"})} · {post.readingMin} min de lecture
        </div>
        <h1 style={{fontSize:30,fontWeight:800,color:TXT,lineHeight:1.2,margin:"0 0 16px",letterSpacing:"-0.5px"}}>{post.title}</h1>
        <p style={{fontSize:16,color:SUB,lineHeight:1.65,margin:"0 0 24px",fontWeight:500}}>{post.description}</p>
        <div className="blog-body" style={{color:TXT,fontSize:15,lineHeight:1.75}} dangerouslySetInnerHTML={{__html: post.html}}/>
        <style>{`.blog-body h2{font-size:21px;font-weight:800;margin:28px 0 12px;color:${TXT};letter-spacing:-0.2px}.blog-body h3{font-size:17px;font-weight:700;margin:20px 0 10px;color:${TXT}}.blog-body p{margin:0 0 14px}.blog-body ul,.blog-body ol{margin:0 0 16px;padding-left:22px}.blog-body li{margin-bottom:6px}.blog-body strong{color:${TXT};font-weight:700}.blog-body table th,.blog-body table td{font-size:14px;color:#111 !important}.blog-body table th{background:#e5e5e5 !important}.blog-body table td{background:#f5f5f5 !important}`}</style>

        {related.length>0&&(
          <div style={{marginTop:40,paddingTop:24,borderTop:"1px solid "+BORD}}>
            <div style={{fontSize:13,fontWeight:700,color:MUT,textTransform:"uppercase",letterSpacing:0.6,marginBottom:14}}>À lire ensuite</div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {related.map(function(r){
                return (
                  <div key={r.slug} onClick={function(){navigate("/blog/"+r.slug);}} style={{background:SURF2,border:"1px solid "+BORD,borderRadius:12,padding:"14px 16px",cursor:"pointer"}}>
                    <div style={{fontSize:14,fontWeight:700,color:TXT,marginBottom:4}}>{r.title}</div>
                    <div style={{fontSize:12,color:SUB}}>{r.description.slice(0,110)}…</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div style={{marginTop:40,padding:"24px 20px",background:OR+"15",border:"1px solid "+OR+"44",borderRadius:16,textAlign:"center"}}>
          <div style={{fontSize:16,fontWeight:800,color:TXT,marginBottom:6}}>Essaie FuelRun gratuitement</div>
          <div style={{fontSize:13,color:SUB,marginBottom:14,lineHeight:1.5}}>Plan d'entraînement personnalisé selon ta VMA et ton objectif — 14 jours gratuits sur toutes les formules.</div>
          <button onClick={function(){navigate("/");}} style={{background:OR,color:"#fff",border:"none",borderRadius:12,padding:"14px 26px",fontSize:19,fontWeight:700,cursor:"pointer"}}>Démarrer →</button>
        </div>
      </article>
    </main>
  );
}
