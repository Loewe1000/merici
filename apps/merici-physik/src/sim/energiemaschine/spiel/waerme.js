import {GERAETE} from './daten.js';
import {grenzen} from './geometrie.js';
// Welche Geräte gerade sichtbar Energie an die Umgebung abgeben und wie stark.
// Gemeinsame Grundlage der flachen und der räumlichen Darstellung.
export function waermeAbgaben(S,t){
 if(!S.umgebung||S.modus==='bau')return [];
 const ball=S.engine?.ball,out=[];
 for(const g of S.geraete){
  if(!GERAETE[g.typ].warm)continue;
  const b=grenzen(g),kontakt=g.typ==='bremse'&&ball?.phase==='frei'&&ball.x>b.x0-12&&ball.x<b.x1+12&&ball.y>b.y0-20&&ball.y<b.y1+20;
  const trocken=g.typ==='feder'&&g.entladen&&ball?.gefangenIn!==g.id;
  if(!g.aktiv&&!kontakt)continue;
  if(g.typ==='fang'&&t-(g.umgebungStart??0)>1.5)continue;
  const verlust=g.energieUmgebung??0;
  if(verlust<=0&&!kontakt&&!trocken&&g.typ!=='fang')continue;
  const staerke=Math.sqrt(Math.max(verlust,kontakt||trocken||g.typ==='fang'?.15:0));
  out.push({g,x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2,rx:(b.x1-b.x0)/2+12,ry:(b.y1-b.y0)/2+12,staerke});
 }
 return out;
}
// Nach außen wandernde, verblassende Wellen rund um ein Gerät.
export function wellenBei(rx,ry,t,staerke){
 return Array.from({length:14},(_,i)=>{const u=(t*.35+i*.61803398875)%1,winkel=i*2.39996323,aus=10+u*65;
  return {winkel,x:Math.cos(winkel)*(rx+aus),y:Math.sin(winkel)*(ry+aus)-u*14,alpha:Math.sin(Math.PI*u)*(1-u)*(.4+.6*staerke)};});
}
