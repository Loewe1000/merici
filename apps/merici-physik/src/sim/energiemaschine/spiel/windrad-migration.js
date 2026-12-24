import {BUEHNE} from './daten.js';
import {grenzen} from './geometrie.js';

// Der alte Ventilator enthielt einen unsichtbaren Elektromotor. Alte Aufbauten
// behalten ihre IDs und bekommen diesen Motor als eigenes Bauteil dazu.
export function migriereVentilatoren(bau){
 const neu=structuredClone(bau),ids=new Set(neu.geraete.map(g=>g.id)),motoren=new Map();
 for(const g of neu.geraete.filter(g=>g.typ==='ventilator')){
  let id=g.id+'-motor';while(ids.has(id))id+='-neu';ids.add(id);motoren.set(g.id,id);
  g.typ='windrad';g.y-=10;g.fest=false;
  const motor={id,typ:'motor',x:g.x-170,y:g.y+100};
  const frei=(x,y)=>{const b=grenzen({...motor,x,y});return b.x0>=0&&b.y0>=0&&b.x1<=BUEHNE.w&&b.y1<=BUEHNE.h&&!neu.geraete.some(q=>{const a=grenzen(q);return b.x0<a.x1+12&&b.x1>a.x0-12&&b.y0<a.y1+12&&b.y1>a.y0-12;});};
  for(const [dx,dy]of [[-170,100],[-170,-100],[170,100],[170,-100],[0,180],[0,-180]])if(frei(g.x+dx,g.y+dy)){motor.x=g.x+dx;motor.y=g.y+dy;break;}
  neu.geraete.push(motor);
 }
 neu.bindungen=(neu.bindungen??[]).map(([a,b])=>[a==='ventilator'&&!ids.has(a)?[...motoren.keys()][0]??a:a,motoren.get(b)??(b==='ventilator'?[...motoren.values()][0]:b)??b]);
 for(const [rad,motor]of motoren)neu.bindungen.push([motor,rad]);
 neu.kiste=(neu.kiste??[]).flatMap(t=>t==='ventilator'?['motor','windrad']:[t]);
 return neu;
}
