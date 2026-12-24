// 3D-Szene des Magnetfeld-Labors (three.js): 1. Tisch mit Stabmagnet, geradem Draht oder Spule, Kompassnadel und Eisenfeilspänen (antippen setzt
// die Nadel), 2. Messbank mit langer Spule, Hallsonde an der Stange auf der Schiene, Netzgerät und Teslameter. Felder kommen aus physik.ts.
// Koordinaten in Metern, y nach oben, Norden auf dem Tisch ist −z. Im Schema kommen Feldlinien bzw. die Spulenachse dazu.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Line, LineBasicMaterial, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Plane, Quaternion, Raycaster, TorusGeometry, Vector2, Vector3, type Sprite,
} from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { beschriftung } from "../ui/beschriftung";
import { baueBuehne, type Pose } from "../ui/buehne";
import { bausatzVon, buchse, drehkoerper, reiter, rundQuader, stativstange, verbinde } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { isolierfarbe, materialSatz } from "../ui/material";
import { digitalGeraet } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { blechkern, durchfuehrungen, eingesteckt, flansch, fuehrung, hebebuehne, kompassDose, leiterBuegel, plattenFuesse, schiene, skalenband, tischkabel, wendel } from "./teile";
import { K, angeschlossen, anzeige, feldlinien, nadel, normalisiere, spaene, type SpulenfeldZustand } from "./physik";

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
/** Höhe des Labortischs: Auf ihm stehen Experimentierplatte, Geräte und Messschiene */
const Y_TISCH = -0.032;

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
  const lab = labor(B, { licht: "hell", tisch: { art: "holz", breite: 1.6, tiefe: 0.8, y: Y_TISCH, x: 0.06, z: -0.04 }, radius: 0.3, mitte: [0, 0, -0.04], sonne: [-0.35, 1.3, 0.65] });
  /** Der Schatten passt sich an den kleinen Tischaufbau oder die lange Messbank an */
  const schattenBereich = (radius: number, x: number) => {
    const kam = lab.sonne.shadow.camera;
    if (kam.right === radius * 1.25) return;
    const richtung = lab.sonne.position.clone().sub(lab.sonne.target.position).normalize();
    lab.sonne.target.position.set(x, 0, -0.04);
    lab.sonne.position.copy(lab.sonne.target.position).addScaledVector(richtung, radius * 3);
    kam.left = kam.bottom = -radius * 1.25; kam.right = kam.top = radius * 1.25; kam.near = radius * 0.5; kam.far = radius * 6;
    kam.updateProjectionMatrix();
    lab.sonne.shadow.normalBias = radius * 0.0022;
  };
  const schild = (text: string, hoehe: number, x: number, y: number, zz: number, eltern: Group, farbe?: number): Sprite => {
    const s = beschriftung([{ text }], hoehe);
    if (farbe !== undefined) s.material.color.setHex(farbe);
    s.position.set(x, y, zz);
    eltern.add(s);
    return s;
  };
  const rohr = (r: number, l: number, seg = 16) => bs.geometrie(`rohr:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(seg), 1));
  const kasten = (a: number, b: number, c: number) => bs.geometrie(`kasten:${a}:${b}:${c}`, () => new BoxGeometry(a, b, c));
  const weich = (a: number, b: number, c: number, r: number) => bs.geometrie(`weich:${a}:${b}:${c}:${r}`, () => rundQuader(a, b, c, r, 2));
  const liegend = (m: Mesh) => { m.rotation.z = Math.PI / 2; return m; };
  const v = (x: number, y: number, zz: number) => new Vector3(x, y, zz);
  /** Kabel, das weich durch die Punkte läuft (Geometrie je Name nur einmal) */
  const kabelweg = (name: string, farbe: "rot" | "blau" | "schwarz", punkte: Vector3[], r = 0.0017) => tischkabel(bs, name, punkte, ms.isolierung(isolierfarbe(farbe)), r, Y_TISCH);

  // ================================================================ Tisch
  const tisch = new Group();
  scene.add(tisch);
  const halbX = K.tisch.x + 0.015, halbZ = K.tisch.z + 0.015, DICK = 0.01;
  const brett = new Mesh(weich(2 * halbX, DICK, 2 * halbZ, 0.0025), ms.blech(0xd9d3c3));
  brett.position.y = -DICK / 2;
  const fuesse = plattenFuesse(bs, halbX, halbZ, DICK, Y_TISCH);
  const plattenSchatten = standschatten(bs, 0.36, 0.25, Y_TISCH, 0.3);
  tisch.add(brett, fuesse, plattenSchatten);
  schild("Norden ↑", 0.012, -K.tisch.x + 0.028, 0.012, -K.tisch.z + 0.006, tisch);

  // Stabmagnet: zwei lackierte Hälften mit gefasten Kanten
  const magnet = new Group();
  for (const [x, farbe, name] of [[-0.025, 0x2f7d4f, "S"], [0.025, 0xc0362c, "N"]] as const) {
    const m = new Mesh(weich(K.magnet.laenge / 2, 0.016, K.magnet.breite, 0.0018), ms.blech(farbe));
    m.position.set(x, 0.008, 0);
    magnet.add(m);
    schild(name, 0.02, x * 1.45, 0.026, 0, magnet);
  }
  tisch.add(magnet);

  // Netzgerät hinter der Platte (Draht und Spule), Stecker in den Buchsen
  const netz = new Group();
  // auf einem Holzklotz, damit Buchsen und Stecker über der Platte zu sehen sind
  const netzG = digitalGeraet(bs, "netz-tisch", 0.085);
  netzG.gruppe.position.set(0.11, -0.006, -0.152);
  const klotz = new Mesh(weich(0.095, -0.006 - Y_TISCH, 0.046, 0.002), ms.holz);
  klotz.position.set(0.11, (Y_TISCH - 0.006) / 2, -0.152);
  netz.add(netzG.gruppe, klotz, standschatten(bs, 0.105, 0.055, Y_TISCH).translateX(0.11).translateZ(-0.152));
  tisch.add(netz);
  const VOR = v(0, 0, 1), HOCH = v(0, 1, 0);
  const rotMund = netzG.buchsen.rot.clone().add(netzG.gruppe.position), blauMund = netzG.buchsen.schwarz.clone().add(netzG.gruppe.position);

  // gerader Draht mit Netzgerät
  const draht = new Group();
  const OBEN = 0.065, HINTEN = -0.128, UNTEN = -0.024;
  const stromPfeil = new Mesh(bs.geometrie("strompfeil", () => new ConeGeometry(0.008, 0.02, 16)), ms.isolierung(0xd23b2f));
  stromPfeil.position.set(0.012, 0.042, 0);
  const stromText = schild("Strom", 0.013, 0.04, 0.042, 0, draht);
  // Isoliertülle in der Platte
  const tuelle = new Mesh(bs.geometrie("tuelle", () => drehkoerper([[0.0062, 0], [0.0058, 0.0012], [0.0046, 0.0018], [0.004, 0.0018]], 20)), ms.kunststoffSchwarz);
  // Rückleitung wie am Oersted-Gerät: oben nach hinten, neben der Stativstange herunter, dort isoliert gehalten
  const stativ = stativstange(bs, { hoehe: OBEN - Y_TISCH - 0.006, radius: 0.0048, fuss: false });
  stativ.position.set(0, Y_TISCH, HINTEN - 0.016);
  const stativFuss = new Mesh(bs.geometrie("stativfuss-klein", () => drehkoerper([[0.024, 0], [0.025, 0.006], [0.021, 0.01], [0.009, 0.013], [0.0085, 0.02], [0, 0.02]], 28)), ms.guss);
  stativFuss.position.copy(stativ.position);
  const halterung = new Mesh(bs.geometrie("leiterhalter", () => verbinde([
    rundQuader(0.015, 0.012, 0.027, 0.0025, 2).translate(0, 0.03, HINTEN - 0.008),
    // Klemmen an den unteren Enden des Leiters
    rundQuader(0.012, 0.01, 0.012, 0.002, 1).translate(0, -0.019, HINTEN),
  ])), ms.kunststoffSchwarz);
  const klemmeVorn = new Mesh(weich(0.012, 0.009, 0.012, 0.002), ms.kunststoffSchwarz);
  klemmeVorn.position.y = -0.0185;
  draht.add(leiterBuegel(bs, K.leiter.radius, UNTEN, OBEN, HINTEN), stromPfeil, tuelle, stativ, stativFuss, halterung, klemmeVorn);
  const rotN = eingesteckt(bs, "rot", rotMund, VOR, 0.6), blauN = eingesteckt(bs, "blau", blauMund, VOR, 0.6);
  draht.add(rotN.gruppe, blauN.gruppe,
    kabelweg("draht-rot", "rot", [v(0, -0.0205, -0.004), v(0.012, -0.025, -0.05), v(0.028, -0.027, -0.11), v(0.036, -0.02, -0.132), v(0.044, 0.006, -0.129), v(0.054, 0.0035, -0.108), v(0.072, 0.003, -0.097), v(rotN.ende.x, rotN.ende.y, rotN.ende.z + 0.008), rotN.ende]),
    kabelweg("draht-blau", "blau", [v(0.004, -0.019, HINTEN), v(0.022, -0.027, -0.122), v(0.045, -0.024, -0.137), v(0.056, 0.004, -0.129), v(0.07, 0.003, -0.1), v(0.098, 0.003, -0.086), v(0.128, 0.004, -0.092), v(blauN.ende.x, blauN.ende.y, blauN.ende.z + 0.008), blauN.ende]));
  tisch.add(draht);

  // Spule, die durch die Platte gewickelt ist, mit zwei Buchsen am hinteren Rand
  const tspule = new Group();
  const { laenge, radius, windungen } = K.tischspule;
  tspule.add(wendel(bs, laenge, radius, windungen), durchfuehrungen(bs, laenge, radius, windungen));
  for (const [s, farbe, ziel] of [[-1, "rot", rotN.ende], [1, "blau", blauN.ende]] as const) {
    const bx = s < 0 ? 0.052 : 0.082;
    const bu = buchse(bs, farbe);
    bu.rotation.x = -Math.PI / 2;
    bu.position.set(bx, 0, -0.106);
    const st = eingesteckt(bs, farbe, v(bx, 0.0062, -0.106), HOCH, 0.6);
    tspule.add(bu, st.gruppe,
      kabelweg(`spule-ende-${farbe}`, farbe, [v((s * laenge) / 2, 0.001, -radius), v((s * laenge) / 2, 0.0024, -0.052), v(s < 0 ? -0.035 : 0.078, 0.0022, s < 0 ? -0.07 : -0.06), v(s < 0 ? 0.03 : bx + 0.012, 0.0022, s < 0 ? -0.09 : -0.092), v(bx + 0.006, 0.0024, -0.104)], 0.0014),
      kabelweg(`spule-netz-${farbe}`, farbe, [st.ende, v(bx + 0.003, 0.026, -0.108), v((bx + ziel.x) / 2 + 0.006, 0.024, -0.104), v(ziel.x, ziel.y + 0.002, ziel.z + 0.01), ziel]));
  }
  const rotS = eingesteckt(bs, "rot", rotMund, VOR, 0.6), blauS = eingesteckt(bs, "blau", blauMund, VOR, 0.6);
  tspule.add(rotS.gruppe, blauS.gruppe);
  tisch.add(tspule);

  // Kompassnadel in der Messingdose
  const { gruppe: kompass, nadel: nadelGruppe } = kompassDose(bs);
  kompass.scale.setScalar(1.12);
  tisch.add(kompass);

  // Eisenfeilspäne
  const spanMesh = new InstancedMesh(kasten(0.0065, 0.0008, 0.0009), bs.material("span", () => new MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.6, roughness: 0.5 })), MAX_SPAENE);
  spanMesh.frustumCulled = false;
  spanMesh.userData.ohneSchatten = true;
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
  const bankSchatten = (b: number, t: number, staerke?: number) => {
    const m = standschatten(bs, b, t, Y_TISCH, staerke);
    m.userData.nurReal = true;
    return m;
  };
  bank.add(schiene(bs, 0.09, 1.02, 0.16, -0.014), bankSchatten(0.95, 0.15, 0.3).translateX(0.09));
  const band = skalenband(bs, 0.96);
  band.position.set(-0.4, -0.0135, 0.062);
  bank.add(band);
  // Skala: 0 liegt in der Spulenmitte
  for (let cm = -40; cm <= 50; cm += 10) schild(`${cm < 0 ? "−" : ""}${Math.abs(cm)}`, 0.016, cm / 100, 0.004, 0.082, bank).userData.schild.wort = false;
  schild("cm", 0.018, -0.445, 0.004, 0.082, bank);

  // Spule: durchsichtiger Körper, Windungen, an den Stirnseiten Flansche auf Anschlussfüßen
  const windungGeo = bs.geometrie("windung", () => new TorusGeometry(K.radius + 0.002, 0.0016, 5, bs.seg(28, 20)).rotateY(Math.PI / 2));
  const wicklung = new InstancedMesh(windungGeo, ms.kupferBlank, MAX_WINDUNGEN);
  wicklung.position.y = H;
  wicklung.frustumCulled = false;
  const koerper = new Mesh(bs.geometrie("koerper", () => new CylinderGeometry(K.radius, K.radius, 1, 40, 1, true).rotateZ(Math.PI / 2)), bs.material("koerper", () => new MeshStandardMaterial({ color: 0xbfd8ee, transparent: true, opacity: 0.18, roughness: 0.1, side: DoubleSide, depthWrite: false })));
  koerper.position.y = H;
  const flansche = [flansch(bs, -1, H, K.radius, -0.014, "rot"), flansch(bs, 1, H, K.radius, -0.014, "blau")];
  bank.add(...flansche);
  // Spule X: geschlossener Mantel, die Windungen sind nicht zu zählen
  const mantel = new Mesh(rohr(K.radius + 0.0045, 1, 40), ms.blech(0x8a8f98));
  liegend(mantel).position.y = H;
  bank.add(mantel);
  const kern = blechkern(bs, 0.0125);
  kern.position.y = H;
  bank.add(koerper, wicklung, kern);
  const spulenSchild = schild("Spule", 0.02, -0.02, 0.048, 0.05, bank);
  const spulenSchildX = schild("Spule X", 0.02, -0.02, 0.048, 0.05, bank);

  // Sonde: Plättchen an langer Stange; sie gleitet durch eine Führung rechts neben allen Spulen
  const FUEHRUNG = 0.5;
  const sondeG = new Group();
  const plaettchen = new Group();
  plaettchen.add(
    new Mesh(weich(0.0025, 0.014, 0.022, 0.0008), ms.messing),
    new Mesh(kasten(0.0032, 0.005, 0.005), ms.kunststoffSchwarz),
  );
  const stange = liegend(new Mesh(rohr(0.0028, 1, 10), ms.alu));
  // Griff mit Rillen und Knickschutz für das Messkabel
  const griff = new Mesh(bs.geometrie("sondengriff", () => drehkoerper([
    [0.0032, -0.022], [0.0075, -0.019], [0.0085, -0.015], [0.0085, -0.006], [0.0074, -0.005], [0.0074, -0.002], [0.0085, -0.001], [0.0085, 0.013], [0.007, 0.018], [0.0042, 0.02], [0.003, 0.03],
  ], 20).rotateZ(-Math.PI / 2)), ms.kunststoffSchwarz);
  const marke = new Mesh(kasten(0.002, 0.002, 0.09), ms.isolierung(0xd22f27));
  marke.position.set(0, -H - 0.012, 0.04);
  marke.userData.ohneSchatten = true;
  const gelenk = new Mesh(bs.geometrie("gelenk", () => new CylinderGeometry(0.0045, 0.0045, 0.008, 16)), ms.kunststoffSchwarz);
  gelenk.position.x = 0.009;
  sondeG.add(plaettchen, gelenk, stange, griff, marke);
  sondeG.position.y = H;
  const halter = reiter(bs, { stiel: H - 0.008 });
  // ohne Schatten: auf dem dünnen Stiel entstehen sonst Querstreifen
  // Stiel und Fuß glatt verchromt: Die Körnung des Alus wirkt auf dem dünnen Stiel wie ein Gewinde
  halter.traverse((o) => { o.userData.ohneSchatten = true; if (o instanceof Mesh && o.material === ms.alu) o.material = ms.chrom; });
  halter.position.set(FUEHRUNG, -0.0135, 0);
  const huelse = fuehrung(bs);
  huelse.position.set(FUEHRUNG, H, 0);
  bank.add(sondeG, halter, huelse);
  const sondeSchild = schild("Hallsonde", 0.018, 0, H + 0.09, 0, bank);

  // Teslameter und Netzgerät hinter der Bank
  const tesla = digitalGeraet(bs, "tesla", 0.17, { buchsen: false });
  // beide Geräte auf Hebebühnen hinter der Bank, damit Spule und Flansche die Anzeigen nicht verdecken
  const BORD = 0.11;
  for (const [x, breite] of [[0.3, 0.2], [-0.28, 0.16]] as const) {
    const buehne = hebebuehne(bs, breite, 0.09, Y_TISCH, BORD);
    buehne.position.set(x, 0, -0.17);
    bank.add(buehne, bankSchatten(breite, 0.09).translateX(x).translateZ(-0.17));
  }
  tesla.gruppe.position.set(0.3, BORD, -0.17);
  const netzB = digitalGeraet(bs, "netz-bank", 0.13);
  netzB.gruppe.position.set(-0.28, BORD, -0.17);
  bank.add(tesla.gruppe, netzB.gruppe);
  // Messkabel der Sonde: vom Griff in die Rundbuchse des Teslameters. Ohne Anschluss fehlt es
  const sondenKabel = new Group();
  const rund = v(0.325, BORD + 0.022, -0.1265);
  const dose = new Mesh(bs.geometrie("teslabuchse", () => drehkoerper([[0.009, 0], [0.009, 0.003], [0.007, 0.004], [0.004, 0.004], [0.004, 0.001], [0, 0.001]], 20).rotateX(Math.PI / 2)), ms.chrom);
  dose.position.copy(rund);
  const rundStecker = new Mesh(bs.geometrie("rundstecker", () => drehkoerper([[0, 0.002], [0.0058, 0.002], [0.0058, 0.012], [0.0066, 0.013], [0.0066, 0.018], [0.0048, 0.022], [0.003, 0.028], [0, 0.028]], 20).rotateX(Math.PI / 2)), ms.kunststoffSchwarz);
  rundStecker.position.copy(rund);
  sondenKabel.add(rundStecker, kabelweg("sonde", "schwarz", [
    v(FUEHRUNG + 0.07, H, 0), v(0.6, H - 0.006, -0.006), v(0.625, 0.045, -0.04), v(0.622, -0.022, -0.088), v(0.5, -0.029, -0.11), v(0.4, -0.022, -0.1), v(0.345, 0.07, -0.085), v(rund.x, rund.y, rund.z + 0.045), v(rund.x, rund.y, rund.z + 0.026),
  ], 0.0024));
  bank.add(dose, sondenKabel);
  schild("Teslameter", 0.02, 0.3, BORD + 0.12, -0.17, bank);
  schild("Netzgerät", 0.02, -0.28, BORD + 0.1, -0.17, bank);
  const spulenKabel = new Group();
  bank.add(spulenKabel);
  let kabelL = 0;
  const netzRot = eingesteckt(bs, "rot", netzB.buchsen.rot.clone().add(netzB.gruppe.position), VOR, 0.85);
  const netzBlau = eingesteckt(bs, "blau", netzB.buchsen.schwarz.clone().add(netzB.gruppe.position), VOR, 0.85);
  bank.add(netzRot.gruppe, netzBlau.gruppe);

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
    flansche[0]!.position.x = -l / 2;
    flansche[1]!.position.x = l / 2;
    kern.visible = z.kern;
    kern.scale.x = l;
    spulenSchild.visible = z.spule === 0;
    spulenSchildX.visible = z.spule === 1;
    sondenKabel.visible = angeschlossen(z);
    if (kabelL !== l) {
      kabelL = l;
      spulenKabel.clear();
      for (const [aus, farbe, start] of [[-1, "rot", netzRot.ende], [1, "blau", netzBlau.ende]] as const) {
        const fx = (aus * l) / 2 - aus * 0.0045;
        const st = eingesteckt(bs, farbe, v(fx, H - 0.05, -0.026), v(0, 0, -1), 0.7);
        // links von außen an den Fuß, rechts hinter der Spule entlang
        const weg = aus < 0
          ? [v(start.x + 0.012, 0.025, -0.1), v(fx - 0.035, -0.024, -0.096)]
          : [v(start.x + 0.03, 0.02, -0.105), v(-0.1, -0.027, -0.155), v(fx - 0.06, -0.027, -0.13)];
        spulenKabel.add(st.gruppe,
          kabelweg(`bank-${farbe}-${l}`, farbe, [start, v(start.x, start.y - 0.012, start.z + 0.022), ...weg, v(fx, 0.002, -0.07), v(fx, H - 0.051, -0.052), st.ende]),
          // Drahtende der Wicklung in den Anschlussfuß
          kabelweg(`draht-${farbe}-${l}`, "schwarz", [v((aus * l) / 2 - aus * 0.006, H - K.radius - 0.002, -0.004), v(fx, H - K.radius - 0.008, -0.007)], 0.001));
      }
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
    fuesse.visible = plattenSchatten.visible = modus !== "schema";
    bank.traverse((o) => {
      if (o.userData.nurReal) o.visible = modus !== "schema";
      if (o.userData.nurSchema) o.visible = modus === "schema";
    });
    schattenBereich(z.versuch === 0 ? 0.3 : 0.65, z.versuch === 0 ? 0 : 0.09);
    if (z.versuch === 0) tischZeichnen(); else bankZeichnen();
    B.hintergrund(modus === "schema" ? 0xeef1f5 : 0x10151d);
    lab.setSchema(modus === "schema");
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
