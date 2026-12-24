// 3D-Szene der Ablenkröhre (three.js). Die Bahn kommt aus physik.ts, hier wird sie nur gezeichnet.
// Aufbau: Glaskolben mit Elektronenkanone im Hals, zwei Ablenkplatten, dazwischen der Leuchtschirm mit Zentimeterraster, gehalten von einem
// Röhrenständer mit Fassung (Bauteile in teile.ts); davor auf dem Tisch das Hochspannungsnetzgerät (Heizung, U_B) und das Netzgerät für die
// Ablenkspannung. Koordinaten: x längs des Strahls, x = 0 am Plattenanfang.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group,
  LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, SphereGeometry, SRGBColorSpace, Vector3,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, rundQuader } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil, halsProfil, kolbenProfil, quetschfuss } from "../ui/glas";
import { kanone as baueKanone } from "../ui/kanone";
import { labor, standschatten } from "../ui/labor";
import { stab } from "../ui/laborteile";
import { materialSatz } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, bahn, normalisiere, type AblenkZustand } from "./physik";
import { buendle, durchfuehrung, glimmer, messleitung, netzgeraet, netzkabel, staender, warnschild } from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 16, el: 12, dist: 0.54, ziel: [0.02, -0.03, 0], schmal: 0.95, schmalQuer: 1.05 },
  messblick: { az: 0, el: 0, dist: 0.215, ziel: [0.05, 0, 0], schmal: 0.95 },
};
const UP = new Vector3(0, 1, 0);
const TISCH = -0.135;
/** Raster-Platte: etwas größer als das Raster, damit die Zahlen Platz haben (10 Pixel je mm) */
const BILD = { x0: -0.009, x1: 0.109, y0: -0.0405, y1: 0.035 };
const PX = 10;

function rasterTextur(hell: boolean): CanvasTexture {
  const b = Math.round((BILD.x1 - BILD.x0) * 1000 * PX), h = Math.round((BILD.y1 - BILD.y0) * 1000 * PX);
  const c = document.createElement("canvas");
  c.width = b; c.height = h;
  const g = c.getContext("2d")!;
  const X = (x: number) => (x - BILD.x0) * 1000 * PX, Y = (y: number) => (BILD.y1 - y) * 1000 * PX;
  g.fillStyle = hell ? "#eef3ea" : "#0d1d18";
  g.fillRect(0, 0, b, h);
  const linie = hell ? "#3b5a4a" : "#7fb89a", tinte = hell ? "#14241c" : "#dcf5e6";
  const strich = (x1: number, y1: number, x2: number, y2: number, w: number) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  g.strokeStyle = linie;
  // Millimeterteilung an der senkrechten Achse, Zentimeterraster über den ganzen Schirm
  for (let mm = -26; mm <= 26; mm++) strich(X(0), Y(mm / 1000), X(0) + (mm % 5 === 0 ? 24 : 12), Y(mm / 1000), 1.4);
  for (let i = 0; i <= 10; i++) strich(X(i / 100), Y(0.026), X(i / 100), Y(-0.026), i === 0 ? 4 : 1.8);
  for (let j = -2; j <= 2; j++) strich(X(0), Y(j / 100), X(0.1), Y(j / 100), j === 0 ? 4 : 1.8);
  g.fillStyle = tinte;
  g.font = "700 48px system-ui, sans-serif";
  g.textAlign = "center"; g.textBaseline = "top";
  for (let i = 0; i <= 10; i++) g.fillText(String(i), X(i / 100), Y(-0.0314));
  g.textAlign = "right"; g.textBaseline = "middle";
  for (let j = -2; j <= 2; j++) g.fillText(String(j), X(0) - 16, Y(j / 100));
  // rechts wiederholt: links verdeckt die Kanone einen Teil der Zahlen
  g.textAlign = "left";
  for (let j = -2; j <= 2; j++) g.fillText(String(j), X(0.1) + 12, Y(j / 100));
  g.font = "600 36px system-ui, sans-serif";
  g.textAlign = "right"; g.fillText("y in cm", X(0.022), Y(0.0318));
  g.fillText("x in cm", X(0.104), Y(-0.0362));
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  return tex;
}

function pfeil(farbe: number) {
  const mat = new MeshBasicMaterial({ color: farbe });
  const schaft = new Mesh(new CylinderGeometry(1, 1, 1, 10), mat), spitze = new Mesh(new ConeGeometry(1, 1, 16), mat);
  const gruppe = new Group();
  gruppe.add(schaft, spitze);
  return {
    gruppe,
    setze(von: readonly [number, number, number], richtung: Vector3, laenge: number) {
      const kopf = Math.min(0.007, laenge * 0.45);
      schaft.scale.set(0.001, Math.max(0.0001, laenge - kopf), 0.001);
      schaft.position.set(0, (laenge - kopf) / 2, 0);
      spitze.scale.set(0.003, kopf, 0.003);
      spitze.position.set(0, laenge - kopf / 2, 0);
      gruppe.position.set(...von);
      gruppe.quaternion.setFromUnitVectors(UP, richtung);
    },
  };
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let modus: Modus = opts.modus;
  let z: AblenkZustand = normalisiere(opts.zustand);
  let ansichtId = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, onBewegt: opts.onBewegt, onVerloren: opts.onVerloren, zoom: [0.12, 1.2] });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, {
    licht: "gedimmt", helligkeit: 1.15, radius: 0.27, mitte: [0.01, TISCH + 0.05, 0.02],
    tisch: { art: "stein", breite: 0.68, tiefe: 0.42, x: 0.01, z: 0.01, y: TISCH },
  });
  const heizlicht = new PointLight(0xff8a3c, 0, 0.045, 1.5);
  heizlicht.position.set(-0.03, 0, 0.005);
  scene.add(heizlicht);

  // ---- Glaskolben mit Hals nach links (Profile sind stehend, um 90° gekippt)
  const RK = 0.085, RH = 0.023, MX = 0.047;
  const glasMat = glasMaterial(bs);
  const kolben = glasteil(bs, kolbenProfil({ radius: RK, halsRadius: RH, punkte: bs.leicht ? 24 : 36 }), { schluessel: "ablenk-kolben", segmente: bs.seg(64, 44) });
  const hals = glasteil(bs, halsProfil({ halsRadius: RH, oben: -RK * Math.cos(Math.asin(RH / RK)), unten: -0.165 }), { schluessel: "ablenk-hals" });
  for (const t of [kolben, hals]) { t.rotation.z = -Math.PI / 2; t.position.x = MX; scene.add(t); }

  // ---- Ständer, Geräte, Leitungen: nur in der Realansicht
  const traeger = new Group();
  scene.add(traeger);

  // ---- Elektronenkanone im Hals
  const kn = baueKanone(bs, { stiel: 0, massstab: 1.15 });
  kn.gruppe.position.set(-K.vorlauf, 0, 0);
  scene.add(kn.gruppe);

  const starr = new Group(), anzeigen = new Group();
  // Quetschfuß am Halsende, Haltestab und Zuleitungen zur Kanone
  const fussX = MX - 0.143;
  const fuss = quetschfuss(bs, { halsRadius: RH, unten: 0 });
  fuss.rotation.z = -Math.PI / 2;
  fuss.position.set(fussX, 0, 0);
  starr.add(fuss);
  const draht = (von: [number, number, number], nach: [number, number, number], r = 0.0006) =>
    starr.add(stab(bs, new Vector3(...von), new Vector3(...nach), r, ms.chrom, 8));
  draht([fussX + 0.008, -0.0175, 0], [-K.vorlauf - 0.002, -0.0175, 0], 0.0012);
  // die Zuleitungen setzen an den oberen Stummeln der Durchführungen im Quetschfuß an
  const stift = RH * 0.92 * 0.55;
  draht([fussX + 0.016, stift, 0], [-0.0345, 0.0025, 0.0024]);
  draht([fussX + 0.016, -stift, 0], [-0.0345, -0.0025, -0.0024]);

  const st = staender(bs, starr, MX - 0.165, MX + RK + 0.0106, TISCH);
  const hv = netzgeraet(bs, starr, anzeigen, "ablenk-ub", new Vector3(-0.115, TISCH, 0.076), 0.11,
    [[-0.29, "gelb"], [-0.15, "gelb"], [0.02, "schwarz"], [0.16, "rot"]]);
  const abl = netzgeraet(bs, starr, anzeigen, "ablenk-ua", new Vector3(0.15, TISCH, 0.076), 0.11, [[-0.2, "rot"], [0.1, "blau"]]);
  const schild = warnschild(bs);
  schild.position.set(-0.115 + 0.0552, TISCH + 0.033, 0.076);
  starr.add(schild);

  // Hochspannungsgerät → Anschlussfeld: Heizung (zweimal gelb), Kathode (schwarz), Anode (rot)
  [st.heizung[0], st.heizung[1], st.kathode, st.anode].forEach((ziel, i) => {
    const von = hv.anschluesse[i]!, x = von.ende.x;
    messleitung(bs, starr, von, ziel, [
      new Vector3(x - 0.022, TISCH + 0.004, 0.15 - 0.004 * i),
      new Vector3(-0.2 + 0.009 * i, TISCH + 0.004, 0.103),
      new Vector3(-0.19 + 0.01 * i, TISCH + 0.014, 0.054),
      new Vector3(ziel.ende.x - 0.012, -0.088 + 0.002 * i, 0.052),
    ], TISCH);
  });
  // Ablenkgerät → Durchführungen hinten am Kolben: rot oben, blau unten
  const mitte = new Vector3(MX, 0, 0);
  const stutzenGlas = new Group();
  const oben = durchfuehrung(bs, starr, stutzenGlas, mitte, RK, new Vector3(0, 0.55, -0.835), "rot", new Vector3(MX - 0.006, K.d / 2 + 0.0006, -0.0016));
  const unten = durchfuehrung(bs, starr, stutzenGlas, mitte, RK, new Vector3(0, -0.6, -0.8), "blau", new Vector3(MX - 0.006, -K.d / 2 - 0.0006, -0.0016));
  // rot: hinter der Röhre flach nach unten auf den Tisch, hinter und rechts am Ablenkgerät vorbei nach vorn
  messleitung(bs, starr, abl.anschluesse[0]!, oben, [
    new Vector3(0.14, TISCH + 0.004, 0.142), new Vector3(0.218, TISCH + 0.004, 0.112), new Vector3(0.222, TISCH + 0.004, 0.0),
    new Vector3(0.19, TISCH + 0.004, -0.11), new Vector3(0.155, -0.06, -0.14), new Vector3(0.095, 0.045, -0.135),
  ], TISCH);
  messleitung(bs, starr, abl.anschluesse[1]!, unten, [
    new Vector3(0.19, TISCH + 0.004, 0.138), new Vector3(0.24, TISCH + 0.004, 0.08), new Vector3(0.21, TISCH + 0.004, -0.08),
    new Vector3(0.09, TISCH + 0.01, -0.13),
  ], TISCH);
  netzkabel(bs, starr, [new Vector3(-0.145, TISCH + 0.018, 0.045), new Vector3(-0.152, TISCH + 0.01, 0.028), new Vector3(-0.205, TISCH + 0.0025, 0.0), new Vector3(-0.27, TISCH + 0.0025, -0.09), new Vector3(-0.27, TISCH + 0.0025, -0.198), new Vector3(-0.27, TISCH - 0.006, -0.209), new Vector3(-0.27, TISCH - 0.055, -0.214)]);
  netzkabel(bs, starr, [new Vector3(0.18, TISCH + 0.018, 0.045), new Vector3(0.188, TISCH + 0.01, 0.028), new Vector3(0.25, TISCH + 0.0025, 0.0), new Vector3(0.29, TISCH + 0.0025, -0.09), new Vector3(0.29, TISCH + 0.0025, -0.198), new Vector3(0.29, TISCH - 0.006, -0.209), new Vector3(0.29, TISCH - 0.055, -0.214)]);
  const glimmerPlatte = glimmer(bs, starr, BILD, MX + RK - 0.002);
  traeger.add(buendle(bs, "ablenk:starr", starr), anzeigen, glimmerPlatte, stutzenGlas);
  for (const [x, z2, bx, tz] of [[-0.115, 0.076, 0.11, 0.055], [0.15, 0.076, 0.11, 0.055], [0.011, -0.004, 0.31, 0.062]] as const) {
    const s = standschatten(bs, bx, tz, TISCH, 0.45);
    s.position.x = x; s.position.z = z2;
    traeger.add(s);
  }

  // ---- Schirm mit Raster
  const dunkel = rasterTextur(false), hell = rasterTextur(true);
  dunkel.anisotropy = hell.anisotropy = B.renderer.capabilities.getMaxAnisotropy();
  B.beiEntsorgen(() => { dunkel.dispose(); hell.dispose(); });
  const schirmMat = new MeshBasicMaterial({ map: dunkel, side: DoubleSide });
  const schirm = new Mesh(new PlaneGeometry(BILD.x1 - BILD.x0, BILD.y1 - BILD.y0), schirmMat);
  schirm.position.set((BILD.x0 + BILD.x1) / 2, (BILD.y0 + BILD.y1) / 2, -0.0012);
  scene.add(schirm);

  // ---- Platten (lang oder kurz), mit Zeichen für das Vorzeichen
  const schemaBlech = ms.blech(0xb9c0ca);
  const plattenGeo = (l: number) => bs.geometrie(`ablenk:platte:${l}`, () => rundQuader(l, 0.0012, 0.012, 0.0004, 1));
  const platten = [1, -1].map((s) => {
    const m = new Mesh(plattenGeo(K.lLang), ms.alu);
    scene.add(m);
    return { m, s };
  });
  const zeichen = [1, -1].map(() => [beschriftung([{ text: "+" }], 0.011), beschriftung([{ text: "−" }], 0.011)] as const);
  zeichen.forEach(([p, n], i) => { for (const sp of [p, n]) { sp.position.set(-0.008, (i ? -1 : 1) * (K.d / 2 + 0.008), 0.004); scene.add(sp); } });
  const plattenLegen = () => {
    const l = z.platten === 1 ? K.lKurz : K.lLang;
    const d = z.unbekannt === 2 ? K.dUnbekannt : K.d;
    platten.forEach(({ m, s }) => {
      m.geometry = plattenGeo(l);
      m.position.set(l / 2, s * (d / 2 + 0.0006), 0.0045);
    });
    for (const { m } of platten) m.visible = z.unbekannt !== 2;
    for (const b of blenden) { b.visible = z.unbekannt === 2; b.scale.x = l; b.position.x = l / 2; }
    zeichen.forEach(([p, n], i) => {
      const oben = i === 0;
      const plus = z.UA !== 0 && (z.UA > 0) === oben, minus = z.UA !== 0 && !plus;
      p.visible = plus; n.visible = minus;
    });
  };

  // verdeckte Platten (unbekannter Abstand): je ein Blech vor der Platte, der Abstand ist nicht zu sehen
  // Die Bleche laufen nach innen weich aus: keine Kante, die wie eine Platte aussieht
  const blendenBild = document.createElement("canvas");
  blendenBild.width = 4; blendenBild.height = 64;
  const bg = blendenBild.getContext("2d")!;
  const verlauf = bg.createLinearGradient(0, 0, 0, 64);
  verlauf.addColorStop(0.3, "rgba(107,116,128,1)");
  verlauf.addColorStop(1, "rgba(107,116,128,0)");
  bg.fillStyle = verlauf;
  bg.fillRect(0, 0, 4, 64);
  const blendenTextur = new CanvasTexture(blendenBild);
  blendenTextur.colorSpace = SRGBColorSpace;
  const blendenMat = new MeshBasicMaterial({ map: blendenTextur, transparent: true, depthWrite: false });
  B.beiEntsorgen(() => { blendenTextur.dispose(); blendenMat.dispose(); });
  const blenden = [1, -1].map((s) => {
    const m = new Mesh(new PlaneGeometry(1, 0.014), blendenMat);
    if (s < 0) m.rotation.z = Math.PI;
    m.position.set(0, s * 0.0215, 0.012);
    m.visible = false;
    scene.add(m);
    return m;
  });

  // ---- Strahl auf dem Schirm, Vergleichskurve, Zielkreuz, Messstelle
  const kern = new Roehre(140, 0xbfffd8, 0.95), hof = new Roehre(140, 0x35e08a, 0.22);
  scene.add(hof.mesh, kern.mesh);
  const NP = B.leicht ? 14 : 24;
  const punktPos = new Float32Array(NP * 3);
  const punktGeo = new BufferGeometry();
  punktGeo.setAttribute("position", new BufferAttribute(punktPos, 3));
  const punktMat = new PointsMaterial({ color: 0xffffff, size: 0.0022, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const punkte = new Points(punktGeo, punktMat);
  punkte.frustumCulled = false;
  scene.add(punkte);
  const treffer = new Mesh(new SphereGeometry(0.0022, 12, 8), new MeshBasicMaterial({ color: 0xbfffd8, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false }));
  scene.add(treffer);
  const MAXR = 101;
  const refPos = new Float32Array(MAXR * 3);
  const refGeo = new BufferGeometry();
  refGeo.setAttribute("position", new BufferAttribute(refPos, 3));
  const refMat = new PointsMaterial({ color: 0xffd24a, size: 0.0016, transparent: true, opacity: 0.95, depthWrite: false });
  const ref = new Points(refGeo, refMat);
  ref.frustumCulled = false;
  scene.add(ref);
  const zielMat = new MeshBasicMaterial({ color: 0xff5a3c });
  const ziel = new Group();
  for (const w of [Math.PI / 4, -Math.PI / 4]) { const s = new Mesh(new CylinderGeometry(0.0005, 0.0005, 0.008, 6), zielMat); s.rotation.z = w; ziel.add(s); }
  scene.add(ziel);
  const messLinie = new Mesh(new CylinderGeometry(0.00025, 0.00025, 0.052, 6), new MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.8 }));
  scene.add(messLinie);

  // ---- Schema: Feldpfeile E, Kraft und Geschwindigkeit
  const schema = new Group();
  scene.add(schema);
  const ePfeile = [0.15, 0.45, 0.75].map(() => pfeil(0x138a5c));
  for (const p of ePfeile) schema.add(p.gruppe);
  const pF = pfeil(0xd23b2f), pV = pfeil(0x2563eb);
  schema.add(pF.gruppe, pV.gruppe);
  const tE = beschriftung([{ text: "E", kursiv: true }], 0.013), tF = beschriftung([{ text: "F", kursiv: true }], 0.013), tV = beschriftung([{ text: "v", kursiv: true }], 0.013);
  tE.material.color.setHex(0x138a5c); tF.material.color.setHex(0xd23b2f); tV.material.color.setHex(0x2563eb);
  schema.add(tE, tF, tV);

  // ---- Schilder (nur im Aufbau)
  const teile = [
    { text: "Elektronenkanone", pos: [-0.04, 0.035, 0.01] },
    { text: "Ablenkplatte", pos: [0.075, 0.043, 0.02] },
    { text: "Leuchtschirm", pos: [0.1, -0.052, 0.02] },
    { text: "Netzgerät: Beschleunigung", pos: [-0.115, TISCH + 0.085, 0.12] },
    { text: "Netzgerät: Ablenkung", pos: [0.15, TISCH + 0.085, 0.12] },
  ].map((t) => { const sp = beschriftung([{ text: t.text }], 0.009); sp.position.set(t.pos[0]!, t.pos[1]!, t.pos[2]!); scene.add(sp); return sp; });

  // ---- Zustand → Szene
  let weg: [number, number][] = [];
  const zustandAnwenden = () => {
    const b = bahn(z);
    kn.heizen(z.heizung);
    heizlicht.intensity = z.heizung ? 0.15 : 0;
    hv.anzeige.zeige(z.unbekannt === 1 ? "- - -" : (z.UB / 1000).toFixed(1).replace(".", ","), "kV");
    abl.anzeige.zeige((z.UA / 1000).toFixed(1).replace(".", ",").replace("-", "−"), "kV");
    plattenLegen();
    weg = b.punkte;
    const p: number[] = [];
    if (b.sichtbar) {
      p.push(-K.vorlauf, 0, 0.0004);
      for (const [x, y] of b.punkte) p.push(x, y, 0.0004);
    }
    kern.setze(p, () => 0.00055);
    hof.setze(p, () => 0.0018);
    treffer.visible = b.sichtbar && b.ende !== "rand";
    if (treffer.visible) treffer.position.set(b.xEnde, b.yEnde, 0.001);
    ref.visible = z.refB > 0;
    if (ref.visible) {
      const r = bahn(z, z.refA, z.refB).punkte.filter((_, i) => i % 3 === 0);
      r.forEach(([x, y], i) => refPos.set([x, y, 0.0008], i * 3));
      refGeo.setDrawRange(0, r.length);
      (refGeo.attributes.position as BufferAttribute).needsUpdate = true;
    }
    ziel.visible = z.zielX > 0;
    ziel.position.set(z.zielX / 100, z.zielY / 100, 0.0012);
    messLinie.visible = z.ablesen > 0;
    messLinie.position.set(z.xm / 100, 0, 0);
    // Schema: E zeigt von der positiven zur negativen Platte, die Kraft auf das Elektron entgegengesetzt
    const l = z.platten === 1 ? K.lKurz : K.lLang, d = z.unbekannt === 2 ? K.dUnbekannt : K.d;
    const s = Math.sign(z.UA);
    const dir = new Vector3(0, -s || -1, 0);
    const h = z.unbekannt === 2 ? 0.036 : d - 0.004;
    ePfeile.forEach((pf, i) => { pf.gruppe.visible = s !== 0; pf.setze([l * (0.2 + 0.3 * i), s >= 0 ? h / 2 : -h / 2, 0.006], dir, h); });
    tE.visible = s !== 0;
    tE.position.set(l * 0.8 + 0.006, -0.012 * (s || 1), 0.008);
    const xf = Math.min(l * 0.6, b.xEnde);
    const iF = Math.max(0, weg.findIndex(([x]) => x >= xf));
    const pt = weg[iF] ?? [0, 0];
    pF.gruppe.visible = tF.visible = b.sichtbar && s !== 0;
    pF.setze([pt[0], pt[1], 0.008], new Vector3(0, s || 1, 0), 0.014);
    tF.position.set(pt[0] - 0.005, pt[1] + 0.012 * (s || 1), 0.008);
    pV.gruppe.visible = tV.visible = b.sichtbar;
    pV.setze([0.004, 0, 0.008], new Vector3(1, 0, 0), 0.018);
    tV.position.set(0.017, -0.006, 0.008);
  };

  const farben = () => {
    const real = modus === "real";
    B.hintergrund(real ? 0x0a0f18 : 0xf1f4f8);
    glasStil(glasMat, real ? { deckkraft: 0.035, rand: 0.5, farbe: 0xaed8ff } : { deckkraft: 0.07, rand: 0.12, farbe: 0x7a8da6 });
    kern.stil(real ? 0xbfffd8 : 0x0f8a4c, 0.95, real);
    hof.stil(real ? 0x35e08a : 0x35b070, real ? 0.25 : 0.2, real);
    (treffer.material as MeshBasicMaterial).color.setHex(real ? 0xbfffd8 : 0x0f8a4c);
    refMat.color.setHex(real ? 0xffd24a : 0x9a6b00);
    schirmMat.map = real ? dunkel : hell;
    schirmMat.needsUpdate = true;
    lab.setSchema(!real);
    traeger.visible = real;
    for (const { m } of platten) m.material = real ? ms.alu : schemaBlech;
    schema.visible = !real;
    punkte.visible = real;
    for (const [p, n] of zeichen) for (const sp of [p, n]) sp.material.color.setHex(real ? 0xffffff : 0x1c2733);
    for (const t of teile) t.material.color.setHex(real ? 0xe6edf7 : 0x2c3442);
  };
  const schilderZeigen = () => {
    const nah = ansichtId === "messblick";
    teile.forEach((t, i) => { t.visible = !nah && (modus === "real" || i < 3); });
  };
  farben();
  zustandAnwenden();
  schilderZeigen();

  let phase = 0;
  B.beiZeichnen((_, dt) => {
    // laufende Punkte entlang der Spur (Tempo stark verlangsamt)
    phase = (phase + dt * 0.08) % (K.breite / NP);
    if (modus !== "real" || weg.length < 2) { punkte.visible = false; return; }
    punkte.visible = true;
    const ende = weg.at(-1)![0];
    for (let k = 0; k < NP; k++) {
      const x = Math.min(ende, phase + (k * K.breite) / NP);
      let i = 1;
      while (i < weg.length - 1 && weg[i]![0] < x) i++;
      const [x0, y0] = weg[i - 1]!, [x1, y1] = weg[i]!;
      const t = x1 > x0 ? Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) : 0;
      punktPos.set([x, y0 + (y1 - y0) * t, 0.0016], k * 3);
    }
    (punktGeo.attributes.position as BufferAttribute).needsUpdate = true;
  });

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); zustandAnwenden(); farben(); schilderZeigen(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); schilderZeigen(); },
    setAnsicht(id) { ansichtId = id; B.setAnsicht(id); schilderZeigen(); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
