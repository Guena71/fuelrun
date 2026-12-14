import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { SURF, SURF2, BORD, TXT, SUB, MUT, OR, GR, BL, RE, STRAVA_ENABLED } from "../data/constants.js";
import { startStravaConnect } from "../utils/strava.js";
import { fmtDate, fmtPaceSec, fmtDuration } from "../utils/date.js";
import { planLevel } from "../utils/nutrition.js";
import { buildPlan, getPlanWeeks } from "../utils/plan.js";
import { parseGpx, calcTrackKm, RunMap, MapModal } from "../components/gps.jsx";
import { LogoBar } from "../components/HeroScreen.jsx";
import { UpgradeModal } from "../components/UpgradeModal.jsx";

import { calcStreakFragile } from "../utils/streak.js";

function calcStats(entries){var sessions=0,km=0;Object.values(entries||{}).forEach(function(e){if(e.done){sessions++;km+=parseFloat(e.km)||0;}});return{sessions:sessions,km:km};}

export function SuiviScreen(p){
  var entries=p.entries||{};
  var today=new Date();
  var [showGpxUpgrade,setShowGpxUpgrade]=useState(false);
  var [showMapModal,setShowMapModal]=useState(false);
  var [showValModal,setShowValModal]=useState(false);
  var [valForm,setValForm]=useState({km:"",hours:"",min:"",rpe:5});
  var [saving,setSaving]=useState(false);
  var savedScroll=useRef(0);
  var [showEditModal,setShowEditModal]=useState(false);
  var [editKey,setEditKey]=useState(null);
  var [editForm,setEditForm]=useState({km:"",hours:"",min:"",rpe:5,feel:null});
  var todayKey=today.toDateString();
  var todayDone=!!(entries[todayKey]&&entries[todayKey].done);

  var plan=p.race?buildPlan(p.race,p.profile||{}):null;
  var planWeeks=getPlanWeeks(plan);
  var todaySess=null;
  // 1) match exact par date
  for(var wi=0;wi<planWeeks.length;wi++){
    for(var si=0;si<planWeeks[wi].sessions.length;si++){
      var s=planWeeks[wi].sessions[si];
      if(s.date&&s.date.toDateString()===todayKey&&s.type!=="race"){todaySess=s;break;}
    }
    if(todaySess)break;
  }
  // 2) fallback : renforcement de la semaine courante (n'importe quel jour).
  // Le builder assigne un jour précis mais le renforcement peut se faire
  // n'importe quel jour libre de la semaine — on le surface donc en permanence.
  if(!todaySess){
    var curWk=null;
    for(var cwi=0;cwi<planWeeks.length;cwi++){if(planWeeks[cwi].isCurrent){curWk=planWeeks[cwi];break;}}
    if(curWk){
      for(var ssi=0;ssi<curWk.sessions.length;ssi++){
        var ss=curWk.sessions[ssi];
        if(ss.type==="strength"){todaySess=ss;break;}
      }
    }
  }
  var isStrengthSess=todaySess&&todaySess.type==="strength";

  // Ajustement wellbeing
  var wpct=null;
  if(p.wellbeing){var wt=0;Object.values(p.wellbeing).forEach(function(v){wt+=v;});wpct=wt/16;}
  var adjKm=todaySess?todaySess.km:null;
  var adjNote=null;
  if(todaySess&&wpct!==null&&wpct<0.6){
    var adjFactor=wpct<=0.4?0.3:0.7;
    adjKm=Math.max(2,Math.round(todaySess.km*adjFactor));
    adjNote=wpct<=0.4?"Repos actif conseillé · "+adjKm+" km max":"Allégée selon ton état · "+adjKm+" km recommandés";
  }

  function openValModal(){
    var el=document.getElementById("main-scroll");
    savedScroll.current=el?el.scrollTop:0;
    var defaultKm=adjKm!==null?String(adjKm):todaySess?String(todaySess.km||""):"";
    setValForm({km:defaultKm,hours:"",min:"",rpe:5});
    setShowValModal(true);
  }

  function closeValModal(){
    if(document.activeElement)document.activeElement.blur();
    setShowValModal(false);
  }

  function saveVal(){
    var km=isStrengthSess?0:(parseFloat(valForm.km)||(todaySess?todaySess.km||5:5));
    var totalMin=(parseInt(valForm.hours)||0)*60+(parseInt(valForm.min)||0);
    var prev=entries[todayKey]||{};
    var wasNotDone=!prev.done;
    var entryPatch={done:true,km:String(km),min:totalMin>0?String(totalMin):undefined,rpe:valForm.rpe};
    if(isStrengthSess)entryPatch.type="strength";
    p.onSetEntries&&p.onSetEntries(function(e){return Object.assign({},e,{[todayKey]:Object.assign({},prev,entryPatch)});});
    if(wasNotDone)p.onAddSession&&p.onAddSession(km,todaySess||null,entryPatch);
    else p.onShowToast&&p.onShowToast("Session enregistrée ✓");
    setSaving(true);
    if(document.activeElement)document.activeElement.blur();
    setTimeout(function(){setSaving(false);setShowValModal(false);},400);
  }

  function openEditModal(key,entry){
    var totalMin=parseInt(entry.min)||0;
    setEditForm({km:entry.km||"",hours:totalMin>=60?String(Math.floor(totalMin/60)):"",min:totalMin>0?String(totalMin%60):"",rpe:entry.rpe||5,feel:entry.feel!=null?entry.feel:null});
    setEditKey(key);
    setShowEditModal(true);
  }
  function closeEditModal(){
    if(document.activeElement)document.activeElement.blur();
    setShowEditModal(false);
  }
  function saveEdit(){
    if(!editKey)return;
    var totalMin=(parseInt(editForm.hours)||0)*60+(parseInt(editForm.min)||0);
    var prev=entries[editKey]||{};
    p.onSetEntries&&p.onSetEntries(function(e){return Object.assign({},e,{[editKey]:Object.assign({},prev,{km:editForm.km||prev.km,min:totalMin>0?String(totalMin):prev.min,rpe:editForm.rpe,feel:editForm.feel})});});
    p.onShowToast&&p.onShowToast("Session enregistrée ✓");
    if(document.activeElement)document.activeElement.blur();
    setShowEditModal(false);
    setEditKey(null);
  }

  function saveTrack(res){
    var prev=entries[todayKey]||{};
    var wasNotDone=!prev.done;
    p.onSetEntries&&p.onSetEntries(function(e){return Object.assign({},e,{[todayKey]:Object.assign({},prev,{done:true,track:res.track,km:res.km,min:res.min})});});
    if(wasNotDone&&p.onAddSession)p.onAddSession(parseFloat(res.km)||0);
  }

  // Weekly volumes (8 weeks)
  var weeks=[];
  for(var w=7;w>=0;w--){
    var wStart=new Date(today);wStart.setDate(today.getDate()-today.getDay()+1-w*7);wStart.setHours(0,0,0,0);
    var wEnd=new Date(wStart);wEnd.setDate(wStart.getDate()+6);wEnd.setHours(23,59,59,999);
    var wkm=0;
    Object.entries(entries).forEach(function(e){var d=new Date(e[0]);if(d>=wStart&&d<=wEnd&&e[1].done)wkm+=parseFloat(e[1].km)||0;});
    weeks.push({label:wStart.getDate()+"/"+(wStart.getMonth()+1),km:Math.round(wkm),current:w===0});
  }
  var thisWeekKm=weeks[7].km;
  var targetKm=p.profile.kmWeek||25;
  var stats=calcStats(entries);
  var streak=calcStreakFragile(entries,planWeeks,(p.gamification&&p.gamification.freezes!=null)?p.gamification.freezes:2).streak;
  var recent=Object.entries(entries).filter(function(e){return e[1].done;}).sort(function(a,b){return new Date(b[0])-new Date(a[0]);}).slice(0,5);
  var lastTracked=(Object.entries(entries).filter(function(e){return e[1].done&&e[1].track&&e[1].track.length>1;}).sort(function(a,b){return new Date(b[0])-new Date(a[0]);})[0])||null;

  function share(){
    var txt="J'ai couru "+Math.round(stats.km)+" km au total avec FuelRun !"+(p.race?" Je prépare "+p.race.name+" !":"")+" Rejoins-moi.";
    if(navigator.share)navigator.share({title:"FuelRun",text:txt,url:window.location.href});
    else if(navigator.clipboard)navigator.clipboard.writeText(txt);
  }

  var maxKm=Math.max.apply(null,weeks.map(function(wk){return wk.km||0;}));

  return(
    <><div><LogoBar/>
      <div style={{padding:"16px 16px 80px"}}>

        {/* Header */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div style={{fontSize:26,fontWeight:800,color:TXT,letterSpacing:"-0.4px"}}>Suivi</div>
          <button onClick={share} style={{padding:"6px 14px",borderRadius:20,background:OR+"18",border:"1px solid "+OR+"40",color:OR,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Partager</button>
        </div>

        {/* Séance du jour */}
        {(todaySess||todayDone)&&(
          <div style={{borderRadius:14,marginBottom:12,overflow:"hidden",background:todayDone?GR+"12":adjNote?RE+"0a":OR+"0e",border:"1.5px solid "+(todayDone?GR:adjNote?RE:OR)+"44"}}>
            {adjNote&&!todayDone&&<div style={{height:3,background:"linear-gradient(90deg,"+RE+"99,"+RE+")"}}/>}
            <div style={{padding:"14px 16px",display:"flex",alignItems:"center",gap:12}}>
              <span style={{fontSize:22,flexShrink:0}}>{todayDone?"✅":adjNote?wpct<=0.4?"🛌":"🚶":"🏃"}</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:700,color:todayDone?GR:adjNote?RE:OR}}>
                  {todayDone?"Séance validée !":adjNote?"Séance ajustée":todaySess?todaySess.label:"Séance du jour"}
                </div>
                <div style={{fontSize:11,color:SUB,marginTop:2}}>
                  {todayDone?"Bravo, continue comme ça 💪":adjNote?adjNote:todaySess?(todaySess.type==="strength"?(todaySess.duration||"Renforcement"):todaySess.km+" km · "+(todaySess.pace||"allure libre")):"Enregistre ta sortie"}
                </div>
              </div>
              {!todayDone&&(
                <button onClick={openValModal} style={{flexShrink:0,padding:"8px 14px",borderRadius:10,background:adjNote?RE:OR,border:"none",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Valider ✓</button>
              )}
            </div>
          </div>
        )}

        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12}}>
          <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:12,padding:"12px 10px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:800,color:OR,lineHeight:1}}>{thisWeekKm}</div>
            <div style={{fontSize:9,color:MUT,marginTop:4,textTransform:"uppercase",letterSpacing:0.5}}>km semaine</div>
            <div style={{marginTop:6,height:3,borderRadius:2,background:SURF2,overflow:"hidden"}}>
              <div style={{width:Math.min(100,Math.round(thisWeekKm/targetKm*100))+"%",height:"100%",background:OR,borderRadius:2,transition:"width .5s"}}/>
            </div>
          </div>
          <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:12,padding:"12px 10px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:800,color:BL,lineHeight:1}}>{Math.round(stats.km)}</div>
            <div style={{fontSize:9,color:MUT,marginTop:4,textTransform:"uppercase",letterSpacing:0.5}}>km total</div>
            <div style={{fontSize:10,color:MUT,marginTop:6}}>{stats.sessions} séances</div>
          </div>
          <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:12,padding:"12px 10px",textAlign:"center"}}>
            <div style={{fontSize:22,fontWeight:800,color:"#F59E0B",lineHeight:1}}>{streak}</div>
            <div style={{fontSize:9,color:MUT,marginTop:4,textTransform:"uppercase",letterSpacing:0.5}}>jours 🔥</div>
            <div style={{fontSize:10,color:MUT,marginTop:6}}>en cours</div>
          </div>
        </div>

        {/* Volume chart */}
        {maxKm>0&&(
          <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:14,padding:"14px 14px 10px",marginBottom:12}}>
            <div style={{fontSize:11,fontWeight:600,color:MUT,textTransform:"uppercase",letterSpacing:0.5,marginBottom:12}}>Volume · 8 semaines</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:3,height:64}}>
              {weeks.map(function(wk,i){
                var barH=Math.max(3,Math.round((wk.km/maxKm)*50));
                var col=wk.current?OR:wk.km>=targetKm?GR:SURF2;
                return(
                  <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
                    {wk.km>0&&<div style={{fontSize:7,color:wk.current?OR:MUT,fontWeight:wk.current?700:400}}>{wk.km}</div>}
                    <div style={{flex:1,display:"flex",alignItems:"flex-end",width:"100%"}}>
                      <div style={{width:"100%",height:barH,background:col,borderRadius:"3px 3px 0 0",border:wk.current?"1.5px solid "+OR:wk.km>=targetKm?"1.5px solid "+GR:"none",transition:"height .4s"}}/>
                    </div>
                    <div style={{fontSize:7,color:wk.current?OR:MUT,fontWeight:wk.current?600:400}}>{wk.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mes sorties */}
        <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:14,overflow:"hidden",marginBottom:12}}>
          <div style={{padding:"12px 16px",borderBottom:"1px solid "+BORD,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{fontSize:13,fontWeight:700,color:TXT}}>Mes sorties</div>
            <button onClick={function(){p.onOpenJournal&&p.onOpenJournal();}} style={{fontSize:11,color:OR,fontWeight:700,background:"none",border:"none",cursor:"pointer",fontFamily:"inherit"}}>Journal complet →</button>
          </div>

          {/* Strava + GPX dans une même ligne */}
          <div style={{padding:"10px 16px",borderBottom:"1px solid "+BORD,display:"flex",gap:8}}>
            {STRAVA_ENABLED&&(planLevel(p.profile)<1?(
              <div onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{flex:1,display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:10,background:SURF2,border:"1px solid "+BORD,cursor:"pointer"}}>
                <span style={{fontSize:16}}>🔒</span>
                <div style={{flex:1,fontSize:12,fontWeight:600,color:MUT}}>Connecter Strava</div>
                <span style={{fontSize:9,fontWeight:700,color:BL,background:BL+"18",padding:"2px 6px",borderRadius:4}}>Ess.</span>
              </div>
            ):!p.stravaProfile?(
              <button onClick={function(){startStravaConnect(p.user).catch(function(e){alert("Erreur Strava : "+e.message);});}} style={{flex:1,display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:10,background:"#FC4C02",border:"none",cursor:"pointer",fontFamily:"inherit"}}>
                <span style={{fontSize:16}}>🔗</span>
                <div style={{flex:1,textAlign:"left"}}>
                  <div style={{fontSize:12,fontWeight:700,color:"#fff"}}>Connecter Strava</div>
                </div>
              </button>
            ):(
              <div style={{flex:1,display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:10,background:GR+"0e",border:"1px solid "+GR+"33"}}>
                <div style={{width:24,height:24,borderRadius:6,background:"#FC4C02",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,flexShrink:0}}>🔗</div>
                <div style={{flex:1,fontSize:12,fontWeight:600,color:TXT}}>Strava connecté</div>
                <button onClick={p.onStravaSync} style={{padding:"4px 10px",borderRadius:8,background:GR+"18",border:"1px solid "+GR+"44",color:GR,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Sync</button>
              </div>
            ))}
            {planLevel(p.profile)>=1?(
              <label style={{flex:1,display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:10,background:BL+"0e",border:"1px solid "+BL+"33",cursor:"pointer"}}>
                <span style={{fontSize:16}}>📎</span>
                <div style={{fontSize:12,fontWeight:600,color:BL}}>Importer GPX</div>
                <input type="file" accept=".gpx" style={{display:"none"}} onChange={function(e){
                  var file=e.target.files&&e.target.files[0];if(!file)return;
                  var reader=new FileReader();
                  reader.onload=function(ev){try{var track=parseGpx(ev.target.result);if(track.length>1){var km=calcTrackKm(track);var minDur=track[0].ts&&track[track.length-1].ts?Math.round((track[track.length-1].ts-track[0].ts)/60000):null;saveTrack({track:track,km:String(km.toFixed(2)),min:minDur?String(minDur):""});}}catch(e){alert("Fichier GPX invalide ou corrompu.");}};
                  reader.readAsText(file);e.target.value="";
                }}/>
              </label>
            ):(
              <div onClick={function(){setShowGpxUpgrade(true);}} style={{flex:1,display:"flex",alignItems:"center",gap:8,padding:"9px 12px",borderRadius:10,background:SURF2,border:"1px solid "+BORD,cursor:"pointer"}}>
                <span style={{fontSize:16}}>🔒</span>
                <div style={{fontSize:12,fontWeight:600,color:MUT}}>Importer GPX</div>
                <span style={{fontSize:9,fontWeight:700,color:BL,background:BL+"18",padding:"2px 6px",borderRadius:4}}>Ess.</span>
              </div>
            )}
          </div>

          {/* Note : Strava Premium requis (nouvelle politique Strava fin 2026) */}
          {STRAVA_ENABLED&&planLevel(p.profile)>=1&&!p.stravaProfile&&(
            <div style={{padding:"6px 16px 10px",fontSize:10,color:RE+"cc",lineHeight:1.4}}>
              ⚠️ Strava nécessite désormais un abonnement Strava Premium.
            </div>
          )}

          {/* Dernière carte tracée */}
          {lastTracked&&(
            <div style={{padding:"12px 16px",borderBottom:"1px solid "+BORD}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <div style={{fontSize:11,color:MUT,fontWeight:600}}>Dernière sortie tracée</div>
                <div style={{fontSize:11,color:SUB}}>{fmtDate(new Date(lastTracked[0]))} · {lastTracked[1].km} km</div>
              </div>
              <RunMap track={lastTracked[1].track} height={140} onClick={function(){setShowMapModal(true);}}/>
              {lastTracked[1].min&&<div style={{marginTop:6,fontSize:11,color:SUB,textAlign:"center"}}>{fmtDuration(lastTracked[1].min,lastTracked[1].sec)} · {fmtPaceSec((parseFloat(lastTracked[1].min)*60)/(parseFloat(lastTracked[1].km)||1))} /km</div>}
            </div>
          )}

          {/* Liste des sorties récentes */}
          {recent.length===0?(
            <div style={{padding:"24px 16px",textAlign:"center"}}>
              <div style={{fontSize:13,color:MUT,marginBottom:12}}>Aucune sortie enregistrée</div>
              <button onClick={function(){p.onOpenJournal&&p.onOpenJournal();}} style={{padding:"9px 20px",borderRadius:20,background:OR,border:"none",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Enregistrer ma première sortie</button>
            </div>
          ):(
            recent.map(function(e,i){
              var d=new Date(e[0]);var data=e[1];
              return(
                <div key={i} onClick={function(){openEditModal(e[0],data);}} style={{padding:"11px 16px",borderBottom:i<recent.length-1?"1px solid "+BORD:"none",display:"flex",alignItems:"center",gap:12,cursor:"pointer"}}>
                  <div style={{width:36,height:36,borderRadius:10,background:OR+"15",border:"1px solid "+OR+"30",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:12,color:OR,fontWeight:800}}>{Math.round(data.km||0)}<span style={{fontSize:7,fontWeight:500,marginLeft:1}}>km</span></div>
                  <div style={{flex:1}}>
                    <div style={{fontSize:13,fontWeight:600,color:TXT}}>{data.km||0} km{data.min?" · "+fmtDuration(data.min,data.sec):""}</div>
                    <div style={{fontSize:11,color:MUT,marginTop:1}}>{d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear()}{data.rpe?" · Effort "+data.rpe+"/10":""}</div>
                  </div>
                  {data.feel!=null&&<div style={{fontSize:16}}>{[..."😤😓😐🙂💪"][data.feel]||""}</div>}
                  <div style={{fontSize:13,color:MUT}}>›</div>
                </div>
              );
            })
          )}
        </div>


      </div>
    </div>
    {showMapModal&&lastTracked&&<MapModal track={lastTracked[1].track} onClose={function(){setShowMapModal(false);}}/>}
    {showGpxUpgrade&&<UpgradeModal feature="Import GPX" minPlanLabel="Essentiel" minPlanColor={BL} onClose={function(){setShowGpxUpgrade(false);}} onUpgrade={function(){setShowGpxUpgrade(false);p.onShowPricing&&p.onShowPricing();}}/>}
    {createPortal(
      <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,zIndex:9000,overflow:"hidden",display:"flex",alignItems:"flex-end",justifyContent:"center",background:showValModal?"rgba(0,0,0,0.6)":"rgba(0,0,0,0)",transition:showValModal?"background 0.25s ease":"none",pointerEvents:showValModal?"auto":"none"}} onClick={closeValModal}>
        <div style={{width:"100%",maxWidth:430,background:"#1a1a1a",borderRadius:"20px 20px 0 0",maxHeight:"85vh",overflow:"hidden",display:"flex",flexDirection:"column",transform:showValModal?"translateY(0)":"translateY(105%)",transition:showValModal?"transform 0.25s ease":"none",willChange:"transform"}} onClick={function(e){e.stopPropagation();}}>
          <div style={{padding:"20px 20px 0",flexShrink:0}}>
            <div style={{width:36,height:4,background:"#444",borderRadius:2,margin:"0 auto 16px"}}/>
            <div style={{fontSize:15,fontWeight:700,color:"#f0f0f0",marginBottom:4}}>Valider ma séance</div>
          </div>
          <div style={{overflowY:"auto",padding:"0 20px 16px",flex:1,minHeight:0}}>
            {adjNote&&<div style={{fontSize:11,color:RE,fontWeight:600,marginBottom:14,padding:"7px 10px",borderRadius:8,background:RE+"15",border:"1px solid "+RE+"33"}}>⚠ {adjNote}</div>}
            {!adjNote&&todaySess&&(
              <div style={{fontSize:11,color:"#888",marginBottom:14}}>
                Prévu : {isStrengthSess?(todaySess.duration||"Renforcement"):(todaySess.km+" km"+(todaySess.pace?" · "+todaySess.pace+"/km":""))}
              </div>
            )}
            {!isStrengthSess&&(
              <div style={{marginBottom:16}}>
                <div style={{fontSize:11,color:"#888",marginBottom:6,fontWeight:600}}>Distance (km)</div>
                <input type="number" inputMode="decimal" min="0" step="0.1" placeholder={adjKm!==null?String(adjKm):todaySess?String(todaySess.km||""):"km"}
                  value={valForm.km} onChange={function(e){setValForm(function(f){return Object.assign({},f,{km:e.target.value});});}}
                  style={{width:"100%",background:"#252525",border:"1px solid "+(adjNote?"#7f1d1d":"#333"),borderRadius:10,padding:"11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
              </div>
            )}
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6,fontWeight:600}}>Durée</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div style={{position:"relative"}}>
                  <input type="number" inputMode="numeric" min="0" max="23" placeholder="0"
                    value={valForm.hours} onChange={function(e){setValForm(function(f){return Object.assign({},f,{hours:e.target.value});});}}
                    style={{width:"100%",background:"#252525",border:"1px solid #333",borderRadius:10,padding:"11px 40px 11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
                  <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:12,color:"#888",pointerEvents:"none"}}>h</span>
                </div>
                <div style={{position:"relative"}}>
                  <input type="number" inputMode="numeric" min="0" max="59" placeholder="0"
                    value={valForm.min} onChange={function(e){setValForm(function(f){return Object.assign({},f,{min:e.target.value});});}}
                    style={{width:"100%",background:"#252525",border:"1px solid #333",borderRadius:10,padding:"11px 40px 11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
                  <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:12,color:"#888",pointerEvents:"none"}}>min</span>
                </div>
              </div>
            </div>
            <div style={{marginBottom:8}}>
              <div style={{fontSize:11,color:"#888",marginBottom:8,fontWeight:600,display:"flex",justifyContent:"space-between"}}>
                <span>Effort perçu</span><span style={{color:OR,fontWeight:700}}>{valForm.rpe}/10</span>
              </div>
              <input type="range" min="1" max="10" value={valForm.rpe} onChange={function(e){setValForm(function(f){return Object.assign({},f,{rpe:parseInt(e.target.value)});});}}
                style={{width:"100%",accentColor:OR}}/>
            </div>
          </div>
          <div style={{display:"flex",gap:10,padding:"12px 20px",paddingBottom:"calc(16px + env(safe-area-inset-bottom, 0px))",borderTop:"1px solid #333",flexShrink:0}}>
            <button onClick={closeValModal} style={{flex:1,padding:"13px",borderRadius:12,background:"#252525",border:"1px solid #333",color:"#aaa",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
            <button onClick={saveVal} disabled={saving} style={{flex:2,padding:"13px",borderRadius:12,background:saving?"#555":OR,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:saving?"default":"pointer",fontFamily:"inherit"}}>{saving?"Enregistrement…":"Enregistrer ✓"}</button>
          </div>
        </div>
      </div>
    ,document.getElementById("modal-root")||document.body)}
    {createPortal(
      <div style={{position:"fixed",top:0,left:0,right:0,bottom:0,zIndex:9001,overflow:"hidden",display:"flex",alignItems:"flex-end",justifyContent:"center",background:showEditModal?"rgba(0,0,0,0.6)":"rgba(0,0,0,0)",transition:showEditModal?"background 0.25s ease":"none",pointerEvents:showEditModal?"auto":"none"}} onClick={closeEditModal}>
        <div style={{width:"100%",maxWidth:430,background:"#1a1a1a",borderRadius:"20px 20px 0 0",maxHeight:"80vh",overflow:"hidden",display:"flex",flexDirection:"column",transform:showEditModal?"translateY(0)":"translateY(105%)",transition:showEditModal?"transform 0.25s ease":"none"}} onClick={function(e){e.stopPropagation();}}>
          <div style={{padding:"20px 20px 0",flexShrink:0}}>
            <div style={{width:36,height:4,background:"#444",borderRadius:2,margin:"0 auto 16px"}}/>
            <div style={{fontSize:15,fontWeight:700,color:"#f0f0f0",marginBottom:4}}>Modifier la séance</div>
            {editKey&&<div style={{fontSize:11,color:"#888",marginBottom:4}}>{(function(){var d=new Date(editKey);return d.getDate()+"/"+(d.getMonth()+1)+"/"+d.getFullYear();})()}</div>}
          </div>
          <div style={{overflowY:"auto",padding:"0 20px 16px",flex:1,minHeight:0}}>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6,fontWeight:600}}>Distance (km)</div>
              <input type="number" inputMode="decimal" min="0" step="0.1" placeholder="km"
                value={editForm.km} onChange={function(e){setEditForm(function(f){return Object.assign({},f,{km:e.target.value});});}}
                style={{width:"100%",background:"#252525",border:"1px solid #333",borderRadius:10,padding:"11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6,fontWeight:600}}>Durée</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <div style={{position:"relative"}}>
                  <input type="number" inputMode="numeric" min="0" max="23" placeholder="0"
                    value={editForm.hours} onChange={function(e){setEditForm(function(f){return Object.assign({},f,{hours:e.target.value});});}}
                    style={{width:"100%",background:"#252525",border:"1px solid #333",borderRadius:10,padding:"11px 40px 11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
                  <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:12,color:"#888",pointerEvents:"none"}}>h</span>
                </div>
                <div style={{position:"relative"}}>
                  <input type="number" inputMode="numeric" min="0" max="59" placeholder="0"
                    value={editForm.min} onChange={function(e){setEditForm(function(f){return Object.assign({},f,{min:e.target.value});});}}
                    style={{width:"100%",background:"#252525",border:"1px solid #333",borderRadius:10,padding:"11px 40px 11px 12px",color:"#f0f0f0",fontSize:15,fontWeight:600,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
                  <span style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",fontSize:12,color:"#888",pointerEvents:"none"}}>min</span>
                </div>
              </div>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,color:"#888",marginBottom:8,fontWeight:600,display:"flex",justifyContent:"space-between"}}>
                <span>Effort perçu</span><span style={{color:OR,fontWeight:700}}>{editForm.rpe}/10</span>
              </div>
              <input type="range" min="1" max="10" value={editForm.rpe} onChange={function(e){setEditForm(function(f){return Object.assign({},f,{rpe:parseInt(e.target.value)});});}}
                style={{width:"100%",accentColor:OR}}/>
            </div>
            <div style={{marginBottom:8}}>
              <div style={{fontSize:11,color:"#888",marginBottom:8,fontWeight:600}}>Ressenti</div>
              <div style={{display:"flex",gap:8}}>
                {["😤","😓","😐","🙂","💪"].map(function(f,i){return(
                  <button key={i} onClick={function(){setEditForm(function(prev){return Object.assign({},prev,{feel:prev.feel===i?null:i});});}}
                    style={{flex:1,padding:"10px 0",borderRadius:10,background:editForm.feel===i?OR+"22":"#252525",border:"1px solid "+(editForm.feel===i?OR:"#333"),fontSize:18,cursor:"pointer",fontFamily:"inherit"}}>
                    {f}
                  </button>
                );})}
              </div>
            </div>
          </div>
          <div style={{display:"flex",gap:10,padding:"12px 20px",paddingBottom:"calc(16px + env(safe-area-inset-bottom, 0px))",borderTop:"1px solid #333",flexShrink:0}}>
            <button onClick={closeEditModal} style={{flex:1,padding:"13px",borderRadius:12,background:"#252525",border:"1px solid #333",color:"#aaa",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
            <button onClick={saveEdit} style={{flex:2,padding:"13px",borderRadius:12,background:OR,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Enregistrer ✓</button>
          </div>
        </div>
      </div>
    ,document.getElementById("modal-root")||document.body)}
</>
  );
}
