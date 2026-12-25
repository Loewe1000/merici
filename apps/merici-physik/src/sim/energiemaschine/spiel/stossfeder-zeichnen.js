// Gleiche Drahtstärke wie bei der Startfeder; die Windungen ändern ihre Geometrie.
export function zeichneStossfeder(ctx,g){
 const s=Math.max(0,Math.min(1,g.stossSpann??0)),oben=-42+40*s;
 ctx.save();ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#293a40';
 ctx.fillStyle='#a8b9b6';ctx.beginPath();ctx.roundRect(-52,60,106,9,2);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(-47,60);ctx.lineTo(-47,-48);ctx.moveTo(-40,60);ctx.lineTo(-40,-48);ctx.stroke();
 ctx.beginPath();ctx.moveTo(-13,53);ctx.lineTo(-13,48);
 for(let i=0;i<10;i++)ctx.lineTo(-13+(i%2?10:-10),48-(48-oben-5)*(i+1)/10);
 ctx.lineTo(-13,oben);ctx.stroke();
 ctx.fillStyle='#f1ca58';ctx.beginPath();ctx.roundRect(-38,oben,76,6,2);ctx.fill();ctx.stroke();
 // Führung leitet die entlastete Murmel sichtbar nach rechts unten aus.
 ctx.beginPath();ctx.moveTo(36,4);ctx.quadraticCurveTo(45,35,58,50);ctx.strokeStyle='#a8b9b6';ctx.lineWidth=7;ctx.stroke();
 ctx.strokeStyle='#293a40';ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.moveTo(12,oben+6);ctx.lineTo(12,42);ctx.stroke();
 ctx.save();ctx.translate(40,20);ctx.rotate(g.winkel??0);ctx.lineWidth=3;ctx.fillStyle='#4da9a1';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.moveTo(0,-10);ctx.lineTo(0,10);ctx.stroke();ctx.restore();ctx.restore();
}
