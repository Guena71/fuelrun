import { useNavigate } from "react-router-dom";
import { BG, SURF2, BORD, TXT, SUB, MUT, OR } from "../data/constants.js";
import { POSTS } from "../data/blog.js";
import { LogoBar } from "../components/HeroScreen.jsx";

export function BlogScreen(){
  var navigate = useNavigate();
  return (
    <main style={{minHeight:"100vh",background:BG,padding:"0 20px 40px"}}>
      <title>Blog running — plans, VMA, trail, nutrition | FuelRun</title>
      <meta name="description" content="Conseils, plans d'entraînement et guides pour progresser en running, trail et sur la route. Marathon, semi-marathon, VMA, nutrition."/>
      <link rel="canonical" href="https://fuelrun.fr/blog"/>
      <meta property="og:title" content="Blog running FuelRun — conseils, plans et VMA"/>
      <meta property="og:description" content="Conseils, plans d'entraînement et guides pour progresser en running."/>
      <meta property="og:url" content="https://fuelrun.fr/blog"/>

      <LogoBar/>
      <div style={{paddingTop:24,marginBottom:20}}>
        <div style={{fontSize:28,fontWeight:800,color:TXT,marginBottom:6,letterSpacing:"-0.4px"}}>Blog running</div>
        <div style={{fontSize:14,color:SUB}}>Plans, méthodes et guides par l'équipe FuelRun.</div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {POSTS.map(function(post){
          return (
            <article key={post.slug}
              onClick={function(){navigate("/blog/"+post.slug);}}
              style={{background:SURF2,border:"1px solid "+BORD,borderRadius:16,padding:"18px 20px",cursor:"pointer"}}>
              <div style={{fontSize:11,fontWeight:700,color:OR,textTransform:"uppercase",letterSpacing:0.6,marginBottom:6}}>
                {new Date(post.date).toLocaleDateString("fr-FR",{year:"numeric",month:"long",day:"numeric"})} · {post.readingMin} min de lecture
              </div>
              <h2 style={{fontSize:18,fontWeight:800,color:TXT,margin:"0 0 8px",lineHeight:1.35}}>{post.title}</h2>
              <p style={{fontSize:14,color:SUB,margin:"0 0 10px",lineHeight:1.55}}>{post.description}</p>
              <div style={{fontSize:13,color:OR,fontWeight:600}}>Lire l'article →</div>
            </article>
          );
        })}
      </div>
      <div style={{marginTop:28,textAlign:"center",fontSize:13,color:MUT}}>
        D'autres articles arrivent chaque semaine.
      </div>
    </main>
  );
}
