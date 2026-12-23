// 3D-Szene zu Wien-Filter (Ablenkröhre mit Leuchtschirm, Kondensator und Spulen) und Massenspektrometer (Vakuumkammer mit Detektor).
// Die Bahnen kommen aus physik.ts, hier werden sie nur gezeichnet. Koordinaten wie im Physik-Kern (m), je Versuch als eigene Gruppe verschoben.
// Schema (setModus): Feldsymbole, Feld- und Kraftpfeile.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, SphereGeometry, Sprite, SRGBColorSpace, Vector3,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, buchse, drehkoerper, grundplatte, kabel, kontaktschatten, spule } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil } from "../ui/glas";
import { kanone as baueKanone } from "../ui/kanone";
import { digitalGeraet } from "../ui/messgeraete3d";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, feldE, normalisiere, peaks, spulenB, spuren, tempoVon, type WienZustand } from "./physik";

const POSEN: Record<number, Record<string, Pose>> = {
  0: {
    aufbau: { az: 20, el: 13, dist: 0.66, ziel: [0, -0.04, 0], schmal: 0.95 },
    vorn: { az: 0, el: 0, dist: 0.42, ziel: [0.01, 0, 0] },
  },
  1: {
    aufbau: { az: 14, el: 10, dist: 0.98, ziel: [0, 0.005, 0], schmal: 1.05 },
    vorn: { az: 0, el: 0, dist: 0.86, ziel: [0, 0.005, 0] },
  },
};
/** Verschiebung der Physik-Koordinaten in die Szene je Versuch */
const VERSATZ: [number, number, number][] = [[-0.08, 0, 0], [-0.19, -0.04, 0]];
const SPURFARBEN = [0x4c8dff, 0x2fd39a, 0xff6a5c];
const UP = new Vector3(0, 1, 0);

function pfeil(farbe: number) {
  const mat = new MeshBasicMaterial({ color: farbe });
  const schaft = new Mesh(new CylinderGeometry(1, 1, 1, 10), mat);
  const spitze = new Mesh(new ConeGeometry(1, 1, 14), mat);
  const gruppe = new Group();
  gruppe.add(schaft, spitze);
  return {
    gruppe,
    setze(von: [number, number, number], richtung: [number, number, number], laenge: number) {
      gruppe.visible = laenge > 0.003;
      const kopf = Math.min(0.012, laenge * 0.45);
      schaft.scale.set(0.0015, Math.max(1e-4, laenge - kopf), 0.0015);
      schaft.position.set(0, (laenge - kopf) / 2, 0);
      spitze.scale.set(0.0048, kopf, 0.0048);
      spitze.position.set(0, laenge - kopf / 2, 0);
      gruppe.position.set(...von);
      gruppe.quaternion.setFromUnitVectors(UP, new Vector3(...richtung).normalize());
    },
  };
}

function textur(b: number, h: number, mal: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = b; c.height = h;
  mal(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  return t;
}

/** Feld aus der Ebene heraus: Kreis mit Punkt */
function punktSymbol(): CanvasTexture {
  return textur(64, 64, (g) => {
    g.strokeStyle = g.fillStyle = "#35c98a"; g.lineWidth = 6;
    g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(32, 32, 7, 0, Math.PI * 2); g.fill();
  });
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: WienZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansichtId = opts.ansicht in POSEN[0]! ? opts.ansicht : "aufbau";
  let posenVersuch = z.versuch;
  const B = baueBuehne(host, { label: opts.label, poses: { ...POSEN[z.versuch]! }, start: ansichtId, onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B);
  B.hintergrund(0x0b111b);
  scene.add(hemisphaerenlicht({ staerke: 0.55 }));
  const sonne = new DirectionalLight(0xffffff, 1.2);
  sonne.position.set(0.5, 1, 1.1);
  scene.add(sonne);

  const eigen: { dispose(): void }[] = [];
  const merke = <T extends { dispose(): void }>(x: T): T => { eigen.push(x); return x; };
  B.beiEntsorgen(() => eigen.forEach((x) => x.dispose()));
  const flach = (farbe: number, opt: { opacity?: number; additiv?: boolean } = {}) => merke(new MeshBasicMaterial({ color: farbe, transparent: opt.opacity !== undefined || !!opt.additiv, opacity: opt.opacity ?? 1, side: DoubleSide, ...(opt.additiv ? { blending: AdditiveBlending, depthWrite: false } : {}) }));
  const quader = (b: number, h: number, t: number) => merke(new BoxGeometry(b, h, t));
  const schild = (text: string, hoehe: number, pos: [number, number, number], in_: Group): Sprite => {
    const s = beschriftung([{ text }], hoehe);
    s.position.set(...pos);
    in_.add(s);
    return s;
  };

  /** Schild einer Kraft: F mit tiefgestelltem Index */
  const kraft = (index: string, hoehe: number, pos: [number, number, number], in_: Group): Sprite => {
    const s = beschriftung([{ text: "F", kursiv: true }, { text: index, tief: true }], hoehe);
    s.position.set(...pos);
    in_.add(s);
    return s;
  };

  const rot = ms.isolierung(0xc0392b), blau = ms.isolierung(0x2563c9);
  const stahl = merke(new MeshStandardMaterial({ color: 0xb8c0cc, metalness: 0.8, roughness: 0.35 }));

  // ==== Versuch 0: Ablenkröhre
  const rohr = new Group();
  rohr.position.set(...VERSATZ[0]!);
  scene.add(rohr);
  const glasMat = glasMaterial(bs, "wien-glas");
  glasStil(glasMat, { deckkraft: 0.035, rand: 0.35, farbe: 0xaed8ff });
  const kolben = glasteil(bs, [[0.0001, -0.105], [0.018, -0.104], [0.022, -0.098], [0.022, -0.035], [0.03, -0.015], [0.058, 0.02], [0.068, 0.06], [0.07, 0.13], [0.064, 0.19], [0.046, 0.228], [0.0001, 0.244]], { schluessel: "wien-kolben" });
  kolben.material = glasMat;
  kolben.rotation.z = -Math.PI / 2;
  rohr.add(kolben);
  const kn = baueKanone(bs, {});
  kn.heizen(true);
  rohr.add(kn.gruppe);
  // Sockel des Halses und zwei Stützen auf der Grundplatte
  const sockel = new Mesh(merke(drehkoerper([[0, -0.135], [0.026, -0.135], [0.027, -0.13], [0.027, -0.1], [0.023, -0.095], [0, -0.095]], 24)), ms.kunststoffSchwarz);
  sockel.rotation.z = -Math.PI / 2;
  rohr.add(sockel);
  for (const [x, oben] of [[-0.115, -0.027], [0.2, -0.062]] as const) {
    const s = new Mesh(quader(0.018, oben + 0.168, 0.03), ms.kunststoffSchwarz);
    s.position.set(x, (oben - 0.168) / 2, 0);
    rohr.add(s);
  }
  const gp = grundplatte(bs, 0.46, 0.24);
  gp.gruppe.position.set(0.05, -0.17 - gp.oberseite, 0);
  rohr.add(gp.gruppe);
  const schatten = kontaktschatten(bs, 0.46, 0.24, 0.7);
  schatten.position.set(0.05, gp.gruppe.position.y + 0.0004, 0);
  rohr.add(schatten);
  // Leuchtschirm mit Zentimeterraster hinter dem Strahl
  const schirmTex = merke(textur(1050, 450, (g) => {
    g.fillStyle = "#0f231d"; g.fillRect(0, 0, 1050, 450);
    const px = 5000; // Pixel je m
    g.strokeStyle = "rgba(170,240,200,0.45)"; g.lineWidth = 2;
    for (let i = 0; i <= 20; i++) { g.beginPath(); g.moveTo(25 + (i / 100) * px, 0); g.lineTo(25 + (i / 100) * px, 450); g.stroke(); }
    for (let j = -4; j <= 4; j++) { g.lineWidth = j === 0 ? 5 : 2; g.beginPath(); g.moveTo(0, 225 - (j / 100) * px); g.lineTo(1050, 225 - (j / 100) * px); g.stroke(); }
    g.fillStyle = "#d9ffe8"; g.font = "600 30px system-ui, sans-serif"; g.textAlign = "right";
    for (const j of [-4, -2, 0, 2, 4]) g.fillText(`${j}`.replace("-", "−"), 1016, 225 - (j / 100) * px + (j === 4 ? 30 : -6));
    g.fillText("cm", 1048, 440);
  }));
  const schirm = new Mesh(merke(new PlaneGeometry(0.21, 0.09)), merke(new MeshBasicMaterial({ map: schirmTex, transparent: true, opacity: 0.92, side: DoubleSide })));
  schirm.position.set(0.1, 0, -0.005);
  rohr.add(schirm);
  // Kondensatorplatten: unten positiv (rot), oben negativ (blau)
  for (const [y, mat, zeichen] of [[-K.d / 2 - 0.0012, rot, "+"], [K.d / 2 + 0.0012, blau, "−"]] as const) {
    const p = new Mesh(quader(K.L, 0.0024, 0.04), mat);
    p.position.set(K.L / 2, y, 0.004);
    rohr.add(p);
    schild(zeichen, 0.011, [-0.006, y + Math.sign(y) * 0.008, 0.02], rohr);
  }
  // Blende: zwei Bleche mit Spalt (zur Sichtbarkeit nicht schmaler als gezeichnet)
  const blende = new Group();
  for (const s of [-1, 1]) {
    const h = 0.036;
    const p = new Mesh(quader(0.004, h, 0.024), stahl);
    p.position.set(K.xBlende, s * (K.blendeHalb + h / 2), 0.004);
    blende.add(p);
  }
  schild("Blende", 0.0095, [K.xBlende, -0.06, 0.02], blende);
  rohr.add(blende);
  // Spulenpaar
  for (const s of [-1, 1]) {
    const sp = spule(bs, { radius: 0.082, breite: 0.012, tiefe: 0.012 });
    sp.gruppe.position.set(K.L / 2, 0, s * 0.082);
    rohr.add(sp.gruppe);
  }
  schild("Spule", 0.0095, [K.L / 2 + 0.075, 0.074, 0.085], rohr);
  schild("Leuchtschirm", 0.0095, [0.17, -0.078, 0.05], rohr);
  schild("Elektronenkanone", 0.0095, [-0.09, 0.043, 0], rohr);
  // Netzgeräte mit Digitalanzeigen
  const GERAET_X = [0.03, 0.14, -0.08];
  const geraete = (["Kondensator", "Spulenstrom", "Beschleunigung"] as const).map((name, i) => {
    const g = digitalGeraet(bs, `wien-${name}`, 0.09);
    g.gruppe.position.set(GERAET_X[i]!, -0.17, 0.13);
    rohr.add(g.gruppe);
    schild(name, 0.009, [GERAET_X[i]!, -0.108, 0.13], rohr);
    return g;
  });
  // Verkabelung: Anschlüsse an der Rückseite der Netzgeräte, Buchsen für die Platten außen am Kolben
  const p3 = (x: number, y: number, z_: number) => new Vector3(x, y, z_);
  const hinten = (i: number, seite: -1 | 1) => p3(GERAET_X[i]! + seite * 0.018, -0.156, 0.107);
  for (const s of [-1, 1] as const) {
    const stab = new Mesh(quader(0.002, 0.062 - K.d / 2, 0.002), stahl);
    stab.position.set(0.018, s * (0.062 + K.d / 2) / 2, 0.012);
    const b = buchse(bs, s < 0 ? "rot" : "blau");
    b.position.set(0.018, s * 0.06, 0.012);
    b.rotation.x = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    rohr.add(stab, b);
  }
  const leitung = (von: Vector3, nach: Vector3, farbe: "rot" | "blau" | "schwarz", via: Vector3[] = []) =>
    rohr.add(kabel(bs, von, nach, farbe, { via, durchhang: 0, stecker: false }));
  // Kondensator: Plus an die untere, Minus an die obere Platte
  leitung(hinten(0, -1), p3(0.018, -0.066, 0.012), "rot", [p3(0.012, -0.135, 0.07)]);
  leitung(hinten(0, 1), p3(0.018, 0.066, 0.012), "blau", [p3(0.04, -0.16, 0.02), p3(-0.02, -0.15, -0.06), p3(-0.055, -0.03, -0.075), p3(-0.03, 0.075, -0.03)]);
  // beide Spulen in Reihe am selben Netzgerät
  leitung(hinten(1, -1), p3(0.075, -0.082, 0.088), "rot", [p3(0.1, -0.14, 0.098)]);
  leitung(p3(0.028, -0.082, 0.088), p3(0.028, -0.082, -0.088), "schwarz", [p3(0.07, -0.155, 0.055), p3(0.07, -0.155, -0.06)]);
  leitung(p3(0.075, -0.082, -0.088), hinten(1, 1), "blau", [p3(0.16, -0.15, -0.075), p3(0.225, -0.162, 0), p3(0.195, -0.158, 0.09)]);
  // Beschleunigungsspannung an die Elektronenkanone
  leitung(hinten(2, -1), p3(-0.126, -0.022, 0.014), "rot", [p3(-0.138, -0.14, 0.07)]);
  leitung(hinten(2, 1), p3(-0.102, -0.022, 0.016), "schwarz", [p3(-0.092, -0.12, 0.06)]);
  // Strahl und Fleck (bis zu drei Sorten)
  const strahlen = SPURFARBEN.map((f) => {
    const kern = new Roehre(120, f, 0.95), hof = new Roehre(120, f, 0.22);
    const fleck = new Mesh(merke(new SphereGeometry(0.0034, 12, 10)), flach(f, { additiv: true, opacity: 0.95 }));
    rohr.add(kern.mesh, hof.mesh, fleck);
    return { kern, hof, fleck };
  });
  // Schema: Felder und Kräfte
  const schemaRohr = new Group();
  rohr.add(schemaRohr);
  const sym = merke(punktSymbol());
  const symbole = (gruppe: Group, orte: [number, number, number][], groesse: number) => orte.forEach(([x, y, zz]) => {
    const m = new Mesh(merke(new PlaneGeometry(groesse, groesse)), merke(new MeshBasicMaterial({ map: sym, transparent: true, depthWrite: false })));
    m.position.set(x, y, zz);
    gruppe.add(m);
  });
  const bSymbole = new Group();
  symbole(bSymbole, [0.015, 0.04, 0.065, 0.09].flatMap((x) => [-0.014, 0.014].map((y) => [x, y, 0] as [number, number, number])), 0.008);
  schemaRohr.add(bSymbole);
  const ePfeile = [0.028, 0.078].map(() => pfeil(0xffb347));
  ePfeile.forEach((p) => schemaRohr.add(p.gruppe));
  const tE = schild("E", 0.012, [0.09, -0.012, 0.01], schemaRohr);
  schild("B zu dir", 0.01, [0.052, 0.036, 0.01], bSymbole);
  const pEl = pfeil(0xff5d4a), pL = pfeil(0xc98bff), pV = pfeil(0x4c8dff);
  schemaRohr.add(pEl.gruppe, pL.gruppe, pV.gruppe);
  const tEl = kraft("el", 0.012, [0, 0, 0], schemaRohr), tL = kraft("L", 0.012, [0, 0, 0], schemaRohr);

  // ==== Versuch 1: Massenspektrometer
  const spek = new Group();
  spek.position.set(...VERSATZ[1]!);
  scene.add(spek);
  const wand = merke(new MeshStandardMaterial({ color: 0x1b2431, metalness: 0.45, roughness: 0.6 }));
  const rueck = new Mesh(quader(0.52, 0.37, 0.006), wand);
  rueck.position.set(0.19, 0.055, -0.022);
  spek.add(rueck);
  for (const [x, y, b, h] of [[0.19, 0.245, 0.54, 0.014], [0.19, -0.135, 0.54, 0.014], [-0.075, 0.055, 0.014, 0.37], [0.455, 0.055, 0.014, 0.37]] as const) {
    const r = new Mesh(quader(b, h, 0.05), stahl);
    r.position.set(x, y, 0);
    spek.add(r);
  }
  // Ionenquelle
  const quelle = new Mesh(quader(0.045, 0.028, 0.03), ms.blech(0x6b7280));
  quelle.position.set(0, -0.108, 0);
  spek.add(quelle);
  schild("Ionenquelle", 0.013, [0.085, -0.108, 0.02], spek);
  // Filterplatten (stark vergrößerter Abstand): rechts positiv, links negativ
  for (const [x, mat, zeichen] of [[0.017, rot, "+"], [-0.017, blau, "−"]] as const) {
    const p = new Mesh(quader(0.004, 0.062, 0.028), mat);
    p.position.set(x, -0.053, 0);
    spek.add(p);
    schild(zeichen, 0.014, [x * 2.1, -0.053, 0.015], spek);
  }
  schild("Filter", 0.013, [0.075, -0.05, 0.02], spek);
  // Spalt und Detektorleiste
  for (const s of [-1, 1]) {
    const p = new Mesh(quader(0.026, 0.006, 0.028), stahl);
    p.position.set(s * 0.0155, -0.006, 0);
    spek.add(p);
  }
  const leisteTex = merke(textur(1600, 80, (g) => {
    g.fillStyle = "#e9edf2"; g.fillRect(0, 0, 1600, 80);
    g.strokeStyle = g.fillStyle = "#1c2733";
    g.font = "600 30px system-ui, sans-serif"; g.textAlign = "center";
    const x = (cm: number) => ((cm - 2) / 38) * 1600;
    for (let cm = 2; cm <= 40; cm++) { g.lineWidth = cm % 5 === 0 ? 4 : 2; g.beginPath(); g.moveTo(x(cm), 80); g.lineTo(x(cm), cm % 5 === 0 ? 46 : 62); g.stroke(); if (cm % 5 === 0) g.fillText(String(cm), Math.min(1580, x(cm)), 36); }
  }));
  const laenge = K.detMax - K.detMin, mitte = (K.detMax + K.detMin) / 2;
  const leiste = new Mesh(merke(new PlaneGeometry(laenge, 0.019)), merke(new MeshBasicMaterial({ map: leisteTex, side: DoubleSide })));
  leiste.position.set(mitte, -0.012, 0.002);
  spek.add(leiste);
  schild("Detektor (cm)", 0.013, [0.33, -0.04, 0.02], spek);
  schild("Vakuumkammer im Magnetfeld", 0.013, [0.34, 0.215, 0.02], spek);
  const striche = [0, 1, 2].map(() => {
    const m = new Mesh(quader(0.0034, 0.019, 0.001), flach(0x111111));
    m.position.set(0, -0.012, 0.004);
    spek.add(m);
    return m;
  });
  const ionen = SPURFARBEN.map((f) => {
    const kern = new Roehre(200, f, 0.95), hof = new Roehre(200, f, 0.18);
    spek.add(kern.mesh, hof.mesh);
    return { kern, hof };
  });
  const anzeigen = (["Kondensator", "Teslameter"] as const).map((name, i) => {
    const g = digitalGeraet(bs, `wien-s-${name}`, 0.11);
    g.gruppe.position.set(0.19 + i * 0.14, -0.21, 0.04);
    spek.add(g.gruppe);
    schild(name, 0.011, [0.19 + i * 0.14, -0.137, 0.08], spek);
    return g;
  });
  const schemaSpek = new Group();
  spek.add(schemaSpek);
  symbole(schemaSpek, [-0.045, 0.05, 0.12, 0.19, 0.26, 0.33, 0.4].flatMap((x) => [0.04, 0.1, 0.16, 0.21].map((y) => [x, y, -0.014] as [number, number, number])), 0.016);
  schild("B zu dir", 0.013, [-0.03, 0.222, 0.02], schemaSpek);
  const qEl = pfeil(0xff5d4a), qL = pfeil(0xc98bff);
  schemaSpek.add(qEl.gruppe, qL.gruppe);
  kraft("el", 0.015, [-0.052, -0.072, 0.02], schemaSpek);
  kraft("L", 0.015, [0.052, -0.072, 0.02], schemaSpek);

  const zeichne = () => {
    const spektro = z.versuch === 1;
    rohr.visible = !spektro;
    spek.visible = spektro;
    schemaRohr.visible = schemaSpek.visible = modus === "schema";
    const de = (v: number, n: number) => v.toFixed(n).replace(".", ",");
    if (!spektro) {
      blende.visible = z.blende;
      geraete[0]!.anzeige.zeige(de(z.UK, 0), "V");
      geraete[1]!.anzeige.zeige(de(z.I, 2), "A");
      geraete[2]!.anzeige.zeige(z.geheim || z.quelle === 1 ? "– – –" : de(z.UB, 0), "V");
      const s = spuren(z);
      strahlen.forEach((st, i) => {
        const x = s[i];
        const farbe = z.quelle === 1 ? SPURFARBEN[i]! : SPURFARBEN[0]!;
        const p = x?.punkte ?? [];
        st.kern.stil(farbe, 0.95, true);
        st.hof.stil(farbe, 0.22, true);
        st.kern.setze(p, () => 0.0012);
        st.hof.setze(p, () => 0.0036);
        st.fleck.visible = !!x && x.y !== null;
        if (x && x.y !== null) st.fleck.position.set(K.xs, x.y, 0);
      });
      const E = feldE(z.UK), b = spulenB(z.I), v = z.quelle === 1 ? K.gemischt[1]! : tempoVon(z);
      bSymbole.visible = b > 0;
      ePfeile.forEach((p, i) => p.setze([i ? 0.078 : 0.028, -0.022, 0.012], [0, 1, 0], E > 0 ? 0.044 : 0));
      tE.visible = E > 0;
      // Kräfte auf ein Elektron am Eingang der Felder, gemeinsamer Maßstab (begrenzt)
      const m = 0.045 / Math.max(E, v * b, 4e4);
      pEl.setze([0.006, 0, 0.016], [0, -1, 0], E * m);
      pL.setze([0.006, 0, 0.016], [0, 1, 0], v * b * m);
      pV.setze([-0.004, 0, 0.016], [1, 0, 0], 0.034);
      tEl.visible = E * m > 0.003;
      tL.visible = v * b * m > 0.003;
      tEl.position.set(-0.008, -E * m - 0.006, 0.018);
      tL.position.set(-0.008, v * b * m + 0.006, 0.018);
      return;
    }
    anzeigen[0]!.anzeige.zeige(de(z.U2, 0), "V");
    anzeigen[1]!.anzeige.zeige(de(z.Bm, 0), "mT");
    const ps = peaks(z);
    ionen.forEach((io, i) => {
      const p = ps[i]!;
      const r = p.x / 2;
      const punkte: number[] = [0, -0.094, 0, 0, -0.05, 0];
      for (let k = 0; k <= 90; k++) {
        const w = (Math.PI * k) / 90;
        const x = r - r * Math.cos(w), y = r * Math.sin(w) - 0.006;
        punkte.push(x, y, 0);
        if (x > 0.445 || y > 0.232) break; // Wand der Kammer
      }
      // Sehr seltene Isotope nur hauchdünn
      const d = p.anteil < 0.02 ? 0.0006 : 0.0009 + 0.001 * Math.sqrt(p.anteil);
      io.kern.setze(punkte, () => d);
      io.hof.setze(punkte, () => d * 3);
      const strich = striche[i]!;
      strich.visible = p.sichtbar && p.anteil > 0.02;
      strich.position.x = p.x;
      (strich.material as MeshBasicMaterial).color.setScalar(0.45 * (1 - Math.min(1, p.anteil * 1.2)));
    });
    qEl.setze([0, -0.045, 0.022], [-1, 0, 0], 0.036);
    qL.setze([0, -0.06, 0.022], [1, 0, 0], 0.036);
  };

  const posenSetzen = () => {
    if (posenVersuch === z.versuch) return;
    posenVersuch = z.versuch;
    B.setzePosen({ ...POSEN[z.versuch]! }, ansichtId);
  };
  zeichne();

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); posenSetzen(); zeichne(); },
    setModus(m) { modus = m; zeichne(); },
    setAnsicht(id) { ansichtId = id in POSEN[0]! ? id : "aufbau"; B.setAnsicht(ansichtId); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
