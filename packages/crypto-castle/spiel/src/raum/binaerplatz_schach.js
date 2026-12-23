// Schachfeld (schach) auf der Fläche des Kugelfelds: 64 Doppelfiguren, schwarz spitz = 1, weiß rund = 0. Stufe 1, von oben gesehen: Eine Figur ist gekippt, die Paritäten verraten welche.
// Stufe 2 am zehnseitigen Brunnen im Dezimalhof: In Zeile 7 steht jetzt die richtige Ziffer, diese Seite drücken. Dahinter öffnet sich das Fach mit dem Frachtbrief (fund2).
import * as THREE from 'three';
import { Kit } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { F as SCHRIFT } from '../content.js';
import { FELD, RICHTIG, STEIN, lies, pruefeFeld, pruefeStein } from './binaerplatz_regeln.js';
import { MITTE, SUED, DICK, SOCKEL, OBEN, platz, boden, liegt, zettel } from './binaerplatz_feld.js';

const [MX, , MZ] = MITTE, BX = -3.9 - MX, BZ = -21 - MZ, WINKEL = n => n * Math.PI / 5; // Brunnen; Seite 0 zeigt nach Süden, weiter gegen den Uhrzeigersinn von oben gesehen nach Osten
const FY = DICK + SOCKEL - 0.43 - 0.008; // die Figuren drehen sich um ihre Mitte, die untere Hälfte steckt im Sockel
const SCHIEFER = '#1d2226', MARKEN = [{ text: '', kurz: '', fg: '#f3d797' }, { text: 'gerade', kurz: 'g', fg: '#dfe9ee' }, { text: 'ungerade', kurz: 'u', fg: '#ff9f7c' }]; // eigene Notizen: Kreide auf Schiefer
export function schach(C) {
  const { E } = C, k = C.bau, sin = Math.sin, cos = Math.cos;
  let dran = false, gewendet = false, welle = -1, feldGut = false, warte = 0;
  const frei = () => gewendet && welle < 0;

  // Figuren: Taille in der Mitte, oben rund und weiß oder spitz und schwarz
  const fig = new Kit(); fig.lathe([[0.001, 0.4], [0.05, 0.395], [0.1, 0.36], [0.128, 0.29], [0.115, 0.22], [0.07, 0.17], [0.075, 0.12], [0.125, 0.07], [0.135, 0.0]].reverse(), 16, MAT.white, { tint: 1.12 }); fig.at(0, 0, 0, Math.PI).lathe([[0.001, 0.46], [0.03, 0.38], [0.075, 0.2], [0.1, 0.13], [0.075, 0.11], [0.08, 0.09], [0.13, 0.05], [0.137, 0.0]].reverse(), 16, MAT.slate, { tint: 0.32 });
  const F = C.raster({ name: 'figuren', modus: 'wenden', kit: fig, kuhlen: false, abstand: 1, pos: [0, FY, 0], ry: SUED, start: FELD, was: 'Figur', klang: 'wood', fest: () => !frei() || feldGut });

  // Merktafeln am Rand, nur im Blick von oben: rechts je Zeile, unten je Spalte. Ein Klick wechselt zwischen leer, gerade und ungerade. Geprüft wird nur, ob die eine ungerade Zeile und Spalte gefunden sind
  const merk = new Uint8Array(16), orte = Array.from({ length: 16 }, (_, n) => (n < 8 ? [boden(0, n)[0], 5.75, 2.2, 0.66] : [-4.95, n - 11.5, 0.9, 0.6])), tk = new Kit(), was = n => (n < 8 ? `Zeile ${n + 1}` : `Spalte ${n - 7}`);
  const L = orte.map((o, n) => ({ text: '', ...liegt(tk, ...o, n) })), tafeln = C.netz(tk), schrift = C.schilder(L), text = n => (feldGut ? (n > 7 ? String(n - 7) : (n > 6 ? 'Prüfzeile' : n === 6 ? '?' : String(lies(RICHTIG).charCodeAt(n)))) : n < 8 ? MARKEN[merk[n]].text : `${n - 7}${merk[n] ? ' ' + MARKEN[merk[n]].kurz : ''}`);
  const maleMerk = n => { const m = MARKEN[feldGut ? 0 : merk[n]]; Object.assign(L[n], { fg: feldGut && n < 8 ? '#ffd98a' : m.fg, bg: SCHIEFER, schrift: feldGut || !merk[n] ? undefined : SCHRIFT.hand }); schrift.setze(n, text(n) + (L[n].text === text(n) ? '\u200b' : '')); }, meldeMerk = () => C.melde('merk', feldGut || [...merk].every((v, n) => (v === 2) === (n === 6 || n === 13)));
  const merke = () => { for (let n = 0; n < 16; n++) maleMerk(n); meldeMerk(); };
  orte.forEach(([x, z, w, h], n) => C.kasten([h, 0.12, w], [x, 0.06, z], { im: 'feld', label: () => (frei() && !feldGut ? `${was(n)}: ${MARKEN[(merk[n] + 1) % 3].text || 'nichts'} notieren` : null), use() { merk[n] = (merk[n] + 1) % 3; maleMerk(n); meldeMerk(); C.klang('wood', [x, 0.2, z], { rate: 1.3, vol: 0.5 }); C.merke(); } }));
  C.teil('merk', { save: () => [...merk], load: v => { for (let n = 0; n < 16; n++) merk[n] = +(v?.[n] || 0) % 3; merke(); } }); merke(); const zeigMerk = v => { tafeln.visible = schrift.netz.visible = v; }; zeigMerk(false);
  E.light({ position: new THREE.Vector3(MX - 2.5, 5.5, MZ), color: new THREE.Color(0xffe2b8), intensity: 26, distance: 16, decay: 1.2, owner: tafeln, steady: true, vor: 30 }); // Licht zum Zählen, nur im Blick von oben
  // Zeile 7 leuchtet, sobald das Feld stimmt: Ihre ersten sieben Figuren sind das Zeichen
  const gold = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.94).rotateX(-Math.PI / 2).rotateY(SUED), new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.4, depthWrite: false })); gold.position.set(boden(0, 6)[0], 0.075, -0.5); gold.userData.dyn = gold.userData.noOutline = gold.userData.noAO = true; gold.raycast = () => {}; gold.visible = false; C.root.add(gold);
  const lern = zettel(C, 'lern_paritaet', { ...platz.aushang(0, 0.53), w: 0.74 });

  // Brunnen: auf dem Rand über jeder Seite ein Druckstein mit ihrer Ziffer
  const kn = new Kit(); kn.box(0.66, 0.16, 0.42, MAT.white, { y: 0.02, topX: 0.3, topZ: 0.18, tint: 0.95, seed: 3 }); const RI = 1.68, steine = new THREE.Group(); C.root.add(steine);
  const druck = Array.from({ length: 10 }, (_, n) => { const a = WINKEL(n), g = new THREE.Group(); g.position.set(BX + sin(a) * RI, 0.8, BZ + cos(a) * RI); g.rotation.y = a; steine.add(g); C.netz(kn, { an: g }); const z = C.schilder([{ text: String(n), w: 0.36, h: 0.36, x: 0, y: 0.103, z: 0, rx: -Math.PI / 2, ry: -a, fg: '#3a1c0c' }]).netz; g.add(z);
    C.kasten([0.98, 0.7, 0.75], [g.position.x, 0.62, g.position.z], { im: 'brunnen', label: () => (feldGut ? `Seite ${n} drücken` : null), use: () => druecke(n), umriss: () => [g.children[0]] }, { ry: a }); C.nenne('druck' + n, g.children[0]); return g; });
  const druecke = n => { const g = druck[n], o = g.position.toArray(), r = pruefeStein(n); C.klang('stone', o, { rate: 0.8 }); C.fahre(C.ruhig ? 0.2 : 0.6, q => (g.position.y = 0.8 - 0.09 * sin(q * Math.PI)), () => (g.position.y = 0.8)); if (!C.pruefung(r)) gurgeln(); };
  // Fach unter der Ziffer von Seite 7, das sich nach dem Lösen herausschiebt. Darin lehnt der Frachtbrief
  const fa = new THREE.Group(), fk = new Kit(), wf = WINKEL(STEIN); fk.box(0.66, 0.22, 0.07, MAT.merlon, { y: -0.09, z: 0.035, seed: 5, tint: 1.05 }).box(0.56, 0.03, 0.6, MAT.wood, { y: -0.15, z: -0.3 }); for (const s of [-1, 1]) fk.box(0.03, 0.16, 0.6, MAT.wood, { x: s * 0.265, y: -0.08, z: -0.3 });
  fa.rotation.y = wf; C.root.add(fa); C.netz(fk, { an: fa }); const fach = q => { fa.visible = q > 0; const r = 1.6 + 0.62 * q; fa.position.set(BX + sin(wf) * r, 0.45, BZ + cos(wf) * r); }; fach(0);
  if (E.dran('fund2')) { const brief = E.doc('fund2', { x: 0, y: 0.15, z: -0.2, rx: -0.5, w: 0.46, parent: fa }); E.onSolve('strich', () => { brief.visible = false; }); } // das Pult hat ihn dann ausgewertet

  // Wasser versiegt: Strahl für Strahl
  let strahl = null; const wasser = n => { strahl ||= C.scene.getObjectByName('wasserstrahl'); if (strahl) { const voll = strahl.geometry.index ? strahl.geometry.index.count : strahl.geometry.attributes.position.count; strahl.geometry.setDrawRange(0, voll * n / 5); strahl.visible = n > 0; } };
  const gurgeln = () => { C.klang('organ', [BX, 1, BZ], { vol: 0.3, rate: 0.4 }); for (let i = 0; i < 4; i++) C.nach(i * 0.22, () => C.fx.burst('water', C.welt([BX + sin(i * 1.7) * 0.9, 0.7, BZ + cos(i * 1.7) * 0.9]), { scale: 0.7 })); };
  const klick = () => frei(), blickFeld = C.sitz({ name: 'feld', titel: 'Schachfeld', label: () => (!klick() ? null : feldGut ? 'Zeile 7 noch einmal ansehen' : 'Das Schachfeld von oben ansehen'), ...OBEN, huelle: [[10.4, 0.5, 13.8], [-0.7, 0.22, 0.2]], hinein: () => zeigMerk(true), hinaus: () => zeigMerk(false), nachher: false,
    knoepfe: () => (feldGut ? [{ text: 'Zum Brunnen', haupt: true, tu: () => blickFeld.zu() }] : [{ text: 'Prüfen', haupt: true, tu: pruefe }, { text: 'Von vorn', tu: () => C.zurueck() }]) }); C.nenne('feld', blickFeld.ziel.netz);
  const blickBrunnen = C.sitz({ name: 'brunnen', titel: 'Brunnen mit zehn Seiten', klick: [[4.4, 1.9, 4.4], [BX, 0.95, BZ]], label: () => (feldGut ? 'Den Brunnen von oben ansehen' : null), kamera: [BX, 7.4, BZ + 1.9], blick: [BX, 0.6, BZ + 0.05], fov: 40, nachher: 4.6,
    frage: () => ({ text: 'Was sagt die Nachricht vom Schachfeld? Tu, was dort steht.', format: 'Schlag die Nummern in der ASCII-Tabelle nach. Zeile 7 liest du auf dem Feld.' }) }); C.nenne('brunnen', blickBrunnen.ziel.netz);
  function pruefe() { const r = pruefeFeld(F.muster()), a = platz.hebel?.arm; if (a) { const x0 = a.rotation.x; C.klang('lever', a.position.toArray()); C.fahre(0.7, q => (a.rotation.x = x0 - 1.2 * sin(q * Math.PI))); } if (!r.ok) { klappern = 1; C.pruefung(r); } else gut(); }
  function gut(still) { feldGut = true; gold.visible = true; merke(); C.melde('feld', true); if (still) return; C.merke(); C.klang('magic', [0, 0.5, 0]); for (let i = 0; i < 7; i++) C.nach(i * 0.12, () => { const [x, z] = boden(i, 6); C.fx.burst('unlock', C.welt([x, 0.6, z]), { scale: 0.4 }); C.klang('chime', [x, 0.5, z], { vol: 0.5, rate: 0.8 + i * 0.08 }); }); C.say('Kolk', 'Jede Zeile und jede Spalte ist wieder gerade. Rechts stehen die ASCII-Nummern der Zeilen. Nur Zeile 7 musst du noch umrechnen.', 8); }
  let klappern = 0; const zu = v => { steine.visible = v; };

  const sicht = v => { F.group.visible = v; if (platz.kugelfeld) platz.kugelfeld.group.visible = !v; }, blaetter = v => { for (const g of platz.rolle) if (g) g.visible = !v && g.children.length > 0; lern.visible = v; };
  const stell = v => { gewendet = platz.gewendet = v; platz.platten.stell(+v); sicht(v); F.group.position.y = FY; };
  function wenden() { // Windstoß, die Platten drehen sich in einer Welle von den Feuern her, dann steigen die Figuren aus den Sockeln
    gewendet = platz.gewendet = true; welle = 0; if (platz.kugelfeld) platz.kugelfeld.leere(); if (platz.loesche) platz.loesche(); C.klang('wing', [2, 1.5, 0], { vol: 1, rate: 0.5 }); C.klang('gate', [0, 0, 0], { vol: 0.6, rate: 0.9 }); C.merke(); for (let i = 0; i < 6; i++) C.nach(0.15 + i * 0.16, () => { C.fx.burst('dust', C.welt([3.2 - i * 1.3, 0.2, sin(i * 2.2) * 3]), { scale: 1.3 }); C.klang('stone', [3 - i, 0, 0], { rate: 0.6 + i * 0.05 }); }); }
  stell(false); zu(false); blaetter(false);
  return { v: 6, solveDelay: 0.6, wo: () => (feldGut ? 'Der Brunnen im Dezimalhof wartet auf die Seite aus Zeile 7.' : 'Auf dem Binärplatz hat der Wind eine Figur umgedreht.'),
    update(dt) {
      if ((warte -= dt) <= 0) { warte = 0.4; dran = C.zustand === 'aktiv'; if (dran && !gewendet) { const d = Math.hypot(C.P.x - MX, C.P.z - MZ); if (d < 12 || C.R.items.get('schach').test) wenden(); } }
      if (welle >= 0) { const D = platz.platten.dauer; welle += dt * (C.ruhig ? 3 : 1); if (welle < D) platz.platten.welle(welle); else { if (!F.group.visible) { platz.platten.stell(1); sicht(true); E.shadowDirty = 3; } const q = Math.min(1, (welle - D) / 0.9), e = 1 - (1 - q) ** 3; F.group.position.y = FY - 0.5 * (1 - e); if (q >= 1) { welle = -1; F.group.position.y = FY; C.klang('wood', [0, 0.5, 0], { rate: 0.8 }); } } }
      if (klappern > 0) { klappern = Math.max(0, klappern - dt); F.group.position.y = FY + (C.ruhig ? 0 : Math.abs(sin(klappern * 34)) * 0.03 * klappern); }
    },
    save: () => ({ gewendet, feldGut }), load(d) { if (d?.gewendet) stell(true); if (d?.feldGut) { F.lade(RICHTIG, true); gut(true); } else merke(); }, zurueck: merke, setWartet(an) { zu(!an); blaetter(!an); },
    setSolved(still) { stell(true); welle = -1; zu(true); blaetter(true); F.lade(RICHTIG, true); gut(true); gold.visible = false; if (still) { wasser(0); fach(1); return; }
      const o = [BX + sin(wf) * 1.9, 0.6, BZ + cos(wf) * 1.9]; for (let i = 1; i <= 5; i++) C.nach(i * 0.3, () => { wasser(5 - i); C.klang('hit', [BX, 1, BZ], { vol: 0.3, rate: 1.5 - i * 0.12 }); C.fx.burst('water', C.welt([BX + sin(i * 1.26) * 1.2, 0.7, BZ + cos(i * 1.26) * 1.2]), { scale: 0.8 }); });
      C.nach(1.6, () => { C.klang('gate', o, { rate: 0.8 }); C.fx.burst('dust', C.welt(o), { scale: 0.8 }); C.fahre(C.ruhig ? 0.01 : 1.6, q => fach(Math.max(0.01, 1 - (1 - q) ** 3)), () => { C.klang('chime', o); C.fx.burst('unlock', C.welt([o[0], 0.8, o[2]]), { scale: 0.8 }); }); }); },
    setUnbenutzt() { stell(false); zu(false); blaetter(false); zeigMerk(false); },
    vormachen(teil) { if (!frei()) return; if (teil === 'zeile7') return; F.lade(RICHTIG); }, testSolve: async () => { const W = s => new Promise(r => setTimeout(r, s * 1000)); for (let i = 0; i < 60 && !frei(); i++) await W(0.1); if (!gewendet) stell(true); if (!feldGut) { F.lade(RICHTIG); await W(1.2); pruefe(); await W(0.8); } druecke(STEIN); await W(1.5); }, probe: { F, C, merk, pruefe, druecke, frei, wenden, blickFeld, blickBrunnen } };
}
