// Ein eigenständiges, gut lesbares PNG; die Bildschirmansicht bleibt unberührt.
import {GERAETE,ENERGIE} from './daten.js';
export function diagrammBild(titel,glieder,verluste,umgebung=true){
 const W=64+Math.max(1,glieder.length)*440,H=verluste.size?450:330;
 const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const ctx=c.getContext('2d');ctx.scale(2,2);
 const ink='#263e3b',dim='#58655e',farben={elektrisch:'#916300',bewegung:'#126d8d',thermisch:'#b44243',strahlung:'#907320',chemisch:'#52813a',spann:'#7954a2',hoehe:'#375bbb',schall:'#9b3b78'};
 function text(s,x,y,max=190,hoehe=22){
  // Auch lange Fachwörter passen in die Beschriftung, ohne kleiner zu werden.
  let zeile='';for(const wort of s.split(' ')){const neu=zeile?zeile+' '+wort:wort;if(ctx.measureText(neu).width<=max){zeile=neu;continue;}if(zeile){ctx.fillText(zeile,x,y);y+=hoehe;zeile='';}for(const buchstabe of wort){if(ctx.measureText(zeile+buchstabe).width>max){ctx.fillText(zeile,x,y);y+=hoehe;zeile='';}zeile+=buchstabe;}}if(zeile)ctx.fillText(zeile,x,y);
 }
 ctx.fillStyle=ink;ctx.font='bold 24px system-ui';text(titel,32,40,W-64,28);
 ctx.font='15px system-ui';ctx.fillStyle=dim;ctx.fillText('Energiemaschine · Doppelter Rahmen = Energiespeicher',32,102);
 const ort=i=>({x:32+i*440,y:150});
 function pfeil(ps,farbe){ctx.strokeStyle=ctx.fillStyle=farbe;ctx.lineWidth=2.5;ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();const end=ps.at(-1),vor=ps.at(-2),w=Math.atan2(end[1]-vor[1],end[0]-vor[0]);ctx.save();ctx.translate(...end);ctx.rotate(w);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-10,-5);ctx.lineTo(-10,5);ctx.closePath();ctx.fill();ctx.restore();}
 glieder.forEach(({g,label,speicher,aktion},i)=>{
  const d={...GERAETE[g.typ],...(g.speichert?{speicher:true,speichert:g.speichert}:{})},{x,y}=ort(i);ctx.textAlign='left';
  ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(x,y,210,72);if(d.speicher)ctx.strokeRect(x+5,y+5,200,62);
  ctx.fillStyle=ink;ctx.font='bold 18px system-ui';ctx.textAlign='center';text(d.diagrammName??d.name,x+105,y+34,190);
  ctx.textAlign='left';ctx.font='12px system-ui';ctx.fillStyle=dim;ctx.fillText(String(i+1),x+194,y-8);
  if(d.speicher){ctx.font='15px system-ui';text('speichert '+(ENERGIE[speicher]?.name??'?'),x+4,y+100,206);}
  if(label||aktion){const f=farben[label]??dim,a=[x+210,y+36],naechster=i+1<glieder.length?ort(i+1):null;
   pfeil([a,[naechster?.x??x+412,y+36]],f);
   ctx.font='17px system-ui';ctx.fillStyle=ink;ctx.textAlign='center';text(aktion??ENERGIE[label]?.name??'?',x+324,y+3,200);
   ctx.font='14px system-ui';ctx.fillStyle=dim;if(!naechster&&umgebung)ctx.fillText('Umgebung',x+324,y+66);
  }
  if(verluste.has(g.id)){pfeil([[x+105,y+(d.speicher?140:72)],[x+105,y+162],[x+148,y+162]],farben.thermisch);ctx.textAlign='left';ctx.fillStyle=farben.thermisch;ctx.font='16px system-ui';ctx.fillText('thermische Energie',x+4,y+190);ctx.fillText('→ Umgebung',x+4,y+212);}
 });
 ctx.textAlign='left';ctx.font='15px system-ui';ctx.fillStyle=dim;if(umgebung)ctx.fillText('Energie bleibt erhalten. Ein Teil strömt in die Umgebung.',32,H-24);
 return c.toDataURL('image/png');
}
