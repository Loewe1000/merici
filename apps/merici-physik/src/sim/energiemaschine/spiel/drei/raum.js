// Werkstattraum: Rückwand mit Lochraster, Holzrahmen, Putz dahinter und das Licht.
import * as THREE from 'three';
import {BUEHNE} from '../daten.js';
import {Bau,F,WAND_Z} from './bau.js';
import {wandMaterial} from './oberflaechen.js';

export function baueRaum(wurzel,stoff,uniforms){
 const ebene=(b,h,mat,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(b,h),mat);m.position.set(BUEHNE.w/2,BUEHNE.h/2,z);m.receiveShadow=true;wurzel.add(m);return m;};
 ebene(BUEHNE.w,BUEHNE.h,wandMaterial(uniforms),WAND_Z);
 ebene(BUEHNE.w*6,BUEHNE.h*8,new THREE.MeshStandardMaterial({color:'#b9c4bd',roughness:1}),WAND_Z-60);
 const {w,h}=BUEHNE,b=new Bau(),d=34;
 b.kasten(-d,-d,w+2*d,d,WAND_Z-40,WAND_Z+22,F.holz,5,'holz').kasten(-d,h,w+2*d,d,WAND_Z-40,WAND_Z+22,F.holz,5,'holz').kasten(-d,0,d,h,WAND_Z-40,WAND_Z+22,F.holz,5,'holz').kasten(w,0,d,h,WAND_Z-40,WAND_Z+22,F.holz,5,'holz');
 for(const x of [-d/2,w+d/2])for(const y of [-d/2,h+d/2])b.scheibe(x,y,6,WAND_Z+20,WAND_Z+24,F.messing,'metall');
 wurzel.add(b.netz(stoff));
}
// Umgebung für die Spiegelungen: eine Werkstatt mit Sprossenfenster links oben, zwei Leuchten und dunklem Boden.
function umgebung(){
 const sz=new THREE.Scene(),kasten=(b,h,t,x,y,z,farbe,hell=1,seite=THREE.FrontSide)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(b,h,t),new THREE.MeshBasicMaterial({color:new THREE.Color(farbe).multiplyScalar(hell),side:seite}));m.position.set(x,y,z);sz.add(m);};
 kasten(24,14,24,0,0,0,'#8d8577',.42,THREE.BackSide);kasten(24,.2,24,0,-6.8,0,'#5a4330',.35);kasten(24,.2,24,0,6.8,0,'#d9d5cb',.5);
 kasten(23,2.4,.3,0,-4.6,11.6,'#4a3524',.4);
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)kasten(2.1,2.5,.1,-8.6+i*2.35,.9+j*2.8,11,'#e9f2ff',13);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)kasten(.1,2.5,2.4,-11.6,.6+j*2.8,1+i*2.7,'#e4efff',9);
 kasten(6.5,.15,.8,3,5.9,5,'#fff1d6',22);kasten(6.5,.15,.8,-3,5.9,0,'#fff1d6',14);kasten(.2,4,3,11.6,1,5,'#ffdcae',2.2);
 // Helle Decke und Wand vor der Werkbank: Darin spiegeln sich gebürstete Flächen, die nach vorn zeigen.
 kasten(15,5,.1,3,2.8,11.7,'#cfc8ba',1.5);kasten(9,2.2,.1,5,-1.6,11.7,'#8c7f6c',.9);
 return sz;
}
export function baueLicht(szene,renderer){
 const pmrem=new THREE.PMREMGenerator(renderer),raum=umgebung();szene.environment=pmrem.fromScene(raum,.012,.1,60).texture;szene.environmentIntensity=.62;raum.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});pmrem.dispose();
 const sonne=new THREE.DirectionalLight('#ffe6c4',3.3);sonne.castShadow=true;sonne.shadow.bias=-.0006;sonne.shadow.normalBias=.8;sonne.shadow.radius=3.2;szene.add(sonne,sonne.target);
 return sonne;
}
