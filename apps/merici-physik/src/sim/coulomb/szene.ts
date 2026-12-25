// 3D-Szene zum Coulomb-Versuch: Kugel 1 auf dem Kraftsensor, Kugel 2 auf dem Schlitten einer Schiene mit Maßband; Netzgerät mit Berührstab
// und Messverstärker. Koordinaten in m: y nach oben, Schiene längs x, Nullpunkt des Maßbands unter Kugel 1. Schema: Kraftpfeile und Feldlinien.
import { BufferGeometry, ConeGeometry, CylinderGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3, type Object3D, type Sprite } from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, kabel, rundQuader, stecker } from "../ui/bausatz";
import { labor, standschatten } from "../ui/labor";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { Q_VOLL } from "./feldbild";
import { K, feldlinien, normalisiere, q1, q2, sensorKraft, verstaerker, type CoulombZustand } from "./physik";
import { beruehrstab, DEKO, hochspannungsFront, isolierstiel, kugel as metallKugel, messloeffel, profilAlu, schiene, schlittenReiter, sensorKopf } from "./teile";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 18, el: 20, dist: 0.74, ziel: [0.01, 0.09, 0], schmal: 1.05 },
  vorn: { az: 0, el: 3, dist: 0.66, ziel: [0.01, 0.11, 0], schmal: 1.0 },
  oben: { az: 0, el: 82, dist: 0.7, ziel: [0.01, 0.04, 0], schmal: 0.95 },
};
const FARBEN = { real: 0x0b1018, schema: 0x10151f };
const X0 = -0.1, Y = 0.14, Y_PLATTE = 0.018;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  let z: CoulombZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.25, 1.5], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  const bs = bausatzVon(B);
  // Labortisch: Seine Oberseite liegt auf der Höhe, auf der Geräte, Schiene und Maßband stehen
  const lab = labor(B, { licht: "hell", helligkeit: 0.9, tisch: { art: "holz", breite: 0.9, tiefe: 0.54, y: Y_PLATTE }, radius: 0.33, mitte: [0, 0.05, 0], sonne: [-0.45, 1.3, 0.6] });

  const schatten = (b: number, t: number, y = 0) => {
    const m = standschatten(bs, b, t, y);
    m.name = DEKO;
    return m;
  };
  const zyl = (r: number, l: number) => bs.geometrie(`co-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(16, 10)));
  const schilder: Sprite[] = [];
  const schild = (text: string, h: number, farbe = 0xffffff) => {
    const s = beschriftung([{ text }], h);
    s.material.color.setHex(farbe);
    schilder.push(s);
    return s;
  };

  // ---- Schiene mit Maßband (Nullpunkt unter der Mitte von Kugel 1)
  // links so weit gekürzt, dass die Endkappe frei neben dem Kraftsensor steht
  const bahn = schiene(bs, 0.263);
  bahn.position.set(X0 + 0.1585, Y_PLATTE, 0);
  // Träger des Maßbands: flache Aluleiste, reicht bis an die Schiene
  const traeger = new Mesh(bs.geometrie("co-traeger", () => rundQuader(0.262, 0.001, 0.0345, 0.0004, 1)), profilAlu(bs));
  traeger.position.set(X0 + 0.125, Y_PLATTE + 0.0005, 0.03475);
  const band = massband(bs, 0.25);
  band.position.set(X0, Y_PLATTE + 0.001, 0.038);
  scene.add(bahn, traeger, band);
  const cm = [0, 5, 10, 15, 20, 25].map((i) => {
    const s = beschriftung([{ text: String(i) }], 0.015, { mess: true });
    schilder.push(s);
    s.position.set(X0 + i / 100, Y_PLATTE + 0.008, 0.062);
    return s;
  });
  scene.add(...cm);

  // ---- Kraftsensor mit Kugel 1 auf Isolierstiel
  const sensor = digitalGeraet(bs, "sensor", 0.072, { buchsen: false });
  sensor.gruppe.position.set(X0 - 0.018, Y_PLATTE, 0);
  scene.add(sensor.gruppe, schatten(0.074, 0.038, Y_PLATTE).translateX(X0 - 0.018));
  const fest = new Group();
  const yOben = Y_PLATTE + 0.072 * 0.55;
  const kopf = sensorKopf(bs);
  kopf.position.set(X0, yOben, 0);
  fest.add(kopf);
  isolierstiel(bs, fest, X0, yOben + 0.0115, Y - K.R);
  const k1 = metallKugel(bs, K.R);
  k1.position.set(X0, Y, 0);
  fest.add(k1);
  const n1 = schild("1", 0.022);
  n1.position.set(X0, Y + K.R + 0.018, 0);
  fest.add(n1);
  scene.add(fest);
  const sName = schild("Kraftsensor", 0.014);
  // tief und weit vor dem Sensor: So gehört es auch in der Vorderansicht sichtbar zu ihm, nicht zum Messlöffel
  sName.position.set(X0 - 0.03, Y_PLATTE + 0.008, 0.115);
  scene.add(sName);

  // ---- Schlitten mit Kugel 2
  const schlitten = new Group();
  const fuss = schlittenReiter(bs, 0.034);
  fuss.position.y = Y_PLATTE + 0.012;
  schlitten.add(fuss);
  const yStiel = Y_PLATTE + 0.012 + 0.034;
  isolierstiel(bs, schlitten, 0, yStiel, Y - K.R);
  const k2 = metallKugel(bs, K.R);
  k2.position.y = Y;
  const n2 = schild("2", 0.022);
  n2.position.set(0, Y + K.R + 0.018, 0);
  schlitten.add(k2, n2);
  scene.add(schlitten);

  // ---- Hochspannungsnetzgerät mit Berührstab und Messverstärker
  const netz = digitalGeraet(bs, "netz", 0.1, { buchsen: false });
  netz.gruppe.position.set(0.215, Y_PLATTE, -0.09);
  netz.gruppe.rotation.y = -0.25;
  netz.gruppe.add(hochspannungsFront(bs, -0.021, 0.0125, 0.0254), schatten(0.102, 0.052));
  // Netzgerät und Messverstärker zeigen die zuletzt veränderte Kugel, das Schild nennt sie
  const geraeteName = (name: string, y: number, ziel: Group, vor = 0, seit = 0) => ([1, 2] as const).map((k) => {
    const s = schild(`${name} (Kugel ${k})`, 0.014);
    s.position.set(seit, y, vor);
    ziel.add(s);
    return s;
  });
  const netzName = geraeteName("Netzgerät", 0.078, netz.gruppe, 0.05); // vorgerückt: von oben sonst unter den Umschaltern
  const amp = digitalGeraet(bs, "amp", 0.09);
  // links hinter dem Kraftsensor: So steht kein Geräteschild im Verschiebebereich von Kugel 2
  amp.gruppe.position.set(-0.232, Y_PLATTE, -0.09);
  amp.gruppe.rotation.y = 0.25;
  const ampName = geraeteName("Verstärker", 0.072, amp.gruppe, 0, -0.022); // nach außen versetzt: frei von Kugel 1, von oben noch ganz im Bild
  let kugel: 1 | 2 = 1;
  scene.add(netz.gruppe, amp.gruppe);
  amp.gruppe.add(schatten(0.092, 0.047));

  // Messkabel vom Eingang des Verstärkers zum Messlöffel
  const loeffel = messloeffel(bs);
  // links vor dem Verstärker, frei neben Kraftsensor und dessen Schild; Anschluss nach rechts
  loeffel.gruppe.position.set(-0.265, Y_PLATTE, -0.03);
  loeffel.gruppe.rotation.y = Math.PI;
  scene.add(loeffel.gruppe);
  amp.gruppe.updateMatrixWorld(true);
  netz.gruppe.updateMatrixWorld(true);
  const vornAmp = new Vector3(0, 0, 1).applyQuaternion(amp.gruppe.quaternion);
  const muendung = amp.gruppe.localToWorld(amp.buchsen.schwarz.clone());
  const ampStecker = stecker(bs, "schwarz");
  ampStecker.scale.setScalar(0.75);
  ampStecker.position.copy(muendung).addScaledVector(vornAmp, 0.0135);
  ampStecker.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), vornAmp.clone().negate());
  const loeffelBuchse = loeffel.gruppe.localToWorld(loeffel.anschluss.clone());
  scene.add(ampStecker, kabel(bs, ampStecker.position.clone(), loeffelBuchse, "schwarz", {
    via: [
      ampStecker.position.clone().addScaledVector(vornAmp, 0.012), new Vector3(-0.213, Y_PLATTE + 0.002, -0.038), new Vector3(-0.228, Y_PLATTE + 0.002, -0.029),
      loeffelBuchse.clone().add(new Vector3(0.008, 0, 0)),
    ],
    glatt: true, boden: Y_PLATTE, stecker: false,
  }));

  // Berührstab liegt auf dem Tisch, das Hochspannungskabel kommt vom Netzgerät
  const stab = beruehrstab(bs);
  stab.position.set(0.268, Y_PLATTE + 0.0098, 0.1);
  const hvAus = netz.gruppe.localToWorld(new Vector3(-0.021, 0.0125, 0.0254 + 0.032));
  const vornNetz = new Vector3(0, 0, 1).applyQuaternion(netz.gruppe.quaternion);
  scene.add(stab, schatten(0.1, 0.018, Y_PLATTE).translateX(0.217).translateZ(0.1), kabel(bs, hvAus, new Vector3(0.271, Y_PLATTE + 0.0098, 0.1), "rot", {
    // rechts an der Endkappe der Schiene vorbei
    via: [
      hvAus.clone().addScaledVector(vornNetz, 0.005).setY(Y_PLATTE + 0.008), new Vector3(0.195, Y_PLATTE + 0.003, -0.031), new Vector3(0.215, Y_PLATTE + 0.003, -0.029),
      new Vector3(0.232, Y_PLATTE + 0.003, -0.006),
      new Vector3(0.268, Y_PLATTE + 0.003, 0.028), new Vector3(0.306, Y_PLATTE + 0.003, 0.064), new Vector3(0.295, Y_PLATTE + 0.007, 0.097),
    ],
    radius: 0.0026, glatt: true, boden: Y_PLATTE, stecker: false,
  }));

  // ======== Schema: Kraftpfeile und Feldlinien
  const kraftMat = bs.material("co-kraft", () => new MeshBasicMaterial({ color: 0xef4444 }));
  const pfeil = () => {
    const g = new Group();
    const schaft = new Mesh(zyl(0.003, 1), kraftMat);
    const sp = new Mesh(bs.geometrie("co-spitze", () => new ConeGeometry(0.009, 0.016, 14)), kraftMat);
    g.add(schaft, sp);
    return { g, setze(laenge: number) { schaft.scale.y = laenge; schaft.position.y = laenge / 2; sp.position.y = laenge + 0.007; g.visible = laenge > 0.001; } };
  };
  const f1 = pfeil(), f2 = pfeil();
  scene.add(f1.g, f2.g);
  const linienMat = bs.material("co-linie", () => new LineBasicMaterial({ color: 0x93c5fd }));
  const linien = new Group();
  scene.add(linien);
  let linienSchluessel = "";
  const leereLinien = () => {
    for (const l of linien.children) (l as Line).geometry.dispose();
    linien.clear();
  };
  const baueLinien = () => {
    const schluessel = modus === "schema" ? `${z.U1}:${z.U2}:${z.minus}:${z.r}:${z.t}` : "";
    if (schluessel === linienSchluessel) return;
    linienSchluessel = schluessel;
    leereLinien();
    if (modus !== "schema") return;
    for (const p of feldlinien({ a: q1(z), b: q2(z), r: z.r }, Q_VOLL, 0.09)) {
      const geo = new BufferGeometry().setFromPoints(p.map(([x, y]) => new Vector3(X0 + x, Y + y, 0)));
      linien.add(new Line(geo, linienMat));
    }
  };

  // reine Dekoration (Standschatten, Schrauben, Warnzeichen): im Schema ausgeblendet
  const deko: Object3D[] = [];
  scene.traverse((o) => { if (o.name === DEKO) deko.push(o); });

  const komma = (v: number, n: number) => v.toFixed(n).replace(".", ",").replace("-", "−");
  const anwenden = () => {
    schlitten.position.x = X0 + z.r;
    const F = sensorKraft(z);
    sensor.anzeige.zeige(z.blind ? "- - -" : anzeigeText(Math.abs(F), K.sensor, 1000), "mN");
    netz.anzeige.zeige(komma((kugel === 1 ? z.U1 : z.U2) / 1000, 0), "kV");
    amp.anzeige.zeige(komma(verstaerker(z, kugel) * 1e9, 1), "nC");
    for (const namen of [netzName, ampName]) namen.forEach((s, i) => { s.visible = i + 1 === kugel && modus !== "schema"; }); // im Schema lägen sie auf den Kraftpfeilen
    // Pfeillänge wächst mit der Kraft (6 cm je mN, höchstens 7 cm); Richtung: Abstoßung nach außen
    const laenge = Math.min(0.07, Math.abs(F) * 60);
    const aussen = F >= 0 ? 1 : -1;
    for (const [p, x, s] of [[f1, X0, -aussen], [f2, X0 + z.r, aussen]] as const) {
      p.g.position.set(x + s * K.R, Y, 0.022);
      p.g.rotation.z = (-s * Math.PI) / 2;
      p.setze(modus === "schema" && !z.blind ? laenge : 0);
    }
    baueLinien();
    for (const o of deko) o.visible = modus !== "schema";
    B.hintergrund(FARBEN[modus]);
    lab.setSchema(modus === "schema");
  };

  anwenden();
  return {
    setZustand(neu: SimZustand) {
      const n = normalisiere(neu);
      if (n.U1 !== z.U1) kugel = 1;
      else if (n.U2 !== z.U2 || n.minus !== z.minus) kugel = 2;
      z = n;
      anwenden();
    },
    setModus(m) { modus = m; anwenden(); },
    setAnsicht(id) { B.setAnsicht(id); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() {
      leereLinien();
      for (const s of schilder) { s.material.map?.dispose(); s.material.dispose(); }
      B.dispose();
    },
  };
};
