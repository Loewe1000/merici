// Die Lichtung in 3D. Kennt keine Regeln: Der Ablauf sagt, was fliegt, spannt und reißt.
import * as THREE from "three";
import { KURVE, baueWelt, leinwand } from "../../spielwerk/welt.js";
import { FARBE, bodenlicht, eule, funkel, glas, igel, kulisse, lichtfleck, pfosten, schnarch, tierchen } from "./figuren.js";
import { baueFaeden } from "./netz.js";

const KIPP = (40 * Math.PI) / 180, // Blick 40° neben der Senkrechten
  TIEF = 1 / Math.cos(KIPP), // Der Boden ist nach hinten gestreckt: Im Bild sind die Kästchen dadurch genau quadratisch
  ANHEBEN = Math.tan(KIPP);
/** Gitterpunkt auf dem Boden */
export const ort = (x, y, h = 0) => [x, h, -y * TIEF];
/** in Höhe h, aber im Bild genau über dem Gitterpunkt */
const vor = (x, y, h) => [x, h, -y * TIEF + h * ANHEBEN];
const HOCH = 0.6; // Flughöhe der Tierchen, so hoch, dass ihr Lichthof nicht in den Boden schneidet
const zuf = (a, b) => a + (b - a) * Math.random();

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x15303a,
    umgebung: 0.22,
    sonne: { farbe: 0xc3d6ff, staerke: 1.9, ort: [-9, 15, 5] },
    licht: { oben: 0x8fb0dc, unten: 0x234a40, staerke: 1.35 },
    schatten: 15,
  });
  w.kamera.near = 60;
  w.kamera.far = 700;
  const fest = new THREE.Group(), // steht, bis sich das Feld ändert
    fluechtig = new THREE.Group(), // Lichtspuren und Wellen
    faeden = baueFaeden(w, ANHEBEN),
    vogel = eule(),
    krug = glas(),
    krugLicht = new THREE.PointLight(0xffc860, 0, 13, 1.6),
    krugHof = funkel(FARBE.gelb, 2.1, 0),
    krugBoden = bodenlicht(0xffc860, 3.4, 0);
  krugHof.position.set(0, 0.8, 0);
  krugBoden.position.set(0, 0.03, 0.3);
  krugLicht.position.set(0, 1, 0.9);
  krug.add(krugLicht, krugHof, krugBoden);
  w.szene.add(fest, fluechtig, vogel.gruppe, krug);
  let feld = null,
    tiere = [],
    igelListe = [],
    pfaehle = [],
    imKrug = 0,
    gesamt = 1,
    krugGross = 1,
    feiert = 0,
    kopfZiel = 0,
    lebt = 0; // Nummer der Lage, veraltete Bewegungen hören auf

  function baueFeld([X, Y]) {
    if (feld && feld[0] === X && feld[1] === Y) return;
    feld = [X, Y];
    while (fest.children.length) w.entsorge(fest.children[0]);
    const boden = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90, 60, 60),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    );
    const pos = boden.geometry.attributes.position,
      farben = new Float32Array(pos.count * 3),
      a = new THREE.Color(0x1d4a3e),
      b = new THREE.Color(0x2d6549),
      c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), n = 0.5 + 0.25 * Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) + 0.25 * Math.sin(y * 1.1 + x * 0.35);
      c.lerpColors(a, b, n).toArray(farben, i * 3);
    }
    boden.geometry.setAttribute("color", new THREE.BufferAttribute(farben, 3));
    boden.rotation.x = -Math.PI / 2;
    boden.position.set(X / 2, -0.02, -Y / 2);
    boden.receiveShadow = true;

    const RAND = 0.95, P = Math.min(150, 2000 / (Math.max(X, Y) + 2 * RAND));
    const bild = leinwand(Math.round((X + 2 * RAND) * P), Math.round((Y + 2 * RAND) * P), (g, B, H) => {
      const px = (x) => (x + RAND) * P, py = (y) => H - (y + RAND) * P;
      g.fillStyle = "#3f7a58";
      g.beginPath();
      g.roundRect(P * 0.12, P * 0.12, B - P * 0.24, H - P * 0.24, P * 0.5);
      g.filter = `blur(${Math.round(P * 0.07)}px)`;
      g.fill();
      g.filter = "none";
      g.lineCap = "round";
      g.strokeStyle = "rgba(216,240,222,.34)";
      g.lineWidth = P * 0.02;
      for (let x = 0; x <= X; x++) g.beginPath(), g.moveTo(px(x), py(0)), g.lineTo(px(x), py(Y)), g.stroke();
      for (let y = 0; y <= Y; y++) g.beginPath(), g.moveTo(px(0), py(y)), g.lineTo(px(X), py(y)), g.stroke();
      g.fillStyle = "rgba(232,246,228,.75)";
      for (let x = 0; x <= X; x++) for (let y = 0; y <= Y; y++) g.beginPath(), g.arc(px(x), py(y), P * 0.036, 0, 7), g.fill();
      g.strokeStyle = g.fillStyle = "#f2f3dc";
      g.lineWidth = P * 0.042;
      const pfeil = (x0, y0, x1, y1) => {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        const s = P * 0.12, q = x1 > x0;
        g.beginPath();
        if (q) g.moveTo(x1 + s, y1), g.lineTo(x1 - s, y1 - s * 0.8), g.lineTo(x1 - s, y1 + s * 0.8);
        else g.moveTo(x1, y1 - s), g.lineTo(x1 - s * 0.8, y1 + s), g.lineTo(x1 + s * 0.8, y1 + s);
        g.fill();
      };
      pfeil(px(-0.15), py(0), px(X + 0.5), py(0));
      pfeil(px(0), py(-0.15), px(0), py(Y + 0.5));
    });
    const wiese = new THREE.Mesh(
      new THREE.PlaneGeometry(X + 2 * RAND, (Y + 2 * RAND) * TIEF),
      new THREE.MeshStandardMaterial({ map: bild, transparent: true, roughness: 1 }),
    );
    wiese.rotation.x = -Math.PI / 2;
    wiese.position.set(X / 2, 0.004, (-Y / 2) * TIEF);
    wiese.receiveShadow = true;
    wiese.renderOrder = -1; // vor allen Lichtflecken, sonst übermalt sie die hinteren
    // Vorn nur Niedriges, an den Seiten und hinten Bäume. Um Krug und Eule bleibt Platz
    const frei = (x, y) => {
      if (x > -1.3 && x < X + 1.3 && y > -1.15 && y < Y + 1.05) return 0;
      if ((x > X + 0.8 && x < X + 3.7 && y > -0.6 && y < Y + 0.8) || (y > Y && y < Y + 3.3 && x > -0.5 && x < X + 1)) return 0;
      return y > Y + 3.4 || ((x < -2.2 || x > X + 4.8) && y > -2.5) ? 2 : 1;
    };
    fest.add(boden, wiese, kulisse((x, y) => ort(x, y), frei, [-13, X + 15, -4, Y + 12]));
  }

  let karte = null; // Einführung: { b, h } in Pixeln, so viel Platz bekommt die Erklärkarte neben oder über dem Feld
  function stelle(dauer = 0) {
    if (!feld) return;
    const f = r.frei(), [X, Y] = feld,
      quer = f.b / f.h > 1.12 && !(karte && f.b < 560), // am Handy steht die Karte immer über dem Feld
      max = quer ? [X + 3.35, 0.3, (-Y - 0.8) * TIEF] : [X + 0.85, 0.3, (-Y - (f.h / f.b > 1.05 ? 2.7 : 1.9)) * TIEF];
    krug.position.set(...(quer ? ort(X + 2.15, Y * 0.12 + 0.25) : ort(X - 1.1, Y + 1.35)));
    krug.scale.setScalar((krugGross = quer ? 1.12 : 0.92));
    // Solange oben rechts die Erklärkarte steht, sitzt die Eule neben dem Glas statt darüber
    vogel.gruppe.position.set(...(quer ? (karte ? ort(X + 4.2, Y * 0.36) : ort(X + 2.25, Y * 0.62)) : ort(1.1, Y + 1.5)));
    vogel.gruppe.scale.setScalar(quer ? 1.05 : 0.95);
    vogel.gruppe.rotation.y = quer ? -0.35 : 0.2;
    let oben = 4;
    if (karte && quer) max[0] = Math.max(max[0], X + 0.75 + (karte.b * (Y + 1.9)) / f.h);
    else if (karte) (max[2] = (-Y - 0.8) * TIEF), (oben = Math.min(karte.h, f.h * 0.45));
    // Sehr weit weg mit langer Brennweite: Parallelen bleiben im Bild parallel
    const hoch = Math.max((max[0] + 0.85) / f.b, (Y + 1.9) / (f.h - oben)) * r.$("bild").clientHeight;
    w.kamera.fov = (Math.atan(hoch / 2 / 280) * 360) / Math.PI;
    w.zeige({ min: [-0.85, 0, 0.85 * TIEF], max, richtung: [0, Math.cos(KIPP), Math.sin(KIPP)], rand: [oben, 6, f.b < 560 ? 14 : 6, 6] }, dauer); // am Handy sind die Zahlen unter der Achse im Verhältnis höher
  }
  r.beiMass(() => stelle());

  const krugOrt = () => krug.position.toArray();
  function krugHell() {
    const k = imKrug / gesamt;
    krugLicht.intensity = 3 + 17 * k;
    krugHof.material.opacity = imKrug ? 0.1 + 0.2 * k : 0;
    krugBoden.material.opacity = imKrug ? 0.12 + 0.4 * k : 0;
    w.himmelslicht.intensity = 1.05 + 0.75 * k;
    w.sonne.intensity = 1.55 + 0.45 * k;
  }

  let naechstesLid = 2;
  w.jeBild((dt, t) => {
    for (const q of tiere) {
      q.t.lebe(t + q.phase, q.wild);
      // hell 1: sitzt im gespannten Netz, hell −1: sitzt woanders und glimmt solange nur schwach
      q.t.hof.material.opacity += q.hell * (q.hell > 0 ? 0.4 : 0.42);
      q.t.hof.scale.setScalar(1.7 * (1 + 0.6 * Math.max(0, q.hell)));
      if (q.art === "frei") q.t.leib.position.y = 0.035 * Math.sin(t * 1.6 + q.phase * 3);
      if (q.kichert > 0) {
        q.kichert -= dt;
        q.t.leib.rotation.z = q.kichert > 0 ? 0.32 * Math.sin(t * 34 + q.phase) : 0;
        q.t.leib.position.y += q.kichert > 0 ? 0.05 * Math.abs(Math.sin(t * 17 + q.phase)) : 0;
      }
      if (q.hopst > 0) {
        // saß auf der Schnur: Sie schnellt weg, das Tierchen hüpft, schüttelt sich und bleibt
        q.hopst -= dt;
        const k = Math.min(1, 1 - q.hopst / 0.9), hoch = Math.min(1, k / 0.45);
        q.t.leib.position.y += q.hopst > 0 ? 0.34 * Math.sin(Math.PI * hoch) : 0;
        q.t.leib.rotation.z = q.hopst > 0 && k > 0.45 ? 0.3 * Math.sin((k - 0.45) * 30) * (1 - k) * 1.8 : 0;
      }
      if (q.art === "krug") {
        const a = q.phase + t * 0.35 * (q.nr % 2 ? 1 : -1) * 0.6, rad = 0.2 + 0.34 * q.lage[0];
        const k = krug.scale.x;
        q.t.gruppe.position.set(krug.position.x + Math.cos(a) * rad * k, (0.42 + q.lage[1] * 0.95 + 0.05 * Math.sin(t * 1.3 + q.phase)) * k,
          krug.position.z + Math.sin(a) * rad * k);
      }
      if (q.art === "tanz") {
        // Fest am Ende: Die Tierchen verlassen das Glas und kreisen über der Lichtung
        const s = t - feiert - q.nr * 0.07, k = Math.min(1, Math.max(0, s / 2.2)), f = k * k * (3 - 2 * k),
          a = q.phase + s * 0.55 * (q.nr % 2 ? 1 : -1);
        const [X, Y] = feld, z = ort(X / 2 + Math.cos(a) * (X / 2 + 0.6) * (0.55 + 0.45 * q.lage[0]),
          Y / 2 + Math.sin(a) * (Y / 2 + 0.3) * (0.55 + 0.45 * q.lage[0]), 1.1 + 0.4 * Math.sin(s * 1.7 + q.phase));
        const p = q.t.gruppe.position;
        p.set(q.von[0] + (z[0] - q.von[0]) * f, q.von[1] + (z[1] - q.von[1]) * f + 3.2 * Math.sin(Math.PI * k), q.von[2] + (z[2] - q.von[2]) * f);
        q.t.gruppe.scale.setScalar(q.klein + (0.95 - q.klein) * f);
      }
    }
    for (const g of igelListe) {
      if (g.form !== "schlaf") continue;
      const a = Math.sin(t * 1.5 + g.phase);
      g.i.leib.scale.set(1 + 0.02 * a, 1 + 0.05 * a, 1);
      const z = ((t * 0.32 + g.phase) % 3.2) / 1.2; // nur ab und zu schnarchen
      g.z.material.opacity = z < 1 && !w.ruhig && g.i.gruppe.visible ? 0.75 * Math.sin(Math.PI * z) : 0;
      g.z.position.set(0.32 + z * 0.16, 0.62 + z * 0.55, 0.1);
      g.z.scale.setScalar(0.16 + 0.12 * z);
    }
    naechstesLid -= dt;
    vogel.lider.visible = naechstesLid < 0.13;
    if (naechstesLid < 0) naechstesLid = zuf(2.5, 5.5);
    vogel.kopf.rotation.y += (kopfZiel - vogel.kopf.rotation.y) * Math.min(1, dt * 5);
  });

  function eulenfreude(n = 1) {
    return w.lauf(0.45 * n, (k) => {
      const s = Math.sin(k * n * Math.PI * 2);
      vogel.vogel.position.y = 0.58 + 0.16 * Math.abs(Math.sin(k * n * Math.PI));
      vogel.fluegel[0].rotation.z = -0.9 * Math.abs(s);
      vogel.fluegel[1].rotation.z = 0.9 * Math.abs(s);
    }, KURVE.gerade);
  }
  function eulensorge() {
    return w.lauf(0.8, (k) => (vogel.kopf.rotation.z = 0.35 * Math.sin(k * Math.PI)), KURVE.gerade);
  }
  function welle(p, farbe, gross) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 48),
      new THREE.MeshBasicMaterial({ color: farbe, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(p[0], 0.05, p[2]);
    fluechtig.add(m);
    void w
      .lauf(0.6, (k) => (m.scale.setScalar(0.2 + gross * k), (m.material.opacity = 0.7 * (1 - k))), KURVE.raus)
      .then(() => w.entsorge(m));
  }
  /** Lichtspur von a nach b, verblasst */
  function spur(a, b, farbe, dauer) {
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: lichtfleck(), color: farbe, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
          depthWrite: false, toneMapped: false }),
      ),
      l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    m.rotation.order = "YXZ";
    m.rotation.set(-Math.PI / 2, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0);
    fluechtig.add(m);
    void w
      .lauf(dauer * 2, (k) => {
        const f = Math.min(1, k * 2);
        m.position.set(a[0] + ((b[0] - a[0]) * f) / 2, 0.06, a[2] + ((b[2] - a[2]) * f) / 2);
        m.scale.set(Math.max(0.01, l * f * 1.3), 0.34, 1);
        m.material.opacity = k < 0.5 ? 0.7 : 1.4 * (1 - k);
      }, KURVE.gerade)
      .then(() => w.entsorge(m));
  }
  const setzeTier = (q, x, y) => q.t.gruppe.position.set(...vor(x, y, HOCH));
  const mitteVon = (ecken) => [0, 1].map((i) => ecken.reduce((s, p) => s + p[i], 0) / ecken.length);

  const s = {
    w,
    faeden,
    /** Gitterpunkt → Bildpunkt */
    schirm: (p) => w.schirm(ort(p[0], p[1])),
    /** Bildpunkt (Ereignis) → Gitterkoordinaten, nicht gerundet */
    gitter(e) {
      const p = w.aufEbene(e);
      return p && [p.x, -p.z / TIEF];
    },
    /** Platz für die Erklärkarte schaffen ({ b, h }) oder wieder hergeben (null) */
    platz(k) {
      karte = k;
      stelle();
    },
    /** Lage aufbauen. tiere: [{ nr, s, ort }], igel: [{ ort, versteckt }] */
    baue({ feld: f, wuermer, igel: gi }) {
      lebt++;
      for (const q of tiere) q.t.weg();
      for (const g of igelListe) g.i.gruppe.removeFromParent(), g.z.material.dispose();
      for (const p of pfaehle) p.g.removeFromParent();
      faeden.weg();
      for (const m of [...fluechtig.children]) w.entsorge(m);
      pfaehle = [];
      imKrug = feiert = kopfZiel = 0;
      gesamt = wuermer.length;
      krugHell();
      vogel.vogel.position.y = 0.58;
      vogel.kopf.rotation.z = 0;
      vogel.fluegel.forEach((q) => (q.rotation.z = 0));
      baueFeld(f);
      stelle();
      const meine = lebt;
      tiere = wuermer.map((v) => {
        const t = tierchen(v.s), q = { nr: v.nr, t, art: "kommt", phase: v.nr * 1.7, wild: 0, kichert: 0, hopst: 0, hell: 0, gross: 1, heim: null, lage: [Math.random(), (v.nr * 0.618) % 1],
          klein: 0.62 };
        t.leib.rotation.x = -0.6; // schaut zur Kamera hinauf
        w.szene.add(t.gruppe);
        // Der Schwarm kommt aus dem Wald
        const z = vor(...v.ort, HOCH), a = [z[0] + zuf(-2, 2), 3 + zuf(0, 2), z[2] - 8];
        t.gruppe.position.set(...a);
        void w.lauf(0.7, (k) => {
          if (meine !== lebt || q.art !== "kommt") return;
          t.gruppe.position.set(...a.map((x, i) => x + (z[i] - x) * k));
          t.gruppe.position.x += Math.sin(k * 6 + v.nr) * 0.6 * (1 - k);
          if (k === 1) q.art = "frei";
        }, KURVE.raus, w.ruhig ? 0 : 0.03 * v.nr);
        return q;
      });
      igelListe = gi.map((g, i) => {
        const f2 = igel(), z = schnarch();
        f2.gruppe.position.set(...vor(...g.ort, 0));
        f2.gruppe.position.z += 0.26; // Körpermitte im Bild auf dem Gitterpunkt
        f2.gruppe.rotation.y = ((i * 0.77) % 1.3) - 0.65;
        f2.gruppe.scale.setScalar(0.98);
        f2.gruppe.visible = !g.versteckt;
        f2.gruppe.add(z);
        w.szene.add(f2.gruppe);
        return { i: f2, z, ort: g.ort, form: "schlaf", phase: i * 1.37 };
      });
    },
    /** Pfosten setzen, verschieben, wegnehmen. liste: [{ nr, ort }] in der Reihenfolge der Ecken, zu: Schnur schließen */
    pfosten(liste, zu) {
      for (const p of [...pfaehle])
        if (!liste.some((q) => q.nr === p.nr)) {
          pfaehle.splice(pfaehle.indexOf(p), 1);
          void w.fahre(p.g, { gross: 0.01 }, 0.12).then(() => p.g.removeFromParent());
        }
      for (const q of liste) {
        let p = pfaehle.find((x) => x.nr === q.nr);
        if (!p) {
          p = { nr: q.nr, g: pfosten() };
          pfaehle.push(p);
          w.szene.add(p.g);
          p.g.position.set(...ort(...q.ort));
          const m = p.g;
          void w.lauf(0.26, (k) => (m.scale.y = 0.4 + 0.6 * k), KURVE.feder);
          welle(ort(...q.ort), FARBE.faden, 0.42);
        } else p.g.position.set(...ort(...q.ort));
        if (q.nr === liste.at(-1).nr) kopfZiel = Math.max(-0.75,
          Math.min(0.75, -Math.atan2(vogel.gruppe.position.x - q.ort[0], 5) - vogel.gruppe.rotation.y));
      }
      faeden.schnur(liste.map((q) => ort(...q.ort, 0.07)), zu);
    },
    /** Tierchen fliegen um ihren Pfeil weiter. zuege: [{ nr, nach }] */
    async ziehe(zuege, dauer) {
      const meine = lebt;
      await Promise.all(
        zuege.map(({ nr, nach }, i) => {
          const q = tiere[nr], z = vor(...nach, HOCH), a = q.t.gruppe.position.toArray();
          q.art = "frei";
          q.wild = 1;
          spur(a, z, q.t.hof.material.color, dauer);
          return w.lauf(dauer, (k) => {
            if (meine !== lebt) return;
            q.t.gruppe.position.set(...a.map((x, j) => x + (z[j] - x) * k));
            q.t.gruppe.position.y += 0.35 * Math.sin(Math.PI * k);
            q.t.leib.rotation.z = -0.3 * Math.sign(z[0] - a[0]) * Math.sin(Math.PI * k);
            if (k === 1) q.wild = 0;
          }, KURVE.sanft, w.ruhig ? 0 : 0.018 * i);
        }),
      );
    },
    spanne: (ecken, dauer) => faeden.spanne(ecken.map((p) => ort(...p, 0.07)), dauer),
    /** Neben der Schnur ist kein Platz: Tierchen rücken hinein oder hinaus. liste: [{ nr, ort, gross }] */
    async rutsche(liste, dauer) {
      const meine = lebt;
      await Promise.all(liste.map(({ nr, ort: o, gross }) => {
        const q = tiere[nr], a = q.t.gruppe.position.toArray(), z = vor(...o, HOCH);
        q.heim = a;
        q.gross = gross;
        return w.lauf(dauer, (k) => {
          if (meine !== lebt) return;
          q.t.gruppe.position.set(...a.map((x, i) => x + (z[i] - x) * k));
          q.t.leib.scale.setScalar(1 + (gross - 1) * k);
        }, KURVE.sanft);
      }));
    },
    /** Die Tierchen im gespannten Netz leuchten auf. So sieht man vor dem Zuschnappen, wer drin ist */
    leuchte(nummern) {
      const meine = lebt;
      for (const q of nummern.map((n) => tiere[n]))
        void w.lauf(0.35, (k) => {
          if (meine !== lebt || q.art !== "frei") return;
          q.hell = k;
          q.t.leib.scale.setScalar(q.gross * (1 + 0.06 * k + 0.1 * Math.sin(Math.PI * k)));
        }, KURVE.raus);
      for (const q of tiere)
        if (q.art === "frei" && !nummern.includes(q.nr)) void w.lauf(0.35, (k) => meine === lebt && (q.hell = -k), KURVE.raus);
    },
    /** Zuschnappen, Beutel zum Glas tragen, Tierchen hineinfallen lassen. rand: saßen auf der Schnur, beiJedem(i) bei jedem im Glas */
    async fange(ecken, nummern, rand, beiSchnapp, beiJedem) {
      const meine = lebt, m = mitteVon(ecken), M = ort(...m), da = nummern.map((n) => tiere[n]);
      await faeden.schnapp(void w.warte(0.15).then(() => {
        if (meine !== lebt) return;
        beiSchnapp();
        welle(M, FARBE.faden, 1.4 + 0.5 * Math.hypot(ecken[0][0] - ecken[2][0], ecken[0][1] - ecken[2][1]));
        for (const e of ecken) void w.funken(ort(...e, 0.1), [0xffefb8, 0xffd24d], { n: 5, tempo: 1.6, dauer: 0.5, groesse: 0.07, schwere: 4 });
        for (const q of da) void w.lauf(0.3, (k) => q.t.leib.scale.set(q.gross * (1 + 0.3 * Math.sin(k * 9.4) * (1 - k)),
          q.gross * (1 - 0.3 * Math.sin(k * 9.4) * (1 - k)), 1), KURVE.gerade);
      }));
      if (meine !== lebt) return;
      const G = krugOrt(), oben = [G[0], 2.75 * krug.scale.y, G[2]], R = 0.34 + 0.05 * Math.sqrt(da.length) * 1.6,
        von = da.map((q) => (q.art = "netz") && q.t.gruppe.position.clone()),
        inBeutel = da.map((_, i) => { const a = i * 2.4, d = da.length > 1 ? R * 0.5 : 0;
          return [Math.cos(a) * d, ((i % 3) - 1) * R * 0.25, Math.sin(a) * d]; });
      faeden.schnur([]);
      for (const n of rand) tiere[n].hopst = 0.9;
      // Die Schnur ist weg: Wer hinausgerückt war, kehrt auf seinen Gitterpunkt zurück
      for (const q of tiere)
        if (q.heim && q.art === "frei") {
          const a = q.t.gruppe.position.toArray(), z = q.heim;
          q.heim = null;
          void w.lauf(0.45, (k) => meine === lebt && q.t.gruppe.position.set(...a.map((x, i) => x + (z[i] - x) * k)), KURVE.sanft);
        }
      for (const q of tiere) if (q.hell < 0) void w.lauf(0.4, (k) => meine === lebt && (q.hell = k - 1), KURVE.sanft);
      for (const p of pfaehle) void w.fahre(p.g, { ort: [p.g.position.x, -0.9, p.g.position.z] }, 0.3, KURVE.rein);
      const bahn = (k) => {
        const h = Math.min(1, k / 0.45), f = Math.max(0, (k - 0.36) / 0.64), g = f * f * (3 - 2 * f);
        return [M[0] + (oben[0] - M[0]) * g, 0.35 + 0.65 * h + (oben[1] - 1) * g + 1.1 * Math.sin(Math.PI * g), M[2] + (oben[2] - M[2]) * g];
      };
      void w.lauf(0.95, (k) => {
        if (meine !== lebt) return;
        const b = bahn(k), h = KURVE.sanft(Math.min(1, k / 0.45));
        da.forEach((q, i) => {
          q.t.gruppe.position.set(...von[i].toArray().map((x, j) => x + (b[j] + inBeutel[i][j] - x) * h));
          q.t.gruppe.scale.setScalar(1 - 0.38 * h);
        });
      }, KURVE.gerade);
      await faeden.beutel(da.length ? R : 0.2, bahn, 0.95);
      if (meine !== lebt) return;
      faeden.weg();
      void w.funken(oben, [0xffefb8], { n: 8, tempo: 1.2, dauer: 0.45, groesse: 0.06, schwere: 3 });
      for (const [i, q] of da.entries()) {
        const a = q.t.gruppe.position.clone();
        void w.lauf(0.3, (k) => {
          if (meine !== lebt) return;
          const zy = (0.42 + q.lage[1] * 0.95) * krug.scale.y;
          q.t.gruppe.position.set(a.x + (G[0] - a.x) * Math.min(1, k * 1.8), a.y + (zy - a.y) * k, a.z + (G[2] - a.z) * Math.min(1, k * 1.8));
          if (k === 1) {
            q.art = "krug";
            q.hell = 0;
            q.t.leib.scale.setScalar(1);
            imKrug++;
            krugHell();
            beiJedem(i);
            void w.lauf(0.25, (z) => krug.scale.setScalar(krugGross * (1 + 0.05 * Math.sin(Math.PI * z))), KURVE.gerade);
          }
        }, KURVE.rein);
        await w.warte(0.11);
      }
      await w.warte(0.22);
      if (meine === lebt && da.length > 1) void eulenfreude(Math.min(2, Math.floor(da.length / 2)));
    },
    async verheddere(ecken) {
      const meine = lebt;
      void eulensorge();
      await w.warte(0.12);
      if (meine !== lebt) return;
      for (const q of tiere) if (q.art === "frei") q.kichert = 0.9 + Math.random() * 0.4;
      await faeden.verheddere(0.75);
    },
    /** Igel nr wacht auf, rollt sich ein und reißt das Netz */
    async wecke(nr, p) {
      const meine = lebt, g = igelListe[nr], q = g.i;
      if (!q.gruppe.visible) {
        q.gruppe.visible = true;
        void w.funken(ort(...p, 0.2), [0x4c9a78, 0x8a6a3c, 0xb98a4a], { n: 16, tempo: 2.4, dauer: 0.7, groesse: 0.14 });
      }
      g.form = "wach";
      g.z.material.opacity = 0;
      q.leib.scale.set(1, 1, 1);
      q.zeige("wach");
      await w.lauf(0.3, (k) => (q.leib.position.y = 0.5 * Math.sin(Math.PI * k)), KURVE.gerade);
      if (meine !== lebt) return;
      q.zeige("kugel");
      void eulensorge();
      void w.lauf(0.65, (k) => {
        q.leib.rotation.x = k * 12;
        q.leib.position.y = 0.36 + 0.55 * Math.sin(Math.PI * k);
      }, KURVE.gerade);
      await faeden.reisse(ort(...p), 0.65);
      if (meine !== lebt) return;
      q.leib.rotation.x = 0;
      q.zeige("wach");
      void w.warte(2.2).then(() => {
        if (meine !== lebt) return;
        q.zeige("schlaf");
        g.form = "schlaf";
      });
    },
    /** Schlussbild: Alle fliegen wieder frei */
    feier() {
      feiert = w.zeit();
      for (const q of tiere) if (q.art === "krug") (q.von = q.t.gruppe.position.toArray()), (q.art = "tanz"), (q.wild = 0.3);
      krugHof.material.opacity = 0.12;
      void eulenfreude(4);
      for (let i = 0; i < 3; i++) void w.warte(0.25 * i).then(() => w.funken([krug.position.x, 2.2, krug.position.z],
        [0xffefb8, 0xffd24d, 0x8cc9ff], { n: 26, tempo: 3.4, dauer: 1.3, groesse: 0.09, schwere: 4 }));
    },
    beende: () => w.beende(),
  };
  return s;
}
