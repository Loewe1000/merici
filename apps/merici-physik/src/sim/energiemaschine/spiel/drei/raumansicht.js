// Räumliche Ansicht der Werkstatt. Sie liest den Zustand der Simulation und zeichnet ihn; sie ändert nichts daran.
//
// Kamera: Die Blickrichtung steht immer senkrecht auf der Wand, das Auge sitzt aber etwas oberhalb und seitlich der
// Bildmitte (verschobene Projektion). Dadurch sieht man Oberseiten und Seiten der Teile, während jeder Punkt der
// Spielebene (z=0) genau dort liegt, wo ihn die flache Rechnung skala/offX/offY erwartet. Treffen, Ziehen, Einrasten und
// alle Bedienelemente bleiben deshalb pixelgenau.
import * as THREE from 'three';
import {GERAETE} from '../daten.js';
import {grenzen,liftMurmel,vektor} from '../geometrie.js';
import {entsorge,Schwarm,WAND_Z} from './bau.js';
import {baueModell,setzeLage,schienenSchluessel,murmelNetz} from './modelle.js';
import {baueRaum,baueLicht} from './raum.js';
import {Oberflaechen,Naehe,stoffMaterial} from './oberflaechen.js';
import {Effekte} from './effekte.js';
import {STUFEN,startStufe,Waechter} from './qualitaet.js';

const AUGE=[.1,.2]; // Versatz des Auges nach rechts und oben, bezogen auf den Abstand zur Spielebene
// Wohin ein schwenkbares Teil schaut: die Solarzelle zum Licht, der Rotor eines Windrads in den ankommenden oder erzeugten Wind.
export function blickrichtung(g,S){
 const v=S.verbindungen.find(v=>v.nach?.id===g.id),zu=q=>{const x=q.x-g.x,y=q.y-g.y,l=Math.hypot(x,y)||1;return [x/l,y/l];};
 if(g.typ==='solarzelle'){
  if(v?.art==='strahl')return zu(v.von);
  const licht=S.geraete.filter(q=>['sonne','lampe'].includes(q.typ)).sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y))[0];return licht?zu(licht):[-1,0];
 }
 if(v?.art==='aufwind')return [0,1];
 if(v?.art==='wind'){const [x,y]=vektor(v.von,[1,0]);return [-x,-y];}
 return vektor(g,[1,0]);
}
const passiv=g=>GERAETE[g.typ].passiv;

export function starteRaumansicht(canvas,optionen={}){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{return null;}
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),gpu=String(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'');
 return new Raumansicht(renderer,gpu,optionen);
}

class Raumansicht{
 constructor(renderer,gpu,{wahl='automatisch',beiWechsel=()=>{}}){
  this.renderer=renderer;this.gpu=gpu;this.beiWechsel=beiWechsel;this.verloren=false;this.aus=false;this.modelle=new Map();this.messung={bilder:0,ruhe:0,ms:0,zeiten:[]};
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
  // Farbwiedergabe wie bei einer Kamera: Glanzlichter laufen weich aus, statt auszubrennen.
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  this.szene=new THREE.Scene();this.szene.background=new THREE.Color('#b9c4bd');this.kamera=new THREE.PerspectiveCamera();this.kamera.matrixAutoUpdate=true;
  this.welt=new THREE.Group();this.welt.scale.y=-1;this.szene.add(this.welt);
  this.oberflaechen=new Oberflaechen(renderer);const u=this.oberflaechen.uniforms;this.naehe=new Naehe(u);
  this.stoff=stoffMaterial(u);this.verboten=stoffMaterial(u,{color:'#ff7a68',transparent:true,opacity:.55});
  this.sonne=baueLicht(this.szene,renderer);this.raum=new THREE.Group();this.welt.add(this.raum);baueRaum(this.raum,this.stoff,u);
  this.teile=new THREE.Group();this.welt.add(this.teile);
  this.flecken=new Schwarm(this.welt,new THREE.PlaneGeometry(2,2),{weich:true,platz:40,ordnung:1});
  this.effekte=new Effekte(this.welt,this.stoff);
  this.kugeln=[];this.fotoTeile=new THREE.Group();this.fotoTeile.visible=false;this.welt.add(this.fotoTeile);
  this.ruhig=matchMedia('(prefers-reduced-motion: reduce)');this.auge=[...AUGE];
  const el=renderer.domElement;
  // iPadOS nimmt Seiten im Hintergrund manchmal den Grafikspeicher weg. Bis er zurück ist, zeichnet die flache Ansicht.
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();this.verloren=true;el.hidden=true;});
  el.addEventListener('webglcontextrestored',()=>{this.verloren=false;el.hidden=this.aus;this.oberflaechen.backe();this.szene.environment?.dispose();const lichter=[];this.szene.traverse(o=>{if(o.isLight)lichter.push(o);});for(const l of lichter)l.removeFromParent();this.sonne=baueLicht(this.szene,renderer);this.stufe(this.stufenName);this.schluessel=null;});
  this.waehle(wahl);
 }
 get name(){return STUFEN[this.stufenName].name;}
 get bereit(){return !this.verloren&&!this.aus;}
 waehle(wahl){
  this.wahl=wahl;this.aus=wahl==='flach';this.renderer.domElement.hidden=!this.bereit;
  const name=STUFEN[wahl]?wahl:startStufe(this.gpu);this.waechter=wahl==='automatisch'?new Waechter(name,n=>this.stufe(n)):null;this.stufe(name);
 }
 stufe(name){
  this.stufenName=name;const s=STUFEN[name];this.schluessel=null;this.sonne.castShadow=s.schatten>0;
  if(s.schatten&&this.sonne.shadow.mapSize.x!==s.schatten){this.sonne.shadow.map?.dispose();this.sonne.shadow.map=null;this.sonne.shadow.mapSize.set(s.schatten,s.schatten);}
  this.beiWechsel(name);
 }
 groesse(W,H){
  const dichte=Math.min(STUFEN[this.stufenName].dichte,window.devicePixelRatio||1),key=[W,H,dichte].join('/');
  if(key===this.groessenSchluessel)return;this.groessenSchluessel=key;this.W=W;this.H=H;this.renderer.setPixelRatio(dichte);this.renderer.setSize(W,H);
 }
 // Blick auf ein Rechteck der Spielebene. Weltkoordinaten zeigen nach unten, three.js nach oben.
 blick(k,{x0,y0,x1,y1},[ax,ay]=this.auge,weite=1.55){
  const b=x1-x0,h=y1-y0,D=Math.max(weite*Math.max(b,h),700),ex=(x0+x1)/2+ax*D,ey=(y0+y1)/2-ay*D,n=Math.max(40,D-240),f=D+260,q=n/D;
  k.position.set(ex,-ey,D);k.projectionMatrix.makePerspective((x0-ex)*q,(x1-ex)*q,(ey-y0)*q,(ey-y1)*q,n,f);k.projectionMatrixInverse.copy(k.projectionMatrix).invert();k.updateMatrixWorld();return D;
 }
 modell(g){
  const passend=passiv(g)?schienenSchluessel(g):g.typ+'/'+!!g.fest;let m=this.modelle.get(g.id);
  if(m&&m.userData.schluessel!==passend){entsorge(m);m.removeFromParent();m=null;}
  if(!m){m=baueModell(g,this.stoff);m.userData.schluessel=passend;this.teile.add(m);this.modelle.set(g.id,m);}
  m.userData.gesehen=true;setzeLage(m,g);return m;
 }
 // Neue Ausrichtungen gleiten in kurzer Zeit in ihre Lage.
 richte(m,g,S){
  if(!m.userData.richte)return;const ziel=blickrichtung(g,S),ist=m.userData.blick;
  if(!ist||this.ruhig.matches||Math.hypot(ziel[0]-ist[0],ziel[1]-ist[1])<.01)m.userData.blick=[...ziel];
  else{for(const i of [0,1])ist[i]+=(ziel[i]-ist[i])*.2;this.dreht=true;}
  m.userData.richte(...m.userData.blick);
 }
 // Zustand, von dem das Bild abhängt. Bleibt er gleich, wird nichts neu gezeichnet: Das schont den Akku.
 zustand(S,sicht,zug){
  const t=S.engine&&!S.pause?performance.now():0,teile=S.geraete.map(g=>[g.id,g.typ,g.x,g.y,g.drehung,g.spiegel,g.laenge,g.kontrollpunkt,g.akkuladung,g.fuellung,g.aktiv,g.windBetrieb,g.fest,g.untergegangen]);
  return JSON.stringify([t,sicht,this.W,this.H,this.stufenName,S.flussZeit,S.modus,S.umgebung,teile,zug&&[zug.ok,zug.g.typ,zug.g.x,zug.g.y,zug.g.drehung,zug.g.laenge,zug.g.spiegel],S.verbindungen.map(v=>[v.von.id,v.nach?.id,v.art,v.pfad])]);
 }
 zeichne(S,sicht,zug){
  const jetzt=performance.now(),schluessel=this.zustand(S,sicht,zug),buehne=this.renderer.domElement.parentElement;this.groesse(buehne.clientWidth,buehne.clientHeight);
  if(!this.W||!this.H)return;
  if(schluessel===this.schluessel&&!this.fahrt&&!this.dreht){this.messung.ruhe++;this.letztes=null;return;}
  this.schluessel=schluessel;
  if(this.letztes){const dt=(jetzt-this.letztes)/1000;this.waechter?.bild(dt);this.messung.zeiten.push(dt);if(this.messung.zeiten.length>240)this.messung.zeiten.shift();}
  this.letztes=jetzt;
  const t=S.engine?.zeit??S.flussZeit??0;
  for(const m of this.modelle.values())m.userData.gesehen=false;
  this.dreht=false;
  for(const g of S.geraete){const m=this.modell(g);m.userData.lebe(g,t);this.richte(m,g,S);this.faerbe(m,false);}
  if(zug){const g={...zug.g,id:'zug'},m=this.modell(g);m.position.z=8;m.userData.lebe(g,t);this.richte(m,g,S);this.faerbe(m,!zug.ok);}
  for(const [id,m]of this.modelle)if(!m.userData.gesehen){entsorge(m);m.removeFromParent();this.modelle.delete(id);}
  this.murmeln(S);this.effekte.aktualisiere(S,S.flussZeit||0);this.schattenflecken(S,zug);
  if(this.fahrt){const u=Math.min(1,(jetzt-this.fahrt)/900),w=1-(1-u)**3;this.auge=[AUGE[0]-.42*(1-w),AUGE[1]+.1*(1-w)];if(u===1)this.fahrt=null;}
  // Geht die Sonne im Spiel unter, wird es auch in der Werkstatt dämmrig.
  const tag=S.geraete.some(g=>g.untergegangen)?.42:1;this.tag??=1;if(Math.abs(tag-this.tag)>.004){this.tag+=(tag-this.tag)*(this.ruhig.matches?1:.05);this.dreht=true;}else this.tag=tag;this.tageslicht??={sonne:this.sonne.intensity,raum:this.szene.environmentIntensity};this.sonne.intensity=this.tageslicht.sonne*this.tag;this.szene.environmentIntensity=this.tageslicht.raum*(.35+.65*this.tag);
  this.blick(this.kamera,sicht);this.licht(sicht);
  this.renderer.info.reset();this.umriss(sicht);this.renderer.render(this.szene,this.kamera);this.messung.bilder++;this.messung.ms=performance.now()-jetzt;
 }
 umriss(sicht){this.raum.visible=false;const e=this.effekte.weich;for(const x of e)x.visible=false;this.naehe.zeichne(this.renderer,this.szene,sicht);this.raum.visible=true;for(const x of e)x.visible=true;}
 // Zu Beginn eines Levels schwenkt der Blick kurz von der Seite nach vorn und zeigt die Tiefe.
 schwenk(){if(!this.ruhig.matches&&this.stufenName!=='sparsam')this.fahrt=performance.now();}
 faerbe(m,nein){if(!!m.userData.nein===nein)return;m.userData.nein=nein;m.traverse(o=>{if(!o.isMesh)return;if(nein){if(o.material===this.stoff)o.material=this.verboten;}else if(o.material===this.verboten)o.material=this.stoff;});}
 murmeln(S){
  const orte=[];
  for(const b of S.engine?.nebenMurmeln??[])if(!b.ausserhalb)orte.push(b);
  if(S.kugel&&!S.kugel.ausserhalb&&!S.kugel.imAufzug)orte.push(S.kugel);
  // Murmeln, die noch in einer Halterung ruhen, zeichnet die flache Ansicht mit dem Gerät.
  for(const g of S.geraete){
   const am=(p)=>{const c=Math.cos(g.drehung||0),s=Math.sin(g.drehung||0),x=p.x*(g.spiegel?-1:1);orte.push({x:g.x+x*c-p.y*s,y:g.y+x*s+p.y*c,winkel:p.winkel});};
   if(g.typ==='lift'&&!g.entladen&&(!g.einzelMurmel||g.murmelGeladen))am(liftMurmel(g));
   if(g.typ==='feder'&&!g.entladen&&!g.einzelMurmel)am({x:GERAETE.feder.aus[0],y:GERAETE.feder.aus[1]});
  }
  while(this.kugeln.length<orte.length){const m=murmelNetz();this.kugeln.push(m);this.teile.add(m);}
  this.kugeln.forEach((m,i)=>{m.visible=i<orte.length;if(m.visible){m.position.set(orte[i].x,orte[i].y,0);m.rotation.z=orte[i].winkel||0;}});
 }
 // Sparsame Stufe: weiche Flecken auf der Wand statt berechneter Schatten.
 schattenflecken(S,zug){
  this.flecken.beginne();
  if(!this.sonne.castShadow){
   for(const g of [...S.geraete,...zug?[zug.g]:[]]){if(passiv(g)||g.typ==='kugel')continue;const b=grenzen(g);this.flecken.setze((b.x0+b.x1)/2+14,(b.y0+b.y1)/2+18,WAND_Z+1,0,(b.x1-b.x0)*.72,(b.y1-b.y0)*.7,'#5b4630',.5);}
  }
  this.flecken.ende();
 }
 licht({x0,y0,x1,y1}){
  if(!this.sonne.castShadow){this.sonne.position.set((x0+x1)/2-420,-(y0+y1)/2+620,900);this.sonne.target.position.set((x0+x1)/2,-(y0+y1)/2,0);return;}
  // Die Schattenkarte deckt nur den sichtbaren Ausschnitt ab und bleibt dadurch scharf.
  const mx=(x0+x1)/2,my=(y0+y1)/2,r=Math.hypot(x1-x0,y1-y0)/2+60,s=this.sonne;s.target.position.set(mx,-my,WAND_Z);s.position.set(mx-.42*r,-my+.62*r,WAND_Z+1.25*r);
  const k=s.shadow.camera,key=[mx,my,r].join('/');if(key!==this.lichtSchluessel){this.lichtSchluessel=key;k.left=-r;k.right=r;k.top=r;k.bottom=-r;k.near=1;k.far=r*2.8;k.updateProjectionMatrix();}
  this.renderer.shadowMap.needsUpdate=true;
 }
 // Einzelbild eines Teils für Teilekiste und Ziehbild, gezeichnet mit demselben Modell wie auf der Bühne.
 bild(ziel,g,breite,hoehe,rand=0){
  const r=this.renderer,b=grenzen(g),pr=rand?0:6*breite/112;
  const s=Math.min((breite-2*(rand||pr))/(b.x1-b.x0),(hoehe-2*(rand||pr))/(b.y1-b.y0)),mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2,sicht={x0:mx-breite/2/s,x1:mx+breite/2/s,y0:my-hoehe/2/s,y1:my+hoehe/2/s};
  const alt={auto:r.shadowMap.autoUpdate,hg:this.szene.background,sicht:this.welt.children.map(c=>c.visible),dichte:r.getPixelRatio(),rt:r.getRenderTarget()};
  const m=baueModell({...g,fest:false},this.stoff);setzeLage(m,g);m.userData.lebe({winkel:0,...g,id:'bild'},0);m.userData.richte?.(...(g.typ==='solarzelle'?[-.75,0]:[.8,0]));
  if(g.typ==='lift'&&!g.einzelMurmel){const k=murmelNetz(),p=liftMurmel(g);k.position.set(p.x,p.y,0);m.add(k);}
  this.welt.children.forEach(c=>c.visible=false);this.fotoTeile.visible=true;this.fotoTeile.add(m);this.szene.background=null;
  // Gezeichnet wird in ein eigenes Bildziel, damit das sichtbare Bild der Bühne unberührt bleibt.
  const rt=new THREE.WebGLRenderTarget(breite,hoehe,{samples:4,colorSpace:THREE.SRGBColorSpace}),k=this.fotoKamera??=new THREE.PerspectiveCamera(),wirft=this.sonne.castShadow,nah=this.oberflaechen.uniforms.uNahRahmen.value,rahmen=nah.clone();nah.set(-1e6,-1e6,1,1);
  rt.isXRRenderTarget=true;rt.texture.internalFormat='RGBA8'; // nur so wendet three.js Farbwiedergabe und Farbraum auch auf ein Bildziel an
  this.blick(k,sicht,[.24,.34],1.5);this.sonne.castShadow=false;this.sonne.position.set(mx-300,-my+500,900);this.sonne.target.position.set(mx,-my,0);r.setClearColor(0,0);r.setRenderTarget(rt);r.clear();r.render(this.szene,k);
  const px=new Uint8Array(breite*hoehe*4);r.readRenderTargetPixels(rt,0,0,breite,hoehe,px);r.setRenderTarget(alt.rt);rt.dispose();
  nah.copy(rahmen);this.sonne.castShadow=wirft;this.lichtSchluessel=null;this.schluessel=null;m.removeFromParent();entsorge(m);this.fotoTeile.visible=false;this.szene.background=alt.hg;this.welt.children.forEach((c,i)=>c.visible=alt.sicht[i]);
  // WebGL zählt Zeilen von unten und liefert vormultipliziertes Alpha.
  const bild=ziel.createImageData(breite,hoehe);for(let y=0;y<hoehe;y++)for(let x=0;x<breite;x++){const i=(y*breite+x)*4,j=((hoehe-1-y)*breite+x)*4,a=px[j+3];if(!a)continue;for(let c=0;c<3;c++)bild.data[i+c]=Math.min(255,px[j+c]*255/a);bild.data[i+3]=a;}
  ziel.putImageData(bild,0,0);
 }
 beende(){for(const m of this.modelle.values())entsorge(m);this.modelle.clear();this.renderer.setAnimationLoop(null);this.renderer.dispose();this.renderer.forceContextLoss();}
 werte(){const z=[...this.messung.zeiten].sort((a,b)=>a-b),i=this.renderer.info;return {stufe:this.stufenName,gpu:this.gpu,bilder:this.messung.bilder,ruhe:this.messung.ruhe,fps:z.length?1/z[z.length>>1]:0,langsam:z.length?1/z[Math.floor(z.length*.95)]:0,cpuMs:this.messung.ms,aufrufe:i.render.calls,dreiecke:i.render.triangles,geometrien:i.memory.geometries,texturen:i.memory.textures};}
}
