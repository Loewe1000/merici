// Alles, was zwischen den Bauteilen geschieht: Kabel, Riemen, Rohre, Wasser, Licht, Wind, Wärme, Schall und die
// Flussanzeige. Wege, Füllstände und Tempo stammen aus denselben Funktionen wie die flache Darstellung.
import * as THREE from 'three';
import {GERAETE} from '../daten.js';
import {port as weltPort,vektor,grenzen,kopfpunkt} from '../geometrie.js';
import {flussSpitzen,flussStaerke,FLUSS_FARBE} from '../fluss.js';
import {lichtkegel,flussStrahlen} from '../licht.js';
import {wasserStand} from '../wasserzeichnung.js';
import {waermeAbgaben,wellenBei} from '../waerme.js';
import {aufwindPfade,luftTeilchen} from '../zeichnen.js';
import {glockenAusklang} from '../glocke.js';
import {F,WAND_Z,RIEMEN_Z,KABEL_Z,bahn,kreisProfil,rundeEcken,Schwarm,ueberziehe} from './bau.js';
import {glasMaterial} from './oberflaechen.js';

const TAU=Math.PI*2;
const winkelForm=()=>{ // Pfeilspitze mit Einheitslänge 1, Spitze im Ursprung, wie in fluss.js
 const f=new THREE.Shape(),c=Math.cos(.85),s=Math.sin(.85),d=.34;f.moveTo(.18,0);f.lineTo(-c,-s-d*.3);f.lineTo(-c-d*.6,-s+d*.65);f.lineTo(-.42,0);f.lineTo(-c-d*.6,s-d*.65);f.lineTo(-c,s+d*.3);f.closePath();return new THREE.ShapeGeometry(f);
};
// Fließendes Wasser in Rohr und Strahl. uStand nennt Anfang und Ende des Wassers auf dem Weg: Beide Enden sind rund und
// wandern stufenlos, die hellen Schlieren laufen mit der Strömung. uv.x ist die Strecke entlang der Bahn (siehe bahn()).
const fliessend=(laenge,radius,schlank,mehr)=>{
 const m=new THREE.MeshStandardMaterial({color:'#3d9fd0',roughness:.08,emissive:'#0f4c70',emissiveIntensity:.25,...mehr}),u=m.userData.u={uStand:{value:new THREE.Vector2()},uZeit:{value:0},uForm:{value:new THREE.Vector3(laenge,radius,schlank)}};m.userData.eigen=true;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uStand;uniform float uZeit;uniform vec3 uForm;varying vec2 vLauf;').replace('#include <begin_vertex>',`#include <begin_vertex>
   float wrad=uForm.y*(1.-uForm.z*uv.x/uForm.x),wab=min(uv.x-uStand.x,uStand.y-uv.x)/(wrad*1.8),wrund=wab<=0.?0.:sqrt(1.-pow(max(0.,1.-wab),2.));
   transformed-=normal*(wrad*(1.-wrund)-uForm.z*.9*sin(uv.x*.21-uZeit*30.)*wrund);vLauf=vec2(uv.x,uv.y/uForm.y);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   uniform float uZeit;varying vec2 vLauf;
   float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>',`#include <color_fragment>
   {float s=vLauf.x-uZeit*150.;float w=wn(vec2(s*.055,vLauf.y*1.7))*.65+wn(vec2(s*.13,vLauf.y*3.1+7.))*.35;
    diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.72,.9,.97),smoothstep(.5,.8,w)*.75);}`);
 };
 m.customProgramCacheKey=()=>'fliessend';return m;
};
const teile=(weg,schritt)=>weg.flatMap((p,i)=>{if(!i)return [p];const a=weg[i-1],n=Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])/schritt));return Array.from({length:n},(_,k)=>[a[0]+(p[0]-a[0])*(k+1)/n,a[1]+(p[1]-a[1])*(k+1)/n]);});
const strecke=weg=>weg.reduce((s,p,i)=>s+(i?Math.hypot(p[0]-weg[i-1][0],p[1]-weg[i-1][1]):0),0);
export class Effekte{
 constructor(wurzel,stoff){
  this.wurzel=new THREE.Group();wurzel.add(this.wurzel);this.stoff=stoff;this.wege=new Map();
  this.spitzen=new Schwarm(this.wurzel,winkelForm(),{platz:400,ordnung:8});
  this.striche=new Schwarm(this.wurzel,new THREE.PlaneGeometry(1,1),{platz:200,ordnung:7});
  this.flecken=new Schwarm(this.wurzel,new THREE.PlaneGeometry(2,2),{weich:true,platz:64,ordnung:6});
  this.tropfen=new Schwarm(this.wurzel,new THREE.CircleGeometry(1,10),{platz:64,ordnung:7});
  this.boegen=new Schwarm(this.wurzel,new THREE.RingGeometry(.96,1,28,1,-.7,1.4),{platz:12,ordnung:7});
  const farbe=(c,rau,metall=0,mehr={})=>new THREE.MeshStandardMaterial({color:c,roughness:rau,metalness:metall,...mehr});
  this.mat={glas:glasMaterial('#eef7f8',.34,.6)};
  this.lichter=new Map();
 }
 // Netze bleiben erhalten, solange sich ihr Weg nicht ändert.
 weg(id,schluessel,bauen){
  let w=this.wege.get(id);if(!w||w.schluessel!==schluessel){if(w)this.entferne(w);w={schluessel,gruppe:new THREE.Group()};bauen(w);this.wurzel.add(w.gruppe);this.wege.set(id,w);this.neu=true;}
  w.gesehen=true;return w;
 }
 get weich(){return [this.spitzen,this.striche,this.flecken,this.tropfen,this.boegen].map(s=>s.netz).concat([...this.lichter.values()].map(l=>l.gruppe));}
 fest(w,geo,farbe,stoff){return this.netz(w,ueberziehe(geo,farbe,stoff),this.stoff);}
 entferne(w){w.gruppe.traverse(o=>{o.geometry?.dispose();if(o.material?.userData.eigen)o.material.dispose();});w.gruppe.removeFromParent();}
 netz(w,geo,mat,schatten=true){const m=new THREE.Mesh(geo,mat);m.castShadow=schatten;m.receiveShadow=schatten;w.gruppe.add(m);return m;}
 fluss(pfad,t,breite,anteil,z){
  const {deck}=flussStaerke(breite,anteil);
  for(const {x,y,w,spitze}of flussSpitzen(pfad,t,breite,anteil))this.spitzen.setze(x,y,z,w,spitze*1.18,spitze*1.18,FLUSS_FARBE,deck);
 }
 aktualisiere(S,t){
  this.neu=false;for(const w of this.wege.values())w.gesehen=false;
  const schwaerme=[this.spitzen,this.striche,this.flecken,this.tropfen,this.boegen];for(const s of schwaerme)s.beginne();
  const anteil=g=>(g.leistung??1)*(S.umgebung?g.energieWeiter??1:1),von=g=>S.verbindungen.find(v=>v.von===g);
  for(const v of S.verbindungen){
   if(!v.nach)continue;const e=anteil(v.von),zeit=v.von.flussZeit??S.flussZeit??0,laeuft=v.fluss||v.puls!==null&&v.puls!==undefined,id=v.von.id+'>'+v.nach.id+'/'+v.art;
   if(v.art==='kabel'&&v.pfad){this.kabel(id,v);if(laeuft)this.fluss(v.pfad,zeit,3.4,e,KABEL_Z+4.4);}
   else if(v.art==='riemen')this.riemen(id,v,laeuft&&!v.leerlauf,zeit,e);
   else if(v.pfad&&['oben','wasser'].includes(v.art))this.rohr(id,v,zeit,t,e,S.modus==='bau');
   else if(v.art==='wind'&&v.von.aktiv)this.wind(weltPort(v.von,'aus'),weltPort(v.nach,'ein','wind'),zeit,e);
  }
  for(const v of S.verbindungen)if(v.art==='wind'&&!v.nach&&v.von.aktiv){const a=weltPort(v.von,'aus'),d=vektor(v.von,[1,0]);this.wind(a,[a[0]+d[0]*700,a[1]+d[1]*700],v.von.flussZeit??0,anteil(v.von));}
  for(const g of S.geraete){
   if(!g.aktiv)continue;const v=von(g);
   if(g.typ==='kerze'||g.typ==='heizplatte'&&(v?.art==='aufwind'||!v?.nach)){
    const a=weltPort(g,'aus'),y=v?.nach?v.nach.typ==='windrad'?weltPort(v.nach,'ein','aufwind')[1]:v.nach.y+GERAETE[v.nach.typ].box[1]/2:Math.max(20,a[1]-200);
    aufwindPfade(a,[a[0],y]).forEach((p,i)=>this.fluss(p,t,2.8,anteil(g),[-14,10,-4][i]));
    const hoehe=a[1]-y;for(let i=0;i<5;i++)this.flecken.setze(a[0],a[1]-hoehe*(i+.5)/5,-20,0,30,hoehe/6,'#ffd9a0',.16*Math.sqrt(g.leistung??1));
   }
   if(g.typ==='kerze'){const p=[g.x,g.y-54];this.flecken.setze(...p,16,0,34,34,'#ffc65a',.5+.05*Math.sin(t*19));this.flecken.setze(...p,WAND_Z+3,0,130,120,'#ffd27a',.34);}
   if(['lampe','sonne'].includes(g.typ))this.licht(g,S.geraete,t,anteil(g));
   if(['glocke','lautsprecher'].includes(g.typ))this.schall(g,S.engine?.zeit??t);
  }
  for(const [g,l]of this.lichter)if(l.stand!==this.bild)l.gruppe.visible=false;
  for(const [g,l]of this.lichter)if(!S.geraete.includes(g)){l.gruppe.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});l.gruppe.removeFromParent();this.lichter.delete(g);}
  for(const g of S.geraete){if(g.typ==='wasser'&&g.verdampft&&(g.wassermenge??1)>0)this.dampf(g,S.engine?.zeit??t);if(g.typ==='hochbehaelter'){const zu=S.verbindungen.find(v=>v.nach===g&&v.art==='oben');if(zu)this.zulauf(g,zu,t);if(g.ueberlaufRate>0)this.ueberlauf(g);}}
  this.waerme(S,t);
  for(const [id,w]of this.wege)if(!w.gesehen){this.entferne(w);this.wege.delete(id);this.neu=true;}
  for(const s of schwaerme)s.ende();this.bild=(this.bild??0)+1;return this.neu;
 }
 kabel(id,v){
  const enden=[v.anschlussAus,v.anschlussEin];
  this.weg(id,JSON.stringify([v.pfad,enden.map(a=>a?.n)]),w=>{
   this.fest(w,bahn(rundeEcken(v.pfad,14,8),kreisProfil(3.4,12),{z:KABEL_Z}),F.gummi,'gummi');
   // Kleine Stecker zeigen, an welcher Seite das Kabel sitzt.
   enden.forEach(a=>{if(!a?.n)return;const [x,y]=a.p,[nx,ny]=a.n;this.fest(w,bahn([[x-nx*5,y-ny*5],[x+nx*7,y+ny*7]],kreisProfil(5.8,16),{z:KABEL_Z}),F.stahl,'metall');this.fest(w,bahn([[x+nx*7,y+ny*7],[x+nx*15,y+ny*15]],kreisProfil(4.8,16),{z:KABEL_Z,skala:u=>1-.2*u}),F.gummi,'gummi');});
  });
 }
 riemen(id,v,laeuft,t,e){
  const a=weltPort(v.von,'aus'),b=weltPort(v.nach,'ein','riemen'),ra=GERAETE[v.von.typ].scheibe,rb=GERAETE[v.nach.typ].scheibe;
  const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d<1)return;
  const th=Math.atan2(dy,dx),be=Math.acos(Math.max(-1,Math.min(1,(ra-rb)/d))),an=(p,r,w)=>[p[0]+Math.cos(w)*r,p[1]+Math.sin(w)*r];
  this.weg(id,JSON.stringify([a,b,ra,rb]),w=>{
   // Geschlossener Riemen: zwei Tangenten und die beiden Bögen um die Scheiben.
   const pfad=[],bogen=(p,r,von,bis)=>{for(let i=0;i<=14;i++)pfad.push(an(p,r,von+(bis-von)*i/14));};
   bogen(b,rb,th-be,th+be);bogen(a,ra,th+be,th-be+TAU);pfad.push(pfad[0]);
   this.fest(w,bahn(pfad,[[-1.7,-3.4],[1.7,-3.4],[1.7,3.4],[-1.7,3.4]],{glatt:false,kappen:false,z:RIEMEN_Z}),'#2b2522','gummi');
  });
  if(laeuft)for(const s of [1,-1])this.fluss([an(a,ra,th+s*be),an(b,rb,th+s*be)],t,3.4,e,RIEMEN_Z+4.6);
 }
 // t ist die Uhr der Quelle, uhr die der ganzen Maschine: Nur sie läuft weiter, wenn der Behälter leer ist.
 rohr(id,v,t,uhr,e,bau){
  const {rohr,gefuellt,anteil}=wasserStand(v);
  const w=this.weg(id,JSON.stringify([rohr,v.strahlPfad]),w=>{
   const weg=teile(rundeEcken(rohr,14),3);w.lang=strecke(weg);w.jet=v.strahlPfad?strecke(v.strahlPfad):0;w.von=w.bis=w.strom=0;w.zeit=t;w.uhr=uhr;
   w.innen=this.netz(w,bahn(weg,kreisProfil(5,16),{kappen:false}),fliessend(w.lang,5,0),false);w.glas=this.netz(w,bahn(weg,kreisProfil(6.4,18),{kappen:false}),this.mat.glas);w.glas.renderOrder=4;
   for(const [p,q]of [[weg[0],weg[1]],[weg.at(-1),weg.at(-2)]]){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[(q[0]-p[0])/l,(q[1]-p[1])/l];this.fest(w,bahn([p,[p[0]+n[0]*8,p[1]+n[1]*8]],kreisProfil(8.4,20)),F.messing,'metall');}
   if(w.jet)w.strahl=this.netz(w,bahn(teile(v.strahlPfad,3),kreisProfil(4.4,14),{kappen:false,skala:u=>1-.35*u}),fliessend(w.jet,4.4,.35,{color:'#55b0dc',transparent:true,opacity:.9}),false);
  });
  // Das Wasser läuft vorn durch Rohr und Strahl. Hört der Zufluss auf, läuft der Rest hinten nach, statt zu verschwinden.
  const alles=w.lang+w.jet,dt=uhr-w.uhr,dq=Math.max(0,t-w.zeit);w.uhr=uhr;w.zeit=t;
  if(dt<0)w.von=w.bis=0;w.strom+=anteil>0?dq:Math.max(0,dt);
  if(anteil>0){if(w.von>0)w.von=0;w.bis=anteil*alles;}
  else if(w.bis>0){const lauf=Math.max(0,dt)*alles/.7;w.von+=lauf;w.bis=Math.min(alles,w.bis+lauf);if(w.von>=w.bis)w.von=w.bis=0;}
  const zeige=(m,start,l)=>{const u=m.material.userData.u,a=w.von-start,b=w.bis-start;m.visible=b>.5&&a<l;u.uStand.value.set(a<=0?-99:a,b>=l?l+99:b);u.uZeit.value=w.strom;};
  zeige(w.innen,0,w.lang);if(anteil>0&&gefuellt.length>1)this.fluss(gefuellt,t,2.6,e,8);
  if(!w.strahl)return;zeige(w.strahl,w.lang,w.jet);const [a,b]=[v.strahlPfad[0],v.strahlPfad.at(-1)];
  if(w.bis>=alles-1)for(let i=0;i<14;i++){const p=(w.strom*1.7+i/14)%1,seite=i%2?1:-1;this.tropfen.setze(b[0]+seite*(3+(12+i*.9)*p),b[1]-20*p+36*p*p,(i*7%5-2)*6*p+6,0,1.7,2.6,i%3?'#5db4dc':'#d9f3ff',.85*(1-p));}
  else if(bau&&!w.strahl.visible)for(let u=.1;u<1;u+=.25)this.tropfen.setze(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,0,0,1.5,1.5,'#688a94',.8);
 }
 // Aus der Zuleitung fällt das Wasser im Behälter bis auf den Wasserspiegel.
 zulauf(g,v,t){
  const oben=g.y-46,spiegel=g.y+33-66*(g.fuellung||0),hoehe=spiegel-oben;if(!v.fluss||hoehe<3)return;
  const w=this.weg('zulauf'+g.id,[g.x,g.y].join(),w=>{w.m=this.netz(w,bahn(teile([[g.x,oben],[g.x,oben+79]],3),kreisProfil(3.6,14),{kappen:false,skala:u=>1-.3*u}),fliessend(79,3.6,.3,{color:'#55b0dc'}),false);});
  const u=w.m.material.userData.u;w.start??=t;if(t<w.start)w.start=t;u.uStand.value.set(-99,Math.min(hoehe+3,(t-w.start)*700));u.uZeit.value=t;
  if((t-w.start)*700>hoehe)for(let i=0;i<8;i++){const p=(t*1.9+i/8)%1,s=i%2?1:-1;this.tropfen.setze(g.x+s*(3+(9+i)*p),spiegel-9*p+10*p*p,14,0,1.3,1.7,'#d9f3ff',.8*(1-p));}
 }
 wind(a,b,t,e){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<1||e<=0)return;const w=Math.atan2(dy,dx),c=Math.cos(w),s=Math.sin(w);
  for(const {x,y,alpha,i}of luftTeilchen(l,t,e)){const X=a[0]+c*x-s*y,Y=a[1]+s*x+c*y,z=((i*7)%9-4)*(3+x/l*4);this.striche.setze(X,Y,z,w,17,2.6*(.55+.45*Math.sqrt(e)),FLUSS_FARBE,alpha*.9);this.striche.setze(X-c*13,Y-s*13,z,w,14,1.3,FLUSS_FARBE,alpha*.4);}
 }
 licht(g,geraete,t,e){
  const k=lichtkegel(g,geraete),n=k.rays.length,sonne=g.typ==='sonne';
  // Das Licht endet sichtbar auf der gedrehten Solarfläche, nicht am Rand ihres Anschlussfeldes.
  const ende=({a,b,ziel})=>{if(ziel?.typ!=='solarzelle')return b;const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [b[0]+(b[0]-a[0])/l*30,b[1]+(b[1]-a[1])/l*30];};let l=this.lichter.get(g);
  if(!l){
   // Zwei Fächer: einer in der Spielebene, einer als Lichtschein auf der Wand. Dieselben Strahlen wie die Anschlussprüfung.
   l={gruppe:new THREE.Group()};const idx=[];for(let i=0;i<n-1;i++)idx.push(2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2);
   for(const ordnung of [2,5]){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*6),3));geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*8),4));geo.setIndex(idx);const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending}));m.frustumCulled=false;m.renderOrder=ordnung;l.gruppe.add(m);}
   this.wurzel.add(l.gruppe);this.lichter.set(g,l);
  }
  l.gruppe.visible=true;l.stand=this.bild;const warm=new THREE.Color('#ffc870');
  l.gruppe.children.forEach((m,schicht)=>{
   const p=m.geometry.attributes.position,c=m.geometry.attributes.color,z=schicht?0:WAND_Z+2,start=(sonne?schicht?.02:.1:schicht?.06:.17)*(.55+.45*Math.sqrt(e));
   k.rays.forEach((r,i)=>{const a=r.a,b=ende(r),weit=Math.hypot(b[0]-a[0],b[1]-a[1])/1100,rand=sonne?1:Math.min(1,(1-Math.abs(i/((n-1)/2)-1))*5);p.setXYZ(2*i,...a,z);p.setXYZ(2*i+1,...b,z);c.setXYZW(2*i,warm.r,warm.g,warm.b,start*rand);c.setXYZW(2*i+1,warm.r,warm.g,warm.b,start*rand*Math.max(.12,1-weit*1.25));});
   p.needsUpdate=c.needsUpdate=true;
  });
  if(sonne)this.flecken.setze(g.x,g.y,WAND_Z+4,0,120,120,'#ffb648',.5);else{const [x,y]=kopfpunkt(g,[16,-30]);this.flecken.setze(x,y,24,0,46,46,'#ffe28a',.55*Math.sqrt(g.leistung??1));}
  for(const r of flussStrahlen(k))this.fluss([r.a,ende(r)],t,2.4,e,4);
 }
 schall(g,t){
  const y=g.typ==='glocke'?-45:18;
  for(let i=0;i<3;i++){const p=(((t-(g.seit??0))/.8+i/3)%1+1)%1,a=.75*(1-p)*(g.typ==='glocke'?glockenAusklang(g,t):1),r=45+p*55;for(const w of [0,Math.PI])this.boegen.setze(g.x,g.y+y,22+p*26,w,r,r,'#ad638d',a);}
 }
 dampf(g,t){for(let i=0;i<9;i++){const u=(t*.4+i/9)%1,r=8+u*17;this.flecken.setze(g.x-14+i%4*9+Math.sin(t*2+i)*5,g.y-34-u*66,(i%3-1)*10,0,r,r,'#ffffff',.75*Math.sin(Math.PI*Math.min(1,u*1.05)));}}
 ueberlauf(g){
  const zeit=g.ueberlaufZeit??0,staerke=Math.min(1,g.ueberlaufRate*6),q=(a,b,c,u)=>[0,1].map(k=>(1-u)**2*a[k]+2*u*(1-u)*b[k]+u*u*c[k]),seite=g.spiegel?-1:1,punkte=[];
  for(let i=0;i<=10;i++)punkte.push(q([40,-41],[53,-52],[59,-33],i/10));for(let i=1;i<=16;i++)punkte.push(q([59,-33],[69,-2],[70,95],i/16));
  const w=this.weg('ueberlauf'+g.id,[g.x,g.y,seite].join(),w=>{const weg=teile(punkte.map(([x,y])=>[g.x+seite*x,g.y+y]),3);w.lang=strecke(weg);w.m=this.netz(w,bahn(weg,kreisProfil(4.2,14),{kappen:false,skala:u=>1-.45*u}),fliessend(w.lang,4.2,.45,{color:'#55b0dc'}),false);});
  const u=w.m.material.userData.u,bis=Math.min(w.lang,zeit*320);u.uStand.value.set(-99,bis);u.uZeit.value=zeit;
  // Unten reißt der Strahl in Tropfen ab.
  if(bis>=w.lang)for(let i=0;i<16;i++){const p=(zeit*1.3+i/16)%1;this.tropfen.setze(g.x+seite*70+Math.sin(i*13.7)*2.5+p*Math.sin(i*2.3)*9,g.y+88+110*p+70*p*p,0,0,1.6+staerke*.8,2.8+p*3,i%3?'#5db4dc':'#d9f3ff',.9*(1-p)*staerke);}
 }
 waerme(S,t){
  for(const {x,y,rx,ry,staerke}of waermeAbgaben(S,t)){
   const r=Math.max(rx,ry)+75;this.flecken.setze(x,y,WAND_Z+5,0,r,r,'#f09a3c',.35+.4*staerke);
   for(const w of wellenBei(rx,ry,t,staerke))this.striche.setze(x+w.x,y+w.y,20,w.winkel+Math.PI/2,9,1.6+staerke*1.3,FLUSS_FARBE,w.alpha);
  }
 }
}
