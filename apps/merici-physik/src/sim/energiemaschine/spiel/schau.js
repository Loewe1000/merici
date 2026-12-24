// Schaumaschine: eine einzige lange Kette durch fast alle Wandler des Spiels.
// Sie gehört nicht zur Levelauswahl und läuft nur über die versteckte Adresse
// index.html#schau – dort ohne Bedienleiste, nur die Spielfläche.
const g=(id,typ,x,y,extra={})=>({id,typ,x,y,...extra});

// Murmelkreislauf: Der Aufzug gibt oben frei, eine flache Schiene führt seitlich auf das
// Schaufelrad – so dreht es in die Laufrichtung der Murmel –, eine zweite bringt dieselbe
// Murmel zurück in die Aufnahme des Aufzugs. Dieselbe Murmel läuft immer weiter im Kreis.
const LIFT=[740,780];
const RAD=[LIFT[0]+360,LIFT[1]-20];
// Rücklauf: von unterhalb des Schaufelrads schräg hinunter bis unter die Aufnahme.
const ZUR_A=[LIFT[0]+38,LIFT[1]+124],ZUR_B=[RAD[0]+60,RAD[1]+60];
const ZUR_M=[(ZUR_A[0]+ZUR_B[0])/2,(ZUR_A[1]+ZUR_B[1])/2];
const mitte=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,{laenge:Math.hypot(q[0]-p[0],q[1]-p[1]),drehung:Math.atan2(q[1]-p[1],q[0]-p[0])}];

export const SCHAU={
 id:'schau',nr:0,titel:'Schaumaschine',
 auftrag:'Eine einzige Energiekette läuft durch Muskelkraft, Licht, Wasser, Wärme, Wind und einen Murmelkreislauf bis zum Lautsprecher.',
 quelle:'kurbel',ziel:'lautsprecher',version:1,schau:true,einzelMurmel:true,ohneTrichter:true,
 // Hinter dem Schaufelrad liegen noch sieben Stationen. Der Schwung einer Runde muss bis zum Lautsprecher reichen.
 stossFaktor:2,stossGrenze:16,
 fest:[
  // Muskelkraft → Strom → Licht → Strom → Bewegung
  g('kurbel','kurbel',170,300),
  g('gen1','generator',430,300),
  g('lampe','lampe',700,300,{drehung:.21}),
  g('solar','solarzelle',980,330),
  g('motor1','motor',1240,300),
  // Bewegung → Wasser im Hochbehälter → Bewegung → Strom
  g('pumpe','pumpe',1480,330),
  g('tank','hochbehaelter',1480,110),
  g('rad','wasserrad',1810,290),
  g('gen2','generator',2080,300),
  // Strom → Wärme → Aufwind → Wind → Strom → Bewegung
  g('heiz','heizplatte',1600,760),
  g('windrad','windrad',1600,560),
  g('gen3','generator',1300,570),
  g('motor2','motor',800,980),
  // Bewegung → Höhe → Murmel im Kreis → Schaufelrad → Strom
  g('lift','lift',...LIFT),
  g('hinweg','rampe',LIFT[0]+169,LIFT[1]-76.5,{laenge:Math.hypot(262,83),drehung:Math.atan2(83,262)}),
  g('schaufel','wasserrad',...RAD),
  g('rueckweg','rampe',...mitte(ZUR_M,ZUR_B)),
  // Ohne Bremse prallt die Murmel zu schnell an die Gabel des Aufzugs und fällt daneben.
  g('bremse','bremse',...mitte(ZUR_A,ZUR_M)),
  g('kugel','kugel',LIFT[0]+17,LIFT[1]+93),
  g('gen4','generator',1250,760),
  // Strom → Bewegung → Luftstrom → Bewegung → Strom → Schall
  g('motor3','motor',1350,900),
  g('windrad2','windrad',1560,900),
  g('windrad3','windrad',1900,888),
  g('gen5','generator',2130,900),
  g('lautsprecher','lautsprecher',2320,1060),
 ],
 kiste:[],loesung:[],
 // Die Kette ist vorgegeben; nichts hängt an zufälligen Abständen.
 bindungen:[['kurbel','gen1'],['gen1','lampe'],['lampe','solar'],['solar','motor1'],
  ['motor1','pumpe'],['pumpe','tank'],['tank','rad'],['rad','gen2'],['gen2','heiz'],
  ['windrad','gen3'],['gen3','motor2'],['motor2','lift'],
  ['schaufel','gen4'],['gen4','motor3'],['motor3','windrad2'],['windrad2','windrad3'],
  ['windrad3','gen5'],['gen5','lautsprecher']],
};
