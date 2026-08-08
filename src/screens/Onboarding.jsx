import { useState } from "react";
import { BG, SURF, SURF2, BORD, TXT, SUB, MUT, OR, GR, BL, RE } from "../data/constants.js";
import { LEVELS } from "../data/training.js";
import { weeksUntil } from "../utils/date.js";
import { useRaces, suggestRaces, haversineKm } from "../utils/races.js";
import { Btn, Chip, Card } from "../components/ui.jsx";
import { LogoBar } from "../components/HeroScreen.jsx";

var CITY_COORDS={
  "paris":{lat:48.86,lng:2.35},"lyon":{lat:45.75,lng:4.83},"marseille":{lat:43.30,lng:5.37},
  "bordeaux":{lat:44.84,lng:-0.58},"nantes":{lat:47.22,lng:-1.55},"toulouse":{lat:43.60,lng:1.44},
  "nice":{lat:43.70,lng:7.27},"strasbourg":{lat:48.57,lng:7.75},"lille":{lat:50.63,lng:3.06},
  "rennes":{lat:48.11,lng:-1.68},"annecy":{lat:45.90,lng:6.12},"chamonix":{lat:45.92,lng:6.87},
  "grenoble":{lat:45.19,lng:5.72},"montpellier":{lat:43.61,lng:3.88},"tours":{lat:47.39,lng:0.69},
  "dijon":{lat:47.32,lng:5.04},"reims":{lat:49.25,lng:4.03},"metz":{lat:49.12,lng:6.18},
  "brussels":{lat:50.85,lng:4.35},"london":{lat:51.50,lng:-0.12},"berlin":{lat:52.52,lng:13.40},
  "madrid":{lat:40.42,lng:-3.70},"barcelona":{lat:41.39,lng:2.15},"rome":{lat:41.90,lng:12.49},
  "amsterdam":{lat:52.37,lng:4.90},"zurich":{lat:47.38,lng:8.54},"geneve":{lat:46.20,lng:6.15}
};

export function Onboarding(p){
  var [step,setStep]=useState(0);
  var [name,setName]=useState("");
  var [level,setLevel]=useState("");
  var [selected,setSelected]=useState(null);
  var [tab,setTab]=useState("route");
  var [search,setSearch]=useState("");
  var [custom,setCustom]=useState([]);
  var [showCustom,setShowCustom]=useState(false);
  var [cn,setCn]=useState("");var [cd,setCd]=useState("");var [cdt,setCdt]=useState("");var [ct,setCt]=useState("route");
  var [userPos,setUserPos]=useState(null);var [locLoading,setLocLoading]=useState(false);var [locError,setLocError]=useState(null);var [nearMe,setNearMe]=useState(false);
  var [showCityFallback,setShowCityFallback]=useState(false);var [cityInput,setCityInput]=useState("");
  var fetchedRaces=useRaces();

  function confirmCustom(){
    if(!cn||!cd||!cdt)return;
    var r={id:Date.now(),name:cn,dist:parseFloat(cd),type:ct,date:cdt,city:"Personnalisé",custom:true};
    setCustom(function(prev){return [r].concat(prev);});
    setSelected(r);setShowCustom(false);setCn("");setCd("");setCdt("");
  }

  function applyCity(){
    var key=cityInput.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
    var coords=CITY_COORDS[key];
    if(!coords){setLocError("Ville non reconnue, essaie une grande ville proche");return;}
    setUserPos(coords);setNearMe(true);setShowCityFallback(false);setLocError(null);
  }

  function requestLocation(){
    if(!navigator.geolocation){setShowCityFallback(true);return;}
    setLocLoading(true);setLocError(null);setShowCityFallback(false);
    navigator.geolocation.getCurrentPosition(
      function(pos){setUserPos({lat:pos.coords.latitude,lng:pos.coords.longitude});setLocLoading(false);setNearMe(true);},
      function(err){setLocLoading(false);if(err.code===1){setLocError("Permission refusée");}else{setLocError("Géolocalisation indisponible");}setShowCityFallback(true);},
      {timeout:8000,maximumAge:60000}
    );
  }

  function done(race){
    p.onDone({name:name,age:"",weight:"",height:"",sex:"M",level:level,sessWeek:3,kmWeek:25,race:race||null});
  }

  var canNext=step===0?!!name.trim():step===1?!!level:true;
  var todayStr=new Date().toISOString().slice(0,10);
  var allRaces=fetchedRaces.concat(custom).filter(function(r){return r.date>=todayStr;});
  var filtered=allRaces.filter(function(r){
    if(r.type!==tab)return false;
    if(!search)return true;
    var q=search.toLowerCase();
    return r.name.toLowerCase().includes(q)||r.city.toLowerCase().includes(q);
  });
  var sorted=filtered.slice().sort(function(a,b){
    if(nearMe&&userPos&&a.lat!=null&&b.lat!=null){return haversineKm(userPos.lat,userPos.lng,a.lat,a.lng)-haversineKm(userPos.lat,userPos.lng,b.lat,b.lng);}
    return new Date(a.date)-new Date(b.date);
  });
  var miniProfile={level:level||"beginner",kmWeek:25};
  var suggestions=level?suggestRaces(miniProfile,allRaces,tab):[];

  function renderStep(){
    // Étape 0 — Prénom
    if(step===0){return(
      <div>
        <div style={{fontSize:28,fontWeight:800,color:TXT,marginBottom:8,letterSpacing:"-0.3px"}}>Quel est ton prénom ?</div>
        <div style={{fontSize:15,color:SUB,marginBottom:32}}>On personnalise tout pour toi.</div>
        <input
          value={name}
          onChange={function(e){setName(e.target.value);}}
          onKeyDown={function(e){if(e.key==="Enter"&&name.trim())setStep(1);}}
          placeholder="Prénom"
          autoFocus
          style={{width:"100%",background:SURF2,border:"1.5px solid "+(name?OR:BORD),borderRadius:14,padding:"16px 18px",color:TXT,fontSize:20,fontWeight:600,outline:"none",fontFamily:"inherit"}}
        />
        <div style={{marginTop:16,fontSize:13,color:MUT,lineHeight:1.6}}>
          Âge, poids et autres informations se configurent dans ton profil après l'inscription.
        </div>
      </div>
    );}

    // Étape 1 — Niveau
    if(step===1){return(
      <div>
        <div style={{fontSize:28,fontWeight:800,color:TXT,marginBottom:8,letterSpacing:"-0.3px"}}>Ton niveau de coureur ?</div>
        <div style={{fontSize:15,color:SUB,marginBottom:24}}>Sois honnête, c'est pour adapter ton plan.</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {LEVELS.map(function(l){var on=level===l.id;return(
            <div key={l.id} onClick={function(){setLevel(l.id);}} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:14,border:"1.5px solid "+(on?OR:BORD),background:on?OR+"15":SURF,cursor:"pointer"}}>
              <span style={{fontSize:24}}>{l.emoji}</span>
              <div style={{flex:1}}><div style={{fontSize:15,fontWeight:600,color:on?OR:TXT}}>{l.label}</div><div style={{fontSize:12,color:MUT,marginTop:2}}>{l.sub}</div></div>
              <div style={{width:18,height:18,borderRadius:"50%",border:"2px solid "+(on?OR:BORD),background:on?OR:"transparent",flexShrink:0}}/>
            </div>
          );})}
        </div>
      </div>
    );}

    // Étape 2 — Course (optionnelle) — même expérience que l'onglet Courses
    return(
      <div>
        <div style={{fontSize:28,fontWeight:800,color:TXT,marginBottom:4,letterSpacing:"-0.3px"}}>Ta prochaine course ?</div>
        <div style={{fontSize:15,color:SUB,marginBottom:16}}>Optionnel — tu peux en choisir une plus tard.</div>

        {/* Suggestions "Pour toi" basées sur le niveau */}
        {suggestions.length>0&&(
          <div style={{marginBottom:18}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
              <div style={{fontSize:13,fontWeight:700,color:TXT}}>Pour toi</div>
              <div style={{padding:"2px 8px",borderRadius:20,background:OR+"22",border:"1px solid "+OR+"44"}}><span style={{fontSize:10,color:OR,fontWeight:700}}>Selon ton niveau</span></div>
            </div>
            <div style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:4,touchAction:"pan-x"}}>
              {suggestions.map(function(r){
                var on=selected&&selected.id===r.id;var col=r.type==="trail"?GR:BL;var wks=weeksUntil(r.date);
                return(
                  <div key={r.id} onClick={function(){setSelected(on?null:r);}} style={{flexShrink:0,width:160,borderRadius:16,background:on?OR+"15":SURF,border:"1.5px solid "+(on?OR:BORD),padding:14,cursor:"pointer",position:"relative"}}>
                    {r.star?<div style={{position:"absolute",top:8,right:8,fontSize:11}}>⭐</div>:null}
                    <div style={{fontSize:11,fontWeight:700,color:col,textTransform:"uppercase",letterSpacing:0.8,marginBottom:6}}>{r.type==="trail"?"Trail":"Route"}</div>
                    <div style={{fontSize:13,fontWeight:700,color:TXT,lineHeight:1.3,marginBottom:4}}>{r.name}</div>
                    <div style={{fontSize:12,color:SUB,marginBottom:8}}>{r.city}</div>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <span style={{fontSize:14,fontWeight:800,color:col}}>{r.dist}<span style={{fontSize:10,fontWeight:500,marginLeft:2}}>km</span></span>
                      <span style={{fontSize:10,color:MUT}}>{wks} sem.</span>
                    </div>
                    {on&&<div style={{position:"absolute",bottom:10,right:10,width:18,height:18,borderRadius:"50%",background:OR,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#fff",fontWeight:700}}>✓</div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <input value={search} onChange={function(e){setSearch(e.target.value);}} placeholder="Rechercher une course ou une ville…" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:12,padding:"11px 14px",color:TXT,fontSize:14,outline:"none",marginBottom:10,fontFamily:"inherit"}}/>
        <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap",alignItems:"center"}}>
          <Chip label="Route" active={tab==="route"} onClick={function(){setTab("route");}}/>
          <Chip label="Trail" active={tab==="trail"} color={GR} onClick={function(){setTab("trail");}}/>
          <button onClick={function(){if(nearMe){setNearMe(false);setShowCityFallback(false);}else{requestLocation();}}} style={{display:"flex",alignItems:"center",gap:5,background:nearMe?OR+"22":"none",border:"1px solid "+(nearMe?OR:BORD),borderRadius:20,padding:"7px 14px",color:nearMe?OR:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
            {locLoading?"⏳":"📍"}{locLoading?"Localisation…":nearMe?"Près de moi ✓":"Près de moi"}
          </button>
          {locError?<span style={{fontSize:11,color:RE}}>{locError}</span>:null}
          <button onClick={function(){setShowCustom(true);}} style={{marginLeft:"auto",background:"none",border:"1px solid "+BORD,borderRadius:20,padding:"7px 14px",color:BL,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>+ Ajouter</button>
        </div>

        {showCityFallback?(
          <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center"}}>
            <input value={cityInput} onChange={function(e){setCityInput(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")applyCity();}} placeholder="Ta ville (ex: Lyon, Paris…)" style={{flex:1,background:SURF2,border:"1px solid "+OR+"55",borderRadius:10,padding:"10px 12px",color:TXT,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
            <button onClick={applyCity} style={{background:OR,border:"none",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>OK</button>
            <button onClick={function(){setShowCityFallback(false);setLocError(null);}} style={{background:"none",border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:MUT,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>✕</button>
          </div>
        ):null}

        {showCustom?(<Card style={{padding:16,marginBottom:14}}>
          <div style={{fontSize:14,fontWeight:600,color:TXT,marginBottom:12}}>Ma course personnalisée</div>
          <div style={{marginBottom:10}}>
            <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Nom de la course</label>
            <input value={cn} onChange={function(e){setCn(e.target.value);}} placeholder="Ex : Marathon de Paris" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
            <div>
              <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Distance (km)</label>
              <input value={cd} onChange={function(e){setCd(e.target.value);}} type="number" inputMode="decimal" placeholder="Ex : 42" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit",boxSizing:"border-box"}}/>
            </div>
            <div>
              <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Date de la course</label>
              <input value={cdt} onChange={function(e){setCdt(e.target.value);}} type="date" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:cdt?TXT:MUT,fontSize:14,outline:"none",colorScheme:"dark",fontFamily:"inherit",boxSizing:"border-box"}}/>
            </div>
          </div>
          <div style={{marginBottom:12}}>
            <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Type</label>
            <div style={{display:"flex",gap:8}}>
              <Chip label="Route" active={ct==="route"} onClick={function(){setCt("route");}}/>
              <Chip label="Trail" active={ct==="trail"} color={GR} onClick={function(){setCt("trail");}}/>
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <Btn label="Ajouter" onClick={confirmCustom} size="sm" disabled={!cn||!cd||!cdt} style={{flex:1}}/>
            <Btn label="Annuler" onClick={function(){setShowCustom(false);}} variant="ghost" size="sm" style={{flex:1}}/>
          </div>
        </Card>):null}

        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {sorted.map(function(r){
            var on=selected&&selected.id===r.id;var col=r.type==="trail"?GR:BL;
            var distFromUser=(nearMe&&userPos&&r.lat!=null)?haversineKm(userPos.lat,userPos.lng,r.lat,r.lng):null;
            return(
              <div key={r.id} onClick={function(){setSelected(on?null:r);}} style={{display:"flex",alignItems:"center",gap:12,padding:"13px 16px",borderRadius:14,border:"1.5px solid "+(on?OR:BORD),background:on?OR+"12":SURF,cursor:"pointer"}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:14,fontWeight:600,color:on?OR:TXT,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.name}{r.star?" ⭐":""}</div>
                  <div style={{display:"flex",gap:8,marginTop:3,flexWrap:"wrap"}}>
                    <span style={{fontSize:12,color:MUT}}>{r.city}</span>
                    <span style={{fontSize:12,color:MUT}}>·</span>
                    <span style={{fontSize:12,fontWeight:600,color:col+"cc"}}>{r.dist} km</span>
                    <span style={{fontSize:12,color:MUT}}>·</span>
                    <span style={{fontSize:12,color:MUT}}>{weeksUntil(r.date)} sem.</span>
                    {distFromUser!=null&&<><span style={{fontSize:12,color:MUT}}>·</span><span style={{fontSize:12,color:OR,fontWeight:600}}>📍 {Math.round(distFromUser)} km</span></>}
                  </div>
                </div>
                {on?<div style={{color:OR,fontSize:16,fontWeight:700,flexShrink:0}}>✓</div>:null}
              </div>
            );
          })}
          {sorted.length===0&&<div style={{padding:"20px 0",textAlign:"center",fontSize:13,color:MUT}}>Aucune course ne correspond à ta recherche.</div>}
        </div>
      </div>
    );
  }

  return(
    <div style={{minHeight:"100vh",background:BG,display:"flex",flexDirection:"column"}}>
      <LogoBar/>
      <div style={{padding:"12px 24px 0"}}>
        <div style={{display:"flex",gap:4,marginBottom:4}}>
          {[0,1,2].map(function(i){return <div key={i} style={{flex:1,height:3,borderRadius:2,background:i<=step?OR:SURF2}}/>;})}</div>
        <div style={{fontSize:12,color:MUT,marginTop:6,textAlign:"right"}}>{step+1} / 3</div>
      </div>
      <div style={{flex:1,padding:"32px 24px 120px",overflowY:"auto"}}>{renderStep()}</div>
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,padding:"16px 24px 28px",background:"linear-gradient(to top,"+BG+" 70%,transparent)",display:"flex",flexDirection:"column",gap:8}}>
        <div style={{display:"flex",gap:10}}>
          {step>0?<Btn label="Retour" onClick={function(){setStep(function(s){return s-1;});}} variant="ghost" style={{flex:1}}/>:null}
          <Btn
            label={step===2?(selected?"Lancer FuelRun":"Lancer sans course"):"Continuer"}
            onClick={function(){
              if(step===2){done(selected);}
              else{setStep(function(s){return s+1;});}
            }}
            disabled={!canNext}
            style={{flex:2}}
          />
        </div>
        {step===2&&(
          <button onClick={function(){done(null);}} style={{background:"none",border:"none",color:MUT,fontSize:13,cursor:"pointer",fontFamily:"inherit",textAlign:"center",padding:"4px 0"}}>
            Passer cette étape →
          </button>
        )}
      </div>
    </div>
  );
}
