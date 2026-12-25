// 3D-Szene „Radioaktivität messen“: Labortisch mit vier Aufbauten (Messschiene, Magnet, Generator, Vakuumkammer mit Halbleiterdetektor).
// Nur Darstellung; Zahlen kommen aus physik.ts, die Zeit aus der Uhr. Strahlung selbst ist unsichtbar, darum werden keine Strahlen gezeichnet.
// Koordinaten in m: Tischplatte bei y = 0, Strahlachse entlang +x in Höhe H, Blick von +z (in Flugrichtung liegt rechts bei +z).
import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import * as T from "./teile";
import { fenster, fensterZahl, normalisiere, zaehlung, type RaZustand } from "./physik";

const H = 0.1;
const X_QUELLE = -0.17;
const POSEN: Record<number, Record<string, Pose>> = {
  0: { aufbau: { az: 4, el: 24, dist: 0.8, ziel: [-0.01, 0.06, 0], schmal: 1.1, schmalQuer: 1.05 }, messblick: { az: 0, el: 34, dist: 0.5, ziel: [-0.09, 0.08, 0], schmal: 1.1 } },
  1: { aufbau: { az: 8, el: 46, dist: 0.68, ziel: [-0.02, 0.05, 0], schmal: 1.15, schmalQuer: 1.05 }, messblick: { az: 0, el: 82, dist: 0.5, ziel: [-0.02, 0.05, 0.01], schmal: 1.1 } },
  2: { aufbau: { az: 14, el: 22, dist: 0.68, ziel: [0.02, 0.09, 0], schmal: 1.1 }, messblick: { az: 0, el: 16, dist: 0.54, ziel: [0.075, 0.08, 0], schmal: 1.1 } },
  3: { aufbau: { az: 10, el: 30, dist: 0.7, ziel: [0.02, 0.06, 0], schmal: 1.1 }, messblick: { az: 0, el: 62, dist: 0.42, ziel: [-0.08, 0.06, 0], schmal: 1.1 } },
};

const PRAEP_FARBE = [0x555a63, 0xd97706, 0x2563eb, 0x7c3aed, 0x15803d];
const PRAEP_NAME = ["", "Präparat A", "Präparat B", "Präparat C", "Präparat X"];

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: RaZustand = normalisiere(opts.zustand);
  let ansicht = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN[z.versuch]!, start: ansicht, zoom: [0.2, 1.4], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const bs = bausatzVon(B);
  const w = T.werkstoffe(bs), ms = w.ms;
  labor(B, { licht: "hell", tisch: { art: "holz", breite: 0.9, tiefe: 0.54, y: 0, z: -0.01 }, radius: 0.31, mitte: [0, 0.04, -0.01] });

  const schild = (ziel: Group, text: string, x: number, y: number, zz = 0) => {
    const s = beschriftung([{ text }], 0.016);
    s.position.set(x, y, zz);
    ziel.add(s);
    return s;
  };
  const stelle = <O extends Group | Mesh>(ziel: Group, o: O, x: number, y = 0, zz = 0): O => { o.position.set(x, y, zz); ziel.add(o); return o; };
  const schatten = (ziel: Group, x: number, zz: number, b: number, t: number) => { const m = standschatten(bs, b, t, 0); m.position.x = x; m.position.z = zz; ziel.add(m); };
  const v = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  const leitung = (ziel: Group, mat: MeshStandardMaterial, r = 0.0026) => { const l = T.zug(mat, r, (f) => B.beiEntsorgen(f)); ziel.add(l.mesh); return l; };

  // ---------------------------------------------------------------- Bausteine

  /** Präparatstift in Bleihülse auf Stiel; Farbring = Kennfarbe des Präparats. Spitze bei (0, H, 0), Öffnung nach +x */
  const praeparat = (aufSchiene: boolean) => {
    const g = new Group();
    g.add(T.praeparatTeile(bs, w, H, aufSchiene));
    const ringMat = bs.material(`ra-ring-${aufSchiene}`, () => new MeshStandardMaterial({ roughness: 0.35 }));
    const ring = new Mesh(bs.geometrie("ra-ring", () => new TorusGeometry(0.0164, 0.0026, 10, 36).rotateY(Math.PI / 2)), ringMat);
    ring.position.set(-0.008, H, 0);
    g.add(ring);
    const schilder = PRAEP_NAME.map((n) => { const s = n ? schild(g, n, -0.02, H + 0.04) : null; if (s) s.visible = false; return s; });
    return {
      gruppe: g,
      setze(p: number) {
        ringMat.color.setHex(PRAEP_FARBE[p]!);
        g.visible = p !== 0;
        schilder.forEach((s, i) => { if (s) s.visible = i === p; });
      },
    };
  };
  const zange = (ziel: Group, x: number, zz: number) => {
    const g = stelle(ziel, T.zange(bs, w), x, 0, zz);
    schild(g, "Zange", 0, 0.03);
  };
  const behaelter = (ziel: Group, x: number, zz: number) => {
    const g = stelle(ziel, T.behaelter(bs, w), x, 0, zz);
    schild(g, "Bleibehälter", 0, 0.09);
    schatten(ziel, x, zz, 0.07, 0.07);
  };
  const zaehlgeraet = (ziel: Group, name: string, art: "zaehler" | "uhr" | "mca", x: number, zz: number) => {
    const d = T.geraet(bs, w, name, art);
    stelle(ziel, d.gruppe, x, 0, zz);
    schatten(ziel, x, zz, 0.14, 0.075);
    return d;
  };
  /** Mündung des Koaxsteckers hinten am Gerät (Weltlage) */
  const eingang = (d: T.Geraet) => T.EINGANG.clone().add(d.gruppe.position);

  const gruppen = [new Group(), new Group(), new Group(), new Group()];
  gruppen.forEach((g) => B.scene.add(g));

  // ---------------------------------------------------------------- 0 Messschiene
  const s0 = gruppen[0]!;
  s0.add(T.schiene(bs, w));
  const band = massband(bs, 0.31);
  band.position.set(X_QUELLE, 0.0125, 0.026);
  s0.add(band);
  schatten(s0, 0.01, 0.005, 0.43, 0.07);
  const quelle0 = praeparat(true);
  quelle0.gruppe.position.x = X_QUELLE;
  s0.add(quelle0.gruppe);
  const rohr0 = new Group();
  rohr0.add(T.zaehlrohr(bs, w, H), T.rohrStiel(bs, w, H, 0.026, "schiene", (s) => T.reiterFuss(s, w, 0.075)));
  s0.add(rohr0);
  // Absorberhalter: Reiter, Stiel und Klemmbacke, deren Breite der Plattendicke folgt
  const halter = new Group();
  s0.add(halter);
  halter.add(T.baugruppe(bs, "halter", (s) => {
    T.reiterFuss(s, w, 0, 0.022);
    s.teil(ms.chrom, new CylinderGeometry(0.0046, 0.0046, H - 0.062, 16), [0, (H - 0.038 + 0.024) / 2, 0]);
    s.teil(ms.alu, new CylinderGeometry(0.008, 0.008, 0.005, 20), [0, H - 0.0425, 0]);
  }));
  const einheit = bs.geometrie("ra-einheit", () => new BoxGeometry(1, 1, 1));
  const backe = stelle(halter, new Mesh(einheit, ms.kunststoffSchwarz), 0, H - 0.035, 0);
  const stoffe = [
    bs.material("ra-papier", () => new MeshStandardMaterial({ color: 0xf5f3ea, emissive: 0xf5f3ea, emissiveIntensity: 0.25, roughness: 0.85, side: DoubleSide })),
    bs.material("ra-alublech", () => new MeshStandardMaterial({ color: 0xc7ccd4, metalness: 0.65, roughness: 0.4 })),
    w.blei,
  ];
  const platte = stelle(halter, new Mesh(einheit, stoffe[0]!), 0, H, 0);
  const stoffSchild = ["", "Papier", "Alu", "Blei"].map((n) => { const s = n ? schild(halter, n, 0, H + 0.055) : null; return s; });
  const zg0 = zaehlgeraet(s0, "ra-zg0", "zaehler", 0.1, -0.08);
  zange(s0, -0.12, 0.09);
  behaelter(s0, -0.29, -0.1);
  const kabel0 = leitung(s0, ms.gummi);
  const rohrSchild = schild(s0, "Zählrohr", 0.0, H + 0.05, 0);

  // ---------------------------------------------------------------- 1 Magnet
  const s1 = gruppen[1]!;
  const PX = -0.05;
  const quelle1 = praeparat(false);
  quelle1.gruppe.position.x = PX - 0.07;
  s1.add(quelle1.gruppe);
  stelle(s1, T.elektromagnet(bs, w, H), PX);
  schatten(s1, PX, -0.056, 0.08, 0.05);
  const feldSchild = ["B nach unten", "kein Feld", "B nach oben"].map((n) => schild(s1, n, PX, H + 0.075, -0.03));
  const arm = new Group();
  arm.position.x = PX;
  s1.add(arm);
  const rohr1 = new Group();
  rohr1.add(T.zaehlrohr(bs, w, H), T.rohrStiel(bs, w, H, 0.024, "arm", () => {}));
  rohr1.position.x = 0.09;
  arm.add(rohr1, T.schwenkArm(bs, w));
  stelle(s1, T.drehLager(bs, w), PX);
  stelle(s1, T.winkelSkala(bs, w), PX);
  for (const g of [-60, -30, 0, 30, 60]) schild(s1, `${g}°`, PX + 0.165 * Math.cos((g * Math.PI) / 180), 0.012, 0.165 * Math.sin((g * Math.PI) / 180));
  // hinten rechts: Stiel und Arm gehen bei jedem Winkel daran vorbei, das Zählrohr schwenkt darüber hinweg; die Ziffern rechts bleiben frei
  const zg1 = zaehlgeraet(s1, "ra-zg1", "zaehler", 0.15, -0.135);
  behaelter(s1, -0.222, 0.015);
  zange(s1, -0.14, 0.1);
  const netz = stelle(s1, T.netzteil(bs, w), -0.145, 0, -0.18);
  schatten(s1, netz.position.x, netz.position.z, 0.09, 0.06);
  for (const [q, mat] of [[-1, ms.isolierung(0xc4271f)], [1, ms.isolierung(0x1f4fb4)]] as const) {
    const x = netz.position.x + q * 0.018, zz = netz.position.z, pol = PX + q * 0.012;
    leitung(s1, mat, 0.0022).setze("fest", () => [
      v(x, 0.018, zz + 0.044), v(x, 0.018, zz + 0.058), v(x + 0.03, 0.004, -0.108), v(pol - 0.012, 0.004, -0.115), v(pol, 0.03, -0.108), v(pol, 0.03, -0.09),
    ]);
  }
  const kabel1 = leitung(s1, ms.gummi);

  // ---------------------------------------------------------------- 2 Generator
  const s2 = gruppen[2]!;
  const gen = stelle(s2, T.flasche(bs, w), -0.08);
  schild(gen, "Generator", 0, 0.026, 0.05);
  schatten(s2, -0.08, 0, 0.065, 0.065);
  // Zählrohr senkrecht von oben
  const rohr2 = stelle(s2, T.zaehlrohr(bs, w, 0), -0.08, 0.112, 0);
  rohr2.rotation.z = Math.PI / 2;
  stelle(s2, T.stativ(bs, w, 0.08, 0.18), -0.16);
  schatten(s2, -0.16, 0, 0.09, 0.09);
  const zg2 = zaehlgeraet(s2, "ra-zg2", "zaehler", 0.06, -0.05);
  const uhr2 = zaehlgeraet(s2, "ra-uhr2", "uhr", 0.21, 0.05);
  uhr2.gruppe.add(T.uhrTaster(bs, w));
  zange(s2, -0.02, 0.11);
  schild(s2, "Impulse", 0.06, 0.1, -0.05);
  schild(s2, "Stoppuhr", 0.21, 0.1, 0.05);
  const ein2 = eingang(zg2);
  leitung(s2, ms.gummi).setze("fest", () => [
    v(-0.08, 0.248, 0), v(-0.08, 0.285, 0), v(-0.035, 0.27, -0.035), v(-0.035, 0.004, -0.135),
    v(ein2.x, 0.004, ein2.z - 0.045), v(ein2.x, ein2.y, ein2.z - 0.018), ein2,
  ]);

  // ---------------------------------------------------------------- 3 Vakuumkammer
  const s3 = gruppen[3]!;
  const kammer = stelle(s3, T.vakuumKammer(bs, w), -0.09);
  schatten(s3, -0.09, 0, 0.15, 0.15);
  schild(kammer, "Präparat", -0.035, 0.075, 0.03);
  schild(kammer, "Detektor", 0.035, 0.092, -0.02);
  s3.add(T.schlauch(bs, w));
  schild(s3, "zur Pumpe", -0.23, 0.06, -0.02);
  const mca = zaehlgeraet(s3, "ra-mca", "mca", 0.065, -0.02);
  behaelter(s3, 0.2, 0.07);
  zange(s3, -0.05, 0.11);
  schild(s3, "Vielkanalanalysator", 0.075, 0.11, -0.02);
  const ein3 = eingang(mca);
  leitung(s3, ms.gummi).setze("fest", () => [
    v(-0.055, 0.031, -0.088), v(-0.055, 0.031, -0.108), v(-0.025, 0.004, -0.13), v(ein3.x, 0.004, ein3.z - 0.05), v(ein3.x, ein3.y, ein3.z - 0.018), ein3,
  ]);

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
    platte.scale.set(dicke, 0.07, 0.06);
    backe.scale.set(dicke + 0.007, 0.009, 0.03);
    if (z.s !== 0) platte.material = stoffe[z.s - 1]!;
    halter.position.x = X_QUELLE + z.d / 2;
    stoffSchild.forEach((s, i) => { if (s) s.visible = i === z.s; });
    arm.rotation.y = (-z.theta * Math.PI) / 180;
    // Koaxleitungen: folgen dem Zählrohr auf der Schiene und am Schwenkarm
    const e0 = eingang(zg0), e1 = eingang(zg1);
    kabel0.setze(String(z.d), () => {
      const x = X_QUELLE + z.d + 0.137;
      // Liegt das Rohrende vor dem Zählgerät, läuft die Leitung oben darüber hinweg und erst dahinter auf den Tisch: nie vor der Anzeige
      const darueber = x > -0.025;
      // sonst links am Gerät vorbei in flachem Bogen nach hinten
      return [
        v(x, H, 0), v(x + 0.022, H, -0.002),
        ...(darueber ? [v(x + 0.034, H - 0.008, -0.06), v(x + 0.02, H - 0.012, -0.15), v(x - 0.005, 0.004, -0.21)] : [v(x + 0.035, 0.055, -0.07), v(x + 0.05, 0.004, -0.17)]),
        v(e0.x, 0.004, e0.z - 0.055), v(e0.x, e0.y, e0.z - 0.02), e0,
      ];
    });
    kabel1.setze(String(z.theta), () => {
      const bei = (grad: number, r: number, y: number) => v(PX + r * Math.cos((grad * Math.PI) / 180), y, r * Math.sin((grad * Math.PI) / 180));
      // gerade aus dem Stecker, rechts außen auf den Tisch und von hinten in die Buchse
      const z0 = bei(z.theta, 0.272, 0).z;
      return [
        bei(z.theta, 0.227, H), bei(z.theta, 0.25, H), v(0.278, 0.004, Math.max(-0.215, Math.min(0.16, z0))),
        v(0.262, 0.004, -0.245), v(e1.x, 0.004, -0.245), v(e1.x, e1.y, e1.z - 0.02), e1,
      ];
    });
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
