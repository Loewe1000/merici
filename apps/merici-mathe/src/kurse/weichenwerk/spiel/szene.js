// 3D-Bühne im Weichenwerk: Bretter nebeneinander, der Behälter fährt auf der Schiene mit. Kennt keine Regeln, bekommt gesagt, was passiert.
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueHalle } from "./halle.js";
import { ABSTAND, amBoden, bahn, BREIT, imHals, imKorb, KORB, ort, PLATTE, R, UNTEN, Z } from "./mass.js";
import { ast, NETZE, wert } from "./regeln.js";
import { baueBrett, baueKorb, baueTank, baueWeiche, FARBE, imTank, TANK } from "./modelle.js";
import { baueKauz, baueVogel } from "./voegel.js";

const VORN = 0.2; // Mitte der eingebauten Weiche in z
const misch = (a, b, k) => a + (b - a) * k;

export function baueSzene(r) {
  const w = baueWelt(r, {
      himmel: 0xdfae4e,
      umgebung: 0.42,
      oeffnung: 22,
      schatten: 9,
      sonne: { farbe: 0xfff0d6, staerke: 2.1, ort: [-5, 13, 15] },
      licht: { oben: 0xfff6e2, unten: 0xb08a58, staerke: 0.95 },
    }),
    T = w.THREE,
    { klang } = r;
  let bretter = [], // { x, bau, gaeste: je Fach { v (Vogel oder Kauz) } oder { korb }, weichen: [Gruppe], fest }
    halle = null,
    tank = null,
    lage = null,
    nr = 0,
    wurzel = null,
    kugeln = null,
    n = 0,
    drin = [], // Nummern der Kugeln im Behälter, die letzten liegen oben
    orte = new Float32Array(0),
    fliegt = [],
    regnet = null,
    zuletztKlang = 0;
  const mat = new T.Matrix4(),
    farbe = new T.Color(),
    p3 = [0, 0, 0];

  // ---------- Aufbau ----------
  /** l: { netz, bretter: [{ weichen, fest, gaeste: [{ fach, art, braucht | hoechstens }] }],
   * kugeln (alle, die es gibt), voll (davon im Behälter) } */
  function baue(l) {
    raeume();
    lage = l;
    wurzel = new T.Group();
    w.szene.add(wurzel);
    halle = baueHalle(w, l.bretter.length);
    bretter = l.bretter.map((b, i) => {
      const bau = baueBrett(l.netz),
        x = i * ABSTAND;
      bau.g.position.x = x;
      wurzel.add(bau.g);
      const gaeste = bau.masse.faecher.map((fx, f) => {
        const g = b.gaeste.find((q) => q.fach === f),
          v = g ? (g.art === "kauz" ? baueKauz(g.hoechstens) : baueVogel(g.art, g.braucht)) : null;
        const e = { v, korb: !v || g.art === "kauz" ? baueKorb() : null, x: x + fx, zahl: 0, daneben: 0 };
        for (const d of [e.v?.g, e.korb])
          if (d) {
            d.position.x = e.x;
            wurzel.add(d);
          }
        return e;
      });
      const fest = Object.entries(b.fest ?? {}).map(([k, br]) => {
        const g = baueWeiche(br, true),
          q = bau.masse.plaetze[k];
        g.position.set(x + q.x, q.y, VORN);
        wurzel.add(g);
        return +k;
      });
      const weichen = b.weichen.map((br) => {
        const g = baueWeiche(br);
        g.visible = false;
        wurzel.add(g);
        return { g, platz: null, um: false };
      });
      return { x, bau, gaeste, weichen, fest };
    });
    const m = bretter[0].bau.masse;
    halle.schiene.position.y = m.auslauf + 0.35 + 0.4 + TANK.h + 0.22;
    tank = baueTank(0.4 + TANK.h + 0.22);
    tank.g.position.set(0, m.auslauf + 0.35, 0);
    wurzel.add(tank.g);
    n = l.kugeln;
    drin = Array.from({ length: l.voll }, (_, i) => i);
    orte = new Float32Array(n * 3);
    kugeln = new T.InstancedMesh(new T.SphereGeometry(R, 14, 10), new T.MeshStandardMaterial({ roughness: 0.32 }), n);
    kugeln.castShadow = kugeln.receiveShadow = true;
    kugeln.frustumCulled = false;
    for (let i = 0; i < n; i++) kugeln.setColorAt(i, farbe.set(FARBE.kugeln[(i * 7 + ((i * i) >> 3)) % 3]));
    wurzel.add(kugeln);
    for (let i = 0; i < n; i++) weg(i);
    drin.forEach(inTank);
    nr = 0;
    fliegt = [];
    regnet = null;
    schau(0);
    zeigeWeg(null);
  }
  function raeume() {
    w.stopp();
    if (wurzel) w.entsorge(wurzel);
    if (halle) {
      w.entsorge(halle.g);
      w.entsorge(halle.schiene);
    }
    wurzel = halle = kugeln = null;
    bretter = [];
    fliegt = [];
  }
  const setze = (i, x, y, z) => {
    orte[i * 3] = x;
    orte[i * 3 + 1] = y;
    orte[i * 3 + 2] = z;
    kugeln.setMatrixAt(i, mat.makeTranslation(x, y, z));
    kugeln.instanceMatrix.needsUpdate = true;
  };
  const weg = (i) => setze(i, 0, -90, 0);
  const tankOrt = (i) => {
    const [x, y, z] = imTank(i);
    return [x + tank.g.position.x, y + tank.g.position.y, z];
  };
  const inTank = (i, lage) => setze(i, ...tankOrt(lage));

  // ---------- Kamera ----------
  function blick() {
    const x = nr * ABSTAND,
      f = r.frei(),
      eng = f.b < 520,
      oben = tank.g.position.y + 0.4 + TANK.h + (eng ? 0.1 : 0.3),
      je = Math.min((f.h - 58) / (oben + 0.2), f.b / 10.24); // Pixel je Welteinheit, wenn die dreizeiligen Schilder noch darunter passen
    return {
      min: [x - 5.12, eng ? -0.2 - 52 / je : -1.02, 0.6],
      max: [x + 5.12, oben, 0.6],
      richtung: [0, 0.05, 1],
      rand: eng ? [2, 2, 4, 2] : [6, 8, 8, 8],
    };
  }
  function schau(dauer) {
    const x = nr * ABSTAND;
    if (!dauer) {
      w.sonne.position.x = x - 5;
      w.sonne.target.position.set(x, 4, 0);
    }
    return w.zeige(blick(), dauer);
  }
  r.beiMass(() => {
    if (wurzel) schau(0);
  });

  // ---------- Weichen ----------
  const platzOrt = (k) => {
    const b = bretter[nr],
      q = b.bau.masse.plaetze[k];
    return [b.x + q.x, q.y, VORN];
  };
  /** Punkt der Bühne unter einem Bildschirmpunkt, in der Ebene der Weichen */
  const welt = (e) => w.aufEbene(e, 0.7, [0, 0, 1]) ?? new T.Vector3(nr * ABSTAND, 4, 0.7);
  /** Weiche i auf Platz k stecken (oder k = null: zurück in den Kasten). von: Ereignis, wo der Finger sie loslässt */
  function stecke(i, k, um, von) {
    const s = bretter[nr].weichen[i],
      g = s.g;
    if (k === null) {
      s.platz = null;
      s.um = false;
      if (!g.visible) return Promise.resolve();
      return w.fahre(g, { gross: 0.01 }, 0.16, KURVE.rein).then(() => {
        if (s.platz === null) g.visible = false;
        g.scale.setScalar(1);
      });
    }
    if (!g.visible) {
      g.visible = true;
      g.scale.setScalar(1);
      g.rotation.set(0, um ? Math.PI : 0, 0);
      const p = von ? welt(von) : null;
      g.position.set(p?.x ?? platzOrt(k)[0], (p?.y ?? platzOrt(k)[1] + 0.8) - (p ? PLATTE / 2 : 0), 1.1);
    }
    s.platz = k;
    s.um = um;
    const ziel = platzOrt(k),
      weit = Math.hypot(g.position.x - ziel[0], g.position.y - ziel[1]);
    return w
      .fahre(g, { ort: [ziel[0], ziel[1], 0.85], dreh: [0, um ? Math.PI : 0, 0], gross: 1 }, Math.min(0.28, 0.05 + weit * 0.05), KURVE.raus)
      .then(() => w.fahre(g, { ort: ziel }, 0.09, KURVE.rein))
      .then(() => klang.klack());
  }
  function drehe(i, um) {
    const s = bretter[nr].weichen[i],
      g = s.g,
      ziel = platzOrt(s.platz);
    s.um = um;
    klang.wusch();
    const von = g.rotation.y,
      bis = um ? Math.PI : 0;
    return w.lauf(0.36, (k) => {
      g.rotation.y = misch(von, bis, k);
      g.position.set(ziel[0], ziel[1], VORN + Math.sin(k * Math.PI) * 0.85);
      if (k === 1) klang.klack();
    });
  }
  /** Eine eingebaute Weiche folgt dem Finger */
  function ziehe(i, e) {
    const p = welt(e),
      g = bretter[nr].weichen[i].g;
    g.position.set(p.x, p.y - PLATTE / 2, 1);
  }
  function platzUnter(e, weit = 1) {
    const b = bretter[nr],
      q = r.$("bild").getBoundingClientRect(),
      x = e.clientX - q.left,
      y = e.clientY - q.top;
    let best = -1,
      nah = 1e9;
    b.bau.masse.plaetze.forEach((p, k) => {
      const m = w.schirm([b.x + p.x, p.y + PLATTE * 0.6, 0.4]),
        s = w.massstab([b.x, p.y, 0.4]),
        dx = Math.abs(x - m.x) / s,
        dy = Math.abs(y - m.y) / s;
      if (dx < 1.05 * weit && dy < 0.72 * weit && dx + dy < nah) {
        nah = dx + dy;
        best = k;
      }
    });
    return best;
  }
  function fachUnter(e) {
    const b = bretter[nr],
      q = r.$("bild").getBoundingClientRect(),
      x = e.clientX - q.left,
      y = e.clientY - q.top;
    if (y < w.schirm([b.x, UNTEN + 0.1, 0.4]).y) return -1;
    return b.gaeste.findIndex((g) => Math.abs(w.schirm([g.x, 1, 0.4]).x - x) < w.massstab([b.x, 1, 0.4]) * 1.1);
  }
  /** Äste [[Platz, Seite], …] hervorheben, null = keine */
  function zeigeWeg(liste) {
    bretter.forEach((b, i) =>
      b.bau.wege.forEach((q, k) =>
        q.forEach((f, s) => {
          f.visible = !!liste && i === nr && liste.some(([a, c]) => a === k && c === s);
          f.material.opacity = f.visible ? 0.5 : 0;
        }),
      ),
    );
  }

  // ---------- Kugelregen ----------
  /**
   * e: Ergebnis aus regeln.lasse. da: Kugeln je Fach vor diesem Regen. zaehle(k, s) bei jeder Entscheidung, an(f, zahl) bei jeder Ankunft.
   * Versprechen, wenn alle liegen.
   */
  function regen(brett, e, { zaehle, an }) {
    const b = bretter[nr],
      anteil = (k) => wert(ast(brett, e.stellung, k, 0)),
      dauer = Math.min(2.1, 0.7 + e.n / 55),
      fl = e.bahnen.map((x, i) => ({ i, fach: x.fach, wege: x.bahn, start: (i / e.n) * dauer + Math.random() * 0.05 }));
    for (const f of fl) {
      f.auf = bahn(lage.netz, f.wege, f.fach, anteil, Math.random, []);
      f.an = f.start + f.auf.at(-1).t;
    }
    for (const f of [...fl].sort((p, q) => p.an - q.an)) {
      const g = b.gaeste[f.fach],
        x = g.x - b.x,
        nummer = g.zahl++;
      let ziel;
      if (g.v && g.v.art !== "kauz") {
        if (nummer < g.v.braucht) {
          const [hx, hy, hz] = imHals(nummer, x, g.v.boden);
          ziel = [
            [x + (Math.random() - 0.5) * 0.1, g.v.oben - 0.55, Z, 0.01, { schluck: true }],
            [hx, hy, hz, 0.005],
          ];
        } else {
          const [bx, by, bz] = amBoden(g.daneben++, x),
            s = bx < x ? -1 : 1;
          ziel = [
            [x + (Math.random() - 0.5) * 0.24, g.v.oben - 0.62, Z + 0.1, 0.02, { prallt: true }],
            [misch(x, bx, 0.6) + s * 0.3, 0.3, bz, 0.3],
            [bx, by, bz, 0.12],
          ];
        }
      } else if (g.v) {
        const [kx, ky, kz] = imKorb(nummer, x, 0),
          s = Math.random() < 0.5 ? -1 : 1;
        ziel = [
          [x + s * 0.06, g.v.oben - 0.02, Z, 0.02, { prallt: true }],
          [x + s * 0.62, KORB.h + 0.2, Z + 0.32, 0.18],
          [kx, ky, kz, 0.02],
        ];
      } else ziel = [[...imKorb(nummer, x, 0), 0.02]];
      f.auf.pop();
      f.auf = [...f.auf, ...anhang(f.auf.at(-1), b, f.fach, ziel)];
      f.g = g;
    }
    // Der Schieber geht auf
    w.lauf(0.12, (k) => (tank.schieber.position.x = k * 0.6), KURVE.raus);
    klang.klack();
    fl.forEach((f) => {
      f.kugel = drin.pop();
      f.k = 0;
    });
    let t = 0,
      offen = fl.length,
      neu = 0;
    return new Promise((fertig) => {
      regnet = (dt) => {
        t += dt;
        neu = 0;
        for (const f of fl) {
          if (f.liegt || t < f.start) continue;
          const alt = f.k;
          f.k = ort(f.auf, t - f.start, f.k, p3);
          for (let a = alt + 1; a <= f.k; a++) treffer(f, f.auf[a]);
          if (t - f.start >= f.auf.at(-1).t) {
            const q = f.auf.at(-1);
            f.liegt = true;
            offen--;
            setze(f.kugel, b.x + q.x, q.y, q.z);
            if (!f.gezaehlt) an(f.fach, f.g);
          } else setze(f.kugel, b.x + p3[0], p3[1], p3[2]);
        }
        if (offen) return;
        regnet = null;
        w.lauf(0.12, (k) => (tank.schieber.position.x = (1 - k) * 0.6));
        fertig();
      };
      function treffer(f, a) {
        if (a.k !== undefined) {
          zaehle(a.k, a.s);
          if (neu++ < 1) plopp(a.k);
        }
        if (a.schluck || a.prallt) {
          f.gezaehlt = true;
          an(f.fach, f.g);
          if (f.g.v) f.g.v.stoss = Math.min(1, f.g.v.stoss + 0.6);
          if (a.prallt && f.g.v.art !== "kauz" && neu++ < 1 && w.zeit() - zuletztKlang > 0.05) {
            zuletztKlang = w.zeit();
            klang.ton(310 + Math.random() * 60, { dauer: 0.06, staerke: 0.05, art: "square", bis: 210 });
          }
        }
      }
    });
  }
  /** Rest der Bahn unter dem Fach */
  function anhang(letzter, b, fach, ziel) {
    const fx = b.bau.masse.faecher[fach],
      liste = [[fx + (letzter.x - fx) * 0.4, UNTEN, Z, 0.02], ...ziel],
      aus = [];
    let a = letzter;
    for (const [x, y, z, hoch, mehr] of liste) {
      const G = 22,
        h = a.y - y,
        b0 = Math.max(hoch, 0.02 - h),
        t = a.t + (Math.sqrt(2 * G * b0) + Math.sqrt(2 * G * (b0 + h))) / G;
      a = { x, y, z, t, ...mehr };
      aus.push(a);
    }
    return aus;
  }
  function plopp(k) {
    if (w.zeit() - zuletztKlang < 0.045) return;
    zuletztKlang = w.zeit();
    const hz = [784, 659, 523, 440][NETZE[lage.netz].knoten[k].reihe + (k % 2)] * (1 + Math.random() * 0.06);
    klang.ton(hz, { dauer: 0.09, staerke: 0.05, art: "triangle", bis: hz * 0.8 });
  }

  // ---------- Vögel ----------
  function satt(f) {
    const v = bretter[nr].gaeste[f].v;
    if (!v || v.satt) return;
    v.satt = true;
    v.froh = 1;
    klang.fang(4 + f);
    void w.lauf(1.5, (k) => (v.froh = k < 0.75 ? 1 : (1 - k) * 4), KURVE.gerade);
  }
  function weckeKauz(f) {
    const v = bretter[nr].gaeste[f].v;
    if (!v || v.wach) return;
    v.wach = true;
    klang.ton(420, { dauer: 0.5, staerke: 0.16, art: "triangle", bis: 260 });
    klang.ton(330, { dauer: 0.6, staerke: 0.12, art: "triangle", bis: 220, nach: 0.25 });
  }
  function hungrig(f) {
    const v = bretter[nr].gaeste[f].v;
    if (!v || v.art === "kauz") return;
    klang.ton(150, { dauer: 0.5, staerke: 0.14, art: "sawtooth", bis: 90 });
    void w.lauf(1.3, (k) => (v.aerger = k < 0.7 ? 1 : Math.max(0, (1 - k) / 0.3)), KURVE.gerade);
  }
  function jubel() {
    for (const g of bretter[nr].gaeste)
      if (g.v && g.v.art !== "kauz") {
        const v = g.v;
        void w.lauf(2.4, (k) => (v.froh = k < 0.8 ? 1 : (1 - k) * 5), KURVE.gerade);
      }
    for (const g of bretter[nr].gaeste)
      if (g.v && g.v.art !== "kauz")
        void w.funken([g.x, g.v.oben, 1], [0xd8344f, 0xe3a32c, 0x2f7f86, 0xfff3d8], { n: 22, tempo: 3.4, dauer: 1.3, groesse: 0.13 });
  }

  // ---------- Wechsel ----------
  /** Zum nächsten Brett: Kamera und Behälter fahren. nach: so viele Kugeln sind danach im Behälter (bei fester Zahl kommen neue dazu) */
  async function fahreZu(i, nach = drin.length) {
    const von = nr * ABSTAND,
      x = i * ABSTAND,
      dauer = w.ruhig ? 0.5 : 1.35;
    nr = i;
    zeigeWeg(null);
    klang.rausch({ dauer: dauer * 0.9, staerke: 0.07, von: 260, bis: 420 });
    await Promise.all([
      schau(dauer),
      w.lauf(dauer, (k) => {
        tank.g.position.x = misch(von, x, k);
        w.sonne.position.x = tank.g.position.x - 5;
        w.sonne.target.position.x = tank.g.position.x;
        drin.forEach(inTank);
      }),
    ]);
    if (nach > drin.length) await fuelle(nach);
  }
  /** Neue Kugeln fallen von oben in den Behälter */
  function fuelle(nach) {
    const von = drin.length;
    for (let j = 0; j < n && drin.length < nach; j++) if (orte[j * 3 + 1] < -50) drin.push(j);
    klang.rausch({ dauer: 0.5, staerke: 0.12, von: 2600, bis: 900 });
    return w.lauf(
      0.6,
      (k) => {
        for (let j = von; j < nach; j++) {
          const [x, y, z] = tankOrt(j),
            s = Math.min(1, Math.max(0, k * 1.6 - ((j - von) / (nach - von)) * 0.6));
          setze(drin[j], x, y + (1 - s * s) * 5, z);
        }
      },
      KURVE.gerade,
    );
  }
  /** Brett noch einmal: Alle seine Kugeln steigen zurück in den Behälter */
  function zurueck() {
    regnet = null;
    const b = bretter[nr],
      holen = [];
    const oben = new Set(drin);
    for (let j = 0; j < n; j++)
      if (!oben.has(j) && orte[j * 3 + 1] > -50 && Math.abs(orte[j * 3] - b.x) < ABSTAND / 2)
        holen.push([j, orte[j * 3], orte[j * 3 + 1], orte[j * 3 + 2]]);
    const erste = drin.length;
    drin.push(...holen.map(([j]) => j));
    for (const g of b.gaeste) {
      g.zahl = g.daneben = 0;
      if (g.v) {
        g.v.satt = g.v.wach = false;
        g.v.froh = g.v.aerger = 0;
      }
    }
    tank.schieber.position.x = 0;
    if (!holen.length) return Promise.resolve();
    klang.wusch();
    return w.lauf(
      0.6,
      (k) =>
        holen.forEach(([j, x, y, z], m) => {
          const [tx, ty, tz] = tankOrt(erste + m),
            s = Math.min(1, Math.max(0, k * 1.35 - (m / holen.length) * 0.35)),
            s2 = s * s * (3 - 2 * s);
          setze(j, misch(x, tx, s2), misch(y, ty, s2), misch(z, tz, s2) + Math.sin(s2 * Math.PI) * 0.8);
        }),
      KURVE.gerade,
    );
  }

  w.jeBild((dt) => {
    regnet?.(dt);
    for (const b of bretter) if (Math.abs(b.x - tank.g.position.x) < ABSTAND * 1.2) for (const g of b.gaeste) g.v?.male(Math.min(dt, 0.1));
  });

  return {
    w,
    baue,
    stecke,
    drehe,
    ziehe,
    platzUnter,
    fachUnter,
    zeigeWeg,
    regen,
    satt,
    weckeKauz,
    hungrig,
    jubel,
    fahreZu,
    zurueck,
    beende: () => w.beende(),
    imBehaelter: () => drin.length,
    /** Vorlauf der Lücke: ein leerer Platz tritt hervor */
    leuchte(k) {
      bretter[nr]?.bau.plaetze.forEach((h, i) => h.scale.setScalar(i === k ? 1.05 : 1));
    },
    /** Orte für die Schilder in Pixeln */
    orte() {
      const b = bretter[nr],
        m = b.bau.masse,
        je = w.massstab([b.x, 3, Z]);
      return {
        je,
        schmal: (m.faecher[1] - m.faecher[0]) * je < 92,
        plaetze: m.plaetze.map((p) => [-1, 1].map((s) => w.schirm([b.x + p.x + s * BREIT * 0.27, p.y - Math.max(0.24, 8 / je), 0.3]))),
        faecher: m.faecher.map((x) => w.schirm([b.x + x, -0.16, 1.2])),
        tank: w.schirm([b.x + TANK.b / 2 + 0.12, tank.g.position.y + 0.4 + TANK.h * 0.55, Z + 0.4]),
      };
    },
    /** Rechtecke für die Einführung */
    platzRahmen(k) {
      const b = bretter[nr],
        p = b.bau.masse.plaetze[k],
        a = w.schirm([b.x + p.x - 1, p.y + PLATTE + 0.35, 0.4]),
        z = w.schirm([b.x + p.x + 1, p.y, 0.4]);
      return { x: a.x, y: a.y, b: z.x - a.x, h: z.y - a.y };
    },
    gastRahmen(f) {
      const g = bretter[nr].gaeste[f],
        a = w.schirm([g.x - 1.05, (g.v?.oben ?? 1.2) + 0.1, 0.4]),
        z = w.schirm([g.x + 1.05, -0.78, 1.2]);
      return { x: a.x, y: a.y, b: z.x - a.x, h: z.y - a.y };
    },
  };
}
