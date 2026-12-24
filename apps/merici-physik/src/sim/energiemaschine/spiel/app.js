import {zeichneUebertragungen} from './werkstatt-fluss.js';
import {starteRaumansicht} from './drei/raumansicht.js';
import {WAHL} from './drei/qualitaet.js';
import {exportStand} from './pdf-daten.js';
import {migriereVentilatoren} from './windrad-migration.js';
import {naechsterSchienenAnschluss,setzeSchienenEnden,aktualisiereSchienenAnschluesse,schienenAnschluesse,rasteBauteilEin,befestigeBauteil} from './schienen-anschluss.js';
import {notizSchluessel,gleicherEintrag,vereineSpeicherNotizen,UMGEBUNG_NOTIZ,gibtAnUmgebung} from './diagramm-notizen.js';
import {liveZuordnung} from './diagramm-live.js';
import {knopf} from './bedienung.js';
import {drehgeschwindigkeiten} from './drehbewegung.js';
import {normalisiereAusrichtung,TEILE_GRUPPEN} from './bauteile.js';
// Energiemaschine: 25 Level in fünf Lernabschnitten.
import {LEVEL_GRUPPEN} from './levels16.js';
import {SCHAU} from './schau.js';
import {LEVELS as ALTE_LEVELS} from './levels-legacy.js';
import { ENERGIE, GERAETE, WEGE, BUEHNE, LEVELS, DAUER, INFO, nimmtWeg } from './daten.js';
import * as Zn from './zeichnen.js';
import * as Sp from './sprites.js';
import { anschlusspunkte, flexibel, leitungsRoute } from './anschluesse.js';
import { diagrammBild } from './export.js';
import { energieIcon, ENERGIE_AKZENT, ENERGIE_KURZ } from './energie-icons.js';
import {Maschine, bauBindungen, verbindungen as findeVerbindungen} from './maschine.js';
import {port as weltPort, grenzen, punkt, lokal, vektor, kopfpunkt, kopfgelenk, LAMPEN_GELENK, kurvenKontrolle, schieneGetroffen} from './geometrie.js';
import {teil as zeichneTeil,umfeld} from './werkstatt-zeichnen.js';

// Startet das Spiel im Element wurzel, das schon das Gerüst (geruest.js) enthält, und liefert {demo,bereit,ladeLevel,beende}.
// Ohne wirt ist es das eigenständige Spiel. Eine Lernplattform übergibt in wirt, was sie selbst regelt:
//   level       {id,nummer,umgebung,sterne}: genau dieses Level, ohne eigene Levelauswahl und ohne Sperre
//   speicher    getItem/setItem wie localStorage, getrennt je Person
//   zurueck()   Knopf oben links        weiter()   Knopf nach dem zweiten Stern        weiterText   seine Beschriftung
//   ereignis(art,daten)   'start', 'pruefung' {richtig}, 'sterne' {anzahl}
//   pdf(aktuell)          PDF-Ausgabe einrichten; fehlt sie, fehlen auch ihre Knöpfe
export function starteSpiel(wurzel,wirt={}){
const ablage=wirt.speicher??localStorage,eingebettet=!!wirt.level,ende=new AbortController(),beobachter=[];
const blatt=wurzel.getRootNode(),hoere=(ziel,name,fn,opt={})=>ziel.addEventListener(name,fn,{...opt,signal:ende.signal});
// In einem abgekapselten Element nennt ev.target nur dessen Hülle.
const getroffen=ev=>ev.composedPath()[0];
const $ = (s) => wurzel.querySelector(s);
const jetzt = () => performance.now() / 1000;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lese = (k, d) => { try { const v = ablage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const merke = (k, v) => { try { ablage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } };

// ───────────────────────── Zustand ─────────────────────────
const S = {
  umgebung:false,ansicht:'maschine',folge:true,folgeSchluessel:null,levelIndex: 0, level: LEVELS[0], fortschritt: lese('em-16-sterne', {}), alleFrei: lese('em-16-alle-frei',false)===true,
  geraete: [], kiste: [], verbindungen: [],
  lauf: null, kugel: null, partikel: [], sterne: [false, false],
  modus: 'bau', // bau | lauf | blockade | beschriften | fertig
  drag: null, dg: { glieder: [], ziele: [], auswahlZiel: null, auswahlChip: null },
};
for(const id of Object.keys(S.fortschritt))if(S.fortschritt[id]>2)S.fortschritt[id]=2;
merke('em-16-sterne',S.fortschritt);
let nr = 0;
function neuesGeraet(typ, x, y, fest = false, id = null, extras = {}) {
  if(!id){do{id=`${typ}-${++nr}`;}while(S.geraete.some(g=>g.id===id));}
  const g={ id, typ, x, y, fest, einzelMurmel:!!S.level?.einzelMurmel, aktiv: false, seit: 0, winkel: 0, spann: 0, schwung: 0, wackel: 0, hub: 0, spiegel:false, drehung:0, laenge:260, ...extras };normalisiereAusrichtung(g);return g;
}
function port(g,art){return weltPort(g,art);}
function ausPunkt(g) { return port(g, 'aus'); }
function einPunkt(g) { return weltPort(g,'ein',S.verbindungen.find(v=>v.nach===g)?.art); }
function box(typ, x, y) { const [w, h] = GERAETE[typ].box; return { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }; }
function ueberlappt(a, b, rand = 6) { return a.x0 < b.x1 + rand && a.x1 > b.x0 - rand && a.y0 < b.y1 + rand && a.y1 > b.y0 - rand; }
const werkstatt = () => true;

function gespeicherteSterne(L){const n=S.fortschritt[L.id];return Number.isInteger(n)?Math.max(0,Math.min(2,n)):0;}
// Die Lehrkraft kann alle Level freigeben, ohne Sterne vorzutäuschen: Der Fortschritt
// bleibt echt, nur die Sperre entfällt. Versteckt erreichbar über einen langen Druck
// auf die Levelnummer oder über index.html#lehrkraft.
function letztesFreiesLevel(){if(S.alleFrei||eingebettet)return LEVELS.length-1;const i=LEVELS.findIndex(L=>gespeicherteSterne(L)<2);return i<0?LEVELS.length-1:i;}
function lehrkraftFreischaltung(an=!S.alleFrei){
 if(an===S.alleFrei)return;
 const text=an?'Alle 25 Level freischalten?\n\nFür die Lehrkraft, wenn Aufgaben übersprungen werden sollen. Gespeicherte Sterne bleiben unverändert.':'Freischaltung wieder aufheben?\n\nDanach zählt wieder der eigene Fortschritt.';
 if(!confirm(text))return;
 S.alleFrei=an;merke('em-16-alle-frei',an);
 $('#erfolg-next').disabled=!kommtNoch()||!eingebettet&&S.levelIndex>=letztesFreiesLevel();
 if(!$('#levels').hidden)zeigeLevels();
 bedienungAktualisieren();
}
// Beim Einbetten bestimmt die Plattform, welches Level mit welcher Nummer kommt und ob die Umgebung dazugehört.
function ladeWirtsLevel(vorgabe){
 wirt.level=vorgabe;const i=LEVELS.findIndex(L=>L.id===vorgabe.id);if(i<0)throw Error('Unbekanntes Level: '+vorgabe.id);
 S.fortschritt[vorgabe.id]=Math.max(gespeicherteSterne(LEVELS[i]),vorgabe.sterne??0);ladeLevel(i);waehleAnsicht('maschine');
}
const kommtNoch=()=>eingebettet||S.levelIndex<LEVELS.length-1;
function weiter(){if(eingebettet)wirt.weiter?.();else if(ladeLevel(S.levelIndex+1))waehleAnsicht('maschine');}
function ladeLevel(i) {
  if(!Number.isInteger(i)||i<0||i>=LEVELS.length||i>letztesFreiesLevel())return false;
  S.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, i)); S.level = {...LEVELS[S.levelIndex]};if(eingebettet){S.level.umgebung=wirt.level.umgebung??S.level.umgebung;S.level.titel=wirt.level.nummer+'. '+S.level.titel.replace(/^\d+\.\s*/,'');}S.umgebung=!!S.level.umgebung; S.antwort=null; S.auswahl=null; S.undo=[];S.redo=[];
  S.diagrammNotizen=vereineSpeicherNotizen(lese('em-diagramm-'+S.level.id,{labels:{},verluste:{}}));
  S.diagrammEintraege=[];S.diagrammLauf=[];dgLeeren();
  const L = S.level;
  S.geraete = L.fest.map((f) => neuesGeraet(f.typ, f.x, f.y, !f.editierbar, f.id, f));
  S.kiste = [...L.kiste];
  let aktualisiert=false;let gespeichert=lese('em-16-bau-'+S.level.id,null);
  if(gespeichert?.geraete?.some(g=>g.typ==='ventilator')||gespeichert?.kiste?.includes('ventilator')){const key='em-16-bau-'+L.id+'-archiv-ventilator';if(!lese(key,null))merke(key,gespeichert);gespeichert=migriereVentilatoren(gespeichert);aktualisiert=true;}
  if(!L.einzelMurmel&&(gespeichert?.geraete?.some(g=>g.typ==='murmelrad')||gespeichert?.kiste?.includes('murmelrad'))){const key='em-16-bau-'+L.id+'-archiv-murmelrad';if(!lese(key,null))merke(key,gespeichert);gespeichert={...gespeichert,geraete:gespeichert.geraete?.map(g=>g.typ==='murmelrad'?{...g,typ:'stossfeder'}:g),kiste:gespeichert.kiste?.map(t=>t==='murmelrad'?'stossfeder':t),bindungen:gespeichert.bindungen?.map(b=>b.map(id=>id==='murmelrad'?'stossfeder':id))};aktualisiert=true;}
  if(gespeichert){gespeichert.geraete?.forEach(g=>{if(g.typ==='kurve'){g.typ='rampe';g.kontrollpunkt??=[0,110];}});gespeichert.kiste=gespeichert.kiste?.map(t=>t==='kurve'?'rampe':t);}
  if(gespeichert?.geraete?.some(g=>g.typ==='heissluftrad')||gespeichert?.kiste?.includes('heissluftrad')){
    const archiv='em-16-bau-'+L.id+'-archiv-luftraeder';if(!lese(archiv,null))merke(archiv,gespeichert);
    const ids=new Set(gespeichert.geraete.map(g=>g.id));
    gespeichert={...gespeichert,geraete:gespeichert.geraete.map(g=>g.typ==='heissluftrad'?{...g,typ:'windrad'}:g),kiste:(gespeichert.kiste??[]).map(t=>t==='heissluftrad'?'windrad':t),bindungen:(gespeichert.bindungen??[]).map(b=>b.map(ref=>ref==='heissluftrad'&&!ids.has(ref)?'windrad':ref))};aktualisiert=true;
  }
  if(L.einzelMurmel&&gespeichert?.geraete&&!gespeichert.einzelMurmel){
   const key='em-16-bau-'+L.id+'-archiv-eine-murmel';if(!lese(key,null))merke(key,gespeichert);
   gespeichert=structuredClone(gespeichert);let kugel=false;
   gespeichert.geraete=gespeichert.geraete.map(g=>['murmelrad','stossfeder'].includes(g.typ)?{...g,typ:'wasserrad',x:g.x+(g.typ==='stossfeder'?40:0),y:g.y+(g.typ==='stossfeder'?20:0)}:g.typ==='murmelstart'?{...g,typ:'kugel',y:g.y-18,fest:false}:g).filter(g=>{if(g.typ!=='kugel')return true;if(kugel)return false;kugel=true;return true;});
   if(!kugel){const g=gespeichert.geraete.find(g=>['feder','lift'].includes(g.typ));if(g){const p=g.typ==='feder'?port(g,'aus'):punkt(g,[17,93]);gespeichert.geraete.push({id:'murmel-einzeln',typ:'kugel',x:p[0],y:p[1],halterung:g.id});}}
   gespeichert.kiste=(gespeichert.kiste??[]).map(t=>['murmelrad','stossfeder'].includes(t)?'wasserrad':t==='murmelstart'?'kugel':t);
   gespeichert.bindungen=gespeichert.bindungen?.map(b=>b.map(id=>['murmelrad','stossfeder'].includes(id)?'wasserrad':id));aktualisiert=true;
  }
  const entfernt=new Set(['heizspirale','turbine','marke','gewicht','seilwinde',...(L.ohneTrichter?['fang']:[])]);
  if(gespeichert?.geraete?.some(g=>entfernt.has(g.typ))||gespeichert?.kiste?.some(t=>entfernt.has(t))){
    const archiv='em-16-bau-'+L.id+'-archiv-entfernte-teile';if(!lese(archiv,null))merke(archiv,gespeichert);
    const ids=new Set(gespeichert.geraete.filter(g=>entfernt.has(g.typ)).map(g=>g.id));
    gespeichert={...gespeichert,geraete:gespeichert.geraete.filter(g=>!entfernt.has(g.typ)),kiste:(gespeichert.kiste??[]).filter(t=>!entfernt.has(t)),bindungen:(gespeichert.bindungen??[]).filter(b=>b.every(id=>!ids.has(id)&&!entfernt.has(id)))};aktualisiert=true;
  }
  if(gespeichert?.geraete?.every(g=>GERAETE[g.typ]&&Number.isFinite(g.x)&&Number.isFinite(g.y))){
    if((gespeichert.version??1)<(L.version??1)){
      const archiv='em-16-bau-'+L.id+'-archiv-v'+(gespeichert.version??1);if(!lese(archiv,null))merke(archiv,gespeichert);
      const rest=[...L.kiste],eigene=gespeichert.geraete.filter(g=>{if(g.fest||L.fest.some(f=>f.id===g.id))return false;const i=rest.indexOf(g.typ);if(i<0)return false;if(!L.unbegrenzt)rest.splice(i,1);return true;});
      S.geraete.push(...eigene);S.kiste=rest;S.level.bindungen=bauBindungen(L,S.geraete,[]);aktualisiert=true;
    }else {S.geraete=gespeichert.geraete;S.kiste=gespeichert.kiste;S.level.bindungen=bauBindungen(L,S.geraete,gespeichert.bindungen);}
  }
  if(!gespeichert)for(const f of L.startAufbau??[]){S.geraete.push(neuesGeraet(f.typ,f.x,f.y,false,f.id,f));entnimmTeil(f.typ);}
  if(L.freieWahl){const ladungen=lese('em-16-akku-'+L.id,{});for(const g of S.geraete)if(g.typ==='batterie'&&Number.isFinite(ladungen[g.id]))g.akkuladung=ladungen[g.id];S.level.quelle=gespeichert?.quelle??null;S.level.ziel=gespeichert?.ziel??null;}
  // Eine unbegrenzte Kiste wird nicht aus früheren Restbeständen geladen.
  if(L.unbegrenzt)S.kiste=[...L.kiste];else S.kiste=S.kiste.filter(t=>L.kiste.includes(t));
  // Vorgegebene Stationen folgen dem aktuellen Level; eigene Schienen bleiben erhalten.
  if(gespeichert&&L.bergauf)for(const f of L.fest.filter(f=>!f.editierbar)){
    const aktuell=neuesGeraet(f.typ,f.x,f.y,true,f.id,f),index=S.geraete.findIndex(g=>g.id===f.id);
    if(index>=0)S.geraete[index]=aktuell;else S.geraete.push(aktuell);
  }
  for(const g of S.geraete)if(normalisiereAusrichtung(g))aktualisiert=true;
  S.sterne = [false, false];
  $('#titel').textContent = L.titel.replace(/^\d+\.\s*/,''); $('#auftrag').textContent = L.auftrag;
  $('#level-nummer').textContent = eingebettet?wirt.level.nummer:`${i + 1} von ${LEVELS.length}`;
  stopp(); verbinde(); baueKiste(); zeigeSterne(); merke('em-16-level', S.levelIndex);merke('em-level-id',L.id); rollen(); $('#werkzeug').hidden=true; $('#bilanz').hidden=true;if(aktualisiert)baustandSichern();
  ansichtEinpassen();raum?.schwenk();return true;
}

// Versteckte Schaumaschine: eine lange Kette durch fast alle Wandler, erreichbar
// über index.html#schau. Sie steht nicht in der Levelauswahl und rührt weder
// Fortschritt noch gespeicherte Aufbauten an.
function ladeSchau(){
  S.levelIndex=-1;S.level={...SCHAU};S.umgebung=!!SCHAU.umgebung;S.antwort=null;S.auswahl=null;S.undo=[];S.redo=[];
  S.diagrammNotizen={labels:{},verluste:{}};S.diagrammEintraege=[];S.diagrammLauf=[];dgLeeren();
  S.geraete=SCHAU.fest.map(f=>neuesGeraet(f.typ,f.x,f.y,true,f.id,f));
  S.kiste=[];S.sterne=[false,false];
  $('#titel').textContent=SCHAU.titel;$('#auftrag').textContent=SCHAU.auftrag;
  $('#level-nummer').textContent='SCHAU';
  stopp();verbinde();baueKiste();zeigeSterne();rollen();
  $('#werkzeug').hidden=true;$('#bilanz').hidden=true;
  wurzel.classList.add('schau');
  waehleAnsicht('maschine');passeAn();ansichtEinpassen();
  starte();
  return true;
}

// ───────────────────────── Simulationsadapter ─────────────────────────
function berechneVerbindungen(gs=S.geraete){return findeVerbindungen(gs,S.level);}
function verbinde(){const k=S.geraete.find(g=>g.typ==='kugel');if(k?.halterung){const h=S.geraete.find(g=>g.id===k.halterung);if(h)[k.x,k.y]=h.typ==='feder'?port(h,'aus'):punkt(h,[17,93]);else delete k.halterung;}aktualisiereSchienenAnschluesse(S.drag?.geraet?[...S.geraete,S.drag.geraet]:S.geraete);S.verbindungen=berechneVerbindungen();if(S.auswahl)positioniereWerkzeug();}
function verbindungVon(g){return S.verbindungen.find(v=>v.von===g);}
function stopp(){
 S.antwort=null;
 beendeEnergieDrag(null,true);schliesseEnergieAuswahl();S.engine=null;S.lauf=null;S.kugel=null;S.pause=false;S.zeit=0;S.flussZeit=0;S.partikel=[];S.sterne=[false,false];S.dgPhase=0;S.phasenText='';
 for(const g of S.geraete)Object.assign(g,{aktiv:false,leistung:undefined,flussZeit:0,akkuLaden:false,energieEin:undefined,energieWeiter:undefined,energieUmgebung:undefined,radTempo:undefined,murmelGeladen:false,einzelMurmel:!!S.level.einzelMurmel,antrieb:0,antriebsRichtung:1,stossEnergie:0,stossSpann:0,ladeImpulse:0,stossLadung:undefined,schuesse:0,schwung:0,anschlagZeit:undefined,spann:0,hub:0,auslauf:0,fahrten:0,gabelIndex:undefined,gabelSitz:undefined,liftAusrollen:false,foerderweg:undefined,winkel:0,treffer:0,ueberlaufRate:0,ueberlaufMenge:0,ueberlaufZeit:0,fuellung:g.vorfuellung??0,temperatur:20,wassermenge:1,verdampft:false,ladung:undefined,entladen:false,untergegangen:false});
 S.modus='bau';S.auswahl=null;$('#werkzeug').hidden=true;for(const i of [0,1,2])$('#griff-'+i).hidden=true;dgModus('bau');zeigeSterne();blase(null);$('#erfolg').hidden=true;$('#freigeben').hidden=true;$('#pumpe-aus').disabled=true;$('#pause').disabled=true;$('#start').disabled=false;$('#start').textContent='Start';$('#dg-auf').textContent='Diagramm';$('#dg-auf').title='Nach dem erfolgreichen Lauf beschriften';$('#erfolg-next').disabled=true;bedienungAktualisieren();
}
function starte(){wirt.ereignis?.('start');baustandSichern();stopp();S.diagrammLauf=[];S.folge=true;S.folgeSchluessel=null;$('#werkzeug').hidden=true;S.auswahl=null;S.modus='lauf';dgModus('lauf');S.lauf={aktuell:null,blockade:null};S.engine=new Maschine(S.geraete,S.level,ereignis,{verzoegerung:S.verzoegerung});S.verbindungen=S.engine.verbindungen;$('#start').disabled=true;$('#start').textContent='Läuft …';$('#pause').disabled=false;$('#pause').textContent='Pause';S.engine.start();bedienungAktualisieren();}
function energieName(k){return ENERGIE[k]?.name??'eine passende Energieart';}
function ereignis(e){
 if(e.type==='akku-ladestand'&&S.level.freieWahl)merke('em-16-akku-'+S.level.id,Object.fromEntries(S.geraete.filter(g=>g.typ==='batterie').map(g=>[g.id,g.akkuladung])));
 if(e.type==='pumpe-an')$('#pumpe-aus').disabled=false;
 if(e.type==='pumpe-aus')$('#pumpe-aus').disabled=true;
 if(e.type==='anschlag')Audio.ding();
 if(e.type==='station'){e.g.umgebungStart=S.flussZeit||0;e.g.phase=S.dgPhase;e.g.phasenText=S.phasenText;diagrammEreignis({art:'station',g:e.g});}
 if(e.type==='pfeil')diagrammEreignis({art:'pfeil',energie:e.energie,aktion:e.aktion,letzter:!!e.letzter});
 if(e.type==='phase'){blase(null);}
 if(e.type==='speicher'){blase(e.g,e.text);$('#freigeben').hidden=false;$('#freigeben').textContent='Speicher freigeben';}
 if(e.type==='fehler'){diagrammAbschliessen();S.lauf.blockade={g:e.g,text:e.text};S.modus='blockade';dgModus('blockade');blase(e.g,e.text);$('#start').disabled=false;$('#start').textContent='Noch einmal';$('#pause').disabled=true;$('#freigeben').hidden=true;bedienungAktualisieren();}
 if(e.type==='erfolg')erfolg(e.g);
}
function erfolg(ziel){
 blase(null);
 S.modus='beschriften';S.sterne[0]=true;zeigeSterne();speichereSterne();
 if(ziel.typ!=='batterie'&&!S.level.bahnZiel&&S.level.zielAusgabe!==false&&GERAETE[ziel.typ].gibt)diagrammEreignis({art:'pfeil',energie:GERAETE[ziel.typ].gibt,letzter:true});
 diagrammAbschliessen();
 if(!S.level.schau&&wirt.pdf)merke('em-pdf-'+S.level.id,exportStand(S.engine,S.diagrammEintraege,aktuellerBau()));
 $('#erfolg h2').textContent='Ziel erreicht!';$('#erfolg-text').textContent='Beschrifte jetzt die Energieübertragungen deiner Maschine.';
 $('#erfolg').hidden=true;$('#erfolg-ok').hidden=false;$('#start').disabled=false;$('#start').textContent='Neu starten';$('#freigeben').hidden=true;dgModus('beschriften');$('#dg-auf').textContent='✓ Diagramm';$('#dg-auf').title='Ziel erreicht – Energieflussdiagramm beschriften';
 bedienungAktualisieren();if(ziel.typ==='lautsprecher')Audio.musik();
}
function speichereSterne(){if(S.level.schau)return;const alt=gespeicherteSterne(S.level),neu=S.sterne.filter(Boolean).length;if(neu>alt){S.fortschritt[S.level.id]=neu;merke('em-16-sterne',S.fortschritt);}wirt.ereignis?.('sterne',{anzahl:neu});
 $('#erfolg-next').disabled=!kommtNoch()||!eingebettet&&S.levelIndex>=letztesFreiesLevel();
 if(!$('#levels').hidden)zeigeLevels();
}
function tick(t,dt){
 if(S.engine&&!S.pause)S.flussZeit=(S.flussZeit||0)+dt;
 if(S.engine&&!S.pause)S.engine.tick(dt);S.zeit=S.engine?.zeit??0;S.kugel=S.engine?.ball??null;
 if(S.engine)S.lauf.aktuell=S.engine.current;
 const drehzahlen=drehgeschwindigkeiten(S.geraete,S.verbindungen);
 for(const g of S.geraete)if(g.aktiv&&!S.pause&&!(['murmelrad','stossfeder'].includes(g.typ)||g.typ==='wasserrad'&&g.radTempo!==undefined))g.winkel+=dt*drehzahlen.get(g);
}
function rollen(){const a=Math.floor(S.levelIndex/5)%2===0?'A':'B',b=a==='A'?'B':'A';$('#rollen').textContent=`${a} baut · ${b} beschriftet`;$('#rollen-dg').textContent=`${b} beschriftet · ${a} erklärt`;}
// ───────────────────────── Zeichnen ─────────────────────────
const canvas = $('#szene'); const ctx = canvas.getContext('2d');
let skala=1,offX=0,offY=0;
const ansicht={modus:lese('em-ansicht','nah'),zoom:.9,W:0,H:0,bereit:false};
const blickZeiger=new Map();let blickGeste=null;
function begrenzeAnsicht(){
 const W=$('#buehne').clientWidth,H=$('#buehne').clientHeight;
 const begrenze=(p,raum,inhalt)=>inhalt<=raum?(raum-inhalt)/2:Math.max(raum-inhalt,Math.min(0,p));
 offX=begrenze(offX,W,BUEHNE.w*skala);offY=begrenze(offY,H,BUEHNE.h*skala);
}
function zeichneAnsicht(){
 if(ansicht.modus!=='fit')begrenzeAnsicht();const W=ansicht.W,H=ansicht.H;if(!W||!H)return;
 // Das Canvas füllt den Ausschnitt. Nur die Kamera skaliert und verschiebt die Welt.
 canvas.style.width=W+'px';canvas.style.height=H+'px';canvas.style.left='0px';canvas.style.top='0px';
 const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(W*dpr),h=Math.round(H*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.setTransform(w/W*skala,0,0,h/H*skala,w/W*offX,h/H*offY);
 positioniereWerkzeug();if(S.lauf?.blockade)blase(S.lauf.blockade.g,S.lauf.blockade.text);
 $('#zoom-minus').disabled=skala<=Math.min(.9,Math.min(ansicht.W/BUEHNE.w,ansicht.H/BUEHNE.h))+.001;
 $('#zoom-plus').disabled=skala>=2.5;
}
function passeAn(){
 $('#kiste-info').hidden=true;const W=$('#buehne').clientWidth,H=$('#buehne').clientHeight;if(!W||!H)return;
 const mitte=ansicht.bereit?[(ansicht.W/2-offX)/skala,(ansicht.H/2-offY)/skala]:[W/(2*.9),S.geraete.find(g=>g.id===S.level.quelle)?.y??350];
 ansicht.W=W;ansicht.H=H;
 if(ansicht.modus==='fit'){
  const boxen=S.geraete.map(grenzen);
  // Platz um den tatsächlichen Aufbau lassen; kleine Aufgaben brauchen keine ganze Wand.
  const x0=boxen.length?Math.min(...boxen.map(b=>b.x0)):0,y0=boxen.length?Math.min(...boxen.map(b=>b.y0)):0;
  const x1=boxen.length?Math.max(...boxen.map(b=>b.x1)):1600,y1=boxen.length?Math.max(...boxen.map(b=>b.y1)):640;
  const breite=Math.max(800,x1-x0+280),hoehe=Math.max(400,y1-y0+200);
  const zentrum=(mitte,raum,welt)=>raum<welt?Math.max(raum/2,Math.min(welt-raum/2,mitte)):welt/2;
  const einpassen=(frei,luft=0)=>{
   skala=Math.min(1.6,W/breite,frei/(hoehe-luft));
   offX=W/2-zentrum((x0+x1)/2,W/skala,BUEHNE.w)*skala;
   offY=frei/2-zentrum((y0+y1)/2,frei/skala,BUEHNE.h)*skala;
  };
  einpassen(H);
  // Läge ein Teil unter Zoom oder Bauwerkzeugen, bleibt der Streifen darunter frei.
  const leisten=[...wurzel.querySelectorAll('.buehnen-leiste')].filter(el=>el.offsetWidth);
  if(leisten.some(el=>boxen.some(b=>offX+b.x0*skala<el.offsetLeft+el.offsetWidth&&offX+b.x1*skala>el.offsetLeft&&offY+b.y1*skala>el.offsetTop)))einpassen(Math.min(...leisten.map(el=>el.offsetTop)),110);
 }
 else{skala=ansicht.zoom;offX=W/2-mitte[0]*skala;offY=H/2-mitte[1]*skala;}
 ansicht.bereit=true;zeichneAnsicht();
}
function ansichtEinpassen(){folgeStoppen();ansicht.modus='fit';merke('em-ansicht','fit');passeAn();}
function zoomeAnsicht(faktor,clientX,clientY){
 folgeStoppen();
 const r=$('#buehne').getBoundingClientRect(),x=clientX??r.left+r.width/2,y=clientY??r.top+r.height/2;
 const p=zuBuehne(x,y),min=Math.min(.9,r.width/BUEHNE.w,r.height/BUEHNE.h);
 skala=Math.max(min,Math.min(2.5,skala*faktor));ansicht.zoom=skala;ansicht.modus='nah';merke('em-ansicht','nah');
 offX=x-r.left-p[0]*skala;offY=y-r.top-p[1]*skala;zeichneAnsicht();
}
function beginneBlick(ev){
 folgeStoppen();abwaehlen();blickGeste={typ:'pan',id:ev.pointerId,start:[ev.clientX,ev.clientY],offset:[offX,offY]};
 $('#buehne').setPointerCapture(ev.pointerId);$('#buehne').classList.add('verschieben');
}
function initAnsicht(){
 const wrap=$('#buehne');
 $('#zoom-minus').onclick=()=>zoomeAnsicht(1/1.25);$('#zoom-plus').onclick=()=>zoomeAnsicht(1.25);$('#zoom-fit').onclick=ansichtEinpassen;
 wrap.addEventListener('pointerdown',ev=>{
  if(ev.button!==0||!ev.target.matches('#szene,#buehne'))return;
  blickZeiger.set(ev.pointerId,[ev.clientX,ev.clientY]);
  if(blickZeiger.size===2){
   folgeStoppen();vorgemerkt=null;if(S.drag)endeDrag(true);abwaehlen();
   const [a,b]=[...blickZeiger.values()],mitte=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   blickGeste={typ:'pinch',abstand:Math.max(1,dist(a,b)),zoom:skala,anker:zuBuehne(...mitte)};
   for(const id of blickZeiger.keys())wrap.setPointerCapture(id);ev.preventDefault();ev.stopPropagation();
  }else if(ev.target===wrap)beginneBlick(ev);
 },true);
 hoere(document,'pointermove',ev=>{
  if(!blickZeiger.has(ev.pointerId))return;blickZeiger.set(ev.pointerId,[ev.clientX,ev.clientY]);if(!blickGeste)return;
  ev.preventDefault();ev.stopPropagation();const g=blickGeste;
  if(g.typ==='pinch'&&blickZeiger.size>=2){
   const [a,b]=[...blickZeiger.values()],r=wrap.getBoundingClientRect(),min=Math.min(.9,r.width/BUEHNE.w,r.height/BUEHNE.h);
   skala=Math.max(min,Math.min(2.5,g.zoom*dist(a,b)/g.abstand));ansicht.zoom=skala;
   offX=(a[0]+b[0])/2-r.left-g.anker[0]*skala;offY=(a[1]+b[1])/2-r.top-g.anker[1]*skala;
  }else if(g.id===ev.pointerId){offX=g.offset[0]+ev.clientX-g.start[0];offY=g.offset[1]+ev.clientY-g.start[1];}
  ansicht.modus='nah';ansicht.zoom=skala;merke('em-ansicht','nah');zeichneAnsicht();
 },{capture:true,passive:false});
 for(const name of ['pointerup','pointercancel'])hoere(document,name,ev=>{
  blickZeiger.delete(ev.pointerId);if(!blickGeste)return;ev.stopPropagation();
  if(blickZeiger.size){const [id,p]=[...blickZeiger][0];blickGeste={typ:'pan',id,start:p,offset:[offX,offY]};}
  else{blickGeste=null;wrap.classList.remove('verschieben');}
 },true);
 wrap.addEventListener('wheel',ev=>{
  if(S.drag)return;ev.preventDefault();folgeStoppen();
  if(ev.ctrlKey||ev.metaKey)zoomeAnsicht(Math.exp(-ev.deltaY*.01),ev.clientX,ev.clientY);
  else{offX-=ev.shiftKey?ev.deltaY:ev.deltaX;offY-=ev.shiftKey?0:ev.deltaY;ansicht.modus='nah';ansicht.zoom=skala;merke('em-ansicht','nah');zeichneAnsicht();}
 },{passive:false});
}

function zuBuehne(clientX, clientY) { const r = canvas.getBoundingClientRect(); return [(clientX-r.left-offX)/skala,(clientY-r.top-offY)/skala]; }
function zuBildschirm(x, y) { return [offX + x * skala, offY + y * skala]; }

// Die räumliche Ansicht zeichnet Wand, Teile und Effekte auf ihr eigenes Canvas darunter. #szene trägt dann nur noch
// Hinweise wie Auswahl, Namen und Anschlüsse. Ohne WebGL zeichnet dieselbe Funktion die flache Werkstatt.
let raum=null;
const raeumlich=()=>!!raum?.bereit;
function zeichne(t) {
  const wk = werkstatt();t=S.flussZeit||0;
  const sicht={x0:-offX/skala,y0:-offY/skala,x1:(ansicht.W-offX)/skala,y1:(ansicht.H-offY)/skala},flach=!raeumlich();
  if($('#buehne').hidden)return;
  if(flach){ctx.fillStyle='#e7e4da';ctx.fillRect(sicht.x0,sicht.y0,sicht.x1-sicht.x0,sicht.y1-sicht.y0);}
  else {raum.zeichne(S,sicht,S.drag?.aufBuehne?{g:ziehTeil(S.drag),ok:S.drag.ok}:null);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore();}
  ctx.save();ctx.beginPath();ctx.rect(0,0,BUEHNE.w,BUEHNE.h);ctx.clip();
  if(flach)Sp.zeichneWand(ctx,t,sicht);
  umfeld(ctx,S);
  if(flach){
   zeichneUebertragungen(ctx,S,t,wk);
   for (const g of S.geraete) zeichneTeil(ctx,g,S.engine?.zeit??t,wk);
  }
  if(S.ansicht==='beides'&&S.live?.geraet){const g=S.geraete.find(g=>g.id===S.live.geraet);if(g){const b=grenzen(g);ctx.save();ctx.strokeStyle='#54b8ae';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(b.x0-8,b.y0-8,b.x1-b.x0+16,b.y1-b.y0+16,12);ctx.stroke();ctx.restore();}}
  if(S.auswahl)Zn.zeichneName(ctx,S.auswahl,wk?'#2a2622':undefined,wk?'rgba(255,255,255,0.8)':null);
  if (S.drag?.aufBuehne) for (const g of S.geraete) for (const art of ['ein','aus']) if (flexibel(g,art)) {
    const v = S.verbindungen.find(v=>art==='ein' ? v.nach===g : v.von===g);
    const standard = port(g,art);
    const anschluss = (art==='ein' ? v?.anschlussEin : v?.anschlussAus) ?? anschlusspunkte(g,art).sort((a,b)=>dist(a.p,standard)-dist(b.p,standard))[0];
    Zn.zeichneLeitungsanschluss(ctx, anschluss, GERAETE[g.typ][art==='ein'?'eingang':'weg'], wk);
  }
  if (S.drag?.aufBuehne) for (const g of S.geraete) {
    const d = GERAETE[g.typ]; const a = ausPunkt(g), e = einPunkt(g);
    if (a && d.gibt && d.weg !== 'kugel' && !flexibel(g,'aus')) Zn.zeichneAnschluss(ctx, a[0], a[1], ENERGIE[d.gibt].farbe);
    if (e && d.nimmt && !flexibel(g,'ein')) Zn.zeichneAnschluss(ctx, e[0], e[1], ENERGIE[d.nimmt].farbe);
  }
  if(flach)for(const b of S.engine?.nebenMurmeln??[])if(!b.ausserhalb)Zn.zeichneKugel(ctx,b);
  zeigeAufgabenStand();
  if(flach&&S.kugel&&!S.kugel.ausserhalb&&!S.kugel.imAufzug)Zn.zeichneKugel(ctx,S.kugel);
  if(S.auswahl)zeichneAuswahl(ctx,S.auswahl);
  if (S.drag && S.drag.aufBuehne) {
    const b = grenzen(ziehTeil(S.drag));
    ctx.save(); ctx.setLineDash([8, 6]); Zn.rr(ctx, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 12);
    ctx.strokeStyle = S.drag.ok ? (wk ? '#1f8fd6' : '#4dd8ff') : (wk ? '#d64560' : '#ff5c7a'); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    if (S.drag.ok) {
      const g = ziehTeil(S.drag);
      const schluessel = `${g.x}/${g.y}`;
      if(S.drag.vorschauSchluessel !== schluessel) {
        S.drag.vorschauSchluessel = schluessel;
        S.drag.vorschau = berechneVerbindungen([...S.geraete, g]).filter(v => v.nach && (v.von === g || v.nach === g));
      }
      const vorschau = S.drag.vorschau;
      ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 2.5;
      for (const v of vorschau) {
        const a = ausPunkt(v.von), e = weltPort(v.nach,'ein',v.art);
        const energie = v.art === 'aufwind' ? 'bewegung' : GERAETE[v.von.typ].gibt;
        const passt = energie === GERAETE[v.nach.typ].nimmt && nimmtWeg(v.nach,v.art);
        ctx.strokeStyle = passt ? (wk ? '#236759' : '#72dacf') : (wk ? '#b84553' : '#ff798a');
        ctx.beginPath(); (v.pfad ?? [a,e]).forEach((p,i)=>i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

let letzte = jetzt();
function schleife() {
  if(ende.signal.aborted)return;
  const t = jetzt(); const dt = Math.min(0.1, t - letzte); letzte = t;
  try { tick(t, dt); liveDiagramm();zeichne(t); } catch (e) { console.error(e); }
  requestAnimationFrame(schleife);
}

// ───────────────────────── Sprechblase, Sterne ─────────────────────────
function blase(g, text) {
  $('#kiste-info').hidden = true;
  const el = $('#blase');
  if (!g) { el.hidden = true; return; }
  const [, h] = GERAETE[g.typ].box; const [x, y] = zuBildschirm(g.x, g.y - h / 2 - 12);
  el.textContent = text; el.hidden = false;
  const wrap = $('#buehne'); const maxL = wrap.clientWidth - el.offsetWidth - 8;
  el.style.left = Math.max(8, Math.min(maxL, x - el.offsetWidth / 2)) + 'px';
  el.style.top = Math.max(4, y - el.offsetHeight - 10) + 'px';
}
function zeigeSterne() {
 const anzahl=S.sterne.filter(Boolean).length;
 $('#sterne').querySelectorAll('span').forEach((s,i)=>s.classList.toggle('an',S.sterne[i]));
 $('#sterne').setAttribute('aria-label',`${anzahl} von 2 Sternen in diesem Lauf. Sternziele anzeigen`);
 $('#sterne-info').querySelectorAll('li').forEach((el,i)=>{el.classList.toggle('erreicht',S.sterne[i]);el.setAttribute('aria-label',`${i+1}. Stern: ${S.sterne[i]?'erreicht':'noch offen'}`);});
 const alt=gespeicherteSterne(S.level);$('#sterne-bestand').textContent=alt>anzahl?`Schon gespeichert: ${alt} von 2 Sternen. Sie bleiben erhalten.`:'';
}

// ───────────────────────── Teilekiste und Drag & Drop ─────────────────────────
function miniCanvas(typ, px = 64) {
  const c = document.createElement('canvas'); const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = px * dpr; c.height = px * dpr; c.style.width = c.style.height = px + 'px';
  const g = { typ, einzelMurmel:!!S.level.einzelMurmel, x: 0, y: 0, aktiv: false, winkel: 0, spann: 0, schwung: 0, hub: 0 };
  const cx = c.getContext('2d');
  if(raeumlich()){raum.bild(cx,g,c.width,c.height);return c;}
  const b=grenzen(g),w=b.x1-b.x0,h=b.y1-b.y0,s=Math.min((px-8)/w,(px-8)/h);
  cx.setTransform(dpr*s,0,0,dpr*s,dpr*(px/2-s*(b.x0+b.x1)/2),dpr*(px/2-s*(b.y0+b.y1)/2));
  zeichneTeil(cx,g,0,werkstatt());
  return c;
}

function freieWahlAktualisieren(){
 const box=$('#freie-wahl');box.hidden=!S.level.freieWahl;if(box.hidden)return;
 for(const art of ['quelle','ziel']){
  const select=$('#freie-'+art),auswahl=S.level[art];select.replaceChildren(new Option(art==='quelle'?'Quelle wählen':'Ziel wählen',''));
  for(const g of S.geraete.filter(g=>art==='quelle'?['batterie','kurbel','sonne','kerze','kugel'].includes(g.typ):['batterie','motor','lampe','lautsprecher','wasser','glocke','hochbehaelter','wasserrad','windrad'].includes(g.typ))){
   const gleich=S.geraete.filter(q=>q.typ===g.typ),name=GERAETE[g.typ].name+(gleich.length>1?' '+(gleich.indexOf(g)+1):'');select.add(new Option(name,g.id));
  }
  select.value=auswahl??'';select.disabled=!!S.engine;
 }
}
function zeigeAufgabenStand(){
 const g=S.engine?.pruefZiel;
 if(g&&(S.level.anschlaegeZiel||S.level.dauerZiel)){
  const b=grenzen(g);ctx.save();ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillStyle='#24665b';ctx.fillText(S.level.anschlaegeZiel?`${Math.min(g.treffer??0,S.level.anschlaegeZiel)} / ${S.level.anschlaegeZiel}`:`${Math.min(S.engine.zielZeit??0,S.level.dauerZiel).toFixed(1)} / ${S.level.dauerZiel} s`,g.x,b.y0-15);ctx.restore();
 }
 const abend=S.level.abschaltZiel&&S.geraete.find(q=>q.typ==='sonne'&&q.id===S.level.quelle),pump=abend||(S.auswahl?.typ==='pumpe'?S.auswahl:S.level.abschaltZiel?S.geraete.find(q=>q.typ==='pumpe'):null);
 const b=$('#pumpe-am-teil'),an=[...(S.engine?.pumpAntriebe?.values()??[])].some(a=>a.quelle.typ!=='hochbehaelter');b.hidden=!pump||!an||!!abend&&!S.engine?.pruefZiel;b.textContent=abend?'Sonne untergehen lassen':'Pumpe aus';
 if(!b.hidden){const [x,y]=zuBildschirm(pump.x,grenzen(pump).y1+14);b.style.left=Math.max(b.offsetWidth/2+8,Math.min(ansicht.W-b.offsetWidth/2-8,x))+'px';b.style.top=y+'px';}
}

function entnimmTeil(typ){if(S.level.unbegrenzt&&typ!=='kugel')return;const i=S.kiste.indexOf(typ);if(i>=0)S.kiste.splice(i,1);}
function legeTeilZurueck(typ){if(!S.level.unbegrenzt||typ==='kugel')S.kiste.push(typ);}
function baueKiste() {
  if(S.geraete.some(g=>g.typ==='kugel'))S.kiste=S.kiste.filter(t=>t!=='kugel');
  freieWahlAktualisieren();
  $('#kiste-info').hidden = true;
  const k = $('#kiste'); k.innerHTML = '';
  const gruppen=TEILE_GRUPPEN.map(g=>({...g,teile:g.teile.filter(t=>S.level.kiste.includes(t))})).filter(g=>g.teile.length);
  const rest=[...new Set(S.level.kiste)].filter(t=>!TEILE_GRUPPEN.some(g=>g.teile.includes(t)));
  if(rest.length)gruppen.push({name:'Weitere Teile',teile:rest});
  for(const gruppe of gruppen){
   const bereich=document.createElement('section');bereich.className='teile-gruppe';bereich.setAttribute('aria-label',gruppe.name);
   const titel=document.createElement('div');titel.className='teile-gruppenname';titel.textContent=gruppe.name;bereich.append(titel);
   const reihe=document.createElement('div');reihe.className='teile-gruppenreihe';bereich.append(reihe);k.append(bereich);
  for (const typ of gruppe.teile) {
    const el = document.createElement('button'); el.className = 'teil'; el.dataset.typ = typ;
    el.setAttribute('aria-label', `${GERAETE[typ].name}: ${INFO[typ] ?? ''}${S.level.unbegrenzt&&typ!=='kugel' ? ', unbegrenzt verfügbar' : !S.kiste.includes(typ) ? ', bereits verbaut' : ''}`);
    el.classList.toggle('leer', !S.kiste.includes(typ));
    const bild = miniCanvas(typ, 56); bild.style.width = bild.style.height = ''; el.append(bild); // Größe kommt aus dem CSS.
    const n = document.createElement('div'); n.className = 'teil-name'; n.textContent = GERAETE[typ].name; el.append(n);
    el.addEventListener('pointerdown', (ev) => {
      if (!['bau', 'blockade'].includes(S.modus) || !S.kiste.includes(typ)) return;
      vormerken(typ, 'kiste', null, ev);
    });
    el.addEventListener('click', (ev) => { if (ev.detail === 0) geraeteInfo(typ); });
    reihe.append(el);
  }
  }
}
let vorgemerkt = null;
function geraeteInfo(typ, g = null) {
  const d = GERAETE[typ];
  const erklaerung = {
    sonne: 'Ihr Licht geht nach allen Seiten. Eine Solarzelle nimmt es auf, wenn kein anderes Teil dazwischensteht.',
    kerze: 'Im Wachs ist chemische Energie gespeichert. Die Flamme erwärmt Luft. Durch Auftrieb entsteht ein aufsteigender Luftstrom, der ein Windrad antreiben kann.',
    heizplatte: 'Elektrische Energie erwärmt die Platte. Sie erwärmt einen aufliegenden Wasserbecher durch Kontakt oder Luft darüber. Die erwärmte Luft steigt auf und kann ein Windrad antreiben.',
    windrad: 'Ein Motor oder eine Handkurbel treibt das Windrad über einen Riemen an: Es erzeugt Wind. Bewegte Luft von einem anderen Windrad oder aufsteigende Luft dreht es dagegen als Antrieb für einen Generator. Drehen und Spiegeln richten den Luftstrom aus.',
  };
  const text = `${d.name}: ${erklaerung[typ] ?? `${d.nimmt ? 'nimmt ' + energieName(d.nimmt) + ' ' + (WEGE[d.eingang]?.als ?? '') + ' auf. ' : ''}${d.gibt ? 'Gibt ' + energieName(d.gibt) + ' weiter. ' : ''}${d.speicher ? 'Speichert ' + energieName(d.speichert) + '. ' : ''}`}${g?.fest ? ' Dieses Teil ist fest verbaut.' : ''}`;
  if(g)waehleTeil(g); // Informationen bleiben am Teil bzw. an der Teilekiste.
  else {
    blase(null);
    const el = $('#kiste-info');
    const karte = $(`.teil[data-typ="${typ}"]`).getBoundingClientRect();
    const wrap = $('#kiste-wrap').getBoundingClientRect();
    el.textContent = text; el.hidden = false;
    const mitte = karte.left + karte.width / 2 - wrap.left;
    const links = Math.max(8, Math.min(wrap.width - el.offsetWidth - 8, mitte - el.offsetWidth / 2));
    el.style.left = links + 'px';
    el.style.bottom = (wrap.bottom - karte.top + 10) + 'px';
    el.style.setProperty('--spitze', (mitte - links - 6) + 'px');
  }
}
function vormerken(typ, quelle, geraet, ev) {
  const [x,y]=zuBuehne(ev.clientX,ev.clientY);
  vorgemerkt = { typ, quelle, geraet, x: ev.clientX, y: ev.clientY, greifpunkt:geraet?[x-geraet.x,y-geraet.y]:[0,0], pointerId: ev.pointerId, target: ev.currentTarget };
}
function ziehTeil(d){if(d.schienenVorschau)return d.schienenVorschau;return {einzelMurmel:!!S.level.einzelMurmel,winkel:0,spann:0,schwung:0,hub:0,drehung:0,spiegel:false,laenge:260,...d.geraet,id:d.geraet?.id??'bau-vorschau',typ:d.typ,x:d.x,y:d.y,aktiv:false,fest:false};}
function ziehGrafik(d){
 const g={...ziehTeil(d),x:0,y:0},b=grenzen(g),rand=10,dpr=Math.min(2,window.devicePixelRatio||1),c=document.createElement('canvas');
 const w=(b.x1-b.x0+rand*2)*skala,h=(b.y1-b.y0+rand*2)*skala;
 c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);c.style.width=w+'px';c.style.height=h+'px';
 const cx=c.getContext('2d');cx.setTransform(dpr*skala,0,0,dpr*skala,(rand-b.x0)*dpr*skala,(rand-b.y0)*dpr*skala);
 // Über der Bühne steht das räumliche Teil schon in der Szene; hier erscheinen dann nur die Anschlüsse.
 if(!raeumlich())zeichneTeil(cx,g,0,werkstatt());
 else if(!d.aufBuehne){cx.save();cx.setTransform(1,0,0,1,0,0);raum.bild(cx,g,c.width,c.height,rand*skala*dpr);cx.restore();}
 for(const art of ['ein','aus']){
  if(flexibel(g,art))for(const a of anschlusspunkte(g,art))Zn.zeichneAnschluss(cx,...a.p);
  else {const d=GERAETE[g.typ],p=port(g,art);if(p&&(art==='ein'?d.nimmt:d.gibt&&d.weg!=='kugel'))Zn.zeichneAnschluss(cx,...p);}
 }
 if(g.anhaftungen&&!d.geraet)g.anhaftungen.forEach((a,i)=>{if(a){const p=punkt(g,[(i===0?-1:1)*g.laenge/2,0]);cx.beginPath();cx.arc(...p,8,0,Math.PI*2);cx.strokeStyle='#236759';cx.lineWidth=2;cx.stroke();}});
 for(const a of d.anschlussVorschau??[]){const p=schienenAnschluesse(g)[a.eigenerAnschluss]?.p;if(p){cx.beginPath();cx.arc(...p,8,0,Math.PI*2);cx.strokeStyle='#236759';cx.lineWidth=2;cx.stroke();}}
 d.geistRand=[b.x0-rand,b.y0-rand];return c;
}
function beginneDrag(typ, quelle, geraet, ev, greifpunkt=[0,0]) {
  merkeBau();S.auswahl=null;$('#werkzeug').hidden=true;for(const i of [0,1,2])$('#griff-'+i).hidden=true;
  if (S.modus === 'blockade') stopp();
  blase(null);
  S.drag = { typ, quelle, geraet, greifpunkt, x: 0, y: 0, ok: false, aufBuehne: false, pointerId: ev.pointerId };
  const ghost = $('#ghost'); ghost.replaceChildren(ziehGrafik(S.drag)); ghost.hidden = false;
  if (geraet) { S.geraete = S.geraete.filter((g) => g !== geraet); verbinde(); }
  bewegeDrag(ev);
}
function bewegeDrag(ev) {
  const d = S.drag; if (!d) return;
  const ghost = $('#ghost');delete d.schienenVorschau;delete d.anschlussVorschau;delete d.murmelHalter;
  const [bx, by] = zuBuehne(ev.clientX, ev.clientY);
  let x=bx-d.greifpunkt[0],y=by-d.greifpunkt[1];
  const sichtbar=$('#buehne').getBoundingClientRect();d.aufBuehne = ev.clientX>=sichtbar.left&&ev.clientX<=sichtbar.right&&ev.clientY>=sichtbar.top&&ev.clientY<=sichtbar.bottom&&bx>=0&&bx<=BUEHNE.w&&by>=0&&by<=BUEHNE.h;
  if(d.aufBuehne){const b=grenzen(ziehTeil({...d,x,y}));x+=Math.max(0,-b.x0)+Math.min(0,BUEHNE.w-b.x1);y+=Math.max(0,-b.y0)+Math.min(0,BUEHNE.h-b.y1);}
  const kontaktTyp=d.typ==='wasser'?'heizplatte':d.typ==='heizplatte'?'wasser':null;
  const kontaktAbstand=d.typ==='wasser'?-57:57;
  const platte=kontaktTyp&&S.geraete.filter(g=>g.typ===kontaktTyp).sort((a,b)=>Math.hypot(a.x-x,a.y+kontaktAbstand-y)-Math.hypot(b.x-x,b.y+kontaktAbstand-y)).find(g=>Math.abs(g.x-x)<48&&Math.abs(g.y+kontaktAbstand-y)<55);
  if(platte){x=platte.x;y=platte.y+kontaktAbstand;}
  if(d.typ==='kugel'){const sitzt=S.geraete.filter(g=>['feder','lift'].includes(g.typ)).map(g=>({g,p:g.typ==='feder'?port(g,'aus'):punkt(g,[17,93])})).find(({p})=>Math.hypot(p[0]-x,p[1]-y)<38);if(sitzt){[x,y]=sitzt.p;d.murmelHalter=sitzt.g.id;}}
  d.x = x; d.y = y;
  if(d.quelle==='kiste'&&GERAETE[d.typ].passiv&&d.aufBuehne){
   const g=ziehTeil(d),enden=[punkt(g,[-g.laenge/2,0]),punkt(g,[g.laenge/2,0])];
   const links=enden.map(p=>naechsterSchienenAnschluss(p,S.geraete,24/skala));
   if(links[0]&&links[1]&&links[0].id===links[1].id&&links[0].anschluss===links[1].anschluss)links[1]=null;
   if(links.some(Boolean)){
    setzeSchienenEnden(g,links[0]?.p??enden[0],links[1]?.p??enden[1]);
    g.anhaftungen=links.map(a=>a?{id:a.id,anschluss:a.anschluss}:null);d.schienenVorschau=g;
    d.x=x=g.x;d.y=y=g.y;
   }
  }
  if(d.aufBuehne&&!d.schienenVorschau){
   const rast=rasteBauteilEin(ziehTeil(d),S.geraete,24/skala);
   if(rast){d.x=x=rast.geraet.x;d.y=y=rast.geraet.y;d.anschlussVorschau=rast.anschluesse;}
  }
  if(schienenAnschluesse(ziehTeil(d)).length||raeumlich()&&d.geistAufBuehne!==d.aufBuehne){ghost.replaceChildren(ziehGrafik(d));d.geistAufBuehne=d.aufBuehne;}
  const b=grenzen(ziehTeil(d));
  d.ok=d.aufBuehne&&b.x0>=0&&b.y0>=0&&b.x1<=BUEHNE.w&&b.y1<=BUEHNE.h&&(d.typ==='kugel'||GERAETE[d.typ].passiv||!S.geraete.some(g=>g!==platte&&g.typ!=='kugel'&&!GERAETE[g.typ].passiv&&ueberlappt(b,grenzen(g))));
  const r=canvas.getBoundingClientRect();ghost.style.left=r.left+offX+(x+d.geistRand[0])*skala+'px';ghost.style.top=r.top+offY+(y+d.geistRand[1])*skala+'px';
  ghost.classList.toggle('nein', d.aufBuehne && !d.ok);
}
function endeDrag(abbruch = false) {
  const d = S.drag; if (!d) return;
  $('#ghost').hidden = true; S.drag = null;
  if (!abbruch && d.aufBuehne && d.ok) {
    const g=neuesGeraet(d.typ,d.x,d.y,false,d.geraet?.id,{...d.geraet,...(d.schienenVorschau?{laenge:d.schienenVorschau.laenge,drehung:d.schienenVorschau.drehung,anhaftungen:d.schienenVorschau.anhaftungen}:{}),x:d.x,y:d.y});if(GERAETE[g.typ].passiv&&!d.schienenVorschau)delete g.anhaftungen;S.geraete.push(g);if(g.typ==='kugel')g.halterung=d.murmelHalter??null;
    if(d.anschlussVorschau)befestigeBauteil(g,S.geraete,d.anschlussVorschau);
    if(!d.geraet)entnimmTeil(d.typ);waehleTeil(g); Audio.klick();
  } else if (d.geraet && (abbruch || d.aufBuehne)) {
    S.geraete.push(d.geraet); // Abbruch oder belegter Platz: Originalposition behalten.
  } else if(d.geraet) { legeTeilZurueck(d.typ); }
  verbinde(); baueKiste();baustandSichern();
}
hoere(document,'pointermove', (ev) => {
  if (vorgemerkt && vorgemerkt.pointerId === ev.pointerId) {
    const p = vorgemerkt, dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    if (Math.hypot(dx, dy) < 8) return;
    if (p.quelle === 'kiste' && ev.pointerType === 'touch' && Math.abs(dx) > Math.abs(dy) * 2 && Math.abs(dy) < 12) { vorgemerkt = null; return; }
    vorgemerkt = null; p.target.setPointerCapture?.(ev.pointerId); beginneDrag(p.typ, p.quelle, p.geraet, ev, p.greifpunkt);
  }
  if (S.drag && S.drag.pointerId === ev.pointerId) { ev.preventDefault(); bewegeDrag(ev); }
}, { passive: false });
// iOS Safari scrollt sonst die Seite und bricht das Ziehen aus der Teilekiste mit pointercancel ab.
// Nur waagerechtes Wischen bleibt Scrollen der Teilekiste.
hoere(document,'touchmove', ev => {
  if (S.drag) { ev.preventDefault(); return; }
  if (vorgemerkt?.quelle !== 'kiste' || !ev.touches[0]) return;
  const dx = ev.touches[0].clientX - vorgemerkt.x, dy = ev.touches[0].clientY - vorgemerkt.y;
  if (!(Math.abs(dx) > Math.abs(dy) * 2 && Math.abs(dy) < 12)) ev.preventDefault();
}, { passive: false });
hoere(document,'pointerup', ev => {
  if (vorgemerkt?.pointerId === ev.pointerId) { geraeteInfo(vorgemerkt.typ, vorgemerkt.geraet); vorgemerkt = null; }
  if (S.drag?.pointerId === ev.pointerId) endeDrag();
});
hoere(document,'pointercancel', ev => {
  if (vorgemerkt?.pointerId === ev.pointerId) vorgemerkt = null;
  if (S.drag?.pointerId === ev.pointerId) endeDrag(true);
});

canvas.addEventListener('pointerdown', (ev) => {
  const [x, y] = zuBuehne(ev.clientX, ev.clientY);
  const g=[...S.geraete].reverse().find(g=>{if(GERAETE[g.typ].passiv)return schieneGetroffen(g,x,y);if(['lampe','ventilator','glocke'].includes(g.typ)){const b=grenzen(g);return x>b.x0-10&&x<b.x1+10&&y>b.y0-10&&y<b.y1+10;}const [lx,ly]=lokal(g,x,y),[w,h]=GERAETE[g.typ].box;return Math.abs(lx)<(GERAETE[g.typ].passiv?(g.laenge||260)/2:w/2)+10&&Math.abs(ly)<Math.max(22,h/2);});
  if (!g) {ev.preventDefault();beginneBlick(ev);return;} ev.preventDefault();
  if(g.fest||!['bau','blockade'].includes(S.modus)){waehleTeil(g);return;}
  vormerken(g.typ, 'buehne', g, ev);
});

// Werkzeuge sitzen am ausgewählten Teil. Positionen und Schienenenden sind stufenlos.
function bauMoment(){return {geraete:structuredClone(S.geraete),kiste:[...S.kiste],bindungen:structuredClone(S.level.bindungen??[])};}
function merkeBau(){S.undo??=[];S.undo.push(bauMoment());if(S.undo.length>30)S.undo.shift();}
function baustandSichern(verlauf=false){if(S.level.schau)return;freieWahlAktualisieren();if(!verlauf)S.redo=[];diagrammNotizenAnwenden();bedienungAktualisieren();try{ablage.setItem('em-16-bau-'+S.level.id,JSON.stringify({einzelMurmel:!!S.level.einzelMurmel,version:S.level.version??1,geraete:S.geraete,kiste:S.kiste,bindungen:S.level.bindungen,quelle:S.level.quelle,ziel:S.level.ziel}));}catch{}}
function abwaehlen(){S.auswahl=null;$('#werkzeug').hidden=true;for(const i of [0,1,2])$('#griff-'+i).hidden=true;}
const richtbar=g=>g.typ!=='windrad'||g.windBetrieb==='wind';
function waehleTeil(g){S.auswahl=g;$('#drehen .knopf-text').textContent=g.typ==='windrad'?'Windrichtung':'Drehen';$('#drehen').setAttribute('aria-label',g.typ==='windrad'?'Windrichtung einstellen':'Teil drehen');$('#drehen').title=g.typ==='windrad'?'Windrichtung um 90° ändern · für freie Richtung ziehen':'90° drehen · zum freien Drehen ziehen';$('#spiegeln').hidden=GERAETE[g.typ].spiegelbar===false;$('#drehen').hidden=GERAETE[g.typ].drehbar===false;$('#werkzeug').hidden=g.fest||!['bau','blockade'].includes(S.modus);$('#werkzeug').setAttribute('aria-label',GERAETE[g.typ].name+' bearbeiten');positioniereWerkzeug();}
function positioniereWerkzeug(){const g=S.auswahl;if(!g)return;$('#drehen').hidden=GERAETE[g.typ].drehbar===false||!richtbar(g);$('#spiegeln').hidden=GERAETE[g.typ].spiegelbar===false||!richtbar(g);const w=$('#werkzeug'),b=grenzen(g),[x,oben]=zuBildschirm(g.x,b.y0),[,unten]=zuBildschirm(g.x,b.y1),wrap=$('#buehne');
 w.style.left=Math.max(8,Math.min(wrap.clientWidth-w.offsetWidth-8,x-w.offsetWidth/2))+'px';
 const hoehe=w.offsetHeight||58;
 w.style.top=Math.max(6,Math.min(wrap.clientHeight-hoehe-6,oben>=hoehe+12?oben-hoehe-10:unten+26))+'px';
 for(const i of [0,1,2]){const griff=$('#griff-'+i);griff.hidden=!GERAETE[g.typ].passiv||(i===2&&!['kurve','rampe'].includes(g.typ))||g.fest||!['bau','blockade'].includes(S.modus);if(!griff.hidden){const p=punkt(g,i===2?kurvenKontrolle(g):[(i===0?-1:1)*(g.laenge||260)/2,0]),q=zuBildschirm(...p);griff.style.left=q[0]-22+'px';griff.style.top=q[1]-22+'px';}}}

function zeichneAuswahl(cx,g){if(!['bau','blockade'].includes(S.modus))return;const b=grenzen(g);cx.save();cx.strokeStyle=werkstatt()?'#236759':'#72dacf';cx.lineWidth=2;cx.setLineDash([8,5]);cx.strokeRect(b.x0-8,b.y0-8,b.x1-b.x0+16,b.y1-b.y0+16);if(['kurve','rampe'].includes(g.typ)&&!g.fest){const c=punkt(g,kurvenKontrolle(g));cx.globalAlpha=.45;cx.beginPath();cx.moveTo(...punkt(g,[-(g.laenge||260)/2,0]));cx.lineTo(...c);cx.lineTo(...punkt(g,[(g.laenge||260)/2,0]));cx.stroke();}cx.restore();}
function aendern(fn){if(!S.auswahl||S.auswahl.fest||S.modus!=='bau')return;merkeBau();fn(S.auswahl);verbinde();positioniereWerkzeug();baustandSichern();}
function initWerkzeuge(){
 $('#spiegeln').onclick=()=>{if(S.auswahl&&richtbar(S.auswahl)&&GERAETE[S.auswahl.typ].spiegelbar!==false)aendern(g=>g.spiegel=!g.spiegel);};
 const drehen=$('#drehen');let rotation=null,gezogen=false;
 drehen.onpointerdown=ev=>{if(!S.auswahl||!richtbar(S.auswahl)||S.auswahl.fest||GERAETE[S.auswahl.typ].drehbar===false||S.modus!=='bau')return;const g=S.auswahl,p=zuBuehne(ev.clientX,ev.clientY),[cx,cy]=g.typ==='windrad'?[g.x,g.y-12]:['lampe','ventilator'].includes(g.typ)?kopfpunkt(g,kopfgelenk(g)):[g.x,g.y];rotation={g,cx,cy,x:ev.clientX,y:ev.clientY,winkel:g.drehung||0,start:Math.atan2(p[1]-cy,p[0]-cx),aktiv:false};gezogen=false;drehen.setPointerCapture(ev.pointerId);};
 drehen.onpointermove=ev=>{if(!rotation)return;const r=rotation;if(!r.aktiv){if(Math.hypot(ev.clientX-r.x,ev.clientY-r.y)<6)return;merkeBau();r.aktiv=true;gezogen=true;}const p=zuBuehne(ev.clientX,ev.clientY),delta=Math.atan2(p[1]-r.cy,p[0]-r.cx)-r.start;r.g.drehung=r.winkel+Math.atan2(Math.sin(delta),Math.cos(delta));verbinde();positioniereWerkzeug();};
 drehen.onpointerup=()=>{if(rotation?.aktiv)baustandSichern();rotation=null;setTimeout(()=>gezogen=false,0);};
 drehen.onpointercancel=()=>{if(rotation?.aktiv){rotation.g.drehung=rotation.winkel;S.undo.pop();verbinde();positioniereWerkzeug();}rotation=null;gezogen=false;};
 drehen.onclick=()=>{if(!gezogen&&S.auswahl&&richtbar(S.auswahl)&&GERAETE[S.auswahl.typ].drehbar!==false)aendern(g=>g.drehung=((g.drehung||0)+Math.PI/2)%(Math.PI*2));};
 $('#teil-loeschen').onclick=()=>{if(!S.auswahl||S.auswahl.fest)return;merkeBau();legeTeilZurueck(S.auswahl.typ);S.geraete=S.geraete.filter(g=>g!==S.auswahl);S.auswahl=null;$('#werkzeug').hidden=true;for(const i of [0,1,2])$('#griff-'+i).hidden=true;verbinde();baueKiste();baustandSichern();};
 for(const [id,von,nach]of [['undo','undo','redo'],['redo','redo','undo']])$('#'+id).onclick=()=>{
  const stand=S[von]?.pop();if(!stand)return;(S[nach]??=[]).push(bauMoment());stopp();
  S.geraete=stand.geraete;S.kiste=stand.kiste;S.level.bindungen=stand.bindungen;abwaehlen();verbinde();baueKiste();baustandSichern(true);
 };
 for(const i of [0,1,2]){
  const b=$('#griff-'+i);let grip=null;
  b.onpointerdown=ev=>{const g=S.auswahl;if(!g||g.fest||!['bau','blockade'].includes(S.modus))return;ev.preventDefault();merkeBau();grip={g,other:punkt(g,[(i===0?1:-1)*(g.laenge||260)/2,0])};b.setPointerCapture(ev.pointerId);};
  b.onpointermove=ev=>{if(!grip)return;const p=zuBuehne(ev.clientX,ev.clientY);
   if(i===2)grip.g.kontrollpunkt=lokal(grip.g,...p);
   else{const link=naechsterSchienenAnschluss(p,S.geraete,24/skala,grip.g.id),ende=link?.p??p;grip.g.anhaftungen??=[null,null];grip.g.anhaftungen[i]=link?{id:link.id,anschluss:link.anschluss}:null;setzeSchienenEnden(grip.g,i===0?ende:grip.other,i===0?grip.other:ende);}
   positioniereWerkzeug();verbinde();};
  b.onpointerup=()=>{if(!grip)return;grip=null;baustandSichern();};
  b.onpointercancel=()=>{if(!grip)return;grip=null;const prev=S.undo?.pop();if(prev){S.geraete=prev.geraete;S.kiste=prev.kiste;abwaehlen();verbinde();}};
 }

}

// ───────────────────────── Energieflussdiagramm ─────────────────────────
const DG = $('#dg-band');
const ENERGIE_AUSWAHL = ['elektrisch', 'thermisch', 'bewegung', 'strahlung', 'chemisch', 'spann', 'hoehe', 'schall'];
let dgLayoutFrame = 0;
let energieDrag = null;
function liveDiagramm(){
 S.live=liveZuordnung(S);if($('#dg').hidden)return;
 for(const {g,el}of S.dg.glieder)el.classList.toggle('aktuell',g.id===S.live.glied);
 for(const p of DG.querySelectorAll('.dg-fluss')){p.style.opacity=S.live.wege.has(p.dataset.von)?'1':'0';p.style.strokeDashoffset=String(-(S.flussZeit||0)*80);const g=S.geraete.find(g=>g.id===p.dataset.von.replace(/-entladen$/,''));p.style.opacity=String(S.live.wege.has(p.dataset.von)?Math.sqrt(g?.leistung??1):0);p.style.strokeDashoffset=String(-(g?.flussZeit??S.flussZeit??0)*80);p.style.strokeWidth=String(3*(.2+.8*Math.sqrt((g?.leistung??1)*(S.umgebung?g?.energieWeiter??1:1))));}
 if(S.ansicht==='beides'&&S.folge&&S.live.glied){S.folgeSchluessel=S.live.glied;folgeStation();}
}
function folgeStoppen(){S.folge=false;$('#folge-anzeige').setAttribute('aria-pressed','false');}
function folgeStation(){
 const g=S.geraete.find(g=>g.id===S.live?.geraet),wrap=$('#buehne');
 if(g){const b=grenzen(g),[x0,y0]=zuBildschirm(b.x0-18,b.y0-18),[x1,y1]=zuBildschirm(b.x1+18,b.y1+18);if(x0<0)offX-=x0;else if(x1>wrap.clientWidth)offX-=x1-wrap.clientWidth;if(y0<0)offY-=y0;else if(y1>wrap.clientHeight)offY-=y1-wrap.clientHeight;zeichneAnsicht();}
 const el=S.dg.glieder.find(x=>x.g.id===S.live?.glied)?.el,scroll=$('#dg-wrap');if(el){const a=el.querySelector('.dg-box').getBoundingClientRect(),r=scroll.getBoundingClientRect();if(a.top<r.top+8)scroll.scrollTop+=a.top-r.top-8;else if(a.bottom>r.bottom-8)scroll.scrollTop+=a.bottom-r.bottom+8;}
}
function waehleAnsicht(wert){
 if(!['maschine','diagramm','beides'].includes(wert))return;
 beendeEnergieDrag(null,true);schliesseEnergieAuswahl();sterneSchliessen();
 if(wert==='beides'&&S.ansicht!==wert){S.folge=true;S.folgeSchluessel=null;}
 S.ansicht=wert;wurzel.dataset.ansicht=wert;
 $('#dg').hidden=wert==='maschine';$('#buehne').hidden=wert==='diagramm';$('#kiste-wrap').hidden=wert==='diagramm';
 for(const [id,ans]of [['dg-zu','maschine'],['ansicht-diagramm','diagramm'],['ansicht-beides','beides']])$('#'+id).setAttribute('aria-pressed',String(wert===ans));
 bedienungAktualisieren();passeAn();dgAnordnen();
}
function oeffneDiagramm(){waehleAnsicht(S.ansicht==='beides'?'beides':'diagramm');}
function schliesseDiagramm(fokus=true){waehleAnsicht('maschine');if(fokus)$('#dg-zu').focus({preventScroll:true});}
function zielSchluessel(z){
 if(z.art==='umgebung')return UMGEBUNG_NOTIZ;
 const index=S.dg.glieder.findIndex(x=>z.art==='speicher'?x.el.contains(z.el):x.el.nextElementSibling===z.el);
 return notizSchluessel(S.dg.glieder.map(x=>x.g),index,z.art,z.soll,z.el.classList.contains('letzter'));
}
function diagrammNotizenSichern(){
 const n=S.diagrammNotizen??={labels:{},verluste:{}};
 for(const z of S.dg.ziele){const key=zielSchluessel(z);if(key&&z.ist)n.labels[key]=z.ist;}
 merke('em-diagramm-'+S.level.id,n);
}
function diagrammStellePasst(z){
 if(z.art==='umgebung')return true;
 const index=S.dg.glieder.findIndex(x=>z.art==='speicher'?x.el.contains(z.el):x.el.nextElementSibling===z.el);
 const g=S.dg.glieder[index]?.g;if(!g)return false;
 const basis=id=>id.replace(/-entladen$/,'');
 const echt=g=>S.geraete.find(x=>x.id===basis(g.id));
 const von=echt(g);
 if(von&&g.typ!=='pumpwerk'&&von.typ!==g.typ)return false;
 if(!von&&!['murmel','luft'].includes(g.typ))return false;
 if(z.art==='speicher'||!von)return true;
 const nach=S.dg.glieder.slice(index+1).map(x=>echt(x.g)).find(Boolean);
 if(!nach||nach===von)return true;
 // Murmelkontakte ergeben sich erst während des Laufs. Wandlerverbindungen
 // lassen sich schon beim Umbauen prüfen, einschließlich der gebündelten Pumpe.
 if(GERAETE[von.typ].weg==='kugel')return true;
 let v=S.verbindungen.find(v=>v.von.id===von.id),besucht=new Set();
 while(v?.nach&&v.nach.typ==='pumpe'&&!besucht.has(v.nach.id)){besucht.add(v.nach.id);v=S.verbindungen.find(w=>w.von.id===v.nach.id);}
 return v?.nach?.id===nach.id;
}
function diagrammNotizenAnwenden(){
 const n=S.diagrammNotizen;if(!n)return;
 for(const z of S.dg.ziele){const key=zielSchluessel(z),k=key&&n.labels[key];
  if(k&&ENERGIE[k]&&diagrammStellePasst(z)){if(z.ist!==k)setzeLabel(z,k,true);}
  else if(z.ist){z.ist=null;z.el.querySelector('b').textContent='?';z.el.classList.remove('gesetzt','richtig','falsch');z.el.removeAttribute('style');z.el.setAttribute('aria-label',z.art==='speicher'?'Speicher beschriften':'Pfeil beschriften');}
 }
 dgFortschritt();
}
function diagrammZeichnen(eintraege){
 const modus=S.modus;beendeEnergieDrag(null,true);schliesseEnergieAuswahl();dgLeeren();
 S.diagrammEintraege=[...eintraege];
 for(const e of eintraege){if(e.art==='station')dgBox(e.g);else dgPfeil(e.energie,e.letzter,e.aktion);}
 diagrammNotizenAnwenden();dgModus(modus);
}
function diagrammEreignis(e){
 S.diagrammLauf??=[];
 // Der offene Trichter führt die Murmel nur weiter; er ist kein eigener Wandler.
 if(e.art==='station'&&e.g.typ==='fang'){
  if(S.diagrammLauf.at(-1)?.art==='pfeil')S.diagrammLauf.pop();
  diagrammZeichnen(S.diagrammLauf);return;
 }
 // Laden und Entladen gehören zum selben Speicher in einer durchgehenden Kette.
 if(e.art==='station'&&e.g.id.endsWith('-entladen')&&S.diagrammLauf.some(x=>x.art==='station'&&x.g.id===e.g.id.replace(/-entladen$/,'')))return;
 S.diagrammLauf.push(e);
 const index=S.diagrammLauf.length-1,alt=S.diagrammEintraege?.[index];
 if(gleicherEintrag(alt,e)){
  S.diagrammEintraege[index]=e;
  if(e.art==='station'){const i=S.diagrammLauf.filter(x=>x.art==='station').length-1;S.dg.glieder[i].g=e.g;}
 }else diagrammZeichnen(S.diagrammLauf);
}
function diagrammAbschliessen(){
 if(S.diagrammEintraege?.length!==S.diagrammLauf?.length)diagrammZeichnen(S.diagrammLauf??[]);
 diagrammNotizenAnwenden();
}
function dgLeeren() { DG.innerHTML = ''; S.dg = { glieder: [], ziele: [], auswahlZiel: null, auswahlChip: null, verluste: new Set() }; dgModus('bau'); }
function dgZiel(el, soll, art) { const z = { el, soll, art, ist: null }; S.dg.ziele.push(z); el.dataset.ziel = S.dg.ziele.length - 1; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', art==='umgebung'?'Pfeil in die Umgebung beschriften':`${art === 'speicher' ? 'Speicher' : 'Pfeil'} ${S.dg.ziele.length} beschriften`); el.addEventListener('click', () => waehleZiel(z)); return z; }
function dgScroll() { dgAnordnen(); }
function dgAnordnen() {
  if($('#dg').hidden)return;
  const breite = $('#dg-wrap').clientWidth;
  const spalten = Math.max(1, Math.min(4, Math.floor((breite-36) / 250), S.dg.glieder.length || 1));
  DG.style.setProperty('--dg-spalten', spalten);
  DG.style.setProperty('--dg-breite', `${spalten*250}px`);
  let row=1,col=0,phase=null;
  S.dg.glieder.forEach(({el,g},i)=>{
    if(g.phase!==phase){if(i){if(col)row++;col=0;}phase=g.phase;const kopf=el.querySelector('.dg-phase');if(kopf)kopf.textContent=g.phasenText||'';}
    el.style.gridColumn=col*2+1;el.style.gridRow=row;
    const p=el.nextElementSibling;if(p?.classList.contains('dg-pfeil')){p.style.gridColumn=col*2+2;p.style.gridRow=row;p.classList.toggle('fortsetzung',col===spalten-1&&i<S.dg.glieder.length-1);}
    col++;if(col===spalten){row++;col=0;}
  });
  dgFortschritt();
  cancelAnimationFrame(dgLayoutFrame);
  dgLayoutFrame = requestAnimationFrame(dgVerbinden);
}
function dgVerbinden() {
  if ($('#dg').hidden || !S.dg.glieder.length) return;
  const ns='http://www.w3.org/2000/svg';
  let svg=DG.querySelector('.dg-verbindungen');
  if(!svg) { svg=document.createElementNS(ns,'svg');svg.classList.add('dg-verbindungen');svg.setAttribute('aria-hidden','true');DG.prepend(svg); }
  svg.replaceChildren();
  const band=DG.getBoundingClientRect();
  svg.setAttribute('viewBox',`0 0 ${band.width} ${band.height}`);
  const boxen=S.dg.glieder.map(({el})=>el.querySelector('.dg-box').getBoundingClientRect());
  S.dg.glieder.forEach(({g,el},i)=>{
    const p=el.nextElementSibling;if(!p?.classList.contains('dg-pfeil'))return;
    const a=boxen[i],b=boxen[i+1],label=p.getBoundingClientRect();
    const start=[a.right-band.left,(a.top+a.bottom)/2-band.top];
    let punkte;
    if(b && Math.abs(a.top-b.top)<2) punkte=[start,[b.left-band.left,(b.top+b.bottom)/2-band.top]];
    else if(b) {
      const zeilenEnde=Math.max(...S.dg.glieder.slice(0,i+1).filter((_,j)=>Math.abs(boxen[j].top-a.top)<2).map(({el})=>el.getBoundingClientRect().bottom));
      const y=(zeilenEnde+b.top)/2-band.top;
      punkte=[start,[band.width+10,start[1]],[band.width+10,y],[-10,y],[-10,(b.top+b.bottom)/2-band.top],[b.left-band.left,(b.top+b.bottom)/2-band.top]];
    } else punkte=[start,[label.right-band.left-4,start[1]]];
    const farbe=getComputedStyle(p).color;
    const path=document.createElementNS(ns,'path');
    path.classList.add('dg-verbindung');path.dataset.von=g.id;path.dataset.nach=S.dg.glieder[i+1]?.g.id ?? 'umgebung';
    path.setAttribute('d',punkte.map((p,i)=>`${i?'L':'M'}${p[0]} ${p[1]}`).join(' '));
    path.setAttribute('fill','none');path.setAttribute('stroke',farbe);path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linejoin','round');svg.append(path);
    path.classList.toggle('ausgewaehlt',p.classList.contains('an')||p.classList.contains('drop-ziel'));
    const fluss=path.cloneNode();fluss.classList.replace('dg-verbindung','dg-fluss');fluss.classList.remove('ausgewaehlt');fluss.setAttribute('stroke','#54b8ae');fluss.setAttribute('stroke-width','3');fluss.setAttribute('stroke-dasharray','8 12');svg.append(fluss);
    const ende=punkte.at(-1),vorher=punkte.at(-2),winkel=Math.atan2(ende[1]-vorher[1],ende[0]-vorher[0])*180/Math.PI;
    const spitze=document.createElementNS(ns,'path');spitze.setAttribute('d','M0 0L-9 -4L-6 0L-9 4Z');spitze.setAttribute('fill',farbe);spitze.setAttribute('transform',`translate(${ende.join(' ')}) rotate(${winkel})`);svg.append(spitze);
  });
}
function dgFortschritt() {
  $('#dg-leer').hidden=S.dg.glieder.length>0;
  $('#dg-fortschritt').textContent = S.modus === 'beschriften' ? (o=>`${o.filter(z=>z.ist).length} / ${o.length} beschriftet`)(S.dg.ziele.filter((z,i,alle)=>z.art!=='umgebung'||alle.findIndex(x=>x.art==='umgebung')===i)) : S.modus === 'fertig' ? 'Beide Sterne erreicht' : '';
}
function dgBox(g) {
  const d = {...GERAETE[g.typ],...(g.speichert?{speicher:true,speichert:g.speichert}:{})};
  const glied = document.createElement('div'); glied.className = 'dg-glied';
  const b = document.createElement('div'); b.className = 'dg-box' + (d.speicher ? ' speicher' : ''); b.dataset.id = g.id;
  const name = d.diagrammName ?? d.name;
  b.setAttribute('role','group');b.setAttribute('aria-label',name);
  b.dataset.nummer = S.dg.glieder.length+1;
  const n=document.createElement('span');n.textContent=name;b.append(n);
  if(g.phasenText&&!S.dg.glieder.some(x=>x.g.phase===g.phase)){const h=document.createElement('small');h.className='dg-phase';h.textContent=g.phasenText;glied.append(h);}
  glied.append(b);
  if (d.speicher) { const sp = document.createElement('div'); sp.className = 'dg-speicher'; sp.innerHTML = '<small>speichert</small> <b>?</b>'; glied.append(sp); dgZiel(sp, d.speichert, 'speicher'); }
  // Alle Pfeile in die Umgebung tragen dieselbe Energieart. Wer einen beschriftet, beschriftet sie deshalb gemeinsam.
  if(S.umgebung&&gibtAnUmgebung(g.typ)){
    const vl=document.createElement('div');vl.className='dg-verlust';vl.innerHTML='<svg viewBox="0 0 40 34" width="40" height="34" aria-hidden="true"><path d="M6 2 v18 q0 8 8 8 h12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M24 22l12 6-12 6z" fill="currentColor"/></svg><span><b>?</b><i>Umgebung</i></span>';
    glied.append(vl);dgZiel(vl,'thermisch','umgebung');
  }
  DG.append(glied); S.dg.glieder.push({ g, el: glied }); dgScroll();
}
function dgPfeil(energie, letzter = false, aktion=null) {
  const p = document.createElement('div'); p.className = 'dg-pfeil' + (letzter ? ' letzter' + (S.umgebung ? '' : ' ohne-umgebung') : '');
  p.innerHTML = '<b>?</b>';
  DG.append(p);if(aktion){p.dataset.aktion=aktion;p.classList.add('gesetzt','dg-heben');p.innerHTML='<b>'+energieIcon('hoehe')+'<small>hebt</small></b>';p.title='Der Aufzug hebt die Murmel. Dabei nimmt ihre Höhenenergie zu.';}else dgZiel(p, energie, 'pfeil'); dgScroll();
}
function dgKreuz() { const x = document.createElement('div'); x.className = 'dg-kreuz'; x.textContent = '✕'; DG.append(x); dgScroll(); }
function sterneSchliessen(){
 $('#sterne-info').hidden=true;$('#sterne').setAttribute('aria-expanded','false');
}
function bedienungAktualisieren(m=S.modus){
 const imDiagramm=S.ansicht!=='maschine';
 const baut=m==='bau'||m==='blockade',erreicht=['beschriften','fertig'].includes(m),fertig=m==='fertig';
 const weiter=erreicht&&S.sterne[1]&&kommtNoch();
 const start=$('#start'),diagramm=$('#dg-auf'),next=$('#erfolg-next');
 wurzel.dataset.modus=m;freieWahlAktualisieren();
 const hatLauf=!!S.engine,laeuft=hatLauf&&m!=='blockade';
 start.disabled=false;knopf(start,hatLauf?'neustart':'start',hatLauf?'Neu starten':'Maschine starten',true);
 $('#reset').disabled=!hatLauf;knopf($('#reset'),'stopp','Stopp',true);
 $('#leeren').disabled=!baut;knopf($('#leeren'),'leeren','Aufbau zurücksetzen',true);
 $('#undo').disabled=!baut||!S.undo?.length;knopf($('#undo'),'undo','Rückgängig',true);
 $('#redo').disabled=!baut||!S.redo?.length;knopf($('#redo'),'redo','Wiederholen',true);
 $('#pause').disabled=!laeuft;knopf($('#pause'),S.pause?'start':'pause',S.pause?'Fortsetzen':'Pause',true);
 $('#pumpe-aus').disabled=![...(S.engine?.pumpAntriebe?.values()??[])].some(a=>a.quelle.typ!=='hochbehaelter');knopf($('#pumpe-aus'),'pumpe','Pumpe ausschalten',true);
 $('#pause').setAttribute('aria-pressed',String(!!S.pause));
 $('#folge-anzeige').disabled=S.ansicht!=='beides'||!hatLauf;$('#folge-anzeige').setAttribute('aria-pressed',String(S.folge));knopf($('#folge-anzeige'),'folgen','Aktueller Station folgen',true);
 diagramm.disabled=!erreicht;knopf(diagramm,'diagramm','Diagramm beschriften',true);
 const pruefbar=imDiagramm&&m==='beschriften';
 $('#pruefen').disabled=!pruefbar;knopf($('#pruefen'),'pruefen','Diagramm prüfen',true);
 $('#export').disabled=!S.sterne[1];knopf($('#export'),'speichern','PNG sichern',true);
 next.disabled=!weiter;next.classList.toggle('wartet',!weiter);diagramm.classList.toggle('wartet',weiter);
 knopf(next,'weiter',wirt.weiterText??'Nächstes Level',true);
 const haupt=baut?start:m==='lauf'?null:fertig&&weiter?next:!imDiagramm?diagramm:pruefbar?$('#pruefen'):null;
 for(const el of wurzel.querySelectorAll('#hauptaktionen button, .dg-aktionen button')){el.classList.toggle('primaer',el===haupt);el.classList.remove('nebenaktion');el.style.order='';}
 $('#dg-etappe').textContent=fertig?'★★ · Level geschafft':'★☆ · Zweiter Stern: Energiearten beschriften';
 if(m==='lauf'||m==='bau'||m==='blockade')$('#dg-etappe').textContent=m==='bau'?'Baue eine Energieübertragungskette':'Live · Energiefluss deiner Maschine';

}
function dgModus(m) {
  if(m !== 'beschriften') { beendeEnergieDrag(null,true); schliesseEnergieAuswahl(); }
  const txt = { bau: 'Entsteht beim Lauf deiner Maschine. Danach bist du mit dem Beschriften dran.', lauf: 'Schau zu: Kästchen für jeden Wandler, ein Pfeil für jede Übertragung.', blockade: 'Die Kette stockt am Kreuz. Du kannst deine Teile direkt verschieben.',
    beschriften: 'Tippe einen Pfeil oder Speicher an und wähle die Energieart. Du kannst die Symbole auch aus der Leiste ziehen.',

    fertig: 'Deine Maschine und dein Diagramm sind fertig.' };
  wurzel.dataset.modus = m;
  $('#export').disabled = !['fertig'].includes(m);
  $('#dg-auf').disabled = !['beschriften', 'fertig'].includes(m);
  $('#dg-text').textContent = (txt[m] ?? txt.bau)+(m==='beschriften'&&S.dg.ziele.some(z=>z.art==='umgebung')?' Die abknickenden Pfeile führen in die Umgebung und bekommen gemeinsam eine Energieart.':'');
  $('#chips').hidden = m !== 'beschriften'; $('#pruefen').disabled = m !== 'beschriften';
  dgFortschritt();bedienungAktualisieren(m);
}
function energieKarte(k){return `${energieIcon(k)}<small>${ENERGIE_KURZ[k]}</small>`;}
function baueChips() {
  const c = $('#chips'); c.innerHTML = '';
  for (const k of ENERGIE_AUSWAHL) {
    const e = ENERGIE[k];
    const b = document.createElement('button'); b.className = 'chip'; b.dataset.energie = k; b.style.setProperty('--f', e.farbe); b.style.setProperty('--akzent', ENERGIE_AKZENT[k]); b.setAttribute("aria-label",e.name);b.innerHTML = energieKarte(k);
    b.addEventListener('click', (ev) => { if(ev.detail===0 || performance.now()>(b.dragKlickBis??0))waehleChip(k, b); });
    b.addEventListener('pointerdown',ev=>{
      if(S.modus!=='beschriften' || !ev.isPrimary || ev.button!==0)return;
      b.dragKlickBis=0;
      energieDrag={k,quelle:b,pointerId:ev.pointerId,x:ev.clientX,y:ev.clientY,aktiv:false,ziel:null};
      b.setPointerCapture(ev.pointerId);
    });
    b.addEventListener('pointermove',bewegeEnergieDrag);
    b.addEventListener('pointerup',ev=>beendeEnergieDrag(ev));
    b.addEventListener('pointercancel',ev=>beendeEnergieDrag(ev,true));
    b.addEventListener('lostpointercapture',ev=>beendeEnergieDrag(ev,true));
    c.append(b);
  }
}
function schliesseEnergieAuswahl(fokus = false) {
  const z = S.dg.auswahlZiel;
  $('#energie-auswahl').hidden = true;
  S.dg.auswahlZiel = null;
  S.dg.ziele.forEach(o => o.el.classList.remove('an'));
  if(fokus)z?.el.focus({preventScroll:true});
  dgAnordnen();
}
function oeffneEnergieAuswahl(z) {
  const pop = $('#energie-auswahl');
  const liste = pop.querySelector('.energie-auswahl-liste');
  liste.replaceChildren();
  for(const k of ENERGIE_AUSWAHL) {
    const e = ENERGIE[k];
    const b = document.createElement('button');
    b.className = 'energie-option'; b.dataset.auswahlEnergie = k;
    b.style.setProperty('--f',e.farbe); b.style.setProperty('--akzent',ENERGIE_AKZENT[k]);
    b.setAttribute('aria-pressed',String(z.ist === k));
    b.setAttribute('aria-label',e.name);
    b.innerHTML = energieKarte(k);
    b.addEventListener('click',()=>{setzeLabel(z,k);});
    liste.append(b);
  }
  pop.hidden = false;
  dgAnordnen();
  requestAnimationFrame(()=>z.el.scrollIntoView({block:'nearest',inline:'nearest'}));
  (liste.querySelector('[aria-pressed="true"]') ?? liste.firstElementChild).focus({preventScroll:true});
}
function energieZielBei(x,y) {
  const hit=blatt.elementFromPoint(x,y);
  const el=hit?.closest('[data-ziel]') ?? hit?.closest('.dg-box.speicher')?.parentElement.querySelector('.dg-speicher');
  return S.dg.ziele.find(z=>z.el===el) ?? null;
}
function bewegeEnergieDrag(ev) {
  const d=energieDrag;if(!d || ev.pointerId!==d.pointerId)return;
  if(!d.aktiv && Math.hypot(ev.clientX-d.x,ev.clientY-d.y)<6)return;
  if(!d.aktiv) {
    d.aktiv=true;d.quelle.classList.add('wird-gezogen');
    schliesseEnergieAuswahl();
    S.dg.auswahlChip=null;S.dg.auswahlZiel=null;
    $('#chips').querySelectorAll('.an').forEach(el=>el.classList.remove('an'));
    S.dg.ziele.forEach(z=>z.el.classList.remove('an'));
  }
  ev.preventDefault();
  const ghost=$('#energie-ghost');ghost.innerHTML=`${energieIcon(d.k)}<span>${ENERGIE[d.k].name}</span>`;ghost.hidden=false;
  ghost.style.left=Math.max(95,Math.min(window.innerWidth-95,ev.clientX))+'px';ghost.style.top=ev.clientY-55+'px';
  const vorher=d.ziel;d.ziel?.el.classList.remove('drop-ziel');d.ziel=energieZielBei(ev.clientX,ev.clientY);d.ziel?.el.classList.add('drop-ziel');
  if(vorher!==d.ziel)dgVerbinden();
  ghost.classList.toggle('passend',!!d.ziel);
}
function beendeEnergieDrag(ev,abbruch=false) {
  const d=energieDrag;if(!d || (ev && ev.pointerId!==d.pointerId))return;
  energieDrag=null;d.ziel?.el.classList.remove('drop-ziel');dgVerbinden();d.quelle.classList.remove('wird-gezogen');$('#energie-ghost').hidden=true;
  if(d.aktiv) {
    d.quelle.dragKlickBis=performance.now()+500;
    const ziel=!abbruch && ev && S.modus==='beschriften' ? energieZielBei(ev.clientX,ev.clientY) : null;
    if(ziel)setzeLabel(ziel,d.k);
  }
  if(d.quelle.hasPointerCapture(d.pointerId))d.quelle.releasePointerCapture(d.pointerId);
}
function waehleZiel(z) {
  if (S.modus !== 'beschriften') return;
  if (S.dg.auswahlChip) { setzeLabel(z, S.dg.auswahlChip); S.dg.auswahlChip = null; $('#chips').querySelectorAll('.chip').forEach((c) => c.classList.remove('an')); return; }
  S.dg.auswahlZiel = z; S.dg.ziele.forEach((o) => o.el.classList.toggle('an', o === z));
  oeffneEnergieAuswahl(z);
}
function waehleChip(k, el) {
  if (S.modus !== 'beschriften') return;
  if (S.dg.auswahlZiel) { setzeLabel(S.dg.auswahlZiel, k); S.dg.auswahlZiel = null; S.dg.ziele.forEach((o) => o.el.classList.remove('an')); return; }
  S.dg.auswahlChip = k; $('#chips').querySelectorAll('.chip').forEach((c) => c.classList.toggle('an', c === el));
}
function setzeLabel(z, k, still=false) {
  if(z.art==='umgebung'&&!still)for(const o of S.dg.ziele)if(o!==z&&o.art==='umgebung')setzeLabel(o,k,true);
  if(!still&&!$('#energie-auswahl').hidden)schliesseEnergieAuswahl(true);
  z.ist = k; const b = z.el.querySelector('b'); b.innerHTML=`${energieIcon(k)}<small>${ENERGIE_KURZ[k]}</small>`; b.style.setProperty('--f', ENERGIE[k].farbe); z.el.style.color = werkstatt() ? ENERGIE_AKZENT[k] : ENERGIE[k].farbe; z.el.setAttribute('aria-label', `${z.art === 'speicher' ? 'Speichert' : 'Überträgt'} ${ENERGIE[k].name}, ändern`); z.el.classList.remove('falsch', 'richtig'); z.el.classList.add('gesetzt'); if(!still){Audio.klick();diagrammNotizenSichern();}
  dgFortschritt();
  dgVerbinden();
}
function pruefe() {
  if (S.modus === 'beschriften') {
    let alle = true;
    for (const z of S.dg.ziele) { const ok = z.ist === z.soll; z.el.classList.toggle('richtig', ok); z.el.classList.toggle('falsch', !ok); if (!ok) alle = false; }
    wirt.ereignis?.('pruefung',{richtig:alle});
    if (alle) { S.sterne[1] = true; zeigeSterne(); speichereSterne(); S.modus = 'fertig'; dgModus('fertig'); Audio.ding(); }
    else { Audio.brumm(); $('#dg-text').textContent = 'Noch nicht alles richtig: Die roten Stellen stimmen nicht. Tipp: Auf dem Pfeil steht, was aus dem Gerät davor herauskommt.'; }
  }
}

// ───────────────────────── Levelauswahl und Optik ─────────────────────────
function exportiereDiagramm() {
  const glieder = S.dg.glieder.map(({ g, el }) => ({
    g,umgebung:S.dg.ziele.find(z=>z.art==='umgebung'&&el.contains(z.el))?.ist,
    label: S.dg.ziele.find(z => z.el === el.nextElementSibling)?.ist,
    aktion: el.nextElementSibling?.dataset.aktion,
    speicher: S.dg.ziele.find(z => z.art==='speicher'&&el.contains(z.el))?.ist,
  }));
  $('#export-bild').src = diagrammBild(S.level.titel, glieder, new Set(glieder.filter(x=>x.umgebung==='thermisch').map(x=>x.g.id)),!!S.umgebung);
  const a=document.createElement('a');a.href=$('#export-bild').src;a.download=`energiemaschine-level-${wirt.level?.nummer??S.levelIndex+1}.png`;a.click();
}

function zeigeLevels() {
  const l = $('#levels-liste'); l.innerHTML = '';
  LEVELS.forEach((L,i)=>{
    if(i%5===0){const h=document.createElement('h3');h.className='level-block';h.textContent=LEVEL_GRUPPEN[i/5];l.append(h);}
    const b = document.createElement('button'); b.className = 'level-karte' + (i === S.levelIndex ? ' aktiv' : '');
    const st = gespeicherteSterne(L),gesperrt=i>letztesFreiesLevel();
    b.disabled=gesperrt;b.classList.toggle('gesperrt',gesperrt);
    b.innerHTML = `<b>${L.titel}</b><small>${L.auftrag}</small><span class="lk-sterne">${'★'.repeat(st)}${'☆'.repeat(2 - st)}</span>${gesperrt?`<span class="lk-sperre"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2"/><path d="M6 9V6a4 4 0 0 1 8 0v3"/></svg>2 Sterne in Level ${gespeicherteSterne(LEVELS[i-1])>=2?letztesFreiesLevel()+1:i} nötig</span>`:''}`;
    b.addEventListener('click', () => { if(ladeLevel(i))$('#levels').hidden = true; });
    l.append(b);
  });
  $('#levels').hidden = false;
}
// ───────────────────────── Audio (WebAudio, ohne Dateien) ─────────────────────────
const Audio = (() => {
  let ac = null; const ctxAudio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  const ton = (f, dauer, typ = 'sine', gain = 0.2, start = 0) => { const a = ctxAudio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = typ; o.frequency.value = f; const t0 = a.currentTime + start; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer); o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dauer); };
  return {
    aus:()=>ac?.close(),
    klick: () => ton(880, 0.08, 'square', 0.05),
    ding: () => { ton(880, 1.6, 'sine', 0.25); ton(1320, 1.2, 'sine', 0.12); ton(1760, 0.8, 'sine', 0.06); },
    brumm: () => ton(110, 0.35, 'sawtooth', 0.08),
    musik: () => { [523, 659, 784, 1047, 784, 659, 523].forEach((f, i) => ton(f, 0.25, 'triangle', 0.15, i * 0.18)); },
  };
})();

// ───────────────────────── Grafikstufe ─────────────────────────
function grafikEinrichten(){
  const gemerkt=lese('em-grafik','automatisch'),wahl=WAHL.some(([k])=>k===gemerkt)?gemerkt:'automatisch',auswahl=$('#grafik'),info=$('#grafik-info');
  auswahl.replaceChildren(...WAHL.map(([k,name])=>new Option(name,k)));auswahl.value=wahl;
  const beiWechsel=()=>{info.textContent=raum&&raum.wahl==='automatisch'?`Stufe: ${raum.name}`:'';};
  raum=starteRaumansicht($('#raum'),{wahl,beiWechsel});
  if(!raum){auswahl.value='flach';auswahl.disabled=true;info.textContent='Dieses Gerät kann keine 3D-Grafik zeigen. Die Werkstatt erscheint flach, alles andere funktioniert gleich.';return;}
  beiWechsel();auswahl.onchange=()=>{merke('em-grafik',auswahl.value);raum.waehle(auswahl.value);beiWechsel();baueKiste();};
}
// Bildrate, Zeichenaufrufe und Dreiecke: index.html?messen
function messenEinrichten(){
  const el=Object.assign(document.createElement('output'),{id:'messwerte'});$('#buehne').append(el);
  setInterval(()=>{const w=raum?.werte();el.textContent=raeumlich()?`${w.stufe} · ${w.fps.toFixed(0)} Bilder/s (langsamste 5 %: ${w.langsam.toFixed(0)}) · ${w.aufrufe} Aufrufe · ${(w.dreiecke/1000).toFixed(0)}k Dreiecke · ${w.cpuMs.toFixed(1)} ms`:'flach';},500);
}

// ───────────────────────── UI-Verdrahtung ─────────────────────────
async function init() {
  await Sp.ladeSprites();if(ende.signal.aborted)return;
  grafikEinrichten();
  $('#pruefen').hidden=false;
  knopf($('#export'),'speichern','PNG sichern',true);
  $('#ansicht-diagramm').onclick=()=>waehleAnsicht('diagramm');$('#ansicht-beides').onclick=()=>waehleAnsicht('beides');
  $('#folge-anzeige').onclick=()=>{S.folge=!S.folge;S.folgeSchluessel=null;bedienungAktualisieren();};
  for(const name of ['pointerdown','wheel'])$('#dg-wrap').addEventListener(name,folgeStoppen,{passive:true});
  if(eingebettet){knopf($('#levels-auf'),'zurueck',wirt.zurueckText??'Zurück');$('#stern-hinweis').textContent='Mit zwei Sternen hast du das Level geschafft: Maschine und Diagramm müssen fertig sein.';}else knopf($('#levels-auf'),'level','Level');
  if(!wirt.pdf)$('#pdf-auf').hidden=true;knopf($('#hilfe'),'hilfe','Hilfe',true);knopf($('#einstellungen'),'einstellungen','Einstellungen',true);knopf($('#pdf-auf'),'pdf','Als PDF exportieren',true);knopf($('#undo'),'undo','Rückgängig',true);
  const regler=$('#verzoegerung'),wert=$('#verzoegerung-wert');
  const setzeVerzoegerung=()=>{S.verzoegerung=Number(regler.value);wert.textContent=S.verzoegerung<.1?'Fast sofort':S.verzoegerung<.7?'Kurz':S.verzoegerung<1.4?'Mittel':'Lang';merke('em-startverzoegerung',S.verzoegerung);if(S.engine)S.engine.verzoegerung=S.verzoegerung;};
  const gespeichert=lese('em-startverzoegerung',1);regler.value=Number.isFinite(gespeichert)?gespeichert:1;setzeVerzoegerung();regler.oninput=setzeVerzoegerung;
  $('#pumpe-am-teil').onclick=()=>S.engine?.pumpeAus();
  for(const art of ['quelle','ziel'])$('#freie-'+art).onchange=ev=>{S.level[art]=ev.target.value||null;baustandSichern();verbinde();};
  $('#pumpe-aus').onclick=()=>S.engine?.pumpeAus();
  $('#start').addEventListener('click',starte);
  $('#freigeben').onclick=()=>{blase(null);$('#freigeben').hidden=true;S.engine?.freigeben();};
  $('#pause').onclick=()=>{S.pause=!S.pause;bedienungAktualisieren();};
  initWerkzeuge();initAnsicht();
  $('#reset').addEventListener('click',()=>{stopp();waehleAnsicht('maschine');});
  $('#leeren').addEventListener('click',()=>{merke('em-16-bau-'+S.level.id,null);ladeLevel(S.levelIndex);});
  for(const id of ['hilfe','einstellungen']){
    $('#'+id).onclick=()=>{sterneSchliessen();$(`#${id}-dialog`).hidden=false;$(`#${id}-zu`).focus();};
    $(`#${id}-zu`).onclick=()=>{$(`#${id}-dialog`).hidden=true;$('#'+id).focus();};
  }
  $('#sterne').onclick=()=>{const offen=$('#sterne-info').hidden;$('#sterne-info').hidden=!offen;$('#sterne').setAttribute('aria-expanded',String(offen));};
  $('#levels-auf').addEventListener('click', eingebettet?()=>wirt.zurueck?.():zeigeLevels);
  $('#levels-zu').addEventListener('click', () => { $('#levels').hidden = true; });
  $('#erfolg-ok').addEventListener('click', oeffneDiagramm);
  $('#erfolg-ansehen').addEventListener('click', () => { $('#erfolg').hidden = true; });
  $('#dg-auf').addEventListener('click', oeffneDiagramm);
  $('#dg-zu').addEventListener('click', () => schliesseDiagramm(false));
  $('#erfolg-next').addEventListener('click',weiter);
  $('#pruefen').addEventListener('click', pruefe);
  hoere(window,'resize',()=>schliesseEnergieAuswahl());
  $('#export').addEventListener('click', exportiereDiagramm);
  $('#export-zu').addEventListener('click', () => { $('#export-dialog').hidden = true; $('#export').focus(); });
  hoere(document,'keydown', ev => {
    if($('#pdf-dialog').open)return;
    if (ev.key === 'Escape') {
      if(!$('#sterne-info').hidden){sterneSchliessen();$('#sterne').focus();return;}
      abwaehlen();
      if(energieDrag) { beendeEnergieDrag(null,true);ev.preventDefault();return; }
      if(!$('#energie-auswahl').hidden) { schliesseEnergieAuswahl(true);ev.preventDefault();return; }
      if (!$('#export-dialog').hidden) { $('#export-dialog').hidden = true; $('#export').focus(); }
      else for (const id of ['hilfe-dialog', 'einstellungen-dialog', 'levels', 'erfolg']) $('#' + id).hidden = true;
      if (S.drag) endeDrag(true); vorgemerkt = null;
    }
    const dialog = ['export-dialog','hilfe-dialog','einstellungen-dialog','levels'].map(id=>$('#'+id)).find(el=>!el.hidden);
    if (ev.key === 'Tab' && dialog) {
      const liste = [...dialog.querySelectorAll('button, input, select, [tabindex="0"]')].filter(el => el.getClientRects().length && !el.disabled);
      const index = liste.indexOf(blatt.activeElement);
      if (ev.shiftKey && index <= 0) { ev.preventDefault(); liste.at(-1)?.focus(); }
      else if (!ev.shiftKey && index === liste.length - 1) { ev.preventDefault(); liste[0]?.focus(); }
    }
    if (['Enter', ' '].includes(ev.key) && getroffen(ev).matches?.('.dg-pfeil, .dg-speicher, .dg-box')) { ev.preventDefault(); getroffen(ev).click(); }
  });
  $('#kiste').addEventListener('scroll', () => { $('#kiste-info').hidden = true; });
  hoere(document,'pointerdown', (ev) => {
    const auf=getroffen(ev),innen=q=>!!auf.closest?.(q);
    if(!innen('#stern-bereich'))sterneSchliessen();
    if (!innen('.teil')) $('#kiste-info').hidden = true;
    if(!innen('#energie-auswahl, #chips, [data-ziel]'))schliesseEnergieAuswahl();
    // Auch die freien Ränder außerhalb des Canvas gehören zur Werkstatt.
    // Bauteile im Canvas und die Werkzeuggriffe behandeln ihre Gesten selbst.
    if(S.auswahl&&!S.drag&&!vorgemerkt&&innen('#app')&&
      !innen('#szene, #werkzeug, .schienen-griff, button, a, input, select, textarea, [role="button"]'))abwaehlen();
  });
  baueChips();if(eingebettet)ladeWirtsLevel(wirt.level);else{merke('em-demo-stil','werkstatt');const altIndex=lese('em-16-level',0),id=lese('em-level-id',ALTE_LEVELS[altIndex]?.id);const zuletzt=LEVELS.findIndex(l=>l.id===id);ladeLevel(Math.min(Math.max(0,zuletzt),letztesFreiesLevel()));}
  waehleAnsicht('maschine');
  beobachter.push(new ResizeObserver(() => passeAn()),new ResizeObserver(() => dgAnordnen()));beobachter[0].observe($('#buehne'));beobachter[1].observe($('#dg-wrap'));
  passeAn(); requestAnimationFrame(schleife);
  if(eingebettet)return;
  // Zwei versteckte Zugänge für die Lehrkraft: die Schaumaschine und die Freischaltung.
  // Ein langer Druck auf die Levelnummer öffnet die Freischaltung auch ohne Tastatur.
  if(new URLSearchParams(location.search).has('messen'))messenEinrichten();
  if(location.hash==='#lehrkraft')lehrkraftFreischaltung(true);
  if(location.hash==='#schau')ladeSchau();
  {
   const el=$('#level-nummer');let timer=null;
   const los=()=>{timer=setTimeout(()=>{timer=null;lehrkraftFreischaltung();},1500);};
   const halt=()=>{clearTimeout(timer);timer=null;};
   el.addEventListener('pointerdown',los);
   for(const name of ['pointerup','pointercancel','pointerleave'])el.addEventListener(name,halt);
  }
}

// Debug-API für Tests
const demo = {
  S, LEVELS, waehleAnsicht, ansichtEinpassen, ansicht:()=>({skala,offX,offY}), bildpunkt:(x,y)=>{const r=canvas.getBoundingClientRect();return [r.left+offX+x*skala,r.top+offY+y*skala];}, ladeLevel, freigeben:()=>S.engine?.freigeben(), waehleTeil,
  // Baut die Musterlösung auf und ersetzt dabei einen gespeicherten eigenen Aufbau, statt sie darüberzulegen.
  referenz:()=>{const vorgabe=new Set(S.level.fest.map(f=>f.id));S.geraete=S.geraete.filter(g=>g.fest||vorgabe.has(g.id));S.kiste=[...S.level.kiste];if(S.level.freieWahl){S.level.quelle='quelle';S.level.ziel='ziel';}for(const [id,e]of Object.entries(S.level.anpassungen??{}))Object.assign(S.geraete.find(g=>g.id===id),e);for(const l of S.level.loesung)demo.setze(l.typ,l.x,l.y,l);verbinde();},
  setze: (typ, x, y, extras={}) => { if(typ==='kugel'&&S.geraete.some(g=>g.typ==='kugel'))return null;const g = neuesGeraet(typ, x, y,false,extras.id,extras); S.geraete.push(g); entnimmTeil(typ); verbinde(); baueKiste(); return g.id; },
  entferne: (id) => { const g = S.geraete.find((g) => g.id === id); if (g && !g.fest) { S.geraete = S.geraete.filter((x) => x !== g); legeTeilZurueck(g.typ); verbinde(); baueKiste(); } },
  start: starte, stopp, verbindungen: () => S.verbindungen.map((v) => ({ von: v.von.typ, nach: v.nach?.typ ?? null, art: v.art })),
  zustand: () => ({ level: S.level.id, stil: 'werkstatt', modus: S.modus, sterne: [...S.sterne], blockade: S.lauf?.blockade?.text ?? null, aktiv: S.geraete.filter((g) => g.aktiv).map((g) => g.typ), ziele: S.dg.ziele.map((z) => ({ soll: z.soll, ist: z.ist })) }),
  beschrifte: (i, e) => setzeLabel(S.dg.ziele[i], e), pruefe, glieder: () => S.dg.glieder.map((x) => x.g.id),
  spritesBereit: Sp.bereit, raum:()=>raum,
};

function aktuellerBau(){return {geraete:S.geraete,bindungen:S.level.bindungen,quelle:S.level.quelle,ziel:S.level.ziel,einzelMurmel:!!S.level.einzelMurmel};}
wirt.pdf?.(()=>({level:S.level,index:S.levelIndex,bau:structuredClone(aktuellerBau()),notizen:structuredClone(S.diagrammNotizen??{})}));
const bereit=init();
return {demo,bereit,ladeLevel:ladeWirtsLevel,
 beende(){if(ende.signal.aborted)return;if(S.drag)endeDrag(true);ende.abort();for(const b of beobachter)b.disconnect();Audio.aus();raum?.beende();raum=null;},
};
}
