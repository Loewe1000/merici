// 3D-Szene des Mach-Zehnder-Interferometers auf der optischen Grundplatte. Koordinaten in m: y nach oben.
// Quelle links, Strahlteiler 1 vorn links, Arm 1 läuft nach hinten und dann nach rechts, Arm 2 nach rechts und dann nach hinten;
// Strahlteiler 2 hinten rechts, D1 dahinter rechts, D2 dahinter hinten. Die Strahlen zeigen nur die Wege des Aufbaus, kein Photon.
import { BoxGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, TorusGeometry, Vector3, type Sprite } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { einzelKlicks, normalisiere, type MzZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 14, el: 50, dist: 0.92, ziel: [0.01, 0.04, -0.035], schmal: 1.05 },
  oben: { az: 0, el: 87, dist: 0.98, ziel: [0.01, 0.02, -0.035], schmal: 1.0 },
};
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
const Y0 = 0.018;
const Y = 0.075;
const X0 = -0.11, X1 = 0.11, Z0 = 0.07, Z1 = -0.11;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: MzZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.8 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  const block = (b: number, h: number, t: number) => bs.geometrie(`mz-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, 0.002));
  const zyl = (r: number, l: number) => bs.geometrie(`mz-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(20, 10)));
  const alu = ms.alu, schwarz = ms.kunststoffSchwarz, metall = ms.blech(0x8b929c);
  const glas = bs.material("mz-glas", () => new MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.42, side: DoubleSide, depthWrite: false }));
  const spiegelMat = ms.blech(0xdfe7ef);
  const schilder: Sprite[] = [];
  const schild = (g: Group, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  const quader = (g: Group, m: typeof metall, b: number, h: number, t: number, x: number, y: number, zz: number) => {
    const mesh = new Mesh(block(b, h, t), m);
    mesh.position.set(x, y, zz);
    g.add(mesh);
    return mesh;
  };
  const halter = (g: Group, x: number, zz: number, bis = Y - 0.022) => {
    quader(g, schwarz, 0.04, 0.02, 0.04, x, Y0 + 0.01, zz);
    const st = new Mesh(zyl(0.0045, bis - Y0 - 0.016), alu);
    st.position.set(x, (Y0 + 0.016 + bis) / 2, zz);
    g.add(st);
  };
  const gruppe = (g: Group = scene as unknown as Group) => { const n = new Group(); g.add(n); return n; };

  const gp = grundplatte(bs, 0.56, 0.42, { material: ms.blech(0x2f353d) });
  gp.gruppe.position.z = -0.03;
  const schatten = kontaktschatten(bs, 0.56, 0.42, 0.8);
  schatten.position.z = -0.03;
  scene.add(gp.gruppe, schatten);

  // ---- Strahlen
  const strahlMat = bs.material("mz-strahl", () => new MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85 }));
  const strahl = (g: Group, ax: number, az: number, bx: number, bz: number) => {
    const d = new Vector3(bx - ax, 0, bz - az);
    const m = new Mesh(bs.geometrie("mz-einheit", () => new CylinderGeometry(1, 1, 1, 8)), strahlMat);
    m.scale.set(0.0018, d.length(), 0.0018);
    m.position.set((ax + bx) / 2, Y, (az + bz) / 2);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    g.add(m);
    return m;
  };
  const basis = gruppe();
  strahl(basis, -0.18, Z0, X0, Z0);
  // Arm 1 (mit Spiegel hinten links), Arm 2 (mit Spiegel vorn rechts)
  const arm1a = gruppe(), arm1b = gruppe(), arm2a = gruppe(), arm2b = gruppe();
  strahl(arm1a, X0, Z0, X0, -0.02);
  strahl(arm1b, X0, -0.02, X0, Z1);
  strahl(arm1b, X0, Z1, X1, Z1);
  strahl(arm2a, X0, Z0, 0.065, Z0);
  strahl(arm2b, 0.065, Z0, X1, Z0);
  strahl(arm2b, X1, Z0, X1, Z1);
  const aus1 = gruppe(), aus2 = gruppe();
  strahl(aus1, X1, Z1, 0.2, Z1);
  strahl(aus2, X1, Z1, X1, -0.2);

  // ---- Quelle
  quader(basis, ms.blech(0x1f2937), 0.08, 0.05, 0.05, -0.215, Y, Z0);
  halter(basis, -0.215, Z0, Y - 0.026);
  schild(basis, "Quelle", -0.22, Y + 0.052, Z0 + 0.02);

  // ---- Strahlteiler (Würfel) und Spiegel unter 45°
  const teiler = (x: number, zz: number) => {
    const g = gruppe();
    g.position.set(x, 0, zz);
    const w = new Mesh(block(0.032, 0.032, 0.032), glas);
    w.position.y = Y;
    g.add(w);
    const diag = new Mesh(bs.geometrie("mz-diag", () => new BoxGeometry(0.044, 0.03, 0.0012)), glas);
    diag.position.y = Y;
    diag.rotation.y = Math.PI / 4;
    g.add(diag);
    halter(g, 0, 0, Y - 0.016);
    return g;
  };
  teiler(X0, Z0);
  const teiler2 = teiler(X1, Z1);
  schild(basis, "Teiler 1", X0 - 0.035, Y + 0.03, Z0 + 0.055, 0.019);
  const t2Schild = schild(basis, "Teiler 2", X1 + 0.05, Y + 0.06, Z1 - 0.01, 0.019);
  const spiegel = (x: number, zz: number) => {
    const g = gruppe();
    g.position.set(x, 0, zz);
    const s = new Group();
    s.position.y = Y;
    s.rotation.y = Math.PI / 4;
    quader(s, spiegelMat, 0.044, 0.044, 0.004, 0, 0, 0);
    g.add(s);
    halter(g, 0, 0, Y - 0.022);
    return g;
  };
  // Spiegel von Arm 1 auf einem Stellschlitten
  const s1 = spiegel(X0, Z1);
  quader(s1, metall, 0.055, 0.012, 0.055, 0, Y0 + 0.004, 0);
  spiegel(X1, Z0);
  schild(basis, "Arm 1", X0 - 0.045, Y + 0.02, -0.04);
  schild(basis, "Arm 2", 0.02, Y + 0.02, Z0 + 0.05);

  // ---- Sperrblech
  const sperre = gruppe();
  quader(sperre, ms.blech(0x52525b), 0.05, 0.05, 0.006, 0, Y, 0);
  halter(sperre, 0, 0, Y - 0.025);

  // ---- Polarisationsfilter: Ring mit Scheibe, der Strich zeigt die Durchlassrichtung
  const filterScheibe = () => {
    const g = gruppe();
    const ring = new Mesh(bs.geometrie("mz-ring", () => new TorusGeometry(0.019, 0.0035, 8, bs.seg(28, 16))), schwarz);
    const scheibe = new Mesh(zyl(0.018, 0.002), bs.material("mz-folie", () => new MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })));
    scheibe.rotation.x = Math.PI / 2;
    const strich = new Mesh(block(0.034, 0.0025, 0.003), ms.blech(0xfacc15));
    const dreh = new Group();
    dreh.add(ring, scheibe, strich);
    dreh.position.y = Y;
    g.add(dreh);
    halter(g, 0, 0, Y - 0.022);
    return { g, strich };
  };
  const f1 = filterScheibe(), f2 = filterScheibe(), r1 = filterScheibe(), r2 = filterScheibe();
  f1.g.position.set(X0, 0, -0.045);
  f1.g.rotation.y = 0;
  f2.g.position.set(0.035, 0, Z0);
  f2.g.rotation.y = Math.PI / 2;
  r1.g.position.set(0.158, 0, Z1);
  r1.g.rotation.y = Math.PI / 2;
  r2.g.position.set(X1, 0, -0.158);

  // ---- Detektoren und Zähler
  const detektor = (x: number, zz: number, dreh: number, name: string) => {
    const g = gruppe();
    g.position.set(x, 0, zz);
    g.rotation.y = dreh;
    quader(g, ms.blech(0x334155), 0.045, 0.045, 0.045, 0, Y, 0);
    const linse = new Mesh(zyl(0.012, 0.006), glas);
    linse.rotation.x = Math.PI / 2;
    linse.position.set(0, Y, 0.025);
    g.add(linse);
    halter(g, 0, 0, Y - 0.023);
    const led = new Mesh(zyl(0.005, 0.006), bs.material(`mz-led-${name}`, () => new MeshBasicMaterial({ color: 0x14532d })));
    led.position.set(0, Y + 0.026, 0);
    g.add(led);
    return led;
  };
  const led1 = detektor(0.215, Z1, -Math.PI / 2, "1");
  const led2 = detektor(X1, -0.21, 0, "2");
  schild(basis, "D1", 0.228, Y + 0.056, Z1, 0.034);
  schild(basis, "D2", X1 - 0.04, Y + 0.056, -0.215, 0.034);
  const zaehlKasten = gruppe();
  quader(zaehlKasten, ms.blech(0xd6d3d1), 0.11, 0.045, 0.07, 0.19, Y0 + 0.023, 0.08);
  zaehlKasten.add(
    kabel(bs, new Vector3(0.235, Y - 0.02, Z1), new Vector3(0.22, Y0 + 0.03, 0.045), "schwarz", { durchhang: 0.004 }),
    kabel(bs, new Vector3(X1 + 0.02, Y - 0.02, -0.215), new Vector3(0.17, Y0 + 0.03, 0.045), "schwarz", { durchhang: 0.004 }),
  );
  schild(zaehlKasten, "Zähler", 0.2, Y0 + 0.085, 0.09, 0.019);

  let klicks = 0, timer = 0;
  const licht = (led: Mesh, an: boolean) => (led.material as MeshBasicMaterial).color.setHex(an ? 0x4ade80 : 0x14532d);
  const anwenden = () => {
    teiler2.visible = t2Schild.visible = z.bs2 !== 0;
    sperre.visible = z.sperre !== 0;
    sperre.position.set(z.sperre === 1 ? X0 : 0.065, 0, z.sperre === 1 ? -0.02 : Z0);
    sperre.rotation.y = z.sperre === 1 ? 0 : Math.PI / 2;
    f1.g.visible = f2.g.visible = z.pf;
    r1.g.visible = r2.g.visible = z.rad > 0;
    // Strich: Durchlassrichtung; 0° waagerecht
    f1.strich.rotation.z = ((45 - z.theta / 2) * Math.PI) / 180;
    f2.strich.rotation.z = ((45 + z.theta / 2) * Math.PI) / 180;
    r1.strich.rotation.z = r2.strich.rotation.z = ([0, 0, 45, 90, -45][z.rad]! * Math.PI) / 180;
    arm1b.visible = z.sperre !== 1;
    arm2b.visible = z.sperre !== 2;
    // Arm 1 sichtbar stark übertrieben länger
    const dz = -(z.d / 1600) * 0.006;
    s1.position.z = Z1 + dz;
    const farbe = z.q === 2 ? 0xb91c5c : 0xff3b30;
    strahlMat.color.setHex(farbe);
    strahlMat.opacity = z.zu ? 0 : modus === "schema" ? 1 : z.q === 0 ? 0.85 : 0.35;
    const jetzt = z.q !== 0 && z.modus === 1 ? z.n : 0;
    if (jetzt === klicks + 1) {
      // ein einzelnes Photon: genau eine Diode blinkt (oder keine, wenn es geschluckt wurde)
      window.clearTimeout(timer);
      const vorher = einzelDiode({ ...z, n: jetzt - 1 }), nachher = einzelDiode(z);
      licht(led1, nachher[0] > vorher[0]);
      licht(led2, nachher[1] > vorher[1]);
      timer = window.setTimeout(() => { licht(led1, false); licht(led2, false); }, 500);
    } else if (jetzt !== klicks) { licht(led1, false); licht(led2, false); }
    klicks = jetzt;
    B.hintergrund(FARBEN[modus]);
  };
  const einzelDiode = (s: MzZustand): [number, number] => {
    const k = einzelKlicks(s);
    return [k.mit.d1 + k.ohne.d1, k.mit.d2 + k.ohne.d2];
  };

  anwenden();
  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); anwenden(); },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      window.clearTimeout(timer);
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
