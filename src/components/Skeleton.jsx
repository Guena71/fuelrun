// Skeleton loaders : remplace les "Chargement..." par des blocs animés.
// Perception de rapidité meilleure (apparition visuelle immediate).

import { SURF, SURF2 } from "../data/constants.js";

function Block(props) {
  var w = props.w || "100%";
  var h = props.h || 14;
  var r = props.r != null ? props.r : 6;
  return (
    <div style={{
      width: w, height: h, borderRadius: r,
      background: "linear-gradient(90deg," + SURF + "," + SURF2 + "," + SURF + ")",
      backgroundSize: "200% 100%",
      animation: "skelPulse 1.3s ease-in-out infinite",
      marginBottom: props.mb || 0,
    }}/>
  );
}

// Skeleton pour un ecran entier (barres)
export function SkeletonScreen() {
  return (
    <div style={{padding: "20px 20px"}}>
      <style>{`@keyframes skelPulse{0%{background-position:0% 0}100%{background-position:200% 0}}`}</style>
      <Block w="40%" h={22} mb={14}/>
      <Block w="80%" h={12} mb={20}/>
      <Block w="100%" h={120} r={16} mb={14}/>
      <Block w="100%" h={60} r={12} mb={10}/>
      <Block w="100%" h={60} r={12} mb={10}/>
      <Block w="100%" h={60} r={12}/>
    </div>
  );
}

// Skeleton compact pour une carte / une ligne de liste
export function SkeletonRow() {
  return (
    <div style={{padding: "12px 16px"}}>
      <style>{`@keyframes skelPulse{0%{background-position:0% 0}100%{background-position:200% 0}}`}</style>
      <Block w="60%" h={14} mb={6}/>
      <Block w="30%" h={12}/>
    </div>
  );
}

// Skeleton pour le classement (plusieurs lignes)
export function SkeletonList({count = 6}) {
  return (
    <div>
      <style>{`@keyframes skelPulse{0%{background-position:0% 0}100%{background-position:200% 0}}`}</style>
      {Array.from({length: count}).map(function(_, i){
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 16px"}}>
            <Block w={32} h={32} r={16}/>
            <div style={{flex:1}}>
              <Block w="50%" h={13} mb={6}/>
              <Block w="25%" h={10}/>
            </div>
            <Block w={40} h={16} r={6}/>
          </div>
        );
      })}
    </div>
  );
}
