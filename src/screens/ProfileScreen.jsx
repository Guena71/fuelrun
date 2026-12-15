import { useState, useRef } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "../firebase.js";
import { SURF, SURF2, BORD, TXT, SUB, MUT, OR, GR, BL, YE, RE, STRAVA_ENABLED } from "../data/constants.js";
import { startStravaConnect } from "../utils/strava.js";
import { LEVELS, LEVEL_LABELS } from "../data/training.js";
import { PLANS } from "../data/plans.js";
import { calcVdot, vdotToPaces } from "../utils/vdot.js";
import { planLevel } from "../utils/nutrition.js";
import { LogoBar } from "../components/HeroScreen.jsx";
import { Btn, Card } from "../components/ui.jsx";
import { UpgradeModal } from "../components/UpgradeModal.jsx";
import { LegalModal } from "../components/LegalModal.jsx";
import { Avatar, AVATAR_PALETTE } from "../components/Avatar.jsx";

export function ProfileScreen(p){
  var [cancelLoading,setCancelLoading]=useState(false);
  var [showCancelModal,setShowCancelModal]=useState(false);
  var [editing,setEditing]=useState(false);
  var [form,setForm]=useState({name:p.profile.name||"",age:p.profile.age||"",weight:p.profile.weight||"",height:p.profile.height||"",sex:p.profile.sex||"M",level:p.profile.level||"beginner",sessWeek:p.profile.sessWeek||3,kmWeek:p.profile.kmWeek||25});
  var [showVdot,setShowVdot]=useState(false);
  var [vdotDist,setVdotDist]=useState("10");
  var [vdotTime,setVdotTime]=useState("");
  var [vdotResult,setVdotResult]=useState(null);
  var [showResetModal,setShowResetModal]=useState(false);
  var [showDeleteModal,setShowDeleteModal]=useState(false);
  var [showColorPicker,setShowColorPicker]=useState(false);
  var avatarColor=typeof p.profile.avatarColorIndex==="number"?p.profile.avatarColorIndex:undefined;
  var [showVdotUpgrade,setShowVdotUpgrade]=useState(false);
  var [vdotError,setVdotError]=useState("");
  var [legalOpen,setLegalOpen]=useState(null);
  var [showPwdModal,setShowPwdModal]=useState(false);
  var [showSupportModal,setShowSupportModal]=useState(false);
  var [pwdCurrent,setPwdCurrent]=useState("");
  var [pwdNew,setPwdNew]=useState("");
  var [pwdConfirm,setPwdConfirm]=useState("");
  var [pwdError,setPwdError]=useState("");
  var [pwdLoading,setPwdLoading]=useState(false);
  var [pwdDone,setPwdDone]=useState(false);
  var levelRef=useRef(null);
  function save(){p.onUpdate(form);setEditing(false);}
  function cancelSubscription(){
    if(!p.user)return;
    setCancelLoading(true);
    p.user.getIdToken().then(function(token){
      return fetch("/api/create-checkout-session",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({cancel:true,uid:p.user.uid})});
    }).then(function(r){return r.json();}).then(function(data){
      setCancelLoading(false);
      if(data.cancelled){
        p.onUpdate({plan:"gratuit"});
        setShowCancelModal(false);
        if(p.onToast)p.onToast("Abonnement résilié — formule Gratuit active","ok");
      } else {
        alert(data.error||"Erreur lors de la résiliation");
      }
    }).catch(function(){setCancelLoading(false);alert("Erreur réseau");});
  }
  var isEmailUser=p.user&&p.user.providerData&&p.user.providerData.some(function(pd){return pd.providerId==="password";});
  function handleChangePwd(){
    if(!pwdCurrent||!pwdNew||!pwdConfirm){setPwdError("Remplis tous les champs.");return;}
    if(pwdNew.length<6){setPwdError("Le nouveau mot de passe doit faire au moins 6 caractères.");return;}
    if(pwdNew!==pwdConfirm){setPwdError("Les mots de passe ne correspondent pas.");return;}
    setPwdLoading(true);setPwdError("");
    var cred=EmailAuthProvider.credential(p.user.email,pwdCurrent);
    reauthenticateWithCredential(p.user,cred).then(function(){
      return updatePassword(p.user,pwdNew);
    }).then(function(){
      setPwdDone(true);setPwdLoading(false);
    }).catch(function(e){
      var msg=e.code==="auth/wrong-password"||e.code==="auth/invalid-credential"?"Mot de passe actuel incorrect.":"Erreur : "+e.message;
      setPwdError(msg);setPwdLoading(false);
    });
  }
  function cycleLevel(){var ids=LEVELS.map(function(l){return l.id;});var cur=p.profile.level||"beginner";var idx=ids.indexOf(cur);var next=ids[(idx+1)%ids.length];p.onUpdate({level:next});if(p.onToast){var lbl=LEVELS.find(function(l){return l.id===next;});p.onToast((lbl?lbl.emoji+" "+lbl.label:"Niveau mis à jour")+" ✓");}}
  function field(label,key,type,placeholder){
    return(
      <div style={{marginBottom:12}}>
        <label style={{fontSize:12,color:MUT,display:"block",marginBottom:5}}>{label}</label>
        <input value={form[key]} onChange={function(e){setForm(function(f){return Object.assign({},f,{[key]:e.target.value});});}} type={type||"text"} placeholder={placeholder} style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"11px 14px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
      </div>
    );
  }
  var stats=[{label:"Séances",value:p.stats.sessions,color:OR},{label:"Kilomètres",value:Math.round(p.stats.km)+" km",color:BL},{label:"Jours de suite",value:p.stats.streak+" j",color:YE}];
  return(
    <><div><LogoBar/>
      <div style={{padding:"20px 16px 80px"}}>
        <button onClick={function(){p.onBack&&p.onBack();}} style={{width:"100%",padding:"13px 16px",marginBottom:16,borderRadius:12,background:OR+"12",border:"1px solid "+OR+"33",color:OR,fontSize:15,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:8}}>← Retour à l'accueil</button>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div onClick={function(){setShowColorPicker(function(v){return !v;});}} style={{cursor:"pointer"}} title="Changer la couleur">
              <Avatar name={p.profile.name||"Coureur"} size={56} colorIndex={avatarColor}/>
            </div>
            <div>
              <div style={{fontSize:20,fontWeight:700,color:TXT}}>{p.profile.name||"Coureur"}</div>
              <button onClick={function(){cycleLevel();}} style={{fontSize:13,color:OR,marginTop:4,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:4,padding:"2px 8px",borderRadius:8,background:OR+"15",border:"1px solid "+OR+"33",fontFamily:"inherit"}}>
                {LEVEL_LABELS[p.profile.level]||""} <span style={{fontSize:10}}>↻</span>
              </button>
            </div>
          </div>
          {editing&&(
            <button onClick={function(){setEditing(false);setForm({name:p.profile.name||"",age:p.profile.age||"",weight:p.profile.weight||"",height:p.profile.height||"",sex:p.profile.sex||"M",sessWeek:p.profile.sessWeek||3,kmWeek:p.profile.kmWeek||25});}} style={{padding:"7px 16px",borderRadius:20,background:SURF2,border:"1px solid "+BORD,color:SUB,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
              Annuler
            </button>
          )}
        </div>

        {showColorPicker&&(
          <div style={{padding:"12px 14px",borderRadius:12,background:SURF2,border:"1px solid "+BORD,marginBottom:16}}>
            <div style={{fontSize:11,color:MUT,fontWeight:600,marginBottom:10,textTransform:"uppercase",letterSpacing:0.8}}>Couleur de l'avatar</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
              {AVATAR_PALETTE.map(function(c,i){
                var selected=avatarColor===i||(avatarColor===undefined&&i===0&&false);
                return(
                  <button key={i} onClick={function(){p.onPatchProfile&&p.onPatchProfile({avatarColorIndex:i});}} title={"Couleur "+(i+1)} style={{
                    width:32,height:32,borderRadius:"50%",
                    background:"linear-gradient(135deg,"+c.bg+","+c.bg+"cc)",
                    border:"2px solid "+(avatarColor===i?"#fff":"transparent"),
                    boxShadow:avatarColor===i?"0 0 0 2px "+c.bg:"none",
                    cursor:"pointer",padding:0,fontFamily:"inherit"
                  }}/>
                );
              })}
              <button onClick={function(){p.onPatchProfile&&p.onPatchProfile({avatarColorIndex:null});}} title="Automatique (basé sur le nom)" style={{
                width:32,height:32,borderRadius:"50%",background:"transparent",
                border:"1px dashed "+MUT,color:MUT,fontSize:11,fontWeight:700,
                cursor:"pointer",fontFamily:"inherit"
              }}>Auto</button>
            </div>
          </div>
        )}

        {(function(){
          var pl=PLANS.find(function(x){return x.id===(p.profile.plan||"gratuit");});
          if(!pl)return null;
          return(
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",borderRadius:12,background:pl.color+"14",border:"1px solid "+pl.color+"33",marginBottom:14}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:16}}>⭐</span>
                <div><div style={{fontSize:12,color:MUT}}>Formule actuelle</div><div style={{fontSize:14,fontWeight:700,color:pl.color}}>{pl.name}</div></div>
              </div>
              {pl.id==="gratuit"
                ?<button onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{padding:"6px 14px",borderRadius:8,background:OR,border:"1px solid "+OR,color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Upgrader</button>
                :<div style={{display:"flex",gap:6}}>
                  <button onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{padding:"6px 12px",borderRadius:8,background:SURF2,border:"1px solid "+BORD,color:SUB,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Changer</button>
                  <button onClick={function(){setShowCancelModal(true);}} style={{padding:"6px 12px",borderRadius:8,background:"transparent",border:"1px solid "+RE+"44",color:RE,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Résilier</button>
                </div>
              }
            </div>
          );
        })()}

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
          {stats.map(function(s,i){return(
            <div key={i} style={{background:SURF,border:"1px solid "+BORD,borderRadius:14,padding:"12px 8px",textAlign:"center"}}>
              <div style={{fontSize:20,fontWeight:800,color:s.color}}>{s.value}</div>
              <div style={{fontSize:10,color:MUT,marginTop:4,textTransform:"uppercase",letterSpacing:0.5}}>{s.label}</div>
            </div>
          );})}
        </div>

        <div ref={levelRef} style={{marginBottom:14}}>
          <div style={{fontSize:12,color:MUT,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Niveau</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {LEVELS.map(function(l){var on=(p.profile.level||"beginner")===l.id;return(
              <button key={l.id} onClick={function(){p.onUpdate({level:l.id});}} style={{display:"flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:10,border:"1.5px solid "+(on?OR:BORD),background:on?OR+"18":"transparent",cursor:"pointer",fontFamily:"inherit"}}>
                <span style={{fontSize:14}}>{l.emoji}</span>
                <span style={{fontSize:12,fontWeight:on?700:400,color:on?OR:SUB}}>{l.label}</span>
              </button>
            );})}
          </div>
        </div>

        {!editing?(
          <Card onClick={function(){setEditing(true);}} style={{marginBottom:16,cursor:"pointer"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 18px 8px",borderBottom:"1px solid "+BORD}}>
              <span style={{fontSize:11,color:MUT,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5}}>Mes informations</span>
              <span style={{fontSize:11,color:OR,fontWeight:600}}>Modifier ✎</span>
            </div>
            {[
              {label:"Prénom",           value:p.profile.name},
              {label:"Âge",              value:p.profile.age+" ans"},
              {label:"Poids",            value:p.profile.weight+" kg"},
              {label:"Taille",           value:p.profile.height+" cm"},
              {label:"Sexe",             value:p.profile.sex==="F"?"Femme":"Homme"},
              {label:"Séances / sem.",   value:p.profile.sessWeek||3},
              {label:"Base km / sem.",   value:(p.profile.kmWeek||25)+" km"}
            ].map(function(it,i,arr){return(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"13px 18px",borderBottom:i<arr.length-1?"1px solid "+BORD:"none"}}>
                <span style={{fontSize:13,color:SUB}}>{it.label}</span>
                <span style={{fontSize:13,fontWeight:600,color:TXT}}>{it.value}</span>
              </div>
            );})}
          </Card>
        ):(
          <div style={{marginBottom:16}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:0}}>
              <div>{field("Prénom","name","text","Prénom")}</div>
              <div>{field("Âge","age","number","30")}</div>
              <div>{field("Poids (kg)","weight","number","70")}</div>
              <div>{field("Taille (cm)","height","number","175")}</div>
            </div>
            <div style={{marginBottom:12}}>
              <label style={{fontSize:12,color:MUT,display:"block",marginBottom:5}}>Sexe</label>
              <div style={{display:"flex",gap:8}}>
                <button onClick={function(){setForm(function(f){return Object.assign({},f,{sex:"M"});});}} style={{flex:1,padding:"10px",borderRadius:10,border:"1.5px solid "+(form.sex==="M"?OR:BORD),background:form.sex==="M"?OR+"18":"transparent",color:form.sex==="M"?OR:SUB,fontWeight:600,cursor:"pointer",fontFamily:"inherit",fontSize:13}}>Homme</button>
                <button onClick={function(){setForm(function(f){return Object.assign({},f,{sex:"F"});});}} style={{flex:1,padding:"10px",borderRadius:10,border:"1.5px solid "+(form.sex==="F"?OR:BORD),background:form.sex==="F"?OR+"18":"transparent",color:form.sex==="F"?OR:SUB,fontWeight:600,cursor:"pointer",fontFamily:"inherit",fontSize:13}}>Femme</button>
              </div>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <label style={{fontSize:12,color:MUT}}>Séances / semaine</label>
                <span style={{fontSize:12,fontWeight:700,color:OR}}>{form.sessWeek}</span>
              </div>
              <input type="range" min={2} max={7} value={form.sessWeek} onChange={function(e){setForm(function(f){return Object.assign({},f,{sessWeek:parseInt(e.target.value)});});}} style={{width:"100%",accentColor:OR}}/>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <label style={{fontSize:12,color:MUT}}>Base kilométrique / semaine</label>
                <span style={{fontSize:12,fontWeight:700,color:BL}}>{form.kmWeek} km</span>
              </div>
              <input type="range" min={5} max={100} step={5} value={form.kmWeek} onChange={function(e){setForm(function(f){return Object.assign({},f,{kmWeek:parseInt(e.target.value)});});}} style={{width:"100%",accentColor:BL}}/>
            </div>
            <Btn label="Enregistrer les modifications" onClick={save} full/>
          </div>
        )}

        <Card style={{marginBottom:16}}>
          <div onClick={function(){if(planLevel(p.profile)<2){setShowVdotUpgrade(true);}else{setShowVdot(!showVdot);setVdotResult(null);}}} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",cursor:"pointer"}}>
            <div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:14,fontWeight:600,color:TXT}}>Calibrer mes allures</span>
                {planLevel(p.profile)<2&&<span style={{fontSize:9,fontWeight:700,color:OR,background:OR+"18",padding:"2px 6px",borderRadius:6}}>Pro</span>}
              </div>
              <div style={{fontSize:12,color:planLevel(p.profile)>=2&&p.profile.vdotPaces?GR:SUB,marginTop:2}}>{planLevel(p.profile)>=2&&p.profile.vdotPaces?"Allures personnalisées actives":"Basé sur le niveau de profil"}</div>
            </div>
            <div style={{fontSize:10,color:MUT,transform:showVdot?"rotate(180deg)":"rotate(0deg)"}}>{planLevel(p.profile)<2?"🔒":"▼"}</div>
          </div>
          {showVdot&&(
            <div style={{padding:"0 18px 18px",borderTop:"1px solid "+BORD}}>
              <div style={{fontSize:12,color:SUB,marginTop:14,marginBottom:14,lineHeight:1.7}}>Entre une performance récente pour calculer tes allures optimales d'entraînement (méthode Jack Daniels).</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
                <div>
                  <label style={{fontSize:12,color:MUT,display:"block",marginBottom:6}}>Distance</label>
                  <select value={vdotDist} onChange={function(e){setVdotDist(e.target.value);setVdotResult(null);setVdotError("");}} style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"11px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit",colorScheme:"dark"}}>
                    <option value="5">5 km</option>
                    <option value="10">10 km</option>
                    <option value="21.1">Semi (21,1 km)</option>
                    <option value="42.2">Marathon (42,2 km)</option>
                  </select>
                </div>
                <div>
                  <label style={{fontSize:12,color:MUT,display:"block",marginBottom:6}}>Temps (hh:mm:ss)</label>
                  <input value={vdotTime} onChange={function(e){setVdotTime(e.target.value);setVdotResult(null);setVdotError("");}} placeholder="hh:mm:ss" style={{width:"100%",background:SURF2,border:"1px solid "+(vdotError?RE:BORD),borderRadius:10,padding:"11px 12px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
                </div>
              </div>
              {vdotError&&<div style={{fontSize:12,color:RE,marginBottom:12,padding:"8px 12px",borderRadius:8,background:RE+"12"}}>{vdotError}</div>}
              {vdotResult&&(
                <div style={{background:OR+"10",border:"1px solid "+OR+"30",borderRadius:12,padding:"14px 16px",marginBottom:14}}>
                  <div style={{fontSize:11,color:OR,fontWeight:700,textTransform:"uppercase",letterSpacing:0.5,marginBottom:10}}>Tes allures personnalisées</div>
                  {[{l:"Endurance",k:"easy",c:GR},{l:"Sortie longue",k:"long",c:BL},{l:"Seuil",k:"tempo",c:YE},{l:"Fractionné",k:"interval",c:OR},{l:"Récupération",k:"recovery",c:MUT}].map(function(pp,i){return(
                    <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:i<4?8:0}}>
                      <span style={{fontSize:13,color:SUB}}>{pp.l}</span>
                      <span style={{fontSize:14,fontWeight:700,color:pp.c}}>{vdotResult[pp.k]}/km</span>
                    </div>
                  );})}
                </div>
              )}
              <div style={{display:"flex",gap:8}}>
                <Btn label="Calculer" onClick={function(){
                  setVdotError("");
                  var raw=vdotTime.trim().split(":").map(function(x){return parseInt(x,10)||0;});
                  var secs=0;
                  if(raw.length===3){secs=raw[0]*3600+raw[1]*60+raw[2];}
                  else if(raw.length===2){
                    // "1:45" pour un semi/marathon → h:mm ; sinon mm:ss
                    if(raw[0]<10&&parseFloat(vdotDist)>=21){secs=raw[0]*3600+raw[1]*60;}
                    else{secs=raw[0]*60+raw[1];}
                  }
                  else if(raw.length===1){secs=raw[0]*60;}
                  if(!secs||secs<60){setVdotError("Temps invalide. Utilise mm:ss ou hh:mm:ss.");return;}
                  var vdot=calcVdot(parseFloat(vdotDist),secs);
                  if(!isFinite(vdot)||vdot<=0){setVdotError("Résultat hors limites — vérifie ta performance.");return;}
                  setVdotResult(vdotToPaces(vdot));
                }} size="sm" style={{flex:1}}/>
                {vdotResult&&<Btn label="Appliquer" onClick={function(){
                  p.onUpdate(Object.assign({},p.profile,{vdotPaces:vdotResult}));
                  setVdotResult(null);setShowVdot(false);
                }} size="sm" style={{flex:1}}/>}
                {p.profile.vdotPaces&&<Btn label="Réinitialiser" onClick={function(){
                  var upd=Object.assign({},p.profile);delete upd.vdotPaces;p.onUpdate(upd);
                }} size="sm" variant="ghost" style={{flex:1}}/>}
              </div>
            </div>
          )}
        </Card>

        <div style={{marginBottom:14}}>
          <div style={{fontSize:12,color:MUT,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5,marginBottom:8}}>Connexions</div>
          {STRAVA_ENABLED&&(planLevel(p.profile)>=1?(
            p.stravaProfile?(
              <div style={{background:SURF,border:"1px solid "+BORD,borderRadius:16,overflow:"hidden",marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px",borderBottom:"1px solid "+BORD}}>
                  <div style={{width:40,height:40,borderRadius:11,background:"#FC4C02",overflow:"hidden",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    {p.stravaProfile.athleteAvatar
                      ?<img src={p.stravaProfile.athleteAvatar} style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                      :<span style={{color:"#fff",fontWeight:700,fontSize:16}}>S</span>}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:700,color:TXT}}>Strava connecté</div>
                    <div style={{fontSize:11,color:SUB,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.stravaProfile.athleteName||"Athlete #"+p.stravaProfile.athleteId}</div>
                  </div>
                  <div style={{width:8,height:8,borderRadius:"50%",background:GR,flexShrink:0}}/>
                </div>
                <div style={{display:"flex"}}>
                  <button onClick={p.onStravaSync} style={{flex:1,padding:"12px",background:"none",border:"none",borderRight:"1px solid "+BORD,color:OR,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>🔄 Synchroniser</button>
                  <button onClick={p.onStravaDisconnect} style={{flex:1,padding:"12px",background:"none",border:"none",color:MUT,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Déconnecter</button>
                </div>
              </div>
            ):(
              <>
                <button onClick={function(){startStravaConnect(p.user).catch(function(e){alert("Erreur Strava : "+e.message);});}} style={{width:"100%",display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:16,background:"#FC4C02",border:"none",marginBottom:6,cursor:"pointer",fontFamily:"inherit"}}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/></svg>
                  <div style={{flex:1,textAlign:"left"}}>
                    <div style={{fontSize:14,fontWeight:700,color:"#fff"}}>Connecter Strava</div>
                    <div style={{fontSize:11,color:"rgba(255,255,255,0.75)"}}>Importe tes courses automatiquement</div>
                  </div>
                  <div style={{color:"#fff",fontSize:18,fontWeight:300}}>›</div>
                </button>
                <div style={{fontSize:11,color:YE,marginBottom:8,paddingLeft:4,lineHeight:1.4}}>
                  ⚠️ Nécessite un abonnement <strong>Strava Premium</strong> (nouvelle politique Strava depuis fin 2026).
                </div>
              </>
            )
          ):(
            <div onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:16,background:"#FC4C02"+"22",border:"1px solid #FC4C0244",marginBottom:8,cursor:"pointer"}}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#FC4C02"><path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/></svg>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:700,color:TXT}}>Synchroniser Strava</div>
                <div style={{fontSize:11,color:SUB}}>Disponible avec la formule Essentiel</div>
              </div>
              <span style={{fontSize:10,fontWeight:700,color:BL,background:BL+"18",padding:"3px 8px",borderRadius:6}}>Essentiel</span>
            </div>
          ))}
          {planLevel(p.profile)>=1?(
            <>
              <div style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:16,background:SURF2,border:"1px solid "+BORD}}>
                <div style={{width:40,height:40,borderRadius:11,background:"#1A9F7822",border:"1px solid #1A9F7844",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>🟢</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:700,color:TXT}}>Garmin Connect</div>
                  <div style={{fontSize:11,color:SUB,marginTop:2}}>Exporte en GPX depuis l'app Garmin</div>
                </div>
                <button onClick={function(){window.open("https://connect.garmin.com/modern/activities","_blank");}} style={{flexShrink:0,padding:"6px 12px",borderRadius:8,background:"#1A9F7822",color:"#1A9F78",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit",border:"none"}}>Ouvrir</button>
              </div>
              <div style={{fontSize:11,color:MUT,marginTop:6,paddingLeft:4,lineHeight:1.5}}>Garmin → Mes activités → Exporter GPX → importer via le bouton 📎 dans le Journal</div>
            </>
          ):(
            <div onClick={function(){p.onShowPricing&&p.onShowPricing();}} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:16,background:SURF2,border:"1px solid "+BORD,cursor:"pointer"}}>
              <div style={{width:40,height:40,borderRadius:11,background:"#1A9F7822",border:"1px solid #1A9F7844",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:20}}>🔒</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:700,color:MUT}}>Garmin / GPX</div>
                <div style={{fontSize:11,color:MUT,marginTop:2}}>Import de tracés GPS</div>
              </div>
              <span style={{fontSize:10,fontWeight:700,color:BL,background:BL+"18",padding:"3px 8px",borderRadius:6}}>Essentiel</span>
            </div>
          )}
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10,marginTop:4}}>
          <button onClick={function(){
            var data={version:2,exportedAt:new Date().toISOString(),profile:p.profile,race:p.race,stats:p.stats,entries:p.entries||{}};
            var blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
            var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download="fuelrun-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(url);
          }} style={{padding:"13px",borderRadius:12,background:SURF2,border:"1px solid "+BORD,color:TXT,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Exporter</button>
          <label style={{padding:"13px",borderRadius:12,background:SURF2,border:"1px solid "+BORD,color:TXT,fontSize:13,fontWeight:600,cursor:"pointer",textAlign:"center",display:"block"}}>
            Importer
            <input type="file" accept=".json" style={{display:"none"}} onChange={function(e){
              var file=e.target.files[0];if(!file)return;
              var reader=new FileReader();
              reader.onload=function(ev){try{
                var data=JSON.parse(ev.target.result);
                if(!data.profile)throw new Error("Fichier invalide");
                p.onImport(data);
              }catch(err){p.onSaveError("Fichier invalide ou corrompu");}};
              reader.readAsText(file);e.target.value="";
            }}/>
          </label>
        </div>
        {p.user&&<div style={{marginBottom:10,padding:"10px 14px",borderRadius:10,background:SURF2,border:"1px solid "+BORD}}><div style={{fontSize:11,color:MUT,marginBottom:2}}>Connecté avec</div><div style={{fontSize:13,color:TXT,fontWeight:600}}>{p.user.email||p.user.displayName||"Compte Google"}</div></div>}
        {isEmailUser&&<button onClick={function(){setShowPwdModal(true);setPwdCurrent("");setPwdNew("");setPwdConfirm("");setPwdError("");setPwdDone(false);}} style={{width:"100%",background:"none",border:"1px solid "+BORD,borderRadius:12,padding:"13px",color:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10}}>Changer mon mot de passe</button>}
        <button onClick={p.pushEnabled?p.onDisablePush:p.onEnablePush} style={{width:"100%",background:"none",border:"1px solid "+(p.pushEnabled?GR:BORD),borderRadius:12,padding:"13px",color:p.pushEnabled?GR:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <span>{p.pushEnabled?"🔔":"🔕"}</span>{p.pushEnabled?"Notifications activées":"Activer les notifications"}
        </button>
        {/* ── Classement public ──────────────────────────── */}
        {(function(){
          var optedIn = p.profile.leaderboardOptIn !== false; // defaut true
          return (
            <div style={{marginBottom:10,padding:"12px 14px",borderRadius:12,background:SURF2,border:"1px solid "+BORD}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:optedIn?10:0}}>
                <div>
                  <div style={{fontSize:13,fontWeight:700,color:TXT}}>🏆 Apparaître dans le classement</div>
                  <div style={{fontSize:11,color:MUT,marginTop:2}}>Classement public des coureurs FuelRun</div>
                </div>
                <button onClick={function(){p.onPatchProfile&&p.onPatchProfile({leaderboardOptIn:!optedIn});}}
                  style={{width:44,height:24,borderRadius:12,background:optedIn?GR:SURF,border:"1px solid "+(optedIn?GR:BORD),position:"relative",cursor:"pointer",transition:"all .2s",padding:0}}>
                  <div style={{width:18,height:18,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:optedIn?22:2,transition:"left .2s"}}/>
                </button>
              </div>
              {optedIn&&(
                <input type="text" placeholder="Pseudo (facultatif, sinon ton prénom)" maxLength={24}
                  defaultValue={p.profile.leaderboardPseudo||""}
                  onBlur={function(e){p.onPatchProfile&&p.onPatchProfile({leaderboardPseudo:e.target.value.trim()||null});}}
                  style={{width:"100%",padding:"8px 10px",borderRadius:8,background:SURF,border:"1px solid "+BORD,color:TXT,fontSize:12,fontFamily:"inherit",boxSizing:"border-box"}}/>
              )}
            </div>
          );
        })()}
        <button onClick={function(){setShowSupportModal(true);}} style={{width:"100%",background:"none",border:"1px solid "+BORD,borderRadius:12,padding:"13px",color:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <span>✉️</span>Contact & Support
        </button>
        <button onClick={p.onSignOut} style={{width:"100%",background:"none",border:"1px solid "+BORD,borderRadius:12,padding:"13px",color:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10}}>Se déconnecter</button>
        <button onClick={p.onNewRace} style={{width:"100%",background:"none",border:"1px solid "+OR+"44",borderRadius:12,padding:"13px",color:OR,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10}}>Changer d'objectif course</button>
        <button onClick={function(){setShowResetModal(true);}} style={{width:"100%",background:"none",border:"1px solid "+RE+"44",borderRadius:12,padding:"13px",color:RE,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",marginBottom:10}}>Réinitialiser mon profil</button>
        <button onClick={function(){setShowDeleteModal(true);}} style={{width:"100%",background:RE,border:"none",borderRadius:12,padding:"13px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Supprimer mon compte</button>
        <div style={{textAlign:"center",marginTop:20,marginBottom:4,fontSize:11,color:MUT,lineHeight:1.8}}>
          <span onClick={function(){setLegalOpen("cgu");}} style={{color:SUB,textDecoration:"underline",cursor:"pointer"}}>CGU</span>
          {"  ·  "}
          <span onClick={function(){setLegalOpen("confidentialite");}} style={{color:SUB,textDecoration:"underline",cursor:"pointer"}}>Confidentialité</span>
          {"  ·  "}
          <span onClick={function(){setLegalOpen("mentions");}} style={{color:SUB,textDecoration:"underline",cursor:"pointer"}}>Mentions légales</span>
        </div>
      </div>
    </div>

    {showResetModal&&(
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={function(e){if(e.target===e.currentTarget)setShowResetModal(false);}}>
        <div style={{background:SURF,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:380,animation:"fadeIn .2s ease"}}>
          <div style={{fontSize:24,textAlign:"center",marginBottom:12}}>⚠️</div>
          <div style={{fontSize:18,fontWeight:700,color:TXT,textAlign:"center",marginBottom:8}}>Réinitialiser le profil ?</div>
          <div style={{fontSize:13,color:SUB,textAlign:"center",lineHeight:1.6,marginBottom:24}}>Ton profil, ton plan et tes stats seront effacés. Tu pourras choisir une nouvelle course et repartir de zéro.</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <button onClick={function(){setShowResetModal(false);p.onReset();}} style={{width:"100%",padding:"14px",borderRadius:12,background:RE,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Confirmer et choisir une nouvelle course</button>
            <button onClick={function(){setShowResetModal(false);}} style={{width:"100%",padding:"14px",borderRadius:12,background:"none",border:"1px solid "+BORD,color:SUB,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
          </div>
        </div>
      </div>
    )}
    {showPwdModal&&(
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={function(e){if(e.target===e.currentTarget)setShowPwdModal(false);}}>
        <div style={{background:SURF,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:380,animation:"fadeIn .2s ease"}}>
          {pwdDone?(
            <>
              <div style={{fontSize:32,textAlign:"center",marginBottom:12}}>✅</div>
              <div style={{fontSize:17,fontWeight:700,color:TXT,textAlign:"center",marginBottom:8}}>Mot de passe modifié</div>
              <div style={{fontSize:13,color:SUB,textAlign:"center",marginBottom:24}}>Ton nouveau mot de passe est actif.</div>
              <button onClick={function(){setShowPwdModal(false);}} style={{width:"100%",padding:"14px",borderRadius:12,background:OR,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Fermer</button>
            </>
          ):(
            <>
              <div style={{fontSize:17,fontWeight:700,color:TXT,marginBottom:20}}>Changer mon mot de passe</div>
              {[["Mot de passe actuel",pwdCurrent,setPwdCurrent],["Nouveau mot de passe",pwdNew,setPwdNew],["Confirmer le nouveau",pwdConfirm,setPwdConfirm]].map(function(f,i){
                return(
                  <div key={i} style={{marginBottom:12}}>
                    <label style={{fontSize:12,color:MUT,display:"block",marginBottom:6}}>{f[0]}</label>
                    <input type="password" value={f[1]} onChange={function(e){f[2](e.target.value);setPwdError("");}} placeholder="••••••••" style={{width:"100%",background:SURF2,border:"1px solid "+BORD,borderRadius:10,padding:"12px 14px",color:TXT,fontSize:14,outline:"none",fontFamily:"inherit"}}/>
                  </div>
                );
              })}
              {pwdError&&<div style={{fontSize:13,color:RE,marginBottom:12,padding:"8px 12px",borderRadius:8,background:RE+"10"}}>{pwdError}</div>}
              <div style={{display:"flex",gap:10,marginTop:4}}>
                <button onClick={function(){setShowPwdModal(false);}} style={{flex:1,padding:"13px",borderRadius:12,background:"none",border:"1px solid "+BORD,color:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
                <button onClick={handleChangePwd} disabled={pwdLoading} style={{flex:1,padding:"13px",borderRadius:12,background:OR,border:"none",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{pwdLoading?"Enregistrement…":"Enregistrer"}</button>
              </div>
            </>
          )}
        </div>
      </div>
    )}
    {showDeleteModal&&(
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={function(e){if(e.target===e.currentTarget)setShowDeleteModal(false);}}>
        <div style={{background:SURF,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:380,animation:"fadeIn .2s ease"}}>
          <div style={{fontSize:24,textAlign:"center",marginBottom:12}}>🗑️</div>
          <div style={{fontSize:18,fontWeight:700,color:TXT,textAlign:"center",marginBottom:8}}>Supprimer mon compte ?</div>
          <div style={{fontSize:13,color:SUB,textAlign:"center",lineHeight:1.6,marginBottom:24}}>Toutes tes données (profil, plan, séances) seront définitivement effacées. Cette action est irréversible.</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <button onClick={function(){setShowDeleteModal(false);p.onDeleteAccount&&p.onDeleteAccount();}} style={{width:"100%",padding:"14px",borderRadius:12,background:RE,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Oui, supprimer définitivement</button>
            <button onClick={function(){setShowDeleteModal(false);}} style={{width:"100%",padding:"14px",borderRadius:12,background:"none",border:"1px solid "+BORD,color:SUB,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
          </div>
        </div>
      </div>
    )}
    {showVdotUpgrade&&<UpgradeModal feature="Calibrer mes allures" minPlanLabel="Pro" minPlanColor={OR} onClose={function(){setShowVdotUpgrade(false);}} onUpgrade={function(){setShowVdotUpgrade(false);p.onShowPricing&&p.onShowPricing();}}/>}
    <LegalModal open={legalOpen} onClose={function(){setLegalOpen(null);}}/>
    {showSupportModal&&(
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.75)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={function(e){if(e.target===e.currentTarget)setShowSupportModal(false);}}>
        <div style={{background:SURF,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:380,animation:"fadeIn .2s ease"}}>
          <div style={{fontSize:24,textAlign:"center",marginBottom:12}}>✉️</div>
          <div style={{fontSize:18,fontWeight:700,color:TXT,textAlign:"center",marginBottom:8}}>Contact & Support</div>
          <div style={{fontSize:13,color:SUB,textAlign:"center",lineHeight:1.6,marginBottom:20}}>
            Une question, un bug, une suggestion ? On répond en moins de 24h ouvrées.
          </div>
          <div style={{background:SURF2,borderRadius:12,padding:"14px 16px",marginBottom:16,display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:20}}>📧</span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:11,color:MUT,fontWeight:600,textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Email</div>
              <div style={{fontSize:13,fontWeight:600,color:TXT,wordBreak:"break-all"}}>contact@fuelrun.fr</div>
            </div>
          </div>
          {(function(){
            var subject="Support FuelRun"+(p.user&&p.user.email?" — "+p.user.email:"");
            var body=[
              "Bonjour,",
              "",
              "[Décris ici ta question ou ton bug — plus tu donnes de détails, plus on peut t'aider rapidement]",
              "",
              "---",
              "Compte : "+(p.user?p.user.email||p.user.uid:"non connecté"),
              "Formule : "+((p.profile&&p.profile.plan)||"gratuit"),
              "App : FuelRun PWA",
              "User-Agent : "+navigator.userAgent,
            ].join("\n");
            var href="mailto:contact@fuelrun.fr?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
            return(
              <a href={href} style={{display:"block",textDecoration:"none",width:"100%",padding:"14px",borderRadius:12,background:OR,color:"#fff",fontSize:14,fontWeight:700,textAlign:"center",fontFamily:"inherit",marginBottom:10}}>Ouvrir ma messagerie</a>
            );
          })()}
          <button onClick={function(){setShowSupportModal(false);}} style={{width:"100%",padding:"12px",borderRadius:12,background:"none",border:"1px solid "+BORD,color:SUB,fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Fermer</button>
        </div>
      </div>
    )}
    {showCancelModal&&(
      <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:300,display:"flex",alignItems:"center",justifyContent:"center",padding:24}} onClick={function(e){if(e.target===e.currentTarget)setShowCancelModal(false);}}>
        <div style={{background:SURF,borderRadius:20,padding:"28px 24px",width:"100%",maxWidth:380}}>
          <div style={{fontSize:24,textAlign:"center",marginBottom:12}}>⚠️</div>
          <div style={{fontSize:18,fontWeight:700,color:TXT,textAlign:"center",marginBottom:8}}>Résilier l'abonnement ?</div>
          <div style={{fontSize:13,color:SUB,textAlign:"center",lineHeight:1.6,marginBottom:24}}>Tu perdras immédiatement l'accès aux fonctionnalités payantes et repasseras sur la formule Gratuit.</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <button onClick={cancelSubscription} disabled={cancelLoading} style={{width:"100%",padding:"14px",borderRadius:12,background:RE,border:"none",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>{cancelLoading?"Résiliation…":"Confirmer la résiliation"}</button>
            <button onClick={function(){setShowCancelModal(false);}} style={{width:"100%",padding:"14px",borderRadius:12,background:"none",border:"1px solid "+BORD,color:SUB,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Annuler</button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
