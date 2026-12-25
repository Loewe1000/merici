// Geräte behalten ihre Energie- und Wegtypen. Flexible Leitungen wählen ihre Seite
// nach dem freien Weg; Strahlen, Luftströme und mechanische Achsen bleiben gerichtet.
import { GERAETE, BUEHNE } from './daten.js';
import {punkt,grenzen,vektor,port} from './geometrie.js';
const flaechen = {
  batterie: [-30,-43,30,45],
  generator: [-41,-29,45,28], motor: [-40,-26,41,26],
  lampe: [-24,43,24,53], solarzelle: [-41,-44,38,18],
  ventilator: [-25,55,25,62], lautsprecher: [-35,-52,37,52],
};
export const flexibel = (g, art) => GERAETE[g.typ][art === 'ein' ? 'eingang' : 'weg']==='kabel';
export function anschlusspunkte(g, art) {
  const d=GERAETE[g.typ], p=d[art]; if(!p)return [];
  if(!flexibel(g,art))return [{p:port(g,art), n:[0,0]}];
  // Bei Geräten auf einem Ständer liegt der obere Anschluss am Kopf,
  // damit die Leitung nicht vom Fuß quer durch den eigenen Körper führt.
  if(g.typ==='lampe')return [[[-24,50],[-1,0]],[[24,50],[1,0]],[[0,47],[0,-1]],[[0,54],[0,1]]].map(([p,n])=>({p:[g.x+p[0],g.y+p[1]],n}));
  if(g.typ==='ventilator')return [[[-42,-22],[-1,0]],[[42,-22],[1,0]],[[0,-64],[0,-1]],[[0,62],[0,1]]].map(([p,n])=>({p:[g.x+p[0],g.y+p[1]],n}));
  const [w,h]=d.box;
  const [l,o,r,u]=flaechen[g.typ]??[-w/2,-h/2,w/2,h/2];
  const cx=(l+r)/2, cy=(o+u)/2;
  return [[[l,cy],[-1,0]],[[r,cy],[1,0]],[[cx,o],[0,-1]],[[cx,u],[0,1]]].map(([p,n])=>({p:punkt(g,p),n:richtung(g,n)}));
}
function richtung(g,n){const v=vektor(g,n);return Math.abs(v[0])>Math.abs(v[1])?[Math.sign(v[0]),0]:[0,Math.sign(v[1])];}
const rect=g=>{const b=grenzen(g);return {g,l:b.x0-12,r:b.x1+12,o:b.y0-12,u:b.y1+12};};
const trifft = (a,b,r) => Math.max(a[0],b[0])>r.l+.01 && Math.min(a[0],b[0])<r.r-.01 && Math.max(a[1],b[1])>r.o+.01 && Math.min(a[1],b[1])<r.u-.01;
const innerhalb = p => p[0]>=8 && p[0]<=BUEHNE.w-8 && p[1]>=8 && p[1]<=BUEHNE.h-8;
const laenge = p => p.slice(1).reduce((s,b,i)=>s+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]),0);
function vereinfachen(p) {
  const out=[];
  for(const q of p) {
    if(out.length && q[0]===out.at(-1)[0] && q[1]===out.at(-1)[1])continue;
    while(out.length>1) {
      const a=out.at(-2),b=out.at(-1);
      if((a[0]===b[0] && b[0]===q[0] && (b[1]-a[1])*(q[1]-b[1])>=0) || (a[1]===b[1] && b[1]===q[1] && (b[0]-a[0])*(q[0]-b[0])>=0))out.pop();else break;
    }
    out.push(q);
  }
  return out;
}
export function leitungsRoute(q,z,geraete,ports={}) {
  const hindernisse=geraete.map(rect), rq=hindernisse.find(r=>r.g===q), rz=hindernisse.find(r=>r.g===z);
  const ausgang=(s,r)=>s.n[0] ? [s.n[0]<0?r.l:r.r,s.p[1]] : [s.p[0],s.n[1]<0?r.o:r.u];
  let best=null;
  for(const a of ports.aus??anschlusspunkte(q,'aus')) for(const b of ports.ein??anschlusspunkte(z,'ein')) {
    const aussen=ausgang(a,rq), innen=ausgang(b,rz);
    const untergrenze=laenge([a.p,aussen,innen,b.p]);
    if(best && untergrenze>=best.kosten)continue;
    if(hindernisse.some(r=>r.g!==q && trifft(a.p,aussen,r)) || hindernisse.some(r=>r.g!==z && trifft(innen,b.p,r)))continue;
    const xs=[(aussen[0]+innen[0])/2,...hindernisse.flatMap(r=>[r.l,r.r])];
    const ys=[(aussen[1]+innen[1])/2,...hindernisse.flatMap(r=>[r.o,r.u])];
    const wege=[
      [aussen,[innen[0],aussen[1]],innen], [aussen,[aussen[0],innen[1]],innen],
      ...xs.map(x=>[aussen,[x,aussen[1]],[x,innen[1]],innen]),
      ...ys.map(y=>[aussen,[aussen[0],y],[innen[0],y],innen]),
    ];
    for(const weg of wege) {
      const pfad=vereinfachen([a.p,...weg,b.p]);
      const kosten=laenge(pfad)+Math.max(0,pfad.length-2)*8;
      if(best && kosten>=best.kosten)continue;
      if(!pfad.every(innerhalb))continue;
      if(weg.some((p,i)=>i && hindernisse.some(r=>trifft(weg[i-1],p,r))))continue;
      best={pfad,kosten,anschlussAus:a,anschlussEin:b};
    }
  }
  return best;
}
export function wasserRoute(q,z,geraete){
 const aus={p:punkt(q,GERAETE[q.typ].aus),n:richtung(q,q.typ==='pumpe'?[0,-1]:[0,1])};
 const ein={p:punkt(z,GERAETE[z.typ].ein),n:richtung(z,[0,-1])};
 const route=leitungsRoute(q,z,geraete,{aus:[aus],ein:[ein]});if(!route)return null;
 if(z.typ!=='wasserrad')return route;
 // Das Rohr endet vor dem Rad. Das letzte Stück legt das Wasser frei fallend zurück.
 const b=route.pfad.at(-1),a=route.pfad.at(-2),len=Math.hypot(a[0]-b[0],a[1]-b[1]),d=Math.min(32,len);
 const mund=[b[0]+(a[0]-b[0])*d/len,b[1]+(a[1]-b[1])*d/len];
 return {...route,rohrPfad:[...route.pfad.slice(0,-1),mund],strahlPfad:[mund,b]};
}
