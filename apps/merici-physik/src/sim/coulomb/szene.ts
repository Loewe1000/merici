// 3D-Szene zum Coulomb-Versuch: Kugel 1 auf dem Kraftsensor, Kugel 2 auf dem Schlitten einer Schiene mit Maßband; Netzgerät mit Ladestab
// und Messverstärker. Koordinaten in m: y nach oben, Schiene längs x, Nullpunkt des Maßbands unter Kugel 1. Schema: Kraftpfeile und Feldlinien.
import { BufferGeometry, ConeGeometry, CylinderGeometry, DirectionalLight, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Vector3, type Sprite } from "three";
import { anzeigeText } from "../kern/geraete";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung } from "../ui/beschriftung";
import { bausatzVon, fasenQuader, grundplatte, kabel, kontaktschatten, reiter } from "../ui/bausatz";
import { hemisphaerenlicht, materialSatz, umgebung } from "../ui/material";
import { digitalGeraet, massband } from "../ui/messgeraete3d";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { Q_VOLL } from "./feldbild";
import { K, feldlinien, normalisiere, q1, q2, sensorKraft, verstaerker, type CoulombZustand } from "./physik";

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
  const ms = materialSatz(bs);
  umgebung(B, { staerke: 1.0 });
  scene.add(hemisphaerenlicht({ staerke: 0.75 }));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.4, 1, 0.8);
  scene.add(sonne);

  const zyl = (r: number, l: number) => bs.geometrie(`co-zyl:${r}:${l}`, () => new CylinderGeometry(r, r, l, bs.seg(16, 10)));
  const block = (b: number, h: number, t: number) => bs.geometrie(`co-block:${b}:${h}:${t}`, () => fasenQuader(b, h, t, 0.002));
  const stab = (laenge: number, x: number, y: number, ziel: Group) => {
    // Isolierstab aus Acrylglas: hell und durchscheinend, deutlich anders als die Metallkugel
    const acryl = bs.material("co-acryl", () => new MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.15, transparent: true, opacity: 0.55 }));
    const m = new Mesh(zyl(0.004, laenge), acryl);
    m.position.set(x, y + laenge / 2, 0);
    ziel.add(m);
  };
  const schilder: Sprite[] = [];
  const schild = (text: string, h: number, farbe = 0xffffff) => {
    const s = beschriftung([{ text }], h);
    s.material.color.setHex(farbe);
    schilder.push(s);
    return s;
  };

  const gp = grundplatte(bs, 0.56, 0.32, { material: ms.blech(0x3a4049) });
  scene.add(gp.gruppe, kontaktschatten(bs, 0.56, 0.32, 0.8));

  // ---- Schiene mit Maßband (Nullpunkt unter der Mitte von Kugel 1)
  const schiene = new Mesh(block(0.27, 0.012, 0.035), ms.alu);
  schiene.position.set(X0 + 0.155, Y_PLATTE + 0.006, 0);
  const band = massband(bs, 0.25);
  band.position.set(X0, Y_PLATTE + 0.001, 0.038);
  scene.add(schiene, band);
  const cm = [0, 5, 10, 15, 20, 25].map((i) => {
    const s = beschriftung([{ text: String(i) }], 0.015, { mess: true });
    schilder.push(s);
    s.position.set(X0 + i / 100, Y_PLATTE + 0.008, 0.062);
    return s;
  });
  scene.add(...cm);

  const kugelGeo = bs.geometrie("co-kugel", () => new SphereGeometry(K.R, bs.seg(32, 18), bs.seg(22, 12)));
  const metall = ms.blech(0xb9c0cc);
  // ---- Kraftsensor mit Kugel 1 auf Isolierstab
  const sensor = digitalGeraet(bs, "sensor", 0.072);
  sensor.gruppe.position.set(X0 - 0.018, Y_PLATTE, 0);
  scene.add(sensor.gruppe);
  const fest = new Group();
  const yOben = Y_PLATTE + 0.072 * 0.55;
  stab(Y - K.R - yOben, X0, yOben, fest);
  const k1 = new Mesh(kugelGeo, metall);
  k1.position.set(X0, Y, 0);
  fest.add(k1);
  const n1 = schild("1", 0.022);
  n1.position.set(X0, Y + K.R + 0.018, 0);
  fest.add(n1);
  scene.add(fest);
  const sName = schild("Kraftsensor", 0.014);
  sName.position.set(X0 - 0.085, Y_PLATTE + 0.02, 0.05);
  scene.add(sName);

  // ---- Schlitten mit Kugel 2
  const schlitten = new Group();
  const fuss = reiter(bs, { laenge: 0.032, breite: 0.042, stiel: 0.02 });
  fuss.position.y = Y_PLATTE + 0.012;
  schlitten.add(fuss);
  const yStiel = Y_PLATTE + 0.012 + 0.034;
  stab(Y - K.R - yStiel, 0, yStiel, schlitten);
  const k2 = new Mesh(kugelGeo, metall);
  k2.position.y = Y;
  const n2 = schild("2", 0.022);
  n2.position.set(0, Y + K.R + 0.018, 0);
  const marke = new Mesh(zyl(0.0012, 0.026), ms.blech(0xc62828));
  marke.rotation.x = Math.PI / 2;
  marke.position.set(0, Y_PLATTE + 0.016, 0.03);
  schlitten.add(k2, n2, marke);
  scene.add(schlitten);

  // ---- Netzgerät mit Ladestab und Messverstärker
  const netz = digitalGeraet(bs, "netz", 0.1);
  netz.gruppe.position.set(0.215, Y_PLATTE, -0.09);
  netz.gruppe.rotation.y = -0.25;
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
  const ampName = geraeteName("Verstärker", 0.072, amp.gruppe, 0, -0.044); // nach außen versetzt: frei von Kugel 1
  let kugel: 1 | 2 = 1;
  scene.add(netz.gruppe, amp.gruppe);
  // Messkabel mit Löffel am Eingang des Verstärkers
  const loeffel = new Mesh(zyl(0.011, 0.003), ms.alu);
  loeffel.position.set(-0.13, Y_PLATTE + 0.003, -0.065);
  scene.add(loeffel, kabel(bs, new Vector3(-0.202, Y_PLATTE + 0.015, -0.068), new Vector3(-0.13, Y_PLATTE + 0.005, -0.065), "schwarz", { via: [new Vector3(-0.17, Y_PLATTE + 0.01, -0.045)], durchhang: 0.004 }));
  const griff = new Mesh(zyl(0.007, 0.07), ms.kunststoffSchwarz);
  griff.rotation.z = Math.PI / 2;
  griff.position.set(0.2, Y_PLATTE + 0.007, 0.08);
  const spitze = new Mesh(zyl(0.0025, 0.035), ms.alu);
  spitze.rotation.z = Math.PI / 2;
  spitze.position.set(0.148, Y_PLATTE + 0.007, 0.08);
  scene.add(griff, spitze, kabel(bs, new Vector3(0.215, Y_PLATTE + 0.02, -0.06), new Vector3(0.235, Y_PLATTE + 0.007, 0.08), "rot", { via: [new Vector3(0.25, Y_PLATTE + 0.02, 0)], durchhang: 0.008 }));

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
    B.hintergrund(FARBEN[modus]);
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
