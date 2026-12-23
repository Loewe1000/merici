// 3D-Szene zum Hall-Versuch: Elektromagnet mit zwei Spulen und Polschuhen, dazwischen das Plättchen mit Strom- und Querkontakten, rechts die Messgeräte.
// Blick von +z; das Feld zeigt von vorn nach hinten (−z), der Strom nach rechts (+x). Die vorderen Teile sind durchscheinend, in der Ansicht „Plättchen“ ausgeblendet.
// Ladungsträger und angesammelte Ladungen erscheinen erst, wenn der Zustand `zeig` gesetzt ist (nach der Erklärung). Nicht maßstäblich.
import {
  ConeGeometry, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Material, type Sprite, Vector3,
} from "three";
import { anzeigeText } from "../kern/geraete";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten, spule } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { anzeigeB, anzeigeU, aufloesungU, feld, material, normalisiere, strom, type HallZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 24, el: 22, dist: 0.68, ziel: [0.035, 0.08, 0], schmal: 1.3 },
  nah: { az: 6, el: 6, dist: 0.24, ziel: [0, 0.12, 0], schmal: 1.1 },
};
const FARBE = [0x7d8aa0, 0x8d7f9a, 0xc87a42, 0x4b5563];
const Y = 0.12, BREITE = 0.064, HOEHE = 0.034, DICKE = 0.004, MAXQ = 7;
/** Ladungsträger: waagerechte Bahnen in der Mitte, mit Abstand zu den Randladungen */
const BAHNEN = 3, JE_BAHN = 7, N = BAHNEN * JE_BAHN;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: HallZustand = normalisiere(opts.zustand);
  let ansicht = opts.ansicht;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: ansicht, zoom: [0.12, 1.6], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.35 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.5);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  const gp = grundplatte(bs, 0.56, 0.32);
  gp.gruppe.position.set(0.07, -gp.oberseite, 0);
  const schatten = kontaktschatten(bs, 0.56, 0.32, 0.8);
  schatten.position.set(0.07, -gp.oberseite + 0.0005, 0);
  scene.add(gp.gruppe, schatten);

  const box = (b: number, h: number, t: number, m: Material, x = 0, y = 0, zz = 0) => {
    const mesh = new Mesh(bs.geometrie(`hall-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(0.002, t / 4))), m);
    mesh.position.set(x, y, zz);
    return mesh;
  };

  // ---- Elektromagnet: Eisenjoch (U-Kern), zwei Polschuhe mit Spulen
  const eisen = ms.blech(0x3d434d);
  scene.add(box(0.07, 0.03, 0.22, eisen, 0, 0.015, 0));
  const hinten = new Group(), vorn = new Group();
  scene.add(hinten, vorn);
  const glasEisen = new MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.4, roughness: 0.5, transparent: true, opacity: 0.12, depthWrite: false });
  const polGeo = bs.geometrie("hall-pol", () => new CylinderGeometry(0.024, 0.024, 0.062, bs.seg(28, 16)).rotateX(Math.PI / 2));
  const spitzeGeo = bs.geometrie("hall-polspitze", () => new CylinderGeometry(0.03, 0.03, 0.012, bs.seg(28, 16)).rotateX(Math.PI / 2));
  for (const [gr, s, mat] of [[hinten, -1, eisen], [vorn, 1, glasEisen]] as const) {
    gr.add(box(0.07, 0.14, 0.03, mat, 0, 0.1, s * 0.095));
    const pol = new Mesh(polGeo, mat); pol.position.set(0, Y, s * 0.052);
    const spitze = new Mesh(spitzeGeo, mat); spitze.position.set(0, Y, s * 0.02);
    gr.add(pol, spitze);
  }
  const spuleH = spule(bs, { radius: 0.033, breite: 0.032, tiefe: 0.016, anschluss: false });
  spuleH.gruppe.position.set(0, Y, -0.056);
  hinten.add(spuleH.gruppe);
  const spuleV = spule(bs, { radius: 0.033, breite: 0.032, tiefe: 0.016, anschluss: false });
  spuleV.gruppe.position.set(0, Y, 0.056);
  vorn.add(spuleV.gruppe);
  spuleV.gruppe.traverse((o) => { const m = o as Mesh; if (m.isMesh) { const k = (m.material as Material).clone(); k.transparent = true; k.opacity = 0.1; k.depthWrite = false; m.material = k; } });

  // ---- Plättchen mit Halter und Kontakten
  const platteMat = new MeshStandardMaterial({ color: FARBE[0]!, metalness: 0.55, roughness: 0.35 });
  const platte = new Mesh(bs.geometrie("hall-platte", () => fasenQuader(BREITE, HOEHE, DICKE, 0.0006)), platteMat);
  platte.position.set(0, Y, 0);
  scene.add(platte);
  // Anschlussplatine hinter dem Plättchen (mit Lötflächen an den vier Anschlüssen), Halter und Stiel
  const platine = new MeshStandardMaterial({ color: 0x1f6b4a, metalness: 0.1, roughness: 0.6 });
  scene.add(box(0.09, 0.062, 0.002, platine, 0, Y, -0.0045));
  for (const [x, y] of [[0, 0.026], [0, -0.026], [-0.041, 0], [0.041, 0]] as const) scene.add(box(0.007, 0.007, 0.002, ms.messing, x, Y + y, -0.0028));
  scene.add(box(0.078, 0.014, 0.006, ms.kunststoffGrau, 0, Y - HOEHE / 2 - 0.022, -0.003), box(0.008, Y - HOEHE / 2 - 0.05, 0.006, ms.kunststoffGrau, 0, (Y - HOEHE / 2 - 0.02) / 2 + 0.015, -0.003));
  const klemmen = [-1, 1].map((s) => box(0.008, HOEHE + 0.004, 0.008, ms.messing, s * (BREITE / 2 + 0.003), Y, 0));
  scene.add(...klemmen);
  const stift = () => box(0.005, 0.01, 0.006, ms.messing);
  const oben = stift(), unten = stift();
  oben.position.set(0, Y + HOEHE / 2 + 0.004, 0);
  unten.position.set(0, Y - HOEHE / 2 - 0.004, 0);
  scene.add(oben, unten);
  // Mit Abgleich sitzen oben zwei Kontakte, dazwischen liegt elektrisch ein Potentiometer
  const oben2 = stift();
  oben2.position.set(0.012, Y + HOEHE / 2 + 0.004, 0);
  scene.add(oben2);

  // ---- Messgeräte auf dem Tisch; ihre Schilder stören in der Nahansicht
  const geraeteNamen: Sprite[] = [];
  const geraet = (name: string, x: number, zz: number, titel: string) => {
    const g = digitalGeraet(bs, name, 0.105);
    g.gruppe.position.set(x, 0, zz);
    g.gruppe.rotation.y = -0.15;
    const t = beschriftung([{ text: titel }], 0.018);
    t.position.set(x, 0.092, zz);
    scene.add(g.gruppe, t);
    geraeteNamen.push(t);
    return g.anzeige;
  };
  const dU = geraet("hall-u", 0.15, 0.085, "Spannung");
  const dI = geraet("hall-i", 0.27, 0.0, "Netzgerät I");
  const dIm = geraet("hall-im", -0.19, -0.01, "Netzgerät Spulen");
  const dB = geraet("hall-b", 0.165, -0.095, "Teslameter");
  // Kabel: Querkontakte zum Spannungsmesser, Stromkontakte zum Netzgerät (mit Strommesser)
  const draht = (a: Vector3, b: Vector3, farbe: "rot" | "schwarz", via: Vector3[] = []) => scene.add(kabel(bs, a, b, farbe, { via, stecker: false, durchhang: 0.008 }));
  const y0 = 0.028;
  const direkt = kabel(bs, new Vector3(0, Y + HOEHE / 2 + 0.009, 0), new Vector3(0.128, 0.015, 0.115), "rot", { via: [new Vector3(0.03, Y + 0.045, 0.012), new Vector3(0.085, 0.09, 0.075)], stecker: false, durchhang: 0.008 });
  scene.add(direkt);
  // Potentiometer: beide Enden an die oberen Kontakte, der Schleifer (Mitte) an den Spannungsmesser
  const poti = new Group();
  scene.add(poti);
  const potiOrt = new Group();
  potiOrt.position.set(0.075, 0, 0.09);
  potiOrt.add(box(0.044, 0.02, 0.03, ms.kunststoffGrau, 0, 0.01, 0));
  const knopf = new Mesh(bs.geometrie("hall-knopf", () => new CylinderGeometry(0.01, 0.01, 0.012, bs.seg(24, 14))), ms.messing);
  knopf.position.set(0, 0.026, 0);
  knopf.add(box(0.002, 0.002, 0.009, ms.kunststoffGrau, 0, 0.007, -0.004));
  potiOrt.add(knopf);
  const potiName = beschriftung([{ text: "Abgleich" }], 0.016);
  potiName.position.set(0, 0.052, 0);
  potiOrt.add(potiName);
  geraeteNamen.push(potiName);
  poti.add(potiOrt);
  const potiDraht = (a: [number, number, number], b: [number, number, number], ...via: [number, number, number][]) =>
    poti.add(kabel(bs, new Vector3(...a), new Vector3(...b), "rot", { via: via.map((v) => new Vector3(...v)), stecker: false, durchhang: 0.004 }));
  const obenY = Y + HOEHE / 2 + 0.009;
  potiDraht([-0.012, obenY, 0], [0.057, 0.014, 0.09], [-0.004, Y + 0.052, 0.012], [0.045, 0.075, 0.07]);
  potiDraht([0.012, obenY, 0], [0.093, 0.014, 0.09], [0.028, Y + 0.042, 0.008], [0.085, 0.08, 0.06]);
  potiDraht([0.075, 0.012, 0.105], [0.128, 0.015, 0.115], [0.1, 0.006, 0.125]);
  draht(new Vector3(0, Y - HOEHE / 2 - 0.009, 0), new Vector3(0.17, 0.015, 0.115), "schwarz", [new Vector3(0.035, y0 + 0.02, 0.05), new Vector3(0.09, y0, 0.14)]);
  draht(new Vector3(-BREITE / 2 - 0.007, Y, 0), new Vector3(0.245, 0.015, 0.03), "rot", [new Vector3(-0.09, 0.09, 0.0), new Vector3(-0.09, 0.006, 0.12), new Vector3(0.1, 0.006, 0.15), new Vector3(0.23, 0.006, 0.09)]);
  draht(new Vector3(BREITE / 2 + 0.007, Y, 0), new Vector3(0.29, 0.015, 0.03), "schwarz", [new Vector3(0.085, 0.1, -0.005), new Vector3(0.2, 0.055, 0.02)]);

  // ---- Spulenkreis: Netzgerät, Polwender, beide Spulen in Reihe
  const wender = new Group();
  wender.position.set(-0.125, 0, 0.085);
  wender.add(box(0.05, 0.022, 0.038, ms.kunststoffGrau, 0, 0.011, 0));
  const hebel = box(0.008, 0.03, 0.008, ms.messing, 0, 0.033, 0);
  wender.add(hebel);
  const wenderName = beschriftung([{ text: "Polwender" }], 0.016);
  wenderName.position.set(0, 0.062, 0);
  wender.add(wenderName);
  geraeteNamen.push(wenderName);
  const spulenKreis = new Group();
  scene.add(wender, spulenKreis);
  const leitung = (a: [number, number, number], b: [number, number, number], farbe: "rot" | "schwarz", ...via: [number, number, number][]) =>
    spulenKreis.add(kabel(bs, new Vector3(...a), new Vector3(...b), farbe, { via: via.map((v) => new Vector3(...v)), stecker: false, durchhang: 0.004 }));
  const unterSpule = Y - 0.047;
  // Netzgerät zum Polwender (zwei Leitungen), Polwender zu je einer Spule, Verbindung der Spulen
  leitung([-0.21, 0.014, 0.017], [-0.14, 0.018, 0.067], "rot", [-0.205, 0.006, 0.065]);
  leitung([-0.17, 0.014, 0.017], [-0.11, 0.018, 0.067], "schwarz", [-0.15, 0.006, 0.042]);
  leitung([-0.11, 0.018, 0.099], [-0.012, unterSpule, 0.062], "rot", [-0.07, 0.03, 0.11]);
  leitung([-0.14, 0.018, 0.099], [-0.012, unterSpule, -0.062], "schwarz", [-0.12, 0.006, 0.135], [-0.055, 0.008, 0.02], [-0.045, 0.04, -0.06]);
  leitung([0.012, unterSpule, -0.058], [0.012, unterSpule, 0.058], "schwarz", [0.045, unterSpule - 0.012, 0]);

  const schild = (text: string, h: number, farbe: number, x: number, y: number, zz = 0): Sprite => {
    const s = beschriftung([{ text }], h);
    s.material.color.setHex(farbe);
    s.position.set(x, y, zz);
    scene.add(s);
    return s;
  };
  const nName = schild("N", 0.022, 0xff7a6b, 0.04, Y - 0.04, 0.05), sName = schild("S", 0.022, 0x6ba8ff, 0.04, Y - 0.04, -0.05);
  const plattenName = schild("Germanium (n)", 0.016, 0xffffff, 0, Y + HOEHE / 2 + 0.048);
  let plattenText = 0;
  let nameSprite = plattenName;

  const xName = schild("unbekannter Magnet", 0.018, 0xffd27a, -0.03, Y + 0.075, -0.06);

  // ---- Stromrichtung, Feldpfeile
  const pfeil = (farbe: number, laenge: number) => {
    const g = new Group();
    const m = new MeshBasicMaterial({ color: farbe });
    const s = new Mesh(new CylinderGeometry(0.0011, 0.0011, laenge - 0.007, 8).translate(0, (laenge - 0.007) / 2, 0), m);
    const k = new Mesh(new ConeGeometry(0.0033, 0.008, 10).translate(0, laenge - 0.004, 0), m);
    g.add(s, k);
    return g;
  };
  const iPfeil = pfeil(0xffc83d, 0.028);
  iPfeil.rotation.z = -Math.PI / 2;
  iPfeil.position.set(-BREITE / 2 - 0.045, Y, 0);
  const iName = schild("I", 0.02, 0xffc83d, -BREITE / 2 - 0.035, Y + 0.014);
  scene.add(iPfeil);
  const felder = new Group();
  for (const x of [-0.016, 0.016]) for (const y of [-0.0105, 0.0105]) {
    const p = pfeil(0x38bdf8, 0.028);
    p.position.set(x, Y + y, 0);
    felder.add(p);
  }
  scene.add(felder);
  const bName = schild("B", 0.02, 0x38bdf8, -0.02, Y - HOEHE / 2 - 0.004, 0.016);

  // ---- Ladungsträger und angesammelte Ladungen
  const kugel = bs.geometrie("hall-q", () => new SphereGeometry(0.0022, 10, 8));
  const matPlus = new MeshBasicMaterial({ color: 0xff5a4a }), matMinus = new MeshBasicMaterial({ color: 0x4f8dff });
  const traeger = new InstancedMesh(kugel, matMinus, N);
  // Angesammelte Ladung: helle Marken mit Vorzeichen, damit sie sich von den wandernden Trägern (Kugeln) abheben
  const scheibe = bs.geometrie("hall-marke", () => new CylinderGeometry(0.0031, 0.0031, 0.0008, 16).rotateX(Math.PI / 2));
  const quer = bs.geometrie("hall-strich-quer", () => fasenQuader(0.0044, 0.0012, 0.0006, 0.0001));
  const hoch = bs.geometrie("hall-strich-hoch", () => fasenQuader(0.0012, 0.0044, 0.0006, 0.0001));
  const marken = () => {
    const grund = new InstancedMesh(scheibe, new MeshBasicMaterial({ color: 0xffffff }), MAXQ);
    const waagerecht = new InstancedMesh(quer, matMinus, MAXQ), senkrecht = new InstancedMesh(hoch, matPlus, MAXQ);
    scene.add(grund, waagerecht, senkrecht);
    return { grund, waagerecht, senkrecht };
  };
  const sammelOben = marken(), sammelUnten = marken();
  scene.add(traeger);
  const mat4 = new Matrix4();
  let phase = 0;
  const lagen = () => {
    for (let i = 0; i < N; i++) {
      const bahn = i % BAHNEN;
      const u = (((Math.floor(i / BAHNEN) / JE_BAHN + bahn / (BAHNEN * JE_BAHN) + phase) % 1) + 1) % 1;
      mat4.makeTranslation(-BREITE / 2 + u * BREITE, Y + (bahn - 1) * HOEHE * 0.19, DICKE / 2 + 0.0022);
      traeger.setMatrixAt(i, mat4);
    }
    traeger.instanceMatrix.needsUpdate = true;
  };

  const stelle = () => {
    const m = material(z);
    const b = feld(z), i = strom(z);
    platteMat.color.setHex(FARBE[z.material]!);
    platte.scale.z = m.metall ? 0.25 : 1;
    if (plattenText !== z.material) {
      plattenText = z.material;
      scene.remove(nameSprite);
      nameSprite.material.map?.dispose(); nameSprite.material.dispose();
      nameSprite = schild(m.name, 0.016, 0xffffff, 0, Y + HOEHE / 2 + 0.048);
    }
    const abgleich = z.fehl === 1;
    oben.position.x = abgleich ? -0.012 : 0;
    oben2.visible = poti.visible = abgleich;
    direkt.visible = !abgleich;
    knopf.rotation.y = -z.abgleich * 0.22;
    const faktor = m.metall ? 1e6 : 1000;
    dU.zeige(anzeigeText(anzeigeU(z), aufloesungU(z), faktor), m.metall ? "µV" : "mV");
    dI.zeige(anzeigeText(i, m.metall ? 0.1 : 0.001, m.metall ? 1 : 1000), m.metall ? "A" : "mA");
    const bm = anzeigeB(z);
    dB.zeige(bm === null ? "–" : anzeigeText(bm, 0.001, 1000), bm === null ? "" : "mT");
    iPfeil.visible = iName.visible = i > 0;
    // Pfeile: von vorn (N) nach hinten, beim Umpolen andersherum
    felder.children.forEach((p) => { p.rotation.x = b >= 0 ? -Math.PI / 2 : Math.PI / 2; p.position.z = b >= 0 ? 0.015 : -0.015; });
    nName.position.z = b >= 0 ? 0.05 : -0.05;
    sName.position.z = -nName.position.z;
    // Der unbekannte Magnet ist ein Dauermagnet: ohne Spulen
    spuleH.gruppe.visible = spuleV.gruppe.visible = spulenKreis.visible = z.quelle === 0;
    dIm.zeige(anzeigeText(z.quelle === 0 ? z.im : 0, 0.01, 1), "A");
    hebel.rotation.z = z.umgepolt ? -0.5 : 0.5;
    const zeig = z.zeig === 1;
    traeger.visible = zeig && i > 0;
    traeger.material = m.vz > 0 ? matPlus : matMinus;
    // Ablenkung: bei Feld nach hinten nach oben (beide Ladungsarten), sonst nach unten
    const zahl = zeig && i > 0 ? Math.round(MAXQ * Math.min(1, Math.abs(b) / 0.3)) : 0;
    const nachOben = b >= 0;
    for (const [satz, seite, vz] of [[sammelOben, 1, nachOben ? m.vz : -m.vz], [sammelUnten, -1, nachOben ? -m.vz : m.vz]] as const) {
      satz.waagerecht.material = satz.senkrecht.material = vz > 0 ? matPlus : matMinus;
      satz.grund.count = satz.waagerecht.count = zahl;
      satz.senkrecht.count = vz > 0 ? zahl : 0;
      for (let k = 0; k < zahl; k++) {
        const x = -BREITE * 0.4 + ((k * 3) % MAXQ) / (MAXQ - 1) * BREITE * 0.8, y = Y + seite * (HOEHE / 2 - 0.0034);
        satz.grund.setMatrixAt(k, mat4.makeTranslation(x, y, DICKE / 2 + 0.0008));
        mat4.makeTranslation(x, y, DICKE / 2 + 0.0016);
        satz.waagerecht.setMatrixAt(k, mat4);
        satz.senkrecht.setMatrixAt(k, mat4);
      }
      for (const mesh of [satz.grund, satz.waagerecht, satz.senkrecht]) mesh.instanceMatrix.needsUpdate = true;
    }
    lagen();
    sichtbar();
  };

  /** In der Nahansicht stören die vorderen Magnetteile und die Schilder der Geräte und Pole */
  function sichtbar() {
    const weit = ansicht !== "nah";
    vorn.visible = nameSprite.visible = weit;
    geraeteNamen.forEach((t) => { t.visible = weit; });
    nName.visible = sName.visible = weit && feld(z) !== 0 && z.quelle === 0;
    xName.visible = weit && z.quelle === 1;
    // Das Feld zeigt in der Nahansicht fast auf die Kamera: Die Pfeile wären nur Striche zwischen den Ladungsträgern
    felder.visible = bName.visible = weit && feld(z) !== 0;
  }
  B.beiZeichnen((_a, dt) => {
    if (z.zeig !== 1 || strom(z) === 0) return;
    // Elektronen nach links, Löcher nach rechts; die Geschwindigkeit im Bild wächst mit dem Strom, ist aber stark verlangsamt und vergrößert
    const anteil = material(z).metall ? z.ic / 15 : z.is / 0.05;
    phase += material(z).vz * dt * (0.08 + 0.25 * anteil);
    lagen();
  });
  stelle();

  return {
    setZustand(neu) { z = normalisiere(neu); stelle(); },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht(id) { ansicht = id; sichtbar(); B.setAnsicht(id); },
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => B.dispose(),
  };
};
