// 3D-Szene der Polarisationsbank (three.js): 1. optische Bank mit Lampe oder Laser, drei Filtern im Drehring, Fotosensor und Luxmeter;
// 2. Glasplatte mit Schwenkarmen für Lampe und Sensor; 3. dieselbe Bank mit Photonenquelle, Polwürfel und zwei Detektoren.
// Licht läuft in +x, Höhe y, Winkel der Filter gegen die Senkrechte, von der Quelle aus im Uhrzeigersinn (+z = rechts). Werte aus physik.ts.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3,
  type Object3D,
} from "three";
import type { SimZustand } from "../kern/typen";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { bausatzVon, fasenQuader, kabel, stativstange, stecker } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { gehaeuse, drehknopf } from "../ui/laborteile";
import { materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { buendel, teileFuer } from "./teile";
import { abschnitte, achseZwei, amSensor, angeschlossen, anzeigeLux, gezaehlt, normalisiere, reflexion, zaehlung, K, type Licht, type PolZustand } from "./physik";

const POSEN_BANK: Record<string, Pose> = {
  schraeg: { az: -46, el: 22, dist: 1.1, ziel: [0, 0.135, -0.02], schmal: 0.85 },
  lampe: { az: -90, el: 24, dist: 0.85, ziel: [0.06, 0.1, 0], schmal: 0.9 },
  seite: { az: 0, el: 10, dist: 1.1, ziel: [-0.01, 0.125, 0], schmal: 0.85 },
};
const POSEN_GLAS: Record<string, Pose> = {
  seite: { az: 0, el: 8, dist: 1.0, ziel: [0.01, 0.15, 0], schmal: 0.85 },
  schraeg: { az: 28, el: 22, dist: 1.05, ziel: [0.01, 0.13, 0], schmal: 0.85 },
};
const H = 0.12;
const RAD = Math.PI / 180;
/** Tischoberfläche und Oberseite der optischen Bank */
const TISCH = -0.022;
const BANK = 0.02;
/** Ablagehöhe der Zähler: so hoch, dass die Anzeigen über Polwürfel und Detektoren hinausschauen */
const ZAEHLER = 0.188;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let modus: Modus = opts.modus;
  let z: PolZustand = normalisiere(opts.zustand);
  let glasAn = z.versuch === 1;
  const posen = () => (z.versuch === 1 ? POSEN_GLAS : POSEN_BANK);
  const start = posen()[opts.ansicht] ? opts.ansicht : Object.keys(posen())[0]!;
  const B = baueBuehne(host, { label: opts.label, poses: posen(), start, onBewegt: opts.onBewegt, onVerloren: opts.onVerloren, zoom: [0.2, 2] });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "gedimmt", helligkeit: 1.15, tisch: { art: "holz", breite: 1.3, tiefe: 0.62, y: TISCH, z: -0.04 }, radius: 0.55, mitte: [0, 0.05, -0.04] });
  const t = teileFuer(bs);
  /** Teile, die nur die Realansicht zeigt (Zuleitungen, Netzgerät, Winkelscheibe, Schatten) */
  const nurEcht: Object3D[] = [];
  const echt = <T extends Object3D>(o: T, eltern: Object3D): T => { nurEcht.push(o); const huelle = new Group(); huelle.add(o); eltern.add(huelle); return o; };
  const schild = (text: string, hoehe: number, x: number, y: number, zz: number, eltern: Object3D, mess = false) => {
    const s = beschriftung([{ text }], hoehe, { mess });
    s.position.set(x, y, zz);
    eltern.add(s);
    return s;
  };
  const kasten = (a: number, b: number, c: number) => bs.geometrie(`kasten:${a}:${b}:${c}`, () => new BoxGeometry(a, b, c));
  const klotz = (a: number, b: number, c: number) => bs.geometrie(`klotz:${a}:${b}:${c}`, () => fasenQuader(a, b, c, 0.003));
  const liegend = (m: Mesh) => { m.rotation.z = Math.PI / 2; return m; };
  /** Messleitung in weichem Bogen mit Stecker in der Buchse (Buchsen zeigen nach +z) */
  const zuleitung = (von: Vector3, buchsenOrt: Vector3, via: Vector3[], farbe: "rot" | "schwarz", eltern: Object3D) => {
    const s = stecker(bs, farbe);
    s.rotation.y = Math.PI;
    s.position.copy(buchsenOrt).add(new Vector3(0, 0, 0.017));
    eltern.add(s, kabel(bs, von, buchsenOrt.clone().add(new Vector3(0, 0, 0.023)), farbe, { via, glatt: true, boden: TISCH, stecker: false }));
  };

  // ---------------------------------------------------------------- Bauteile

  /** Filter im Drehring: feste Skala, drehende Folie mit rotem Zeiger. Am Schwenkarm ohne Reiter */
  const filterRing = (name: string, fuss = true) => {
    const gruppe = new Group();
    for (const g of [0, 90, 180]) schild(String(g), 0.016, -0.008, Math.cos(g * RAD) * 0.068, Math.sin(g * RAD) * 0.068, gruppe, true);
    const dreh = new Group();
    const folie = new Mesh(bs.geometrie("folie", () => new CircleGeometry(0.0415, bs.seg(40, 24)).rotateY(Math.PI / 2)),
      bs.material("folie", () => new MeshStandardMaterial({ color: 0x5b6677, transparent: true, opacity: 0.44, roughness: 0.08, metalness: 0.2, side: DoubleSide, depthWrite: false })));
    const achse = new Mesh(kasten(0.0012, 0.081, 0.0022), bs.material("achse", () => new MeshBasicMaterial({ color: 0xffffff })));
    dreh.add(folie, t.drehring(!fuss), achse);
    gruppe.add(dreh);
    if (fuss) {
      const stiel = t.reiter(H - 0.064 - BANK);
      stiel.position.y = -H + BANK;
      gruppe.add(buendel(bs, "filter", t.fassung(true), stiel));
    } else gruppe.add(t.fassung(false));
    const titel = schild(name, 0.02, 0, 0.1, 0, gruppe);
    return { gruppe, titel, setze(grad: number, achseZeigen: boolean, achsGrad = grad) { dreh.rotation.x = grad * RAD; achse.visible = achseZeigen; achse.rotation.x = (achsGrad - grad) * RAD; } };
  };
  const stuetze = (x: number, hoehe = H) => {
    const r = t.reiter(hoehe - 0.03 - BANK);
    r.position.set(x, BANK, 0);
    return r;
  };
  const strahlMat = (schluessel: string) => bs.material(`strahl:${schluessel}`, () => new MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.3, depthWrite: false }));
  const strahl = (schluessel: string, x0: number, x1: number) => {
    const m = liegend(new Mesh(bs.geometrie(`strahl:${x1 - x0}`, () => new CylinderGeometry(0.009, 0.009, x1 - x0, 12, 1, true)), strahlMat(schluessel)));
    m.position.x = (x0 + x1) / 2;
    return m;
  };
  const setzeStrahl = (m: Mesh, l: Licht, laserLicht: boolean, bezug: number) => {
    const mat = m.material as MeshBasicMaterial;
    mat.color.setHex(laserLicht ? 0xff3b2f : 0xffd84a);
    const rel = Math.min(1, l.i / bezug);
    mat.opacity = rel < 0.005 ? 0 : 0.1 + 0.6 * Math.sqrt(rel);
    m.visible = mat.opacity > 0;
  };

  // ================================================================ Bank
  const bank = new Group();
  scene.add(bank);
  echt(t.schienenDeko(1.02, BANK, TISCH), bank);
  bank.add(t.schiene(1.02, BANK), echt(standschatten(bs, 1.02, 0.14, TISCH), new Group()).parent!);
  const quelle = [t.lampe(), t.laser(), t.quelle()];
  for (const q of quelle) { q.position.set(-0.43, H, 0); bank.add(q); }
  bank.add(stuetze(-0.43, H - 0.015));
  // Netzgerät hinter der Quelle: versorgt Lampe, Laser oder Photonenquelle
  const netz = new Group();
  const { gruppe: netzKasten, vorn } = gehaeuse(bs, { breite: 0.12, hoehe: 0.065, tiefe: 0.07 });
  const netzKnopf = drehknopf(bs, 0.009);
  netzKnopf.position.set(0.03, 0.036, vorn);
  netz.add(netzKasten, netzKnopf);
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const d = t.dose(farbe);
    d.position.set(-0.036 + i * 0.026, 0.026, vorn);
    netz.add(d);
  }
  netz.position.set(-0.45, TISCH, -0.2);
  const netzBild = echt(buendel(bs, "netzgeraet", netz), bank);
  const leitungen = [-0.484, -0.517, -0.491].map((x, i) => {
    const g = new Group(), y = i === 1 ? H : H - 0.022;
    for (const [k, farbe] of (["rot", "schwarz"] as const).entries()) {
      zuleitung(new Vector3(i === 1 ? -0.52 : x, y, (k - 0.5) * 0.005), new Vector3(-0.486 + k * 0.026, TISCH + 0.026, -0.2 + vorn),
        [new Vector3(-0.535 + k * 0.012, 0.035, -0.03), new Vector3(-0.52 + k * 0.025, TISCH + 0.004, -0.09)], farbe, g);
    }
    return echt(buendel(bs, `netz${i}`, g), bank);
  });
  const lampeSchild = schild("Lampe", 0.02, -0.43, H + 0.08, 0, bank);
  const laserSchild = schild("Laser", 0.02, -0.43, H + 0.08, 0, bank);
  const photonSchild = schild("Photonenquelle", 0.02, -0.41, H + 0.09, 0, bank);

  const f1 = filterRing("Filter 1"), fm = filterRing("Mittelfilter"), f2 = filterRing("Filter 2");
  f1.gruppe.position.set(-0.24, H, 0);
  fm.gruppe.position.set(-0.06, H, 0);
  f2.gruppe.position.set(0.12, H, 0);
  const xSchild = schild("Filter X", 0.02, 0, 0.1, 0, f2.gruppe);
  bank.add(f1.gruppe, fm.gruppe, f2.gruppe);
  const gemisch = new Group();
  gemisch.add(new Mesh(klotz(0.04, 0.09, 0.09), ms.kunststoffGrau));
  for (const y of [-0.047, 0.047]) { const l = new Mesh(klotz(0.044, 0.006, 0.094), ms.alu); l.position.y = y; gemisch.add(l); }
  const gemischStiel = t.reiter(H - 0.05 - BANK);
  gemischStiel.position.y = -H + BANK;
  gemisch.add(gemischStiel);
  gemisch.position.set(-0.24, H, 0);
  schild("Gemisch", 0.02, 0, 0.085, 0, gemisch);
  bank.add(gemisch);

  const sens = t.sensor();
  sens.position.set(0.32, H, 0);
  const sensStiel = stuetze(0.32);
  const sensSchild = schild("Sensor", 0.02, 0.32, H + 0.065, 0, bank);
  bank.add(sens, sensStiel);
  const lux = digitalGeraet(bs, "lux", 0.15);
  lux.gruppe.position.set(0.43, BANK, -0.13);
  const bord = t.podest(0.18, 0.11, BANK), saeulen = t.podestSaeulen(0.18, 0.11, BANK, TISCH);
  bord.position.set(0.43, 0, -0.12);
  saeulen.position.copy(bord.position);
  const bordSchatten = echt(standschatten(bs, 0.18, 0.11, TISCH, 0.3), bank);
  bordSchatten.position.x = 0.43; bordSchatten.position.z = -0.12;
  const luxTisch = buendel(bs, "luxtisch", lux.gruppe, bord);
  bank.add(luxTisch);
  const luxSaeulen = echt(saeulen, bank);
  const luxSchild = schild("Luxmeter", 0.02, 0.45, 0.125, -0.13, bank);
  const luxLeitung = new Group();
  for (const [k, farbe] of (["rot", "schwarz"] as const).entries()) {
    const b = lux.buchsen[farbe].clone().add(lux.gruppe.position);
    zuleitung(new Vector3(0.342, H - 0.014, (k ? -1 : 1) * 0.012), b,
      // erst hinter der Bank auf den Tisch, dann unterhalb der Anzeige von unten in die Buchsen
      [new Vector3(0.347, 0.045, -0.03 - k * 0.006), new Vector3(0.35 + k * 0.008, TISCH + 0.004, -0.045 - k * 0.006),
        new Vector3(0.392 + k * 0.06, TISCH + 0.004, -0.045 - k * 0.006), new Vector3(b.x, 0.018, -0.047 - k * 0.004)], farbe, luxLeitung);
  }
  const luxBuendel = echt(buendel(bs, "lux", luxLeitung), bank);

  // Polwürfel und zwei Detektoren
  const photon = new Group();
  bank.add(photon);
  const wuerfel = t.wuerfel();
  wuerfel.position.set(0.19, H, 0);
  photon.add(wuerfel, stuetze(0.19));
  const det1 = t.sensor();
  det1.position.set(0.34, H, 0);
  const det2 = t.sensor();
  det2.position.set(0.19, H, -0.15);
  det2.rotation.y = Math.PI / 2;
  // Detektor 2 steht seitlich auf einem eigenen Tischstativ
  const det2Fuss = stativstange(bs, { hoehe: H - 0.03 - TISCH - 0.014, radius: 0.006 });
  det2Fuss.scale.set(0.6, 1, 0.6);
  det2Fuss.position.set(0.19, TISCH, -0.15);
  photon.add(det1, det2, det2Fuss, stuetze(0.34));
  schild("Analysator", 0.02, 0.19, H + 0.09, 0, photon);
  schild("Detektor 1", 0.02, 0.35, H + 0.065, 0, photon);
  schild("Detektor 2", 0.02, 0.19, H + 0.065, -0.15, photon);
  const z1 = digitalGeraet(bs, "d1", 0.11), z2 = digitalGeraet(bs, "d2", 0.11);
  z1.gruppe.position.set(0.43, ZAEHLER, -0.13);
  z2.gruppe.position.set(0.3, ZAEHLER, -0.19);
  const b1 = t.podest(0.13, 0.08, ZAEHLER), b2 = t.podest(0.13, 0.081, ZAEHLER);
  const s1 = t.podestSaeulen(0.13, 0.08, ZAEHLER, TISCH), sr = t.podestSaeulen(0.13, 0.081, ZAEHLER, TISCH);
  b1.position.set(0.43, 0, -0.13);
  b2.position.set(0.3, 0, -0.19);
  s1.position.copy(b1.position);
  sr.position.copy(b2.position);
  photon.add(buendel(bs, "zaehler", z1.gruppe, z2.gruppe, b1, b2, s1, sr));
  const zaehlLeitungen = new Group();
  for (const [k, farbe] of (["rot", "schwarz"] as const).entries()) {
    const ziel1 = z1.buchsen[farbe].clone().add(z1.gruppe.position), ziel2 = z2.buchsen[farbe].clone().add(z2.gruppe.position);
    zuleitung(new Vector3(0.362, H - 0.014, (k ? -1 : 1) * 0.012), ziel1,
      [new Vector3(0.367 + k * 0.012, H - 0.028, -0.035 - k * 0.006), new Vector3(ziel1.x - 0.004, ZAEHLER - 0.02, -0.055 - k * 0.004)], farbe, zaehlLeitungen);
    zuleitung(new Vector3(0.19 + (k ? 1 : -1) * 0.012, H - 0.014, -0.172), ziel2,
      [new Vector3(0.205 + k * 0.02, H - 0.04, -0.19), new Vector3(0.245 + k * 0.035, H - 0.03, -0.125 - k * 0.006)], farbe, zaehlLeitungen);
  }
  echt(buendel(bs, "zaehl", zaehlLeitungen), photon);
  const s2 = new Mesh(bs.geometrie("strahl2", () => new CylinderGeometry(0.009, 0.009, 0.12, 12, 1, true).rotateX(Math.PI / 2)), strahlMat("b2"));
  s2.position.set(0.19, H, -0.075);
  photon.add(s2);

  const strahlen = [strahl("q", -0.35, -0.24), strahl("f1", -0.24, -0.06), strahl("fm", -0.06, 0.12), strahl("f2", 0.12, 0.3)];
  for (const s of strahlen) { s.position.y = H; bank.add(s); }

  // Schema: Schwingungsrichtung je Abschnitt als Doppelpfeile quer zum Strahl
  const pfeilMat = bs.material("schwingung", () => new MeshBasicMaterial({ color: 0xc77800, depthTest: false }));
  const doppelpfeil = () => {
    const g = new Group();
    const stab = new Mesh(bs.geometrie("pfeilstab", () => new CylinderGeometry(0.0022, 0.0022, 1, 8)), pfeilMat);
    const spitzen = [1, -1].map((s) => {
      const m = new Mesh(bs.geometrie("pfeilspitze", () => new ConeGeometry(0.0065, 0.014, 10)), pfeilMat);
      m.rotation.x = s > 0 ? 0 : Math.PI;
      g.add(m);
      return m;
    });
    g.add(stab);
    return { gruppe: g, setze(halb: number, grad: number) { g.rotation.x = grad * RAD; stab.scale.y = 2 * halb; spitzen[0]!.position.y = halb; spitzen[1]!.position.y = -halb; } };
  };
  const pfeile = [-0.305, -0.15, 0.03, 0.22].map((x) => Array.from({ length: 4 }, () => {
    const p = doppelpfeil();
    p.gruppe.position.set(x, H, 0);
    bank.add(p.gruppe);
    return p;
  }));

  const bankZeichnen = () => {
    const photonen = z.versuch === 2;
    quelle.forEach((q, i) => { q.visible = photonen ? i === 2 : i === z.lampe; });
    lampeSchild.visible = !photonen && z.lampe === 0;
    laserSchild.visible = !photonen && z.lampe === 1;
    photonSchild.visible = photonen;
    photon.visible = photonen;
    sens.visible = sensStiel.visible = sensSchild.visible = luxTisch.visible = luxSchild.visible = !photonen;
    f1.gruppe.visible = z.f1;
    fm.gruppe.visible = z.f2;
    f2.gruppe.visible = z.f3;
    f2.gruppe.position.x = photonen ? 0.04 : 0.12;
    gemisch.visible = photonen && z.quelle === 1;
    leitungen.forEach((l, i) => { l.parent!.visible = quelle[i]!.visible; });
    bordSchatten.parent!.visible = !photonen;
    luxSaeulen.parent!.visible = !photonen;
    luxBuendel.parent!.visible = !photonen && angeschlossen(z);
    f2.titel.visible = !z.x && !photonen;
    xSchild.visible = z.x;
    const achsen = z.zeiger && !photonen;
    f1.setze(z.a1, achsen);
    fm.setze(z.a2, achsen);
    f2.setze(z.a3, achsen && !z.x, achseZwei(z));

    const stufen: Licht[] = photonen ? [] : abschnitte(z);
    const bezug = z.lampe === 1 ? K.laser : K.lampe;
    strahlen.forEach((s, i) => {
      if (photonen) {
        // schwacher, gleichmäßiger Strahl: die Zähler zeigen, was ankommt
        const mat = s.material as MeshBasicMaterial;
        mat.color.setHex(0x8fe06a); mat.opacity = 0.3; s.visible = true;
      } else setzeStrahl(s, stufen[i]!, z.lampe === 1, bezug);
    });
    // Photonen: letzter Abschnitt bis zum Fenster von Detektor 1
    const x1 = photonen ? 0.318 : 0.3;
    strahlen[3]!.scale.y = (x1 - 0.12) / 0.18;
    strahlen[3]!.position.x = (0.12 + x1) / 2;
    s2.visible = photonen;
    (s2.material as MeshBasicMaterial).color.setHex(0x8fe06a);
    (s2.material as MeshBasicMaterial).opacity = 0.3;

    const zeigen = modus === "schema" && z.zeiger && !photonen;
    pfeile.forEach((satz, i) => {
      const l = stufen[i];
      // nur Abschnitte hinter einer Quelle oder einem eingesetzten Filter
      const da = zeigen && !!l && (i === 0 || [z.f1, z.f2, z.f3][i - 1]!);
      satz.forEach((p, k) => {
        p.gruppe.visible = da && (l!.richtung === null || k === 0) && l!.i > 0.5;
        if (p.gruppe.visible) p.setze(l!.richtung === null ? 0.042 : 0.006 + 0.05 * Math.sqrt(l!.i / bezug), l!.richtung ?? k * 45);
      });
    });

    lux.anzeige.zeige(angeschlossen(z) ? String(anzeigeLux(z)) : "– – –", "lx");
    const n = photonen && gezaehlt(z) ? zaehlung(z) : null;
    z1.anzeige.zeige(n ? String(n.n1) : "– – –");
    z2.anzeige.zeige(n ? String(n.n2) : "– – –");
  };

  // ================================================================ Glasplatte
  const glas = new Group();
  scene.add(glas);
  // Grundplatte mit Säule für die Glasplatte, dahinter die Winkelscheibe mit der Drehachse der Schwenkarme
  const gp = new Mesh(klotz(0.7, 0.016, 0.19), ms.blech(0x2b2f37));
  gp.position.y = 0.012;
  glas.add(gp, echt(standschatten(bs, 0.7, 0.19, TISCH), new Group()).parent!);
  for (const x of [-0.32, 0.32]) for (const zz of [-0.07, 0.07]) {
    const f = new Mesh(bs.geometrie("pol:gfuss", () => new CylinderGeometry(0.012, 0.014, 0.004 - TISCH, 18)), ms.gummi);
    f.position.set(x, (TISCH + 0.004) / 2, zz);
    glas.add(f);
  }
  const MITTE = 0.075;
  const sockel = new Mesh(klotz(0.11, MITTE - 0.034, 0.08), ms.blech(0x24272e));
  sockel.position.y = (MITTE - 0.034) / 2 + 0.02;
  const teller = new Mesh(klotz(0.19, 0.008, 0.118), ms.alu);
  teller.position.y = MITTE - 0.01;
  const scheibe = new Mesh(kasten(0.18, 0.006, 0.11), bs.material("glasplatte", () => new MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.5, roughness: 0.04, metalness: 0.2, envMapIntensity: 2 })));
  scheibe.position.y = MITTE - 0.003;
  glas.add(sockel, teller, scheibe);
  const traeger = new Mesh(klotz(0.05, MITTE, 0.012), ms.blech(0x24272e));
  traeger.position.set(0, MITTE / 2 + 0.012, -0.095);
  const achsBolzen = new Mesh(bs.geometrie("pol:bolzen", () => new CylinderGeometry(0.006, 0.006, 0.04, 16).rotateX(Math.PI / 2)), ms.chrom);
  achsBolzen.position.set(0, MITTE, -0.078);
  glas.add(traeger, achsBolzen);
  const ws = t.winkelscheibe(0.135);
  ws.position.set(0, MITTE, -0.088);
  echt(ws, glas);
  schild("Glasplatte", 0.02, 0, 0.04, 0.09, glas);
  /** Schwenkarm: Profil hinter dem Strahl, `halter`: [Lage auf dem Arm, Ende des Querstücks in z] */
  const arm = (halter: readonly (readonly [number, number])[]) => {
    const g = new Group();
    g.position.set(0, MITTE, 0);
    const schiene = new Mesh(kasten(0.35, 0.012, 0.012), ms.alu);
    schiene.position.set(0.165, 0, -0.07);
    const nabe = new Mesh(bs.geometrie("pol:nabe", () => new CylinderGeometry(0.014, 0.014, 0.012, 24).rotateX(Math.PI / 2)), ms.blech(0x24272e));
    nabe.position.z = -0.07;
    g.add(schiene, nabe);
    for (const [x, ende] of halter) {
      const q = new Mesh(kasten(0.014, 0.012, ende + 0.07), ms.alu);
      q.position.set(x, 0, (ende - 0.07) / 2);
      const k = new Mesh(klotz(0.022, 0.018, 0.018), ms.blech(0x24272e));
      k.position.set(x, 0, -0.07);
      g.add(q, k);
    }
    glas.add(g);
    return g;
  };
  const ein = arm([[0.31, -0.04]]), aus = arm([[0.15, -0.054], [0.28, -0.028]]);
  const l2 = t.lampe();
  l2.position.x = 0.31;
  l2.rotation.y = Math.PI;
  ein.add(l2);
  const gs1 = liegend(new Mesh(bs.geometrie("glasstrahl1", () => new CylinderGeometry(0.009, 0.009, 0.235, 12, 1, true)), strahlMat("g1")));
  gs1.position.x = 0.235 / 2;
  ein.add(gs1);
  const gs2 = liegend(new Mesh(bs.geometrie("glasstrahl2", () => new CylinderGeometry(0.009, 0.009, 0.15, 12, 1, true)), strahlMat("g2")));
  gs2.position.x = 0.075;
  const gs3 = liegend(new Mesh(bs.geometrie("glasstrahl3", () => new CylinderGeometry(0.009, 0.009, 0.11, 12, 1, true)), strahlMat("g3")));
  gs3.position.x = 0.205;
  aus.add(gs2, gs3);
  const fg = filterRing("Filter 2", false);
  fg.gruppe.position.x = 0.15;
  const s3 = t.sensor(false);
  s3.position.x = 0.28;
  aus.add(fg.gruppe, s3);
  const lux2 = digitalGeraet(bs, "lux-glas", 0.14);
  lux2.gruppe.position.set(0.24, 0.02, 0.0);
  glas.add(lux2.gruppe);
  schild("Luxmeter", 0.02, 0.24, 0.115, 0, glas);
  // Leitungen im Arm (drehen mit): Sensor und Lampe bis zur Nabe
  const imArm = (name: string, eltern: Group, bau: (g: Group, farbe: "rot" | "schwarz", k: number) => void) => {
    const g = new Group();
    for (const [k, farbe] of (["rot", "schwarz"] as const).entries()) bau(g, farbe, k);
    echt(buendel(bs, name, g), eltern);
  };
  imArm("sensorarm", aus, (g, farbe, k) => {
    const zz = (k ? -1 : 1) * 0.012, s = stecker(bs, farbe);
    s.rotation.y = -Math.PI / 2;
    s.position.set(0.319, -0.014, zz);
    const weg = -k * 0.0042, dose = t.sensorBuchse(zz);
    dose.position.x += s3.position.x;
    g.add(dose, s, kabel(bs, new Vector3(0.325, -0.014, zz), new Vector3(0.006, -0.004, -0.069 + weg), farbe, {
      glatt: true, stecker: false,
      via: [new Vector3(0.336, -0.015, -0.025 + weg), new Vector3(0.315, -0.01, -0.062 + weg), new Vector3(0.2, -0.0095, -0.0635 + weg), new Vector3(0.05, -0.0095, -0.0635 + weg)],
    }));
  });
  imArm("lampenarm", ein, (g, farbe, k) => {
    const weg = -k * 0.0042;
    g.add(kabel(bs, new Vector3(0.362, -0.022, (k ? -1 : 1) * 0.003), new Vector3(0.006, -0.004, -0.069 + weg), farbe, {
      glatt: true, stecker: false,
      via: [new Vector3(0.378, -0.022, -0.022 + weg), new Vector3(0.368, -0.013, -0.058 + weg), new Vector3(0.33, -0.0095, -0.0635 + weg), new Vector3(0.05, -0.0095, -0.0635 + weg)],
    }));
  });
  // Netzgerät hinter der Grundplatte (dasselbe wie an der Bank), Leitungen von der Rückseite der Drehachse
  const netz2 = netzBild.clone();
  netz2.position.set(0.25, 0, 0);
  echt(netz2, glas);
  const glasLeitung = new Group();
  for (const [k, farbe] of (["rot", "schwarz"] as const).entries()) {
    // Anschlüsse an der rechten Seite des Säulenfußes (Öffnung nach +x)
    const d = t.dose(farbe);
    d.rotation.y = Math.PI / 2;
    d.position.set(0.055, 0.036, 0.013 - k * 0.026);
    const s = stecker(bs, farbe);
    s.rotation.y = -Math.PI / 2;
    s.position.set(d.position.x + 0.017, d.position.y, d.position.z);
    glasLeitung.add(d, s);
    zuleitung(new Vector3(d.position.x + 0.023, d.position.y, d.position.z), lux2.buchsen[farbe].clone().add(lux2.gruppe.position),
      [new Vector3(0.105 + k * 0.014, 0.025, d.position.z + 0.012 - k * 0.008), new Vector3(0.15 + k * 0.045, 0.024, 0.08 - k * 0.006)], farbe, glasLeitung);
    const x = -0.2 - 0.036 + k * 0.026;
    zuleitung(new Vector3(-0.008 - k * 0.012, 0.05, -0.101), new Vector3(x, TISCH + 0.026, -0.2 + vorn),
      [new Vector3(-0.03 - k * 0.012, 0.012, -0.112 - k * 0.004), new Vector3(-0.08 - k * 0.012, TISCH + 0.004, -0.122 - k * 0.006), new Vector3(x + 0.012, TISCH + 0.004, -0.13)], farbe, glasLeitung);
  }
  echt(buendel(bs, "glas", glasLeitung), glas);

  const glasZeichnen = () => {
    ein.rotation.z = (90 + z.theta) * RAD;
    aus.rotation.z = (90 - z.theta) * RAD;
    fg.gruppe.visible = z.f3;
    fg.setze(z.a3, false);
    const r = reflexion(z.theta);
    setzeStrahl(gs1, { i: 1, richtung: null }, false, 1);
    setzeStrahl(gs2, { i: (r.s + r.p) / 2, richtung: null }, false, 0.3);
    setzeStrahl(gs3, { i: amSensor(z) / K.lampeGlas, richtung: null }, false, 0.3);
    lux2.anzeige.zeige(String(anzeigeLux(z)), "lx");
  };

  const zeichnen = () => {
    bank.visible = z.versuch !== 1;
    glas.visible = z.versuch === 1;
    if (z.versuch === 1) glasZeichnen(); else bankZeichnen();
    B.hintergrund(modus === "schema" ? 0xeef1f5 : 0x10151d);
    lab.setSchema(modus === "schema");
    for (const o of nurEcht) o.visible = modus !== "schema";
  };
  zeichnen();

  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      zeichnen();
      if ((z.versuch === 1) !== glasAn) { glasAn = z.versuch === 1; B.setzePosen(posen(), Object.keys(posen())[0]!); }
    },
    setModus(m) { modus = m; zeichnen(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
