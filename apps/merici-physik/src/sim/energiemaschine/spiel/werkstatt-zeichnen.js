import {zeichneWasserweg,zeichneUeberlauf} from './wasserzeichnung.js';
import {zeichneStossfeder} from './stossfeder-zeichnen.js';
import {FLUSS_FARBE} from './fluss.js';
import {waermeAbgaben,wellenBei} from './waerme.js';
import * as Sp from './sprites.js';
import * as Zn from './zeichnen.js';
import {GERAETE} from './daten.js';
import {schienen,liftMurmel,liftGabeln} from './geometrie.js';
export function wasserwege(ctx,S,t,wk){
 for(const v of S.verbindungen)if(v.nach&&v.pfad&&['oben','wasser'].includes(v.art))zeichneWasserweg(ctx,v,v.von.flussZeit??t,wk,S.modus==='bau',(v.von.leistung??1)*(S.umgebung?v.von.energieWeiter??1:1));
}
export function teil(ctx,g,t,wk=true){
 if(g.typ==='kugel'){if(!g.entladen)Zn.zeichneKugel(ctx,g);return;}
 if(g.typ==='murmelstart'&&g.entladen){ctx.save();ctx.strokeStyle=wk?'#293a40':'#72dacf';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(g.x-27,g.y-24);ctx.lineTo(g.x-27,g.y-6);ctx.lineTo(g.x+27,g.y-6);ctx.lineTo(g.x+27,g.y-24);ctx.stroke();ctx.restore();return;}
 if(['rampe','kurve','bremse'].includes(g.typ)){
  ctx.save();const ss=schienen(g);ctx.lineWidth=12;ctx.strokeStyle=wk?(g.typ==='bremse'?'#cf795f':'#f1ca58'):'#72dacf';ctx.lineCap='round';ctx.beginPath();for(const s of ss){ctx.moveTo(...s.a);ctx.lineTo(...s.b);}ctx.stroke();
  if(g.typ==='bremse'){
   // Schräg geriffelte Reibfläche; der Abstand bleibt entlang der Bahn konstant.
   ctx.lineCap='round';let weg=0,naechste=5;
   for(const {a,b} of ss){const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;const tx=(b[0]-a[0])/len,ty=(b[1]-a[1])/len;
    for(;naechste<weg+len;naechste+=9){const d=naechste-weg,x=a[0]+tx*d,y=a[1]+ty*d;
     for(const [versatz,farbe,breite]of [[1.5,'#f4b096',1.4],[0,'#654a40',2]]){ctx.strokeStyle=farbe;ctx.lineWidth=breite;ctx.beginPath();ctx.moveTo(x+tx*(versatz-1.5)-ty*4,y+ty*(versatz-1.5)+tx*4);ctx.lineTo(x+tx*(versatz+1.5)+ty*4,y+ty*(versatz+1.5)-tx*4);ctx.stroke();}
    }weg+=len;
   }
  }else {ctx.lineWidth=2;ctx.strokeStyle=wk?'#293a40':'#e7eff7';ctx.stroke();}
  ctx.restore();return;
 }
 ctx.save();ctx.translate(g.x,g.y);if(!['lampe','ventilator','windrad'].includes(g.typ)){ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);}
 if(g.typ==='stossfeder')zeichneStossfeder(ctx,g);else Sp.zeichneGeraet(ctx,{...g,x:0,y:0,fest:false},t);
 if(g.typ==='batterie'){
  const stand=Math.max(0,Math.min(1,g.akkuladung??1));
  ctx.fillStyle='#fff5d9';ctx.fillRect(-23,-2,46,33);
  ctx.fillStyle=stand<.2?'#d5684c':'#4da9a1';ctx.fillRect(-20,23,40*stand,5);
  ctx.fillStyle='#293a40';ctx.font='700 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`${Math.round(stand*100)} %`,0,10);
  if(g.akkuLaden){ctx.strokeStyle='#fff5d9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,42);ctx.lineTo(0,33);ctx.lineTo(-4,37);ctx.moveTo(0,33);ctx.lineTo(4,37);ctx.stroke();}
 }
 if(g.typ==='windrad'&&g.windBetrieb==='wind'){ctx.save();ctx.translate(0,-12);ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);ctx.strokeStyle='#236759';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(47,0);ctx.lineTo(64,0);ctx.moveTo(58,-5);ctx.lineTo(64,0);ctx.lineTo(58,5);ctx.stroke();ctx.restore();}
 if(g.typ==='ventilator'){ctx.save();ctx.translate(0,-22);ctx.rotate(g.drehung||0);ctx.scale(g.spiegel?-1:1,1);ctx.strokeStyle=wk?'#236759':'#72dacf';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(29,0);ctx.lineTo(43,0);ctx.moveTo(37,-5);ctx.lineTo(43,0);ctx.lineTo(37,5);ctx.stroke();ctx.restore();}
 // Dieselbe Position wie beim Abschuss: keine zweite Murmel nach dem Auslösen.
 if(g.typ==='feder'&&!g.entladen&&!g.einzelMurmel){const [x,y]=GERAETE.feder.aus;Zn.zeichneKugel(ctx,{x,y});}
 if(g.typ==='lift'){
  ctx.strokeStyle=wk?'#293a40':'#72dacf';ctx.fillStyle=wk?'#fff5d9':'#16263c';ctx.lineWidth=3;
  // Zwei sichtbare Bandseiten: rechts aufwärts, links zurück nach unten.
  const weg=g.foerderweg??0;
  ctx.strokeStyle='#607c7b';ctx.lineWidth=7;ctx.beginPath();ctx.roundRect(-31,-132,25,256,12);ctx.stroke();
  ctx.lineWidth=3;ctx.strokeStyle='#293a40';
  for(const cy of [-119.5,111.5]){
   ctx.save();ctx.translate(-18.5,cy);ctx.rotate(-weg/12.5);
   ctx.beginPath();ctx.arc(0,0,12.5,0,Math.PI*2);ctx.fillStyle='#4da9a1';ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.moveTo(0,-10);ctx.lineTo(0,10);ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fillStyle='#f1ca58';ctx.fill();ctx.stroke();ctx.restore();
  }
  // Identische offene Schaufeln folgen dem gesamten Band, auch den Halbkreisen.
  ctx.fillStyle='#a8b9b6';ctx.lineJoin='round';
  // Feste Ablage: Hier wartet die Murmel, bis eine Gabel sie erreicht.
  ctx.beginPath();ctx.moveTo(-5,130);ctx.lineTo(-5,142);ctx.lineTo(48,142);ctx.lineTo(48,130);ctx.stroke();
  for(const {x,y,w} of liftGabeln(g)){
   ctx.save();ctx.translate(x,y);ctx.rotate(w);ctx.beginPath();
   ctx.moveTo(0,0);ctx.lineTo(38,0);ctx.quadraticCurveTo(44,0,44,-7);ctx.lineTo(44,-10);
   ctx.lineTo(40,-10);ctx.lineTo(40,-6);ctx.lineTo(0,-6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  if(!g.entladen&&(!g.einzelMurmel||g.murmelGeladen))Zn.zeichneKugel(ctx,liftMurmel(g));
 }
 if(g.typ==='wasser'){
  const menge=g.wassermenge??1;
  ctx.fillStyle=wk?'#fff5d9':'#16263c';ctx.fillRect(-27,-8,54,40);
  ctx.fillStyle='#82bcda';ctx.fillRect(-27,31-36*menge,54,36*menge);
  if(g.verdampft&&menge>0){ctx.save();ctx.strokeStyle=wk?'#9aaeb0':'#b7d9e2';ctx.lineWidth=2;for(let i=0;i<4;i++){const u=(t*.5+i/4)%1;ctx.globalAlpha=(1-u)*.65;const x=-18+i*12+Math.sin(t*2+i)*4,y=-38-u*45;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-8,y-8,x,y-16);ctx.stroke();}ctx.restore();}
  ctx.fillStyle=wk?'#fffefa':'#111f32';ctx.strokeStyle=wk?'#293a40':'#72dacf';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.roundRect(-36,-9,72,31,5);ctx.fill();ctx.stroke();
  ctx.fillStyle=wk?'#182d2a':'#ffffff';ctx.font='700 20px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(menge<=0?'Leer':`${Math.round(g.temperatur??20)} °C`,0,7);
 }
 if(g.typ==='hochbehaelter'){ctx.fillStyle='#82bcda';ctx.fillRect(-38,30-(g.fuellung||0)*66,76,(g.fuellung||0)*66);zeichneUeberlauf(ctx,{...g,x:0,y:0});}
 ctx.restore();
}
export function umfeld(ctx,S){
 const z=S.level.bergauf;if(!z)return;const q=S.geraete.find(g=>g.id==='quelle'),ziel=S.geraete.find(g=>g.id==='ziel'),erreicht=S.engine?.bergauf?.unten;
 ctx.save();ctx.strokeStyle='#8c9bff';ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(250,q.y-18);ctx.lineTo(1320,q.y-18);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='#5c69a3';ctx.font='16px system-ui';ctx.fillText('Starthöhe',1150,q.y-28);
 ctx.fillStyle=erreicht?'rgba(68,145,119,.09)':'rgba(203,156,66,.10)';ctx.strokeStyle=erreicht?'#448c76':'#a47a32';ctx.lineWidth=2;ctx.setLineDash([6,6]);
 ctx.beginPath();ctx.roundRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0,14);ctx.fill();ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=erreicht?'#327561':'#8a672c';ctx.font='bold 17px system-ui';ctx.fillText(erreicht?'✓ Mulde durchfahren':'1 · Durch die Mulde',z.x0+18,z.y1+23);
 ctx.fillStyle='#327561';ctx.fillText('2 · Wieder bergauf',ziel.x-75,ziel.y-58);ctx.restore();
}

// Wärme verteilt sich im Raum. Die Animation nutzt denselben pausierbaren
// Takt wie die Leitungen; das Einblenden verändert keine Wirkungsgrade.
export function umgebungsEnergie(ctx,S,t,wk){
 for(const {x,y,rx,ry,staerke}of waermeAbgaben(S,t)){
  ctx.save();ctx.translate(x,y);
  const r=Math.max(rx,ry)+75,glanz=ctx.createRadialGradient(0,0,Math.min(rx,ry)*.5,0,0,r);
  glanz.addColorStop(0,`rgba(227,159,68,${.12+.15*staerke})`);glanz.addColorStop(1,'rgba(227,159,68,0)');
  ctx.fillStyle=glanz;ctx.fillRect(-r,-r,2*r,2*r);
  // Versetzte kleine Wellen breiten sich in alle Richtungen aus und lösen sich auf.
  ctx.strokeStyle=FLUSS_FARBE;ctx.lineCap='round';
  for(const {x:px,y:py,winkel:w,alpha}of wellenBei(rx,ry,t,staerke)){
   ctx.globalAlpha=alpha;ctx.lineWidth=1.5+staerke;
   ctx.beginPath();ctx.moveTo(px-4*Math.sin(w),py+4*Math.cos(w));
   ctx.quadraticCurveTo(px+4*Math.cos(w),py+4*Math.sin(w),px+4*Math.sin(w),py-4*Math.cos(w));ctx.stroke();
  }
  ctx.restore();
 }
}
