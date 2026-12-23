// Emils Verschlüsselungsmaschine (strukto): Caesar als Struktogramm. Links das Struktogramm mit vier leeren Plätzen in der Schleife, rechts die Ablage mit vier Platten.
// Klick auf eine Platte, dann auf einen Platz (besetzt: tauschen). Die rote Kurbel lässt ZUG mit k = 3 Befehl für Befehl durchlaufen: Platte leuchtet, p zählt mit, das Band druckt. Regeln in strukto_regeln.js.
import * as THREE from 'three';
import { Kit, BAKED, surf } from '../gfx/materials.js';
import { MAT } from '../engine.js';
import { schilder } from '../raum/raum.js';
import { damp } from './core.js';
import { lauf, leererPlatz, PLATTEN, ZIEL, WORT, K, TEXT } from './strukto_regeln.js';

const PW = 1.44, PH = 0.272, TAKT = 0.6, YS = i => 0.42 - i * 0.3, XL = -0.81, XR = 0.83, TINTE = '#22150a', PAPIER = '#ecdcb2', NAME = { N: 'Nummer holen', A: 'Schlüssel addieren', U: 'Prüfen, ob p größer als 25 ist', S: 'Buchstaben schreiben' };
const ORTE = [0, 1, 2, 3].map(i => [XL, YS(i)]).concat([0, 1, 2, 3].map(i => [XR, YS(i)])); // 0 bis 3: Plätze im Struktogramm, 4 bis 7: Ablage

function plattenbild(c) { // eine Platte, gemalt; die Verzweigung mit Dreieckskopf
  const W = 1024, H = Math.round(W * PH / PW), e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d'), t = (s, X, Y, g, al = 'center', b = W) => { do x.font = `700 ${g}px "Alegreya", Georgia, serif`; while (x.measureText(s).width > b - 70 && --g > 20); x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = TINTE; x.fillText(s, X, Y); };
  x.fillStyle = PAPIER; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${i % 2 ? '120,80,30' : '255,250,225'},.06)`; x.fillRect((i * 137.5) % W, (i * 61.7) % H, 30 + i % 50, 3); } x.strokeStyle = TINTE; x.lineWidth = 6; x.strokeRect(5, 5, W - 10, H - 10);
  if (c === 'U') { const [frage, ja, nein, a, b] = TEXT.U, h = H * 0.52; x.beginPath(); x.moveTo(5, 5); x.lineTo(W / 2, h); x.lineTo(W - 5, 5); x.moveTo(5, h); x.lineTo(W - 5, h); x.moveTo(W / 2, h); x.lineTo(W / 2, H - 5); x.stroke(); t(frage, W / 2, h * 0.4, 74); t(ja, 34, h * 0.7, 58, 'left'); t(nein, W - 34, h * 0.7, 58, 'right'); t(a, W / 4, (h + H) / 2 + 4, 74); t(b, W * 0.75, (h + H) / 2 + 4, 66); }
  else { const L = TEXT[c].split('\n'), g = L.length > 1 ? 70 : 96; L.forEach((l, i) => t(l, W / 2, H / 2 + 4 + (i - (L.length - 1) / 2) * g * 1.08, g)); }
  const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; m.fest = true; return m;
}

export function strukto(ctx) {
  const g = new THREE.Group(), I = MAT.iron, D = MAT.woodDark, M = MAT.gold, SCHWARZ = surf('stoff', 0x14161a); g.userData.mechRoot = true; const sv = ctx.load(6) || {}, k = new Kit();
  const netz = (kit, an = g) => { const m = new THREE.Mesh(kit.geometry(), BAKED); m.receiveShadow = true; an.add(m); return m; };
  let w = sv.w || [null, null, null, null, ...PLATTEN], laeufe = sv.laeufe || 0, wahl = -1, R = null, schritt = -1, uhr = 0, fertig = false, dreh = 0, drehZ = 0;

  // ------------------------------------------------------------ Gestell
  k.box(3.62, 2.06, 0.1, D, { z: -0.05, y: -0.03, seed: 2 }); for (const s of [-1, 1]) k.box(0.1, 2.12, 0.16, I, { x: s * 1.81, y: -0.03, z: -0.02, tint: 1.1 }).box(3.66, 0.08, 0.16, I, { y: -0.03 + s * 1.04, z: -0.02, tint: 1.1 }).box(0.22, 0.62, 0.3, D, { x: s * 1.45, y: -1.36, z: 0.05, seed: s }).box(0.4, 0.08, 0.5, I, { x: s * 1.45, y: -1.61, z: 0.08, tint: 0.9 }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.at(a * 1.81, -0.03 + b * 1.04, 0.06, Math.PI / 2).lathe([[0.045, 0], [0.03, 0.025], [0.001, 0.03]], 10, M).at();
  // Struktogramm: Kopf, Balken der Schleife und linker Steg aus Messing, darin vier vertiefte Plätze
  k.box(1.78, 1.6, 0.02, SCHWARZ, { x: XL - 0.09, y: 0.17, z: 0.005 }); k.box(1.76, 0.15, 0.03, M, { x: XL - 0.09, y: 0.87, z: 0.012, tint: 0.62 }).box(1.76, 0.17, 0.03, M, { x: XL - 0.09, y: 0.68, z: 0.012, tint: 0.62 }).box(0.17, 1.2, 0.03, M, { x: XL - 0.885, y: -0.03, z: 0.012, tint: 0.62 });
  for (let i = 0; i < 8; i++) { const [x, y] = ORTE[i]; for (const s of [-1, 1]) k.box(PW + 0.05, 0.012, 0.035, I, { x, y: y + s * (PH / 2 + 0.008), z: 0.018, tint: 1.5 }).box(0.012, PH + 0.028, 0.035, I, { x: x + s * (PW / 2 + 0.016), y, z: 0.018, tint: 1.5 }); }
  // Zählwerk, Klartext, Papierband
  k.box(1.5, 0.26, 0.02, SCHWARZ, { x: XR, y: 0.84, z: 0.006 }).box(1.5, 0.14, 0.02, SCHWARZ, { x: XR, y: 0.64, z: 0.006 }).box(1.78, 0.26, 0.02, SCHWARZ, { x: XL - 0.09, y: -0.85, z: 0.006 }).box(1.12, 0.26, 0.02, SCHWARZ, { x: 0.64, y: -0.85, z: 0.006 }); for (const s of [-1, 1]) k.box(0.05, 0.27, 0.08, I, { x: 0.64 + s * 0.55, y: -0.85, z: 0.04, tint: 1.4 });
  k.at(1.5, -0.84, 0.005, Math.PI / 2).lathe([[0.17, 0], [0.17, 0.02], [0.06, 0.03], [0.055, 0.09], [0.001, 0.09]], 24, I, { tint: 1.3 }).at(); netz(k).castShadow = true;

  const L = [{ text: 'Eingabe: Klartext, Schlüssel k', w: 1.7, h: 0.12, x: XL - 0.09, y: 0.87, fg: '#1b1006' }, { text: 'Für jeden Buchstaben:', w: 1.74, h: 0.16, x: XL - 0.09, y: 0.68, fg: '#1b1006' }, { text: 'p =', w: 0.3, h: 0.22, x: 0.3, y: 0.84 }, { text: '', w: 0.42, h: 0.24, x: 0.64, y: 0.84, fg: '#ffcf6e' }, { text: `k = ${K}`, w: 0.44, h: 0.22, x: 1.28, y: 0.84 }, { text: '', w: 1.44, h: 0.13, x: XR, y: 0.64, fg: '#ffe9b8' },
    { text: 'Klartext:', w: 0.6, h: 0.17, x: -1.43, y: -0.85 }, ...[...WORT].map((c, i) => ({ text: c, w: 0.22, h: 0.22, x: -0.93 + i * 0.32, y: -0.85, fg: '#fff0c8' })), ...[0, 1, 2, 3].map(i => ({ text: `Platz ${i + 1}`, w: 0.7, h: 0.16, x: XL, y: YS(i), z: 0.017, fg: '#8d8571' }))].map(s => ({ fg: '#f0dfb4', z: 0.03, fein: 2, schrift: '"Alegreya", Georgia, serif', ...s }));
  const S = schilder({ root: g }, null, L), P_ = 3, WAS = 5;
  const druck = schilder({ root: g }, null, [0, 1, 2].map(i => ({ text: ' ', w: 0.32, h: 0.21, x: 0.3 + i * 0.34, y: -0.85, z: 0.0455, fg: TINTE, fein: 2, schrift: '"Courier Prime", "Courier New", monospace' }))), band = [0, 1, 2].map(i => { const q = new Kit(); q.box(0.335, 0.22, 0.004, surf('stoff', 0xe6d8b4), { x: 0.3 + i * 0.34, y: -0.85, z: 0.04 }); const m = netz(q); m.visible = false; return m; });
  { const q = new Kit(); q.at(0, 0, 0, 0, 0, 0).lathe([[0.035, 0], [0.001, 0.07]], 4, M, { weich: false }); netz(q); } const zeiger = g.children.at(-1); zeiger.position.set(-0.93, -1.0, 0.05); zeiger.visible = false; // zeigt auf den Buchstaben, der gerade dran ist

  // ------------------------------------------------------------ Platten
  const rahmen = (() => { const q = new Kit(); for (const s of [-1, 1]) q.box(PW + 0.03, 0.022, 0.02, M, { y: s * (PH / 2 + 0.004), tint: 1.7 }).box(0.022, PH + 0.03, 0.02, M, { x: s * (PW / 2 + 0.004), tint: 1.7 }); const m = netz(q); m.visible = false; return m; })();
  const platte = Object.fromEntries(PLATTEN.map(c => { const o = new THREE.Group(), q = new Kit(); q.box(PW, PH, 0.03, I, { tint: 1.2 }); netz(q, o); const f = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.02, PH - 0.02), new THREE.MeshLambertMaterial({ map: plattenbild(c), emissive: 0xffb347, emissiveIntensity: 0 })); f.position.z = 0.0165; o.add(f); g.add(o); const [x, y] = ORTE[w.indexOf(c)]; o.position.set(x, y, 0.035); ctx.nenne('platte' + c, o); return [c, { o, f }]; }));
  const kurbel = new THREE.Group(); { const q = new Kit(), rot = surf('stoff', 0xb3261b); q.at(0, 0, 0, Math.PI / 2).lathe([[0.05, 0], [0.05, 0.05], [0.001, 0.055]], 14, I, { tint: 1.5 }).at().box(0.05, 0.26, 0.03, I, { y: 0.11, z: 0.035, tint: 1.4 }).at(0, 0.22, 0.04, Math.PI / 2).lathe([[0.022, 0], [0.036, 0.03], [0.04, 0.09], [0.03, 0.14], [0.001, 0.15]], 14, rot, { tint: 1.3 }); netz(q, kurbel); } kurbel.position.set(1.5, -0.88, 0.09); g.add(kurbel); ctx.nenne('kurbel', kurbel);

  // ------------------------------------------------------------ Legen und tauschen
  const plaetze = () => w.slice(0, 4), folge = () => plaetze().join(''), melde = () => { ctx.melde('belegt', plaetze().filter(Boolean).length); ctx.melde('laeufe', laeufe > 0); }, save = () => ctx.save({ w, laeufe }), frei = () => !R && !fertig;
  function leere() { band.forEach(b => (b.visible = false)); for (let i = 0; i < 3; i++) druck.setze(i, ' '); S.setze(P_, ' '); S.setze(WAS, ' '); zeiger.visible = false; }
  function klick(i) {
    if (!frei()) return; if (wahl < 0) { if (!w[i]) { ctx.audio.play('tick'); ctx.toast('Klick zuerst auf eine Platte, dann auf den Platz.'); return; } wahl = i; ctx.audio.play('click'); return; }
    if (wahl !== i) { [w[wahl], w[i]] = [w[i], w[wahl]]; ctx.audio.play('metal', { vol: 0.5, rate: 1.3 }); leere(); melde(); save(); } else ctx.audio.play('tick'); wahl = -1;
  }
  // ------------------------------------------------------------ Probelauf
  function kurble() { if (!frei()) return; const l = leererPlatz(plaetze()); if (l) { ctx.audio.play('jam'); ctx.toast(l, { bad: true }); return; } wahl = -1; leere(); R = lauf(plaetze()); schritt = -1; uhr = 0; ctx.audio.play('ratchet'); }
  const satz = (s, vor) => (s.halt ? 'p ist noch leer.' : s.platte === 'N' ? `${s.buchstabe} hat die Nummer ${s.p}.` : s.platte === 'A' ? `${vor} + ${K} = ${s.p}` : s.platte === 'S' ? (s.druck.length > 1 ? `Nummer ${s.p}: diesen Buchstaben gibt es nicht.` : `Nummer ${s.p} ist ${s.druck}.`) : s.ja ? `${vor} > 25? Ja: ${vor} - 26 = ${s.p}` : `${vor} > 25? Nein.`);
  function weiter() {
    schritt++; if (schritt >= R.schritte.length) { const r = R, erster = !laeufe; R = null; laeufe++; if (r.ok) fertig = true; if (erster) melde(); save(); if (!ctx.check(r.ok, r.msg, folge())) fertig = false; return; }
    const s = R.schritte[schritt], vor = schritt ? R.schritte[schritt - 1].p : null; zeiger.visible = true; zeiger.position.x = -0.93 + s.b * 0.32; S.setze(P_, s.p === null ? '?' : String(s.p)); S.setze(WAS, satz(s, vor)); drehZ -= Math.PI * 2 / 3; ctx.audio.play(s.halt ? 'jam' : 'click', { rate: 0.9 + s.i * 0.08 });
    if (s.druck) { const n = R.schritte.slice(0, schritt).filter(q => q.druck).length; band[n].visible = true; druck.setze(n, s.druck); ctx.audio.play('dial'); }
  }
  leere(); melde();

  const hit = new THREE.MeshBasicMaterial({ visible: false }), flaeche = (b, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), hit); m.position.set(x, y, z); g.add(m); return m; };
  const teile = ORTE.map(([x, y], i) => ({ obj: flaeche(PW + 0.03, 0.296, x, y, 0.08), get umriss() { return w[i] ? platte[w[i]].o : null; }, enabled: frei, get label() { const c = w[i], v = wahl >= 0 && w[wahl]; return v && wahl !== i ? (c ? `Mit „${NAME[c]}“ tauschen` : i < 4 ? `Auf Platz ${i + 1} legen` : 'Auf die Ablage zurücklegen') : c ? `Platte „${NAME[c]}“ nehmen` : i < 4 ? `Platz ${i + 1}` : 'Ablage'; }, onClick: () => klick(i) }));
  const mech = { group: g, size: [3.8, 2.16], title: 'Emils Maschine', lamp: 0.16, help: 'Klick auf eine Platte, dann auf einen Platz.', solveDelay: 1900, view: { x: 0, y: -0.03 },
    parts: [...teile, { obj: flaeche(0.44, 0.5, 1.5, -0.8, 0.2), umriss: kurbel, label: 'Kurbel drehen', enabled: frei, onClick: kurble }],
    knoepfe: () => (R || fertig ? [] : [{ text: 'Kurbel drehen', haupt: true, aus: leererPlatz(plaetze()) || false, tu: kurble }]),
    update(dt) {
      if (R) { uhr -= dt; if (uhr <= 0) { uhr = TAKT; weiter(); } } const an = R && schritt >= 0 ? R.schritte[schritt]?.i ?? -1 : -1; dreh = damp(dreh, drehZ, 9, dt); kurbel.rotation.z = dreh;
      for (const c of PLATTEN) { const i = w.indexOf(c), { o, f } = platte[c], [x, y] = ORTE[i], vorn = i === wahl; o.position.x = damp(o.position.x, x, 14, dt); o.position.y = damp(o.position.y, y, 14, dt); const weg = Math.abs(o.position.x - x) + Math.abs(o.position.y - y) > 0.03; o.position.z = damp(o.position.z, vorn ? 0.15 : weg ? 0.11 : 0.035, 14, dt); f.material.emissiveIntensity = damp(f.material.emissiveIntensity, i === an ? 0.22 : vorn ? 0.08 : 0, 12, dt); }
      const r = an >= 0 ? an : wahl; rahmen.visible = r >= 0; if (r >= 0) { const o = platte[w[r]].o.position; rahmen.position.set(o.x, o.y, o.z + 0.012); }
    },
    setSolved(sofort) { fertig = true; R = null; wahl = -1; w = [...ZIEL, null, null, null, null]; const r = lauf([...ZIEL]); r.band.forEach((c, i) => { band[i].visible = true; druck.setze(i, c); }); zeiger.visible = false; if (sofort) for (const c of PLATTEN) platte[c].o.position.set(...ORTE[w.indexOf(c)], 0.035); },
    async testSolve() { w = [...ZIEL, null, null, null, null]; melde(); save(); kurble(); const n = R ? R.schritte.length + 2 : 0; for (let i = 0; i < n && R; i++) { mech.update(TAKT, 0, {}); await new Promise(z => setTimeout(z, 16)); } }, teste: { klick, kurble, folge, get w() { return w; } } };
  return mech;
}
export const DEMOS = { strukto };
