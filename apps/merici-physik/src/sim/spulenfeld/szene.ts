// 3D-Szene des Magnetfeld-Labors (three.js): 1. Tisch mit Stabmagnet, geradem Draht oder Spule, Kompassnadel und Eisenfeilspänen (antippen setzt
// die Nadel), 2. Messbank mit langer Spule, Hallsonde an der Stange auf der Schiene, Netzgerät und Teslameter. Felder kommen aus physik.ts.
// Koordinaten in Metern, y nach oben, Norden auf dem Tisch ist −z. Im Schema kommen Feldlinien bzw. die Spulenachse dazu.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, InstancedMesh, Line, LineBasicMaterial, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, Quaternion, Raycaster, TorusGeometry, Vector2, Vector3, type Sprite,
} from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { bausatzVon, grundplatte, kabel, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, anzeige, feldlinien, nadel, normalisiere, spaene, type SpulenfeldZustand } from "./physik";

const POSEN_TISCH: Record<string, Pose> = {
  schraeg: { az: 0, el: 48, dist: 0.7, ziel: [0, 0.02, -0.025], schmal: 0.85 },
  oben: { az: 0, el: 85, dist: 0.6, ziel: [0, 0, 0], schmal: 0.85 },
};
const POSEN_BANK: Record<string, Pose> = {
  bank: { az: 20, el: 22, dist: 1.25, ziel: [0.09, 0.08, -0.02], schmal: 0.8 },
  seite: { az: 0, el: 5, dist: 1.22, ziel: [0.08, 0.1, 0], schmal: 0.8 },
};
/** Höhe der Spulenachse über der Messbank */
const H = 0.1;
const MAX_WINDUNGEN = 60;
const MAX_SPAENE = 900;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let modus: Modus = opts.modus;
  let z: SpulenfeldZustand = normalisiere(opts.zustand);
  let versuch = z.versuch;
  const posen = () => (z.versuch === 0 ? POSEN_TISCH : POSEN_BANK);
  const start = posen()[opts.ansicht] ? opts.ansicht : Object.keys(posen())[0]!;
  const ray = new Raycaster(), ebene = new Plane(new Vector3(0, 1, 0), -0.012), treffer = new Vector3(), zeiger = new Vector2();
  const B = baueBuehne(host, {
    label: opts.label, poses: posen(), start, onBewegt: opts.onBewegt, onVerloren: opts.onVerloren, zoom: [0.2, 2],
    onTippen: (x, y) => {
      if (z.versuch !== 0) return;
      ray.setFromCamera(zeiger.set(x, y), B.camera);
      if (!ray.ray.intersectPlane(ebene, treffer) || Math.abs(treffer.x) > K.tisch.x || Math.abs(treffer.z) > K.tisch.z) return;
      opts.onAendern("kx", treffer.x);
      opts.onAendern("kz", treffer.z);
    },
  });
  const { scene } = B;
  const bs = bausatzVon(B);
  const ms = materialSatz(bs);
  const licht = umgebung(B);
  scene.add(hemisphaerenlicht());
  const sonne = new DirectionalLight(0xffffff, 1.4);
  sonne.position.set(0.5, 1, 0.7);
  scene.add(sonne);

  const schild = (text: string, hoehe: number, x: number, y: number, zz: number, eltern: Group, farbe?: number): Sprite => {
    const s = beschriftung([{ text }], hoehe);
    if (farbe !== undefined) s.material.color.setHex(farbe);
    s.position.set(x, y, zz);
    eltern.add(s);
    return s;
  };
  const rohr = (r: number, l: number, seg = 16) => bs.geometrie(`rohr:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(seg), 1));
  const kasten = (a: number, b: number, c: number) => bs.geometrie(`kasten:${a}:${b}:${c}`, () => new BoxGeometry(a, b, c));
  const liegend = (m: Mesh) => { m.rotation.z = Math.PI / 2; return m; };

  // ================================================================ Tisch
  const tisch = new Group();
  scene.add(tisch);
  const brett = new Mesh(kasten(2 * K.tisch.x + 0.03, 0.012, 2 * K.tisch.z + 0.03), ms.blech(0xd9d3c3));
  brett.position.y = -0.006;
  tisch.add(brett, kontaktschatten(bs, 0.36, 0.25, 0.4));
  schild("Norden ↑", 0.012, -K.tisch.x + 0.028, 0.012, -K.tisch.z + 0.006, tisch);

  // Stabmagnet
  const magnet = new Group();
  for (const [x, farbe, name] of [[-0.025, 0x2f7d4f, "S"], [0.025, 0xc0362c, "N"]] as const) {
    const m = new Mesh(kasten(K.magnet.laenge / 2, 0.016, K.magnet.breite), ms.isolierung(farbe));
    m.position.set(x, 0.008, 0);
    magnet.add(m);
    schild(name, 0.02, x * 1.45, 0.026, 0, magnet);
  }
  tisch.add(magnet);

  // gerader Draht mit Netzgerät
  const draht = new Group();
  const OBEN = 0.065;
  const stab = new Mesh(rohr(K.leiter.radius, OBEN + 0.012), ms.kupfer);
  stab.position.y = (OBEN - 0.012) / 2;
  const stromPfeil = new Mesh(bs.geometrie("strompfeil", () => new ConeGeometry(0.008, 0.02, 16)), ms.isolierung(0xd23b2f));
  stromPfeil.position.set(0.012, 0.042, 0);
  const stromText = schild("Strom", 0.013, 0.04, 0.042, 0, draht);
  draht.add(stab, stromPfeil);
  // Rückleitung wie am Oersted-Gerät: oben nach hinten, an einer Stativstange herunter, beide Enden ans Netzgerät
  const HINTEN = -0.128;
  const quer = new Mesh(rohr(K.leiter.radius, -HINTEN), ms.kupfer);
  quer.rotation.x = Math.PI / 2;
  quer.position.set(0, OBEN, HINTEN / 2);
  const ab = new Mesh(rohr(K.leiter.radius, OBEN + 0.012), ms.kupfer);
  ab.position.set(0, (OBEN - 0.012) / 2, HINTEN);
  const stativ = new Mesh(rohr(0.006, OBEN + 0.02), ms.alu);
  stativ.position.set(0, (OBEN + 0.02) / 2 - 0.012, HINTEN - 0.011);
  const fuss = new Mesh(kasten(0.05, 0.01, 0.035), ms.kunststoffSchwarz);
  fuss.position.set(0, -0.007, HINTEN - 0.011);
  draht.add(quer, ab, stativ, fuss,
    kabel(bs, new Vector3(0, -0.012, 0), new Vector3(0.092, 0.006, -0.128), "rot", { via: [new Vector3(0.03, -0.012, -0.1)], stecker: false }),
    kabel(bs, new Vector3(0, 0.0, HINTEN), new Vector3(0.128, 0.006, -0.128), "blau", { via: [new Vector3(0.06, -0.008, -0.17)], stecker: false }));
  tisch.add(draht);

  // Spule, die durch das Brett gewickelt ist
  const tspule = new Group();
  const { laenge, radius, windungen } = K.tischspule;
  for (let i = 0; i < windungen; i++) {
    const ring = new Mesh(bs.geometrie("tischwindung", () => new TorusGeometry(radius, 0.0022, 8, bs.seg(36, 24))), ms.kupfer);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = -laenge / 2 + (laenge * (i + 0.5)) / windungen;
    tspule.add(ring);
  }
  // zwei Anschlussbuchsen am hinteren Brettrand, von den Spulenenden bis zum Netzgerät
  for (const [s, farbe, klemme] of [[-1, "rot", 0.092], [1, "blau", 0.128]] as const) {
    const buchse = new Mesh(rohr(0.006, 0.012), ms.isolierung(s < 0 ? 0xc0362c : 0x1f5fae));
    const bx = s * 0.045;
    buchse.position.set(bx, 0.006, -0.108);
    tspule.add(buchse,
      kabel(bs, new Vector3((s * laenge) / 2, 0.002, -radius), new Vector3(bx, 0.012, -0.108), farbe, { durchhang: 0.004, stecker: false }),
      kabel(bs, new Vector3(bx, 0.012, -0.108), new Vector3(klemme, 0.006, -0.128), farbe, { via: [new Vector3((bx + klemme) / 2, 0.022, -0.128)], stecker: false }));
  }
  tisch.add(tspule);

  // Netzgerät hinter dem Brett (Draht und Spule)
  const netz = new Group();
  const netzG = digitalGeraet(bs, "netz-tisch", 0.09);
  netzG.gruppe.position.set(0.11, -0.012, -0.15);
  netz.add(netzG.gruppe);
  tisch.add(netz);

  // Kompassnadel
  const kompass = new Group();
  const dose = new Mesh(rohr(0.016, 0.006, 32), ms.alu);
  dose.position.y = 0.003;
  const scheibe = new Mesh(rohr(0.0145, 0.0008, 32), ms.isolierung(0xf7f5ee));
  scheibe.position.y = 0.0064;
  const nadelGruppe = new Group();
  const haelfte = (farbe: number, s: number) => {
    const m = new Mesh(bs.geometrie("nadelhaelfte", () => new ConeGeometry(0.0038, 0.014, 4)), ms.isolierung(farbe));
    m.rotation.z = -s * Math.PI / 2;
    m.scale.z = 0.35;
    m.position.x = s * 0.007;
    return m;
  };
  nadelGruppe.add(haelfte(0xd22f27, 1), haelfte(0x7d8591, -1));
  nadelGruppe.position.y = 0.0095;
  kompass.add(dose, scheibe, nadelGruppe);
  kompass.scale.setScalar(1.15);
  tisch.add(kompass);

  // Eisenfeilspäne
  const spanMesh = new InstancedMesh(kasten(0.0065, 0.0008, 0.0009), bs.material("span", () => new MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.6, roughness: 0.5 })), MAX_SPAENE);
  spanMesh.frustumCulled = false;
  tisch.add(spanMesh);

  // Feldlinien (Schema)
  const linien = new Group();
  tisch.add(linien);
  const linienMat = bs.material("feldlinie", () => new LineBasicMaterial({ color: 0x1765c4 }));
  const pfeilMat = bs.material("feldpfeil", () => new MeshBasicMaterial({ color: 0x1765c4 }));
  let linienSchluessel = "", spanSchluessel = "";

  const tischZeichnen = () => {
    magnet.visible = z.quelle === 0;
    draht.visible = z.quelle === 1;
    tspule.visible = z.quelle === 2;
    netz.visible = z.quelle !== 0;
    stromPfeil.visible = stromText.visible = z.strom;
    stromPfeil.rotation.x = z.umgepolt ? Math.PI : 0;
    netzG.anzeige.zeige(z.strom ? (z.quelle === 1 ? String(K.leiter.strom) : String(K.tischspule.strom)) : "0", "A");
    kompass.position.set(z.kx, 0.0005, z.kz);
    const [nx, nz] = nadel(z, z.kx, z.kz);
    nadelGruppe.rotation.y = Math.atan2(-nz, nx);
    const feld = `${z.quelle}:${z.quelle !== 0 && z.strom}:${z.umgepolt}`;
    if (z.spaene && spanSchluessel !== feld) {
      spanSchluessel = feld;
      const liste = spaene(z).slice(0, MAX_SPAENE);
      const m = new Matrix4(), q = new Quaternion(), oben = new Vector3(0, 1, 0), eins = new Vector3(1, 1, 1), ort = new Vector3();
      liste.forEach((p, i) => spanMesh.setMatrixAt(i, m.compose(ort.set(p.x, 0.0006, p.z), q.setFromAxisAngle(oben, Math.atan2(-p.rz, p.rx)), eins)));
      spanMesh.count = liste.length;
      spanMesh.instanceMatrix.needsUpdate = true;
    }
    spanMesh.visible = z.spaene;
    const zeigen = modus === "schema";
    linien.visible = zeigen;
    if (zeigen && linienSchluessel !== feld) {
      linienSchluessel = feld;
      for (const o of [...linien.children]) { linien.remove(o); if (o instanceof Line) o.geometry.dispose(); }
      for (const pfad of feldlinien(z)) {
        const g = new BufferGeometry();
        g.setAttribute("position", new BufferAttribute(new Float32Array(pfad.flatMap(([x, y]) => [x, 0.012, y])), 3));
        linien.add(new Line(g, linienMat));
        const i = Math.floor(pfad.length / (z.quelle === 1 ? 8 : 2)), a = pfad[i], b = pfad[i + 1];
        if (a && b) {
          const k = new Mesh(bs.geometrie("feldspitze", () => new ConeGeometry(0.004, 0.01, 12)), pfeilMat);
          k.position.set(a[0], 0.012, a[1]);
          k.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize());
          linien.add(k);
        }
      }
    }
  };

  // ================================================================ Messbank
  const bank = new Group();
  scene.add(bank);
  const platte = grundplatte(bs, 1.02, 0.16);
  platte.gruppe.position.set(0.09, -0.032, 0);
  bank.add(platte.gruppe, massband(bs, 0.96));
  const band = bank.children[bank.children.length - 1]!;
  band.position.set(-0.4, -0.0135, 0.062);
  // Skala: 0 liegt in der Spulenmitte
  for (let cm = -40; cm <= 50; cm += 10) schild(`${cm < 0 ? "−" : ""}${Math.abs(cm)}`, 0.016, cm / 100, 0.004, 0.082, bank).userData.schild.wort = false;
  schild("cm", 0.018, -0.445, 0.004, 0.082, bank);

  // Spule: durchsichtiger Körper, Windungen, zwei Stützen
  const windungGeo = bs.geometrie("windung", () => new TorusGeometry(K.radius + 0.002, 0.0016, 8, bs.seg(32, 20)).rotateY(Math.PI / 2));
  const wicklung = new InstancedMesh(windungGeo, ms.kupfer, MAX_WINDUNGEN);
  wicklung.position.y = H;
  wicklung.frustumCulled = false;
  const koerper = new Mesh(bs.geometrie("koerper", () => new CylinderGeometry(K.radius, K.radius, 1, 40, 1, true).rotateZ(Math.PI / 2)), bs.material("koerper", () => new MeshStandardMaterial({ color: 0xbfd8ee, transparent: true, opacity: 0.18, roughness: 0.1, side: DoubleSide, depthWrite: false })));
  koerper.position.y = H;
  const stuetzen = [-1, 1].map(() => {
    const s = new Mesh(kasten(0.012, H - K.radius - 0.003, 0.05), ms.kunststoffGrau);
    s.position.y = (H - K.radius - 0.003) / 2 - 0.014;
    bank.add(s);
    return s;
  });
  // Spule X: geschlossener Mantel, die Windungen sind nicht zu zählen
  const mantel = new Mesh(rohr(K.radius + 0.0045, 1, 40), ms.kunststoffGrau);
  liegend(mantel).position.y = H;
  bank.add(mantel);
  const kern = new Mesh(rohr(0.012, 1, 24), ms.blech(0x6c737e));
  liegend(kern).position.y = H;
  bank.add(koerper, wicklung, kern);
  const spulenSchild = schild("Spule", 0.02, -0.02, 0.048, 0.05, bank);
  const spulenSchildX = schild("Spule X", 0.02, -0.02, 0.048, 0.05, bank);

  // Sonde: Plättchen an langer Stange; sie gleitet durch eine Führung rechts neben allen Spulen
  const FUEHRUNG = 0.5;
  const sondeG = new Group();
  const plaettchen = new Mesh(kasten(0.0025, 0.014, 0.022), ms.messing);
  const stange = liegend(new Mesh(rohr(0.0028, 1, 10), ms.alu));
  const griff = liegend(new Mesh(rohr(0.008, 0.04), ms.kunststoffSchwarz));
  const marke = new Mesh(kasten(0.002, 0.002, 0.09), ms.isolierung(0xd22f27));
  marke.position.set(0, -H - 0.012, 0.04);
  const gelenk = new Mesh(bs.geometrie("gelenk", () => new CylinderGeometry(0.0045, 0.0045, 0.008, 16)), ms.kunststoffSchwarz);
  gelenk.position.x = 0.009;
  sondeG.add(plaettchen, gelenk, stange, griff, marke);
  sondeG.position.y = H;
  const halter = reiter(bs, { stiel: H - 0.014 });
  halter.position.set(FUEHRUNG, -0.0135, 0);
  bank.add(sondeG, halter);
  const sondeSchild = schild("Hallsonde", 0.018, 0, H + 0.09, 0, bank);

  // Teslameter und Netzgerät hinter der Bank
  const tesla = digitalGeraet(bs, "tesla", 0.17);
  // beide Geräte auf einem Bord hinter der Bank, damit Spule und Stützen die Anzeigen nicht verdecken
  const BORD = 0.11;
  for (const [x, breite] of [[0.3, 0.2], [-0.28, 0.16]] as const) {
    const bord = new Mesh(kasten(breite, 0.01, 0.09), ms.kunststoffGrau);
    bord.position.set(x, BORD - 0.005, -0.17);
    const saeule = new Mesh(kasten(0.02, BORD + 0.02, 0.02), ms.kunststoffGrau);
    saeule.position.set(x, BORD / 2 - 0.02, -0.19);
    bank.add(bord, saeule);
  }
  tesla.gruppe.position.set(0.3, BORD, -0.17);
  const netzB = digitalGeraet(bs, "netz-bank", 0.13);
  netzB.gruppe.position.set(-0.28, BORD, -0.17);
  bank.add(tesla.gruppe, netzB.gruppe);
  schild("Teslameter", 0.02, 0.3, BORD + 0.12, -0.17, bank);
  schild("Netzgerät", 0.02, -0.28, BORD + 0.1, -0.17, bank);
  const spulenKabel = new Group();
  bank.add(spulenKabel);
  let kabelL = 0;

  const bankZeichnen = () => {
    const l = z.l;
    const anzahl = z.spule === 1 ? 0 : Math.round(z.N / 5);
    mantel.visible = z.spule === 1;
    mantel.scale.y = l;
    const m = new Matrix4();
    for (let i = 0; i < anzahl; i++) wicklung.setMatrixAt(i, m.makeTranslation(-l / 2 + (l * (i + 0.5)) / anzahl, 0, 0));
    wicklung.count = anzahl;
    wicklung.instanceMatrix.needsUpdate = true;
    koerper.scale.x = l;
    stuetzen[0]!.position.x = -l / 2 + 0.01;
    stuetzen[1]!.position.x = l / 2 - 0.01;
    kern.visible = z.kern;
    kern.scale.y = l;
    spulenSchild.visible = z.spule === 0;
    spulenSchildX.visible = z.spule === 1;
    if (kabelL !== l) {
      kabelL = l;
      for (const o of [...spulenKabel.children]) { spulenKabel.remove(o); o.traverse((c) => { if (c instanceof Mesh && c.geometry.type === "TubeGeometry") c.geometry.dispose(); }); }
      spulenKabel.add(
        kabel(bs, new Vector3(-0.305, BORD + 0.026, -0.135), new Vector3(-l / 2, H - K.radius, -0.012), "rot", { via: [new Vector3(-l / 2 - 0.02, 0.0, -0.08)] }),
        kabel(bs, new Vector3(-0.255, BORD + 0.026, -0.135), new Vector3(l / 2, H - K.radius, -0.012), "blau", { via: [new Vector3(0, -0.012, -0.09), new Vector3(l / 2 + 0.02, 0.0, -0.06)] }));
    }
    sondeG.position.x = z.x;
    const stab = FUEHRUNG + 0.03 - z.x;
    stange.scale.y = stab;
    stange.position.x = stab / 2;
    griff.position.x = stab + 0.015;
    plaettchen.rotation.y = (z.winkel * Math.PI) / 180;
    sondeSchild.position.x = z.x;
    const a = anzeige(z);
    tesla.anzeige.zeige(a ? anzeigeText(a.wert, a.aufloesung, 1000) : "– – –", "mT");
    netzB.anzeige.zeige(anzeigeText(z.I, 0.01), "A");
  };

  const zeichnen = () => {
    tisch.visible = z.versuch === 0;
    bank.visible = z.versuch === 1;
    if (z.versuch === 0) tischZeichnen(); else bankZeichnen();
    B.hintergrund(modus === "schema" ? 0xeef1f5 : 0x10151d);
    licht.setSchema(modus === "schema");
  };
  zeichnen();

  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      zeichnen();
      if (z.versuch !== versuch) { versuch = z.versuch; B.setzePosen(posen(), Object.keys(posen())[0]!); }
    },
    setModus(m) { modus = m; zeichnen(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      for (const o of linien.children) if (o instanceof Line) o.geometry.dispose();
      B.dispose();
    },
  };
};
