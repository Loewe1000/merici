// Bühne der Affenbrücke. Kennt keine Regeln: bekommt fertige Punkte, Längen und Winkel. Ebene des Spiels ist z = 0, eine Einheit = 1 m.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { affe, bananenstaude, krokodil, wespennest } from "./figuren.js";
import { felswand, fluss, himmel, NEBEL, wald } from "./kulisse.js";
import { bogen, FARBE, gelenk, linie, manschetten, ringscheibe, stab, winkelfeld, wuchs } from "./staebe.js";

const GRAD = Math.PI / 180,
  START = 100, // so stehen Stäbe an der Kante, bevor sie schwenken
  VORN = 0.2;
const eil = (t) => t * t * (2.2 - 1.2 * t); // zieht zum Treffpunkt hin an

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xd8ead2,
    umgebung: 0.42,
    oeffnung: 24,
    schatten: 15,
    nebel: { farbe: NEBEL, von: 1.12, bis: 2.9, relativ: true },
    sonne: { farbe: 0xffe6b4, staerke: 2.5, ort: [-10, 17, 15] },
    licht: { oben: 0xeaf6f0, unten: 0x7f8f66, staerke: 1.05 },
  });
  w.szene.background = himmel();
  w.sonne.shadow.radius = 3;
  const fern = wald(),
    wasser = fluss(),
    tier = affe(),
    kroko = krokodil();
  w.szene.add(fern, wasser.netz, tier.gruppe, kroko.gruppe);
  tier.gruppe.scale.setScalar(1.12);
  kroko.gruppe.scale.setScalar(1.25);

  let lage = null,
    ort = null, // Gruppe der Schlucht
    bauwerk = null, // Gruppe der Stäbe und Gelenke
    felsen = "",
    felsgruppe = null,
    stangen = [],
    gelenke = [],
    bananen = [],
    nester = [],
    gehalten = { a: null, b: null }, // { gruppe, s, l, w }
    marke = null, // gewählte Kante
    winken = [], // freie Kanten, solange keine gewählt ist
    winkt = "",
    kanteJetzt = null,
    boegen = [], // bleibende Hilfslinien
    spuren = [], // Bögen beim Schwenken
    reiter = false, // der Affe sitzt auf dem Krokodil
    haltung = null, // tu(dt, zeit) für die Hände
    ausschnitt = null;

  w.jeBild((dt, zeit) => {
    wasser.jeBild(dt);
    kroko.jeBild(dt, zeit);
    if (reiter)
      tier.gruppe.position.set(
        kroko.gruppe.position.x + 0.95,
        kroko.gruppe.position.y + 0.93 + Math.sin(zeit * 1.1) * 0.035,
        kroko.gruppe.position.z + 0.05,
      );
    haltung?.(dt, zeit);
    tier.jeBild(dt, zeit);
    for (const n of nester) n.jeBild(dt, zeit);
    bananen.forEach((b, i) => {
      if (!b.weg) b.staude.rotation.z = Math.sin(zeit * 1.3 + i * 2) * 0.05 + (b.nah ? Math.sin(zeit * 5) * 0.05 : 0);
    });
    if (marke) marke.userData.pfeil.position.y = Math.sin(zeit * 3) * 0.06;
    for (const g of winken) g.userData.pfeil.position.y = Math.sin(zeit * 3) * 0.06;
  });

  const richtung = (k, ende) => {
    const [A, B] = ende === "a" ? [k.A, k.B] : [k.B, k.A],
      u = [B[0] - A[0], B[1] - A[1]],
      dreh = Math.sign(u[0] * k.n[1] - u[1] * k.n[0]);
    return { fuss: A, null0: Math.atan2(u[1], u[0]), dreh, welt: (g) => Math.atan2(u[1], u[0]) + dreh * g * GRAD };
  };
  const setzeStab = (g, fuss, winkel, z = 0) => {
    g.position.set(fuss[0], fuss[1], z);
    g.rotation.z = winkel;
  };

  // ---------- Schlucht ----------
  function baueFelsen() {
    const da = [lage.breite, lage.oben, lage.basis, lage.fluss].join();
    if (da === felsen) return;
    felsen = da;
    if (felsgruppe) w.entsorge(felsgruppe);
    felsgruppe = new THREE.Group();
    felsgruppe.add(felswand(0, -1, lage.basis, lage.fluss - 2), felswand(lage.breite, 1, lage.oben, lage.fluss - 2));
    w.szene.add(felsgruppe);
  }
  function raster() {
    const pos = [],
      { breite: B, fluss: F, oben, basis } = lage,
      hoch = Math.max(oben, basis) + 3;
    for (let x = 1; x < B; x++) pos.push(x, F, -0.05, x, hoch, -0.05);
    for (let y = F + 1; y <= hoch; y++) pos.push(0, y, -0.05, B, y, -0.05);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const l = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ color: 0x4c7a63, transparent: true, opacity: 0.2, toneMapped: false, fog: false, depthWrite: false }),
    );
    l.renderOrder = 1;
    return l;
  }
  function massband() {
    const g = new THREE.Group(),
      y = lage.fluss + 0.62,
      B = lage.breite,
      l = linie(B - 0.1, 0x234238, { dick: 0.025, deck: 0.9 });
    l.position.set(0.05, y, 0.05);
    g.add(l);
    for (const [x, d] of [
      [0.03, 0],
      [B - 0.03, Math.PI],
    ])
      for (const s of [-1, 1]) {
        const p = linie(0.3, 0x234238, { dick: 0.025, deck: 0.9 });
        p.position.set(x, y, 0.05);
        p.rotation.z = d + s * 0.5;
        g.add(p);
      }
    return g;
  }
  function zielrand() {
    const g = new THREE.Group(),
      hoch = linie(lage.oben - lage.fluss, 0x1f8a4c, { dick: 0.05, strich: true }),
      quer = linie(4.2, 0x1f8a4c, { dick: 0.05, strich: true });
    hoch.rotation.z = Math.PI / 2;
    hoch.position.set(lage.breite, lage.fluss, 0.02);
    quer.position.set(lage.breite, lage.oben, 0.02);
    g.add(hoch, quer);
    return g;
  }
  function haenge([x, y], was, dy) {
    const g = new THREE.Group(),
      l = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 14, 6),
        new THREE.MeshStandardMaterial({ color: 0x6f9a54, roughness: 0.9, transparent: true, opacity: 0.75 }),
      );
    l.position.set(0, 7 + dy, -0.12);
    g.add(l, was);
    g.position.set(x, y, -0.18);
    return g;
  }
  function schlucht(neu) {
    lage = neu;
    if (ort) w.entsorge(ort);
    if (bauwerk) w.entsorge(bauwerk);
    for (const e of ["a", "b"]) loese(e);
    waehle(null);
    einladen([]);
    boegen.forEach((b) => w.entsorge(b));
    spuren.forEach((b) => w.entsorge(b));
    boegen = [];
    spuren = [];
    stangen = [];
    gelenke = [];
    baueFelsen();
    wasser.netz.position.y = lage.fluss;
    fern.position.set(lage.breite / 2, 0, 0);
    ort = new THREE.Group();
    bauwerk = new THREE.Group();
    ort.add(raster(), massband(), zielrand());
    bananen = lage.bananen.map((q) => {
      const g = new THREE.Group(),
        staude = bananenstaude(),
        leer = bogen(0.6, 0, Math.PI * 2, 0x7a6420, { dick: 0.02, deck: 0.75, strich: true }),
        voll = bogen(0.6, 0, Math.PI * 2, 0x1f8a4c, { dick: 0.045 });
      staude.position.y = 0.26;
      staude.scale.setScalar(1.3);
      voll.visible = false;
      leer.position.z = voll.position.z = 0.4;
      g.add(staude, leer, voll);
      const h = haenge(q, g, 0.3);
      ort.add(h);
      return { q, h, g, staude, leer, voll, nah: false, weg: false };
    });
    nester = (lage.nester ?? []).map(([x, y, rad]) => {
      const n = wespennest(),
        ring = bogen(rad, 0, Math.PI * 2, 0xb3261e, { dick: 0.035, strich: true }),
        flaeche = new THREE.Mesh(
          new THREE.CircleGeometry(rad, 40),
          new THREE.MeshBasicMaterial({ color: 0xb3261e, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false }),
        );
      ring.position.z = 0.42;
      flaeche.position.z = -0.1;
      flaeche.renderOrder = 2;
      n.gruppe.add(ring, flaeche);
      ort.add(haenge([x, y], n.gruppe, 0.45));
      return Object.assign(n, { x, y });
    });
    w.szene.add(ort, bauwerk);
    warteAffe();
    kroko.gruppe.position.set(lage.breite * 0.5 - 0.6, lage.fluss + 0.16, -5.2);
    kroko.gruppe.rotation.y = 0.4;
    kroko.auge(0.35);
    kroko.maul(0);
  }

  // ---------- Bauwerk ----------
  function gleicheAb(p) {
    for (let i = stangen.length; i < p.stangen.length; i++) {
      const s = p.stangen[i],
        [A, B] = [p.punkte[s.a], p.punkte[s.b]],
        g = stab(s);
      setzeStab(g, A, Math.atan2(B[1] - A[1], B[0] - A[0]), (i % 4) * 0.035);
      bauwerk.add(g);
      stangen.push(g);
    }
    for (let i = gelenke.length; i < p.punkte.length; i++) {
      const [x, y] = p.punkte[i],
        g = gelenk(x <= 0.01 || (x >= lage.breite - 1e-6 && y <= lage.oben + 0.01));
      g.position.set(x, y, 0.06);
      bauwerk.add(g);
      gelenke.push(g);
    }
  }

  // ---------- Kante wählen, Stäbe halten ----------
  function waehle(k) {
    if (marke) w.entsorge(marke);
    marke = null;
    kanteJetzt = k;
    if (!k) return;
    const { null0, dreh } = richtung(k, "a");
    marke = new THREE.Group();
    const s = wuchs(k.l);
    s.scale.y = dreh;
    marke.add(s);
    marke.userData.pfeil = s.userData.pfeil;
    for (const [e, x] of [
      ["a", 0],
      ["b", k.l],
    ]) {
      const q = ringscheibe(0.36, FARBE[e]);
      q.position.set(x, 0, 0.36);
      marke.add(q);
    }
    marke.position.set(k.A[0], k.A[1], 0.03);
    marke.rotation.z = null0;
    w.szene.add(marke);
  }
  /** Freie Kanten zeigen, an denen es weitergehen kann: heller Schein mit Pfeil nach außen */
  function einladen(liste) {
    const neu = JSON.stringify(liste.map((k) => k.s));
    if (neu === winkt) return;
    winkt = neu;
    winken.forEach((g) => w.entsorge(g));
    winken = liste.map((k) => {
      const { null0, dreh } = richtung(k, "a"),
        g = new THREE.Group(),
        q = wuchs(k.l, 0.75);
      q.scale.y = dreh;
      q.userData.pfeil.scale.setScalar(0.8);
      g.add(q);
      g.userData.pfeil = q.userData.pfeil;
      g.position.set(k.A[0], k.A[1], 0.03);
      g.rotation.z = null0;
      w.szene.add(g);
      void w.lauf(0.35, (t) => q.scale.set(1, dreh * (0.2 + 0.8 * t), 1), KURVE.raus);
      return g;
    });
  }
  function loese(ende) {
    const h = gehalten[ende];
    if (h) w.entsorge(h.gruppe);
    gehalten[ende] = null;
  }
  /** Stück an ein Ende der gewählten Kante setzen (null nimmt es weg) */
  function halte(ende, s) {
    loese(ende);
    if (!s || !kanteJetzt) return;
    const l = s.art === "tele" ? 2 : s.l,
      g = new THREE.Group(),
      netz = stab({ ...s, l }),
      man = manschetten(l, FARBE[ende]);
    g.add(netz, man);
    const ri = richtung(kanteJetzt, ende);
    setzeStab(g, ri.fuss, ri.welt(START), VORN);
    w.szene.add(g);
    gehalten[ende] = { gruppe: g, netz, man, s, l, w: START };
    g.scale.setScalar(0.4);
    void w.fahre(g, { gross: 1 }, 0.32, KURVE.feder);
  }
  const spitzeVon = (ende, l, grad) => {
    const { fuss, welt } = richtung(kanteJetzt, ende),
      a = welt(grad);
    return [fuss[0] + Math.cos(a) * l, fuss[1] + Math.sin(a) * l];
  };
  /** Hilfslinie: Bogen für einen Stab, Schenkel für einen Teleskopstab */
  function hilfslinie(ende, s, fluechtig = false) {
    const ri = richtung(kanteJetzt, ende),
      m = s.art === "tele" ? linie(10, FARBE[ende], { strich: true }) : bogen(s.l, 0, ri.dreh * Math.PI, FARBE[ende], { dick: 0.04 });
    m.position.set(ri.fuss[0], ri.fuss[1], 0.12);
    m.rotation.z = s.art === "tele" ? ri.welt(s.w) : ri.null0;
    w.szene.add(m);
    (fluechtig ? spuren : boegen).push(m);
    if (m.userData.zeige) void w.lauf(0.45, m.userData.zeige);
    return m;
  }
  const raeumeSpuren = () => {
    spuren.forEach((m) => w.entsorge(m));
    spuren = [];
  };

  /** Beide Stäbe auf ihre Winkel schwenken, die Spitzen ziehen Bögen */
  async function schwenke(ziele, dauer) {
    if (marke) marke.userData.pfeil.visible = false;
    const laeufe = [];
    for (const [ende, h] of Object.entries(gehalten)) {
      if (!h) continue;
      const ri = richtung(kanteJetzt, ende),
        von = h.w,
        nach = ziele[ende];
      let spur = null;
      if (h.s.art !== "tele") {
        spur = bogen(h.l, ri.welt(von), ri.dreh * (nach - von) * GRAD, FARBE[ende], { dick: 0.04 });
        spur.position.set(ri.fuss[0], ri.fuss[1], 0.14);
        spur.userData.zeige(0);
        w.szene.add(spur);
        spuren.push(spur);
      }
      laeufe.push(
        w.lauf(
          dauer,
          (t) => {
            h.w = von + (nach - von) * t;
            h.gruppe.rotation.z = ri.welt(h.w);
            spur?.userData.zeige(t);
          },
          eil,
        ),
      );
    }
    await Promise.all(laeufe);
  }
  function zeigeWinkel(ende, grad) {
    const ri = richtung(kanteJetzt, ende),
      m = winkelfeld(ri.null0, ri.dreh * grad * GRAD, FARBE[ende]);
    m.position.set(ri.fuss[0], ri.fuss[1], 0.1);
    w.szene.add(m);
    spuren.push(m);
  }

  // ---------- Affe ----------
  function warteAffe() {
    reiter = false;
    haltung = null;
    tier.gruppe.position.set(-1.15, lage.basis + 0.62, 0.25);
    tier.gruppe.rotation.set(0, 0.35, 0);
    tier.leib.rotation.z = 0;
    tier.haende(null, null);
    tier.beine(0);
    tier.stimmung("ruhig");
    tier.schau(0.3, 0);
  }
  /** Hangelt den Weg entlang. weg: [{ q, b }]. beiBanane(b) wird an jeder Banane gerufen. tempo in m je Sekunde */
  async function hangle(weg, tempo, beiBanane) {
    const punkte = weg.map((p) => p.q),
      haende = [new THREE.Vector3(), new THREE.Vector3()],
      SCHRITT = 0.62;
    const [x0, y0] = punkte[0];
    tier.stimmung("ruhig");
    klangSprung?.();
    await w.fahre(tier.gruppe, { ort: [x0 - 0.1, y0 - 0.72, 0.4], dreh: [0, 0.2, 0], bogen: 0.55 }, 0.42, KURVE.sanft);
    tier.beine(1);
    const an = (i, d) => {
      const [a, b] = [punkte[i], punkte[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        t = Math.max(0, Math.min(1, d / l));
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    let gesamt = 0,
      griff = 0;
    for (let i = 0; i < punkte.length - 1; i++) {
      const [a, b] = [punkte[i], punkte[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > 0.02) {
        tier.schau(Math.sign(b[0] - a[0]) * 0.7, Math.sign(b[1] - a[1]) * 0.3);
        await w.lauf(
          l / tempo,
          (t) => {
            const d = t * l,
              ph = (gesamt + d) / SCHRITT,
              n = Math.floor(ph),
              f = ph - n,
              m = an(i, d),
              steil = Math.abs(b[1] - a[1]) / l;
            if (n !== griff) ((griff = n), klangGriff?.());
            for (const j of [0, 1]) {
              const steht = (n + j) % 2 === 0,
                off = steht ? (0.5 - f) * SCHRITT : (-0.5 + 2 * KURVE.sanft(f) - f) * SCHRITT,
                q = an(i, d + off);
              haende[j].set(q[0], q[1] + (steht ? 0 : Math.sin(Math.PI * f) * 0.16), 0.28);
            }
            tier.haende(haende[0].toArray(), haende[1].toArray());
            tier.gruppe.position.set(m[0] - steil * 0.12, m[1] - 0.72 + Math.abs(Math.sin(ph * Math.PI)) * 0.07, 0.42);
            tier.leib.rotation.z = Math.sin(ph * Math.PI) * 0.16 * (1 - steil * 0.6);
          },
          KURVE.gerade,
        );
        gesamt += l;
      }
      if (weg[i + 1].b !== undefined) {
        const f = bananen[weg[i + 1].b];
        f.weg = true;
        tier.stimmung("froh");
        beiBanane(weg[i + 1].b);
        const start = f.g.position.clone(),
          welt = f.h.position;
        f.leer.visible = f.voll.visible = false;
        void w.lauf(0.4, (t) => {
          const z = tier.gruppe.position;
          f.g.position.set(start.x + (z.x - welt.x - start.x) * t, start.y + (z.y - 0.1 - welt.y - start.y) * t, start.z + 0.7 * t);
          f.g.scale.setScalar(1 - 0.85 * t * t);
          if (t === 1) f.g.visible = false;
        });
        await w.warte(0.16);
      }
    }
  }
  let klangSprung = null,
    klangGriff = null,
    klangPlatsch = null;

  const spritzer = (x, z = 0.4, n = 26) => {
    klangPlatsch?.();
    void w.funken([x, lage.fluss + 0.1, z], [0xe6f7ef, 0xa9dccb, 0x6fbfb0], { n, tempo: 3.4, dauer: 0.8, groesse: 0.17, hoch: 1.1 });
  };

  const s = {
    w,
    tier,
    schlucht,
    gleicheAb,
    waehle,
    einladen,
    halte,
    hilfslinie,
    raeumeSpuren,
    klaenge(sprung, griff, platsch) {
      [klangSprung, klangGriff, klangPlatsch] = [sprung, griff, platsch];
    },
    /** Hilfslinien, die nicht mehr gelten, wegnehmen */
    raeumeBoegen() {
      boegen.forEach((m) => w.entsorge(m));
      boegen = [];
    },
    /**
     * Zwei Stücke schließen das Dreieck. e: { satz, wa, wb, la, lb, punkt }, p: der Bau danach
     */
    async schliesse(e, p, { dauer = 0.85, klack, wachse }) {
      tier.schau(0.8, -0.1);
      if (e.satz === "sws") {
        const ende = gehalten.a ? "a" : "b",
          andere = ende === "a" ? "b" : "a";
        zeigeWinkel(ende, ende === "a" ? e.wa : e.wb);
        await schwenke({ [ende]: ende === "a" ? e.wa : e.wb }, dauer * 0.8);
        klack?.();
        const seil = stab({ art: "seil", l: 0.01 }),
          { fuss } = richtung(kanteJetzt, andere),
          [dx, dy] = [e.punkt[0] - fuss[0], e.punkt[1] - fuss[1]];
        setzeStab(seil, fuss, Math.atan2(dy, dx), 0.05);
        w.szene.add(seil);
        spuren.push(seil);
        wachse?.();
        await w.lauf(0.38, (t) => seil.userData.laenge(Math.hypot(dx, dy) * t), KURVE.raus);
      } else if (e.satz === "wsw") {
        zeigeWinkel("a", e.wa);
        zeigeWinkel("b", e.wb);
        await schwenke({ a: e.wa, b: e.wb }, dauer * 0.65);
        wachse?.();
        for (const x of ["a", "b"]) gehalten[x].man.visible = false;
        await w.lauf(
          dauer * 0.85,
          (t) => {
            gehalten.a?.netz.userData.laenge(2 + (e.la - 2) * t);
            gehalten.b?.netz.userData.laenge(2 + (e.lb - 2) * t);
          },
          eil,
        );
      } else await schwenke({ a: e.wa, b: e.wb }, dauer);
      loese("a");
      loese("b");
      waehle(null);
      gleicheAb(p);
      klack?.();
      const g = gelenke.at(-1),
        fels = g.position.x >= lage.breite - 1e-6;
      g.scale.setScalar(0.2);
      void w.fahre(g, { gross: 1 }, 0.5, KURVE.feder);
      void w.funken([e.punkt[0], e.punkt[1], 0.5], fels ? [0xffe08a, 0xffffff, 0xb9a18f, 0x8d7466] : [0xffe08a, 0xffffff, 0xf0bc4e], {
        n: fels ? 30 : 16,
        tempo: 2.6,
        dauer: 0.6,
        groesse: 0.1,
      });
      // kurzes Nachfedern
      const [n1, n2] = stangen.slice(-2),
        [r1, r2] = [n1.rotation.z, n2.rotation.z];
      await w.lauf(
        0.34,
        (t) => {
          const q = Math.sin(t * Math.PI * 3) * (1 - t) * 0.02;
          n1.rotation.z = r1 + q;
          n2.rotation.z = r2 - q;
        },
        KURVE.gerade,
      );
    },
    /** Zwei Stücke finden nicht zusammen: hinschwenken, pendeln, in den Fluss fallen. zeig(spitzeA, spitzeB) blendet die Lücke ein */
    async verfehle(e, { dauer = 0.8, zeig, los, halt = 1.1 }) {
      tier.schau(0.8, -0.1);
      const tele = e.satz === "wsw";
      await schwenke({ a: e.wa, b: e.wb }, dauer);
      let [la, lb] = [gehalten.a?.l, gehalten.b?.l];
      if (tele) {
        for (const x of ["a", "b"]) gehalten[x].man.visible = false;
        [la, lb] = [e.la ?? 10, e.lb ?? 10].map((l) => Math.min(10, l));
        await w.lauf(dauer * 1.1, (t) => {
          gehalten.a.netz.userData.laenge(2 + (la - 2) * t);
          gehalten.b.netz.userData.laenge(2 + (lb - 2) * t);
        });
      }
      const [A, B] = [spitzeVon("a", la, e.wa), spitzeVon("b", lb, e.wb)];
      tier.stimmung("schreck");
      zeig?.(A, B);
      const basis = { a: gehalten.a.gruppe.rotation.z, b: gehalten.b.gruppe.rotation.z };
      await w.lauf(
        halt,
        (t) => {
          const q = Math.sin(t * Math.PI * 5) * (1 - t) * 0.045;
          gehalten.a.gruppe.rotation.z = basis.a + q;
          gehalten.b.gruppe.rotation.z = basis.b - q;
        },
        KURVE.gerade,
      );
      los?.();
      tier.schau(0.5, -0.9);
      kroko.auge(1);
      await Promise.all(["a", "b"].map((x) => falle(x, x === "a" ? 0 : 0.12)));
      if (marke) marke.userData.pfeil.visible = true;
      tier.stimmung("ruhig");
      setTimeout(() => kroko.auge(0.35), 700);
    },
    async nimmAb() {
      loese("a");
      loese("b");
      raeumeSpuren();
    },
    /** Rote Linie zwischen den Spitzen */
    luecke(A, B) {
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (l < 0.05) return;
      const m = linie(l, 0xb3261e, { dick: 0.06, strich: l > 0.7 });
      m.position.set(A[0], A[1], 0.45);
      m.rotation.z = Math.atan2(B[1] - A[1], B[0] - A[0]);
      w.szene.add(m);
      spuren.push(m);
    },
    /** wartet: nah: Bananen in Reichweite, gesperrt: Stellen auf Stäben, an denen Wespen sitzen */
    zeigeReichweite(nah) {
      bananen.forEach((b, i) => {
        const da = nah.includes(i);
        if (da && !b.nah) void w.lauf(0.4, (t) => b.g.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * t)), KURVE.gerade);
        b.nah = da;
        b.voll.visible = da;
        b.leer.visible = !da;
      });
    },
    wespen(orte) {
      for (const n of nester) n.wild(orte.map(([x, y]) => [x - n.x, y - n.y, 0]));
    },
    hangle,
    /** am Fels hinauf auf die Kante, dann Jubel oder Achselzucken */
    async oben(gelenkpunkt, froh) {
      const x = Math.max(gelenkpunkt[0], lage.breite + 0.9),
        y = lage.oben + 0.62;
      await w.fahre(tier.gruppe, { ort: [x, y, 0.5], dreh: [0, 0, 0], bogen: 0.5 }, 0.3 + Math.min(0.6, (y - gelenkpunkt[1]) * 0.07), KURVE.sanft);
      tier.haende(null, null);
      tier.beine(0);
      tier.leib.rotation.z = 0;
      tier.stimmung(froh ? "froh" : "traurig");
      tier.schau(0, froh ? 0.1 : -0.4);
      if (!froh) return;
      const p = tier.gruppe.position;
      haltung = (dt, zeit) =>
        tier.haende([p.x - 0.5, p.y + 0.78 + Math.sin(zeit * 7) * 0.1, p.z], [p.x + 0.5, p.y + 0.78 + Math.sin(zeit * 7 + 1) * 0.1, p.z]);
      void w.funken([x, y + 0.9, 0.6], [0xf7cb3a, 0xd2453a, 0x3f9c94, 0xffffff, 0x93c25a], { n: 70, tempo: 5, dauer: 1.5, groesse: 0.16 });
      for (let i = 0; i < 2; i++) await w.fahre(tier.gruppe, { ort: [x, y, 0.5], bogen: 0.45 }, 0.34, KURVE.gerade);
      haltung = (dt, zeit) => tier.haende([p.x - 0.5, p.y + 0.72 + Math.sin(zeit * 3) * 0.06, p.z], null);
    },
    /** streckt am letzten Gelenk den Arm aus, springt und landet auf dem Krokodil */
    async stuerze([x, y]) {
      const p = tier.gruppe.position;
      tier.schau(0.9, 0.1);
      const griff = [x, y, 0.28];
      await w.lauf(0.55, (t) => {
        tier.haende(griff, [x + 0.75 * t, y + 0.1 * t - 0.25, 0.4]);
        p.x = x + 0.28 * t;
        tier.leib.rotation.z = -0.35 * t;
      });
      tier.stimmung("schreck");
      kroko.auge(1);
      const zielX = Math.max(1.4, Math.min(lage.breite - 1.6, x + 1.1));
      void w.fahre(kroko.gruppe, { ort: [zielX - 0.95, lage.fluss + 0.02, -1.4] }, 0.75, KURVE.sanft);
      await w.warte(0.3);
      const von = p.clone(),
        yEnd = lage.fluss + 0.95;
      klangSprung?.();
      await w.lauf(
        0.45 + Math.max(0, von.y - yEnd) * 0.035,
        (t) => {
          p.set(von.x + (zielX - von.x) * t, von.y + 0.9 * t * (1 - t) * 2 + (yEnd - von.y) * t * t, von.z + (-1.35 - von.z) * t);
          tier.haende([p.x - 0.55, p.y + 0.6 + Math.sin(t * 30) * 0.15, p.z], [p.x + 0.55, p.y + 0.6 - Math.sin(t * 30) * 0.15, p.z]);
          tier.leib.rotation.z = -0.35 + 0.35 * t;
        },
        KURVE.gerade,
      );
      reiter = true;
      spritzer(zielX, -1, 34);
      tier.haende(null, null);
      tier.beine(0.4);
      tier.gruppe.rotation.set(0, 0, 0);
      await w.lauf(0.4, (t) => (kroko.gruppe.position.y = lage.fluss + 0.02 - 0.28 * Math.sin(Math.PI * t)), KURVE.gerade);
      kroko.auge(0.2);
      tier.stimmung("traurig");
      tier.schau(0.2, -0.2);
    },
    warteAffe,
    /** Ausschnitt: Punkte, die zu sehen sein müssen */
    zeige(punkte = [], dauer = 0) {
      const xs = punkte.map((q) => q[0]),
        ys = punkte.map((q) => q[1]),
        by = lage.bananen.map((q) => q[1]);
      // Lange Stäbe dürfen beim Halten über den Rand ragen, sonst schrumpft die Schlucht zu stark
      const hoch = Math.max(lage.basis, lage.oben),
        knapp = (x, von, bis) => Math.min(bis, Math.max(von, x));
      const neu = {
        min: [knapp(Math.min(...xs) - 0.4, -3, -2.1), knapp(Math.min(...ys) - 0.3, lage.fluss - 1.2, lage.fluss - 0.35), 0],
        max: [
          knapp(Math.max(...xs) + 0.7, lage.breite + 2.3, lage.breite + 3.6),
          knapp(Math.max(...ys.map((y) => y + 0.6), ...by.map((y) => y + 0.8)), hoch + 1.7, hoch + 3.2),
          0,
        ],
        richtung: [0, 0.085, 1],
        rand: [4, 6, 4, 6],
      };
      const text = JSON.stringify(neu);
      if (text === ausschnitt) return Promise.resolve();
      ausschnitt = text;
      return w.zeige(neu, dauer);
    },
    /** Weltpunkt in Pixeln der Bühne */
    pixel: ([x, y], z = 0) => w.schirm([x, y, z]),
    masstab: () => w.massstab([lage.breite / 2, 2, 0]),
    ebene(e) {
      const q = w.aufEbene(e, 0, [0, 0, 1]);
      return q ? [q.x, q.y] : null;
    },
    haltepunkt: (ende, t = 1) => (gehalten[ende] ? spitzeVon(ende, gehalten[ende].l * t, gehalten[ende].w) : null),
    spitzen: () => ["a", "b"].filter((x) => gehalten[x]).map((x) => spitzeVon(x, gehalten[x].l, START)),
    affenplatz: () => s.pixel([tier.gruppe.position.x, tier.gruppe.position.y], tier.gruppe.position.z),
  };
  async function falle(ende, nach) {
    const h = gehalten[ende];
    if (!h) return;
    gehalten[ende] = null;
    h.man.visible = false;
    // um die Mitte drehen
    const l = h.netz.userData.laenge && h.s.art === "tele" ? 6 : h.l,
      a = h.gruppe.rotation.z,
      m = [h.gruppe.position.x + (Math.cos(a) * l) / 2, h.gruppe.position.y + (Math.sin(a) * l) / 2],
      g = new THREE.Group();
    w.szene.add(g);
    g.position.set(m[0], m[1], 0.35);
    h.gruppe.position.set(-l / 2, 0, 0);
    h.gruppe.rotation.z = 0;
    g.add(h.gruppe);
    g.rotation.z = a;
    const dreh = (ende === "a" ? -1 : 1) * 1.1,
      tief = lage.fluss - 0.6,
      raus = Math.max(0, 1.6 - m[0]); // vom Fels weg, damit alles ins Wasser fällt
    let nass = false;
    await w.lauf(
      0.5 + Math.max(0, m[1] - tief) * 0.03,
      (t) => {
        g.position.x = m[0] + raus * t;
        g.position.y = m[1] + (tief - m[1]) * t * t;
        g.position.z = 0.35 + 0.5 * t;
        g.rotation.z = a + dreh * t;
        if (!nass && t > 0.86) ((nass = true), spritzer(m[0] + raus, 0.9));
      },
      KURVE.gerade,
      nach,
    );
    void w.lauf(0.7, (t) => ((g.position.y = tief - 1.4 * t), (g.rotation.z = a + dreh * (1 + t * 0.2)))).then(() => w.entsorge(g));
  }
  return s;
}
