// Bausteine für die 3D-Modelle der Werkstatt.
//
// Koordinaten: Alle Modelle verwenden dieselben Weltkoordinaten wie die Simulation (x nach rechts,
// y nach UNTEN). z zeigt aus der Wand heraus zur Betrachterin, z=0 ist die Spielebene. Der gemeinsame
// Wurzelknoten der Szene spiegelt y; Winkel und Punkte aus src/ gelten dadurch unverändert.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {STOFFE,flaechen} from './oberflaechen.js';
export {ueberziehe} from './oberflaechen.js';

export const WAND_Z=-46,RIEMEN_Z=34,KABEL_Z=-22;
export const F={tinte:'#1b1f21',creme:'#dccfae',teal:'#17625c',tealDunkel:'#0f4440',koralle:'#a8301a',koralleDunkel:'#74210f',gelb:'#d98a06',gelbDunkel:'#a86604',blau:'#2f6f99',
 grau:'#8b9396',dunkel:'#2c3336',weiss:'#ebe7dc',stahl:'#c4c8cb',stahlDunkel:'#83898d',messing:'#e8b758',kupfer:'#c9643a',holz:'#a9713a',holzHell:'#c99b60',holzDunkel:'#6a4324',gummi:'#141516',haut:'#c08a4c',jeans:'#26406a',wachs:'#ecdcb8'};
const H=Math.PI/2;

export class Bau{
 teile=[];
 teil(geo,farbe,{p=[0,0,0],r=[0,0,0],s=[1,1,1],stoff='lack',dreh=0}={}){
  const g=geo.index?geo.toNonIndexed():geo.clone();g.type=geo.type;g.parameters=geo.parameters;if(dreh)g.rotateY(dreh);const uv=flaechen(g,stoff,!!geo.userData.einheiten,s);g.type='BufferGeometry';delete g.parameters;g.setAttribute('flaeche',uv);geo.dispose();
  for(const name of Object.keys(g.attributes))if(!['position','normal','flaeche'].includes(name))g.deleteAttribute(name);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(...s)));
  const n=g.attributes.position.count,c=new THREE.Color(farbe),farben=new Float32Array(n*3),st=new Float32Array(n*2),[rau,metall]=STOFFE[stoff];
  for(let i=0;i<n;i++){c.toArray(farben,i*3);st[i*2]=rau;st[i*2+1]=metall;}
  g.setAttribute('color',new THREE.BufferAttribute(farben,3));g.setAttribute('stoff',new THREE.BufferAttribute(st,2));
  this.teile.push(g);return this;
 }
 // Quader von (x,y) nach rechts unten wie in SVG, von z0 bis z1.
 kasten(x,y,b,h,z0,z1,farbe,rund=3,stoff){
  const t=z1-z0,r=Math.min(rund,b/2.05,h/2.05,t/2.05),geo=r>.2?new RoundedBoxGeometry(b,h,t,2,r):new THREE.BoxGeometry(b,h,t);
  return this.teil(geo,farbe,{p:[x+b/2,y+h/2,(z0+z1)/2],stoff});
 }
 // Scheibe oder Zylinder mit der Achse zur Betrachterin.
 scheibe(x,y,r,z0,z1,farbe,stoff,ecken=36,r1=r){return this.teil(new THREE.CylinderGeometry(r,r1,z1-z0,ecken),farbe,{p:[x,y,(z0+z1)/2],r:[H,0,0],stoff});}
 // Stehender Zylinder von y0 (oben) bis y1 (unten).
 saeule(x,y0,y1,r,farbe,stoff,z=0,ecken=20,rUnten=r){return this.teil(new THREE.CylinderGeometry(rUnten,r,y1-y0,ecken),farbe,{p:[x,(y0+y1)/2,z],stoff});}
 stab(a,b,r,farbe,stoff,ecken=8){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));
  return this.teil(new THREE.CylinderGeometry(r,r,d.length(),ecken),farbe,{p:A.add(B).multiplyScalar(.5).toArray(),r:[e.x,e.y,e.z],stoff});
 }
 kugel(x,y,z,r,farbe,stoff,s=[1,1,1],fein=22){return this.teil(new THREE.SphereGeometry(r,fein,Math.round(fein*.7)),farbe,{p:[x,y,z],s,stoff});}
 ring(x,y,z,r,dick,farbe,stoff,bogen=Math.PI*2){return this.teil(new THREE.TorusGeometry(r,dick,12,44,bogen),farbe,{p:[x,y,z],stoff});}
 // Umriss in der Spielebene, der nach vorn und hinten Dicke bekommt.
 platte(punkte,z0,z1,farbe,stoff,fase=1){
  const form=new THREE.Shape(punkte.map(p=>new THREE.Vector2(...p))),t=z1-z0-2*fase;
  return this.teil(new THREE.ExtrudeGeometry(form,{depth:t,bevelEnabled:fase>0,bevelThickness:fase,bevelSize:fase*.8,bevelOffset:-fase*.8,bevelSegments:1,curveSegments:8}),farbe,{p:[0,0,z0+fase],stoff});
 }
 // Drehkörper um die senkrechte Achse; Profilpunkte [Radius,y].
 drehkoerper(profil,farbe,stoff,p=[0,0,0],ecken=56){return this.teil(new THREE.LatheGeometry(profil.map(([r,y])=>new THREE.Vector2(r,y)),ecken),farbe,{p,stoff});}
 // Ring mit rechteckigem Querschnitt und Fasen, Achse zur Betrachterin.
 reif(x,y,innen,aussen,z0,z1,farbe,stoff,ecken=48){
  const f=Math.min(1.2,(z1-z0)*.25,(aussen-innen)*.3),q=[[aussen-f,z0],[aussen,z0+f],[aussen,z1-f],[aussen-f,z1],[innen+f,z1],[innen,z1-f],[innen,z0+f],[innen+f,z0],[aussen-f,z0]],m=[];
  q.forEach((a,i)=>{if(i){const b=q[i-1];m.push([b[0]+(a[0]-b[0])*.04,b[1]+(a[1]-b[1])*.04],[b[0]+(a[0]-b[0])*.96,b[1]+(a[1]-b[1])*.96]);}});m.push(m[0]);
  return this.teil(new THREE.LatheGeometry(m.map(([r,z])=>new THREE.Vector2(r,z)),ecken),farbe,{p:[x,y,0],r:[H,0,0],stoff});
 }
 // Sechskantschraube mit Unterlegscheibe; z ist die Auflagefläche.
 schraube(x,y,z,r=2.4,winkel=x*.7+y*.3){this.scheibe(x,y,r*1.5,z-.2,z+.6,F.stahl,'metall',18);return this.teil(new THREE.CylinderGeometry(r*.94,r,r*.9,6),F.stahlDunkel,{p:[x,y,z+.6+r*.45],r:[H,0,0],stoff:'metall',dreh:winkel});}
 speichen(x,y,innen,aussen,z0,z1,zahl,breite,farbe,stoff,winkel=0){
  for(let i=0;i<zahl;i++){const a=winkel+i*Math.PI*2/zahl,c=Math.cos(a),s=Math.sin(a),u=breite/2,v=u*.68,ecke=(l,q)=>[x+l*c-q*s,y+l*s+q*c];this.platte([ecke(innen,-u),ecke(aussen,-v),ecke(aussen,v),ecke(innen,u)],z0,z1,farbe,stoff,Math.min(1,(z1-z0)*.2));}return this;
 }
 geometrie(){const g=mergeGeometries(this.teile);this.teile.forEach(t=>t.dispose());this.teile=[];return g;}
 netz(material){const m=new THREE.Mesh(this.geometrie(),material);m.castShadow=m.receiveShadow=true;return m;}
}

// ───────────── Bahnen: Querschnitt entlang eines Weges in der Spielebene ─────────────
const laenge=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function ohneDoppelte(pfad){return pfad.filter((p,i)=>!i||laenge(p,pfad[i-1])>1e-4);}
export function rundeEcken(pfad,radius=12,schritte=5){
 pfad=ohneDoppelte(pfad);if(pfad.length<3)return pfad;
 const out=[pfad[0]];
 for(let i=1;i<pfad.length-1;i++){
  const p=pfad[i],a=pfad[i-1],b=pfad[i+1],la=laenge(p,a),lb=laenge(p,b),r=Math.min(radius,la*.49,lb*.49);
  const s=[p[0]+(a[0]-p[0])*r/la,p[1]+(a[1]-p[1])*r/la],e=[p[0]+(b[0]-p[0])*r/lb,p[1]+(b[1]-p[1])*r/lb];
  for(let k=0;k<=schritte;k++){const u=k/schritte,v=1-u;out.push([v*v*s[0]+2*u*v*p[0]+u*u*e[0],v*v*s[1]+2*u*v*p[1]+u*u*e[1]]);}
 }
 out.push(pfad.at(-1));return ohneDoppelte(out);
}
export function kreisProfil(r,n=8){return Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [Math.cos(a)*r,Math.sin(a)*r];});}
// Profilpunkte [quer zum Weg, z], gegen den Uhrzeigersinn. Die Ringe liegen der Reihe nach im Index;
// ein teilweise gefülltes Rohr braucht deshalb nur drawRange.
export function bahn(pfad,profil,{glatt=true,kappen=true,z=0,skala=null}={}){
 pfad=ohneDoppelte(pfad);const n=pfad.length,m=profil.length,pos=[],nor=[],uv=[],idx=[];
 if(n<2)return new THREE.BufferGeometry();
 const rahmen=pfad.map((p,i)=>{
  const vor=i?pfad[i-1]:null,nach=i<n-1?pfad[i+1]:null,t=(a,b)=>{const l=laenge(a,b);return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const t0=vor?t(vor,p):t(p,nach),t1=nach?t(p,nach):t0;let x=t0[0]+t1[0],y=t0[1]+t1[1];const l=Math.hypot(x,y);
  if(l<1e-3){x=t0[0];y=t0[1];}else{x/=l;y/=l;}
  return {t:[x,y],n:[-y,x],g:Math.min(2,1/Math.max(.4,x*t0[0]+y*t0[1]))};
 });
 const kanten=glatt?profil.map((_,i)=>[i]):profil.map((_,i)=>[i,(i+1)%m]);
 const punktNormale=(i,k)=>{
  if(glatt){const [u,v]=profil[i],l=Math.hypot(u,v)||1;return [u/l,v/l];}
  const a=profil[k[0]],b=profil[k[1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l];
 };
 const spalten=kanten.flatMap(k=>k.map(i=>({i,k}))),umfang=[0];profil.forEach((q,i)=>umfang.push(umfang[i]+laenge(q,profil[(i+1)%m])));let weit=0;
 pfad.forEach((p,j)=>{if(j)weit+=laenge(p,pfad[j-1]);const {n:N,g}=rahmen[j],s=skala?skala(j/(n-1)):1;spalten.forEach(({i,k},c)=>{uv.push(weit,umfang[!glatt&&c%2?k[0]+1:i]);const [u,v]=profil[i],[a,b]=punktNormale(i,k);pos.push(p[0]+N[0]*u*g*s,p[1]+N[1]*u*g*s,z+v*s);nor.push(N[0]*a,N[1]*a,b);});});
 const w=spalten.length;
 for(let j=0;j<n-1;j++)for(let e=0;e<m;e++){const a=glatt?e:2*e,b=glatt?(e+1)%m:2*e+1,o=j*w,q=o+w;idx.push(o+a,o+b,q+b,o+a,q+b,q+a);}
 const mantel=idx.length;
 if(kappen)for(const ende of [0,n-1]){
  const {n:N,t}=rahmen[ende],p=pfad[ende],basis=pos.length/3,vz=ende?1:-1,s=skala?skala(ende?1:0):1;
  for(const [u,v]of profil){pos.push(p[0]+N[0]*u*s,p[1]+N[1]*u*s,z+v*s);nor.push(t[0]*vz,t[1]*vz,0);uv.push(u,v);}
  for(const f of THREE.ShapeUtils.triangulateShape(profil.map(p=>new THREE.Vector2(...p)),[]))idx.push(...(ende?f:[f[0],f[2],f[1]]).map(i=>basis+i));
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 geo.userData={einheiten:true,ringe:n,jeRing:6*m,mantel};return geo;
}

// ───────────── Schwarm: viele gleiche kleine Formen in einem Zeichenaufruf ─────────────
const VERTEX=`attribute vec3 iFarbe;attribute float iDeck;varying vec3 vFarbe;varying float vDeck;varying vec2 vOrt;
void main(){vFarbe=iFarbe;vDeck=iDeck;vOrt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`;
const FRAGMENT=`varying vec3 vFarbe;varying float vDeck;varying vec2 vOrt;
void main(){float a=vDeck;
#ifdef WEICH
 float d=length(vOrt);a*=pow(max(0.0,1.0-d),1.6);
#endif
 if(a<0.004)discard;gl_FragColor=vec4(vFarbe,a);
#include <colorspace_fragment>
}`;
const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),C=new THREE.Color();
export class Schwarm{
 constructor(eltern,geo,{weich=false,platz=128,ordnung=5}={}){
  this.eltern=eltern;this.geo=geo;this.ordnung=ordnung;this.platz=0;this.n=0;
  this.material=new THREE.ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,defines:weich?{WEICH:1}:{},transparent:true,depthWrite:false,side:THREE.DoubleSide});
  this.wachse(platz);
 }
 wachse(platz){
  const alt=this.netz,geo=this.geo.clone(),farbe=new THREE.InstancedBufferAttribute(new Float32Array(platz*3),3),deck=new THREE.InstancedBufferAttribute(new Float32Array(platz),1);
  geo.setAttribute('iFarbe',farbe);geo.setAttribute('iDeck',deck);const netz=new THREE.InstancedMesh(geo,this.material,platz);netz.frustumCulled=false;netz.renderOrder=this.ordnung;
  if(alt){netz.instanceMatrix.array.set(alt.instanceMatrix.array);farbe.array.set(this.farbe.array);deck.array.set(this.deck.array);alt.removeFromParent();alt.geometry.dispose();alt.dispose();}
  this.netz=netz;this.farbe=farbe;this.deck=deck;this.platz=platz;this.eltern.add(netz);
 }
 beginne(){this.n=0;}
 setze(x,y,z,winkel,sx,sy,farbe,deck=1){
  if(this.n===this.platz)this.wachse(this.platz*2);
  M.compose(P.set(x,y,z),Q.setFromAxisAngle(Z,winkel),S.set(sx,sy,1)).toArray(this.netz.instanceMatrix.array,this.n*16);
  C.set(farbe).toArray(this.farbe.array,this.n*3);this.deck.array[this.n++]=deck;
 }
 ende(){
  const netz=this.netz;netz.count=this.n;netz.visible=this.n>0;if(!this.n)return;
  for(const a of [netz.instanceMatrix,this.farbe,this.deck]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true;}
 }
}

// Kleine Anzeige am Gerät. Sie wird nur neu gezeichnet, wenn sich ihr Inhalt ändert.
export class Anzeige{
 constructor(b,h,x,y,z,malen){
  this.leinwand=document.createElement('canvas');this.leinwand.width=b*4;this.leinwand.height=h*4;this.b=b;this.h=h;this.malen=malen;
  this.textur=new THREE.CanvasTexture(this.leinwand);this.textur.colorSpace=THREE.SRGBColorSpace;this.textur.flipY=false;this.textur.anisotropy=4;
  this.netz=new THREE.Mesh(new THREE.PlaneGeometry(b,h),new THREE.MeshBasicMaterial({map:this.textur,transparent:true}));this.netz.position.set(x,y,z);
 }
 zeige(...werte){
  const s=werte.join('|');if(s===this.stand)return;this.stand=s;const c=this.leinwand.getContext('2d');c.setTransform(4,0,0,4,0,0);c.clearRect(0,0,this.b,this.h);this.malen(c,...werte);this.textur.needsUpdate=true;
 }
}
export function entsorge(o){o.traverse(k=>{k.geometry?.dispose();for(const m of [k.material].flat())if(m&&!m.userData.gemeinsam){m.map?.dispose();m.dispose();}k.isInstancedMesh&&k.dispose();});}
