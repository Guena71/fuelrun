import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BG, SURF, SURF2, BORD, TXT, SUB, MUT, OR, BL, GR } from "../data/constants.js";
import { LogoBar } from "../components/HeroScreen.jsx";
import { Avatar } from "../components/Avatar.jsx";
import { SkeletonList } from "../components/Skeleton.jsx";

var TABS = [
  { key: "week",   label: "Semaine", unit: "km", valueKey: "weekKm" },
  { key: "month",  label: "Mois",    unit: "km", valueKey: "monthKm" },
  { key: "total",  label: "Total",   unit: "km", valueKey: "totalKm" },
  { key: "streak", label: "Série",   unit: "j",  valueKey: "streak" },
];

export function LeaderboardScreen(p){
  var navigate=useNavigate();
  var [data,setData]=useState(null);
  var [tab,setTab]=useState("week");
  var [err,setErr]=useState("");

  useEffect(function(){
    fetch("/api/leaderboard").then(function(r){return r.json();}).then(function(d){
      if(d.error){setErr(d.error);return;}
      setData(d);
    }).catch(function(){setErr("Impossible de charger le classement.");});
  },[]);

  var currentTab = TABS.find(function(t){return t.key===tab;}) || TABS[0];
  var rows = data ? (data[tab] || []) : [];
  var meName = p.profile && p.profile.name ? (p.profile.name.split(/\s+/)[0] || "").toLowerCase() : "";

  return (
    <div style={{minHeight:"100vh",background:BG,padding:"0 20px 40px"}}>
      <LogoBar/>
      <div style={{paddingTop:16}}>
        <button onClick={function(){navigate("/home");}} style={{width:"100%",padding:"13px 16px",marginBottom:16,borderRadius:12,background:OR+"12",border:"1px solid "+OR+"33",color:OR,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:8}}>← Retour à l'accueil</button>
      </div>
      <div style={{marginBottom:16}}>
        <div style={{fontSize:28,fontWeight:800,color:TXT,marginBottom:6,letterSpacing:"-0.4px"}}>Classement</div>
        <div style={{fontSize:14,color:SUB}}>
          {data ? (data.count + " coureur" + (data.count>1?"s":"") + " actif" + (data.count>1?"s":"") + " sur FuelRun") : "Chargement…"}
        </div>
      </div>
      <div style={{display:"flex",gap:6,marginBottom:18,overflowX:"auto",paddingBottom:4}}>
        {TABS.map(function(t){
          var active = t.key === tab;
          return (
            <button key={t.key} onClick={function(){setTab(t.key);}}
              style={{padding:"8px 14px",border:"1px solid "+(active?OR:BORD),background:active?OR:"transparent",color:active?"#fff":SUB,borderRadius:10,fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
              {t.label}
            </button>
          );
        })}
      </div>

      {err ? (
        <div style={{textAlign:"center",padding:"40px 20px",color:SUB,fontSize:14}}>{err}</div>
      ) : !data ? (
        <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:16,overflow:"hidden"}}><SkeletonList count={6}/></div>
      ) : rows.length === 0 ? (
        <div style={{textAlign:"center",padding:"40px 20px",color:MUT,fontSize:13}}>
          Pas encore de coureur classé sur cette période.<br/>
          Enregistre une séance pour apparaître !
        </div>
      ) : (
        <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:16,overflow:"hidden"}}>
          {rows.map(function(r,i){
            var medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : (i+1) + ".";
            var isMe = meName && r.name.toLowerCase().indexOf(meName)===0;
            var ring = i===0 ? "#FFD166" : i===1 ? "#C0C0C0" : i===2 ? "#CD7F32" : null;
            return (
              <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 16px",borderBottom:i<rows.length-1?"1px solid "+BORD:"none",background:isMe?OR+"15":"transparent"}}>
                <div style={{width:26,fontSize:13,fontWeight:700,color:i<3?OR:MUT,textAlign:"center"}}>{i<3?medal:(i+1)+"."}</div>
                <Avatar name={r.name} size={32} ring={ring}/>
                <div style={{flex:1,fontSize:14,fontWeight:isMe?700:600,color:TXT,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                  {r.name}{isMe?" (toi)":""}
                </div>
                <div style={{fontSize:14,fontWeight:800,color:OR}}>
                  {r[currentTab.valueKey]}<span style={{fontSize:11,color:MUT,marginLeft:3,fontWeight:600}}>{currentTab.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{marginTop:24,padding:"16px",background:SURF2,border:"1px solid "+BORD,borderRadius:12,fontSize:12,color:SUB,lineHeight:1.6}}>
        <strong style={{color:TXT}}>Comment apparaître ?</strong><br/>
        Loggue tes séances dans l'app : elles comptent automatiquement pour les classements semaine, mois et total.
        Ton prénom est utilisé pour t'identifier. Tu peux modifier ton pseudo dans ton profil.
      </div>
    </div>
  );
}
