// 3D-Szene des Stromkreis-Labors. Ein Steckbrett, drei Ansichten derselben Schaltung an denselben Orten: Wirklichkeit (Bauteile und Leiter),
// Elektronengas (Röhren, Farbe und Dichte zeigen den Druck) und Höhe (die Röhren liegen auf der Höhe des Drucks bzw. Potenzials).
// Alle Werte kommen aus physik.ts. Koordinaten in m: y nach oben, Pluspol hinten links, Minuspol vorn links.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, Sprite, SpriteMaterial, Vector3, type Object3D,
} from "three";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { bruecke, type Ziel } from "./bruecke";
import { FLUSS, N_STUETZ, dichte, ortVon, streu, summen } from "./gas";
import { DRAHT, GAS, HOEHE, K, KNOTEN, LAMPE, LEER, PLAETZE, REAL, WIDERSTAND, helligkeit, loese, normalisiere, stufe, teilAuf, type Knoten, type PlatzNr, type StromZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: -10, el: 50, dist: 0.66, ziel: [0.005, 0.042, 0.055], schmal: 0.95 },
  seite: { az: -6, el: 14, dist: 0.68, ziel: [0, 0.035, 0.03], schmal: 1.0 },
  oben: { az: 0, el: 84, dist: 0.7, ziel: [0, 0, 0.055], schmal: 1.0 },
};
const X = { bat: -0.2, a: -0.07, b: 0.06, c: 0.19 }, Z = 0.085, Y0 = 0.018;
const Y_ROHR = Y0 + 0.014;
/** Höhe des ganzen Druckunterschieds (6 V) */
const HUB = 0.1;
const R_REAL = 0.0032, R_ROHR = 0.0085;
/** Teilstücke eines Bauteils (Farbverlauf, Rampe) */
const N_TEIL = 12;

interface Strecke {
  art: "leitung" | "platz" | "schalter" | "batterie";
  platz?: PlatzNr;
  /** erst das Ende, das im Kreis näher am Pluspol liegt */
  von: Knoten; bis: Knoten;
  a: readonly [number, number]; b: readonly [number, number];
}
const STRECKEN: readonly Strecke[] = [
  { art: "batterie", von: "Q", bis: "M", a: [X.bat, -Z], b: [X.bat, Z] },
  { art: "schalter", von: "P", bis: "A", a: [X.bat, -Z], b: [X.a, -Z] },
  { art: "platz", platz: 1, von: "A", bis: "B", a: [X.a, -Z], b: [X.b, -Z] },
  { art: "platz", platz: 2, von: "B", bis: "M", a: [X.b, -Z], b: [X.b, Z] },
  { art: "platz", platz: 3, von: "B", bis: "C", a: [X.b, -Z], b: [X.c, -Z] },
  { art: "platz", platz: 4, von: "C", bis: "M", a: [X.c, -Z], b: [X.c, Z] },
  { art: "leitung", von: "M", bis: "M", a: [X.c, Z], b: [X.b, Z] },
  { art: "leitung", von: "M", bis: "M", a: [X.b, Z], b: [X.bat, Z] },
];
/** Ecken und Abzweige: Kugeln schließen die Röhren */
const ECKEN: readonly { k: Knoten; p: readonly [number, number] }[] = [
  { k: "P", p: [X.bat, -Z] }, { k: "A", p: [X.a, -Z] }, { k: "B", p: [X.b, -Z] }, { k: "C", p: [X.c, -Z] }, { k: "M", p: [X.bat, Z] }, { k: "M", p: [X.b, Z] }, { k: "M", p: [X.c, Z] },
];
const laengeVon = (s: Strecke) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);

const BLAU = new Color(0x2f6bff), GRAU = new Color(0xd3d8e0), ROT = new Color(0xff3d2e);
const farbeZu = (p: number, ziel: Color) => (p < 0.5 ? ziel.copy(BLAU).lerp(GRAU, p * 2) : ziel.copy(GRAU).lerp(ROT, p * 2 - 1));
const komma = (v: number, n: number) => (Math.abs(v) < 0.5 * 10 ** -n ? 0 : v).toFixed(n).replace(".", ",");

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: StromZustand = normalisiere(opts.zustand);
  let e = loese(z);
  const zielMitte = new Vector3();
  const B = baueBuehne(host, {
    label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren,
    onTippen: (x, y) => { const r = host.getBoundingClientRect(); const t = treffer(r.left + ((x + 1) / 2) * r.width, r.top + ((1 - y) / 2) * r.height); if (t) bruecke.onTippen?.(t); },
  });
  B.hintergrund(0x0d131c);
  const { scene, camera } = B;
  const bs = bausatzVon(B), ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.85 }));
  const sonne = new DirectionalLight(0xffffff, 1.2);
  sonne.position.set(-0.4, 1, 0.7);
  scene.add(sonne);
  const ruhig = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const block = (b: number, h: number, t: number) => bs.geometrie(`sk-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(b, h, t) * 0.18));
  const zyl = (r: number, l: number, seg = 18) => bs.geometrie(`sk-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(seg, 10)));
  const netz = (geo: Mesh["geometry"], mat: Mesh["material"], x: number, y: number, zz: number, ziel: Object3D): Mesh => { const m = new Mesh(geo, mat); m.position.set(x, y, zz); ziel.add(m); return m; };
  const wort = (text: string, h = 0.014, farbe = 0xffffff) => { const s = beschriftung([{ text }], h); s.material.color.setHex(farbe); return s; };

  // ---- Brett mit Feldern für die Plätze
  const gp = grundplatte(bs, 0.52, 0.27, { material: ms.blech(0x4a5566) });
  scene.add(gp.gruppe, kontaktschatten(bs, 0.52, 0.27, 0.8));
  const mitte = (s: Strecke): [number, number] => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
  const platzStrecke = Object.fromEntries(STRECKEN.filter((s) => s.platz).map((s) => [s.platz, s])) as Record<PlatzNr, Strecke>;
  const winkel = (s: Strecke) => (s.a[0] === s.b[0] ? Math.PI / 2 : 0);
  const nummern: Sprite[] = [];
  const felder = PLAETZE.map((p) => {
    const s = platzStrecke[p], [x, zz] = mitte(s);
    const m = netz(block(0.086, 0.002, 0.044), bs.material(`sk-feld:${p}`, () => new MeshStandardMaterial({ color: 0x55606f, roughness: 0.7 })), x, Y0 + 0.001, zz, scene);
    m.rotation.y = winkel(s);
    const nr = beschriftung([{ text: String(p) }], 0.02);
    nr.position.set(x + (winkel(s) ? 0.034 : 0), Y0 + 0.006, zz - (winkel(s) ? 0 : 0.032));
    scene.add(nr);
    nummern.push(nr);
    return m;
  });

  // ---- Batteriekasten mit vier Zellen (nur Wirklichkeit)
  const wirklich = new Group();
  scene.add(wirklich);
  netz(block(0.066, 0.012, 0.128), ms.kunststoffSchwarz, X.bat, Y0 + 0.006, 0, wirklich);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const c = netz(zyl(0.0135, 0.05), ms.isolierung(0x2a6f4e), X.bat + sx * 0.0155, Y0 + 0.021, sz * 0.03, wirklich);
    const d = netz(zyl(0.0137, 0.013), ms.messing, X.bat + sx * 0.0155, Y0 + 0.021, sz * 0.03 + (sx < 0 ? -0.019 : 0.019), wirklich);
    const n = netz(zyl(0.004, 0.056), ms.alu, X.bat + sx * 0.0155, Y0 + 0.021, sz * 0.03, wirklich);
    for (const m of [c, d, n]) m.rotation.x = Math.PI / 2;
  }
  // ---- Hebelschalter
  const [sx, sz] = mitte(STRECKEN[1]!);
  netz(block(0.074, 0.008, 0.026), ms.kunststoffSchwarz, sx, Y0 + 0.004, sz, wirklich);
  for (const d of [-0.026, 0.026]) netz(block(0.006, 0.018, 0.014), ms.messing, sx + d, Y0 + 0.014, sz, wirklich);
  const hebel = new Group();
  hebel.position.set(sx - 0.026, Y0 + 0.021, sz);
  netz(block(0.056, 0.003, 0.008), ms.messing, 0.026, 0, 0, hebel);
  const griff = netz(zyl(0.005, 0.024), ms.isolierung(0xc4271f), 0.064, 0, 0, hebel);
  griff.rotation.z = Math.PI / 2;
  wirklich.add(hebel);
  let hebelW = z.schalter ? 0 : 0.7;

  // ---- Lampen und Widerstände: je Platz ein Satz, sichtbar ist, was eingebaut ist
  const scheinTex = bs.textur("sk-schein", () => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, "rgba(255,240,190,1)"); v.addColorStop(0.25, "rgba(255,210,110,.55)"); v.addColorStop(1, "rgba(255,170,40,0)");
    g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    return ms.canvasTextur(c, { farbe: true, mipmaps: false }) as CanvasTexture;
  });
  const kolbenMat = bs.material("sk-kolben", () => new MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.08, transparent: true, opacity: 0.28, depthWrite: false }));
  const lampen = PLAETZE.map((p) => {
    const [x, zz] = mitte(platzStrecke[p]);
    const g = new Group();
    g.position.set(x, 0, zz);
    const sockel = new Group();
    netz(block(0.036, 0.01, 0.036), ms.kunststoffGrau, 0, Y0 + 0.006, 0, sockel);
    netz(zyl(0.0085, 0.014), ms.messing, 0, Y0 + 0.017, 0, sockel);
    const birne = new Group();
    const faden = netz(zyl(0.0011, 0.011, 8), bs.material(`sk-faden:${p}`, () => new MeshBasicMaterial({ color: 0x5a4a3a })), 0, 0.012, 0, birne);
    faden.rotation.z = Math.PI / 2;
    const kolben = netz(bs.geometrie("sk-birne", () => new SphereGeometry(0.0145, bs.seg(20, 12), bs.seg(14, 9))), kolbenMat, 0, 0.012, 0, birne);
    kolben.renderOrder = 6;
    const schein = new Sprite(new SpriteMaterial({ map: scheinTex, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0 }));
    schein.position.y = 0.012;
    schein.renderOrder = 7;
    birne.add(schein);
    g.add(sockel, birne);
    scene.add(g);
    return { g, sockel, birne, faden: faden.material as MeshBasicMaterial, schein, hell: 0 };
  });
  const widerstaende = PLAETZE.map((p) => {
    const s = platzStrecke[p], [x, zz] = mitte(s);
    const g = new Group();
    g.position.set(x, Y_ROHR, zz);
    g.rotation.y = winkel(s);
    const k = netz(zyl(0.0095, 0.046), ms.isolierung(0xd9c9a3), 0, 0, 0, g);
    k.rotation.z = Math.PI / 2;
    // Farbringe für 40 Ω gibt es nicht als Normwert, darum nur zwei schmale Ringe zur Erkennung
    for (const d of [-0.012, 0.012]) netz(zyl(0.0097, 0.004), ms.isolierung(0x7a4a22), d, 0, 0, g).rotation.z = Math.PI / 2;
    scene.add(g);
    return g;
  });

  // ---- Leiter: ein Satz Zylinder für alle Ansichten (je Bild ein Zeichenaufruf)
  const STUECKE = STRECKEN.length * N_TEIL;
  const rohrGeo = bs.geometrie("sk-rohr", () => new CylinderGeometry(1, 1, 1, bs.seg(14, 9), 1, true));
  const kugelGeo = bs.geometrie("sk-ecke", () => new SphereGeometry(1, bs.seg(14, 9), bs.seg(10, 7)));
  const metallMat = bs.material("sk-metall", () => new MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.4 }));
  const rohrMat = bs.material("sk-rohrmat", () => new MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, transparent: true, opacity: 0.5, depthWrite: false }));
  const instanzen = (geo: Mesh["geometry"], mat: MeshStandardMaterial | MeshBasicMaterial, n: number, ordnung = 0) => {
    const m = new InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < n; i++) m.setColorAt(i, GRAU);
    m.frustumCulled = false; m.renderOrder = ordnung;
    scene.add(m);
    return m;
  };
  const rohre = instanzen(rohrGeo, metallMat, STUECKE, 3), ecken = instanzen(kugelGeo, metallMat, ECKEN.length, 3);
  // Wände unter den Leitern in der Höhenansicht, mit einer Linie je Volt
  const wandMat = bs.material("sk-wand", () => {
    const m = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHoehe;").replace("#include <project_vertex>", "#include <project_vertex>\nvHoehe = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHoehe;").replace("#include <dithering_fragment>",
        `#include <dithering_fragment>\nfloat volt = (vHoehe - ${Y_ROHR.toFixed(4)}) / ${(HUB / K.U).toFixed(4)};\nfloat ab = abs(volt - floor(volt + 0.5));\nfloat strich = 1.0 - smoothstep(0.03, 0.03 + fwidth(volt), ab);\ngl_FragColor = mix(gl_FragColor, vec4(1.0, 1.0, 1.0, 0.5), strich);`);
    };
    return m;
  });
  const waende = instanzen(bs.geometrie("sk-wandgeo", () => new BoxGeometry(1, 1, 1)), wandMat, STUECKE, 2);

  // ---- Teilchen
  const MAX_TEILCHEN = 900;
  const teilchenMat = bs.material("sk-teilchen", () => new MeshBasicMaterial({ color: 0xffffff }));
  const teilchen = instanzen(bs.geometrie("sk-teilchengeo", () => new IcosahedronGeometry(0.0021, 1)), teilchenMat, MAX_TEILCHEN, 1);
  teilchen.instanceColor = null;

  // ---- Maßstab der Höhenansicht an der Batterie
  const massstab = new Group();
  netz(zyl(0.0016, HUB), ms.alu, X.bat - 0.032, Y_ROHR + HUB / 2, Z, massstab);
  for (let v = 0; v <= K.U; v++) {
    netz(block(0.012, 0.0012, 0.0012), ms.alu, X.bat - 0.027, Y_ROHR + (HUB * v) / K.U, Z, massstab);
    if (v % 2 === 0) { const s = beschriftung([{ text: `${v} V` }], 0.014, { mess: true }); s.position.set(X.bat - 0.05, Y_ROHR + (HUB * v) / K.U, Z); massstab.add(s); }
  }
  scene.add(massstab);

  // ---- Schilder
  const plus = wort("+", 0.026, 0xff9a90), minus = wort("−", 0.026, 0x9cc0ff);
  const sBat = wort("Batterie"), sSchalter = wort("Schalter"), sKurz = wort("Kurzschluss: Sicherung aus", 0.016, 0xffd23f);
  scene.add(plus, minus, sBat, sSchalter, sKurz);
  const werteSchilder = new Group();
  scene.add(werteSchilder);
  let werteText = "";
  const setzeWerte = () => {
    const teile = !z.werte ? [] : PLAETZE.flatMap((p) => {
      const t = e.platz[p];
      if (t.teil !== LAMPE && t.teil !== WIDERSTAND) return [];
      const u = `${komma(t.u, 1)} V`, i = `${komma(t.i, 2)} A`;
      return [{ p, text: z.modell === GAS ? i : z.modell === HOEHE ? u : `${u}, ${i}` }];
    });
    const neu = JSON.stringify([teile, z.modell]);
    if (neu === werteText) return;
    werteText = neu;
    for (const s of [...werteSchilder.children] as Sprite[]) { s.material.map?.dispose(); s.material.dispose(); s.removeFromParent(); }
    for (const t of teile) { const s = wort(t.text, 0.013, 0xffe9a8); s.userData.platz = t.p; werteSchilder.add(s); }
  };

  // ======== Zustand der Anzeige: folgt den gerechneten Werten an allen Orten gleichzeitig und gleich schnell
  const knoten = Object.keys(KNOTEN) as Knoten[];
  const pSoll = {} as Record<Knoten, number>, pIst = {} as Record<Knoten, number>;
  const fluss = STRECKEN.map(() => ({ soll: 0, ist: 0, phase: 0, n: 0, su: new Float32Array(N_STUETZ + 1) }));
  let hub = z.modell === HOEHE ? 1 : 0;
  let schmutzig = true;
  const iVon = (s: Strecke, k: number) => (s.art === "platz" ? e.platz[s.platz!].i : k === 6 ? e.platz[4].i : e.iGesamt);
  const technisch = () => z.modell === HOEHE && z.oben === 1;
  const ziele = () => {
    e = loese(z);
    // Ein Leiter ohne Verbindung zur Batterie hat keinen festgelegten Wert: grau und in der Höhenansicht flach auf dem Brett
    for (const k of knoten) pSoll[k] = e.v[k] === null && z.modell === HOEHE ? 0 : stufe(e.v[k], technisch() ? 1 : 0);
    // Elektronen laufen außen vom Minus- zum Pluspol, in der Batterie umgekehrt; in der technischen Sicht alles andersherum
    STRECKEN.forEach((s, k) => { fluss[k]!.soll = FLUSS * iVon(s, k) * (s.art === "batterie" ? 1 : -1) * (technisch() ? -1 : 1); });
    schmutzig = true;
  };
  ziele();
  for (const k of knoten) pIst[k] = pSoll[k];
  fluss.forEach((f) => { f.ist = f.soll; });

  /** Druck, Querschnitt und Lücke an der Stelle q (0 bis 1) einer Strecke */
  const profil = { p: 0, flaeche: 1, da: true, lose: false };
  const lies = (s: Strecke, q: number) => {
    const a = pIst[s.von], b = pIst[s.bis];
    profil.flaeche = 1; profil.da = true; profil.lose = e.v[q < 0.5 ? s.von : s.bis] === null;
    if (s.art === "leitung") { profil.p = a; return profil; }
    if (s.art === "batterie") {
      // Anschluss der Plusklemme hinter der Sicherung, dann die Batterie als Pumpe
      if (q < 0.12) { profil.p = pIst.P; if (e.kurzschluss && q > 0.05) profil.da = false; return profil; }
      profil.p = a + (b - a) * Math.min(1, (q - 0.12) / 0.76);
      return profil;
    }
    const teil = s.art === "schalter" ? (z.schalter ? DRAHT : LEER) : teilAuf(z, s.platz!);
    const lo = teil === LEER ? 0.29 : 0.24, hi = 1 - lo;
    if (q < lo) { profil.p = a; return profil; }
    if (q > hi) { profil.p = b; return profil; }
    if (teil === LEER) { profil.da = false; profil.p = 0.5; return profil; }
    profil.p = a + (b - a) * ((q - lo) / (hi - lo));
    if (teil !== DRAHT) profil.flaeche = teil === LAMPE ? 0.36 : 0.2;
    return profil;
  };
  const yVon = (p: number) => Y_ROHR + HUB * hub * p;

  const M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), D = new Vector3(), S = new Vector3(), OBEN = new Vector3(0, 1, 0), C = new Color();
  const NICHTS = new Matrix4().makeScale(0, 0, 0);
  const leiterFarbe = new Color(0xc9ced6), brueckeFarbe = new Color(0xf0a030);

  const zeichneLeiter = () => {
    const real = z.modell === REAL;
    let i = 0;
    for (const s of STRECKEN) {
      const L = laengeVon(s), dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1];
      for (let k = 0; k < N_TEIL; k++, i++) {
        const q0 = k / N_TEIL, q1 = (k + 1) / N_TEIL, w = lies(s, (q0 + q1) / 2);
        const p = w.p, da = w.da, fl = w.flaeche, farbP = w.lose ? 0.5 : p;
        if (!da || (real && s.art === "schalter" && q0 >= 0.24 && q1 <= 0.76) || (real && s.art === "batterie" && q0 > 0.1 && q1 < 0.9)) { rohre.setMatrixAt(i, NICHTS); waende.setMatrixAt(i, NICHTS); continue; }
        // Rampe: Anfang und Ende des Stücks auf ihrer eigenen Höhe, auf ebenen Stücken gleich
        const y0 = yVon(lies(s, q0 + 1e-4).da ? profil.p : p), y1 = yVon(lies(s, q1 - 1e-4).da ? profil.p : p);
        D.set(dx * (q1 - q0), y1 - y0, dz * (q1 - q0));
        const l = D.length();
        Q.setFromUnitVectors(OBEN, D.divideScalar(l));
        const r = real ? (s.platz && teilAuf(z, s.platz) === DRAHT ? R_REAL * 1.35 : R_REAL) : R_ROHR * Math.sqrt(fl);
        V.set(s.a[0] + (dx * (q0 + q1)) / 2, (y0 + y1) / 2, s.a[1] + (dz * (q0 + q1)) / 2);
        rohre.setMatrixAt(i, M.compose(V, Q, S.set(r, l * 1.002, r)));
        rohre.setColorAt(i, real ? (s.platz && teilAuf(z, s.platz) === DRAHT && q0 >= 0.16 && q1 <= 0.84 ? brueckeFarbe : leiterFarbe) : farbeZu(farbP, C));
        const h = Math.max(1e-4, yVon(p) - Y0);
        waende.setMatrixAt(i, M.compose(V.set(V.x, Y0 + h / 2, V.z), Q.identity(), S.set(Math.abs(dx) ? L / N_TEIL : 0.0025, h, Math.abs(dz) ? L / N_TEIL : 0.0025)));
        waende.setColorAt(i, farbeZu(farbP, C));
      }
    }
    ECKEN.forEach((k, n) => {
      const r = real ? R_REAL * 1.7 : R_ROHR * 1.02;
      ecken.setMatrixAt(n, M.compose(V.set(k.p[0], yVon(pIst[k.k]), k.p[1]), Q.identity(), S.set(r, r, r)));
      ecken.setColorAt(n, real ? leiterFarbe : farbeZu(e.v[k.k] === null ? 0.5 : pIst[k.k], C));
    });
    for (const m of [rohre, ecken, waende]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    // Teilchenzahlen je Strecke
    const gleich = technisch();
    STRECKEN.forEach((s, k) => {
      const f = fluss[k]!;
      f.n = summen((q) => { const w = lies(s, q); return w.da ? (gleich || w.lose ? dichte(0.5) * w.flaeche : dichte(w.p) * w.flaeche) : 1e-6; }, laengeVon(s), f.su);
    });
    // Bauteile, die mit der Höhe wandern
    PLAETZE.forEach((p, n) => {
      const s = platzStrecke[p], t = teilAuf(z, p), l = lampen[n]!;
      const yMitte = yVon(t === LEER ? Math.min(pIst[s.von], pIst[s.bis]) : (pIst[s.von] + pIst[s.bis]) / 2);
      nummern[n]!.position.y = real ? Y0 + 0.006 : yMitte;
      l.g.visible = t === LAMPE;
      l.sockel.visible = real;
      l.birne.position.y = real ? Y0 + 0.026 : yMitte + 0.008;
      widerstaende[n]!.visible = t === WIDERSTAND && real;
      const w = werteSchilder.children.find((c) => c.userData.platz === p);
      if (w) w.position.set(mitte(s)[0] + (winkel(s) ? 0.05 : 0), (real ? Y_ROHR + (t === LAMPE ? 0.03 : 0.024) : yMitte + (t === LAMPE ? 0.03 : 0.022)), mitte(s)[1] + (winkel(s) ? 0.02 : 0));
    });
    const yp = yVon(pIst.Q), ym = yVon(pIst.M);
    plus.position.set(X.bat - 0.03, yp + 0.016, -Z);
    minus.position.set(X.bat + 0.026, ym + 0.016, Z + 0.012);
    sBat.position.set(X.bat - (real ? 0 : 0.045), (real ? Y0 + 0.045 : (yp + ym) / 2 + 0.01), 0);
    sSchalter.position.set(sx, (real ? Y0 + 0.02 : yVon(Math.max(pIst.P, pIst.A)) + 0.02), sz - 0.03);
    sKurz.position.set(0, Y0 + 0.07 + HUB * hub * 0.6, 0);
  };

  const zeichneTeilchen = (zeit: number) => {
    let n = 0;
    STRECKEN.forEach((s, k) => {
      const f = fluss[k]!, dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = laengeVon(s);
      const ganz = Math.floor(f.phase), rest = f.phase - ganz;
      for (let i = 0; i < f.n && n < MAX_TEILCHEN; i++) {
        const q = ortVon(i + rest, f.su), nr = i - ganz;
        const w = lies(s, q);
        if (!w.da) continue;
        const r = R_ROHR * Math.sqrt(w.flaeche) * 0.68 * Math.sqrt(streu(nr, k + 1)), a = 6.2832 * streu(nr, k + 21) + (ruhig ? 0 : 0.5 * Math.sin(zeit * (2 + 3 * streu(nr, 5)) + nr));
        const quer = r * Math.cos(a), hoch = r * Math.sin(a);
        M.makeTranslation(s.a[0] + dx * q - (dz / L) * quer, yVon(w.p) + hoch, s.a[1] + dz * q + (dx / L) * quer);
        teilchen.setMatrixAt(n++, M);
      }
    });
    teilchen.count = n;
    teilchen.instanceMatrix.needsUpdate = true;
  };

  const ansichtSetzen = () => {
    const real = z.modell === REAL, hoehe = z.modell === HOEHE;
    rohre.material = ecken.material = real ? metallMat : rohrMat;
    wirklich.visible = real;
    teilchen.visible = !real;
    teilchenMat.color.setHex(technisch() ? 0xffd23f : 0xf4f8ff);
    waende.visible = massstab.visible = hoehe;
    sKurz.visible = e.kurzschluss;
  };
  ansichtSetzen(); setzeWerte();

  // ======== Plätze finden und hervorheben
  const ortVonZiel = (t: Ziel, aus: Vector3) => {
    const s = t === "schalter" ? STRECKEN[1]! : platzStrecke[t], [x, zz] = mitte(s);
    return aus.set(x, yVon((pIst[s.von] + pIst[s.bis]) / 2), zz);
  };
  const treffer = (x: number, y: number): Ziel | null => {
    const r = host.getBoundingClientRect();
    let best: Ziel | null = null, d = Math.max(48, r.width * 0.075);
    for (const t of [...PLAETZE, "schalter"] as Ziel[]) {
      // Feld auf dem Brett und Bauteil in der Höhe zählen beide
      for (const hoch of [true, false]) {
        ortVonZiel(t, zielMitte);
        if (!hoch) zielMitte.y = Y0;
        zielMitte.project(camera);
        const ab = Math.hypot(r.left + ((zielMitte.x + 1) / 2) * r.width - x, r.top + ((1 - zielMitte.y) / 2) * r.height - y);
        if (ab < d) { d = ab; best = t; }
      }
    }
    return best;
  };
  const hebe = (ziel: Ziel | null, alle: boolean) => {
    felder.forEach((f, i) => { const m = f.material as MeshStandardMaterial; const an = ziel === PLAETZE[i]; m.color.setHex(an ? 0xffd23f : alle ? 0x7d93b2 : 0x55606f); m.emissive.setHex(an ? 0x5a4500 : alle ? 0x1d3350 : 0); });
  };
  bruecke.treffer = treffer; bruecke.hebe = hebe;

  let zeit = 0;
  B.beiZeichnen((_alpha, dt) => {
    zeit += dt;
    const k = 1 - Math.exp(-dt * 9);
    let rest = 0;
    for (const n of knoten) { const d = pSoll[n] - pIst[n]; if (Math.abs(d) > 1e-3) { pIst[n] += d * k; rest = 1; } else pIst[n] = pSoll[n]; }
    const hubSoll = z.modell === HOEHE ? 1 : 0;
    if (Math.abs(hubSoll - hub) > 1e-3) { hub += (hubSoll - hub) * k; rest = 1; } else if (hub !== hubSoll) { hub = hubSoll; rest = 1; }
    if (rest || schmutzig) { schmutzig = rest === 1; zeichneLeiter(); }
    for (const f of fluss) { f.ist += (f.soll - f.ist) * k; f.phase += f.ist * dt; }
    if (teilchen.visible) zeichneTeilchen(zeit);
    const w = z.schalter ? 0 : 0.7;
    hebelW += (w - hebelW) * Math.min(1, dt * 14);
    hebel.rotation.z = hebelW;
    lampen.forEach((l, i) => {
      if (!l.g.visible) { l.hell = 0; return; }
      l.hell += (helligkeit(e.platz[PLAETZE[i]!].p) - l.hell) * k;
      l.faden.color.setRGB(0.35 + 0.65 * l.hell, 0.29 + 0.62 * l.hell, 0.23 + 0.35 * l.hell);
      l.schein.material.opacity = Math.min(1, 1.15 * l.hell);
      const g = 0.03 + 0.075 * l.hell;
      l.schein.scale.set(g, g, 1);
    });
  });

  return {
    setZustand(neu) { z = normalisiere(neu); ziele(); ansichtSetzen(); setzeWerte(); schmutzig = true; },
    setModus() { /* nur eine Darstellung, die Ansichten wählt das Kind in der Bauleiste */ },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      if (bruecke.treffer === treffer) { bruecke.treffer = null; bruecke.hebe = null; }
      B.dispose();
    },
  };
};
