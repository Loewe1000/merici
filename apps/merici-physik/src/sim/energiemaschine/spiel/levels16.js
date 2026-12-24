import {BAUTEILE} from './bauteile.js';
import {LEVELS as ALT} from './levels-legacy.js';
const g=(id,typ,x,y,extra={})=>({id,typ,x,y,...extra});
const p=(typ,x,y,extra={})=>({typ,x,y,...extra});
const batterie=g('quelle','batterie',150,440);
const glocke=(x=1200,y=420)=>g('ziel','glocke',x,y);
const L=(nr,name,auftrag,fest,kiste,loesung,extra={})=>({id:`lernen-${nr}-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`,nr,titel:`${nr}. ${name}`,auftrag,fest,kiste,loesung,quelle:'quelle',ziel:'ziel',version:1,...extra});
const alt=(nr,idx,name,auftrag,extra={})=>({...structuredClone(ALT[idx]),nr,titel:`${nr}. ${name}`,auftrag,...extra});
export const LEVELS=[
 L(1,'Licht aus Muskelkraft','Bringe die Lampe mit der Handkurbel zum Leuchten. Wähle das passende Bauteil dazwischen.',[g('quelle','kurbel',250,420),g('ziel','lampe',950,420)],['generator','motor','heizplatte'],[p('generator',510,420)],{id:'werkstatt-1',version:2}),
 L(2,'Wind setzt etwas in Bewegung','Treibe das feste Windrad mit einem Luftstrom an. Der Akku liefert die Energie. Wähle die Teile und richte den Luftstrom aus.',[batterie,g('ziel','windrad',920,420)],['motor','windrad','lampe'],[p('motor',330,420),p('windrad',560,420)],{id:'lernen-2-strom-macht-bewegung',version:4,zielAusgabe:true,pflicht:{windrad:2}}),
 L(3,'Sonnenlicht treibt an','Bringe das Windrad mit der Energie der Sonne zum Drehen. Fange ihr Licht auf und wähle die passenden Teile bis zum Windrad.',[g('quelle','sonne',220,300),g('windziel','windrad',1180,430)],['solarzelle','motor','generator'],[p('solarzelle',540,390),p('motor',880,430)],{id:'werkstatt-3',version:4,ziel:'windziel',pflicht:{solarzelle:1,motor:1},zielAusgabe:true}),
 L(4,'Warmes Wasser aus Muskelkraft','Erwärme das Wasser mit der Handkurbel auf 70 °C. Wähle die Wandler und bringe die Wärme in den Becher.',[g('quelle','kurbel',250,420),g('ziel','wasser',1100,350)],['generator','motor','heizplatte','lampe'],[p('generator',550,420),p('heizplatte',1100,407)],{id:'lernen-4-wasser-wird-warm',version:2}),
 L(5,'Ein Stoß macht Musik','Lass den Lautsprecher durch den Stoß der Murmel kurz erklingen. Lass die Murmel die Stoßfeder spannen und wähle den passenden Wandler.',[g('quelle','murmelstart',500,150),g('ziel','lautsprecher',990,430)],['stossfeder','generator','motor','rampe'],[p('stossfeder',480,430),p('generator',740,430)],{id:'lernen-5-strom-wird-h-rbar',version:3}),
 alt(6,4,'Die Murmel trifft','Baue eine Abfahrt, auf der die Murmel die Glocke trifft.'),
 L(7,'Heben, rollen, speichern','Hebe die Murmel mit der Handkurbel an. Führe sie anschließend auf die Stoßfeder, um diese zu spannen.',[g('quelle','kurbel',250,470),g('ziel','stossfeder',840,430)],['lift','rampe','rampe'],[p('lift',500,360),p('rampe',650,320,{laenge:260,drehung:.3})],{id:'werkstatt-6',version:4,pflicht:{lift:1},zielAusgabe:false}),
 L(8,'Spannen und bremsen','Spanne mit der Handkurbel eine Feder. Bremse die abgeschossene Murmel so, dass sie auf dem Bremsstück liegen bleibt oder langsam am Ende herausrollt.',[g('quelle','kurbel',330,420)],['feder','bremse','rampe','rampe'],[p('feder',650,350),p('bremse',950,430,{laenge:350,drehung:.20})],{id:'lernen-8-gebremst-ins-ziel',version:2,pflicht:{feder:1,bremse:1},maxTempo:500,bahnZiel:'bremsen'}),
 alt(9,6,'Die Feder schießt','Spanne die Feder mit dem Akku und führe die abgeschossene Murmel zur Glocke.'),
 L(10,'Wieder nach oben','Hebe die Murmel mit der Handkurbel an und führe sie zur Glocke.',[g('quelle','kurbel',410,470),glocke(1220,455)],['lift','rampe','rampe'],[p('lift',640,360),p('rampe',835,287,{laenge:390,drehung:.22}),p('rampe',1110,360,{laenge:200,drehung:.28})]),
 L(11,'Wie tief muss sie fallen?','Lass die Murmel das Schaufelrad antreiben. Die Lampe soll mindestens 6 Sekunden am Stück leuchten. Probiere aus, wie tief die Murmel dafür fallen muss.',[g('quelle','murmelstart',500,150),g('ziel','lampe',990,430)],['stossfeder','generator','rampe'],[p('stossfeder',480,700),p('generator',760,700)],{version:3,dauerZiel:6,stossGrenze:20}),
 L(12,'Wind macht Musik','Erzeuge mit Motor und Windrad einen Luftstrom. Nutze ihn, damit der Lautsprecher erklingt.',[batterie,g('ziel','lautsprecher',1500,430)],['motor','windrad','windrad','generator'],[p('motor',330,420),p('windrad',560,420),p('windrad',980,420),p('generator',1250,440)],{id:ALT[3].id,version:2}),
 L(13,'Kerzenkraft','Nutze die aufsteigende warme Luft der Kerze, damit die Lampe leuchtet.',[g('quelle','kerze',300,490),g('ziel','lampe',1000,280)],['windrad','generator','motor','solarzelle'],[p('windrad',300,270),p('generator',620,280)],{version:2}),
 L(14,'Mit Licht statt Kabel','Zwischen Akku und Motor soll kein Kabel liegen. Übertrage die Energie mit Licht und richte die Lampe passend aus.',[g('quelle','batterie',1280,430),g('ziel','motor',260,430)],['lampe','solarzelle','generator'],[p('lampe',1000,410,{spiegel:true}),p('solarzelle',560,400)],{id:ALT[1].id,version:(ALT[1].version??1)+1,pflicht:{lampe:1,solarzelle:1}}),
 L(15,'Wasser nach oben','Fülle den Wassertank mit der Handkurbel.',[g('quelle','kurbel',330,470),g('ziel','hochbehaelter',640,170)],['pumpe','wasserrad','generator','motor'],[p('pumpe',640,470)],{version:2}),
 L(16,'Gespeichertes Wasser arbeitet','Der Tank ist bereits voll. Nutze seinen Wasservorrat, damit die Lampe leuchtet.',[g('quelle','hochbehaelter',640,170,{vorfuellung:1}),g('ziel','lampe',1250,430)],['wasserrad','generator','pumpe','motor'],[p('wasserrad',670,340),p('generator',900,350)],{startVorrat:true,version:2}),
 L(17,'Wasser in Bewegung halten','Treibe das Wasserrad mit dem Akku mindestens 8 Sekunden ohne Unterbrechung an. Die Pumpe soll laufend Wasser nachfördern.',[batterie,g('ziel','wasserrad',1000,340)],['motor','pumpe','hochbehaelter'],[p('motor',370,480),p('pumpe',640,470),p('hochbehaelter',640,170)],{dauerZiel:8}),
 L(18,'Licht für den Abend','Fülle mit der Energie der Sonne den Wassertank und bringe die Lampe zum Leuchten. Lass dann die Sonne untergehen: Der Vorrat soll noch mindestens eine Sekunde Licht liefern.',[g('quelle','sonne',130,150),g('ziel','lampe',1550,430)],['solarzelle','motor','pumpe','hochbehaelter','wasserrad','generator'],[p('solarzelle',330,300),p('motor',400,480),p('pumpe',640,470),p('hochbehaelter',640,170),p('wasserrad',1000,340),p('generator',1250,350)],{id:'lernen-18-der-vorrat-reicht-noch',version:2,abschaltZiel:true}),
 L(19,'Die Solarleuchte','Lade den Akku mit Sonnenlicht, bis er voll ist. Erst dann soll er die Lampe versorgen.',[g('quelle','sonne',220,240),g('ziel','lampe',1250,430)],['solarzelle','batterie','motor','generator'],[p('solarzelle',520,350),p('batterie',880,420,{id:'akku'})],{id:'lernen-19-warme-luft-macht-licht',version:2,ladeDauer:4,pflicht:{batterie:1}}),
 L(20,'Ein Stoß spannt die Feder','Lade mit der ersten Murmel die Stoßfeder. Treibe damit die Startfeder an, deren Murmel anschließend die Glocke trifft.',[g('quelle','murmelstart',500,150),glocke(1070,475)],['stossfeder','feder','rampe','rampe'],[p('stossfeder',480,430),p('feder',740,400),p('rampe',950,447,{laenge:340,drehung:.06})],{version:2,zweiMurmeln:true,pflicht:{stossfeder:1,feder:1}}),
 L(21,'Heißes Wasser aus Sonnenlicht','Erwärme das Wasser im Becher mit der Energie der Sonne auf 70 °C. Wähle den Weg selbst.',[g('quelle','sonne',220,240),g('ziel','wasser',1300,350)],['solarzelle','heizplatte','generator','motor','lampe','windrad','windrad'],[p('solarzelle',560,350),p('heizplatte',1300,407)],{id:'lernen-21-warmes-wasser-aus-muskelkraft',version:2,offen:true}),
 L(22,'Kerze läutet','Lass die Glocke mit der Energie der Kerze erklingen. Wähle den Weg selbst.',[g('quelle','kerze',400,580),glocke(1070,475)],['windrad','feder','lift','generator','motor','rampe','rampe','rampe'],[p('windrad',400,400),p('feder',625,400),p('rampe',860,447,{laenge:340,drehung:.06})],{offen:true}),
 L(23,'Immer wieder klingeln','Führe dieselbe Murmel zurück, sodass sie die Glocke dreimal trifft. Der Akku liefert den Antrieb.',[g('quelle','batterie',50,440),glocke(450,265)],['motor','lift','feder','rampe','rampe','rampe','bremse'],[p('motor',200,440),p('lift',400,350),p('rampe',479,397,{laenge:174.4706279005151,drehung:-1.081513309272413})],{offen:true,anschlaegeZiel:3}),
 L(24,'Runde für Runde aufladen','Hebe dieselbe Murmel mit der Handkurbel immer wieder an. Lade über Stoßfeder und Generator den Akku auf 100 %. Erst dann soll die Lampe leuchten.',[g('quelle','kurbel',420,390),g('akku','batterie',1400,300,{akkuladung:0,akkuDauer:20}),g('ziel','lampe',1750,300)],['lift','stossfeder','generator','rampe','rampe'],[p('lift',700,300),p('stossfeder',900,300),p('generator',1160,300),p('rampe',769,201,{laenge:Math.hypot(62,38),drehung:Math.atan2(38,62)}),p('rampe',859,387.5,{laenge:Math.hypot(242,73),drehung:Math.atan2(73,-242)})],{id:'lernen-24-geht-das-einfacher-',version:3,pflicht:{lift:1,stossfeder:1},mindestLadeImpulse:3,offen:true}),
 L(25,'Eure Energiemaschine','Wähle eine Quelle und ein Ziel. Baue deine eigene Maschine und beschrifte ihr Diagramm.',[],BAUTEILE,[p('batterie',250,420,{id:'quelle'}),p('lampe',700,420,{id:'ziel'})],{unbegrenzt:true,frei:true,freieWahl:true,offen:true}),
];
// Dieselbe Murmel treibt erst das Rad an und fällt danach auf die gespannte Feder.
Object.assign(LEVELS[19],{titel:'20. Eine Murmel, zwei Antriebe',auftrag:'Treibe mit der Murmel das Schaufelrad an. Es spannt die Feder. Fange dieselbe Murmel dort auf und schieße sie zur Glocke.',fest:[g('quelle','murmelstart',500,150),glocke(1070,750)],loesung:[p('stossfeder',480,430),p('feder',446,560),p('rampe',800,612,{laenge:540,drehung:.18})]});
// Genau eine separat platzierte Murmel; Quellen und leere Antriebe erzeugen keine.
for(const level of LEVELS){
 level.einzelMurmel=true;level.ohneTrichter=true;
 const altMurmel=level.fest.find(g=>g.typ==='murmelstart');
 if(altMurmel)level.quelleTyp='kugel';
 level.fest=level.fest.filter(g=>!['fang','murmelstart'].includes(g.typ));
 level.loesung=level.loesung.filter(g=>g.typ!=='fang');
 const vorher=[...level.fest,...level.loesung];
 const murmelAufgabe=!!altMurmel||vorher.some(g=>['lift','feder','stossfeder'].includes(g.typ));
 const map=g=>g.typ==='stossfeder'?{...g,typ:'wasserrad',x:g.x+40,y:g.y+20}:g;
 level.fest=level.fest.map(map);level.loesung=level.loesung.map(map);
 level.kiste=level.kiste.filter(t=>!['fang','murmelstart'].includes(t)).map(t=>t==='stossfeder'?'wasserrad':t);
 if(level.pflicht?.stossfeder){level.pflicht.wasserrad=level.pflicht.stossfeder;delete level.pflicht.stossfeder;}
 level.auftrag=level.auftrag.replaceAll('Stoßfeder','Schaufelrad').replaceAll('Wasserrad','Schaufelrad').replace('auf den Teller der Schaufelrad','seitlich auf die Schaufeln').replace('um diese zu spannen','um es anzutreiben');
 if(murmelAufgabe){
  level.version=(level.version??1)+1;if(!level.kiste.includes('kugel'))level.kiste.push('kugel');
  const start=vorher.find(g=>['lift','feder'].includes(g.typ));
  const a=start?.drehung??0,sp=start?.spiegel?-1:1,dx=start?.typ==='lift'?17:70,dy=start?.typ==='lift'?93:-12;
  level.loesung.push(altMurmel?{id:altMurmel.id,typ:'kugel',x:altMurmel.x,y:altMurmel.y-18}:{typ:'kugel',x:start.x+dx*sp*Math.cos(a)-dy*Math.sin(a),y:start.y+dx*sp*Math.sin(a)+dy*Math.cos(a)});
 }
 delete level.zweiMurmeln;
}
// Rücklauf liegt unter der Austrittsseite des Schaufelrads.
{
 const l=LEVELS[23],rad=l.loesung.find(g=>g.typ==='wasserrad'),r=l.loesung.filter(g=>g.typ==='rampe')[1];
 rad.x=900;rad.y=300;Object.assign(r,{x:856.5,y:407,laenge:Math.hypot(237,34),drehung:Math.atan2(-34,237)});l.fest.find(g=>g.id==='akku').akkuKapazitaet=240000;
}
LEVELS[4].auftrag='Lass die Murmel eine Schaufel am Rad treffen. Nutze dessen Bewegung, damit der Lautsprecher erklingt.';
LEVELS[7].auftrag='Spanne mit der Handkurbel eine Feder. Bremse die abgeschossene Murmel, bis sie auf dem Bremsstück liegen bleibt oder langsam herausrollt. Achte darauf, wohin ihre Energie geht: Ab jetzt gehört die Umgebung zum Diagramm.';
LEVELS[6].titel='7. Heben, rollen, antreiben';LEVELS[6].auftrag='Hebe die Murmel mit der Handkurbel an und führe sie anschließend auf eine Schaufel des Rads.';
export const LEVEL_GRUPPEN=['Grundlagen','Murmel und Antrieb','Neue Übertragungswege','Energie speichern','Eigene Wege'];
// In den ersten Leveln geht es um die Kette selbst. Beim Bremsen in Level 8 wird sichtbar, dass Energie die Kette verlässt.
// Von da an gehört die Umgebung immer dazu: in der Werkstatt, im Diagramm und beim zweiten Stern.
export const UMGEBUNG_AB=8;
for(const level of LEVELS)level.umgebung=level.nr>=UMGEBUNG_AB;
