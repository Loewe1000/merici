import {zeichneFluss} from './fluss.js';
function laenge(pfad){return pfad.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-pfad[i][0],p[1]-pfad[i][1]),0);}
function teilpfad(pfad,strecke){
 const out=[pfad[0]];
 for(let i=1;i<pfad.length&&strecke>0;i++){
  const a=pfad[i-1],b=pfad[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(l<=strecke){out.push(b);strecke-=l;}else{out.push([a[0]+(b[0]-a[0])*strecke/l,a[1]+(b[1]-a[1])*strecke/l]);break;}
 }
 return out;
}
const zeichnePfad=(ctx,pfad)=>{ctx.beginPath();pfad.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));};
export function wasserStand(v){
 const rohr=v.rohrPfad??v.pfad,rohrlaenge=laenge(rohr),jet=v.strahlPfad,jetlaenge=jet?laenge(jet):0;
 const aktiv=v.art!=='wasser'||v.von.fuellung>0;
 const anteil=aktiv?(v.fluss?1:Number.isFinite(v.puls)?Math.max(0,Math.min(1,v.puls)):0):0;
 const strecke=(rohrlaenge+jetlaenge)*anteil;
 return {rohr,gefuellt:teilpfad(rohr,Math.min(rohrlaenge,strecke)),anteil,jetanteil:jetlaenge?Math.max(0,Math.min(1,(strecke-rohrlaenge)/jetlaenge)):0};
}
function wasserstrahl(ctx,pfad,anteil,t,wk){
 const a=pfad[0],ziel=pfad.at(-1),b=[a[0]+(ziel[0]-a[0])*anteil,a[1]+(ziel[1]-a[1])*anteil],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)return;
 const nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l,r=3+.3*Math.sin(t*11);
 ctx.fillStyle=wk?'#60adce':'#69c7ef';ctx.globalAlpha=.85;
 ctx.beginPath();ctx.moveTo(a[0]+nx*r,a[1]+ny*r);ctx.lineTo(b[0]+nx*1.8,b[1]+ny*1.8);ctx.lineTo(b[0]-nx*1.8,b[1]-ny*1.8);ctx.lineTo(a[0]-nx*r,a[1]-ny*r);ctx.closePath();ctx.fill();
 ctx.globalAlpha=.85;ctx.strokeStyle='#e0f8ff';ctx.lineWidth=1.3;ctx.beginPath();
 for(let i=0;i<=12;i++){const u=i/12,welle=Math.sin(t*12-u*16)*.65;const x=a[0]+(b[0]-a[0])*u+nx*welle,y=a[1]+(b[1]-a[1])*u+ny*welle;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
 if(anteil<.99)return;
 // Kleine Spritzer verlassen die Auftreffstelle und fallen wieder ab.
 for(let i=0;i<7;i++){
  const p=(t*1.7+i/7)%1,seite=i%2?1:-1;
  const x=b[0]+seite*(4+(12+i*1.7)*p),y=b[1]-18*p+35*p*p;
  ctx.globalAlpha=.7*(1-p);ctx.fillStyle=wk?'#4e9ec5':'#92ddfa';ctx.beginPath();ctx.ellipse(x,y,1.4,2.3,seite*.4,0,Math.PI*2);ctx.fill();
 }
}
export function zeichneWasserweg(ctx,v,t,wk,bau,energie=1){
 const {rohr,gefuellt,anteil,jetanteil}=wasserStand(v);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash([]);
 zeichnePfad(ctx,rohr);ctx.lineWidth=10;ctx.strokeStyle=wk?'#54747c':'#5e9eb8';ctx.stroke();ctx.lineWidth=6;ctx.strokeStyle=wk?'#e3f1f4':'#182a40';ctx.stroke();
 if(anteil>0&&gefuellt.length>1){
  zeichnePfad(ctx,gefuellt);ctx.lineWidth=6;ctx.strokeStyle=wk?'#68b6d5':'#388eb7';ctx.stroke();
  ctx.lineWidth=3;ctx.strokeStyle=wk?'#93d3e8':'#65c0de';ctx.stroke();
  // Helle Reflexe bewegen sich mit dem Wasser, das Rohr bleibt gefüllt.
  ctx.strokeStyle='#e7faff';ctx.lineWidth=1.2;ctx.setLineDash([3,31]);ctx.lineDashOffset=-t*96;ctx.stroke();ctx.setLineDash([]);
  zeichneFluss(ctx,gefuellt,t,2,energie);
 }
 if(v.strahlPfad){
  if(jetanteil>0)wasserstrahl(ctx,v.strahlPfad,jetanteil,t,wk);
  else if(bau){zeichnePfad(ctx,v.strahlPfad);ctx.strokeStyle=wk?'#688a94':'#82bcda';ctx.lineWidth=1.5;ctx.setLineDash([3,5]);ctx.stroke();}
 }
 ctx.restore();
}

// Über den Rand fallendes Wasser ist kein angeschlossenes Rohr.
export function zeichneUeberlauf(ctx,g){
 if(!(g.ueberlaufRate>0))return;
 const t=g.ueberlaufZeit??0,staerke=Math.min(1,g.ueberlaufRate*6);
 ctx.save();ctx.translate(g.x,g.y);ctx.lineCap='round';
 ctx.strokeStyle='#68b6d5';ctx.lineWidth=4+3*staerke;ctx.globalAlpha=.8;
 ctx.beginPath();ctx.moveTo(34,-39);ctx.quadraticCurveTo(51,-54,58,-33);ctx.quadraticCurveTo(67,-4,67,58);ctx.stroke();
 ctx.strokeStyle='#dcf5ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(36,-40);ctx.quadraticCurveTo(52,-50,57,-31);ctx.quadraticCurveTo(63,0,63,48);ctx.stroke();
 for(let i=0;i<16;i++){
  const u=(t*1.2+i/16)%1,x=66+Math.sin(i*13.7)*4+u*Math.sin(i)*8,y=35+195*u*u;
  ctx.globalAlpha=(1-u)*.85*staerke;ctx.fillStyle='#60adce';ctx.beginPath();ctx.ellipse(x,y,1.8+staerke,3+u*5,0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
