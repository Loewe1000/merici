// Relative Betriebsleistung, getrennt von den Umwandlungsverlusten im Diagramm.
export function aktualisiereLeistung(gs,verbindungen,dt=0){
 const werte=new Map(),offen=new Set();
 function leistung(g){
  if(werte.has(g))return werte.get(g);
  if(offen.has(g))return 0;offen.add(g);
  let p=1;
  if(g.typ==='hochbehaelter')p=Math.min(1,(g.fuellung??0)/.35);
  else if(!g.aktiv&&g.typ!=='lift')p=0;
  else if((['murmelrad','stossfeder'].includes(g.typ)||g.typ==='wasserrad'&&g.radTempo!==undefined))p=(g.antrieb??0)**2;
  else if(g.typ==='batterie')p=Math.min(1,(g.akkuladung??1)/.2);
  else if(g.typ!=='feder'){
   const v=verbindungen.find(v=>v.nach===g);if(v)p=leistung(v.von);
  }
  p=Math.max(0,Math.min(1,p));offen.delete(g);werte.set(g,p);return p;
 }
 for(const g of gs){g.leistung=leistung(g);g.flussZeit=(g.flussZeit??0)+dt*Math.sqrt(g.leistung);}
}
