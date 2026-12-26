// 3D-Bühne (three.js): Licht, Kamera, die ein Stück Welt genau in die freie Fläche setzt, Bewegungen, Funken, Antippen.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { pausiert } from "./pause.js";

const sanft = (t) => t * t * (3 - 2 * t);
/** Kurven für Bewegungen, 0 bis 1 */
export const KURVE = {
  sanft,
  gerade: (t) => t,
  raus: (t) => 1 - (1 - t) ** 3,
  rein: (t) => t ** 3,
  feder: (t) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t) * Math.cos(t * 13)),
  huepf: (t) => (t < 0.7 ? (t / 0.7) ** 2 : 1 - 0.18 * Math.sin(((t - 0.7) / 0.3) * Math.PI)),
};

/**
 * r: Rahmen. o: { himmel (Farbe), umgebung (0 bis 1, weiches Raumlicht), sonne: { farbe, staerke, ort }, licht: { oben, unten, staerke }, schatten (halbe Breite des Schattenfelds), oeffnung (Grad), nebel: { farbe, von, bis, relativ (von und bis als Vielfache des Kameraabstands) } }
 */
export function baueWelt(r, o = {}) {
  const canvas = r.$("bild"),
    re = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: import.meta.env.DEV }),
    szene = new THREE.Scene(),
    kamera = new THREE.PerspectiveCamera(o.oeffnung ?? 24, 1, 0.5, 400);
  re.shadowMap.enabled = true;
  re.shadowMap.type = THREE.PCFSoftShadowMap;
  re.toneMapping = THREE.ACESFilmicToneMapping;
  re.toneMappingExposure = 1;
  szene.background = new THREE.Color(o.himmel ?? 0x9fd0dd);
  if (o.nebel) szene.fog = new THREE.Fog(o.nebel.farbe, o.nebel.von, o.nebel.bis);
  const pm = new THREE.PMREMGenerator(re),
    raum = new RoomEnvironment();
  szene.environment = pm.fromScene(raum, 0.04).texture;
  szene.environmentIntensity = o.umgebung ?? 0.3;
  raum.dispose();
  pm.dispose();
  const sonne = new THREE.DirectionalLight(o.sonne?.farbe ?? 0xffeccb, o.sonne?.staerke ?? 2.3),
    S = o.schatten ?? 14;
  sonne.position.set(...(o.sonne?.ort ?? [-8, 16, 10]));
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 80 });
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.05;
  const himmelslicht = new THREE.HemisphereLight(o.licht?.oben ?? 0xfff4e0, o.licht?.unten ?? 0x8a7355, o.licht?.staerke ?? 0.9);
  szene.add(sonne, sonne.target, himmelslicht);

  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches,
    laeufe = new Set(), // laufende Bewegungen
    jeBild = new Set();
  let blick = null,
    raffer = 1,
    zeit = 0,
    alt = performance.now(),
    bild = 0,
    groesse = "",
    weg = false;
  const gehalten = new Set(); // übersetzte Grafikprogramme: three wirft sie sonst weg und übersetzt sie beim nächsten Funken neu

  const w = {
    THREE,
    szene,
    kamera,
    renderer: re,
    sonne,
    himmelslicht,
    /** Kind möchte weniger Bewegung: Deko weglassen, Spielzüge kürzer */
    ruhig,
    zeit: () => zeit,
    /** tu(dt, zeit) in jedem Bild; gibt eine Funktion zum Abmelden zurück */
    jeBild(tu) {
      jeBild.add(tu);
      return () => jeBild.delete(tu);
    },
    /** tu(k) mit k von 0 bis 1 über `dauer` Sekunden. Versprechen am Ende. */
    lauf: (dauer, tu, kurve = sanft, nach = 0, bleibt = false) =>
      new Promise((fertig) => {
        if (dauer + nach <= 0) return tu(1), fertig();
        laeufe.add({ t: -nach, dauer, tu, kurve, fertig, bleibt });
      }),
    /** Bricht alle laufenden Bewegungen ab (Levelwechsel). Ihre Versprechen enden nie, wartende Abläufe laufen also nicht weiter */
    stopp() {
      for (const l of [...laeufe]) if (!l.bleibt) laeufe.delete(l);
    },
    warte: (s) => w.lauf(s, () => {}),
    /** Objekt hinbewegen: { ort: [x,y,z], dreh: [x,y,z], gross: Zahl oder [x,y,z], bogen: Höhe des Sprungs } */
    fahre(ding, ziel, dauer = 0.5, kurve = sanft, nach = 0) {
      let a = null;
      return w.lauf(
        dauer,
        (k) => {
          a ??= { p: ding.position.clone(), r: ding.rotation.toArray(), s: ding.scale.clone() };
          const misch = (x, y) => x + (y - x) * k;
          if (ziel.ort) ding.position.set(...ziel.ort.map((z, i) => misch(a.p.getComponent(i), z)));
          if (ziel.bogen) ding.position.y += ziel.bogen * 4 * k * (1 - k);
          if (ziel.dreh) ding.rotation.set(...ziel.dreh.map((z, i) => misch(a.r[i], z)));
          if (ziel.gross !== undefined) {
            const g = typeof ziel.gross === "number" ? [ziel.gross, ziel.gross, ziel.gross] : ziel.gross;
            ding.scale.set(...g.map((z, i) => misch(a.s.getComponent(i), z)));
          }
        },
        kurve,
        nach,
      );
    },
    /**
     * Setzt den Quader min..max möglichst groß in die freie Fläche. richtung: von der Mitte zur Kamera.
     * rand in Pixeln (Zahl oder [oben, rechts, unten, links]). dauer > 0 fährt weich hin.
     */
    zeige({ min, max, richtung = [0, 0.6, 1], rand = 14 }, dauer = 0) {
      const neu = { min: [...min], max: [...max], ri: [...richtung], rand: typeof rand === "number" ? [rand, rand, rand, rand] : rand };
      if (!blick || !dauer) {
        blick = neu;
        return stelle(), Promise.resolve();
      }
      const von = blick,
        m = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
      return w.lauf(dauer, (k) => {
        blick = { min: m(von.min, neu.min, k), max: m(von.max, neu.max, k), ri: m(von.ri, neu.ri, k), rand: m(von.rand, neu.rand, k) };
        stelle();
      });
    },
    /** Weltpunkt → { x, y } in Pixeln der Bühne */
    schirm(p) {
      const q = (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).project(kamera);
      return { x: ((q.x + 1) / 2) * canvas.clientWidth, y: ((1 - q.y) / 2) * canvas.clientHeight };
    },
    /** Pixel je Welteinheit am Punkt p */
    massstab(p = [0, 0, 0]) {
      const v = new THREE.Vector3(...p),
        re2 = new THREE.Vector3(1, 0, 0).applyQuaternion(kamera.quaternion);
      const a = w.schirm(v),
        b = w.schirm(v.clone().add(re2));
      return Math.hypot(a.x - b.x, a.y - b.y);
    },
    /** Strahl unter dem Zeiger (Ereignis) */
    strahl(e) {
      const q = canvas.getBoundingClientRect();
      taster.setFromCamera(new THREE.Vector2(((e.clientX - q.left) / q.width) * 2 - 1, 1 - ((e.clientY - q.top) / q.height) * 2), kamera);
      return taster;
    },
    /** erstes getroffenes Ding aus der Liste: { ding (aus der Liste), punkt } oder null. Unsichtbare Trefferflächen: Material mit visible: false */
    treffer(e, dinge) {
      for (const t of w.strahl(e).intersectObjects(dinge, true)) {
        let d = t.object;
        while (d && !dinge.includes(d)) d = d.parent;
        if (d) return { ding: d, punkt: t.point };
      }
      return null;
    },
    /** Punkt unter dem Zeiger auf einer Ebene: Normale und Abstand wie THREE.Plane. Vorgabe: waagerecht in Höhe `hoehe` */
    aufEbene(e, hoehe = 0, normale = [0, 1, 0]) {
      return w.strahl(e).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(...normale), -hoehe), new THREE.Vector3());
    },
    /** Funken, Konfetti, Tropfen: ort [x,y,z], farben, { n, tempo, dauer, groesse, schwere } */
    funken(ort, farben, { n = 24, tempo = 4, dauer = 1, groesse = 0.12, schwere = 9, hoch = 0.6 } = {}) {
      const netz = new THREE.InstancedMesh(new THREE.PlaneGeometry(groesse, groesse), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n),
        f = new THREE.Color(),
        d = new THREE.Object3D();
      netz.frustumCulled = false;
      const st = Array.from({ length: n }, (_, i) => {
        netz.setColorAt(i, f.set(farben[i % farben.length]));
        const a = Math.random() * 7,
          z = (Math.random() * 2 - 1) * 0.8;
        return { v: [Math.cos(a) * tempo * Math.random(), tempo * (hoch + Math.random() * 0.6), z * tempo], r: [Math.random() * 7, Math.random() * 7, Math.random() * 12 - 6] };
      });
      szene.add(netz);
      return w
        .lauf(
          dauer,
          (k) => {
            const t = k * dauer;
            st.forEach((s, i) => {
              d.position.set(ort[0] + s.v[0] * t, ort[1] + s.v[1] * t - (schwere / 2) * t * t, ort[2] + s.v[2] * t);
              d.rotation.set(s.r[0] + s.r[2] * t, s.r[1] + s.r[2] * t, 0);
              d.scale.setScalar(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
              d.updateMatrix();
              netz.setMatrixAt(i, d.matrix);
            });
            netz.instanceMatrix.needsUpdate = true;
          },
          KURVE.gerade,
          0,
          true,
        )
        .then(() => entsorge(netz));
    },
    /** nur für Prüfungen: Zeit schneller laufen lassen */
    raffer(x) {
      raffer = x;
    },
    entsorge,
    beende() {
      weg = true;
      cancelAnimationFrame(bild);
      laeufe.clear();
      jeBild.clear();
      szene.traverse(raeume);
      szene.environment?.dispose();
      szene.background?.dispose?.();
      for (const p of gehalten) if (--p.usedTimes === 0) p.destroy();
      re.dispose();
    },
  };
  const taster = new THREE.Raycaster();

  function raeume(d) {
    d.geometry?.dispose();
    for (const m of [d.material ?? []].flat()) {
      for (const t of Object.values(m)) if (t?.isTexture) t.dispose();
      m.dispose();
    }
  }
  /** Ding aus der Szene nehmen und Speicher freigeben. Geteilte Materialien baut three beim nächsten Bild von selbst neu auf. */
  function entsorge(d) {
    d.removeFromParent();
    d.traverse(raeume);
  }
  function stelle() {
    const B = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!blick || !B || !H) return;
    const f = r.frei(),
      [oben, rr, ru, rl] = blick.rand,
      ro = Math.min(oben, Math.max(4, f.h * 0.55 - ru)), // Platz für die Karte nimmt der Szene höchstens die halbe Höhe
      F = { x: f.x + rl, y: f.y + ro, b: Math.max(40, f.b - rl - rr), h: Math.max(40, f.h - ro - ru) };
    const mitte = new THREE.Vector3(...blick.min).add(new THREE.Vector3(...blick.max)).multiplyScalar(0.5),
      ri = new THREE.Vector3(...blick.ri).normalize(),
      ecken = [];
    for (const x of [blick.min[0], blick.max[0]]) for (const y of [blick.min[1], blick.max[1]]) for (const z of [blick.min[2], blick.max[2]]) ecken.push(new THREE.Vector3(x, y, z));
    kamera.clearViewOffset();
    kamera.aspect = B / H;
    kamera.updateProjectionMatrix();
    const messe = (d) => {
      kamera.position.copy(mitte).addScaledVector(ri, d);
      kamera.lookAt(mitte);
      kamera.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      const q = new THREE.Vector3();
      for (const e of ecken) {
        q.copy(e).applyMatrix4(kamera.matrixWorldInverse);
        if (q.z > -kamera.near) return null; // Kamera steckt im Quader
        q.applyMatrix4(kamera.projectionMatrix);
        const x = ((q.x + 1) / 2) * B, y = ((1 - q.y) / 2) * H;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    };
    let nah = 0.5,
      fern = 380;
    for (let i = 0; i < 26; i++) {
      const d = (nah + fern) / 2,
        m = messe(d);
      if (m && m.x1 - m.x0 <= F.b && m.y1 - m.y0 <= F.h) fern = d;
      else nah = d;
    }
    const m = messe(fern) ?? { x0: 0, x1: B, y0: 0, y1: H };
    if (o.nebel?.relativ) Object.assign(szene.fog, { near: fern * o.nebel.von, far: fern * o.nebel.bis });
    kamera.setViewOffset(B, H, (m.x0 + m.x1) / 2 - (F.x + F.b / 2), (m.y0 + m.y1) / 2 - (F.y + F.h / 2), B, H);
    kamera.updateMatrixWorld();
  }
  r.beiMass(() => {
    const B = canvas.clientWidth,
      H = canvas.clientHeight;
    if (!B || !H || weg) return;
    // Nur wenn nötig: Jedes Setzen legt den Bildspeicher neu an, auf dem iPad ruckelte es sonst bei jedem neuen Text
    const d = Math.min(devicePixelRatio, 2), neu = [B, H, d].join();
    if (neu !== groesse) {
      groesse = neu;
      re.setDrawingBufferSize(B, H, d);
    }
    stelle();
  });
  function male(jetzt) {
    if (weg) return;
    bild = requestAnimationFrame(male);
    const dt = Math.min(0.05, (jetzt - alt) / 1000) * raffer; // nach einer Pause nicht springen
    alt = jetzt;
    if (pausiert()) return re.render(szene, kamera);
    zeit += dt;
    for (const l of [...laeufe]) {
      l.t += dt;
      if (l.t < 0) continue;
      const k = Math.min(1, l.dauer ? l.t / l.dauer : 1);
      l.tu(k === 1 ? 1 : l.kurve(k));
      if (k === 1) {
        laeufe.delete(l);
        l.fertig();
      }
    }
    for (const tu of jeBild) tu(dt, zeit);
    re.render(szene, kamera);
    if (re.info.programs.length !== gehalten.size) for (const p of re.info.programs) if (!gehalten.has(p)) gehalten.add(p), p.usedTimes++;
  }
  void w.funken([0, -9999, 0], [0xffffff], { n: 1, dauer: 0.01 }); // einmal vorab übersetzen, nicht mitten im Spiel
  bild = requestAnimationFrame(male);
  return w;
}

/** mattes Material */
export const matt = (farbe, rau = 0.8, mehr = {}) => new THREE.MeshStandardMaterial({ color: farbe, roughness: rau, ...mehr });
/** Zeichnung als Textur: tu(g, b, h) malt auf eine Leinwand */
export function leinwand(b, h, tu) {
  const c = document.createElement("canvas");
  c.width = b;
  c.height = h;
  tu(c.getContext("2d"), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
