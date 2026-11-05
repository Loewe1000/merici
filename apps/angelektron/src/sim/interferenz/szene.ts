// 3D-Szene der Interferenz-Simulation (three.js): optische Bank mit Laser oder Lampe, Blendenrad, Schirm auf der Schiene. Das Schirmbild ist eine
// Textur aus der Wellenrechnung (kern/welle.ts); die Maxima laufen als Strahlen von der Blende zum Schirm. Die Schiene ist in Längs- und Querrichtung
// gleich verkleinert gezeichnet (Maßstab SC), die Winkel stimmen also. Tippen auf den Schirm setzt den Messpunkt.
// Koordinaten: Bank entlang +x (Quelle bei x = 0), Strahlhöhe AXH, Schirm quer entlang z (rechts im Blick vom Laser aus).
import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Raycaster, SRGBColorSpace, TorusGeometry, Vector2, Vector3, type Sprite,
} from "three";
import type { SimZustand } from "../kern/typen";
import { schirmFarben, schirmLage, spektralRgb } from "../kern/welle";
import { baueBuehne, type Pose } from "../ui/buehne";
import { beschriftung, type TextTeil } from "../ui/beschriftung";
import { Roehre } from "../ui/roehre";
import type { Modus, SzeneHandle, SzenenBauer } from "../ui/szenentyp";
import { BLENDEN, K, aufbau, ausschnittHalb, hauptmaximumLage, normalisiere, type InterferenzZustand } from "./physik";

const SC = 0.25;
const AXH = 0.085;
const X_LASER = 0.1;
const X_BLENDE = 0.24;
const BREITE = 2 * K.schirmHalb * SC;
const HOEHE = 0.12;
const TEX_B = 1024, TEX_H = 64;
const FARBEN = {
  real: { bg: 0x070a10, schiene: 0x4b525c, strahlA: 0.55 },
  schema: { bg: 0xf1f4f8, schiene: 0x8a95a3, strahlA: 0.9 },
};

export const baueSzene: SzenenBauer = (host, opts): SzeneHandle => {
  // Realansicht: bei großem Abstand wird die Bank gestaucht gezeichnet (der Schirm bleibt im Bild); das Schema ist maßstäblich
  const xSchirm = (zs: InterferenzZustand) => X_BLENDE + (modus === "schema" ? SC : Math.min(SC, 0.6 / zs.a)) * zs.a;
  let z: InterferenzZustand = normalisiere(opts.zustand);
  /** halbe Breite des gezeigten Schirmausschnitts (m): Das Bild auf dem Schirm ist vergrößert, sonst wäre das Muster nur ein Strich */
  let halbAus = ausschnittHalb(z);
  /** Im Schema ist der Schirm maßstäblich (±0,5 m), in der Realansicht ist das Muster auf dem Schirm vergrößert */
  const halbBild = () => (modus === "schema" ? K.schirmHalb : halbAus);
  /** Lage auf dem gezeichneten Schirm (z in m der Szene) zu einem Abstand von der Mitte (m): im Ausschnitt vergrößert */
  /** Bei weit entferntem Schirm wird er in der Breite vergrößert gezeichnet (nur Realansicht; im Schema bleibt alles maßstäblich) */
  const ks = () => (modus === "schema" ? 1 : Math.max(1, Math.min(2, z.a / 2.5)));
  const bildZ = (s: number) => Math.max(-BREITE / 2 * ks(), Math.min(BREITE / 2 * ks(), (s / halbBild()) * (BREITE / 2) * ks()));
  let modus: Modus = opts.modus;
  let ansichtId = opts.ansicht;
  let bewegt = false;

  const posen = (): Record<string, Pose> => {
    const X = xSchirm(z);
    return {
      aufbau: { az: -52, el: 20, dist: 0.5 + 0.8 * X, ziel: [X * 0.62 + 0.03, AXH - 0.01, 0] },
      messblick: { az: -68, el: 8, dist: 0.4 * Math.max(1, Math.min(2, z.a / 2.5)) + 0.05, ziel: [X, AXH, 0] },
      schema: { az: 0, el: 87, dist: 0.45 + 0.85 * X, ziel: [X / 2 + 0.03, AXH, 0] },
    };
  };
  const POSEN = posen();
  const B = baueBuehne(host, {
    label: opts.label, poses: POSEN, start: opts.ansicht, zoom: [0.2, 3],
    onBewegt: (b) => { bewegt = b; opts.onBewegt(b); }, onVerloren: opts.onVerloren,
    onTippen: (nx, ny) => tippen(nx, ny),
  });
  const { scene, camera } = B;
  B.hintergrund(FARBEN[modus].bg);

  // ---- Licht
  scene.add(new AmbientLight(0xffffff, 0.8));
  const sonne = new DirectionalLight(0xffffff, 1.0);
  sonne.position.set(-0.4, 1, 0.8);
  scene.add(sonne);

  // ---- Bank
  const metall = new MeshStandardMaterial({ color: 0x8b929c, metalness: 0.6, roughness: 0.4 });
  const dunkel = new MeshStandardMaterial({ color: 0x22262c, metalness: 0.2, roughness: 0.7 });
  const schieneMat = new MeshStandardMaterial({ color: FARBEN[modus].schiene, metalness: 0.4, roughness: 0.5 });
  const schiene = new Mesh(new BoxGeometry(1, 0.012, 0.05), schieneMat);
  scene.add(schiene);
  const fuss = (x: number, hoehe: number, mat = dunkel) => {
    const g = new Mesh(new BoxGeometry(0.03, hoehe, 0.034), mat);
    g.position.set(x, 0.012 + hoehe / 2, 0);
    scene.add(g);
    return g;
  };

  // ---- Lichtquelle: Laser (Rohr mit farbiger Kappe) oder Lampe (Gehäuse mit Linse)
  fuss(X_LASER - 0.04, AXH - 0.012 - 0.014);
  const quelle = new Group();
  quelle.position.set(X_LASER - 0.05, AXH, 0);
  scene.add(quelle);
  const rohr = new Mesh(new CylinderGeometry(0.013, 0.013, 0.1, 24), metall);
  rohr.rotation.z = Math.PI / 2;
  quelle.add(rohr);
  const kappeMat = new MeshBasicMaterial({ color: 0xff3b2a });
  const kappe = new Mesh(new CylinderGeometry(0.0125, 0.0125, 0.012, 24), kappeMat);
  kappe.rotation.z = Math.PI / 2;
  kappe.position.x = 0.05;
  quelle.add(kappe);
  const lampe = new Mesh(new BoxGeometry(0.1, 0.05, 0.05), new MeshStandardMaterial({ color: 0x6c7684, metalness: 0.3, roughness: 0.5 }));
  lampe.position.x = -0.0;
  quelle.add(lampe);
  const linse = new Mesh(new CircleGeometry(0.016, 24), new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide }));
  linse.rotation.y = Math.PI / 2;
  linse.position.x = 0.051;
  quelle.add(linse);

  // ---- Blendenrad: Scheibe mit sechs Löchern, das aktive Loch steht in der Strahlhöhe
  const RING = 0.026;
  const post = new Mesh(new BoxGeometry(0.012, AXH - RING - 0.012, 0.016), dunkel);
  post.position.set(X_BLENDE, 0.012 + (AXH - RING - 0.012) / 2, 0);
  scene.add(post);
  const rad = new Group();
  rad.position.set(X_BLENDE, AXH - RING, 0);
  scene.add(rad);
  const scheibe = new Mesh(new CylinderGeometry(0.034, 0.034, 0.007, 48), new MeshStandardMaterial({ color: 0x2c3138, metalness: 0.3, roughness: 0.6 }));
  scheibe.rotation.z = Math.PI / 2;
  rad.add(scheibe);
  const loecher: Mesh[] = [];
  for (let i = 0; i < BLENDEN.length; i++) {
    const phi = (i * 2 * Math.PI) / BLENDEN.length;
    const loch = new Mesh(new TorusGeometry(0.0042, 0.0014, 8, 20), new MeshBasicMaterial({ color: 0xb9c3cf }));
    loch.rotation.y = Math.PI / 2;
    loch.position.set(0, RING * Math.cos(phi), RING * Math.sin(phi));
    rad.add(loch);
    loecher.push(loch);
  }
  let radSoll = 0, radIst = 0;
  const radZiel = (idx: number) => -(idx * 2 * Math.PI) / BLENDEN.length;
  radSoll = radIst = radZiel(z.blende);
  rad.rotation.x = radIst;

  // ---- Schirm
  const schirmGruppe = new Group();
  scene.add(schirmGruppe);
  const rahmen = new Mesh(new BoxGeometry(0.006, HOEHE + 0.016, BREITE + 0.016), new MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.7 }));
  rahmen.position.set(0.004, AXH, 0);
  schirmGruppe.add(rahmen);
  const stiel = new Mesh(new BoxGeometry(0.03, AXH - 0.012 - HOEHE / 2 - 0.008, 0.034), dunkel);
  stiel.position.set(0.004, 0.012 + stiel.geometry.parameters.height / 2, 0);
  schirmGruppe.add(stiel);
  const tex = new CanvasTexture(Object.assign(document.createElement("canvas"), { width: TEX_B, height: TEX_H }));
  tex.colorSpace = SRGBColorSpace;
  const bildFlaeche = new Mesh(new PlaneGeometry(BREITE, HOEHE), new MeshBasicMaterial({ map: tex }));
  bildFlaeche.rotation.y = -Math.PI / 2;
  bildFlaeche.position.set(0, AXH, 0);
  schirmGruppe.add(bildFlaeche);
  const marke = new Mesh(new BoxGeometry(0.0012, HOEHE, 0.0016), new MeshBasicMaterial({ color: 0xffd23f }));
  marke.position.set(-0.002, AXH, 0);
  schirmGruppe.add(marke);
  const markenKopf = new Mesh(new CircleGeometry(0.0045, 16), new MeshBasicMaterial({ color: 0xffd23f }));
  markenKopf.rotation.y = -Math.PI / 2;
  markenKopf.position.set(-0.0025, AXH + HOEHE / 2 + 0.004, 0);
  schirmGruppe.add(markenKopf);

  const musterZeichnen = () => {
    const A = aufbau(z);
    const rgb = schirmFarben({ struktur: A.struktur, lam: A.lam, farbe: A.weiss ? undefined : farbeRgb(z), a: z.a, halb: halbBild(), n: TEX_B, proben: B.leicht ? 3 : 5 });
    const cv = tex.image as HTMLCanvasElement;
    const g = cv.getContext("2d")!;
    const bild = g.createImageData(TEX_B, TEX_H);
    for (let y = 0; y < TEX_H; y++) {
      const dy = Math.abs((y + 0.5) / TEX_H - 0.5) * 2;
      // Strahlprofil senkrecht: Linien nur im mittleren Streifen, außen weich auslaufend
      const profil = dy < 0.38 ? 1 : Math.max(0, 1 - (dy - 0.38) / 0.3) ** 2;
      for (let x = 0; x < TEX_B; x++) {
        const o = (y * TEX_B + x) * 4;
        for (let c = 0; c < 3; c++) bild.data[o + c] = Math.round(Math.min(1, [0.075, 0.08, 0.095][c]! + rgb[x * 3 + c]! * profil) * 255);
        bild.data[o + 3] = 255;
      }
    }
    g.putImageData(bild, 0, 0);
    tex.needsUpdate = true;
  };

  // ---- Strahlen
  const strahl = new Roehre(2, 0xffffff, 0.9);
  strahl.mesh.renderOrder = 2;
  scene.add(strahl.mesh);
  const POOL = 24;
  const faecher: Roehre[] = Array.from({ length: POOL }, () => { const r = new Roehre(2, 0xffffff, 0.4); scene.add(r.mesh); return r; });
  const schemaAchse = new Roehre(2, 0x6b7686, 1);
  const schemaZeiger = new Roehre(2, 0xd23b2f, 1);
  scene.add(schemaAchse.mesh, schemaZeiger.mesh);
  const flaeche: Sprite[] = [];
  const mk = (teile: TextTeil[], h: number, farbe: number) => { const s = beschriftung(teile, h); s.material.color.setHex(farbe); s.visible = false; scene.add(s); flaeche.push(s); return s; };
  const tA = mk([{ text: "a", kursiv: true }], 0.03, 0x1c2733);
  const tS = mk([{ text: "s", kursiv: true }], 0.03, 0xd23b2f);
  const tAlpha = mk([{ text: "α", kursiv: true }], 0.03, 0x1c2733);
  const tSchirm = mk([{ text: "Schirm" }], 0.026, 0x1c2733);
  const tSchirmGross = tSchirm.scale.clone();
  const tBlende = mk([{ text: "Blende" }], 0.026, 0x1c2733);

  // Beschriftung der Blende am Rad (neu gebaut, wenn sich die Stellung ändert)
  let blendeText: Sprite | null = null;
  let blendeTextKey = "";
  // Draufsicht: neben dem Rad (die Höhe sieht man von oben nicht); sonst über dem Rad, unter dem Wort „Blende“
  const blendeTextOrt = () => { if (blendeText) { const oben = ansichtId === "schema"; blendeText.position.set(X_BLENDE, AXH + (oben ? 0 : 0.07), oben ? 0.075 : 0); } };
  const blendeBeschriften = () => {
    const A = aufbau(z);
    const key = `${z.blende}|${z.b}`;
    if (key === blendeTextKey) return;
    blendeTextKey = key;
    if (blendeText) { blendeText.material.map?.dispose(); blendeText.material.dispose(); scene.remove(blendeText); }
    const bl = A.blende;
    const teile: TextTeil[] = bl.art === "gitter" ? [{ text: `${bl.linien} Linien/mm` }]
      : bl.art === "einzel" ? [{ text: "b", kursiv: true }, { text: ` = ${Math.round(z.b * 1e6)} µm` }]
        : [{ text: "g", kursiv: true }, { text: ` = ${String(bl.g * 1e3).replace(".", ",")} mm` }];
    blendeText = beschriftung(teile, 0.022);
    blendeTextOrt();
    blendeText.material.color.set(modus === "real" ? 0xd9e2ee : 0x1c2733);
    scene.add(blendeText);
  };

  // Skala des Ausschnitts unter dem Schirm: links, Mitte, rechts
  let skala: Sprite[] = [];
  let skalaKey = "";
  const skalaBeschriften = () => {
    const mm = halbBild() * 1000;
    const text = (v: number) => String(Number(v.toPrecision(3))).replace(".", ",").replace("-", "−");
    const key = text(mm) + "|" + Math.round(xSchirm(z) * 20) + "|" + modus + "|" + ansichtId;
    if (key === skalaKey) return;
    skalaKey = key;
    for (const t of skala) { t.material.map?.dispose(); t.material.dispose(); schirmGruppe.remove(t); }
    // Zahlen links und rechts innen am Rand (nicht über den Rand hinaus), „mm“ steht an der Mitte
    // mit wachsendem Abstand etwas größer, damit die Zahlen auch bei weit entferntem Schirm lesbar bleiben
    const gr = ks();
    const schemaAn = modus === "schema";
    const drauf = ansichtId === "schema";
    const ziele: [number, string, number][] = schemaAn
      ? [[-1, `−${text(mm)} mm`, 0], [0, "0", 0], [1, `${text(mm)} mm`, 0]]
      : [[0, `Ausschnitt ${text(2 * mm)} mm breit`, 0]];
    skala = ziele.map(([p, t]) => {
      const innen = schemaAn && !drauf;
      const sp = beschriftung([{ text: t }], (innen ? 0.014 : 0.022) * Math.sqrt(gr), { mess: true });
      // im Schirm-Blick hell auf der dunklen Schirmfläche, in der Draufsicht dunkel neben dem Schirm auf hellem Grund
      sp.material.color.set(schemaAn && !innen ? 0x1c2733 : 0xe3eaf2);
      // Strahlen laufen vor dem Schirm: die Zahlen bleiben trotzdem lesbar
      if (innen) { sp.material.depthTest = false; sp.renderOrder = 6; }
      // Draufsicht: neben dem Schirm (die Höhe sieht man von oben nicht); sonst unter dem Schirm
      if (schemaAn && drauf) sp.position.set(0.09 * gr, AXH, p * (BREITE / 2 - 0.008));
      else if (schemaAn) sp.position.set(-0.006, AXH - HOEHE / 2 + 0.014, p * (BREITE / 2 - 0.045));
      else if (drauf) sp.position.set(-0.004, AXH, BREITE / 2 * gr + 0.03 * Math.sqrt(gr));
      else sp.position.set(-0.004, AXH - HOEHE / 2 - 0.062 * gr, 0);
      // Im Aufbau-Blick ist der Schirm klein: die Skala wäre dort nur Gedränge, sie steht im Schirm-Blick und in der Draufsicht
      sp.visible = !(schemaAn && ansichtId === "aufbau");
      schirmGruppe.add(sp);
      return sp;
    });
  };

  const farbeRgb = (zs: InterferenzZustand): [number, number, number] => {
    const A = aufbau(zs);
    return zs.licht === 0 ? [1, 0.12, 0.06] : zs.licht === 1 ? [0.25, 1, 0.3] : zs.licht === 2 ? [0.25, 0.4, 1] : spektralRgb(A.lam1 || 550e-9);
  };

  const strahlenZeichnen = () => {
    const A = aufbau(z);
    const X = xSchirm(z);
    const f = FARBEN[modus];
    const hexLaser = A.weiss ? 0xffffff : new Color().setRGB(...farbeRgb(z)).getHex();
    const dick = modus === "schema" ? 1.7 : 1;
    kappeMat.color.setHex(A.weiss ? 0xffffff : hexLaser);
    rohr.visible = !A.weiss; kappe.visible = !A.weiss; lampe.visible = A.weiss; linse.visible = A.weiss;
    // Weißlicht: breiterer, heller Lichtweg, sonst bliebe er als dünner grauer Strich unsichtbar
    strahl.setze([X_LASER + 0.005, AXH, 0, X_BLENDE - 0.004, AXH, 0], () => (A.weiss ? 0.0026 : 0.0012) * dick);
    strahl.stil(modus === "schema" && A.weiss ? 0x8e96a2 : hexLaser, A.weiss && modus === "real" ? 1 : f.strahlA + 0.1, modus === "real");
    // Hauptstrahlen zu den Maxima (Einzelspalt: zu den Minima)
    let n = 0;
    const setze = (zS: number, farbe: number, a: number) => {
      if (n >= POOL) return;
      const r = faecher[n++]!;
      r.setze([X_BLENDE + 0.004, AXH, 0, X - 0.006, AXH, bildZ(zS)], () => 0.0005 * dick);
      r.stil(farbe, a, modus === "real");
    };
    const einzel = A.blende.art === "einzel";
    setze(0, A.weiss ? 0xffffff : hexLaser, f.strahlA * (einzel ? 0.9 : 1));
    if (A.weiss && A.blende.art !== "einzel") {
      for (const [lam, farbe] of [[650e-9, 0xff5a4a], [532e-9, 0x5aff7a], [445e-9, 0x6a8aff]] as const) {
        for (let k = 1; k <= 3; k++) {
          const sin = (k * lam) / A.gMass;
          if (sin >= 1) break;
          const s = schirmLage(sin, z.a);
          if (s > halbBild()) break;
          setze(s, farbe, f.strahlA * 0.7); setze(-s, farbe, f.strahlA * 0.7);
        }
      }
    } else if (!A.weiss) {
      for (let k = 1; k <= 7; k++) {
        const s = hauptmaximumLage(z, k);
        if (s === null || s > halbBild()) break;
        setze(s, hexLaser, f.strahlA * 0.85); setze(-s, hexLaser, f.strahlA * 0.85);
      }
    }
    for (let i = n; i < POOL; i++) faecher[i]!.mesh.visible = false;
    // Schema: Achse und Strahl zum Messpunkt
    const sx = Math.max(-K.schirmHalb, Math.min(K.schirmHalb, z.s));
    schemaAchse.setze([X_BLENDE, AXH + 0.0005, 0, X, AXH + 0.0005, 0], () => 0.0007 * dick);
    schemaZeiger.setze([X_BLENDE, AXH + 0.001, 0, X, AXH + 0.001, SC * sx], () => 0.0013 * dick);
    const schema = modus === "schema";
    schemaAchse.mesh.visible = schemaZeiger.mesh.visible = schema;
    for (const t of flaeche) t.visible = schema;
    tA.position.set((X_BLENDE + X) / 2, AXH + 0.02, -0.05);
    tS.position.set(X - 0.02, AXH + 0.02, (SC * sx) / 2 + (sx >= 0 ? 0.012 : -0.012));
    tAlpha.position.set(X_BLENDE + 0.075, AXH + 0.02, Math.sign(sx || 1) * 0.011);
    // Draufsicht von oben: Platz neben den Dingen statt darüber (die Höhe sieht man von oben nicht)
    const drauf = ansichtId === "schema";
    // im Schirm-Blick ist die Kamera nah, dort kleiner
    tSchirm.scale.copy(tSchirmGross).multiplyScalar(ansichtId === "messblick" ? 0.6 : 1);
    tSchirm.position.set(X, drauf ? AXH : AXH + HOEHE / 2 + (ansichtId === "messblick" ? 0.03 : 0.035), drauf ? -(BREITE / 2 + 0.034) : 0);
    tBlende.position.set(X_BLENDE, drauf ? AXH : AXH + 0.1, drauf ? -0.075 : 0);
    tAlpha.visible = schema && Math.abs(sx) > 0.002;
    tS.visible = schema && Math.abs(sx) > 0.002;
  };

  const anordnung = () => {
    const X = xSchirm(z);
    const lang = X + 0.14;
    schiene.scale.x = lang + 0.1;
    schiene.position.set((lang - 0.1) / 2, 0.006, 0);
    schirmGruppe.position.x = X;
    schirmGruppe.scale.set(1, 1, ks());
    marke.position.z = bildZ(z.s) / ks();
    markenKopf.position.z = marke.position.z;
    // Kamerapositionen folgen dem Schirmabstand, solange das Kind nicht selbst gedreht hat
    Object.assign(POSEN, posen());
    if (!bewegt) B.setAnsicht(ansichtId);
  };

  const farben = () => {
    const f = FARBEN[modus];
    B.hintergrund(f.bg);
    schieneMat.color.setHex(f.schiene);
    blendeTextKey = "";
    blendeBeschriften();
    if (blendeText) blendeText.material.color.set(modus === "real" ? 0xd9e2ee : 0x1c2733);
    blendeTextOrt();
  };

  let mustersatz = "";
  const zustandAnwenden = () => {
    radSoll = radZiel(z.blende);
    const satz = JSON.stringify([z.licht, z.lambdaX, z.blende, z.N, z.b, z.a, modus]);
    if (satz !== mustersatz) { mustersatz = satz; halbAus = ausschnittHalb(z); musterZeichnen(); }
    skalaBeschriften();
    anordnung();
    blendeBeschriften();
    strahlenZeichnen();
  };
  farben();
  zustandAnwenden();
  skalaBeschriften();

  // ---- Antippen des Schirms setzt den Messpunkt
  const ray = new Raycaster();
  const tippen = (nx: number, ny: number) => {
    ray.setFromCamera(new Vector2(nx, ny), camera);
    const X = xSchirm(z);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (Math.abs(d.x) < 1e-6) return;
    const t = (X - o.x) / d.x;
    if (t <= 0) return;
    const p = new Vector3().copy(o).addScaledVector(d, t);
    if (Math.abs(p.y - AXH) > HOEHE / 2 + 0.02 || Math.abs(p.z) > (BREITE / 2) * ks() + 0.01) return;
    const s = Math.max(-K.schirmHalb, Math.min(K.schirmHalb, (p.z / ((BREITE / 2) * ks())) * halbBild()));
    opts.onAendern("s", Number((Math.round(s * 1e4) / 1e4).toFixed(4)));
  };

  // ---- Zeichnen: Blendenrad dreht weich in die gewählte Stellung
  B.beiZeichnen((_alpha, dt) => {
    if (Math.abs(radSoll - radIst) > 1e-4) {
      // kürzester Weg
      const diff = ((((radSoll - radIst) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      radIst += diff * (1 - Math.exp(-dt * 8));
      rad.rotation.x = radIst;
    }
  });

  return {
    setZustand(neu: SimZustand) { z = normalisiere(neu); zustandAnwenden(); },
    setModus(m) { if (m === modus) return; modus = m; farben(); zustandAnwenden(); },
    setAnsicht(id) { ansichtId = id; bewegt = false; B.setAnsicht(id); skalaBeschriften(); blendeTextOrt(); strahlenZeichnen(); },
    zuruecksetzen() { bewegt = false; B.zuruecksetzen(); },
    dispose() {
      if (blendeText) { blendeText.material.map?.dispose(); blendeText.material.dispose(); }
      tex.dispose();
      B.dispose();
    },
  };
};
