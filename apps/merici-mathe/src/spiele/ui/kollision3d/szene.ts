// 3D-Luftraum für den Kollisionskurs: Boden mit Koordinaten, zwei Drohnen, Leuchtspuren mit Sekundenmarken,
// Warnlinie beim Beinahe-Zusammenstoß, beim Treffer spannt sich ein Fangnetz und das Paket wechselt die Drohne. Nur Darstellung, die Regeln stehen in ../../kollision.ts.
import {
  AdditiveBlending, Box3, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, NormalBlending,
  Object3D, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import {
  achsen, fontaene, funken, gitter, koerper, leeren, material, mathe, quader, stab, text, zylinder, type SzeneAufbau,
} from "@schule/luecken/src/ui/spiele3d/drei";
import { NAH, abstand, bahnVorher, befund, flugEnde, ort1, ort2, zahlT, type Bahn, type KRunde, type Vec } from "../../kollision";

export interface SzenenDaten {
  /** neue Nummer = neue Runde, Feld neu bauen */
  nr: number;
  runde: KRunde;
  /** Start von Drohne 2, wie er gerade eingestellt ist */
  start2: Vec;
  /** Flugbahn von Drohne 2 (null: Richtung noch unbekannt) */
  bahn: Bahn | null;
  linie1: boolean;
  linie2: boolean;
  zeigeS: boolean;
  /** Spielzeit in Sekunden */
  tau: number;
  /** verloren: die Ausreißerin fliegt davon */
  entwischt: boolean;
}

export const FARBE1 = "#ff8a1f";
export const FARBE2 = "#12b5d8";
const ROT = "#ff2d55";

const p3 = (p: Vec) => mathe(p[0], p[1], p[2]);
const ohneSchatten = <T extends Object3D>(o: T) => { o.traverse((k) => { k.castShadow = false; k.receiveShadow = false; }); return o; };
const hell = (farbe: string, deckung = 1) => new MeshBasicMaterial({ color: farbe, transparent: deckung < 1, opacity: deckung, depthWrite: deckung >= 1 });

/** Drohne mit vier Rotoren; die Nase zeigt nach +z */
function drohne(farbe: string, nr: string, rotoren: Object3D[]) {
  const g = new Group();
  const koerperG = new Group();
  const rumpf = koerper(new SphereGeometry(0.34, 28, 18), material(farbe, { roughness: 0.35, metalness: 0.15 }));
  rumpf.scale.set(1, 0.55, 1.15);
  const haube = koerper(new SphereGeometry(0.19, 20, 14), material("#1c2836", { roughness: 0.2, metalness: 0.4 }), [0, 0.12, 0.08]);
  haube.scale.set(1, 0.7, 1.2);
  const nase = koerper(new ConeGeometry(0.11, 0.26, 16), material("#f4f7fb"), [0, 0, 0.45]);
  nase.rotation.x = Math.PI / 2;
  koerperG.add(rumpf, haube, nase);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const ende = new Vector3(x * 0.45, 0.05, z * 0.45);
    koerperG.add(stab(new Vector3(0, 0, 0), ende, 0.09, "#394656"));
    koerperG.add(zylinder(0.08, 0.15, "#394656", [ende.x, 0.09, ende.z]));
    const schutz = koerper(new TorusGeometry(0.27, 0.025, 8, 28), material(farbe, { roughness: 0.5 }), [ende.x, 0.17, ende.z]);
    schutz.rotation.x = Math.PI / 2;
    const rotor = new Group();
    rotor.position.set(ende.x, 0.19, ende.z);
    rotor.add(quader(0.46, 0.012, 0.055, "#dfe7ef"), quader(0.055, 0.012, 0.46, "#dfe7ef"));
    rotor.rotation.y = x * z;
    rotoren.push(rotor);
    koerperG.add(schutz, rotor);
    const licht = new Mesh(new SphereGeometry(0.045, 10, 8), hell(z > 0 ? "#7dff9b" : "#ff4d4d"));
    licht.position.set(ende.x, 0.0, ende.z);
    koerperG.add(licht);
  }
  // Kufen
  for (const x of [-0.2, 0.2]) koerperG.add(stab([x, -0.3, -0.25], [x, -0.3, 0.25], 0.05, "#394656"), stab([x * 0.6, -0.1, 0], [x, -0.3, 0], 0.045, "#394656"));
  koerperG.scale.setScalar(1.9);
  const schild = text(nr, [0, 1.25, 0], { px: 25, grund: farbe, farbe: "#10202c", fett: 800 });
  g.add(koerperG, schild);
  return { g, koerperG, schild };
}

/** das Paket der Ausreißerin: Karton mit Klebeband und Seil */
function paket() {
  const g = new Group();
  g.add(
    quader(0.46, 0.36, 0.46, "#c98a46"),
    quader(0.48, 0.38, 0.1, "#ffd23f"),
    quader(0.1, 0.38, 0.48, "#ffd23f"),
    stab([0, 0.18, 0], [0, 0.42, 0], 0.03, "#394656"),
  );
  return g;
}

/** Blickrichtung: x₁ kommt nach vorn, x₂ geht nach rechts, leicht von oben (füllt die Breite besser als über Eck) */
const BLICK: [number, number, number] = [0.5, 0.56, 1];

/** Wolke aus weichen Kugeln, nur Schmuck unter dem Landefeld */
function wolke(x: number, y: number, z: number, gross: number, dunkel: boolean) {
  const g = new Group();
  const m = material(dunkel ? "#3d4a75" : "#ffffff", { roughness: 1, emissive: dunkel ? "#151b33" : "#8d93ad", emissiveIntensity: 0.35 });
  for (const [dx, dz, rad] of [[0, 0, 0.55], [0.6, 0.1, 0.38], [-0.6, 0.05, 0.4], [0.15, -0.35, 0.33]]) {
    const k = koerper(new SphereGeometry(rad, 18, 12), m, [dx, 0, dz]);
    k.scale.y = 0.65;
    g.add(k);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(gross);
  g.userData.ohneEinpassen = true;
  return ohneSchatten(g);
}

/** Leuchtstab, dessen Enden sich jederzeit neu setzen lassen */
function strahl(farbe: string, dicke: number, deckung: number, leuchtet: boolean) {
  const m = hell(farbe, deckung);
  m.blending = leuchtet ? AdditiveBlending : NormalBlending;
  const mesh = new Mesh(new CylinderGeometry(dicke, dicke, 1, 10, 1, true), m);
  const oben = new Vector3(0, 1, 0);
  const setze = (a: Vector3, b: Vector3) => {
    const d = b.clone().sub(a), l = d.length();
    mesh.visible = l > 0.02;
    if (!mesh.visible) return;
    mesh.position.copy(a).addScaledVector(d, 0.5);
    mesh.scale.set(1, l, 1);
    mesh.quaternion.setFromUnitVectors(oben, d.divideScalar(l));
  };
  return { mesh, setze };
}

function gestrichelt(a: Vector3, b: Vector3, farbe: string, r = 0.07) {
  const g = new Group();
  const d = b.clone().sub(a), l = d.length();
  const n = Math.max(1, Math.round(l / 0.45));
  for (let i = 0; i < n; i++) {
    const s = strahl(farbe, r, 0.75, false);
    s.setze(a.clone().addScaledVector(d, i / n), a.clone().addScaledVector(d, (i + 0.55) / n));
    g.add(s.mesh);
  }
  return g;
}

const aufbau: SzeneAufbau<SzenenDaten> = (b) => {
  const f = b.farben;
  const feld = new Group();
  const bahnen = new Group();
  const marken = new Group();
  const rotoren: Object3D[] = [];
  const d1 = drohne(FARBE1, "1", rotoren);
  const d2 = drohne(FARBE2, "2", rotoren);
  const spur1 = [strahl(FARBE1, 0.1, 1, false), strahl(FARBE1, 0.28, 0.28, b.dunkel)];
  const spur2 = [strahl(FARBE2, 0.1, 1, false), strahl(FARBE2, 0.28, 0.28, b.dunkel)];
  const warn = strahl(ROT, 0.05, 0.95, false);
  const warnRing = ohneSchatten(new Mesh(new TorusGeometry(0.85, 0.05, 8, 40), hell(ROT, 0.9)));
  warnRing.rotation.x = Math.PI / 2;
  const lot = [strahl(FARBE1, 0.018, 0.55, false), strahl(FARBE2, 0.018, 0.55, false)];
  const fleck = [FARBE1, FARBE2].map((c) => {
    const r = new Mesh(new TorusGeometry(0.3, 0.035, 8, 32), hell(c, 0.8));
    r.rotation.x = Math.PI / 2;
    return r;
  });
  const last = paket();
  const netz = new Group();
  netz.add(
    new Mesh(new IcosahedronGeometry(1.45, 1), new MeshBasicMaterial({ color: "#ffd23f", wireframe: true })),
    new Mesh(new IcosahedronGeometry(1.42, 1), hell("#ffd23f", 0.16)),
  );
  netz.visible = false;
  last.scale.setScalar(1.4);
  const schwebend = ohneSchatten(new Group());
  schwebend.add(...spur1.map((s) => s.mesh), ...spur2.map((s) => s.mesh), warn.mesh, warnRing, ...lot.map((s) => s.mesh), ...fleck, marken, netz);
  b.inhalt.add(feld, bahnen, d1.g, d2.g, last, schwebend);

  let nr = -1;
  let bahnSchluessel = "";
  let warnText: { obj: Object3D; wert: string } | null = null;
  let sText: Object3D | null = null;
  /** Ausschnitt in Schul-Koordinaten [x1, x2, x3] */
  let von: Vec = [0, 0, 0], bis: Vec = [6, 6, 4];
  /** was im Bild sein muss: Feld, Achsen und Flugpunkte */
  let rahmen: Vector3[] = [];
  /** Kamera ist beim Fang herangefahren */
  let herangefahren = false;

  const zeigeFeld = (weich: boolean) => {
    herangefahren = false;
    b.einpassen(new Box3().setFromPoints(rahmen), { blick: BLICK, rand: 0.05, punkte: rahmen, weich });
  };
  /** Kamerafahrt zum Fang: nur noch die Umgebung des Netzes */
  const zeigeFang = (ort: Vector3) => {
    herangefahren = true;
    const punkte = [[-4.8, 0, 0], [4.8, 0, 0], [0, 3.6, 0], [0, -3, 0], [0, 0, -3], [0, 0, 3]].map(([x, y, z]) => ort.clone().add(new Vector3(x, y, z)));
    punkte.push(new Vector3(ort.x, 0, ort.z));
    b.einpassen(new Box3().setFromPoints(punkte), { blick: BLICK, rand: 0.05, punkte, weich: true });
  };

  /** Punkte, die auf jeden Fall im Bild sein müssen: alle Starts und Flugbahnen */
  const wichtig = (d: SzenenDaten): Vec[] => {
    const r = d.runde;
    const ende = flugEnde(r, d.bahn);
    const vorher = bahnVorher(r);
    const bs = [vorher, d.tau > 0 ? d.bahn : null].filter((x): x is Bahn => !!x);
    return [r.A, r.S, r.B, d.start2, ort1(r, ende), ...bs.flatMap((x) => [x.B, ort2(x, ende)])];
  };

  /** baut das Feld passend; beim Wachsen fährt die Kamera weich mit */
  const baueFeld = (d: SzenenDaten, neu: boolean) => {
    const punkte = wichtig(d);
    const min = [0, 1, 2].map((i) => Math.min(0, ...punkte.map((p) => Math.max(-6, Math.floor(p[i]))))) as Vec;
    const max = [0, 1, 2].map((i) => Math.max(i === 2 ? 3 : 6, ...punkte.map((p) => Math.min(18, Math.ceil(p[i]))))) as Vec;
    if (!neu && min.every((m, i) => m >= von[i]) && max.every((m, i) => m <= bis[i])) return;
    von = neu ? min : min.map((m, i) => Math.min(m, von[i])) as Vec;
    bis = neu ? max : max.map((m, i) => Math.max(m, bis[i])) as Vec;
    leeren(feld);
    const x0 = von[1], x1 = bis[1] + 0.5, z0 = von[0], z1 = bis[0] + 0.5;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, breit = x1 - x0 + 1.2, tief = z1 - z0 + 1.2;
    // schwebendes Landefeld: Platte mit Leuchtkante
    feld.add(
      quader(breit, 0.45, tief, b.dunkel ? "#243352" : "#b9dcc6", [mx, -0.26, mz]),
      quader(breit - 0.5, 0.4, tief - 0.5, b.dunkel ? "#141d33" : "#5f7a9c", [mx, -0.68, mz]),
      gitter([x0, x1], [z0, z1], { farbe: b.dunkel ? "#5a6d92" : "#6f9a85", deckung: 0.8, y: 0 }),
      achsen({ bis: [bis[0], bis[1], bis[2]], farbe: f.tinte, px: 18, zahlen: false }),
    );
    // nur jede zweite Achsenzahl, dafür groß
    bis.forEach((n, i) => {
      for (let w = 2; w <= n; w += 2) {
        const ort = mathe(i === 0 ? w : 0, i === 1 ? w : 0, i === 2 ? w : 0).add(mathe(i === 1 ? -0.45 : 0, i === 1 ? 0 : -0.45, 0));
        const zahl = ohneSchatten(text(String(w), ort, { px: 17, farbe: f.tinte }));
        feld.add(zahl);
      }
    });
    feld.add(wolke(x1 + 0.8, -1.5, z0 + 1, 1.1, b.dunkel), wolke(x0 + 1, -1.6, z1 + 0.9, 1.3, b.dunkel), wolke(x1 + 0.3, -2, z1, 0.8, b.dunkel));
    rahmen = [
      ...[[x0, z0], [x0, z1], [x1, z0], [x1, z1]].map(([x, z]) => new Vector3(x, -0.5, z)),
      mathe(bis[0] + 1.1, 0, 0), mathe(0, bis[1] + 1.1, 0), mathe(0, 0, bis[2] + 1.2),
      // über jedem Flugpunkt Platz für Drohne und Schild
      ...punkte.flatMap((p) => [p3(p).add(new Vector3(0, 1.8, 0)), p3(p).add(new Vector3(-1.1, 0, 0)), p3(p).add(new Vector3(1.1, 0, 0))]),
    ];
    zeigeFeld(!neu);
  };

  const landeplatz = (p: Vec, farbe: string) => {
    const g = new Group();
    const ort = p3(p);
    g.add(zylinder(0.65, 0.07, b.dunkel ? "#3b4a63" : "#5b6b7d", [ort.x, 0.035, ort.z]));
    const ring = new Mesh(new TorusGeometry(0.55, 0.07, 8, 32), hell(farbe));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(ort.x, 0.09, ort.z);
    g.add(ring);
    if (ort.y > 0.5) g.add(gestrichelt(new Vector3(ort.x, 0.08, ort.z), new Vector3(ort.x, ort.y - 0.3, ort.z), farbe, 0.02));
    return g;
  };

  /** Flugbahn als Strichlinie, soweit sie im Luftraum liegt */
  const bahnLinie = (ortBei: (t: number) => Vec, bis: number, farbe: string) => gestrichelt(p3(ortBei(0)), p3(ortBei(bis)), farbe);

  const baueBahnen = (d: SzenenDaten) => {
    leeren(bahnen);
    sText = null;
    const r = d.runde;
    const ende = flugEnde(r, d.bahn);
    bahnen.add(landeplatz(r.A, FARBE1), landeplatz(d.start2, FARBE2));
    if (d.linie1) bahnen.add(bahnLinie((t) => ort1(r, t), ende, FARBE1));
    if (d.bahn && d.linie2) {
      const bahn = d.bahn;
      bahnen.add(bahnLinie((t) => ort2(bahn, t + bahn.d), Math.max(0, ende - bahn.d), FARBE2));
    }
    // Richtungspfeile am Start
    const pfeil = (von: Vec, w: Vec, farbe: string) => {
      const a = p3(von), dir = p3(w);
      if (dir.lengthSq() < 0.01) return;
      const spitze = a.clone().addScaledVector(dir.clone().normalize(), 1.9);
      const kegel = new Mesh(new ConeGeometry(0.24, 0.6, 16), hell(farbe));
      kegel.position.copy(spitze);
      kegel.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
      const s = strahl(farbe, 0.05, 1, false);
      s.setze(a, spitze);
      bahnen.add(s.mesh, kegel);
    };
    if (!d.linie1) pfeil(r.A, r.u, FARBE1);
    if (d.bahn && !d.linie2) pfeil(d.start2, d.bahn.w, FARBE2);
    if (d.zeigeS) {
      const s = p3(r.S);
      const stern = new Mesh(new SphereGeometry(0.28, 8, 6), hell("#ffd23f"));
      stern.position.copy(s);
      const ring = new Mesh(new TorusGeometry(0.46, 0.04, 8, 40), hell("#ffb800", 0.85));
      ring.position.copy(s);
      ring.rotation.x = Math.PI / 2;
      sText = text("S", s.clone().add(new Vector3(0, -0.95, 0.2)), { px: 22, grund: "#ffd23f", farbe: "#3a2a00", fett: 800 });
      bahnen.add(stern, ring, gestrichelt(new Vector3(s.x, 0.02, s.z), new Vector3(s.x, s.y - 0.25, s.z), "#e3a100", 0.022), sText);
    }
    ohneSchatten(bahnen);
  };

  const jubel = (ort: Vector3) => {
    void funken(b, ort, { anzahl: 90, farben: ["#ffd23f", FARBE1, FARBE2, "#7dff9b"], px: 11, tempo: 5, ms: 1200 });
    void fontaene(b, ort, { anzahl: 70, farben: ["#ffffff", "#ffd23f", FARBE2], px: 10 });
  };

  return (d, vorher) => {
    const r = d.runde;
    if (d.nr !== nr) { nr = d.nr; b.abbrechen(); bahnSchluessel = ""; baueFeld(d, true); }
    else baueFeld(d, false);
    const schluessel = JSON.stringify([d.start2, d.bahn, d.linie1, d.linie2, d.zeigeS]);
    if (schluessel !== bahnSchluessel) { bahnSchluessel = schluessel; baueBahnen(d); leeren(marken); }

    const ende = flugEnde(r, d.bahn);
    const treff = d.bahn ? befund(r, d.bahn, ende).treff : null;
    const gefangen = treff !== null && d.tau >= treff - 1e-6;
    const tau = gefangen ? treff : d.tau;
    /** Sekunden seit dem Fang */
    const nach = gefangen ? d.tau - treff : 0;

    const bahn2 = d.bahn ?? { B: d.start2, w: [0, 0, 0] as Vec, d: 0 };
    const pos = [ort1(r, tau), ort2(bahn2, tau)];
    const starts = [r.A, d.start2];
    const richt = [r.u, d.bahn?.w ?? ([0, 0, 0] as Vec)];
    [d1, d2].forEach((dr, i) => {
      const ort = p3(pos[i]);
      if (gefangen) {
        // nebeneinander schweben, quer zur Blickrichtung
        const weg = (i === 0 ? -1 : 1) * Math.min(1, nach * 2.5);
        ort.x += weg * 1.25;
        ort.z -= weg * 0.6;
      }
      dr.g.position.copy(ort);
      const w = p3(richt[i]);
      dr.koerperG.rotation.set(0, w.x || w.z ? Math.atan2(w.x, w.z) : 0, 0);
      spur1.concat(spur2).slice(i * 2, i * 2 + 2).forEach((s) => s.setze(p3(starts[i]), d.tau > 0 ? p3(pos[i]) : p3(starts[i])));
      const boden = new Vector3(ort.x, 0.03, ort.z);
      lot[i].setze(boden, new Vector3(ort.x, Math.max(0.03, ort.y - 0.3), ort.z));
      fleck[i].position.copy(boden);
      fleck[i].visible = ort.y > 0.6;
    });

    // Paket: hängt an Drohne 1, nach dem Fang hüpft es zu Drohne 2
    const hops = Math.max(0, Math.min(1, (nach - 0.45) / 0.7));
    const unter = new Vector3(0, -1.05, 0);
    last.position.lerpVectors(d1.g.position.clone().add(unter), d2.g.position.clone().add(unter), hops);
    last.position.y += Math.sin(hops * Math.PI) * 1.3;
    last.rotation.y = hops * Math.PI * 2;
    netz.visible = gefangen;
    netz.position.copy(d1.g.position);
    netz.scale.setScalar(gefangen ? Math.max(0.05, Math.min(1, nach * 3)) : 1);
    netz.rotation.y = nach * 1.2;

    // Rotoren, Schweben und Alarmring hängen an der Spielzeit: gezeichnet wird nur, solange sich etwas bewegt
    rotoren.forEach((rotor, i) => { rotor.rotation.y = d.tau * (i % 2 ? 19 : -19) + i; });
    d1.koerperG.position.y = Math.sin(d.tau * 5) * 0.035;
    d2.koerperG.position.y = Math.sin(d.tau * 5 + 2) * 0.035;

    // Sekundenmarken an den Spuren
    const sek = Math.floor(tau + 1e-6);
    if (marken.userData.sek !== sek || !marken.children.length) {
      marken.userData.sek = sek;
      leeren(marken);
      for (let t = 1; t <= sek; t++) {
        const orte: [Vec, string, number][] = [[ort1(r, t), FARBE1, -0.65]];
        if (d.bahn && t > d.bahn.d) orte.push([ort2(d.bahn, t), FARBE2, 0.65]);
        for (const [o, farbe, hoch] of orte) {
          const k = new Mesh(new SphereGeometry(0.16, 12, 10), hell(farbe));
          k.position.copy(p3(o));
          const schrift = text(`${t} s`, p3(o).add(new Vector3(0, hoch, 0)), { px: 15, grund: f.flaeche, farbe: f.tinte });
          schrift.userData.marke = p3(o);
          marken.add(k, schrift);
        }
      }
      ohneSchatten(marken);
    }
    // keine Schrift übereinander: am Treffpunkt, an den Drohnen und neben schon gezeigten Marken ausblenden
    const belegt: Vector3[] = [d1.g.position, d2.g.position];
    if (d.zeigeS) belegt.push(p3(r.S));
    if (gefangen) belegt.push(p3(pos[0]));
    for (const m of marken.children) {
      const o = m.userData.marke as Vector3 | undefined;
      if (!o) continue;
      m.visible = belegt.every((q) => q.distanceTo(o) > (gefangen ? 2.8 : 1.7));
      if (m.visible) belegt.push(o);
    }
    if (sText) sText.visible = d1.g.position.distanceTo(p3(r.S)) > 2 && d2.g.position.distanceTo(p3(r.S)) > 2;

    // Beinahe-Zusammenstoß
    const dist = abstand(pos[0], pos[1]);
    const nah = !!d.bahn && d.tau > 0.05 && !gefangen && dist < NAH;
    warn.mesh.visible = nah;
    warnRing.visible = nah;
    const wert = nah ? zahlT(Math.round(dist * 10) / 10) : "";
    if (warnText && warnText.wert !== wert) { schwebend.remove(warnText.obj); leeren(warnText.obj); (warnText.obj as never as { material: { map?: { dispose(): void }; dispose(): void } }).material.map?.dispose(); (warnText.obj as never as { material: { dispose(): void } }).material.dispose(); warnText = null; }
    if (nah) {
      const a = p3(pos[0]), c = p3(pos[1]);
      warn.setze(a, c);
      const mitte = a.clone().add(c).multiplyScalar(0.5);
      warnRing.position.copy(mitte);
      warnRing.scale.setScalar(1 + 0.18 * Math.sin(d.tau * 13));
      if (!warnText) { const obj = text(wert, mitte, { px: 17, grund: ROT, farbe: "#ffffff", fett: 800 }); warnText = { obj, wert }; schwebend.add(obj); }
      warnText.obj.position.copy(mitte).y += 1.05;
    }

    // Jubel und Kamerafahrt genau beim Überschreiten der Treffzeit
    if (vorher && vorher.nr === d.nr && treff !== null && vorher.tau < treff - 1e-6 && gefangen) {
      jubel(p3(pos[0]));
      if (!b.ruhig) zeigeFang(p3(pos[0]));
    } else if (herangefahren && !gefangen) zeigeFeld(true);

    // verloren: die Ausreißerin zieht mit dem Paket nach oben davon
    if (d.entwischt && vorher && !vorher.entwischt) {
      const start = d1.g.position.clone();
      const weg = p3(r.u).normalize().multiplyScalar(5).add(new Vector3(0, 6, 0));
      void b.tween(1600, (t) => {
        d1.g.position.copy(start).addScaledVector(weg, t);
        d1.g.scale.setScalar(Math.max(0.05, 1 - t * 0.95));
        last.position.copy(d1.g.position).add(new Vector3(0, -1.05 * d1.g.scale.x, 0));
        last.scale.setScalar(1.4 * d1.g.scale.x);
        lot[0].mesh.visible = fleck[0].visible = false;
      });
    } else if (!d.entwischt) { d1.g.scale.setScalar(1); last.scale.setScalar(1.4); }
  };
};

export default aufbau;
