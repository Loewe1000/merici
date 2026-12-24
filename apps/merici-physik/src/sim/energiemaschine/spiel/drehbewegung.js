import {GERAETE} from './daten.js';
import {port} from './geometrie.js';

// Winkel im lokalen Bildsystem; Spiegelung kehrt den sichtbaren Drehsinn um.
// Ein offener Riemen erhält den Drehsinn und die Geschwindigkeit am Radumfang.
export function drehgeschwindigkeiten(geraete,verbindungen){
 const welt=new Map(),offen=new Set();
 function antrieb(g){
  if(welt.has(g))return welt.get(g);
  if(offen.has(g))return 0;
  offen.add(g);
  let omega=5*(g.spiegel?-1:1)*Math.sqrt(g.leistung??1);
  const riemen=verbindungen.find(v=>v.nach===g&&v.art==='riemen');
  if(riemen){
   const ra=GERAETE[riemen.von.typ].scheibe,rb=GERAETE[g.typ].scheibe;
   omega=antrieb(riemen.von)*(ra&&rb?ra/rb:1);
  }else if(g.typ==='windrad'){
   const luft=verbindungen.find(v=>v.nach===g&&['wind','aufwind'].includes(v.art));
   omega=luft?(luft.art==='aufwind'?2.5:5)*(g.spiegel?-1:1)*Math.sqrt(g.leistung??1):0;
  }else if((['murmelrad','stossfeder'].includes(g.typ)||g.typ==='wasserrad'&&g.radTempo!==undefined)){
   omega=(g.radTempo??8)*(g.antriebsRichtung??1)*(g.antrieb??0);
  }else if(g.typ==='wasserrad'){
   const wasser=verbindungen.find(v=>v.nach===g&&v.art==='wasser'),strahl=wasser?.strahlPfad;
   if(strahl?.length>=2){
    const a=strahl.at(-2),b=strahl.at(-1),mitte=port(g,'aus');
    // r × Strömungsrichtung: links abwärts => gegen den Uhrzeigersinn.
    const moment=(b[0]-mitte[0])*(b[1]-a[1])-(b[1]-mitte[1])*(b[0]-a[0]);
    omega=5*Math.sign(moment)*Math.sqrt(g.leistung??1);
   }else omega=0;
  }
  offen.delete(g);welt.set(g,omega);return omega;
 }
 for(const g of geraete)antrieb(g);
 // Ein motorisch angetriebenes Förderband läuft auf seiner Aufnahmeseite aufwärts.
 // Motor/Handkurbel stellen sich dafür automatisch auf den passenden Drehsinn ein.
 for(const lift of geraete.filter(g=>g.typ==='lift')){
  const kette=[lift];let g=lift,omega=-125/12.5*(lift.spiegel?-1:1),besucht=new Set(kette);
  while(true){const v=verbindungen.find(v=>v.nach===g&&v.art==='riemen');if(!v||besucht.has(v.von))break;g=v.von;kette.push(g);besucht.add(g);}
  if(!['motor','kurbel'].includes(kette.at(-1).typ))continue;
  omega*=Math.sqrt(kette.at(-1).leistung??1);
  welt.set(lift,omega);
  for(let i=1;i<kette.length;i++){omega*=GERAETE[kette[i-1].typ].scheibe/GERAETE[kette[i].typ].scheibe;welt.set(kette[i],omega);}
 }
 return new Map(geraete.map(g=>[g,antrieb(g)*(g.spiegel?-1:1)]));
}
