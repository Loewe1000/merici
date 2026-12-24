import {punkt,lokal,kurvenKontrolle} from './geometrie.js';
export function schienenAnschluesse(g){
 const ps=['rampe','kurve','bremse'].includes(g.typ)?[[-(g.laenge||260)/2,0],[(g.laenge||260)/2,0]]:{wasserrad:[[-42,-12],[42,-12],[-30,50],[30,50]],lift:[[38,-118],[38,124]],stossfeder:[[-44,-42],[44,-42],[58,50]],feder:[[86,3]],murmelstart:[[27,-6],[-27,-6]],fang:[[-50,-30],[50,-30],[0,42]]}[g.typ]??[];
 return ps.map((p,i)=>({id:g.id,anschluss:i,p:punkt(g,p)}));
}
export function naechsterSchienenAnschluss(p,gs,radius=24,eigeneId=null){
 const abhaengig=(g,besucht=new Set())=>{
  if(g.id===eigeneId)return true;if(besucht.has(g.id))return false;besucht.add(g.id);
  return (g.anhaftungen??[]).some(a=>{const ziel=a&&gs.find(x=>x.id===a.id);return a?.id===eigeneId||ziel&&abhaengig(ziel,besucht);});
 };
 return gs.filter(g=>!eigeneId||!abhaengig(g)).flatMap(schienenAnschluesse).map(a=>({...a,abstand:Math.hypot(a.p[0]-p[0],a.p[1]-p[1])})).filter(a=>a.abstand<=radius).sort((a,b)=>a.abstand-b.abstand)[0];
}
export function setzeSchienenEnden(g,a,b){
 const laenge=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!laenge)return;
 const kontrolle=(g.typ==='kurve'||g.typ==='rampe'&&g.kontrollpunkt)?punkt(g,kurvenKontrolle(g)):null;
 Object.assign(g,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,laenge,drehung:Math.atan2(b[1]-a[1],b[0]-a[0]),spiegel:false});
 if(kontrolle)g.kontrollpunkt=lokal(g,...kontrolle);
}
export function aktualisiereSchienenAnschluesse(gs){
 const fertig=new Set(),aktiv=new Set(),teile=new Map(gs.map(g=>[g.id,g]));
 function aktualisiere(g){
  if(fertig.has(g.id)||aktiv.has(g.id))return;aktiv.add(g.id);
  if(g.anhaftungen){
   const ps=[punkt(g,[-(g.laenge||260)/2,0]),punkt(g,[(g.laenge||260)/2,0])];let geaendert=false;
   for(let i=0;i<2;i++){const link=g.anhaftungen[i];if(!link)continue;
    const ziel=teile.get(link.id);
    if(!ziel||aktiv.has(ziel.id)){g.anhaftungen[i]=null;continue;}
    aktualisiere(ziel);const a=schienenAnschluesse(ziel)[link.anschluss];
    if(!a){g.anhaftungen[i]=null;continue;}
    if(Math.hypot(ps[i][0]-a.p[0],ps[i][1]-a.p[1])>1e-7){ps[i]=a.p;geaendert=true;}
   }
   if(geaendert)setzeSchienenEnden(g,...ps);
  }
  aktiv.delete(g.id);fertig.add(g.id);
 }
 for(const g of gs)aktualisiere(g);
}

const istSchiene=g=>['rampe','kurve','bremse'].includes(g.typ);
// Ganze Teile werden nur verschoben. Ihre Länge, Form und Ausrichtung bleiben erhalten.
export function rasteBauteilEin(g,gs,radius=24){
 const ziele=istSchiene(g)?gs:gs.filter(istSchiene);
 const suche=(teil,r)=>schienenAnschluesse(teil).flatMap(a=>{
  const ziel=naechsterSchienenAnschluss(a.p,ziele,r,g.id);
  return ziel?[{...ziel,eigenerAnschluss:a.anschluss,delta:[ziel.p[0]-a.p[0],ziel.p[1]-a.p[1]]}]:[];
 });
 const naechster=suche(g,radius).sort((a,b)=>a.abstand-b.abstand)[0];if(!naechster)return null;
 const geraet={...g,x:g.x+naechster.delta[0],y:g.y+naechster.delta[1]};
 const belegt=new Set();const anschluesse=suche(geraet,1e-6).filter(a=>{const key=a.id+'/'+a.anschluss;if(belegt.has(key))return false;belegt.add(key);return true;});
 return {geraet,anschluesse};
}
export function befestigeBauteil(g,gs,anschluesse){
 if(istSchiene(g)){
  g.anhaftungen=[null,null];
  for(const a of anschluesse)g.anhaftungen[a.eigenerAnschluss]={id:a.id,anschluss:a.anschluss};
 }else for(const a of anschluesse){
  const schiene=gs.find(s=>s.id===a.id);if(!schiene||!istSchiene(schiene)||schiene.fest)continue;
  schiene.anhaftungen??=[null,null];schiene.anhaftungen[a.anschluss]={id:g.id,anschluss:a.eigenerAnschluss};
 }
}
