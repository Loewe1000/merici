// 3D-Szene „Radioaktivität messen“: Labortisch mit vier Aufbauten (Messschiene, Magnet, Generator, Vakuumkammer mit Halbleiterdetektor).
// Nur Darstellung; Zahlen kommen aus physik.ts, die Zeit aus der Uhr. Strahlung selbst ist unsichtbar, darum werden keine Strahlen gezeichnet.
// Koordinaten in m: Tischplatte bei y = 0, Strahlachse entlang +x in Höhe H, Blick von +z (in Flugrichtung liegt rechts bei +z).
import { BoxGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, grundplatte, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband, sonde } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { fenster, fensterZahl, normalisiere, zaehlung, type RaZustand } from "./physik";

const H = 0.1;
const X_QUELLE = -0.17;
const POSEN: Record<number, Record<string, Pose>> = {
  0: { aufbau: { az: 4, el: 24, dist: 0.8, ziel: [-0.01, 0.06, 0], schmal: 1.1, schmalQuer: 1.05 }, messblick: { az: 0, el: 34, dist: 0.5, ziel: [-0.09, 0.08, 0], schmal: 1.1 } },
  1: { aufbau: { az: 8, el: 46, dist: 0.68, ziel: [-0.02, 0.05, 0], schmal: 1.15, schmalQuer: 1.05 }, messblick: { az: 0, el: 82, dist: 0.5, ziel: [-0.02, 0.05, 0.01], schmal: 1.1 } },
  2: { aufbau: { az: 14, el: 22, dist: 0.68, ziel: [0.02, 0.09, 0], schmal: 1.1 }, messblick: { az: 0, el: 12, dist: 0.45, ziel: [-0.03, 0.1, 0], schmal: 1.1 } },
  3: { aufbau: { az: 10, el: 30, dist: 0.7, ziel: [0.02, 0.06, 0], schmal: 1.1 }, messblick: { az: 0, el: 62, dist: 0.42, ziel: [-0.08, 0.06, 0], schmal: 1.1 } },
};

const PRAEP_FARBE = [0x555a63, 0xd97706, 0x2563eb, 0x7c3aed, 0x15803d];
const PRAEP_NAME = ["", "Präparat A", "Präparat B", "Präparat C", "Präparat X"];

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: RaZustand = normalisiere(opts.zustand);
  let ansicht = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN[z.versuch]!, start: ansicht, zoom: [0.2, 1.4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 0.9 });
  B.scene.add(hemisphaerenlicht({ staerke: 0.6 }));
  const sonne = new DirectionalLight(0xffffff, 1.1);
  sonne.position.set(0.5, 1, 0.9);
  B.scene.add(sonne);
  B.hintergrund(0x1b2029);

  const farbe = (name: string, c: number, extra: { metalness?: number; roughness?: number; transparent?: boolean; opacity?: number } = {}) =>
    bs.material(`ra-${name}`, () => new MeshStandardMaterial({ color: c, roughness: 0.5, ...extra }));
  const quader = (name: string, b: number, h: number, t: number) => bs.geometrie(`ra-q-${name}-${b}-${h}-${t}`, () => new BoxGeometry(b, h, t));
  const walze = (r: number, h: number, offen = false) => bs.geometrie(`ra-w-${r}-${h}-${offen}`, () => new CylinderGeometry(r, r, h, bs.seg(32, 18), 1, offen));
  const teil = (ziel: Group, m: Mesh, x: number, y: number, zz = 0) => { m.position.set(x, y, zz); ziel.add(m); return m; };
  const schild = (ziel: Group, text: string, x: number, y: number, zz = 0) => {
    const s = beschriftung([{ text }], 0.016);
    s.position.set(x, y, zz);
    ziel.add(s);
    return s;
  };

  // Tisch
  const tisch = grundplatte(bs, 0.56, 0.3, { fuesse: false, material: farbe("tisch", 0x6b5a46, { roughness: 0.75 }) });
  tisch.gruppe.position.y = -tisch.oberseite;
  B.scene.add(tisch.gruppe);
  const schatten = kontaktschatten(bs, 0.56, 0.3, 0.6);
  schatten.position.y = -tisch.oberseite;
  B.scene.add(schatten);

  // ---------------------------------------------------------------- Bausteine

  /** Präparatstift in Bleihülse auf Stiel; Farbring = Kennfarbe des Präparats. Spitze bei (0, H, 0), Öffnung nach +x */
  const praeparat = () => {
    const g = new Group();
    const huelse = new Mesh(walze(0.016, 0.04), farbe("blei", 0x55595f, { metalness: 0.6, roughness: 0.55 }));
    huelse.rotation.z = Math.PI / 2;
    teil(g, huelse, -0.02, H);
    const ringMat = new MeshStandardMaterial({ roughness: 0.4 });
    const ring = new Mesh(bs.geometrie("ra-ring", () => new TorusGeometry(0.0165, 0.003, 8, 28).rotateY(Math.PI / 2)), ringMat);
    teil(g, ring, -0.008, H);
    teil(g, new Mesh(walze(0.004, H - 0.016), ms.alu), -0.02, (H - 0.016) / 2);
    teil(g, new Mesh(walze(0.022, 0.008), ms.kunststoffSchwarz), -0.02, 0.004);
    const schilder = PRAEP_NAME.map((n) => { const s = n ? schild(g, n, -0.02, H + 0.04) : null; if (s) s.visible = false; return s; });
    return {
      gruppe: g,
      setze(p: number) {
        ring.visible = p !== 0;
        ringMat.color.setHex(PRAEP_FARBE[p]!);
        g.visible = p !== 0;
        schilder.forEach((s, i) => { if (s) s.visible = i === p; });
      },
    };
  };
  /** Zählgerät mit Digitalanzeige und Kabel zum Zählrohr */
  const zaehlgeraet = (name: string, x: number, zz: number) => {
    const d = digitalGeraet(bs, name, 0.13);
    d.gruppe.position.set(x, 0, zz);
    return d;
  };
  /** Zange neben dem Präparat (Abstand halten) */
  const zange = (x: number, zz: number) => {
    const g = new Group();
    for (const s of [-1, 1]) {
      const arm = new Mesh(quader("zange", 0.16, 0.005, 0.005), ms.alu);
      arm.rotation.y = s * 0.055;
      teil(g, arm, 0, 0.004, s * 0.006);
      teil(g, new Mesh(quader("griff", 0.055, 0.008, 0.009), farbe("griff", 0xb91c1c)), -0.052, 0.004, s * 0.0095);
    }
    g.position.set(x, 0, zz);
    schild(g, "Zange", 0, 0.03);
    return g;
  };
  /** Bleibehälter für die Präparate */
  const behaelter = (x: number, zz: number) => {
    const g = new Group();
    teil(g, new Mesh(walze(0.03, 0.055), farbe("blei", 0x55595f, { metalness: 0.6, roughness: 0.55 })), 0, 0.0275);
    teil(g, new Mesh(walze(0.032, 0.008), ms.messing), 0, 0.059);
    g.position.set(x, 0, zz);
    schild(g, "Bleibehälter", 0, 0.09);
    return g;
  };

  const gruppen = [new Group(), new Group(), new Group(), new Group()];
  gruppen.forEach((g) => B.scene.add(g));

  // ---------------------------------------------------------------- 0 Messschiene
  const s0 = gruppen[0]!;
  teil(s0, new Mesh(quader("schiene", 0.42, 0.012, 0.028), ms.alu), 0.01, 0.006);
  const band = massband(bs, 0.31);
  band.position.set(X_QUELLE, 0.0125, 0.026);
  s0.add(band);
  const quelle0 = praeparat();
  quelle0.gruppe.position.x = X_QUELLE;
  s0.add(quelle0.gruppe);
  const rohr0 = sonde(bs, "zaehlrohr", H);
  s0.add(rohr0);
  const halter = new Group();
  s0.add(halter);
  const stiel = reiter(bs, { laenge: 0.024, breite: 0.04, stiel: H - 0.05 });
  stiel.position.y = 0.012;
  halter.add(stiel);
  const platteMat = new MeshStandardMaterial({ roughness: 0.6, side: DoubleSide });
  const platte = new Mesh(new BoxGeometry(1, 0.07, 0.06), platteMat);
  halter.add(platte);
  platte.position.y = H;
  const stoffSchild = ["", "Papier", "Alu", "Blei"].map((n) => { const s = n ? schild(halter, n, 0, H + 0.055) : null; return s; });
  const zg0 = zaehlgeraet("ra-zg0", 0.14, -0.095);
  s0.add(zg0.gruppe, zange(-0.12, 0.09), behaelter(-0.235, -0.11));
  schild(s0, "Zählrohr", 0.0, H + 0.05, 0).name = "rohrSchild";
  const rohrSchild = s0.getObjectByName("rohrSchild")!;

  // ---------------------------------------------------------------- 1 Magnet
  const s1 = gruppen[1]!;
  const PX = -0.05;
  const quelle1 = praeparat();
  quelle1.gruppe.position.x = PX - 0.07;
  s1.add(quelle1.gruppe);
  for (const y of [H - 0.032, H + 0.032]) teil(s1, new Mesh(walze(0.034, 0.014), ms.blech(0x9a2a22)), PX, y);
  for (const y of [H - 0.02, H + 0.02]) teil(s1, new Mesh(walze(0.02, 0.01), ms.alu), PX, y);
  teil(s1, new Mesh(quader("joch", 0.03, 0.094, 0.018), ms.blech(0x9a2a22)), PX, H, -0.052);
  for (const y of [H - 0.04, H + 0.04]) teil(s1, new Mesh(quader("jocharm", 0.03, 0.014, 0.05), ms.blech(0x9a2a22)), PX, y, -0.028);
  teil(s1, new Mesh(walze(0.006, H - 0.04), ms.alu), PX, (H - 0.04) / 2, -0.052);
  const feldSchild = ["B nach unten", "kein Feld", "B nach oben"].map((n) => schild(s1, n, PX, H + 0.075, -0.03));
  const arm = new Group();
  arm.position.x = PX;
  s1.add(arm);
  const rohr1 = sonde(bs, "zaehlrohr", H);
  rohr1.position.x = 0.09;
  arm.add(rohr1);
  teil(arm, new Mesh(quader("arm", 0.17, 0.008, 0.014), ms.alu), 0.085, 0.012);
  teil(s1, new Mesh(walze(0.012, 0.02), ms.messing), PX, 0.01);
  for (const w of [-60, -30, 0, 30, 60]) schild(s1, `${w}°`, PX + 0.165 * Math.cos((w * Math.PI) / 180), 0.012, 0.165 * Math.sin((w * Math.PI) / 180));
  const zg1 = zaehlgeraet("ra-zg1", 0.04, -0.115);
  s1.add(zg1.gruppe, behaelter(-0.22, -0.07), zange(-0.14, 0.1));

  // ---------------------------------------------------------------- 2 Generator
  const s2 = gruppen[2]!;
  const flasche = new Group();
  flasche.position.x = -0.08;
  s2.add(flasche);
  teil(flasche, new Mesh(walze(0.028, 0.035), farbe("wasser", 0x3b82f6, { transparent: true, opacity: 0.5 })), 0, 0.0185);
  teil(flasche, new Mesh(walze(0.028, 0.035), farbe("organisch", 0xe8c96a, { transparent: true, opacity: 0.65 })), 0, 0.0535);
  teil(flasche, new Mesh(walze(0.03, 0.09, true), farbe("glas", 0xdbeafe, { transparent: true, opacity: 0.22, roughness: 0.08 })), 0, 0.046);
  teil(flasche, new Mesh(walze(0.018, 0.016), ms.kunststoffSchwarz), 0, 0.099);
  schild(flasche, "Generator", 0, 0.026, 0.05);
  // Zählrohr senkrecht von oben
  const rohr2 = sonde(bs, "zaehlrohr", 0);
  rohr2.rotation.z = Math.PI / 2;
  rohr2.position.set(-0.08, 0.112, 0);
  rohr2.children.slice(-2).forEach((c) => { c.visible = false; });
  s2.add(rohr2);
  teil(s2, new Mesh(walze(0.005, 0.25), ms.alu), -0.14, 0.125);
  teil(s2, new Mesh(walze(0.04, 0.008), ms.kunststoffSchwarz), -0.14, 0.004);
  teil(s2, new Mesh(quader("halter2", 0.065, 0.01, 0.012), ms.alu), -0.11, 0.2);
  const zg2 = zaehlgeraet("ra-zg2", 0.06, -0.05);
  const uhr2 = zaehlgeraet("ra-uhr2", 0.21, 0.05);
  s2.add(zg2.gruppe, uhr2.gruppe, zange(-0.02, 0.11));
  schild(s2, "Impulse", 0.06, 0.1, -0.05);
  schild(s2, "Stoppuhr", 0.21, 0.1, 0.05);

  // ---------------------------------------------------------------- 3 Vakuumkammer
  const s3 = gruppen[3]!;
  const kammer = new Group();
  kammer.position.x = -0.09;
  s3.add(kammer);
  teil(kammer, new Mesh(walze(0.075, 0.012), ms.alu), 0, 0.006);
  teil(kammer, new Mesh(walze(0.07, 0.05, true), bs.material("ra-kammer", () => new MeshStandardMaterial({ color: 0x9aa3b0, metalness: 0.7, roughness: 0.35, side: DoubleSide }))), 0, 0.037);
  teil(kammer, new Mesh(walze(0.073, 0.005), farbe("deckel", 0xdbeafe, { transparent: true, opacity: 0.18, roughness: 0.05 })), 0, 0.065);
  teil(kammer, new Mesh(walze(0.014, 0.016), farbe("blei", 0x55595f, { metalness: 0.6, roughness: 0.55 })), -0.035, 0.02);
  teil(kammer, new Mesh(walze(0.011, 0.003), ms.messing), -0.035, 0.029);
  teil(kammer, new Mesh(quader("detektor", 0.018, 0.03, 0.03), ms.kunststoffSchwarz), 0.035, 0.027);
  teil(kammer, new Mesh(quader("diode", 0.002, 0.022, 0.022), farbe("silizium", 0x8b93a7, { metalness: 0.9, roughness: 0.2 })), 0.0255, 0.027);
  schild(kammer, "Präparat", -0.035, 0.075, 0.03);
  schild(kammer, "Detektor", 0.035, 0.092, -0.02);
  const vak = new Mesh(walze(0.008, 0.12), ms.gummi);
  vak.rotation.z = Math.PI / 2;
  teil(s3, vak, -0.21, 0.03, -0.02);
  schild(s3, "zur Pumpe", -0.23, 0.06, -0.02);
  const mca = zaehlgeraet("ra-mca", 0.1, -0.02);
  s3.add(mca.gruppe, behaelter(0.2, 0.07), zange(-0.05, 0.11));
  schild(s3, "Vielkanalanalysator", 0.1, 0.11, -0.02);

  // ---------------------------------------------------------------- Zustand
  const zeigeAnzeigen = () => {
    if (z.versuch === 0 || z.versuch === 1) {
      const anteil = Math.min(1, opts.uhr.t / z.tor);
      const n = opts.uhr.gesperrt ? 0 : anteil >= 1 - 1e-6 ? zaehlung(z) : Math.floor(zaehlung(z) * anteil);
      (z.versuch === 0 ? zg0 : zg1).anzeige.zeige(String(n));
    } else if (z.versuch === 2) {
      const k = fensterZahl(opts.uhr.t);
      zg2.anzeige.zeige(k >= 1 ? String(fenster(z, k).N) : "0");
      uhr2.anzeige.zeige(String(Math.floor(opts.uhr.t)), "s");
    } else mca.anzeige.zeige(String(z.kanal));
  };

  const anwenden = () => {
    gruppen.forEach((g, i) => { g.visible = i === z.versuch; });
    quelle0.setze(z.praep);
    quelle1.setze(z.praep);
    rohr0.position.x = X_QUELLE + z.d;
    rohrSchild.position.x = X_QUELLE + z.d + 0.05;
    const dicke = z.s === 1 ? 0.0006 : Math.max(0.0012, z.x);
    halter.visible = z.s !== 0;
    platte.scale.x = dicke;
    platteMat.color.setHex(z.s === 1 ? 0xf5f3ea : z.s === 2 ? 0xc7ccd4 : 0x565b64);
    platteMat.metalness = z.s === 1 ? 0 : 0.6;
    halter.position.x = X_QUELLE + z.d / 2;
    stoffSchild.forEach((s, i) => { if (s) s.visible = i === z.s; });
    arm.rotation.y = (-z.theta * Math.PI) / 180;
    feldSchild.forEach((s, i) => { s.visible = i === 1 - z.feld; });
    zeigeAnzeigen();
  };
  anwenden();
  B.beiZeichnen(() => zeigeAnzeigen());

  return {
    setZustand(neu: SimZustand) {
      const alt = z.versuch;
      z = normalisiere(neu);
      if (z.versuch !== alt) B.setzePosen(POSEN[z.versuch]!, ansicht);
      anwenden();
    },
    setModus() {},
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
