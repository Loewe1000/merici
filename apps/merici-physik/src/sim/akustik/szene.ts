// 3D-Szene zum Schall: Schallquelle, Mikrofon und Oszilloskop auf dem Labortisch; für die Laufzeit zwei Mikrofone auf einem Maßband
// mit Startklappe und Kurzzeitmesser (Luft, Wasserrinne oder Aluminiumstange).
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband, sonde } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { anzeigeText } from "../kern/geraete";
import { QUELLEN, ZAEHLER, grundfrequenz, kennung, laufzeit, normalisiere, schirm, type AkustikZustand } from "./physik";

const POSEN_SCHIRM: Record<string, Pose> = {
  aufbau: { az: 4, el: 18, dist: 1.25, ziel: [0.02, 0.1, 0], schmal: 1.25 },
  nah: { az: 0, el: 8, dist: 0.6, ziel: [0.22, 0.13, 0], schmal: 1.1 },
};
const posenLauf = (s: number): Record<string, Pose> => ({
  aufbau: { az: 0, el: 22, dist: Math.max(1.35, s * 1.2 + 0.7), ziel: [-0.04, 0.08, 0], schmal: 1.5 },
  nah: { az: 0, el: 12, dist: 0.62, ziel: [0, 0.07, 0.17], schmal: 1.1 },
});
/** Höhe der Mikrofonkapsel */
const H = 0.12;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: AkustikZustand = normalisiere(opts.zustand);
  const B = baueBuehne(host, { label: opts.label, poses: POSEN_SCHIRM, start: opts.ansicht, zoom: [0.3, 3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.3 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.6, 1.2, 0.9);
  scene.add(sonne);

  const holz = bs.material("ak:holz", () => new MeshStandardMaterial({ color: 0xb98a52, roughness: 0.65 }));
  const quader = (b: number, h: number, t: number, mat = holz) => new Mesh(bs.geometrie(`ak:q:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(0.003, h / 4))), mat);
  const walze = (r: number, l: number, mat = ms.alu) => new Mesh(bs.geometrie(`ak:w:${r}:${l}`, () => new CylinderGeometry(r, r, l, 20)), mat);
  const setze = <T extends Mesh | Group>(o: T, x: number, y: number, zz = 0): T => { o.position.set(x, y, zz); return o; };
  const schild = (text: string, x: number, y: number, zz = 0) => { const s = beschriftung([{ text }], 0.03); s.position.set(x, y, zz); return s; };

  // ------------------------------------------------ Schwingungsbild
  const bild = new Group();
  const platte = grundplatte(bs, 0.9, 0.36);
  platte.gruppe.position.y = -platte.oberseite;
  const schatten = kontaktschatten(bs, 0.9, 0.36, 0.8);
  schatten.position.y = -platte.oberseite + 0.0005;
  bild.add(platte.gruppe, schatten);

  const mikro = sonde(bs, "mikrofon", H);
  mikro.position.x = -0.05;
  bild.add(mikro, schild("Mikrofon", -0.02, H + 0.07));

  // Oszilloskop: Gehäuse mit Schirmbild und Drehknöpfen
  const oszi = new Group();
  const gehaeuse = quader(0.26, 0.17, 0.12, ms.blech(0x3b4252));
  gehaeuse.position.y = 0.085;
  const leinwand = document.createElement("canvas");
  leinwand.width = 512; leinwand.height = 384;
  const g = leinwand.getContext("2d")!;
  const tex = bs.textur("ak:schirm", () => { const t = new CanvasTexture(leinwand); t.colorSpace = SRGBColorSpace; return t; });
  const schirmMesh = setze(new Mesh(bs.geometrie("ak:schirmflaeche", () => new PlaneGeometry(0.17, 0.128)), bs.material("ak:schirmmat", () => new MeshBasicMaterial({ map: tex }))), -0.033, 0.09, 0.0612);
  oszi.add(gehaeuse, schirmMesh);
  for (const y of [0.13, 0.09, 0.05]) {
    const knopf = walze(0.012, 0.012, ms.kunststoffSchwarz);
    knopf.rotation.x = Math.PI / 2;
    oszi.add(setze(knopf, 0.092, y, 0.064));
  }
  oszi.position.set(0.25, 0, -0.02);
  bild.add(oszi, schild("Oszilloskop", 0.25, 0.215));
  bild.add(kabel(bs, new Vector3(0.07, 0.01, 0.01), new Vector3(0.13, 0.04, 0.045), "schwarz"));

  // Schallquellen, jeweils links vom Mikrofon
  const quellen = QUELLEN.map(() => new Group());
  // 0 Stimmgabel auf Resonanzkasten
  const zinke = (dx: number) => setze(quader(0.009, 0.13, 0.012, ms.alu), dx, 0.155);
  quellen[0]!.add(setze(quader(0.16, 0.055, 0.07), 0, 0.028), setze(walze(0.006, 0.04), 0, 0.072), setze(quader(0.035, 0.012, 0.012, ms.alu), 0, 0.093), zinke(-0.013), zinke(0.013));
  // 1 Lautsprecher mit Tongenerator
  const box = setze(quader(0.09, 0.13, 0.08, ms.kunststoffSchwarz), 0.04, 0.065, 0);
  const membran = walze(0.034, 0.008, ms.kunststoffGrau);
  membran.rotation.z = Math.PI / 2;
  const kalotte = new Mesh(bs.geometrie("ak:kalotte", () => new SphereGeometry(0.013, 16, 10)), ms.alu);
  const generator = digitalGeraet(bs, "generator", 0.13);
  generator.gruppe.position.set(-0.11, 0, 0.02);
  quellen[1]!.add(box, setze(membran, 0.087, 0.075), setze(kalotte, 0.091, 0.075), generator.gruppe);
  for (const [farbe, dz] of [["rot", 0.012], ["schwarz", -0.012]] as const) quellen[1]!.add(kabel(bs, new Vector3(-0.045, 0.03, 0.02 + dz), new Vector3(-0.005, 0.03, dz), farbe));
  // 2 Blockflöte
  const floete = new Group();
  const rohr = walze(0.013, 0.24, bs.material("ak:floete", () => new MeshStandardMaterial({ color: 0x8a4b22, roughness: 0.45 })));
  rohr.rotation.z = Math.PI / 2;
  floete.add(rohr);
  for (let i = 0; i < 6; i++) floete.add(setze(walze(0.004, 0.002, ms.kunststoffSchwarz), -0.07 + i * 0.027, 0.0128));
  floete.position.set(-0.02, H, 0);
  floete.rotation.x = 0.5;
  quellen[2]!.add(floete, setze(walze(0.004, H), -0.07, H / 2), setze(walze(0.03, 0.008, ms.kunststoffSchwarz), -0.07, 0.004));
  // 3 Geige
  const lack = bs.material("ak:geige", () => new MeshStandardMaterial({ color: 0x9a3f16, roughness: 0.35 }));
  const bauch = (r: number, y: number) => { const m = walze(r, 0.03, lack); m.rotation.x = Math.PI / 2; return setze(m, 0, y); };
  quellen[3]!.add(bauch(0.058, 0.064), bauch(0.045, 0.155), setze(quader(0.055, 0.04, 0.029, lack), 0, 0.11), setze(quader(0.02, 0.17, 0.012, ms.kunststoffSchwarz), 0, 0.2, 0.022), setze(walze(0.012, 0.025, lack), 0, 0.29, 0.015));
  for (let i = 0; i < 4; i++) quellen[3]!.add(setze(walze(0.0006, 0.25), -0.006 + 0.004 * i, 0.16, 0.031));
  // 4 Papier
  const papier = new Mesh(bs.geometrie("ak:papier", () => new IcosahedronGeometry(0.05, 1)), bs.material("ak:papiermat", () => new MeshStandardMaterial({ color: 0xf1efe6, roughness: 0.95, flatShading: true })));
  quellen[4]!.add(setze(papier, 0, 0.05));
  // 5 zwei Hände als flache Klötze
  const haut = bs.material("ak:haut", () => new MeshStandardMaterial({ color: 0xd9a47f, roughness: 0.8 }));
  for (const s of [-1, 1]) {
    const hand = new Group();
    hand.add(setze(quader(0.022, 0.1, 0.07, haut), 0, 0.05), setze(quader(0.02, 0.05, 0.02, haut), 0, 0.025, 0.045));
    hand.position.set(s * 0.02, 0.06, 0);
    hand.rotation.z = s * 0.25;
    quellen[5]!.add(hand);
  }
  quellen.forEach((q) => { q.position.x = -0.26; bild.add(q); });
  const quellenSchilder = QUELLEN.map((name, i) => schild(name, -0.26, i === 3 ? 0.34 : 0.26));
  bild.add(...quellenSchilder);
  scene.add(bild);

  // ------------------------------------------------ Laufzeit
  const lauf = new Group();
  const tisch = grundplatte(bs, 2.7, 0.44);
  tisch.gruppe.position.y = -tisch.oberseite;
  lauf.add(tisch.gruppe);
  const band = massband(bs, 2.0);
  band.position.z = 0.07;
  lauf.add(band);
  const m1 = sonde(bs, "mikrofon", H), m2 = sonde(bs, "mikrofon", H);
  const n1 = schild("Mikrofon 1", 0, H + 0.08), n2 = schild("Mikrofon 2", 0, H + 0.08);
  lauf.add(m1, m2, n1, n2);
  // Startklappe: zwei Bretter mit Scharnier
  const klappe = new Group();
  const deckel = quader(0.16, 0.014, 0.06);
  deckel.position.set(-0.012, 0.045, 0);
  deckel.rotation.z = -0.42;
  klappe.add(setze(quader(0.17, 0.016, 0.06), 0, 0.008), deckel, setze(walze(0.006, 0.062), 0.076, 0.015));
  klappe.children[2]!.rotation.x = Math.PI / 2;
  const klappeName = schild("Klappe", 0, 0.14);
  lauf.add(klappe, klappeName);
  const zaehler = digitalGeraet(bs, "kurzzeit", 0.2);
  zaehler.gruppe.position.set(0, 0, 0.17);
  lauf.add(zaehler.gruppe, schild("Kurzzeitmesser", 0, 0.15, 0.17), schild("Start", -0.19, 0.035, 0.22), schild("Stopp", 0.19, 0.035, 0.22));
  // Leitungen: Mikrofon 1 an die Start-Buchse (links), Mikrofon 2 an die Stopp-Buchse (rechts); bei neuem Abstand neu verlegt
  const leitungen = new Group();
  lauf.add(leitungen);
  let leitungsAbstand = -1;
  const loeseLeitungen = () => {
    for (const k of leitungen.children) (k.children[0] as Mesh).geometry.dispose();
    leitungen.clear();
  };
  const verlege = (s: number) => {
    if (s === leitungsAbstand) return;
    leitungsAbstand = s;
    loeseLeitungen();
    for (const [seite, farbe] of [[-1, "rot"], [1, "schwarz"]] as const) {
      const x = (seite * s) / 2 + 0.1;
      leitungen.add(kabel(bs, new Vector3(x, H, 0), new Vector3(seite * 0.1, 0.035, 0.17), farbe, { via: [new Vector3(x + 0.015, 0.012, 0.05), new Vector3(seite * 0.16, 0.012, 0.15)], durchhang: 0, radius: 0.003 }));
    }
  };
  // Anreger für Wasser und Aluminium: Hammer, im Wasser auf einen eingetauchten Metallstab, sonst auf das Ende der Stange
  const stab = setze(walze(0.007, 0.17), 0, 0.14);
  const hammer = new Group();
  const stiel = walze(0.005, 0.09, holz);
  stiel.rotation.z = Math.PI / 2 - 0.5;
  hammer.add(setze(stiel, -0.045, 0.02), setze(quader(0.028, 0.045, 0.028, ms.kunststoffSchwarz), 0, 0));
  const stabName = schild("Hammer und Stab", 0, 0.3);
  lauf.add(stab, hammer, stabName);
  // Wasserrinne und Aluminiumstange reichen von der Klappe bis hinter das zweite Mikrofon (Länge 1, wird gestreckt)
  const rinne = new Group();
  const wasser = new Mesh(bs.geometrie("ak:wasser", () => new BoxGeometry(1, 0.08, 0.09)), bs.material("ak:wassermat", () => new MeshStandardMaterial({ color: 0x3b82d6, transparent: true, opacity: 0.35, depthWrite: false })));
  wasser.position.y = 0.09;
  const glas = new Mesh(bs.geometrie("ak:glas", () => new BoxGeometry(1.01, 0.13, 0.1)), bs.material("ak:glasmat", () => new MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.14, depthWrite: false })));
  glas.position.y = 0.11;
  rinne.add(wasser, glas);
  const stange = new Mesh(bs.geometrie("ak:stange", () => new CylinderGeometry(0.014, 0.014, 1, 20).rotateZ(Math.PI / 2)), ms.alu);
  stange.position.set(0, H - 0.028, 0);
  lauf.add(rinne, stange);
  const stoffName = schild("Wasser", 0, H + 0.14);
  const stangenName = schild("Aluminium", 0, H + 0.1);
  const thermo = new Group();
  const saeule = new Mesh(bs.geometrie("ak:saeule", () => new CylinderGeometry(0.004, 0.004, 1, 10).translate(0, 0.5, 0)), bs.material("ak:rot", () => new MeshStandardMaterial({ color: 0xd62d20 })));
  saeule.position.y = 0.035;
  const kugel = new Mesh(bs.geometrie("ak:kugel", () => new SphereGeometry(0.01, 14, 10)), saeule.material);
  const ring = new Mesh(bs.geometrie("ak:ring", () => new TorusGeometry(0.008, 0.0015, 8, 20)), ms.alu);
  thermo.add(setze(quader(0.035, 0.19, 0.008, ms.kunststoffGrau), 0, 0.1, -0.008), saeule, setze(kugel, 0, 0.03), setze(ring, 0, 0.2));
  const thermoName = schild("Thermometer", 0, 0.26, 0.14);
  lauf.add(stoffName, stangenName, thermo, thermoName);
  scene.add(lauf);

  const maleSchirm = () => {
    g.fillStyle = "#0a1410"; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "rgba(127,214,164,.3)"; g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * 51.2, 0); g.lineTo(i * 51.2, 384); g.stroke(); }
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 48); g.lineTo(512, i * 48); g.stroke(); }
    g.strokeStyle = "#6dff9e"; g.lineWidth = 4; g.beginPath();
    schirm(z).forEach(([x, y], i) => (i ? g.lineTo(x * 51.2, 192 - y * 48) : g.moveTo(x * 51.2, 192 - y * 48)));
    g.stroke();
    tex.needsUpdate = true;
  };

  let poseSchluessel = "start";
  const stelle = () => {
    bild.visible = z.versuch === 0;
    lauf.visible = z.versuch === 1;
    const schluessel = z.versuch === 1 ? `l${z.s}` : "bild";
    if (schluessel !== poseSchluessel && !(poseSchluessel === "start" && z.versuch === 0)) B.setzePosen(z.versuch === 1 ? posenLauf(z.s) : POSEN_SCHIRM, "aufbau");
    poseSchluessel = schluessel;
    if (z.versuch === 0) {
      quellen.forEach((q, i) => { q.visible = i === z.quelle; quellenSchilder[i]!.visible = i === z.quelle; });
      const f = grundfrequenz(z);
      if (z.quelle === 1) generator.anzeige.zeige(String(f), "Hz");
      maleSchirm();
      return;
    }
    const x1 = -z.s / 2, x2 = z.s / 2;
    m1.position.x = x1; m2.position.x = x2;
    n1.position.x = x1; n2.position.x = x2;
    band.position.x = x1;
    klappe.position.x = x1 - 0.17;
    klappeName.position.x = x1 - 0.17;
    klappe.visible = klappeName.visible = z.medium === 0;
    verlege(z.s);
    stab.visible = z.medium === 1;
    hammer.visible = stabName.visible = z.medium !== 0;
    const anschlag = x1 - (z.medium === 1 ? 0.045 : 0.085);
    stab.position.x = anschlag;
    hammer.position.set(z.medium === 1 ? anschlag : anschlag + 0.005, z.medium === 1 ? 0.26 : H + 0.01, 0);
    stabName.position.x = anschlag - 0.06;
    const laenge = z.s + 0.14;
    rinne.visible = stoffName.visible = z.medium === 1;
    stange.visible = stangenName.visible = z.medium === 2;
    rinne.scale.x = stange.scale.x = laenge;
    thermo.visible = thermoName.visible = z.medium === 0;
    thermo.position.set(Math.max(0.3, x2 + 0.24), 0, 0.14);
    thermoName.position.x = thermo.position.x;
    saeule.scale.y = 0.03 + (z.temp / 40) * 0.12;
    zaehler.anzeige.zeige(z.gemessen === kennung(z) ? anzeigeText(laufzeit(z), ZAEHLER.aufloesung, 1000) : "– – –", "ms");
  };
  stelle();

  return {
    setZustand(neu) { z = normalisiere(neu); stelle(); },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht: (id) => B.setAnsicht(id),
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => { loeseLeitungen(); B.dispose(); },
  };
};
