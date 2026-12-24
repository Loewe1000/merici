// Ein Kreis mit Rotation auf festen Segmenten; feste Schritte, keine vorgegebene Bahn.
import { schienen, punkt, lokal, vektor, port, FEDER_HALTERUNG } from './geometrie.js';
export const GRAVITY=1400, RADIUS=12, INERTIA=.4*RADIUS*RADIUS;
export const kinetisch=b=>.5*(b.vx*b.vx+b.vy*b.vy)+.5*INERTIA*b.omega*b.omega;
export function murmel(x,y,vx=0,vy=0){return {x,y,vx,vy,omega:0,winkel:0,r:RADIUS,phase:'frei',frei:true,waerme:0,zeit:0,spur:[],kontakte:new Set()};}
export function segmente(gs,glatt=false){const out=gs.filter(g=>['rampe','kurve','bremse'].includes(g.typ)).flatMap(schienen);if(glatt)out.forEach(s=>s.rau=false);for(const g of gs.filter(g=>g.typ==='feder'))out.push({a:punkt(g,[FEDER_HALTERUNG.links,FEDER_HALTERUNG.y]),b:punkt(g,[FEDER_HALTERUNG.rechts,FEDER_HALTERUNG.y]),id:g.id,rau:false});for(const g of gs.filter(g=>g.typ==='fang'))for(const [a,b] of [[[-50,-30],[-18,18]],[[-18,18],[-18,42]],[[50,-30],[18,18]],[[18,18],[18,42]]])out.push({a:punkt(g,a),b:punkt(g,b),id:g.id,fang:true});for(const g of gs.filter(g=>g.typ==='lift'))for(const [a,b] of [[[-5,130],[-5,142]],[[-5,140],[48,140]],[[48,142],[48,130]]])out.push({a:punkt(g,a),b:punkt(g,b),id:g.id});return out;}

// Den ganzen Bewegungsweg samt runden Segmentenden prüfen.
// So kann eine schnelle Murmel keine dünne Schiene überspringen.
function kontakt(b,s){
 const [ax,ay]=s.a,dx=s.b[0]-ax,dy=s.b[1]-ay,len=Math.hypot(dx,dy);
 if(len<1e-8)return null;
 const ux=dx/len,uy=dy/len,[ox,oy]=b.vorher??[b.x,b.y],vx=b.x-ox,vy=b.y-oy;
 let hit=null;
 const add=(t,nx,ny)=>{if(t>=0&&t<=1&&vx*nx+vy*ny<0&&(!hit||t<hit.t))hit={t,nx,ny,x:ox+vx*t,y:oy+vy*t};};
 const n0x=-uy,n0y=ux,h=(ox-ax)*n0x+(oy-ay)*n0y,dv=vx*n0x+vy*n0y;
 if(Math.abs(dv)>1e-10)for(const side of [-1,1]){
  const t=(side*b.r-h)/dv,q=(ox+vx*t-ax)*ux+(oy+vy*t-ay)*uy;
  if(side*h>=b.r-1e-7&&q>=0&&q<=len)add(t,side*n0x,side*n0y);
 }
 const vv=vx*vx+vy*vy;
 if(vv>1e-12)for(const [ex,ey] of [s.a,s.b]){
  const rx=ox-ex,ry=oy-ey,c=rx*rx+ry*ry-b.r*b.r,k=rx*vx+ry*vy,disc=k*k-vv*c;
  if(c>=-1e-7&&disc>=0){const t=(-k-Math.sqrt(disc))/vv;add(t,(ox+vx*t-ex)/b.r,(oy+vy*t-ey)/b.r);}
 }
 if(hit){
  const remaining=1-hit.t,dot=vx*hit.nx+vy*hit.ny;
  hit.x+=remaining*(vx-dot*hit.nx);hit.y+=remaining*(vy-dot*hit.ny);
  // Bei kurzen Wegen genügt die normale Auflagekorrektur.
  if(Math.hypot(vx,vy)>b.r)return hit;
 }
 const u=Math.max(0,Math.min(1,((b.x-ax)*dx+(b.y-ay)*dy)/(dx*dx+dy*dy))),px=ax+u*dx,py=ay+u*dy,d=Math.hypot(b.x-px,b.y-py);
 if(d>=b.r)return null;
 const side=Math.sign(h)||-Math.sign(dv)||-1,nx=d>1e-8?(b.x-px)/d:side*n0x,ny=d>1e-8?(b.y-py)/d:side*n0y;
 return {x:px+nx*b.r,y:py+ny*b.r,nx,ny,t:1};
}
export function schritt(b,segments,dt=1/240){
 if(b.stossSitz){
  const s=b.stossSitz,g=s.g,vorY=b.y,vorK=kinetisch(b);s.zeit+=dt;
  if(s.zeit<=.4){const u=Math.sin(Math.min(1,s.zeit/.4)*Math.PI/2);g.stossSpann=u;b.x=s.x;b.y=s.y+40*u;}
  else {const u=Math.min(1,(s.zeit-.4)/.45);b.x=s.x+(g.x+58-s.x)*u;b.y=s.y+40+(g.y+38-s.y-40)*u;
   if(u===1){delete b.stossSitz;b.phase='frei';b.vx=0;b.vy=0;b.vorher=[b.x,b.y];}
  }
  b.waerme+=Math.max(0,vorK+GRAVITY*(b.y-vorY)-kinetisch(b));return;
 }

 if(b.radSitz){
  b.vorher=[b.x,b.y];
  const s=b.radSitz,g=s.g,omega=s.richtung*(g.radTempo??8)*(g.antrieb??0),vorher=kinetisch(b),y=b.y;
  s.winkel+=omega*dt;s.weg+=Math.abs(omega*dt);
  b.x=g.x+Math.cos(s.winkel)*s.radius;b.y=g.y+Math.sin(s.winkel)*s.radius;
  b.vx=-Math.sin(s.winkel)*s.radius*omega;b.vy=Math.cos(s.winkel)*s.radius*omega;b.winkel+=omega*dt;
  b.waerme+=Math.max(0,vorher+GRAVITY*(b.y-y)-kinetisch(b));
  if((Math.sin(s.winkel)>.5&&s.weg>.15)||s.weg>Math.PI*1.5||Math.abs(omega)<.05){delete b.radSitz;b.phase='frei';}
  if(!segments.some(segment=>kontakt(b,segment)))return;
  delete b.radSitz;b.phase='frei';
 }else {
 if(b.phase!=='frei')return;
 b.vorher=[b.x,b.y];
 b.zeit+=dt;b.vy+=GRAVITY*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.winkel+=b.omega*dt;
 }
 b.aktuelleKontakte=new Set();
 for(const s of segments){const hit=kontakt(b,s);if(!hit)continue;
  if(s.fang&&!b.fangEintritt)b.fangEintritt={id:s.id,bewegung:kinetisch(b),tempo:Math.hypot(b.vx,b.vy),y:b.y,waerme:b.waerme};
  const {nx,ny}=hit;b.x=hit.x;b.y=hit.y;b.aktuelleKontakte.add(s.id);
  const before=kinetisch(b),vn=b.vx*nx+b.vy*ny;
  if(vn<0){const j=-(1+.02)*vn;b.vx+=j*nx;b.vy+=j*ny;
   const tx=-ny,ty=nx,slip=b.vx*tx+b.vy*ty-b.omega*b.r,jt=Math.max(-j*.65,Math.min(j*.65,-slip/3.5));b.vx+=jt*tx;b.vy+=jt*ty;b.omega-=jt*b.r/INERTIA;
   const vt=b.vx*tx+b.vy*ty,slow=Math.min(Math.abs(vt),(s.rau?GRAVITY*7/30:GRAVITY/300)*dt),sign=Math.sign(vt);b.vx-=sign*slow*tx;b.vy-=sign*slow*ty;b.omega*=Math.abs(vt)>0?Math.max(0,1-slow/Math.abs(vt)):1;
  }
  b.waerme+=Math.max(0,before-kinetisch(b));b.kontakte.add(s.id);
 }
 if(Math.floor(b.zeit*20)>b.spur.length)b.spur.push([b.x,b.y]);
}
export function glockenAbstand(b,g){const [x,y]=lokal(g,b.x,b.y);return Math.hypot(x-Math.max(-33,Math.min(33,x)),y-Math.max(-92,Math.min(-18,y)));}
export function trifft(b,g){const [x,y]=lokal(g,b.x,b.y);if(g.typ==='glocke')return glockenAbstand(b,g)<=b.r;
 if(g.typ==='stossfeder')return b.phase==='frei'&&b.vy>0&&Math.abs(x)<=44+b.r&&y>=-54&&y<=-20;
 if(['murmelrad','wasserrad'].includes(g.typ))return Math.hypot(x,y)<=36+b.r;
 if(g.typ==='fang')return Math.abs(x)<42&&y>-20&&y<25;
 return false;
}

export function glockenstoss(b,g){
 const [x,y]=lokal(g,b.x,b.y),px=Math.max(-33,Math.min(33,x)),py=Math.max(-92,Math.min(-18,y));
 const dx=x-px,dy=y-py,d=Math.hypot(dx,dy);
 if(d<1e-8)return;
 const n=vektor(g,[dx/d,dy/d]),p=punkt(g,[px,py]),vorher=kinetisch(b);
 b.x=p[0]+n[0]*(b.r+.1);b.y=p[1]+n[1]*(b.r+.1);
 const vn=b.vx*n[0]+b.vy*n[1];
 if(vn<0){
  const j=-1.25*vn;b.vx+=j*n[0];b.vy+=j*n[1];
  const tx=-n[1],ty=n[0],slip=b.vx*tx+b.vy*ty-b.omega*b.r;
  const jt=Math.max(-.45*j,Math.min(.45*j,-slip/(1+b.r*b.r/INERTIA)));
  b.vx+=jt*tx;b.vy+=jt*ty;b.omega-=jt*b.r/INERTIA;
 }
 b.anGlocke=(b.anGlocke??0)+Math.max(0,vorher-kinetisch(b));
}

// Die leere Federhalterung rastet erst nach dem Verlassen wieder ein.
// Den gesamten letzten Weg prüfen, damit auch schnelle Rückläufe treffen.
export function einrasten(b,gs){
 if(b.phase!=='frei'||!b.vorher)return null;
 b.freieHalterungen??=new Set();
 for(const g of gs){
  if(g.typ!=='feder'||!g.entladen)continue;
  const [cx,cy]=port(g,'aus'),[px,py]=b.vorher;
  const a=lokal(g,px,py),z=lokal(g,b.x,b.y),h=FEDER_HALTERUNG;
  if(Math.hypot(px-cx,py-cy)>40)b.freieHalterungen.add(g.id);
  if(!b.freieHalterungen.has(g.id)||a[1]>h.y)continue;
  // Rücklauf oder Landung von oben: die ganze sichtbare Auflage zählt,
  // einschließlich des Kugelradius am äußeren Rand, nicht nur der Abschusspunkt.
  if(z[0]>=a[0]&&z[1]<=a[1])continue;
  let ein=0,aus=1;
  for(const [i,min,max] of [[0,h.links,h.rechts+b.r],[1,h.y-b.r-3,h.y]]){
   const d=z[i]-a[i];
   if(Math.abs(d)<1e-9){if(a[i]<min-1e-6||a[i]>max+1e-6){aus=-1;break;}continue;}
   const t0=(min-a[i])/d,t1=(max-a[i])/d;
   ein=Math.max(ein,Math.min(t0,t1));aus=Math.min(aus,Math.max(t0,t1));
  }
  if(ein>aus)continue;
  const sitz=punkt(g,h.sitz),rest=kinetisch(b)+GRAVITY*(sitz[1]-b.y);
  if(rest<0)continue; // Einrasten darf keine zusätzliche Höhenenergie liefern.
  b.waerme+=rest;[b.x,b.y]=sitz;b.vx=b.vy=b.omega=0;
  b.phase='ruhe';b.gefangenIn=g.id;
  return g;
 }
 return null;
}

// Eine offene Schaufel nimmt die Murmel inelastisch auf und trägt sie nach unten.
// Nur die abgegebene Energie treibt die Achse; die Murmel behält ihre Mitbewegung.
export function murmelradStoss(b,g){
 const dx=b.x-g.x,dy=b.y-g.y,d=Math.hypot(dx,dy);if(d<1e-6)return null;
 const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;if(vn>=0)return null;
 const moment=dx*b.vy-dy*b.vx;if(Math.abs(moment)<100)return {mittig:true};
 const vorher=kinetisch(b),richtung=Math.sign(moment),tempo=Math.min(8,Math.sqrt(.3*vorher)/d);
 b.vx=-ny*d*tempo*richtung;b.vy=nx*d*tempo*richtung;b.omega=0;
 b.phase='schaufel';b.radSitz={g,radius:d,winkel:Math.atan2(dy,dx),richtung,weg:0};
 g.radTempo=tempo;g.winkel=Math.atan2(dy,dx)+Math.PI/2;
 const abgabe=Math.max(0,vorher-kinetisch(b)),energie=abgabe*.65;
 b.waerme+=abgabe-energie;
 return {energie,richtung:Math.sign(moment)};
}

// Die Murmel drückt den Teller nach unten. Ihre Bewegungsenergie wird einmalig
// gespeichert; die spätere Ausleitung liefert keinen zweiten Stoß derselben Energie.
export function stossfederStoss(b,g){
 if(b.phase!=='frei'||b.vy<=0||b.stossSitz)return null;
 const energie=kinetisch(b)*.9;if(energie<=0)return null;
 b.waerme+=kinetisch(b)-energie;b.vx=b.vy=b.omega=0;b.phase='federaufnahme';
 b.stossSitz={g,x:b.x,y:b.y,zeit:0};g.stossSpann=0;
 return {energie,richtung:1};
}
