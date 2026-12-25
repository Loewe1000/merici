// Alle Bauteile der Werkstatt als 3D-Modelle, vollständig im Code gebaut.
//
// Jede Bauanleitung bekommt {g,stoff} und liefert {fest:Bau, …bewegte Netze…, lebe(g,t)}. lebe() liest nur den
// Zustand aus der Simulation (Winkel, Spannung, Füllung …) und verändert ihn nie.
import * as THREE from 'three';
import {GERAETE} from '../daten.js';
import {LAMPEN_GELENK,liftGabeln,schienen,kurvenKontrolle} from '../geometrie.js';
import {federGeometrie} from '../federzeichnung.js';
import {teil as zeichneFlach} from '../werkstatt-zeichnen.js';
import {Bau,F,WAND_Z,RIEMEN_Z,bahn,kreisProfil,rundeEcken,Anzeige,ueberziehe} from './bau.js';
import {glasMaterial} from './oberflaechen.js';

const TAU=Math.PI*2,H=Math.PI/2;
const gruppe=(...k)=>{const g=new THREE.Group();g.add(...k);return g;};
const scheibenrad=(r,stoff,dicke=9)=>{
 // Riemenscheibe aus Aluminium mit Rille und drei Durchbrüchen: Die Drehung ist auch bei runden Rädern sichtbar.
 const b=new Bau(),d=dicke/2;b.reif(0,0,r-3.6,r-1.6,-d+1,d-1,F.stahlDunkel,'metall').reif(0,0,r-3.6,r+1.6,-d,-d+2.2,F.stahl,'metall').reif(0,0,r-3.6,r+1.6,d-2.2,d,F.stahl,'metall');
 b.scheibe(0,0,r-3,-d+1.5,-d+3,F.dunkel,'guss').speichen(0,0,2,r-3,-d+2,d-.8,3,r*.42,F.stahl,'metall',-H).scheibe(0,0,r*.36,-d,d+2.4,F.stahl,'metall').scheibe(0,0,r*.2,d+2,d+3.4,F.messing,'metall',6);
 b.kugel(0,-r*.62,d-.6,1.3,F.koralle,'lack',[1,1,.6],10);
 // Die Welle dreht mit. An der Passfeder erkennt man es auch hinter der Scheibe.
 b.scheibe(0,0,3.4,18-RIEMEN_Z,0,F.stahl,'glanz',16).kasten(-1.1,-4.6,2.2,2.4,21-RIEMEN_Z,-d,F.dunkel,.3,'metall');return b.netz(stoff);
};
// Montageplatte aus Stahl, mit zwei Schrauben in der Lochwand.
const wandhalter=(b,x,y,w=26,h=26,z=-24)=>{b.kasten(x-w/2,y-h/2,w,h,WAND_Z+3,z,F.dunkel,3,'guss').kasten(x-w/2-5,y-h/2-4,w+10,h+8,WAND_Z,WAND_Z+4,F.stahlDunkel,1.5,'metall');};
const fuss=(b,x,y,breite,tiefe=22)=>{b.kasten(x-breite/2,y,breite,8,-tiefe-6,tiefe-4,F.dunkel,2.4,'guss');};
// Schwenkt einen Kopf (lokale Achse +z) in eine Richtung der Wandebene. Ein Rest zeigt zum Betrachter, damit man die Fläche sieht.
const schwenk=(kopf,seitlich)=>{kopf.rotation.order='YXZ';return (x,y)=>{const l=Math.max(1,Math.hypot(x,y)),nx=x/l*seitlich,ny=y/l*seitlich,nz=Math.sqrt(1-nx*nx-ny*ny);kopf.rotation.set(-Math.asin(ny),Math.atan2(nx,nz),0);};};
// Rotorblatt aus Holz: außen flach, innen steil angestellt wie bei einem Propeller. Es zeigt nach oben, der Wind kommt von +z.
const blattform=[[8,7,.95],[13,11.5,.82],[20,14.6,.68],[28,15,.55],[35,13.4,.46],[41,10.6,.4],[45,7,.36],[47,3,.34]];
const rotorblatt=(von,bis)=>{
 const N=20,R=14,pos=[],uv=[],idx=[],wert=(r,k)=>{let i=1;while(i<blattform.length-1&&blattform[i][0]<r)i++;const a=blattform[i-1],b=blattform[i];return a[k]+(b[k]-a[k])*(r-a[0])/(b[0]-a[0]);};
 for(let i=0;i<=R;i++){const r=von+(bis-von)*i/R,c=wert(r,1)/2,w=wert(r,2),d=1.7-.8*(r-8)/39;for(let k=0;k<=N;k++){const a=Math.PI+k/N*TAU,x=Math.cos(a)*c,z=Math.sin(a)*d;pos.push(x*Math.cos(w)-z*Math.sin(w),-r,x*Math.sin(w)+z*Math.cos(w));uv.push(r,x);}}
 for(let i=0;i<R;i++)for(let k=0;k<N;k++){const a=i*(N+1)+k,b=a+N+1;idx.push(a,a+1,b,a+1,b+1,b);}
 for(const [o,um]of [[0,0],[R*(N+1),1]])for(let k=1;k<N-1;k++)idx.push(...(um?[o,o+k,o+k+1]:[o,o+k+1,o+k]));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.userData.einheiten=true;return g;
};
const leuchtstoff=(farbe,deck=1)=>new THREE.MeshBasicMaterial({color:farbe,transparent:deck<1,opacity:deck,depthWrite:deck>=1,toneMapped:false});
// Kleine Drehfläche (Knauf, Isolator …) mit der Achse nach vorn.
const vorn=(b,profil,farbe,stoff,x,y,z,ecken=36)=>b.teil(new THREE.LatheGeometry(profil.map(([r,t])=>new THREE.Vector2(r,t)),ecken),farbe,{p:[x,y,z],r:[H,0,0],stoff});

export const MODELLE={
 kurbel({stoff}){
  const b=new Bau();wandhalter(b,0,0,44,44,-22);b.kasten(-15,-15,30,30,-24,0,F.dunkel,5,'guss').scheibe(0,0,12,-2,RIEMEN_Z-7,F.stahlDunkel,'metall').reif(0,0,6,13.5,RIEMEN_Z-12,RIEMEN_Z-7,F.messing,'metall');for(const x of [-1,1])for(const y of [-1,1])b.schraube(x*17.5,y*17.5,-22,2.3);
  // Gusseisernes Schwungrad mit Speichen und Kurbelarm
  const rad=new Bau();rad.reif(0,0,24.5,31.5,-5,5,F.teal,'guss').reif(0,0,23.5,26,-2.5,2.5,F.tealDunkel,'guss').speichen(0,0,6,25.5,-2.6,2.6,5,8,F.teal,'guss',.3).scheibe(0,0,9.5,-5,6,F.teal,'guss').scheibe(0,0,6,5,19,F.stahl,'metall');
  rad.platte([[-5,-7],[4,-8.5],[45,-17],[50,-12.5],[48.5,-6.5],[6,8],[-5,7]],10,15.5,F.stahl,'metall',1).schraube(0,0,18.5,4.2).scheibe(44,-11,4,8,18,F.stahlDunkel,'metall');
  vorn(rad,[[0,46],[4.4,45.4],[6.2,42],[5.6,34],[4.8,26],[5.6,18],[4.6,16],[0,16]].reverse(),F.holz,'holz',44,-11,0);
  const dreh=gruppe(rad.netz(stoff));dreh.position.z=RIEMEN_Z;
  // Die Hand bleibt aufrecht und führt den Griff im Kreis: Der Mensch ist die Quelle. Sie trägt einen Arbeitshandschuh.
  // Man sieht den Handrücken: Vier Finger greifen nebeneinander über den Griff, der Daumen hält von unten.
  const h=new Bau(),finger=(punkte,r)=>{const weg=punkte.map(p=>new THREE.Vector3(...p));h.teil(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(weg),26,r,16),F.haut,{stoff:'leder'});for(const p of [punkte[0],punkte.at(-1)])h.kugel(...p,r,F.haut,'leder');};
  for(const [y,weit,r]of [[10.4,-7.5,3.3],[3.7,-11,3.75],[-3.5,-12,3.9],[-10.6,-10,3.7]])finger([[11,y*.86,16.5],[3,y,18.6],[weit+4,y,16.4],[weit,y*.98,9.5],[weit+2.5,y*.95,2]],r);
  h.kugel(12.5,-.2,11.5,13,F.haut,'leder',[1.02,1.04,.66],36);h.kugel(20,-.2,9,10.4,F.haut,'leder',[1.1,1,.82],32);
  finger([[17,-9,9],[9,-15.2,8.5],[1,-16.6,6.5],[-5,-14.2,3.5]],4);
  const rohr=(profil,farbe,st)=>h.teil(new THREE.LatheGeometry(profil.map(([r,x])=>new THREE.Vector2(r,x)),44),farbe,{p:[3,0,8],r:[0,0,-H],stoff:st});
  rohr([[9.4,17],[9.2,19],[9.6,21],[10.8,24],[11.6,27],[11.7,28.2],[11,28.8],[0,28.8]],F.haut,'leder');rohr([[11.75,24.6],[12.1,25],[12.1,26.2],[11.7,26.6]],'#7a4a1f','leder');
  rohr([[9.5,27.6],[12.4,27.8],[13.1,28.6],[13.1,32.4],[12.6,33.1],[12.7,37],[13.2,41],[12.9,46],[13.4,51],[13.2,56],[12.4,57],[0,57]],F.jeans,'stoff');rohr([[13.12,29.4],[13.3,29.6],[13.12,29.8]],'#c9a35a','matt');rohr([[13.12,31.4],[13.3,31.6],[13.12,31.8]],'#c9a35a','matt');
  const hand=h.netz(stoff);hand.position.set(44,-11,RIEMEN_Z+34);
  return {fest:b,knoten:[dreh,hand],lebe(g){const w=g.winkel||0,c=Math.cos(w),s=Math.sin(w);dreh.rotation.z=w;hand.position.x=44*c+11*s;hand.position.y=44*s-11*c;}};
 },
 batterie(){
  const b=new Bau();wandhalter(b,0,0,40,60);b.kasten(-30,-38,60,83,-28,20,F.tinte,4,'matt').kasten(-31.5,-43,63,11,-29.5,21.5,F.tealDunkel,2.5,'matt').kasten(-31.5,38,63,6,-29.5,21.5,F.tealDunkel,2,'matt');
  for(let i=0;i<5;i++)b.kasten(-30.8+i*0,-26+i*13.5,61.6,2,-28.6,19,F.tinte,.8,'matt');
  for(const [x,farbe]of [[-15,F.koralle],[15,F.tinte]]){b.saeule(x,-46,-42,9,farbe,'matt',-4).saeule(x,-54,-45,5.6,F.messing,'metall',-4,24,6.6).saeule(x,-56,-54,3,F.stahl,'metall',-4,6);}
  b.kasten(-25.5,-21.5,51,55,18,22,F.stahlDunkel,2,'metall').kasten(-19.5,-39,11,2.6,20,22.4,F.creme,0,'matt').kasten(-15.3,-43.2,2.6,11,20,22.4,F.creme,0,'matt').kasten(9.5,-39,11,2.6,20,22.4,F.creme,0,'matt');
  const anzeige=new Anzeige(46,50,0,6,22.6,(c,stand,laden)=>{
   c.fillStyle='#10181b';c.beginPath();c.roundRect(0,0,46,50,2);c.fill();c.fillStyle='#fff5d9';c.font='700 15px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(stand+' %',23,14);
   for(let i=0;i<5;i++){c.fillStyle=stand>i*20?(stand<20?'#ff7a55':'#5fe0cd'):'#2c3a40';c.beginPath();c.roundRect(5+i*7.4,28,6,15,1);c.fill();}
   if(laden){c.strokeStyle='#fff5d9';c.lineWidth=2.2;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(23,46);c.lineTo(23,27);c.moveTo(18,32);c.lineTo(23,27);c.lineTo(28,32);c.stroke();}
  });
  return {fest:b,knoten:[anzeige.netz],lebe:g=>anzeige.zeige(Math.round(Math.max(0,Math.min(1,g.akkuladung??1))*100),!!g.akkuLaden)};
 },
 motor({stoff}){
  const b=new Bau();wandhalter(b,0,0,50,36);const quer=(r0,r1,x0,x1,farbe,st,ecken=44)=>b.teil(new THREE.CylinderGeometry(r1,r0,x1-x0,ecken),farbe,{p:[(x0+x1)/2,0,-6],r:[0,0,-H],stoff:st});
  // Liegender Elektromotor: Mantel mit Kühlrippen, zwei Lagerschilde, Klemmenkasten
  quer(22.5,22.5,-30,8,F.koralle,'guss');for(let i=0;i<9;i++)quer(26,26,-28+i*4,-26.4+i*4,F.koralle,'lack');quer(19,25,-40,-31,F.koralleDunkel,'guss');quer(6,17,-42,-39.5,F.stahlDunkel,'metall');
  b.kasten(8,-25,33,50,-30,15,F.koralleDunkel,8,'guss').kasten(-24,-33,24,11,-18,8,F.dunkel,2,'guss').kasten(-22,-34.5,20,3,-16,6,F.stahlDunkel,1,'metall').kasten(-40,24,78,9,-28,18,F.dunkel,2,'guss');
  b.reif(24,0,7,17,13,17.5,F.stahlDunkel,'metall').reif(24,0,3.4,7.5,14,20,F.stahl,'glanz');for(let i=0;i<4;i++)b.schraube(24+Math.cos(i*H+.78)*20,Math.sin(i*H+.78)*20,14.6,1.8);
  b.kasten(-23,-7,21,14,18.4,20.6,F.messing,.6,'metall');for(const x of [-33,31])b.schraube(x,28.5,17.6,2);
  const s=scheibenrad(12,stoff);s.position.set(24,0,RIEMEN_Z);return {fest:b,knoten:[s],lebe:g=>{s.rotation.z=g.winkel||0;}};
 },
 generator({stoff}){
  const b=new Bau();wandhalter(b,0,0,50,36);b.kasten(-41,27,82,8,-28,20,F.dunkel,2,'guss').kasten(-41,-29,38,57,-28,11,F.teal,8,'guss').kasten(-6,-27,47,8,-26,12,F.stahlDunkel,1.5,'metall').kasten(-6,20,47,8,-26,12,F.stahlDunkel,1.5,'metall').kasten(33,-22,8,44,-26,12,F.stahlDunkel,1.5,'metall');
  // Offenes Joch mit sichtbarer Kupferwicklung unterscheidet ihn vom Motor.
  for(let i=0;i<5;i++)b.kasten(-5+i*.01,-26.2+i*1.5,45,.5,12,12.4,F.tinte,0,'matt');
  b.teil(new THREE.CylinderGeometry(9,9,34,30),F.dunkel,{p:[14,0,-3],r:[0,0,H],stoff:'guss'});
  for(let lage=0;lage<2;lage++)for(let i=0;i<11-lage;i++)b.teil(new THREE.TorusGeometry(12.2+lage*2.3,1.45,10,36),i%4?F.kupfer:'#b9552d',{p:[1+i*2.75+lage*1.4,0,-3],r:[0,H,0],stoff:'glanz'});
  for(const x of [-2,31])b.teil(new THREE.CylinderGeometry(18,18,2,36),F.creme,{p:[x,0,-3],r:[0,0,H],stoff:'matt'});
  b.reif(-22,0,8,17.5,10,15.5,F.tealDunkel,'guss').reif(-22,0,3.4,8.5,12,20,F.stahl,'glanz');for(let i=0;i<4;i++){const a=i*H+.78;b.schraube(-22+Math.cos(a)*14,Math.sin(a)*21,11,1.9);}for(const x of [-34,34])b.schraube(x,31,19.6,2);
  const s=scheibenrad(14,stoff);s.position.set(-22,0,RIEMEN_Z);return {fest:b,knoten:[s],lebe:g=>{s.rotation.z=g.winkel||0;}};
 },
 lampe({stoff}){
  const [px,py]=LAMPEN_GELENK,b=new Bau();b.saeule(0,-30,46,3.6,F.stahl,'metall').drehkoerper([[0,38],[5,38],[6,41],[22,44.5],[25,47],[25,53],[24,54],[0,54]],F.dunkel,'guss').saeule(0,34,40,5.6,F.messing,'metall').scheibe(0,py,7.5,-7,7,F.dunkel,'guss').schraube(0,py,7,3);
  wandhalter(b,0,18,16,22,-3);
  // Emaillierter Werkstattschirm: außen farbig, innen hell
  const k=new Bau(),schirmform=[[8,-21],[9.5,-14],[13,-7],[17.5,4],[20.5,16],[21.6,25],[22.6,26.4]],innen=schirmform.map(([r,y])=>[r-1,y]).reverse();
  k.teil(new THREE.LatheGeometry(schirmform.map(([r,y])=>new THREE.Vector2(r,y)),44),F.gelb,{r:[0,0,-H],stoff:'lack'}).teil(new THREE.LatheGeometry(innen.map(([r,y])=>new THREE.Vector2(r,y)),44),F.weiss,{r:[0,0,-H],stoff:'porzellan'}).teil(new THREE.CylinderGeometry(9,8.4,8,30),F.dunkel,{p:[-24,0,0],r:[0,0,-H],stoff:'guss'}).teil(new THREE.CylinderGeometry(6,6,10,24),F.messing,{p:[-8,0,0],r:[0,0,-H],stoff:'metall'}).teil(new THREE.TorusGeometry(22.2,.9,10,48),F.stahl,{p:[26.2,0,0],r:[0,H,0],stoff:'metall'});
  const schirm=k.netz(stoff),birne=new THREE.Mesh(new THREE.SphereGeometry(9.5,26,18),new THREE.MeshStandardMaterial({color:'#e8e2d0',roughness:.12,emissive:'#ffdf9a',emissiveIntensity:0}));birne.position.x=12;birne.scale.set(1.15,1,1);
  const kopf=gruppe(schirm,birne);
  return {fest:b,knoten:[kopf],lebe(g){
   // Nur der Kopf schwenkt; Fuß und Kabelanschlüsse bleiben stehen (siehe geometrie.js).
   kopf.position.set(px*(g.spiegel?-1:1),py,0);kopf.rotation.z=g.drehung||0;kopf.scale.x=g.spiegel?-1:1;
   birne.material.emissiveIntensity=g.aktiv?1.2+4*Math.sqrt(g.leistung??1):0;
  }};
 },
 solarzelle({stoff}){
  // Fuß und Querträger mit den Kabelanschlüssen stehen fest, das Panel schwenkt davor zum Licht.
  const u=new Bau();fuss(u,0,47,48);u.saeule(0,-44,48,3.4,F.stahl,'metall',-24).stab([-41,-13,-24],[38,-13,-24],2.6,F.stahl,'metall',16).kugel(-1.5,-13,-22,8,F.dunkel,'guss');wandhalter(u,0,-13,34,34,-28);
  const b=new Bau();b.kasten(-41,-44,79,62,-7,0,F.tinte,2,'matt');
  for(const [x,y,w,h]of [[-41,-44,79,4],[-41,14,79,4],[-41,-44,4,62],[34,-44,4,62]])b.kasten(x,y,w,h,-7,4.5,F.stahl,1,'metall');for(const x of [-37,34])for(const y of [-40,14])b.schraube(x+1,y+1.5,4.4,1.1);
  const zellen=new Bau();for(let i=0;i<3;i++)for(let j=0;j<2;j++)zellen.platte([[2,0],[19,0],[21,2],[21,22],[19,24],[2,24],[0,22],[0,2]].map(([x,y])=>[-34.4+i*22.6+x,-38+j*25.6+y]),0,2,'#fff','lack',.2);
  const mat=new THREE.MeshStandardMaterial({color:'#0d2f5c',roughness:.28,metalness:.55,emissive:'#3d86d8',emissiveIntensity:0});
  const netz=zellen.netz(mat);netz.castShadow=false;for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-34.4+i*22.6,y=-38+j*25.6;for(const q of [6.5,14.5])b.kasten(x+q-.5,y,1,24,1.9,2.4,F.stahl,0,'metall');for(let l=1;l<10;l++)b.kasten(x+.6,y+l*2.4-.1,19.8,.22,1.9,2.2,F.grau,0,'metall');}
  const scheibe=new THREE.Mesh(new THREE.PlaneGeometry(71,54),glasMaterial('#bcd6ea',.04,.25));scheibe.position.set(-1.5,-13,3.4);scheibe.renderOrder=3;
  const teil=gruppe(b.netz(stoff),netz,scheibe),panel=gruppe(teil);teil.position.set(1.5,13,6);panel.position.set(-1.5,-13,-8);
  return {fest:u,knoten:[panel],richte:schwenk(panel,.82),lebe:g=>{mat.emissiveIntensity=g.aktiv?.55*Math.sqrt(g.leistung??1):0;}};
 },
 feder({stoff}){
  const b=new Bau();b.kasten(-64,17,150,8,-20,20,F.holz,2.5,'holz').kasten(-64,-20,19,38,-20,20,F.teal,4,'guss').kasten(-30,16,8,2,-14,14,F.stahl,0,'metall');wandhalter(b,-20,21,60,10,-18);
  b.saeule(59,3,18,3.2,F.stahlDunkel,'metall').kasten(54,3,32,3.4,-14,14,F.stahl,1,'metall').kasten(54,0,32,4,-17,-14,F.stahl,1,'metall').kasten(54,0,32,4,14,17,F.stahl,1,'metall');b.reif(-50,0,3.4,9,19,24,F.messing,'metall');for(const y of [-14,12])b.schraube(-60,y,20,1.8);
  const s=scheibenrad(12,stoff);s.position.set(-50,0,RIEMEN_Z);
  const schieber=new Bau().kasten(0,-18,8,35,-15,15,F.koralle,2.5).netz(stoff);
  // Die Windungen ändern ihren Abstand, nicht ihre Drahtstärke.
  const W=9,N=W*22,R=10,draht=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:F.stahl,roughness:.22,metalness:1}));draht.castShadow=true;draht.receiveShadow=true;
  {const idx=[];for(let i=0;i<N;i++)for(let k=0;k<R;k++){const a=i*R+k,c=i*R+(k+1)%R;idx.push(a,c,c+R,a,c+R,a+R);}draht.geometry.setIndex(idx);for(const name of ['position','normal'])draht.geometry.setAttribute(name,new THREE.Float32BufferAttribute((N+1)*R*3,3));}
  const seil=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:'#b98a56',roughness:.9}));seil.castShadow=true;let stand=null;
  return {fest:b,knoten:[s,schieber,draht,seil],lebe(g){
   s.rotation.z=g.winkel||0;const spann=Math.max(0,Math.min(1,g.spann??0));if(spann===stand)return;stand=spann;
   const {x1,seilY,seilBauch}=federGeometrie(spann),p=draht.geometry.attributes.position,n=draht.geometry.attributes.normal,x0=-45,steig=(x1-x0)/(W*TAU),A=new THREE.Vector3(),B=new THREE.Vector3(),T=new THREE.Vector3(),V=new THREE.Vector3();
   for(let i=0;i<=N;i++){const a=i/N*W*TAU,c=Math.cos(a),q=Math.sin(a);T.set(steig,-q*11,c*11).normalize();A.set(0,c,q);B.crossVectors(T,A);
    for(let k=0;k<R;k++){const w=k/R*TAU;V.copy(A).multiplyScalar(Math.cos(w)).addScaledVector(B,Math.sin(w));const j=i*R+k;p.setXYZ(j,x0+(x1-x0)*i/N+V.x*1.6,c*11+V.y*1.6,q*11+V.z*1.6);n.setXYZ(j,V.x,V.y,V.z);}}
   p.needsUpdate=n.needsUpdate=true;draht.geometry.computeBoundingSphere();schieber.position.x=x1;
   const haken=x1+4,weg=[[-50,-19],[-50,seilY]];for(let i=1;i<=10;i++){const u=i/10,v=1-u;weg.push([v*v*-50+2*u*v*(haken-50)/2+u*u*haken,v*v*seilY+2*u*v*seilBauch+u*u*seilY]);}weg.push([haken,-17]);
   seil.geometry.dispose();seil.geometry=bahn(weg,kreisProfil(1.4,6),{z:8});
  }};
 },
 glocke({stoff}){
  const b=new Bau();b.kasten(-28,-115,56,8,WAND_Z,14,F.holzDunkel,2.5,'holz').kasten(-24,-107,7,18,WAND_Z,-34,F.holzDunkel,2,'holz').kasten(17,-107,7,18,WAND_Z,-34,F.holzDunkel,2,'holz').ring(0,-104,0,3.6,1.3,F.stahlDunkel,'metall');
  const k=new Bau();k.saeule(0,2,14,2,F.stahlDunkel,'metall').drehkoerper([[0,11],[7,12],[13,16],[18,24],[20,36],[22,52],[27,64],[33,72],[33.5,77],[30,78],[27,74],[19,58],[16,40],[0,30]],F.messing,'glanz').kugel(0,81,0,6.2,F.stahlDunkel,'metall');
  const schwing=k.netz(stoff);schwing.position.set(0,-106,0);return {fest:b,knoten:[schwing],lebe:g=>{schwing.rotation.z=g.schwung||0;}};
 },
 pumpe({stoff}){
  const b=new Bau();wandhalter(b,0,4,40,40);b.platte([[-25,24],[25,24],[36,42],[36,48],[-36,48],[-36,42]],-26,18,F.dunkel,'guss',2).scheibe(0,4,31,-26,8,F.teal,'guss',48);
  // Kreiselpumpe: Spiralgehäuse mit verschraubtem Deckel, Druckstutzen oben mit Flansch
  b.teil(new THREE.TorusGeometry(23,9,18,56),F.teal,{p:[0,4,2],stoff:'guss'}).reif(0,4,8,24,9,14,F.tealDunkel,'guss').scheibe(0,4,19,7,12,F.stahlDunkel,'metall').reif(0,4,3.4,9,11,20,F.stahl,'metall');
  for(let i=0;i<6;i++){const a=i*TAU/6+.52;b.schraube(Math.cos(a)*20.6,4+Math.sin(a)*20.6,13.8,1.9);}
  b.saeule(0,-46,-18,10,F.teal,'guss').saeule(0,-53,-46,14,F.stahlDunkel,'metall',0,36);for(let i=0;i<6;i++)b.saeule(Math.cos(i*TAU/6)*11.4,-55,-53,1.8,F.stahl,'metall',Math.sin(i*TAU/6)*11.4,6);for(const x of [-30,30])b.schraube(x,44,17.6,2);
  const s=scheibenrad(12,stoff);s.position.set(0,4,RIEMEN_Z);return {fest:b,knoten:[s],lebe:g=>{s.rotation.z=g.winkel||0;}};
 },
 wasserrad({stoff}){
  const b=new Bau();for(const x of [-1,1])b.stab([x*34,50,-29],[0,0,-29],3.6,F.stahl,'metall',16);b.stab([-20,30,-29],[20,30,-29],2.4,F.stahl,'metall',12).kasten(-39,49,78,7,WAND_Z,22,F.dunkel,2,'guss').scheibe(0,0,9,WAND_Z,-22,F.stahlDunkel,'metall').scheibe(0,0,3.4,-24,RIEMEN_Z,F.stahl,'glanz',16);for(const x of [-32,32])b.saeule(x,47.5,49,3,F.stahlDunkel,'metall',12,6);
  // Zwei Radkränze mit Speichen; dazwischen sitzen die Schaufeln genau auf den Kontaktflächen der Simulation.
  const r=new Bau();for(const z of [-20,10]){r.reif(0,0,19.5,27,z,z+4.5,F.teal,'guss').speichen(0,0,6,20.5,z+.8,z+3.6,6,5,F.teal,'guss',H/3);for(let i=0;i<6;i++)if(z>0)r.schraube(Math.cos(i*TAU/6+H)*23.3,Math.sin(i*TAU/6+H)*23.3,z+4.4,1.3);}
  r.scheibe(0,0,8,-20,17,F.tealDunkel,'guss').reif(0,0,3.4,9,14,18,F.messing,'metall');
  const kelle=[[-5,-20],[-5,-31],[-16,-31],[-16,-47],[-13.6,-47],[-13.6,-34],[13.6,-34],[13.6,-47],[16,-47],[16,-31],[5,-31],[5,-20]];
  for(let i=0;i<6;i++){const a=i*TAU/6,c=Math.cos(a),q=Math.sin(a);r.platte(kelle.map(([x,y])=>[x*c-y*q,x*q+y*c]),-18,12,F.messing,'metall',.6);}
  const rad=r.netz(stoff),s=scheibenrad(14,stoff);s.position.z=RIEMEN_Z;return {fest:b,knoten:[rad,s],lebe:g=>{rad.rotation.z=s.rotation.z=g.winkel||0;}};
 },
 windrad({stoff}){
  // Die Riemenscheibe zeigt zum Betrachter. Ein Winkelgetriebe lenkt auf die Rotorachse um; sie liegt immer in Windrichtung.
  const b=new Bau();wandhalter(b,0,-12,34,34,-26);b.scheibe(0,-12,13,-27,16,F.teal,'guss',40).reif(0,-12,3.4,10,15,20,F.stahl,'metall');for(let i=0;i<4;i++)b.schraube(Math.cos(i*H+.78)*10.4,-12+Math.sin(i*H+.78)*10.4,15.8,1.3);
  const u=new Bau();fuss(u,0,53,46);u.saeule(0,-4,54,4.5,F.stahl,'metall',-8);const staender=u.netz(stoff);
  // Der Rotor sitzt so weit vor dem Getriebe, dass die Blätter an Riemenscheibe und Riemen vorbeilaufen.
  // Das Lager dreht sich nur mit der Windrichtung, der Rotor mit seiner Welle läuft darin.
  const lager=new Bau().scheibe(0,0,10,2,15,F.teal,'guss',40).scheibe(0,0,6.6,14,27,F.teal,'guss',36,8.6).reif(0,0,4.3,8.2,25.5,29,F.stahlDunkel,'metall');
  const r=new Bau();for(let i=0;i<4;i++){
   const a=i*H,c=Math.cos(a),q=Math.sin(a);
   for(const [von,bis,farbe,st]of i?[[8,47,F.holzHell,'holz']]:[[8,40,F.holzHell,'holz'],[40,47,F.koralle,'lack']]){const g=rotorblatt(von,bis);g.rotateZ(a);r.teil(g,farbe,{p:[0,0,2],stoff:st});}
   r.stab([q*5,-c*5,2],[q*12.5,-c*12.5,2],3.9,F.stahlDunkel,'metall',20).stab([q*11,-c*11,2],[q*12.8,-c*12.8,2],4.7,F.messing,'metall',20);
  }
  // Nabe mit Mutter, Stellring und einer roten Schraube: An ihnen sieht man, dass Achse und Welle mitlaufen.
  r.scheibe(0,0,8.4,-5,9,F.messing,'metall').kugel(0,0,9,8.2,F.messing,'metall',[1,1,.62]).scheibe(0,0,4,12.6,16.8,F.stahl,'metall',6).scheibe(0,0,2,16,18.6,F.stahlDunkel,'metall',16);
  r.scheibe(0,0,4,-24,-4,F.stahl,'glanz',16).reif(0,0,3.8,7.2,-10.4,-6,F.stahl,'metall').stab([0,6,-8.2],[0,9.4,-8.2],1.7,F.koralle,'lack',6);
  for(let i=0;i<4;i++)r.schraube(Math.cos((i+.5)*H)*6.1,Math.sin((i+.5)*H)*6.1,11.6,1.1);
  const rad=r.netz(stoff),s=scheibenrad(12,stoff),kopf=gruppe(rad,lager.netz(stoff));rad.position.z=41;kopf.position.set(0,-12,0);s.position.set(0,-12,RIEMEN_Z);
  const pf=new Bau().stab([64,0,0],[77,0,0],1.7,'#236759','matt').teil(new THREE.ConeGeometry(5,9,14),'#236759',{p:[80,0,0],r:[0,0,-H],stoff:'matt'}).netz(stoff),pfeil=gruppe(pf);pfeil.position.set(0,-12,0);
  const drehe=schwenk(kopf,.93);
  // Über einer Kerze weicht der Ständer: Das Rad hängt dann nur am Wandhalter und die warme Luft strömt frei hindurch.
  return {fest:b,knoten:[kopf,staender,s,pfeil],richte(x,y){drehe(x,y);staender.visible=y<.7;},lebe(g){rad.rotation.z=s.rotation.z=g.winkel||0;pfeil.visible=g.windBetrieb==='wind';pfeil.rotation.z=g.drehung||0;pfeil.scale.x=g.spiegel?-1:1;}};
 },
 sonne({stoff}){
  // Leuchtende Kugel in einem Messingring mit zwölf Strahlen, wie in einem Planetenmodell.
  const b=new Bau();wandhalter(b,0,0,30,30,-26);b.scheibe(0,0,5,-28,-8,F.messing,'metall').teil(new THREE.TorusGeometry(37,2.2,16,96),F.messing,{p:[0,0,-6],stoff:'metall'});
  for(let i=0;i<12;i++){const a=i*TAU/12,c=Math.cos(a),q=Math.sin(a),l=i%2?46:51;b.platte([[36,-4.4],[l,0],[36,4.4]].map(([x,y])=>[x*c-y*q,x*q+y*c]),-8,-4,F.messing,'metall',.5);}
  for(let i=0;i<3;i++){const a=i*TAU/3-H;b.stab([Math.cos(a)*6,Math.sin(a)*6,-22],[Math.cos(a)*37,Math.sin(a)*37,-7],1.5,F.messing,'metall',10);}
  const mat=new THREE.ShaderMaterial({uniforms:{uGlut:{value:.5},uZeit:{value:0}},toneMapped:false,vertexShader:'varying vec3 vP;varying vec3 vN;varying vec3 vB;void main(){vP=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vB=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:`uniform float uGlut,uZeit;varying vec3 vP,vN,vB;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 p=vP*5.+vec3(0.,uZeit*.12,uZeit*.07);float k=n(p+1.6*n(p*2.))*.6+n(p*4.)*.4,mitte=max(0.,dot(normalize(vN),normalize(vB)));
     vec3 heiss=mix(vec3(.93,.3,.03),vec3(1.,.82,.3),clamp(k*1.1+mitte*.55-.35,0.,1.)),kalt=mix(vec3(.2,.07,.03),vec3(.5,.19,.06),k);
     gl_FragColor=vec4(mix(kalt,heiss*(.8+.25*uGlut),smoothstep(0.,.45,uGlut)),1.);}`});
  const kugel=new THREE.Mesh(new THREE.SphereGeometry(29,48,32),mat);
  return {fest:b,knoten:[kugel],lebe(g,t){mat.uniforms.uGlut.value=g.untergegangen?0:g.aktiv?1:.5;mat.uniforms.uZeit.value=t;}};
 },
 lautsprecher({stoff}){
  const b=new Bau();wandhalter(b,1,0,40,60);b.kasten(-35,-52,72,104,-28,14,F.holzDunkel,4,'holz').kasten(-31,-48,64,96,13,17,F.tinte,2,'matt');for(const x of [-27,29])for(const y of [-44,44])b.schraube(x,y,16.8,1.5);
  b.reif(1,-28,10,15,16.5,19.5,F.stahlDunkel,'metall').scheibe(1,-28,10.5,14,17.5,F.tinte,'stoff').kugel(1,-28,16.5,6.5,F.stahl,'glanz',[1,1,.7]).reif(1,18,22.5,28,16.5,21,F.stahlDunkel,'metall').scheibe(1,18,23,8,12,F.tinte,'matt');for(let i=0;i<6;i++){const a=i*TAU/6;b.schraube(1+Math.cos(a)*25.2,18+Math.sin(a)*25.2,20.6,1.1);}
  const m=new Bau();vorn(m,[[23,1],[21.5,3.4],[19.5,3.6],[18,1.4],[8,-5],[7.6,-5]].reverse(),F.gummi,'gummi',0,0,0,48).kugel(0,0,-5,8,F.tinte,'stoff',[1,1,.55]);
  const membran=m.netz(stoff);membran.position.set(1,18,18);return {fest:b,knoten:[membran],lebe:(g,t)=>{membran.position.z=18+(g.aktiv?2.6*Math.sin(t*28):0);}};
 },
 kerze({stoff}){
  const b=new Bau();wandhalter(b,0,42,30,14,-16);b.drehkoerper([[0,49],[14,49],[22,47.5],[30,37],[31.5,35.4],[30.8,34.4],[28.6,36],[20,42],[16,42.5],[15,34],[13.6,33.6],[0,33.6]].reverse(),F.messing,'metall').teil(new THREE.TorusGeometry(8,1.8,12,30),F.messing,{p:[36,40,0],stoff:'metall'});
  // Wachs lässt Licht durch: Bei Flamme leuchtet das obere Ende mit.
  const w=new Bau();w.drehkoerper([[0,-37],[9,-37.4],[11.6,-40],[12.8,-38],[13,-34],[13.3,37],[0,37]],F.wachs,'porzellan').stab([-10,-37,8],[-10.6,-14,8.6],2.1,F.wachs,'porzellan',12).kugel(-10.6,-14,8.6,2.8,F.wachs,'porzellan',[1,1.3,1]).stab([7,-38,10.5],[7.4,-23,11],1.8,F.wachs,'porzellan',12).kugel(7.4,-23,11,2.4,F.wachs,'porzellan',[1,1.4,1]).stab([0,-38,0],[1,-48,0],1,F.tinte,'matt');
  const wachs=w.netz(new THREE.MeshStandardMaterial({color:F.wachs,roughness:.42,emissive:'#ff9a3c'})),dunkel=wachs.material;
  dunkel.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vH;').replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=smoothstep(8.,-42.,vH);');};
  const tropfen=[[0,-26],[2,-19],[6,-9],[8,-1],[7,6],[3.5,10],[0,11]].reverse(),l=s=>new THREE.LatheGeometry(new THREE.SplineCurve(tropfen.map(([r,y])=>new THREE.Vector2(r*s,y*s))).getPoints(24).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),24);
  const aussen=new THREE.Mesh(l(1),leuchtstoff('#ff9a1f',.62)),innen=new THREE.Mesh(l(.62),leuchtstoff('#fff0b0',.95));aussen.material.depthWrite=innen.material.depthWrite=false;innen.renderOrder=2;aussen.renderOrder=1;innen.position.y=3;const flamme=gruppe(aussen,innen);flamme.position.set(0,-51,0);
  return {fest:b,knoten:[wachs,flamme],lebe(g,t){flamme.visible=!!g.aktiv;dunkel.emissiveIntensity=g.aktiv?.55:0;flamme.scale.set(1+.06*Math.sin(t*17),1+.08*Math.sin(t*21),1);}};
 },
 heizplatte(){
  const b=new Bau();wandhalter(b,0,4,60,18);b.kasten(-50,-12,100,27,-30,28,F.weiss,5,'porzellan').kasten(-48,-15,96,5,-28,26,F.stahl,2,'metall');for(const x of [-38,38])b.saeule(x,14,18,5,F.gummi,'gummi',14);
  b.teil(new THREE.CylinderGeometry(37,39,4,56),F.tinte,{p:[0,-17,0],s:[1,1,.66],stoff:'guss'}).teil(new THREE.TorusGeometry(38,1.2,10,56),F.stahl,{p:[0,-15.4,0],r:[H,0,0],s:[1,.66,1],stoff:'glanz'});
  vorn(b,[[8,0],[8.4,1.5],[7.4,3],[7,8],[6,9],[0,9]],F.tinte,'matt',33,2,27).kasten(32.2,-5,1.6,6,35.4,36.6,F.weiss,0,'matt').reif(33,2,9.5,10.6,27.6,28.6,F.stahl,'metall');
  const gl=new Bau();for(const r of [9,17,25,33])gl.teil(new THREE.TorusGeometry(r,1.5,8,48),F.weiss,{p:[0,-19.2,0],r:[H,0,0],s:[1,.66,1]});gl.kasten(-38,1,46,2.6,27.4,28.8,F.weiss,1);
  const mat=new THREE.MeshStandardMaterial({color:'#1d1a19',roughness:.6,emissive:'#ff4a12',emissiveIntensity:0}),glut=new THREE.Mesh(gl.geometrie(),mat);
  return {fest:b,knoten:[glut],lebe:g=>{mat.emissiveIntensity=g.aktiv?3.2*Math.sqrt(g.leistung??1):0;}};
 },
 wasser(){
  const b=new Bau();b.kasten(-37,-11,74,34,30,33.5,F.stahlDunkel,3,'metall');for(const x of [-34.4,34.4])b.kasten(x-1.4,-4,2.8,20,-4,33,F.stahlDunkel,1,'metall');
  // Becherglas mit dickem Boden, umgelegtem Rand
  const inhalt=new THREE.Mesh(new THREE.CylinderGeometry(28.6,28.6,1,48),glasMaterial('#3c93c4',.62,.3,{depthWrite:true}));inhalt.castShadow=true;
  const profil=[[0,36],[27,36],[30.4,33],[30.6,28],[30.6,-31],[31.4,-33.5],[33.4,-35.4],[32,-36.2],[29.8,-34],[29.2,-31],[29.2,30],[26,32.6],[0,32.6]].reverse(),glas=new THREE.Mesh(new THREE.LatheGeometry(profil.map(([r,y])=>new THREE.Vector2(r,y)),56),glasMaterial('#e8f6f8',.16,.75));glas.renderOrder=3;glas.castShadow=false;
  const anzeige=new Anzeige(68,28,0,6,34,(c,text)=>{c.fillStyle='#10181b';c.beginPath();c.roundRect(0,0,68,28,2);c.fill();c.fillStyle='#fff5d9';c.font='700 20px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,34,15);});
  return {fest:b,knoten:[inhalt,glas,anzeige.netz],lebe(g){const m=g.wassermenge??1;inhalt.visible=m>0;inhalt.scale.y=Math.max(.01,36*m);inhalt.position.y=32-18*m;anzeige.zeige(m<=0?'Leer':Math.round(g.temperatur??20)+' °C');}};
 },
 hochbehaelter(){
  const b=new Bau();for(const x of [-30,30])wandhalter(b,x,39,14,6,-29);b.kasten(-49,-52,98,8,-30,28,F.stahlDunkel,2,'metall').saeule(0,-56,-50,11,F.stahl,'metall',0,36).kasten(-49,35,98,8,-30,28,F.dunkel,2,'guss').saeule(0,42,54,8,F.messing,'metall',0,32).ring(0,48,0,8.5,1.8,F.messing,'metall');
  for(const x of [-45,45]){for(const z of [-26,24])b.kasten(x-2.4,-45,4.8,81,z-2.4,z+2.4,F.stahl,.8,'metall');for(const y of [-48,39])b.schraube(x,y,27.8,2);}
  const wasser=new THREE.Mesh(new THREE.BoxGeometry(85,1,46),glasMaterial('#3c93c4',.62,.2,{depthWrite:true}));
  const glas=new THREE.Mesh(new THREE.BoxGeometry(87,79,50),glasMaterial('#e8f6f8',.12,.4));glas.position.set(0,-4.5,-1);glas.renderOrder=3;
  return {fest:b,knoten:[wasser,glas],lebe(g){const h=66*(g.fuellung||0);wasser.visible=h>.2;wasser.scale.y=Math.max(.1,h);wasser.position.set(0,33-h/2,-1);}};
 },
 lift({stoff}){
  const b=new Bau();for(const [x,y,w,h]of [[-42,-144,8,285],[31,-98,8,239],[-34,-144,72,8]]){const hoch=h>w;b.kasten(x,y,w,h,-32,-19,F.stahl,1.2,'metall');if(hoch)b.kasten(x+2.9,y+1,2.2,h-2,-19.4,-18.8,F.tinte,0,'matt').kasten(x,y,2.4,h,-20,-18,F.stahl,.6,'metall').kasten(x+5.6,y,2.4,h,-20,-18,F.stahl,.6,'metall');else b.kasten(x+1,y+2.9,w-2,2.2,-19.4,-18.8,F.tinte,0,'matt').kasten(x,y,w,2.4,-20,-18,F.stahl,.6,'metall').kasten(x,y+5.6,w,2.4,-20,-18,F.stahl,.6,'metall');}
  b.kasten(-44,140,90,9,WAND_Z,24,F.dunkel,2,'guss');for(const x of [-38,35])for(const y of [-57,43])b.schraube(x,y,-18,2.2);b.schraube(-38,-140,-18,2.2).schraube(-38,144.5,23.6,2.2).schraube(40,144.5,23.6,2.2);
  for(const y of [-60,40])b.kasten(-42,y,81,6,WAND_Z,-26,F.stahlDunkel,1.5,'metall');
  // Obere Auflage bis unter den Auslauf (Murmelmitte 38/-130, Radius 12), rechts offen.
  b.platte([[-6,-126],[17,-126],[38,-118],[38,-113],[17,-120],[-6,-121]],-16,16,F.stahl,'metall',.8).kasten(5,-116,5,14,-26,-10,F.stahlDunkel,1,'metall');
  // Feste Ablage unten: Hier wartet die Murmel auf die nächste Gabel.
  b.kasten(-6,140,56,4,-16,16,F.stahl,1,'metall').kasten(-7,129,4,14,-16,16,F.stahl,1,'metall').kasten(46,129,4,14,-16,16,F.stahl,1,'metall');b.scheibe(-18.5,111.5,3.4,-26,20,F.stahl,'glanz',16);b.scheibe(-18.5,-119.5,4,-30,10,F.stahlDunkel,'metall',12);
  const rollen=[-119.5,111.5].map(y=>{const r=new Bau();r.reif(0,0,7.4,10.5,-11,9,F.stahlDunkel,'metall').scheibe(0,0,8,-10,3,F.tinte,'guss').speichen(0,0,2,8.4,-6,8,4,3.6,F.teal,'lack').scheibe(0,0,4,2,11,F.stahl,'metall').schraube(0,0,10.6,1.9);const n=r.netz(stoff);n.position.set(-18.5,y,0);return n;}),s=scheibenrad(12.5,stoff);s.position.set(-18.5,111.5,RIEMEN_Z);
  const oval=[];for(let i=0;i<=16;i++){const a=Math.PI+i/16*Math.PI;oval.push([-18.5+12.5*Math.cos(a),-119.5+12.5*Math.sin(a)]);}for(let i=0;i<=16;i++){const a=i/16*Math.PI;oval.push([-18.5+12.5*Math.cos(a),111.5+12.5*Math.sin(a)]);}oval.push(oval[0]);
  const band=new THREE.Mesh(ueberziehe(bahn(oval,[[-1.6,-9],[1.6,-9],[1.6,8],[-1.6,8]],{glatt:false,kappen:false}),F.gummi,'gummi'),stoff);band.castShadow=band.receiveShadow=true;
  const f=new Bau();f.platte([[0,-6],[40,-6],[40,-10],[44,-10],[44,-5],[41,0],[0,0]],-13,11,F.stahl,'metall',.7).kasten(-4,-8,9,10,-9,8,F.dunkel,1.2,'guss').schraube(1,-3,8,1.7);
  const gabeln=new THREE.InstancedMesh(f.geometrie(),stoff,8);gabeln.castShadow=gabeln.receiveShadow=true;gabeln.frustumCulled=false;const M=new THREE.Matrix4();let stand=null;
  return {fest:b,knoten:[...rollen,s,band,gabeln],lebe(g){const weg=g.foerderweg??0;if(weg===stand)return;stand=weg;for(const r of [...rollen,s])r.rotation.z=-weg/12.5;for(const {i,x,y,w}of liftGabeln(g))gabeln.setMatrixAt(i,M.makeRotationZ(w).setPosition(x,y,0));gabeln.instanceMatrix.needsUpdate=true;}};
 },
};

// ───────────── Schienen: Die Lauffläche liegt genau auf der Linie der Simulation ─────────────
export const schienenSchluessel=g=>[g.typ,g.x,g.y,g.laenge,g.drehung,g.spiegel,kurvenKontrolle(g),!!g.fest].join('/');
export function schienenModell(g,stoff){
 const ss=schienen(g),pfad=[ss[0].a,...ss.map(s=>s.b)].map(([x,y])=>[x-g.x,y-g.y]),bremse=g.typ==='bremse',b=new Bau();
 const farbe=bremse?F.koralle:F.gelb,rand=bremse?F.koralleDunkel:F.gelbDunkel;
 const teil=(profil,f,z)=>{const geo=bahn(pfad,profil,{glatt:false,z});b.teil(geo,f);};
 // Beidseitig befahrbare Rinne: dünner Boden, zwei niedrige Wangen vorn und hinten.
 teil([[-1.6,-15],[1.6,-15],[1.6,15],[-1.6,15]],farbe,0);
 for(const z of [-16.4,16.4])teil([[-5.4,-1.1],[-4.6,-1.7],[4.6,-1.7],[5.4,-1.1],[5.4,1.1],[4.6,1.7],[-4.6,1.7],[-5.4,1.1]],farbe,z);
 const strecken=ss.map(({a,b})=>({a:[a[0]-g.x,a[1]-g.y],b:[b[0]-g.x,b[1]-g.y],l:Math.hypot(b[0]-a[0],b[1]-a[1])})),gesamt=strecken.reduce((s,x)=>s+x.l,0);
 const bei=s=>{for(const k of strecken){if(s<=k.l||k===strecken.at(-1)){const u=k.l?s/k.l:0;return {x:k.a[0]+(k.b[0]-k.a[0])*u,y:k.a[1]+(k.b[1]-k.a[1])*u,w:Math.atan2(k.b[1]-k.a[1],k.b[0]-k.a[0])};}s-=k.l;}};
 if(bremse)for(let s=6;s<gesamt-3;s+=9){const {x,y,w}=bei(s);b.teil(new THREE.BoxGeometry(3,5,27),'#2a1c17',{p:[x,y,0],r:[0,0,w],stoff:'gummi'});}
 // Halter zur Wand, damit die Bahn nicht schwebt.
 const zahl=Math.max(2,Math.ceil(gesamt/190));for(let i=0;i<zahl;i++){const {x,y}=bei(gesamt*(i+.5)/zahl);b.stab([x,y,-17],[x,y,WAND_Z],3.4,F.stahl,'metall',20).reif(x,y,3,8,WAND_Z,WAND_Z+3.4,F.stahlDunkel,'metall').schraube(x,y,17.9,2.1);}
 return b.netz(stoff);
}

// ───────────── Murmel ─────────────
let murmelTextur;
export function murmelNetz(){
 if(!murmelTextur){
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#27418c';x.fillRect(0,0,256,128);
  x.lineCap='round';for(const [farbe,breite]of [['#ffe9a3',22],['#fff8df',8]]){x.strokeStyle=farbe;x.lineWidth=breite;for(const o of [-128,0,128]){x.beginPath();x.moveTo(o+20,10);x.bezierCurveTo(o+120,30,o+10,90,o+110,120);x.stroke();}}
  murmelTextur=new THREE.CanvasTexture(c);murmelTextur.colorSpace=THREE.SRGBColorSpace;murmelTextur.wrapS=THREE.RepeatWrapping;
 }
 // Der Streifen läuft quer zur Blickrichtung um die Kugel: Das Rollen ist gut zu sehen.
 const geo=new THREE.SphereGeometry(12,48,32);geo.rotateX(.5);
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:murmelTextur,roughness:.08,metalness:.1,envMapIntensity:1.4}));m.castShadow=m.receiveShadow=true;m.material.map=murmelTextur;m.material.userData.gemeinsam=true;return m;
}

function schloss(b,g){
 if(!g.fest)return;const [w,h]=GERAETE[g.typ].box,x=w/2-3,y=-h/2+5;
 b.kasten(x-6,y,12,10,WAND_Z+1,WAND_Z+8,F.messing,2,'metall').teil(new THREE.TorusGeometry(3.6,1.4,6,12,Math.PI),F.stahl,{p:[x,y,WAND_Z+4.5],r:[0,0,Math.PI],stoff:'metall'});
}
// Entfernte Bauteile alter Fassungen erscheinen als Schild mit der bisherigen Zeichnung.
function tafel(g){
 const [w,h]=GERAETE[g.typ].box,c=document.createElement('canvas');c.width=w*3;c.height=h*3;const x=c.getContext('2d');x.setTransform(3,0,0,3,w*1.5,h*1.5);zeichneFlach(x,{...g,x:0,y:0,spiegel:false,drehung:0,fest:false},0,true);
 const textur=new THREE.CanvasTexture(c);textur.colorSpace=THREE.SRGBColorSpace;textur.flipY=false;
 const netz=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:textur,transparent:true,alphaTest:.1,roughness:.8,side:THREE.DoubleSide}));netz.castShadow=true;return {fest:new Bau().kasten(-6,-6,12,12,WAND_Z,-6,F.dunkel),knoten:[netz],lebe(){}};
}

export function baueModell(g,stoff){
 const wurzel=new THREE.Group();wurzel.userData.typ=g.typ;
 if(GERAETE[g.typ].passiv){wurzel.add(schienenModell(g,stoff));wurzel.userData.lebe=()=>{};}
 else if(g.typ==='kugel'){const m=murmelNetz();wurzel.add(m);wurzel.userData.lebe=g=>{m.visible=!g.entladen;m.rotation.z=g.winkel||0;};}
 else{
  const {fest,knoten=[],lebe,richte}=(MODELLE[g.typ]??tafel)(MODELLE[g.typ]?{g,stoff}:g);
  schloss(fest,g);wurzel.add(fest.netz(stoff),...knoten);wurzel.userData.lebe=lebe;wurzel.userData.richte=richte;
 }
 return wurzel;
}
// Lage wie in werkstatt-zeichnen.js: Lampe und Windrad drehen nur ihren beweglichen Teil.
export function setzeLage(wurzel,g){
 wurzel.position.set(g.x,g.y,0);if(GERAETE[g.typ].passiv||g.typ==='kugel')return;
 const eigen=['lampe','ventilator','windrad'].includes(g.typ);wurzel.rotation.z=eigen?0:g.drehung||0;wurzel.scale.x=!eigen&&g.spiegel?-1:1;
}
export {rundeEcken};
