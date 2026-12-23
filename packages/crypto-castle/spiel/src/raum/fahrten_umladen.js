// Emils Umladetisch (mitm) in Kammer A: Man ist Emil. Die Lore hält zwischen Anna (Westen) und Bert (Osten) am eigenen Tisch. Alles geht im Sitz mit Knöpfen oder durch Anklicken. Regeln: fahrten_regeln.js (mitmFahrt).
// Ursprung: Welt 48 | −7 | −3,6. Die Lore fährt entlang x, man sitzt bei +z.
import * as THREE from 'three';
import { Kit } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { bahn, truhe, schloesser, schluessel } from './bahn.js';
import { mitmFahrt, BRIEF, BERT, EMIL } from './fahrten_regeln.js';
import { W, D, I, BRETT, weich, lage, warte, werk, damm, klappenhaus, zettelbrett, tisch, blaetter, laternen, blickfahrt, griffig, abfahrt, sagt, sprecher, bis } from './fahrten_teile.js';

const Y = 0.45, TZ = 1.06, TH = 0.8, MESSING = { fg: '#2b160a', bg: '#b08d54' }, ANFANG = { ph: 'bitte', mit: 0, geaendert: 0, probiert: 0 };
export function mitm(C) {
  const k = C.bau, E = C.E, WK = werk(C, 'umladetisch'); let st = { ...ANFANG }, sieg = false, tuer = false, dreht = false;
  damm(C, -5.45, 5.45, Y, { tief: 0 }); const H = { anna: klappenhaus(C, WK, 'anna', -4.2, 1, Y, { hoch: 2.15 }), bert: klappenhaus(C, WK, 'bert', 4.2, -1, Y, { hoch: 2.15 }) };
  tisch(C, { x: 0, z: TZ, b: 2.0, t: 0.5, h: TH }); zettelbrett(C, { x: -2.05, z: -0.98, b: E.dran('lern_mitm') ? 2.1 : 1.2, h: 1.0, mitte: 1.72, zettel: [['mitm_auftrag', E.dran('lern_mitm') ? -0.51 : 0, -0.02, 0.9], ['lern_mitm', 0.51, -0.02, 0.9]].filter(z => E.dran(z[0])), dach: false });
  const B = bahn(sprecher(C), { name: 'bahn', schienen: false, strecke: [[-5.3, Y, 0], [5.3, Y, 0]], halte: { start: 0.5, tisch: 5.3, ende: 10.1 }, start: 'tisch', geloest: 'ende', tempo: 2.6, taten: {
    sagt: () => 0.4, klappe: x => H[x.haus].tat(x.auf), packe(x) { if (x.was === 'schloss') { st.ph = 'schloss'; C.klang('metal', [4.2, 0.9, 0], { vol: 0.6 }); } else { st.ph = 'truhe'; st.mit = x.mit; st.geaendert = st.probiert = 0; C.klang('click', [0, 0.9, 0]); } szene(); return 0.7; } } });
  const last = B.ladeplatz({ name: 'last', nimmt: 'truhe', pos: [0, 0.368, -0.15] }), lager = [0, 1, 2, 3].map(i => C.platz({ name: 'lager' + i, pos: [-4.8 + i * 0.1, -2.2, 0], aus: () => true, fleck: 0 }));
  const T = truhe(C, { name: 'truhe', platz: lager[0], was: 'Annas Truhe', farbe: MAT.trunk, tragbar: false, einschliessen: true, innenNimmt: () => false }); B.truhen.truhe = T; T.sperre = true;
  // Pfosten auf der Lore: oben hängt das Schloss, an der Schnur darunter Berts Namensschild. Das Schild bleibt beim Tausch hängen
  { const q = new Kit(); q.box(0.05, 0.56, 0.05, D, { y: 0.28 }).box(0.16, 0.035, 0.03, I, { x: -0.07, y: 0.535, tint: 1.8 }).box(0.02, 0.05, 0.03, I, { x: -0.145, y: 0.56, tint: 1.8 }).box(0.16, 0.03, 0.16, D, { y: 0.015 }); C.netz(q, { an: B.lore, x: 0.02, y: 0.368, z: 0.42 }); }
  const haken = C.platz({ name: 'haken', pos: [-0.09, 0.75, 0.42], ry: -Math.PI / 2, an: B.lore, fleck: 0, aus: () => true }), schnur = C.platz({ name: 'schnur', pos: [-0.11, 0.525, 0.42], ry: -Math.PI / 2, an: B.lore, fleck: 0, aus: () => true }), P = [-0.68, -0.36, 0.5].map((x, i) => C.platz({ name: 'tisch' + i, pos: [x, TH, TZ + 0.04], aus: () => true })), probe = C.platz({ name: 'probe', pos: [0.03, 0.14, 0.42], ry: Math.PI, rx: 0.1, an: T.ding.obj, fleck: 0, aus: () => true });
  const [s614, s582] = schloesser(C, { art: 'schnapp', dinge: [{ name: 's614', zahl: EMIL, platz: P[0] }, { name: 's582', zahl: BERT, platz: lager[1] }] }), [k614] = schluessel(C, { dinge: [{ name: 'k614', zahl: EMIL, platz: P[1] }] });
  const sk = new Kit(); sk.box(0.3, 0.15, 0.018, W, { y: 0.077, seed: 3 }).box(0.31, 0.02, 0.022, I, { y: 0.15, tint: 1.6 }).box(0.008, 0.075, 0.008, MAT.hay, { x: -0.04, y: 0.19 }).box(0.008, 0.075, 0.008, MAT.hay, { x: 0.04, y: 0.19 }); const [schild] = C.satz({ name: 'schilder', kit: sk, art: 'schild', klang: 'holz', gewicht: 0.1, farbe: 0xb08d54, text: { w: 0.27, h: 0.125, y: 0.073, z: 0.0105, fg: '#2b160a', bg: '#c3a064' }, dinge: [{ name: 'schild', zeichen: 'BERT', was: 'das Namensschild „Bert“', titel: 'Namensschild „Bert“', platz: lager[3] }] });
  const [zettel] = blaetter(C, { b: 0.46, t: 0.3, hell: 0.5, dinge: [{ name: 'zettel', zeichen: 'SCHLOSS?', platz: B.ladeplatz({ name: 'post', pos: [0.05, 0.47, -0.1], rx: 0.75, aus: () => true }) }] }), zp = zettel.heim; for (const d of [zettel, schild]) d.sperre = true;
  // Annas Brief steigt beim Öffnen aus der Truhe und ist dann groß zu lesen
  const hub = new THREE.Group(); T.ding.obj.add(hub); { const q = new Kit(); q.box(0.96, 0.62, 0.012, MAT.white, { tint: 0.42 }); C.netz(q, { an: hub }); } const BS = C.schilder([{ text: BRIEF[0], w: 0.94, h: 0.6, x: 0, y: 0, z: 0.009, fg: '#170b04', bg: '#a8986c', schrift: 'Caveat, cursive' }]); hub.add(BS.netz); let hw = -1;
  const zeigB = v => { hw = v; hub.visible = v > 0.02; hub.position.set(0, 0.16 + 0.56 * weich(v), 0.05 + 0.16 * v); hub.rotation.x = -0.32 * v; hub.scale.setScalar(0.72 + 0.28 * v); }; zeigB(0);

  // ------------------------------------------------ Was gerade auf der Lore liegt
  const setz = (d, p) => { if (d.platz !== p) d.setze(p, true); }, zu = () => (T.schloss ? T.schloss.daten.zahl : null);
  function szene() {
    const tr = st.ph === 'truhe', sl = st.ph === 'schloss'; if (T.offen) T.deckel(false, true); for (const s of [s614, s582]) s.schliesse(true, true); setz(k614, P[1]); setz(zettel, st.ph === 'bitte' ? zp : lager[2]); setz(schild, sl ? schnur : schild.heim); BS.setze(0, BRIEF[0]);
    setz(s614, tr && st.mit === EMIL ? T.ueberwurf : P[0]); setz(s582, sl ? haken : !tr ? lager[1] : st.mit === BERT ? T.ueberwurf : P[2]); setz(T.ding, tr ? last : lager[0]); if (tr) T.schloss.schliesse(false, true);
  }
  const melden = () => { const t = st.ph === 'truhe'; C.melde('m1', t && st.mit === EMIL); C.melde('m2', t && !!st.geaendert); }, wandel = () => { melden(); C.merke(); };
  const fahre = () => { if (!ruhig()) return; if (T.offen) T.deckel(false); const r = mitmFahrt(st.ph, st.ph === 'schloss' ? { schloss: haken.ding.daten.zahl } : { schloss: zu(), geaendert: !!st.geaendert }); return abfahrt(C, B, r.liste, () => { if (r.ok) { C.solve(); return; } if (r.msg) sagt(C, 'Kolk', r.msg); wandel(); }); };

  // ------------------------------------------------ Handgriffe
  const ruhig = () => !B.laeuft && !tuer && !dreht && !sieg, am = d => ruhig() && (st.ph === 'schloss' ? d !== k614 : st.ph === 'truhe');
  function tausche() { if (!ruhig()) return; const [a, b] = haken.ding === s582 ? [s582, s614] : [s614, s582]; a.setze(a === s582 ? P[2] : P[0]); b.setze(haken); C.merke(); }
  function oeffne() { // Schlüssel 614 ins Schloss: Er dreht sich nur in 614
    if (!ruhig() || !T.zu) return; dreht = true; const passt = zu() === EMIL, v = T.schloss; k614.setze(probe); C.nach(0.75, () => { C.klang(passt ? 'key' : 'jam', [0, 1, 0.3]); if (passt) v.schliesse(true); });
    C.nach(1.35, () => { dreht = false; k614.setze(P[1]); if (passt) { v.setze(P[0]); T.deckel(true); if (!st.geaendert) sagt(C, 'Emil', '„Halte die Osttür verschlossen. Anna.“ Sieh an.'); } else { st.probiert = 1; sagt(C, 'Kolk', 'Gegen Berts Schloss bist du machtlos.'); } wandel(); });
  }
  function aendere() { if (!ruhig() || !T.offen) return; st.geaendert ^= 1; C.klang('paper', [0, 1.2, 0]); C.fahre(0.4, q => { hub.scale.y = 0.05 + 0.95 * Math.abs(1 - 2 * q); if (q > 0.5) BS.setze(0, BRIEF[st.geaendert]); }, () => zeigB(hw)); wandel(); }
  function schliesse(s) { if (!ruhig()) return; if (T.schloss) return; T.deckel(false); s.setze(T.ueberwurf); C.merke(); }
  const nochmal = () => { st = { ...ANFANG, ph: 'schloss' }; szene(); C.klang('metal', [0, 1, 0.3]); wandel(); }, klickSchloss = s => (st.ph === 'schloss' ? tausche() : s.platz === T.ueberwurf ? oeffne() : T.offen ? schliesse(s) : C.toast('Die Truhe ist zu.'));
  const text = s => { const z = s.daten.zahl; return st.ph === 'schloss' ? (haken.ding === s ? `Schloss ${z} von der Lore nehmen` : `Schloss ${z} an die Lore hängen`) : s.platz === T.ueberwurf ? `Schloss ${z} aufschließen` : T.offen ? `Truhe mit Schloss ${z} verschließen` : null; };
  const folgen = [...[s614, s582].map(s => griffig(C, s, [0.24, 0.26, 0.18], { immer: false, sonst: [0, TH, TZ], da: () => am(s), label: () => text(s), use: () => klickSchloss(s) })), griffig(C, k614, [0.26, 0.12, 0.28], { immer: false, da: () => am(k614) && T.zu, label: 'Mit Schlüssel 614 öffnen', use: oeffne })]; C.nenne('truhe', () => (T.ding.platz === last ? T.ding.obj : B.lore)); C.nenne('tisch', [48, -7 + TH, -3.6 + TZ]);
  C.kasten([0.96, 0.62, 0.02], [0, 0, 0.02], { label: () => (ruhig() && T.offen ? (st.geaendert ? 'OFFEN durch VERSCHLOSSEN ersetzen' : 'VERSCHLOSSEN durch OFFEN ersetzen') : null), use: aendere }, { an: hub });
  const knopf = (t, tu, mehr) => ({ text: t, tu, ...mehr });
  function knoepfe() {
    if (tuer || sieg || dreht || (st.ph === 'bitte' && !B.laeuft && !C.istDran('=lern'))) return []; if (B.laeuft) return [knopf('Schneller', () => B.vor(), { haupt: true })]; if (C.istDran('=lern')) return [knopf('Erklärung lesen', () => C.api.showDoc('lern_mitm'), { haupt: true })]; const los = knopf('Losschicken', fahre, { haupt: st.ph === 'schloss' ? haken.ding === s614 : !!st.geaendert && T.zu });
    if (st.ph === 'schloss') return haken.ding === s582 ? [knopf('Gegen dein Schloss 614 tauschen', tausche), knopf('So weiterschicken', fahre)] : [knopf('Zurücktauschen', tausche), los];
    if (st.mit === BERT) return st.probiert ? [knopf('Noch einmal', nochmal, { haupt: true })] : [knopf('Mit Schlüssel 614 öffnen', oeffne, { haupt: true })]; if (T.zu) return zu() === EMIL ? [knopf('Mit Schlüssel 614 öffnen', oeffne), los] : [los];
    return st.geaendert ? [knopf('Schloss 582 davor', () => schliesse(s582)), knopf('Schloss 614 davor', () => schliesse(s614)), los] : [knopf('VERSCHLOSSEN durch OFFEN ersetzen', aendere), los];
  }

  // ------------------------------------------------ Osttür: zwei Riegel
  { const r = new Kit(); r.box(0.1, 0.2, 2.6, I, { tint: 2 }); for (const q of [-0.8, -0.4, 0, 0.4, 0.8]) r.box(0.13, 0.24, 0.08, I, { z: q, tint: 2.8 }); WK.teil('r0', r); WK.teil('r1', r); } const zeigR = v => [0, 1].forEach(i => WK.setze('r' + i, lage(5.74, 1.0 + i * 0.95, 3.6 + (i ? 1 : -1) * 2.5 * weich(Math.max(0, Math.min(1, v * 1.8 - i * 0.7)))))), licht = laternen(C, WK, [[5.2, 1.85], [5.2, 5.35]], 2.0);
  WK.bau(); zeigR(0); const endlage = () => { zeigR(1); licht(0, true); licht(1, true); H.anna.stelle(0); H.bert.stelle(0); };
  C.schilder([{ text: 'ANNA', w: 0.8, h: 0.22, x: -4.0, y: 1.8, z: 0, ry: Math.PI / 2, ...MESSING }, { text: 'BERT', w: 0.8, h: 0.22, x: 4.0, y: 1.8, z: 0, ry: -Math.PI / 2, ...MESSING }, { text: 'BERT', w: 0.8, h: 0.24, x: 4.8, y: 1.45, z: 0.775, ...MESSING }, { text: 'EMILS UMLADETISCH', w: 1.4, h: 0.12, x: 0, y: 0.69, z: TZ + 0.27, ...BRETT }]);
  for (const q of [-1, 1]) k.at(q * 4.04, 1.8, 0).box(0.05, 0.26, 0.86, D, { seed: q }); k.at(4.8, 1.45, 0.745).box(0.86, 0.3, 0.05, D, { seed: 2 }); k.at(0, 0.69, TZ + 0.247).box(1.46, 0.15, 0.03, D, { seed: 4 });

  const BF = blickfahrt(C, [[0.5, [-2.0, 1.75, 2.7], [-3.9, 1.05, 0.1]], [5.3, [0.05, 1.85, 2.9], [0.05, 0.9, 0.3]], [10.1, [2.0, 1.75, 2.7], [3.9, 1.05, 0.1]]]); BF.strecke(5.3); BF.update(9);
  const sitz = C.sitz({ name: 'tisch', titel: 'Emils Umladetisch', klick: [[2.4, 1.5, 1.7], [0, 0.85, 0.45]], label: 'Auf Emils Platz setzen', kamera: BF.kamera, blick: BF.blick, huelle: () => !B.laeuft && !tuer && (T.offen ? [[2.1, 1.65, 1.4], [0.02, 1.22, 0.55]] : [[2.1, 1.2, 1.4], [0.02, 1.0, 0.55]]), fov: 52, nachher: false, frage: () => (sieg ? { text: 'Bert hat die Osttür geöffnet.', format: 'Anna wollte das Gegenteil.' } : st.ph === 'bitte' ? { text: 'Anna bittet Bert um sein offenes Schloss.', format: 'Schau zu. Gleich hält die Lore bei dir.' } : B.laeuft ? { format: 'Schau zu.' } : st.ph === 'truhe' && st.mit === BERT ? (st.probiert ? { text: 'Dein Schlüssel passt nicht. Wann hättest du eingreifen müssen?', format: 'Klick auf Noch einmal.' } : { text: 'Vor Annas Truhe hängt Berts Schloss 582. Kommst du an den Brief?', format: 'Probier deinen Schlüssel 614.' }) : null), knoepfe, hinein: () => { warteAb = 1.1; } }); let warteAb = 0; // Annas Bitte fährt von selbst weiter, sobald man sitzt
  function siegeszug() { if (sieg) return; sieg = tuer = true; C.fahre(2.6, zeigR, () => zeigR(1)); C.klang('gate', [5.7, 1, 3.6]); C.nach(1.1, () => C.klang('gate', [5.7, 2, 3.6], { rate: 1.15 })); C.nach(0.7, () => licht(0, 'neu')); C.nach(1.5, () => licht(1, 'neu')); C.nach(2.2, () => { for (const z of [3, 3.6, 4.2]) C.fx.burst('dust', C.welt([5.5, 1.8, z]), { scale: 0.7 }); }); C.nach(3.8, () => { tuer = false; sitz.zu(); }); }
  return {
    v: 6, wo: 'Bert hält die Tür zu und tut, was Anna ihm schreibt. Ihre Post fährt über Emils Umladetisch.', solveDelay: 0.3, bahn: B, truhe: T, sitz,
    save: () => ({ ...st }), load(d) { st = { ...ANFANG, ...d }; szene(); if (st.ph === 'truhe' && st.geaendert) BS.setze(0, BRIEF[1]); melden(); }, zurueck() { st = { ...ANFANG }; H.anna.stelle(0); H.bert.stelle(0); szene(); melden(); },
    update(dt) {
      folgen.forEach(f => f()); WK.update(); const z = T.offen ? 1 : 0; if (Math.abs(z - hw) > 1e-3) zeigB(hw + (z - hw) * (1 - Math.exp(-dt * (z ? 5 : 14))));
      if (sitz.offen) { if (st.ph === 'bitte' && ruhig() && !C.istDran('=lern') && (warteAb -= dt) < 0) { warteAb = 1.1; fahre(); } if (tuer) BF.zu([1.4, 1.75, 2.9], [5.7, 1.5, 3.6]); else BF.strecke(B.ort); BF.update(dt); }
    },
    setSolved(still) { st = { ...ANFANG, ph: 'fertig' }; szene(); if (still) { sieg = true; endlage(); } else siegeszug(); },
    setUnbenutzt() { st.ph = 'fertig'; szene(); endlage(); licht(0, false); licht(1, false); },
    async testSolve() { await bis(B, () => !B.laeuft); if (st.ph !== 'bitte') { C.zurueck(); await warte(400); } const fahrt = async bei => { fahre(); await bis(B, bei); await warte(250); }; await fahrt(() => st.ph === 'schloss' && !B.laeuft); tausche(); await warte(600); await fahrt(() => st.ph === 'truhe' && !B.laeuft); oeffne(); await warte(1900); aendere(); await warte(600); schliesse(s582); await warte(900); await fahrt(() => C.zustand !== 'aktiv'); await warte(4200); },
  };
}
