// Platzierbare Werkstattteile. Automatische Diagramm-Zwischenschritte gehören
// nicht in die Kiste (z.B. Auftrieb oder die bereits bewegte Murmel).
export const TEILE_GRUPPEN = [
  {name:'Antrieb & Strom',teile:['kurbel','batterie','motor','generator']},
  {name:'Licht & Schall',teile:['sonne','lampe','solarzelle','lautsprecher']},
  {name:'Wärme',teile:['kerze','heizplatte','wasser']},
  {name:'Luft',teile:['windrad']},
  {name:'Wasser',teile:['pumpe','hochbehaelter','wasserrad']},
  {name:'Murmelbahn',teile:['kugel','lift','feder','rampe','bremse','glocke']},
];
export const BAUTEILE = TEILE_GRUPPEN.flatMap(g=>g.teile);

// Jede Entscheidung bezieht sich auf eine Funktion in der Spielebene,
// nicht darauf, ob sich die Zeichnung technisch transformieren lässt.
const werkzeug=(spiegelbar,drehbar,grund)=>({spiegelbar,drehbar,grund});
export const BAUTEIL_WERKZEUGE = {
  kugel: werkzeug(false,false,'Eine einzelne Murmel wird auf Schiene, Feder oder Aufzug platziert.'),
  batterie: werkzeug(false,false,'Kabelanschlüsse sind von allen Seiten erreichbar.'),
  kurbel: werkzeug(false,false,'Der Riemen greift an der mittigen Achse an.'),
  sonne: werkzeug(false,false,'Die Sonne strahlt nach allen Seiten.'),
  kerze: werkzeug(false,false,'Flamme und Auftrieb wirken nach oben.'),
  motor: werkzeug(true,false,'Spiegeln setzt die Riemenachse auf die andere Seite.'),
  generator: werkzeug(true,false,'Spiegeln setzt die Riemenachse auf die andere Seite.'),
  lampe: werkzeug(true,true,'Der Lampenkopf richtet das Licht aus.'),
  solarzelle: werkzeug(false,false,'Die Solarfläche dreht sich von selbst zum Licht.'),
  lautsprecher: werkzeug(false,false,'Schall hat hier kein richtungsabhängiges Ziel.'),
  windrad: werkzeug(true,true,'Das Rad erzeugt oder empfängt Wind; Drehen richtet den Luftstrom aus.'),
  heizplatte: werkzeug(false,false,'Die Kontaktfläche für den Wasserbecher liegt oben.'),
  wasser: werkzeug(false,false,'Der offene Becher bleibt aufrecht.'),
  pumpe: werkzeug(false,false,'Mittige Achse und Steigleitung nach oben.'),
  hochbehaelter: werkzeug(false,false,'Einlass oben, Ablauf unten; der Behälter bleibt aufrecht.'),
  wasserrad: werkzeug(true,false,'Spiegeln wechselt die Seite des Wassereinlasses.'),
  feder: werkzeug(true,true,'Die Ausrichtung bestimmt die Abschussrichtung der Murmel.'),
  lift: werkzeug(true,false,'Spiegeln wechselt die Ausrollseite; der Hub bleibt senkrecht.'),
  rampe: werkzeug(false,true,'Das Gefälle ist veränderbar; Spiegeln ändert die symmetrische Schiene nicht.'),
  bremse: werkzeug(false,true,'Das Gefälle ist veränderbar; beide Enden sind gleichwertig.'),
  glocke: werkzeug(false,false,'Die Glocke hängt aufrecht und wird durch einen Treffer ausgelöst.'),
};

export function normalisiereAusrichtung(g){
  const w=BAUTEIL_WERKZEUGE[g.typ];let geaendert=false;
  if(w?.spiegelbar===false&&g.spiegel){g.spiegel=false;geaendert=true;}
  if(w?.drehbar===false&&g.drehung){g.drehung=0;geaendert=true;}
  return geaendert;
}
