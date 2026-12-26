// 3D-Bühne: Garten von oben, Strahlen, Wasser, nasse Flächen, Geodreieck. Kennt keine Regeln, nur Winkel und Orte.
import * as THREE from "three";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { baueBlume, baueFalter, baueHahn, baueKatze, baueSprenger } from "./figuren.js";
import { baueGarten, baueMauern } from "./garten.js";
import { FELD, reicht } from "./regeln.js";

export const FARBEN = [0xc23b1e, 0x6a35a8, 0x0b5f86];
const GRAD = Math.PI / 180, ZWEI = 2 * Math.PI;
const flach = (farbe, o = {}) => new THREE.MeshBasicMaterial({ color: farbe, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  toneMapped: false, ...o });

/** Band der Breite b durch Punkte [x, z] */
function band(p, b) {
  const P = [], I = [];
  p.forEach((q, i) => {
    const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    P.push(q[0] + (n[0] * b) / 2, 0, q[1] + (n[1] * b) / 2, q[0] - (n[0] * b) / 2, 0, q[1] - (n[1] * b) / 2);
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
}
const kreisbogen = (r, von, bis, n = 40) => Array.from({ length: n + 1 },
  (_, i) => { const w = (von + ((bis - von) * i) / n) * GRAD; return [Math.cos(w) * r, -Math.sin(w) * r]; });

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x6aa341, umgebung: 0.34, schatten: 11, oeffnung: 20,
    sonne: { farbe: 0xffe2b0, staerke: 2.7, ort: [-9, 15, -7] }, licht: { oben: 0xfff6e2, unten: 0x88a060, staerke: 1.05 },
  });
  w.szene.add(baueGarten());
  const buehne = new THREE.Group(); // alles, was zum Level gehört
  w.szene.add(buehne);
  let lage = null, blumen = [], katzen = [], haehne = [], sprenger = [], spuren = [], geo = null, geoAn = null, lauf = 0, feiert = false, falter = [];

  /** Der ganze Garten. um: dazu ein Kreis [x, y, r], in jeder Richtung ganz im Bild (das Geodreieck) */
  let aufFahrt = () => {}, gezeigt = "";
  function ausschnitt(dauer = 0, um = null) {
    const x = FELD.b / 2 + 0.1, z = FELD.h / 2 + 0.1, [a, b, d] = um ?? [0, 0, 0];
    const min = [Math.min(-x, a - d), 0, Math.min(-z, -b - d)], max = [Math.max(x, a + d), 0.05, Math.max(z, -b + d)], neu = min + "," + max;
    if (dauer && neu === gezeigt) return;
    gezeigt = neu;
    void w.zeige({ min, max, richtung: [0, 1, 0.14], rand: 6 }, dauer);
    if (dauer) void w.lauf(dauer, () => aufFahrt());
  }
  ausschnitt();

  // ---------- Wasser ----------
  const N = 1100, R = 260, D = new THREE.Object3D();
  const tropfen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), flach(0xdaf3ff, { opacity: 0.8 }), N);
  const ringe = new THREE.InstancedMesh(new THREE.RingGeometry(0.06, 0.073, 16).rotateX(-Math.PI / 2), flach(0xe8f8ff, { opacity: 0.4 }), R);
  const T = Array.from({ length: N }, () => null), G = Array.from({ length: R }, () => null);
  let tn = 0, gn = 0;
  for (const m of [tropfen, ringe]) (m.frustumCulled = false), (m.renderOrder = 9), w.szene.add(m);
  const leer = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N; i++) tropfen.setMatrixAt(i, leer);
  for (let i = 0; i < R; i++) ringe.setMatrixAt(i, leer);
  /** Strahl aus m in Richtung g (Grad), reicht bis weit */
  function spruehe(m, g, weit, dt) {
    const n = Math.min(40, Math.round((w.ruhig ? 200 : 760) * dt + Math.random()));
    for (let i = 0; i < n; i++) {
      const art = Math.random(), k = art < 0.5 ? 0.86 + 0.13 * Math.random() : art < 0.8 ? 0.5 + 0.2 * Math.random() : 0.16 + 0.25 * Math.random();
      const a = (g + (Math.random() - 0.5) * 3.2) * GRAD, l = weit * k;
      T[tn] = { x: m[0], z: -m[1], dx: Math.cos(a) * l, dz: -Math.sin(a) * l, h: 0.25 + l * 0.2, t: -Math.random() * dt,
        d: 0.22 + Math.sqrt(l) * 0.13, g: 0.45 + Math.random() ** 2 * 1.3 };
      tn = (tn + 1) % N;
    }
  }
  w.jeBild((dt) => {
    for (let i = 0; i < N; i++) {
      const q = T[i];
      if (!q) continue;
      q.t += dt;
      const k = Math.max(0, q.t / q.d);
      if (k >= 1) {
        T[i] = null;
        tropfen.setMatrixAt(i, leer);
        if (Math.random() < 0.3) { G[gn] = { x: q.x + q.dx, z: q.z + q.dz, t: 0 }; gn = (gn + 1) % R; }
        continue;
      }
      D.position.set(q.x + q.dx * k, 0.34 * (1 - k) + q.h * 4 * k * (1 - k) * 0.5, q.z + q.dz * k);
      D.rotation.set(0, Math.atan2(-q.dz, q.dx), 0);
      D.scale.set(q.g * 2.1, q.g, q.g);
      D.updateMatrix();
      tropfen.setMatrixAt(i, D.matrix);
    }
    for (let i = 0; i < R; i++) {
      const q = G[i];
      if (!q) continue;
      q.t += dt / 0.4;
      if (q.t >= 1) { G[i] = null; ringe.setMatrixAt(i, leer); continue; }
      D.position.set(q.x, 0.03, q.z);
      D.rotation.set(0, 0, 0);
      D.scale.setScalar((0.3 + q.t * 1.1) * (1 - q.t * q.t * 0.4));
      D.updateMatrix();
      ringe.setMatrixAt(i, D.matrix);
    }
    tropfen.instanceMatrix.needsUpdate = ringe.instanceMatrix.needsUpdate = true;
  });
  /** Regenbogen im Sprühnebel: ein Stück Kreisring hinter dem Strahl */
  const bogentextur = leinwand(256, 8, (g, B, H) => {
    const v = g.createLinearGradient(0, 0, B, 0);
    ["#0000", "#b48ae000", "#8a7ae0", "#5aa6ee", "#6fd48a", "#f6e36a", "#f6a94e", "#ee6a5a", "#ee6a5a00",
      "#0000"].forEach((c, i) => v.addColorStop(i / 9, c));
    g.fillStyle = v;
    g.fillRect(0, 0, B, H);
  });
  function regenbogen() {
    const n = 26, P = [], U = [], F = [], I = [];
    for (let i = 0; i <= n; i++) {
      const a = (-i / n) * 46 * GRAD, s = Math.sin((i / n) * Math.PI);
      for (const [q, u] of [[0.52, 0], [0.8, 1]]) P.push(Math.cos(a) * q, 0, -Math.sin(a) * q), U.push(u, 0.5), F.push(1, 1, 1, s);
      if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(F, 4));
    g.setIndex(I);
    const m = new THREE.Mesh(g, flach(0xffffff, { map: bogentextur, vertexColors: true, opacity: 0 }));
    m.position.y = 0.75;
    m.renderOrder = 10;
    return m;
  }

  // ---------- Aufbau ----------
  function halt() {
    lauf++;
    w.stopp();
    feiert = false;
    for (let i = 0; i < N; i++) (T[i] = null), tropfen.setMatrixAt(i, leer);
    for (let i = 0; i < R; i++) (G[i] = null), ringe.setMatrixAt(i, leer);
    licht(0);
  }
  function baue(neu) {
    halt();
    ausschnitt();
    lage = neu;
    for (const k of [...buehne.children]) w.entsorge(k);
    geo = geoAn = null;
    falter = [];
    spuren = [];
    const setze = (g, p) => (g.position.set(p[0], 0, -p[1]), buehne.add(g));
    blumen = lage.blumen.map((p, i) => { const b = baueBlume((i * 2 + Math.round(Math.abs(p[0]) * 3)) % 5); setze(b.gruppe, p);
      b.gruppe.rotation.y = i; return b; });
    katzen = lage.katzen.map((p, i) => { const k = baueKatze(i); setze(k.gruppe, p); return k; });
    haehne = lage.anschluesse.map((p) => { const h = baueHahn(); setze(h.gruppe, p); return h; });
    if (lage.mauern?.length) buehne.add(baueMauern(lage.mauern));
    sprenger = Array.from({ length: lage.sprenger }, (_, i) => {
      const s = baueSprenger(FARBEN[i]), strahl = new THREE.Group(), bogen = regenbogen();
      buehne.add(s.gruppe, strahl, bogen);
      return { ...s, strahl, bogen, r: 0, g: 0 };
    });
  }

  // ---------- Startschenkel ----------
  /** Strahl mit Meterstrichen, Griff am Ende und kleinem Pfeil für den Drehsinn */
  function maleStrahl(s, i, rr, an) {
    for (const k of [...s.strahl.children]) w.entsorge(k);
    const f = FARBEN[i], teil = (geom, farbe, y, o) => { const m = new THREE.Mesh(geom, flach(farbe, o)); m.position.y = y; m.renderOrder = 4;
      s.strahl.add(m); return m; };
    const kraft = an ? 1 : 0.6;
    teil(band([[0.2, 0], [rr, 0]], an ? 0.15 : 0.11), 0xfffdf4, 0.03, { opacity: kraft });
    teil(band([[0.2, 0], [rr, 0]], an ? 0.075 : 0.06), f, 0.034, { opacity: kraft });
    for (let m = 1; m <= rr + 0.01; m++) {
      teil(band([[m, -0.17], [m, 0.17]], 0.12), 0xfffdf4, 0.031, { opacity: kraft });
      teil(band([[m, -0.14], [m, 0.14]], 0.06), f, 0.035, { opacity: kraft });
    }
    if (an) {
      teil(new THREE.CircleGeometry(0.19, 28).rotateX(-Math.PI / 2).translate(rr, 0, 0), 0xfffdf4, 0.036);
      teil(new THREE.CircleGeometry(0.12, 24).rotateX(-Math.PI / 2).translate(rr, 0, 0), f, 0.038);
      const R0 = 0.78, e = 34 * GRAD, sp = [Math.cos(e) * R0, -Math.sin(e) * R0], v = [-Math.sin(e), -Math.cos(e)], q = [Math.cos(e), -Math.sin(e)];
      teil(band(kreisbogen(R0, 6, 30, 12), 0.055), f, 0.034);
      const spitze = new THREE.BufferGeometry();
      spitze.setAttribute("position", new THREE.Float32BufferAttribute([sp[0] + v[0] * 0.13, 0, sp[1] + v[1] * 0.13,
        sp[0] + q[0] * 0.11 - v[0] * 0.05, 0, sp[1] + q[1] * 0.11 - v[1] * 0.05, sp[0] - q[0] * 0.11 - v[0] * 0.05, 0,
        sp[1] - q[1] * 0.11 - v[1] * 0.05], 3));
      teil(spitze, f, 0.034);
    }
    s.malen = rr + "," + an;
  }
  /** Sprenger und Strahlen nach dem Zug stellen */
  function stelle(zug, aktiv) {
    zug.forEach((z, i) => {
      const s = sprenger[i], m = lage.anschluesse[z.an];
      s.gruppe.position.set(m[0], 0.02, -m[1]);
      s.strahl.position.set(m[0], 0, -m[1]);
      s.strahl.rotation.y = s.kopf.rotation.y = z.start * GRAD;
      s.strahl.visible = aktiv >= 0;
      if (s.malen !== z.r + "," + (i === aktiv)) maleStrahl(s, i, z.r, i === aktiv);
    });
    haehne.forEach((h, i) => (h.rad.visible = !zug.some((z) => z.an === i)));
    if (geo && geoAn !== null) {
      const z = zug[geoAn], m = lage.anschluesse[z.an];
      geo.position.set(m[0], 0.06, -m[1]);
      geo.rotation.y = z.start * GRAD;
      ausschnitt(0.35, [...m, geoWeit]);
    }
  }

  // ---------- Geodreieck ----------
  const PX = 200, GW = 4.7; // Pixel je Meter, halbe Breite der Zeichnung (die feinen Linien reichen über das Dreieck hinaus)
  let geoWeit = 0;
  function maleGeodreieck() {
    const klein = w.massstab() < 62, // am Handy größere Zahlen, dafür nur alle 30°
      R0 = klein ? 2.35 : 2.55, GH = R0 * Math.SQRT2 + 0.14; // Halbmesser der Skala, halbe lange Seite
    geoWeit = R0 + 0.2;
    return leinwand(2 * GW * PX, (GW + 0.1) * PX, (g, B, H) => {
      const P = (x, y) => [B / 2 + x * PX, H - (y + 0.1) * PX], pol = (d, a) => P(Math.cos(a * GRAD) * d, Math.sin(a * GRAD) * d);
      const strich = (a, b, d, f) => { g.lineWidth = d; g.strokeStyle = f; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
      const T = "#0f3f35", kante = (a) => GH / (Math.abs(Math.cos(a * GRAD)) + Math.sin(a * GRAD));
      for (let a = 10; a < 180; a += 10) if (!klein || a % 30 === 0) strich(pol(kante(a), a), pol(GW - 0.05, a), 5, "rgba(253,250,240,0.6)");
      g.beginPath();
      g.moveTo(...P(-GH, 0)); g.lineTo(...P(GH, 0)); g.lineTo(...P(0, GH)); g.closePath();
      g.fillStyle = "rgba(236,250,244,0.55)";
      g.fill();
      g.lineWidth = 8; g.lineJoin = "round"; g.strokeStyle = "rgba(25,80,68,0.95)"; g.stroke();
      for (let a = 1; a < 180; a++) {
        const zehn = a % 10 === 0, fuenf = a % 5 === 0;
        if (klein && !fuenf) continue;
        strich(pol(R0, a), pol(R0 - (zehn ? 0.17 : fuenf ? 0.13 : 0.08), a), zehn ? 6 : fuenf ? 4 : 2.2, T);
        if (zehn) strich(pol(R0, a), pol(kante(a) - 0.03, a), 3, "rgba(15,63,53,0.5)");
      }
      strich(pol(0.5, 90), pol(klein ? 1.2 : 1.7, 90), 3, "rgba(15,63,53,0.6)");
      g.lineWidth = 2.5; g.strokeStyle = T;
      g.beginPath(); g.arc(...P(0, 0), R0 * PX, Math.PI, 0); g.stroke();
      g.textAlign = "center"; g.textBaseline = "middle";
      const reihe = (d, gr, farbe, zahl, schritt) => {
        for (let a = 0; a <= 180; a += schritt) {
          if (zahl(a) === 180) continue; // dort steht schon die 0 der anderen Skala
          const am = (gr * 0.42) / d / GRAD, w = Math.max(am, Math.min(180 - am, a)); // die 0 nicht über den Rand
          g.save();
          g.translate(...pol(d, w));
          g.rotate((90 - w) * GRAD);
          g.font = `${gr * PX}px Mathe, sans-serif`;
          g.lineJoin = "round";
          g.lineWidth = gr * PX * 0.3; // heller Rand: Die Zahlen liegen auch über Blumen und Strichen
          g.strokeStyle = "rgba(240,251,246,0.9)";
          g.strokeText(zahl(a), 0, 0);
          g.fillStyle = farbe;
          g.fillText(zahl(a), 0, 0);
          g.restore();
        }
      };
      // Alle 10° ist Platz für höchstens 0,38 m, eine dreistellige Zahl braucht 1,7 mal ihre Höhe
      reihe(klein ? 1.93 : 2.24, klein ? 0.34 : 0.18, T, (a) => a, klein ? 30 : 10);
      reihe(klein ? 1.46 : 1.95, klein ? 0.31 : 0.18, "#41507f", (a) => 180 - a, klein ? 30 : 20);
      // Lineal an der langen Seite, Null in der Mitte
      for (let m = -6; m <= 6; m++) {
        const x = m / 2, ganz = m % 2 === 0;
        if (x) strich(P(x, 0), P(x, ganz ? 0.16 : 0.1), ganz ? 5 : 3, T);
      }
      g.beginPath(); g.arc(...P(0, 0), 0.42 * PX, Math.PI, 0); g.lineWidth = 3; g.stroke();
    });
  }
  function geodreieck(nr) {
    if (nr === null) {
      if (geo) w.entsorge(geo);
      geo = geoAn = null;
      return ausschnitt(0.5);
    }
    if (geo) w.entsorge(geo);
    const g = new THREE.PlaneGeometry(2 * GW, GW + 0.1).rotateX(-Math.PI / 2).translate(0, 0, 0.1 - (GW + 0.1) / 2);
    geo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: maleGeodreieck(), transparent: true, depthWrite: false, toneMapped: false }));
    geo.renderOrder = 6;
    geoAn = nr;
    buehne.add(geo);
  }

  // ---------- Nasse Fläche ----------
  function faecher(m, start, winkel, rr) {
    const n = Math.max(2, Math.ceil(winkel / 1.5)), P = [0, 0, 0], I = [], rand = [];
    for (let i = 0; i <= n; i++) {
      const a = start + (winkel * i) / n, d = reicht(lage.mauern, m, a, rr), x = Math.cos(a * GRAD) * d, z = -Math.sin(a * GRAD) * d;
      P.push(x, 0, z);
      rand.push([x, z]);
      if (i) I.push(0, i, i + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    return { g, rand, n };
  }
  /** Nasser Sektor mit Schenkeln und Winkelbogen. zeige(k): so weit ist er schon gewachsen */
  function spur(z, i) {
    const m = lage.anschluesse[z.an], gr = new THREE.Group(), f = FARBEN[i], { g, rand, n } = faecher(m, z.start, z.winkel, z.r);
    gr.position.set(m[0], 0, -m[1]);
    const flaeche = new THREE.Mesh(g, flach(0x14532f, { opacity: 0.42 })), teile = [flaeche];
    flaeche.position.y = 0.012;
    flaeche.renderOrder = 1;
    const linie = (p, b, y, farbe, o) => { const l = new THREE.Mesh(band(p, b), flach(farbe, o)); l.position.y = y; l.renderOrder = 2; gr.add(l);
      return l; };
    gr.add(flaeche);
    const aussen = linie(rand, 0.05, 0.016, 0xdff3ff, { opacity: 0.75 });
    const schenkel = (a) => { const d = reicht(lage.mauern, m, a, z.r); return [[0, 0], [Math.cos(a * GRAD) * d, -Math.sin(a * GRAD) * d]]; };
    const eins = linie(schenkel(z.start), 0.06, 0.018, f, { opacity: 0.9 }),
      zwei = linie(schenkel(z.start + z.winkel), 0.06, 0.018, f, { opacity: 0.9 });
    const rb = Math.min(0.72 + i * 0.05, z.r * 0.6),
      bogen = linie(kreisbogen(rb, z.start, z.start + z.winkel, 60), 0.075, 0.02, f, { opacity: 0.95 });
    teile.push(aussen, eins, zwei, bogen);
    buehne.add(gr);
    const s = {
      gr, z, i, rb,
      zeige(k) {
        const q = Math.round(n * k);
        g.setDrawRange(0, 3 * q);
        aussen.geometry.setDrawRange(0, 6 * q);
        bogen.geometry.setDrawRange(0, 6 * Math.round(60 * k));
        zwei.visible = k >= 1;
      },
      /** blass liegen lassen, bis neu gegossen wird */
      blass() {
        flaeche.material.opacity = 0.2;
        for (const l of [aussen, eins, zwei]) l.material.opacity = 0.4;
        bogen.material.opacity = 0.6;
      },
    };
    spuren.push(s);
    return s;
  }
  const wischSpuren = () => { for (const s of spuren) w.entsorge(s.gr); spuren = []; };

  // ---------- Lauf ----------
  /** Ein Tag Wasser. treffer je Sprenger mit bei (Grad), an(art, i, s) wird im Augenblick des Treffers gerufen. true, wenn ganz gelaufen */
  async function giesse(zug, treffer, { zugleich = false, tempo = 1, an }) {
    const meine = ++lauf;
    geodreieck(null);
    wischSpuren();
    for (const s of sprenger) s.strahl.visible = false;
    const einer = async (z, i) => {
      const s = sprenger[i], m = lage.anschluesse[z.an], sp = spur(z, i), offen = [...treffer[i]], dauer = (0.7 + z.winkel / 95) / tempo;
      sp.zeige(0);
      s.bogen.position.set(m[0], 0.75, -m[1]);
      s.bogen.scale.setScalar(z.r);
      let alt = 0, war = 0;
      await w.lauf(dauer, (k) => {
        if (meine !== lauf) return;
        const g = z.winkel * k, a = z.start + g, dt = Math.max(0, k - alt) * dauer;
        alt = k;
        s.kopf.rotation.y = a * GRAD;
        s.kopf.position.x = Math.sin(w.zeit() * 60) * 0.008;
        spruehe(m, a, reicht(lage.mauern, m, a, z.r), dt);
        sp.zeige(k);
        s.bogen.rotation.y = a * GRAD;
        s.bogen.material.opacity = 0.62 * Math.min(1, g / 40, (1 - k) * 5);
        for (; war < offen.length && offen[war].bei <= g + 1e-6; war++) an?.(offen[war].art, offen[war].i, i);
      }, KURVE.gerade);
      s.bogen.material.opacity = 0;
    };
    if (zugleich) await Promise.all(zug.map(einer));
    else for (const [i, z] of zug.entries()) await einer(z, i);
    await w.warte(0.35 / tempo);
    return meine === lauf;
  }
  function bluehe(i) {
    const b = blumen[i];
    if (b.k > 0.5) return;
    b.k = 0.6;
    void w.lauf(0.8, (k) => b.zeige(k), KURVE.feder);
    if (!w.ruhig) void w.funken([b.gruppe.position.x, 0.5, b.gruppe.position.z], [0xffffff, 0xcfeeff, 0xfff1a8],
      { n: 9, tempo: 1.5, dauer: 0.55, groesse: 0.07, schwere: 2 });
  }
  /** Blume blieb trocken: schüttelt müde den Kopf */
  const schuettle = (i) => { const g = blumen[i].gruppe, y = g.rotation.y;
    void w.lauf(0.7, (k) => (g.rotation.y = y + Math.sin(k * 16) * 0.28 * (1 - k)), KURVE.gerade); };
  async function erwischt(i) {
    const k = katzen[i], p = k.gruppe.position;
    if (k.pose !== "schlaf") return;
    k.zeige("boese");
    const f = k.figur;
    void w.funken([p.x, 0.6, p.z], [0xe2f6ff, 0xffffff, 0xa9dcf2], { n: 26, tempo: 2.6, dauer: 0.7, groesse: 0.09, schwere: 5 });
    await w.lauf(0.62, (q) => { const h = 4 * q * (1 - q); f.position.y = h * 2.1; f.scale.set(1.25 - 0.1 * h, 1, 1.25 + 0.14 * h);
      f.rotation.y = Math.sin(q * 6.28) * 0.35; }, KURVE.gerade);
    await w.warte(0.65);
    k.zeige("beleidigt");
    f.scale.setScalar(1.2);
    void w.funken([p.x, 0.7, p.z], [0xe2f6ff, 0xffffff], { n: 14, tempo: 2, dauer: 0.5, groesse: 0.07, schwere: 4 });
  }

  // ---------- Tageszeit ----------
  const TAG = new THREE.Color(0xffe2b0), ABEND = new THREE.Color(0xff9d5c);
  /** 0 Tag, 1 Nacht */
  function licht(k) {
    w.sonne.color.copy(TAG).lerp(ABEND, Math.min(1, k * 2));
    w.sonne.intensity = 2.7 * (1 - 0.92 * k);
    w.himmelslicht.intensity = 1.05 * (1 - 0.72 * k);
    w.himmelslicht.color.set(0xfff6e2).lerp(new THREE.Color(0x7d9be0), k);
    w.szene.environmentIntensity = 0.34 * (1 - 0.6 * k);
  }
  /** Eine kurze Nacht: danach sind alle wieder durstig und schlafen */
  async function nacht() {
    const meine = lauf;
    for (const s of spuren) s.blass();
    const war = blumen.map((b) => b.k);
    let um = false;
    await w.lauf(1.1, (k) => {
      licht(Math.sin(k * Math.PI));
      if (k > 0.5 && !um) { um = true; for (const q of katzen) q.zeige("schlaf"), q.figur.position.set(0, 0, 0), q.figur.scale.setScalar(1),
        (q.figur.rotation.y = 0); }
      blumen.forEach((b, i) => war[i] > 0.01 && b.zeige(war[i] * (1 - KURVE.sanft(Math.min(1, k * 1.3)))));
    }, KURVE.gerade);
    return meine === lauf;
  }

  // ---------- Feier ----------
  /** Sprenger schwenken weiter hin und her, Schmetterlinge kommen */
  function feier(zug) {
    feiert = true;
    const start = w.zeit(), meine = lauf;
    zug.forEach((z, i) => {
      const s = sprenger[i], m = lage.anschluesse[z.an];
      s.schwenk = (t, dt) => {
        const T1 = 0.7 + z.winkel / 95, u = ((t - start) / T1) % 2, k = u < 1 ? 1 - u : u - 1, a = z.start + z.winkel * k;
        s.kopf.rotation.y = a * GRAD;
        spruehe(m, a, reicht(lage.mauern, m, a, z.r), dt * 0.55);
        s.bogen.rotation.y = (u < 1 ? a + 46 : a) * GRAD;
        s.bogen.material.opacity = 0.5 * Math.min(1, k * z.winkel / 30, ((1 - k) * z.winkel) / 30);
      };
    });
    if (w.ruhig) return;
    [0xf2a33a, 0xf4f0e2, 0x8fb8f0, 0xf08fb0].forEach((farbe, i) => {
      const f = baueFalter(farbe), p = blumen[(i * 3) % blumen.length].gruppe.position;
      f.gruppe.scale.setScalar(1.5);
      buehne.add(f.gruppe);
      falter.push({ ...f, i, p, von: [i % 2 ? 6.5 : -6.5, -4 + i * 2.6], t0: w.zeit(), meine });
    });
  }
  w.jeBild((dt, t) => {
    for (const b of blumen) if (b.k > 0.9) b.wippe(t);
    if (!w.ruhig) for (const k of katzen) k.atme(t);
    if (feiert) for (const s of sprenger) s.schwenk?.(t, dt);
    for (const f of falter) {
      const u = Math.min(1, (t - f.t0) / 2.4), q = 1 - (1 - u) ** 3, W = t * 0.8 + f.i * 1.7;
      const x = f.von[0] + (f.p.x - f.von[0]) * q + Math.cos(W) * 0.62, z = f.von[1] + (f.p.z - f.von[1]) * q + Math.sin(W * 1.3) * 0.5;
      f.gruppe.rotation.y = Math.atan2(-(z - f.gruppe.position.z), x - f.gruppe.position.x);
      f.gruppe.position.set(x, 1.1 + 0.15 * Math.sin(t * 3 + f.i), z);
      f.flieg(t + f.i);
    }
  });

  return {
    w, baue, halt, stelle, ausschnitt, geodreieck, giesse, bluehe, schuettle, erwischt, nacht, feier,
    /** tu() in jedem Bild, in dem die Kamera fährt (Schilder nachziehen) */
    beiFahrt: (tu) => (aufFahrt = tu),
    katzenname: (i) => katzen[i].name,
    spuren: () => spuren.map(({ z, i, rb }) => ({ z, i, rb })),
    wischSpuren,
    schirm: (p, h = 0) => w.schirm([p[0], h, -p[1]]),
    /** Punkt im Garten unter dem Finger, [x, y] */
    feldpunkt(e) { const p = w.aufEbene(e, 0); return p && [p.x, -p.z]; },
  };
}
