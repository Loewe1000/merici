// Both views read the same engine state, not independent animation timers.
export const bauteilId=id=>id?.replace(/-entladen$/,'');
export function liveZuordnung(S){
 const m=S.engine,a=m?.current;
 if(!a||m.phase==='bereit')return {geraet:null,glied:null,wege:new Set()};
 const gs=S.dg.glieder,passend=gs.filter(x=>bauteilId(x.g.id)===a.g.id);
 let glied=passend.at(-1)?.g.id??null;
 if(a.art==='murmel')glied=gs.findLast(x=>x.g.typ==='murmel')?.g.id??glied;
 const wege=new Set();
 for(const {g,el}of gs){
  const id=bauteilId(g.id),v=m.verbindungen.find(v=>v.von.id===id);
  if(v&&(v.fluss||Number.isFinite(v.puls))&&!v.leerlauf)wege.add(g.id);
  if(g.typ==='murmel'&&m.ball?.phase==='frei')wege.add(g.id);
  if(el.nextElementSibling?.classList.contains('letzter')&&S.geraete.find(q=>q.id===id)?.aktiv)wege.add(g.id);
 }
 return {geraet:m.phase==='blockade'?null:a.g.id,glied,wege};
}
