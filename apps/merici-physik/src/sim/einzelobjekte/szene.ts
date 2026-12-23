// 3D-Szene des Doppelspalts mit einzelnen Quantenobjekten (three.js): Laborbank auf einer Holzplatte. Aufbau „Spalt und Kamera“: Quelle (Laser mit Graufilter,
// Elektronenkanone, Neutronenführung oder Ofen mit Geschwindigkeitsfilter), Spaltblende, evakuiertes Rohr bei Teilchen, Einzelteilchen-Kamera mit Monitor und
// Zählgerät. Aufbau „Strahlteiler und Zähler“: Lichtquelle, Strahlteilerwürfel, Detektoren A und B (bei Photonenpaaren dazu Auslösedetektor T), Koinzidenzzähler.
// Das Kamerabild auf dem Monitor zeigt genau die Treffer der Anzeige (sichtbar.liste). Längen nicht maßstäblich. Koordinaten: Bank entlang +x.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry,
  SRGBColorSpace, TorusGeometry, Vector3, type BufferGeometry, type Object3D, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, anzeigeFarbe, normalisiere, sichtbar, verteilung, zaehlAnteil, zaehlung, type EinzelZustand } from "./physik";

const Y = 0.12;
const BG = { real: 0x0a0e16, schema: 0xf1f4f8 };

const POSEN_SPALT: Record<string, Pose> = {
  aufbau: { az: -24, el: 22, dist: 1.5, ziel: [0.02, 0.09, 0], schmal: 1.25, schmalQuer: 1.05 },
  nah: { az: -52, el: 16, dist: 0.55, ziel: [-0.12, 0.12, 0], schmal: 1.1 },
  oben: { az: 0, el: 82, dist: 1.5, ziel: [0.02, 0.05, 0], schmal: 1.5, schmalQuer: 1.2 },
};
const POSEN_TEILER: Record<string, Pose> = {
  aufbau: { az: -20, el: 36, dist: 1.3, ziel: [0.04, 0.07, -0.03], schmal: 1.3, schmalQuer: 1.05 },
  nah: { az: -30, el: 40, dist: 0.65, ziel: [0.0, 0.1, -0.02], schmal: 1.2 },
  oben: { az: 0, el: 84, dist: 1.3, ziel: [0.04, 0.05, -0.04], schmal: 1.5, schmalQuer: 1.2 },
};

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: EinzelZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansicht = opts.ansicht;
  const posen = () => (z.versuch === 1 ? POSEN_TEILER : POSEN_SPALT);
  const B = baueBuehne(host, { label: opts.label, poses: { ...posen() }, start: opts.ansicht, zoom: [0.25, 3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(BG[modus]);
  const umg = umgebung(B, { schemaStaerke: 0.45 });
  scene.add(hemisphaerenlicht());
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(-0.4, 1, 0.8);
  scene.add(sonne);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const eloxal = bs.material("eo:eloxal", () => new MeshStandardMaterial({ color: 0x1a1c21, metalness: 0.7, roughness: 0.42 }));
  const rot = bs.material("eo:rot", () => new MeshBasicMaterial({ color: 0xff4030 }));
  const platteMat = bs.material("eo:platte", () => new MeshStandardMaterial({ color: 0x8b6a48, metalness: 0, roughness: 0.75 }));

  // ---- Tischplatte und optische Schiene
  const tisch = grundplatte(bs, 1.34, 0.56, { hoehe: 0.022, material: platteMat, fuesse: false });
  tisch.gruppe.position.y = -0.022;
  scene.add(tisch.gruppe);

  const spalt = new Group(), teiler = new Group();
  scene.add(spalt, teiler);
  const kasten = (parent: Group, b: number, h: number, t: number, mat: typeof eloxal | MeshStandardMaterial, x: number, y: number, zz = 0) => {
    const m = new Mesh(bs.geometrie(`eo:q:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(b, h, t) * 0.08)), mat);
    m.position.set(x, y, zz);
    parent.add(m);
    return m;
  };
  const zyl = (parent: Object3D, r: number, l: number, mat: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, zz = 0, offen = false) => {
    const m = new Mesh(bs.geometrie(`eo:z:${r}:${l}:${offen}`, () => new CylinderGeometry(r, r, l, bs.seg(28, 18), 1, offen).rotateZ(Math.PI / 2) as BufferGeometry), mat);
    m.position.set(x, y, zz);
    parent.add(m);
    return m;
  };
  const stuetze = (parent: Group, x: number, oben: number, zz = 0) => {
    const r = reiter(bs, { laenge: 0.05, stiel: Math.max(0.002, oben - 0.014) });
    r.position.set(x, 0, zz);
    parent.add(r);
    const s = kontaktschatten(bs, 0.07, 0.06, 0.5);
    s.position.set(x, 0.0006, zz);
    parent.add(s);
  };
  const schilder: Sprite[] = [];
  const schild = (parent: Group, text: string, x: number, y: number, zz = 0) => {
    const s = beschriftung([{ text }], 0.03);
    s.position.set(x, y, zz);
    parent.add(s);
    schilder.push(s);
    return s;
  };

  // ---------------------------------------------------------------- Aufbau 1: Spalt und Kamera
  const schiene = kasten(spalt, 1.04, 0.012, 0.045, ms.alu, -0.01, 0.006);
  schiene.renderOrder = 0;
  // Quellen (je eine Gruppe, nur die gewählte sichtbar)
  const laser = new Group(), kanone = new Group(), neutron = new Group(), ofen = new Group();
  spalt.add(laser, kanone, neutron, ofen);
  zyl(laser, 0.024, 0.19, eloxal, -0.42, Y);
  zyl(laser, 0.026, 0.012, ms.alu, -0.33, Y);
  const laserFenster = new MeshBasicMaterial({ color: 0x4dff66 });
  zyl(laser, 0.008, 0.002, laserFenster, -0.323, Y);
  stuetze(laser, -0.46, Y - 0.024);
  stuetze(laser, -0.38, Y - 0.024);
  schild(laser, "Laser", -0.43, Y + 0.07);
  // Elektronenkanone: Glaskolben mit Heizdraht und Anode
  zyl(kanone, 0.034, 0.13, ms.glas, -0.41, Y, 0, true);
  zyl(kanone, 0.012, 0.03, eloxal, -0.46, Y);
  const heiz = zyl(kanone, 0.004, 0.015, new MeshBasicMaterial({ color: 0xffa040 }), -0.44, Y);
  heiz.renderOrder = 3;
  zyl(kanone, 0.022, 0.006, ms.messing, -0.36, Y);
  stuetze(kanone, -0.41, Y - 0.036);
  schild(kanone, "Elektronenquelle", -0.42, Y + 0.075);
  // Neutronen: Abschirmblock mit Führung
  kasten(neutron, 0.14, 0.14, 0.14, bs.material("eo:abschirmung", () => new MeshStandardMaterial({ color: 0x6b6f76, roughness: 0.9, metalness: 0.1 })), -0.44, Y);
  zyl(neutron, 0.018, 0.05, ms.alu, -0.35, Y);
  kasten(neutron, 0.12, 0.05, 0.12, eloxal, -0.44, 0.025);
  schild(neutron, "Neutronenquelle", -0.44, Y + 0.11);
  // Ofen und Geschwindigkeitsfilter: zwei geschlitzte Scheiben auf gemeinsamer Achse, ihre Drehzahl wählt v
  zyl(ofen, 0.04, 0.09, ms.messing, -0.45, Y);
  zyl(ofen, 0.044, 0.015, ms.alu, -0.405, Y);
  const glut = zyl(ofen, 0.007, 0.002, new MeshBasicMaterial({ color: 0xff7a30 }), -0.397, Y);
  glut.renderOrder = 3;
  stuetze(ofen, -0.45, Y - 0.04);
  const scheiben = [-0.37, -0.32].map((x) => {
    const g = new Group();
    g.position.set(x, Y - 0.035, 0);
    ofen.add(g);
    zyl(g, 0.055, 0.004, ms.alu, 0, 0);
    kasten(g, 0.006, 0.026, 0.012, eloxal, 0, 0.038);
    return g;
  });
  zyl(ofen, 0.004, 0.07, eloxal, -0.345, Y - 0.035);
  schild(ofen, "Ofen mit Geschwindigkeitsfilter", -0.4, Y + 0.09);

  // Graufilter (nur Laser): Rahmen mit dunkler Scheibe
  const filter = new Group();
  spalt.add(filter);
  const rahmenRing = new Mesh(bs.geometrie("eo:filterring", () => new TorusGeometry(0.033, 0.005, 8, bs.seg(36, 22)).rotateY(Math.PI / 2)), ms.alu);
  rahmenRing.position.set(-0.27, Y, 0);
  filter.add(rahmenRing);
  const filterMat = new MeshBasicMaterial({ color: 0x20242c, transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false });
  const filterGlas = new Mesh(bs.geometrie("eo:filterglas", () => new PlaneGeometry(0.056, 0.056).rotateY(Math.PI / 2)), filterMat);
  filterGlas.position.set(-0.27, Y, 0);
  filter.add(filterGlas);
  stuetze(filter, -0.27, Y - 0.04);
  const schildFilter = schild(filter, "Graufilter", -0.27, Y + 0.065);

  // Spaltblende mit zwei hellen Schlitzen (vergrößert) und Welcher-Weg-Detektor
  kasten(spalt, 0.008, 0.1, 0.085, eloxal, -0.12, Y);
  const schlitzMat = new MeshBasicMaterial({ color: 0xbfe6ff });
  const schlitze = [-0.009, 0.009].map((dz) => { const m = new Mesh(bs.geometrie("eo:schlitz", () => new BoxGeometry(0.001, 0.055, 0.004)), schlitzMat); m.position.set(-0.1245, Y, dz); spalt.add(m); return m; });
  stuetze(spalt, -0.12, Y - 0.05);
  const schildSpalt = schild(spalt, "Doppelspalt", -0.12, Y + 0.085);
  const det = new Group();
  spalt.add(det);
  kasten(det, 0.03, 0.03, 0.03, eloxal, -0.092, Y + 0.012, 0.05);
  const led = new Mesh(bs.geometrie("eo:led", () => new SphereGeometry(0.005, 12, 10)), rot);
  led.position.set(-0.092, Y + 0.035, 0.05);
  det.add(led);
  kasten(det, 0.004, 0.006, 0.042, ms.alu, -0.108, Y + 0.012, 0.028);
  stuetze(det, -0.092, Y - 0.005, 0.05);
  schild(det, "Weg-Detektor", -0.07, Y + 0.075, 0.09);

  // Rohr zur Kamera: lichtdicht bei Photonen, evakuiertes Glasrohr bei Teilchen
  const rohrMat = new MeshStandardMaterial({ color: 0x9fc0e0, transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.1, side: DoubleSide });
  const rohr = zyl(spalt, 0.043, 0.37, rohrMat, 0.085, Y, 0, true);
  for (const x of [-0.1, 0.27]) { const ring = new Mesh(bs.geometrie("eo:flansch", () => new TorusGeometry(0.044, 0.006, 8, bs.seg(36, 22)).rotateY(Math.PI / 2)), ms.alu); ring.position.set(x, Y, 0); spalt.add(ring); }
  stuetze(spalt, 0.09, Y - 0.046);
  const schildRohr = schild(spalt, "Vakuumrohr", 0.09, Y + 0.075);

  // Bei Teilchen steckt auch der Weg von der Quelle bis zum Spalt im Vakuum: ein Gefäß je Quelle, es schließt an das Rohr an
  const gefaess = (x0: number, r: number) => {
    const g = new Group();
    spalt.add(g);
    zyl(g, r, -0.1 - x0, rohrMat, (x0 - 0.1) / 2, Y, 0, true);
    for (const x of [x0, -0.1]) { const ring = new Mesh(bs.geometrie(`eo:flansch:${r}`, () => new TorusGeometry(r, 0.006, 8, bs.seg(40, 24)).rotateY(Math.PI / 2)), ms.alu); ring.position.set(x, Y, 0); g.add(ring); }
    return g;
  };
  const gefaessElektron = gefaess(-0.49, 0.05), gefaessNeutron = gefaess(-0.37, 0.05), gefaessOfen = gefaess(-0.515, 0.098);

  // Kamera: Gehäuse mit Kühlrippen
  kasten(spalt, 0.11, 0.105, 0.11, ms.blech(0x2b3240), 0.335, Y);
  for (let i = 0; i < 6; i++) kasten(spalt, 0.007, 0.012, 0.1, ms.alu, 0.29 + i * 0.018, Y + 0.058);
  stuetze(spalt, 0.335, Y - 0.052);
  schild(spalt, "Einzelteilchen-Kamera", 0.33, Y + 0.105);

  // Monitor hinter der Bank mit dem Kamerabild, Zählgerät davor
  const canvasTex = (w: number, h: number) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
    return { c, t, g: c.getContext("2d")! };
  };
  const bild = canvasTex(512, 320);
  const monitor = new Group();
  monitor.position.set(0.48, 0, -0.1);
  monitor.rotation.y = -0.3;
  spalt.add(monitor);
  kasten(monitor, 0.27, 0.18, 0.016, ms.kunststoffSchwarz, 0, 0.19);
  const schirm = new Mesh(bs.geometrie("eo:monitorbild", () => new PlaneGeometry(0.25, 0.156)), new MeshBasicMaterial({ map: bild.t }));
  schirm.position.set(0, 0.19, 0.0095);
  monitor.add(schirm);
  kasten(monitor, 0.02, 0.09, 0.012, ms.alu, 0, 0.06, -0.004);
  kasten(monitor, 0.1, 0.01, 0.07, ms.alu, 0, 0.006);
  schild(monitor, "Kamerabild", 0, 0.31);
  const anzeige = canvasTex(384, 128);
  kasten(spalt, 0.17, 0.075, 0.08, ms.blech(0x3a414d), 0.17, 0.038, 0.15);
  const ziffern = new Mesh(bs.geometrie("eo:ziffern", () => new PlaneGeometry(0.14, 0.047)), new MeshBasicMaterial({ map: anzeige.t }));
  ziffern.position.set(0.17, 0.042, 0.1906);
  spalt.add(ziffern);

  // Strahl und einzelne Objekte im Flug (stark verlangsamt)
  const strahl = new Roehre(2, 0x4dff66, 0.35);
  spalt.add(strahl.mesh);
  const flugMat = new MeshBasicMaterial({ color: 0xffffff });
  const flug = Array.from({ length: 3 }, () => { const m = new Mesh(bs.geometrie("eo:flug", () => new SphereGeometry(0.006, 12, 10)), flugMat); m.visible = false; scene.add(m); return m; });

  // ---------------------------------------------------------------- Aufbau 2: Strahlteiler
  const laser2 = new Group(), paar = new Group();
  teiler.add(laser2, paar);
  zyl(laser2, 0.024, 0.18, eloxal, -0.38, Y);
  stuetze(laser2, -0.4, Y - 0.024);
  zyl(laser2, 0.032, 0.012, new MeshBasicMaterial({ color: 0x20242c }), -0.25, Y);
  stuetze(laser2, -0.25, Y - 0.032);
  schild(laser2, "Laser mit Graufilter", -0.34, Y + 0.08);
  kasten(paar, 0.13, 0.09, 0.1, ms.blech(0x2b3240), -0.38, Y);
  kasten(paar, 0.025, 0.03, 0.03, ms.glas, -0.29, Y);
  stuetze(paar, -0.38, Y - 0.046);
  schild(paar, "Photonenpaare", -0.38, Y + 0.085);
  const detektorKiste = (parent: Group, x: number, zz: number, name: string) => {
    kasten(parent, 0.07, 0.065, 0.065, ms.blech(0x31506e), x, Y, zz);
    stuetze(parent, x, Y - 0.033, zz);
    schild(parent, name, x, Y + 0.075, zz);
  };
  kasten(teiler, 0.05, 0.05, 0.05, ms.glas, 0.0, Y);
  const diagonale = new Mesh(bs.geometrie("eo:diagonale", () => new PlaneGeometry(0.068, 0.048).rotateY(Math.PI / 4)), new MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false }));
  diagonale.position.set(0, Y, 0);
  teiler.add(diagonale);
  stuetze(teiler, 0, Y - 0.027);
  schild(teiler, "Strahlteiler", 0, Y + 0.08, 0.02);
  detektorKiste(teiler, 0.27, 0, "Detektor A");
  detektorKiste(teiler, 0, -0.19, "Detektor B");
  detektorKiste(paar, -0.2, 0.14, "Auslöser T");
  const zaehler = canvasTex(512, 256);
  kasten(teiler, 0.22, 0.12, 0.07, ms.blech(0x3a414d), 0.28, 0.062, 0.15);
  const zBild = new Mesh(bs.geometrie("eo:zaehlerbild", () => new PlaneGeometry(0.19, 0.095)), new MeshBasicMaterial({ map: zaehler.t }));
  zBild.position.set(0.28, 0.065, 0.1856);
  teiler.add(zBild);
  schild(teiler, "Koinzidenzzähler", 0.28, 0.17, 0.15);
  const strahlA = new Roehre(2, 0x4dff66, 0.5), strahlB = new Roehre(2, 0x4dff66, 0.5), strahlEin = new Roehre(2, 0x4dff66, 0.5), strahlT = new Roehre(2, 0x4dff66, 0.5);
  teiler.add(strahlA.mesh, strahlB.mesh, strahlEin.mesh);
  paar.add(strahlT.mesh);

  // ---------------------------------------------------------------- Zeichnen der Bildschirme
  let bildKey = "", anzeigeKey = "";
  const rgb = () => anzeigeFarbe(z);
  const css = (f: readonly [number, number, number]) => `rgb(${Math.round(f[0] * 255)},${Math.round(f[1] * 255)},${Math.round(f[2] * 255)})`;
  /** schon gezeichnete Treffer: Neue kommen dazu, das Bild wird nicht jedes Mal neu aufgebaut */
  let gezeichnet = 0, gezeichnetListe: unknown = null, letztesBild = 0;
  const monitorZeichnen = () => {
    const L = sichtbar.liste;
    const n = L?.n ?? 0;
    const key = `${z.rate === K.hell}|${z.quelle}|${z.farbe}`;
    const neu = key !== bildKey || L !== gezeichnetListe || n < gezeichnet;
    const jetzt = performance.now();
    if (neu || (n > gezeichnet && jetzt - letztesBild > 120)) {
      letztesBild = jetzt;
      const g = bild.g, W = 512, H = 320;
      if (neu) { g.fillStyle = "#04070c"; g.fillRect(0, 0, W, H); gezeichnet = 0; bildKey = key; gezeichnetListe = L; }
      g.fillStyle = css(rgb());
      if (z.rate === K.hell && L) {
        // ohne Filter: durchgehende Helligkeit
        for (let x = 0; x < W; x++) { g.globalAlpha = helligkeit(x / W); g.fillRect(x, 20, 1, H - 40); }
        g.globalAlpha = 1;
      } else if (L) {
        const r = n > 3000 ? 1.2 : n > 400 ? 2 : 3.5;
        for (let i = gezeichnet; i < n; i++) g.fillRect(((L.orte[i]! + 1) / 2) * W - r / 2, 14 + (((i * 2654435761) >>> 0) / 4294967296) * (H - 28) - r / 2, r, r);
      }
      gezeichnet = n;
      bild.t.needsUpdate = true;
    }
    const k2 = `${n}|${z.rate === K.hell}`;
    if (k2 !== anzeigeKey) {
      anzeigeKey = k2;
      const g = anzeige.g;
      g.fillStyle = "#061009"; g.fillRect(0, 0, 384, 128);
      g.fillStyle = "#6cff8a"; g.textAlign = "right"; g.font = "bold 74px ui-monospace, Menlo, monospace";
      g.fillText(z.rate === K.hell ? "----" : String(n), 368, 82);
      g.font = "26px ui-monospace, Menlo, monospace"; g.textAlign = "left";
      g.fillText("Treffer", 16, 116);
      anzeige.t.needsUpdate = true;
    }
  };
  /** Helligkeit der Spalte x (0 bis 1) im durchgehenden Bild: aus der Rechnung, nicht aus Treffern */
  let hellCache: { key: string; p: Float64Array; max: number } | null = null;
  const helligkeit = (o: number): number => {
    const L = sichtbar.liste!;
    const key = `${L.z.farbe}|${L.z.spalt}|${L.z.bE}|${L.z.detektor}|${L.z.guete}`;
    if (hellCache?.key !== key) {
      const p = verteilung(L.z);
      hellCache = { key, p, max: Math.max(...p) };
    }
    return hellCache.p[Math.min(hellCache.p.length - 1, Math.floor(o * hellCache.p.length))]! / hellCache.max;
  };
  let gezeigterAnteil = 0;
  const zaehlerZeichnen = () => {
    const n = zaehlung(z), g = zaehler.g;
    gezeigterAnteil = zaehlAnteil(z);
    g.fillStyle = "#061009"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#6cff8a"; g.font = "bold 38px ui-monospace, Menlo, monospace";
    const zeilen: [string, number][] = [...(n.T !== null ? [["T", n.T] as [string, number]] : []), ["A", n.A], ["B", n.B], ["A·B", n.AB]];
    zeilen.forEach(([name, v], i) => {
      const y = 52 + i * 58;
      g.textAlign = "left"; g.fillText(name, 24, y);
      g.textAlign = "right"; g.fillText(Math.round(v * gezeigterAnteil).toLocaleString("de-DE"), 488, y);
    });
    zaehler.t.needsUpdate = true;
  };

  const strahlen = () => {
    const f = css(rgb());
    const farbe = Number.parseInt(f.slice(4, -1).split(",").map((x) => Number(x).toString(16).padStart(2, "0")).join(""), 16);
    const von = z.quelle === 0 ? -0.32 : z.quelle === 3 || z.quelle === 4 ? -0.395 : -0.35;
    const hell = z.rate === K.hell;
    strahl.setze([von, Y, 0, 0.28, Y, 0], () => (hell ? 0.004 : 0.0016));
    strahl.stil(farbe, hell ? 0.75 : z.quelle === 0 ? 0.3 : 0.14, modus === "real");
    laserFenster.color.setHex(farbe);
    const gruen = 0x4dff66;
    strahlEin.setze([z.kq === 0 ? -0.29 : -0.28, Y, 0, -0.026, Y, 0], () => 0.002);
    strahlA.setze([0.026, Y, 0, 0.235, Y, 0], () => 0.0014);
    strahlB.setze([0, Y, -0.026, 0, Y, -0.155], () => 0.0014);
    strahlT.setze([-0.31, Y, 0, -0.2, Y, 0.11], () => 0.0012);
    for (const s of [strahlEin, strahlA, strahlB, strahlT]) s.stil(gruen, 0.45, modus === "real");
  };

  const zustandAnwenden = (alt: EinzelZustand | null) => {
    const t = z.versuch === 1;
    spalt.visible = !t;
    teiler.visible = t;
    laser.visible = z.quelle === 0;
    kanone.visible = z.quelle === 1;
    neutron.visible = z.quelle === 2;
    ofen.visible = z.quelle >= 3;
    filter.visible = z.quelle === 0;
    laser2.visible = z.kq === 0;
    paar.visible = z.kq === 1;
    filterMat.opacity = z.rate === K.hell ? 0.08 : 0.85;
    schildFilter.visible = true;
    rohr.visible = true;
    rohrMat.opacity = z.quelle === 0 ? 0.3 : 0.16;
    rohrMat.color.setHex(z.quelle === 0 ? 0x23262d : 0x9fc0e0);
    schildRohr.visible = z.quelle !== 0;
    gefaessElektron.visible = z.quelle === 1;
    gefaessNeutron.visible = z.quelle === 2;
    gefaessOfen.visible = z.quelle >= 3;
    det.visible = z.detektor && !(z.quelle === 0 && z.spalt === 1);
    const eins = z.quelle === 0 && z.spalt === 1;
    schlitze[0]!.visible = !eins;
    schlitze[1]!.position.z = eins ? 0 : 0.009;
    schlitze[1]!.scale.z = eins ? z.bE / K.photon.b : 1;
    if (!alt || alt.spalt !== z.spalt || alt.quelle !== z.quelle) spaltName(eins);
    if (alt && alt.versuch !== z.versuch) B.setzePosen({ ...posen() }, ansicht);
    strahlen();
    if (t) zaehlerZeichnen();
    bildKey = "";
    anzeigeKey = "";
    monitorZeichnen();
  };
  let spaltSchild = schildSpalt;
  const spaltName = (eins: boolean) => {
    spaltSchild.material.map?.dispose(); spaltSchild.material.dispose(); spalt.remove(spaltSchild);
    spaltSchild = schild(spalt, eins ? "Einzelspalt" : "Doppelspalt", -0.12, Y + 0.085);
    spaltSchild.material.color.set(modus === "real" ? 0xe3eaf2 : 0x1c2733);
  };
  const farben = () => {
    B.hintergrund(BG[modus]);
    umg.setSchema(modus === "schema");
    tisch.gruppe.visible = modus === "real";
    for (const s of [...schilder, spaltSchild]) s.material.color.set(modus === "real" ? 0xe3eaf2 : 0x1c2733);
  };
  zustandAnwenden(null);
  farben();

  let phase = 0;
  B.beiZeichnen((_a, dt) => {
    if (z.versuch === 0) monitorZeichnen();
    else if (zaehlAnteil(z) !== gezeigterAnteil) zaehlerZeichnen();
    const laeuft = opts.uhr.laeuft && z.rate !== K.hell;
    const t = z.versuch === 1;
    // Scheiben des Geschwindigkeitsfilters drehen sich schneller für größere v
    if (z.quelle >= 3 && !t) for (const s of scheiben) s.rotation.x += dt * (z.v / 25);
    if (!laeuft && !t) { for (const m of flug) m.visible = false; return; }
    phase = (phase + dt * 0.55) % 1;
    const von = new Vector3(z.quelle === 0 ? -0.32 : -0.39, Y, 0);
    for (let i = 0; i < flug.length; i++) {
      const m = flug[i]!;
      m.visible = false;
      // immer höchstens ein Objekt im Aufbau: das ist die Pointe
      if (i > 0 || !(opts.uhr.laeuft || t)) continue;
      m.visible = true;
      if (!t) m.position.set(von.x + (0.28 - von.x) * phase, Y, 0);
      else {
        const zweig = Math.floor((opts.uhr.t + performance.now() / 1818) % 2);
        if (phase < 0.5) m.position.set(-0.28 + 0.56 * phase, Y, 0);
        else if (zweig === 0) m.position.set(0.47 * (phase - 0.5), Y, 0);
        else m.position.set(0, Y, -0.31 * (phase - 0.5));
      }
    }
  });

  return {
    setZustand(neu: SimZustand) { const alt = z; z = normalisiere(neu); zustandAnwenden(alt); farben(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); strahlen(); },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { bild.t.dispose(); anzeige.t.dispose(); zaehler.t.dispose(); B.dispose(); },
  };
};
