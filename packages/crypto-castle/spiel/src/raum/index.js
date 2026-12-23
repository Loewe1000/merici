// Sammelstelle aller begehbaren Rätsel. Jede Paketdatei exportiert RAUM = { kennung: [make, platz] } (Raumrätsel, main.js ruft R.add)
// und ORTE = { kennung: [make, platz] } (Apparate mit Kamerafahrt, mech/placement.js stellt sie auf).
// und PULTE = { kennung: [eintrag, platz] } (Schreibpulte mit Walzen, Aufbau in mech/blattpult.js).
// make(ctx) und platz sind oben in raum.js beschrieben.
import * as binaerplatz from './binaerplatz.js';
import * as halle from './halle.js';
import * as hof from './hof.js';
import * as gewoelbe from './gewoelbe.js';
import * as fahrten from './fahrten.js';
import * as pruefen from './pruefen.js';
import * as finale from './finale.js';
import * as laden from './laden.js';
const PAKETE = [binaerplatz, halle, hof, gewoelbe, fahrten, pruefen, finale, laden];
const alle = was => Object.assign({}, ...PAKETE.map(p => p[was] || {}));
export const RAUM = alle('RAUM'), ORTE = alle('ORTE'), PULTE = alle('PULTE');
