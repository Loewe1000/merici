// 3D-Szene zum Wellen-Versuch: Seil mit Erreger, Rolle und Gewicht; Schiene mit Sender, Mikrofon und Reflektor; zwei Sender mit Querschiene;
// Mikrowellenschiene. Die Aufbauten sind vier Gruppen, sichtbar ist die des Zustands. Maße in Metern, x nach rechts.
import {
  BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import { bausatzVon, buchse, kabel } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { labor, standschatten } from "../ui/labor";
import { anzeigeRahmen, drehknopf, gehaeuse, raendel } from "../ui/laborteile";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import { kasten, ring, sammler, walze, type Kleinteil, type Sammler } from "../ui/optikteile";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, anzeigeMW, feldZeiger, normalisiere, seilAmplitude, seilY, type WellenZustand } from "./physik";
import {
  bncStecker, hakenGewicht, knebel, netz, reiterFuss, rollenRad, schieneBauen, schleppKabel, schnurBogen, standFuss, steck, stiel, wandlerKopf, werkstoffe,
} from "./teile";

const POSEN: Record<number, Record<string, Pose>> = {
  0: { aufbau: { az: 8, el: 16, dist: 1.6, ziel: [0.01, 0.11, 0], schmal: 1.35 }, oben: { az: 0, el: 72, dist: 1.7, ziel: [0, 0.1, 0], schmal: 1.35 } },
  1: { aufbau: { az: 22, el: 24, dist: 0.66, ziel: [0.14, 0.06, 0], schmal: 1.35 }, oben: { az: 0, el: 72, dist: 0.62, ziel: [0.13, 0.04, 0], schmal: 1.3 } },
  2: { aufbau: { az: -52, el: 36, dist: 1.1, ziel: [0.02, 0.04, 0], schmal: 1.25 }, oben: { az: -90, el: 76, dist: 1.25, ziel: [0, 0.04, 0], schmal: 1.25 } },
  3: { aufbau: { az: 22, el: 24, dist: 1.05, ziel: [0.27, 0.07, 0], schmal: 1.35 }, oben: { az: 0, el: 72, dist: 1.0, ziel: [0.27, 0.05, 0], schmal: 1.3 } },
};
const ACHSE = new Vector3(0, 1, 0);

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: WellenZustand = normalisiere(opts.zustand);
  let ansicht = opts.ansicht;
  // Das lange Seil passt in eine hohe Zeichenfläche (freies Experimentieren ohne Anzeige) nur mit mehr Abstand.
  const hoch = () => host.clientWidth > 500 && host.clientWidth < 1.4 * host.clientHeight;
  const posen = (): Record<string, Pose> => {
    const p = POSEN[z.versuch]!;
    if (z.versuch !== 0 || !hoch()) return p;
    return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { ...v, dist: v.dist * 1.6 }]));
  };
  const B = baueBuehne(host, { label: opts.label, poses: posen(), start: ansicht in posen() ? ansicht : "aufbau", zoom: [0.2, 3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.74, tiefe: 0.7, x: 0.01, y: 0 }, radius: 0.8, mitte: [0, 0, 0] });
  /** Schattenbereich je Aufbau: eng um die Geräte, damit die Schatten fein bleiben */
  const SCHATTEN = [[0.02, 0.8], [0.1, 0.28], [0, 0.46], [0.2, 0.47]] as const;
  const schattenAuf = (v: number) => {
    const [x, r] = SCHATTEN[v]!, so = lab.sonne, kam = so.shadow.camera;
    so.target.position.set(x, 0, 0);
    so.position.set(x - 0.55 * r * 2.1, 1.15 * r * 2.1, 0.7 * r * 2.1);
    so.target.updateMatrixWorld();
    kam.left = kam.bottom = -r * 1.25; kam.right = kam.top = r * 1.25; kam.near = r * 0.5; kam.far = r * 6;
    kam.updateProjectionMatrix();
    so.shadow.normalBias = r * 0.0022;
  };

  const gruppen = [new Group(), new Group(), new Group(), new Group()] as const;
  scene.add(...gruppen);
  const w = werkstoffe(bs);
  const merker: Kleinteil[] = [];
  /** Teile eines Geräts je Werkstoff zusammenfassen und in `ziel` legen */
  const bau = (ziel: Group, name: string, f: (s: Sammler) => void) => { const s = sammler(bs, `sw-${name}`, merker); f(s); s.fertig(ziel); return ziel; };
  const schild = (gr: Group, text: string, x: number, y: number, zz = 0, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    gr.add(s);
    return s;
  };
  const schatten = (gr: Group, b: number, t: number, x: number, zz: number) => {
    const s = standschatten(bs, b, t, 0);
    s.position.x = x; s.position.z = zz;
    gr.add(s);
  };
  const v3 = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  const leine = (gr: Group, von: Vector3, nach: Vector3, farbe: IsolierFarbe, via: Vector3[]) =>
    gr.add(kabel(bs, von, nach, farbe, { via, glatt: true, boden: 0, stecker: false, radius: 0.0018 }));

  // ---- 0: Seil ----
  const g0 = gruppen[0];
  const Y = 0.14, X0 = -K.L / 2;
  /** die kleine laufende Welle wird stärker vergrößert als die stehende */
  const vergr = () => (z.ende === 1 ? 4 : 2);
  // Schwingungserreger: Gehäuse mit Membran, der Stößel steht genau am Seilanfang
  bau(g0, "erreger", (s) => {
    s.teil(w.blau, kasten(0.096, 0.064, 0.096, 0.008), [X0, 0.04, 0]);
    s.teil(w.dunkelLack, kasten(0.1, 0.01, 0.1, 0.003), [X0, 0.009, 0]);
    for (const i of [-1, 1]) for (const k of [-1, 1]) {
      s.teil(w.gummi, walze(0.007, 0.004, 14), [X0 + i * 0.038, 0.002, k * 0.038]);
      s.teil(w.chrom, walze(0.0032, 0.002, 12), [X0 + i * 0.036, 0.0725, k * 0.036]);
    }
    s.teil(w.alu, ring(0.028, 0.037, 0.008), [X0, 0.076, 0]);
    s.teil(w.gummi, new TorusGeometry(0.022, 0.005, 10, 36).rotateX(Math.PI / 2), [X0, 0.075, 0]);
    s.teil(w.filz, walze(0.02, 0.006, 28), [X0, 0.077, 0]);
    s.teil(w.alu, walze(0.009, 0.01, 24), [X0, 0.085, 0]);
  });
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const b = buchse(bs, farbe);
    b.position.set(X0 - 0.048, 0.038, i ? -0.02 : 0.02);
    b.rotation.y = -Math.PI / 2;
    g0.add(b);
  }
  // Funktionsgenerator ohne Anzeige, hinten links
  const gen0 = gehaeuse(bs, { breite: 0.12, hoehe: 0.07, tiefe: 0.07 });
  gen0.gruppe.position.set(X0 - 0.125, 0, -0.165);
  const k0 = drehknopf(bs, 0.012); k0.position.set(0.025, 0.038, gen0.vorn); gen0.gruppe.add(k0);
  g0.add(gen0.gruppe);
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const x = X0 - 0.165 + i * 0.03, zb = -0.165 + gen0.vorn;
    const b = buchse(bs, farbe); b.position.set(x, 0.028, zb); g0.add(b);
    const ende = v3(x, 0.028, zb + 0.026), links = v3(X0 - 0.067, 0.038, i ? -0.02 : 0.02);
    steck(bs, g0, ende, v3(0, 0, 1), farbe);
    steck(bs, g0, links, v3(-1, 0, 0), farbe);
    const bogen = i
      ? [v3(X0 - 0.092, 0.024, -0.022), v3(X0 - 0.117, 0.007, -0.039), v3(X0 - 0.133, 0.008, -0.067)]
      : [v3(X0 - 0.097, 0.018, 0.022), v3(X0 - 0.137, 0.006, 0.004), v3(X0 - 0.167, 0.006, -0.044)];
    leine(g0, links, ende, farbe, [...bogen, v3(x, 0.022, ende.z + 0.018)]);
  }
  const stift = netz(bs, g0, "sw-stoessel", () => new CylinderGeometry(0.003, 0.003, Y - 0.09, 14), ms.chrom, X0, (Y + 0.09) / 2, 0);
  const oese = netz(bs, g0, "sw-oese", () => kasten(0.01, 0.012, 0.012, 0.003), ms.kunststoffSchwarz, X0, Y, 0);
  schild(g0, "Erreger", X0 - 0.06, 0.2);
  schatten(g0, 0.11, 0.11, X0, 0);
  schatten(g0, 0.13, 0.08, X0 - 0.125, -0.165);
  // Maßstab unter dem Seil
  bau(g0, "massstab", (s) => {
    s.teil(w.skala, kasten(K.L + 0.02, 0.012, 0.03, 0.0015), [0, 0.006, 0.09]);
    for (let cm = 0; cm <= 120; cm += 5) s.teil(w.marke, new BoxGeometry(cm % 20 === 0 ? 0.0028 : 0.0016, 0.001, cm % 20 === 0 ? 0.022 : 0.012), [X0 + cm / 100, 0.0122, 0.085]);
    for (const k of [-1, 1]) s.teil(w.messing, kasten(0.006, 0.013, 0.031, 0.0012), [k * (K.L / 2 + 0.012), 0.0065, 0.09]);
  });
  for (let cm = 0; cm <= 120; cm += 20) { const s = beschriftung([{ text: `${cm}` }], 0.022, { mess: true }); s.position.set(X0 + cm / 100, 0.03, 0.115); g0.add(s); }
  // rechtes Ende: Rolle mit Gewicht (fest) oder Dämpfer
  const fest = new Group(), daempfer = new Group();
  g0.add(fest, daempfer);
  bau(fest, "fest", (s) => {
    // Auflage auf Stativ: das Seil liegt nur auf einem Querstift, die Schnur läuft weiter zur Rolle, so spannt das Gewicht das Seil
    standFuss(s, w, -X0, -0.03, 0.026);
    s.teil(w.chrom, walze(0.0055, Y - 0.02, 18), [-X0, (Y - 0.02) / 2 + 0.012, -0.03]);
    s.teil(w.guss, kasten(0.018, 0.018, 0.022, 0.003), [-X0, Y - 0.01, -0.029]);
    s.teil(w.chrom, walze(0.0038, 0.032, 16), [-X0, Y - 0.0078, -0.004], [Math.PI / 2, 0, 0]);
    s.teil(w.schwarz, walze(0.0062, 0.003, 18), [-X0, Y - 0.0078, 0.0135], [Math.PI / 2, 0, 0]);
    // Rolle in der Gabel auf eigenem Stativ
    const rx = -X0 + 0.07, ry = Y - 0.018;
    standFuss(s, w, rx, -0.032, 0.022);
    s.teil(w.chrom, walze(0.005, ry - 0.022, 16), [rx, (ry - 0.022) / 2 + 0.012, -0.032]);
    s.teil(w.guss, kasten(0.016, 0.018, 0.03, 0.003), [rx, ry - 0.022, -0.022]);
    for (const k of [-0.0085, 0.0085]) s.teil(w.alu, kasten(0.012, 0.036, 0.0025, 0.001), [rx, ry - 0.011, k]);
    s.teil(w.chrom, walze(0.0028, 0.024, 12), [rx, ry, 0], [Math.PI / 2, 0, 0]);
    s.teil(w.schwarz, walze(0.0048, 0.003, 14), [rx, ry, 0.0115], [Math.PI / 2, 0, 0]);
  });
  netz(bs, fest, "sw-rolle", rollenRad, ms.messing, -X0 + 0.07, Y - 0.018, 0);
  const schnur = ms.isolierung(0x9a4a20);
  netz(bs, fest, "sw-schnur", () => new CylinderGeometry(0.0016, 0.0016, 0.07, 8).rotateZ(Math.PI / 2), schnur, -X0 + 0.035, Y + 0.001, 0);
  netz(bs, fest, "sw-schnurbogen", () => schnurBogen(0.019, 0.0016), schnur, -X0 + 0.07, Y - 0.018, 0);
  const haenger = netz(bs, fest, "sw-faden", () => new CylinderGeometry(0.0012, 0.0012, 0.072, 8), schnur, -X0 + 0.089, Y - 0.054, 0);
  const gewicht = new Group();
  bau(gewicht, "gewicht", (s) => hakenGewicht(s, w));
  gewicht.position.set(-X0 + 0.09, Y - 0.1, 0);
  fest.add(gewicht);
  schild(fest, "Gewicht", -X0 + 0.09, 0.2);
  schatten(fest, 0.11, 0.06, -X0 + 0.035, -0.03);
  bau(daempfer, "daempfer", (s) => {
    const x = -X0 + 0.025;
    // Reibungsdämpfer: das Seil läuft zwischen zwei Filzpolster in einem offenen Rahmen
    s.teil(w.alu, kasten(0.008, 0.096, 0.07, 0.0025), [x + 0.024, Y, 0]);
    for (const k of [-1, 1]) {
      s.teil(w.alu, kasten(0.05, 0.007, 0.062, 0.002), [x + 0.003, Y + k * 0.0445, 0]);
      s.teil(w.filz, kasten(0.044, 0.022, 0.044, 0.005), [x, Y + k * 0.016, 0]);
      for (let i = 0; i < 4; i++) s.teil(w.gummi, kasten(0.004, 0.018, 0.047, 0.0012), [x - 0.015 + i * 0.01, Y + k * 0.015, 0]);
      s.teil(w.chrom, walze(0.0035, 0.018, 12), [x, Y + k * 0.033, 0]);
    }
    s.teil(w.schwarz, raendel(0.009, 0.007, 18), [x, Y + 0.048, 0]);
    standFuss(s, w, x + 0.003, 0, 0.034);
    s.teil(w.chrom, walze(0.0065, Y - 0.06, 18), [x + 0.003, (Y - 0.06) / 2 + 0.012, 0]);
    s.teil(w.guss, kasten(0.022, 0.016, 0.022, 0.003), [x + 0.003, Y - 0.054, 0]);
    knebel(s, w, x + 0.003, Y - 0.054, 0.011);
  });
  schild(daempfer, "Dämpfer", -X0 + 0.02, Y + 0.085);
  schatten(daempfer, 0.08, 0.08, -X0 + 0.028, 0);

  const N = 96;
  const seilMat = new MeshStandardMaterial({ color: 0xd9480f, roughness: 0.55 });
  const seil = new InstancedMesh(bs.geometrie("sw-seil", () => new CylinderGeometry(0.0042, 0.0042, 1, 8, 1)), seilMat, N);
  seil.frustumCulled = false;
  const huelleMat = new MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.4, depthWrite: false });
  const huelle = new InstancedMesh(bs.geometrie("sw-huelle", () => new PlaneGeometry(1, 1)), huelleMat, N);
  huelle.frustumCulled = false;
  g0.add(seil, huelle);
  const m4 = new Matrix4(), q = new Quaternion(), a = new Vector3(), b = new Vector3(), dir = new Vector3(), mitte = new Vector3(), skala = new Vector3();
  const zeichneSeil = (t: number) => {
    const echt = z.zeitlupe === 0;
    seil.visible = !echt;
    huelle.visible = echt;
    if (echt) {
      for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N) * K.L;
        skala.set(K.L / N, Math.max(0.0084, 2 * vergr() * seilAmplitude(z, x)), 1);
        m4.compose(mitte.set(X0 + x, Y, 0), q.identity(), skala);
        huelle.setMatrixAt(i, m4);
      }
      huelle.instanceMatrix.needsUpdate = true;
    } else {
      a.set(X0, Y + vergr() * seilY(z, 0, t), 0);
      for (let i = 0; i < N; i++) {
        const x = ((i + 1) / N) * K.L;
        b.set(X0 + x, Y + vergr() * seilY(z, x, t), 0);
        dir.subVectors(b, a);
        const l = dir.length();
        q.setFromUnitVectors(ACHSE, dir.divideScalar(l));
        m4.compose(mitte.addVectors(a, b).multiplyScalar(0.5), q, skala.set(1, l * 1.06, 1));
        seil.setMatrixAt(i, m4);
        a.copy(b);
      }
      seil.instanceMatrix.needsUpdate = true;
    }
    oese.position.y = Y + (echt ? 0 : vergr() * seilY(z, 0, t));
    stift.position.y = (Y + 0.09) / 2 + (echt ? 0 : (vergr() * seilY(z, 0, t)) / 2);
    stift.scale.y = 1 + (echt ? 0 : (vergr() * seilY(z, 0, t)) / (Y - 0.09));
  };

  // ---- Schirm eines Oszilloskops als Leinwand ----
  const schirm = () => {
    const c = document.createElement("canvas");
    c.width = 320; c.height = 256;
    const g = c.getContext("2d")!;
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    const mat = new MeshBasicMaterial({ map: tex, side: DoubleSide });
    B.beiEntsorgen(() => { tex.dispose(); mat.dispose(); });
    const zeige = (kurven: { re: number; im: number; farbe: string }[]) => {
      g.fillStyle = "#07140f"; g.fillRect(0, 0, 320, 256);
      g.strokeStyle = "rgba(150,210,180,0.3)"; g.lineWidth = 1;
      for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); }
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(320, i * 32); g.stroke(); }
      for (const k of kurven) {
        g.strokeStyle = k.farbe; g.lineWidth = 4; g.beginPath();
        for (let px = 0; px <= 320; px += 4) {
          const w = 4 * Math.PI * (px / 320);
          const u = k.re * Math.sin(w) + k.im * Math.cos(w);
          const y = 128 - Math.max(-4, Math.min(4, u / 0.5)) * 32;
          if (px === 0) g.moveTo(px, y); else g.lineTo(px, y);
        }
        g.stroke();
      }
      tex.needsUpdate = true;
    };
    /** Schirm ohne Kurve: Das Signal steht nur in der Anzeige, sonst fände man das Maximum durch Probieren statt durch Rechnen. */
    const verweise = () => {
      zeige([]);
      g.fillStyle = "#cfe9dc"; g.font = "600 40px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText("siehe Anzeige", 160, 112);
      tex.needsUpdate = true;
    };
    return { mat, zeige, verweise };
  };
  /** Oszilloskop mit eingelassenem Schirm; `ende`: hier beginnt das Koaxkabel am Stecker im linken Eingang */
  const oszilloskop = (gr: Group, x: number, zz: number) => {
    const geh = gehaeuse(bs, { breite: 0.14, hoehe: 0.09, tiefe: 0.07 });
    geh.gruppe.position.set(x, 0, zz);
    gr.add(geh.gruppe);
    const s = schirm();
    const f = new Mesh(bs.geometrie("sw-schirm", () => new PlaneGeometry(0.085, 0.068)), s.mat);
    f.position.set(x - 0.02, 0.048, zz + 0.0362);
    const rahmen = anzeigeRahmen(bs, 0.085, 0.068, 0.0022);
    rahmen.position.set(x - 0.02, 0.048, zz + 0.0352);
    gr.add(f, rahmen);
    for (let i = 0; i < 3; i++) {
      const k = drehknopf(bs, 0.0058);
      k.position.set(x + 0.047, 0.07 - i * 0.022, zz + geh.vorn);
      k.rotation.z = 0.9 - i * 0.8;
      gr.add(k);
    }
    bau(gr, `bnc:${x}`, (t) => {
      for (const dx of [0.037, 0.057]) {
        t.teil(w.chrom, ring(0.0016, 0.0042, 0.006, 18), [x + dx, 0.0135, zz + geh.vorn + 0.003], [Math.PI / 2, 0, 0]);
        t.teil(w.schwarz, walze(0.0017, 0.004, 10), [x + dx, 0.0135, zz + geh.vorn + 0.002], [Math.PI / 2, 0, 0]);
      }
    });
    bau(gr, `stecker:${x}`, (t) => bncStecker(t, w, x + 0.037, 0.0135, zz + geh.vorn + 0.006));
    schild(gr, "Oszilloskop", x, 0.115, zz, 0.018);
    schatten(gr, 0.15, 0.08, x, zz);
    const ende = v3(x + 0.037, 0.0135, zz + geh.vorn + 0.026);
    return { ...s, ende };
  };

  /** Ultraschallwandler auf Stiel: Kopf im Ursprung, Blick in +x */
  const wandler = (gr: Group, name: string) => {
    const g = new Group();
    bau(g, name, (s) => { wandlerKopf(s, w, 1); stiel(s, w, -0.007, -0.0405, -0.0108); });
    gr.add(g);
    return g;
  };
  /** Mikrofon: Kopf im Ursprung, Blick in -x. Der Kopf ist flach (Tülle endet bei x = 0,0096), damit er auch nahe am Reflektor davor bleibt */
  const mikrofon = (name: string, stielX: number, fussX: number, lx: number, bz: number) => {
    const g = new Group();
    bau(g, name, (s) => { wandlerKopf(s, w, -1, 0.52); stiel(s, w, stielX, -0.042, -0.0105); reiterFuss(s, w, fussX, -0.053, lx, bz); });
    return g;
  };
  /** Metallplatte im Halter: Vorderseite bei x = 0, Unterkante bei y = 0,03 */
  const platte = (gr: Group, hoehe: number, name: string) => {
    const p = new Group();
    bau(p, name, (s) => {
      s.teil(w.platte, kasten(0.006, hoehe, hoehe, 0.0016), [0.003, hoehe / 2 + 0.03, 0]);
      for (const k of [-1, 1]) {
        s.teil(w.dunkelLack, kasten(0.0045, 0.016, 0.012, 0.001), [0.0082, 0.036, k * 0.012]);
        s.teil(w.chrom, walze(0.0025, 0.002, 10), [0.011, 0.038, k * 0.012], [0, 0, Math.PI / 2]);
      }
      s.teil(w.dunkelLack, kasten(0.016, 0.007, 0.042, 0.0018), [0.006, 0.0285, 0]);
      reiterFuss(s, w, 0.006, 0.018, 0.022, 0.042);
    });
    gr.add(p);
    return p;
  };

  // ---- 1: Ultraschall ----
  const g1 = gruppen[1];
  const H1 = 0.07;
  bau(g1, "schiene1", (s) => schieneBauen(s, w, 0, 0.28, 0, true));
  for (let mm = 0; mm <= 280; mm += 50) { const s = beschriftung([{ text: `${mm}` }], 0.01, { mess: true }); s.position.set(mm / 1000, 0.03, 0.045); g1.add(s); }
  const sender = wandler(g1, "sender"); sender.position.set(0, H1, 0);
  bau(g1, "senderfuss", (s) => reiterFuss(s, w, -0.004, 0.018, 0.018, 0.034));
  schild(g1, "Sender", -0.008, H1 + 0.04);
  const mikro = mikrofon("mikro", 0.0045, -0.001, 0.016, 0.036);
  const mikroZeiger = new Mesh(bs.geometrie("sw-zeiger", () => new ConeGeometry(0.0022, 0.012, 8)), bs.material("sw-zeiger", () => new MeshBasicMaterial({ color: 0xffd84a })));
  mikroZeiger.rotation.x = -Math.PI / 2; mikroZeiger.position.set(0, -0.042, 0.026);
  mikro.add(mikroZeiger);
  g1.add(mikro);
  const mikroName = schild(g1, "Mikrofon", 0.2, H1 + 0.04);
  const wand1 = platte(g1, 0.075, "wand1");
  wand1.position.set(K.wandUS, 0, 0);
  const wandName1 = schild(g1, "Reflektor", K.wandUS + 0.01, 0.125);
  const oszi1 = oszilloskop(g1, 0.06, -0.09);
  const fg = digitalGeraet(bs, "sw-gen", 0.09);
  fg.gruppe.position.set(-0.04, 0, 0.085);
  fg.anzeige.zeige("40,0", "kHz");
  g1.add(fg.gruppe);
  schatten(g1, 0.1, 0.055, -0.04, 0.085);
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const m = (i ? fg.buchsen.schwarz : fg.buchsen.rot).clone().add(fg.gruppe.position);
    const ende = m.clone().add(v3(0, 0, 0.018));
    steck(bs, g1, ende, v3(0, 0, 1), farbe);
    const zk = i ? -0.004 : 0.004;
    leine(g1, v3(-0.0185, H1, zk), ende, farbe, [v3(-0.036, H1 - 0.012, zk * 2), v3(-0.052 - i * 0.008, 0.01, 0.01), v3(-0.098 - i * 0.008, 0.003, 0.07), v3(-0.09 - i * 0.004, 0.006, 0.13), v3(ende.x - 0.006, 0.01, 0.142)]);
  }
  const mikroLeitung = schleppKabel(bs, g1, ms.isolierung(isolierfarbe("schwarz")), 0.0022);
  const mikroWeg = [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(oszi1.ende.x + 0.004, 0.012, oszi1.ende.z + 0.012), oszi1.ende];
  /** von der Tülle hinten am Mikrofon nach hinten unten und von vorn in den Eingang */
  const legeMikro = (x: number) => {
    /** nahe am Reflektor fällt die Leitung schon vor der Platte ab */
    const hinter = (d: number) => Math.min(x + d, K.wandUS - 0.003);
    mikroWeg[0]!.set(x + 0.0095, H1, 0);
    mikroWeg[1]!.set(hinter(0.018), H1 - 0.003, -0.003);
    mikroWeg[2]!.set(hinter(0.023), H1 - 0.024, -0.016);
    mikroWeg[3]!.set(hinter(0.019), 0.022, -0.033);
    mikroWeg[4]!.set(hinter(0.004), 0.005, -0.043);
    mikroWeg[5]!.set(Math.max(0.13, x * 0.55 + 0.03), 0.005, -0.038);
    mikroLeitung(mikroWeg);
  };

  // ---- 2: zwei Sender ----
  const g2 = gruppen[2];
  const H2 = 0.07;
  [-1, 1].forEach((s, i) => wandler(g2, `quelle${i}`).position.set(-0.3, H2, (-s * K.d) / 2));
  bau(g2, "quellenfuss", (s) => {
    s.teil(w.dunkelLack, kasten(0.03, 0.018, 0.104, 0.004), [-0.307, 0.009, 0]);
    knebel(s, w, -0.307, 0.009, 0.051, 0.0045);
  });
  schatten(g2, 0.04, 0.11, -0.307, 0);
  schild(g2, "zwei Sender", -0.3, H2 + 0.05);
  const gen2 = gehaeuse(bs, { breite: 0.09, hoehe: 0.05, tiefe: 0.05 });
  gen2.gruppe.position.set(-0.13, 0, -0.11);
  const kn2 = drehknopf(bs, 0.009); kn2.position.set(0.02, 0.028, gen2.vorn); gen2.gruppe.add(kn2);
  g2.add(gen2.gruppe);
  schatten(g2, 0.1, 0.06, -0.13, -0.11);
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const x = -0.16 + i * 0.022, zb = -0.11 + gen2.vorn;
    const b = buchse(bs, farbe); b.position.set(x, 0.02, zb); g2.add(b);
    const ende = v3(x, 0.02, zb + 0.026);
    steck(bs, g2, ende, v3(0, 0, 1), farbe);
    const zq = (i ? -1 : 1) * K.d / 2;
    // hinter den Köpfen nach unten und außen um das hintere Ende des Sockels
    const a = i ? 0 : 0.01;
    leine(g2, v3(-0.3185, H2, zq), ende, farbe, [
      v3(-0.333, H2 - 0.012, zq), v3(-0.339 - a, 0.012, zq - 0.008), v3(-0.337 - a, 0.005, -0.052), v3(-0.312 - a / 2, 0.005, -0.07 - a),
      v3(-0.24, 0.005, -0.062 - a), v3(x - 0.012, 0.005, -0.037), v3(x, 0.016, ende.z + 0.015),
    ]);
  }
  const quer = new Group();
  bau(quer, "schiene2", (s) => schieneBauen(s, w, -K.yMax, K.yMax, 0, false));
  quer.rotation.y = Math.PI / 2;
  quer.position.x = 0.31;
  g2.add(quer);
  // Maßstab neben der Querschiene, Striche genau bei den Zahlen
  bau(g2, "quermass", (s) => {
    s.teil(w.skala, kasten(0.022, 0.004, 2 * K.yMax + 0.016, 0.001), [0.341, 0.002, 0]);
    for (let mm = -200; mm <= 200; mm += 50) s.teil(w.marke, new BoxGeometry(0.014, 0.001, 0.0016), [0.338, 0.0042, -mm / 1000]);
  });
  for (let mm = -200; mm <= 200; mm += 50) { const s = beschriftung([{ text: `${mm}` }], 0.022, { mess: true }); s.position.set(0.36, 0.022, -mm / 1000); g2.add(s); }
  const mikro2 = mikrofon("mikro2", 0.005, 0.008, 0.036, 0.018);
  g2.add(mikro2);
  const oszi2 = oszilloskop(g2, -0.05, -0.19);
  oszi2.verweise();
  const mikro2Leitung = schleppKabel(bs, g2, ms.isolierung(isolierfarbe("schwarz")), 0.0022);
  const mikro2Weg = [
    v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0),
    v3(0.11, 0.005, -0.105), v3(0.02, 0.005, -0.106), v3(oszi2.ende.x + 0.002, 0.012, oszi2.ende.z + 0.013), oszi2.ende,
  ];
  /** hinten aus dem Mikrofon, hinter dem Reiter über die Schiene (der Maßstab bleibt frei) und von vorn in den Eingang */
  const legeMikro2 = (zq: number) => {
    mikro2Weg[0]!.set(0.3195, H2, zq);
    mikro2Weg[1]!.set(0.329, H2 - 0.002, zq - 0.004);
    mikro2Weg[2]!.set(0.329, H2 - 0.026, zq - 0.021);
    mikro2Weg[3]!.set(0.31, 0.028, zq - 0.029);
    mikro2Weg[4]!.set(0.272, 0.006, zq - 0.034);
    mikro2Weg[5]!.set(0.2, 0.005, zq * 0.6 - 0.07);
    mikro2Leitung(mikro2Weg);
  };

  // ---- 3: Mikrowellen ----
  const g3 = gruppen[3];
  const H3 = 0.1;
  bau(g3, "schiene3", (s) => schieneBauen(s, w, 0, 0.55, 0, true));
  for (let mm = 0; mm <= 550; mm += 50) { const s = beschriftung([{ text: `${mm}` }], 0.01, { mess: true }); s.position.set(mm / 1000, 0.03, 0.045); g3.add(s); }
  // Hornantenne mit Hohlleiter, Flansch und Oszillatorgehäuse; die Öffnung liegt bei x = 0
  const hornMat = bs.material("sw-hornmat", () => new MeshStandardMaterial({ color: 0xc3cad4, metalness: 0.85, roughness: 0.34, side: DoubleSide }));
  bau(g3, "horn", (s) => {
    s.teil(hornMat, new CylinderGeometry(0.047, 0.0155, 0.056, 4, 1, true).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2), [-0.028, H3, 0]);
    for (const k of [-1, 1]) {
      s.teil(w.alu, kasten(0.004, 0.004, 0.071, 0.001), [-0.001, H3 + k * 0.0335, 0]);
      s.teil(w.alu, kasten(0.004, 0.063, 0.004, 0.001), [-0.001, H3, k * 0.0335]);
    }
    s.teil(w.alu, kasten(0.014, 0.022, 0.022), [-0.062, H3, 0]);
    s.teil(w.alu, kasten(0.004, 0.034, 0.034, 0.001), [-0.058, H3, 0]);
    s.teil(w.blau, kasten(0.042, 0.046, 0.046, 0.005), [-0.088, H3, 0]);
    s.teil(w.schwarz, kasten(0.004, 0.048, 0.048, 0.0015), [-0.11, H3, 0]);
    for (const a of [-1, 1]) for (const d of [-1, 1]) s.teil(w.chrom, walze(0.0022, 0.0025, 8), [-0.0548, H3 + a * 0.012, d * 0.012], [0, 0, Math.PI / 2]);
    standFuss(s, w, -0.082, 0, 0.032);
    s.teil(w.chrom, walze(0.0055, H3 - 0.045, 16), [-0.082, (H3 - 0.045) / 2 + 0.02, 0]);
    s.teil(w.guss, kasten(0.022, 0.014, 0.022, 0.003), [-0.082, H3 - 0.028, 0]);
    knebel(s, w, -0.082, H3 - 0.028, 0.011);
  });
  schild(g3, "Sender", -0.05, H3 + 0.065);
  schatten(g3, 0.07, 0.07, -0.082, 0);
  const netzteil = gehaeuse(bs, { breite: 0.09, hoehe: 0.05, tiefe: 0.05 });
  netzteil.gruppe.position.set(-0.172, 0, -0.03);
  const kn3 = drehknopf(bs, 0.008); kn3.position.set(0.025, 0.028, netzteil.vorn); netzteil.gruppe.add(kn3);
  g3.add(netzteil.gruppe);
  schatten(g3, 0.1, 0.06, -0.172, -0.03);
  for (const [i, farbe] of (["rot", "schwarz"] as const).entries()) {
    const x = -0.202 + i * 0.022, zb = -0.03 + netzteil.vorn;
    const b = buchse(bs, farbe); b.position.set(x, 0.02, zb); g3.add(b);
    const ende = v3(x, 0.02, zb + 0.024);
    steck(bs, g3, ende, v3(0, 0, 1), farbe);
    const zk = i ? -0.007 : 0.007;
    leine(g3, v3(-0.112, H3 - 0.008, zk), ende, farbe, [v3(-0.128, H3 - 0.028, zk), v3(-0.122 - i * 0.008, 0.012, 0.014 + i * 0.008), v3(-0.138 - i * 0.01, 0.005, 0.042 + i * 0.008), v3(x, 0.01, ende.z + 0.022)]);
  }
  const empf = new Group();
  bau(empf, "empf", (s) => {
    // Empfangssonde: zwei runde Dipolarme aus Messing, dazwischen die Diode auf einem kleinen Platinenstück
    s.teil(w.platine, kasten(0.0024, 0.011, 0.007, 0.0006), [0.0024, 0, 0]);
    s.teil(w.messing, walze(0.0022, 0.0225, 14), [0, 0.0135, 0]);
    s.teil(w.messing, walze(0.0022, 0.0245, 14), [0, -0.0145, 0]);
    s.teil(w.schwarz, walze(0.0016, 0.0045, 10), [0, 0, 0]);
    s.teil(w.schwarz, kasten(0.014, 0.013, 0.016, 0.003), [0.006, -0.032, 0]);
    stiel(s, w, 0.008, -(H3 - 0.03), -0.038);
    reiterFuss(s, w, 0.008, -(H3 - 0.018), 0.02, 0.04);
  });
  g3.add(empf);
  const empfName = schild(g3, "Empfänger", 0.35, H3 + 0.05);
  const wand3 = platte(g3, 0.14, "wand3");
  wand3.position.set(K.wandMW, 0, 0);
  const wandName3 = schild(g3, "Metallplatte", K.wandMW, 0.21);
  const mv = digitalGeraet(bs, "sw-mv", 0.11);
  mv.gruppe.position.set(0.18, 0, -0.1);
  g3.add(mv.gruppe);
  schatten(g3, 0.12, 0.065, 0.18, -0.1);
  const empfLeitungen = (["rot", "schwarz"] as const).map((farbe, i) => {
    const ende = (i ? mv.buchsen.schwarz : mv.buchsen.rot).clone().add(mv.gruppe.position).add(v3(0, 0, 0.019));
    steck(bs, g3, ende, v3(0, 0, 1), farbe);
    const lege = schleppKabel(bs, g3, ms.isolierung(isolierfarbe(farbe)));
    const weg = [v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0), v3(ende.x, 0.008, ende.z + 0.022), ende];
    return (x: number) => {
      const dx = i ? 0.004 : -0.004;
      weg[0]!.set(x + 0.008 + dx, H3 - 0.033, -0.007);
      weg[1]!.set(x + 0.009 + dx * 2, H3 - 0.045, -0.026);
      weg[2]!.set(x + 0.006 + dx * 3, 0.005, -0.042);
      weg[3]!.set((x + ende.x) / 2 + dx * 3, 0.005, -0.05 - i * 0.006);
      lege(weg);
    };
  });

  /** zuletzt gelegte Lage der Leitungen je Aufbau: neu gelegt wird nur im sichtbaren Aufbau und nur nach einer Verschiebung */
  const gelegt: number[] = [];
  const leitungenLegen = () => {
    const v = z.versuch, lage = v === 1 ? z.s : v === 2 ? -z.y : z.sm;
    if (v === 0 || gelegt[v] === lage) return;
    gelegt[v] = lage;
    if (v === 1) legeMikro(lage);
    else if (v === 2) legeMikro2(lage);
    else for (const l of empfLeitungen) l(lage);
  };
  const stelle = () => {
    gruppen.forEach((g, i) => { g.visible = i === z.versuch; });
    fest.visible = z.ende === 0;
    daempfer.visible = z.ende === 1;
    const s = 0.6 + z.m * 1.6;
    gewicht.scale.set(s, s, s);
    haenger.position.x = -X0 + 0.089;
    schattenAuf(z.versuch);
    mikro.position.set(z.s, H1, 0);
    mikroName.position.x = z.s;
    wand1.visible = wandName1.visible = wand3.visible = wandName3.visible = z.wand;
    const [re, im] = feldZeiger(z, z.s);
    oszi1.zeige([...(z.ref ? [{ re: K.USender, im: 0, farbe: "#57a6ff" }] : []), { re, im, farbe: "#ffd84a" }]);
    mikro2.position.set(0.31, H2, -z.y);
    leitungenLegen();
    empf.position.set(z.sm, H3, 0);
    empfName.position.x = z.sm;
    if (z.versuch === 3) mv.anzeige.zeige(`${Math.round(anzeigeMW(z) * 1000)}`, "mV");
    zeichneSeil(opts.uhr.t);
  };
  let letzteT = -1;
  B.beiZeichnen(() => {
    if (z.versuch !== 0 || z.zeitlupe === 0 || opts.uhr.t === letzteT) return;
    letzteT = opts.uhr.t;
    zeichneSeil(letzteT);
  });
  stelle();

  let warHoch = hoch();
  const groesse = new ResizeObserver(() => {
    if (hoch() === warHoch) return;
    warHoch = hoch();
    if (z.versuch === 0) B.setzePosen(posen(), ansicht in posen() ? ansicht : "aufbau");
  });
  groesse.observe(host);
  return {
    setZustand(neu) {
      const alt = z.versuch;
      z = normalisiere(neu);
      stelle();
      if (z.versuch !== alt) B.setzePosen(posen(), ansicht in posen() ? ansicht : "aufbau");
    },
    setModus() { /* nur eine Darstellung */ },
    setAnsicht(id) { ansicht = id; B.setAnsicht(id); },
    zuruecksetzen: () => B.zuruecksetzen(),
    dispose: () => { groesse.disconnect(); B.dispose(); },
  };
};
