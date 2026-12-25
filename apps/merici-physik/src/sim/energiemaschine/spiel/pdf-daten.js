import {Maschine} from './maschine.js';
import {GERAETE} from './daten.js';
import {UMGEBUNG_NOTIZ,gibtAnUmgebung,notizSchluessel,vereineSpeicherNotizen} from './diagramm-notizen.js';
import {migriereVentilatoren} from './windrad-migration.js';
export function bauSignatur(bau){
 const felder=['id','typ','x','y','drehung','spiegel','laenge','kontrollpunkt','halterung','anschluesse','vorfuellung','akkuKapazitaet'];
 return JSON.stringify({g:bau.geraete.map(g=>Object.fromEntries(felder.filter(k=>g[k]!==undefined).map(k=>[k,g[k]]))),bindungen:bau.bindungen,quelle:bau.quelle,ziel:bau.ziel});
}
export function exportStand(m,eintraege,bau){
 return structuredClone({signatur:bauSignatur(bau),geraete:m.gs,verbindungen:m.verbindungen,ball:m.ball,zeit:m.zeit,erreicht:m.phase==='erfolg',eintraege});
}
export function exportGlieder(eintraege,notizen={},umgebung=false){
 const n=vereineSpeicherNotizen(structuredClone({labels:{},verluste:{},...notizen}));
 const gs=eintraege.filter(e=>e.art==='station').map(e=>e.g),result=[];
 for(const e of eintraege){if(e.art==='station')result.push({g:e.g});else if(result.length)Object.assign(result.at(-1),{pfeil:true,soll:e.energie,aktion:e.aktion,letzter:e.letzter});}
 return result.map((g,i)=>({...g,label:n.labels[notizSchluessel(gs,i,'pfeil',g.soll,g.letzter)]??null,speicher:n.labels[notizSchluessel(gs,i,'speicher',g.g.speichert??GERAETE[g.g.typ]?.speichert)]??null,verlust:umgebung&&gibtAnUmgebung(g.g.typ),verlustArt:n.labels[UMGEBUNG_NOTIZ]??null}));
}
export async function rekonstruiereStand(level,bau){
 const original=structuredClone(bau),alt=migriereVentilatoren(structuredClone(bau));
 const gs=alt.geraete.map(g=>({...g,typ:g.typ==='kurve'?'rampe':g.typ,kontrollpunkt:g.kontrollpunkt??(g.typ==='kurve'?[0,110]:undefined),aktiv:false,entladen:false,murmelGeladen:false,winkel:0,spann:0,hub:0,schwung:0,auslauf:0,foerderweg:undefined,gabelIndex:undefined,liftAusrollen:false,fuellung:g.vorfuellung??0,temperatur:20,wassermenge:1,ladung:undefined,ueberlaufRate:0,treffer:0}));
 if(gs.some(g=>!GERAETE[g.typ]||!Number.isFinite(g.x)||!Number.isFinite(g.y)))throw Error('Dieser ältere Aufbau enthält unbekannte Bauteile. Bitte das Level einmal öffnen.');
 const L={...level,bindungen:alt.bindungen??level.bindungen,...(level.freieWahl?{quelle:alt.quelle,ziel:alt.ziel}:{})};
 const eintraege=[];
 const add=e=>{if(e.art==='station'&&e.g.typ==='fang'){if(eintraege.at(-1)?.art==='pfeil')eintraege.pop();return;}if(e.art==='station'&&e.g.id.endsWith('-entladen')&&eintraege.some(x=>x.g?.id===e.g.id.replace(/-entladen$/,'')))return;eintraege.push(structuredClone(e));};
 const m=new Maschine(gs,L,e=>{if(e.type==='station')add({art:'station',g:e.g});if(e.type==='pfeil')add({art:'pfeil',energie:e.energie,aktion:e.aktion,letzter:!!e.letzter});},{verzoegerung:.03});
 m.start();
 for(let i=0;i<36000&&m.phase==='lauf';i++){if(L.abschaltZiel&&m.pruefZiel)m.pumpeAus();m.tick(1/120);if(i%480===479)await new Promise(r=>setTimeout(r,0));}
 if(m.phase==='erfolg'){const ziel=gs.find(g=>g.id===m.level.ziel)||m.current?.g;if(ziel&&ziel.typ!=='batterie'&&!L.bahnZiel&&L.zielAusgabe!==false&&GERAETE[ziel.typ]?.gibt)add({art:'pfeil',energie:GERAETE[ziel.typ].gibt,letzter:true});}
 return exportStand(m,eintraege,original);
}
