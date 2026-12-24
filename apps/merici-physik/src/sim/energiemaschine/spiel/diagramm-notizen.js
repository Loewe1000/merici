// Beschriftungen gehören zu einem Speicher oder einer gerichteten Übertragung,
// nicht zum laufabhängigen Index in der Liste der Eingabefelder.
import {GERAETE} from './daten.js';
// Ein gemeinsamer Eintrag für alle Pfeile in die Umgebung. Beim Bremsstück ist schon der letzte Pfeil der Kette dieser Pfeil.
export const UMGEBUNG_NOTIZ='["umgebung"]';
export const gibtAnUmgebung=typ=>typ!=='bremse'&&!!GERAETE[typ]?.warm;
export function notizSchluessel(glieder,index,art,soll,letzter=false){
 const token=g=>g?[g.id,g.typ]:null;
 const von=glieder[index];if(!von)return null;
 if(art==='speicher')return JSON.stringify([art,token(von),soll]);
 const nach=glieder[index+1];if(!nach&&!letzter)return null;
 const virtuell=g=>g&&['murmel','luft'].includes(g.typ);
 const kontext=virtuell(von)||virtuell(nach)?[token(glieder.slice(0,index+1).reverse().find(g=>!virtuell(g))),token(glieder.slice(index+1).find(g=>!virtuell(g)))]:null;
 return JSON.stringify([art,token(von),nach?token(nach):'umgebung',soll,kontext]);
}
export function gleicherEintrag(a,b){
 return a?.art===b.art&&(b.art==='station'?a.g.id===b.g.id&&a.g.typ===b.g.typ&&a.g.speichert===b.g.speichert:a.energie===b.energie&&a.aktion===b.aktion&&a.letzter===b.letzter);
}

// Frühere Diagramme zeigten den gleichen Speicher nochmals beim Entladen.
export function vereineSpeicherNotizen(notizen){
 const normalisiere=v=>Array.isArray(v)?v.map(normalisiere):typeof v==='string'?v.replace(/-entladen$/,''):v;
 for(const feld of ['labels','verluste']){
  const werte=notizen[feld]??={};
  for(const [key,wert] of Object.entries(werte)){
   try{const neu=JSON.stringify(normalisiere(JSON.parse(key)));if(!(neu in werte))werte[neu]=wert;}catch{/* Unbekannte alte Notizen bleiben unverändert. */}
  }
 }
 return notizen;
}
