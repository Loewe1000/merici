import {zeichneFluss} from './fluss.js';
// Dieselben geometrischen Strahlen bestimmen Beleuchtung und sichtbaren Lichtkegel.
import {GERAETE, BUEHNE} from './daten.js';
import {kopfpunkt, vektor, lokal, schienen, grenzen} from './geometrie.js';

function schnitt(g, a, dir) {
  if (GERAETE[g.typ].passiv) {
    let nah=Infinity;
    for(const {a:p,b:q} of schienen(g)) {
      const e=[q[0]-p[0],q[1]-p[1]],d=dir[0]*e[1]-dir[1]*e[0];
      if(Math.abs(d)<1e-9)continue;
      const v=[p[0]-a[0],p[1]-a[1]],t=(v[0]*e[1]-v[1]*e[0])/d,u=(v[0]*dir[1]-v[1]*dir[0])/d;
      if(t>0&&u>=0&&u<=1)nah=Math.min(nah,t);
    }
    return nah;
  }
  const basis=g.typ==='lampe'?{...g,drehung:0,spiegel:false}:g;
  const p=lokal(basis,...a),q=lokal(basis,a[0]+dir[0],a[1]+dir[1]),v=[q[0]-p[0],q[1]-p[1]];
  const [w,h]=GERAETE[g.typ].box;
  // Das Solarpanel empfängt Licht; sein Standfuß ist keine Solarzelle.
  const box=g.typ==='solarzelle'?[-41,-44,38,18]:[-w/2,-h/2,w/2,h/2];
  if(g.typ==='lampe'){const b=grenzen(g);box.splice(0,4,b.x0-g.x,b.y0-g.y,b.x1-g.x,b.y1-g.y);}
  let lo=0,hi=Infinity;
  for(let i=0;i<2;i++) {
    if(Math.abs(v[i])<1e-9){if(p[i]<box[i]||p[i]>box[i+2])return Infinity;continue;}
    const x=(box[i]-p[i])/v[i],y=(box[i+2]-p[i])/v[i];
    lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
  }
  return hi>=lo&&hi>0?lo:Infinity;
}

// Sonnenlicht geht nach allen Seiten. Beleuchtet wird die Solarzelle mit der meisten freien Sicht.
function sonnenlicht(sonne,geraete){
  const rays=[],treffer=new Map(),n=144;
  for(let i=0;i<=n;i++){
    const w=i/n*2*Math.PI,dir=[Math.cos(w),Math.sin(w)],a=[sonne.x+dir[0]*44,sonne.y+dir[1]*44];let len=1000,ziel=null;
    for(const g of geraete)if(g!==sonne&&g.typ!=='marke'){const d=schnitt(g,a,dir);if(d<len){len=d;ziel=g;}}
    for(let j=0;j<2;j++)if(Math.abs(dir[j])>1e-9){const d=((dir[j]>0?[BUEHNE.w,BUEHNE.h][j]:0)-a[j])/dir[j];if(d>=0&&d<len){len=d;ziel=null;}}
    rays.push({a,b:[a[0]+dir[0]*len,a[1]+dir[1]*len],ziel});
    if(ziel?.typ==='solarzelle'&&i<n)treffer.set(ziel,(treffer.get(ziel)??0)+1);
  }
  return {rays,ziel:[...treffer].sort((a,b)=>b[1]-a[1])[0]?.[0]??null,achse:null};
}
// Auf diesen Strahlen laufen die Flussmarken.
export function flussStrahlen({rays,ziel,achse}){
  if(achse)return [12,24,36].map(i=>rays[i]);
  const auf=rays.filter(r=>r.ziel===ziel&&ziel);if(!auf.length)return rays.filter((_,i)=>i%24===0).slice(0,6);
  // Das Bündel darf über den Anfang des Kreises laufen.
  const start=rays.findIndex((r,i)=>r.ziel===ziel&&rays.at(i?i-1:-2)?.ziel!==ziel),reihe=[...rays.slice(Math.max(0,start)),...rays.slice(1,Math.max(0,start))].filter(r=>r.ziel===ziel),n=Math.min(3,reihe.length);
  return Array.from({length:n},(_,i)=>reihe[Math.floor((i+.5)*reihe.length/n)]);
}

export function lichtkegel(lampe, geraete) {
  if(lampe.typ==='sonne')return sonnenlicht(lampe,geraete);
  const achse=vektor(lampe,[1,0]),rays=[],treffer=new Map();
  for(let i=0;i<=48;i++) {
    const f=i/24-1,a=kopfpunkt(lampe,[27,-30+20*f]),dir=vektor(lampe,[1,.11*f]);
    let len=1100,ziel=null;
    for(const g of geraete)if(g!==lampe&&g.typ!=='marke') {
      const d=schnitt(g,a,dir);if(d<len){len=d;ziel=g;}
    }
    // Der Strahl endet spätestens an der Bühnenkante.
    for(let j=0;j<2;j++)if(Math.abs(dir[j])>1e-9){const d=((dir[j]>0?[BUEHNE.w,BUEHNE.h][j]:0)-a[j])/dir[j];if(d>=0&&d<len){len=d;ziel=null;}}
    const b=[a[0]+dir[0]*len,a[1]+dir[1]*len];rays.push({a,b,ziel});
    if(ziel){const t=treffer.get(ziel)??{g:ziel,anzahl:0,distanz:len};t.anzahl++;t.distanz=Math.min(t.distanz,len);treffer.set(ziel,t);}
  }
  const beleuchtet=[...treffer.values()].sort((a,b)=>b.anzahl-a.anzahl||a.distanz-b.distanz);
  // Ein beleuchtetes Panel genügt, auch wenn nur ein Teil des Kegels darauf fällt.
  const ziel=(beleuchtet.find(t=>t.g.typ==='solarzelle')??beleuchtet[0])?.g??null;
  return {rays,ziel,achse};
}

export function zeichneLichtkegel(ctx,kegel,wk=true,t=0,energie=1) {
  const {rays,achse}=kegel,a=rays[24].a;
  ctx.save();
  const m=[(rays[0].a[0]+rays[72]?.a[0])/2,(rays[0].a[1]+rays[72]?.a[1])/2],gradient=achse?ctx.createLinearGradient(...a,a[0]+achse[0]*1100,a[1]+achse[1]*1100):ctx.createRadialGradient(...m,44,...m,1000);
  gradient.addColorStop(0,wk?'rgba(246,191,65,.24)':'rgba(255,209,109,.27)');
  gradient.addColorStop(1,'rgba(246,191,65,.025)');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(...rays[0].a);
  for(const r of rays)ctx.lineTo(...r.b);
  ctx.lineTo(...rays.at(-1).a);ctx.closePath();ctx.fill();ctx.restore();
  for(const r of flussStrahlen(kegel))zeichneFluss(ctx,[r.a,r.b],t,2,energie);
}
