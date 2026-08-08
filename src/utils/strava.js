var CLIENT_ID=import.meta.env.VITE_STRAVA_CLIENT_ID||"";

// Redirect URI : endpoint serveur qui gère le callback Strava (résout le bug iOS PWA
// qui perd les query params quand la PWA est relancée depuis une redirection externe).
var REDIRECT_URI="https://fuelrun.fr/api/strava-auth";

// Lance la connexion Strava : récupère un state HMAC-signé via l'API, puis redirige
// l'utilisateur vers Strava OAuth.
export async function startStravaConnect(user){
  if(!user||!user.getIdToken)throw new Error("Authentification requise");
  var idToken=await user.getIdToken();
  var sigRes=await fetch("/api/strava-auth",{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+idToken},
  });
  var sigData=await sigRes.json();
  if(!sigRes.ok||!sigData.state)throw new Error(sigData.error||"Impossible de générer la signature");
  var params=new URLSearchParams({
    client_id:CLIENT_ID,
    redirect_uri:REDIRECT_URI,
    response_type:"code",
    approval_prompt:"auto",
    scope:"activity:read_all",
    state:sigData.state,
  });
  window.location.href="https://www.strava.com/oauth/authorize?"+params.toString();
}

// Déconnecte Strava : efface les tokens server-side.
export async function stravaDisconnect(user){
  if(!user||!user.getIdToken)throw new Error("Authentification requise");
  var token=await user.getIdToken();
  await fetch("/api/strava-token",{
    method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
    body:JSON.stringify({action:"disconnect"}),
  });
}

// Récupère les courses Strava via le serveur (tokens jamais exposés au client).
export async function fetchStravaRunsServer(user){
  if(!user||!user.getIdToken)throw new Error("Authentification requise");
  var token=await user.getIdToken();
  var res=await fetch("/api/strava-activities",{
    headers:{"Authorization":"Bearer "+token},
  });
  var data=await res.json();
  if(!res.ok)throw new Error(data.error||"Erreur Strava");
  return data; // { runs: [...], athleteName }
}

// Convertit une course Strava (format /api/strava-activities) en entry journal
export function stravaRunToEntry(run){
  return {
    done:true,
    km:String(run.km),
    min:String(run.duration),
    feel:null,
    rpe:null,
    note:"[Strava] "+(run.name||"Course"),
    track:null,
    stravaId:run.id,
  };
}

// Convertit un tableau de courses Strava en map { dateString: entry }
export function stravaRunsToEntries(runs){
  var map={};
  runs.forEach(function(run){
    var d=new Date(run.date);
    var key=d.toDateString();
    map[key]=stravaRunToEntry(run);
  });
  return map;
}
