// 3D-Szene zum Schall: Schallquelle, Mikrofon und Oszilloskop auf dem Labortisch; für die Laufzeit zwei Mikrofone auf einem Maßband
// mit Startklappe und Kurzzeitmesser (Luft, Wasserrinne oder Aluminiumstange).
import { CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from "three";
import { bausatzVon, kabel } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { materialSatz } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { anzeigeText } from "../kern/geraete";
import { QUELLEN, ZAEHLER, grundfrequenz, kennung, laufzeit, normalisiere, schirm, type AkustikZustand } from "./physik";
import {
  bandrolle, bncStecker, floete, geige, haende, hammer, lautsprecher, mikrofon, oszilloskop, papier, stabHalter, stangenlager, startklappe, stimmgabel, thermometer, wasserrinne,
} from "./teile";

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
  const bs = bausatzVon(B);
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 3.4, tiefe: 0.62, x: 0.3, z: 0.01 }, radius: 0.55, sonne: [-0.4, 1.3, 0.7] });
  /** Schattenbereich an den Versuch anpassen: eng für das Schwingungsbild, breit für die lange Messstrecke */
  const schattenBereich = (r: number) => {
    const s = lab.sonne, k = s.shadow.camera, l = Math.hypot(-0.4, 1.3, 0.7);
    s.position.set((-0.4 / l) * r * 3, (1.3 / l) * r * 3, (0.7 / l) * r * 3);
    k.left = k.bottom = -r * 1.25; k.right = k.top = r * 1.25; k.near = r * 0.5; k.far = r * 6;
    k.updateProjectionMatrix();
    s.shadow.normalBias = r * 0.0022;
  };

  const setze = <T extends Mesh | Group>(o: T, x: number, y: number, zz = 0): T => { o.position.set(x, y, zz); return o; };
  const schild = (text: string, x: number, y: number, zz = 0) => { const s = beschriftung([{ text }], 0.03); s.position.set(x, y, zz); return s; };

  // ------------------------------------------------ Schwingungsbild
  const bild = new Group();
  const mikro = mikrofon(bs, H);
  mikro.position.x = -0.05;
  bild.add(mikro, setze(standschatten(bs, 0.06, 0.06), 0.025, 0.0005), schild("Mikrofon", -0.02, H + 0.07));

  // Oszilloskop mit Schirmbild
  const leinwand = document.createElement("canvas");
  leinwand.width = 512; leinwand.height = 384;
  const g = leinwand.getContext("2d")!;
  const tex = bs.textur("ak:schirm", () => { const t = new CanvasTexture(leinwand); t.colorSpace = SRGBColorSpace; return t; });
  const schirmMesh = new Mesh(bs.geometrie("ak:schirmflaeche", () => new PlaneGeometry(0.17, 0.128)), bs.material("ak:schirmmat", () => new MeshBasicMaterial({ map: tex, toneMapped: false })));
  const oszi = oszilloskop(bs, schirmMesh);
  oszi.gruppe.position.set(0.25, 0, -0.02);
  bild.add(oszi.gruppe, setze(standschatten(bs, 0.27, 0.13), 0.25, 0.0005, -0.02), schild("Oszilloskop", 0.25, 0.232));
  // Messleitung vom Mikrofon zur linken Buchse des Oszilloskops
  const mund = oszi.buchse.clone().add(oszi.gruppe.position);
  const bnc = bncStecker(bs);
  bnc.position.copy(mund);
  bild.add(bnc, kabel(bs, new Vector3(0.062, H, 0), new Vector3(mund.x, mund.y, mund.z + 0.028), "schwarz", {
    via: [new Vector3(0.088, H - 0.012, 0.002), new Vector3(0.102, 0.03, 0.02), new Vector3(0.125, 0.004, 0.075), new Vector3(0.2, 0.004, 0.125), new Vector3(0.29, 0.004, 0.128), new Vector3(mund.x, mund.y - 0.008, mund.z + 0.062)],
    glatt: true, boden: 0, radius: 0.0028, stecker: false,
  }));

  // Schallquellen, jeweils links vom Mikrofon
  const quellen = QUELLEN.map(() => new Group());
  // 0 Stimmgabel auf Resonanzkasten
  quellen[0]!.add(stimmgabel(bs), standschatten(bs, 0.17, 0.075));
  // 1 Lautsprecher mit Tongenerator
  const box = lautsprecher(bs);
  const generator = digitalGeraet(bs, "generator", 0.13);
  generator.gruppe.position.set(-0.11, 0, 0.02);
  quellen[1]!.add(box.gruppe, generator.gruppe);
  for (const [farbe, vorn] of [["rot", 0.145], ["schwarz", 0.112]] as const) {
    const von = generator.buchsen[farbe].clone().add(generator.gruppe.position), nach = box.buchsen[farbe];
    von.z += 0.019;
    const b = nach.clone().setZ(nach.z + 0.019);
    quellen[1]!.add(kabel(bs, von, b, farbe, { via: [new Vector3(von.x, von.y - 0.004, von.z + 0.025), new Vector3(von.x + 0.035, 0.004, vorn), new Vector3(b.x - 0.02, 0.004, vorn - 0.008), new Vector3(b.x, b.y - 0.006, b.z + 0.03)], glatt: true, boden: 0, radius: 0.0022 }));
  }
  // 2 Blockflöte, 3 Geige, 4 Papier, 5 zwei Hände
  quellen[2]!.add(floete(bs, H));
  quellen[3]!.add(geige(bs));
  quellen[4]!.add(papier(bs));
  quellen[5]!.add(haende(bs));
  quellen.forEach((q) => { q.position.x = -0.26; bild.add(q); });
  const quellenSchilder = QUELLEN.map((name, i) => schild(name, -0.26, i === 3 ? 0.34 : 0.26));
  bild.add(...quellenSchilder);
  scene.add(bild);

  // ------------------------------------------------ Laufzeit
  const lauf = new Group();
  const band = massband(bs, 2.0);
  band.position.z = 0.07;
  const rolle = bandrolle(bs);
  rolle.position.set(2.028, 0, 0);
  band.add(rolle);
  lauf.add(band);
  // je Mikrofon zwei Stative: normal und von hinten (Rinne und Stange stehen im Weg)
  const paar = () => { const gr = new Group(), vorn = mikrofon(bs, H), hinten = mikrofon(bs, H, true); gr.add(vorn, hinten); return { gr, vorn, hinten }; };
  const p1 = paar(), p2 = paar(), m1 = p1.gr, m2 = p2.gr;
  const n1 = schild("Mikrofon 1", 0, H + 0.08), n2 = schild("Mikrofon 2", 0, H + 0.08);
  lauf.add(m1, m2, n1, n2);
  // Startklappe: zwei Bretter mit Scharnier
  const klappe = startklappe(bs);
  const klappeName = schild("Klappe", 0, 0.14);
  lauf.add(klappe, klappeName);
  const zaehler = digitalGeraet(bs, "kurzzeit", 0.2);
  zaehler.gruppe.position.set(0, 0, 0.17);
  const zaehlerName = schild("Kurzzeitmesser", 0, 0.15, 0.17);
  lauf.add(zaehler.gruppe, setze(standschatten(bs, 0.21, 0.11), 0, 0.0005, 0.17), zaehlerName, schild("Start", -0.19, 0.035, 0.22), schild("Stopp", 0.19, 0.035, 0.22));
  // Leitungen: Mikrofon 1 an die Start-Buchse (links), Mikrofon 2 an die Stopp-Buchse (rechts); bei neuem Abstand neu verlegt
  const leitungen = new Group();
  lauf.add(leitungen);
  let leitungsStand = "";
  const loeseLeitungen = () => {
    for (const k of leitungen.children) (k.children[0] as Mesh).geometry.dispose();
    leitungen.clear();
  };
  const verlege = (s: number, medium: number) => {
    if (`${s}|${medium}` === leitungsStand) return;
    leitungsStand = `${s}|${medium}`;
    loeseLeitungen();
    for (const [seite, farbe] of [[-1, "rot"], [1, "schwarz"]] as const) {
      const x = (seite * s) / 2;
      const buchse = zaehler.buchsen[farbe].clone().add(zaehler.gruppe.position);
      // Luft: gleich hinunter. Wasser: noch in der Rinne hoch, hinten über den Rand und neben der Auflage vorbei.
      // Aluminium: erst waagerecht hinter die Stange, dann hinunter.
      const hinab = medium === 1
        ? [new Vector3(x + 0.128, H + 0.002, -0.001), new Vector3(x + 0.132, H + 0.058, -0.016), new Vector3(x + 0.132, H + 0.07, -0.062), new Vector3(x + 0.132, 0.05, -0.086),
          new Vector3(x + 0.128, 0.012, -0.088), new Vector3(x + 0.11, 0.004, -0.088), ...(seite > 0 ? [new Vector3(x + 0.06, 0.004, -0.086)] : [])]
        : medium === 2
          ? [new Vector3(x + 0.128, H, -0.002), new Vector3(x + 0.137, H - 0.008, -0.028), new Vector3(x + 0.141, H - 0.05, -0.042), new Vector3(x + 0.143, 0.016, -0.047), new Vector3(x + 0.15, 0.004, -0.052), new Vector3(x + 0.15 - seite * 0.03, 0.004, -0.052)]
          : [new Vector3(x + 0.128, H, -0.001), new Vector3(x + 0.142, H - 0.03, -0.012), new Vector3(x + 0.145, 0.02, -0.03), new Vector3(x + 0.14, 0.004, -0.048)];
      leitungen.add(kabel(bs, new Vector3(x + 0.112, H, 0), new Vector3(buchse.x, buchse.y, buchse.z + 0.019), farbe, {
        via: [...hinab, new Vector3((x + (medium === 1 && seite > 0 ? 0.06 : 0.14) + seite * 0.17) / 2, 0.004, -0.052), new Vector3(seite * 0.17, 0.004, -0.04), new Vector3(seite * 0.168, 0.004, 0.14), new Vector3(seite * 0.15, 0.004, 0.265), new Vector3(seite * 0.085, 0.004, 0.296), new Vector3(buchse.x, buchse.y - 0.006, buchse.z + 0.048)],
        glatt: true, boden: 0, radius: 0.003,
      }));
    }
  };
  // Anreger für Wasser und Aluminium: Hammer, im Wasser auf einen eingetauchten Metallstab, sonst auf das Ende der Stange
  const stab = stabHalter(bs);
  const schlag = hammer(bs);
  const stabName = schild("Hammer und Stab", 0, 0.3);
  lauf.add(stab, schlag, stabName);
  // Wasserrinne und Aluminiumstange reichen von der Klappe bis hinter das zweite Mikrofon (Länge 1, wird gestreckt)
  const rinne = wasserrinne(bs);
  const stange = new Group();
  const rund = new Mesh(bs.geometrie("ak:stange", () => new CylinderGeometry(0.014, 0.014, 1, 24).rotateZ(Math.PI / 2)), materialSatz(bs).alu);
  rund.position.y = H - 0.028;
  const lager = [stangenlager(bs, H - 0.028, 0.014), stangenlager(bs, H - 0.028, 0.014)];
  stange.add(rund, ...lager);
  lauf.add(rinne.gruppe, stange);
  const stoffName = schild("Wasser", 0, H + 0.14);
  const stangenName = schild("Aluminium", 0, H + 0.1);
  const { gruppe: thermo, saeule } = thermometer(bs);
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
    schattenBereich(z.versuch === 1 ? Math.max(0.6, z.s / 2 + 0.4) : 0.55);
    if (z.versuch === 0) {
      quellen.forEach((q, i) => { q.visible = i === z.quelle; quellenSchilder[i]!.visible = i === z.quelle; });
      const f = grundfrequenz(z);
      if (z.quelle === 1) generator.anzeige.zeige(String(f), "Hz");
      maleSchirm();
      return;
    }
    const x1 = -z.s / 2, x2 = z.s / 2;
    m1.position.x = x1; m2.position.x = x2;
    band.position.x = x1;
    klappe.position.x = x1 - 0.17;
    klappeName.position.x = x1 - 0.17;
    klappe.visible = klappeName.visible = z.medium === 0;
    verlege(z.s, z.medium);
    for (const p of [p1, p2]) { p.vorn.visible = z.medium === 0; p.hinten.visible = z.medium !== 0; }
    stab.visible = z.medium === 1;
    schlag.visible = stabName.visible = z.medium !== 0;
    const anschlag = x1 - (z.medium === 1 ? 0.045 : 0.085);
    stab.position.x = anschlag;
    // Schlagmoment: im Wasser von oben auf den Stab, sonst waagerecht gegen die Stirnfläche der Stange
    if (z.medium === 2) { schlag.position.set(-(z.s / 2 + 0.0925), H - 0.028, 0); schlag.rotation.set(0, Math.PI, -Math.PI / 2); }
    else { schlag.position.set(anschlag, 0.248, 0); schlag.rotation.set(0, 0, 0); }
    stabName.position.set(anschlag - 0.06, 0.34, 0);
    // Rinne und Stange: die Schilder rücken von den Stativen und vom Aufbau weg
    const beiseite = z.medium === 0 ? 0 : 0.055;
    n1.position.x = x1 - beiseite; n2.position.x = x2 - beiseite;
    zaehlerName.position.set(0, z.medium === 0 ? 0.15 : 0.122, z.medium === 0 ? 0.17 : 0.205);
    // bei kleinem Abstand steht das Stativ von Mikrofon 1 hinter dem Stoffnamen: dann darüber
    stoffName.position.y = z.s < 0.35 ? H + 0.175 : H + 0.14;
    stangenName.position.y = z.s < 0.35 ? H + 0.175 : H + 0.1;
    const laenge = z.s + 0.14;
    rinne.gruppe.visible = stoffName.visible = z.medium === 1;
    stange.visible = stangenName.visible = z.medium === 2;
    // rechts länger, damit Mikrofon 2 samt Griff in der Rinne liegt
    rinne.setEnden(-laenge / 2, z.s / 2 + 0.14);
    rund.scale.x = laenge;
    lager[0]!.position.x = -(z.s / 2 + 0.035);
    lager[1]!.position.x = z.s / 2 + 0.035;
    thermo.visible = thermoName.visible = z.medium === 0;
    thermo.position.set(Math.max(0.3, x2 + 0.24), 0, 0.14);
    thermoName.position.x = thermo.position.x - 0.1;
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
