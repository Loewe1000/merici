// 3D-Szene zum Hall-Versuch: Elektromagnet mit zwei Spulen und Polschuhen, dazwischen das Plättchen mit Strom- und Querkontakten, rechts die Messgeräte.
// Blick von +z; das Feld zeigt von vorn nach hinten (−z), der Strom nach rechts (+x). Die vorderen Teile sind durchscheinend, in der Ansicht „Plättchen“ ausgeblendet.
// Ladungsträger und angesammelte Ladungen erscheinen erst, wenn der Zustand `zeig` gesetzt ist (nach der Erklärung). Nicht maßstäblich.
import {
  ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, CatmullRomCurve3,
  type Material, type Sprite, Vector3,
} from "three";
import { anzeigeText } from "../kern/geraete";
import { bausatzVon, fasenQuader, kabel, spule, stecker } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { drehteilZ, kordelschraube, raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { anzeigeB, anzeigeU, aufloesungU, feld, material, normalisiere, strom, type HallZustand } from "./physik";
import {
  blechung, eisenBlock, fasseZusammen, hallSonde, leiterplatte, loethuelse, potiKasten, potiKnopf, pressbolzen, setzeBuchse, sondenStecker, wenderHebel, wenderSockel,
} from "./teile";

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
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 0.92, tiefe: 0.56, x: 0.04 }, radius: 0.34, mitte: [0.04, 0.05, 0], sonne: [-0.35, 1.25, 0.6] });
  const schatten = (b: number, t: number, x: number, zz: number, dreh = 0) => {
    const m = standschatten(bs, b, t);
    m.position.x = x; m.position.z = zz; m.rotation.y = dreh;
    lab.kulisse.add(m);
  };

  const box = (b: number, h: number, t: number, m: Material, x = 0, y = 0, zz = 0) => {
    const mesh = new Mesh(bs.geometrie(`hall-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(0.002, t / 4))), m);
    mesh.position.set(x, y, zz);
    return mesh;
  };

  // ---- Elektromagnet: geblätterter U-Kern, zwei Polschuhe mit Spulen
  const eisen = blechung(bs);
  const joch = new Group(), hinten = new Group(), vorn = new Group();
  scene.add(joch, hinten, vorn);
  joch.add(new Mesh(eisenBlock(bs, 0.07, 0.03, 0.22), eisen), pressbolzen(bs, 0.035, [[0.015, -0.094], [0.015, 0.094], [0.015, 0]], ms.chrom));
  joch.children[0]!.position.y = 0.015;
  schatten(0.075, 0.225, 0, 0);
  const glasEisen = new MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.4, roughness: 0.5, transparent: true, opacity: 0.12, depthWrite: false });
  const stahl = bs.material("hall-stahl", () => new MeshStandardMaterial({ color: 0x565c66, metalness: 0.75, roughness: 0.48 }));
  // Kern (in der Spule) und Polschuh mit Fase; die Stirnfläche des Polschuhs liegt bei |z| = 0,014
  const polGeo = drehteilZ(bs, "hall-pol", [[0.022, -0.031], [0.022, 0.031]], 28);
  const spitzeGeo = drehteilZ(bs, "hall-polschuh", [[0, -0.006], [0.0275, -0.006], [0.03, -0.0035], [0.03, 0.0035], [0.0275, 0.006], [0, 0.006]], 32);
  for (const [gr, s, mat] of [[hinten, -1, eisen], [vorn, 1, glasEisen]] as const) {
    const schenkel = new Mesh(eisenBlock(bs, 0.07, 0.14, 0.03), mat);
    schenkel.position.set(0, 0.1, s * 0.095);
    const pol = new Mesh(polGeo, mat === eisen ? stahl : mat); pol.position.set(0, Y, s * 0.052);
    const spitze = new Mesh(spitzeGeo, mat === eisen ? stahl : mat); spitze.position.set(0, Y, s * 0.02);
    gr.add(schenkel, pol, spitze, pressbolzen(bs, 0.035, [[0.052, s * 0.095], [0.152, s * 0.095]], mat === eisen ? ms.chrom : mat));
  }
  // Feststellschraube für den Polschuh, außen am hinteren Schenkel
  const spann = kordelschraube(bs, 0.012, 0.012);
  spann.position.set(0, Y, -0.11);
  spann.rotation.y = Math.PI;
  hinten.add(spann);
  // Spulen mit seitlichen Buchsen (links): [untere, obere]
  const spuleH = spule(bs, { radius: 0.033, breite: 0.032, tiefe: 0.016, anschlussWinkel: 180, buchsen: ["rot", "schwarz"] });
  spuleH.gruppe.position.set(0, Y, -0.056);
  hinten.add(spuleH.gruppe);
  const spuleV = spule(bs, { radius: 0.033, breite: 0.032, tiefe: 0.016, anschlussWinkel: 215, buchsen: ["schwarz", "rot"], band: false });
  spuleV.gruppe.position.set(0, Y, 0.056);
  vorn.add(spuleV.gruppe);
  // Die vordere Spule ist durchscheinend; Anschlussblock und Buchsen bleiben deckend, damit die Stecker sichtbar darin stecken.
  // Der Block sitzt schräg unten, damit er den Strompfeil nicht verdeckt.
  // Der Spulenkörper etwas deutlicher als die Wicklung, damit der Anschlussblock erkennbar an der Spule sitzt
  for (const [teil, deck] of [[spuleV.koerper, 0.24], [spuleV.wicklung, 0.1]] as const) {
    const alt = teil.material as Material;
    teil.material = bs.material(`hall-durch:${deck}:${alt.uuid}`, () => { const k = alt.clone(); k.transparent = true; k.opacity = deck; k.depthWrite = false; return k; });
  }
  spuleV.detail.traverse((o) => { o.userData.ohneSchatten = true; });

  // ---- Plättchen mit Halter und Kontakten
  const platteMat = new MeshStandardMaterial({ color: FARBE[0]!, metalness: 0.55, roughness: 0.35 });
  const platte = new Mesh(bs.geometrie("hall-platte", () => fasenQuader(BREITE, HOEHE, DICKE, 0.0006)), platteMat);
  platte.position.set(0, Y, 0);
  scene.add(platte);
  // Leiterplatte hinter dem Plättchen (mit Lötflächen an den vier Anschlüssen), Halter und Stiel
  const platine = leiterplatte(bs);
  platine.position.set(0, Y, -0.0045);
  const halter = new Group();
  halter.add(platine);
  for (const [x, y] of [[0, 0.026], [0, -0.026], [-0.041, 0], [0.041, 0]] as const) halter.add(box(0.007, 0.007, 0.002, ms.messing, x, Y + y, -0.0028));
  halter.add(box(0.078, 0.014, 0.008, ms.kunststoffSchwarz, 0, Y - HOEHE / 2 - 0.022, -0.0035));
  const kopf = bs.geometrie("hall-halter-schraube", () => new CylinderGeometry(0.0026, 0.0028, 0.0016, 12).rotateX(Math.PI / 2));
  for (const x of [-0.03, 0.03]) { const m = new Mesh(kopf, ms.chrom); m.position.set(x, Y - HOEHE / 2 - 0.022, 0.0012); halter.add(m); }
  const stielHoehe = Y - HOEHE / 2 - 0.029 - 0.03;
  const stiel = new Mesh(bs.geometrie("hall-stiel", () => new CylinderGeometry(0.0038, 0.0038, stielHoehe, 14)), ms.chrom);
  stiel.position.set(0, 0.03 + stielHoehe / 2, -0.0035);
  const stielFuss = new Mesh(bs.geometrie("hall-stielfuss", () => new CylinderGeometry(0.009, 0.014, 0.009, 24)), ms.guss);
  stielFuss.position.set(0, 0.0345, -0.0035);
  halter.add(stiel, stielFuss);
  // Stromklemmen aus Messing mit Klemmschraube
  const klemmKopf = drehteilZ(bs, "hall-klemmkopf", [[0.0028, 0], [0.0028, 0.0018], [0.0022, 0.0024], [0, 0.0024]], 14);
  for (const s of [-1, 1]) {
    halter.add(box(0.008, HOEHE + 0.004, 0.008, ms.messing, s * (BREITE / 2 + 0.003), Y, 0));
    for (const dy of [-0.011, 0.011]) { const m = new Mesh(klemmKopf, ms.chrom); m.position.set(s * (BREITE / 2 + 0.0034), Y + dy, 0.004); halter.add(m); }
    const h = loethuelse(bs, isolierfarbe(s < 0 ? "rot" : "schwarz"));
    h.position.set(s * (BREITE / 2 + 0.006), Y, 0);
    h.rotation.z = -s * Math.PI / 2;
    halter.add(h);
  }
  scene.add(fasseZusammen(bs, "halter", halter, true));
  const stift = (s: number, farbe: "rot" | "schwarz") => {
    const m = box(0.005, 0.01, 0.006, ms.messing);
    const h = loethuelse(bs, isolierfarbe(farbe));
    h.position.y = s * 0.003;
    if (s < 0) h.rotation.z = Math.PI;
    m.add(h);
    return m;
  };
  const oben = stift(1, "rot"), unten = stift(-1, "schwarz");
  oben.position.set(0, Y + HOEHE / 2 + 0.004, 0);
  unten.position.set(0, Y - HOEHE / 2 - 0.004, 0);
  scene.add(oben, unten);
  // Mit Abgleich sitzen oben zwei Kontakte, dazwischen liegt elektrisch ein Potentiometer
  const oben2 = stift(1, "rot");
  oben2.position.set(0.012, Y + HOEHE / 2 + 0.004, 0);
  scene.add(oben2);

  // ---- Messgeräte auf dem Tisch; ihre Schilder stören in der Nahansicht
  const geraeteNamen: Sprite[] = [];
  const kaesten = new Group();
  scene.add(kaesten);
  const geraet = (name: string, x: number, zz: number, titel: string, buchsen = true, schildY = 0.092, schildVor = 0) => {
    const g = digitalGeraet(bs, name, 0.105, { buchsen });
    g.gruppe.position.set(x, 0, zz);
    g.gruppe.rotation.y = -0.15;
    const t = beschriftung([{ text: titel }], 0.018);
    t.position.set(x, schildY, zz + schildVor);
    kaesten.add(g.gruppe);
    scene.add(t);
    geraeteNamen.push(t);
    schatten(0.11, 0.058, x, zz, -0.15);
    g.gruppe.updateMatrixWorld(true);
    const n = new Vector3(0, 0, 1).applyQuaternion(g.gruppe.quaternion);
    const ende = (p: Vector3) => ({ p: g.gruppe.localToWorld(p.clone()), n });
    return { anzeige: g.anzeige, gruppe: g.gruppe, rot: ende(g.buchsen.rot), schwarz: ende(g.buchsen.schwarz) };
  };
  const gU = geraet("hall-u", 0.15, 0.085, "Spannung", true, 0.08, 0.02);
  const gI = geraet("hall-i", 0.27, 0.0, "Netzgerät I");
  const gIm = geraet("hall-im", -0.19, -0.01, "Netzgerät Spulen");
  const gB = geraet("hall-b", 0.165, -0.095, "Teslameter", false);
  const dU = gU.anzeige, dI = gI.anzeige, dIm = gIm.anzeige, dB = gB.anzeige;
  // Teslameter mit Sonde: Der flache Stab sitzt hinter der Leiterplatte im Feld
  const sondenTeile = new Group();
  sondenTeile.add(hallSonde(bs, new Vector3(0.079, Y + 0.014, -0.009)));
  schatten(0.04, 0.04, 0.079, -0.009);
  const din = sondenStecker(bs);
  din.position.copy(gB.gruppe.localToWorld(new Vector3(-0.021, 0.0128, 0.0271)));
  din.quaternion.copy(gB.gruppe.quaternion);
  sondenTeile.add(din);
  const dinEnde = din.localToWorld(new Vector3(0, 0, 0.0195));
  const sondenKurve = new CatmullRomCurve3([
    new Vector3(0.099, Y + 0.014, -0.009), new Vector3(0.117, Y + 0.008, -0.016), new Vector3(0.122, 0.06, -0.035), new Vector3(0.118, 0.008, -0.04),
    new Vector3(0.132, 0.004, -0.04), dinEnde.clone().add(new Vector3(-0.002, 0, 0.012)), dinEnde,
  ], false, "centripetal");
  sondenTeile.add(new Mesh(new TubeGeometry(sondenKurve, bs.seg(48, 24), 0.0021, 8, false), ms.gummi));
  scene.add(fasseZusammen(bs, "sonde", sondenTeile, true));

  type Ende = { p: Vector3; n: Vector3 };
  type Drei = [number, number, number];
  /** Kabel mit Steckern in zwei Buchsen (p: Mündung, n: Richtung aus der Buchse) */
  const stecke = (ziel: Group, a: Ende, b: Ende, farbe: "rot" | "schwarz", via: Drei[] = []) => {
    const an = (e: Ende, l: number) => e.p.clone().addScaledVector(e.n, l);
    ziel.add(kabel(bs, an(a, 0.019), an(b, 0.019), farbe, { via: [an(a, 0.031), ...via.map((v) => new Vector3(...v)), an(b, 0.031)], glatt: true, boden: 0 }));
  };
  /** Leitung vom Kontakt am Plättchen (ohne Stecker) in eine Buchse */
  const vomKontakt = (ziel: Group, kontakt: Drei, b: Ende, farbe: "rot" | "schwarz", via: Drei[]) => {
    const an = (l: number) => b.p.clone().addScaledVector(b.n, l);
    ziel.add(kabel(bs, new Vector3(...kontakt), an(0.019), farbe, { via: [...via.map((v) => new Vector3(...v)), an(0.031)], glatt: true, boden: 0, stecker: false }));
    const s = stecker(bs, farbe);
    s.position.copy(an(0.019));
    s.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), b.n.clone().negate());
    ziel.add(s);
  };
  const obenY = Y + HOEHE / 2 + 0.0125, untenY = Y - HOEHE / 2 - 0.0125, seite = BREITE / 2 + 0.0135;

  // Kabel: Querkontakte zum Spannungsmesser, Stromkontakte zum Netzgerät (mit Strommesser)
  const direkt = new Group(), messLeitungen = new Group();
  vomKontakt(direkt, [0, obenY, 0], gU.rot, "rot", [[0.006, 0.156, 0.004], [0.03, 0.166, 0.016], [0.062, 0.14, 0.035], [0.09, 0.07, 0.085], [0.103, 0.012, 0.128]]);
  vomKontakt(messLeitungen, [0, untenY, 0], gU.schwarz, "schwarz", [[0.003, 0.085, 0.012], [0.022, 0.066, 0.045], [0.05, 0.045, 0.082], [0.085, 0.008, 0.11], [0.102, 0.003, 0.15], [0.14, 0.003, 0.168]]);
  vomKontakt(messLeitungen, [-seite, Y, 0], gI.rot, "rot", [[-0.052, 0.112, 0.006], [-0.062, 0.07, 0.03], [-0.072, 0.01, 0.085], [-0.05, 0.003, 0.145], [0.07, 0.003, 0.185], [0.2, 0.003, 0.14]]);
  vomKontakt(messLeitungen, [seite, Y, 0], gI.schwarz, "schwarz", [[0.053, 0.112, 0.004], [0.066, 0.065, 0.018], [0.09, 0.008, 0.034], [0.15, 0.003, 0.04], [0.205, 0.003, 0.038], [0.225, 0.003, 0.065]]);
  scene.add(fasseZusammen(bs, "direkt", direkt), fasseZusammen(bs, "mess", messLeitungen));

  // Potentiometer: beide Enden an die oberen Kontakte, der Schleifer (Mitte) an den Spannungsmesser
  const poti = new Group();
  scene.add(poti);
  const potiOrt = new Group();
  potiOrt.position.set(0.055, 0, 0.125);
  const potiTeile = potiKasten(bs);
  potiTeile.position.set(0.055, 0, 0.125);
  const pL = setzeBuchse(bs, poti, "rot", new Vector3(0.044, 0.01, 0.11), new Vector3(0, 0, -1));
  const pR = setzeBuchse(bs, poti, "rot", new Vector3(0.066, 0.01, 0.11), new Vector3(0, 0, -1));
  const pM = setzeBuchse(bs, poti, "rot", new Vector3(0.055, 0.01, 0.14), new Vector3(0, 0, 1));
  const knopf = potiKnopf(bs, bs.geometrie("hall-knopf", () => raendel(0.009, 0.012, 16).translate(0, -0.006, 0)));
  knopf.position.set(0, 0.026, 0);
  potiOrt.add(knopf);
  const potiName = beschriftung([{ text: "Abgleich" }], 0.016);
  potiName.position.set(0, 0.052, 0);
  potiOrt.add(potiName);
  geraeteNamen.push(potiName);
  vomKontakt(poti, [-0.012, obenY, 0], pL, "rot", [[-0.01, 0.158, 0.004], [0.022, 0.164, 0.01], [0.042, 0.11, 0.025], [0.044, 0.035, 0.06]]);
  vomKontakt(poti, [0.012, obenY, 0], pR, "rot", [[0.018, 0.154, 0.002], [0.048, 0.14, 0.008], [0.068, 0.075, 0.035], [0.069, 0.022, 0.07]]);
  stecke(poti, pM, gU.rot, "rot", [[0.068, 0.003, 0.17], [0.1, 0.003, 0.165]]);
  poti.add(potiTeile);
  fasseZusammen(bs, "poti", poti, true);
  poti.add(potiOrt);

  // ---- Spulenkreis: Netzgerät, Polwender, beide Spulen in Reihe
  const wender = new Group();
  wender.position.set(-0.125, 0, 0.11);
  const sockel = wenderSockel(bs);
  const wx = -0.125, wz = 0.11;
  const hintenL = setzeBuchse(bs, sockel, "rot", new Vector3(-0.012, 0.012, -0.019), new Vector3(0, 0, -1));
  const hintenR = setzeBuchse(bs, sockel, "schwarz", new Vector3(0.012, 0.012, -0.019), new Vector3(0, 0, -1));
  const rechtsV = setzeBuchse(bs, sockel, "rot", new Vector3(0.025, 0.012, 0.01), new Vector3(1, 0, 0));
  const rechtsH = setzeBuchse(bs, sockel, "schwarz", new Vector3(0.025, 0.012, -0.01), new Vector3(1, 0, 0));
  for (const e of [hintenL, hintenR, rechtsV, rechtsH]) e.p.add(wender.position);
  wender.add(fasseZusammen(bs, "wender", sockel));
  schatten(0.056, 0.044, wx, wz);
  const hebel = wenderHebel(bs);
  hebel.position.set(0, 0.033, 0);
  wender.add(hebel);
  const wenderName = beschriftung([{ text: "Polwender" }], 0.016);
  wenderName.position.set(-0.05, 0.028, 0.02);
  wender.add(wenderName);
  geraeteNamen.push(wenderName);
  const spulenKreis = new Group(), spulenKreisVorn = new Group();
  scene.add(wender, spulenKreis);
  vorn.add(spulenKreisVorn);
  /** Buchse der Spule in Szenenkoordinaten; oben: die obere der beiden */
  const spulenBuchse = (s: typeof spuleH, oben: boolean): Ende => ({ p: s.buchsenPunkte[oben ? 1 : 0]!.clone().add(s.gruppe.position), n: new Vector3(-1, 0, 0) });
  // Netzgerät zum Polwender (zwei Leitungen), Polwender zu je einer Spule, Verbindung der Spulen
  // Vor den hinteren Buchsen läuft jede Leitung ein Stück gerade aus dem Stecker, sonst verschwindet der Bogen hinter ihm
  stecke(spulenKreis, gIm.rot, hintenL, "rot", [[-0.19, 0.003, 0.074], [-0.162, 0.004, 0.048], [-0.139, 0.01, 0.043]]);
  stecke(spulenKreis, gIm.schwarz, hintenR, "schwarz", [[-0.145, 0.003, 0.046], [-0.114, 0.01, 0.041]]);
  stecke(spulenKreisVorn, rechtsV, spulenBuchse(spuleV, true), "rot", [[-0.064, 0.008, 0.115], [-0.09, 0.03, 0.09]]);
  stecke(spulenKreis, rechtsH, spulenBuchse(spuleH, true), "schwarz", [[-0.072, 0.003, 0.085], [-0.1, 0.004, 0.03], [-0.108, 0.07, -0.025]]);
  stecke(spulenKreisVorn, spulenBuchse(spuleH, false), spulenBuchse(spuleV, false), "schwarz", [[-0.118, 0.085, -0.04], [-0.12, 0.05, 0.005], [-0.09, 0.05, 0.05]]);
  fasseZusammen(bs, "spulenkreis", spulenKreis, true);
  fasseZusammen(bs, "spulenkreis-vorn", spulenKreisVorn);
  fasseZusammen(bs, "geraete", kaesten);
  fasseZusammen(bs, "joch", joch);
  // Die Muttern werfen keinen sichtbaren Schatten: spart den zweiten Durchgang
  joch.children.forEach((o) => { if ((o as Mesh).material === ms.chrom) o.userData.ohneSchatten = true; });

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
    spuleH.gruppe.visible = spuleV.gruppe.visible = spulenKreisVorn.visible = z.quelle === 0;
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

  /** In der Nahansicht stören die vorderen Magnetteile, die Spulenleitungen und die Schilder der Geräte und Pole */
  function sichtbar() {
    const weit = ansicht !== "nah";
    vorn.visible = nameSprite.visible = weit;
    spulenKreis.visible = weit && z.quelle === 0;
    // Vom hinteren Anschlussblock blieben nur Stecker hinter dem Plättchen: Er sähe wie ein weiterer Anschluss aus (erstes Kind ist das Band)
    spuleH.detail.children.forEach((o, i) => { if (i > 0) o.visible = weit; });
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
