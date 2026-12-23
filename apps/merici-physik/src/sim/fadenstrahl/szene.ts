// 3D-Szene des Fadenstrahlrohrs (three.js). Die Bahn kommt aus dem Physik-Kern (physik.ts), hier wird sie nur gezeichnet.
// Realansicht: dunkler Raum, leuchtende Spur; Schema: heller Grund, Feldlinien der Spulen, Pfeile v, F_L und B, Radius.
// Koordinaten wie im Physik-Kern (m): Spulenachse und Magnetfeld in +z, Kolbenmitte im Ursprung, Kanone unten.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { alsSchild, beschriftung, SCHILD_FAKTOR } from "../ui/beschriftung";
import { bausatzVon, drehkoerper, fasenQuader, grundplatte, kabel, kontaktschatten, spule, stecker, verschmelzeFarbig, type SpulenTeile } from "../ui/bausatz";
import { glasMaterial, glasStil, glasteil, halsProfil, kolbenProfil, quetschfuss } from "../ui/glas";
import { kanone as baueKanone } from "../ui/kanone";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, bahn, feldlinie, normalisiere, type BahnErgebnis, type FadenZustand } from "./physik";

/** Aufbau-Ansicht: Standard und für die Schraubenbahn (von der Seite, damit der Weg entlang der Feldlinien zu sehen ist) */
const AUFBAU_STANDARD: Pose = { az: 26, el: 13, dist: 0.69, ziel: [0, -0.02, 0], schmal: 0.92, schmalQuer: 1.12, schmalAz: -5 };
const AUFBAU_SCHRAUBE: Pose = { az: 90, el: 6, dist: 0.44, ziel: [0, -0.015, 0] };
const POSEN: Record<string, Pose> = {
  aufbau: AUFBAU_STANDARD,
  messblick: { az: 0, el: 0, dist: 0.36, ziel: [0, 0, 0] },
  // „schema“ ist keine Auswahl mehr (zu ähnlich zum Messblick), bleibt aber als Startansicht für ältere Aufgaben gültig
  schema: { az: 14, el: 6, dist: 0.46, ziel: [0, 0.005, 0] },
  // Blick quer zur Feldachse: Spulenachse waagerecht, die Schraubenbahn erscheint als Wellenlinie
  seite: { az: 90, el: 0, dist: 0.4, ziel: [0, 0, 0] },
};

const UP = new Vector3(0, 1, 0);
const FARBE = {
  real: { bg: 0x05080e, kern: 0x8fd4ff, hof: 0x2f7dff, kernA: 0.95, hofA: 0.2, additiv: true },
  schema: { bg: 0xf1f4f8, kern: 0x1a62d1, hof: 0x6aa6ff, kernA: 1, hofA: 0.3, additiv: false },
};
const PFEIL = { v: 0x2563eb, f: 0xd23b2f, b: 0x138a5c, r: 0x6b5a00 };
const MAX_PUNKTE = 1100;
const FELDLINIEN_X = [0.045];
/** Rasterweite und Radius der Punkte und Kreuze (Feld senkrecht zur Bildebene) im Messblick */
const SYMBOL_RASTER = 0.027;
const SYMBOL_RADIUS = 0.066;

/** Feldsymbol wie in der Physik üblich: Kreis mit Punkt = Feld kommt auf dich zu, Kreis mit Kreuz = Feld geht vom Betrachter weg */
function symbolTextur(kreuz: boolean): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.strokeStyle = g.fillStyle = "#138a5c";
  g.lineWidth = 6;
  g.lineCap = "round";
  g.beginPath();
  g.arc(32, 32, 24, 0, Math.PI * 2);
  g.stroke();
  if (kreuz) {
    g.beginPath();
    g.moveTo(21, 21); g.lineTo(43, 43);
    g.moveTo(43, 21); g.lineTo(21, 43);
    g.stroke();
  } else {
    g.beginPath();
    g.arc(32, 32, 7, 0, Math.PI * 2);
    g.fill();
  }
  return new CanvasTexture(c);
}
/**
 * Skala (Lineal) als Textur: Teilung 1 mm, längere Striche bei 5 mm und 1 cm, Zahlen in cm links der Striche. Die Striche enden rechts an der Mittellinie,
 * auf der der Strahl oben am Kreis die Skala berührt (x = 0). Geometrie: 10 Pixel je Millimeter. Die Zahlen sind auf die Skala gedruckt (Teil des Geräts),
 * der Strahl läuft davor und verdeckt sie nicht.
 */
const SKALA_PX = 10; // Pixel je mm
const SKALA_X = { links: -0.016, rechts: 0.008 }; // Breite der Platte in m (die Mittellinie liegt bei x = 0)
const SKALA_Y = { unten: K.austritt[1] - 0.003, oben: K.austritt[1] + K.skala.laenge + 0.002 };
function skalaTextur(hell: boolean): CanvasTexture {
  const breite = Math.round((SKALA_X.rechts - SKALA_X.links) * 1000 * SKALA_PX), hoehe = Math.round((SKALA_Y.oben - SKALA_Y.unten) * 1000 * SKALA_PX);
  const c = document.createElement("canvas");
  c.width = breite; c.height = hoehe;
  const g = c.getContext("2d")!;
  const platte = hell ? "#eef2f7" : "#0b1119", tinte = hell ? "#1c2733" : "#e9ff7a";
  g.fillStyle = platte;
  g.fillRect(0, 0, breite, hoehe);
  const x0 = -SKALA_X.links * 1000 * SKALA_PX; // Mittellinie
  const yVon = (cm: number) => hoehe - ((K.austritt[1] + cm / 100 - SKALA_Y.unten) * 1000) * SKALA_PX;
  g.strokeStyle = g.fillStyle = tinte;
  g.textAlign = "right";
  g.textBaseline = "middle";
  const SCHRIFT = "-apple-system, BlinkMacSystemFont, system-ui, sans-serif";
  const mm = Math.floor(K.skala.laenge * 1000);
  for (let i = 0; i <= mm; i++) {
    const y = yVon(i / 10);
    const cm = i % 10 === 0, halb = i % 5 === 0;
    g.lineWidth = cm ? 3.2 : halb ? 2.4 : 1.6;
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0 - (cm ? 56 : halb ? 38 : 22), y);
    g.stroke();
    if (cm) { g.font = `700 68px ${SCHRIFT}`; g.fillText(String(i / 10), x0 - 70, y); }
  }
  // Einheit am oberen Ende
  g.font = `700 40px ${SCHRIFT}`;
  g.textAlign = "left";
  g.fillText("cm", 14, yVon(K.skala.laenge * 100) - 4);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  return tex;
}
/** Aufpunkte der kleinen Feldpfeile (x, y) im Kolben */
const FELDPFEILE: [number, number][] = [[0, 0], [0.04, 0], [-0.04, 0], [0, 0.035], [0, -0.025]];

/** Hinweistext in der Schrift der Oberfläche (serifenlos), als Sprite mit heller Platte; hoehe = Zeilenhöhe in der Szene (m) */
function hinweisSprite(text: string | readonly string[], hoehe: number): Sprite {
  const zeilen = typeof text === "string" ? [text] : text;
  const px = 64;
  const schrift = `600 ${px}px ${getComputedStyle(document.body).fontFamily || "system-ui, sans-serif"}`;
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = schrift;
  const rand = 22;
  const zh = Math.ceil(px * 1.3);
  c.width = Math.ceil(Math.max(...zeilen.map((t) => g.measureText(t).width))) + 2 * rand;
  c.height = Math.ceil(px * 0.3) + zh * zeilen.length;
  const g2 = c.getContext("2d")!;
  g2.fillStyle = "rgba(255,255,255,0.88)";
  g2.beginPath();
  g2.roundRect(0, 0, c.width, c.height, 18);
  g2.fill();
  g2.fillStyle = "#1f2a3a";
  g2.font = schrift;
  g2.textBaseline = "middle";
  zeilen.forEach((t, i) => g2.fillText(t, rand, px * 0.15 + zh * (i + 0.5) + 2));
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  const sp = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  const h = hoehe * SCHILD_FAKTOR * (c.height / px);
  sp.scale.set((h * c.width) / c.height, h, 1);
  sp.renderOrder = 10;
  return alsSchild(sp);
}

/** Pfeil aus Schaft und Spitze (dicke Linien, auch für den Beamer) */
function pfeil(farbe: number) {
  const mat = new MeshBasicMaterial({ color: farbe });
  const schaft = new Mesh(new CylinderGeometry(1, 1, 1, 10), mat);
  const spitze = new Mesh(new ConeGeometry(1, 1, 16), mat);
  const gruppe = new Group();
  gruppe.add(schaft, spitze);
  return {
    gruppe,
    setze(von: readonly [number, number, number], richtung: Vector3, laenge: number, dick = 1) {
      const kopf = Math.min(0.02 * dick, laenge * 0.45);
      const rs = 0.0022 * dick;
      schaft.scale.set(rs, Math.max(0.0001, laenge - kopf), rs);
      schaft.position.set(0, (laenge - kopf) / 2, 0);
      spitze.scale.set(0.0068 * dick, kopf, 0.0068 * dick);
      spitze.position.set(0, laenge - kopf / 2, 0);
      gruppe.position.set(von[0], von[1], von[2]);
      gruppe.quaternion.setFromUnitVectors(UP, richtung);
    },
  };
}

/** Gerade Strecke als dünner Zylinder */
function strecke(farbe: number) {
  const m = new Mesh(new CylinderGeometry(1, 1, 1, 8), new MeshBasicMaterial({ color: farbe }));
  return {
    mesh: m,
    setze(a: Vector3, b: Vector3, dick = 1) {
      const d = new Vector3().subVectors(b, a);
      const l = d.length() || 1e-6;
      m.scale.set(0.0014 * dick, l, 0.0014 * dick);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / l));
    },
  };
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let modus: Modus = opts.modus;
  let z: FadenZustand = normalisiere(opts.zustand);
  let b: BahnErgebnis = bahn(z);
  // eigene Posen je Szene: Die Aufbau-Ansicht wechselt bei der Schraubenbahn auf den Blick von der Seite (solange der Betrachter nicht selbst dreht)
  const posen: Record<string, Pose> = { ...POSEN };
  const schraubeZeigen = () => b.typ === "schraube" && b.sichtbar;
  /** Schema bei der Schraubenbahn: Feldlinien und Kleinpfeile entfallen, damit die Bahn frei steht */
  const schemaSchraube = () => modus === "schema" && schraubeZeigen();
  posen.aufbau = schraubeZeigen() ? AUFBAU_SCHRAUBE : AUFBAU_STANDARD;
  let ansichtId = opts.ansicht;
  let vomNutzerBewegt = false;
  const B = baueBuehne(host, { label: opts.label, poses: posen, start: opts.ansicht, onBewegt: (v) => { vomNutzerBewegt = v; opts.onBewegt(v); }, onVerloren: opts.onVerloren });
  const { scene } = B;

  // ---- Licht: Hemisphärenlicht und Sonne, dazu die gemalte Umgebung (Metall bekommt Glanzlichter). Keine Echtzeitschatten.
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const umg = umgebung(B);
  scene.add(hemisphaerenlicht({ staerke: 0.5 }));
  const sonne = new DirectionalLight(0xffffff, 1.1);
  sonne.position.set(0.6, 1, 1.2);
  scene.add(sonne);
  const heizlicht = new PointLight(0xff8a3c, 0, 0.25, 1.5);
  heizlicht.position.set(K.austritt[0] - 0.02, K.austritt[1], K.austritt[2]);
  scene.add(heizlicht);

  // ---- Gerät
  const geraet = new Group();
  scene.add(geraet);
  // Standfuß, Hals, Halter, Buchsen und Kabel: nur in der Realansicht (im Schema stören sie)
  const traeger = new Group();
  geraet.add(traeger);
  // Glas: Kugel (Lathe mit Pumpspitze, unten offen) und Hals (Lathe, unten geschlossen) mit Fresnel-Rand, im Hals der Quetschfuß
  const glasMat = glasMaterial(bs);
  const RK = 0.08, RH = 0.02, HALS_OBEN = -RK * Math.cos(Math.asin(RH / RK)), HALS_UNTEN = -0.17;
  const kolben = glasteil(bs, kolbenProfil({ radius: RK, halsRadius: RH, punkte: bs.leicht ? 12 : 16 }), { schluessel: "fadenstrahl-kolben" });
  geraet.add(kolben);
  const hals = glasteil(bs, halsProfil({ halsRadius: RH, oben: HALS_OBEN, unten: HALS_UNTEN }), { schluessel: "fadenstrahl-hals" });
  traeger.add(hals);
  const FUSS_Y = -0.158;
  traeger.add(quetschfuss(bs, { halsRadius: RH, unten: FUSS_Y }));
  // Sockel aus schwarzem Kunststoff mit Kragen für den Hals
  const sockelGeo = bs.geometrie("fadenstrahl-sockel", () => drehkoerper([
    [0, -0.195], [0.052, -0.195], [0.056, -0.191], [0.056, -0.178], [0.05, -0.168], [0.027, -0.166], [0.027, -0.158], [0.0205, -0.158],
  ], bs.seg(32, 22)));
  traeger.add(new Mesh(sockelGeo, ms.kunststoffSchwarz));
  // Kanone: Anode, Wehnelt, Hülse, Wendel; dreht sich mit dem Winkel zwischen v und B um die Senkrechte durch den Austritt. Fester Stiel mit Kugelgelenk auf der Drehachse
  const kn = baueKanone(bs, { stiel: K.austritt[1] - (FUSS_Y + 0.019) });
  const kanone = kn.gruppe;
  kanone.position.set(K.austritt[0], K.austritt[1], K.austritt[2]);
  geraet.add(kanone);
  kn.stiel.position.set(K.austritt[0], K.austritt[1], K.austritt[2]);
  traeger.add(kn.stiel);
  // Spulen (Helmholtz-Paar): schwarzer Spulenkörper mit Flanschen, Kupferlackdraht (Textur), Isolierband, Drahtenden an zwei Buchsen an der Seite
  // Eigenes, dunkleres und mattes Kupfer: die vordere Spule soll Kolben, Strahl und Kanone nicht überstrahlen. Alle Wicklungen teilen eine Deckkraft (im Schema durchscheinend)
  const kupfer = bs.material("fadenstrahl-kupfer", () => {
    const m = ms.kupfer.clone();
    m.color.setHex(0xa6a6a6); // etwa 35 % dunkler als das Standardkupfer
    m.roughness = 0.52;
    m.metalness = 0.7;
    m.bumpScale = 0.9; // schwächere Rillen: weniger streifiges Flimmern
    for (const t of [m.map, m.bumpMap]) if (t) t.anisotropy = 8;
    return m;
  });
  const KUPFER_HELL = 0xa6a6a6, KUPFER_SEITE = 0x6e6e6e;
  const koerperMat = bs.material("spule-koerper", () => { const m = ms.kunststoffSchwarz.clone(); m.color.setHex(0x2d3036); return m; });
  const spulen: SpulenTeile[] = [];
  for (const s of [-1, 1]) {
    const sp = spule(bs, { radius: K.spule.R, breite: 0.034, tiefe: 0.024, anschlussWinkel: -45 });
    sp.koerper.material = koerperMat;
    sp.wicklung.material = kupfer;
    sp.gruppe.position.z = (s * K.spule.R) / 2;
    geraet.add(sp.gruppe);
    traeger.add(sp.detail);
    sp.detail.position.copy(sp.gruppe.position);
    sp.detail.rotation.copy(sp.gruppe.rotation);
    // Band, Anschlussblock, Buchsen und Drahtenden zu einem Mesh (ein Draw Call je Spule)
    const bund = verschmelzeFarbig(bs, sp.detail, "fadenstrahl-spule-detail");
    sp.detail.clear();
    sp.detail.add(bund);
    spulen.push(sp);
  }
  // Grundplatte mit Fase und Gummifüßen, Kontaktschatten statt Echtzeitschatten; zwei Schienen tragen die Spulen
  const PLATTE = { b: 0.42, t: 0.26, oben: -0.194 };
  const gp = grundplatte(bs, PLATTE.b, PLATTE.t);
  gp.gruppe.position.y = PLATTE.oben - gp.oberseite;
  traeger.add(gp.gruppe);
  const schatten = kontaktschatten(bs, PLATTE.b, PLATTE.t, 0.75);
  schatten.position.y = gp.gruppe.position.y + 0.0004;
  traeger.add(schatten);
  const schieneGeo = bs.geometrie("fadenstrahl-schienen", () => mergeGeometries([-0.1, 0.1].map((x) => fasenQuader(0.014, 0.057, 0.21, 0.0015).translate(x, PLATTE.oben + 0.057 / 2, 0).toNonIndexed()))!);
  traeger.add(new Mesh(schieneGeo, ms.blech(0x2f333a)));
  // Leitungen: Reihenschaltung der beiden Spulen, die zwei freien Anschlüsse laufen seitlich nach hinten aus dem Bild (nie durch Strahl, Skala oder Schilder)
  if (!bs.leicht) {
    const kabelAlle = new Group();
    const buchsePos = (i: number, j: number) => spulen[i]!.buchsenPunkte[j]!.clone().add(spulen[i]!.gruppe.position);
    const winkel = (-45 * Math.PI) / 180;
    const nach = new Vector3(Math.cos(winkel), Math.sin(winkel), 0);
    const aussen = (p: Vector3, l: number) => p.clone().addScaledVector(nach, l);
    // Reihenschaltung: Plus (rot) an der vorderen Spule oben, Brücke (blau) von vorn unten nach hinten oben, Minus (schwarz) hinten unten.
    // Die zwei freien Leitungen laufen hinter dem Aufbau nach hinten aus dem Bild.
    const bruecke = (a: Vector3, b: Vector3) => {
      const k = kabel(bs, aussen(a, 0.019), aussen(b, 0.019), "blau", { via: [aussen(a, 0.045), new Vector3(0.205, -0.17, 0.035), new Vector3(0.205, -0.17, -0.035), aussen(b, 0.045)], durchhang: 0.004, stecker: false, radius: 0.0014 });
      for (const p of [a, b]) {
        const st = stecker(bs, "blau");
        st.position.copy(aussen(p, 0.019));
        st.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), nach.clone().negate());
        k.add(st);
      }
      kabelAlle.add(k);
    };
    const lead = (von: Vector3, via: Vector3[], bis: Vector3, farbe: "rot" | "schwarz") => {
      const k = kabel(bs, aussen(von, 0.019), bis, farbe, { via: [aussen(von, 0.05), ...via], durchhang: 0.003, stecker: false, radius: 0.0014 });
      const st = stecker(bs, farbe);
      st.position.copy(aussen(von, 0.019));
      st.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), nach.clone().negate());
      k.add(st);
      kabelAlle.add(k);
    };
    bruecke(buchsePos(1, 1), buchsePos(0, 0));
    lead(buchsePos(1, 0), [new Vector3(0.225, -0.2, 0.06)], new Vector3(0.3, -0.21, -0.6), "rot");
    lead(buchsePos(0, 1), [new Vector3(0.225, -0.2, -0.1)], new Vector3(0.27, -0.21, -0.6), "schwarz");
    // alle Leitungen mit Steckern zu einem einzigen Mesh (ein Draw Call)
    traeger.add(kabelAlle);
    const kabelBund = verschmelzeFarbig(bs, kabelAlle, "fadenstrahl-leitungen");
    traeger.remove(kabelAlle);
    traeger.add(kabelBund);
  }

  // ---- Skala hinter dem Strahl (Lineal mit Millimeterteilung, Null an der Kanone) und Leuchtmarken (Durchmesser 4, 6, 8, 10 cm) rechts neben der Mittellinie
  const skalaHell = skalaTextur(true), skalaDunkel = skalaTextur(false);
  skalaHell.anisotropy = skalaDunkel.anisotropy = B.renderer.capabilities.getMaxAnisotropy();
  const skalaMat = new MeshBasicMaterial({ map: skalaDunkel, side: DoubleSide });
  const lineal = new Mesh(new PlaneGeometry(SKALA_X.rechts - SKALA_X.links, SKALA_Y.oben - SKALA_Y.unten), skalaMat);
  lineal.position.set((SKALA_X.links + SKALA_X.rechts) / 2, (SKALA_Y.unten + SKALA_Y.oben) / 2, -0.012);
  geraet.add(lineal);
  B.beiEntsorgen(() => { skalaHell.dispose(); skalaDunkel.dispose(); });
  const markenMat = K.marken.map(() => new MeshBasicMaterial({ color: 0xe9ff7a }));
  const marken = K.marken.map((d, i) => {
    const m = new Mesh(new CircleGeometry(0.0035, 16), markenMat[i]!);
    m.position.set(0.0042, K.austritt[1] + d, -0.004);
    geraet.add(m);
    return m;
  });
  const markenGruppe = [lineal, ...marken];
  /** Marke, die der Strahl berührt, leuchtet auf und wird größer */
  const markenZeigen = () => marken.forEach((m, i) => {
    const an = b.marke === i && b.sichtbar;
    m.scale.setScalar(an ? 1.9 : 1);
    markenMat[i]!.color.setHex(modus === "real" ? (an ? 0xffffff : 0xe9ff7a) : (an ? 0x1a62d1 : 0xb7c71f));
  });
  // Bauteil-Schilder (nur aus der Ferne, im Aufbau): damit man sofort sieht, was was ist
  const TEILE: { text: string; pos: [number, number, number] }[] = [
    { text: "Helmholtz-Spule", pos: [-0.125, 0.07, 0.075] },
    { text: "Glaskolben", pos: [0.062, 0.088, 0] },
    { text: "Elektronenkanone", pos: [-0.058, -0.084, 0] },
  ];
  const teilePlatten: Sprite[] = [];
  const teileText: Sprite[] = TEILE.map((t) => {
    const sp = beschriftung([{ text: t.text }], 0.0095);
    const pl = alsSchild(new Sprite(new SpriteMaterial({ color: 0x05080e, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false })));
    pl.renderOrder = 9;
    pl.userData.schild.zu = sp;
    sp.position.set(...t.pos);
    scene.add(pl, sp);
    teilePlatten.push(pl);
    return sp;
  });
  const teileMass = teileText.map((t) => t.scale.clone());
  /** Schilder an die Entfernung der Kamera anpassen (aus der Ferne größer) */
  const markenLegen = () => {
    const kh = Math.min(1.45, Math.max(1, 480 / (B.renderer.domElement.clientHeight || 600)));
    const k = Math.min(1.25, Math.max(1, B.camera.position.length() / 0.45)) * kh;
    vglLegen(k);
    const fern = B.camera.position.length() > 0.52;
    const kk = k;
    teileText.forEach((t, i) => {
      t.visible = teilePlatten[i]!.visible = fern;
      t.scale.set(teileMass[i]!.x * kk, teileMass[i]!.y * kk, 1);
      teilePlatten[i]!.scale.set(t.scale.x * 1.04, t.scale.y * 0.78, 1);
      teilePlatten[i]!.position.copy(t.position);
    });
  };

  // ---- Strahl: Kern, Hof und wandernde Elektronenpunkte
  const kern = new Roehre(MAX_PUNKTE, FARBE.real.kern, FARBE.real.kernA);
  const hof = new Roehre(MAX_PUNKTE, FARBE.real.hof, FARBE.real.hofA);
  scene.add(hof.mesh, kern.mesh);
  const NP = B.leicht ? 24 : 40;
  const punktPos = new Float32Array(NP * 3);
  const punktGeo = new BufferGeometry();
  punktGeo.setAttribute("position", new BufferAttribute(punktPos, 3));
  const punktMat = new PointsMaterial({ color: 0xffffff, size: 0.0055, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
  const punkte = new Points(punktGeo, punktMat);
  punkte.frustumCulled = false;
  scene.add(punkte);
  const treffer = new Mesh(new SphereGeometry(0.006, 12, 8), new MeshBasicMaterial({ color: 0x7dffb2, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }));
  treffer.visible = false;
  scene.add(treffer);

  // ---- Schema: Feldlinien, homogener Bereich, Pfeile, Beschriftungen
  const schema = new Group();
  scene.add(schema);
  // Feldlinien: beim Blick entlang der Spulenachse blenden sie aus (sie wären nur ein Strahlenkreuz), dort zeigen die kleinen Pfeile das Feld
  const linienGruppe = new Group();
  schema.add(linienGruppe);
  // Mittlere Feldlinie (Spulenachse): beim Kreis (α ≈ 90°) ausgeblendet, sie liefe quer durch Marken und Zahlen
  const achsGruppe = new Group();
  linienGruppe.add(achsGruppe);
  const feldRoehren: Roehre[] = [];
  const kegel: { m: Mesh; richtung: Vector3 }[] = [];
  const kegelMat = new MeshBasicMaterial({ color: PFEIL.b });
  const feldStil = () => { const d = modus === "schema"; for (const r of feldRoehren) r.stil(0x1b8a6e, d ? 0.9 : 0, false); };
  const linien: { x0: number; drehungen: number[] }[] = [{ x0: 0, drehungen: [0] }, ...FELDLINIEN_X.map((x0) => ({ x0, drehungen: [0, 90, 180, 270] })), { x0: 0.085, drehungen: [0, 180] }];
  for (const { x0, drehungen } of linien) {
    const roh = feldlinie(x0, 0.2);
    for (const grad of drehungen) {
      const w = (grad * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w);
      const p: number[] = [];
      // nur im Bereich der Spulen (|z| ≤ 0,125): außerhalb liefen die Linien durch Schilder und Beschriftungen
      for (let k = 0; k < roh.length; k += 3) if (Math.abs(roh[k + 2]!) <= 0.125) p.push(roh[k]! * c, roh[k]! * s, roh[k + 2]!);
      const r = new Roehre(260, 0x1b8a6e, 0.9);
      r.setze(p, () => 0.0011);
      r.stil(0x1b8a6e, 0.9, false);
      (x0 === 0 ? achsGruppe : linienGruppe).add(r.mesh);
      feldRoehren.push(r);
      // Pfeilspitze nahe z = +0.1 (nur an den inneren Linien)
      if (x0 <= 0.07) {
        let ix = 0;
        while (ix < p.length / 3 - 2 && p[ix * 3 + 2]! < 0.1) ix++;
        const t = new Vector3(p[(ix + 1) * 3]! - p[(ix - 1) * 3]!, p[(ix + 1) * 3 + 1]! - p[(ix - 1) * 3 + 1]!, p[(ix + 1) * 3 + 2]! - p[(ix - 1) * 3 + 2]!).normalize();
        const m = new Mesh(new ConeGeometry(0.0032, 0.011, 12), kegelMat);
        m.position.set(p[ix * 3]!, p[ix * 3 + 1]!, p[ix * 3 + 2]!);
        (x0 === 0 ? achsGruppe : linienGruppe).add(m);
        kegel.push({ m, richtung: t });
      }
    }
  }
  // kleine Feldpfeile im Kolben: zeigen die Richtung von B auch dann, wenn man entlang der Spulenachse schaut (dann erscheinen sie als Kreise)
  const feldPfeile = FELDPFEILE.map(() => pfeil(PFEIL.b));
  for (const f of feldPfeile) schema.add(f.gruppe);
  // Punkte und Kreuze: Beim Blick entlang der Spulenachse steht das Feld senkrecht zur Bildebene. Dann ersetzen sie Feldlinien und Pfeile.
  const texPunkt = symbolTextur(false), texKreuz = symbolTextur(true);
  B.beiEntsorgen(() => { texPunkt.dispose(); texKreuz.dispose(); });
  const symMat = new SpriteMaterial({ map: texPunkt, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false });
  const symbole: Sprite[] = [];
  const symGruppe = new Group();
  for (let ix = -3; ix <= 3; ix++) for (let iy = -3; iy <= 3; iy++) {
    const x = ix * SYMBOL_RASTER, y = iy * SYMBOL_RASTER;
    if (Math.hypot(x, y) > SYMBOL_RADIUS) continue;
    const sp = new Sprite(symMat);
    sp.scale.set(0.015, 0.015, 1);
    sp.position.set(x, y, 0);
    sp.renderOrder = -5;
    symGruppe.add(sp);
    symbole.push(sp);
  }
  symGruppe.visible = false;
  schema.add(symGruppe);
  const homogenMat = new MeshBasicMaterial({ color: 0x20b08a, transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
  const homogen = new Mesh(new CylinderGeometry(0.075, 0.075, 0.1, 40, 1, true), homogenMat);
  homogen.rotation.x = Math.PI / 2;
  schema.add(homogen);
  const pV = pfeil(PFEIL.v), pF = pfeil(PFEIL.f), pB = pfeil(PFEIL.b);
  const linieR = strecke(PFEIL.r);
  schema.add(pV.gruppe, pF.gruppe, pB.gruppe, linieR.mesh);
  const tV = beschriftung([{ text: "v", kursiv: true }], 0.021), tF = beschriftung([{ text: "F", kursiv: true }, { text: "L", tief: true }], 0.021);
  const tB = beschriftung([{ text: "B", kursiv: true }], 0.024), tR = beschriftung([{ text: "r", kursiv: true }], 0.021);
  tV.material.color.setHex(PFEIL.v); tF.material.color.setHex(PFEIL.f); tB.material.color.setHex(PFEIL.b); tR.material.color.setHex(PFEIL.r);
  schema.add(tV, tF, tB, tR);

  // ---- Restgas: gepunkteter Vergleichskreis (so läuft der Strahl ohne Restgas) mit Schild
  const MAX_VGL = 360;
  const vglPos = new Float32Array(MAX_VGL * 3);
  const vglGeo = new BufferGeometry();
  vglGeo.setAttribute("position", new BufferAttribute(vglPos, 3));
  vglGeo.setDrawRange(0, 0);
  const vglMat = new PointsMaterial({ color: 0xcfe8ff, size: 0.0032, transparent: true, opacity: 0.9, depthWrite: false });
  const vgl = new Points(vglGeo, vglMat);
  vgl.frustumCulled = false;
  vgl.visible = false;
  scene.add(vgl);
  const vglText = beschriftung([{ text: "ohne Restgas" }], 0.0085);
  vglText.visible = false;
  const vglPlatte = alsSchild(new Sprite(new SpriteMaterial({ color: 0x05080e, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false })));
  vglPlatte.renderOrder = 9;
  vglPlatte.userData.schild.zu = vglText;
  vglPlatte.visible = false;
  scene.add(vglPlatte, vglText);
  const vglMass = vglText.scale.clone();
  let vglRadius = 0;
  /** Schild „ohne Restgas“ außen am Vergleichskreis (rechts oben), neben dem Strahl: in der Seitenansicht seitlich versetzt, damit die Bahn nicht verdeckt wird */
  const vglLegen = (k: number) => {
    if (!vglText.visible) return;
    const w = vglMass.x * k, h = vglMass.y * k;
    vglText.scale.set(w, h, 1);
    const r0 = vglRadius, mitteY = K.austritt[1] + r0;
    const wk = Math.SQRT1_2;
    vglText.position.set((r0 + 0.003) * wk + w / 2 - 0.004, mitteY + (r0 + 0.003) * wk + h / 2 + 0.002, -(w / 2 + 0.022));
    vglPlatte.scale.set(w * 1.04, h * 0.8, 1);
    vglPlatte.position.copy(vglText.position);
  };
  // Hinweis, wenn man entlang des Feldes auf den geraden Strahl schaut (er läuft dann auf den Betrachter zu)
  const hinweis = hinweisSprite("Blick entlang des Feldes", 0.0075);
  hinweis.visible = false;
  hinweis.position.set(0, 0.062, 0.05);
  const hinweisMass = hinweis.scale.clone();
  scene.add(hinweis);
  const hinweis2 = hinweisSprite(["Von vorn siehst du nur einen Kreis.", "Im Seitenblick siehst du die Schraube."], 0.0075);
  hinweis2.visible = false;
  const hinweis2Mass = hinweis2.scale.clone();
  scene.add(hinweis2);

  // ---- Zustand → Szene
  let cum = new Float32Array(2);
  let laenge = 0;
  let phase = 0, phaseAlt = 0;

  const tFBasis = new Vector3();
  const tmpA = new Vector3(), tmpB = new Vector3(), tmpC = new Vector3();
  /** Index des ersten Punkts mit Weg ≥ s */
  const indexBei = (s: number): number => {
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid]! < s) lo = mid + 1; else hi = mid; }
    return lo;
  };

  const farben = () => {
    const f = FARBE[modus];
    B.hintergrund(f.bg);
    kern.stil(f.kern, f.kernA, f.additiv);
    hof.stil(f.hof, f.hofA, f.additiv);
    glasStil(glasMat, modus === "real" ? { deckkraft: 0.04, rand: 0.4, farbe: 0xaed8ff } : { deckkraft: schemaSchraube() ? 0.07 : 0.16, rand: 0.12, farbe: 0x7a8da6 });
    homogenMat.opacity = schemaSchraube() ? 0.035 : 0.1;
    kupfer.color.setHex(ansichtId === "seite" ? KUPFER_SEITE : KUPFER_HELL); // Seitenblick: Wicklung hinter dem Strahl zurücknehmen
    kupfer.opacity = modus === "real" ? 1 : schraubeZeigen() ? 0.08 : 0.2;
    if (kupfer.transparent !== (modus !== "real")) { kupfer.transparent = modus !== "real"; kupfer.needsUpdate = true; } // OPAQUE-Define: Programm neu bauen
    for (const sp of spulen) sp.koerper.visible = modus === "real"; // Schema: nur der Wickelblock, vereinfacht
    umg.setSchema(modus === "schema");
    traeger.visible = modus === "real";
    schema.visible = modus === "schema";
    punkte.visible = modus === "real";
    skalaMat.map = modus === "real" ? skalaDunkel : skalaHell;
    skalaMat.needsUpdate = true;
    markenZeigen();
    teileText.forEach((t) => { t.material.color.setHex(modus === "real" ? 0xe6edf7 : 0x2c3442); });
    for (const pl of teilePlatten) { pl.material.color.setHex(modus === "real" ? 0x05080e : 0xf1f4f8); pl.material.opacity = modus === "real" ? 0.72 : 0.85; }
    vglMat.color.setHex(modus === "real" ? 0xcfe8ff : 0x5b6b82);
    vglText.material.color.setHex(modus === "real" ? 0xcfe8ff : 0x3a4250);
    vglPlatte.material.color.setHex(modus === "real" ? 0x05080e : 0xf1f4f8);
    vglPlatte.material.opacity = modus === "real" ? 0.78 : 0.85;
    markenLegen();
    feldStil();
  };

  const bahnZeichnen = () => {
    const f = FARBE[modus];
    const dick = modus === "schema" ? 1.7 : 1.4;
    const p = b.sichtbar ? b.punkte : [];
    const n = Math.floor(p.length / 3);
    // Restgas: Die Spirale läuft eng in sich zusammen, im Zentrum würden sich die leuchtenden Röhren zu einem hellen Fleck addieren. Darum wird die Spur zum Ende hin dünner.
    const duenn = (i: number) => { const t = i / Math.max(1, n); return z.restgas && t > 0.6 ? 1 - 0.65 * Math.min(1, (t - 0.6) / 0.4) : 1; };
    kern.setze(p, (i) => (0.0015 + 0.0011 * (i / Math.max(1, n))) * dick * duenn(i));
    hof.setze(p, (i) => (0.0055 + 0.0035 * (i / Math.max(1, n))) * dick * duenn(i));
    void f;
    // Bogenlänge für die laufenden Punkte
    cum = new Float32Array(Math.max(2, n));
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1]! + Math.hypot(p[i * 3]! - p[i * 3 - 3]!, p[i * 3 + 1]! - p[i * 3 - 2]!, p[i * 3 + 2]! - p[i * 3 - 1]!);
    laenge = n > 1 ? cum[n - 1]! : 0;
    // Auftreffpunkt
    if (b.sichtbar && b.trifft && b.ende !== "keins" && !b.geschlossen) {
      treffer.visible = true;
      treffer.position.set(b.trifft[0], b.trifft[1], b.trifft[2]);
      (treffer.material as MeshBasicMaterial).color.setHex(b.ende === "glas" ? 0x7dffb2 : 0xffb066);
    } else treffer.visible = false;
    // Vergleichskreis ohne Restgas
    vgl.visible = vglText.visible = vglPlatte.visible = false;
    if (z.restgas && b.sichtbar && b.B > 0) {
      const o = bahn({ ...z, restgas: false });
      const q = o.punkte, m = Math.floor(q.length / 3);
      if (o.typ === "kreis" && m > 2) {
        const schritt = Math.max(1, Math.ceil(m / MAX_VGL));
        let k = 0;
        for (let i = 0; i < m && k < MAX_VGL; i += schritt, k++) { vglPos[k * 3] = q[i * 3]!; vglPos[k * 3 + 1] = q[i * 3 + 1]!; vglPos[k * 3 + 2] = q[i * 3 + 2]!; }
        vglGeo.setDrawRange(0, k);
        (vglGeo.attributes.position as BufferAttribute).needsUpdate = true;
        vgl.visible = vglText.visible = vglPlatte.visible = true;
        vglRadius = o.r ?? 0.05;
      }
    }
  };

  const schemaZeichnen = () => {
    const sign = b.B >= 0 ? 1 : -1;
    const a = (z.winkel * Math.PI) / 180;
    // Feldlinien: Pfeilspitzen zeigen in Feldrichtung; ohne Feld ausgeblendet
    for (const k of kegel) { k.m.visible = Math.abs(b.B) > 1e-9 || z.I > 0; k.m.quaternion.setFromUnitVectors(UP, tmpA.copy(k.richtung).multiplyScalar(z.umgepolt ? -1 : 1)); }
    // B-Pfeil über den Spulen
    tmpB.set(0, 0, sign);
    // bei der Schraube unter dem Kolben, weit weg von der Bahn
    const bY = schemaSchraube() ? -0.105 : -0.065, bX = schemaSchraube() ? 0 : -0.072;
    pB.setze([bX, bY, -0.05 * sign], tmpB, 0.1, 1.1);
    tB.position.set(bX, schemaSchraube() ? bY - 0.002 : -0.043, (schemaSchraube() ? 0.066 : 0.062) * sign);
    pB.gruppe.visible = tB.visible = Math.abs(b.B) > 1e-9;
    // kleine Feldpfeile im Kolben
    FELDPFEILE.forEach(([fx, fy], i) => {
      const f = feldPfeile[i]!;
      f.setze([fx, fy, -0.03 * sign], tmpB, 0.06, 0.45);
      f.gruppe.visible = Math.abs(b.B) > 1e-9;
    });
    // v am Ausgang
    tmpA.set(Math.sin(a), 0, Math.cos(a));
    const hatStrahl = b.elektronen && b.sichtbar;
    pV.gruppe.visible = tV.visible = hatStrahl;
    pV.setze(K.austritt, tmpA, 0.04, 1.3);
    tV.position.set(K.austritt[0] + tmpA.x * 0.05, K.austritt[1] - 0.012, K.austritt[2] + tmpA.z * 0.05);
    // F_L und r an Punkten der Bahn (Viertel- und Dreiviertelkreis)
    const hatKreis = hatStrahl && b.r !== null && b.mitte !== null && b.typ !== "gerade";
    pF.gruppe.visible = tF.visible = linieR.mesh.visible = tR.visible = !!hatKreis;
    if (!hatKreis) return;
    const sa = Math.sin(a);
    const r = b.r!;
    const bei = (winkel: number): number | null => { const s = ((winkel * Math.PI) / 180) * r / sa; return s <= laenge ? indexBei(s) : null; };
    const iF = bei(90) ?? bei(45);
    if (iF === null) { pF.gruppe.visible = tF.visible = false; }
    else {
      const px = b.punkte[iF * 3]!, py = b.punkte[iF * 3 + 1]!, pz = b.punkte[iF * 3 + 2]!;
      const vx = b.richtungen[iF * 3]!, vy = b.richtungen[iF * 3 + 1]!;
      // F = −e·v×B  (B nur in z)  → Richtung (−vy·B, vx·B, 0)
      tmpA.set(-vy * sign, vx * sign, 0).normalize();
      const len = Math.min(0.04, r * 0.8);
      pF.setze([px, py, pz], tmpA, len, 1.3);
      // Schild neben dem Pfeil, in Bahnrichtung versetzt (nicht über die Marken in der Kreismitte)
      const vl = Math.hypot(vx, vy) || 1;
      // bei der Schraube hinter die Pfeilspitze, weg vom Start der Bahn (Kanone und v)
      const dl = schemaSchraube() ? len + 0.026 : -0.03;
      tF.position.set(px + tmpA.x * dl + (vx / vl) * 0.004, py + tmpA.y * dl + (vy / vl) * 0.004, pz);
      tFBasis.copy(tF.position);
    }
    const iR = bei(225) ?? bei(135);
    if (iR === null || b.typ === "schraube") { linieR.mesh.visible = tR.visible = false; }
    else {
      const px = b.punkte[iR * 3]!, py = b.punkte[iR * 3 + 1]!, pz = b.punkte[iR * 3 + 2]!;
      tmpB.set(b.mitte![0], b.mitte![1], pz);
      tmpC.set(px, py, pz);
      // Linie endet kurz vor der Bahn (kein Streifen an Marken und Schildern vorbei), das r steht mit Abstand seitlich neben der Linie, nach links weg von den Marken
      const dx = tmpC.x - tmpB.x, dy = tmpC.y - tmpB.y, dn = Math.hypot(dx, dy) || 1;
      tmpC.set(tmpB.x + dx * 0.9, tmpB.y + dy * 0.9, pz);
      linieR.setze(tmpB, tmpC, 1.5);
      let nx = -dy / dn, ny = dx / dn;
      if (nx > 0) { nx = -nx; ny = -ny; }
      tR.position.set((tmpB.x + tmpC.x) / 2 + nx * 0.011, (tmpB.y + tmpC.y) / 2 + ny * 0.011, pz);
    }
  };

  const zustandAnwenden = () => {
    kanone.rotation.y = ((z.winkel - 90) * Math.PI) / 180;
    kn.heizen(z.heizung);
    heizlicht.intensity = z.heizung ? 0.3 : 0;
    // Marken gehören zum Kreis (α = 90°): bei der Schraube würden sie nur stören
    const zeigeMarken = z.winkel >= 80;
    for (const m of markenGruppe) m.visible = zeigeMarken;
    markenZeigen();
    bahnZeichnen();
    schemaZeichnen();
  };
  farben();
  zustandAnwenden();

  // ---- Physik-Schritt und Zeichnen
  const V_VIS = 0.32; // m/s (die Elektronen sind in Wirklichkeit 10⁷-mal schneller)
  B.beiSchritt((dt) => { phaseAlt = phase; phase += V_VIS * dt; if (laenge > 0 && phase >= laenge) { phase -= laenge; phaseAlt -= laenge; } });
  let uhr = 0;
  B.beiZeichnen((alpha, dt) => {
    uhr += dt;
    markenLegen();
    // Blick entlang des Feldes bei geradem Strahl: kurzer Hinweis im Bild
    const cp = B.camera.position;
    const laengs = Math.abs(cp.z) / cp.length();
    linienGruppe.visible = laengs < 0.9 && !schemaSchraube();
    achsGruppe.visible = z.winkel < 80;
    // F_L bei der Schraube: Von der Seite (Spulenachse waagerecht) zusätzlich nach rechts oben aus der Bahn rücken
    if (tF.visible && schemaSchraube()) tF.position.set(tFBasis.x, tFBasis.y + (laengs < 0.7 ? 0.008 : 0), tFBasis.z - (laengs < 0.7 ? 0.022 : 0));
    // Feld senkrecht zur Bildebene: Punkte (Feld auf den Betrachter zu) oder Kreuze (vom Betrachter weg)
    const hatFeld = Math.abs(b.B) > 1e-9;
    const symAn = hatFeld && laengs > 0.8;
    symGruppe.visible = symAn;
    if (symAn) { symMat.map = (b.B >= 0 ? 1 : -1) * cp.z > 0 ? texPunkt : texKreuz; symMat.needsUpdate = true; }
    for (const f of feldPfeile) f.gruppe.visible = hatFeld && !symAn && !schemaSchraube();
    const blickAchse = b.sichtbar && laengs > 0.96;
    hinweis.visible = blickAchse && z.winkel < 30;
    hinweis2.visible = blickAchse && z.winkel >= 30 && z.winkel < 80;
    const kh = Math.min(1.6, Math.max(0.8, cp.length() / 0.36));
    if (hinweis.visible) { hinweis.scale.set(hinweisMass.x * kh, hinweisMass.y * kh, 1); hinweis.position.set(0, 0.062, 0.05); }
    if (hinweis2.visible) { hinweis2.scale.set(hinweis2Mass.x * kh, hinweis2Mass.y * kh, 1); hinweis2.position.set(0, 0.062, 0.05); }
    if (modus === "real" && b.sichtbar && laenge > 0.01) {
      const p = b.punkte, m = Math.floor(p.length / 3);
      const ph = phaseAlt + (phase - phaseAlt) * alpha;
      for (let k = 0; k < NP; k++) {
        let s = (ph + (k * laenge) / NP) % laenge;
        if (s < 0) s += laenge;
        const i = Math.min(m - 1, Math.max(1, indexBei(s)));
        const t = (s - cum[i - 1]!) / Math.max(1e-9, cum[i]! - cum[i - 1]!);
        punktPos[k * 3] = p[i * 3 - 3]! + (p[i * 3]! - p[i * 3 - 3]!) * t;
        punktPos[k * 3 + 1] = p[i * 3 - 2]! + (p[i * 3 + 1]! - p[i * 3 - 2]!) * t;
        punktPos[k * 3 + 2] = p[i * 3 - 1]! + (p[i * 3 + 2]! - p[i * 3 - 1]!) * t;
      }
      (punktGeo.attributes.position as BufferAttribute).needsUpdate = true;
      punkte.visible = true;
    } else punkte.visible = false;
    if (treffer.visible) treffer.scale.setScalar(1 + 0.25 * Math.sin(uhr * 9));
  });

  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu); b = bahn(z); zustandAnwenden();
      // Schraubenbahn: Aufbau-Ansicht von der Seite (nur wenn der Betrachter nicht selbst gedreht hat)
      const soll = schraubeZeigen() ? AUFBAU_SCHRAUBE : AUFBAU_STANDARD;
      if (posen.aufbau !== soll) {
        posen.aufbau = soll;
        if (ansichtId === "aufbau" && !vomNutzerBewegt) B.setAnsicht("aufbau");
      }
      farben();
    },
    setModus(m) { if (m === modus) return; modus = m; farben(); bahnZeichnen(); schemaZeichnen(); },
    setAnsicht(id) { ansichtId = id; kupfer.color.setHex(id === "seite" ? KUPFER_SEITE : KUPFER_HELL); B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};

