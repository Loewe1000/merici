// 3D-Szene des Schul-Röntgengeräts: aufrechtes Gehäuse mit Bedienpult links, abgeschirmter Röhrenkammer und Experimentierkammer mit Bleiglastür
// (Kollimator, Goniometer mit Kristall und Zählrohrarm). Maße in m, y nach oben.
// Die Strahlung läuft von links (Röhre) zum Kristall in der Mitte des Goniometers; das Zählrohr schwenkt beim doppelten Winkel nach hinten.
import { BoxGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, type Sprite } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kontaktschatten } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, sonde, teilkreis } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { aktuell, normalisiere, rate, zaehlung, type RxZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 6, el: 30, dist: 1.22, ziel: [-0.08, 0.09, -0.02], schmal: 1.0 },
  oben: { az: 0, el: 87, dist: 1.18, ziel: [-0.08, 0.02, -0.03], schmal: 0.95 },
  gonio: { az: 15, el: 58, dist: 0.5, ziel: [0.07, 0.05, -0.05], schmal: 1.0 },
};
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
const Y0 = 0.018;
/** Höhe des Strahls */
const Y = 0.085;
/** Mitte des Goniometers */
const GX = 0.07;
const ARM = 0.15;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: RxZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.75 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.4, 1, 0.7);
  scene.add(sonne);

  const block = (b: number, h: number, t: number) => bs.geometrie(`rx-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, 0.002));
  const zyl = (r: number, l: number) => bs.geometrie(`rx-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(24, 12)));
  const schilder: Sprite[] = [];
  const schild = (g: Group | typeof scene, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  const quader = (g: Group | typeof scene, m: MeshBasicMaterial | ReturnType<typeof ms.blech>, b: number, h: number, t: number, x: number, y: number, zz: number) => {
    const mesh = new Mesh(block(b, h, t), m);
    mesh.position.set(x, y, zz);
    g.add(mesh);
    return mesh;
  };

  const gp = grundplatte(bs, 0.82, 0.38, { material: ms.blech(0x39414c) });
  gp.gruppe.position.set(-0.08, 0, -0.03);
  const schatten = kontaktschatten(bs, 0.82, 0.38, 0.8);
  schatten.position.x = -0.08;
  scene.add(gp.gruppe, schatten);

  // ======== Gehäuse: hohe Rückwand, Seiten, Dachholme und Bleiglastür vorn mit Griff und Sicherheitsschalter
  const H = 0.23;
  const gehaeuse = new Group();
  scene.add(gehaeuse);
  const wand = ms.blech(0xb9c0c9), rahmen = ms.blech(0x6b7280);
  quader(gehaeuse, wand, 0.66, H, 0.012, 0, Y0 + H / 2, -0.214);
  for (const x of [-0.324, 0.324]) quader(gehaeuse, wand, 0.012, H, 0.07, x, Y0 + H / 2, -0.175);
  for (const x of [-0.324, 0.324]) quader(gehaeuse, wand, 0.012, 0.05, 0.3, x, Y0 + 0.025, -0.005);
  for (const x of [-0.318, -0.155, 0.318]) quader(gehaeuse, rahmen, 0.014, H, 0.014, x, Y0 + H / 2, 0.145);
  for (const x of [-0.318, -0.155, 0.318]) quader(gehaeuse, rahmen, 0.012, 0.012, 0.36, x, Y0 + H, -0.03);
  quader(gehaeuse, rahmen, 0.648, 0.016, 0.016, 0, Y0 + H, 0.145);
  quader(gehaeuse, rahmen, 0.648, 0.014, 0.014, 0, Y0 + 0.007, 0.145);
  // Trennwand zur Röhrenkammer mit Öffnung für den Kollimator
  quader(gehaeuse, wand, 0.01, Y - Y0 - 0.02, 0.35, -0.155, (Y - 0.02 + Y0) / 2, -0.035);
  for (const [t, zz] of [[0.19, -0.115], [0.11, 0.085]] as const) quader(gehaeuse, wand, 0.01, 0.04, t, -0.155, Y, zz);
  quader(gehaeuse, wand, 0.01, H - (Y - Y0) - 0.02, 0.35, -0.155, (Y + 0.02 + Y0 + H) / 2, -0.035);
  const bleiglas = bs.material("rx-bleiglas", () => new MeshBasicMaterial({ color: 0xd8c25a, transparent: true, opacity: 0.08, side: DoubleSide, depthWrite: false }));
  quader(gehaeuse, bleiglas, 0.62, H - 0.02, 0.004, 0, Y0 + H / 2, 0.145);
  quader(gehaeuse, ms.kunststoffSchwarz, 0.012, 0.07, 0.016, 0.285, Y0 + 0.11, 0.158);
  quader(gehaeuse, ms.blech(0xc0392b), 0.026, 0.014, 0.02, 0.27, Y0 + H + 0.012, 0.145);
  schild(gehaeuse, "Bleiglastür", 0.21, Y0 + 0.022, 0.16, 0.018);
  schild(gehaeuse, "Sicherheitsschalter", 0.23, Y0 + H + 0.035, 0.145, 0.018);

  // ======== Bedienpult links, außerhalb des Strahlenraums: Anzeige des Zählrohrs und Drehknöpfe für U und I
  const pult = new Group();
  pult.position.set(-0.408, Y0, 0.02);
  scene.add(pult);
  quader(pult, ms.blech(0x4b5563), 0.15, H, 0.25, 0, H / 2, 0);
  for (const [x, name] of [[-0.035, "U"], [0.035, "I"]] as const) {
    const knopf = new Mesh(zyl(0.017, 0.016), ms.kunststoffSchwarz);
    knopf.rotation.x = Math.PI / 2;
    knopf.position.set(x, 0.055, 0.133);
    pult.add(knopf);
    schild(pult, name, x, 0.092, 0.14, 0.018);
  }
  schild(pult, "Bedienpult", 0, H + 0.025, 0.06, 0.019);

  // ======== Röhre links: Glaskolben, Glühdraht, schräge Anode
  const rohr = new Group();
  rohr.position.set(-0.23, Y, 0);
  scene.add(rohr);
  const glas = bs.material("rx-glas", () => new MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false }));
  const kolben = new Mesh(zyl(0.042, 0.11), glas);
  kolben.rotation.x = Math.PI / 2;
  rohr.add(kolben);
  for (const dz of [-0.062, 0.062]) {
    const kappe = new Mesh(zyl(0.022, 0.018), ms.blech(0x4b5563));
    kappe.rotation.x = Math.PI / 2;
    kappe.position.z = dz;
    rohr.add(kappe);
  }
  const anodeMo = ms.blech(0x9aa3ad), anodeCu = ms.blech(0xb06a3b);
  const anode = new Mesh(zyl(0.016, 0.045), anodeMo);
  anode.rotation.x = Math.PI / 2;
  anode.position.z = -0.022;
  const schraeg = new Mesh(block(0.022, 0.03, 0.012), anodeMo);
  schraeg.rotation.y = -Math.PI / 4;
  rohr.add(anode, schraeg);
  const gluehMat = bs.material("rx-glueh", () => new MeshBasicMaterial({ color: 0xff8a20 }));
  const draht = new Mesh(zyl(0.0035, 0.018), gluehMat);
  draht.position.z = 0.04;
  rohr.add(draht);
  quader(scene, ms.kunststoffSchwarz, 0.07, Y - Y0 - 0.042, 0.14, -0.23, (Y - 0.042 + Y0) / 2, 0);
  schild(scene, "Röhre", -0.23, Y + 0.075, 0, 0.022);

  // ======== Kollimator: Messingrohr zwischen Röhre und Kristall
  const koll = new Mesh(zyl(0.012, 0.1), ms.messing);
  koll.rotation.z = Math.PI / 2;
  koll.position.set(-0.1, Y, 0);
  scene.add(koll);
  for (const x of [-0.15, -0.05]) {
    const ring = new Mesh(zyl(0.016, 0.008), ms.kunststoffSchwarz);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(x, Y, 0);
    scene.add(ring);
  }
  quader(scene, ms.kunststoffSchwarz, 0.04, Y - Y0 - 0.012, 0.03, -0.1, (Y - 0.012 + Y0) / 2, 0);
  schild(scene, "Kollimator", -0.1, Y + 0.035, 0.02, 0.018);

  // ======== Goniometer: Teilkreis, Kristallhalter, Zählrohrarm
  const kreis = teilkreis(bs, 0.1);
  kreis.gruppe.position.set(GX, Y0, 0);
  scene.add(kreis.gruppe);
  const halter = new Group();
  halter.position.set(GX, 0, 0);
  scene.add(halter);
  const kristallMat = [0xbfe9ff, 0xf2ead2, 0xd9c8f5].map((f, i) => bs.material(`rx-kristall-${i}`, () => new MeshBasicMaterial({ color: f, transparent: true, opacity: 0.92 })));
  const kristall = new Mesh(block(0.044, 0.044, 0.01), kristallMat[0]!);
  kristall.position.set(0, Y, 0.005);
  halter.add(kristall);
  quader(halter, ms.alu, 0.05, 0.012, 0.018, 0, Y - 0.028, 0.006);
  const stiel = new Mesh(zyl(0.006, Y - Y0 - 0.02), ms.alu);
  stiel.position.set(0, (Y + Y0) / 2 - 0.018, 0.008);
  halter.add(stiel);
  const kristallSchild = schild(scene, "Kristall", GX, Y + 0.05, 0.02, 0.02);

  const arm = new Group();
  arm.position.set(GX, 0, 0);
  scene.add(arm);
  quader(arm, ms.blech(0x6b7280), ARM + 0.04, 0.008, 0.022, (ARM + 0.04) / 2, Y0 + 0.012, 0);
  const zr = sonde(bs, "zaehlrohr", Y - Y0);
  zr.position.set(ARM, Y0, 0);
  zr.scale.setScalar(1);
  arm.add(zr);
  const zrSchild = schild(scene, "Zählrohr", 0, Y + 0.05, 0, 0.022);

  const zaehler = digitalGeraet(bs, "zaehler", 0.12);
  // im Bedienpult eingebaut: nur die Vorderseite schaut heraus
  zaehler.gruppe.position.set(0, 0.12, 0.096);
  pult.add(zaehler.gruppe);
  schild(pult, "Zählrate", 0, 0.203, 0.14, 0.018);

  // ======== Strahlen
  const strahlMat = bs.material("rx-strahl", () => new MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.8 }));
  const ausMat = bs.material("rx-aus", () => new MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.8 }));
  const ein = new Mesh(zyl(0.0022, GX + 0.23), strahlMat);
  ein.rotation.z = Math.PI / 2;
  ein.position.set((GX - 0.23) / 2, Y, 0);
  scene.add(ein);
  const durch = new Mesh(bs.geometrie("rx-kegel", () => new ConeGeometry(0.006, 0.09, 12, 1, true)), bs.material("rx-durchmat", () => new MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.25, depthWrite: false })));
  durch.rotation.z = Math.PI / 2;
  durch.position.set(GX + 0.05, Y, 0);
  scene.add(durch);
  const aus = new Mesh(bs.geometrie("rx-ausgeom", () => new BoxGeometry(ARM, 0.004, 0.004).translate(ARM / 2, 0, 0)), ausMat);
  aus.position.set(0, Y, 0);
  arm.add(aus);

  const anwenden = () => {
    const t = (z.theta * Math.PI) / 180;
    halter.rotation.y = t;
    arm.rotation.y = 2 * t;
    kreis.setWinkel(2 * z.theta);
    zrSchild.position.set(GX + (ARM + 0.03) * Math.cos(2 * t), Y + 0.055, -(ARM + 0.03) * Math.sin(2 * t));
    kristall.material = kristallMat[z.kristall]!;
    anode.material = schraeg.material = z.anode === 0 ? anodeMo : anodeCu;
    const an = z.I > 0;
    draht.visible = an;
    ein.visible = durch.visible = aus.visible = an;
    strahlMat.opacity = modus === "schema" ? 1 : 0.35 + 0.45 * Math.min(1, z.I * 1000);
    // der reflektierte Strahl wird sichtbar stärker, wo mehr ankommt (Helligkeit mit der Wurzel der Rate)
    ausMat.opacity = Math.min(1, 0.06 + Math.sqrt(rate(aktuell(z), z.theta) / 1500));
    zaehler.anzeige.zeige(String(zaehlung(aktuell(z), z.theta, z.zl)), "Imp.");
    gehaeuse.visible = modus === "real";
    kristallSchild.visible = true;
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
