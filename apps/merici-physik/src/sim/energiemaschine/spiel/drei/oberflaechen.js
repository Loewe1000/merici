// Oberflächen der Werkstatt: Holz, Stahl, Lack, Gummi, Leder und Stoff.
//
// Alle Texturen berechnet die Grafikkarte einmal beim Start aus Rauschfunktionen. Es gibt keine Bilddateien.
// Je Texel: R = Farbton (0,5 = unverändert) · G,B = Neigung der Oberfläche · A = Rauheit (0,5 = unverändert).
import * as THREE from 'three';

export const SCHICHT={lack:0,matt:1,holz:2,metall:3,glanz:4,gummi:5,guss:6,stoff:7,leder:8};
// [Rauheit, Metall, Schicht]
export const STOFFE={lack:[.29,0,0],matt:[.8,0,1],holz:[.62,0,2],metall:[.25,1,3],glanz:[.09,1,4],gummi:[.74,0,5],guss:[.56,.25,6],stoff:[.95,0,7],leder:[.7,0,8],porzellan:[.16,0,4]};
const KACHEL=128; // Weltmaß einer Texturkachel

const RAUSCHEN=`
float zf(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 zf2(vec2 p){return vec2(zf(p),zf(p+71.7));}
float rau(vec2 p,vec2 n){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(zf(mod(i,n)),zf(mod(i+vec2(1,0),n)),u.x),mix(zf(mod(i+vec2(0,1),n)),zf(mod(i+1.,n)),u.x),u.y);}
float wolke(vec2 p,vec2 n,int o){float s=0.,a=.5,g=0.;for(int i=0;i<o;i++){s+=a*rau(p*n+float(i)*17.,n);g+=a;a*=.5;n*=2.;}return s/g;}
vec4 zelle(vec2 p,float n){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 z=vec2(x,y),h=zf2(mod(i+z,n));float d=length(z+h-f);if(d<a){b=a;a=d;id=h.x;}else b=min(b,d);}return vec4(a,b,id,0);}
`;
// Liefert (Farbton, Höhe, Rauheit) einer Stelle.
const HOLZ=`
vec3 holz(vec2 uv,vec2 n){
 float welle=wolke(uv,vec2(2.,3.)*n,3),lage=uv.y*n.y*9.+welle*7.;
 float ring=abs(fract(lage)-.5)*2.;ring=smoothstep(.0,.95,ring)*.65+.35*pow(ring,5.);
 float faser=wolke(uv,vec2(5.,150.)*n,3),fein=wolke(uv,vec2(14.,380.)*n,2);
 float pore=smoothstep(.70,.80,rau(uv*vec2(22.,260.)*n+3.,vec2(22.,260.)*n))*smoothstep(.3,.7,faser);
 float ton=.62-.20*ring*(.55+.9*welle)-.20*(faser-.5)-.16*(fein-.5)-.22*pore+.12*(wolke(uv,vec2(1.,2.)*n,2)-.5);
 return vec3(ton,.35*faser+.25*fein-.9*pore+.12*ring,.5+.16*ring+.12*pore-.1*(faser-.5));}
`;
const SCHICHTEN=`
vec3 stelle(vec2 uv,int s){
 float fleck=wolke(uv,vec2(3.),4);
 if(s==0){float d=smoothstep(.80,.86,rau(uv*90.,vec2(90.)));return vec3(.5+.05*(fleck-.5)-.02*d,.16*wolke(uv,vec2(34.),2)+.10*d,.42+.42*(fleck-.45)+.2*d);}
 if(s==1){float f=wolke(uv,vec2(130.),2);return vec3(.5+.10*(f-.5)+.09*(fleck-.5),.5*f,.5+.16*(fleck-.5));}
 if(s==2)return holz(uv,vec2(1.));
 if(s==3){float b=wolke(uv,vec2(3.,170.),3),c=wolke(uv+.37,vec2(9.,300.),2);return vec3(.5+.05*(b-.5)+.04*(c-.5)+.08*(fleck-.5),.09*b+.06*c,.5+.16*(b-.5)+.26*(fleck-.5));}
 if(s==4)return vec3(.5+.03*(fleck-.5),.03*wolke(uv,vec2(20.),2),.4+.75*smoothstep(.45,.8,wolke(uv+.2,vec2(5.),4)));
 if(s==5){float f=wolke(uv,vec2(100.),2),d=smoothstep(.55,.8,fleck);return vec3(.5+.12*(f-.5)+.16*d,.45*f,.5+.12*d);}
 if(s==6){vec4 z=zelle(uv*42.,42.);float h=smoothstep(.0,.8,z.x);return vec3(.5+.07*(z.z-.5)+.08*(fleck-.5)-.05*h,.55*(1.-h)+.12*wolke(uv,vec2(120.),2),.46+.2*h+.25*(fleck-.5));}
 // Köper: feine Schrägrippen aus Garn, kein grobes Mauermuster.
 if(s==7){float rippe=.5+.5*sin((uv.x+uv.y)*6.28318*72.),garn=wolke(uv,vec2(190.,190.),2);return vec3(.47+.07*(rippe-.5)+.14*(garn-.5)+.12*(fleck-.5),.45*rippe*(.6+.8*garn),.5);}
 // Weiches Handschuhleder: Poren und sanfte Flecken, keine Schuppen.
 float korn=wolke(uv,vec2(150.),2),weich=wolke(uv+.4,vec2(14.),3);return vec3(.5+.07*(korn-.5)+.12*(fleck-.5)+.08*(weich-.5),.3*korn+.35*weich,.52+.25*(fleck-.5));}
`;
const VOLL='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const einstellen=(t,renderer)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.colorSpace=THREE.NoColorSpace;return t;};

// Bäckt die Kacheln und die große Holzplatte der Rückwand. Nach einem Grafikverlust wird neu gebacken.
export class Oberflaechen{
 constructor(renderer){
  this.renderer=renderer;this.uniforms={uStoffe:{value:null},uWand:{value:null},uNah:{value:null},uNahRahmen:{value:new THREE.Vector4(0,0,1,1)}};this.backe();
 }
 backe(){
  const r=this.renderer,alt=r.getRenderTarget(),ton=r.toneMapping,q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),k=new THREE.Camera(),sz=new THREE.Scene();sz.add(q);q.frustumCulled=false;r.toneMapping=THREE.NoToneMapping;
  this.kacheln?.dispose();this.wand?.dispose();
  const zahl=Object.keys(SCHICHT).length,N=512;this.kacheln=new THREE.WebGLArrayRenderTarget(N,N,zahl,{depthBuffer:false});einstellen(this.kacheln.texture,r);
  const ausgabe=`vec4 aus(vec3 h,vec3 x,vec3 y,float staerke){return vec4(h.x,.5+(x.y-h.y)*staerke,.5+(y.y-h.y)*staerke,h.z);}`;
  const stoff=new THREE.ShaderMaterial({depthTest:false,vertexShader:VOLL,uniforms:{s:{value:0}},fragmentShader:`varying vec2 vUv;uniform int s;${RAUSCHEN}${HOLZ}${SCHICHTEN}${ausgabe}
void main(){float e=1./${N}.;gl_FragColor=aus(stelle(vUv,s),stelle(vUv+vec2(e,0),s),stelle(vUv+vec2(0,e),s),1.4);}`});
  q.material=stoff;for(let s=0;s<zahl;s++){stoff.uniforms.s.value=s;r.setRenderTarget(this.kacheln,s);r.render(sz,k);}
  // Rückwand: Birkensperrholz am Stück, damit sich keine Kachel wiederholt.
  this.wand=new THREE.WebGLRenderTarget(2048,1024,{depthBuffer:false});einstellen(this.wand.texture,r);
  const wand=new THREE.ShaderMaterial({depthTest:false,vertexShader:VOLL,fragmentShader:`varying vec2 vUv;${RAUSCHEN}${ausgabe}
vec3 platte(vec2 uv){
 // Geschältes Furnier: breite, ruhige Fladern statt gerader Streifen.
 float w=wolke(uv,vec2(3.,4.),4),w2=wolke(uv+.31,vec2(2.,7.),3),lage=(w*2.2+w2*1.6+uv.y*2.)*7.;
 float l=fract(lage),ring=smoothstep(0.,.8,l)*(1.-smoothstep(.88,1.,l));
 float faser=wolke(uv,vec2(18.,420.),3),fein=wolke(uv,vec2(60.,1000.),2),pore=smoothstep(.72,.84,rau(uv*vec2(110.,900.),vec2(110.,900.)));
 float ton=.55-.13*ring-.10*(faser-.5)-.06*(fein-.5)-.05*pore+.14*(wolke(uv,vec2(2.,2.),3)-.5);
 return vec3(ton,.3*faser+.2*fein-.35*pore,.5+.10*ring+.1*pore);}
void main(){vec2 e=1./vec2(2048.,1024.);gl_FragColor=aus(platte(vUv),platte(vUv+vec2(e.x,0)),platte(vUv+vec2(0,e.y)),1.1);}`});
  q.material=wand;r.setRenderTarget(this.wand);r.render(sz,k);
  r.setRenderTarget(alt);r.toneMapping=ton;stoff.dispose();wand.dispose();q.geometry.dispose();
  this.uniforms.uStoffe.value=this.kacheln.texture;this.uniforms.uWand.value=this.wand.texture;
 }
}

// ───────────── Verdunklung in Ecken ─────────────
// Vor der Wand stehende Teile nehmen dem Hintergrund Umgebungslicht. Dafür genügt ein unscharfer Umriss aller Teile in
// kleiner Auflösung: Was näher an der Wand liegt als der Umriss davor, wird dunkler. Das kostet kaum Rechenzeit.
export class Naehe{
 constructor(uniforms){
  this.u=uniforms;const o={depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};this.a=new THREE.WebGLRenderTarget(64,64,o);this.b=new THREE.WebGLRenderTarget(64,64,o);
  this.umriss=new THREE.MeshBasicMaterial({color:'#fff',side:THREE.DoubleSide});this.kamera=new THREE.OrthographicCamera(0,1,0,1,-400,400);
  this.szene=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:VOLL,fragmentShader:`varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){float s=0.,g=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/26.);s+=w*texture2D(t,vUv+d*float(i)/8.).r;g+=w;}gl_FragColor=vec4(vec3(s/g),1.);}`}));this.q.frustumCulled=false;this.szene.add(this.q);this.leer=new THREE.Camera();
  uniforms.uNah.value=this.a.texture;
 }
 // Der Rahmen ist etwas größer als das Bild, damit Teile am Rand nicht plötzlich hell werden.
 zeichne(renderer,szene,{x0,y0,x1,y1}){
  const m=60,X=x0-m,Y=y0-m,w=x1-x0+2*m,h=y1-y0+2*m,B=Math.max(16,Math.min(512,Math.round(w/4))),H=Math.max(16,Math.min(512,Math.round(h/4)));
  if(this.a.width!==B||this.a.height!==H){this.a.setSize(B,H);this.b.setSize(B,H);}
  const k=this.kamera;k.left=X;k.right=X+w;k.top=-Y;k.bottom=-Y-h;k.updateProjectionMatrix();
  const hg=szene.background,alt=renderer.getRenderTarget(),schatten=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;szene.background=null;szene.overrideMaterial=this.umriss;renderer.setClearColor(0,0);renderer.setRenderTarget(this.a);renderer.clear();renderer.render(szene,k);szene.overrideMaterial=null;szene.background=hg;
  const u=this.q.material.uniforms;for(const [von,nach,dx,dy]of [[this.a,this.b,24/w,0],[this.b,this.a,0,24/h]]){u.t.value=von.texture;u.d.value.set(dx,dy);renderer.setRenderTarget(nach);renderer.render(this.szene,this.leer);}
  renderer.setRenderTarget(alt);renderer.shadowMap.needsUpdate=schatten;this.u.uNahRahmen.value.set(X,-Y-h,1/w,1/h);
 }
}

// ───────────── Material ─────────────
// Ein Material für alle festen Teile: Farbe, Rauheit, Metall und Texturschicht stehen in den Ecken des Netzes.
const NEIGUNG=`
mat3 rahmen(vec3 p,vec3 n,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 c=cross(b,n),d=cross(n,a);vec3 T=c*s.x+d*t.x,B=c*s.y+d*t.y;float q=max(dot(T,T),dot(B,B));float k=q==0.?0.:inversesqrt(q);return mat3(T*k,B*k,n);}
float naehe(sampler2D nah,vec4 r,vec3 ort,float z0,float z1){float s=texture2D(nah,(ort.xy-r.xy)*r.zw).r;return 1.-s*(1.-smoothstep(z0,z1,ort.z));}
`;
const WELT_VERTEX='\nvec4 ortWelt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nortWelt=instanceMatrix*ortWelt;\n#endif\nvOrt=(modelMatrix*ortWelt).xyz;';
export function stoffMaterial(uniforms,optionen={}){
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...optionen});m.userData.gemeinsam=true;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 stoff;attribute vec3 flaeche;varying vec2 vStoff;varying vec3 vFlaeche;varying vec3 vOrt;').replace('#include <project_vertex>','#include <project_vertex>\nvStoff=stoff;vFlaeche=flaeche;'+WELT_VERTEX);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision mediump sampler2DArray;uniform sampler2DArray uStoffe;uniform sampler2D uNah;uniform vec4 uNahRahmen;varying vec2 vStoff;varying vec3 vFlaeche;varying vec3 vOrt;'+NEIGUNG)
   .replace('#include <color_fragment>',`#include <color_fragment>
 float schicht=floor(vFlaeche.z+.5);vec4 probe=texture(uStoffe,vec3(vFlaeche.xy,schicht));
 // Kanten sind durch den Gebrauch blanker: Krümmung aus der Änderung der Normalen je Weglänge.
 float kruemmung=length(fwidth(normalize(vNormal)))/max(length(fwidth(vViewPosition)),1e-4);
 float abrieb=schicht<.5||schicht==6.?smoothstep(.16,.5,kruemmung)*smoothstep(.42,.60,probe.a+.25*(probe.r-.5)):0.;
 vec3 dunkel=schicht==2.?vec3(.30,.20,.12):vec3(.12);
 float ton=probe.r*2.;diffuseColor.rgb*=ton<1.?mix(dunkel,vec3(1.),ton):vec3(1.+(ton-1.)*.55);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.34,.33,.31),abrieb*.6);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*vStoff.x*(.35+1.3*probe.a),.06,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness*vStoff.y,.7,abrieb*.5);')
   .replace('#include <normal_fragment_maps>','{float relief=schicht==0.?-.55:schicht==2.?-1.1:schicht==3.?-.7:schicht==4.?-.4:schicht==6.?-.5:schicht==8.?-.5:schicht==7.?-.7:-1.4;vec3 k=vec3((probe.g-.5)*relief,(probe.b-.5)*relief,1.);normal=normalize(rahmen(-vViewPosition,normal,vFlaeche.xy)*k);}')
   // Blankes Metall spiegelt den Raum kräftiger als im Alltag, damit es auch klein auf dem iPad glänzt.
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float ecke=naehe(uNah,uNahRahmen,vOrt,-58.,14.);ecke=mix(1.,ecke,.72);reflectedLight.indirectDiffuse*=ecke;reflectedLight.indirectSpecular*=ecke;reflectedLight.directDiffuse*=mix(1.,ecke,.35);reflectedLight.indirectSpecular*=1.+.55*metalnessFactor;}');
 };
 m.customProgramCacheKey=()=>'stoff';return m;
}
// Lochplatte: Sperrholz mit wirklich gebohrten Löchern (Tiefe per Parallaxe, Fase am Rand).
export function wandMaterial(uniforms){
 const m=new THREE.MeshStandardMaterial({color:'#d3b283',roughness:.6,metalness:0});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOrt;').replace('#include <project_vertex>','#include <project_vertex>'+WELT_VERTEX);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uWand;uniform sampler2D uNah;uniform vec4 uNahRahmen;varying vec3 vOrt;'+NEIGUNG)
   .replace('#include <color_fragment>',`#include <color_fragment>
 vec2 ort=vec2(vOrt.x,-vOrt.y),wuv=ort/vec2(1500.,750.);vec4 probe=texture2D(uWand,wuv);
 float ton=probe.r*2.;diffuseColor.rgb*=ton<1.?mix(vec3(.34,.21,.11),vec3(1.),ton):vec3(1.+(ton-1.)*.5);
 vec2 zumLoch=mod(ort-vec2(20.,30.)+20.,40.)-20.;float radius=length(zumLoch),fein=max(fwidth(radius),.02);
 float loch=1.-smoothstep(2.9-fein*.7,2.9+fein*.7,radius),fase=smoothstep(2.7,3.0,radius)*(1.-smoothstep(3.3,3.9,radius));
 vec3 blick=normalize(cameraPosition-vOrt);vec2 grund=zumLoch-vec2(blick.x,-blick.y)/max(blick.z,.2)*7.;
 float boden=1.-smoothstep(2.4,3.4,length(grund));vec3 innen=mix(vec3(.23,.135,.07)*(.6+.8*clamp(-zumLoch.y*.2+.4,0.,1.)),vec3(.018,.014,.011),boden);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*fase),innen,loch);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*(.45+1.1*probe.a),.05,1.);')
   .replace('#include <normal_fragment_maps>',`{vec2 r=radius>.01?zumLoch/radius:vec2(0.);vec3 k=vec3((probe.g-.5)*-.55,(probe.b-.5)*.55,1.);k.xy+=vec2(-r.x,r.y)*fase*.55;normal=normalize(k);}`)
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float ecke=naehe(uNah,uNahRahmen,vOrt,0.,1.);ecke=mix(1.,ecke,.8);reflectedLight.indirectDiffuse*=ecke;reflectedLight.indirectSpecular*=ecke*(1.-loch);reflectedLight.directSpecular*=1.-loch;reflectedLight.directDiffuse*=mix(1.,ecke,.3);}');
 };
 m.customProgramCacheKey=()=>'wand';return m;
}

// Glas und Wasser: Spiegelungen bleiben sichtbar, auch wo die Scheibe durchsichtig ist. Am Rand wird Glas dichter.
export function glasMaterial(farbe,deck,rand=.55,mehr={}){
 const m=new THREE.MeshStandardMaterial({color:farbe,transparent:true,opacity:deck,roughness:.04,metalness:0,depthWrite:false,envMapIntensity:1.5,...mehr});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float schraeg=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5);vec3 glanz=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
 diffuseColor.a=clamp(diffuseColor.a+schraeg*${rand.toFixed(2)}+dot(glanz,vec3(.4)),0.,1.);
#include <opaque_fragment>`);};
 m.customProgramCacheKey=()=>'glas'+rand;return m;
}

// ───────────── Texturkoordinaten ─────────────
// Sie entstehen beim Bauen aus der Form: Holzfasern laufen längs, Dreh- und Bürstspuren um die Achse.
let nummer=0;
export function flaechen(geo,stoff,einheiten=false,s=[1,1,1]){
 const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv,zahl=p.count,aus=new Float32Array(zahl*3),q=geo.parameters??{},art=geo.type,schicht=STOFFE[stoff][2],laengs=stoff==='holz';
 const v0=((nummer++)*.37)%1,h0=(nummer*.61)%1,setze=(i,u,v)=>{aus[i*3]=u/KACHEL+v0;aus[i*3+1]=v/KACHEL+h0;aus[i*3+2]=schicht;};
 if(einheiten)for(let i=0;i<zahl;i++)setze(i,uv.getX(i),uv.getY(i));
 else if(art==='TorusGeometry')for(let i=0;i<zahl;i++)setze(i,uv.getX(i)*6.283*q.radius,uv.getY(i)*6.283*q.tube);
 else if(art==='SphereGeometry')for(let i=0;i<zahl;i++)setze(i,uv.getX(i)*6.283*q.radius,uv.getY(i)*3.14*q.radius);
 else if(art==='LatheGeometry')for(let i=0;i<zahl;i++)setze(i,uv.getX(i)*160,p.getY(i)+Math.hypot(p.getX(i),p.getZ(i)));
 else if((art==='CylinderGeometry'||art==='ConeGeometry')){
  const R=Math.max(q.radiusTop??0,q.radiusBottom??q.radius??0);
  for(let t=0;t<zahl;t+=3){
   const deckel=Math.abs(n.getY(t))>.99&&Math.abs(n.getY(t+1))>.99;
   if(!deckel){for(let i=t;i<t+3;i++){const u=uv.getX(i)*6.283*R,v=p.getY(i);laengs?setze(i,v,u):setze(i,u,v);}continue;}
   if(laengs){for(let i=t;i<t+3;i++)setze(i,p.getX(i),p.getZ(i));continue;}
   // Stirnseite wie auf der Drehbank: konzentrische Spuren. Der Mittelpunkt bekommt den Winkel der Nachbarn.
   const w=[0,1,2].map(k=>{const x=p.getX(t+k),z=p.getZ(t+k);return Math.hypot(x,z)<1e-3?null:Math.atan2(z,x);}),f=w.find(x=>x!==null);let summe=0,m=0;
   for(let k=0;k<3;k++)if(w[k]!==null){while(w[k]-f>Math.PI)w[k]-=6.2832;while(w[k]-f<-Math.PI)w[k]+=6.2832;summe+=w[k];m++;}
   for(let k=0;k<3;k++)setze(t+k,(w[k]??summe/m)*R*.6,Math.hypot(p.getX(t+k),p.getZ(t+k)));
  }
 }else{
  geo.computeBoundingBox();const b=geo.boundingBox,mass=[(b.max.x-b.min.x)*s[0],(b.max.y-b.min.y)*s[1],(b.max.z-b.min.z)*s[2]],a=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3();
  for(let t=0;t<zahl;t+=3){
   a.fromBufferAttribute(p,t);c.fromBufferAttribute(p,t+1).sub(a);d.fromBufferAttribute(p,t+2).sub(a);c.cross(d);const e=[Math.abs(c.x),Math.abs(c.y),Math.abs(c.z)],o=e.indexOf(Math.max(...e)),achsen=[0,1,2].filter(x=>x!==o).sort((x,y)=>mass[y]-mass[x]);
   for(let i=t;i<t+3;i++)setze(i,p.getComponent(i,achsen[0])*s[achsen[0]],p.getComponent(i,achsen[1])*s[achsen[1]]);
  }
 }
 return new THREE.BufferAttribute(aus,3);
}
// Gibt einer einzelnen Form dieselben Eigenschaften wie einem gebauten Teil.
export function ueberziehe(geo,farbe,stoff){
 const n=geo.attributes.position.count,c=new THREE.Color(farbe),f=new Float32Array(n*3),st=new Float32Array(n*2),[r,m]=STOFFE[stoff];for(let i=0;i<n;i++){c.toArray(f,i*3);st[i*2]=r;st[i*2+1]=m;}
 geo.setAttribute('color',new THREE.BufferAttribute(f,3));geo.setAttribute('stoff',new THREE.BufferAttribute(st,2));geo.setAttribute('flaeche',flaechen(geo,stoff,!!geo.userData.einheiten));return geo;
}
