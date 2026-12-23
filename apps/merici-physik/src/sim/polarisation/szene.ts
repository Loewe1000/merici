// 3D-Szene der Polarisationsbank (three.js): 1. optische Bank mit Lampe oder Laser, drei Filtern im Drehring, Fotosensor und Luxmeter;
// 2. Glasplatte mit Schwenkarmen für Lampe und Sensor; 3. dieselbe Bank mit Photonenquelle, Polwürfel und zwei Detektoren.
// Licht läuft in +x, Höhe y, Winkel der Filter gegen die Senkrechte, von der Quelle aus im Uhrzeigersinn (+z = rechts). Werte aus physik.ts.
import {
  BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry,
  type Object3D,
} from "three";
import type { SimZustand } from "../kern/typen";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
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
  const licht = umgebung(B);
  scene.add(hemisphaerenlicht());
  const sonne = new DirectionalLight(0xffffff, 1.3);
  sonne.position.set(-0.4, 1, 0.7);
  scene.add(sonne);

  const schild = (text: string, hoehe: number, x: number, y: number, zz: number, eltern: Object3D, mess = false) => {
    const s = beschriftung([{ text }], hoehe, { mess });
    s.position.set(x, y, zz);
    eltern.add(s);
    return s;
  };
  const kasten = (a: number, b: number, c: number) => bs.geometrie(`kasten:${a}:${b}:${c}`, () => new BoxGeometry(a, b, c));
  const klotz = (a: number, b: number, c: number) => bs.geometrie(`klotz:${a}:${b}:${c}`, () => fasenQuader(a, b, c, 0.003));
  const rohr = (r: number, l: number) => bs.geometrie(`rohr:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(24, 16), 1));
  const liegend = (m: Mesh) => { m.rotation.z = Math.PI / 2; return m; };

  // ---------------------------------------------------------------- Bauteile

  /** Filter im Drehring: feste Skala, drehende Folie mit rotem Zeiger */
  const filterRing = (name: string) => {
    const gruppe = new Group();
    const ring = new Mesh(bs.geometrie("filterring", () => new TorusGeometry(0.048, 0.005, 10, bs.seg(48, 28)).rotateY(Math.PI / 2)), ms.kunststoffSchwarz);
    gruppe.add(ring);
    for (let g = 0; g < 360; g += 30) {
      const t = new Mesh(kasten(0.002, g % 90 === 0 ? 0.012 : 0.007, 0.0016), ms.isolierung(0xf2f2ee));
      t.position.set(-0.0055, Math.cos(g * RAD) * 0.048, Math.sin(g * RAD) * 0.048);
      t.rotation.x = g * RAD;
      gruppe.add(t);
    }
    for (const g of [0, 90, 180]) schild(String(g), 0.016, -0.008, Math.cos(g * RAD) * 0.068, Math.sin(g * RAD) * 0.068, gruppe, true);
    const dreh = new Group();
    const folie = new Mesh(bs.geometrie("folie", () => new CircleGeometry(0.044, bs.seg(40, 24)).rotateY(Math.PI / 2)),
      bs.material("folie", () => new MeshStandardMaterial({ color: 0x5b6677, transparent: true, opacity: 0.42, roughness: 0.15, side: DoubleSide, depthWrite: false })));
    const zeiger = new Mesh(kasten(0.006, 0.02, 0.006), ms.isolierung(0xd22f27));
    zeiger.position.set(-0.004, 0.05, 0);
    const achse = new Mesh(kasten(0.0012, 0.086, 0.0022), bs.material("achse", () => new MeshBasicMaterial({ color: 0xffffff })));
    dreh.add(folie, zeiger, achse);
    gruppe.add(dreh);
    const stiel = reiter(bs, { stiel: H - 0.055 - 0.02 - 0.014 });
    stiel.position.y = -H + 0.02;
    gruppe.add(stiel);
    const titel = schild(name, 0.02, 0, 0.1, 0, gruppe);
    return { gruppe, titel, setze(grad: number, achseZeigen: boolean, achsGrad = grad) { dreh.rotation.x = grad * RAD; achse.visible = achseZeigen; achse.rotation.x = (achsGrad - grad) * RAD; } };
  };

  /** Glühlampe im Gehäuse mit Kondensorlinse, Austritt bei +x (lokal um x = 0) */
  const lampe = () => {
    const g = new Group();
    const gehaeuse = new Mesh(klotz(0.085, 0.085, 0.09), ms.blech(0x30343c));
    const tubus = liegend(new Mesh(rohr(0.028, 0.035), ms.blech(0x1d2026)));
    tubus.position.x = 0.058;
    const linse = liegend(new Mesh(rohr(0.022, 0.006), bs.material("linse", () => new MeshBasicMaterial({ color: 0xfff1b8 }))));
    linse.position.x = 0.076;
    for (let i = -2; i <= 2; i++) { const schlitz = new Mesh(kasten(0.006, 0.004, 0.06), ms.kunststoffSchwarz); schlitz.position.set(i * 0.013, 0.043, 0); g.add(schlitz); }
    g.add(gehaeuse, tubus, linse);
    return g;
  };
  const laser = () => {
    const g = new Group();
    const k = liegend(new Mesh(rohr(0.018, 0.15), ms.alu));
    const kappe = liegend(new Mesh(rohr(0.019, 0.02), ms.kunststoffSchwarz));
    kappe.position.x = 0.07;
    const loch = liegend(new Mesh(rohr(0.004, 0.004), bs.material("laserpunkt", () => new MeshBasicMaterial({ color: 0xff3020 }))));
    loch.position.x = 0.081;
    g.add(k, kappe, loch);
    return g;
  };
  const sensor = () => {
    const g = new Group();
    g.add(new Mesh(klotz(0.035, 0.06, 0.06), ms.kunststoffSchwarz));
    const fenster = liegend(new Mesh(rohr(0.018, 0.003), bs.material("sensorfenster", () => new MeshBasicMaterial({ color: 0xe9edf2 }))));
    fenster.position.x = -0.019;
    g.add(fenster);
    return g;
  };
  const stuetze = (x: number, hoehe = H) => {
    const r = reiter(bs, { stiel: Math.max(0.005, hoehe - 0.03 - 0.02 - 0.014) });
    r.position.set(x, 0.02, 0);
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
  const platte = grundplatte(bs, 1.02, 0.13);
  const schatten = kontaktschatten(bs, 1.02, 0.3, 0.45);
  bank.add(platte.gruppe, schatten);
  const quelle = [lampe(), laser(), new Group()];
  quelle[2]!.add(new Mesh(klotz(0.1, 0.085, 0.09), ms.blech(0x2d3f66)), liegend(new Mesh(rohr(0.008, 0.012), ms.messing)));
  quelle[2]!.children[1]!.position.x = 0.055;
  for (const q of quelle) { q.position.set(-0.43, H, 0); bank.add(q); }
  bank.add(stuetze(-0.43, H - 0.015));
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
  gemisch.position.set(-0.24, H, 0);
  schild("Gemisch", 0.02, 0, 0.085, 0, gemisch);
  bank.add(gemisch);

  const sens = sensor();
  sens.position.set(0.32, H, 0);
  const sensStiel = stuetze(0.32);
  const sensSchild = schild("Sensor", 0.02, 0.32, H + 0.065, 0, bank);
  bank.add(sens, sensStiel);
  const lux = digitalGeraet(bs, "lux", 0.15);
  lux.gruppe.position.set(0.43, 0.02, -0.13);
  const bord = new Mesh(kasten(0.18, 0.012, 0.11), ms.kunststoffGrau);
  bord.position.set(0.43, 0.012, -0.12);
  bank.add(lux.gruppe, bord);
  const luxSchild = schild("Luxmeter", 0.02, 0.45, 0.125, -0.13, bank);

  // Polwürfel und zwei Detektoren
  const photon = new Group();
  bank.add(photon);
  const wuerfel = new Mesh(klotz(0.06, 0.06, 0.06), bs.material("wuerfel", () => new MeshStandardMaterial({ color: 0xbfd8ee, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })));
  wuerfel.position.set(0.19, H, 0);
  const diagonale = new Mesh(kasten(0.002, 0.056, 0.082), bs.material("diagonale", () => new MeshStandardMaterial({ color: 0x8fb4d8, metalness: 0.7, roughness: 0.15 })));
  diagonale.position.copy(wuerfel.position);
  diagonale.rotation.y = Math.PI / 4;
  photon.add(wuerfel, diagonale, stuetze(0.19));
  const det1 = sensor();
  det1.position.set(0.34, H, 0);
  const det2 = sensor();
  det2.position.set(0.19, H, -0.15);
  det2.rotation.y = Math.PI / 2;
  const det2Fuss = new Mesh(kasten(0.04, H - 0.04, 0.04), ms.kunststoffGrau);
  det2Fuss.position.set(0.19, (H - 0.04) / 2, -0.15);
  photon.add(det1, det2, det2Fuss, stuetze(0.34));
  schild("Analysator", 0.02, 0.19, H + 0.09, 0, photon);
  schild("Detektor 1", 0.02, 0.35, H + 0.065, 0, photon);
  schild("Detektor 2", 0.02, 0.19, H + 0.065, -0.15, photon);
  const z1 = digitalGeraet(bs, "d1", 0.11), z2 = digitalGeraet(bs, "d2", 0.11);
  z1.gruppe.position.set(0.43, 0.02, -0.13);
  z2.gruppe.position.set(0.3, 0.02, -0.19);
  photon.add(z1.gruppe, z2.gruppe);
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
    sens.visible = sensStiel.visible = sensSchild.visible = lux.gruppe.visible = bord.visible = luxSchild.visible = !photonen;
    f1.gruppe.visible = z.f1;
    fm.gruppe.visible = z.f2;
    f2.gruppe.visible = z.f3;
    f2.gruppe.position.x = photonen ? 0.04 : 0.12;
    gemisch.visible = photonen && z.quelle === 1;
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
        mat.color.setHex(0x8fe06a); mat.opacity = 0.18; s.visible = true;
      } else setzeStrahl(s, stufen[i]!, z.lampe === 1, bezug);
    });
    s2.visible = photonen;
    (s2.material as MeshBasicMaterial).color.setHex(0x8fe06a);
    (s2.material as MeshBasicMaterial).opacity = 0.18;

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
  const gp = grundplatte(bs, 0.7, 0.16);
  glas.add(gp.gruppe, kontaktschatten(bs, 0.7, 0.3, 0.45));
  const MITTE = 0.075;
  const sockel = new Mesh(kasten(0.14, MITTE - 0.02, 0.1), ms.kunststoffSchwarz);
  sockel.position.y = (MITTE - 0.02) / 2 + 0.01;
  const scheibe = new Mesh(kasten(0.18, 0.006, 0.11), bs.material("glasplatte", () => new MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.5, roughness: 0.04, metalness: 0.2 })));
  scheibe.position.y = MITTE - 0.003;
  glas.add(sockel, scheibe);
  schild("Glasplatte", 0.02, 0, 0.04, 0.09, glas);
  const arm = (laenge: number) => {
    const g = new Group();
    g.position.set(0, MITTE, 0);
    const schiene = new Mesh(kasten(laenge - 0.06, 0.01, 0.014), ms.alu);
    schiene.position.set((laenge + 0.06) / 2, 0, -0.07);
    g.add(schiene);
    for (const x of [0.14, laenge - 0.03]) { const q = new Mesh(kasten(0.012, 0.01, 0.07), ms.alu); q.position.set(x, 0, -0.035); g.add(q); }
    glas.add(g);
    return g;
  };
  const ein = arm(0.34), aus = arm(0.34);
  const l2 = lampe();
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
  const fg = filterRing("Filter 2");
  fg.gruppe.position.x = 0.15;
  // der Stiel des Reiters entfällt am Schwenkarm
  fg.gruppe.children.filter((c) => c.position.y < -0.05).forEach((c) => (c.visible = false));
  const s3 = sensor();
  s3.position.x = 0.28;
  aus.add(fg.gruppe, s3);
  const lux2 = digitalGeraet(bs, "lux-glas", 0.14);
  lux2.gruppe.position.set(0.24, 0.02, 0.0);
  glas.add(lux2.gruppe);
  schild("Luxmeter", 0.02, 0.24, 0.115, 0, glas);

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
    licht.setSchema(modus === "schema");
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
