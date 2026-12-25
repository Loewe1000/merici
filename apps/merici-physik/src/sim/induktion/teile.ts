// Geräteteile der Induktionsszene: Messverstärker mit Zeigerinstrument, Netzgerät mit Taster, Schlitten der Leiterschleife,
// Magnetjoch mit Polschuhen, Kurbelantrieb und Anschlussklotz der Drehspule, Spulenlager, Aluring. Maße in m, Szenenkoordinaten.
import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, Path, PlaneGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3, type Material, type MeshStandardMaterial } from "three";
import { buchse, drehkoerper, stecker, type Bausatz } from "../ui/bausatz";
import { anzeigeRahmen, drehknopf, gehaeuse, raendel, schraubenGeometrie } from "../ui/laborteile";
import { kasten, leitung, ring, sammler, walze, type Kleinteil, type Sammler } from "../ui/optikteile";
import { isolierfarbe, materialSatz, type IsolierFarbe } from "../ui/material";

const Q = Math.PI / 2;
const teilen = (bs: Bausatz, name: string, bau: (s: Sammler) => void): Group => {
  const merker: Kleinteil[] = [], s = sammler(bs, `ind:${name}`, merker);
  bau(s);
  return s.fertig(new Group());
};
/** Schraubenkopf, Achse nach oben (y) oder nach vorn (z) */
const schraube = (bs: Bausatz, r: number, oben: boolean): BufferGeometry => {
  const g = schraubenGeometrie(bs, r).clone();
  return oben ? g.rotateX(-Q) : g;
};

/** Skalenblatt des Zeigerinstruments: Bogen mit Teilstrichen, Nullpunkt in der Mitte, Ausschlag ±0,9 rad wie der Zeiger */
function skalenMaterial(bs: Bausatz): MeshBasicMaterial {
  return bs.material("ind:skalenblatt", () => {
    const c = document.createElement("canvas");
    c.width = 384; c.height = 208;
    const g = c.getContext("2d")!, mass = 8000, cx = 192, cy = 208 * (0.024 / 0.026); // Bogenmitte = Zeigerachse
    g.fillStyle = "#f2efe4"; g.fillRect(0, 0, 384, 208);
    g.strokeStyle = "#0c1015"; g.fillStyle = "#0c1015";
    const R = 0.0205 * mass * 0.98;
    g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R, -Q - 0.9, -Q + 0.9); g.stroke();
    for (let i = -10; i <= 10; i++) {
      const w = -Q + (i / 10) * 0.9, l = i % 5 === 0 ? 30 : 18;
      g.lineWidth = i % 5 === 0 ? 9 : 6;
      g.beginPath(); g.moveTo(cx + R * Math.cos(w), cy + R * Math.sin(w)); g.lineTo(cx + (R - l) * Math.cos(w), cy + (R - l) * Math.sin(w)); g.stroke();
    }
    g.font = "700 48px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("0", cx, cy - R + 58);
    g.fillStyle = "#2b3038"; g.fillRect(cx - 24, cy - 5, 48, 208 - cy + 5);
    return new MeshBasicMaterial({ map: materialSatz(bs).canvasTextur(c, { farbe: true }), color: 0xe4e4e4 });
  });
}

/** `deko`: Schrauben und Knopf, im Schema ausgeblendet */
export interface Geraet { gruppe: Group; deko: Object3D[]; buchsen: Vector3[]; zeige(w: number): void; an(an: boolean): void }

/** Kleines Gerät der Sammlung, Boden bei (x, y, z), 7 × 4,6 × 4 cm, zwei Buchsen oben (rot links, schwarz rechts) */
export function kleinGeraet(bs: Bausatz, art: "messen" | "quelle", x: number, y: number, z: number, lampe: MeshStandardMaterial | null): Geraet {
  const ms = materialSatz(bs), gruppe = new Group(), B = 0.07, H = 0.046, T = 0.04;
  const { gruppe: haus, vorn } = gehaeuse(bs, { breite: B, hoehe: H, tiefe: T, farbe: 0x56687c, front: 0xc4cad2, schlitze: false });
  haus.position.set(x, y, z);
  gruppe.add(haus);
  const zeiger = new Group();
  const deko: Object3D[] = [haus.children[2]!]; // Schrauben der Frontplatte
  if (art === "messen") {
    const rahmen = anzeigeRahmen(bs, 0.048, 0.026, 0.0012);
    rahmen.position.set(x, y + H / 2 + 0.004, z + vorn - 0.0002);
    const blatt = new Mesh(bs.geometrie("ind:blatt", () => new PlaneGeometry(0.048, 0.026)), skalenMaterial(bs));
    blatt.position.set(x, y + H / 2 + 0.004, z + vorn + 0.0004);
    const nadel = new Mesh(bs.geometrie("ind:nadel", () => new CylinderGeometry(0.0007, 0.0014, 0.0195, 8).translate(0, 0.00975, 0)),
      bs.material("ind:nadel", () => new MeshBasicMaterial({ color: 0xd23b2f })));
    zeiger.add(nadel, new Mesh(bs.geometrie("ind:nabe", () => new CylinderGeometry(0.0022, 0.0022, 0.0014, 16).rotateX(Q)), ms.kunststoffSchwarz));
    zeiger.position.set(x, y + H / 2 - 0.007, z + vorn + 0.0012);
    gruppe.add(rahmen, blatt, zeiger);
    const knopf = drehknopf(bs, 0.0033);
    knopf.position.set(x + 0.023, y + 0.0085, z + vorn);
    gruppe.add(knopf);
    deko.push(knopf);
  } else {
    const l = new Mesh(bs.geometrie("ind:lampe", () => new SphereGeometry(0.0048, 16, 10)), lampe!);
    l.position.set(x + 0.018, y + H / 2, z + vorn);
    const fassungen = new Mesh(bs.geometrie("ind:fassungen", () => new TorusGeometry(0.0056, 0.0012, 8, 24)), ms.chrom);
    fassungen.position.copy(l.position);
    const kragen = new Mesh(bs.geometrie("ind:taster-kragen", () => new CylinderGeometry(0.0105, 0.011, 0.003, 24).rotateX(Q)), ms.chrom);
    kragen.position.set(x - 0.014, y + H / 2, z + vorn + 0.001);
    const taster = new Mesh(bs.geometrie("ind:taster", () => drehkoerper([[0.008, 0], [0.008, 0.005], [0.0066, 0.0065], [0, 0.0072]], bs.seg(24, 16)).rotateX(Q)),
      bs.material("ind:taster", () => ms.isolierung(0xd23b2f)));
    taster.position.set(x - 0.014, y + H / 2, z + vorn + 0.002);
    gruppe.add(l, fassungen, kragen, taster);
  }
  const buchsen = ([[-0.018, "rot"], [0.018, "schwarz"]] as const).map(([dx, f]) => {
    const bu = buchse(bs, f);
    bu.rotation.x = -Q; bu.position.set(x + dx, y + H, z);
    gruppe.add(bu);
    return new Vector3(x + dx, y + H + 0.0066, z);
  });
  return {
    gruppe, deko, buchsen,
    zeige(w: number) { zeiger.rotation.z = -Math.min(1, Math.max(-1, w)) * 0.9; },
    an(an: boolean) { if (lampe) lampe.emissiveIntensity = an ? 1 : 0; },
  };
}

// ---------------------------------------------------------------- Versuch 0 ----------------------------------------------------------------

/** Joch des Magneten (Rückwand und Bodenplatte aus lackiertem Stahl). Außenmaße wie die Pole: x von 0 bis `laenge` */
export function joch0(bs: Bausatz, laenge: number, lackStahl: Material): { gruppe: Group; schrauben: Group } {
  const ms = materialSatz(bs), m = laenge / 2;
  const gruppe = teilen(bs, "joch0", (s) => {
    s.teil(lackStahl, kasten(laenge, 0.19, 0.012, 0.0025), [m, -0.005, -0.056]);
    s.teil(lackStahl, kasten(laenge, 0.01, 0.1, 0.0022), [m, -0.095, 0]);
  });
  const koepfe = teilen(bs, "joch0-schrauben", (s) => {
    for (const x of [0.014, laenge - 0.014]) {
      for (const y of [0.075, -0.075]) s.teil(ms.chrom, schraube(bs, 0.0042, false), [x, y, -0.05]);
      s.teil(ms.chrom, schraube(bs, 0.0038, true), [x, 0.09, -0.056]);
    }
  });
  return { gruppe, schrauben: koepfe };
}

export interface Schlitten {
  gruppe: Group;
  /** `ende`: linkes Ende des Haltestabs (dort sitzen die Zuleitungen), `schleife`: linke Kante der Schleife */
  setze(ende: number, schleife: number): number;
}
/** Führungsschiene mit Schlitten, Säule, Klemmkopf und ausziehbarem Haltestab. Der Schlitten hält vor dem Magneten an, dann fährt nur der Stab aus */
export function schlitten(bs: Bausatz, boden: number): Schlitten {
  const ms = materialSatz(bs), gruppe = new Group();
  const x0 = -0.238, x1 = 0, mitte = (x0 + x1) / 2, l = x1 - x0;
  gruppe.add(teilen(bs, "schiene", (s) => {
    s.teil(ms.alu, kasten(l, 0.008, 0.026), [mitte, boden + 0.004, 0]);
    for (const z of [-0.007, 0.007]) s.teil(ms.chrom, walze(0.0022, l - 0.01, 10), [mitte, boden + 0.0095, z], [0, 0, Q]);
    for (const x of [x0 + 0.004, x1 - 0.004]) s.teil(ms.kunststoffSchwarz, kasten(0.008, 0.016, 0.032), [x, boden + 0.008, 0]);
  }));
  const wagen = teilen(bs, "wagen", (s) => {
    s.teil(ms.kunststoffSchwarz, kasten(0.028, 0.012, 0.034, 0.003), [0, boden + 0.017, 0]);
    s.teil(ms.messing, raendel(0.0045, 0.005, 14).rotateX(Q), [0, boden + 0.017, 0.017]);
    s.teil(ms.chrom, walze(0.0038, -boden - 0.03, 14), [0, (boden - 0.002) / 2 + 0.008, 0]);
    s.teil(ms.kunststoffSchwarz, kasten(0.014, 0.016, 0.016, 0.0025), [0, 0, 0]);
    s.teil(ms.messing, raendel(0.0042, 0.0045, 14), [0, 0.008, 0]);
    // Kabeltüllen: hier enden die beiden Adern
    (["rot", "schwarz"] as const).forEach((f, i) => s.teil(ms.isolierung(isolierfarbe(f)), walze(0.0025, 0.006, 12), [-0.009, i ? -0.003 : 0.003, i ? -0.003 : 0.003], [0, 0, Q]));
  });
  const rohr = new Mesh(bs.geometrie("ind:halterohr", () => new CylinderGeometry(0.0032, 0.0032, 1, 12).rotateZ(Q)), ms.kunststoffGrau);
  gruppe.add(wagen, rohr);
  return {
    gruppe,
    setze(ende, schleife) {
      const x = Math.min(ende, -0.018);
      wagen.position.x = x + 0.004;
      rohr.scale.x = schleife - x;
      rohr.position.x = (x + schleife) / 2;
      return x;
    },
  };
}

/** Lose Ader vom Gerät zum bewegten Halter: durchhängende Kette aus Zylinderstücken, wird je Bild nur neu gesetzt */
export function ader(bs: Bausatz, farbe: IsolierFarbe, boden: number): { netz: InstancedMesh; setze(von: Vector3, nach: Vector3): void } {
  const n = 18;
  const netz = new InstancedMesh(bs.geometrie("ind:aderstueck", () => new CylinderGeometry(0.0016, 0.0016, 1, 8)), materialSatz(bs).isolierung(isolierfarbe(farbe)), n);
  netz.frustumCulled = false;
  const a = new Vector3(), b = new Vector3(), d = new Vector3(), m = new Matrix4(), q = new Quaternion(), mass = new Vector3(1, 1, 1), up = new Vector3(0, 1, 0);
  const c1 = new Vector3(), c2 = new Vector3();
  const punkt = (von: Vector3, nach: Vector3, t: number, ziel: Vector3) => {
    const u = 1 - t;
    ziel.set(0, 0, 0).addScaledVector(von, u * u * u).addScaledVector(c1, 3 * u * u * t).addScaledVector(c2, 3 * u * t * t).addScaledVector(nach, t * t * t);
    ziel.y = Math.max(ziel.y, boden + 0.0017);
  };
  return {
    netz,
    setze(von, nach) {
      // aus dem Stecker nach oben, am Halter von links hinein
      c1.copy(von); c1.y += 0.035;
      c2.copy(nach); c2.x -= 0.04; c2.y -= 0.012;
      for (let i = 0; i < n; i++) {
        punkt(von, nach, i / n, a); punkt(von, nach, (i + 1) / n, b);
        d.subVectors(b, a);
        const l = d.length();
        q.setFromUnitVectors(up, d.normalize());
        mass.set(1, l * 1.08, 1);
        netz.setMatrixAt(i, m.compose(a.add(b).multiplyScalar(0.5), q, mass));
      }
      netz.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Stecker, der senkrecht in einer Gerätebuchse steckt (Mündung bei `mund`) */
export function steckerOben(bs: Bausatz, farbe: IsolierFarbe, mund: Vector3): Group {
  const s = stecker(bs, farbe);
  s.scale.setScalar(0.75);
  s.rotation.x = Q;
  s.position.set(mund.x, mund.y + 0.017, mund.z);
  return s;
}

// ---------------------------------------------------------------- Versuch 1 ----------------------------------------------------------------

/** Bock unter der Feldspule: oben eine Mulde, in der der Flansch liegt, unten eine verschraubte Fußleiste (`schrauben` nur Realansicht) */
export function bock(bs: Bausatz, breite: number, boden: number, material: Material): { gruppe: Group; schrauben: Group } {
  const ms = materialSatz(bs);
  const koerper = new Mesh(bs.geometrie(`ind:bock:${breite}`, () => {
    const R = 0.0535, f = new Shape();
    const zr = 0.04, oben = -Math.sqrt(R * R - zr * zr) + 0.004, w = Math.asin(zr / R);
    f.moveTo(-zr - 0.004, boden);
    f.lineTo(zr + 0.004, boden);
    f.lineTo(zr + 0.004, oben);
    f.lineTo(zr, oben);
    for (let i = 0; i <= 16; i++) { const a = w - (2 * w * i) / 16; f.lineTo(R * Math.sin(a), -R * Math.cos(a)); }
    f.lineTo(-zr - 0.004, oben);
    f.lineTo(-zr - 0.004, boden);
    const k = 0.0015;
    return new ExtrudeGeometry(f, { depth: breite - 2 * k, bevelThickness: k, bevelSize: k, bevelOffset: -k, bevelSegments: 2 }).translate(0, 0, -breite / 2 + k).rotateY(Q);
  }), material);
  const gruppe = teilen(bs, `bockfuss:${breite}`, (s) => s.teil(material, kasten(breite + 0.008, 0.005, 0.112, 0.0015), [0, boden + 0.0025, 0]));
  gruppe.add(koerper);
  const schrauben = teilen(bs, `bockschrauben:${breite}`, (s) => { for (const z of [-0.05, 0.05]) s.teil(ms.chrom, schraube(bs, 0.0038, true), [0, boden + 0.005, z]); });
  gruppe.add(schrauben);
  return { gruppe, schrauben };
}

/** Stativfuß mit Säule und Klemmkopf, hält den Stab der Induktionsspule auf y = 0. Links am Kopf der Anschlussblock mit zwei Buchsen (rot vorn) */
export function halter1(bs: Bausatz, x: number, boden: number): Group {
  const ms = materialSatz(bs);
  const g = teilen(bs, "halter1", (s) => {
    s.teil(ms.guss, drehkoerper([[0, 0], [0.024, 0], [0.024, 0.005], [0.019, 0.01], [0.008, 0.012], [0.007, 0.017], [0, 0.017]], bs.seg(32, 20)), [0, boden, 0]);
    s.teil(ms.chrom, walze(0.0045, -boden - 0.012, 16), [0, boden / 2 + 0.006, 0]);
    s.teil(ms.kunststoffSchwarz, kasten(0.016, 0.018, 0.018, 0.003), [0, 0, 0]);
    s.teil(ms.messing, raendel(0.0048, 0.005, 14), [0, 0.009, 0]);
    s.teil(ms.kunststoffSchwarz, kasten(0.009, 0.02, 0.038, 0.002), [-0.012, 0.004, 0]);
  });
  (["rot", "schwarz"] as const).forEach((f, i) => {
    const bu = buchse(bs, f);
    bu.rotation.y = -Q; bu.position.set(-0.0164, 0.004, i ? -0.0095 : 0.0095);
    g.add(bu);
  });
  g.position.x = x;
  return g;
}

// ---------------------------------------------------------------- Versuch 2 ----------------------------------------------------------------

/** Joch, Sockel und Polschuhe des Generators. Die Magnetblöcke selbst baut die Szene (Innenflächen bei x = ±0,075) */
export function joch2(bs: Bausatz, plattenTop: number, lackStahl: Material): { gruppe: Group; schrauben: Group } {
  const ms = materialSatz(bs), jochH = 0.05 - plattenTop, jochY = (0.05 + plattenTop) / 2;
  const sockelH = -plattenTop - 0.05;
  const gruppe = teilen(bs, "joch2", (s) => {
    for (const x of [-1, 1]) {
      s.teil(lackStahl, kasten(0.05, sockelH, 0.1, 0.002), [x * 0.1, (-0.05 + plattenTop) / 2, 0]);
      s.teil(lackStahl, kasten(0.012, jochH, 0.1, 0.0025), [x * 0.131, jochY, 0]);
      s.teil(ms.alu, kasten(0.006, 0.1002, 0.1002, 0.0018), [x * 0.078, 0, 0]);
    }
    s.teil(lackStahl, kasten(0.274, jochH, 0.012, 0.0025), [0, jochY, -0.056]);
  });
  const koepfe = teilen(bs, "joch2-schrauben", (s) => {
    for (const x of [-1, 1]) {
      for (const z of [-0.03, 0.03]) s.teil(ms.chrom, schraube(bs, 0.0036, true), [x * 0.131, 0.05, z]);
      for (const dx of [-0.014, 0.014]) s.teil(ms.chrom, schraube(bs, 0.0036, false), [x * 0.1 + dx, plattenTop + 0.012, 0.05]);
      s.teil(ms.chrom, schraube(bs, 0.0036, true), [x * 0.055, 0.05, -0.056]);
    }
  });
  return { gruppe, schrauben: koepfe };
}

/** Kurbelrad auf eigenem Lagerbock mit Riemen zur Scheibe auf der Spulenachse (Übersetzung: Radius Rad zu Radius Scheibe) */
export function kurbel(bs: Bausatz, plattenTop: number): { gruppe: Group; rad: Group; uebersetzung: number; scheibe: Mesh } {
  const ms = materialSatz(bs), gruppe = new Group(), rad = new Group();
  const x = -0.085, z = 0.105, y = -0.036, R = 0.027, r = 0.0105;
  gruppe.add(teilen(bs, "kurbellager", (s) => {
    s.teil(ms.guss, drehkoerper([[0, 0], [0.018, 0], [0.018, 0.005], [0.009, 0.01], [0.0075, y - plattenTop - 0.004], [0, y - plattenTop - 0.004]], bs.seg(24, 16)), [x, plattenTop, z]);
  }));
  rad.add(teilen(bs, "kurbelrad", (s) => {
    s.teil(ms.alu, ring(R - 0.006, R, 0.0064, 36), [0, 0, 0]);
    s.teil(ms.kunststoffSchwarz, ring(R - 0.0008, R + 0.0009, 0.0028, 36), [0, 0, 0]);
    for (let i = 0; i < 3; i++) s.teil(ms.alu, kasten(2 * R - 0.008, 0.0035, 0.0045), [0, 0, 0], [0, (i * Math.PI) / 3, 0]);
    s.teil(ms.chrom, walze(0.0045, 0.012, 16), [0, 0.001, 0]);
    s.teil(ms.chrom, walze(0.0018, 0.012, 10), [R - 0.004, 0.008, 0]);
    s.teil(ms.kunststoffSchwarz, drehkoerper([[0, 0], [0.0036, 0], [0.0046, 0.006], [0.0042, 0.013], [0, 0.0145]], 16), [R - 0.004, 0.009, 0]);
  }));
  rad.position.set(x, y, z);
  const scheibe = new Mesh(bs.geometrie("ind:scheibe", () => drehkoerper([[0.0036, -0.005], [r + 0.0022, -0.005], [r + 0.0022, -0.003], [r, -0.0022], [r, 0.0022], [r + 0.0022, 0.003], [r + 0.0022, 0.005], [0.0036, 0.005]], 24)), ms.alu);
  scheibe.position.y = y;
  // Riemen: äußere Tangenten an beide Räder und die Bögen dazwischen
  const d = Math.hypot(x, z), w = Math.atan2(z, x), a = Math.acos((R - r) / d), punkte: Vector3[] = [];
  for (let i = 0; i <= 10; i++) { const t = w - a + (2 * a * i) / 10; punkte.push(new Vector3(x + (R + 0.001) * Math.cos(t), y, z + (R + 0.001) * Math.sin(t))); }
  for (let i = 0; i <= 8; i++) { const t = w + a + ((2 * Math.PI - 2 * a) * i) / 8; punkte.push(new Vector3((r + 0.001) * Math.cos(t), y, (r + 0.001) * Math.sin(t))); }
  for (const s of [1 / 3, 2 / 3]) punkte.splice(11 + (s > 0.5 ? 1 : 0), 0, punkte[10]!.clone().lerp(punkte[s > 0.5 ? 12 : 11]!, s));
  punkte.push(punkte[punkte.length - 1]!.clone().lerp(punkte[0]!, 0.5), punkte[0]!.clone());
  gruppe.add(rad, leitung(bs, "ind-riemen", punkte, ms.gummi, 0.0014));
  return { gruppe, rad, uebersetzung: r / R, scheibe };
}

/** Anschlussklotz rechts neben dem Magneten und die Leitungen von den Bürsten dorthin (rot oben an die vordere, schwarz an die hintere Buchse) */
export function anschluss2(bs: Bausatz, plattenTop: number): Group {
  const ms = materialSatz(bs), g = new Group();
  const y = plattenTop + 0.012;
  g.add(teilen(bs, "klotz", (s) => {
    s.teil(ms.kunststoffSchwarz, kasten(0.024, 0.026, 0.066, 0.003), [0.168, plattenTop + 0.013, -0.045]);
    for (const z of [-0.026, -0.064]) s.teil(ms.messing, walze(0.0038, 0.005, 12), [0.166, plattenTop + 0.0285, z]);
  }));
  const oben = plattenTop + 0.03;
  ([["rot", 0.0885, -0.026], ["schwarz", 0.0775, -0.064]] as const).forEach(([f, yb, z], i) => {
    const dz = i ? -0.004 : 0.004;
    g.add(leitung(bs, `ind-buerste-${f}`, [
      new Vector3(0.019, yb, 0), new Vector3(0.028, yb, -0.012), new Vector3(0.04, 0.066 + dz, -0.052), new Vector3(0.09, 0.056, -0.056 + dz),
      new Vector3(0.138, 0.055, -0.052 + dz), new Vector3(0.158, 0.02, z), new Vector3(0.166, oben, z),
    ], ms.isolierung(isolierfarbe(f)), 0.0012));
    const bu = buchse(bs, f);
    bu.rotation.y = Q; bu.position.set(0.18, y, z);
    g.add(bu);
  });
  return g;
}

// ---------------------------------------------------------------- Versuch 3 ----------------------------------------------------------------

/** Aluring mit gefasten Kanten, liegt in der xy-Ebene (wie ein Torus), `luecke` in rad für den aufgeschnittenen Ring */
export function aluRing(bs: Bausatz, luecke: number): BufferGeometry {
  return bs.geometrie(`ind:aluring:${luecke}`, () => {
    const ra = 0.0308, ri = 0.0195, k = 0.0012, h = 0.011, bis = Math.PI * 2 - luecke;
    const s = new Shape();
    if (luecke === 0) {
      s.absarc(0, 0, ra - k, 0, Math.PI * 2, false);
      s.holes.push(new Path().absarc(0, 0, ri + k, 0, Math.PI * 2, true));
    } else {
      s.absarc(0, 0, ra - k, 0, bis, false);
      s.absarc(0, 0, ri + k, bis, 0, true);
    }
    return new ExtrudeGeometry(s, { depth: h - 2 * k, bevelThickness: k, bevelSize: k, bevelSegments: 2, curveSegments: bs.seg(32, 20) }).translate(0, 0, -h / 2 + k);
  });
}

/** Fußflansch der Thomson-Spule mit vier Schrauben */
export function spulenFuss(bs: Bausatz, top: number): Group {
  const ms = materialSatz(bs);
  return teilen(bs, "spulenfuss", (s) => {
    s.teil(ms.guss, drehkoerper([[0, 0], [0.052, 0], [0.052, 0.003], [0.049, 0.0048], [0, 0.0048]], bs.seg(40, 28)), [0, top, 0]);
    for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + i * Q; s.teil(ms.chrom, schraube(bs, 0.0036, true), [0.045 * Math.cos(w), top + 0.0048, 0.045 * Math.sin(w)]); }
  });
}
