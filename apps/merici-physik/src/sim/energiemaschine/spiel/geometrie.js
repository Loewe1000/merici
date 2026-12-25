import { GERAETE } from './daten.js';
export const FEDER_HALTERUNG={links:54,rechts:86,y:3,sitz:[70,-9]};
export function vektor(g,p) {const a=g.drehung||0,c=Math.cos(a),s=Math.sin(a),x=p[0]*(g.spiegel?-1:1);return [x*c-p[1]*s,x*s+p[1]*c];}
export function punkt(g,p){const v=g.typ==='windrad'?p:vektor(g,p);return [g.x+v[0],g.y+v[1]];}
// Sichtbares Rollen über die kurze Auslassklappe, bevor die freie Physik übernimmt.
export const LIFT_GERADE=231,LIFT_BOGEN=Math.PI*12.5,LIFT_UMFANG=2*(LIFT_GERADE+LIFT_BOGEN);
export function liftGabeln(g,weg=g.foerderweg??0){return Array.from({length:8},(_,i)=>{
 const s=((weg+i*LIFT_UMFANG/8)%LIFT_UMFANG+LIFT_UMFANG)%LIFT_UMFANG;let x,y,w;
 if(s<LIFT_GERADE){x=-6;y=111.5-s;w=0;}
 else if(s<LIFT_GERADE+LIFT_BOGEN){w=-(s-LIFT_GERADE)/12.5;x=-18.5+12.5*Math.cos(w);y=-119.5+12.5*Math.sin(w);}
 else if(s<2*LIFT_GERADE+LIFT_BOGEN){x=-31;y=-119.5+s-LIFT_GERADE-LIFT_BOGEN;w=-Math.PI;}
 else {w=-Math.PI-(s-2*LIFT_GERADE-LIFT_BOGEN)/12.5;x=-18.5+12.5*Math.cos(w);y=111.5+12.5*Math.sin(w);}
 return {i,s,x,y,w};
});}
export function liftMurmel(g){
 const u=g.auslauf||0,platz=g.gabelSitz??23;
 if(g.liftAusrollen||u>0){const x=-6+platz;return {x:x+(38-x)*u,y:-138+8*u,winkel:Math.hypot(38-x,8)*u/12};}
 const f=liftGabeln(g)[g.gabelIndex??0],c=Math.cos(f.w),s=Math.sin(f.w);
 return {x:f.x+platz*c+18.5*s,y:f.y+platz*s-18.5*c,winkel:f.w};
}
// Der Lampenkopf schwenkt am Gelenk; Ständer und elektrische Anschlüsse bleiben fest.
export const LAMPEN_GELENK=[0,-30];
export const kopfgelenk=g=>g.typ==='ventilator'?[0,-22]:LAMPEN_GELENK;
export function kopfpunkt(g,p){const [x,y]=kopfgelenk(g),v=vektor(g,[p[0]-x,p[1]-y]);return [g.x+(x*(g.spiegel?-1:1)+v[0]),g.y+(y+v[1])];}
export function port(g,art,weg){
 if(g.typ==='windrad'){
  const mitte=[g.x,g.y-12];
  if(art==='ein'&&weg==='riemen'||art==='aus'&&!(weg==='wind'||!weg&&g.windBetrieb==='wind'))return mitte;
  if(art==='ein'&&weg==='aufwind')return [mitte[0],mitte[1]+40];
  const dir=art==='ein'&&weg==='wind'&&g.windEinRichtung?g.windEinRichtung:vektor(g,[1,0]),abstand=art==='aus'?50:-46;
  return [mitte[0]+dir[0]*abstand,mitte[1]+dir[1]*abstand];
 }
 const p=GERAETE[g.typ][art];if(!p)return null;if(['lampe','ventilator'].includes(g.typ))return art==='aus'?kopfpunkt(g,p):[g.x+p[0],g.y+p[1]];return punkt(g,p);
}
export function grenzen(g){if(g.typ==='glocke')return {x0:g.x-38,x1:g.x+38,y0:g.y-116,y1:g.y-10};if(GERAETE[g.typ].passiv){const ps=schienen(g).flatMap(s=>[s.a,s.b]);return {x0:Math.min(...ps.map(p=>p[0]))-6,x1:Math.max(...ps.map(p=>p[0]))+6,y0:Math.min(...ps.map(p=>p[1]))-6,y1:Math.max(...ps.map(p=>p[1]))+6};}if(g.typ==='ventilator')return {x0:g.x-46,x1:g.x+46,y0:g.y-68,y1:g.y+64};if(g.typ==='lampe'){const ps=[[-27,-53],[29,-53],[29,-7],[-27,-7]].map(p=>kopfpunkt(g,p));ps.push([g.x-26,g.y-34],[g.x+26,g.y+56]);return {x0:Math.min(...ps.map(p=>p[0])),x1:Math.max(...ps.map(p=>p[0])),y0:Math.min(...ps.map(p=>p[1])),y1:Math.max(...ps.map(p=>p[1]))};}const [dw,h]=GERAETE[g.typ].box,w=GERAETE[g.typ].passiv?(g.laenge||260):dw,ps=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(p=>punkt(g,p));return {x0:Math.min(...ps.map(p=>p[0])),x1:Math.max(...ps.map(p=>p[0])),y0:Math.min(...ps.map(p=>p[1])),y1:Math.max(...ps.map(p=>p[1]))};}
export function kurvenKontrolle(g){return g.kontrollpunkt??[0,g.typ==='kurve'?110:0];}
export function schienen(g){
 const len=g.laenge||260,[cx,cy]=kurvenKontrolle(g);
 const n=(!g.kontrollpunkt||cx===0&&cy===110)?24:Math.max(24,Math.ceil((Math.hypot(cx+len/2,cy)+Math.hypot(cx-len/2,cy))/12));
 const ps=(g.typ==='kurve'||g.typ==='rampe'&&g.kontrollpunkt)?Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;if(!g.kontrollpunkt){const x=-len/2+i*len/n;return [x,55*(1-(2*x/len)**2)];}return [-u*u*len/2+2*u*t*cx+t*t*len/2,2*u*t*cy];}):[[-len/2,0],[len/2,0]];
 return ps.slice(1).map((p,i)=>({a:punkt(g,ps[i]),b:punkt(g,p),rau:g.typ==='bremse',id:g.id}));
}
export function schieneGetroffen(g,x,y){return schienen(g).some(s=>{
 const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],den=dx*dx+dy*dy;
 const t=den?Math.max(0,Math.min(1,((x-s.a[0])*dx+(y-s.a[1])*dy)/den)):0;
 return Math.hypot(x-s.a[0]-t*dx,y-s.a[1]-t*dy)<22;
});}
export function lokal(g,x,y){if(g.typ==='windrad')return [x-g.x,y-g.y];const a=-(g.drehung||0),dx=x-g.x,dy=y-g.y;return [(dx*Math.cos(a)-dy*Math.sin(a))*(g.spiegel?-1:1),dx*Math.sin(a)+dy*Math.cos(a)];}
