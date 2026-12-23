// 3D-Szene zum Wellen-Versuch: Seil mit Erreger, Rolle und Gewicht; Schiene mit Sender, Mikrofon und Reflektor; zwei Sender mit Querschiene;
// Mikrowellenschiene. Die Aufbauten sind vier Gruppen, sichtbar ist die des Zustands. Maße in Metern, x nach rechts.
import {
  CanvasTexture, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, Vector3,
} from "three";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten } from "../ui/bausatz";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, anzeigeMW, feldZeiger, normalisiere, seilAmplitude, seilY, type WellenZustand } from "./physik";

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
  B.hintergrund(0x1c2433);
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.35 });
  scene.add(hemisphaerenlicht({ staerke: 1.15 }));
  const sonne = new DirectionalLight(0xffffff, 1.5);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  const gruppen = [new Group(), new Group(), new Group(), new Group()] as const;
  scene.add(...gruppen);
  const box = (gr: Group, b: number, h: number, t: number, m: MeshStandardMaterial | MeshBasicMaterial, x: number, y: number, zz = 0) => {
    const mesh = new Mesh(bs.geometrie(`sw:${b}:${h}:${t}`, () => fasenQuader(b, h, t, Math.min(0.002, Math.min(b, h, t) / 4))), m);
    mesh.position.set(x, y, zz);
    gr.add(mesh);
    return mesh;
  };
  const walze = (gr: Group, r: number, l: number, m: MeshStandardMaterial, x: number, y: number, zz: number, achse: "x" | "y" | "z" = "y") => {
    const mesh = new Mesh(bs.geometrie(`sw-w:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(24, 12))), m);
    if (achse === "x") mesh.rotation.z = Math.PI / 2;
    if (achse === "z") mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, zz);
    gr.add(mesh);
    return mesh;
  };
  const schild = (gr: Group, text: string, x: number, y: number, zz = 0, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    gr.add(s);
    return s;
  };
  const tisch = (gr: Group, breite: number, tiefe: number, x: number) => {
    const gp = grundplatte(bs, breite, tiefe);
    gp.gruppe.position.set(x, -gp.oberseite, 0);
    const s = kontaktschatten(bs, breite, tiefe, 0.8);
    s.position.set(x, -gp.oberseite + 0.0005, 0);
    gr.add(gp.gruppe, s);
  };

  const dunkel = ms.kunststoffGrau;
  const gehaeuse = ms.blech(0x2c3038);
  const holz = ms.blech(0x6b5138);

  // ---- 0: Seil ----
  const g0 = gruppen[0];
  const Y = 0.14, X0 = -K.L / 2;
  /** die kleine laufende Welle wird stärker vergrößert als die stehende */
  const vergr = () => (z.ende === 1 ? 4 : 2);
  tisch(g0, 1.55, 0.36, 0.02);
  box(g0, 0.09, 0.09, 0.1, gehaeuse, X0 - 0.055, 0.045);
  walze(g0, 0.02, 0.012, ms.messing, X0 - 0.055, 0.096, 0);
  const stift = walze(g0, 0.004, Y - 0.09, ms.alu, X0, (Y + 0.09) / 2, 0);
  box(g0, 0.06, 0.008, 0.012, ms.alu, X0 - 0.028, 0.092);
  schild(g0, "Erreger", X0 - 0.06, 0.2);
  // Maßstab unter dem Seil
  box(g0, K.L + 0.02, 0.012, 0.03, holz, 0, 0.006, 0.09);
  for (let cm = 0; cm <= 120; cm += 5) box(g0, cm % 20 === 0 ? 0.0024 : 0.0012, 0.001, cm % 20 === 0 ? 0.022 : 0.012, ms.alu, X0 + cm / 100, 0.0126, 0.085);
  for (let cm = 0; cm <= 120; cm += 20) { const s = beschriftung([{ text: `${cm}` }], 0.022, { mess: true }); s.position.set(X0 + cm / 100, 0.03, 0.115); g0.add(s); }
  // rechtes Ende: Rolle mit Gewicht (fest) oder Dämpfer
  const fest = new Group(), daempfer = new Group();
  g0.add(fest, daempfer);
  walze(fest, 0.007, Y - 0.005, ms.alu, -X0 + 0.0, (Y - 0.005) / 2, -0.02);
  walze(fest, 0.004, 0.04, ms.alu, -X0, Y, 0, "z");
  const rolle = new Mesh(bs.geometrie("sw-rolle", () => new TorusGeometry(0.018, 0.005, 10, bs.seg(28, 16))), ms.messing);
  rolle.position.set(-X0 + 0.07, Y - 0.018, 0);
  fest.add(rolle);
  walze(fest, 0.006, Y - 0.03, ms.alu, -X0 + 0.07, (Y - 0.03) / 2, -0.02);
  box(fest, 0.07, 0.002, 0.002, ms.messing, -X0 + 0.035, Y, 0);
  const haenger = box(fest, 0.0016, 0.07, 0.0016, ms.alu, -X0 + 0.09, Y - 0.055);
  const gewicht = walze(fest, 0.018, 0.03, ms.messing, -X0 + 0.09, Y - 0.1, 0);
  const gewichtName = schild(fest, "Gewicht", -X0 + 0.09, 0.2);
  box(daempfer, 0.05, 0.1, 0.08, dunkel, -X0 + 0.028, Y);
  walze(daempfer, 0.007, Y - 0.05, ms.alu, -X0 + 0.028, (Y - 0.05) / 2, 0);
  schild(daempfer, "Dämpfer", -X0 + 0.02, Y + 0.085);
  void gewichtName;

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
  const oszilloskop = (gr: Group, x: number, zz: number) => {
    box(gr, 0.14, 0.09, 0.07, gehaeuse, x, 0.045, zz);
    const s = schirm();
    const f = new Mesh(bs.geometrie("sw-schirm", () => new PlaneGeometry(0.085, 0.068)), s.mat);
    f.position.set(x - 0.02, 0.048, zz + 0.0362);
    gr.add(f);
    for (let i = 0; i < 3; i++) walze(gr, 0.006, 0.008, ms.alu, x + 0.047, 0.07 - i * 0.022, zz + 0.037, "z");
    schild(gr, "Oszilloskop", x, 0.115, zz, 0.018);
    return s;
  };

  // ---- Schiene mit Maßstab ----
  const schiene = (gr: Group, von: number, bis: number, zz: number, ticks: boolean) => {
    box(gr, bis - von + 0.02, 0.012, 0.03, ms.alu, (von + bis) / 2, 0.012, zz);
    box(gr, 0.02, 0.012, 0.06, gehaeuse, von, 0.006, zz);
    box(gr, 0.02, 0.012, 0.06, gehaeuse, bis, 0.006, zz);
    if (!ticks) return;
    box(gr, bis - von, 0.002, 0.016, holz, (von + bis) / 2, 0.019, zz + 0.022);
    for (let mm = Math.round(von * 100) * 10; mm <= Math.round(bis * 1000); mm += 10) box(gr, mm % 50 === 0 ? 0.0012 : 0.0006, 0.001, mm % 50 === 0 ? 0.014 : 0.008, ms.alu, mm / 1000, 0.0205, zz + 0.022);
    for (let mm = 0; mm <= bis * 1000; mm += 50) if (mm / 1000 >= von) { const s = beschriftung([{ text: `${mm}` }], 0.01, { mess: true }); s.position.set(mm / 1000, 0.03, zz + 0.045); gr.add(s); }
  };
  /** Ultraschallwandler: Metalltopf mit dunkler Membran, Blick in +x */
  const wandler = (gr: Group) => {
    const w = new Group();
    walze(w, 0.012, 0.014, ms.alu, -0.007, 0, 0, "x");
    walze(w, 0.0095, 0.002, dunkel, 0.0006, 0, 0, "x");
    walze(w, 0.003, 0.045, ms.alu, -0.007, -0.03, 0);
    gr.add(w);
    return w;
  };
  const platte = (gr: Group, hoehe: number, m: MeshStandardMaterial) => {
    const p = new Group();
    box(p, 0.006, hoehe, hoehe, m, 0.003, hoehe / 2 + 0.03, 0);
    box(p, 0.02, 0.014, 0.04, gehaeuse, 0.003, 0.025, 0);
    gr.add(p);
    return p;
  };

  // ---- 1: Ultraschall ----
  const g1 = gruppen[1];
  const H1 = 0.07;
  tisch(g1, 0.5, 0.3, 0.14);
  schiene(g1, 0, 0.28, 0, true);
  const sender = wandler(g1); sender.position.set(0, H1, 0);
  schild(g1, "Sender", -0.008, H1 + 0.04);
  const mikro = new Group();
  walze(mikro, 0.008, 0.012, ms.alu, 0.006, 0, 0, "x");
  walze(mikro, 0.006, 0.002, dunkel, 0, 0, 0, "x");
  walze(mikro, 0.0025, 0.045, ms.alu, 0.008, -0.03, 0);
  box(mikro, 0.018, 0.012, 0.036, dunkel, 0.008, -0.047, 0);
  const mikroZeiger = new Mesh(bs.geometrie("sw-zeiger", () => new ConeGeometry(0.0022, 0.012, 8)), new MeshBasicMaterial({ color: 0xffd84a }));
  mikroZeiger.rotation.x = -Math.PI / 2; mikroZeiger.position.set(0, -0.042, 0.026);
  mikro.add(mikroZeiger);
  g1.add(mikro);
  const mikroName = schild(g1, "Mikrofon", 0.2, H1 + 0.04);
  const wand1 = platte(g1, 0.075, ms.blech(0xaab2bd));
  wand1.position.set(K.wandUS, 0, 0);
  const wandName1 = schild(g1, "Reflektor", K.wandUS + 0.01, 0.125);
  const oszi1 = oszilloskop(g1, 0.06, -0.09);
  const fg = digitalGeraet(bs, "sw-gen", 0.09);
  fg.gruppe.position.set(-0.04, 0, 0.085);
  fg.anzeige.zeige("40,0", "kHz");
  g1.add(fg.gruppe);

  // ---- 2: zwei Sender ----
  const g2 = gruppen[2];
  const H2 = 0.07;
  tisch(g2, 0.86, 0.54, 0);
  const quellen = [-1, 1].map((s) => { const w = wandler(g2); w.position.set(-0.3, H2, (-s * K.d) / 2); return w; });
  schild(g2, "zwei Sender", -0.3, H2 + 0.05);
  const quer = new Group();
  schiene(quer, -K.yMax, K.yMax, 0, false);
  quer.rotation.y = Math.PI / 2;
  quer.position.x = 0.31;
  g2.add(quer);
  for (let mm = -200; mm <= 200; mm += 50) { const s = beschriftung([{ text: `${mm}` }], 0.022, { mess: true }); s.position.set(0.36, 0.022, -mm / 1000); g2.add(s); }
  const mikro2 = new Group();
  walze(mikro2, 0.008, 0.012, ms.alu, 0.006, 0, 0, "x");
  walze(mikro2, 0.006, 0.002, dunkel, 0, 0, 0, "x");
  walze(mikro2, 0.0025, 0.045, ms.alu, 0.008, -0.03, 0);
  box(mikro2, 0.036, 0.012, 0.018, dunkel, 0.008, -0.047, 0);
  g2.add(mikro2);
  oszilloskop(g2, -0.05, -0.19).verweise();

  // ---- 3: Mikrowellen ----
  const g3 = gruppen[3];
  const H3 = 0.1;
  tisch(g3, 0.72, 0.32, 0.25);
  schiene(g3, 0, 0.55, 0, true);
  // Hornstrahler
  const horn = new Mesh(bs.geometrie("sw-horn", () => new CylinderGeometry(0.038, 0.014, 0.07, 4, 1, true)), ms.messing);
  horn.rotation.z = -Math.PI / 2; horn.position.set(-0.035, H3, 0);
  (horn.material as MeshStandardMaterial).side = DoubleSide;
  g3.add(horn);
  box(g3, 0.05, 0.04, 0.04, gehaeuse, -0.085, H3, 0);
  walze(g3, 0.006, H3 - 0.02, ms.alu, -0.075, H3 / 2, 0);
  schild(g3, "Sender", -0.05, H3 + 0.065);
  const empf = new Group();
  box(empf, 0.006, 0.05, 0.004, ms.messing, 0, 0, 0);
  box(empf, 0.014, 0.012, 0.016, dunkel, 0.006, -0.03, 0);
  walze(empf, 0.003, H3 - 0.04, ms.alu, 0.008, -(H3 - 0.02) / 2 - 0.02, 0);
  box(empf, 0.02, 0.012, 0.04, dunkel, 0.008, -(H3 - 0.022), 0);
  g3.add(empf);
  const empfName = schild(g3, "Empfänger", 0.35, H3 + 0.05);
  const wand3 = platte(g3, 0.14, ms.blech(0xaab2bd));
  wand3.position.set(K.wandMW, 0, 0);
  const wandName3 = schild(g3, "Metallplatte", K.wandMW, 0.21);
  const mv = digitalGeraet(bs, "sw-mv", 0.11);
  mv.gruppe.position.set(0.18, 0, -0.1);
  g3.add(mv.gruppe);

  const stelle = () => {
    gruppen.forEach((g, i) => { g.visible = i === z.versuch; });
    fest.visible = z.ende === 0;
    daempfer.visible = z.ende === 1;
    const s = 0.6 + z.m * 1.6;
    gewicht.scale.set(s, s, s);
    haenger.position.x = gewicht.position.x = -X0 + 0.09;
    mikro.position.set(z.s, H1, 0);
    mikroName.position.x = z.s;
    wand1.visible = wandName1.visible = wand3.visible = wandName3.visible = z.wand;
    const [re, im] = feldZeiger(z, z.s);
    oszi1.zeige([...(z.ref ? [{ re: K.USender, im: 0, farbe: "#57a6ff" }] : []), { re, im, farbe: "#ffd84a" }]);
    mikro2.position.set(0.31, H2, -z.y);
    quellen[1]!.visible = true;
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
