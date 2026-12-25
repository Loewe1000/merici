// Was auf der Bühne steht: je Level Lampen, Dinge, Griffe und Reaktionen. Die Bühne selbst (Kamera, Finger, Zeichnen) steht in szene.ts, der Himmel in himmel.ts.
import { Box3, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShapeUtils, SphereGeometry, TorusGeometry, Vector2, Vector3, type Object3D, type PerspectiveCamera } from "three";
import { chamaeleon, eule, kater, maus, sonnenblume, vampir, type Figur } from "./figuren";
import { baueHimmel } from "./himmel";
import { BALLON_SCHIRM, DETEKTIV, LAMPEN_BUNT, LAMPEN_ZWEI, LAMPE_FAEDEN, LAMPE_VAMPIRE, KIPPBAR, MAUS_LAMPE, type Ding, type Lampenzahl, type Griff, type SchattenLevel, type Werte } from "./level";
import {
  BALLON_Z, FLEDERMAUS, FIGUR, HAUS, KETTE, LAMPE_FERN, LAMPE_MITTE, LAMPE_Z, MAUER, MAUS_Z, SCHNEEMANN, TELLER_Z, kanten, kettenLampen, kettenZahl, kugelHoehe, kugelZiel, lampeHaus, lampeMaus, platzSuchen, raender, schattenPunkt, vergroesserungSchirm, type P3,
} from "./physik";
import {
  SCHIRM, ballongesicht, dose, dreiformen, entengesicht, entenGeruempel, fledermaus, geruempel, gluehlampe, heissluftballon, holzhaus, katzengesicht, kugel, lichterkette, mauer, monstergesicht, ohneSchatten, schiene, schlafzeichen, schneemanngesicht, stoffe, taschenlampe, teil, theater, type Gesicht, type Stoffe,
} from "./requisiten";

export interface Lampe { pos: P3; farbe?: number; staerke?: number }
export interface Strahl { von: Vector3; nach: Vector3; farbe?: number }
export interface Augenblick { passung: Record<string, number>; /** 0 bis 1 nach dem Erfolg */ auf: number; /** Zeit in s */ t: number; stufe: number; w: Werte }
export interface Aufbau {
  /** Lampen mit Schattenwurf; ohne: der Aufbau bringt sein Licht selbst mit */
  lampen?: (w: Werte, auf: number) => Lampe[];
  /** halber Öffnungswinkel des Lichts in Grad */
  winkel: number;
  /** Glühlampen statt Taschenlampen: Licht zu allen Seiten, dunkel ist es nur hinter etwas */
  rundum?: boolean;
  /** Lichterkette: 1 bis 32 Lampen, die Zahl ändert sich im Betrieb */
  viele?: boolean;
  /** Beginn der Schattenkarte vor der Lampe (genauer, je größer) */
  nah?: number;
  /** Blickrichtung (vom Geschehen zur Kamera) und Mitte */
  richtung?: Vector3;
  blick?: Vector3;
  /** Helligkeit des Raums ohne Lampe, 1 = üblich */
  raum?: (auf: number) => number;
  stelle: (w: Werte) => void;
  /** Punkt, an dem der Griff angefasst wird */
  griff: (id: string, w: Werte) => Vector3;
  /** Griffe der Arten flaeche und bahn: neue Werte zu einem Punkt auf dem Boden */
  ziehe?: (id: string, x: number, z: number, w: Werte) => Werte;
  /** Griffe der Art flaeche: Grenze ist der Bildrand, nicht nur der Bereich der Achsen */
  bisBildrand?: boolean;
  /** welche Lampen an sind */
  schalte?: (an: readonly boolean[]) => void;
  /** Punkte, die immer im Bild sein müssen */
  rahmen: Vector3[];
  strahlen: (w: Werte) => Strahl[];
  /** Strahlen schon vor dem Erfolg zeigen */
  strahlenImmer?: boolean;
  /** je Bild; true = Schatten neu rechnen */
  leben: (a: Augenblick) => boolean;
  /** zweites Bild in der Ecke */
  nebenbild?: { kamera: PerspectiveCamera; vorher: () => void; nachher: () => void };
}

export const v3 = (p: P3) => new Vector3(p.x, p.y, p.z);
const OBEN = new Vector3(0.16, 1.4, 1);
const ecken = () => [[-5.2, 0], [5.2, 0], [-5.2, 6.3], [5.2, 6.3]].map(([x, y]) => new Vector3(x, y, 0));
/** von oben: Leinwand nur angeschnitten, dafür mehr Boden */
const eckenOben = () => [new Vector3(-4.8, 1.2, 0), new Vector3(4.8, 1.2, 0), new Vector3(-4.2, 0, 5), new Vector3(4.2, 0, 5)];
const strahlenZu = (l: P3, ziele: { x: number; y: number }[]): Strahl[] => ziele.map((z) => ({ von: v3(l), nach: new Vector3(z.x, z.y, 0.02) }));

/** Umriss des Schattens als Linie auf dem Schirm: alle Dreiecke der Körper mit der Lampe auf den Schirm werfen, dick nachziehen, das Innere wieder löschen */
function umriss(linie: Object3D[], loeschen: Object3D[], l: P3, ebene = 0): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const b = 1024, h = Math.round((b * SCHIRM.hoehe) / SCHIRM.breite), k = b / SCHIRM.breite;
  const c = document.createElement("canvas");
  c.width = b; c.height = h;
  const g = c.getContext("2d")!;
  const p = new Vector3(), lampe = { ...l, z: l.z - ebene };
  const dreiecke = (os: Object3D[], fn: () => void) => os.forEach((wurzel) => {
    wurzel.updateWorldMatrix(true, true);
    wurzel.traverse((o) => {
      if (!(o instanceof Mesh) || !o.castShadow) return;
      const pos = o.geometry.attributes.position!, idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        g.beginPath();
        for (let j = 0; j < 3; j++) {
          p.fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).applyMatrix4(o.matrixWorld);
          p.z -= ebene;
          const s = schattenPunkt(p, lampe);
          const x = (s.x + SCHIRM.breite / 2) * k, y = h - s.y * k;
          if (j) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.closePath();
        fn();
      }
    });
  });
  g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 17;
  dreiecke(linie, () => g.stroke());
  g.globalCompositeOperation = "destination-out"; g.lineWidth = 1.5;
  dreiecke(loeschen, () => { g.fill(); g.stroke(); });
  const tex = new CanvasTexture(c);
  tex.anisotropy = 4;
  const m = new Mesh(new PlaneGeometry(SCHIRM.breite, SCHIRM.hoehe), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.position.set(0, SCHIRM.hoehe / 2, 0.012);
  return m;
}
const OFFEN = new Color(0x2563eb), PASST = new Color(0x15a34a);
function faerbe(m: Mesh<PlaneGeometry, MeshBasicMaterial>, p: number, auf: number, t: number) {
  m.material.color.copy(p >= 0.999 ? PASST : OFFEN);
  m.material.opacity = (p >= 0.999 ? 1 : 0.72 + 0.16 * Math.sin(t * 3)) * (1 - auf);
}

/** Taschenlampe, die mitwandert */
function lampeStellen(s: Stoffe, welt: Group, l: P3, farbe?: number, bauart = taschenlampe, zielt = false) {
  const g = bauart(s, l.y, farbe);
  g.position.copy(v3(l));
  welt.add(g);
  const birne = g.getObjectByName("birne") as Mesh<SphereGeometry, MeshBasicMaterial> | undefined, hell = birne?.material.color.clone();
  return (p: P3, an = true) => { g.position.copy(v3(p)); if (zielt) g.rotation.y = Math.atan2(p.x, p.z); g.getObjectByName("schein")!.visible = an; if (birne) birne.material.color.copy(hell!).multiplyScalar(an ? 1 : 0.12); };
}
const lampenPunkt = (l: P3) => v3(l).add(new Vector3(0, 0, 0.8));
/** Lampen, die überall stehen dürfen, zeigen immer zur Mitte der Leinwand: Griff hinten am Gehäuse und seine Umkehrung */
const zielPunkt = (l: P3) => { const f = 1 + 0.8 / Math.hypot(l.x, l.z); return new Vector3(l.x * f, l.y, l.z * f); };
const vomZielPunkt = (x: number, z: number) => { const f = Math.max(0.1, 1 - 0.8 / Math.max(0.01, Math.hypot(x, z))); return { x: x * f, z: z * f }; };

/** Alle Lampen der Kette zusammen sind so hell wie eine */
const ketteLicht = (regler: number, m: { x: number; z: number }, staerke = 1): Lampe[] => { const n = kettenZahl(regler); return kettenLampen(n, m).map((pos) => ({ pos, staerke: staerke / n })); };

const BAUER: Record<SchattenLevel["id"], (welt: Group, level: SchattenLevel) => Aufbau> = {
  fledermaus: (welt, level) => flederLevel(welt, level, [LAMPE_Z]),
  zweilampen: (welt, level) => flederLevel(welt, level, [LAMPE_Z, LAMPE_Z + 1.3]),

  vampire: (welt) => bodenLevel(welt, [LAMPE_VAMPIRE], ["a", "b", "c"].map((id) => ({ id, f: vampir() }))),
  drei: (welt) => bodenLevel(welt, [...LAMPEN_ZWEI], [{ id: "vampir", f: vampir() }, { id: "eule", f: eule() }, { id: "blume", f: sonnenblume() }]),
  viele: (welt, level) => {
    const s = stoffe(), kette = lichterkette(s), haus = holzhaus(s), a = level.griffe[1]!.achsen[0]!, m = { x: 0, z: KETTE.z };
    haus.scale.setScalar(0.85);
    welt.add(theater().gruppe, kette.gruppe, haus, ohneSchatten(schiene(s, new Vector3(1.35, 0.05, a.min - 0.3), new Vector3(1.35, 0.05, a.max + 0.5))));
    const lampen = (w: Werte) => ketteLicht(w.regler!, m), stelleBlende = blende(haus);
    return {
      lampen, winkel: 42, viele: true, richtung: new Vector3(1, 0.42, 1), // von der Seite, damit das Haus seinen Schatten nicht verdeckt
      stelle: (w) => { kette.stelle(m, w.regler!); haus.position.z = w.ding!; stelleBlende({ x: 0, y: 0.8, z: w.ding! }, lampen(w)); },
      griff: (id, w) => (id === "ding" ? new Vector3(0, 0.7, w.ding! + 0.5) : kette.reglerOrt(w.regler!).add(new Vector3(m.x, 0, m.z))),
      rahmen: [...ecken(), new Vector3(-2, 0.1, m.z + 0.3), new Vector3(2, 0.1, m.z + 0.3)],
      strahlen: () => [], leben: () => false,
    };
  },
  chamaeleon: (welt) => bodenLevel(welt, [...LAMPEN_BUNT], [{ id: "tier", f: chamaeleon() }], [0xff1c14, 0x1fe038, 0x2346ff]),

  schneemann: (welt, level) => {
    const s = stoffe(), L = LAMPE_MITTE, a = level.griffe[0]!.achsen[0]!;
    welt.add(theater().gruppe);
    lampeStellen(s, welt, L);
    const von = a.min - 0.4, bis = a.max + 0.4, oben = SCHIRM.hoehe + 0.55;
    const teile = { bauch: new Group(), kopf: new Group() };
    // unten: Kugel auf einem Stab mit Schlitten, oben: Kugel am Faden mit Messinghülse
    const yb = kugelHoehe("bauch"), yk = kugelHoehe("kopf"), faden = oben - yk;
    teile.bauch.add(kugel(s), teil(new CylinderGeometry(0.03, 0.03, yb, 12), s.stahl, 0, -yb / 2, 0), teil(new CylinderGeometry(0.3, 0.34, 0.16, 32), s.messing, 0, 0.12 - yb, 0));
    teile.kopf.add(kugel(s), teil(new CylinderGeometry(0.008, 0.008, faden, 6), s.stahl, 0, faden / 2, 0), teil(new CylinderGeometry(0.09, 0.1, 0.1, 18), s.messing, 0, 0.44, 0), teil(new CylinderGeometry(0.12, 0.12, 0.3, 20).rotateX(Math.PI / 2), s.messing, 0, faden, 0));
    welt.add(schiene(s, new Vector3(0, 0.05, von), new Vector3(0, 0.05, bis)), schiene(s, new Vector3(0, oben, 0), new Vector3(0, oben, bis)), teil(new CylinderGeometry(0.07, 0.07, 0.6, 12), s.messing, 0, oben - 0.25, 0.05), teile.bauch, teile.kopf);
    const lage = (id: string, z: number) => new Vector3(0, id === "bauch" ? yb : yk, z);
    const stelle = (w: Werte) => { teile.bauch.position.copy(lage("bauch", w.bauch!)); teile.kopf.position.copy(lage("kopf", w.kopf!)); };
    stelle({ bauch: kugelZiel("bauch"), kopf: kugelZiel("kopf") });
    const kreise = [teile.bauch.children[0]!, teile.kopf.children[0]!];
    const linien = { bauch: umriss([kreise[0]!], kreise, L), kopf: umriss([kreise[1]!], kreise, L) };
    const gesicht = schneemanngesicht();
    welt.add(linien.bauch, linien.kopf, gesicht.gruppe);
    return {
      lampen: () => [{ pos: L }], winkel: 40, stelle,
      griff: (id, w) => lage(id, w[id]!),
      rahmen: [...ecken(), new Vector3(-0.3, L.y - 1, L.z + 1.6), new Vector3(0, oben + 0.1, bis)],
      strahlen: () => strahlenZu(L, (["bauch", "kopf"] as const).flatMap((k) => [-1, 1].map((r) => ({ x: r * SCHNEEMANN[k].r, y: SCHNEEMANN[k].y })))),
      leben: ({ passung, auf, t }) => {
        for (const k of ["bauch", "kopf"] as const) faerbe(linien[k], passung[k]!, auf, t);
        gesicht.stelle(auf, t);
        if (auf <= 0) return false;
        teile.kopf.position.x = 0.012 * auf * Math.sin(t * 2.4);
        return true;
      },
    };
  },

  maus: (welt, level) => {
    const s = stoffe(), a = level.griffe[0]!.achsen[0]!, m = MAUS_LAMPE / (MAUS_LAMPE - MAUS_Z);
    welt.add(theater().gruppe, ohneSchatten(schiene(s, new Vector3(0, 0.05, a.min + 0.4), new Vector3(0, 0.05, a.max + 1.2))));
    const lampe = lampeStellen(s, welt, lampeMaus(a.start)), figur = maus(), k = kater(s);
    figur.position.z = MAUS_Z;
    k.gruppe.position.set(3.3, 0, 1.5);
    k.gruppe.rotation.y = -0.5;
    welt.add(figur, k.gruppe);
    const linie = umriss([figur], [figur], lampeMaus(MAUS_LAMPE));
    const ly = lampeMaus(0).y, gesicht = monstergesicht(ly + (0.62 - ly) * m, 0.24 * m);
    welt.add(linie, gesicht.gruppe);
    return {
      // näher heran wird es sonst viel zu hell
      lampen: (w) => [{ pos: lampeMaus(w.lampe!), staerke: (w.lampe! / 9) ** 1.75 }], winkel: 58,
      stelle: (w) => lampe(lampeMaus(w.lampe!)),
      griff: (_, w) => lampenPunkt(lampeMaus(w.lampe!)),
      rahmen: [...ecken(), new Vector3(0, 0.1, a.max + 1.2)],
      strahlen: (w) => { const l = lampeMaus(w.lampe!); return strahlenZu(l, [-0.4, 0.4].map((x) => schattenPunkt({ x, y: 0.84, z: MAUS_Z }, l))); },
      leben: ({ passung, auf, t }) => { faerbe(linie, passung.lampe!, auf, t); gesicht.stelle(auf, t); k.stelle(1 - auf, t); return auf > 0; },
    };
  },

  ballon: (welt, level) => {
    const s = stoffe(), L = LAMPE_MITTE, r = 0.58, y = 2.55, a = level.griffe[0]!.achsen[0]!;
    const buehne = theater(), oben = SCHIRM.hoehe + 0.55;
    welt.add(buehne.gruppe);
    lampeStellen(s, welt, L);
    const b = heissluftballon(s, r);
    b.position.set(0, y, BALLON_Z);
    welt.add(b, teil(new CylinderGeometry(0.008, 0.008, oben - y - r, 6), s.stahl, 0, (oben + y + r) / 2, BALLON_Z), schiene(s, new Vector3(0, oben, -1.1), new Vector3(0, oben, BALLON_Z + 0.4)));
    for (const x of [-4.6, 4.6]) welt.add(ohneSchatten(schiene(s, new Vector3(x, 0.05, a.min - 0.3), new Vector3(x, 0.05, a.max + 0.6))));
    const m = vergroesserungSchirm(BALLON_Z, L.z, BALLON_SCHIRM), linie = umriss([b], [b], L, BALLON_SCHIRM);
    const gesicht = ballongesicht(L.y + (y - L.y) * m, r * m);
    buehne.schirm.add(linie, gesicht.gruppe);
    return {
      lampen: () => [{ pos: L }], winkel: 42,
      stelle: (w) => { buehne.schirm.position.z = w.schirm!; },
      griff: (_, w) => new Vector3(2.6, 0.3, w.schirm! + 0.1),
      rahmen: [...ecken(), new Vector3(5.2, 0, a.max), new Vector3(-5.2, 0, a.max), new Vector3(5.2, 6.2, a.max), new Vector3(-0.3, L.y - 1, L.z + 1.6)],
      strahlen: (w) => { const mm = vergroesserungSchirm(BALLON_Z, L.z, w.schirm!), yy = L.y + (y - L.y) * mm; return [-1, 1].map((x) => ({ von: v3(L), nach: new Vector3(x * r * mm, yy, w.schirm! + 0.02) })); },
      leben: ({ passung, auf, t }) => { faerbe(linie, passung.schirm!, auf, t); gesicht.stelle(auf, t); if (auf <= 0) return false; b.rotation.y = 0.5 * Math.sin(t); return true; },
    };
  },

  faeden: (welt) => {
    const s = stoffe(), L = LAMPE_FAEDEN;
    welt.add(theater().gruppe, mauer());
    const lampe = lampeStellen(s, welt, L);
    // gespannte Fäden knapp über dem Boden, am Ende je ein Griff aus Messing
    const y = 0.12, start = new Vector3(L.x, y, L.z);
    const faden = ["links", "rechts"].map((id) => {
      const mat = new MeshBasicMaterial({ color: 0xffb02e, toneMapped: false }), schnur = new Mesh(new CylinderGeometry(0.03, 0.03, 1, 10), mat), knopf = teil(new SphereGeometry(0.2, 28, 20), s.messing);
      welt.add(schnur, ohneSchatten(knopf));
      return { id, schnur, knopf, mat };
    });
    return {
      lampen: (_, auf) => [{ pos: L, staerke: auf }], winkel: 50, richtung: OBEN,
      raum: (auf) => 4.2 - 3.2 * auf,
      stelle: (w) => faden.forEach((f) => {
        const ende = new Vector3(w[f.id]!, y, 0.25);
        f.knopf.position.copy(ende);
        f.schnur.position.copy(start).lerp(ende, 0.5);
        f.schnur.scale.y = start.distanceTo(ende);
        f.schnur.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), ende.clone().sub(start).normalize());
      }),
      griff: (id, w) => new Vector3(w[id]!, y, 0.25),
      rahmen: [...eckenOben(), new Vector3(L.x, 0.5, L.z + 1.6)],
      strahlen: () => [],
      leben: ({ passung, auf }) => { lampe(L, auf > 0); faden.forEach((f) => f.mat.color.set(auf > 0 && passung[f.id]! >= 0.999 ? 0x3ddc6d : 0xffb02e)); return false; },
    };
  },

  detektiv: (welt, level) => {
    const s = stoffe(), haus = holzhaus(s), [ax, az] = level.griffe[0]!.achsen as [Griff["achsen"][0], Griff["achsen"][0]];
    welt.add(theater().gruppe, haus);
    const lage = (w: Werte) => lampeHaus(w.lampeX!, w.lampeZ!), lampe = lampeStellen(s, welt, lampeHaus(ax.start, az.start), undefined, taschenlampe, true);
    const linie = umriss([haus], [haus], lampeHaus(DETEKTIV.x, DETEKTIV.z));
    welt.add(linie);
    const stelleBlende = blende(haus), lampen = (w: Werte): Lampe[] => [{ pos: lage(w), staerke: (w.lampeZ! / 9) ** 1.75 }];
    return {
      lampen, winkel: 52, nah: 0.8,
      stelle: (w) => { lampe(lage(w)); stelleBlende({ x: 0, y: 0.8, z: (HAUS.z0 + HAUS.z1) / 2 }, lampen(w)); },
      griff: (_, w) => zielPunkt(lage(w)),
      ziehe: (_, x, z) => { const l = vomZielPunkt(x, z); return { lampeX: l.x, lampeZ: l.z }; }, bisBildrand: true,
      rahmen: [...ecken(), new Vector3(-4.1, 0.1, 9.4), new Vector3(4.1, 0.1, 9.4), new Vector3(0, 0.1, 10.9)],
      strahlen: (w) => strahlenZu(lage(w), raender(kanten(HAUS), lage(w)).map((x) => ({ x, y: 1 }))),
      leben: ({ passung, auf, t }) => { faerbe(linie, passung.lampe!, auf * 0.4, t); return false; },
    };
  },

  dose: (welt) => {
    const s = stoffe(), g = dose(s), L = LAMPE_FERN, d = g.children.find((c) => c instanceof Group)!;
    d.scale.setScalar(1.3);
    const linien = [90, 0].map((winkel) => { g.rotation.y = (winkel * Math.PI) / 180; return umriss([d], [d], L); });
    return tellerLevel(welt, s, g, null, ({ passung, stufe, auf, t }) => { linien.forEach((l, i) => { l.visible = i === stufe; faerbe(l, passung.teller!, auf, t); }); return false; }, linien, L);
  },
  koerper: (welt) => {
    const s = stoffe(), L = LAMPE_FERN, r = 0.95, kipp = new Group(), klotz = dreiformen(r);
    kipp.position.set(0, L.y, 3.6);
    kipp.add(klotz);
    const stelle = (dreh: number, k: number) => { klotz.rotation.y = (dreh * Math.PI) / 180; kipp.rotation.x = (k * Math.PI) / 180; };
    welt.add(theater().gruppe, kipp, teil(new CylinderGeometry(0.035, 0.035, L.y, 12), s.stahl, 0, L.y / 2, 3.6), teil(new CylinderGeometry(0.6, 0.66, 0.12, 48), s.messing, 0, 0.06, 3.6));
    const linien = ([[90, 0], [0, 0], [0, 90]] as const).map(([g, k]) => { stelle(g, k); return umriss([kipp], [kipp], L); });
    welt.add(...linien);
    return {
      ...ferneLampe,
      stelle: (w) => stelle(w.dreh!, w.kipp!),
      griff: () => new Vector3(0, L.y, 3.6),
      rahmen: [...ecken(), new Vector3(-1, 0, 5.6), new Vector3(1, 0, 5.6)],
      strahlen: () => [],
      leben: ({ passung, stufe, auf, t }) => { linien.forEach((l, i) => { l.visible = i === stufe; faerbe(l, passung.klotz!, auf, t); }); return false; },
    };
  },
  katze: (welt) => { const s = stoffe(), { gruppe, schwanz } = geruempel(s); return tellerLevel(welt, s, gruppe, katzengesicht(), ({ auf, t }) => { if (auf <= 0) return false; schwanz.rotation.z = 0.1 * auf * Math.sin(t * 2.6); return true; }); },
  ente: (welt) => { const s = stoffe(); return tellerLevel(welt, s, entenGeruempel(s), entengesicht(), () => false); },

  tag: (welt) => baueHimmel(welt, "tag"),
  mond: (welt) => baueHimmel(welt, "mond"),
  finsternis: (welt) => baueHimmel(welt, "finsternis"),
};
export const baueLevel = (level: SchattenLevel) => (welt: Group): Aufbau => BAUER[level.id](welt, level);

/** Fledermaus vor der Leinwand, Haus und eine oder zwei Lampen auf Schienen */
function flederLevel(welt: Group, level: SchattenLevel, tiefen: number[]): Aufbau {
  const s = stoffe();
  const lampen = level.griffe.map((g, i) => { const a = g.achsen[0]!, z = tiefen[i]!; welt.add(ohneSchatten(schiene(s, new Vector3(a.min - 0.5, 0.05, z + 0.85), new Vector3(a.max + 0.5, 0.05, z + 0.85)))); return { id: g.id, z, a, stelle: lampeStellen(s, welt, lampeHaus(a.start, z)) }; });
  const tier = fledermaus(), schlaf = schlafzeichen();
  tier.gruppe.position.set(FLEDERMAUS.x, FLEDERMAUS.y, FLEDERMAUS.z);
  schlaf.gruppe.position.copy(tier.gruppe.position);
  welt.add(theater().gruppe, holzhaus(s), tier.gruppe, schlaf.gruppe);
  const hinten = lampen[lampen.length - 1]!, ort = (id: string, w: Werte) => lampeHaus(w[id]!, lampen.find((l) => l.id === id)!.z);
  let wach = 1;
  return {
    lampen: (w) => lampen.map((l) => ({ pos: ort(l.id, w), staerke: lampen.length > 1 ? 0.6 : 1 })), winkel: 50,
    stelle: (w) => lampen.forEach((l) => l.stelle(ort(l.id, w))),
    griff: (id, w) => lampenPunkt(ort(id, w)),
    rahmen: [...ecken(), new Vector3(hinten.a.min - 0.5, 0.2, hinten.z + 0.9), new Vector3(hinten.a.max + 0.3, 0.2, hinten.z + 0.9)],
    strahlen: (w) => lampen.flatMap((l) => strahlenZu(ort(l.id, w), raender(kanten(HAUS), ort(l.id, w)).map((x) => ({ x, y: 1 })))),
    leben: ({ passung, auf, t }) => {
      // im Halbdunkel werden die Augen schon kleiner, ganz zu erst, wenn sie ganz im Schatten hängt
      const dunkel = Object.values(passung).reduce((a, b) => a + b, 0) / lampen.length;
      wach += ((dunkel >= 0.999 ? 0 : 1 - 0.55 * dunkel) - wach) * 0.12;
      tier.stelle(wach, t); schlaf.stelle(auf, t);
      return false;
    },
  };
}

/** Gegenstand dicht an der Lampe: Oberfläche dunkler, damit er nicht überstrahlt. Die Helligkeit der Leinwand ändert sich nicht. */
function blende(ding: Object3D) {
  const neu = new Map<MeshStandardMaterial, { mat: MeshStandardMaterial; farbe: Color }>();
  ding.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
    let n = neu.get(o.material);
    if (!n) { const mat = o.material.clone(); n = { mat, farbe: mat.color.clone() }; neu.set(o.material, n); }
    o.material = n.mat;
  });
  return (mitte: P3, lampen: Lampe[]) => {
    // vorderste Stelle etwa 0.6 vor der Mitte; bunte Lampen wirken jede für sich
    const e = lampen.map((l) => (l.staerke ?? 1) / Math.max(0.5, Math.hypot(l.pos.x - mitte.x, l.pos.y - mitte.y, l.pos.z - mitte.z) - 0.6) ** 1.75);
    const hell = lampen.some((l) => l.farbe !== undefined) ? Math.max(...e) : e.reduce((a, b) => a + b, 0);
    const f = Math.min(1, 0.05 / hell);
    neu.forEach((n) => n.mat.color.copy(n.farbe).multiplyScalar(f));
  };
}

/** Farben der Fachwörter, dieselben wie im Text (schattenlabor.css) */
const ZONEN = { raum: 0x2dd4bf, bild: 0xf472b6, kern: 0xa78bfa, halb: 0xfbbf24 };
type Ecke = readonly [x: number, z: number];
/** gefärbte Zone über einem Vieleck auf dem Boden; mit `hoehe` ein durchsichtiger Körper, sonst eine Fläche */
function zone(ecken: Ecke[], farbe: number, hoehe?: (z: number) => number) {
  const p: number[] = [], drei = ShapeUtils.triangulateShape(ecken.map(([x, z]) => new Vector2(x, z)), []);
  const punkt = ([x, z]: Ecke, oben: boolean) => p.push(x, oben ? hoehe!(z) : 0.025, z);
  drei.forEach((d) => d.forEach((i) => punkt(ecken[i!]!, false)));
  if (hoehe) {
    drei.forEach((d) => d.forEach((i) => punkt(ecken[i!]!, true)));
    ecken.forEach((a, i) => { const b = ecken[(i + 1) % ecken.length]!; punkt(a, false); punkt(b, false); punkt(b, true); punkt(a, false); punkt(b, true); punkt(a, true); });
  }
  const mat = new MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, toneMapped: false });
  const mesh = new Mesh(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(p, 3)), mat);
  return { mesh, zeige: (staerke: number) => { mat.opacity = staerke; mesh.visible = staerke > 0; } };
}
/** nach dem Erfolg: Schattenraum und Schattenbild einer Lampe oder Kern- und Halbschatten von zweien */
function schattenZonen(welt: Group, lampen: P3[]) {
  const { x0, x1, y1, z0, z1 } = MAUER, rand = lampen.map((l) => raender(kanten(MAUER), l));
  if (lampen.length === 1) {
    const l = lampen[0]!, [links, rechts] = rand[0]!, hoehe = (z: number) => l.y + ((y1 - l.y) * (l.z - z)) / (l.z - z1);
    // die Ecke der Mauer, an der der Randstrahl vorbeiläuft, liegt auf der abgewandten Seite vorn
    const raum = zone([...(l.x > x0 ? [[x0, z1] as const] : []), [x0, z0], [x1, z0], ...(l.x < x1 ? [[x1, z1] as const] : []), [rechts, 0.03], [links, 0.03]], ZONEN.raum, hoehe);
    const bild = new MeshBasicMaterial({ color: ZONEN.bild, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), flaeche = new Mesh(new PlaneGeometry(rechts - links, hoehe(0)), bild);
    flaeche.position.set((links + rechts) / 2, hoehe(0) / 2, 0.02);
    raum.mesh.renderOrder = 1; flaeche.renderOrder = 2; // das Bild liegt am Ende des Raums und behält seine eigene Farbe
    welt.add(flaeche, raum.mesh);
    return (auf: number) => { raum.zeige(0.26 * auf); bild.opacity = 0.9 * auf; flaeche.visible = auf > 0; };
  }
  // linke Lampe zuerst: Ihr Schatten reicht nach rechts, der der anderen nach links
  const [a, b] = rand as [[number, number], [number, number]];
  const kern = zone([[x0, z0], [x1, z0], [b[1], 0.03], [a[0], 0.03]], ZONEN.kern);
  const halb = [zone([[x1, z0], [x1, z1], [a[1], 0.03], [b[1], 0.03]], ZONEN.halb), zone([[x0, z0], [x0, z1], [b[0], 0.03], [a[0], 0.03]], ZONEN.halb)];
  welt.add(kern.mesh, ...halb.map((h) => h.mesh));
  return (auf: number) => { kern.zeige(0.6 * auf); halb.forEach((h) => h.zeige(0.5 * auf)); };
}

/** Punkte auf der Leinwand über jedem Farbfeld: gefüllt = dieses Licht kommt an, leer und durchgestrichen = die Mauer hält es auf */
function lichtTafel(lampen: P3[], farben: number[]) {
  const c = document.createElement("canvas"), k = 160, hoch = 0.62;
  c.width = SCHIRM.breite * k; c.height = hoch * k;
  const g = c.getContext("2d")!, tex = new CanvasTexture(c);
  tex.anisotropy = 4;
  const mesh = new Mesh(new PlaneGeometry(SCHIRM.breite, hoch), new MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  const rand = lampen.map((l) => raender(kanten(MAUER), l));
  const y = Math.max(...lampen.map((l) => l.y + ((MAUER.y1 - l.y) * l.z) / (l.z - MAUER.z1)));
  mesh.position.set(0, y + hoch / 2 + 0.06, 0.02);
  const male = (an: readonly boolean[]) => {
    g.clearRect(0, 0, c.width, c.height);
    const da = lampen.map((_, i) => i).filter((i) => an[i]);
    const grenzen = da.flatMap((i) => rand[i]!).sort((a, b) => a - b);
    grenzen.slice(1).forEach((rechts, j) => {
      const links = grenzen[j]!, mitte = (links + rechts) / 2;
      const kommt = (i: number) => mitte < rand[i]![0] || mitte > rand[i]![1];
      if (rechts - links < 0.5 || da.every(kommt)) return;
      const r = 0.15 * k, schritt = 0.38 * k, x0 = (mitte + SCHIRM.breite / 2) * k - ((da.length - 1) * schritt) / 2, ym = c.height / 2;
      g.fillStyle = "#17121f";
      g.beginPath(); g.roundRect(x0 - 0.25 * k, ym - 0.25 * k, (da.length - 1) * schritt + 0.5 * k, 0.5 * k, 0.25 * k); g.fill();
      da.forEach((i, n) => {
        const x = x0 + n * schritt, farbe = `#${new Color(farben[i]!).getHexString()}`;
        g.beginPath(); g.arc(x, ym, r, 0, 7);
        g.fillStyle = g.strokeStyle = farbe; g.lineWidth = 0.035 * k;
        if (kommt(i)) { g.fill(); return; }
        g.stroke(); g.beginPath(); g.moveTo(x - r, ym + r); g.lineTo(x + r, ym - r); g.strokeStyle = "#fff"; g.stroke();
      });
    });
    tex.needsUpdate = true;
  };
  male(lampen.map(() => true));
  return { mesh, male };
}

/** Figuren auf dem Boden hinter der Mauer, Blick von oben */
function bodenLevel(welt: Group, lampen: P3[], figuren: { id: string; f: Figur }[], farben?: number[]): Aufbau {
  const s = stoffe();
  welt.add(theater().gruppe, mauer());
  const birnen = lampen.map((l, i) => lampeStellen(s, welt, l, farben?.[i], gluehlampe)), tafel = farben && lichtTafel(lampen, farben);
  if (tafel) welt.add(tafel.mesh);
  let an: readonly boolean[] = lampen.map(() => true);
  // etwas größer und leicht nach hinten geneigt, damit man von oben die Gesichter sieht
  const zonen = farben ? () => {} : schattenZonen(welt, lampen);
  figuren.forEach(({ f }) => { f.gruppe.scale.setScalar(FIGUR.groesse); f.gruppe.rotation.x = -FIGUR.neigung; welt.add(f.gruppe); });
  const ort = (id: string, w: Werte) => ({ x: w[`${id}X`]!, z: w[`${id}Z`]! });
  return {
    lampen: () => lampen.map((pos, i) => ({ pos, farbe: farben?.[i], staerke: farben ? [0.8, 0.42, 1.3][i] : lampen.length > 1 ? 0.6 : 1 })), winkel: 90, rundum: true, richtung: OBEN,
    ...(farben ? { raum: () => 0.35 } : {}),
    stelle: (w) => figuren.forEach(({ id, f }) => { const o = ort(id, w); f.gruppe.position.set(o.x, 0, o.z); }),
    griff: (id, w) => { const o = ort(id, w); return new Vector3(o.x, 0.4, o.z); },
    ziehe: (id, x, z, w) => { const p = platzSuchen(x, z, MAUER, figuren.filter((o) => o.id !== id).map((o) => ort(o.id, w))); return { [`${id}X`]: p.x, [`${id}Z`]: p.z }; },
    rahmen: [...eckenOben(), new Vector3(Math.min(...lampen.map((l) => l.x)) - 0.4, 0.5, lampen[0]!.z + 1.6), new Vector3(Math.max(...lampen.map((l) => l.x)) + 0.4, 0.5, lampen[0]!.z + 1.6)],
    schalte: (neu) => { an = neu; lampen.forEach((l, i) => birnen[i]!(l, an[i])); tafel?.male(an); },
    strahlen: () => (lampen.length === 1 ? [] : lampen.flatMap((l, i) => (an[i] ? strahlenZu(l, raender(kanten(MAUER), l).map((x) => ({ x, y: 1 }))).map((r) => ({ ...r, farbe: farben?.[i] })) : []))),
    leben: ({ passung, auf, t }) => { zonen(auf); if (tafel) { tafel.mesh.material.opacity = auf; tafel.mesh.visible = auf > 0; } figuren.forEach(({ id, f }) => f.stelle(passung[id]!, t)); return true; },
  };
}

/** Lampe weit hinter der Kamera, nicht zu sehen */
const ferneLampe = { lampen: () => [{ pos: LAMPE_FERN, staerke: (LAMPE_FERN.z / 9) ** 1.75 }], winkel: (Math.atan(7.5 / LAMPE_FERN.z) * 180) / Math.PI, nah: LAMPE_FERN.z - 12 };

function tellerLevel(welt: Group, s: Stoffe, teller: Group, gesicht: Gesicht | null, leben: Aufbau["leben"], dazu: Object3D[] = [], L: P3 = LAMPE_MITTE): Aufbau {
  const fern = L === LAMPE_FERN;
  welt.add(theater().gruppe, teller, ...dazu);
  if (!fern) lampeStellen(s, welt, L);
  if (gesicht) welt.add(gesicht.gruppe);
  return {
    ...(fern ? ferneLampe : { lampen: () => [{ pos: L }], winkel: 40 }),
    stelle: (w) => { teller.rotation.y = (w.teller! * Math.PI) / 180; },
    griff: () => new Vector3(0, 0.3, TELLER_Z + 1.9),
    rahmen: [...ecken(), fern ? new Vector3(0, 0, TELLER_Z + 2.2) : new Vector3(-0.3, L.y - 1, L.z + 1.6)],
    strahlen: () => [],
    leben: (a) => { gesicht?.stelle(a.auf, a.t); return leben(a); },
  };
}

// ---- Freies Labor
export interface LaborWahl { ding: Ding; lampen: Lampenzahl; bunt: boolean; strahlen: boolean }
const LABOR_Y = 1.6;
/** Ecken des Kastens um den Gegenstand in der Kippebene: Höhe über der Mitte, Tiefe */
const kanteBox = (b: Box3, mitte: number): [number, number][] => [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].map((z): [number, number] => [y - mitte, z]));
/** Winkel des Drehknopfs auf dem Ring bei ungedrehtem Gegenstand */
export const RING_START = 15;
export const LABOR_BUNT = [0xff1c14, 0x2346ff, 0x1fe038];
export const baueLabor = (wahl: LaborWahl) => (welt: Group): Aufbau => {
  const s = stoffe(), ding = new Group(), viele = wahl.lampen === 32, bunt = wahl.bunt && !viele, nr = viele ? [] : [...Array(wahl.lampen).keys()];
  welt.add(theater().gruppe, ding);
  const koerper: Object3D = { koerper: () => { const k = dreiformen(0.8); k.position.y = 1.8; return k; }, haus: () => { const h = holzhaus(s); h.position.z = 0; return h; }, maus: () => { const m = maus(); m.scale.setScalar(1.7); return m; },
    kugel: () => { const g = new Group(), k = kugel(s); k.scale.setScalar(1.5); k.position.y = 1.5; g.add(k, teil(new CylinderGeometry(0.03, 0.03, 1, 12), s.stahl, 0, 0.5, 0), teil(new CylinderGeometry(0.4, 0.44, 0.1, 36), s.messing, 0, 0.05, 0)); return g; },
    ballon: () => { const g = new Group(), b = heissluftballon(s, 0.62); b.position.y = 2.1; g.add(b, teil(new CylinderGeometry(0.02, 0.02, 1, 10), s.stahl, 0, 0.5, 0), teil(new CylinderGeometry(0.4, 0.44, 0.1, 36), s.messing, 0, 0.05, 0)); return g; },
    dose: () => { const g = dose(s); g.position.z = 0; return g; }, katze: () => { const g = geruempel(s).gruppe; g.position.z = 0; return g; }, ente: () => { const g = entenGeruempel(s); g.position.z = 0; return g; } }[wahl.ding]();
  // um die eigene Mitte kippen; der Klotz dreht sich auf einem Ständer, damit sein Schatten ganz auf die Leinwand passt, alles andere setzt auf dem Boden auf
  const staender = wahl.ding === "koerper";
  if (staender) ding.add(teil(new CylinderGeometry(0.035, 0.035, 1.8, 12), s.stahl, 0, 0.9, 0), teil(new CylinderGeometry(0.5, 0.55, 0.1, 40), s.messing, 0, 0.05, 0));
  const kippe = new Group(), kasten = new Box3().setFromObject(koerper), mitte = (kasten.min.y + kasten.max.y) / 2, ecke = kanteBox(kasten, mitte), kippbar = KIPPBAR.includes(wahl.ding);
  const lose = new Group(); lose.position.y = -mitte; lose.add(koerper); kippe.position.y = mitte; kippe.add(lose); ding.add(kippe);
  const stelleBlende = blende(koerper);
  // Punkte des Gegenstands für die Randstrahlen; Teller und Fuß liegen unter der Lampe und zählen nicht
  const punkte: Vector3[] = [];
  welt.updateWorldMatrix(true, true);
  koerper.traverse((o) => { if (!(o instanceof Mesh)) return; const p = o.geometry.attributes.position!; for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 160))) { const q = new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (kippbar || q.y > 0.35) punkte.push(koerper.worldToLocal(q)); } });
  // Griffe: Ring am Boden zum Drehen, Kugel darüber zum Kippen
  const gelb = new MeshBasicMaterial({ color: 0xffd166, toneMapped: false }), griffe = new Group(), ringR = 1.45;
  const drehknopf = new Mesh(new SphereGeometry(0.17, 24, 18), gelb), kippknopf = new Mesh(new SphereGeometry(0.17, 24, 18), gelb);
  griffe.add(new Mesh(new TorusGeometry(ringR, 0.022, 8, 96).rotateX(Math.PI / 2).translate(0, 0.04, 0), gelb), drehknopf);
  if (kippbar) griffe.add(kippknopf);
  welt.add(griffe);
  const knopf = (w: Werte) => { const a = ((RING_START - (w.dreh ?? 0)) * Math.PI) / 180; return new Vector3(w.dingX! + ringR * Math.cos(a), 0.12, w.dingZ! + ringR * Math.sin(a)); };
  const kippPunkt = (w: Werte) => new Vector3(w.dingX!, kasten.max.y + 0.6 + 0.5 * Math.cos(((w.kipp ?? 0) * Math.PI) / 90), w.dingZ!);
  const lampen = nr.map((i) => lampeStellen(s, welt, { x: 0, y: LABOR_Y, z: 9 }, bunt ? LABOR_BUNT[i] : undefined, taschenlampe, true));
  const lage = (i: number, w: Werte): P3 => ({ x: w[`l${i}X`]!, y: LABOR_Y, z: w[`l${i}Z`]! });
  const kette = viele ? lichterkette(s) : null;
  if (kette) welt.add(kette.gruppe);
  const mitteKette = (w: Werte) => ({ x: w.l0X!, z: w.l0Z! });
  /** gleich helle Leinwand aus jeder Entfernung, dicht am Gegenstand etwas schwächer */
  const helligkeit = (l: { x: number; z: number }, w: Werte) => Math.min(1, Math.max(0.6, Math.sqrt(Math.hypot(l.x - w.dingX!, l.z - w.dingZ!) / 4.5))) * Math.max(0.08, (Math.hypot(l.x, l.z) / 8.6) ** 1.75);
  const licht = (w: Werte): Lampe[] => viele ? ketteLicht(w.regler!, mitteKette(w), helligkeit(mitteKette(w), w)) : nr.map((i) => {
    const l = lage(i, w);
    return { pos: l, farbe: bunt ? LABOR_BUNT[i] : undefined, staerke: (bunt ? [0.8, 1.3, 0.42][i]! : [1, 0.6, 0.42][nr.length - 1]!) * helligkeit(l, w) };
  });
  return {
    lampen: licht, winkel: 52, viele,
    stelle: (w) => { ding.position.set(w.dingX!, 0, w.dingZ!); ding.rotation.y = ((w.dreh ?? 0) * Math.PI) / 180;
      const k = ((kippbar ? w.kipp ?? 0 : 0) * Math.PI) / 180;
      kippe.rotation.x = k;
      kippe.position.y = k && !staender ? -Math.min(...ecke.map(([y, z]) => y * Math.cos(k) - z * Math.sin(k))) : mitte;
      griffe.position.set(w.dingX!, 0, w.dingZ!); drehknopf.position.copy(knopf(w)).sub(griffe.position); kippknopf.position.copy(kippPunkt(w)).sub(griffe.position);
      stelleBlende({ x: w.dingX!, y: mitte, z: w.dingZ! }, licht(w));
      lampen.forEach((f, i) => f(lage(i, w)));
      kette?.stelle(mitteKette(w), w.regler!);
    },
    griff: (id, w) => (id === "dreh" ? knopf(w) : id === "kipp" ? kippPunkt(w) : id === "ding" ? new Vector3(w.dingX!, staender ? 1.5 : 0.8, w.dingZ!) : kette ? (id === "regler" ? kette.reglerOrt(w.regler!).add(new Vector3(w.l0X!, 0, w.l0Z!)) : new Vector3(w.l0X!, 0.15, w.l0Z!)) : zielPunkt(lage(Number(id[1]), w))),
    bisBildrand: true,
    ziehe: (id, x, z, w) => {
      // überallhin, nur nicht ineinander
      const weg = (p: { x: number; z: number }, a: { x: number; z: number }) => { const d = Math.hypot(p.x - a.x, p.z - a.z), f = 1.5 / Math.max(d, 0.01); return d >= 1.5 ? p : { x: a.x + (p.x - a.x) * f, z: a.z + (d < 0.01 ? 1.5 : (p.z - a.z) * f) }; };
      if (kette) {
        // die Kette ist breit: Der Gegenstand steht davor oder dahinter
        const k = id === "ding" ? mitteKette(w) : { x, z }, o = id === "ding" ? { x, z } : { x: w.dingX!, z: w.dingZ! };
        const quer = Math.max(0, Math.abs(k.x - o.x) - KETTE.breite / 2), noetig = Math.sqrt(Math.max(0, 1.5 ** 2 - quer ** 2));
        const neu = Math.abs(k.z - o.z) >= noetig ? z : id === "ding" ? k.z + (o.z > k.z ? noetig : -noetig) : o.z + (k.z < o.z ? -noetig : noetig);
        return { [`${id}X`]: x, [`${id}Z`]: neu };
      }
      if (id !== "ding") { const l = weg(vomZielPunkt(x, z), { x: w.dingX!, z: w.dingZ! }); return { [`${id}X`]: l.x, [`${id}Z`]: l.z }; }
      const o = nr.reduce((p, i) => weg(p, lage(i, w)), { x, z });
      return { dingX: o.x, dingZ: o.z };
    },
    rahmen: [...ecken(), new Vector3(-4, 0.3, 9.6), new Vector3(4, 0.3, 9.6)],
    strahlenImmer: true,
    strahlen: (w) => {
      if (!wahl.strahlen) return [];
      ding.updateMatrixWorld();
      const welt3 = punkte.map((p) => p.clone().applyMatrix4(koerper.matrixWorld));
      const quellen = viele ? licht(w).map((l) => l.pos).filter((_, i, a) => i === 0 || i === a.length - 1) : nr.map((i) => lage(i, w));
      return quellen.flatMap((l) => { const t = welt3.filter((p) => p.z > 0 && p.z < l.z - 0.2).map((p) => schattenPunkt(p, l)); if (t.length < welt3.length) return []; /* Gegenstand nicht ganz zwischen Lampe und Leinwand */ const links = t.reduce((a, b) => (b.x < a.x ? b : a)), rechts = t.reduce((a, b) => (b.x > a.x ? b : a)); return strahlenZu(l, [links, rechts]); });
    },
    leben: () => false,
  };
};
