// 3D-Szene des Gitterspektrometers (Goniometer): Spektrallampe (oder Glühlampe, Leuchtstoffröhre, LED, Sternlicht) mit Netzgerät, Spalt,
// Kollimator mit Linse, Drehtisch mit Strichgitter, Teilkreis mit Nonius und das Fernrohr auf dem Schwenkarm. Bei „Natriumdampf“ steht ein
// Brenner mit gelber Flamme im Strahlengang. Vom Gitter laufen die Strahlen der 1. und 2. Ordnung farbig zum Rand.
// Koordinaten: Tischplatte bei y = 0, Strahl in der Höhe AXH, das Gitter im Ursprung, das Licht läuft entlang +x. Der Winkel α dreht zu −z.
import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, CatmullRomCurve3, TubeGeometry, Vector3, AdditiveBlending, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { spektralRgb } from "../kern/welle";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, kontaktschatten } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { alpha, lampeVon, linienWinkel, normalisiere, sichtLinien, type Lampe, type SpektroZustand } from "./physik";

const AXH = 0.09;
const X_LAMPE = -0.43, X_SPALT = -0.3, X_LINSE = -0.075;
/** Radius des Teilkreises und Höhe seiner Oberseite */
const R_KREIS = 0.135, Y_KREIS = 0.04;
const RAD = Math.PI / 180;
const FARBEN = { real: { bg: 0x0a0e15, strahl: 0.7 }, schema: { bg: 0xf1f4f8, strahl: 0.95 } };

const rgbHex = (nm: number): number => { const c = spektralRgb(nm * 1e-9); return new Color(c[0], c[1], c[2]).getHex(); };

/** Farbe, in der die Lampe mit bloßem Auge leuchtet */
function lampenFarbe(l: Lampe): number {
  if (l.id === 0) return 0xe0609a;
  if (l.id === 2) return 0xffb52e;
  if (l.id === 3) return 0xb9e8e0;
  if (l.id === 4) return 0xff5a3a;
  if (l.id === 1 || l.id === 8) return 0xffd9b0;
  if (l.id === 10) return 0xb6b0ff;
  return 0xfff3d8;
}

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: SpektroZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  let ansichtId = opts.ansicht;
  let bewegt = false;

  const posen = (): Record<string, Pose> => {
    const a = alpha(z) * RAD;
    return {
      aufbau: { az: -6, el: 34, dist: 0.9, ziel: [-0.13, 0.04, -0.05], schmal: 1.25, schmalQuer: 1.12 },
      skala: { az: 0, el: 72, dist: 0.3, ziel: [R_KREIS * 0.9 * Math.cos(a), Y_KREIS, -R_KREIS * 0.9 * Math.sin(a)], schmal: 1.1 },
    };
  };
  const POSEN = posen();
  const B = baueBuehne(host, {
    label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.15, 1.8],
    onBewegt: (b) => { bewegt = b; opts.onBewegt(b); }, onVerloren: opts.onVerloren,
  });
  const { scene } = B;
  B.hintergrund(FARBEN[modus].bg);
  const umg = umgebung(B, { schemaStaerke: 0.45 });
  scene.add(hemisphaerenlicht());
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(-0.4, 1, 0.8);
  scene.add(sonne);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const detail = new Group();
  scene.add(detail);

  const eloxal = bs.material("sp:eloxal", () => new MeshStandardMaterial({ color: 0x1c1f26, metalness: 0.7, roughness: 0.45 }));
  const messing = ms.messing;
  const alu = ms.alu;
  const linseMat = bs.material("sp:linse", () => new MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }));
  const mesh = (key: string, geo: () => BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, z0 = 0, eltern: Group | typeof scene = scene): Mesh => {
    const m = new Mesh(bs.geometrie(`sp:${key}`, geo), mat);
    m.position.set(x, y, z0);
    eltern.add(m);
    return m;
  };
  /** Zylinder mit der Achse entlang x */
  const zylX = (r: number, l: number, offen = false) => new CylinderGeometry(r, r, l, bs.seg(24, 16), 1, offen).rotateZ(-Math.PI / 2);
  const stange = (key: string, x: number, bis: number, r = 0.004, z0 = 0, eltern: Group | typeof scene = scene) => {
    mesh(`stange:${key}`, () => new CylinderGeometry(r, r, bis, 12), alu, x, bis / 2, z0, eltern);
    mesh(`fuss:${key}`, () => new CylinderGeometry(0.018, 0.021, 0.008, 24), eloxal, x, 0.004, z0, eltern);
  };

  // ---- Labortisch
  mesh("tisch", () => fasenQuader(0.84, 0.016, 0.52, 0.003), ms.holz, -0.14, -0.008, -0.08);
  const schatten = kontaktschatten(bs, 0.7, 0.3, 0.55);
  schatten.position.set(-0.14, 0.0006, -0.04);
  detail.add(schatten);

  // ---- Lampen
  const lampen = new Group();
  lampen.position.set(X_LAMPE, 0, 0);
  scene.add(lampen);
  const leuchtMat = new MeshBasicMaterial({ color: 0xffd0a0 });
  const hofMat = new MeshBasicMaterial({ color: 0xffd0a0, transparent: true, opacity: 0.18, blending: AdditiveBlending, depthWrite: false });
  // Netzgerät hinter der Lampe mit zwei Kabeln
  mesh("netz", () => fasenQuader(0.1, 0.06, 0.08, 0.004), ms.blech(0x3b4658), -0.01, 0.03, -0.11, lampen);
  mesh("netz-knopf", () => new CylinderGeometry(0.009, 0.009, 0.008, 20).rotateX(Math.PI / 2), ms.kunststoffSchwarz, -0.03, 0.035, -0.066, lampen);
  mesh("netz-led", () => new SphereGeometry(0.0035, 10, 8), new MeshBasicMaterial({ color: 0x5bff6a }), 0.02, 0.04, -0.069, lampen);
  const kabel = (key: string, punkte: Vector3[], farbe: number) => mesh(`kabel:${key}`, () => new TubeGeometry(new CatmullRomCurve3(punkte, false, "centripetal"), 32, 0.0022, 6, false), ms.isolierung(farbe), 0, 0, 0, lampen);
  kabel("rot", [new Vector3(-0.02, 0.055, -0.07), new Vector3(-0.03, 0.16, -0.05), new Vector3(0, AXH + 0.062, 0)], 0xa0302a);
  kabel("schwarz", [new Vector3(0.02, 0.055, -0.07), new Vector3(0.045, 0.05, -0.03), new Vector3(0, AXH - 0.062, 0)], 0x15171c);

  // Spektralröhre: dünne Kapillare zwischen zwei Elektrodengefäßen, in einer Halterung
  const rohr = new Group();
  lampen.add(rohr);
  mesh("kapillare", () => new CylinderGeometry(0.0035, 0.0035, 0.06, 12), leuchtMat, 0, AXH, 0, rohr);
  mesh("hof", () => new CylinderGeometry(0.009, 0.009, 0.058, 16, 1, true), hofMat, 0, AXH, 0, rohr);
  for (const s of [1, -1]) {
    mesh("elektrode", () => new CylinderGeometry(0.0095, 0.0095, 0.022, 20), bs.material("sp:glas", () => new MeshStandardMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2 })), 0, AXH + s * 0.041, 0, rohr);
    mesh("kappe", () => new CylinderGeometry(0.0105, 0.0105, 0.008, 20), messing, 0, AXH + s * 0.056, 0, rohr);
  }
  stange("lampe", -0.004, AXH - 0.06, 0.005, 0.022, rohr);
  mesh("klemme", () => fasenQuader(0.012, 0.012, 0.03, 0.002), alu, -0.004, AXH - 0.056, 0.012, rohr);

  const birne = new Group();
  lampen.add(birne);
  mesh("glaskolben", () => new SphereGeometry(0.028, 24, 18), bs.material("sp:kolben", () => new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05 })), 0, AXH, 0, birne);
  mesh("wendel", () => new TorusGeometry(0.008, 0.0016, 8, 24), leuchtMat, 0, AXH, 0, birne).rotation.y = Math.PI / 2;
  mesh("sockel", () => new CylinderGeometry(0.012, 0.012, 0.02, 20), messing, 0, AXH - 0.035, 0, birne);
  stange("birne", 0, AXH - 0.045, 0.006, 0, birne);

  const leuchtroehre = new Group();
  lampen.add(leuchtroehre);
  mesh("leuchtrohr", () => new CylinderGeometry(0.014, 0.014, 0.12, 24), leuchtMat, 0, AXH, 0, leuchtroehre);
  for (const s of [1, -1]) mesh("leuchtkappe", () => new CylinderGeometry(0.0155, 0.0155, 0.012, 24), eloxal, 0, AXH + s * 0.064, 0, leuchtroehre);
  stange("leucht", -0.004, AXH - 0.07, 0.005, 0.026, leuchtroehre);

  const led = new Group();
  lampen.add(led);
  mesh("led-platine", () => fasenQuader(0.006, 0.03, 0.03, 0.001), ms.blech(0x1f5a3a), -0.004, AXH, 0, led);
  mesh("led-dome", () => new SphereGeometry(0.007, 16, 12), leuchtMat, 0, AXH, 0, led);
  stange("led", -0.004, AXH - 0.016, 0.005, 0, led);

  // Sternlicht: ein Lichtleiter von einem Fernrohr auf dem Dach endet in einer Fassung
  const stern = new Group();
  lampen.add(stern);
  mesh("faser-fassung", () => zylX(0.012, 0.03), eloxal, -0.015, AXH, 0, stern);
  mesh("faser-ende", () => new CircleGeometry(0.0045, 16).rotateY(Math.PI / 2), leuchtMat, 0.0005, AXH, 0, stern);
  mesh("faser", () => new TubeGeometry(new CatmullRomCurve3([new Vector3(-0.03, AXH, 0), new Vector3(-0.08, AXH + 0.02, 0.01), new Vector3(-0.1, 0.012, 0.06), new Vector3(-0.2, 0.008, 0.1)]), 48, 0.0035, 8), ms.isolierung(0x2a6fb8), 0, 0, 0, stern);
  stange("faser", -0.015, AXH - 0.012, 0.005, 0, stern);

  // ---- Natriumflamme
  const flamme = new Group();
  flamme.position.set(-0.365, 0, 0);
  scene.add(flamme);
  mesh("brenner", () => new CylinderGeometry(0.007, 0.007, 0.055, 16), messing, 0, 0.03, 0, flamme);
  mesh("brennerfuss", () => new CylinderGeometry(0.022, 0.028, 0.008, 24), eloxal, 0, 0.004, 0, flamme);
  const flammeMat = new MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false });
  mesh("flamme", () => new ConeGeometry(0.013, 0.06, 20, 1, true), flammeMat, 0, 0.09, 0, flamme);
  mesh("flamme-kern", () => new ConeGeometry(0.006, 0.034, 12, 1, true), flammeMat, 0, 0.077, 0, flamme);

  // ---- Spalt, Kollimator mit Linse
  stange("spalt", X_SPALT, AXH - 0.026);
  for (const s of [1, -1]) mesh("spaltbacke", () => fasenQuader(0.005, 0.05, 0.022, 0.001), eloxal, X_SPALT, AXH, s * 0.0118);
  const kollLang = X_LINSE - (X_SPALT + 0.012);
  mesh("kollimator", () => zylX(0.022, kollLang, true), bs.material("sp:tubus", () => new MeshStandardMaterial({ color: 0x23262e, metalness: 0.6, roughness: 0.4, side: DoubleSide, transparent: true, opacity: 0.62 })), X_SPALT + 0.012 + kollLang / 2, AXH, 0);
  for (const x of [X_SPALT + 0.012, X_LINSE]) mesh("kollring", () => new TorusGeometry(0.023, 0.003, 10, 32).rotateY(Math.PI / 2), messing, x, AXH, 0);
  mesh("linse", () => new CircleGeometry(0.021, 32).rotateY(Math.PI / 2), linseMat, X_LINSE, AXH, 0);
  stange("koll", -0.19, AXH - 0.022);

  // ---- Drehtisch, Teilkreis (Grad 0 bis 60) und Gitter
  const teil = bs.textur("sp:teilkreis", () => {
    const n = 1024, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    g.fillStyle = "#b9bec6"; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = "#14181f"; g.fillStyle = "#14181f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 30px system-ui, sans-serif";
    for (let i = -10; i <= 140; i++) {
      const w = (i * 0.5) * RAD;
      if (i < 0 || i > 120) continue;
      const lang = i % 10 === 0 ? 58 : i % 2 === 0 ? 40 : 26;
      g.lineWidth = i % 10 === 0 ? 3.5 : 2;
      g.beginPath();
      g.moveTo(n / 2 + 500 * Math.cos(w), n / 2 - 500 * Math.sin(w));
      g.lineTo(n / 2 + (500 - lang) * Math.cos(w), n / 2 - (500 - lang) * Math.sin(w));
      g.stroke();
      if (i % 20 === 0) {
        g.save(); g.translate(n / 2 + 410 * Math.cos(w), n / 2 - 410 * Math.sin(w)); g.rotate(Math.PI / 2 - w); g.fillText(String(i / 2), 0, 0); g.restore();
      }
    }
    return ms.canvasTextur(c, { farbe: true });
  });
  mesh("kreis-rand", () => new CylinderGeometry(R_KREIS, R_KREIS, 0.01, bs.seg(96, 56)), alu, 0, Y_KREIS - 0.0052, 0);
  mesh("kreis", () => new CircleGeometry(R_KREIS - 0.001, bs.seg(96, 56)).rotateX(-Math.PI / 2), bs.material("sp:kreis", () => new MeshStandardMaterial({ map: teil, roughness: 0.55, metalness: 0.3 })), 0, Y_KREIS + 0.0002, 0);
  mesh("saeule", () => new CylinderGeometry(0.03, 0.045, Y_KREIS - 0.01, 32), eloxal, 0, (Y_KREIS - 0.01) / 2, 0);
  mesh("tischchen", () => new CylinderGeometry(0.036, 0.036, 0.008, 40), messing, 0, Y_KREIS + 0.008, 0);
  mesh("gitterfuss", () => fasenQuader(0.012, 0.012, 0.05, 0.002), eloxal, 0, Y_KREIS + 0.018, 0);
  for (const s of [1, -1]) mesh("gitterholm", () => fasenQuader(0.004, 0.06, 0.004, 0.0008), eloxal, 0, AXH + 0.005, s * 0.021);
  mesh("gitterleiste", () => fasenQuader(0.004, 0.004, 0.046, 0.0008), eloxal, 0, AXH + 0.036, 0);
  mesh("gitter", () => new PlaneGeometry(0.038, 0.05).rotateY(Math.PI / 2), bs.material("sp:gitter", () => new MeshBasicMaterial({ color: 0xaadcff, transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false })), 0, AXH + 0.004, 0);

  // ---- Fernrohr auf dem Schwenkarm mit Nonius
  const arm = new Group();
  scene.add(arm);
  mesh("armleiste", () => fasenQuader(0.17, 0.006, 0.022, 0.001), eloxal, 0.11, Y_KREIS + 0.0105, 0, arm);
  const nonTex = bs.textur("sp:nonius", () => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#d9dee6"; g.fillRect(0, 0, 256, 64);
    g.fillStyle = "#14181f";
    for (let i = 0; i <= 10; i++) g.fillRect(18 + i * 22, 0, 3, i % 5 === 0 ? 44 : 28);
    g.font = "600 18px system-ui, sans-serif"; g.textAlign = "center";
    g.fillText("0", 19, 62); g.fillText("5", 129, 62); g.fillText("10", 239, 62);
    return ms.canvasTextur(c, { farbe: true });
  });
  // Nonius: flaches Plättchen am Rand des Teilkreises, quer zum Arm
  // Rohr und Okular als eigene Gruppe: Beim Blick auf den Teilkreis würden sie die Skala verdecken
  const rohrTeile = new Group();
  arm.add(rohrTeile);
  const non = mesh("nonius", () => new PlaneGeometry(0.036, 0.009).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), bs.material("sp:nonius", () => new MeshBasicMaterial({ map: nonTex })), R_KREIS - 0.02, Y_KREIS + 0.0142, 0, arm);
  non.renderOrder = 3;
  stange("tele", 0.15, AXH - 0.016, 0.005, 0, rohrTeile);
  mesh("tele-rohr", () => zylX(0.016, 0.13), eloxal, 0.145, AXH, 0, rohrTeile);
  mesh("tele-objektiv", () => zylX(0.021, 0.022), messing, 0.082, AXH, 0, rohrTeile);
  mesh("tele-glas", () => new CircleGeometry(0.018, 28).rotateY(-Math.PI / 2), linseMat, 0.0708, AXH, 0, rohrTeile);
  mesh("okular", () => zylX(0.01, 0.035), messing, 0.225, AXH, 0, rohrTeile);
  mesh("augenmuschel", () => zylX(0.014, 0.008), ms.gummi, 0.246, AXH, 0, rohrTeile);
  mesh("feintrieb", () => new CylinderGeometry(0.012, 0.012, 0.01, 24).rotateX(Math.PI / 2), messing, 0.168, Y_KREIS + 0.01, 0.02, arm);
  mesh("armzeiger", () => new BoxGeometry(0.03, 0.001, 0.0012), new MeshBasicMaterial({ color: 0xd23b2f }), R_KREIS - 0.002, Y_KREIS + 0.0142, 0, arm);

  // ---- Strahlen
  const zuGitter = new Roehre(2, 0xffffff, 0.8);
  const buendel = new Roehre(3, 0xffffff, 0.45);
  scene.add(zuGitter.mesh, buendel.mesh);
  const POOL = 44;
  const strahlen: Roehre[] = Array.from({ length: POOL }, () => { const r = new Roehre(2, 0xffffff, 0.5); scene.add(r.mesh); return r; });

  const schild = (text: string, x: number, y: number, z0 = 0, eltern: Group | typeof scene = scene): Sprite => {
    const s = beschriftung([{ text }], 0.022);
    s.position.set(x, y, z0);
    eltern.add(s);
    return s;
  };
  const namen = [
    schild("Lampe", X_LAMPE, AXH + 0.1), schild("Spalt", X_SPALT, AXH + 0.06), schild("Kollimator", X_LINSE - 0.08, AXH + 0.07), schild("Gitter", 0, AXH + 0.075),
    schild("Fernrohr", 0.19, AXH + 0.05, 0, arm), schild("Teilkreis", -0.02, Y_KREIS + 0.01, R_KREIS + 0.03),
  ];
  const namFlamme = schild("Natriumflamme", -0.365, AXH + 0.085);
  const namStern = schild("vom Sternfernrohr", X_LAMPE - 0.06, AXH + 0.03, 0.08);
  const tAlpha = beschriftung([{ text: "α", kursiv: true }], 0.03);
  scene.add(tAlpha);
  const nullAchse = new Roehre(2, 0x8a93a3, 0.9);
  const zeiger = new Roehre(2, 0xd23b2f, 0.9);
  const bogen = new Roehre(24, 0xd23b2f, 0.9);
  scene.add(nullAchse.mesh, zeiger.mesh, bogen.mesh);

  const anwenden = () => {
    const l = lampeVon(z);
    const a = alpha(z) * RAD;
    const f = FARBEN[modus];
    const schema = modus === "schema";
    const farbe = lampenFarbe(l);
    leuchtMat.color.setHex(farbe); hofMat.color.setHex(farbe);
    rohr.visible = [0, 1, 2, 3, 4, 8, 10].includes(l.id);
    birne.visible = l.id === 5;
    leuchtroehre.visible = l.id === 6;
    led.visible = l.id === 7;
    stern.visible = l.id === 9;
    namStern.visible = l.id === 9;
    flamme.visible = namFlamme.visible = z.dampf;
    arm.rotation.y = a;
    rohrTeile.visible = ansichtId !== "skala";
    namen[5]!.visible = ansichtId === "aufbau";
    for (const [i, s] of namen.entries()) if (i !== 5) s.visible = ansichtId === "aufbau";
    if (ansichtId !== "aufbau") namFlamme.visible = namStern.visible = false;
    for (const s of [...namen, namFlamme, namStern, tAlpha]) s.material.color.setHex(schema ? 0x1c2733 : 0xdbe4f0);

    // Licht: Lampe → Spalt → Linse → Gitter
    const dick = schema ? 1.5 : 1;
    zuGitter.setze([X_LINSE, AXH, 0, 0, AXH, 0], () => 0.0055);
    zuGitter.stil(farbe, f.strahl * 0.55, !schema);
    buendel.setze([X_LAMPE + 0.012, AXH, 0, X_SPALT, AXH, 0, X_LINSE, AXH, 0], (i) => (i === 0 ? 0.0028 : i === 1 ? 0.0014 : 0.012) * dick);
    buendel.stil(farbe, f.strahl * 0.4, !schema);

    // Strahlen vom Gitter: Linien der 1. und 2. Ordnung (breite Spektren als Fächer der 1. Ordnung), bis zum Rand hinter dem Teilkreis
    let n = 0;
    const strahl = (grad: number, hex: number, deck: number, dicke: number) => {
      if (n >= POOL) return;
      const w = grad * RAD, laenge = 0.21;
      const r = strahlen[n++]!;
      r.setze([0.002, AXH, 0, laenge * Math.cos(w), AXH, -laenge * Math.sin(w)], () => dicke * dick);
      r.stil(hex, deck, !schema);
    };
    strahl(0, farbe, f.strahl * 0.5, 0.0012);
    if (l.kontinuum || l.baender) {
      for (let nm = 400; nm <= 700; nm += 12) {
        const hell = l.kontinuum ? 1 : (l.baender ?? []).reduce((s, b) => s + b.hell * Math.exp(-((nm - b.nm) ** 2) / (2 * b.sigma ** 2)), 0);
        const w = linienWinkel(z, nm, 1);
        const dunkel = [...(l.dunkel ?? []), ...(z.dampf ? [589.3] : [])].some((d) => Math.abs(d - nm) < 7);
        if (w !== null && hell > 0.1 && !dunkel) strahl(w, rgbHex(nm), Math.min(1, hell) * f.strahl * 0.55, 0.0016);
      }
    }
    for (const k of [1, 2]) for (const s of sichtLinien(z, k)) if (s.winkel <= 62) strahl(s.winkel, rgbHex(s.nm), Math.min(1, 0.3 + s.hell * 0.7) * f.strahl * (k === 1 ? 1 : 0.6), 0.001);
    for (let i = n; i < POOL; i++) strahlen[i]!.mesh.visible = false;

    // Winkel α: Achse, Zeiger und Bogen über dem Teilkreis
    const yw = Y_KREIS + 0.017, rb = 0.075;
    nullAchse.setze([0, yw, 0, R_KREIS, yw, 0], () => 0.0005 * dick);
    zeiger.setze([0, yw, 0, R_KREIS * Math.cos(a), yw, -R_KREIS * Math.sin(a)], () => 0.0006 * dick);
    const pts: number[] = [];
    for (let i = 0; i < 24; i++) { const w = (a * i) / 23; pts.push(rb * Math.cos(w), yw, -rb * Math.sin(w)); }
    if (a > 0.02) bogen.setze(pts, () => 0.0006 * dick); else bogen.mesh.visible = false;
    for (const r of [nullAchse, zeiger, bogen]) r.stil(r === nullAchse ? 0x8a93a3 : 0xd23b2f, 0.95, false);
    tAlpha.visible = a > 0.12 && ansichtId === "aufbau";
    tAlpha.position.set(rb * 1.25 * Math.cos(a / 2), yw + 0.006, -rb * 1.25 * Math.sin(a / 2));

    Object.assign(POSEN, posen());
    if (!bewegt) B.setAnsicht(ansichtId);
  };

  const farben = () => {
    B.hintergrund(FARBEN[modus].bg);
    umg.setSchema(modus === "schema");
    detail.visible = modus === "real";
  };
  farben();
  anwenden();

  // Die Flamme flackert leicht
  let t = 0;
  B.beiZeichnen((_a, dt) => {
    if (!flamme.visible) return;
    t += dt;
    const k = 1 + 0.06 * Math.sin(t * 17) + 0.04 * Math.sin(t * 31);
    flamme.children.filter((c) => (c as Mesh).material === flammeMat).forEach((c) => c.scale.set(1, k, 1));
  });

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); anwenden(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); anwenden(); },
    setAnsicht(id) { ansichtId = id; bewegt = false; B.setAnsicht(id); anwenden(); },
    zuruecksetzen() { bewegt = false; B.zuruecksetzen(); },
    dispose() { B.dispose(); },
  };
};
