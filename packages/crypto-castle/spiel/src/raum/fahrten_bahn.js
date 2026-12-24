// Botenbahn (ivy) am Friedhof: An Annas Tisch sitzen, Dinge anklicken, die Lore an Emil vorbei zu Bert schicken. Drei Stufen, danach Freie Fahrt. Was unterwegs geschieht, steht in fahrten_regeln.js (ivyFahrt).
// Ursprung: Welt 15 | 0 | −3,2. Die Lore fährt nach +x, der Weg liegt bei +z.
import * as THREE from 'three';
import { Kit } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { bahn, truhe, schloesser, schluessel } from './bahn.js';
import { ivyFahrt, LOSUNGEN, MERKE, ANNA, BERT, EMIL } from './fahrten_regeln.js';
import { D, I, S, G, BRETT, weich, lage, warte, werk, damm, klappenhaus, zettelbrett, tisch, blaetter, laternen, blickfahrt, griffig, emilTaten, abfahrt, sagt, sprecher, bis } from './fahrten_teile.js';

const Y = 0.3, TX = -0.42, TISCH = 0.86, LEER = { s1fahrt: 0, s2schloss: 0, s2schluessel: 0, s2frage: 0, s3bitte: 0, kopie: 0, nr: 0 };
const ANTWORTEN = [['Schloss zu schwach', 'Geknackt hat Emil nichts. Schau, was er in der Hand hatte.'], ['Emil sieht den Schlüssel', null], ['Reiner Zufall', 'Kein Zufall. Er hat ihn in Wachs gedrückt.']];
export function ivy(C) {
  const k = C.bau, E = C.E, WK = werk(C, 'botenbahn'), boden = (x, z) => { const h = E.gy(15 + x, -3.2 + z); return Number.isFinite(h) ? h : 0; }, m2 = !!C.B?.w?.asy?.includes(2);
  const ANFANG = !C.B || C.B.neue.has('asy') ? LEER : { ...LEER, s1fahrt: 1, s2schloss: 1, s2schluessel: 1, s2frage: 1 }; // Wer nur übt, beginnt bei der dritten Stufe
  let st = { ...ANFANG }, sieg = false, tausch = 0, urkunde = 0, gegeben = 0, tuer = false, fazit = '' /* Ergebnis der letzten Fahrt, wenn sie nichts Neues brachte: steht oben bis zum nächsten Griff */; const frei = () => C.zustand === 'geloest';
  // ------------------------------------------------ Gleis, Klappenhaus, Tisch, Zettelbrett
  damm(C, 0.35, 13.35, Y, { boden, prell: [true, false], tief: 0.35 }); const haus = klappenhaus(C, WK, 'klappe', 12.3, -1, Y, { unten: -0.3 });
  tisch(C, { x: TX, z: 0, b: 1.42, t: 0.82, h: TISCH, unten: -0.4 }); { const b = Math.max(boden(-0.4, 1.05), boden(1.2, 1.05), boden(0.4, 1.4)); k.at(0.42, b, 1.12, 0, -0.62).box(2.1, 0.2, 0.86, S, { y: -0.075, seed: 5, topX: 1.02, topZ: 0.4 }); k.box(2.9, 0.2, 1.75, MAT.path, { y: -0.092, z: 0.1, seed: 6, topX: 1.38, topZ: 0.8 }); }
  const lernt = E.dran('lern_symm') || E.dran('lern_asym'), LG = [0, 1].map(() => new THREE.Group()); LG.forEach(g => C.root.add(g));
  zettelbrett(C, { x: TX - 0.3, z: -0.72, b: lernt ? 2.3 : 1.3, h: 1.12, mitte: 1.72, unten: -0.5, zettel: [['botenbahn', lernt ? -0.56 : 0, -0.03, 1.0]] }); if (lernt) ['lern_symm', 'lern_asym'].forEach((id, i) => E.dran(id) && E.doc(id, { x: TX + 0.28, y: 1.69, z: -0.658, ry: 0, w: 1.0, parent: LG[i] }));
  // Nach dem Lösen fährt die Bahn weiter, nur zählt es nicht mehr: Für sie bleibt die Station deshalb „aktiv“
  const CB = sprecher(C, { zustand: { get: () => (frei() ? 'aktiv' : C.zustand) } }), eh = boden(6.5, -1.05), taten = {};
  const B = bahn(CB, { name: 'bahn', schienen: false, strecke: [[0.65, Y, 0], [13.1, Y, 0]], halte: { start: 0.62, emil: 4.95, ende: 12.25 }, geloest: 'ende', tempo: 2.6, emil: { pos: [6.5, eh, -1.05], ry: 0 }, taten });
  const last = B.ladeplatz({ name: 'last', nimmt: 'truhe', pos: [0, 0.368, -0.15] }), bord = B.ladeplatz({ name: 'bord', nimmt: () => false, pos: [0, 0.372, 0.4], ry: -Math.PI / 2 });
  const T = truhe(C, { name: 'truhe', platz: last, tragbar: false, einschliessen: true, offen: true }); B.truhen.truhe = T; T.sperre = true;

  // ------------------------------------------------ Dinge auf dem Tisch. Was noch nicht dran ist, liegt unter der Erde
  const P = [[-0.84, 0.25], [-0.42, 0.26], [0.0, 0.25], [-0.84, -0.06], [-0.5, -0.06], [-0.2, -0.06], [0.1, -0.06]].map(([x, z], i) => C.platz({ name: 'tisch' + i, pos: [TX + 0.36 + x, TISCH, z], ry: -0.4, aus: () => true })), lager = [0, 1, 2, 3, 4, 5, 6].map(i => C.platz({ name: 'lager' + i, pos: [TX, -1.6, -0.3 + i * 0.1], fleck: 0, aus: () => true })), weg = C.platz({ name: 'weg', pos: [6.5, -1.6, -1], fleck: 0, aus: () => true });
  const [brief, b1, b2] = blaetter(C, { dinge: [{ name: 'brief', zeichen: 'LOSUNG', was: 'den Brief mit der Losung', platz: P[0], daten: { inhalt: 'losung' } }, { name: 'bitte1', zeichen: 'SCHLOSS?', was: 'den Zettel „Schick mir dein offenes Schloss“', platz: lager[1], daten: { inhalt: 'bitteSchloss' } }, { name: 'bitte2', zeichen: 'SCHLÜSSEL?', was: 'den Zettel „Schick mir deinen Schlüssel“', platz: lager[2], daten: { inhalt: 'bitteSchluessel' } }] });
  const [s118, s582, s614] = schloesser(C, { art: 'schnapp', dinge: [[ANNA, 'Anna', 3], [BERT, 'Bert', 5], [EMIL, 'Bert', 6]].map(([zahl, schild, i]) => ({ name: 's' + zahl, zahl, schild, platz: lager[i], daten: { inhalt: 's' + zahl } })) }), [k118] = schluessel(C, { dinge: [{ name: 'k118', zahl: ANNA, platz: lager[4], daten: { inhalt: 'k118' } }] });
  const DINGE = [brief, b1, b2, s118, k118, s582, s614], SCHLOESSER = [s118, s582, s614], stufe = () => (frei() ? 4 : !st.s1fahrt ? 1 : !st.s2frage ? 2 : 3);
  const da = d => (d === brief ? true : d === s118 || d === k118 ? stufe() > 1 : d === b1 || d === b2 ? stufe() > 2 : d === s582 ? !!(frei() ? gegeben === BERT : st.s3bitte) : frei() && gegeben === EMIL);
  const heim = still => DINGE.forEach((d, i) => { const h = da(d) ? P[i] : lager[i], alt = d.heim; d.heim = h; if (d.platz === alt && alt !== h) d.nachHause(still || h !== P[i]); }), amTisch = d => d.platz === d.heim && !!da(d);
  const leer = still => { for (const s of SCHLOESSER) if (!s.daten.offen) s.schliesse(true, true); for (const d of DINGE) if (d.platz !== d.heim) d.nachHause(still || !da(d)); T.deckel(true, still); };
  const drin = () => T.innen.ding === brief, zu = () => (T.schloss ? T.schloss.daten.zahl : null), stand = () => ({ brief: drin(), schloss: zu(), bord: bord.ding ? bord.ding.daten.inhalt : null, kopie: !!st.kopie, gegeben: frei() ? !!gegeben : !!st.s3bitte, losung: LOSUNGEN[st.nr % LOSUNGEN.length], tausch: !!tausch, urkunde: !!urkunde });
  Object.assign(taten, emilTaten(C, WK, { B, T, bord, hand: [6.5, eh + 1.06, -0.52], wachsOrt: () => [B.lore.position.x + 0.4, Y + 0.38, 0], brief, weg, neu: z => (z === BERT ? s582 : s614) }), {
    sagt: () => 0.4, klappe: x => haus.tat(x.auf), schloss: x => { T.schloss && T.schloss.schliesse(x.auf); return 0.8; },
    gibt: () => { if (bord.ding) bord.ding.nachHause(true); s582.setze(bord, true); C.klang('metal', [12.3, 0.8, 0], { vol: 0.6 }); return 1.2; } });
  const melden = () => { C.melde('s1brief', drin() || !!st.s1fahrt); for (const n of ['s1fahrt', 's2schloss', 's2schluessel', 's2frage', 's3bitte']) C.melde(n, !!st[n]); C.melde('s3zu', drin() && zu() === BERT); LG[0].visible = stufe() === 2; LG[1].visible = stufe() > 2; };

  // ------------------------------------------------ Anklicken: hin und wieder zurück
  const ruhig = () => !B.laeuft && !tuer, bereit = d => ruhig() && !frageOffen() && (amTisch(d) || d.platz === bord || d.platz === T.innen || d.platz === T.ueberwurf), frageOffen = () => !frei() && !!st.s2schluessel && !st.s2frage, wandel = (satz = '') => { fazit = satz; melden(); C.merke(); };
  function lege(d) {
    if (!ruhig()) return; const w = d.platz;
    if (w === T.ueberwurf) { if (d !== s118) return sagt(C, 'Kolk', 'Zu. Jetzt bekommt nicht einmal Anna sie wieder auf.'); d.schliesse(true); d.nachHause(); T.deckel(true); }
    else if (w === bord) d.nachHause(); else if (w === T.innen) { if (!T.schloss) d.nachHause(); }
    else if (d === brief) { if (bord.ding && bord.ding !== k118) bord.ding.nachHause(); T.deckel(true); d.setze(T.innen); }
    else if (d === k118) d.setze(bord); else if (d === b1 || d === b2) { leer(); d.setze(bord); }
    else { if (!drin()) return C.toast(stufe() === 3 && !st.s3bitte ? 'Jetzt geht es um die Bitte an Bert. Klick auf einen Zettel.' : 'Leg zuerst den Brief in die Truhe.'); if (T.schloss) { if (T.schloss !== s118) return; s118.schliesse(true); s118.nachHause(); } T.deckel(false); d.setze(T.ueberwurf); if (d !== s118) C.nach(1.3, () => zu() === d.daten.zahl && ruhig() && sagt(C, 'Kolk', 'Zu. Jetzt bekommt nicht einmal Anna sie wieder auf.')); }
    wandel();
  }
  const WORT = new Map([[brief, ['Brief in die Truhe legen', 'Brief herausnehmen']], [b1, ['Diesen Zettel mitschicken: „Schick mir dein offenes Schloss“', 'Zettel zurücklegen']], [b2, ['Diesen Zettel mitschicken: „Schick mir deinen Schlüssel“', 'Zettel zurücklegen']], [k118, ['Schlüssel 118 neben die Truhe legen', 'Schlüssel 118 zurücklegen']], ...SCHLOESSER.map(s => [s, [`Truhe mit Schloss ${s.daten.zahl} verschließen`, s === s118 ? 'Schloss 118 abnehmen' : `Schloss ${s.daten.zahl} ist zu`]])]);
  const folgen = DINGE.map(d => griffig(C, d, d.art === 'brief' ? [0.36, 0.07, 0.24] : d === k118 ? [0.24, 0.1, 0.26] : [0.2, 0.24, 0.15], { label: () => WORT.get(d)[amTisch(d) ? 0 : 1], use: () => lege(d), sonst: [TX, TISCH, 0.1], da: () => bereit(d) && !(d === brief && T.schloss) }));
  C.kasten([0.8, 0.62, 0.62], [0, 0.66, -0.15], { immer: true, label: () => (ruhig() && !frageOffen() && !drin() && !bord.ding ? 'Brief in die Truhe legen' : null), use: () => lege(brief), umriss: () => T.ding.obj.children }, { an: B.lore }); C.nenne('truhe', () => T.ding.obj);

  // ------------------------------------------------ Losschicken
  function los() {
    const s = stand(); if (!ruhig() || (!s.brief && !s.bord)) return; fazit = ''; if (T.offen) T.deckel(false); const r = ivyFahrt(s), mehr = r.ok && frei() ? [{ wer: 'lore', tut: 'klappe', haus: 'bert', auf: true }, { wer: 'lore', tut: 'faehrt', nach: 'start' }, { wer: 'lore', tut: 'klappe', haus: 'bert', auf: false }] : [];
    return abfahrt(C, B, [...r.liste, ...mehr], () => {
      const neu = r.zaehlt.filter(n => !st[n]); if (r.kopie) st.kopie = 1; if (r.gelesen) st.nr++; if (frei()) { if (r.gibt) gegeben = r.gibt; } else { for (const n of r.zaehlt) st[n] = 1; if (r.ok) { C.melde('s3zu', true); C.merke(); tuer = true; C.solve(); return; } }
      const satz = !frei() && neu.includes('s1fahrt') ? MERKE.s1 : r.msg || (r.ok ? 'Angekommen, und niemand hat mitgelesen.' : 'Probier es noch einmal.'), oben = sitz.offen && (frei() || !neu.length); heim(); leer(); wandel(oben ? satz : ''); if (!oben) sagt(C, 'Kolk', satz); if (!sitz.offen && frei()) raeume();
    });
  }
  function antworte(i) { const [, falsch] = ANTWORTEN[i]; if (falsch) return C.pruefung({ ok: false, msg: falsch, sig: 'frage' + i }); st.s2frage = 1; C.klang('chime', [TX, 1, 0]); sagt(C, 'Kolk', MERKE.s2); heim(); wandel(); }
  // Gold wird „Losschicken“ erst, wenn die Ladung zum Teilschritt passt. Losfahren darf man vorher schon
  const reif = () => (stufe() === 1 || frei() ? drin() || !!bord.ding : stufe() === 2 ? drin() && zu() === ANNA && (!st.s2schloss || bord.ding === k118) : !st.s3bitte ? !!bord.ding : drin() && !!zu()), knopf = (text, tu, mehr) => ({ text, tu, ...mehr });
  function knoepfe() {
    if (tuer) return []; if (B.laeuft) return [knopf('Schneller', () => B.vor(), { haupt: true })]; if (!frei() && C.istDran('=lern')) return [knopf('Erklärung lesen', () => C.api.showDoc(stufe() === 2 ? 'lern_symm' : 'lern_asym'), { haupt: true })];
    if (frageOffen()) return ANTWORTEN.map(([t], i) => knopf(t, () => antworte(i)));
    if (stufe() === 3 && !st.s3bitte && !drin()) return bord.ding ? [knopf('Zettel zurücklegen', () => lege(bord.ding)), knopf('Losschicken', los, { haupt: true })] : [knopf('„Schick mir dein offenes Schloss“', () => lege(b1)), knopf('„Schick mir deinen Schlüssel“', () => lege(b2))];
    const L = [], z = zu(); if (z && z !== ANNA) L.push(knopf('Neuen Brief schreiben', () => { leer(); st.nr++; wandel(); })); else if (z) L.push(knopf('Schloss 118 abnehmen', () => lege(s118)), knopf(bord.ding ? 'Schlüssel zurücklegen' : 'Schlüssel 118 dazu', () => lege(bord.ding || k118))); else if (!drin()) L.push(knopf('Brief hineinlegen', () => lege(brief))); else for (const s of SCHLOESSER.filter(da)) L.push(knopf(`Schloss ${s.daten.zahl} davor`, () => lege(s)));
    return [...L, knopf('Losschicken', los, { haupt: reif(), aus: !drin() && !bord.ding && 'Leg zuerst etwas hinein.' })];
  }

  // ------------------------------------------------ Blick: am Tisch, mit der Lore, bei Emil, bei Bert, zuletzt zur Tür
  // (die Pfeiler der Wegbögen stehen bei x 2 und 8 von z 0,8 bis 1,6: dort fährt der Blick dicht über dem Gleis hindurch)
  const BF = blickfahrt(C, [[0.62, [-0.75, 3.0, 2.3], [0.28, 0.8, 0]], [3.0, [1.9, 2.05, 0.2], [5.2, 0.8, -0.5]], [4.95, [6.3, 1.85, 1.7], [6.0, 0.95, -0.6]], [8.3, [8.0, 2.0, 0.1], [10.8, 0.8, 0]], [12.25, [9.5, 1.75, 0.95], [12.5, 1.0, 0.1]]]);
  const sitz = C.sitz({ name: 'tisch', titel: 'Annas Botenbahn', klick: [[2.9, 1.5, 1.35], [0.3, 0.9, 0.05]], label: 'An Annas Tisch setzen', kamera: BF.kamera, blick: BF.blick, huelle: () => !B.laeuft && !tuer && [[2.7, 1.35, 1.0], [0.28, 1.05, 0]], fov: 48, hell: 2.4, immer: true, knoepfe, zettel: ['botenbahn'], nachher: false, frage: () => (frageOffen() ? { text: 'Warum klappt es mit Schloss 118 nicht?', format: 'Klick auf eine Antwort.' } : frei() && !tuer ? { text: fazit || 'Freie Fahrt: Probier alles aus. Es zählt nicht mehr.', format: B.laeuft ? 'Schau zu.' : kann(0) || kann(1) ? `Klick auf die Dinge oder auf ${m2 ? 'die' : 'den'} Schalter am Tisch.` : 'Klick auf die Dinge, dann auf Losschicken.' } : tuer ? { text: 'Bert öffnet die Efeutür.', format: 'Die Losung kennen nur Anna und er.' } : B.laeuft ? { format: 'Schau zu, was Emil und Bert tun.' } : fazit ? { text: fazit, format: 'Probier es noch einmal.' } : null),
    hinein: () => { BF.heim(); if (frei()) { B.stelle('start'); gegeben ||= BERT; fazit = ''; heim(true); leer(true); schalter(); } }, hinaus: () => { if (frei() && !B.laeuft) raeume(); } });
  C.kasten([2.9, 1.5, 1.35], [0.3, 0.9, 0.05], { sitz: true, immer: true, label: () => (frei() && !tuer && !sitz.offen ? 'Freie Fahrt mit der Botenbahn' : null), use: () => sitz.oeffne() }); C.nenne('tisch', [15 + TX, TISCH, -3.2]);
  const raeume = () => { B.stelle('ende'); heim(true); leer(true); T.deckel(false, true); };

  // ------------------------------------------------ Freie Fahrt: zwei Schalter an der Tischkante, Zeras Urkunde nur mit dem Thema Zertifikat
  const SZ = 0.44, SW = [['Emil tauscht\nSchlösser', () => tausch, () => { tausch ^= 1; gegeben = 0; }, 'mitm', -0.36, 'Geht nach dem\nUmladetisch'], ['Zeras Urkunde\ndazu', () => urkunde, () => { urkunde ^= 1; gegeben = 0; }, 'cert', 0.36, 'Geht nach dem\nLichttisch']].slice(0, m2 ? 2 : 1), SB = new THREE.Group(); C.root.add(SB); SB.visible = false; { const q = new Kit(); for (const [, , , , x] of SW) q.box(0.7, 0.28, 0.03, D, { x: TX + x, y: 0.67, z: SZ }); C.netz(q, { an: SB }); }
  const SS = C.schilder(SW.map(([t, , , , x]) => ({ text: ' ', w: 0.66, h: 0.24, x: TX + x, y: 0.67, z: SZ + 0.017, ...BRETT }))); SB.add(SS.netz); const kann = i => !m2 || C.api.isSolved(SW[i][3]), schalter = () => { SB.visible = frei(); SW.forEach(([t, an, , , , spaeter], i) => SS.setze(i, kann(i) ? `${t}: ${an() ? 'AN' : 'AUS'}` : spaeter)); };
  SW.forEach(([t, an, um, , x], i) => C.kasten([0.7, 0.3, 0.12], [TX + x, 0.67, SZ], { immer: true, label: () => (frei() && kann(i) && ruhig() ? `${t.replace('\n', ' ')}: ${an() ? 'ausschalten' : 'einschalten'}` : null), use: () => { um(); fazit = ''; C.klang('lever', [TX + x, 0.7, SZ]); heim(); leer(); schalter(); } }));

  // ------------------------------------------------ Efeutür: Riegel und Ranken weichen erst, wenn Bert öffnet
  { const r = new Kit(); r.box(0.1, 0.24, 2.9, I, { tint: 2.2 }).box(0.115, 0.05, 2.92, G, { tint: 0.75 }); for (const q of [-0.8, -0.4, 0, 0.4, 0.8]) r.box(0.14, 0.28, 0.09, I, { z: q, tint: 3 }); WK.teil('riegel', r); for (let i = 0; i < 7; i++) { const e = new Kit(), l = 1.5 + ((i * 37) % 10) * 0.12; for (let j = 0; j < 14; j++) { const y = -l * j / 14, w = Math.sin(j * 0.9 + i) * 0.06; e.at(0, y - l / 28, w, 0.12 * Math.cos(j * 0.9 + i)).box(0.03, l / 13, 0.035, D, { tint: 0.8, seed: j }); for (const q of [-1, 1]) e.at(-0.02, y - 0.05, w + q * 0.075, 0.5 * q, 0.25 * q, 0.35).box(0.012, 0.17, 0.17, MAT.ivy, { topZ: 0.025, tint: 0.85 + 0.22 * ((i + j * 3 + q) % 3) }); } WK.teil('ranke' + i, e); } }
  const zeigR = v => { WK.setze('riegel', lage(13.66, 1.12, 3.2 - 2.62 * weich(Math.min(1, v * 1.6)))); for (let i = 0; i < 7; i++) { const q = Math.max(0, Math.min(1, v * 2.2 - 0.6 - i * 0.09)); WK.setze('ranke' + i, q >= 1 ? null : lage(13.78, 2.98 + weich(q) * 0.1, 2.24 + i * 0.32, 0, 0, 0, 1).multiply(lage(0, 0, 0)).scale({ x: 1, y: 1 - weich(q), z: 1 })); } };
  const licht = laternen(C, WK, [[2.2, -0.75, boden(2.2, -0.75)], [4.3, -0.75, boden(4.3, -0.75)], [8.7, -0.75, boden(8.7, -0.75)], [10.8, -0.75, boden(10.8, -0.75)]]);
  WK.bau(); licht(0, true); zeigR(0); const endlage = () => { zeigR(1); [0, 1, 2, 3].forEach(i => licht(i, true)); haus.stelle(0); };
  function siegeszug() { if (sieg) return; sieg = true; C.klang('chain', [13.5, 1.4, 1.2]); [0, 1, 2, 3].forEach(i => C.nach(0.15 + i * 0.32, () => licht(i, 'neu'))); C.nach(0.5, () => { C.klang('gate', [13.8, 1.3, 3.2]); }); C.fahre(2.9, zeigR, () => zeigR(1)); C.nach(1.4, () => { for (const z of [2.5, 3.2, 3.9]) C.fx.burst('dust', C.welt([13.6, 2.2, z]), { scale: 0.7 }); }); C.nach(2.6, () => C.fx.burst('magic', C.welt([13.4, 1.6, 3.2]), { color: 0x9fe08a })); }

  Object.defineProperty(sitz.o, 'zettel', { get: () => ['botenbahn', ...['lern_asym', 'lern_symm'].filter((id, i) => E.dran(id) && stufe() > 2 - i)] });
  C.schilder([
    { text: 'ANNAS BOTENBAHN', w: 1.2, h: 0.15, x: TX - 0.3, y: 2.24, z: -0.668, fg: '#2b160a', bg: '#b08d54' }, { text: 'BERT', w: 0.8, h: 0.22, x: 12.1, y: 1.72, z: 0, ry: -Math.PI / 2, fg: '#2b160a', bg: '#b08d54' }, { text: 'BERT', w: 0.8, h: 0.24, x: 12.9, y: 1.25, z: 0.745, fg: '#2b160a', bg: '#b08d54' }, { text: 'Ich öffne nur für\nAnnas Losung', w: 0.9, h: 0.26, x: 12.9, y: 0.93, z: 0.745, ...BRETT },
  ]); k.at(12.13, 1.72, 0).box(0.03, 0.26, 0.86, D, { seed: 1 }); k.at(12.9, 1.1, 0.715).box(0.96, 0.66, 0.05, D, { seed: 2 });

  heim(true); melden();
  return {
    v: 6, wo: 'Bert hält die Tür zu und wartet auf Annas Losung. Annas Tisch steht links hinter dem Friedhofstor.', solveDelay: 0.3, bahn: B, truhe: T, sitz,
    save: () => ({ ...st }), load(d) { st = { ...ANFANG, ...d }; heim(true); melden(); }, zurueck() { st = { ...ANFANG }; haus.stelle(0); heim(true); leer(true); melden(); },
    update(dt) {
      const p = B.lore.position, a = C.lokal(C.camera.position); B.emil.schau(B.wegSchau ? [14, -4] : B.laeuft && Math.abs(p.x - 6.5) < 6 ? [p.x, 0] : [a.x, a.z]); folgen.forEach(f => f()); WK.update(dt);
      if (sitz.offen) { if (tuer) BF.zu([10.4, 1.7, 2.6], [13.7, 1.5, 3.1]); else if (B.laeuft) BF.strecke(B.ort); else BF.heim(); BF.update(dt); }
    },
    setSolved(still) {
      gegeben = BERT; if (still) { sieg = true; endlage(); raeume(); schalter(); LG[1].visible = true; LG[0].visible = false; return; }
      siegeszug(); tuer = true; C.nach(3.4, () => C.say('Kolk', `Emil hat Berts Schloss nur weitergereicht. Und wenn er es austauscht? ${m2 ? 'Das siehst du in der Gruft.' : 'Dann bräuchte Anna jemanden, der bestätigt, wem ein Schloss gehört.'}`)); C.nach(4.6, () => { tuer = false; sitz.zu(); C.nach(0.7, () => { raeume(); schalter(); }); });
    },
    setUnbenutzt() { endlage(); [0, 1, 2, 3].forEach(i => licht(i, false)); raeume(); LG.forEach(g => (g.visible = false)); },
    async testSolve() { await bis(B, () => !B.laeuft); Object.assign(st, { s1fahrt: 1, s2schloss: 1, s2schluessel: 1, s2frage: 1, s3bitte: 1 }); heim(true); leer(true); wandel(); await warte(200); lege(brief); await warte(900); lege(s582); await warte(1100); los(); await bis(B, () => C.zustand !== 'aktiv'); await warte(5600); },
  };
}
