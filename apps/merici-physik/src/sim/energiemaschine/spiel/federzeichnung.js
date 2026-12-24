// Neue Windungsgeometrie pro Spannzustand, mit unveränderter Strichstärke.
export function federGeometrie(spann=0){
 const s=Math.max(0,Math.min(1,spann)),x0=-45,x1=46-60*s;
 const punkte=[[x0,0],[x0+3,0]];
 for(let i=0;i<8;i++)punkte.push([x0+3+(x1-x0-6)*(i+.5)/8,i%2?11:-11]);
 punkte.push([x1-3,0],[x1,0]);
 return {punkte,x1,seilY:-26,seilBauch:-26+12*(1-s)};
}
export function federSVG(spann,farben){
 const {punkte,x1,seilY,seilBauch}=federGeometrie(spann),haken=x1+4;
 return `<path d="M-50 -12V${seilY}Q${(-50+haken)/2} ${seilBauch} ${haken} ${seilY}V-18" fill="none" stroke="${farben.seil}" stroke-width="2"/><path d="${punkte.map((p,i)=>(i?'L':'M')+p.join(' ')).join('')}" fill="none" stroke="${farben.draht}" stroke-width="3"/><rect x="${x1}" y="-18" width="8" height="35" rx="2" fill="${farben.schieber}" stroke="${farben.draht}" stroke-width="3"/>`;
}
export function zeichneFederMechanik(ctx,g,farben){
 const {punkte,x1,seilY,seilBauch}=federGeometrie(g.spann),haken=x1+4;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // Das Seil führt von der Winde über der Feder zum Schieber.
 // Beim Freigeben wird es locker; beim Aufwickeln zieht es ihn nach links.
 ctx.beginPath();ctx.moveTo(-50,-12);ctx.lineTo(-50,seilY);ctx.quadraticCurveTo((-50+haken)/2,seilBauch,haken,seilY);ctx.lineTo(haken,-18);
 ctx.strokeStyle=farben.seil;ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();punkte.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=farben.draht;ctx.lineWidth=3;ctx.stroke();
 ctx.beginPath();ctx.roundRect(x1,-18,8,35,2);ctx.fillStyle=farben.schieber;ctx.fill();ctx.stroke();ctx.restore();
}
