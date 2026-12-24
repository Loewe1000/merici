import {zeichneFederMechanik} from './federzeichnung.js';
import {LAMPEN_GELENK,kopfgelenk} from './geometrie.js';
import {glockenAusklang} from './glocke.js';
// Werkstatt: echte, gemeinsam definierte SVG-Grafiken. Keine fotografischen Bitmaps.
import { GERAETE, BUEHNE } from './daten.js';
import { C, COMIC_LAYERS, SYMBOLS, symbolSVG } from './comic-art.js';
import { zeichneGeraet as ersatz } from './zeichnen.js';
const TAU=Math.PI*2, bilder={};
let geladen=false;
export function ladeSprites() {
  return Promise.all(Object.keys(SYMBOLS).map(id=>new Promise(resolve=>{
    const im=new Image(); im.onload=()=>{bilder[id]=im;resolve();}; im.onerror=()=>{console.warn('SVG fehlt:',id);resolve();};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(symbolSVG(id));
  }))).then(()=>{geladen=Object.keys(SYMBOLS).every(id=>!!bilder[id]);});
}
export const bereit=()=>geladen;
export function zeichneWand(ctx,t=0,sicht={x0:0,y0:0,x1:BUEHNE.w,y1:BUEHNE.h}) {
  const {x0,y0,x1,y1}=sicht;
  ctx.fillStyle='#f0eee4';ctx.fillRect(x0,y0,x1-x0,y1-y0);
  ctx.fillStyle='#d5d8cc';ctx.beginPath();
  for(let y=30+Math.ceil((y0-30)/40)*40;y<y1;y+=40)for(let x=20+Math.ceil((x0-20)/40)*40;x<x1;x+=40){ctx.moveTo(x+1.5,y);ctx.arc(x,y,1.5,0,TAU);}
  ctx.fill();
}
function bild(ctx,id) {
  const b=SYMBOLS[id].bounds;ctx.drawImage(bilder[id],...b);
}
function schall(ctx,g,t) {
  if(!g.aktiv || !['glocke','lautsprecher'].includes(g.typ))return;
  const y=g.typ==='glocke'?-45:18;
  ctx.strokeStyle='#ad638d';ctx.lineWidth=3;
  for(let i=0;i<3;i++){
    const p=(((t-(g.seit??0))/.8+i/3)%1+1)%1;
    ctx.globalAlpha=.7*(1-p)*(g.typ==='glocke'?glockenAusklang(g,t):1);ctx.beginPath();ctx.arc(0,y,45+p*55,-.7,.7);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
export function zeichneGeraet(ctx,g,t) {
  const layers=COMIC_LAYERS[g.typ];
  if(!layers || layers.some(e=>!bilder[e.id]))return ersatz(ctx,g,t);
  ctx.save();
  const wackel=g.wackel&&t<g.wackel?Math.sin(t*45)*(g.wackel-t)*4:0;
  ctx.translate(g.x+wackel,g.y);
  for(const e of layers){
    if(e.flamme&&!g.aktiv)continue;
    ctx.save();
    if(['lampe','ventilator'].includes(g.typ)){if(e.kopf){const [px,py]=kopfgelenk(g);ctx.translate(g.spiegel?-px:px,py);ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);ctx.translate(-px,-py);}else ctx.scale(g.spiegel?-1:1,1);}
    if(e.hub)ctx.translate(0,-(g.hub??0)*90);
    if(e.rot){const [px,py]=e.pivot??[e.x,e.y];ctx.translate(px,py);ctx.rotate(g[e.rot]??0);ctx.translate(-px,-py);}
    ctx.translate(e.x,e.y);
    const s=e.scale??1;ctx.scale(s,s);
    if(e.vibriert&&g.aktiv){const a=1+.04*Math.sin(t*28);ctx.scale(a,a);}
    if(e.flamme){ctx.scale(1+.06*Math.sin(t*17),1+.08*Math.sin(t*21));}
    if(e.feder){
      zeichneFederMechanik(ctx,g,{draht:C.ink,seil:'#9a7550',schieber:C.yellow});
    }else bild(ctx,e.id);
    ctx.restore();
  }
  schall(ctx,g,t);
  if(g.aktiv&&g.typ==='heizspirale'){
    ctx.strokeStyle=C.yellow;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-22,33);ctx.lineTo(22,33);ctx.stroke();
  }
  if(g.fest){
    const [w,h]=GERAETE[g.typ].box;ctx.translate(w/2-3,-h/2+5);
    ctx.strokeStyle=C.dark;ctx.fillStyle='#f0eee4';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(-5,0,10,8,1);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,3,Math.PI,0);ctx.stroke();
  }
  ctx.restore();
}
export function zeichneGeist(ctx,typ,x,y,t){
  ctx.save();ctx.globalAlpha=.35;zeichneGeraet(ctx,{typ,x,y,aktiv:false,winkel:0,spann:0,schwung:0},t);ctx.restore();
}
