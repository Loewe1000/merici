// 3D-Szene des Gitterspektrometers (Goniometer): Spektrallampe (oder Glühlampe, Leuchtstoffröhre, LED, Sternlicht) mit Netzgerät, Spalt,
// Kollimator mit Linse, Drehtisch mit Strichgitter, Teilkreis mit Nonius und das Fernrohr auf dem Schwenkarm. Bei „Natriumdampf“ steht ein
// Brenner mit gelber Flamme im Strahlengang. Vom Gitter laufen die Strahlen der 1. und 2. Ordnung farbig zum Rand.
// Koordinaten: Tischplatte bei y = 0, Strahl in der Höhe AXH, das Gitter im Ursprung, das Licht läuft entlang +x. Der Winkel α dreht zu −z.
import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3, AdditiveBlending, type Object3D, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { spektralRgb } from "../kern/welle";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, buchse, drehkoerper, kabel, rundQuader, verbinde } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { drehknopf, gehaeuse, kippschalter } from "../ui/laborteile";
import { materialSatz, type IsolierFarbe } from "../ui/material";
import { leitung, ring, sammler, walze, kasten, type Kleinteil } from "../ui/optikteile";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { alpha, lampeVon, linienWinkel, normalisiere, sichtLinien, type Lampe, type SpektroZustand } from "./physik";
import { AXH, R_KREIS, X_LINSE, X_SPALT, Y_KREIS, brenner, dreifuss, fernrohr, fuss, gittertisch, halter, kollimator, schirm, schwenkarm, type Stoffe } from "./teile";

const X_LAMPE = -0.43;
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
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  // Holztisch im abgedunkelten Raum, die Platte liegt bei y = 0
  const lab = labor(B, { licht: "gedimmt", helligkeit: 0.82, tisch: { art: "holz", breite: 0.94, tiefe: 0.58, x: -0.14, z: -0.06 }, radius: 0.4, mitte: [-0.13, 0.03, -0.04] });
  const detail = new Group();
  scene.add(detail);
  // Im Schema statt des Holztischs eine schlichte helle Platte
  const schemaPlatte = new Mesh(bs.geometrie("sp:schemaplatte", () => rundQuader(0.84, 0.012, 0.5, 0.002, 1).translate(-0.14, -0.006, -0.06)),
    bs.material("sp:schemaplatte", () => new MeshStandardMaterial({ color: 0xc9d0d9, roughness: 0.75, metalness: 0 })));
  scene.add(schemaPlatte);
  /** Reine Zierde an den Geräten (Schrauben, Schlitze, Schalter): im Schema weg */
  const zierde: Object3D[] = [];

  const eloxal = bs.material("sp:eloxal", () => new MeshStandardMaterial({ color: 0x2b313c, metalness: 0.7, roughness: 0.38, envMapIntensity: 1.8 }));
  const messing = ms.messing;
  const alu = ms.alu;
  const w: Stoffe = { guss: ms.guss, eloxal, schwarz: ms.kunststoffSchwarz, chrom: ms.chrom, alu, messing, gummi: ms.gummi };
  const kleinteile: Kleinteil[] = [];
  /** Feste Teile je Werkstoff zusammenfassen und in die Gruppe legen */
  const bauen = (name: string, ziel: Group, f: (s: ReturnType<typeof sammler>) => void) => {
    const s = sammler(bs, `sp:${name}`, kleinteile);
    f(s);
    s.fertig(ziel);
  };
  const gruppe = (eltern: Group | typeof scene = scene) => { const g = new Group(); eltern.add(g); return g; };
  const linseMat = bs.material("sp:linse", () => new MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }));
  const glas = bs.material("sp:glas", () => new MeshStandardMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.35, roughness: 0.08, metalness: 0.2, depthWrite: false, envMapIntensity: 2 }));
  const mesh = (key: string, geo: () => BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, z0 = 0, eltern: Group | typeof scene = scene): Mesh => {
    const m = new Mesh(bs.geometrie(`sp:${key}`, geo), mat);
    m.position.set(x, y, z0);
    eltern.add(m);
    return m;
  };
  /** Zylinder mit der Achse entlang x */
  const zylX = (r: number, l: number, offen = false) => new CylinderGeometry(r, r, l, bs.seg(32, 20), 1, offen).rotateZ(-Math.PI / 2);
  const schattenFleck = (x: number, z0: number, b: number, t: number, staerke = 0.5) => {
    const s = standschatten(bs, b, t, 0, staerke);
    s.position.x = x; s.position.z = z0;
    detail.add(s);
  };
  schattenFleck(-0.02, 0, 0.3, 0.2, 0.5);
  schattenFleck(X_LAMPE, 0, 0.05, 0.05);

  // ---- Lampen
  const lampen = new Group();
  lampen.position.set(X_LAMPE, 0, 0);
  scene.add(lampen);
  const leuchtMat = new MeshBasicMaterial({ color: 0xffd0a0 });
  const hofMat = new MeshBasicMaterial({ color: 0xffd0a0, transparent: true, opacity: 0.18, blending: AdditiveBlending, depthWrite: false });

  // Vorschaltgerät (Hochspannung) hinter der Lampe: Gehäuse mit Buchsen, Drehknopf, Schalter und Kontrollleuchte
  const NETZ_X = -0.004, NETZ_Z = -0.215;
  const netz = gruppe(lampen);
  netz.position.set(NETZ_X, 0, NETZ_Z);
  const geh = gehaeuse(bs, { breite: 0.085, hoehe: 0.055, tiefe: 0.06, farbe: 0x40506a, front: 0x7d8590, schlitze: false });
  netz.add(geh.gruppe);
  zierde.push(...geh.gruppe.children.filter((c) => (c as Mesh).material === ms.chrom));
  const schlitze = new Mesh(bs.geometrie("sp:netzschlitze", () => verbinde([-3, -2, -1, 0, 1, 2, 3].map((i) => rundQuader(0.0024, 0.0008, 0.03, 0.0003, 1).translate(i * 0.0064, 0.0551, -0.005)))), ms.gummi);
  const knopf = drehknopf(bs, 0.0085);
  knopf.position.set(-0.019, 0.037, geh.vorn);
  const schalter = kippschalter(bs, 0.0085);
  schalter.gruppe.position.set(0.011, 0.037, geh.vorn);
  netz.add(knopf, schalter.gruppe, schlitze);
  zierde.push(schalter.gruppe, schlitze);
  mesh("netz-led", () => new SphereGeometry(0.0032, 12, 8), new MeshBasicMaterial({ color: 0x5bff6a }), 0.028, 0.037, geh.vorn, netz);
  const BUCHSE_Y = 0.016, BUCHSE_X = 0.018;
  const setzeBuchse = (farbe: IsolierFarbe, x: number, y: number, z0: number, ziel: Group, vor: boolean) => {
    const b = buchse(bs, farbe);
    b.position.set(x, y, z0);
    if (!vor) b.rotation.y = Math.PI;
    ziel.add(b);
  };
  setzeBuchse("rot", -BUCHSE_X, BUCHSE_Y, geh.vorn, netz, true);
  setzeBuchse("schwarz", BUCHSE_X, BUCHSE_Y, geh.vorn, netz, true);
  const netzSchatten = standschatten(bs, 0.085, 0.06, 0, 0.5);
  netzSchatten.position.x = X_LAMPE + NETZ_X; netzSchatten.position.z = NETZ_Z;
  detail.add(netzSchatten);

  /** Zwei Laborkabel vom Gerät zu den Buchsen an der Rückseite einer Lampe (Buchsengrund bei x, y, z0) */
  const anschluss = (ziel: Group, rot: readonly [number, number, number], schwarz: readonly [number, number, number], bogen = 0.026) => {
    for (const [farbe, [x, y, z0], seite] of [["rot", rot, -1], ["schwarz", schwarz, 1]] as const) {
      setzeBuchse(farbe, x, y, z0, ziel, false);
      const a = new Vector3(NETZ_X + seite * BUCHSE_X, BUCHSE_Y, NETZ_Z + geh.vorn + 0.0256), e = new Vector3(x, y, z0 - 0.0256);
      const aussen = seite * bogen;
      ziel.add(kabel(bs, a, e, farbe, {
        via: [new Vector3(a.x, a.y, a.z + 0.014), new Vector3(x + aussen, Math.max(0.008, y * 0.6), (a.z + e.z) / 2), new Vector3(x + aussen * 0.15, y, e.z - 0.02)],
        glatt: true, boden: 0, radius: 0.0022,
      }));
    }
  };

  // Spektralröhre: dünne Kapillare zwischen zwei Elektrodengefäßen, im Röhrenhalter mit Blendschirm
  const rohr = gruppe(lampen);
  mesh("kapillare", () => new CylinderGeometry(0.0035, 0.0035, 0.06, 12), leuchtMat, 0, AXH, 0, rohr);
  mesh("hof", () => new CylinderGeometry(0.009, 0.009, 0.058, 16, 1, true), hofMat, 0, AXH, 0, rohr);
  for (const s of [1, -1]) mesh("elektrode", () => new CylinderGeometry(0.0095, 0.0095, 0.022, 20), glas, 0, AXH + s * 0.041, 0, rohr);
  mesh("schirm", schirm, bs.material("sp:schirm", () => new MeshStandardMaterial({ color: 0x3a414d, metalness: 0.5, roughness: 0.5, side: DoubleSide })), 0, AXH, 0, rohr);
  bauen("rohr", rohr, (s) => {
    fuss(s, w, -0.029, -0.012, AXH + 0.07);
    s.teil(w.schwarz, ring(0.0042, 0.0072, 0.012), [-0.029, AXH, -0.012]);
    s.teil(w.schwarz, kasten(0.009, 0.01, 0.005, 0.001), [-0.0238, AXH, -0.0099], [0, -0.39, 0]);
    for (const q of [1, -1]) {
      s.teil(messing, walze(0.0105, 0.008, 24), [0, AXH + q * 0.054, 0]);
      s.teil(w.chrom, walze(0.0022, 0.006, 8), [0, AXH + q * 0.0605, 0]);
      halter(s, w, AXH + q * 0.064, 0.022);
      s.teil(w.schwarz, kasten(0.026, 0.012, 0.012, 0.002), [-0.021, AXH + q * 0.064, -0.012]);
    }
  });
  anschluss(rohr, [0, AXH + 0.064, -0.022], [0, AXH - 0.064, -0.022]);

  // Glühlampe in der Fassung: birnenförmiger Kolben mit Hals, der Rand des Glases schimmert
  const birne = gruppe(lampen);
  const kolbenMat = bs.material("sp:kolben", () => new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { farbe: { value: new Color(0xe4eeff) } },
    vertexShader: "varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 farbe; varying vec3 n; varying vec3 v; void main() { float r = 1.0 - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(farbe, 0.1 + 0.75 * r * r); }",
  }));
  const kolben = new Mesh(bs.geometrie("sp:glaskolben", () => drehkoerper([[0.0088, -0.031], [0.009, -0.024], [0.0125, -0.019], [0.021, -0.012], [0.0258, -0.003], [0.0265, 0.005], [0.0240, 0.014], [0.0175, 0.022], [0.009, 0.0268], [0, 0.028]], 32)), kolbenMat);
  kolben.position.y = AXH;
  birne.add(kolben);
  mesh("wendel", () => new TorusGeometry(0.008, 0.0018, 8, 24), leuchtMat, 0, AXH, 0, birne).rotation.y = Math.PI / 2;
  // weicher Hof ohne Rand: zur Mitte dicht, außen auslaufend
  const gluehMat = bs.material("sp:gluehhof", () => new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { farbe: { value: new Color(0xfff3d8) } },
    vertexShader: "varying vec3 n; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform vec3 farbe; varying vec3 n; varying vec3 v; void main() { float m = abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(farbe, 0.55 * m * m * m); }",
  }));
  const glueh = new Mesh(bs.geometrie("sp:gluehhof", () => new SphereGeometry(0.0235, 24, 16)), gluehMat);
  glueh.position.y = AXH;
  birne.add(glueh);
  zierde.push(glueh);
  bauen("birne", birne, (s) => {
    fuss(s, w, 0, 0, AXH - 0.054);
    for (const q of [1, -1]) s.teil(w.chrom, walze(0.0006, 0.03, 6), [0, AXH - 0.016, q * 0.006]);
    s.teil(messing, walze(0.0095, 0.011, 24), [0, AXH - 0.0355, 0]);
    for (const h of [-0.033, -0.038]) s.teil(messing, ring(0.0094, 0.0108, 0.002), [0, AXH + h, 0]);
    s.teil(w.schwarz, kasten(0.038, 0.018, 0.026, 0.004), [0, AXH - 0.049, 0]);
  });
  anschluss(birne, [-0.0092, AXH - 0.049, -0.013], [0.0092, AXH - 0.049, -0.013], 0.005);

  // Leuchtstoffröhre: heller Kern im Glasrohr, Metallkappen mit Kontaktstiften, in zwei Haltebügeln
  const leuchtroehre = gruppe(lampen);
  mesh("leuchtkern", () => new CylinderGeometry(0.0105, 0.0105, 0.112, 24), leuchtMat, 0, AXH, 0, leuchtroehre);
  mesh("leuchthuelle", () => new CylinderGeometry(0.0145, 0.0145, 0.112, 24, 1, true), glas, 0, AXH, 0, leuchtroehre);
  mesh("leuchthof", () => new CylinderGeometry(0.017, 0.017, 0.11, 24, 1, true), hofMat, 0, AXH, 0, leuchtroehre);
  bauen("leucht", leuchtroehre, (s) => {
    fuss(s, w, -0.004, -0.024, AXH + 0.079);
    for (const q of [1, -1]) {
      s.teil(w.alu, walze(0.0158, 0.013, 28), [0, AXH + q * 0.062, 0]);
      for (const x of [-0.0065, 0.0065]) s.teil(w.chrom, walze(0.0017, 0.0065, 8), [x, AXH + q * 0.0712, 0.004]);
      halter(s, w, AXH + q * 0.079, 0.03, 0.024);
    }
  });
  anschluss(leuchtroehre, [0, AXH + 0.079, -0.03], [0, AXH - 0.079, -0.03]);

  // Weiße LED auf der Platine mit Kühlkörper
  const led = gruppe(lampen);
  mesh("led-platine", () => rundQuader(0.004, 0.032, 0.032, 0.001, 1), ms.blech(0x1f5a3a), -0.003, AXH, 0, led);
  mesh("led-dome", () => new SphereGeometry(0.007, 16, 12), leuchtMat, 0, AXH, 0, led);
  bauen("led", led, (s) => {
    fuss(s, w, -0.008, 0, AXH - 0.03);
    s.teil(alu, kasten(0.006, 0.034, 0.034, 0.001), [-0.008, AXH, 0]);
    for (let i = -3; i <= 3; i++) s.teil(alu, kasten(0.012, 0.034, 0.0022, 0.0006), [-0.017, AXH, i * 0.005]);
    s.teil(w.schwarz, kasten(0.036, 0.016, 0.022, 0.003), [-0.008, AXH - 0.025, 0]);
  });
  anschluss(led, [-0.0172, AXH - 0.025, -0.011], [0.0012, AXH - 0.025, -0.011], 0.006);

  // Sternlicht: ein Lichtleiter von einem Fernrohr auf dem Dach endet in einer Fassung
  const stern = gruppe(lampen);
  mesh("faser-ende", () => new CircleGeometry(0.0045, 16).rotateY(Math.PI / 2), leuchtMat, 0.0006, AXH, 0, stern);
  bauen("stern", stern, (s) => {
    fuss(s, w, -0.015, 0, AXH - 0.017);
    s.teil(eloxal, kasten(0.018, 0.008, 0.02, 0.002), [-0.015, AXH - 0.016, 0]);
    s.teil(eloxal, walze(0.012, 0.028, 28), [-0.016, AXH, 0], [0, 0, Math.PI / 2]);
    s.teil(messing, ring(0.0046, 0.0122, 0.004), [-0.002, AXH, 0], [0, 0, Math.PI / 2]);
    s.teil(w.chrom, walze(0.0065, 0.012, 16), [-0.036, AXH, 0], [0, 0, Math.PI / 2]);
    s.teil(w.gummi, walze(0.0048, 0.012, 14), [-0.047, AXH, 0], [0, 0, Math.PI / 2]);
  });
  // der Leiter fällt in einem weiten Bogen auf den Tisch und läuft über die linke Kante
  stern.add(leitung(bs, "sp:faser", [new Vector3(-0.052, AXH, 0), new Vector3(-0.09, AXH - 0.016, 0), new Vector3(-0.125, 0.018, -0.006), new Vector3(-0.158, 0.0045, -0.012), new Vector3(-0.182, 0.0035, -0.014), new Vector3(-0.195, -0.022, -0.015), new Vector3(-0.196, -0.09, -0.015)], ms.isolierung(0x2a6fb8), 0.0035));

  // ---- Natriumflamme über dem Gasbrenner
  const flamme = new Group();
  flamme.position.set(-0.365, 0, 0);
  scene.add(flamme);
  bauen("brenner", flamme, (s) => {
    brenner(s, w, ms.isolierung(0xe9e4d6));
    // Gashahn auf dem Tisch: Sockel, Säule, Schlaucholive zum Brenner und quergestellter Griff
    s.teil(w.guss, walze(0.017, 0.007, 24), [-0.009, 0.0035, -0.27]);
    s.teil(messing, walze(0.0075, 0.03, 20), [-0.009, 0.022, -0.27]);
    s.teil(messing, walze(0.0042, 0.018, 14), [-0.009, 0.024, -0.256], [Math.PI / 2, 0, 0]);
    s.teil(w.chrom, walze(0.0028, 0.008, 10), [-0.009, 0.04, -0.27]);
    s.teil(w.schwarz, kasten(0.026, 0.006, 0.007, 0.002), [-0.009, 0.046, -0.27]);
  });
  flamme.add(leitung(bs, "sp:gas", [new Vector3(0, 0.012, -0.028), new Vector3(0.004, 0.007, -0.048), new Vector3(0.012, 0.005, -0.09), new Vector3(0.003, 0.005, -0.15), new Vector3(-0.007, 0.008, -0.2), new Vector3(-0.009, 0.022, -0.23), new Vector3(-0.009, 0.024, -0.251)], ms.isolierung(0x9a5540), 0.0048));
  const flammeMat = new MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false });
  mesh("flamme", () => new ConeGeometry(0.013, 0.06, 20, 1, true), flammeMat, 0, 0.09, 0, flamme);
  mesh("flamme-kern", () => new ConeGeometry(0.006, 0.034, 12, 1, true), flammeMat, 0, 0.077, 0, flamme);

  // ---- Spektrometer: Dreifuß, Spalt und Kollimator mit Linse
  const geraet = gruppe();
  const stellschrauben = gruppe(geraet);
  zierde.push(stellschrauben);
  bauen("stellschrauben", stellschrauben, (deko) => bauen("geraet", geraet, (s) => { dreifuss(s, deko, w); kollimator(s, w); gittertisch(s, deko, w); }));
  const kollLang = X_LINSE - (X_SPALT + 0.012);
  mesh("kollimator", () => zylX(0.022, kollLang, true), bs.material("sp:tubus", () => new MeshStandardMaterial({ color: 0x2a2f39, metalness: 0.65, roughness: 0.3, side: DoubleSide, transparent: true, opacity: 0.6, envMapIntensity: 2 })), X_SPALT + 0.012 + kollLang / 2, AXH, 0);
  for (const x of [X_SPALT + 0.018, X_LINSE - 0.016]) mesh("kollring", () => new TorusGeometry(0.0224, 0.0018, 10, 32).rotateY(Math.PI / 2), messing, x, AXH, 0);
  mesh("linse", () => new CircleGeometry(0.021, 32).rotateY(Math.PI / 2), linseMat, X_LINSE, AXH, 0);

  // ---- Teilkreis (Grad 0 bis 60) und Gitter
  const teilkreis = (spuren: boolean) => bs.textur(`sp:teilkreis:${spuren}`, () => {
    const n = 1024, c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d")!;
    g.fillStyle = "#a9aeb6"; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, 2 * Math.PI); g.fill();
    // Drehspuren der gedrehten Metallscheibe
    for (let r = 20; spuren && r < n / 2; r += 5) {
      g.strokeStyle = r % 15 === 0 ? "rgba(255,255,255,0.08)" : "rgba(40,48,60,0.035)"; g.lineWidth = 1.5;
      g.beginPath(); g.arc(n / 2, n / 2, r, 0, 2 * Math.PI); g.stroke();
    }
    g.strokeStyle = "#14181f"; g.fillStyle = "#14181f"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 30px system-ui, sans-serif";
    for (let i = 0; i <= 120; i++) {
      const wi = (i * 0.5) * RAD;
      const lang = i % 10 === 0 ? 58 : i % 2 === 0 ? 40 : 26;
      g.lineWidth = i % 10 === 0 ? 3.5 : 2;
      g.beginPath();
      g.moveTo(n / 2 + 500 * Math.cos(wi), n / 2 - 500 * Math.sin(wi));
      g.lineTo(n / 2 + (500 - lang) * Math.cos(wi), n / 2 - (500 - lang) * Math.sin(wi));
      g.stroke();
      if (i % 20 === 0) {
        g.save(); g.translate(n / 2 + 410 * Math.cos(wi), n / 2 - 410 * Math.sin(wi)); g.rotate(Math.PI / 2 - wi); g.fillText(String(i / 2), 0, 0); g.restore();
      }
    }
    const t = ms.canvasTextur(c, { farbe: true });
    t.anisotropy = 8;
    return t;
  });
  const seg = bs.seg(96, 56);
  mesh("kreis-rand", () => drehkoerper([[0, -0.0102], [R_KREIS - 0.004, -0.0102], [R_KREIS, -0.0075], [R_KREIS, -0.0012], [R_KREIS - 0.0012, 0], [0, 0]], seg), alu, 0, Y_KREIS, 0);
  // ohne Schatten: die Teilung bleibt überall gleich gut lesbar
  const kreisMat = (spuren: boolean) => bs.material(`sp:kreis:${spuren}`, () => new MeshStandardMaterial({ map: teilkreis(spuren), roughness: 0.62, metalness: 0.15, envMapIntensity: 0.7 }));
  const kreis = mesh("kreis", () => new CircleGeometry(R_KREIS - 0.001, seg).rotateX(-Math.PI / 2), kreisMat(true), 0, Y_KREIS + 0.0002, 0);
  kreis.userData.ohneSchatten = true;
  mesh("gitter", () => new PlaneGeometry(0.038, 0.05).rotateY(Math.PI / 2), bs.material("sp:gitter", () => new MeshBasicMaterial({ color: 0xaadcff, transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false })), 0, AXH + 0.004, 0);

  // ---- Fernrohr auf dem Schwenkarm mit Nonius
  const arm = new Group();
  scene.add(arm);
  bauen("arm", arm, (s) => schwenkarm(s, w));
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
  bauen("fernrohr", rohrTeile, (s) => fernrohr(s, w));
  mesh("tele-glas", () => new CircleGeometry(0.018, 28).rotateY(-Math.PI / 2), linseMat, 0.0708, AXH, 0, rohrTeile);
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
  const namStern = schild("vom Sternfernrohr", X_LAMPE + 0.045, 0.022, 0.08);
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
    // das Sternlicht braucht kein Vorschaltgerät
    netz.visible = netzSchatten.visible = l.id !== 9;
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
      // deckend gemischt: additiv wären die Farben vor Holz und Teilkreis fast weiß
      r.stil(hex, schema ? deck : Math.min(1, deck * 1.5), false);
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
    // Hintergrundfarbe fürs Schema; in der Realansicht liegt der Laborraum darüber
    B.hintergrund(FARBEN[modus].bg);
    lab.setSchema(modus === "schema");
    schemaPlatte.visible = modus === "schema";
    detail.visible = modus === "real";
    for (const o of zierde) o.visible = modus === "real";
    kreis.material = kreisMat(modus === "real");
    kolbenMat.uniforms.farbe!.value.setHex(modus === "schema" ? 0x5f7390 : 0xe4eeff);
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
