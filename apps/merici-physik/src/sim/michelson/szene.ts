// 3D-Szene des Michelson-Interferometers auf der optischen Grundplatte. Koordinaten in m: y nach oben.
// Laser vorn (läuft nach −z), Strahlteiler in der Mitte, Spiegel 1 hinten, Spiegel 2 rechts an der Mikrometerschraube, Linse und Schirm links.
// Bei Mikrowellen: Sender, Teilerplatte, zwei Metallplatten und Empfänger an denselben Stellen. Rechnung in physik.ts.
import { BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Sprite } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { empfang, erwaermungK, helligkeit, normalisiere, type MiZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 30, el: 40, dist: 1.0, ziel: [0, 0.075, -0.01], schmal: 1.0 },
  oben: { az: 0, el: 86, dist: 1.05, ziel: [0, 0.02, -0.03], schmal: 0.95 },
  schirm: { az: 66, el: 20, dist: 0.62, ziel: [-0.12, 0.07, 0], schmal: 1.0 },
};
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
const Y0 = 0.018;
/** Höhe des Strahls */
const Y = 0.085;
const M1 = new Vector3(0, Y, -0.17);
const M2 = new Vector3(0.19, Y, 0);
const QUELLE = new Vector3(0, Y, 0.17);
const SCHIRM = new Vector3(-0.23, Y, 0);

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: MiZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.75 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  const block = (b: number, h: number, t: number) => bs.geometrie(`mi-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, 0.002));
  const zyl = (r: number, l: number) => bs.geometrie(`mi-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(18, 10)));
  const alu = ms.alu, schwarz = ms.kunststoffSchwarz, blech = ms.blech(0x8b929c);
  const schilder: Sprite[] = [];
  const schild = (g: Group | typeof scene, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  const quader = (g: Group, m: typeof blech, b: number, h: number, t: number, x: number, y: number, zz: number) => {
    const mesh = new Mesh(block(b, h, t), m);
    mesh.position.set(x, y, zz);
    g.add(mesh);
    return mesh;
  };
  /** Reiter mit Stange: trägt ein Bauteil in Strahlhöhe */
  const halter = (g: Group, x: number, zz: number, bis = Y - 0.025) => {
    quader(g, schwarz, 0.05, 0.022, 0.05, x, Y0 + 0.011, zz);
    const st = new Mesh(zyl(0.0045, bis - Y0 - 0.02), alu);
    st.position.set(x, (Y0 + 0.02 + bis) / 2, zz);
    g.add(st);
  };

  const gp = grundplatte(bs, 0.58, 0.46, { material: ms.blech(0x2f353d) });
  scene.add(gp.gruppe, kontaktschatten(bs, 0.58, 0.46, 0.8));

  // ---- Strahlen: Zylinder zwischen zwei Punkten
  const strahlMat = bs.material("mi-strahl", () => new MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.85 }));
  const strahlen = new Group();
  scene.add(strahlen);
  const strahl = (a: Vector3, b: Vector3, r: number, versatz = 0) => {
    const d = b.clone().sub(a);
    const m = new Mesh(bs.geometrie("mi-einheit", () => new CylinderGeometry(1, 1, 1, 8)), strahlMat);
    m.scale.set(r, d.length(), r);
    m.position.copy(a).addScaledVector(d, 0.5).add(new Vector3(versatz, 0, versatz));
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
    strahlen.add(m);
    return m;
  };
  const MITTE = new Vector3(0, Y, 0);
  strahl(QUELLE.clone().setZ(0.13), MITTE, 0.0018);
  strahl(MITTE, M1, 0.0018);
  strahl(MITTE, M2, 0.0018);
  strahl(MITTE, new Vector3(-0.08, Y, 0), 0.0024);
  // hinter der Linse weitet sich das Licht
  const kegel = new Mesh(bs.geometrie("mi-kegel", () => new ConeGeometry(0.045, 0.15, 24, 1, true)), bs.material("mi-kegelmat", () => new MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.14, side: DoubleSide, depthWrite: false })));
  kegel.rotation.z = -Math.PI / 2;
  kegel.position.set(-0.155, Y, 0);
  strahlen.add(kegel);

  // ======== Licht: Laser, Strahlteiler, Spiegel, Linse, Schirm
  const licht = new Group();
  scene.add(licht);
  quader(licht, ms.blech(0x1f2937), 0.055, 0.05, 0.15, 0, Y, 0.2);
  quader(licht, schwarz, 0.04, Y - Y0 - 0.025, 0.1, 0, (Y - 0.025 + Y0) / 2, 0.2);
  const laserSchild = schild(licht, "Laser", 0.02, Y + 0.055, 0.21);
  // Strahlteiler: dünne Glasplatte unter 45°
  const glas = bs.material("mi-glas", () => new MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.45, side: DoubleSide }));
  const teiler = new Mesh(bs.geometrie("mi-teiler", () => new BoxGeometry(0.07, 0.06, 0.004)), glas);
  teiler.position.copy(MITTE);
  teiler.rotation.y = Math.PI / 4;
  scene.add(teiler);
  halter(scene as unknown as Group, 0, 0, Y - 0.03);
  schild(scene, "Strahlteiler", -0.02, Y + 0.06, 0.02);
  const spiegelMat = ms.blech(0xdfe7ef);
  const spiegel = (g: Group, pos: Vector3, quer: boolean) => {
    const s = new Group();
    s.position.copy(pos);
    if (quer) s.rotation.y = -Math.PI / 2;
    quader(s, spiegelMat, 0.05, 0.05, 0.004, 0, 0, 0.002 * (quer ? 1 : 1));
    quader(s, schwarz, 0.062, 0.062, 0.012, 0, 0, -0.007);
    g.add(s);
    return s;
  };
  spiegel(licht, M1, false);
  halter(licht, M1.x, M1.z - 0.012, Y - 0.028);
  schild(licht, "Spiegel 1", M1.x, Y + 0.058, M1.z);
  const s2 = spiegel(licht, M2, true);
  halter(licht, M2.x + 0.012, M2.z, Y - 0.028);
  // Justierschrauben hinter beiden Spiegeln
  for (const [dx, dy] of [[-0.022, 0.022], [0.022, -0.022]] as const) {
    const a1 = new Mesh(zyl(0.004, 0.016), alu);
    a1.rotation.x = Math.PI / 2;
    a1.position.set(M1.x + dx, Y + dy, M1.z - 0.02);
    const a2 = new Mesh(zyl(0.004, 0.016), alu);
    a2.rotation.z = Math.PI / 2;
    a2.position.set(M2.x + 0.02, Y + dy, M2.z + dx);
    licht.add(a1, a2);
  }
  // Metallstab mit Heizwicklung an Spiegel 2
  const stab = new Group();
  const kern = new Mesh(zyl(0.006, 0.075), alu);
  kern.rotation.z = Math.PI / 2;
  stab.add(kern);
  const heiz = ms.blech(0xb45309);
  for (let i = 0; i < 7; i++) {
    const ring = new Mesh(zyl(0.01, 0.004), heiz);
    ring.rotation.z = Math.PI / 2;
    ring.position.x = -0.022 + i * 0.0073;
    stab.add(ring);
  }
  stab.position.set(M2.x + 0.05, Y, 0);
  licht.add(stab);
  const stuetze = quader(licht, schwarz, 0.016, Y - Y0 + 0.012, 0.03, M2.x + 0.085, (Y + Y0) / 2 + 0.006, 0);
  const stabSchild = schild(licht, "Metallstab", M2.x + 0.07, Y - 0.01, 0.07, 0.019);
  schild(licht, "Spiegel 2", M2.x, Y + 0.058, M2.z);
  const thermo = digitalGeraet(bs, "thermometer", 0.11);
  thermo.gruppe.position.set(0.3, Y0, -0.11);
  thermo.gruppe.rotation.y = -0.35;
  const fuehler = kabel(bs, new Vector3(M2.x + 0.06, Y + 0.008, -0.006), new Vector3(0.27, Y0 + 0.03, -0.11), "schwarz", { durchhang: 0.005 });
  licht.add(thermo.gruppe, fuehler);
  const thermoSchild = schild(licht, "Thermometer", 0.3, Y0 + 0.095, -0.11, 0.019);
  // Hebel und Mikrometerschraube rechts
  const schraube = new Group();
  schraube.position.set(0.245, Y, 0);
  const huelse = new Mesh(zyl(0.008, 0.035), alu);
  huelse.rotation.z = Math.PI / 2;
  const trommel = new Group();
  const tm = new Mesh(zyl(0.014, 0.028), blech);
  tm.rotation.z = Math.PI / 2;
  trommel.add(tm);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 2 * Math.PI;
    quader(trommel, schwarz, 0.02, 0.0012, 0.0012, -0.003, 0.0142 * Math.cos(a), 0.0142 * Math.sin(a));
  }
  trommel.position.x = 0.028;
  schraube.add(huelse, trommel);
  licht.add(schraube);
  const bock = quader(licht, schwarz, 0.02, Y - Y0, 0.024, 0.235, (Y + Y0) / 2 - 0.006, 0);
  const schraubenSchild = schild(licht, "Mikrometerschraube", 0.25, Y - 0.01, 0.07, 0.019);
  // Linse
  const linse = new Mesh(bs.geometrie("mi-linse", () => new CylinderGeometry(0.024, 0.024, 0.006, 32)), glas);
  linse.rotation.z = Math.PI / 2;
  linse.position.set(-0.08, Y, 0);
  licht.add(linse);
  halter(licht, -0.08, 0, Y - 0.022);
  const linsenSchild = schild(licht, "Linse", -0.08, Y + 0.045, 0.01);
  // Schirm mit Ringen (Leinwand als Textur)
  const leinwand = document.createElement("canvas");
  leinwand.width = leinwand.height = 192;
  const tex = bs.textur("mi-ringe", () => new CanvasTexture(leinwand));
  tex.colorSpace = SRGBColorSpace;
  const flaeche = new Mesh(bs.geometrie("mi-schirmflaeche", () => new PlaneGeometry(0.12, 0.12)), bs.material("mi-schirmmat", () => new MeshBasicMaterial({ map: tex })));
  flaeche.position.copy(SCHIRM).add(new Vector3(0.004, 0, 0));
  flaeche.rotation.y = Math.PI / 2;
  licht.add(flaeche);
  quader(licht, blech, 0.006, 0.13, 0.13, SCHIRM.x - 0.001, Y, 0);
  quader(licht, schwarz, 0.04, Y - 0.065 - Y0, 0.08, SCHIRM.x, (Y - 0.065 + Y0) / 2, 0);
  schild(licht, "Schirm", SCHIRM.x, Y + 0.09, 0);

  // ======== Küvette in Arm 1 mit Schlauch, Pumpe und Manometer
  const kuevette = new Group();
  scene.add(kuevette);
  const rohr = new Mesh(bs.geometrie("mi-rohr", () => new CylinderGeometry(0.016, 0.016, 0.07, 24, 1, true)), glas);
  rohr.rotation.x = Math.PI / 2;
  rohr.position.set(0, Y, -0.095);
  kuevette.add(rohr);
  for (const dz of [-0.035, 0.035]) {
    const ende = new Mesh(zyl(0.018, 0.006), glas);
    ende.rotation.x = Math.PI / 2;
    ende.position.set(0, Y, -0.095 + dz);
    kuevette.add(ende);
  }
  halter(kuevette, 0, -0.095, Y - 0.016);
  const mano = digitalGeraet(bs, "manometer", 0.11);
  mano.gruppe.position.set(-0.15, Y0, -0.16);
  mano.gruppe.rotation.y = 0.35;
  kuevette.add(mano.gruppe, kabel(bs, new Vector3(-0.012, Y + 0.012, -0.095), new Vector3(-0.12, Y0 + 0.03, -0.16), "schwarz", { durchhang: 0.005 }));
  schild(kuevette, "Küvette", 0.06, Y + 0.035, -0.1);
  schild(kuevette, "Manometer", -0.15, Y0 + 0.095, -0.16, 0.019);

  // ======== Mikrowellen
  const mw = new Group();
  scene.add(mw);
  const horn = (x: number, zz: number, drehung: number) => {
    const g = new Group();
    g.position.set(x, Y, zz);
    g.rotation.y = drehung;
    // Öffnung zeigt nach +z der Gruppe
    const trichter = new Mesh(bs.geometrie("mi-horn", () => new CylinderGeometry(0.038, 0.014, 0.07, 4, 1, true)), bs.material("mi-hornmat", () => new MeshBasicMaterial({ color: 0x9aa4b2, side: DoubleSide })));
    trichter.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    g.add(trichter);
    quader(g, ms.blech(0x1d4ed8), 0.045, 0.04, 0.05, 0, 0, -0.06);
    mw.add(g);
  };
  horn(0, 0.16, Math.PI);
  horn(-0.17, 0, Math.PI / 2);
  halter(mw, 0, 0.215, Y - 0.02);
  halter(mw, -0.225, 0, Y - 0.02);
  schild(mw, "Sender", 0.02, Y + 0.06, 0.2);
  schild(mw, "Empfänger", -0.2, Y + 0.065, 0);
  const platte = (x: number, zz: number, quer: boolean) => {
    const g = new Group();
    g.position.set(x, Y, zz);
    if (quer) g.rotation.y = Math.PI / 2;
    quader(g, spiegelMat, 0.11, 0.1, 0.005, 0, 0, 0);
    quader(g, schwarz, 0.04, Y - 0.05 - Y0, 0.03, 0, -(Y - Y0 + 0.05) / 2, 0);
    mw.add(g);
    return g;
  };
  platte(0, -0.175, false);
  const p2 = platte(M2.x, 0, true);
  schild(mw, "Platte 1", 0.085, Y + 0.035, -0.175);
  const p2Schild = schild(mw, "Platte 2", M2.x, Y + 0.085, 0);
  const band = massband(bs, 0.16);
  band.position.set(M2.x - 0.04, Y0 + 0.002, 0.075);
  mw.add(band);
  const strom = digitalGeraet(bs, "ampere", 0.11);
  strom.gruppe.position.set(-0.19, Y0, 0.14);
  strom.gruppe.rotation.y = 0.3;
  mw.add(strom.gruppe);

  // Handvakuumpumpe mit Schlauch zur Küvette
  const pumpe = new Group();
  pumpe.position.set(0.11, Y0 + 0.02, -0.17);
  const zylinder = new Mesh(zyl(0.016, 0.07), ms.blech(0x1d4ed8));
  zylinder.rotation.z = Math.PI / 2;
  pumpe.add(zylinder);
  quader(pumpe, schwarz, 0.01, 0.014, 0.06, 0.012, 0.022, 0);
  kuevette.add(pumpe, kabel(bs, new Vector3(0.012, Y + 0.012, -0.095), new Vector3(0.075, Y0 + 0.03, -0.17), "schwarz", { durchhang: 0.005 }));

  const zeichneRinge = () => {
    const g = leinwand.getContext("2d")!;
    const farbe = z.laser === 2 ? [40, 255, 90] : [255, 40, 40];
    g.fillStyle = "#0a0a0c";
    g.fillRect(0, 0, 192, 192);
    const v = g.createRadialGradient(96, 96, 0, 96, 96, 92);
    for (let i = 0; i <= 48; i++) {
      const r = i / 48, h = helligkeit(z, r) * (1 - 0.6 * r * r);
      v.addColorStop(r, `rgb(${farbe.map((c) => Math.round(8 + (c - 8) * h)).join(",")})`);
    }
    g.fillStyle = v;
    g.beginPath();
    g.arc(96, 96, 92, 0, 2 * Math.PI);
    g.fill();
    tex.needsUpdate = true;
  };

  let gezeichnet = "";
  const anwenden = () => {
    const welle = z.versuch === 1;
    licht.visible = !welle;
    mw.visible = welle;
    kuevette.visible = z.versuch === 2;
    kegel.visible = !welle;
    schraube.visible = bock.visible = z.versuch === 0 || z.versuch === 1;
    stab.visible = stuetze.visible = stabSchild.visible = z.versuch === 3;
    thermo.gruppe.visible = fuehler.visible = thermoSchild.visible = z.versuch === 3;
    thermo.anzeige.zeige(erwaermungK(z).toFixed(2).replace(".", ","), "K");
    schraubenSchild.visible = z.versuch === 0;
    laserSchild.visible = linsenSchild.visible = true;
    const farbe = welle ? 0x22c3ee : z.laser === 2 ? 0x22ee55 : 0xff3030;
    strahlMat.color.setHex(farbe);
    (kegel.material as MeshBasicMaterial).color.setHex(farbe);
    strahlMat.opacity = modus === "schema" ? 1 : welle ? 0.3 : 0.75;
    // Spiegelweg sichtbar übertrieben
    s2.position.x = M2.x + (z.versuch === 3 ? -z.w * 3e-5 : z.x * 2e-5);
    trommel.rotation.x = (z.x / 500) * 2 * Math.PI * 4;
    p2.position.x = M2.x + (z.s - 50) / 1000;
    p2Schild.position.x = p2.position.x;
    mano.anzeige.zeige(String(z.p), "hPa");
    strom.anzeige.zeige(String(empfang(z)), "µA");
    const schluessel = `${z.laser}:${helligkeit(z).toFixed(3)}:${helligkeit(z, 0.5).toFixed(3)}`;
    if (!welle && schluessel !== gezeichnet) { gezeichnet = schluessel; zeichneRinge(); }
    B.hintergrund(FARBEN[modus]);
  };

  anwenden();
  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); anwenden(); },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
