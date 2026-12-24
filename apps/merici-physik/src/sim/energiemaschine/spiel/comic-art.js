import {federSVG} from './federzeichnung.js';
import {LAMPEN_GELENK,FEDER_HALTERUNG} from './geometrie.js';
// Eine gemeinsame SVG-Bibliothek für Palette, Bühne, Teilekiste und Diagramm.
// Alle Koordinaten liegen in der frontalen Spielebene; rotierende Teile sind eigene Symbole.
import { GERAETE } from './daten.js';
export const C = { ink:'#293a40', cream:'#fff5d9', teal:'#4baaa0', coral:'#ef896d', yellow:'#f1ca58', blue:'#82bcda', grey:'#b9c4c6', white:'#fffdf6', dark:'#6e858d' };
const rect = (x,y,w,h,f,r=4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const circle = (x,y,r,f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d,f='none') => `<path d="${d}" fill="${f}"/>`;
const line = (x1,y1,x2,y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none"/>`;
const rotate = (deg,s) => `<g transform="rotate(${deg})">${s}</g>`;
const stand = (top,bottom,width=38) => rect(-4,top,8,bottom-top,C.grey,1)+rect(-width/2,bottom,width,7,C.dark,2);
export const SYMBOLS = {};
function symbol(id,[x,y,w,h],markup) { SYMBOLS[id] = {bounds:[x-2,y-2,w+4,h+4],markup}; }

symbol('batterie',[-39,-55,80,109],
  rect(-30,-43,60,88,C.teal,6)+
  rect(-24,-37,48,27,C.cream,2)+path('M-17 -24h12M-11 -30v12M5 -24h12'));
symbol('sonne',[-50,-50,100,100],Array.from({length:12},(_,i)=>rotate(i*30,path('M0 -36L-5 -34L0 -48L5 -34Z',C.yellow))).join('')+circle(0,0,30,C.yellow)+path('M-16 -10q6 -9 16 -9'));
symbol('kerze',[-32,-51,64,104],
  path('M0 -42v-7')+rect(-13,-40,26,77,C.cream,2)+path('M-13 -28q8 0 8 9t8 0v-8')+
  path('M-29 36h58l-8 12h-42Z',C.yellow));
symbol('flamme',[-13,-26,26,37],path('M0 -23C-5 -10 -14 -2 -9 5Q0 16 9 5C14 -5 3 -12 0 -23Z',C.yellow)+path('M0 -7Q-7 5 0 9Q7 5 0 -7Z',C.coral));
symbol('luft',[-35,-45,70,90],[-20,0,20].map(x=>path(`M${x} 37q-12 -17 0 -34t0 -37M${x-7} -25l7 -9 7 9`)).join(''));
symbol('generator',[-57,-35,115,74],
  rect(-41,-29,86,57,C.teal,7)+rect(-38,28,78,7,C.dark,2)+
  path('M3 -16h28M3 -5h28M3 6h28'));
symbol('motor',[-54,-33,108,69],
  rect(-40,-26,81,52,C.coral,7)+rect(-36,26,75,7,C.dark,2)+
  path('M-28 -16h22M-28 -5h22M-28 6h22'));
symbol('riemenscheibe',[-17,-17,34,34],circle(0,0,14,C.grey)+
  [0,120,240].map(a=>rotate(a,circle(0,-8,2.5,C.dark))).join('')+circle(0,0,4,C.yellow));
symbol('lampenfuss',[-28,-34,56,91],stand(-30,47,48));
symbol('lampenschirm',[-28,-55,59,50],
  path('M-19 -41L26 -51V-9L-19 -19Z',C.yellow)+line(26,-51,26,-9)+circle(...LAMPEN_GELENK,7,C.grey));
symbol('solarzelle',[-46,-50,103,106],
  stand(-7,46,48)+rect(-41,-44,79,62,C.dark,4)+rect(-35,-38,67,50,C.blue,1)+
  '<path d="M-13 -38v50M10 -38v50M-35 -13h67" stroke="#fff5d9" stroke-width="2"/>');
symbol('feder-rahmen',[-69,-23,160,52],
  rect(-64,17,150,8,C.dark,2)+rect(-64,-20,19,37,C.teal,2)+path(`M59 17V${FEDER_HALTERUNG.y}M${FEDER_HALTERUNG.links} ${FEDER_HALTERUNG.y}H${FEDER_HALTERUNG.rechts}`));
symbol('feder-windung',[-53,-29,109,49],federSVG(0,{draht:C.ink,seil:'#9a7550',schieber:C.yellow}));
symbol('glocke-rahmen',[-30,-117,60,18],
  rect(-28,-115,56,8,C.dark,2)+circle(-19,-111,2,C.cream)+circle(19,-111,2,C.cream)+path('M0 -107v7'));
symbol('glocke',[-36,-49,72,102],
  path('M0 -46v9')+path('M-27 21q7 -13 7 -33q0 -22 20 -22t20 22q0 20 7 33l6 10h-66Z',C.yellow)+circle(0,40,6,C.coral));
symbol('pumpe',[-47,-58,94,113],
  path('M-10 -27v-25h20v25',C.blue)+path('M-27 27l-9 21h72l-9 -21',C.grey)+
  circle(0,4,32,C.teal)+circle(0,4,19,C.blue));
symbol('wasserrad-stand',[-40,-6,80,64],path('M-35 52L0 0L35 52',C.grey)+rect(-39,49,78,7,C.dark,2));
symbol('wasserrad-rotor',[-50,-50,100,100],
  circle(0,0,27,C.teal)+[0,60,120,180,240,300].map(a=>rotate(a,path('M-5 -23L-5 -31L-16 -31L-16 -47L-13 -47L-13 -35L13 -35L13 -47L16 -47L16 -31L5 -31L5 -23Z',C.yellow))).join('')+circle(0,0,15,C.cream));
symbol('ventilator-stand',[-48,-26,103,93],
  stand(-22,55,51));
symbol('ventilator-rotor',[-35,-35,70,70],
  [0,120,240].map(a=>rotate(a,path('M0 -6C-26 -31 -1 -45 7 -24L4 -5Z',C.blue))).join('')+circle(0,0,7,C.yellow));
symbol('ventilator-korb',[-46,-46,92,92],circle(0,0,42,'none')+circle(0,0,36,'none')+circle(0,0,7,C.yellow));
symbol('windrad-stand',[-33,-18,66,81],stand(-12,54,46));
symbol('windrad-rotor',[-46,-46,92,92],
  [0,90,180,270].map(a=>rotate(a,path('M-3 -4L-12 -37Q-12 -47 -4 -41L13 -16L5 -1Z',C.blue))).join('')+circle(0,0,8,C.yellow));
symbol('lautsprecher',[-46,-58,90,116],
  rect(-35,-52,72,104,C.dark,5)+circle(1,-28,13,C.cream)+circle(1,-28,7,C.grey)+circle(1,18,26,C.cream));
symbol('membran',[-19,-19,38,38],circle(0,0,17,C.grey)+circle(0,0,7,C.ink));

const l = (id,x=0,y=0,extra={}) => ({id,x,y,...extra});
export const COMIC_LAYERS = {
  batterie:[l('batterie')],
  sonne:[l('sonne')],
  kerze:[l('kerze'),l('flamme',0,-48,{flamme:true})],
  luft:[l('luft')],
  generator:[l('generator'),l('riemenscheibe',-22,0,{rot:'winkel'})],
  motor:[l('motor'),l('riemenscheibe',24,0,{rot:'winkel',scale:12/14})],
  lampe:[l('lampenfuss'),l('lampenschirm',0,0,{kopf:true})], solarzelle:[l('solarzelle')],
  feder:[l('feder-rahmen'),l('feder-windung',0,0,{feder:true}),l('riemenscheibe',-50,0,{rot:'winkel',scale:12/14})],
  glocke:[l('glocke-rahmen'),l('glocke',0,-60,{rot:'schwung',pivot:[0,-106]})],
  pumpe:[l('pumpe'),l('riemenscheibe',0,4,{rot:'winkel',scale:12/14})],
  wasserrad:[l('wasserrad-stand'),l('wasserrad-rotor',0,0,{rot:'winkel'}),l('riemenscheibe',0,0,{rot:'winkel'})],
  ventilator:[l('ventilator-stand'),l('ventilator-rotor',0,-22,{rot:'winkel',kopf:true}),l('ventilator-korb',0,-22,{kopf:true})],
  windrad:[l('windrad-stand'),l('windrad-rotor',0,-12,{rot:'winkel'}),l('riemenscheibe',0,-12,{rot:'winkel',scale:12/14})],
  lautsprecher:[l('lautsprecher'),l('membran',1,18,{vibriert:true})],
};

const neu = {
kurbel:circle(0,0,30,C.teal),
murmelstart:rect(-27,-6,54,12,C.teal)+path('M-27 -24V6M27 -24V6')+circle(0,-18,12,C.blue),
murmel:circle(0,0,12,C.blue)+path('M-6 -5q5 -5 10 0'),
rampe:rect(-130,-6,260,12,C.yellow,2)+path('M-120 7v12M120 7v12'),
kurve:path('M-130 0Q0 110 130 0L130 10Q0 120 -130 10Z',C.yellow),
bremse:rect(-130,-8,260,16,C.coral,2)+Array.from({length:18},(_,i)=>path(`M${-120+i*14} -8l7 16`)).join(''),
fang:path('M-50 -30L-18 18V42M50 -30L18 18V42')+path('M-50 -30H50','none'),
// Die feste obere Auflage endet direkt unter dem tatsächlichen Auslauf
// (Murmelmitte 38/-130, Radius 12). Die rechte Seite bleibt dort offen.
lift:path('M-38 140V-140H35M35 -98V140')+rect(-44,140,90,9,C.dark)+
 path('M8 -108L38 -112M8 -108V-123')+
 path('M-12 -126H17L38 -118V-112L17 -120H-12Z',C.yellow),
heizplatte:rect(-50,-18,100,36,C.coral)+path('M-38 -22h76')+circle(34,4,6,C.yellow),
wasser:path('M-30 -35V35H30V-35',C.cream)+path('M-27 -5V31H27V-5Q14 -12 0 -5T-27 -5',C.blue)+path('M-20 -24h9M-20 -15h9'),
hochbehaelter:rect(-45,-46,90,80,'#e3eef0')+rect(-49,-50,98,7,C.grey,2)+path('M-37 -36V24H37','none')+rect(-49,34,98,8,C.dark,2)+circle(-38,38,2,C.cream)+circle(38,38,2,C.cream)+path('M0 42v6')+circle(0,48,8,C.coral),
};
for(const [id,markup] of Object.entries(neu)){const [w,h]=GERAETE[id].box;symbol(id,[-w/2-6,-h/2-6,w+12,h+12],markup);COMIC_LAYERS[id]=[l(id)];}
// Kurbelarm und Griff drehen um dieselbe feste Achse wie die Riemenscheibe.
// Eine Hand umfasst den Griff und dreht mit: Die Kurbel wird von einem Menschen angetrieben.
symbol('kurbelarm',[-13,-31,80,52],path('M0 0L44 -11')+circle(44,-11,9,C.coral)+circle(0,0,10,C.yellow)+
 path('M46 -22h6q9 0 9 11t-9 11h-6q-6 0 -6 -6v-10q0 -6 6 -6Z',C.cream)+
 path('M48 -17h8M48 -11h8M48 -5h7')+path('M45 -19q-6 4 -4 10'));
COMIC_LAYERS.kurbel=[l('kurbel'),l('kurbelarm',0,0,{rot:'winkel',pivot:[0,0]})];
symbol('murmelrad-stand',[-43,-4,86,62],path('M-32 49L0 0L32 49',C.grey)+rect(-40,48,80,8,C.dark));
symbol('murmelrad-rotor',[-55,-55,110,110],circle(0,0,29,C.teal)+[0,60,120,180,240,300].map(a=>rotate(a,path('M-5 -23L-5 -34L-15 -34L-15 -53L-11 -53L-11 -38L11 -38L11 -53L15 -53L15 -34L5 -34L5 -23Z',C.yellow))).join('')+circle(0,0,15,C.cream));
COMIC_LAYERS.murmelrad=[l('murmelrad-stand'),l('murmelrad-rotor',0,0,{rot:'winkel'}),l('riemenscheibe',0,0,{rot:'winkel'})];
export const SVG_STYLE = `fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
export function symbolSVG(id) {
  const {bounds:b,markup} = SYMBOLS[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${b[2]*4}" height="${b[3]*4}" viewBox="${b.join(' ')}"><g ${SVG_STYLE}>${markup}</g></svg>`;
}
export function paletteSVG() {
  const typen = Object.keys(COMIC_LAYERS).filter(k=>k!=='luft');
  const hoehe=150+Math.ceil(typen.length/6)*230;
  const defs = Object.entries(SYMBOLS).map(([id,s])=>`<g id="${id}" ${SVG_STYLE}>${s.markup}</g>`).join('');
  const kacheln = typen.map((typ,i)=>{
    const x=120+(i%6)*240,y=180+Math.floor(i/6)*230;
    const [w,h] = GERAETE[typ]?.box ?? [50,50]; const s=Math.min(1.3,150/h,172/w);
    const layers=COMIC_LAYERS[typ] ?? [l('riemenscheibe',0,0,{scale:2.4})];
    const uses=layers.map(e=>`<use href="#${e.id}" transform="translate(${e.x} ${e.y}) scale(${e.scale??1})"/>`).join('');
    return `<g transform="translate(${x} ${y}) scale(${s})">${uses}</g><text x="${x}" y="${y+107}" text-anchor="middle" font-size="16" font-weight="600">${GERAETE[typ]?.name??'Riemenscheibe'}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="${hoehe}" viewBox="0 0 1440 ${hoehe}" role="img" aria-label="Energiemaschine: gemeinsame SVG-Palette mit allen Bauteilen"><defs>${defs}</defs><rect width="1440" height="${hoehe}" fill="${C.white}"/><g fill="${C.ink}" font-family="system-ui, sans-serif"><text x="32" y="45" font-size="30" font-weight="750">Eine Werkstatt. Eine Formsprache.</text><text x="32" y="76" font-size="16" fill="${C.dark}">${typen.length} Bauteile · flache Farben · frontale Achsen · separat bewegliche Teile</text>${kacheln}<text x="32" y="${hoehe-20}" font-size="13" fill="${C.dark}">Energiemaschine / gemeinsame SVG-Bibliothek für Bühne, Teilekiste und Energieflussdiagramm</text></g></svg>`;
}
