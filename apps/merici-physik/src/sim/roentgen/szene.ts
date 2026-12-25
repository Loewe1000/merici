// 3D-Szene des Schul-Röntgengeräts: aufrechtes Gehäuse mit Bedienpult links, abgeschirmter Röhrenkammer und Experimentierkammer mit Bleiglastür
// (Kollimator, Goniometer mit Kristall und Zählrohrarm). Maße in m, y nach oben.
// Die Strahlung läuft von links (Röhre) zum Kristall in der Mitte des Goniometers; das Zählrohr schwenkt beim doppelten Winkel nach hinten.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, type Sprite } from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { materialSatz } from "../ui/material";
import { digitalGeraet, teilkreis } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { aktuell, normalisiere, rate, zaehlung, type RxZustand } from "./physik";
import { ARM, GX, H, Y, Y0, bedienpult, goniometer, kammern, kollimator, kristallMaterial, kristallhalter, netzleitung, ohneSchatten, roehre, roehrenfuss, sockel, zaehlrohrarm } from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 6, el: 30, dist: 1.22, ziel: [-0.08, 0.09, -0.02], schmal: 1.0 },
  oben: { az: 0, el: 87, dist: 1.18, ziel: [-0.08, 0.02, -0.03], schmal: 0.95 },
  gonio: { az: 15, el: 58, dist: 0.5, ziel: [0.07, 0.05, -0.05], schmal: 1.0 },
};
const FARBEN = { real: 0x0b1018, schema: 0xf1f4f8 };
export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: RxZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.3, 1.8], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const lab = labor(B, { licht: "gedimmt", helligkeit: 1.45, tisch: { art: "holz", breite: 1.3, tiefe: 0.78, x: -0.08, z: -0.03 }, radius: 0.5, mitte: [-0.08, 0.06, -0.02], sonne: [-0.35, 1.2, 0.75] });

  const zyl = (r: number, l: number) => bs.geometrie(`rx-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(24, 12)));
  const schilder: Sprite[] = [];
  const schild = (g: Group | typeof scene, text: string, x: number, y: number, zz: number, h = 0.022) => {
    const s = beschriftung([{ text }], h);
    s.position.set(x, y, zz);
    schilder.push(s);
    g.add(s);
    return s;
  };
  // Schmuckteile je Elternteil, im Schema unsichtbar
  const zierden: Group[] = [];
  const gruppe = (eltern: Group | typeof scene) => { const g = new Group(); eltern.add(g); return g; };
  const zier = (eltern: Group | typeof scene) => { const g = gruppe(eltern); zierden.push(g); return g; };
  const fest = gruppe(scene), festZier = zier(scene);

  sockel(bs, fest, festZier);
  const schatten = standschatten(bs, 0.82, 0.38, 0, 0.55);
  schatten.position.x = -0.08;
  schatten.position.z = -0.03;
  lab.kulisse.add(schatten, netzleitung(bs));

  // ======== Gehäuse der Strahlenkammern mit Bleiglas-Schiebetür und Sicherheitsschalter
  const gehaeuse = gruppe(scene);
  kammern(bs, gehaeuse);
  schild(gehaeuse, "Bleiglastür", 0.21, Y0 + 0.022, 0.16, 0.018);
  schild(gehaeuse, "Sicherheitsschalter", 0.19, Y0 + H + 0.04, 0.145, 0.018);

  // ======== Bedienpult links, außerhalb des Strahlenraums: Anzeige des Zählrohrs und Drehknöpfe für U und I
  const pult = gruppe(scene);
  pult.position.set(-0.408, Y0, 0.02);
  bedienpult(bs, pult, zier(pult));
  for (const [x, name] of [[-0.035, "U"], [0.035, "I"]] as const) schild(pult, name, x, 0.092, 0.14, 0.018);
  schild(pult, "Bedienpult", 0, H + 0.025, 0.06, 0.019);

  // ======== Röhre links: Glaskolben, Glühdraht, schräge Anode, Kühlkörper
  const rohr = gruppe(scene);
  rohr.position.set(-0.23, Y, 0);
  const anodeMo = ms.blech(0x9aa3ad), anodeCu = ms.blech(0xb06a3b);
  const gluehMat = bs.material("rx-glueh", () => new MeshBasicMaterial({ color: 0xff8a20 }));
  const rohrZier = zier(rohr);
  const anodeGruppe = gruppe(rohr);
  const draht = roehre(bs, anodeGruppe, rohrZier, anodeMo, gluehMat);
  const anodenTeile = anodeGruppe.children.filter((c): c is Mesh => c instanceof Mesh && c.material === anodeMo);
  roehrenfuss(bs, fest, festZier);
  schild(scene, "Röhre", -0.23, Y + 0.075, 0, 0.022);

  // ======== Kollimator zwischen Röhre und Kristall
  kollimator(bs, fest, festZier);
  schild(scene, "Kollimator", -0.1, Y + 0.035, 0.02, 0.018);

  // ======== Goniometer: Teilkreis, Kristallhalter, Zählrohrarm
  goniometer(bs, fest, festZier);
  const kreis = teilkreis(bs, 0.1);
  kreis.gruppe.position.set(GX, Y0, 0);
  scene.add(kreis.gruppe);
  const halter = gruppe(scene);
  halter.position.set(GX, 0, 0);
  const kristallMat = [0xbfe9ff, 0xf2ead2, 0xd9c8f5].map((f, i) => kristallMaterial(bs, i, f));
  const kristall = new Mesh(bs.geometrie("rx-kristall", () => new BoxGeometry(0.044, 0.044, 0.01)), kristallMat[0]!);
  kristall.position.set(0, Y, 0.005);
  kristall.userData.ohneSchatten = true;
  halter.add(kristall);
  kristallhalter(bs, halter, zier(halter));
  const kristallSchild = schild(scene, "Kristall", GX, Y + 0.05, 0.02, 0.02);

  const arm = gruppe(scene);
  arm.position.set(GX, 0, 0);
  zaehlrohrarm(bs, arm, zier(arm));
  const zrSchild = schild(scene, "Zählrohr", 0, Y + 0.05, 0, 0.022);

  const zaehler = digitalGeraet(bs, "zaehler", 0.12, { buchsen: false });
  // im Bedienpult eingebaut: nur die Vorderseite schaut heraus
  zaehler.gruppe.position.set(0, 0.12, 0.096);
  pult.add(zaehler.gruppe);
  schild(pult, "Zählrate", 0, 0.203, 0.14, 0.018);

  // Kleinteile, Beschläge und Glas werfen keinen eigenen Schatten (spart Zeichenaufrufe)
  for (const g of zierden) ohneSchatten(g);
  ohneSchatten(zaehler.gruppe);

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
    for (const m of anodenTeile) m.material = z.anode === 0 ? anodeMo : anodeCu;
    const an = z.I > 0;
    draht.visible = an;
    ein.visible = durch.visible = aus.visible = an;
    strahlMat.opacity = modus === "schema" ? 1 : 0.35 + 0.45 * Math.min(1, z.I * 1000);
    // der reflektierte Strahl wird sichtbar stärker, wo mehr ankommt (Helligkeit mit der Wurzel der Rate)
    ausMat.opacity = Math.min(1, 0.06 + Math.sqrt(rate(aktuell(z), z.theta) / 1500));
    zaehler.anzeige.zeige(String(zaehlung(aktuell(z), z.theta, z.zl)), "Imp.");
    gehaeuse.visible = modus === "real";
    kristallSchild.visible = true;
    for (const g of zierden) g.visible = modus === "real";
    lab.setSchema(modus === "schema");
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
