// Eine Darstellungsfarbe für alle Energieübertragungen, unabhängig von der Energieart.
export const FLUSS_FARBE='#54b8ae';
// Abstand und Tempo der Pfeilspitzen sind fest: nur so läuft die Animation
// unabhängig von der übertragenen Leistung immer in Flussrichtung.
export const FLUSS_ABSTAND=26, FLUSS_TEMPO=80;

// Pfeilspitzen statt neutraler Striche: Die Richtung des Energieflusses ist damit
// auch im Standbild eindeutig. Sie wandern vom abgebenden zum aufnehmenden Teil,
// also immer in Richtung des übergebenen Pfades.
export function flussStaerke(breite,anteil){const st=Math.sqrt(Math.max(0,Math.min(1,anteil)));return {spitze:breite*(1.1+.9*st),deck:.4+.6*st,strich:breite*(.5+.5*st)};}
// Orte und Richtungen aller Pfeilspitzen. Flache und räumliche Darstellung verwenden dieselbe Rechnung.
export function flussSpitzen(pfad,t=0,breite=3,anteil=1){
 if(pfad.length<2||anteil<=0)return [];
 // Der Abstand bleibt konstant. Hinge er an der Leistung, würde jede Leistungs-
 // änderung die Phase (Zeit modulo Abstand) verschieben – bei fallender Leistung
 // sogar rückwärts, sodass die Pfeile entgegen der Energierichtung liefen.
 // Wie viel Energie fließt, zeigen Größe, Strichstärke und Deckkraft.
 const {spitze}=flussStaerke(breite,anteil),out=[];
 const laengen=[];let gesamt=0;
 for(let i=1;i<pfad.length;i++){const l=Math.hypot(pfad[i][0]-pfad[i-1][0],pfad[i][1]-pfad[i-1][1]);laengen.push(l);gesamt+=l;}
 if(gesamt<spitze)return out;
 for(let s=(t*FLUSS_TEMPO)%FLUSS_ABSTAND;s<gesamt;s+=FLUSS_ABSTAND){
  let rest=s,i=0;while(i<laengen.length-1&&rest>laengen[i]){rest-=laengen[i];i++;}
  const l=laengen[i]||1,u=Math.min(1,rest/l);
  const [x0,y0]=pfad[i],[x1,y1]=pfad[i+1];
  out.push({x:x0+(x1-x0)*u,y:y0+(y1-y0)*u,w:Math.atan2(y1-y0,x1-x0),spitze});
 }
 return out;
}
export function zeichneFluss(ctx,pfad,t=0,breite=3,anteil=1){
 const spitzen=flussSpitzen(pfad,t,breite,anteil);if(!spitzen.length)return;
 const {deck,strich}=flussStaerke(breite,anteil);
 ctx.save();ctx.strokeStyle=FLUSS_FARBE;ctx.globalAlpha=deck;ctx.lineWidth=strich;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
 ctx.beginPath();
 // Zwei kurze Schenkel bilden die Spitze; sie zeigt in Laufrichtung.
 for(const {x,y,w,spitze}of spitzen)for(const seite of [1,-1])ctx.moveTo(x-Math.cos(w-seite*.85)*spitze,y-Math.sin(w-seite*.85)*spitze),ctx.lineTo(x,y);
 ctx.stroke();ctx.restore();
}
