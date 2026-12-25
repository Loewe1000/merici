import {BAUTEIL_WERKZEUGE} from './bauteile.js';
// Energiearten, Geräte, Sprites und Levels der Demo.
// Alle Teile hängen an einer Rückwand ohne Positionsraster,
// Verbindungen ergeben sich aus der Lage der Anschlüsse.

export const ENERGIE = {
  strahlung:  { name: 'Strahlungsenergie',   farbe: '#ff9f43' },
  elektrisch: { name: 'elektrische Energie', farbe: '#ffe066' },
  bewegung:   { name: 'Bewegungsenergie',    farbe: '#4dd8ff' },
  thermisch:  { name: 'thermische Energie',  farbe: '#ff5c7a' },
  hoehe:      { name: 'Höhenenergie',        farbe: '#8c9bff' },
  spann:      { name: 'Spannenergie',        farbe: '#2fe0c0' },
  chemisch:   { name: 'chemische Energie',   farbe: '#8cff6a' },
  schall:     { name: 'Schallenergie',       farbe: '#ff4fd8' },
};

// Übertragungswege: wie die abgegebene Energie das nächste Gerät erreicht.
//   kabel  – zum nächsten freien Stromanschluss, beliebig weit
//   aufwind – aufsteigende Luft zum Gerät direkt darüber
//   oben   – gepumptes Wasser zum Gerät direkt darüber
//   riemen – Band zum nächsten freien Rad in Reichweite
//   strahl – Licht geradeaus nach rechts bis zum ersten Gerät
//   wind   – Luftstrom geradeaus nach rechts bis zum ersten Gerät
//   seil   – Seil nach oben zum Gerät direkt darüber
//   kugel  – bewegter Körper, trifft erst beim tatsächlichen Kontakt
export const WEGE = {
  kabel:  { name: 'Kabel',       als: 'über ein Kabel' },
  aufwind:{ name: 'Aufsteigender Luftstrom', als: 'durch einen aufsteigenden Luftstrom' },
  oben:   { name: 'Wasser', als: 'mit Wasser von der Pumpe' },
  riemen: { name: 'Riemen',      als: 'über einen Riemen' },
  strahl: { name: 'Lichtstrahl', als: 'als Licht' },
  wind:   { name: 'Luftstrom',   als: 'als Luftstrom' },
  seil:   { name: 'Seil',        als: 'über ein Seil' },
  kugel:  { name: 'Kugel',       als: 'durch die Kugel' },
};

// info: Kurztext in der Teilekiste (Tonfall wie im Original)
export const INFO = {
  generator:    'Riemen → Kabel',
  motor:        'Kabel → Riemen',
  pumpe:        'Riemen → Wasser ↑',
  wasserrad:    'Wasser ↓ · Riemen →',
  sonne:        'Licht nach allen Seiten',
  kerze:        'Erwärmt Luft ↑',
  ventilator:   'Kabel → Luftstrom →',
  windrad:      'Riemen ↔ Luftstrom',
  lautsprecher: 'Kabel → Schall',
  solarzelle:   'Licht → Kabel',
  lampe:        'Kabel → Licht →',
};

// nimmt/gibt: Energieart hinein/heraus · eingang: über welchen Weg die Energie ankommen muss
// ein/aus: Anschluss relativ zur Mitte · scheibe: Radius der Riemenscheibe am Anschluss
// weg: wie die Energie abgegeben wird · warm: wird warm (abknickender Pfeil)
// speicher/speichert: Energiespeicher und darin gespeicherte Energieart · box: Breite, Höhe
export const GERAETE = {
  batterie:     { name: 'Akku',         nimmt: 'elektrisch', eingang:'kabel', ein:[-34,0],         gibt: 'elektrisch', weg: 'kabel',  aus: [34, 0],   box: [70, 100],  speicher: true, speichert: 'chemisch' },
  // Die Sonne ist die Quelle der Kette. Ihr Licht geht nach allen Seiten; eine Solarzelle braucht nur freie Sicht.
  sonne:        { name: 'Sonne',        nimmt: null,         gibt: 'strahlung',  weg: 'strahl',  aus: [0, 0],    box: [104, 104] },
  kerze:        { name: 'Kerze',        nimmt: null,         gibt: 'thermisch',  weg: 'aufwind', aus: [0, -54],  box: [64, 108],  speicher: true, speichert: 'chemisch' },
  // Automatischer Zwischenschritt im Diagramm; kein Teil aus der Kiste.
  luft:         { name: 'Erwärmte Luft · Auftrieb', nimmt: 'thermisch', gibt: 'bewegung', box: [70, 90], warm: true },
  generator:    { name: 'Generator',    nimmt: 'bewegung',   eingang: 'riemen', gibt: 'elektrisch', weg: 'kabel',  ein: [-22, 0],  aus: [52, 0],   scheibe: 14, box: [110, 76],  warm: true },
  lampe:        { name: 'Lampe',        nimmt: 'elektrisch', eingang: 'kabel',  gibt: 'strahlung',  weg: 'strahl', ein: [-30, 44], aus: [26, -30], box: [70, 110],  warm: true },
  solarzelle:   { name: 'Solarzelle',   nimmt: 'strahlung',  eingang: 'strahl', gibt: 'elektrisch', weg: 'kabel',  ein: [-40, -10], aus: [50, 30], box: [110, 100], warm: true },
  motor:        { name: 'Elektromotor', nimmt: 'elektrisch', eingang: 'kabel',  gibt: 'bewegung',   weg: 'riemen', ein: [-48, 12], aus: [24, 0],   scheibe: 12, box: [100, 70],  warm: true },
  feder:        { name: 'Startfeder',        nimmt: 'bewegung',   eingang: 'riemen', gibt: 'bewegung',   weg: 'kugel',  ein: [-50, 0],  aus: [70, -12], scheibe: 12, box: [180, 60],  speicher: true, speichert: 'spann', warm: true },
  glocke:       { name: 'Glocke',       nimmt: 'bewegung',   eingang: 'kugel',  gibt: 'schall',     weg: null,     ein: [0, 0],    box: [100, 220] },
  pumpe:        { name: 'Pumpe',        nimmt: 'bewegung',   eingang: 'riemen', gibt: 'hoehe',      weg: 'oben',   ein: [0, 4], aus: [0, -52],  scheibe: 12, box: [90, 104], warm: true },
  wasserrad:    { name: 'Wasserrad',    nimmt: 'hoehe',      eingang: 'oben',   gibt: 'bewegung',   weg: 'riemen', ein: [0, -50],  aus: [0, 0],   scheibe: 14, box: [100, 104], warm: true },
  ventilator:   { name: 'Ventilator',   nimmt: 'elektrisch', eingang: 'kabel',  gibt: 'bewegung',   weg: 'wind',   ein: [-40, 50], aus: [50, -20], box: [100, 124], warm: true },
  windrad:      { name: 'Windrad',      nimmt: 'bewegung',   eingang: 'wind', eingaenge:['wind','aufwind','riemen'], gibt: 'bewegung',   weg: 'riemen', ein: [-46, -12], aus: [0, -12],  scheibe: 12, box: [100, 116], warm:true },
  lautsprecher: { name: 'Lautsprecher', nimmt: 'elektrisch', eingang: 'kabel',  gibt: 'schall',     weg: null,     ein: [-40, -20], box: [82, 112], warm: true },
};


Object.assign(GERAETE, {
  kugel:{name:'Murmel',gibt:'bewegung',weg:'kugel',aus:[0,0],box:[26,26],speicher:true,speichert:'hoehe'},
  stossfeder:{name:'Stoßfeder',nimmt:'bewegung',eingang:'kugel',ein:[0,-42],gibt:'bewegung',weg:'riemen',aus:[40,20],scheibe:14,box:[140,150],speicher:true,speichert:'spann',warm:true},
  murmelrad: {name:'Murmelrad',nimmt:'bewegung',eingang:'kugel',ein:[-35,-20],gibt:'bewegung',weg:'riemen',aus:[0,0],scheibe:14,box:[100,110],warm:true},
  // Im Diagramm ist der Mensch die Quelle: Seine chemische Energie treibt die Kurbel an.
  kurbel: {name:'Handkurbel',diagrammName:'Mensch an der Handkurbel',gibt:'bewegung',weg:'riemen',aus:[0,0],scheibe:30,box:[120,120],speicher:true,speichert:'chemisch'},
  murmelstart: {name:'Murmel',gibt:'bewegung',weg:'kugel',aus:[0,-18],box:[70,65],speicher:true,speichert:'hoehe',warm:true},
  murmel: {name:'Murmel',nimmt:'bewegung',gibt:'bewegung',box:[32,32],warm:true},
  rampe: {name:'Schiene',box:[260,24],passiv:true},
  kurve: {name:'Schiene',box:[260,130],passiv:true},
  bremse: {name:'Bremsstück',box:[260,24],passiv:true,warm:true},
  fang: {name:'Trichter',nimmt:'bewegung',eingang:'kugel',ein:[0,-20],box:[110,90],warm:true},
  lift: {name:'Aufzug',nimmt:'bewegung',eingang:'riemen',ein:[-18.5,111.5],gibt:'bewegung',weg:'kugel',aus:[38,-130],scheibe:12.5,box:[100,300],warm:true},
  heizplatte: {name:'Heizplatte',nimmt:'elektrisch',eingang:'kabel',ein:[-45,5],gibt:'thermisch',weg:'kontakt',aus:[0,-22],box:[110,48],warm:true},
  wasser: {name:'Becher',nimmt:'thermisch',eingang:'kontakt',ein:[0,32],box:[75,90]},
  hochbehaelter: {name:'Wassertank',nimmt:'hoehe',eingang:'oben',ein:[0,-46],gibt:'bewegung',weg:'wasser',aus:[0,48],box:[100,110],speicher:true,speichert:'hoehe'},
  pumpwerk: {name:'Pumpe mit Hochbehälter',box:[100,110],speicher:true,speichert:'hoehe',warm:true},
});
// Vollständig geprüfte Werkzeugauswahl für jedes platzierbare Bauteil.
for(const [typ,{spiegelbar,drehbar}]of Object.entries(BAUTEIL_WERKZEUGE))Object.assign(GERAETE[typ],{spiegelbar,drehbar});
GERAETE.wasserrad.nimmt='bewegung';GERAETE.wasserrad.eingang='wasser';GERAETE.wasserrad.ein=[-30,-34];
Object.assign(WEGE,{kontakt:{name:'Kontakt',als:'durch Kontakt'},wasser:{name:'Wasserstrom',als:'mit strömendem Wasser'}});
Object.assign(INFO,{stossfeder:'Murmelstoß → Spannenergie → Welle',feder:'Welle → Spannenergie → Murmelabschuss',batterie:'Elektrisch laden · chemisch speichern · elektrisch abgeben',murmelrad:'Murmelstoß → Riemen · läuft aus',kurbel:'Muskel → Welle',murmelstart:'Höhenenergie → Bewegung',rampe:'Enden ziehen · frei neigen',kurve:'Mulde · frei drehen',bremse:'Bewegung → thermische Energie',fang:'Sammelt Murmeln · Auslass unten',lift:'Welle → Heben → Freigeben',heizplatte:'Kabel → warmes Wasser / Luft ↑',wasser:'Wird durch Kontakt erwärmt',hochbehaelter:'Füllen → Halten → Ablassen'});

// Die Werkstattgrafiken sind in comic-art.js als gemeinsame SVG-Bibliothek definiert.
// GERAETE.ein/aus gelten für beide Optiken.

// Bühne: 1600 × 640 Einheiten, Boden bei y = 580, Rückwand darüber
export const BUEHNE = { w: 2400, h: 1200, raster: 20 };

export { LEVELS } from './levels16.js';

// Dauer der einzelnen Schritte in Sekunden
export const DAUER = {
  station: { batterie: 0.5, sonne: 0.8, kerze: 0.8, generator: 0.6, lampe: 0.5, solarzelle: 0.5, motor: 0.6, feder: 1.4, glocke: 1.2, pumpe: 0.8, wasserrad: 0.8, ventilator: 0.7, windrad: 0.8, lautsprecher: 1.4 },
  weg: { kabel: 0.9, aufwind: 1.4, oben: 1.4, riemen: 0.6, strahl: 0.7, wind: 1.0, seil: 0.5, kugel: 3.0 },
};

export const nimmtWeg=(g,weg)=>(GERAETE[g.typ].eingaenge??[GERAETE[g.typ].eingang]).includes(weg);

Object.assign(GERAETE.wasserrad,{name:'Schaufelrad',box:[100,104],eingaenge:['wasser','kugel']});
INFO.wasserrad='Wasser oder Murmel → Welle';INFO.kugel='Eine Murmel pro Maschine';
