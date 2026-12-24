// Bauteile der Polarisationsbank: Profilschiene, Reiter, Filterfassung mit Gradskala, Lampe, Laser, Photonenquelle, Sensorkopf, Polwürfel,
// Winkelscheibe und Podest. Je Werkstoff zusammengefasst (wenige Draw Calls). Maße mit Bedeutung (Achse, Ringradius, Zeiger) kommen aus szene.ts.
import {
  CircleGeometry, ConeGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry,
  SphereGeometry, Vector2,
  type Material, type Object3D,
} from "three";
import { buchse, rundQuader, verbinde, type Bausatz } from "../ui/bausatz";
import { materialSatz } from "../ui/material";
import { kasten, ring, sammler, walze, type Kleinteil } from "../ui/optikteile";
import { raendel } from "../ui/laborteile";

/** Fasst alle Netze unter `g` je Werkstoff zu einem zusammen (weniger Draw Calls). `name` je Bauform verschieden; Schilder dürfen nicht darin liegen */
export function buendel(bs: Bausatz, name: string, ...teile: Object3D[]): Group {
  const g = new Group();
  g.add(...teile);
  g.updateMatrixWorld(true);
  const korb = new Map<Material, Mesh[]>();
  g.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mat = m.material as Material;
    korb.set(mat, [...(korb.get(mat) ?? []), m]);
  });
  const neu = new Group();
  let i = 0;
  for (const [mat, netze] of korb) {
    neu.add(new Mesh(bs.geometrie(`pol:b:${name}:${i++}`, () => {
      const kopien = netze.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld));
      const eins = verbinde(kopien);
      for (const k of kopien) k.dispose();
      return eins;
    }), mat));
  }
  return neu;
}

export type Teile = ReturnType<typeof teileFuer>;
const Q = Math.PI / 2;
const RAD = Math.PI / 180;

export function teileFuer(bs: Bausatz) {
  const ms = materialSatz(bs), merker: Kleinteil[] = [];
  const schwarz = ms.blech(0x24272e), dunkel = ms.kunststoffSchwarz;
  /** Vorlage einmal bauen, danach nur noch klonen (Geometrie und Werkstoffe werden geteilt) */
  const vorlagen = new Map<string, Group>();
  const einmal = (name: string, bau: (s: ReturnType<typeof sammler>, g: Group) => void): Group => {
    let v = vorlagen.get(name);
    if (!v) {
      const s = sammler(bs, `pol:${name}`, merker), g = new Group(), extra = new Group();
      bau(s, extra);
      s.fertig(g);
      if (extra.children.length) g.add(...extra.children);
      vorlagen.set(name, (v = g));
    }
    return v.clone();
  };
  const bild = (name: string, px: number, py: number, malen: (g: CanvasRenderingContext2D) => void, durchsichtig = false): MeshBasicMaterial =>
    bs.material(`pol:bild:${name}`, () => {
      const tex = bs.textur(`pol:bild:${name}`, () => {
        const c = document.createElement("canvas"); c.width = px; c.height = py;
        malen(c.getContext("2d")!);
        return ms.canvasTextur(c, { farbe: true });
      });
      return new MeshBasicMaterial({ map: tex, transparent: durchsichtig });
    });

  /** Optische Bank: Aluminiumprofil mit Nut und Endkappen. Oberseite bei y = `oben` */
  const schiene = (laenge: number, oben: number) => einmal(`schiene:${laenge}`, (s) => {
    s.teil(ms.alu, kasten(laenge, 0.007, 0.044, 0.0012), [0, oben - 0.0035, 0]);
    s.teil(ms.alu, kasten(laenge, 0.012, 0.044, 0.0012), [0, oben - 0.018, 0]);
    s.teil(schwarz, kasten(laenge - 0.004, 0.006, 0.026), [0, oben - 0.0095, 0]);
    for (const x of [-1, 1]) s.teil(schwarz, kasten(0.012, 0.026, 0.048, 0.002), [x * (laenge / 2 + 0.005), oben - 0.0125, 0]);
  });
  /** Zierrat der Bank (nur Realansicht): Stellfüße und Maßteilung an der Vorderseite */
  const schienenDeko = (laenge: number, oben: number, tisch: number) => einmal(`schienendeko:${laenge}`, (s, extra) => {
    const unten = oben - 0.024;
    for (const x of [-1, 1]) {
      // Querfuß mit zwei Stellschrauben
      s.teil(schwarz, kasten(0.032, 0.008, 0.12, 0.0025), [x * (laenge / 2 - 0.04), unten - 0.001, 0]);
      for (const z of [-0.048, 0.048]) {
        const h = Math.max(0.004, unten - 0.005 - tisch);
        s.teil(ms.chrom, walze(0.0045, h, 12), [x * (laenge / 2 - 0.04), tisch + h / 2, z]);
        s.teil(dunkel, raendel(0.011, 0.004, 18), [x * (laenge / 2 - 0.04), tisch, z]);
        s.klein(ms.chrom, walze(0.005, 0.004, 6), [x * (laenge / 2 - 0.04), unten + 0.004, z]);
      }
    }
    const mass = bild("mass", 2048, 24, (g) => {
      g.fillStyle = "#c9ced4"; g.fillRect(0, 0, 2048, 24);
      g.fillStyle = "#20242a";
      for (let i = 0; i <= 200; i++) g.fillRect(Math.min(2046, i * 10.23), 0, 2, i % 20 === 0 ? 20 : i % 10 === 0 ? 14 : 8);
    });
    const m = new Mesh(bs.geometrie(`pol:mass:${laenge}`, () => new PlaneGeometry(laenge - 0.02, 0.0085)), mass);
    m.position.set(0, oben - 0.018, 0.0222);
    extra.add(m);
  });

  /** Reiter auf der Schiene: Sattel mit Backen und Klemmschraube, Säulenhalter, polierte Säule bis `spitze` (Höhe über der Schienenoberseite) */
  const reiter = (spitze: number) => einmal(`reiter:${spitze.toFixed(4)}`, (s) => {
    s.teil(schwarz, kasten(0.052, 0.012, 0.06, 0.003), [0, 0.006, 0]);
    for (const z of [-1, 1]) s.teil(schwarz, kasten(0.052, 0.014, 0.007, 0.002), [0, -0.005, z * 0.0265]);
    const halter = Math.min(0.022, spitze - 0.012);
    s.teil(schwarz, walze(0.0115, halter, 20), [0, 0.012 + halter / 2, 0]);
    s.teil(ms.chrom, walze(0.0122, 0.0028, 20), [0, 0.012 + halter, 0]);
    const unten = 0.012 + halter;
    if (spitze > unten) s.teil(ms.chrom, walze(0.0062, spitze - unten, 16), [0, (spitze + unten) / 2, 0]);
    // Klemmschraube vorn und Ablesemarke
    s.teil(ms.chrom, walze(0.0028, 0.008, 10), [0.012, -0.003, 0.033], [Q, 0, 0]);
    s.teil(schwarz, raendel(0.0085, 0.007, 18).rotateX(Q), [0.012, -0.003, 0.035]);
    s.klein(ms.chrom, kasten(0.0016, 0.01, 0.001, 0.0003), [-0.008, -0.005, 0.0303]);
    s.klein(ms.chrom, walze(0.0032, 0.005, 10), [-0.0135, 0.012 + halter * 0.55, 0], [0, 0, Q]);
  });

  /** Gradskala: weiße Teilung auf schwarz eloxiertem Ring (alle 10°, länger alle 30°, am längsten alle 90°) */
  const skalaMat = () => bild("skala", 512, 512, (g) => {
    const m = 256, k = 256 / 0.0565;
    g.fillStyle = "#16181d"; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#eef0ea";
    for (let w = 0; w < 360; w += 10) {
      const l = w % 90 === 0 ? 0.0105 : w % 30 === 0 ? 0.0075 : 0.0042, c = Math.sin(w * RAD), s = -Math.cos(w * RAD);
      g.lineWidth = w % 30 === 0 ? 6 : 3.5;
      g.beginPath();
      g.moveTo(m + c * 0.0555 * k, m + s * 0.0555 * k);
      g.lineTo(m + c * (0.0555 - l) * k, m + s * (0.0555 - l) * k);
      g.stroke();
    }
  });
  /** Fassung des Filters (fest): Ring mit Skala zur Quelle hin (−x). Mit `fuss` sitzt ein Hals auf der Säule (Unterkante y = −0,056) */
  const fassung = (fuss: boolean) => einmal(`fassung:${fuss}`, (s, extra) => {
    s.teil(schwarz, ring(0.0445, 0.057, 0.01, 56), [0, 0, 0], [0, 0, Q]);
    s.klein(ms.alu, ring(0.0562, 0.0578, 0.004, 56), [0.001, 0, 0], [0, 0, Q]);
    if (fuss) {
      s.teil(schwarz, kasten(0.012, 0.012, 0.022, 0.003), [0.001, -0.0595, 0]);
      s.teil(ms.alu, walze(0.009, 0.004, 18), [0, -0.0655, 0]);
    }
    // am Schwenkarm auch auf der Rückseite, weil die Kamera dort hinschaut (die Teilung ist spiegelgleich)
    for (const seite of fuss ? [-1] : [-1, 1]) {
      const skala = new Mesh(bs.geometrie(`pol:skalenring:${seite}`, () => new RingGeometry(0.0445, 0.0565, bs.seg(72, 48)).rotateY(seite * Q)), skalaMat());
      skala.position.x = seite * 0.0053;
      extra.add(skala);
    }
  });
  /** drehender Teil: Innenring mit Griffstift und rotem Zeiger (oben bei 0°), mit `beidseitig` auch auf der Rückseite des Rings */
  const drehring = (beidseitig = false) => einmal(`drehring:${beidseitig}`, (s) => {
    s.teil(ms.alu, ring(0.041, 0.0448, 0.012, 48), [-0.0006, 0, 0], [0, 0, Q]);
    const rot = ms.isolierung(0xd22f27);
    s.teil(rot, kasten(0.004, 0.013, 0.006, 0.0012), [-0.0075, 0.0505, 0]);
    s.teil(rot, new ConeGeometry(0.0042, 0.007, 4), [-0.0075, 0.0405, 0], [Math.PI, 0, 0]);
    if (beidseitig) {
      s.teil(rot, kasten(0.004, 0.013, 0.006, 0.0012), [0.0075, 0.0505, 0]);
      s.teil(rot, new ConeGeometry(0.0042, 0.007, 4), [0.0075, 0.0405, 0], [Math.PI, 0, 0]);
    }
  });

  /** Lampengehäuse mit Kühlrippen, Fokusrohr und Kondensorlinse, Austritt bei +x */
  const lampe = () => einmal("lampe", (s, extra) => {
    const blech = ms.blech(0x363c47);
    s.teil(blech, rundQuader(0.085, 0.08, 0.088, 0.008, 3), [0, -0.002, 0]);
    for (let i = 0; i < 9; i++) s.teil(schwarz, kasten(0.0035, 0.011, 0.074, 0.001), [-0.032 + i * 0.008, 0.042, 0]);
    for (const z of [-1, 1]) for (let i = 0; i < 4; i++) s.klein(dunkel, kasten(0.05, 0.004, 0.0016, 0.0006), [-0.004, -0.018 + i * 0.012, z * 0.0445]);
    // Fuß zum Aufstecken auf die Säule
    s.teil(schwarz, walze(0.012, 0.005, 18), [0, -0.0433, 0]);
    s.teil(schwarz, walze(0.03, 0.006, 28), [0.045, 0, 0], [0, 0, Q]);
    s.teil(schwarz, walze(0.0265, 0.024, 28), [0.058, 0, 0], [0, 0, Q]);
    s.teil(dunkel, raendel(0.029, 0.008, 36).rotateZ(-Q), [0.059, 0, 0]);
    s.teil(ms.alu, ring(0.0215, 0.0275, 0.007, 32), [0.0715, 0, 0], [0, 0, Q]);
    // Kabeltülle hinten
    s.teil(dunkel, walze(0.0062, 0.012, 14), [-0.047, -0.022, 0], [0, 0, Q]);
    const linse = new Mesh(bs.geometrie("pol:linse", () => new SphereGeometry(0.0222, bs.seg(28, 18), 10, 0, Math.PI * 2, 0, Q).scale(1, 0.34, 1).rotateZ(-Q)),
      bs.material("linse", () => new MeshBasicMaterial({ color: 0xfff1b8 })));
    linse.position.x = 0.0725;
    extra.add(linse);
  });

  /** Laserrohr mit Klemmhalter, Warnzeichen und Austrittsöffnung bei x = +0,083 */
  const laser = () => einmal("laser", (s, extra) => {
    s.teil(ms.alu, walze(0.018, 0.15, 28), [0, 0, 0], [0, 0, Q]);
    for (const x of [-0.072, 0.07]) s.teil(dunkel, walze(0.0196, 0.02, 28), [x, 0, 0], [0, 0, Q]);
    s.teil(ms.chrom, ring(0.005, 0.009, 0.003, 24), [0.081, 0, 0], [0, 0, Q]);
    s.teil(dunkel, walze(0.0052, 0.012, 12), [-0.087, 0, 0], [0, 0, Q]);
    // Klemmschelle mit Sockel auf der Säule
    s.teil(schwarz, ring(0.0182, 0.023, 0.018, 28), [0, 0, 0], [0, 0, Q]);
    s.teil(schwarz, kasten(0.026, 0.026, 0.016, 0.003), [0, -0.033, 0]);
    s.klein(ms.messing, raendel(0.0055, 0.007, 14), [0, 0.022, 0]);
    const loch = new Mesh(bs.geometrie("pol:laserloch", () => new CircleGeometry(0.0042, 16).rotateY(Q)), bs.material("laserpunkt", () => new MeshBasicMaterial({ color: 0xff3020 })));
    loch.position.x = 0.083;
    const warn = bild("warnung", 128, 128, (g) => {
      g.fillStyle = "#f4c81c"; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "#16181d"; g.lineWidth = 9; g.lineJoin = "round";
      g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 108); g.lineTo(12, 108); g.closePath(); g.stroke();
      g.fillStyle = "#16181d"; g.beginPath(); g.arc(64, 76, 8, 0, 7); g.fill();
      g.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(64, 76); g.lineTo(64 + 24 * Math.cos(a), 76 + 24 * Math.sin(a)); g.stroke(); }
    });
    const zettel = new Mesh(bs.geometrie("pol:warnzettel", () => new PlaneGeometry(0.019, 0.019)), warn);
    zettel.position.set(-0.035, 0, 0.0183);
    extra.add(loch, zettel);
  });

  /** Einzelphotonenquelle: blaues Gerätegehäuse mit Blendenrohr und Kontrollleuchte */
  const quelle = () => einmal("quelle", (s, extra) => {
    const blau = ms.blech(0x2d4474);
    s.teil(blau, rundQuader(0.096, 0.082, 0.09, 0.007, 3), [-0.002, 0, 0]);
    for (const x of [-0.05, 0.046]) s.teil(ms.alu, kasten(0.006, 0.086, 0.094, 0.0025), [x, 0, 0]);
    s.teil(ms.messing, walze(0.012, 0.008, 24), [0.052, 0, 0], [0, 0, Q]);
    // Blendenrohr bis x = +0,081, dort beginnt der Strahl
    s.teil(ms.messing, walze(0.0095, 0.022, 20), [0.066, 0, 0], [0, 0, Q]);
    s.teil(dunkel, ring(0.0045, 0.0115, 0.006, 24), [0.078, 0, 0], [0, 0, Q]);
    s.teil(schwarz, walze(0.012, 0.005, 18), [0, -0.0433, 0]);
    for (let i = 0; i < 5; i++) s.klein(dunkel, kasten(0.006, 0.0012, 0.055, 0.0004), [-0.03 + i * 0.014, 0.0415, 0]);
    s.teil(dunkel, walze(0.0062, 0.012, 14), [-0.058, -0.022, 0], [0, 0, Q]);
    s.teil(ms.chrom, ring(0.003, 0.0052, 0.003, 16), [-0.028, 0.018, 0.0458], [Q, 0, 0]);
    const led = new Mesh(bs.geometrie("pol:led", () => new SphereGeometry(0.0033, 12, 8)), bs.material("pol:led", () => new MeshBasicMaterial({ color: 0x7dff7a })));
    led.position.set(-0.028, 0.018, 0.0465);
    extra.add(led);
  });

  /** Sensorkopf: Gehäuse mit Streuscheibe im Rändelring (zeigt nach −x), Buchsen hinten. Unterkante y = −0,03 */
  const sensor = (mitBuchsen = true) => einmal(`sensor:${mitBuchsen}`, (s, extra) => {
    s.teil(schwarz, rundQuader(0.031, 0.058, 0.058, 0.007, 3), [0.001, -0.001, 0]);
    s.teil(schwarz, raendel(0.0235, 0.007, 30).rotateZ(Q), [-0.0135, 0, 0]);
    s.teil(ms.alu, ring(0.0182, 0.0215, 0.003, 32), [-0.0215, 0, 0], [0, 0, Q]);
    if (mitBuchsen) for (const z of [-0.012, 0.012]) s.teil(ms.messing, ring(0.0022, 0.0045, 0.006, 14), [0.019, -0.014, z], [0, 0, Q]);
    s.teil(ms.chrom, walze(0.009, 0.004, 16), [0, -0.029, 0]);
    const fenster = new Mesh(bs.geometrie("pol:fenster", () => new CircleGeometry(0.0184, bs.seg(32, 20)).rotateY(-Q)),
      bs.material("sensorfenster", () => new MeshBasicMaterial({ color: 0xe9edf2 })));
    fenster.position.x = -0.0222;
    extra.add(fenster);
  });

  /** einzelne Messingbuchse am Sensorkopf, wenn sie mit den Leitungen im Schema verschwinden soll */
  const sensorBuchse = (z: number) => {
    const m = new Mesh(bs.geometrie("pol:sensorbuchse", () => ring(0.0022, 0.0045, 0.006, 14)), ms.messing);
    m.rotation.z = Q;
    m.position.set(0.019, -0.014, z);
    return m;
  };

  /** Polwürfel: Glaswürfel mit Teilerschicht zwischen zwei schwarzen Fassungsplatten */
  const wuerfel = () => {
    const g = einmal("wuerfelfassung", (s) => {
      for (const y of [-0.027, 0.027]) s.teil(schwarz, kasten(0.056, 0.004, 0.056, 0.0012), [0, y, 0]);
      s.teil(ms.messing, raendel(0.007, 0.006, 16), [0, 0.029, 0]);
    });
    const glas = new Mesh(bs.geometrie("pol:glaswuerfel", () => rundQuader(0.056, 0.05, 0.056, 0.002, 2)),
      bs.material("wuerfel", () => new MeshStandardMaterial({ color: 0xbfd8ee, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.2, depthWrite: false, envMapIntensity: 2 })));
    const schicht = new Mesh(bs.geometrie("pol:teiler", () => new PlaneGeometry(0.077, 0.049).rotateY(Q)),
      bs.material("diagonale", () => new MeshStandardMaterial({ color: 0x8fb4d8, metalness: 0.7, roughness: 0.15, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })));
    schicht.rotation.y = Math.PI / 4;
    g.add(glas, schicht);
    return g;
  };

  /** Ablagetischchen aus Alu auf vier Säulen: Oberseite bei `oben`, steht auf dem Tisch bei `tisch` */
  const podest = (b: number, t: number, oben: number) => einmal(`podest:${b}:${t}:${oben}`, (s) => {
    s.teil(ms.alu, kasten(b, 0.006, t, 0.002), [0, oben - 0.003, 0]);
  });
  const podestSaeulen = (b: number, t: number, oben: number, tisch: number) => einmal(`saeulen:${b}:${t}:${oben}`, (s) => {
    const h = oben - 0.006 - tisch;
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      s.teil(ms.chrom, walze(0.005, h, 12), [x * (b / 2 - 0.012), tisch + h / 2, z * (t / 2 - 0.012)]);
      s.teil(ms.chrom, walze(0.008, 0.005, 14), [x * (b / 2 - 0.012), tisch + 0.0025, z * (t / 2 - 0.012)]);
    }
  });

  /** Winkelscheibe hinter den Schwenkarmen: Halbkreis um die Drehachse (y = 0), Teilung alle 10° gegen das Lot */
  const winkelscheibe = (radius: number) => einmal(`winkel:${radius}`, (s, extra) => {
    const mat = bild("winkelscheibe", 1024, 512, (g) => {
      g.fillStyle = "#4a515d"; g.beginPath(); g.arc(512, 512, 510, Math.PI, 2 * Math.PI); g.closePath(); g.fill();
      g.strokeStyle = "#e3e7ec";
      for (let w = -90; w <= 90; w += 10) {
        const l = w % 30 === 0 ? 62 : 32, c = Math.sin(w * RAD), s2 = -Math.cos(w * RAD);
        g.lineWidth = w % 30 === 0 ? 5 : 3;
        g.beginPath(); g.moveTo(512 + c * 498, 512 + s2 * 498); g.lineTo(512 + c * (498 - l), 512 + s2 * (498 - l)); g.stroke();
      }
    }, true);
    const scheibe = new Mesh(bs.geometrie(`pol:winkel:${radius}`, () => new PlaneGeometry(2 * radius, radius).translate(0, radius / 2, 0)), mat);
    scheibe.position.z = 0.0005;
    extra.add(scheibe);
    s.teil(ms.alu, new LatheGeometry([new Vector2(0, 0), new Vector2(0.012, 0), new Vector2(0.012, 0.007), new Vector2(0.006, 0.009), new Vector2(0, 0.009)], 20), [0, 0, 0], [Q, 0, 0]);
  });

  /** Buchse (Bananenbuchse) mit der Öffnung nach +z */
  const dose = (farbe: "rot" | "schwarz") => buchse(bs, farbe);

  return { schiene, schienenDeko, reiter, fassung, drehring, lampe, laser, quelle, sensor, sensorBuchse, wuerfel, podest, podestSaeulen, winkelscheibe, dose };
}
