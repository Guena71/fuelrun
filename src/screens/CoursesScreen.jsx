import { useState } from "react";
import { SURF, SURF2, BORD, TXT, SUB, MUT, OR, GR, BL, RE } from "../data/constants.js";
import { weeksUntil } from "../utils/date.js";
import { regInfo } from "../data/races.js";
import { ls, lsSet } from "../utils/storage.js";
import { useRaces, suggestRaces, haversineKm } from "../utils/races.js";
import { planLevel } from "../utils/nutrition.js";
import { LogoBar } from "../components/HeroScreen.jsx";
import { Btn, Chip, Card } from "../components/ui.jsx";

// Clé = nom de ville normalisé (sans accents, lowercase, hors ponctuation).
var CITY_COORDS={
  // France — grandes villes
  "paris":{lat:48.86,lng:2.35},"lyon":{lat:45.75,lng:4.83},"marseille":{lat:43.30,lng:5.37},
  "bordeaux":{lat:44.84,lng:-0.58},"nantes":{lat:47.22,lng:-1.55},"toulouse":{lat:43.60,lng:1.44},
  "nice":{lat:43.70,lng:7.27},"strasbourg":{lat:48.57,lng:7.75},"lille":{lat:50.63,lng:3.06},
  "rennes":{lat:48.11,lng:-1.68},"montpellier":{lat:43.61,lng:3.88},"tours":{lat:47.39,lng:0.69},
  "dijon":{lat:47.32,lng:5.04},"reims":{lat:49.25,lng:4.03},"metz":{lat:49.12,lng:6.18},
  "grenoble":{lat:45.19,lng:5.72},"nancy":{lat:48.69,lng:6.18},"annecy":{lat:45.90,lng:6.12},
  "angers":{lat:47.47,lng:-0.55},"clermont ferrand":{lat:45.78,lng:3.08},"orleans":{lat:47.90,lng:1.91},
  // Bretagne
  "saint malo":{lat:48.65,lng:-2.01},"cancale":{lat:48.68,lng:-1.85},"dinard":{lat:48.63,lng:-2.06},
  "dinan":{lat:48.46,lng:-2.05},"saint brieuc":{lat:48.51,lng:-2.77},"brest":{lat:48.39,lng:-4.49},
  "quimper":{lat:47.99,lng:-4.10},"lorient":{lat:47.75,lng:-3.36},"vannes":{lat:47.66,lng:-2.76},
  "lannion":{lat:48.73,lng:-3.46},"morlaix":{lat:48.58,lng:-3.83},"concarneau":{lat:47.87,lng:-3.92},
  "fougeres":{lat:48.35,lng:-1.20},"redon":{lat:47.65,lng:-2.08},"ploermel":{lat:47.93,lng:-2.40},
  "pontivy":{lat:48.07,lng:-2.97},"carhaix plouguer":{lat:48.28,lng:-3.57},
  // Normandie
  "caen":{lat:49.18,lng:-0.37},"rouen":{lat:49.44,lng:1.10},"le havre":{lat:49.49,lng:0.11},
  "cherbourg":{lat:49.63,lng:-1.62},"evreux":{lat:49.02,lng:1.15},"alencon":{lat:48.43,lng:0.09},
  "deauville":{lat:49.36,lng:0.07},"honfleur":{lat:49.42,lng:0.23},
  // Pays de la Loire / Val de Loire
  "le mans":{lat:48.00,lng:0.20},"saumur":{lat:47.26,lng:-0.08},"la roche sur yon":{lat:46.67,lng:-1.43},
  "cholet":{lat:47.06,lng:-0.88},"les sables d olonne":{lat:46.50,lng:-1.78},
  "blois":{lat:47.59,lng:1.33},"chateauroux":{lat:46.81,lng:1.69},"bourges":{lat:47.08,lng:2.40},
  "nevers":{lat:46.99,lng:3.16},"chartres":{lat:48.45,lng:1.49},"poitiers":{lat:46.58,lng:0.34},
  // Ile-de-France (hors Paris)
  "versailles":{lat:48.80,lng:2.13},"fontainebleau":{lat:48.40,lng:2.70},
  "boulogne billancourt":{lat:48.83,lng:2.24},"saint denis":{lat:48.94,lng:2.36},
  "pontoise":{lat:49.05,lng:2.10},"massy":{lat:48.73,lng:2.27},"houilles":{lat:48.92,lng:2.19},
  // Nord
  "dunkerque":{lat:51.03,lng:2.38},"calais":{lat:50.95,lng:1.86},"arras":{lat:50.29,lng:2.78},
  "amiens":{lat:49.90,lng:2.30},"compiegne":{lat:49.42,lng:2.82},"valenciennes":{lat:50.36,lng:3.52},
  "roubaix":{lat:50.69,lng:3.18},"tourcoing":{lat:50.72,lng:3.16},"boulogne sur mer":{lat:50.73,lng:1.61},
  "beauvais":{lat:49.43,lng:2.08},"saint quentin":{lat:49.85,lng:3.29},
  // Est
  "mulhouse":{lat:47.75,lng:7.34},"colmar":{lat:48.08,lng:7.36},"besancon":{lat:47.24,lng:6.02},
  "epinal":{lat:48.17,lng:6.45},"belfort":{lat:47.64,lng:6.86},"verdun":{lat:49.16,lng:5.38},
  "troyes":{lat:48.30,lng:4.08},"saint dizier":{lat:48.64,lng:4.95},"charleville mezieres":{lat:49.77,lng:4.72},
  "chalons en champagne":{lat:48.96,lng:4.36},"pontarlier":{lat:46.90,lng:6.35},
  // Rhône-Alpes / Alpes
  "villeurbanne":{lat:45.77,lng:4.89},"chambery":{lat:45.57,lng:5.92},"saint etienne":{lat:45.43,lng:4.39},
  "bourg en bresse":{lat:46.21,lng:5.23},"valence":{lat:44.93,lng:4.89},"roanne":{lat:46.04,lng:4.07},
  "vienne":{lat:45.52,lng:4.87},"macon":{lat:46.31,lng:4.83},"aix les bains":{lat:45.69,lng:5.91},
  "thonon les bains":{lat:46.37,lng:6.48},"gap":{lat:44.56,lng:6.08},"briancon":{lat:44.90,lng:6.65},
  "embrun":{lat:44.56,lng:6.50},"morzine":{lat:46.18,lng:6.71},"samoens":{lat:46.08,lng:6.73},
  "chamonix":{lat:45.92,lng:6.87},"chamonix mont blanc":{lat:45.92,lng:6.87},
  "les gets":{lat:46.16,lng:6.67},"la clusaz":{lat:45.90,lng:6.42},
  // Auvergne
  "vichy":{lat:46.12,lng:3.43},"aurillac":{lat:44.93,lng:2.44},"moulins":{lat:46.57,lng:3.33},
  "volvic":{lat:45.87,lng:3.04},"le puy en velay":{lat:45.04,lng:3.89},
  // Sud / Occitanie / PACA
  "nimes":{lat:43.84,lng:4.36},"aix en provence":{lat:43.53,lng:5.45},"toulon":{lat:43.12,lng:5.93},
  "avignon":{lat:43.95,lng:4.81},"cannes":{lat:43.55,lng:7.02},"antibes":{lat:43.58,lng:7.13},
  "frejus":{lat:43.43,lng:6.74},"carcassonne":{lat:43.21,lng:2.35},"narbonne":{lat:43.18,lng:3.00},
  "perpignan":{lat:42.70,lng:2.90},"beziers":{lat:43.34,lng:3.22},"sete":{lat:43.40,lng:3.69},
  "tarbes":{lat:43.23,lng:0.07},"albi":{lat:43.93,lng:2.15},"castres":{lat:43.61,lng:2.24},
  "mazamet":{lat:43.49,lng:2.37},"millau":{lat:44.09,lng:3.07},"rodez":{lat:44.35,lng:2.57},
  "ganges":{lat:43.93,lng:3.71},"castellane":{lat:43.84,lng:6.52},"monaco":{lat:43.73,lng:7.42},
  "cauterets":{lat:42.89,lng:-0.10},"arrens marsous":{lat:42.95,lng:-0.23},"sare":{lat:43.31,lng:-1.58},
  "foix":{lat:42.97,lng:1.61},
  // Sud-Ouest
  "pau":{lat:43.30,lng:-0.37},"bayonne":{lat:43.49,lng:-1.48},"biarritz":{lat:43.48,lng:-1.56},
  "limoges":{lat:45.83,lng:1.26},"brive la gaillarde":{lat:45.16,lng:1.53},"tulle":{lat:45.27,lng:1.77},
  "perigueux":{lat:45.19,lng:0.72},"angouleme":{lat:45.65,lng:0.16},"agen":{lat:44.20,lng:0.63},
  "montauban":{lat:44.02,lng:1.36},"la rochelle":{lat:46.16,lng:-1.15},"niort":{lat:46.32,lng:-0.46},
  "pauillac":{lat:45.20,lng:-0.75},"la bresse":{lat:48.00,lng:6.88},"gerardmer":{lat:48.07,lng:6.88},
  "le crotoy":{lat:50.21,lng:1.62},"mont saint michel":{lat:48.64,lng:-1.51},
  // Belgique / Suisse / Europe
  "bruxelles":{lat:50.85,lng:4.35},"brussels":{lat:50.85,lng:4.35},"liege":{lat:50.63,lng:5.57},
  "geneve":{lat:46.20,lng:6.15},"lausanne":{lat:46.52,lng:6.63},"berne":{lat:46.95,lng:7.45},
  "zurich":{lat:47.38,lng:8.54},
  "london":{lat:51.50,lng:-0.12},"berlin":{lat:52.52,lng:13.40},
  "madrid":{lat:40.42,lng:-3.70},"barcelona":{lat:41.39,lng:2.15},"rome":{lat:41.90,lng:12.49},
  "amsterdam":{lat:52.37,lng:4.90}
};

// Normalise un nom de ville pour servir de clé : accents retirés, lowercase,
// ponctuation/tirets convertis en espaces, trim/collapse.
function normalizeCity(s){
  if(!s)return "";
  return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"")
    .replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}

// Retourne les coords d'une course : soit ses lat/lng propres (catalogue
// statique), soit les coords de sa ville (fallback géocodage).
function coordsFor(r){
  if(r&&r.lat!=null&&r.lng!=null)return{lat:r.lat,lng:r.lng};
  var k=normalizeCity(r&&r.city);
  return CITY_COORDS[k]||null;
}

export function CoursesScreen(p){
  var races=useRaces();
  var [tab,setTab]=useState(function(){return ls("fr_courses_tab","route");});
  function setTabPersist(v){lsSet("fr_courses_tab",v);setTab(v);}
  var [search,setSearch]=useState("");
  var [showAdd,setShowAdd]=useState(false);
  var [n,setN]=useState("");var [d,setD]=useState("");var [dt,setDt]=useState("");var [tp,setTp]=useState(function(){return ls("fr_courses_tab","route");});
  var [userPos,setUserPos]=useState(null);var [locLoading,setLocLoading]=useState(false);var [locError,setLocError]=useState(null);var [nearMe,setNearMe]=useState(false);
  var [showCityFallback,setShowCityFallback]=useState(false);var [cityInput,setCityInput]=useState("");

  var savedRaces=p.races||[];
  var maxRaces=planLevel(p.profile)>=1?Infinity:1;
  var canAdd=savedRaces.length<maxRaces;

  function applyCity(){
    var coords=CITY_COORDS[normalizeCity(cityInput)];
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

  function addCustom(){
    if(!n||!d||!dt)return;
    var r={id:Date.now(),name:n,dist:parseFloat(d),type:tp,date:dt,city:"Personnalisé",custom:true};
    if(!canAdd){p.onShowPricing&&p.onShowPricing();return;}
    p.onAddRace(r);
    setShowAdd(false);setN("");setD("");setDt("");
  }

  function handleSelectRace(r){
    var isSaved=savedRaces.some(function(x){return x.id===r.id;});
    if(isSaved){
      p.onSetActiveRace(r.id);
    } else {
      if(!canAdd){p.onShowPricing&&p.onShowPricing();return;}
      p.onAddRace(r);
    }
  }

  var all=races;
  var filtered=all.filter(function(r){if(r.type!==tab)return false;if(search&&!r.name.toLowerCase().includes(search.toLowerCase())&&!r.city.toLowerCase().includes(search.toLowerCase()))return false;return true;});
  function distKm(r){
    var c=coordsFor(r);
    if(!c||!userPos)return Infinity;
    return haversineKm(userPos.lat,userPos.lng,c.lat,c.lng);
  }
  var sorted=filtered.slice().sort(function(a,b){
    if(nearMe&&userPos){return distKm(a)-distKm(b);}
    return new Date(a.date)-new Date(b.date);
  });

  return(
    <div><LogoBar/>
      <div style={{padding:"20px 16px 0"}}>
        <div style={{fontSize:26,fontWeight:800,color:TXT,letterSpacing:"-0.4px",marginBottom:16}}>Courses</div>

        {/* ── Teaser Pro contextuel quand la limite free est atteinte ── */}
        {!canAdd&&(
          <div onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{
            marginBottom:16,padding:"14px 16px",borderRadius:14,
            background:"linear-gradient(135deg,"+OR+"18,"+BL+"10)",
            border:"1px solid "+OR+"55",cursor:"pointer"
          }}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:10,fontWeight:800,color:OR,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>
                  🔒 Limite atteinte
                </div>
                <div style={{fontSize:13,fontWeight:700,color:TXT,marginBottom:4}}>
                  Prépare plusieurs courses à la fois
                </div>
                <div style={{fontSize:11,color:SUB,lineHeight:1.4}}>
                  Essentiel : objectifs illimités · plans adaptatifs · nutrition par séance
                </div>
              </div>
              <div style={{
                fontSize:11,fontWeight:800,color:"#fff",
                background:OR,borderRadius:10,padding:"8px 12px",
                whiteSpace:"nowrap",flexShrink:0
              }}>Voir →</div>
            </div>
          </div>
        )}

        {/* ── Mes objectifs ── */}
        {savedRaces.length>0&&(
          <div style={{marginBottom:20}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
              <div style={{fontSize:13,fontWeight:700,color:TXT}}>Mes objectifs</div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {savedRaces.map(function(r){
                var isActive=p.race&&p.race.id===r.id;
                var col=r.type==="trail"?GR:BL;
                var wks=weeksUntil(r.date);
                return(
                  <div key={r.id} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:14,background:isActive?OR+"12":SURF,border:"1.5px solid "+(isActive?OR:BORD)}}>
                    <div onClick={function(){p.onSetActiveRace(r.id);}} style={{flex:1,cursor:"pointer"}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:2}}>
                        {isActive&&<span style={{fontSize:10,fontWeight:700,color:OR,background:OR+"20",borderRadius:6,padding:"1px 6px"}}>ACTIF</span>}
                        <span style={{fontSize:14,fontWeight:600,color:isActive?OR:TXT}}>{r.name}</span>
                      </div>
                      <div style={{fontSize:12,color:SUB}}>{r.city} · <span style={{color:col,fontWeight:600}}>{r.dist} km</span> · {wks > 0 ? wks+" sem." : "Passée"}</div>
                    </div>
                    {!isActive&&(
                      <button onClick={function(){p.onSetActiveRace(r.id);}} style={{fontSize:11,fontWeight:700,color:OR,background:OR+"15",border:"1px solid "+OR+"33",borderRadius:8,padding:"5px 10px",cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>Activer</button>
                    )}
                    <button onClick={function(){p.onRemoveRace(r.id);}} style={{width:28,height:28,borderRadius:"50%",background:SURF2,border:"1px solid "+BORD,color:MUT,fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontFamily:"inherit"}}>×</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Suggestions ── */}
        {(function(){
          var sugg=suggestRaces(p.profile,races,tab);
          if(!sugg.length)return null;
          return(
            <div style={{marginBottom:20}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                <div style={{fontSize:13,fontWeight:700,color:TXT}}>Pour toi</div>
                <div style={{padding:"2px 8px",borderRadius:20,background:OR+"22",border:"1px solid "+OR+"44"}}><span style={{fontSize:10,color:OR,fontWeight:700}}>Basé sur ton profil</span></div>
              </div>
              <div style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:4,touchAction:"pan-x"}}>
                {sugg.map(function(r){
                  var isSaved=savedRaces.some(function(x){return x.id===r.id;});
                  var isActive=p.race&&p.race.id===r.id;
                  var col=r.type==="trail"?GR:BL;
                  var wks=weeksUntil(r.date);
                  return(
                    <div key={r.id} onClick={function(){handleSelectRace(r);}} style={{flexShrink:0,width:160,borderRadius:16,background:isActive?col+"18":SURF,border:"1.5px solid "+(isActive?col:BORD),padding:"14px",cursor:"pointer",position:"relative",overflow:"hidden"}}>
                      {r.star?<div style={{position:"absolute",top:8,right:8,fontSize:11}}>⭐</div>:null}
                      <div style={{fontSize:11,fontWeight:700,color:col,textTransform:"uppercase",letterSpacing:0.8,marginBottom:6}}>{r.type==="trail"?"Trail":"Route"}</div>
                      <div style={{fontSize:13,fontWeight:700,color:TXT,lineHeight:1.3,marginBottom:4}}>{r.name}</div>
                      <div style={{fontSize:12,color:SUB,marginBottom:8}}>{r.city}</div>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                        <span style={{fontSize:14,fontWeight:800,color:col}}>{r.dist}<span style={{fontSize:10,fontWeight:500,marginLeft:2}}>km</span></span>
                        <span style={{fontSize:10,color:MUT}}>{wks} sem.</span>
                      </div>
                      {(function(){var ri=regInfo(r);return(<a href={ri.url} target="_blank" rel="noopener noreferrer" onClick={function(e){e.stopPropagation();}} style={{display:"block",textAlign:"center",fontSize:10,fontWeight:700,color:col,background:col+"18",border:"1px solid "+col+"33",borderRadius:6,padding:"4px 6px",textDecoration:"none"}}>S'inscrire →</a>);})()}
                      {isSaved&&<div style={{position:"absolute",bottom:10,right:10,width:18,height:18,borderRadius:"50%",background:isActive?col:OR,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#fff",fontWeight:700}}>{isActive?"★":"✓"}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ── Filtres ── */}
        <input value={search} onChange={function(e){setSearch(e.target.value);}} placeholder="Rechercher une course ou une ville…" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:12,padding:"12px 16px",color:TXT,fontSize:14,outline:"none",marginBottom:12,fontFamily:"inherit"}}/>
        <div style={{display:"flex",gap:8,marginBottom:8,flexWrap:"wrap",alignItems:"center"}}>
          <Chip label="Route" active={tab==="route"} onClick={function(){setTabPersist("route");setTp("route");}}/>
          <Chip label="Trail" active={tab==="trail"} color={GR} onClick={function(){setTabPersist("trail");setTp("trail");}}/>
          <button onClick={function(){if(nearMe){setNearMe(false);setShowCityFallback(false);}else{requestLocation();}}} style={{display:"flex",alignItems:"center",gap:5,background:nearMe?OR+"22":"none",border:"1px solid "+(nearMe?OR:BORD),borderRadius:20,padding:"7px 14px",color:nearMe?OR:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
            {locLoading?"⏳":"📍"}{locLoading?"Localisation...":nearMe?"Près de moi ✓":"Près de moi"}
          </button>
          {locError?<span style={{fontSize:11,color:RE}}>{locError}</span>:null}
          <button onClick={function(){setShowAdd(true);}} style={{marginLeft:"auto",background:"none",border:"1px solid "+BORD,borderRadius:20,padding:"7px 14px",color:BL,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>+ Ajouter</button>
        </div>

        {showCityFallback?(
          <div style={{display:"flex",gap:8,marginBottom:12,alignItems:"center"}}>
            <input value={cityInput} onChange={function(e){setCityInput(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")applyCity();}} placeholder="Ta ville (ex: Lyon, Paris…)" style={{flex:1,background:SURF2,border:"1px solid "+OR+"55",borderRadius:10,padding:"10px 12px",color:TXT,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
            <button onClick={applyCity} style={{background:OR,border:"none",borderRadius:10,padding:"10px 14px",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>OK</button>
            <button onClick={function(){setShowCityFallback(false);setLocError(null);}} style={{background:"none",border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:MUT,fontSize:13,cursor:"pointer",fontFamily:"inherit"}}>✕</button>
          </div>
        ):null}

        {/* ── Ajout manuel ── */}
        {showAdd?(
          <Card style={{padding:16,marginBottom:14}}>
            <div style={{fontSize:14,fontWeight:600,color:TXT,marginBottom:12}}>Ma course personnalisée</div>
            <div style={{marginBottom:10}}>
              <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Nom de la course</label>
              <input value={n} onChange={function(e){setN(e.target.value);}} placeholder="Ex : Marathon de Paris" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
              <div>
                <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Distance (km)</label>
                <input value={d} onChange={function(e){setD(e.target.value);}} type="number" inputMode="decimal" placeholder="Ex : 42" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit",boxSizing:"border-box"}}/>
              </div>
              <div>
                <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Date de la course</label>
                <input value={dt} onChange={function(e){setDt(e.target.value);}} type="date" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"10px 12px",color:dt?TXT:MUT,fontSize:14,outline:"none",colorScheme:"dark",fontFamily:"inherit",boxSizing:"border-box"}}/>
              </div>
            </div>
            <div style={{marginBottom:12}}>
              <label style={{fontSize:11,color:MUT,fontWeight:600,display:"block",marginBottom:4}}>Type</label>
              <div style={{display:"flex",gap:8}}>
                <Chip label="Route" active={tp==="route"} onClick={function(){setTp("route");}}/>
                <Chip label="Trail" active={tp==="trail"} color={GR} onClick={function(){setTp("trail");}}/>
              </div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <Btn label="Ajouter" onClick={addCustom} size="sm" disabled={!n||!d||!dt} style={{flex:1}}/>
              <Btn label="Annuler" onClick={function(){setShowAdd(false);}} variant="ghost" size="sm" style={{flex:1}}/>
            </div>
          </Card>
        ):null}

        {/* ── Liste des courses ── */}
        <div style={{display:"flex",flexDirection:"column",gap:8,paddingBottom:24}}>
          {sorted.map(function(r){
            var isSaved=savedRaces.some(function(x){return x.id===r.id;});
            var isActive=p.race&&p.race.id===r.id;
            var wks=weeksUntil(r.date);
            var col=r.type==="trail"?GR:BL;
            var distFromUser=(function(){if(!nearMe||!userPos)return null;var c=coordsFor(r);return c?haversineKm(userPos.lat,userPos.lng,c.lat,c.lng):null;})();
            return(
              <Card key={r.id} onClick={function(){handleSelectRace(r);}} style={{cursor:"pointer",borderColor:isActive?col:isSaved?OR+"66":BORD,background:isActive?col+"0f":isSaved?OR+"08":SURF}}>
                <div style={{padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
                      <span style={{fontSize:14,fontWeight:600,color:isActive?col:TXT}}>{r.name}</span>
                      {r.star?<span style={{fontSize:11}}>⭐</span>:null}
                      {isSaved&&!isActive&&<span style={{fontSize:9,fontWeight:700,color:OR,background:OR+"18",borderRadius:4,padding:"1px 5px"}}>ENREGISTRÉ</span>}
                    </div>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                      <span style={{fontSize:12,color:SUB}}>{r.city}</span>
                      <span style={{fontSize:12,color:MUT}}>·</span>
                      <span style={{fontSize:12,fontWeight:600,color:col+"cc"}}>{r.dist} km</span>
                      <span style={{fontSize:12,color:MUT}}>·</span>
                      <span style={{fontSize:12,color:isActive?col:SUB,fontWeight:isActive?600:400}}>{wks} sem.</span>
                      {distFromUser!=null?<><span style={{fontSize:12,color:MUT}}>·</span><span style={{fontSize:12,color:OR,fontWeight:600}}>📍 {distFromUser} km</span></>:null}
                    </div>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6,flexShrink:0}}>
                    {isActive?<div style={{color:col,fontWeight:700,fontSize:16}}>✓</div>:isSaved?<div style={{color:OR,fontSize:13,fontWeight:700}}>★</div>:<div style={{color:MUT,fontSize:18}}>›</div>}
                    {!r.custom&&(function(){var ri=regInfo(r);return(
                      <a href={ri.url} target="_blank" rel="noopener noreferrer" onClick={function(e){e.stopPropagation();}} style={{fontSize:10,fontWeight:700,color:col,background:col+"18",border:"1px solid "+col+"44",borderRadius:6,padding:"3px 8px",textDecoration:"none",whiteSpace:"nowrap"}}>S'inscrire →</a>
                    );})()}
                  </div>
                </div>
              </Card>
            );
          })}
          {sorted.length===0?(<div style={{textAlign:"center",padding:"40px 0",color:SUB}}><div style={{fontSize:14,fontWeight:600,color:TXT,marginBottom:6}}>Aucune course trouvée</div></div>):null}
        </div>
      </div>
    </div>
  );
}
