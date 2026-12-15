import { useState, useEffect, lazy, Suspense } from "react";
function escHtml(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function stripMd(t){return escHtml((t||"").replace(/\*+/g,"").replace(/_([^_\n]*)_/g,"$1").replace(/  +/g," ").trim());}
// Capture synchronously at module load — before any effect or replaceState can clear the URL
var _checkoutPlan=(function(){try{var p=new URLSearchParams(window.location.search);if(p.get("checkout")==="success")return p.get("plan")||"essential";}catch(e){}return null;})();
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { auth, db, analytics, signOut, onAuthStateChanged, getRedirectResult, sendEmailVerification, logEvent, doc, setDoc, getDoc, deleteDoc, deleteUser } from "./firebase.js";
import { BG, SURF, BORD, OR, GR, RE, STRAVA_ENABLED } from "./data/constants.js";
import { ls, lsSet } from "./utils/storage.js";
import { getWeeklyContractKey, sessionXP, generateWeeklyChallenge, challengeProgress } from "./utils/gamification.js";
import { planLevel } from "./utils/nutrition.js";
import { stravaDisconnect, fetchStravaRunsServer, stravaRunsToEntries } from "./utils/strava.js";
import { RunnerHero } from "./components/RunnerHero.jsx";
import { CheckinModal } from "./components/CheckinModal.jsx";
import { InstallPrompt } from "./components/InstallPrompt.jsx";
import { OnboardingGuide } from "./components/OnboardingGuide.jsx";
import { HeroScreen } from "./components/HeroScreen.jsx";
// Eager (route /home + onboarding + 1er lancement : chargés d'emblée)
import { AuthScreen } from "./screens/AuthScreen.jsx";
import { HomeScreen } from "./screens/HomeScreen.jsx";
import { Onboarding } from "./screens/Onboarding.jsx";
import { FirstRunScreen } from "./screens/FirstRunScreen.jsx";
// Lazy (routes secondaires : chargées à la navigation)
var PricingScreen  = lazy(function(){return import("./screens/PricingScreen.jsx").then(function(m){return{default:m.PricingScreen};});});
var TrainingScreen = lazy(function(){return import("./screens/TrainingScreen.jsx").then(function(m){return{default:m.TrainingScreen};});});
var CoursesScreen  = lazy(function(){return import("./screens/CoursesScreen.jsx").then(function(m){return{default:m.CoursesScreen};});});
var JournalScreen  = lazy(function(){return import("./screens/JournalScreen.jsx").then(function(m){return{default:m.JournalScreen};});});
var SuiviScreen    = lazy(function(){return import("./screens/SuiviScreen.jsx").then(function(m){return{default:m.SuiviScreen};});});
var CoachScreen    = lazy(function(){return import("./screens/CoachScreen.jsx").then(function(m){return{default:m.CoachScreen};});});
var ProfileScreen  = lazy(function(){return import("./screens/ProfileScreen.jsx").then(function(m){return{default:m.ProfileScreen};});});
var PrivacyScreen  = lazy(function(){return import("./screens/PrivacyScreen.jsx").then(function(m){return{default:m.PrivacyScreen};});});
var BlogScreen     = lazy(function(){return import("./screens/BlogScreen.jsx").then(function(m){return{default:m.BlogScreen};});});
var BlogPostScreen = lazy(function(){return import("./screens/BlogPostScreen.jsx").then(function(m){return{default:m.BlogPostScreen};});});
var LandingScreen  = lazy(function(){return import("./screens/LandingScreen.jsx").then(function(m){return{default:m.LandingScreen};});});
var LeaderboardScreen = lazy(function(){return import("./screens/LeaderboardScreen.jsx").then(function(m){return{default:m.LeaderboardScreen};});});

import { SkeletonScreen } from "./components/Skeleton.jsx";
import { celebrate, haptic } from "./utils/anim.js";
function ScreenLoader(){ return <SkeletonScreen/>; }

var NAV=[
  {path:"/home",     label:"Accueil", icon:function(c){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 11L12 3l9 8v9a1 1 0 01-1 1h-5v-5h-6v5H4a1 1 0 01-1-1v-9z" stroke={c} strokeWidth="1.8" strokeLinejoin="round"/></svg>;}},
  {path:"/coach",    label:"Coach",   icon:function(c){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M20 2H4a1 1 0 00-1 1v12a1 1 0 001 1h3l3 4 3-4h7a1 1 0 001-1V3a1 1 0 00-1-1z" stroke={c} strokeWidth="1.8" strokeLinejoin="round"/><circle cx="9" cy="9" r="1" fill={c}/><circle cx="12" cy="9" r="1" fill={c}/><circle cx="15" cy="9" r="1" fill={c}/></svg>;}},
  {path:"/courses",  label:"Courses", icon:function(c){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 2C8.7 2 6 4.7 6 8c0 5.3 6 13 6 13s6-7.7 6-13c0-3.3-2.7-6-6-6z" stroke={c} strokeWidth="1.8"/><circle cx="12" cy="8" r="2" stroke={c} strokeWidth="1.8"/></svg>;}},
  {path:"/training", label:"Plan",    icon:function(c){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke={c} strokeWidth="1.8"/><path d="M3 9h18M8 2v4M16 2v4" stroke={c} strokeWidth="1.8" strokeLinecap="round"/></svg>;}},
  {path:"/suivi",    label:"Suivi",   icon:function(c){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;}},
];

// Bulle flottante (bottom-right, au-dessus du bottom nav) qui rappelle de vérifier
// l'e-mail. Tap = développe le menu d'actions ; dismiss = stocké en session.
function VerifyEmailBubble({user,onChange}){
  var dismissedKey="fr_verify_dismissed_"+user.uid;
  var [dismissed,setDismissed]=useState(sessionStorage.getItem(dismissedKey)==="1");
  var [open,setOpen]=useState(false);
  var [status,setStatus]=useState("");
  if(dismissed)return null;
  function resend(){
    setStatus("sending");
    // Pas d'actionCodeSettings : utilise la page Firebase par défaut (toujours fonctionnelle,
    // pas besoin de whitelist de domaine dans la console). L'utilisateur reviendra à l'app manuellement.
    sendEmailVerification(user).then(function(){
      setStatus("sent");
      setTimeout(function(){setStatus("");},6000);
    }).catch(function(e){
      console.error("sendEmailVerification failed:",e.code,e.message);
      setStatus(e.code==="auth/too-many-requests"?"throttle":(e.code||"error"));
      setTimeout(function(){setStatus("");},6000);
    });
  }
  function check(){
    setStatus("checking");
    user.reload().then(function(){
      setStatus("");
      if(user.emailVerified){setDismissed(true);onChange&&onChange();}
    }).catch(function(){setStatus("");});
  }
  function dismiss(){
    sessionStorage.setItem(dismissedKey,"1");
    setDismissed(true);
  }
  var msg=status==="sending"?"Envoi…":status==="sent"?"✓ E-mail renvoyé":status==="throttle"?"Trop d'envois":status==="error"?"Erreur, réessaie":status==="checking"?"Vérification…":null;
  // Position : bottom = nav (80px) + safe-area + margin
  var bottomPos="calc(92px + env(safe-area-inset-bottom, 0px))";
  if(!open){
    return(
      <button onClick={function(){setOpen(true);}} aria-label="Vérifier l'e-mail" style={{position:"fixed",bottom:bottomPos,right:16,zIndex:120,width:48,height:48,borderRadius:"50%",background:OR,border:"none",color:"#fff",fontSize:22,cursor:"pointer",boxShadow:"0 4px 16px rgba(255,90,31,.45)",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center"}}>
        📧
        <span style={{position:"absolute",top:2,right:2,width:10,height:10,borderRadius:"50%",background:RE,border:"2px solid #0a0a0a"}}/>
      </button>
    );
  }
  return(
    <div style={{position:"fixed",bottom:bottomPos,right:16,left:16,maxWidth:360,marginLeft:"auto",zIndex:120,background:"#1a1a1a",border:"1px solid "+OR+"55",borderRadius:14,padding:"12px 14px",boxShadow:"0 8px 28px rgba(0,0,0,.6)"}}>
      <div style={{display:"flex",alignItems:"flex-start",gap:10,marginBottom:10}}>
        <span style={{fontSize:20,flexShrink:0,marginTop:1}}>📧</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:700,color:"#f0f0f0",marginBottom:2}}>Vérifie ton e-mail</div>
          {msg?<div style={{fontSize:11,color:OR,fontWeight:600}}>{msg}</div>:<div style={{fontSize:11,color:"#a0a0a0",lineHeight:1.4}}>Sécurise ton compte et la récupération du mot de passe.</div>}
        </div>
        <button onClick={function(){setOpen(false);}} aria-label="Réduire" style={{background:"transparent",border:"none",color:"#a0a0a0",fontSize:18,cursor:"pointer",lineHeight:1,padding:"0 2px"}}>×</button>
      </div>
      <div style={{display:"flex",gap:8}}>
        <button onClick={check} style={{flex:1,background:OR,border:"none",color:"#fff",padding:"8px",borderRadius:8,fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>J'ai vérifié</button>
        <button onClick={resend} style={{flex:1,background:"transparent",border:"1px solid "+OR+"60",color:OR,padding:"8px",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Renvoyer</button>
      </div>
      <button onClick={dismiss} style={{width:"100%",marginTop:8,background:"none",border:"none",color:"#686868",fontSize:11,cursor:"pointer",fontFamily:"inherit",padding:"4px"}}>Plus tard</button>
    </div>
  );
}


function Splash(){
  // Returning user = si fr_returning OU n'importe quelle clé fr_* (signe que l'utilisateur
  // a déjà utilisé l'app sur ce device, même après ITP partiel ou cache différent).
  var [step,setStep]=useState(function(){
    if(ls("fr_returning",false))return 2;
    try{
      for(var i=0;i<localStorage.length;i++){
        var k=localStorage.key(i);
        if(k&&k.indexOf("fr_")===0)return 2;
      }
    }catch(e){}
    return 0;
  });
  if(step===0)return <HeroScreen onCommencer={function(){setStep(1);}} onLogin={function(){setStep(2);}}/>;
  if(step===1)return <Suspense fallback={<ScreenLoader/>}><PricingScreen onStart={function(){setStep(2);}}/></Suspense>;
  return <AuthScreen/>;
}

export default function App(){
  var navigate=useNavigate();
  var location=useLocation();
  var [authState,setAuthState]=useState("loading");
  var [user,setUser]=useState(null);
  var [, setAuthTick]=useState(0); // force re-render après user.reload()
  var [profile,setProfileRaw]=useState(null);
  var [races,setRacesRaw]=useState([]);
  var [activeRaceId,setActiveRaceIdRaw]=useState(null);
  var [stats,setStatsRaw]=useState({sessions:0,km:0,streak:0});
  var today=new Date().toISOString().slice(0,10);
  var [wellbeing,setWellbeingRaw]=useState(null);
  var [showCheckin,setShowCheckin]=useState(false);
  var [entries,setEntriesRaw]=useState(function(){return ls("fr_entries",{});});
  var [showGuide,setShowGuide]=useState(false);
  var [showPricing,setShowPricing]=useState(false);
  var [journalPreselect,setJournalPreselect]=useState(null);
  var [toast,setToast]=useState(null);
  var [planAdaptModal,setPlanAdaptModal]=useState(null); // {oldKm, newKm, weeks}
  var [autoFeedback,setAutoFeedback]=useState(null); // {text, label, ts}
  var [weeklyRecap,setWeeklyRecap]=useState(function(){var wk=getWeeklyContractKey();return ls("fr_recap_week",null)===wk?ls("fr_recap_text",null):null;});
  var [dailyTip,setDailyTip]=useState(function(){return ls("fr_tip_date",null)===new Date().toISOString().slice(0,10)?ls("fr_tip_text",null):null;});
  var [gamification,setGamRaw]=useState({xp:0,badges:[],contract:null,contractsKept:0,bossKills:0,freezes:2,freezesEarned:0});
  var [xpPopup,setXpPopup]=useState(null);
  // Plan détecté depuis l'URL Stripe au tout premier rendu (synchrone, avant les effets)
  var [checkoutPlan,setCheckoutPlan]=useState(function(){try{var _p=new URLSearchParams(window.location.search);if(_p.get("checkout")==="success")return _p.get("plan")||"essential";}catch(e){}return null;});
  // race dérivée de races + activeRaceId
  var race=races.find(function(r){return r.id===activeRaceId;})||races[0]||null;

  function showToast(msg,type){setToast({msg:msg,type:type||"ok"});setTimeout(function(){setToast(null);},3500);}

  function saveRaces(arr,aid){
    setRacesRaw(arr);
    setActiveRaceIdRaw(aid);
    if(user)fsSave(user.uid,{races:arr,activeRaceId:aid});
  }
  function addRace(r){
    var already=races.some(function(x){return x.id===r.id;});
    if(already){setActiveRaceIdRaw(r.id);if(user)fsSave(user.uid,{activeRaceId:r.id});return;}
    // Nouvelle course en TÊTE de liste (plus visible) + définie comme active
    var next=[r].concat(races);
    saveRaces(next,r.id);
  }
  function removeRace(id){
    var next=races.filter(function(r){return r.id!==id;});
    var aid=activeRaceId===id?(next.length>0?next[0].id:null):activeRaceId;
    saveRaces(next,aid);
  }
  function setActiveRace(id){
    setActiveRaceIdRaw(id);
    if(user)fsSave(user.uid,{activeRaceId:id});
  }

  // ── Strava state (stored inside profile.strava) ──
  var stravaProfile=profile?profile.strava||null:null;

  // Post-connect Strava : déclenché par ?strava=connected dans l'URL après le callback serveur.
  // Le serveur a déjà fait l'échange code/token et stocké les tokens. On recharge le profil
  // depuis Firestore (qui a maintenant strava au top-level) puis on sync les activités.
  async function handleStravaPostConnect(){
    if(!STRAVA_ENABLED)return;
    try{
      // Recharge le profil depuis Firestore pour récupérer les infos athlète server-side
      var fs=await fsGet(user.uid);
      var stravaTop=fs&&fs.strava;
      if(stravaTop){
        var sp={
          athleteId:stravaTop.athleteId||null,
          athleteName:stravaTop.athleteName||null,
          athleteAvatar:stravaTop.athleteAvatar||null,
          connected:true,
        };
        var newProfile=Object.assign({},profile,{strava:sp});
        setProfile(newProfile);
      }
      showToast("Strava connecté ✓ — synchronisation en cours…","ok");
      var serverData=await fetchStravaRunsServer(user);
      var newEntries=stravaRunsToEntries(serverData.runs||[]);
      // Self-healing : retire les anciennes entries Strava (cas leak) avant import
      setEntries(function(prev){
        var manualOnly={};
        Object.keys(prev||{}).forEach(function(k){if(!prev[k].stravaId)manualOnly[k]=prev[k];});
        return Object.assign({},manualOnly,newEntries);
      });
      adaptKmWeek(Object.assign({},newEntries,entries));
      showToast((serverData.runs||[]).length+" sorties Strava importées ✓","ok");
      logEvent(analytics,"strava_connected",{runs:(serverData.runs||[]).length});
    }catch(e){
      showToast("Erreur Strava : "+e.message,"err");
    }
  }

  async function syncStrava(){
    if(!STRAVA_ENABLED||!stravaProfile)return;
    try{
      showToast("Synchronisation Strava…","ok");
      var serverData=await fetchStravaRunsServer(user);
      var newEntries=stravaRunsToEntries(serverData.runs||[]);
      // Self-healing : remplace TOUTES les entries Strava existantes par les nouvelles
      setEntries(function(prev){
        var manualOnly={};
        Object.keys(prev||{}).forEach(function(k){if(!prev[k].stravaId)manualOnly[k]=prev[k];});
        return Object.assign({},manualOnly,newEntries);
      });
      adaptKmWeek(Object.assign({},newEntries,entries));
      showToast((serverData.runs||[]).length+" sorties synchronisées ✓","ok");
    }catch(e){
      showToast("Erreur sync Strava : "+e.message,"err");
    }
  }

  async function disconnectStrava(){
    try{await stravaDisconnect(user);}catch(e){}
    var newProfile=Object.assign({},profile);
    delete newProfile.strava;
    setProfile(newProfile);
    showToast("Strava déconnecté","ok");
  }


  // Nettoyage URL Stripe au montage
  useEffect(function(){
    var co=new URLSearchParams(window.location.search).get("checkout");
    if(co==="success"||co==="cancel"){
      window.history.replaceState(null,"",window.location.pathname);
    }
    if(co==="success"){
      lsSet("fr_plan_sync_ts",0); // reset cooldown pour que l'auto-sync s'exécute
      if(_checkoutPlan)logEvent(analytics,"purchase",{plan:_checkoutPlan});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  // Retour de la connexion Strava (server-side callback) — détecte ?strava=connected dans l'URL
  useEffect(function(){
    var params=new URLSearchParams(location.search);
    var stravaParam=params.get("strava");
    if(!stravaParam||!user||!profile)return;
    navigate(location.pathname,{replace:true});
    if(stravaParam==="connected"){
      handleStravaPostConnect();
    } else {
      var msgs={
        access_denied:"Connexion Strava annulée",
        missing_params:"Erreur Strava : redirection incomplète",
        invalid_state:"Erreur Strava : session expirée, réessaie",
        config_error:"Erreur Strava : configuration serveur",
        exchange_failed:"Erreur Strava : échange du code échoué",
        admin_error:"Erreur Strava : service indisponible",
      };
      showToast(msgs[stravaParam]||"Erreur Strava : "+stravaParam,"err");
    }
  },[location.search,user,profile]);

  // Retour du portail Stripe — synchroniser le plan actif
  useEffect(function(){
    var params=new URLSearchParams(location.search);
    if(params.get("portal")!=="done")return;
    if(!user||!profile)return;
    navigate(location.pathname,{replace:true});
    user.getIdToken().then(function(token){
      return fetch("/api/create-checkout-session",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
        body:JSON.stringify({syncplan:true,uid:user.uid})
      });
    }).then(function(r){return r.json();}).then(function(data){
      if(data.plan&&data.plan!==profile.plan){
        setProfile(Object.assign({},profile,{plan:data.plan}));
        showToast("Formule mise à jour : "+data.plan+" ✓","ok");
      }
    }).catch(function(){});
  },[location.search,user,profile]);

  // Sync automatique du plan Stripe — attend que le profil soit chargé
  useEffect(function(){
    if(!user||!profile||location.pathname!=="/profile")return;
    var last=ls("fr_plan_sync_ts",0);
    if(Date.now()-last<120000)return; // cooldown 2 min
    lsSet("fr_plan_sync_ts",Date.now());
    user.getIdToken().then(function(token){
      return fetch("/api/create-checkout-session",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
        body:JSON.stringify({syncplan:true,uid:user.uid})
      });
    }).then(function(r){return r.json();}).then(function(data){
      if(!data.plan)return;
      var lvl={gratuit:0,essential:1,pro:2};
      setProfileRaw(function(prev){
        if(!prev||prev.plan===data.plan)return prev;
        // Ne jamais rétrograder depuis l'auto-sync (les downgrades passent par le webhook/portail)
        if((lvl[data.plan]||0)<=(lvl[prev.plan]||0))return prev;
        var updated=Object.assign({},prev,{plan:data.plan});
        fsSave(user.uid,{profile:updated});
        showToast("Formule "+data.plan+" activée ✓","ok");
        return updated;
      });
    }).catch(function(){});
  },[location.pathname,user,profile]);

  // Applique le plan dès que le profil est chargé après un paiement + redirige vers profil
  useEffect(function(){
    if(!profile||!checkoutPlan)return;
    var plan=checkoutPlan;
    setCheckoutPlan(null);
    if(profile.plan!==plan)setProfile(Object.assign({},profile,{plan:plan}));
    showToast("Formule "+plan+" activée — 14 jours offerts ✓","ok");
    navigate("/profile",{replace:true});
  },[profile,checkoutPlan]);

  function setEntries(fn){setEntriesRaw(function(prev){var next=typeof fn==="function"?fn(prev):fn;lsSet("fr_entries",next);if(user)fsSave(user.uid,{entries:next});return next;});}

  function fsGet(uid){
    return getDoc(doc(db,"users",uid)).then(function(snap){return snap.exists()?snap.data():null;});
  }
  function fsSave(uid,data){
    return setDoc(doc(db,"users",uid),data,{merge:true}).catch(function(){
      showToast("Erreur de sauvegarde — vérifie ta connexion","err");
    });
  }

  useEffect(function(){
    getRedirectResult(auth).then(function(r){
      if(!r)return;
      // Détecte le provider (google/apple) depuis providerId
      var providerId=r.providerId||"";
      var method=providerId.indexOf("google")>=0?"google":providerId.indexOf("apple")>=0?"apple":"oauth";
      logEvent(analytics,r.user.metadata.creationTime===r.user.metadata.lastSignInTime?"sign_up":"login",{method:method});
    }).catch(function(e){
      // Ignore les erreurs "annulé par l'utilisateur"
      if(e.code==="auth/cancelled-popup-request"||e.code==="auth/popup-closed-by-user"||e.code==="auth/user-cancelled")return;
      showToast("Erreur connexion : "+(e.code||e.message),"err");
    });
  },[]);

  useEffect(function(){
    var unsub=onAuthStateChanged(auth,function(u){
      if(!u){
        // Reset COMPLET des états user-scoped pour éviter toute fuite vers l'écran de login
        setUser(null);setProfileRaw(null);setRacesRaw([]);setActiveRaceIdRaw(null);
        setStatsRaw({sessions:0,km:0,streak:0});setWellbeingRaw(null);
        setGamRaw({xp:0,badges:[],contract:null,contractsKept:0,bossKills:0,freezes:2,freezesEarned:0});
        setEntriesRaw({});setDailyTip(null);setWeeklyRecap(null);setAutoFeedback(null);
        setAuthState("unauth");return;
      }
      // Isolation des caches localStorage par utilisateur :
      // si l'UID a changé (autre compte sur ce device, ou re-login après reset),
      // on vide les caches user-spécifiques + on reset les states React initialisés
      // depuis localStorage (sinon user B voit le tip/recap/entries de user A).
      var lastUid=ls("fr_uid",null);
      if(lastUid&&lastUid!==u.uid){
        // Clés fixes user-spécifiques
        ["fr_entries","fr_tip_text","fr_tip_date","fr_tip_race","fr_recap_text","fr_recap_week","fr_recap_race"].forEach(function(k){localStorage.removeItem(k);});
        // Clés à préfixe (anciens comptes ou clés non-scopées)
        Object.keys(localStorage).filter(function(k){return k.indexOf("fr_done_")===0||k.indexOf("fr_coach_count_")===0;}).forEach(function(k){localStorage.removeItem(k);});
        setEntriesRaw({});setDailyTip(null);setWeeklyRecap(null);
      }
      lsSet("fr_uid",u.uid);
      lsSet("fr_returning",true);
      setUser(u);
      // Retry fsGet une fois en cas d'échec transitoire (race condition auth token / network).
      // Sans ça, un glitch réseau renverrait l'utilisateur sur l'onboarding même s'il a déjà un profil.
      function tryLoad(retried){
        return fsGet(u.uid).then(function(data){
          if(!retried&&(!data||!data.profile)){
            // 1ère tentative sans profil : on retry après 800ms (token Firestore peut prendre un instant)
            return new Promise(function(res){setTimeout(function(){tryLoad(true).then(res);},800);});
          }
          return data;
        });
      }
      tryLoad(false).then(function(data){
        if(data&&data.profile){
          var prof=data.profile;
          // Applique le plan Stripe — utilise la variable module capturée avant tout replaceState
          if(_checkoutPlan){
            var _plan=_checkoutPlan;
            _checkoutPlan=null;
            if(prof.plan!==_plan){
              prof=Object.assign({},prof,{plan:_plan});
              setDoc(doc(db,"users",u.uid),{profile:prof},{merge:true}).catch(function(){});
            }
          }
          setProfileRaw(prof);
          // TOUS les états user-scoped sont REMPLACÉS par Firestore (jamais mergés avec l'état précédent),
          // sinon les données d'un user pourraient persister chez un autre via la mémoire React ou localStorage.
          // Migration : ancien champ race unique → tableau races
          if(data.races&&data.races.length>=0){
            setRacesRaw(data.races||[]);
            setActiveRaceIdRaw(data.activeRaceId||(data.races&&data.races[0]&&data.races[0].id)||null);
          } else if(data.race){
            setRacesRaw([data.race]);
            setActiveRaceIdRaw(data.race.id||null);
          } else {
            setRacesRaw([]);
            setActiveRaceIdRaw(null);
          }
          setStatsRaw(data.stats||{sessions:0,km:0,streak:0});
          var wb=data.wellbeing;
          setWellbeingRaw(wb&&wb.date===today?wb.data:null);
          // Migration : les anciens états Firestore n'ont pas freezes/freezesEarned.
          // On les initialise à 2 / 0 et on persiste pour ne pas refaire la migration au prochain login.
          var loadedGam=data.gamification||{xp:0,badges:[],contract:null,contractsKept:0,bossKills:0};
          var needsMigration=(loadedGam.freezes==null||loadedGam.freezesEarned==null);
          if(loadedGam.freezes==null)loadedGam.freezes=2;
          if(loadedGam.freezesEarned==null)loadedGam.freezesEarned=0;
          setGamRaw(loadedGam);
          if(needsMigration&&u&&u.uid)fsSave(u.uid,{gamification:loadedGam});
          setEntriesRaw(data.entries||{});
          lsSet("fr_entries",data.entries||{});
          setAuthState("app");
          // Si on était sur "/" ou sur une route inconnue (post-login), aller à /home explicitement.
          // Empêche l'écran HeroScreen ("De débutant à finisher") de réapparaître après connexion.
          var validRoutes=["/home","/coach","/courses","/training","/suivi","/journal","/profile","/privacy","/blog","/classement"];
          var curPath=window.location.pathname;
          if(!validRoutes.some(function(r){return curPath===r||curPath.indexOf(r+"/")===0;})){
            navigate("/home",{replace:true});
          }
        } else {
          // Log si on bascule onboarding pour un user existant — utile pour debug
          if(window.Sentry)window.Sentry.captureMessage("Onboarding shown but data: "+(data?JSON.stringify(Object.keys(data)):"null"),"warning");
          setAuthState("onboarding");
        }
      }).catch(function(e){
        if(window.Sentry)window.Sentry.captureException(e);
        // En cas d'erreur Firestore : NE PAS forcer l'onboarding pour ne pas perdre l'utilisateur.
        // On reste sur l'écran de chargement, l'utilisateur peut retenter ou reload.
        showToast("Erreur de chargement, réessaie dans un instant","err");
      });
    });
    return unsub;
  },[]);

  function setProfile(v){setProfileRaw(v);if(user)fsSave(user.uid,{profile:v});}
  function setStats(fn){setStatsRaw(function(prev){var next=typeof fn==="function"?fn(prev):fn;if(user)fsSave(user.uid,{stats:next});return next;});}
  function setWellbeing(wb){setWellbeingRaw(wb);if(user)fsSave(user.uid,{wellbeing:wb?{date:today,data:wb}:null});}
  function setGamification(fn){setGamRaw(function(prev){var next=typeof fn==="function"?fn(prev):fn;if(user)fsSave(user.uid,{gamification:next});return next;});}

  function addXP(amount,label){
    setGamification(function(g){return Object.assign({},g,{xp:(g.xp||0)+amount});});
    setXpPopup({amount:amount,label:label||"",ts:Date.now()});
    setTimeout(function(){setXpPopup(null);},2000);
  }

  // Moyenne glissante des km/semaine sur les 8 dernières semaines complètes
  function rollingKmWeek(allEntries){
    var today=new Date();today.setHours(0,0,0,0);
    var dow=today.getDay()===0?6:today.getDay()-1;
    var thisWeekStart=new Date(today);thisWeekStart.setDate(thisWeekStart.getDate()-dow);
    var weekKms=[];
    for(var i=1;i<=8;i++){
      var wStart=new Date(thisWeekStart);wStart.setDate(wStart.getDate()-i*7);
      var wEnd=new Date(wStart);wEnd.setDate(wEnd.getDate()+6);
      var wkm=0;
      Object.entries(allEntries||{}).forEach(function(pair){var d=new Date(pair[0]);if(pair[1].done&&d>=wStart&&d<=wEnd)wkm+=parseFloat(pair[1].km)||0;});
      if(wkm>0)weekKms.push(wkm);
    }
    if(weekKms.length<3)return null;
    return {km:Math.round(weekKms.reduce(function(s,w){return s+w;},0)/weekKms.length),weeks:weekKms.length};
  }

  function adaptKmWeek(allEntries){
    var result=rollingKmWeek(allEntries);
    if(!result)return;
    var adapted=result.km;
    var current=parseFloat((profile&&profile.kmWeek)||25);
    if(Math.abs(adapted-current)/current>0.15){
      setProfile(Object.assign({},profile,{kmWeek:adapted}));
    }
  }

  function addSession(km,session,entry){
    var xp=session?sessionXP(session):50;
    setStats(function(s){
      var yesterday=new Date(new Date().setHours(0,0,0,0));
      yesterday.setDate(yesterday.getDate()-1);
      var yestKey=yesterday.toDateString();
      var hadYesterday=!!(entries&&entries[yestKey]&&entries[yestKey].done);
      var newStreak=hadYesterday?s.streak+1:1;
      // Auto-earn freeze tous les 7 jours de streak (cap à 3 stockés)
      var milestone=Math.floor(newStreak/7);
      setGamification(function(g){
        var alreadyEarned=g.freezesEarned||0;
        if(milestone>alreadyEarned){
          var delta=milestone-alreadyEarned;
          var newFreezes=Math.min(3,(g.freezes||0)+delta);
          showToast("❄️ Freeze gagné ! Tu peux sauver "+newFreezes+" jour"+(newFreezes>1?"s":"")+" manqué"+(newFreezes>1?"s":""),"ok");
          return Object.assign({},g,{freezes:newFreezes,freezesEarned:milestone});
        }
        return g;
      });
      return{sessions:s.sessions+1,km:s.km+(parseFloat(km)||0),streak:newStreak};
    });
    addXP(xp,"Séance validée");
    showToast("Séance enregistrée ✓ +"+xp+" pts","ok");
    haptic(15);
    celebrate({count:28});
    logEvent(analytics,"session_logged",{km:km});
    // Vérifier si le challenge de la semaine est accompli
    var wk=getWeeklyContractKey();
    var chal=generateWeeklyChallenge(profile,wk);
    var fakeEntries=Object.assign({},entries,{[new Date().toDateString()]:{done:true,km:km}});
    if(!gamification.challengeCredited){
      var prog=challengeProgress(fakeEntries,wk,chal);
      if(prog>=chal.target){
        setGamification(function(g){return Object.assign({},g,{contractsKept:(g.contractsKept||0)+1,challengeCredited:true});});
        addXP(chal.xp,"Défi relevé !");
        showToast("🏆 Défi de la semaine relevé ! +"+chal.xp+" pts","ok");
      }
    }
    // Adapter le plan si la moyenne glissante diverge du profil
    adaptKmWeek(fakeEntries);
    // Analyse IA automatique post-séance (Pro uniquement)
    if(user&&session&&entry&&parseFloat(km)>0&&planLevel(profile)>=2){
      var diff=parseFloat(km)-(parseFloat(session.km)||0);
      var diffStr=diff>0.5?"+"+diff.toFixed(1)+"km vs prévu":diff<-0.5?diff.toFixed(1)+"km vs prévu":"dans les clous";
      var prompt="Séance '"+session.label+"' · Prévu: "+(session.km||"?")+"km"+(session.pace?" à "+session.pace+"/km":"")+". Réalisé: "+parseFloat(km).toFixed(1)+"km"+(entry.min?" en "+entry.min+"min":"")+" · Effort ressenti "+entry.rpe+"/10 · "+diffStr+". Donne un feedback court.";
      var sys="Tu es coach FuelRun. Feedback sincère, direct, motivant en 2-3 phrases max basé sur les données. Pas de généralités.";
      user.getIdToken().then(function(token){
        return fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({system:sys,messages:[{role:"user",content:prompt}]})});
      }).then(function(r){return r.json();}).then(function(data){
        var text=((data.choices||[])[0]||{}).message&&data.choices[0].message.content||null;
        if(text)setAutoFeedback({text:stripMd(text),label:session.label,ts:Date.now()});
      }).catch(function(){});
    }
  }

  // Récap hebdomadaire automatique (Essentiel+)
  useEffect(function(){
    if(!user||!profile||planLevel(profile)<1)return;
    var wk=getWeeklyContractKey();
    var raceId=race?race.id:"_none";
    // Invalide si semaine différente OU course différente
    if(ls("fr_recap_week",null)===wk&&ls("fr_recap_race",null)===raceId)return;
    var td=new Date();td.setHours(0,0,0,0);
    var dow=td.getDay()===0?6:td.getDay()-1;
    var wkS=new Date(td);wkS.setDate(wkS.getDate()-dow);
    var lwS=new Date(wkS);lwS.setDate(lwS.getDate()-7);
    var lwE=new Date(wkS);lwE.setDate(lwE.getDate()-1);
    var wKm=0,wSess=0,wRpes=[];
    Object.entries(entries||{}).forEach(function(pair){var d=new Date(pair[0]),e=pair[1];if(e.done&&d>=lwS&&d<=lwE){wKm+=parseFloat(e.km)||0;wSess++;if(e.rpe)wRpes.push(parseInt(e.rpe)||5);}});
    lsSet("fr_recap_week",wk);
    lsSet("fr_recap_race",raceId);
    if(wSess===0)return;
    var avgRpe=wRpes.length?Math.round(wRpes.reduce(function(s,v){return s+v;},0)/wRpes.length*10)/10:null;
    var raceCtx=race?" Prépare "+race.name+" "+race.dist+"km.":"";
    var prompt=profile.name+", bilan semaine passée : "+wSess+" séance(s), "+Math.round(wKm)+"km (objectif "+profile.kmWeek+"km/sem)"+(avgRpe?", effort ressenti moyen "+avgRpe+"/10":"")+raceCtx+". Bilan + conseils semaine.";
    var sys="Coach FuelRun. Récap hebdo : 1 bilan concis, 1 point fort ou à corriger, 1 objectif pour cette semaine. 3 phrases max, direct et motivant.";
    user.getIdToken().then(function(tok){return fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+tok},body:JSON.stringify({system:sys,messages:[{role:"user",content:prompt}]})}).then(function(r){return r.json();}).then(function(data){var text=((data.choices||[])[0]||{}).message&&data.choices[0].message.content||null;if(text){var clean=stripMd(text);lsSet("fr_recap_text",clean);setWeeklyRecap(clean);}}).catch(function(){});}).catch(function(){});
  },[user,profile,race]);

  // Conseil du jour automatique (Essentiel+)
  useEffect(function(){
    if(!user||!profile||planLevel(profile)<1)return;
    var td=new Date().toISOString().slice(0,10);
    var raceId=race?race.id:"_none";
    // Invalide si jour différent OU course différente (sinon le tip mentionnait l'ancienne course)
    if(ls("fr_tip_date",null)===td&&ls("fr_tip_race",null)===raceId)return;
    lsSet("fr_tip_date",td);
    lsSet("fr_tip_race",raceId);
    var raceCtx=race?", prépare "+race.name+" ("+race.dist+"km)":"";
    var prompt="Coureur "+profile.name+", niveau "+profile.level+", base "+profile.kmWeek+"km/sem"+raceCtx+". Conseil du jour.";
    var sys="Coach FuelRun. UN conseil pratique du jour en 1-2 phrases. Varie : nutrition, récupération, échauffement, mental, hydratation, technique. Concret, actionnable aujourd'hui.";
    user.getIdToken().then(function(tok){return fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+tok},body:JSON.stringify({system:sys,messages:[{role:"user",content:prompt}]})}).then(function(r){return r.json();}).then(function(data){var text=((data.choices||[])[0]||{}).message&&data.choices[0].message.content||null;if(text){var clean=stripMd(text);lsSet("fr_tip_text",clean);setDailyTip(clean);}}).catch(function(){});}).catch(function(){});
  },[user,profile,race]);

  function onBossKill(){
    setGamification(function(g){return Object.assign({},g,{bossKills:(g.bossKills||0)+1});});
    addXP(25,"Session boss !");
  }

  var VAPID_PUBLIC_KEY="BDnhMkrmir_7UMOVXnPOeMYv_e4h5lrvKLmb-I9VJyMUZPZDm7x9g1fqhFNZj7-csn6jAV6LuzCfJwRSpdLtO7k";
  var [pushEnabled,setPushEnabled]=useState(ls("fr_push_enabled",false));

  function urlBase64ToUint8Array(b64){
    var padding="=".repeat((4-b64.length%4)%4);
    var base64=(b64+padding).replace(/-/g,"+").replace(/_/g,"/");
    var raw=window.atob(base64);
    var arr=new Uint8Array(raw.length);
    for(var i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i);
    return arr;
  }

  async function enablePush(){
    if(!("serviceWorker" in navigator)||!("PushManager" in window)){showToast("Notifications non supportées sur ce navigateur","err");return;}
    try{
      var perm=await Notification.requestPermission();
      if(perm!=="granted"){showToast("Autorise les notifications dans les paramètres","err");return;}
      var reg=await navigator.serviceWorker.ready;
      var sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(VAPID_PUBLIC_KEY)});
      await setDoc(doc(db,"push_subscriptions",user.uid),{uid:user.uid,subscription:sub.toJSON(),updatedAt:Date.now()});
      lsSet("fr_push_enabled",true);setPushEnabled(true);
      showToast("Notifications activées ✓","ok");
      logEvent(analytics,"push_enabled");
    }catch(e){showToast("Erreur : "+e.message,"err");}
  }

  async function disablePush(){
    try{
      var reg=await navigator.serviceWorker.ready;
      var sub=await reg.pushManager.getSubscription();
      if(sub)await sub.unsubscribe();
      if(user)await deleteDoc(doc(db,"push_subscriptions",user.uid));
      lsSet("fr_push_enabled",false);setPushEnabled(false);
      showToast("Notifications désactivées","ok");
    }catch(e){showToast("Erreur : "+e.message,"err");}
  }

  // ── Pages publiques (sans auth) ──
  if(location.pathname==="/privacy")return <Suspense fallback={<ScreenLoader/>}><PrivacyScreen/></Suspense>;
  if(location.pathname==="/blog")return <Suspense fallback={<ScreenLoader/>}><BlogScreen/></Suspense>;
  if(location.pathname.indexOf("/blog/")===0)return <Suspense fallback={<ScreenLoader/>}><BlogPostScreen/></Suspense>;
  if(location.pathname.indexOf("/preparer-")===0)return <Suspense fallback={<ScreenLoader/>}><LandingScreen/></Suspense>;

  // ── Loading ──
  if(authState==="loading")return(
    <div style={{minHeight:"100vh",background:BG,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:16}}>
        <RunnerHero size={64}/>
        <div style={{fontSize:13,color:"#686868"}}>Chargement…</div>
      </div>
    </div>
  );

  // Splash uniquement si Firebase n'a pas de user persisté.
  // Si user est set mais authState est encore "unauth" (race condition entre setUser et setAuthState),
  // on affiche le spinner plutôt que de remonter Splash sur HeroScreen.
  if(authState==="unauth"&&!user)return <Splash/>;
  if(authState==="unauth"&&user)return(
    <div style={{minHeight:"100vh",background:BG,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:16}}>
        <RunnerHero size={64}/>
        <div style={{fontSize:13,color:"#686868"}}>Connexion…</div>
      </div>
    </div>
  );

  if(authState==="onboarding"){return <Onboarding onDone={function(d){
    var prof={name:d.name,age:d.age,weight:d.weight,height:d.height,sex:d.sex,level:d.level,sessWeek:d.sessWeek,kmWeek:d.kmWeek,plan:ls("fr_pending_plan","gratuit")};
    var initRaces=d.race?[d.race]:[];
    var initActiveId=d.race?d.race.id:null;
    setProfile(prof);setRacesRaw(initRaces);setActiveRaceIdRaw(initActiveId);
    if(user){
      fsSave(user.uid,{email:user.email||null,profile:prof,races:initRaces,activeRaceId:initActiveId,stats:{sessions:0,km:0,streak:0},wellbeing:null});
      // Email de bienvenue (fire-and-forget)
      user.getIdToken&&user.getIdToken().then(function(tok){
        fetch("/api/send-email",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+tok},body:JSON.stringify({type:"welcome",name:prof.name,sex:prof.sex||null})}).catch(function(){});
      }).catch(function(){});
    }
    if(d.level==="starter"){setAuthState("firstrun");return;}
    setAuthState("app");
    navigate(d.race?"/training":"/home",{replace:true});
    if(!ls("fr_guide_done",false))setTimeout(function(){setShowGuide(true);},800);
  }}/>;}

  if(authState==="firstrun"){return <FirstRunScreen onStart={function(){
    setAuthState("app");
    navigate("/home",{replace:true});
    if(!ls("fr_guide_done",false))setTimeout(function(){setShowGuide(true);},800);
  }}/>;}


  if(!profile)return null;

  function handleReset(){
    if(user)fsSave(user.uid,{profile:null,races:[],activeRaceId:null,stats:{sessions:0,km:0,streak:0},wellbeing:null});
    setProfileRaw(null);setRacesRaw([]);setActiveRaceIdRaw(null);setStatsRaw({sessions:0,km:0,streak:0});
    setAuthState("onboarding");
  }

  function handleDeleteAccount(){
    if(!user)return;
    var uid=user.uid;
    // 1. Tentative de suppression côté Firebase Auth d'abord
    deleteUser(user).then(function(){
      // 2. Succès → on supprime le doc Firestore + on vide localStorage
      deleteDoc(doc(db,"users",uid)).catch(function(){});
      Object.keys(localStorage).filter(function(k){return k.startsWith("fr_");}).forEach(function(k){localStorage.removeItem(k);});
      navigate("/",{replace:true});
    }).catch(function(e){
      if(e.code==="auth/requires-recent-login"){
        // Firebase exige une reconnexion récente pour les actions sensibles
        showToast("Pour des raisons de sécurité, reconnecte-toi puis réessaie la suppression.","err");
        setTimeout(function(){doSignOut();},2500);
        return;
      }
      showToast("Erreur lors de la suppression : "+(e.code||e.message),"err");
    });
  }

  // Wrapper signOut : vide tous les états user-spécifiques (React + localStorage)
  // pour éviter qu'un autre utilisateur sur ce device voie les données du précédent.
  function doSignOut(){
    ["fr_entries","fr_tip_text","fr_tip_date","fr_tip_race","fr_recap_text","fr_recap_week","fr_recap_race","fr_uid"].forEach(function(k){localStorage.removeItem(k);});
    Object.keys(localStorage).filter(function(k){return k.indexOf("fr_done_")===0||k.indexOf("fr_coach_count_")===0;}).forEach(function(k){localStorage.removeItem(k);});
    // Reset complet de tous les états user-scoped
    setEntriesRaw({});setDailyTip(null);setWeeklyRecap(null);
    setProfileRaw(null);setRacesRaw([]);setActiveRaceIdRaw(null);
    setStatsRaw({sessions:0,km:0,streak:0});setWellbeingRaw(null);
    setGamRaw({xp:0,badges:[],contract:null,contractsKept:0,bossKills:0,freezes:2,freezesEarned:0});
    setAutoFeedback(null);
    navigate("/",{replace:true});
    signOut(auth);
  }

  var goPrice=function(){setShowPricing(true);};
  var curPath=location.pathname;
  return(
    <div style={{background:BG,minHeight:"100vh",display:"flex",justifyContent:"center",overflowX:"hidden",maxWidth:"100vw"}}>
      <div style={{width:"100%",maxWidth:430,background:BG,height:"100vh",display:"flex",flexDirection:"column",overflowX:"hidden",position:"relative"}}>
        <div id="main-scroll" style={{flex:1,overflowY:"auto",overflowX:"hidden",touchAction:"pan-y",paddingBottom:80}}>
          <Suspense fallback={<ScreenLoader/>}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace/>}/>
            <Route path="/home" element={
              <HomeScreen profile={profile} race={race} stats={stats} entries={entries} wellbeing={wellbeing}
                gamification={gamification}
                user={user}
                pushEnabled={pushEnabled}
                onEnablePush={enablePush}
                onCheckin={function(){setShowCheckin(true);}}
                onShowPricing={goPrice}
                onGoToProfile={function(){navigate("/profile");}}
                onGoToJournal={function(km){setJournalPreselect({date:new Date(),km:km});navigate("/journal");}}
                onGoToSuivi={function(){navigate("/suivi");}}
                onGoToCoach={function(){navigate("/coach");}}
                onSignOut={doSignOut}
              />
            }/>
            <Route path="/courses" element={
              <CoursesScreen profile={profile} race={race} races={races}
                onAddRace={addRace}
                onRemoveRace={removeRace}
                onSetActiveRace={setActiveRace}
                onShowPricing={goPrice}
              />
            }/>
            <Route path="/training" element={
              <TrainingScreen profile={profile} race={race} setRace={function(r){if(r)addRace(r);else saveRaces([],null);}}
                entries={entries}
                wellbeing={wellbeing}
                onSetEntries={setEntries}
                onAddSession={addSession}
                onShowToast={showToast}
                gamification={gamification}
                onGoToCourses={function(){navigate("/courses");}}
                onShowPricing={goPrice}
                onBossKill={onBossKill}
              />
            }/>
            <Route path="/suivi" element={
              <SuiviScreen profile={profile} race={race} stats={stats} entries={entries}
                wellbeing={wellbeing}
                gamification={gamification}
                user={user}
                stravaProfile={stravaProfile}
                onStravaSync={syncStrava}
                onSetEntries={setEntries}
                onAddSession={addSession}
                onShowToast={showToast}
                onOpenJournal={function(){navigate("/journal");}}
                onShowPricing={goPrice}
              />
            }/>
            <Route path="/journal" element={
              <JournalScreen race={race} profile={profile} entries={entries}
                onSetEntries={setEntries}
                onAddSession={addSession}
                onShowToast={showToast}
                onShowPricing={goPrice}
                preselect={journalPreselect}
                onClearPreselect={function(){setJournalPreselect(null);}}
              />
            }/>
            <Route path="/coach" element={
              <CoachScreen profile={profile} race={race} user={user} entries={entries} wellbeing={wellbeing}
                gamification={gamification} stats={stats}
                context={null}
                dailyTip={stripMd(dailyTip)}
                onDismissDailyTip={function(){setDailyTip(null);}}
                weeklyRecap={stripMd(weeklyRecap)}
                onDismissWeeklyRecap={function(){setWeeklyRecap(null);}}
                autoFeedback={autoFeedback}
                onDismissAutoFeedback={function(){setAutoFeedback(null);}}
                onShowPricing={goPrice}
              />
            }/>
            <Route path="/profile" element={
              <ProfileScreen profile={profile} race={race} stats={stats} entries={entries} user={user}
                pushEnabled={pushEnabled}
                stravaProfile={stravaProfile}
                onStravaSync={syncStrava}
                onStravaDisconnect={disconnectStrava}
                onBack={function(){navigate("/home");}}
                onToast={showToast}
                onUpdate={function(form){setProfile(Object.assign({},profile,form));}}
                onPatchProfile={function(patch){setProfile(Object.assign({},profile,patch));}}
                onNewRace={function(){navigate("/courses");}}
                onReset={handleReset}
                onSignOut={doSignOut}
                onDeleteAccount={handleDeleteAccount}
                onShowPricing={goPrice}
                onEnablePush={enablePush}
                onDisablePush={disablePush}
                onImport={function(data){
                  setProfile(data.profile);
                  if(data.race){var ir=[data.race];setRacesRaw(ir);setActiveRaceIdRaw(data.race.id);}
                  if(data.stats)setStatsRaw(data.stats);
                  if(data.entries)setEntries(data.entries);
                  if(user){var importRaces=data.race?[data.race]:[];var importAid=data.race?data.race.id:null;fsSave(user.uid,{profile:data.profile,races:importRaces,activeRaceId:importAid,stats:data.stats||{sessions:0,km:0,streak:0},entries:data.entries||{}});}
                  showToast("Import réussi ✓","ok");
                }}
                onSaveError={function(msg){showToast(msg,"err");}}
              />
            }/>
            <Route path="/classement" element={<LeaderboardScreen profile={profile}/>}/>
            <Route path="*" element={<Navigate to="/home" replace/>}/>
          </Routes>
          </Suspense>
        </div>
        <div id="modal-root"/>
        <div style={{position:"fixed",top:0,left:0,width:2,height:2,opacity:1,background:"rgba(0,0,0,0.004)",pointerEvents:"none",willChange:"transform"}}/>
        {user&&!user.emailVerified&&user.providerData&&user.providerData.some(function(pd){return pd.providerId==="password";})&&(
          <VerifyEmailBubble user={user} onChange={function(){setAuthTick(function(t){return t+1;});}}/>
        )}
        <InstallPrompt/>

        {/* ── Bottom nav bar ── */}
        {NAV.some(function(n){return n.path===curPath;})&&(
          <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:430,background:SURF,borderTop:"1px solid "+BORD,display:"flex",zIndex:100,paddingBottom:"max(4px, env(safe-area-inset-bottom, 4px))"}}>
            {NAV.map(function(n){var active=curPath===n.path;var color=active?OR:"#686868";return(
              <button key={n.path} onClick={function(){navigate(n.path);}} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3,paddingTop:8,paddingBottom:4,cursor:"pointer",background:"transparent",border:"none",position:"relative"}}>
                {n.icon(color)}
                <span style={{fontSize:9,fontWeight:active?600:400,color:color,letterSpacing:0.2}}>{n.label}</span>
                {active&&<div style={{position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",width:24,height:2.5,background:OR,borderRadius:"0 0 3px 3px"}}/>}
              </button>
            );})}
          </div>
        )}
      </div>

      {showPricing&&(
        <div style={{position:"fixed",inset:0,background:BG,zIndex:450,overflowY:"auto"}}>
          <Suspense fallback={<ScreenLoader/>}>
          <PricingScreen user={user} currentPlan={profile?profile.plan:"gratuit"} onClose={function(){setShowPricing(false);}} onUpgrade={function(plan){
            setProfile(Object.assign({},profile,{plan:plan}));
            setShowPricing(false);
            showToast("Formule "+plan+" activée ✓","ok");
            navigate("/profile",{replace:true});
          }} onStart={function(){
            var chosen=ls("fr_pending_plan","gratuit");
            setProfile(Object.assign({},profile,{plan:chosen}));
            setShowPricing(false);
            showToast("Formule mise à jour ✓","ok");
          }}/>
          </Suspense>
        </div>
      )}
      {showCheckin?<CheckinModal onDone={function(wb){setWellbeing(wb);setShowCheckin(false);}} onClose={function(){setShowCheckin(false);}}/>:null}
      {showGuide?<OnboardingGuide onDone={function(){lsSet("fr_guide_done",true);setShowGuide(false);}} onTab={function(path){navigate(path);}}/>:null}
      {xpPopup&&(
        <div style={{position:"fixed",top:80,left:"50%",transform:"translateX(-50%)",zIndex:700,pointerEvents:"none",animation:"slideUp .3s ease"}}>
          <div style={{background:"linear-gradient(135deg,"+OR+"ee,"+OR+"bb)",color:"#fff",borderRadius:20,padding:"8px 18px",fontSize:14,fontWeight:700,boxShadow:"0 4px 16px rgba(0,0,0,.4)",display:"flex",alignItems:"center",gap:8,whiteSpace:"nowrap"}}>
            <span style={{fontSize:18}}>⭐</span>+{xpPopup.amount} pts{xpPopup.label?" · "+xpPopup.label:""}
          </div>
        </div>
      )}
      {toast&&(
        <div style={{position:"fixed",bottom:82,left:"50%",transform:"translateX(-50%)",zIndex:600,pointerEvents:"none",width:"calc(100% - 48px)",maxWidth:382}}>
          <div style={{background:toast.type==="err"?RE:GR,color:"#fff",borderRadius:12,padding:"12px 18px",fontSize:13,fontWeight:600,textAlign:"center",boxShadow:"0 4px 20px rgba(0,0,0,.4)",animation:"slideUp .3s ease"}}>
            {toast.msg}
          </div>
        </div>
      )}
      {planAdaptModal&&(
        <div style={{position:"fixed",inset:0,zIndex:800,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,0.6)"}} onClick={function(){setPlanAdaptModal(null);}}>
          <div style={{width:"100%",maxWidth:430,background:"#1a1a1a",borderRadius:"20px 20px 0 0",padding:"28px 24px 40px",boxShadow:"0 -8px 40px rgba(0,0,0,0.6)"}} onClick={function(e){e.stopPropagation();}}>
            <div style={{width:40,height:4,background:"#444",borderRadius:2,margin:"0 auto 24px"}}/>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
              <span style={{fontSize:28}}>🔄</span>
              <div>
                <div style={{fontSize:17,fontWeight:700,color:"#f0f0f0"}}>Plan mis à jour</div>
                <div style={{fontSize:12,color:"#888",marginTop:2}}>Basé sur tes {planAdaptModal.weeks} dernières semaines réelles</div>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20,margin:"24px 0",padding:"20px",background:"#252525",borderRadius:14}}>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:13,color:"#888",marginBottom:4}}>Avant</div>
                <div style={{fontSize:28,fontWeight:700,color:"#686868"}}>{planAdaptModal.oldKm}</div>
                <div style={{fontSize:11,color:"#686868"}}>km / sem</div>
              </div>
              <div style={{fontSize:24,color:OR}}>→</div>
              <div style={{textAlign:"center"}}>
                <div style={{fontSize:13,color:"#888",marginBottom:4}}>Maintenant</div>
                <div style={{fontSize:28,fontWeight:700,color:OR}}>{planAdaptModal.newKm}</div>
                <div style={{fontSize:11,color:OR}}>km / sem</div>
              </div>
            </div>
            <div style={{fontSize:13,color:"#888",textAlign:"center",marginBottom:24,lineHeight:1.5}}>
              Ton plan d'entraînement a été recalibré pour correspondre à ton volume réel.
            </div>
            <button onClick={function(){setPlanAdaptModal(null);}} style={{width:"100%",padding:"15px",background:OR,color:"#fff",border:"none",borderRadius:12,fontSize:15,fontWeight:700,cursor:"pointer"}}>
              Compris ✓
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
