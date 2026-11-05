// 3D-Szene der Elektronenbeugungsröhre (three.js): Glasröhre mit Kanone, Graphitfolie und Leuchtschirm, Magnet an der Röhre, Messschieber am Schirm.
// Das Schirmbild ist eine Textur aus dem Physik-Kern (physik.ts: zwei unscharfe Ringe, Mittelpunkt, Verschiebung durch den Magneten).
// Schema: Elektronenstrahl, Kegel von der Folie zu den Ringen, Beschriftung L und D.
// Koordinaten in m: Folie im Ursprung, Röhrenachse +x (zum Schirm bei x = L), Blick von vorn auf den Schirm von +x aus (rechts im Bild ist −z).
import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, TorusGeometry, Vector2, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { K, bahnVersatz, ebenen, normalisiere, ringDurchmesser, schieberAmRing, schirmHelligkeit, verschiebung, type BeugungZustand } from "./physik";

const POSEN: Record<string, Pose> = {
  aufbau: { az: 58, el: 16, dist: 0.5, ziel: [0.0, 0, 0] },
  messblick: { az: 90, el: 0, dist: 0.25, ziel: [K.L, 0, 0] },
  schema: { az: 35, el: 24, dist: 0.58, ziel: [-0.01, 0, 0] },
};
const FARBEN = { real: { bg: 0x04060a }, schema: { bg: 0xf1f4f8 } };
const TEX = 320;
const SEG = 48;

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  const B = baueBuehne(host, { label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.14, 1.3], onBewegt: opts.onBewegt, onVerloren: opts.onVerloren });
  const { scene } = B;
  let z: BeugungZustand = normalisiere(opts.zustand);
  let modus: Modus = opts.modus;
  B.hintergrund(FARBEN[modus].bg);

  scene.add(new AmbientLight(0xffffff, 0.7));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(0.5, 1, 0.8);
  scene.add(sonne);

  // ---- Röhre: Glaskörper (Hals mit Kanone, Kegel, Kolben mit Schirm)
  const geraet = new Group();
  scene.add(geraet);
  const glasMat = new MeshBasicMaterial({ color: 0xaed8ff, transparent: true, opacity: 0.1, side: DoubleSide, depthWrite: false });
  const profil = [[0, -0.215], [0.02, -0.21], [0.02, -0.075], [0.03, -0.04], [0.052, 0.01], [0.058, 0.06], [0.058, 0.138], [0.05, 0.146], [0, 0.148]].map(([r, h]) => new Vector2(r, h));
  const glas = new Mesh(new LatheGeometry(profil, 48), glasMat);
  glas.rotation.z = -Math.PI / 2;
  glas.renderOrder = 5;
  geraet.add(glas);
  const metall = new MeshStandardMaterial({ color: 0x8b929c, metalness: 0.6, roughness: 0.4 });
  const dunkel = new MeshStandardMaterial({ color: 0x22262c, metalness: 0.2, roughness: 0.7 });
  // Kanone: Zylinder mit Anodenblende
  const kanone = new Mesh(new CylinderGeometry(0.0125, 0.0125, 0.06, 20), metall);
  kanone.rotation.z = Math.PI / 2;
  kanone.position.x = -0.15;
  geraet.add(kanone);
  const blende = new Mesh(new TorusGeometry(0.009, 0.002, 8, 20), metall);
  blende.rotation.y = Math.PI / 2;
  blende.position.x = -0.118;
  geraet.add(blende);
  const gluehen = new Mesh(new CircleGeometry(0.004, 12), new MeshBasicMaterial({ color: 0xff8a3c, side: DoubleSide }));
  gluehen.rotation.y = Math.PI / 2;
  gluehen.position.x = -0.18;
  geraet.add(gluehen);
  // Sockel und Halter
  const sockel = new Mesh(new CylinderGeometry(0.04, 0.05, 0.03, 32), dunkel);
  sockel.position.set(0.0, -0.075, 0);
  geraet.add(sockel);
  // Folie im Ring (Halter von unten)
  const folienHalter = new Mesh(new TorusGeometry(0.0125, 0.0018, 8, 24), metall);
  folienHalter.rotation.y = Math.PI / 2;
  geraet.add(folienHalter);
  const folie = new Mesh(new CircleGeometry(0.0125, 24), new MeshBasicMaterial({ color: 0x7e8794, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }));
  folie.rotation.y = Math.PI / 2;
  geraet.add(folie);
  const arm = new Mesh(new CylinderGeometry(0.0016, 0.0016, 0.07, 8), metall);
  arm.position.set(0, -0.049, 0);
  geraet.add(arm);

  // ---- Schirm mit Bild
  const cv = Object.assign(document.createElement("canvas"), { width: TEX, height: TEX });
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  const schirmMat = new MeshBasicMaterial({ map: tex, transparent: false });
  const schirm = new Mesh(new CircleGeometry(K.schirmR, 64), schirmMat);
  // Kreisscheibe: Normale +x (zum Betrachter), u-Achse nach rechts = −z
  schirm.rotation.y = Math.PI / 2;
  schirm.position.x = K.L;
  geraet.add(schirm);
  const rand = new Mesh(new TorusGeometry(K.schirmR + 0.002, 0.002, 8, 64), dunkel);
  rand.rotation.y = Math.PI / 2;
  rand.position.x = K.L - 0.001;
  geraet.add(rand);

  const bildZeichnen = () => {
    const g = cv.getContext("2d")!;
    const img = g.createImageData(TEX, TEX);
    const halb = K.schirmR;
    for (let py = 0; py < TEX; py++) {
      for (let px = 0; px < TEX; px++) {
        const x = ((px + 0.5) / TEX) * 2 * halb - halb;
        const y = halb - ((py + 0.5) / TEX) * 2 * halb;
        const o = (py * TEX + px) * 4;
        if (x * x + y * y > halb * halb) { img.data[o] = 4; img.data[o + 1] = 6; img.data[o + 2] = 10; img.data[o + 3] = 255; continue; }
        const h = Math.sqrt(schirmHelligkeit(z, x, y));
        // Leuchtschirm: grünes Leuchten auf dunklem Grund
        img.data[o] = Math.round((0.03 + 0.5 * h * h) * 255);
        img.data[o + 1] = Math.round((0.07 + 0.95 * h) * 255);
        img.data[o + 2] = Math.round((0.05 + 0.45 * h * h) * 255);
        img.data[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    tex.needsUpdate = true;
  };

  // ---- Magnet: zwei Polklötze über und unter der Röhre mit Joch an der Rückseite, Feld senkrecht zur Achse
  const magnet = new Group();
  // Materialien durchsichtig schaltbar (Schema): so bleiben Schirm, Strahl und Schilder hinter dem Magneten sichtbar
  const polMat = (farbe: number) => new MeshStandardMaterial({ color: farbe, transparent: true, opacity: 1, depthWrite: false });
  const nordMat = polMat(0xd23b2f), suedMat = polMat(0x2563eb);
  const jochMat = new MeshStandardMaterial({ color: 0x6b7280, metalness: 0.5, roughness: 0.5, transparent: true, opacity: 1, depthWrite: false });
  const nord = new Mesh(new BoxGeometry(0.04, 0.016, 0.04), nordMat);
  const sued = new Mesh(new BoxGeometry(0.04, 0.016, 0.04), suedMat);
  // Joch hinter der Röhre (−z, vom Blick abgewandt)
  const joch = new Mesh(new BoxGeometry(0.04, 0.16, 0.012), jochMat);
  joch.position.z = -0.03;
  magnet.add(nord, sued, joch);
  // renderOrder je Teil (nicht an der Gruppe: die Gruppenordnung ginge vor den Schildern)
  [nord, sued, joch].forEach((m) => { m.renderOrder = 6; });
  magnet.position.x = K.magnet.ab + K.magnet.laenge / 2;
  scene.add(magnet);
  const poleY = 0.07;
  const tMagnet = beschriftungNeu([{ text: "Magnet" }], 0.011, 0xffffff);
  const tN = beschriftungNeu([{ text: "N" }], 0.012, 0xffffff);
  const tS = beschriftungNeu([{ text: "S" }], 0.012, 0xffffff);
  tMagnet.position.set(magnet.position.x, 0.128, 0);
  // N und S immer sichtbar (nicht vom Pol oder der Röhre verdeckt)
  [tN, tS].forEach((t) => { t.material.depthTest = false; t.renderOrder = 12; });
  const texte = [tMagnet, tN, tS];

  // ---- Messschieber: je zwei Backen am inneren (weiß) und äußeren Ring (magenta)
  const backenMat = [new MeshBasicMaterial({ color: 0xffffff }), new MeshBasicMaterial({ color: 0xff4fd8 })];
  const backen = [0, 1].map((i) => {
    const gr = new Group();
    const links = new Mesh(new BoxGeometry(0.0016, 0.014, 0.0016), backenMat[i]!);
    const rechts = new Mesh(new BoxGeometry(0.0016, 0.014, 0.0016), backenMat[i]!);
    const steg = new Mesh(new BoxGeometry(0.0008, 0.0008, 1), backenMat[i]!);
    gr.add(links, rechts, steg);
    gr.renderOrder = 8;
    scene.add(gr);
    return { gr, links, rechts, steg };
  });
  const tD1 = beschriftungNeu([{ text: "D", kursiv: true }, { text: "1", tief: true }], 0.011, 0xffffff);
  const tD2 = beschriftungNeu([{ text: "D", kursiv: true }, { text: "2", tief: true }], 0.011, 0xff4fd8);
  function beschriftungNeu(teile: TextTeil[], h: number, farbe: number): Sprite { const s = beschriftung(teile, h); s.material.color.setHex(farbe); scene.add(s); return s; }

  const tKanone = beschriftungNeu([{ text: "Kanone" }], 0.011, 0xffffff);
  tKanone.position.set(-0.15, 0.04, 0);
  const tFolieR = beschriftungNeu([{ text: "Folie" }], 0.011, 0xffffff);
  tFolieR.position.set(0, 0.04, 0);
  const tSchirm = beschriftungNeu([{ text: "Schirm" }], 0.011, 0xffffff);
  tSchirm.position.set(K.L, 0, -K.schirmR - 0.075);
  const bauteile = [tKanone, tFolieR, tSchirm];

  // ---- Schema: Strahl, Kegel, Beschriftung
  const schema = new Group();
  scene.add(schema);
  const STRAHL_N = 26;
  const strahl = new Roehre(STRAHL_N + 1, 0x2563eb, 1);
  strahl.setze([-0.115, 0, 0, 0, 0, 0], () => 0.0016);
  strahl.stil(0x2563eb, 1, false);
  schema.add(strahl.mesh);
  const kegel = [0, 1].map((i) => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(new Float32Array((SEG + 2) * 3), 3));
    const idx: number[] = [];
    for (let k = 0; k < SEG; k++) idx.push(0, 1 + k, 1 + ((k + 1) % SEG));
    geo.setIndex(idx);
    const m = new Mesh(geo, new MeshBasicMaterial({ color: i === 0 ? 0x138a5c : 0xb8602e, transparent: true, opacity: 0.2, side: DoubleSide, depthWrite: false }));
    m.frustumCulled = false;
    schema.add(m);
    const rand = new Roehre(SEG + 1, i === 0 ? 0x138a5c : 0xb8602e, 1);
    rand.stil(i === 0 ? 0x138a5c : 0xb8602e, 1, false);
    schema.add(rand.mesh);
    return { m, rand };
  });
  const tL = beschriftung([{ text: "L", kursiv: true }], 0.014); tL.material.color.setHex(0x1c2733); tL.position.set(K.L * 0.72, -0.072, 0); schema.add(tL);
  const strL = new Roehre(2, 0x1c2733, 1); strL.setze([0, -0.055, 0, K.L, -0.055, 0], () => 0.0007); strL.stil(0x1c2733, 1, false); schema.add(strL.mesh);
  const tDs = beschriftung([{ text: "D", kursiv: true }], 0.014); tDs.material.color.setHex(0x1c2733); schema.add(tDs);

  const kegelZeichnen = () => {
    const v = verschiebung(z);
    ebenen(z).forEach((d, i) => {
      const R = ringDurchmesser(z, d) / 2;
      const attr = kegel[i]!.m.geometry.getAttribute("position") as BufferAttribute;
      attr.setXYZ(0, 0, 0, 0);
      const punkte: number[] = [];
      for (let k = 0; k < SEG; k++) {
        const w = (k / SEG) * 2 * Math.PI;
        const y = R * Math.sin(w), zz = -v + R * Math.cos(w);
        attr.setXYZ(1 + k, K.L, y, zz);
        punkte.push(K.L, y, zz);
      }
      attr.needsUpdate = true;
      kegel[i]!.rand.setze([...punkte, punkte[0]!, punkte[1]!, punkte[2]!], () => 0.0007);
    });
    const R2 = ringDurchmesser(z, ebenen(z)[1]) / 2;
    tDs.position.set(K.L + 0.004, R2 + 0.014, -v);
    // liegt das Schild auf dem dunklen Schirm, hell; sonst auf dem hellen Hintergrund dunkel
    tDs.material.color.setHex(R2 + 0.014 < K.schirmR - 0.004 ? 0xe8f5ec : 0x1c2733);
    const zs = Array.from({ length: STRAHL_N }, (_, i) => (i / (STRAHL_N - 1)) * K.L);
    const bahn: number[] = [-0.115, 0, 0];
    zs.forEach((x) => bahn.push(x, 0, -bahnVersatz(z, x)));
    strahl.setze(bahn, () => 0.0016);
  };

  const backenZeichnen = () => {
    const v = verschiebung(z);
    [z.D1, z.D2].forEach((D, i) => {
      const b = backen[i]!;
      b.links.position.set(0, 0, 0.0000);
      b.links.position.z = -v + D / 2;
      b.rechts.position.z = -v - D / 2;
      b.steg.scale.z = Math.max(0.0001, D);
      b.steg.position.z = -v;
      b.steg.position.y = (i === 0 ? 0.0075 : -0.0075);
      b.gr.position.set(K.L + 0.0025, 0, 0);
    });
    // Schirmblick und Schema: Schilder über und unter dem Schirm. Im Aufbau rechts neben dem Schirm, damit der Magnet sie nicht überdeckt.
    if (ansichtId === "messblick" || modus === "schema") {
      tD1.position.set(K.L + 0.003, K.schirmR + 0.014, -v);
      tD2.position.set(K.L + 0.003, -K.schirmR - 0.014, -v);
    } else {
      tD1.position.set(K.L + 0.003, 0.03, -K.schirmR - 0.028);
      tD2.position.set(K.L + 0.003, -0.03, -K.schirmR - 0.028);
    }
    // Schilder passend zum Hintergrund: in der Realansicht hell, im Schema (heller Hintergrund) dunkel; am Ring grün
    // Beim Ablesen gibt es nur das innere Backenpaar (D₂ bestimmt die App selbst, die äußeren Backen wären nicht einstellbar)
    const nurInnen = z.ablesen > 0;
    backen[1]!.gr.visible = !nurInnen;
    tD2.visible = !nurInnen;
    const hell = modus === "real";
    const farbe = (i: number) => schieberAmRing(z, (i + 1) as 1 | 2) ? (hell ? 0x3ddc84 : 0x0f8a4a) : i === 0 ? (hell ? 0xffffff : 0x1c2733) : (hell ? 0xff4fd8 : 0xb0147f);
    // Backen liegen auf dem dunklen Schirm: immer hell (weiß, magenta), am Ring grün
    [0, 1].forEach((i) => backenMat[i]!.color.setHex(schieberAmRing(z, (i + 1) as 1 | 2) ? 0x3ddc84 : i === 0 ? 0xffffff : 0xff4fd8));
    [tD1, tD2].forEach((t, i) => t.material.color.setHex(farbe(i)));
  };

  const farben = () => {
    B.hintergrund(FARBEN[modus].bg);
    glasMat.opacity = modus === "real" ? 0.1 : 0.2;
    glasMat.color.setHex(modus === "real" ? 0xaed8ff : 0x7a8da6);
    schema.visible = modus === "schema";
    backenZeichnen();
    sockel.visible = modus === "real";
    const durch = modus === "real" ? 1 : 0.35;
    nordMat.opacity = suedMat.opacity = durch;
    jochMat.opacity = modus === "real" ? 1 : 0.25;
    joch.scale.x = modus === "real" ? 1 : 0.5;
    const fg = modus === "real" ? 0xffffff : 0x1c2733;
    [...texte, ...bauteile].forEach((t) => t.material.color.setHex(fg));
    sichtbar();
  };

  // Schirmblick: nur Ringe und Messschieber (kein Magnet, keine Schilder der Bauteile, kein L)
  let ansichtId = opts.ansicht;
  const sichtbar = () => {
    const nah = ansichtId === "messblick";
    const an = Math.abs(z.Bm) > 1e-6;
    magnet.visible = an && !nah;
    texte.forEach((t) => { t.visible = an && !nah; });
    bauteile.forEach((t) => { t.visible = !nah; });
    tL.visible = !nah;
    strL.mesh.visible = !nah;
  };

  const anwenden = () => {
    bildZeichnen();
    kegelZeichnen();
    backenZeichnen();
    const s = z.Bm >= 0 ? 1 : -1;
    nord.position.y = -poleY * s;
    sued.position.y = poleY * s;
    // Schilder neben dem Pol (zur Kanone hin), damit sie weder den Pol noch den Rand der Ansicht berühren
    tN.position.set(magnet.position.x - 0.044, nord.position.y, 0);
    tS.position.set(magnet.position.x - 0.044, sued.position.y, 0);
    sichtbar();
  };
  farben();
  anwenden();

  let satz = JSON.stringify([z.U, z.Bm, z.rel, z.folie]);
  return {
    setZustand(neu: SimZustand) {
      z = normalisiere(neu);
      const s = JSON.stringify([z.U, z.Bm, z.rel, z.folie]);
      if (s !== satz) { satz = s; anwenden(); } else { backenZeichnen(); }
      sichtbar();
    },
    setModus(m) { if (m === modus) return; modus = m; farben(); },
    setAnsicht(id) { B.setAnsicht(id); ansichtId = id; backenZeichnen(); sichtbar(); },
    zuruecksetzen() { B.zuruecksetzen(); },
    dispose() { tex.dispose(); B.dispose(); },
  };
};
