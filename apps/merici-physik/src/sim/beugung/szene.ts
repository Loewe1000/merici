// 3D-Szene der Elektronenbeugungsröhre (three.js): Kugelröhre mit langem Hals, kleine Kanone, Graphitfolie in ihrer Fassung, Leuchtschirm, Sockel,
// Röhrenhalter auf Grundschiene, Hochspannungsnetzgerät, Magnet mit Griff, Messschieber am Schirm (Gerätebau in teile.ts). Der Realismus betrifft nur die Darstellung.
// Das Schirmbild ist eine Textur aus dem Physik-Kern (physik.ts: zwei unscharfe Ringe, Mittelpunkt, Verschiebung durch den Magneten).
// Schema: Elektronenstrahl, Kegel von der Folie zu den Ringen, Beschriftung L und D.
// Koordinaten in m: Folie im Ursprung, Röhrenachse +x (zum Schirm bei x = L), Blick von vorn auf den Schirm von +x aus (rechts im Bild ist −z).
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace, Sprite, SpriteMaterial,
} from "three";
import type { SimZustand } from "../kern/typen";
import { bausatzVon, fasenQuader, rundQuader, verbinde } from "../ui/bausatz";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { glasMaterial, glasStil, glasteil, halsProfil, quetschfuss } from "../ui/glas";
import { kanone as baueKanone } from "../ui/kanone";
import { labor, standschatten } from "../ui/labor";
import { koernung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, bahnVersatz, ebenen, normalisiere, ringDurchmesser, schieberAmRing, schirmHelligkeit, verschiebung, type BeugungZustand } from "./physik";
import { folienBild, folienFassung, innenteile, magnetGriff, magnetTeile, netzKabel, netzgeraet, roehrenhalter, sockel } from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 58, el: 16, dist: 0.5, ziel: [0.0, 0, 0], schmal: 1.08, schmalQuer: 1 },
  messblick: { az: 90, el: 0, dist: 0.25, ziel: [K.L, 0, 0] },
  schema: { az: 35, el: 24, dist: 0.58, ziel: [-0.01, 0, 0] },
};
const FARBEN = { real: { bg: 0x04060a }, schema: { bg: 0xf1f4f8 } };
const TEX = 320;
const SEG = 48;

// Maße der Röhre in m (Achse = x): langer Hals mit Radius 1,6 cm vom Sockel bis x = 4 cm (Kanone und Folie sitzen im Hals), davor die Kugel mit Radius 6,2 cm.
// Der Leuchtschirm bleibt eben (Ringe und Messschieber werden darauf abgelesen): Er liegt als Sehne in der Kugel, die Kugelwand schließt 1,5 mm außerhalb
// seines Randes an. Der Kegel der Ringe (Radius höchstens 1,4 cm bei x = 4,9 cm) passt noch durch den Hals.
const HALS_R = 0.016, HALS_UNTEN = -0.178, FUSS_X = -0.15;
const KUGEL = { c: 0.1036, R: 0.062 };
const KANONE_X = -0.115; // Strahlaustritt (Anodenloch), der Strahl im Schema beginnt hier
const BODEN_Y = -0.14;
const STAENDER_X = -0.07;
/** Profil der Röhre als (Radius, Höhe entlang der Achse), von hinten (Sockelende des Halses) bis zur Kuppe der Kugel */
function roehrenProfil(): [number, number][] {
  const hals = halsProfil({ halsRadius: HALS_R, oben: 0.034, unten: HALS_UNTEN });
  // Übergang vom Hals in die Kugel (gerundet), dann der Kugelbogen bis zur Kuppe. Der Radius wächst durchgehend (kein Rücksprung, keine Lücke):
  // der Bogen beginnt genau dort, wo der Übergang endet (Radius 1,95 cm).
  const uebergang: [number, number][] = [[0.0166, 0.0385], [0.0181, 0.0421]];
  const t0 = Math.asin(0.0195 / KUGEL.R), n = 18;
  const kugel: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((Math.PI - t0) * i) / n;
    kugel.push([i === n ? 0 : KUGEL.R * Math.sin(t), KUGEL.c - KUGEL.R * Math.cos(t)]);
  }
  return [...hals, ...uebergang, ...kugel];
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.14, 1.3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: BeugungZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  B.hintergrund(FARBEN[modus].bg);

  // ---- Labor: gedimmtes Licht, Holztisch, gemalter Raum (im Schema verschwindet alles davon)
  const bs = bausatzVon(B);
  const lab = labor(B, {
    licht: "gedimmt", helligkeit: 1.2, tisch: { art: "holz", breite: 0.82, tiefe: 0.56, y: BODEN_Y, x: -0.05 },
    radius: 0.27, mitte: [-0.04, -0.07, 0.02], sonne: [0.15, 1.15, 0.75],
  });

  // ---- Röhre: Glaskörper mit Fresnel-Rand (ein Drehkörper um die x-Achse, lokales y = Röhrenachse)
  const geraet = new Group();
  scene.add(geraet);
  // Träger (Sockel, Quetschfuß, Stativ): nur in der Realansicht
  const traeger = new Group();
  geraet.add(traeger);
  const achse = new Group();
  achse.rotation.z = -Math.PI / 2;
  geraet.add(achse);
  const achseT = new Group();
  achseT.rotation.z = -Math.PI / 2;
  traeger.add(achseT);
  const glasMat = glasMaterial(bs);
  achse.add(glasteil(bs, roehrenProfil(), { schluessel: "beugung-roehre", segmente: bs.seg(56, 36) }));
  achseT.add(quetschfuss(bs, { halsRadius: HALS_R, unten: FUSS_X, seiten: 0.0125 }));
  traeger.add(sockel(bs));

  // ---- Hochspannungsnetzgerät mit Anzeige für U_A auf dem Tisch, zum Betrachter der Ansicht „Aufbau“ gedreht; drei Leitungen zur Röhrenfassung
  const NETZ = { x: -0.15, z: 0.105, dreh: 0.9, boden: BODEN_Y, b: 0.1, h: 0.072, t: 0.052 };
  const anzeigeCv = Object.assign(document.createElement("canvas"), { width: 256, height: 96 });
  const anzeigeTex = new CanvasTexture(anzeigeCv);
  anzeigeTex.colorSpace = SRGBColorSpace;
  const anzeige = new Mesh(new PlaneGeometry(0.08, 0.03), new MeshBasicMaterial({ map: anzeigeTex }));
  traeger.add(netzgeraet(bs, NETZ, anzeige), netzKabel(bs, NETZ));
  const anzeigeZeichnen = () => {
    const g = anzeigeCv.getContext("2d")!;
    g.fillStyle = "#06140c";
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#6ee7a0";
    g.font = "bold 56px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(`${(z.U / 1000).toFixed(1).replace(".", ",")} kV`, 128, 50);
    anzeigeTex.needsUpdate = true;
  };

  // ---- Kanone: klein (Maßstab 0,6), ohne Wehnelt-Becher, Anode am Strahlaustritt; die Mitteldurchführung des Quetschfußes trägt sie von hinten
  const kn = baueKanone(bs, { massstab: 0.6, wehnelt: false, stiel: 0 });
  kn.gruppe.position.set(KANONE_X, 0, 0);
  geraet.add(kn.gruppe);
  kn.heizen(true);
  const stahl = bs.material("stahl", () => new MeshStandardMaterial({ color: 0xe2e6ec, metalness: 0.85, roughness: 0.3 }));
  // Halter der Folie: Draht vom Haltering unten nach hinten zur seitlichen Durchführung des Quetschfußes, ein Steg trägt das Kugelgelenk der Kanone
  const drahtGeo = bs.geometrie("beugung-draht", () => verbinde([
    new CylinderGeometry(0.0007, 0.0007, -FUSS_X + 0.0005, 6, 1).rotateZ(Math.PI / 2).translate((FUSS_X + 0.0015) / 2, -0.0125, 0),
    new CylinderGeometry(0.0007, 0.0007, 0.0042, 6, 1).translate(KANONE_X, -0.0125 + 0.0021, 0),
  ]));
  geraet.add(new Mesh(drahtGeo, stahl));

  // Folie in ihrer Fassung (Ring aus Stahl)
  geraet.add(new Mesh(folienFassung(bs), stahl));
  const folienTex = folienBild();
  const folie = new Mesh(new CircleGeometry(0.012, 32), bs.material("beugung-folie", () => new MeshBasicMaterial({ color: 0x7e8794, map: folienTex, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })));
  folie.rotation.y = Math.PI / 2;
  geraet.add(folie);

  // ---- nur Realansicht: Innenteile der Röhre und Röhrenhalter (Grundschiene, Fassung für den Sockel, Klemme am Hals, Auflage unter dem Kolben)
  traeger.add(innenteile(bs, KANONE_X, FUSS_X + 0.019));
  // Die Pole des Magneten bleiben frei: Die Auflage beginnt erst bei x = 0,09 m
  traeger.add(roehrenhalter(bs, { boden: BODEN_Y, halsR: HALS_R, klemmeX: STAENDER_X, auflageX: 0.112, ringY: -0.0621, neigung: 0.136 }));
  traeger.add(standschatten(bs, 0.39, 0.075, BODEN_Y).translateX(-0.052));

  // ---- Schirm mit Bild
  const cv = Object.assign(document.createElement("canvas"), { width: TEX, height: TEX });
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  const schirmMat = new MeshBasicMaterial({ map: tex, transparent: false });
  const schirm = new Mesh(new CircleGeometry(K.schirmR, 64), schirmMat);
  // Kreisscheibe: Normale +x (zum Betrachter), u-Achse nach rechts = −z
  schirm.rotation.y = Math.PI / 2;
  schirm.position.x = K.L;
  geraet.add(schirm);
  // Leuchtschicht: ein dunkelgrüner Rand um den Schirm (Phosphorrand), der Glaskolben schließt außen an
  const rand = new Mesh(bs.geometrie("beugung-schirmrand", () => new RingGeometry(K.schirmR, K.schirmR + 0.0027, 64)), bs.material("beugung-schirmrand", () => new MeshBasicMaterial({ color: 0x14231b, side: DoubleSide })));
  rand.rotation.y = Math.PI / 2;
  rand.position.x = K.L;
  geraet.add(rand);
  // Rückseite des Schirms (nur Realansicht): sonst sähe man von hinten durch ihn hindurch und die Messbacken schwebten im Glas
  const rueck = new Mesh(bs.geometrie("beugung-schirmrueck", () => new CircleGeometry(K.schirmR, 64)), bs.material("beugung-schirmrueck", () => new MeshBasicMaterial({ color: 0x1d2b24 })));
  rueck.rotation.y = -Math.PI / 2;
  rueck.position.x = K.L - 0.0002;
  traeger.add(rueck);

  /** Maßstab auf dem Schirm (Level mit dem Magneten): feste Mitte bei 0, Striche alle 5 mm, damit sich die Verschiebung ablesen lässt */
  const massstab = (g: CanvasRenderingContext2D) => {
    const px = (m: number) => ((m + K.schirmR) / (2 * K.schirmR)) * TEX;
    const y = px(0.031);
    g.strokeStyle = g.fillStyle = "#ffffff";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(px(-0.031), y);
    g.lineTo(px(0.031), y);
    for (let mm = -30; mm <= 30; mm += 5) {
      const lang = mm % 15 === 0 ? 9 : 5;
      g.moveTo(px(mm / 1000), y - lang);
      g.lineTo(px(mm / 1000), y + lang);
    }
    g.stroke();
    g.font = "bold 14px sans-serif";
    g.textAlign = "center";
    for (const mm of [-30, -15, 0, 15, 30]) g.fillText(String(Math.abs(mm)), px(mm / 1000), y + 24);
    g.fillText("mm", px(0.038), y + 24);
    // Mittenmarke
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(px(0), y);
    g.lineTo(px(0), px(-0.012));
    g.stroke();
    g.setLineDash([]);
  };

  const bildZeichnen = () => {
    const g = cv.getContext("2d")!;
    const img = g.createImageData(TEX, TEX);
    const halb = K.schirmR;
    for (let py = 0; py < TEX; py++) {
      for (let px = 0; px < TEX; px++) {
        const x = ((px + 0.5) / TEX) * 2 * halb - halb;
        const y = halb - ((py + 0.5) / TEX) * 2 * halb;
        const o = (py * TEX + px) * 4;
        if (x * x + y * y > halb * halb) { img.data[o] = 4; img.data[o + 1] = 6; img.data[o + 2] = 10; img.data[o + 3] = 255; continue; }
        const h = Math.sqrt(schirmHelligkeit(z, x, y));
        // Leuchtschirm: grünes Leuchten auf dunklem Grund
        img.data[o] = Math.round((0.03 + 0.5 * h * h) * 255);
        img.data[o + 1] = Math.round((0.07 + 0.95 * h) * 255);
        img.data[o + 2] = Math.round((0.05 + 0.45 * h * h) * 255);
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    if (z.magnetDa) massstab(g);
    tex.needsUpdate = true;
  };

  // ---- Magnet: zwei Polklötze über und unter der Röhre mit Joch an der Rückseite, Feld senkrecht zur Achse. Pole lackiert (N rot, S blau wie in der Induktion), Joch Stahl
  const magnet = new Group();
  // Materialien durchsichtig schaltbar (Schema): so bleiben Schirm, Strahl und Schilder hinter dem Magneten sichtbar
  const polMat = (name: string, farbe: number) => bs.material(name, () => new MeshStandardMaterial({ color: farbe, metalness: 0.25, roughness: 0.38, transparent: true, opacity: 1, depthWrite: false }));
  const nordMat = polMat("beugung-nord", 0xc8382c), suedMat = polMat("beugung-sued", 0x2563eb);
  // Joch aus mattem, gekörntem Stahlguss
  const jochMat = bs.material("beugung-joch", () => koernung(new MeshStandardMaterial({ color: 0x7d848d, metalness: 0.65, roughness: 0.52, transparent: true, opacity: 1, depthWrite: false }), { groesse: 0.003, rau: 0.2, ton: 0.1 }));
  const poleGeo = bs.geometrie("beugung-pol", () => fasenQuader(0.04, 0.016, 0.04, 0.0014));
  const nord = new Mesh(poleGeo, nordMat);
  const sued = new Mesh(poleGeo, suedMat);
  // Joch hinter der Röhre (−z, vom Blick abgewandt), liegt an den Rückseiten der Pole an
  const joch = new Mesh(bs.geometrie("beugung-joch", () => rundQuader(0.04, 0.145, 0.012, 0.0035, 3)), jochMat);
  joch.position.z = -0.026;
  magnet.add(nord, sued, joch);
  // Griff mit Stativ: nur Realansicht, fährt mit dem Magneten mit
  const griff = magnetGriff(bs, BODEN_Y);
  magnet.add(griff);
  const poleY = 0.0605; // Polflächen 3 mm von der Kugelwand (dort Radius etwa 4,9 cm)
  griff.add(magnetTeile(bs, poleY));
  // renderOrder je Teil (nicht an der Gruppe: die Gruppenordnung ginge vor den Schildern)
  [nord, sued, joch].forEach((m) => { m.renderOrder = 6; });
  magnet.position.x = K.magnet.ab + K.magnet.laenge / 2;
  scene.add(magnet);
  const tMagnet = beschriftungNeu([{ text: "Magnet" }], 0.011, 0xffffff);
  const tN = beschriftungNeu([{ text: "N" }], 0.012, 0xffffff);
  const tS = beschriftungNeu([{ text: "S" }], 0.012, 0xffffff);
  tMagnet.position.set(magnet.position.x, 0.092, 0);
  // N und S immer sichtbar (nicht vom Pol oder der Röhre verdeckt)
  [tN, tS].forEach((t) => { t.material.depthTest = false; t.renderOrder = 12; });
  const texte = [tMagnet, tN, tS];

  // ---- Messschieber: je zwei Backen am inneren (weiß) und äußeren Ring (magenta). Jede Backe hat eine dunkle Kontur (Grundfarbe klar vom Ringgrün getrennt)
  // und eine Innenkante; sitzt sie auf dem Ring, wird die Füllung kräftig grün und die Kontur weiß.
  const backenMat = [new MeshBasicMaterial({ color: 0xffffff }), new MeshBasicMaterial({ color: 0xff4fd8 })];
  const konturMat = [new MeshBasicMaterial({ color: 0x05070a }), new MeshBasicMaterial({ color: 0x05070a })];
  const kantenMat = [new MeshBasicMaterial({ color: 0x05070a }), new MeshBasicMaterial({ color: 0x05070a })];
  const BACKE_B = 0.0024, BACKE_H = 0.015, KONTUR = 0.0011;
  const backen = [0, 1].map((i) => {
    const gr = new Group();
    const teil = (mat: MeshBasicMaterial, bx: number, by: number, bz: number) => new Mesh(new BoxGeometry(bx, by, bz), mat);
    const links = teil(backenMat[i]!, 0.0016, BACKE_H, BACKE_B);
    const rechts = teil(backenMat[i]!, 0.0016, BACKE_H, BACKE_B);
    const steg = teil(backenMat[i]!, 0.0016, 0.0012, 1);
    // Konturen sitzen etwas dahinter (x) und ragen ringsum heraus
    const linksK = teil(konturMat[i]!, 0.001, BACKE_H + 2 * KONTUR, BACKE_B + 2 * KONTUR);
    const rechtsK = teil(konturMat[i]!, 0.001, BACKE_H + 2 * KONTUR, BACKE_B + 2 * KONTUR);
    const stegK = teil(konturMat[i]!, 0.001, 0.0012 + 2 * KONTUR, 1);
    linksK.position.x = rechtsK.position.x = stegK.position.x = -0.0009;
    // Innenkanten: schmaler dunkler Streifen auf der Innenseite jeder Backe, ragt oben und unten etwas über
    const kanteL = teil(kantenMat[i]!, 0.0018, BACKE_H + 0.0016, 0.0005);
    const kanteR = teil(kantenMat[i]!, 0.0018, BACKE_H + 0.0016, 0.0005);
    kanteL.position.x = kanteR.position.x = 0.0003;
    gr.add(linksK, rechtsK, stegK, links, rechts, steg, kanteL, kanteR);
    gr.renderOrder = 8;
    scene.add(gr);
    return { gr, links, rechts, steg, linksK, rechtsK, stegK, kanteL, kanteR };
  });
  const tD1 = beschriftungNeu([{ text: "D", kursiv: true }, { text: "1", tief: true }], 0.011, 0xffffff);
  const tD2 = beschriftungNeu([{ text: "D", kursiv: true }, { text: "2", tief: true }], 0.011, 0xff4fd8);
  // dunkler Rand um D₁ und D₂ (schwarzer, etwas größerer Zwilling hinter dem Schild), damit die Schrift auf den Ringen lesbar bleibt
  [tD1, tD2].forEach((t) => {
    const h = new Sprite(new SpriteMaterial({ map: t.material.map, color: 0x000000, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
    h.scale.set(1.2, 1.2, 1);
    h.renderOrder = 9;
    t.add(h);
  });
  function beschriftungNeu(teile: TextTeil[], h: number, farbe: number): Sprite { const s = beschriftung(teile, h); s.material.color.setHex(farbe); scene.add(s); return s; }

  const tKanone = beschriftungNeu([{ text: "Kanone" }], 0.011, 0xffffff);
  tKanone.position.set(KANONE_X - 0.008, 0.04, 0);
  const tFolieR = beschriftungNeu([{ text: "Folie" }], 0.011, 0xffffff);
  tFolieR.position.set(0, 0.046, 0);
  const tSchirm = beschriftungNeu([{ text: "Schirm" }], 0.011, 0xffffff);
  tSchirm.position.set(K.L, -0.076, -0.012);
  const bauteile = [tKanone, tFolieR, tSchirm];

  // ---- Schema: Strahl, Kegel, Beschriftung
  const schema = new Group();
  scene.add(schema);
  const STRAHL_N = 26;
  const strahl = new Roehre(STRAHL_N + 1, 0x2563eb, 1);
  strahl.setze([-0.115, 0, 0, 0, 0, 0], () => 0.0016);
  strahl.stil(0x2563eb, 1, false);
  schema.add(strahl.mesh);
  const kegel = [0, 1].map((i) => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array((SEG + 2) * 3), 3));
    const idx: number[] = [];
    for (let k = 0; k < SEG; k++) idx.push(0, 1 + k, 1 + ((k + 1) % SEG));
    geo.setIndex(idx);
    const m = new Mesh(geo, new MeshBasicMaterial({ color: i === 0 ? 0x138a5c : 0xb8602e, transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false }));
    m.frustumCulled = false;
    schema.add(m);
    const rand = new Roehre(SEG + 1, i === 0 ? 0x138a5c : 0xb8602e, 1);
    rand.stil(i === 0 ? 0x138a5c : 0xb8602e, 1, false);
    schema.add(rand.mesh);
    return { m, rand };
  });
  const tL = beschriftung([{ text: "L", kursiv: true }], 0.014); tL.material.color.setHex(0x1c2733); tL.position.set(K.L * 0.72, -0.072, 0); schema.add(tL);
  const strL = new Roehre(2, 0x1c2733, 1); strL.setze([0, -0.055, 0, K.L, -0.055, 0], () => 0.0007); strL.stil(0x1c2733, 1, false); schema.add(strL.mesh);
  const tDs = beschriftung([{ text: "D", kursiv: true }], 0.014); tDs.material.color.setHex(0x1c2733); schema.add(tDs);

  const kegelZeichnen = () => {
    const v = verschiebung(z);
    ebenen(z).forEach((d, i) => {
      const R = ringDurchmesser(z, d) / 2;
      const attr = kegel[i]!.m.geometry.getAttribute("position") as BufferAttribute;
      attr.setXYZ(0, 0, 0, 0);
      const punkte: number[] = [];
      for (let k = 0; k < SEG; k++) {
        const w = (k / SEG) * 2 * Math.PI;
        const y = R * Math.sin(w), zz = -v + R * Math.cos(w);
        attr.setXYZ(1 + k, K.L, y, zz);
        punkte.push(K.L, y, zz);
      }
      attr.needsUpdate = true;
      kegel[i]!.rand.setze([...punkte, punkte[0]!, punkte[1]!, punkte[2]!], () => 0.0007);
    });
    const R2 = ringDurchmesser(z, ebenen(z)[1]) / 2;
    tDs.position.set(K.L + 0.004, R2 + 0.014, -v);
    // liegt das Schild auf dem dunklen Schirm, hell; sonst auf dem hellen Hintergrund dunkel
    tDs.material.color.setHex(R2 + 0.014 < K.schirmR - 0.004 ? 0xe8f5ec : 0x1c2733);
    const zs = Array.from({ length: STRAHL_N }, (_, i) => (i / (STRAHL_N - 1)) * K.L);
    const bahn: number[] = [-0.115, 0, 0];
    zs.forEach((x) => bahn.push(x, 0, -bahnVersatz(z, x)));
    strahl.setze(bahn, () => 0.0016);
  };

  const backenZeichnen = () => {
    const v = verschiebung(z);
    [z.D1, z.D2].forEach((D, i) => {
      const b = backen[i]!;
      const zl = -v + D / 2, zr = -v - D / 2;
      b.links.position.z = b.linksK.position.z = zl;
      b.rechts.position.z = b.rechtsK.position.z = zr;
      // Innenkante: an der zur Mitte zeigenden Seite der Backe
      b.kanteL.position.z = zl - BACKE_B / 2 + 0.00025;
      b.kanteR.position.z = zr + BACKE_B / 2 - 0.00025;
      b.steg.scale.z = b.stegK.scale.z = Math.max(0.0001, D);
      b.steg.position.z = b.stegK.position.z = -v;
      b.steg.position.y = b.stegK.position.y = (i === 0 ? 0.0075 : -0.0075);
      b.gr.position.set(K.L + 0.0025, 0, 0);
    });
    // Schilder dicht an den Backen: D₁ über dem oberen Steg, D₂ unter dem unteren Steg (gleiche Lage in allen Ansichten, nichts am Rand,
    // so verdeckt weder der Knopf unten noch das Schild „Schirm“ etwas)
    tD1.position.set(K.L + 0.004, 0.0075 + 0.012, -v);
    tD2.position.set(K.L + 0.004, -0.0075 - 0.012, -v);
    // Beim Ablesen gibt es nur das innere Backenpaar (D₂ bestimmt die App selbst, die äußeren Backen wären nicht einstellbar)
    const nurInnen = z.ablesen > 0 || z.backen < 2;
    backen[0]!.gr.visible = tD1.visible = z.backen > 0;
    backen[1]!.gr.visible = tD2.visible = !nurInnen && z.backen > 0;
    // Schilder liegen auf dem dunklen Schirm: immer hell (weiß, magenta), die Rückmeldung „sitzt auf dem Ring“ zeigen nur die Backen
    // Backen liegen auf dem dunklen Schirm: Grundfarbe weiß bzw. magenta mit schwarzer Kontur; am Ring kräftiges Grün mit weißer Kontur
    [0, 1].forEach((i) => {
      const am = schieberAmRing(z, (i + 1) as 1 | 2);
      backenMat[i]!.color.setHex(am ? 0x00c853 : i === 0 ? 0xffffff : 0xff4fd8);
      konturMat[i]!.color.setHex(am ? 0xffffff : 0x05070a);
      kantenMat[i]!.color.setHex(am ? 0x003d1a : 0x05070a);
    });
    tD1.material.color.setHex(0xffffff);
    tD2.material.color.setHex(0xff4fd8);
  };

  const farben = () => {
    B.hintergrund(FARBEN[modus].bg);
    glasStil(glasMat, modus === "real" ? { deckkraft: 0.05, rand: 0.4, farbe: 0xaed8ff } : { deckkraft: 0.16, rand: 0.12, farbe: 0x7a8da6 });
    lab.setSchema(modus === "schema");
    griff.visible = modus === "real";
    // real deckend (mit Schatten), im Schema durchscheinend, damit Schirm, Strahl und Schilder sichtbar bleiben
    for (const m of [nordMat, suedMat, jochMat]) { m.transparent = modus === "schema"; m.depthWrite = modus === "real"; m.needsUpdate = true; }
    schema.visible = modus === "schema";
    backenZeichnen();
    traeger.visible = modus === "real";
    const durch = modus === "real" ? 1 : 0.35;
    nordMat.opacity = suedMat.opacity = durch;
    jochMat.opacity = modus === "real" ? 1 : 0.25;
    joch.scale.x = modus === "real" ? 1 : 0.5;
    const fg = modus === "real" ? 0xffffff : 0x1c2733;
    [...texte, ...bauteile].forEach((t) => t.material.color.setHex(fg));
    sichtbar();
  };

  const MAGNET_WEG = -0.1;
  // Schirmblick: nur Ringe und Messschieber (kein Magnet, keine Schilder der Bauteile, kein L)
  let ansichtId = opts.ansicht;
  const sichtbar = () => {
    const nah = ansichtId === "messblick";
    // Bei B = 0 ist der Magnet nur im Magnet-Level zu sehen, abgerückt neben der Röhre
    const an = Math.abs(z.Bm) > 1e-6;
    const da = (an || z.magnetDa) && !nah;
    magnet.visible = da;
    magnet.position.z = an ? 0 : MAGNET_WEG;
    texte.forEach((t) => { t.visible = da; t.position.z = magnet.position.z; });
    // N und S stehen ohne Verdeckung im Bild: nur, wenn der Magnet an der Röhre ist
    tN.visible = tS.visible = da && an;
    bauteile.forEach((t) => { t.visible = !nah; });
    tL.visible = !nah;
    strL.mesh.visible = !nah;
  };

  const anwenden = () => {
    anzeigeZeichnen();
    bildZeichnen();
    kegelZeichnen();
    backenZeichnen();
    const s = z.Bm >= 0 ? 1 : -1;
    nord.position.y = -poleY * s;
    sued.position.y = poleY * s;
    // Schilder neben dem Pol (zur Kanone hin), damit sie weder den Pol noch den Rand der Ansicht berühren
    tN.position.set(magnet.position.x - 0.044, nord.position.y, 0);
    tS.position.set(magnet.position.x - 0.044, sued.position.y, 0);
    sichtbar();
  };
  farben();
  anwenden();

  let satz = JSON.stringify([z.U, z.Bm, z.rel, z.folie, z.magnetDa]);
  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      const s = JSON.stringify([z.U, z.Bm, z.rel, z.folie, z.magnetDa]);
      if (s !== satz) { satz = s; anwenden(); } else { backenZeichnen(); }
      sichtbar();
    },
    setModus(m) { if (m === modus) return; modus = m; farben(); },
    setAnsicht(id) { B.setAnsicht(id); ansichtId = id; backenZeichnen(); sichtbar(); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { tex.dispose(); anzeigeTex.dispose(); folienTex.dispose(); B.dispose(); },
  };
};
