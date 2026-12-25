import {GERAETE,ENERGIE,BUEHNE,nimmtWeg} from './daten.js';
import {port,vektor,grenzen,liftMurmel,liftGabeln,LIFT_GERADE,LIFT_UMFANG,punkt,lokal} from './geometrie.js';
import {lichtkegel} from './licht.js';
import {leitungsRoute,wasserRoute} from './anschluesse.js';
import {murmel,schritt,segmente,trifft,kinetisch,GRAVITY,glockenstoss,glockenAbstand,murmelradStoss,stossfederStoss,einrasten} from './murmelphysik.js';
import {glockenAusklang,glockenSchwung} from './glocke.js';
import {aktualisiereLeistung} from './antriebsleistung.js';
const ausgangsweg=q=>q.typ==='windrad'&&q.windBetrieb==='wind'?'wind':GERAETE[q.typ].weg;
const uebertragungsweg=(q,z)=>q.typ==='heizplatte'&&GERAETE[z.typ].eingang!=='kontakt'?'aufwind':ausgangsweg(q);
const FEDER_TEMPO=500*Math.sqrt(GRAVITY/900);
// Ab diesem Ladestand versorgt ein zuvor leerer Akku seine Verbraucher wieder.
const WIEDER_AN=.2;
const norm=e=>ENERGIE[e]?.name??'eine passende Energieart';
const eta={motor:.80,generator:.8,lampe:.35,solarzelle:.30,ventilator:.65,windrad:.70,pumpe:.7,wasserrad:.7,heizplatte:.85};
export function bauBindungen(level, geraete, gespeichert=[]) {
 // Alte Aufbauten dürfen neue Anschlussvorgaben nicht ersetzen. IDs und
 // Typverweise (z.B. „solarzelle“) können dasselbe Gerät bezeichnen.
 const vorgaben=level.bindungen??[];
 const geraet=ref=>geraete.find(g=>g.id===ref)??geraete.find(g=>g.typ===ref);
 const gleich=(a,b)=>a===b||!!geraet(a)&&geraet(a)===geraet(b);
 const eigene=Array.isArray(gespeichert)?gespeichert.filter(b=>
  Array.isArray(b)&&b.length===2&&b.every(x=>typeof x==='string')&&
  !vorgaben.some(v=>gleich(v[0],b[0])||gleich(v[1],b[1]))):[];
 return [...vorgaben.map(b=>[...b]),...eigene];
}
export function verbindungen(gs,level){const out=[],used=new Set(),sources=new Set();
 for(const g of gs)if(g.typ==='windrad'){g.windBetrieb='riemen';delete g.windEinRichtung;}
 // Energie fließt nie in das Teil zurück, das sie geliefert hat: Ein Akku speist
 // also nie seinen eigenen Generator, auch wenn beide dicht beieinander stehen.
 const rueckweg=(q,z)=>out.some(v=>v.von===z&&v.nach===q);
 const add=(q,z,art)=>{if(rueckweg(q,z))return false;const rohr=q.typ==='pumpe'&&z.typ==='hochbehaelter'||q.typ==='hochbehaelter'&&z.typ==='wasserrad',hindernisse=gs.filter(g=>!GERAETE[g.typ].passiv),route=rohr?wasserRoute(q,z,hindernisse):art==='kabel'?leitungsRoute(q,z,hindernisse):null;if((rohr||art==='kabel')&&!route)return false;if(z.typ==='windrad'){z.windBetrieb=art==='riemen'?'wind':'riemen';if(art==='wind')z.windEinRichtung=vektor(q,[1,0]);}out.push({von:q,nach:z,art,...route,fluss:false,puls:null});used.add(z.id);sources.add(q.id);return true;};
 // Vom Antrieb nach außen aufbauen: Erst der Eingang eines Windrads legt
 // fest, ob sein Ausgang Luft oder eine Welle antreibt. So ist die Reihenfolge
 // der Geräte im Spielstand ohne Einfluss auf seine Aufgabe.
 for(let runde=0;runde<=gs.length;runde++){const vorher=out.length;
 for(const [a,b] of level.bindungen??[]){const q=gs.find(g=>g.id===a)??gs.find(g=>g.typ===a),z=gs.find(g=>g.id===b)??gs.find(g=>g.typ===b);if(!q||sources.has(q.id)||q.typ==='windrad'&&!used.has(q.id))continue;sources.add(q.id);if(z){const art=uebertragungsweg(q,z),a=port(q,'aus'),b=port(z,'ein',art);if(a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<(art==='riemen'?390:1800))add(q,z,art);}}
 const pairs=[];const lichtZiele=new Map(gs.filter(g=>['lampe','sonne'].includes(g.typ)).map(g=>[g,lichtkegel(g,gs).ziel]));
 for(const q of gs){const d=GERAETE[q.typ];if(!d.weg||d.weg==='kugel'||sources.has(q.id)||q.typ==='windrad'&&!used.has(q.id))continue;const a=port(q,'aus');
 for(const z of gs){if(q===z||z.id===level.quelle||used.has(z.id)||GERAETE[z.typ].passiv)continue;const dz=GERAETE[z.typ],art=uebertragungsweg(q,z),b=port(z,'ein',art);if(!b)continue;let distance=Math.hypot(a[0]-b[0],a[1]-b[1]);
 if(['kabel','riemen'].includes(art)){if(!nimmtWeg(z,art)||distance>(art==='kabel'?1800:390))continue;}
 else if(art==='strahl'){if(lichtZiele.get(q)!==z)continue;}
 else if(art==='wind') {const dir=vektor(q,[1,0]),diff=[z.x-a[0],z.y-a[1]],along=diff[0]*dir[0]+diff[1]*dir[1],across=Math.abs(diff[0]*dir[1]-diff[1]*dir[0]);if(along<=0||along>900||across>GERAETE[z.typ].box[1]/2+(z.typ==='windrad'?20:4))continue;distance=along;
  // Ein näherer Körper unterbricht den Strahl unabhängig von seinem Eingang.
 }else if(art==='oben'&&q.typ==='pumpe'){if(z.typ!=='hochbehaelter'||z.y>=q.y-40||distance>1000)continue;}else if(['aufwind','oben','kontakt'].includes(art)){if(z.y>=q.y||Math.abs(z.x-a[0])>(art==='kontakt'?55:60)||q.y-z.y>(art==='kontakt'?140:400))continue;if(art==='oben'&&dz.eingang!=='oben')continue;}
 else if(art==='wasser'){if(dz.eingang!=='wasser'||b[1]<=a[1]+60||distance>1000)continue;}
 else if(art==='seil'){if(dz.eingang!=='seil'||Math.abs(z.x-a[0])>55||z.y>=q.y)continue;}
 else continue;
 if(art==='aufwind'&&gs.some(g=>{if(g===q||g===z||GERAETE[g.typ].passiv)return false;const r=grenzen(g);return r.x0<=a[0]+20&&r.x1>=a[0]-20&&r.y1<a[1]&&r.y0>b[1];}))continue;
 pairs.push({q,z,art,distance});}}
 // Lichtwege stehen durch Lage und Ausrichtung fest. Sie zählen zuerst, sonst legt eine Solarzelle ihr Kabel an die Lampe, die sie gerade beleuchtet.
 pairs.sort((a,b)=>(b.art==='strahl')-(a.art==='strahl')||a.distance-b.distance);for(const p of pairs)if(!sources.has(p.q.id)&&!used.has(p.z.id)&&!rueckweg(p.q,p.z))add(p.q,p.z,p.art);
 if(out.length===vorher)break;}
 for(const q of gs)if(GERAETE[q.typ].weg&&!sources.has(q.id))out.push({von:q,nach:null,art:ausgangsweg(q),fluss:false,puls:null});return out;
}
export class Maschine {
 constructor(gs,level,emit=()=>{},optionen={}){this.verzoegerung=Number.isFinite(optionen.verzoegerung)?Math.max(.03,Math.min(2,optionen.verzoegerung)):1;this.stossAbgaben=new Map();this.federZyklen=new Map();this.liftZyklen=new Map();this.wasserAbgaben=new Map();this.pumpAntriebe=new Map();this.gs=gs;const quelle=!level.freieWahl&&level.quelleTyp?gs.find(g=>g.typ===level.quelleTyp):null;this.level=quelle?{...level,quelle:quelle.id}:level;this.emit=emit;this.verbindungen=verbindungen(gs,this.level);this.phase='bereit';this.zielErreicht=false;this.zeit=0;this.events=[];this.acc=0;this.visited=new Set();this.faktor=1;this.bilanz={quelle:0,nutzbar:0,umgebung:0};this.usedStorage=false;this.steps=0;this.nebenMurmeln=[];}
 get stossAbgabe(){return this.stossFuer(this.current?.g)??[...this.stossAbgaben.values()].at(-1)??null;}
 set stossAbgabe(a){if(a)this.stossAbgaben.set(a.g,a);else {const alt=this.stossAbgabe;if(alt)this.stossAbgaben.delete(alt.g);}}
 stossFuer(g){const start=g,seen=new Set();while(g&&!seen.has(g)){if(this.stossAbgaben.has(g))return this.stossAbgaben.get(g);if(g!==start&&GERAETE[g.typ].speicher)return null;seen.add(g);g=this.verbindungen.find(v=>v.nach===g)?.von;}return null;}
 trenneAntrieb(g,bis=null){
  const ende=new Set([g]);for(const q of ende)for(const v of this.verbindungen)if(v.von===q){v.fluss=false;v.puls=null;const z=v.nach;if(z&&z!==bis&&!(GERAETE[z.typ].speicher&&(z.typ==='batterie'||z.ladung>0)))ende.add(z);}
  for(const q of ende)q.aktiv=false;return ende;
 }
 verbraucheStoss(ziel){const a=this.stossFuer(ziel);if(!a)return;this.trenneAntrieb(a.g,ziel);a.g.antrieb=0;if(a.g.typ==='stossfeder')a.g.stossSpann=0;this.stossAbgaben.delete(a.g);}
 event(type,data={}){const e={type,...data,t:this.zeit};this.events.push(e);this.emit(e);}
 start(){
 if(this.level.einzelMurmel){
  const kugeln=this.gs.filter(g=>g.typ==='kugel');if(kugeln.length>1)return this.fehler(kugeln[1],'Es gibt nur eine Murmel pro Maschine.');
  for(const g of this.gs){g.einzelMurmel=true;g.murmelGeladen=false;if(['feder','lift'].includes(g.typ))g.entladen=true;}
  const k=kugeln[0];if(k){this.ball=murmel(k.x,k.y);this.ball.phase='ruhe';k.entladen=true;this.segments=segmente(this.gs);
   const sitz=this.gs.find(g=>['feder','lift'].includes(g.typ)&&Math.hypot(k.x-(g.typ==='feder'?port(g,'aus'):punkt(g,[17,93]))[0],k.y-(g.typ==='feder'?port(g,'aus'):punkt(g,[17,93]))[1])<35);
   if(sitz){this.ball.gefangenIn=sitz.id;sitz.murmelGeladen=true;sitz.entladen=false;if(sitz.typ==='lift')this.ball.imAufzug=true;}
   if(!sitz&&k.id!==this.level.quelle){this.ball.phase='frei';this.nachlauf=true;this.nachlaufZeit=0;this.initial=GRAVITY*(BUEHNE.h-k.y);}
  }
 }
 this.phase='lauf';const quelle=this.gs.find(g=>g.id===this.level.quelle);
 if(!quelle&&this.level.quelleTyp==='kugel')return this.fehler(null,'Platziere die Murmel aus der Teilekiste auf deiner Bahn.');
 if(this.level.freieWahl&&(!quelle||!this.gs.some(g=>g.id===this.level.ziel)||this.level.quelle===this.level.ziel))return this.fehler(quelle,'Wähle eine Quelle und ein anderes Ziel für deine Maschine.');
 // Die gewählte Quelle startet jeden Versuch mit vollem Akku; nur Speicher in der
 // freien Werkstatt behalten ihren Ladestand aus dem vorigen Lauf.
 for(const g of this.gs)if(g.typ==='batterie'){
  if(g.id===this.level.quelle)g.akkuladung=1;
  else if(!this.level.freieWahl||!Number.isFinite(g.akkuladung))g.akkuladung=0;
  g.akkuLaden=false;}
 if(quelle?.typ==='batterie'&&quelle.akkuladung<=0)return this.fehler(quelle,'Der Akku ist leer. Lade ihn zuerst mit einem Generator oder einer Solarzelle auf.');
 this.besuche(quelle);if(quelle?.typ==='hochbehaelter'&&(this.level.startVorrat||quelle.vorfuellung)){quelle.fuellung=quelle.ladung=1;this.weiter();}
 }
 fehler(g,text){this.phase='blockade';this.event('fehler',{g:g??this.gs[0],text});}
 besuche(g,energie=null,weg=null){if(!g)return this.fehler(null,'Die Energiequelle fehlt.');const d=GERAETE[g.typ];if(this.visited.has(g.id))return this.fehler(g,'Diese Verbindung führt im Kreis. Ein Kreislauf liefert keine zusätzliche Energie.');this.visited.add(g.id);
 if(energie&&d.nimmt!==energie)return this.fehler(g,`${d.name} benötigt ${norm(d.nimmt)}, bekommt aber ${norm(energie)}.`);
 if(energie&&!nimmtWeg(g,weg))return this.fehler(g,`${d.name} benötigt den Übertragungsweg ${d.eingang}; ${weg} passt hier nicht.`);
 const stoss=this.stossFuer(g);if(stoss){stoss.nutzbar*=eta[g.typ]??1;g.stossLadung=stoss.nutzbar;}
 g.aktiv=true;g.seit=this.zeit;this.current={g,art:'station',dauer:['lift','hochbehaelter','wasser','feder'].includes(g.typ)?2:.65,elapsed:0};g.energieEin=this.faktor;this.faktor*=eta[g.typ]??1;g.energieWeiter=this.faktor;g.energieUmgebung=g.energieEin-g.energieWeiter;if(g.typ!=='pumpe')this.event('station',{g:g.typ==='hochbehaelter'&&g.id!==this.level.quelle?{...g,typ:'pumpwerk'}:g});
 if(this.level.einzelMurmel&&g.typ==='lift'&&this.ball?.gefangenIn!==g.id){this.liftZyklen.set(g,{phase:'warten',elapsed:0});this.current={g,art:'warte-murmel'};}
 }
 weiter(){const g=this.current.g,d=GERAETE[g.typ];
 if(g.typ==='batterie'&&g.id!==this.level.quelle&&g.akkuladung<.999){g.akkuLaden=true;this.current={g,art:'akku-laden'};return;}
 if(g.id===this.level.ziel||(!this.level.ziel&&g.typ===this.level.zielTyp)||this.level.zielTyp===g.typ){for(const [typ,anzahl]of Object.entries(this.level.pflicht??{}))if(this.gs.filter(q=>q.typ===typ&&(this.visited.has(q.id)||this.ball?.kontakte.has(q.id))).length<anzahl)return this.fehler(g,typ==='bremse'?'Die Murmel muss auf ihrem Weg das Bremsstück berühren.':typ==='windrad'?'Das Windrad soll durch Luft angetrieben werden. Erzeuge mit einem zweiten Windrad einen Luftstrom und richte ihn auf das Ziel.':typ==='batterie'?'Lade zuerst den Akku. Er soll die Energie speichern und dann abgeben.':'Nutze die im Auftrag genannte Übertragung, bevor die Energie das Ziel erreicht.');if(this.level.leerZiel&&this.wasserAbgabe){this.auslaufZiel=g;this.current={g,art:'vorrat'};return;}return this.pruefeZiel(g);}
 if(g.typ==='hochbehaelter'){
  this.usedStorage=true;g.ladung=1;this.merkePumpAntrieb(g);
  if(this.level.leerZiel||this.level.nachpumpen===false||this.stossFuer(g)){
   if(this.stossFuer(g))this.verbraucheStoss(g);
   else {for(const prev of this.gs)prev.aktiv=false;for(const v of this.verbindungen)v.fluss=false;}
  }
  this.oeffneWasser(g);return;
 }
 if(this.level.einzelMurmel&&['feder','lift'].includes(g.typ)&&this.ball?.gefangenIn!==g.id){this.current={g,art:'warte-murmel'};return;}
 if(g.typ==='feder'){
  this.usedStorage=true;g.ladung=1;
  // Ein einzelner Stoß wurde bereits in der Feder gespeichert und darf
  // keinen dauerhaften Antrieb für weitere Spannvorgänge erzeugen.
  if(this.stossFuer(g))this.verbraucheStoss(g);
  this.current={g,art:'feder-ausloesen',elapsed:0,dauer:.18};return;
 }
 if(g.typ==='lift'){if(this.stossFuer(g))this.verbraucheStoss(g);this.usedStorage=true;g.ladung=1;g.auslauf=0;g.liftAusrollen=true;this.current={g,art:'ausrollen',elapsed:0,dauer:2*Math.hypot(21,8)/Math.sqrt(2*GRAVITY*8/1.4)};return;}
 if(['murmelstart','kugel'].includes(g.typ))return this.starteMurmel(g);
 const v=this.verbindungen.find(v=>v.von===g);if(!v?.nach)return this.fehler(g,`${d.name}: Die Energie erreicht kein passendes Teil. Prüfe Anschluss, Richtung und Entfernung.`);
 if(g.typ!=='pumpe')this.event('pfeil',{energie:d.gibt});v.puls=0;this.current={g,art:'weg',v,elapsed:0,dauer:.7};
 }
 pruefeZiel(g){
  if(this.level.mindestLadeImpulse&&Math.max(0,...this.gs.filter(q=>['murmelrad','stossfeder','wasserrad'].includes(q.typ)).map(q=>q.ladeImpulse??0))<this.level.mindestLadeImpulse)return this.fehler(g,'Führe die Murmel mehrfach zurück und sammle ihre Energie im Akku.');
  if(this.level.maxTempo&&(this.ball?.fangEintritt?.tempo??Math.hypot(this.ball?.vx??0,this.ball?.vy??0))>this.level.maxTempo)return this.fehler(g,'Die Murmel ist noch zu schnell. Verlängere den Bremsweg.');
  const wandler=this.gs.filter(q=>q.id!==this.level.quelle&&q.id!==g.id&&this.visited.has(q.id)&&!GERAETE[q.typ].passiv).length;
  if(this.level.maxWandler!==undefined&&wandler>this.level.maxWandler)return this.fehler(g,'Die Maschine funktioniert, aber der Weg ist noch zu lang. Entferne unnötige Wandler.');
  if(this.level.dauerZiel||this.level.abschaltZiel||this.level.anschlaegeZiel){this.pruefZiel=g;this.current={g,art:'betrieb'};return;}
  this.erfolg(g);
 }
 zielTick(dt){
  const g=this.pruefZiel;if(!g||this.zielErreicht)return;
  if(this.level.anschlaegeZiel){if((g.treffer??0)>=this.level.anschlaegeZiel)this.erfolg(g);return;}
  // Bis zum Abschalten wartet die Aufgabe auf die Schülerin; diese Zeit zählt nicht als Stillstand.
  if(this.level.abschaltZiel){if(this.pumpeAbgeschaltet===undefined){this.letzterNachschuss=this.zeit;return;}if(g.aktiv){this.zielZeit=(this.zielZeit??0)+dt;if(this.zielZeit>=1)this.erfolg(g);}return;}
  this.zielZeit=g.aktiv?(this.zielZeit??0)+dt:0;if(this.zielZeit>=this.level.dauerZiel)this.erfolg(g);
 }
 freigeben(){if(this.phase!=='warten')return;const g=this.current.g;this.phase='lauf';g.ladung=0;g.spann=0;g.aktiv=false;
 this.event('phase',{text:g.typ==='feder'?'Entladen · Feder gibt Energie ab':'Entladen · Murmel rollt bergab'});this.event('station',{g:{...g,id:g.id+'-entladen'}});this.starteMurmel(g);}
 oeffneWasser(g){
  g.aktiv=false;
  if(this.pumpAntriebe.has(g)){this.startePumpAntrieb(g);this.event('pumpe-an');}
  this.event('phase',{text:this.pumpAntriebe.has(g)?'Durchfluss · Pumpe fördert nach':'Entladen · Wasser treibt das Rad'});
  this.event('station',{g:{...g,id:g.id+'-entladen'}});this.weiterWasser(g);
 }
 // Jeder Hochbehälter besitzt seinen eigenen Zufluss und Wasservorrat.
 get wasserAbgabe(){return this.wasserAbgaben.values().next().value??null;}
 merkePumpAntrieb(tank){
  this.pumpAntrieb=null;this.pumpAntriebe.delete(tank);
  if(this.level.leerZiel||this.level.nachpumpen===false||this.stossFuer(tank))return;
  const gs=[],vs=[],gesehen=new Set([tank]);let q=tank;
  while(true){const v=this.verbindungen.find(v=>v.nach===q);if(!v)break;
   q=v.von;if(gesehen.has(q)||!v.fluss)return;gesehen.add(q);vs.push(v);
   // Der vorgelagerte Vorrat kann auch ohne eigenen laufenden Zufluss antreiben.
   if(q.typ==='hochbehaelter'){if(!this.wasserAbgaben.has(q)||q.fuellung<=0)return;break;}
   if(q.typ==='batterie'){if(!q.aktiv||(q.akkuladung??1)<=0)return;gs.push(q);break;}
   if(!q.aktiv)return;gs.push(q);
  }
  const versorgt=q.typ==='hochbehaelter'||q.typ==='batterie'&&(q.akkuladung??1)>0||q.id===this.level.quelle&&['batterie','kurbel','kerze','sonne'].includes(q.typ);
  if(versorgt&&gs.some(g=>g.typ==='pumpe')){this.pumpAntrieb={gs,vs,quelle:q};this.pumpAntriebe.set(tank,this.pumpAntrieb);}
 }
 startePumpAntrieb(tank,gesehen=new Set()){
  if(gesehen.has(tank))return;gesehen.add(tank);
  const a=this.pumpAntriebe.get(tank);if(!a)return;
  if(a.quelle.typ==='hochbehaelter'){
   if(!this.wasserAbgaben.has(a.quelle)||a.quelle.fuellung<=0)return;
   this.startePumpAntrieb(a.quelle,gesehen);
  }
  for(const q of a.gs)q.aktiv=true;for(const v of a.vs)v.fluss=true;
 }
 pumpeAus(){
  if(this.level.abschaltZiel&&this.pruefZiel?.aktiv&&this.pumpAntriebe.size)this.pumpeAbgeschaltet=this.zeit;
  // Die äußere Energiezufuhr stoppen. Weitere Pumpen dürfen aus dem noch
  // vorhandenen Wasser der vorgeschalteten Behälter weiter versorgt werden.
  for(const [tank,a] of this.pumpAntriebe)if(a.quelle.typ!=='hochbehaelter'){
   for(const q of a.gs){q.aktiv=false;if(q.typ==='sonne')q.untergegangen=true;}for(const v of a.vs){v.fluss=false;v.puls=null;}
   this.pumpAntriebe.delete(tank);
  }
  this.pumpAntrieb=null;this.event('pumpe-aus');
 }
 hatFederAntrieb(g){
  const gesehen=new Set([g]);let q=g;
  while(true){const v=this.verbindungen.find(v=>v.nach===q);if(!v||!v.fluss)return false;q=v.von;
   if(gesehen.has(q))return false;gesehen.add(q);
   if(q.typ==='hochbehaelter')return this.wasserAbgaben.has(q)&&q.fuellung>0;
   if(q.typ==='batterie')return q.aktiv&&(q.akkuladung??1)>0;
   if(!q.aktiv)return false;
   if(['murmelrad','stossfeder'].includes(q.typ)||q.typ==='wasserrad'&&this.stossAbgaben.has(q))return (this.stossAbgaben.get(q)?.rest??0)>0;
   if(q.id===this.level.quelle)return ['batterie','kerze','kurbel','sonne'].includes(q.typ);
  }
 }
 federTick(dt){
  for(const [g,z] of this.federZyklen){
   const antrieb=this.hatFederAntrieb(g);g.aktiv=antrieb;
   if(z.phase==='spannen'){
    if(!antrieb)continue;
    z.elapsed+=dt*(this.verbindungen.find(v=>v.nach===g)?.von.leistung??1);g.spann=Math.min(1,z.elapsed/2);g.ladung=g.spann;
    if(g.spann===1){z.phase='ausloesen';z.elapsed=0;z.murmelBereit=[this.ball,...this.nebenMurmeln].find(b=>b?.gefangenIn===g.id);}
   }else{
    z.elapsed+=dt;g.spann=Math.max(0,1-z.elapsed/.18);g.ladung=g.spann;
    if(z.elapsed>=.18){g.schuesse++;z.phase='spannen';z.elapsed=0;g.spann=g.ladung=0;
     if(z.murmelBereit?.gefangenIn===g.id)this.federNachschuss(g,z.murmelBereit);
     z.murmelBereit=false;
    }
   }
  }
 }
 federNachschuss(g,b=this.ball){
  const p=port(g,'aus'),dir=vektor(g,[1,0]),speed=FEDER_TEMPO,waerme=b.waerme,schall=b.anGlocke??0,hubEnergie=GRAVITY*(b.y-p[1]);
  // Dieselbe Murmel, frisch zugeführte Spannenergie; kein neuer Diagrammstrang.
  for(const key of Object.keys(b))delete b[key];
  Object.assign(b,murmel(...p,dir[0]*speed,dir[1]*speed),{waerme,anGlocke:schall,nachschuss:true});
  this.initial+=kinetisch(b)+hubEnergie;if(b!==this.ball)return;this.ballOwner=g;this.letzterNachschuss=this.zeit;
  if(this.current?.art==='halterung')this.current={g,art:'murmel'};
  else {this.nachlauf=true;this.nachlaufZeit=0;}
 }
 verzoegert(){return this.current?.art==='weg'||this.current?.art==='station'&&!['lift','hochbehaelter','wasser','feder'].includes(this.current.g.typ);}
 weiterWasser(g){const v=this.verbindungen.find(v=>v.von===g);if(!v?.nach)return this.fehler(g,'Das Wasser erreicht kein Wasserrad. Setze es tiefer als den Behälter und lasse Platz für die Wasserleitung.');this.wasserAbgaben.set(g,{g,dauer:6});g.ladung=g.fuellung;this.event('pfeil',{energie:'bewegung'});v.puls=0;this.current={g,art:'weg',v,elapsed:0,dauer:1};}
 starteMurmel(g){this.nachlauf=false;g.entladen=true;const p=port(g,'aus'),len=Math.hypot(21,8),dir=vektor(g,g.typ==='lift'?[21/len,8/len]:[1,0]),speed=g.typ==='feder'?Math.min(FEDER_TEMPO,g.stossLadung===undefined?Infinity:Math.sqrt(2*g.stossLadung*.9)):g.typ==='lift'?Math.sqrt(2*GRAVITY*8/1.4):0;
 if(this.level.einzelMurmel){if(!this.ball)return this.fehler(g,'Platziere die Murmel auf der Maschine.');const alt=this.ball,waerme=alt.waerme;for(const key of Object.keys(alt))delete alt[key];Object.assign(alt,murmel(...p,dir[0]*speed,dir[1]*speed),{waerme});g.murmelGeladen=false;}
 else {if(this.ball&&!this.nebenMurmeln.includes(this.ball))this.nebenMurmeln.push(this.ball);this.ball=murmel(p[0],p[1],dir[0]*speed,dir[1]*speed);}
 if(g.typ==='lift'){this.liftZyklen.set(g,{phase:'zurueck',elapsed:0,ball:this.ball});g.fahrten=(g.fahrten??0)+1;this.ball.winkel=(g.drehung||0)+(g.spiegel?-1:1)*liftMurmel(g).winkel;this.ball.omega=(g.spiegel?-1:1)*speed/this.ball.r;}this.segments=segmente(this.gs,this.level.vergleich==='reibung'&&this.level.variante===0);this.initial=GRAVITY*(BUEHNE.h-this.ball.y)+kinetisch(this.ball);this.ballOwner=g;if(!['murmelstart','kugel'].includes(g.typ)){this.event('pfeil',{energie:'bewegung',aktion:g.typ==='lift'?'hebt':undefined});this.event('station',{g:{id:'murmel-lauf',typ:'murmel',speichert:g.typ==='lift'?'hoehe':undefined,x:p[0],y:p[1]}});}this.current={g,art:'murmel'};}
 erfolg(g){
  if(this.zielErreicht)return;
  if(this.level.frei&&!this.level.freieWahl&&!this.usedStorage)return this.fehler(g,'Die Glocke klingt. Für eure Aufgabe fehlt noch ein zuvor geladener Speicher.');
  this.zielErreicht=true;this.phase='erfolg';this.current={g,art:'betrieb'};
  this.event('erfolg',{g,bilanz:this.bilanz});
 }
 tick(dt){
  for(const g of this.federZyklen.keys())g.aktiv=this.hatFederAntrieb(g);
  // „erfolg“ bewertet die Aufgabe; der Betrieb und seine Uhr laufen weiter.
  const aktiv=()=>['lauf','erfolg'].includes(this.phase)||['blockade','warten'].includes(this.phase)&&(this.nachlauf||this.wasserAbgabe||this.stossAbgabe||this.gs.some(g=>g.typ==='hochbehaelter'&&this.hatFederAntrieb(g))||this.gs.some(g=>g.typ==='glocke'&&glockenAusklang(g,this.zeit)>0)||[...this.federZyklen].some(([g,z])=>z.phase==='ausloesen'||this.hatFederAntrieb(g))||[...this.liftZyklen.keys()].some(g=>this.hatFederAntrieb(g)));
  if(!aktiv())return;this.acc+=Math.min(dt,.1);
  while(this.acc>=1/240&&aktiv()){
   this.acc-=1/240;// Zusätzliche didaktische Wartezeit darf einen Vorrat nicht schneller verbrauchen.
   const vorratDt=1/240/(this.verzoegert()?Math.max(1,this.verzoegerung):1);this.akkuTick(vorratDt);this.wasserTick(vorratDt);this.stossTick(vorratDt);aktualisiereLeistung(this.gs,this.verbindungen,1/240);this.federTick(1/240);this.heizTick(1/240);this.liftTick(1/240);this.zielTick(1/240);
   for(const g of this.gs)if((['murmelrad','stossfeder'].includes(g.typ)||g.typ==='wasserrad'&&this.stossAbgaben.has(g))&&g.aktiv)g.winkel=(g.winkel??0)+(g.radTempo??8)*(g.antriebsRichtung??1)*(g.antrieb??0)/240;
   for(const b of this.nebenMurmeln){schritt(b,this.segments??[],1/240);einrasten(b,this.gs);this.radKontakte(b);b.ausserhalb=b.y>BUEHNE.h+b.r||b.x<-b.r||b.x>BUEHNE.w+b.r;if(b.ausserhalb)b.phase='ruhe';}
   if(this.phase==='lauf')this.step(1/240);
   else {this.zeit+=1/240;if(this.nachlauf)this.murmelNachlauf(1/240);}
   for(const g of this.gs)if(g.typ==='glocke'&&g.anschlagZeit!==undefined){g.aktiv=glockenAusklang(g,this.zeit)>0;g.schwung=glockenSchwung(g,this.zeit);}
  }
 }
 akkuTick(dt){
  for(const g of this.gs)if(g.typ==='batterie'&&(g.aktiv||this.visited.has(g.id))){
   const vorher=g.akkuladung;
   const v=this.verbindungen.find(v=>v.nach===g&&v.fluss&&v.von.aktiv);
   const laden=g.id!==this.level.quelle&&!!v;
   const stoss=this.stossFuer(g),kapazitaet=g.akkuKapazitaet??800000,entladeDauer=g.akkuDauer??45;
   const ladeRate=stoss?(stoss.warten>0?0:2*stoss.nutzbar*stoss.rest/(stoss.dauer**2)/kapazitaet):(g.energieEin??1)*(v?.von.leistung??1)/(this.level.ladeDauer??45);
   const abgabe=this.verbindungen.some(v=>v.von===g&&v.nach&&(v.fluss||v.puls!==null&&v.puls!==undefined));
   g.akkuLaden=laden;g.ladung=g.akkuladung;
   g.akkuladung=Math.max(0,Math.min(1,g.akkuladung+dt*((laden?ladeRate:0)-(abgabe?1/entladeDauer:0))));
   if(Math.floor(vorher*100)!==Math.floor(g.akkuladung*100))this.emit({type:'akku-ladestand',g});
   if(this.current?.g===g&&this.current.art==='akku-laden'&&g.akkuladung>=.999){g.akkuladung=1;this.emit({type:'akku-ladestand',g});this.weiter();}
   // Ein leerer Akku schaltet seine Verbraucher ab. Wird er danach wieder geladen,
   // nehmen dieselben Verbraucher den Betrieb wieder auf; das Diagramm bleibt unverändert.
   this.leerKetten??=new Map();const abgeschaltet=this.leerKetten.get(g);
   if(abgeschaltet){
    if(g.akkuladung>=WIEDER_AN){for(const v of abgeschaltet.wege)v.fluss=true;for(const q of abgeschaltet.geraete)q.aktiv=true;this.leerKetten.delete(g);this.event('speicher-wieder-da',{g});}
    continue;
   }
   if(g.akkuladung>0||vorher<=0)continue;
   const ende=new Set([g]),wege=[];
   for(const q of ende)for(const v of this.verbindungen)if(v.von===q){if(v.fluss)wege.push(v);v.fluss=false;v.puls=null;if(v.nach&&!(GERAETE[v.nach.typ].speicher&&(v.nach.typ==='batterie'||v.nach.ladung>0)))ende.add(v.nach);}
   const geraete=[...ende].filter(q=>q.aktiv);
   for(const q of ende)q.aktiv=false;
   this.leerKetten.set(g,{geraete,wege});
   this.event('speicher-leer',{g});
   if(this.phase==='lauf'&&!laden)this.fehler(g,'Der Akku ist leer. Lade ihn wieder auf oder starte den Versuch neu.');
  }
 }
 liftTick(dt){
  // Das Band läuft unabhängig vom Heben und Ausrollen der einzelnen Murmel.
  for(const g of this.gs)if(g.typ==='lift'&&this.hatFederAntrieb(g))g.foerderweg=(g.foerderweg??0)+dt*125*Math.sqrt(g.leistung??1);
  for(const [g,z] of this.liftZyklen){
   const antrieb=this.hatFederAntrieb(g);g.aktiv=antrieb;
   if(!antrieb)continue;
   if(z.phase==='zurueck'){
    z.elapsed+=dt;g.hub=Math.max(0,1-z.elapsed/.65);g.auslauf=Math.max(0,1-z.elapsed/.4);
    if(g.hub===0){z.phase='warten';z.elapsed=0;}
   }else if(z.phase==='warten'){
    z.elapsed+=dt;g.hub=(z.elapsed/2)%1;
    for(const b of [this.ball,...this.nebenMurmeln]){
     if(!b||b.imAufzug||b.phase!=='frei'&&b.wartetAufLift!==g.id)continue;
     const [x,y]=lokal(g,b.x,b.y);
     if(x< -5||x>48||y<85||y>144)continue;
     // Erst die sichtbare Ablage hält eine zwischen zwei Gabeln ankommende Kugel.
     if(b.phase==='frei'&&((y>=128&&b.vy>=0)||(b.aktuelleKontakte?.has(g.id)&&Math.abs(y-128)<.1))){b.waerme+=kinetisch(b);b.vx=b.vy=b.omega=0;b.phase='ruhe';b.wartetAufLift=g.id;[b.x,b.y]=punkt(g,[x,128]);}
     const [bx,by]=lokal(g,b.x,b.y),schritt=dt*125*Math.sqrt(g.leistung??1);
     const vorher=liftGabeln(g,(g.foerderweg??0)-schritt);
     const f=liftGabeln(g).find(f=>{
      if(f.s>LIFT_GERADE&&f.s<LIFT_UMFANG-LIFT_UMFANG/8)return false;
      const p=vorher[f.i],c=Math.cos(f.w),s=Math.sin(f.w),u=(bx-f.x)*c+(by-f.y)*s,v=-(bx-f.x)*s+(by-f.y)*c;
      const alt=-(bx-p.x)*Math.sin(p.w)+(by-p.y)*Math.cos(p.w);
      return u>=0&&u<=40&&v>=-18.5&&alt<=-18.5+Math.max(2,b.vy*dt);
     });
     if(!f)continue;
     z.ball=b;g.gabelIndex=f.i;g.gabelSitz=Math.max(0,Math.min(40,(bx-f.x)*Math.cos(f.w)+(by-f.y)*Math.sin(f.w)));
     z.obenBei=g.foerderweg+(LIFT_GERADE-f.s+LIFT_UMFANG)%LIFT_UMFANG;
     b.waerme+=kinetisch(b);b.vx=b.vy=b.omega=0;b.phase='ruhe';delete b.wartetAufLift;b.gefangenIn=g.id;b.imAufzug=true;
     g.entladen=false;g.murmelGeladen=true;g.auslauf=0;g.liftAusrollen=false;z.phase='heben';z.elapsed=0;this.nachlauf=false;
     const p=liftMurmel(g);[b.x,b.y]=punkt(g,[p.x,p.y]);
     if(['murmel','warte-murmel'].includes(this.current?.art))this.current={g,art:'halterung'};
     break;
    }
   }else{
    z.elapsed+=dt;
    if(z.phase==='heben'){g.hub=Math.max(0,Math.min(1,1-(z.obenBei-g.foerderweg)/LIFT_GERADE));g.ladung=g.hub;if(g.foerderweg>=z.obenBei){z.phase='ausrollen';z.elapsed=0;g.liftAusrollen=true;}}
    else {const dauer=2*Math.hypot(44-(g.gabelSitz??23),8)/Math.sqrt(2*GRAVITY*8/1.4);g.auslauf=Math.min(1,(z.elapsed/dauer)**2);}
    const b=z.ball??this.ball,p=liftMurmel(g);[b.x,b.y]=punkt(g,[p.x,p.y]);b.winkel=p.winkel;
    if(z.phase==='ausrollen'&&g.auslauf===1){
     const pos=port(g,'aus'),dx=44-(g.gabelSitz??23),len=Math.hypot(dx,8),dir=vektor(g,[dx/len,8/len]),speed=Math.sqrt(2*GRAVITY*8/1.4),waerme=b.waerme;
     for(const key of Object.keys(b))delete b[key];Object.assign(b,murmel(...pos,dir[0]*speed,dir[1]*speed),{waerme});
     this.initial=(this.initial??0)+GRAVITY*250+kinetisch(b);this.ballOwner=g;this.letzterNachschuss=this.zeit;g.entladen=true;g.murmelGeladen=false;g.fahrten=(g.fahrten??0)+1;z.phase='zurueck';z.elapsed=0;
     if(b===this.ball){if(this.current?.art==='halterung')this.current={g,art:'murmel'};else{this.nachlauf=true;this.nachlaufZeit=0;}}
    }
   }
  }
 }
 heizTick(dt){
  for(const g of this.gs)if(g.typ==='wasser'){
   g.verdampft=false;
   const v=this.verbindungen.find(v=>v.nach===g&&v.art==='kontakt');
   if(!g.aktiv||!v?.von.aktiv||!v.fluss||this.current?.g===g&&this.current.art==='station')continue;
   g.wassermenge??=1;if(g.wassermenge<=0)continue;
   const leistung=(v.von.energieWeiter??1)*(v.von.leistung??1),rate=8*leistung;
   const bisSieden=Math.max(0,100-(g.temperatur??20))/rate;
   g.temperatur=Math.min(100,(g.temperatur??20)+rate*dt);
   if(dt>bisSieden){g.verdampft=true;g.wassermenge=Math.max(0,g.wassermenge-(dt-bisSieden)*leistung/20);}
  }
 }
 treffeRad(b,g){
  if(b.phase!=='frei')return false;
  b.radKontakte??=new Set();if(b.radKontakte.has(g.id))return false;
  const stoss=g.typ==='stossfeder'?stossfederStoss(b,g):murmelradStoss(b,g);if(!stoss)return false;
  if(stoss.mittig){this.fehler(g,'Triff den Rand oberhalb oder unterhalb der Achse. Ein Stoß genau zur Mitte dreht das Rad nicht.');return true;}
  b.radKontakte.add(g.id);
  const energie=stoss.energie+(this.stossAbgaben.get(g)?.nutzbar??0)*((this.stossAbgaben.get(g)?.rest??0)/(this.stossAbgaben.get(g)?.dauer??1))**2;
  const dauer=Math.min(this.level.stossGrenze??8,Math.sqrt(energie)/40*(this.level.stossFaktor??1));if(dauer<.2){this.fehler(g,'Die Murmel bewegt sich zu langsam, um das Rad anzutreiben.');return true;}
  g.ladeImpulse=(g.ladeImpulse??0)+1;g.antrieb=1;g.antriebsRichtung=stoss.richtung;g.stossEnergie=energie;g.aktiv=true;
  const a={g,dauer,rest:dauer,nutzbar:energie,warten:g.typ==='stossfeder'?.4:0};this.stossAbgaben.set(g,a);
  this.letzterNachschuss=this.zeit;
  if(b===this.ball){this.nachlauf=true;this.nachlaufZeit=0;}
  if(!this.visited.has(g.id)){this.event('pfeil',{energie:'bewegung'});this.besuche(g,'bewegung','kugel');}
  else {
   const seen=new Set();let q=g;
   while(q&&!seen.has(q)){seen.add(q);q.aktiv=true;const v=this.verbindungen.find(v=>v.von===q);if(!v?.nach||!this.visited.has(v.nach.id))break;
    v.fluss=true;v.puls=null;q=v.nach;a.nutzbar*=eta[q.typ]??1;
    if(GERAETE[q.typ].speicher){q.aktiv=true;break;}
   }
  }
  return true;
 }
 radKontakte(b){
  for(const g of this.gs)if(['murmelrad','stossfeder','wasserrad'].includes(g.typ)){
   if(Math.hypot(b.x-g.x,b.y-g.y)>85)b.radKontakte?.delete(g.id);
   if(b.phase==='frei'&&trifft(b,g))this.treffeRad(b,g);
  }
 }
 stossTick(dt){
  for(const a of this.stossAbgaben.values()){
   if(a.warten>0){a.warten=Math.max(0,a.warten-dt);a.g.antrieb=0;continue;}
   a.rest=Math.max(0,a.rest-dt);a.g.antrieb=Math.sqrt(a.rest/a.dauer);if(a.g.typ==='stossfeder'){a.g.stossSpann=a.rest/a.dauer;a.g.ladung=a.g.stossSpann;}
   if(a.rest>0)continue;this.stossAbgaben.delete(a.g);const ende=this.trenneAntrieb(a.g);
   this.event('antrieb-aus',{g:a.g});
   if(this.phase==='lauf'&&ende.has(this.current?.g))this.fehler(a.g,'Der Stoßantrieb ist ausgelaufen. Für diesen Aufbau reicht der Stoß nicht. Lass die Murmel mit mehr Bewegungsenergie am Rand auftreffen.');
  }
 }
 wasserTick(dt){
  for(const g of this.gs)if(g.typ==='hochbehaelter'){
   g.ueberlaufRate=0;
   // Bei geschlossenem Ablauf bleibt der Vorrat voll; nur der zusätzliche
   // Zufluss verlässt den Tank über den Rand. Ein stehender voller Tank tropft nicht.
   if(!this.wasserAbgaben.has(g)&&g.fuellung>=1-1e-9&&this.hatFederAntrieb(g)){
    const pumpe=this.verbindungen.find(v=>v.nach===g)?.von;
    g.ueberlaufRate=Math.max(0,pumpe?.leistung??1)/6;
    g.ueberlaufMenge=(g.ueberlaufMenge??0)+g.ueberlaufRate*dt;
    g.ueberlaufZeit=(g.ueberlaufZeit??0)+dt;
   }
  }
  for(const [g,abgabe] of this.wasserAbgaben){
   const a=this.pumpAntriebe.get(g);
   const versorgt=a&&a.gs.every(q=>q.aktiv)&&a.vs.every(v=>v.fluss)&&
    (a.quelle.typ!=='hochbehaelter'||this.wasserAbgaben.has(a.quelle)&&a.quelle.fuellung>0);
   const zufluss=versorgt?1/abgabe.dauer:0;
   g.fuellung=Math.max(0,Math.min(1,g.fuellung+dt*(zufluss-1/abgabe.dauer)));g.ladung=g.fuellung;
   if(g.fuellung>1e-9)continue;g.fuellung=0;g.ladung=0;this.wasserAbgaben.delete(g);this.pumpAntriebe.delete(g);
   // Abschalten endet am nächsten Speicher: dessen gespeicherte Energie bleibt nutzbar.
   const ende=new Set([g]);for(const q of ende)for(const v of this.verbindungen)if(v.von===q){
    v.fluss=false;v.puls=null;
    if(v.nach&&!(GERAETE[v.nach.typ].speicher&&(v.nach.typ==='batterie'||v.nach.ladung>0)))ende.add(v.nach);
   }
   for(const q of ende)q.aktiv=false;
   this.event('speicher-leer',{g});
   if(this.auslaufZiel&&!this.wasserAbgabe){const ziel=this.auslaufZiel;this.auslaufZiel=null;this.erfolg(ziel);return;}
   if(this.phase==='lauf'&&this.current&&ende.has(this.current.g))this.fehler(g,'Der Wasservorrat ist leer, bevor die Energie das Ziel erreicht hat. Lass die Pumpe nachfördern oder verkürze die Kette.');
  }
 }

 murmelEinrasten(){
  const g=einrasten(this.ball,this.gs);if(!g)return false;
  this.nachlauf=false;
  if(this.current?.art==='murmel')this.current={g,art:'halterung'};
  this.bilanz={quelle:this.initial,nutzbar:GRAVITY*Math.max(0,BUEHNE.h-this.ball.y),umgebung:this.ball.waerme};
  return true;
 }
 bewegeMurmel(dt){
  const b=this.ball;schritt(b,this.segments,dt);
  for(const g of this.gs)if(g.typ==='glocke'&&glockenAbstand(b,g)>b.r+6)b.glockenKontakte?.delete(g.id);
 }
 schlageGlocke(g){
  const b=this.ball;b.glockenKontakte??=new Set();
  if(b.glockenKontakte.has(g.id))return false;
  glockenstoss(b,g);b.glockenKontakte.add(g.id);
  g.anschlagZeit=this.zeit;g.seit=this.zeit;g.aktiv=true;g.schwung=0;
  if(this.zaehlMurmel!==b){this.zaehlMurmel=b;g.treffer=0;}g.treffer=(g.treffer??0)+1;
  this.event('anschlag',{g});return true;
 }
 murmelNachlauf(dt){
  const b=this.ball;this.bewegeMurmel(dt);this.radKontakte(b);this.nachlaufZeit+=dt;
  if(this.murmelEinrasten())return;
  for(const g of this.gs)if(g.typ==='glocke'&&trifft(b,g))this.schlageGlocke(g);
  const ausserhalb=b.y>BUEHNE.h+b.r||b.x<-b.r||b.x>BUEHNE.w+b.r;
  if(ausserhalb||this.nachlaufZeit>10){
   b.ausserhalb=ausserhalb;
   b.waerme+=kinetisch(b);b.vx=b.vy=b.omega=0;b.phase='ruhe';this.nachlauf=false;
  }
 }
 step(dt){this.zeit+=dt;this.steps++;if(this.nachlauf)this.murmelNachlauf(dt);
  // Liegt die Murmel auf einer Feder oder im Aufzug, die nichts antreibt, käme die Maschine nie weiter.
  if(this.current?.art==='halterung'){
   const g=this.current.g;this.ohneAntrieb=this.hatFederAntrieb(g)||this.stossAbgabe?0:(this.ohneAntrieb??0)+dt;
   if(this.ohneAntrieb>3)return this.fehler(g,`Die Murmel ist ${g.typ==='lift'?'am Aufzug':'auf der Startfeder'} angekommen, aber dort fehlt der Antrieb. Treibe das Bauteil an, bevor oder während die Murmel ankommt.`);
  }else this.ohneAntrieb=0;
  if(['halterung','akku-laden'].includes(this.current?.art))return;if(this.zeit-(this.letzterNachschuss??0)>60*Math.max(1,this.verzoegerung))return this.fehler(this.current?.g,'Die Maschine ist noch nicht am Ziel. Prüfe den Aufbau und versuche es erneut.');const a=this.current;if(!a||a.art==='vorrat'||a.art==='betrieb'||a.art==='akku-laden')return;
 if(a.art==='murmel'){const b=this.ball;this.bewegeMurmel(dt);
  if(this.murmelEinrasten())return;
  if(b.fangEintritt&&this.eintritt===undefined){const e=b.fangEintritt;this.eintritt=e.bewegung;this.eintrittKonto={bewegung:e.bewegung,hoehe:GRAVITY*Math.max(0,BUEHNE.h-e.y),umgebung:e.waerme};}
  if(this.level.bergauf){
   const z=this.level.bergauf;this.bergauf??={unten:false,tiefsterPunkt:b.y,anstieg:0};
   if(b.x>=z.x0&&b.x<=z.x1&&b.y>=z.y0&&b.y<=z.y1)this.bergauf.unten=true;
   if(this.bergauf.unten){this.bergauf.tiefsterPunkt=Math.max(this.bergauf.tiefsterPunkt,b.y);this.bergauf.anstieg=this.bergauf.tiefsterPunkt-b.y;}
  }
  // Ist das Bremsen die Aufgabe, ist das Bremsstück der letzte Wandler der Kette.
  if(!this.bremsEvent){const br=this.gs.find(g=>g.typ==='bremse'&&b.kontakte.has(g.id));
   if(br){this.bremsEvent=true;if(this.level.bahnZiel==='bremsen'){this.bremsGlied=br;this.event('pfeil',{energie:'bewegung'});this.event('station',{g:br});}}}
  this.bilanz={quelle:this.initial,nutzbar:kinetisch(b)+GRAVITY*Math.max(0,BUEHNE.h-b.y),umgebung:b.waerme};
  if(this.level.bahnZiel){
   let geschafft=this.level.bahnZiel==='anstieg'&&this.bergauf?.unten&&this.bergauf.anstieg>=this.level.bergauf.mindestAnstieg;
   if(this.level.bahnZiel==='bremsen')for(const g of this.gs.filter(g=>g.typ==='bremse'&&b.kontakte.has(g.id))){
    const [x,y]=lokal(g,b.x,b.y),halb=(g.laenge||260)/2;
    this.bremsStrecken??=new Map();let weg=this.bremsStrecken.get(g.id);
    if(Math.abs(x)<=halb&&Math.abs(y)<=b.r+4){if(!weg){weg={start:x,strecke:0};this.bremsStrecken.set(g.id,weg);}weg.strecke=Math.max(weg.strecke,Math.abs(x-weg.start));}
    if(weg){
     const ruht=b.aktuelleKontakte?.has(g.id)&&Math.hypot(b.vx,b.vy)<Math.min(12,this.level.maxTempo)&&b.waerme>0;
     weg.ruheZeit=ruht?(weg.ruheZeit??0)+dt:0;
     if(weg.ruheZeit>=.4){this.bremsAuslaufTempo=Math.hypot(b.vx,b.vy);geschafft=true;}
    }
    if(weg&&!weg.geprueft&&weg.strecke>=Math.min(2*b.r,halb)&&Math.abs(x)>halb&&Math.abs(y)<=b.r+8){
     weg.geprueft=true;this.bremsAuslaufTempo=Math.hypot(b.vx,b.vy);
     if(this.bremsAuslaufTempo>this.level.maxTempo)return this.fehler(g,'Die Murmel verlässt das Bremsstück noch zu schnell. Verlängere den Bremsweg oder verringere das Gefälle.');
     geschafft=true;
    }
   }
   if(geschafft){this.nachlauf=true;this.nachlaufZeit=0;if(this.bremsGlied)this.event('pfeil',{energie:'thermisch',letzter:true});return this.erfolg(this.ballOwner);}
  }
  for(const g of this.gs.filter(g=>['glocke','fang','murmelrad','stossfeder','wasserrad'].includes(g.typ))){if(!trifft(b,g))continue;
   if(g.id===this.level.ziel&&this.level.bergauf&&(!this.bergauf?.unten||this.bergauf.anstieg<this.level.bergauf.mindestAnstieg)){
    b.phase='ruhe';return this.fehler(g,!this.bergauf?.unten?'Der Trichter allein reicht noch nicht. Führe die Murmel zuerst durch den markierten Muldenbereich und dann wieder bergauf.':'Die Murmel muss nach der Mulde wieder deutlich an Höhe gewinnen. Baue eine ansteigende Schiene zum Trichter.');
   }
   if(g.typ==='fang'){
    if(this.eintritt===undefined){this.eintritt=kinetisch(b);this.eintrittKonto={bewegung:kinetisch(b),hoehe:GRAVITY*Math.max(0,BUEHNE.h-b.y),umgebung:b.waerme};}
    if(!this.visited.has(g.id)){
     this.event('pfeil',{energie:'bewegung'});
     if(g.id===this.level.ziel||this.level.zielTyp==='fang'){this.nachlauf=true;this.nachlaufZeit=0;this.besuche(g,'bewegung','kugel');return;}
     this.visited.add(g.id);this.event('station',{g});
    }
    continue;
   }
   if(['murmelrad','stossfeder','wasserrad'].includes(g.typ)){if(this.treffeRad(b,g))return;continue;}
   if(g.typ==='glocke'){
    if(!this.schlageGlocke(g))continue;this.nachlauf=true;this.nachlaufZeit=0;
    this.event('pfeil',{energie:'bewegung'});this.besuche(g,'bewegung','kugel');return;
   }
   this.event('pfeil',{energie:'bewegung'});b.phase='ruhe';this.besuche(g,'bewegung','kugel');return;
  }
  if(b.y>BUEHNE.h+b.r||b.x<-b.r||b.x>BUEHNE.w+b.r||b.zeit>14){b.ausserhalb=b.y>BUEHNE.h+b.r||b.x<-b.r||b.x>BUEHNE.w+b.r;b.phase='ruhe';this.fehler(this.ballOwner,'Die Murmel erreicht das Ziel nicht. Prüfe Gefälle, Schienenübergänge und die Höhe am Ausgang.');}return;
 }
 a.elapsed+=dt/(this.verzoegert()?this.verzoegerung:1);const u=Math.min(1,a.elapsed/a.dauer);
 if(a.art==='warte-murmel'){if(a.g.typ!=='lift'&&this.ball?.gefangenIn===a.g.id)this.weiter();return;}
 if(a.art==='feder-ausloesen'){a.g.spann=1-u;if(u===1){a.g.ladung=0;a.g.schuesse=1;this.federZyklen.set(a.g,{phase:'spannen',elapsed:0});this.event('phase',{text:'Entladen · Feder gibt Energie ab'});this.event('station',{g:{...a.g,id:a.g.id+'-entladen'}});this.starteMurmel(a.g);}return;}
 if(a.art==='ausrollen'){a.g.auslauf=u*u;if(u===1){this.phase='warten';this.freigeben();}return;}
 if(a.art==='station'&&a.g.typ==='lift'){a.g.hub=Math.min(1,(a.g.foerderweg??0)/LIFT_GERADE);if(a.g.hub===1)this.weiter();return;}
 if(a.art==='station'){a.g.spann=a.g.typ==='feder'?u:0;a.g.hub=(a.g.typ==='lift')?u:0;a.g.fuellung=a.g.typ==='hochbehaelter'?u:0;a.g.temperatur=a.g.typ==='wasser'?20+50*u:20;if(a.elapsed>=a.dauer)this.weiter();}
 else {a.v.puls=u;if(a.elapsed>=a.dauer){a.v.puls=null;a.v.fluss=true;if(a.v.art==='aufwind'){this.event('station',{g:{id:'luft-'+a.g.id,typ:'luft'}});this.event('pfeil',{energie:'bewegung'});}this.besuche(a.v.nach,a.v.art==='aufwind'?'bewegung':GERAETE[a.g.typ].gibt,a.v.art);}}
 }
}
