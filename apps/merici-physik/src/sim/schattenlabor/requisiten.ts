// Requisiten des Schattentheaters: Bühne (Leinwand, Vorhang, Dielen), Taschenlampe, Holzhaus, Kugeln, Gerümpel, Fledermaus und Gesichter.
// Alles aus Grundkörpern gebaut, Texturen gemalt, keine Bilddateien.
import {
  BufferGeometry, BoxGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, RepeatWrapping, Shape, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, type Material, Float32BufferAttribute,
} from "three";
import { HAUS, KETTE, KUGEL_R, MAUER, LAMPE_MITTE, TELLER_Z, kettenLampen, kettenZahl, vergroesserung, vorDemSchirm } from "./physik";

export const SCHIRM = { breite: 10, hoehe: 6 };

export const matt = (color: number, roughness = 0.8) => new MeshStandardMaterial({ color, roughness });
export const metall = (color: number, roughness = 0.22) => new MeshStandardMaterial({ color, metalness: 0.95, roughness });
export const stoffe = () => ({
  messing: metall(0xd9ac4a, 0.25), chrom: metall(0xd4d9e0, 0.12), stahl: metall(0x9aa3ad, 0.3), kupfer: metall(0xd57f4e, 0.24),
  rot: matt(0xb5302b, 0.55), holz: matt(0xd2a06a, 0.7), dunkel: matt(0x22252c, 0.6),
});
export type Stoffe = ReturnType<typeof stoffe>;

export function teil(geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Schatten wirft es keinen (Lampe, Gesichter, Leinwand) */
export function ohneSchatten<T extends Object3D>(o: T): T { o.traverse((x) => { x.castShadow = false; }); return o; }

/** fester Zufall: gleiche Maserung bei jedem Aufbau */
function zufall(start: number) { let s = start >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function gemalt(b: number, h: number, male: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = b; c.height = h;
  male(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function dielen(): CanvasTexture {
  const t = gemalt(1024, 1024, (g) => {
    const z = zufall(5);
    for (let i = 0; i < 8; i++) {
      const x = i * 128, hell = 0.82 + z() * 0.3;
      g.fillStyle = `rgb(${Math.round(146 * hell)},${Math.round(94 * hell)},${Math.round(56 * hell)})`;
      g.fillRect(x, 0, 128, 1024);
      for (let k = 0; k < 42; k++) {
        g.strokeStyle = `rgba(60,30,12,${0.05 + z() * 0.16})`;
        g.lineWidth = 0.6 + z() * 2;
        const a = x + z() * 128, b = a + (z() - 0.5) * 16;
        g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(b, 340, a - (b - a), 680, a, 1024);
        g.save(); g.beginPath(); g.rect(x, 0, 128, 1024); g.clip(); g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(b, 340, 2 * a - b, 680, a, 1024); g.stroke(); g.restore();
      }
      g.fillStyle = "rgba(20,9,3,.75)"; g.fillRect(x, 0, 3, 1024);
      g.fillRect(x, Math.floor(z() * 1000), 128, 3);
    }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(5, 4);
  return t;
}

function leinen(): CanvasTexture {
  return gemalt(1024, 614, (g) => {
    const z = zufall(9);
    g.fillStyle = "#f3ead6"; g.fillRect(0, 0, 1024, 614);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${z() < 0.5 ? "120,96,60" : "255,255,255"},${0.03 + z() * 0.05})`; if (i % 2) g.fillRect(z() * 1024, z() * 614, 30 + z() * 120, 1); else g.fillRect(z() * 1024, z() * 614, 1, 30 + z() * 120); }
  });
}

/** Dielenboden, Leinwand im Holzrahmen, Wand und Vorhang */
export function theater(): { gruppe: Group; schirm: Group } {
  const g = new Group(), schirm = new Group();
  g.add(schirm);
  const { breite: b, hoehe: h } = SCHIRM;
  const boden = teil(new PlaneGeometry(50, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: dielen(), roughness: 0.6 }), 0, 0, 10);
  const wand = teil(new PlaneGeometry(50, 30), matt(0x2b2f52, 0.95), 0, 14, -1.2);
  const tuch = teil(new PlaneGeometry(b, h), new MeshStandardMaterial({ map: leinen(), roughness: 1, envMapIntensity: 0.4 }), 0, h / 2, 0);
  g.add(ohneSchatten(boden), ohneSchatten(wand));
  schirm.add(ohneSchatten(tuch));
  const rahmen = matt(0x6e4424, 0.5);
  for (const x of [-b / 2 - 0.11, b / 2 + 0.11]) schirm.add(ohneSchatten(teil(new BoxGeometry(0.22, h + 0.22, 0.24), rahmen, x, h / 2 + 0.11, 0)));
  schirm.add(ohneSchatten(teil(new BoxGeometry(b + 0.44, 0.22, 0.24), rahmen, 0, h + 0.11, 0)));
  const samt = new MeshStandardMaterial({ color: 0x8f1d2c, roughness: 0.85, side: DoubleSide });
  for (const seite of [-1, 1]) {
    const geo = new PlaneGeometry(4.4, 12, 110, 1);
    const p = geo.attributes.position!;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 0.22 * Math.sin(x * 8.5) + 0.07 * Math.sin(x * 19 + 1)); }
    geo.computeVertexNormals();
    g.add(teil(geo, samt, seite * 7.5, 6, 0.35));
  }
  return { gruppe: g, schirm };
}

/** Schiene aus Messing von a nach b */
export function schiene(s: Stoffe, a: Vector3, b: Vector3, r = 0.045): Mesh {
  const m = teil(new CylinderGeometry(r, r, a.distanceTo(b), 14), s.messing);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** Taschenlampe auf einem Fuß; Ursprung = Glühlampe, sie leuchtet nach −z */
/** Leiste mit bis zu 32 Lampen, darunter ein Regler und ein Schild mit der Zahl; Nullpunkt am Boden unter der Mitte */
export function lichterkette(s: Stoffe) {
  const gruppe = new Group(), { breite, y, stufen } = KETTE, leiste = breite + 0.4, yr = 1.42, zr = 0.16;
  const glas = new MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }), kugelGeo = new SphereGeometry(1, 18, 14);
  const c = document.createElement("canvas"); c.width = 512; c.height = 176;
  const g = c.getContext("2d")!, tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4;
  const knopf = teil(new SphereGeometry(0.19, 28, 20), new MeshBasicMaterial({ color: 0xffd166, toneMapped: false }));
  const schild = new Mesh(new PlaneGeometry(1.45, 0.5), new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  schild.position.set(0, 0.86, zr + 0.1);
  gruppe.add(
    teil(new BoxGeometry(leiste, 0.1, 0.16), s.dunkel, 0, y - 0.2, 0), teil(new BoxGeometry(leiste, 0.07, 0.07), s.messing, 0, yr, zr),
    ...[-1, 1].map((r) => teil(new BoxGeometry(0.08, y - 0.1 - yr, 0.1), s.dunkel, r * (leiste / 2 - 0.04), (y - 0.2 + yr) / 2, 0.08)),
    ...Array.from({ length: stufen + 1 }, (_, i) => teil(new BoxGeometry(0.04, 0.18, 0.09), s.messing, (i / stufen - 0.5) * breite, yr, zr)),
    teil(new CylinderGeometry(0.06, 0.06, y - 0.2, 14), s.stahl, 0, (y - 0.2) / 2, 0), teil(new CylinderGeometry(0.5, 0.56, 0.12, 40), s.dunkel, 0, 0.06, 0), knopf, schild,
  );
  ohneSchatten(gruppe); // die Leiste steht ihrem eigenen Licht nicht im Weg
  const birnen = Array.from({ length: 2 ** stufen }, () => { const b = new Mesh(kugelGeo, glas); gruppe.add(b); return b; });
  let zahl = 0;
  const reglerOrt = (regler: number) => new Vector3((regler / stufen - 0.5) * breite, yr, zr);
  return {
    gruppe, reglerOrt,
    stelle: (m: { x: number; z: number }, regler: number) => {
      gruppe.position.set(m.x, 0, m.z);
      knopf.position.copy(reglerOrt(regler));
      const n = kettenZahl(regler);
      if (n === zahl) return;
      zahl = n;
      const r = Math.min(0.14, n > 1 ? (0.44 * breite) / (n - 1) : 1);
      kettenLampen(n, { x: 0, z: 0 }).forEach((l, i) => { birnen[i]!.position.set(l.x, l.y, 0); birnen[i]!.scale.setScalar(r); });
      birnen.forEach((b, i) => { b.visible = i < n; });
      g.clearRect(0, 0, 512, 176); g.fillStyle = "#17121f"; g.beginPath(); g.roundRect(4, 4, 504, 168, 60); g.fill();
      g.fillStyle = "#ffd166"; g.font = "700 88px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n === 1 ? "1 Lampe" : `${n} Lampen`, 256, 92);
      tex.needsUpdate = true;
    },
  };
}

export function taschenlampe(s: Stoffe, hoehe: number, farbe = 0xfff3c4): Group {
  const g = new Group();
  const quer = (geo: BufferGeometry) => geo.rotateX(Math.PI / 2);
  g.add(
    teil(quer(new CylinderGeometry(0.2, 0.2, 1.15, 28)), s.rot, 0, 0, 0.98),
    teil(quer(new CylinderGeometry(0.2, 0.34, 0.36, 32)), s.chrom, 0, 0, 0.24),
    teil(quer(new CylinderGeometry(0.36, 0.36, 0.14, 32, 1, true)), s.chrom, 0, 0, 0),
    teil(quer(new CylinderGeometry(0.215, 0.215, 0.08, 28)), s.chrom, 0, 0, 1.5),
    teil(new CapsuleGeometry(0.05, 0.16, 4, 10).rotateX(Math.PI / 2), s.dunkel, 0, 0.2, 0.8),
    teil(new CylinderGeometry(0.05, 0.05, hoehe - 0.1, 14), s.stahl, 0, -hoehe / 2, 0.85),
    teil(new CylinderGeometry(0.42, 0.48, 0.12, 36), s.dunkel, 0, 0.06 - hoehe, 0.85),
  );
  const glas = new Mesh(new CircleGeometry(0.34, 32).rotateY(Math.PI), new MeshBasicMaterial({ color: farbe, toneMapped: false }));
  glas.position.z = -0.05;
  g.add(glas);
  const schein = new Sprite(new SpriteMaterial({
    map: gemalt(128, 128, (c) => { const v = c.createRadialGradient(64, 64, 4, 64, 64, 62); v.addColorStop(0, "rgba(255,240,190,.95)"); v.addColorStop(0.3, "rgba(255,220,140,.32)"); v.addColorStop(1, "rgba(255,210,120,0)"); c.fillStyle = v; c.fillRect(0, 0, 128, 128); }),
    color: farbe, transparent: true, depthWrite: false,
  }));
  schein.name = "schein";
  schein.scale.setScalar(2.1);
  schein.position.z = -0.15;
  g.add(schein);
  return ohneSchatten(g);
}

/** Glühlampe auf einem Fuß; Ursprung = Glühfaden, sie leuchtet zu allen Seiten */
export function gluehlampe(s: Stoffe, hoehe: number, farbe = 0xfff3c4): Group {
  const g = new Group();
  const birne = new Mesh(new SphereGeometry(0.26, 32, 24), new MeshBasicMaterial({ color: farbe, toneMapped: false }));
  birne.name = "birne";
  g.add(
    birne,
    teil(new CylinderGeometry(0.15, 0.13, 0.24, 24), s.messing, 0, -0.34, 0),
    teil(new CylinderGeometry(0.05, 0.05, hoehe - 0.4, 14), s.stahl, 0, -0.4 - (hoehe - 0.4) / 2, 0),
    teil(new CylinderGeometry(0.42, 0.48, 0.12, 36), s.dunkel, 0, 0.06 - hoehe, 0),
  );
  const schein = new Sprite(new SpriteMaterial({
    map: gemalt(128, 128, (c) => { const v = c.createRadialGradient(64, 64, 4, 64, 64, 62); v.addColorStop(0, "rgba(255,240,190,.95)"); v.addColorStop(0.3, "rgba(255,220,140,.32)"); v.addColorStop(1, "rgba(255,210,120,0)"); c.fillStyle = v; c.fillRect(0, 0, 128, 128); }),
    color: farbe, transparent: true, depthWrite: false,
  }));
  schein.name = "schein";
  schein.scale.setScalar(2.4);
  g.add(schein);
  return ohneSchatten(g);
}

/** Spielzeughaus aus Holz, Maße aus HAUS (die Wände bestimmen den Schatten, das Dach kommt dazu) */
export function holzhaus(s: Stoffe): Group {
  const g = new Group();
  const b = HAUS.x1 - HAUS.x0, h = HAUS.y1, t = HAUS.z1 - HAUS.z0;
  g.position.set((HAUS.x0 + HAUS.x1) / 2, 0, (HAUS.z0 + HAUS.z1) / 2);
  g.add(teil(new BoxGeometry(b, h, t), s.holz, 0, h / 2, 0));
  const giebel = new Shape([[-b / 2 - 0.16, 0], [b / 2 + 0.16, 0], [0, 0.95]].map(([x, y]) => ({ x: x!, y: y! })) as never);
  const dach = teil(new ExtrudeGeometry(giebel, { depth: t + 0.2, bevelEnabled: false }), s.rot, 0, h, -t / 2 - 0.1);
  g.add(dach, teil(new BoxGeometry(0.26, 0.75, 0.26), s.holz, 0.5, h + 0.6, -0.1));
  const blau = matt(0x2f6fa8, 0.5), hell = matt(0xf6e7c8, 0.7);
  const vorn = t / 2;
  g.add(teil(new BoxGeometry(0.42, 0.8, 0.05), blau, 0, 0.4, vorn), teil(new SphereGeometry(0.035, 12, 8), s.messing, 0.13, 0.4, vorn + 0.05));
  for (const x of [-0.58, 0.58]) g.add(teil(new BoxGeometry(0.42, 0.42, 0.04), hell, x, 1, vorn), teil(new BoxGeometry(0.32, 0.32, 0.05), s.dunkel, x, 1, vorn), teil(new BoxGeometry(0.03, 0.34, 0.07), hell, x, 1, vorn), teil(new BoxGeometry(0.34, 0.03, 0.07), hell, x, 1, vorn));
  return g;
}

/** Fledermaus aus Plüsch, hängt kopfüber. `wach` 1 = Augen auf und Flügel offen, 0 = eingewickelt */
export function fledermaus(): { gruppe: Group; stelle(wach: number, t: number): void } {
  const gruppe = new Group();
  gruppe.scale.setScalar(1.25);
  const fell = new MeshStandardMaterial({ color: 0x8a66b0, roughness: 1, emissive: 0x3a2850 }), haut = new MeshStandardMaterial({ color: 0xa583cc, roughness: 0.9, emissive: 0x3d2c55, side: DoubleSide }), rosa = matt(0xf0a5b5, 0.9);
  const koerper = teil(new SphereGeometry(0.27, 28, 20).scale(1, 1.15, 0.8), fell, 0, 0.1, 0);
  const kopf = new Group();
  kopf.position.set(0, -0.24, 0.05);
  kopf.add(teil(new SphereGeometry(0.23, 28, 20), fell));
  for (const x of [-0.14, 0.14]) {
    const ohr = teil(new ConeGeometry(0.09, 0.22, 16), fell, x, -0.22, 0); ohr.rotation.z = Math.PI + (x > 0 ? 0.35 : -0.35);
    const innen = teil(new ConeGeometry(0.055, 0.15, 16), rosa, x, -0.215, 0.05); innen.rotation.z = ohr.rotation.z;
    kopf.add(ohr, innen);
  }
  const weiss = new MeshBasicMaterial({ color: 0xfffbef }), schwarz = new MeshBasicMaterial({ color: 0x1a1024 });
  const augen: Group[] = [], lider: Mesh[] = [];
  for (const x of [-0.095, 0.095]) {
    const a = new Group();
    a.position.set(x, 0.01, 0.2);
    a.add(new Mesh(new SphereGeometry(0.075, 18, 14).scale(1, 1, 0.5), weiss), new Mesh(new SphereGeometry(0.036, 14, 10).scale(1, 1, 0.5), schwarz));
    a.children[1]!.position.z = 0.032;
    // geschlossenes Auge: kleiner Bogen
    const l = new Mesh(new TorusGeometry(0.06, 0.015, 8, 16, Math.PI), weiss);
    l.position.set(x, 0.0, 0.225);
    augen.push(a); lider.push(l);
    kopf.add(a, l);
  }
  const mund = new Mesh(new TorusGeometry(0.05, 0.01, 8, 14, Math.PI), schwarz);
  mund.position.set(0, -0.075, 0.215);
  kopf.add(mund);
  gruppe.add(koerper, kopf);
  const fluegelForm = new Shape();
  fluegelForm.moveTo(0, 0.28); fluegelForm.quadraticCurveTo(0.24, 0.5, 0.44, 0.24); fluegelForm.quadraticCurveTo(0.4, 0.02, 0.42, -0.14); fluegelForm.quadraticCurveTo(0.3, -0.03, 0.24, -0.2); fluegelForm.quadraticCurveTo(0.14, -0.06, 0, -0.16);
  const fluegel = [-1, 1].map((seite) => {
    const halter = new Group(); // spiegelt für die linke Seite
    halter.scale.x = seite;
    const f = teil(new ExtrudeGeometry(fluegelForm, { depth: 0.02, bevelEnabled: false }), haut);
    const gelenk = new Group();
    gelenk.position.set(0.14, 0.05, 0.02);
    gelenk.add(f);
    halter.add(gelenk);
    gruppe.add(halter);
    return gelenk;
  });
  for (const x of [-0.08, 0.08]) gruppe.add(teil(new CylinderGeometry(0.018, 0.018, 0.2, 8), fell, x, 0.45, 0));
  gruppe.add(teil(new CylinderGeometry(0.035, 0.035, 0.62, 12).rotateZ(Math.PI / 2), matt(0x8a5a30, 0.8), 0, 0.55, 0));
  for (const x of [-0.24, 0.24]) gruppe.add(teil(new CylinderGeometry(0.01, 0.01, 4.4, 6), matt(0xcbb48a), x, 2.75, 0));
  return {
    gruppe,
    stelle(wach, t) {
      const auf = Math.max(0, Math.min(1, wach));
      const blinzeln = auf > 0.5 && Math.sin(t * 1.7) > 0.985 ? 0.15 : 1;
      augen.forEach((a) => { a.visible = auf > 0.05; a.scale.set(1, Math.max(0.12, auf) * blinzeln, 1); });
      lider.forEach((l) => { l.visible = auf <= 0.05; });
      // wach: genervtes Flattern, schlafend: Flügel vor dem Bauch
      fluegel.forEach((f) => { f.rotation.y = (1 - auf) * -2.75 + auf * (0.12 + 0.16 * Math.sin(t * 7)); f.position.z = 0.02 + (1 - auf) * 0.22; f.position.x = 0.14 + (1 - auf) * 0.12; });
      mund.rotation.z = auf > 0.05 ? Math.PI : 0;
      kopf.rotation.z = auf * 0.1 * Math.sin(t * 2.3);
      koerper.scale.setScalar(1 + (1 - auf) * 0.035 * Math.sin(t * 1.8));
    },
  };
}

/** glänzende Weihnachtskugel */
export function kugel(s: Stoffe): Mesh { return teil(new SphereGeometry(KUGEL_R, 56, 40), s.chrom); }

/** Mauer aus Klinkersteinen, Maße aus MAUER */
export function mauer(): Group {
  const g = new Group();
  const b = MAUER.x1 - MAUER.x0, h = MAUER.y1, t = MAUER.z1 - MAUER.z0;
  g.position.set((MAUER.x0 + MAUER.x1) / 2, 0, (MAUER.z0 + MAUER.z1) / 2);
  g.add(teil(new BoxGeometry(b - 0.04, h - 0.02, t - 0.04), matt(0xcdbfa8, 0.95), 0, h / 2, 0));
  const farben = [0xb5512f, 0xa4452a, 0xc25f3a].map((f) => matt(f, 0.85)), reihen = 5, rh = h / reihen;
  for (let r = 0; r < reihen; r++) {
    // Reihen im Versatz, an den Enden halbe Steine
    const breiten = r % 2 ? [0.25, 0.5, 0.25] : [0.5, 0.5];
    let x = -b / 2;
    breiten.forEach((a, i) => { const l = a * b; g.add(teil(new BoxGeometry(l - 0.035, rh - 0.035, t), farben[(r * 2 + i) % 3]!, x + l / 2, rh * (r + 0.5), 0)); x += l; });
  }
  return g;
}

/** leerer Drehteller mit Holzplatte; `ort` rechnet eine Stelle im Schatten in eine Stelle auf dem Teller um */
function drehteller(s: Stoffe) {
  const gruppe = new Group();
  gruppe.position.set(0, 0, TELLER_Z);
  gruppe.add(teil(new CylinderGeometry(1.85, 1.85, 0.2, 72), s.holz, 0, 0.17, 0), teil(new CylinderGeometry(1.9, 1.9, 0.1, 72), s.messing, 0, 0.15, 0), teil(new CylinderGeometry(0.6, 0.7, 0.1, 40), s.dunkel, 0, 0.05, 0));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; gruppe.add(teil(new SphereGeometry(0.085, 18, 14), s.messing, 1.98 * Math.cos(a), 0.17, 1.98 * Math.sin(a))); }
  const ort = (x: number, y: number, z: number) => { const p = vorDemSchirm(x, y, z, LAMPE_MITTE); return { x: p.x, y: p.y, z: z - TELLER_Z, k: 1 / vergroesserung(z, LAMPE_MITTE.z) }; };
  const stab = (x: number, z: number, bis: number, r = 0.022) => gruppe.add(teil(new CylinderGeometry(r, r, bis - 0.2, 10), s.stahl, x, 0.2 + (bis - 0.2) / 2, z));
  return { gruppe, ort, stab };
}

/** Klotz mit drei Umrissen: von vorn ein Quadrat, von der Seite ein Dreieck, von oben ein Kreis. Runder Boden, oben eine gerade Kante; Mitte im Nullpunkt */
export function dreiformen(r: number): Mesh {
  const n = 128, m = 32, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pos.push(r * Math.cos(a), -r + (2 * r * j) / m, r * Math.sin(a) * (1 - j / m)); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  // Boden mit eigenen Ecken, damit seine Kante scharf bleibt
  const mitte = pos.length / 3;
  pos.push(0, -r, 0);
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pos.push(r * Math.cos(a), -r, r * Math.sin(a)); }
  for (let i = 0; i < n; i++) idx.push(mitte, mitte + 1 + i, mitte + 2 + i);
  const geo = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return teil(geo, Object.assign(matt(0xc4541c, 0.75), { side: DoubleSide }));
}

/** Konservendose, liegend auf einer Gabel */
export function dose(s: Stoffe): Group {
  const { gruppe, stab } = drehteller(s);
  const d = new Group();
  d.position.y = LAMPE_MITTE.y;
  const quer = (geo: BufferGeometry) => geo.rotateZ(Math.PI / 2);
  const etikett = new MeshStandardMaterial({ roughness: 0.6, map: gemalt(512, 256, (g) => {
    g.fillStyle = "#d8402f"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#fff4d6"; g.fillRect(0, 70, 512, 116);
    for (const x of [128, 384]) { g.fillStyle = "#e2452f"; g.beginPath(); g.arc(x, 130, 42, 0, 7); g.fill(); g.fillStyle = "#3d8b3a"; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + 16 * Math.cos(i * 1.256), 94 + 7 * Math.sin(i * 1.256), 14, 6, i * 1.256, 0, 7); g.fill(); } }
  }) });
  d.add(teil(quer(new CylinderGeometry(0.62, 0.62, 1.5, 64, 1, true)), etikett));
  for (const x of [-0.78, 0.78]) d.add(teil(quer(new CylinderGeometry(0.63, 0.63, 0.07, 64)), s.chrom, x, 0, 0));
  for (const r of [0.25, 0.42]) for (const x of [-0.815, 0.815]) d.add(teil(new TorusGeometry(r, 0.014, 8, 48).rotateY(Math.PI / 2), s.stahl, x, 0, 0));
  gruppe.add(d);
  stab(0, 0, LAMPE_MITTE.y - 0.6, 0.05);
  return gruppe;
}

/** Gerümpel, dessen Schatten eine Ente ist */
export function entenGeruempel(s: Stoffe): Group {
  const { gruppe, ort, stab } = drehteller(s);
  // Bauch: Fußball-großes Holzei, Kopf: Messingkugel, Hals: Stück Schlauch, Schnabel: Verkehrskegel, Schwanz: Trichter
  const bauch = ort(-0.25, 1.12, 5.2);
  gruppe.add(teil(new SphereGeometry(1, 56, 40).scale(1.55 * bauch.k, 1.0 * bauch.k, 0.9 * bauch.k), s.holz, bauch.x, bauch.y, bauch.z));
  stab(bauch.x, bauch.z, bauch.y, 0.045);
  const kopf = ort(1.05, 2.95, 3.4);
  gruppe.add(teil(new SphereGeometry(0.62 * kopf.k, 48, 36), s.messing, kopf.x, kopf.y, kopf.z));
  const hals = [[0.55, 1.2], [0.98, 1.7], [0.92, 2.2], [1.02, 2.8]].map(([x, y]) => { const o = ort(x!, y!, 4.3); return new Vector3(o.x, o.y, o.z); });
  gruppe.add(teil(new TubeGeometry(new CatmullRomCurve3(hals), 48, 0.27 * ort(0, 0, 4.3).k, 24), matt(0x2f8f5b, 0.45)));
  for (const p of [hals[0]!, hals[3]!]) { const k = teil(new SphereGeometry(0.27 * ort(0, 0, 4.3).k, 24, 16), matt(0x2f8f5b, 0.45)); k.position.copy(p); gruppe.add(k); }
  stab(hals[0]!.x, hals[0]!.z, hals[0]!.y);
  const schnabel = ort(1.92, 2.85, 5.9);
  const kegel = teil(new ConeGeometry(0.27 * schnabel.k, 0.85 * schnabel.k, 36), matt(0xf07a1c, 0.5), schnabel.x, schnabel.y, schnabel.z);
  kegel.rotation.z = -Math.PI / 2 - 0.08;
  gruppe.add(kegel);
  // Draht vom Schnabel seitlich nach unten in den Bauch, sein Schatten bleibt in Kopf, Hals und Bauch
  const draht = [[1.6, 2.87], [1.1, 2.85], [0.95, 1.9], [0.8, 1.2], [0.7, 0.4]].map(([x, y]) => { const o = ort(x!, y!, 5.9); return new Vector3(o.x, o.y, o.z); });
  gruppe.add(teil(new TubeGeometry(new CatmullRomCurve3(draht), 50, 0.014, 8), s.stahl));
  const fuss = draht[4]!; stab(fuss.x, fuss.z, fuss.y + 0.02, 0.014);
  // Kopf und Schwanz ebenso an gebogenen Drähten
  const kdraht = [[1.0, 2.7], [0.95, 1.9], [0.75, 1.2], [0.5, 0.4]].map(([x, y]) => { const o = ort(x!, y!, 3.4); return new Vector3(o.x, o.y, o.z); });
  gruppe.add(teil(new TubeGeometry(new CatmullRomCurve3(kdraht), 50, 0.02, 8), s.stahl));
  stab(kdraht[3]!.x, kdraht[3]!.z, kdraht[3]!.y + 0.02, 0.02);
  const schwanz = ort(-1.72, 1.72, 3.9);
  const trichter = teil(new ConeGeometry(0.38 * schwanz.k, 1.0 * schwanz.k, 36), s.kupfer, schwanz.x, schwanz.y, schwanz.z);
  trichter.rotation.z = 0.75;
  gruppe.add(trichter);
  const sd = [[-1.5, 1.5], [-1.1, 1.1], [-0.9, 0.4]].map(([x, y]) => { const o = ort(x!, y!, 3.9); return new Vector3(o.x, o.y, o.z); });
  gruppe.add(teil(new TubeGeometry(new CatmullRomCurve3(sd), 40, 0.02, 8), s.stahl));
  stab(sd[2]!.x, sd[2]!.z, sd[2]!.y + 0.02, 0.02);
  return gruppe;
}

/** Gerümpel auf dem Drehteller: Jedes Teil liegt auf seiner Lichtbahn, deshalb ergeben alle zusammen im Schatten eine Katze, von der Seite aber nur Gerümpel */
export function geruempel(s: Stoffe): { gruppe: Group; schwanz: Group } {
  const { gruppe, ort, stab } = drehteller(s);
  // Bauch: großes glasiertes Ei
  const bauch = ort(0, 1.28, TELLER_Z);
  gruppe.add(teil(new SphereGeometry(1, 56, 40).scale(1.15 * bauch.k, 1.35 * bauch.k, 1.0 * bauch.k), new MeshStandardMaterial({ color: 0x2f7f8f, roughness: 0.28 }), bauch.x, bauch.y, bauch.z));
  stab(bauch.x, bauch.z, bauch.y, 0.05);
  // Kopf: Weihnachtskugel nah an der Lampe
  const kopf = ort(0, 3.15, 5.75);
  gruppe.add(teil(new SphereGeometry(0.86 * kopf.k, 48, 36), metall(0xc8323c, 0.16), kopf.x, kopf.y, kopf.z));
  stab(kopf.x, kopf.z, kopf.y);
  // Ohren: ein großer Holzkegel weit hinten, ein kleines Hütchen weit vorn
  const hut = matt(0xf07a1c, 0.5);
  for (const [x, z, mat, neig] of [[-0.5, 3.25, s.holz, 0.24], [0.5, 6.0, hut, -0.24]] as const) {
    const o = ort(x, 3.98, z);
    const k = teil(new ConeGeometry(0.4 * o.k, 0.95 * o.k, 40), mat, o.x, o.y, o.z);
    k.rotation.z = neig;
    gruppe.add(k);
    const fuss = ort(x * 0.86, 3.6, z);
    stab(fuss.x, fuss.z, fuss.y, 0.018);
  }
  // Schwanz: gebogenes Kupferrohr auf einem eigenen Stab
  const z = 3.7, rohr = [[0.35, 0.72], [1.2, 0.42], [1.95, 0.62], [2.25, 1.35], [2.0, 2.05], [2.15, 2.55]].map(([x, y]) => { const o = ort(x!, y!, z); return new Vector3(o.x, o.y, o.z); });
  const schwanz = new Group(), a = rohr[0]!;
  schwanz.position.copy(a);
  schwanz.add(teil(new TubeGeometry(new CatmullRomCurve3(rohr.map((p) => p.clone().sub(a))), 70, 0.075, 16), s.kupfer));
  for (const p of [a, rohr[5]!]) { const kappe = teil(new SphereGeometry(0.078, 16, 12), s.kupfer); kappe.position.copy(p).sub(a); schwanz.add(kappe); }
  gruppe.add(schwanz);
  stab(a.x, a.z, a.y, 0.025);
  return { gruppe, schwanz };
}

// ---- Gesichter auf dem Schirm, wenn der Schatten aufwacht
export const flach = (color: number, opacity = 1) => new MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false });
export const scheibe = (mat: Material, x: number, y: number, rx: number, ry = rx, z = 0) => { const m = new Mesh(new CircleGeometry(1, 36), mat); m.scale.set(rx, ry, 1); m.position.set(x, y, z); return m; };
export const strich = (mat: Material, x: number, y: number, laenge: number, dicke: number, winkel: number) => { const m = new Mesh(new PlaneGeometry(laenge, dicke), mat); m.position.set(x, y, 0.004); m.rotation.z = winkel; return m; };

export interface Gesicht { gruppe: Group; /** auf = 0 bis 1 (Aufwachen), t = Zeit in s */ stelle(auf: number, t: number): void }

export function augenpaar(gruppe: Group, y: number, x: number, r: number, iris: number, schlitz: boolean) {
  const paar = [-x, x].map((px) => {
    const a = new Group();
    a.position.set(px, y, 0.01);
    a.add(scheibe(flach(iris), 0, 0, r, r), scheibe(flach(0x15121c), 0, 0, schlitz ? r * 0.3 : r * 0.5, schlitz ? r * 0.82 : r * 0.5, 0.004), scheibe(flach(0xffffff), r * 0.28, r * 0.34, r * 0.16, r * 0.16, 0.008));
    gruppe.add(a);
    return a;
  });
  return (auf: number, t: number) => { const zu = Math.sin(t * 1.9) > 0.97 ? 0.08 : 1; paar.forEach((a) => { a.scale.y = Math.max(0.02, auf * zu); }); };
}

export function katzengesicht(): Gesicht {
  const gruppe = new Group(), hell = flach(0xfff6dc, 0.9);
  const augen = augenpaar(gruppe, 3.28, 0.34, 0.2, 0xb8e04a, true);
  const nase = scheibe(flach(0xf08a9b), 0, 2.98, 0.075, 0.055, 0.006);
  gruppe.add(nase);
  for (const seite of [-1, 1]) for (const [dy, w] of [[0.07, 0.16], [0, 0], [-0.07, -0.16]] as const) gruppe.add(strich(hell, seite * 0.52, 2.94 + dy * 1.3, 0.56, 0.022, seite * w));
  gruppe.position.z = 0.02;
  return { gruppe, stelle(auf, t) { gruppe.visible = auf > 0; augen(auf, t); nase.scale.x = 0.075 * (1 + 0.08 * Math.sin(t * 5)); } };
}

export function schneemanngesicht(): Gesicht {
  const gruppe = new Group(), dunkel = flach(0x1d1714, 0.9), hell = flach(0xfff6dc);
  const augen = augenpaar(gruppe, 3.45, 0.27, 0.13, 0xfff6dc, false);
  const nase = new Shape([[0, 0.09], [0, -0.09], [0.72, -0.05]].map(([x, y]) => ({ x: x!, y: y! })) as never);
  const ruebe = new Mesh(new ExtrudeGeometry(nase, { depth: 0.005, bevelEnabled: false }), flach(0xf27a1a));
  ruebe.position.set(0.02, 3.2, 0.008);
  gruppe.add(ruebe);
  for (let i = -2; i <= 2; i++) gruppe.add(scheibe(hell, i * 0.12, 2.87 + 0.028 * i * i, 0.032, 0.032, 0.006));
  for (const y of [1.95, 1.5, 1.05]) gruppe.add(scheibe(hell, 0, y, 0.075, 0.075, 0.006));
  const hut = new Group();
  hut.add(strich(dunkel, 0, 0.05, 1.5, 0.15, 0), strich(dunkel, 0, 0.52, 0.95, 0.8, 0), strich(flach(0xc4323a), 0, 0.24, 0.95, 0.17, 0));
  const arme = [-1, 1].map((seite) => {
    const a = new Group();
    a.position.set(seite * 1.1, 1.9, 0);
    a.add(strich(dunkel, seite * 0.55, 0, 1.15, 0.09, 0), strich(dunkel, seite * 1.15, 0.12, 0.36, 0.06, seite * 0.8), strich(dunkel, seite * 1.15, -0.1, 0.32, 0.06, -seite * 0.7));
    gruppe.add(a);
    return a;
  });
  gruppe.add(hut);
  gruppe.position.z = 0.02;
  return {
    gruppe,
    stelle(auf, t) {
      gruppe.visible = auf > 0;
      augen(auf, t);
      hut.position.set(0, 3.92 + (1 - auf) * 2.2, 0.002);
      hut.rotation.z = -0.1 + 0.04 * Math.sin(t * 2.4);
      arme.forEach((a, i) => { const seite = i ? 1 : -1; a.scale.setScalar(Math.max(0.01, auf)); a.rotation.z = seite * (0.45 + (i ? 0.35 * Math.sin(t * 6) : 0.05 * Math.sin(t * 2))); });
      ruebe.scale.setScalar(Math.max(0.01, auf));
    },
  };
}

export function entengesicht(): Gesicht {
  const gruppe = new Group(), dunkel = flach(0x15121c), auge = new Group();
  auge.position.set(1.15, 3.08, 0.01);
  auge.add(scheibe(flach(0xfff6dc), 0, 0, 0.17), scheibe(dunkel, 0.04, 0, 0.085, 0.085, 0.004));
  const schnabel = strich(flach(0xf59a23, 0.95), 1.95, 2.84, 0.62, 0.035, -0.06);
  const fluegel = new Group(), linie = flach(0xfff6dc, 0.85);
  fluegel.position.set(-0.3, 1.25, 0.006);
  for (let i = 0; i < 3; i++) { const b = new Mesh(new TorusGeometry(0.62 - i * 0.17, 0.022, 8, 28, Math.PI), linie); b.rotation.z = Math.PI + 0.15; b.position.y = -0.02 * i; fluegel.add(b); }
  gruppe.add(auge, schnabel, fluegel);
  gruppe.position.z = 0.02;
  return { gruppe, stelle(auf, t) { gruppe.visible = auf > 0; auge.scale.y = Math.max(0.02, auf * (Math.sin(t * 1.9) > 0.97 ? 0.08 : 1)); fluegel.rotation.z = 0.12 * Math.sin(t * 7) * auf; } };
}

/** Mäuseschatten mit Grusel-Augen und Zähnen; Maße für die Vergrößerung m */
export function monstergesicht(y: number, r: number): Gesicht {
  const gruppe = new Group(), rot = flach(0xff5a36), zahn = flach(0xfffbe8);
  const augen = [-1, 1].map((seite) => { const a = new Group(); a.position.set(seite * r * 0.36, y + r * 0.22, 0.01); a.add(scheibe(rot, 0, 0, r * 0.2, r * 0.15), scheibe(flach(0x15121c), 0, 0, r * 0.05, r * 0.13, 0.004)); a.rotation.z = seite * 0.35; gruppe.add(a); return a; });
  const maul = new Group();
  maul.position.set(0, y - r * 0.3, 0.008);
  for (let i = -3; i <= 3; i++) { const z = new Mesh(new CircleGeometry(r * 0.105, 3), zahn); z.rotation.z = -Math.PI / 2; z.position.set(i * r * 0.16, 0.012 * r * i * i, 0); maul.add(z); }
  gruppe.add(maul);
  gruppe.position.z = 0.02;
  return { gruppe, stelle(auf, t) { gruppe.visible = auf > 0; const g = Math.max(0.02, auf); augen.forEach((a) => a.scale.set(1, g, 1)); maul.scale.set(g, g * (1 + 0.1 * Math.sin(t * 9)), 1); } };
}

export function ballongesicht(y: number, r: number): Gesicht {
  const gruppe = new Group();
  const augen = augenpaar(gruppe, y + r * 0.12, r * 0.32, r * 0.15, 0xfff6dc, false);
  const mund = new Mesh(new TorusGeometry(r * 0.3, r * 0.03, 8, 28, Math.PI), flach(0xfff6dc));
  mund.rotation.z = Math.PI; mund.position.set(0, y - r * 0.18, 0.008);
  gruppe.add(mund);
  gruppe.position.z = 0.02;
  return { gruppe, stelle(auf, t) { gruppe.visible = auf > 0; augen(auf, t); mund.scale.setScalar(Math.max(0.02, auf)); } };
}

/** Heißluftballon als Modell am Faden; Ursprung = Mitte der Hülle, Radius r */
export function heissluftballon(s: Stoffe, r: number): Group {
  const g = new Group(), n = 12;
  for (let i = 0; i < n; i++) g.add(teil(new SphereGeometry(r, 6, 32, (i / n) * Math.PI * 2, (Math.PI * 2) / n), matt([0xd8402f, 0xf6c343, 0x2f7fb8][i % 3]!, 0.55)));
  g.add(teil(new CylinderGeometry(r * 0.62, r * 0.24, r * 0.5, 32, 1, true), matt(0xd8402f, 0.6), 0, -r * 0.98, 0), teil(new BoxGeometry(r * 0.42, r * 0.34, r * 0.42), s.holz, 0, -r * 1.72, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(teil(new CylinderGeometry(0.01, 0.01, r * 0.5, 6), s.stahl, x * r * 0.18, -r * 1.36, z * r * 0.18));
  return g;
}

/** „Z“ zum Einschlafen */
export function schlafzeichen(): { gruppe: Group; stelle(auf: number, t: number): void } {
  const gruppe = new Group();
  const tex = gemalt(128, 128, (g) => { g.font = "900 104px system-ui, -apple-system, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = "#1b1730"; g.fillStyle = "#fff"; g.strokeText("Z", 64, 68); g.fillText("Z", 64, 68); });
  const zs = [0, 1, 2].map(() => { const z = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthTest: false })); gruppe.add(z); return z; });
  return { gruppe, stelle(auf, t) { gruppe.visible = auf > 0; zs.forEach((z, i) => { const p = (t * 0.32 + i / 3) % 1; z.position.set(0.45 + p * 0.55 + 0.08 * Math.sin(p * 9), -0.1 + p * 1.5, 0.3); z.scale.setScalar(0.2 + p * 0.28); z.material.opacity = auf * Math.sin(p * Math.PI); }); } };
}
