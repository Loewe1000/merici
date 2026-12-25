// Bühne: Planung von oben (plan.js) und der Lauf. Im Lauf bleibt die Kamera stehen, die Welt wird mit dem Wichtel größer und kleiner.
// Orte im Lauf sind Meter, die Gruppe `welt` rechnet sie in Bühneneinheiten um (1 = Wichtel in Ruhe).
import * as THREE from "three";
import { KURVE } from "../../spielwerk/welt.js";
import { baueWichtel } from "./figuren.js";
import { streue, vergissFormen } from "./natur.js";
import { bauePlan } from "./plan.js";
import { baueBand, baueBogen, baueKirsche, baueLoch, baueMauer, baueTeich, baueZiel, SCHRAEG } from "./stationen.js";
import { lies, wert } from "./regeln.js";

const klemm = (x, a, b) => Math.max(a, Math.min(b, x)),
  LILA = [0xc7a7f2, 0xf4e9ff, 0x8a63c9, 0xf6d58a];

const stand = (d) => (d.updateWorldMatrix(true, false), d.matrixWorld);

export function baueSzene(r, w) {
  const boden = new THREE.Mesh(new THREE.CircleGeometry(160, 48), new THREE.MeshStandardMaterial({ color: 0x93bd62, roughness: 1 }));
  boden.rotation.x = -Math.PI / 2;
  boden.receiveShadow = true;
  w.szene.add(boden);
  const wichtel = [baueWichtel(0), baueWichtel(1)],
    plan = bauePlan(r, w, wichtel),
    buehne = new THREE.Group(), // wackelt, wenn ein Riese auftritt
    welt = new THREE.Group(),
    schleier = document.createElement("div");
  schleier.id = "schleier";
  r.$("schilder").before(schleier);
  buehne.add(
    welt,
    baueBand(
      [
        [-60, 0],
        [-20, 0],
        [0, 0],
        [20, 0],
        [60, 0],
      ],
      0.44,
      0xf0dcb0,
      0.006,
    ),
  );
  buehne.visible = false;
  w.szene.add(buehne);
  for (const x of wichtel) x.ding.rotation.order = "YXZ"; // erst umfallen, dann drehen

  // ---- Lauf: Zustand
  let leute = [], // { w: Wichtel, h, x, y, gang, laeuft, soll }
    fokus = 0,
    z = 1,
    zSoll = 1,
    o = -0.6,
    oSoll = -0.6,
    haelt = false,
    beben = 0,
    tempo = 1,
    bogenOrt = 0,
    station = null,
    umgebung = null, // was streue() schon verteilt hat
    schritt = 0;
  const schilder = new Map();

  w.jeBild((dt, t) => {
    if (buehne.visible) {
      const k = 1 - Math.exp(-dt * 5.5 * tempo);
      if (!haelt) z = Math.exp(Math.log(z) + (Math.log(zSoll) - Math.log(z)) * k);
      o += (oSoll - o) * k;
      const l = leute[fokus];
      welt.scale.setScalar(1 / z);
      welt.position.x = o - l.x / z;
      beben = Math.max(0, beben - dt * 1.6);
      buehne.position.y = w.ruhig ? 0 : Math.abs(Math.sin(t * 28)) * 0.05 * beben; // nur nach oben, sonst taucht der Weg in den Boden
      for (const p of leute) {
        p.w.ding.position.set(p.x, p.y, p.z);
        p.w.ding.scale.setScalar(p.h);
        const alt = Math.floor(p.gang / Math.PI);
        p.gang += dt * 11 * tempo * p.laeuft;
        if (p.laeuft > 0.5 && Math.floor(p.gang / Math.PI) !== alt) tritt(p);
      }
    }
    for (const p of leute.length ? leute : wichtel.map((x) => ({ w: x, gang: 0, laeuft: 0 }))) p.w.tick(t, p.gang, p.laeuft);
    stelleSchilder();
  });
  function tritt(p) {
    const gross = klemm(Math.log10(p.h / 2) / 2, 0, 1);
    if (p === leute[0]) schritt++;
    r.klang.ton(klemm(260 * p.h ** -0.45, 45, 1500), {
      dauer: 0.07 + gross * 0.12,
      staerke: 0.05 + gross * 0.16,
      art: "triangle",
      bis: klemm(180 * p.h ** -0.45, 35, 1100),
    });
    if (p.h >= 8 && !w.ruhig) {
      beben = Math.max(beben, 0.25 + gross * 0.4);
      staub(p.x, 6, 0.8);
    }
  }
  const einheit = (x, y = 0) => [o + (x - leute[fokus].x) / z, y / z, 0.1];
  const staub = (x, n = 12, tempoS = 1.6, farben = [0xf7ead0, 0xe6d3a8]) =>
    void w.funken(einheit(x, 0.02 * z), farben, { n, tempo: tempoS, dauer: 0.6, groesse: 0.09, schwere: 3, hoch: 0.5 });

  // ---- Schilder aus HTML, folgen Orten in der Welt
  function stelleSchilder() {
    const f = r.frei();
    for (const s of schilder.values()) {
      const p = s.ort();
      s.el.style.visibility = p ? "" : "hidden";
      s.da = null;
      if (!p) continue;
      s.b ||= s.el.offsetWidth;
      s.h ||= s.el.offsetHeight;
      // mehrere Orte zur Wahl: der erste, an dem kein früheres Schild verdeckt wird
      let wie = Infinity;
      for (const ort of [p].flat()) {
        const q = w.schirm(ort);
        let x = q.x - s.b / 2,
          y = q.y - s.h * s.anker;
        if (s.halten) ((x = klemm(x, f.x + 4, f.x + f.b - s.b - 4)), (y = klemm(y, f.y + 2, f.y + f.h - s.h - 4)));
        const deckt = Array.isArray(p) ? verdeckt(s, x, y) : 0;
        if (deckt < wie) ((wie = deckt), (s.da = { x, y }));
        if (!wie) break;
      }
      s.el.style.transform = `translate(${s.da.x.toFixed(1)}px, ${s.da.y.toFixed(1)}px)`;
    }
  }
  function verdeckt(s, x, y) {
    let summe = 0;
    for (const a of schilder.values()) {
      if (a === s) break;
      if (!a.da) continue;
      const b = Math.min(x + s.b, a.da.x + a.b) - Math.max(x, a.da.x) + 4,
        h = Math.min(y + s.h, a.da.y + a.h) - Math.max(y, a.da.y) + 2;
      if (b > 0 && h > 0) summe += b * h;
    }
    return summe;
  }
  /** ort(): Punkt, null (unsichtbar) oder Punkte zur Wahl. anker: 0 = hängt unter dem Punkt, 1 = steht darüber. halten: bleibt im Bild */
  function schild(id, html, ort, { klasse = "", anker = 1, halten = false } = {}) {
    let s = schilder.get(id);
    if (!html) {
      s?.el.remove();
      schilder.delete(id);
      return;
    }
    if (!s) {
      s = { el: document.createElement("div") };
      r.$("schilder").append(s.el);
      schilder.set(id, s);
    }
    Object.assign(s, { ort, anker, halten, b: 0, h: 0 });
    s.el.className = "schild " + klasse;
    s.el.innerHTML = html;
    stelleSchilder();
  }
  function alleSchilderWeg() {
    for (const s of schilder.values()) s.el.remove();
    schilder.clear();
  }
  r.beiMass(() => {
    for (const s of schilder.values()) s.b = s.h = 0;
    if (buehne.visible) rahme();
    else plan.passe();
  });

  // ---- Bewegungen im Lauf
  const lauf = (dauer, tu, kurve = KURVE.gerade) => w.lauf(dauer / tempo, tu, kurve);
  function geh(p, x, flott = 1) {
    const von = p.x,
      dauer = Math.abs(x - von) / p.h / (3.3 * flott);
    p.laeuft = 1;
    return lauf(dauer, (k) => (p.x = von + (x - von) * k)).then(() => (p.laeuft = 0));
  }
  function sprung(p, x, hoch, dauer = 0.6, y = 0) {
    const vx = p.x,
      vy = p.y;
    return lauf(dauer, (k) => {
      p.x = vx + (x - vx) * k;
      p.y = vy + (y - vy) * k + hoch * 4 * k * (1 - k);
    });
  }
  const leiter = () => leute[0],
    abstand = () => leiter().h * 0.72,
    alle = (tu) => Promise.all(leute.map(tu));
  function zoom(p, weite = 1, ort = -0.6) {
    zSoll = p.h * weite;
    oSoll = ort < 0 && r.frei().b < r.frei().h * 1.25 ? ort * 0.75 : ort; // hochkant ist weniger Platz
  }
  /** Wer als Winzling scheitert, soll zu sehen sein: Kamera näher heran, wenn sie weit weg ist */
  function naeher(p, weite, ort) {
    if (zSoll <= p.h * weite) return;
    zSoll = p.h * weite;
    oSoll = ort;
  }
  function rahme() {
    const f = r.frei(),
      hoch = f.b < f.h * 1.25;
    void w.zeige({
      min: hoch ? [leute[1] ? -1.8 : -1.35, 0, 0] : [-2.2, 0, 0], // hochkant braucht der zweite Wichtel links Platz
      max: hoch ? [1.35, 2.3, 0] : [2.2, 2.35, 0],
      richtung: [-0.24, 0.27, 1],
      rand: [10, 4, 26, 4],
    });
  }
  const saatZahl = () => (Math.random() * 1e6) | 0;
  function leereWelt() {
    for (const k of [...welt.children]) {
      if (wichtel.some((x) => x.ding === k)) continue;
      k.traverse((d) => d.isInstancedMesh && d.dispose());
      w.entsorge(k);
    }
    station = null;
    umgebung = { massive: [], bauten: [] };
  }

  const s = {
    plan,
    schild,
    alleSchilderWeg,
    /** Größe eines Wichtels auf dem Schirm für die Schilder */
    kopf: (i) => () => {
      const d = leute[i]?.w.ding;
      if (!d?.visible) return null;
      const steckt = d.rotation.z < -1; // Kopf im Loch: Schild über die Stiefel
      const v = new THREE.Vector3(0, steckt ? 0.05 : 1.05, 0).applyMatrix4(stand(d));
      if (steckt) v.y += (0.2 * leute[i].h) / z;
      const x = w.schirm(v).x,
        f = r.frei();
      return x > f.x - 12 && x < f.x + f.b + 12 ? v : null; // ein Schild am Rand ohne Figur sagt nichts
    },
    async blende(tu) {
      schleier.classList.add("an");
      await w.warte(0.2 / tempo);
      tu();
      await w.warte(0.06);
      schleier.classList.remove("an");
    },
    /** alles auf Planung stellen */
    zurPlanung(garten, folge, markiert) {
      schleier.classList.remove("an");
      leereWelt();
      leute = [];
      buehne.visible = false;
      buehne.position.y = 0;
      plan.gruppe.visible = true;
      plan.baue(garten, folge, markiert);
      void plan.zeige();
    },
    tempo(x) {
      tempo = x;
    },
    // ---- Lauf
    beginne(start) {
      leereWelt();
      plan.gruppe.visible = false;
      buehne.visible = true;
      fokus = 0;
      haelt = false;
      beben = 0;
      const hs = start.map((t) => wert(lies(t)));
      leute = hs.map((h, i) => ({ w: wichtel[i], h, x: -2.4 * hs[0] - i * 0.72 * hs[0], y: 0, z: i * 0.16 * hs[0], gang: i, laeuft: 0 }));
      wichtel.forEach((x, i) => {
        x.ding.visible = !!hs[i];
        if (!hs[i]) return;
        welt.add(x.ding);
        x.ding.rotation.set(0, 0.85, 0);
        x.pose = {};
        x.miene("froh");
      });
      z = zSoll = hs[0];
      o = oSoll = -0.9;
      bogenOrt = 0;
      welt.add(streue(hs[0], -2 * hs[0], 5, [[-0.9 * hs[0], 0.9 * hs[0]]], 8, umgebung));
      s.stelleBogen();
      rahme();
    },
    stelleBogen() {
      const h = leiter().h,
        b = baueBogen();
      b.ding.position.set(bogenOrt, 0, 0);
      b.ding.scale.setScalar(h * 1.12);
      welt.add(b.ding);
      s.bogen = { ...b, h };
    },
    bogenSchild: () => {
      const b = s.bogen;
      return b && b.ding.parent && b.h / z > 0.3 && b.h / z < 3 ? new THREE.Vector3(0, 0.8, 0.05).applyMatrix4(stand(b.ding)) : null;
    },
    async zumBogen() {
      zoom(leiter());
      await alle((p, i) => geh(p, bogenOrt - 0.42 * p.h - i * abstand()));
    },
    /** durch den Bogen: aus h wird neu[i]. Der Zoom kommt etwas später nach, so sieht man das Wachsen */
    async wandle(neu) {
      const x0 = bogenOrt,
        alt = leiter().h,
        faktor = neu[0] / alt,
        auf = faktor > 1;
      station = null;
      haelt = true;
      r.klang.glocke(auf ? 440 : 990);
      void w.funken(einheit(x0, alt * 0.9), LILA, { n: 30, tempo: 2.6, dauer: 0.8, groesse: 0.08, schwere: 1.5 });
      const dauer = 0.85,
        weg = alt * (0.55 + leute.length * 0.72),
        neuX = x0 + weg; // hier steht er danach, die neue Umgebung gehört dorthin
      welt.add(streue(neu[0], neuX, saatZahl(), [[neuX - neu[0] * 0.6, neuX + neu[0] * 14]], 13, umgebung));
      r.klang.ton(auf ? 220 : 700, { dauer: dauer * 0.9, bis: auf ? 70 : 2100, staerke: 0.12, art: "triangle" });
      void w.warte(0.3 / tempo).then(() => ((haelt = false), (zSoll = neu[0]), (oSoll = -0.6)));
      await alle(async (p, i) => {
        const h0 = p.h,
          v = p.x,
          ziel = x0 + weg - i * 0.72 * alt;
        p.laeuft = 1;
        p.w.miene("schreck");
        await lauf(dauer, (k) => {
          p.x = v + (ziel - v) * KURVE.raus(k);
          const q = klemm((k - 0.16) / 0.84, 0, 1),
            feder = q + Math.sin(q * Math.PI * 3) * 0.05 * (1 - q);
          p.h = h0 * (neu[i] / h0) ** feder;
        });
        p.h = neu[i];
        p.laeuft = 0;
        p.w.miene("froh");
      });
      haelt = false;
      // neuer Abstand der beiden passt zur neuen Größe
      if (leute[1]) ((leute[1].z = 0.16 * neu[0]), (leute[1].x = leiter().x - abstand()));
      if (neu[0] >= 6 && auf) {
        beben = 1;
        r.klang.wumms();
        staub(leiter().x, 18, 2.2);
      }
      await lauf(0.15, () => {});
    },
    /** Hindernis passend zur Größe aufbauen und hingehen. grenzen in Metern */
    async zurStation([art, a, b]) {
      const h = leiter().h,
        x = leiter().x,
        A = wert(lies(a)),
        B = b ? wert(lies(b)) : A;
      let ding, ort, stopp, raus, hoch, teile;
      if (art === "mauer") {
        const dick = A >= 30 ? 0.42 : 0.27; // Berge sind dicker als Mauern, beide stehen schräg
        hoch = klemm(A / h, 0.1, 10) * h;
        ding = baueMauer(A, klemm((3.4 * h) / hoch, 1.6, 30));
        ort = x + 2 * h + (dick + 0.03) * hoch;
        stopp = (p) => ort - 0.4 * p.h - hoch * dick;
        raus = ort + 0.6 * h + hoch * dick;
      } else if (art === "loch") {
        hoch = klemm(A / h, 0.12, 2.6) * h;
        ding = baueLoch(A, Math.max(1.9, (1.9 * h) / hoch));
        ort = x + 1.9 * h + 0.2 * hoch;
        stopp = (p) => ort - 0.45 * p.h;
        raus = ort + ding.userData.halb * hoch + 0.35 * h;
      } else if (art === "teich") {
        hoch = klemm(Math.sqrt(A * B) / h, 0.22, 4.5) * h;
        teile = baueTeich();
        ding = teile.ding;
        ort = x + 1.5 * h + 1.7 * hoch;
        stopp = () => ort - 1.62 * hoch;
        raus = ort + 1.75 * hoch + 0.2 * h;
      } else {
        hoch = klemm(A / h, 0.1, 9) * h;
        teile = baueKirsche();
        ding = teile.ding;
        ort = x + 2.2 * h;
        stopp = () => ort;
        raus = ort + 0.6 * h;
      }
      ding.position.set(ort, 0, 0);
      ding.scale.setScalar(hoch);
      welt.add(ding);
      station = { art, ding, ort, hoch, stopp, raus, teile, A, h };
      const oben = art === "loch" ? hoch * 1.15 : art === "teich" ? hoch * 1.05 : art === "kirsche" ? hoch * 1.42 : hoch;
      station.schild = new THREE.Vector3(
        ort + (art === "kirsche" ? 0.1 * hoch : art === "teich" && hoch < 0.7 * h ? 1.7 * hoch + 0.35 * h : 0),
        oben,
        art === "teich" ? -0.9 * hoch : 0,
      );
      // weit genug herausgehen, dass Wichtel und Hindernis zusammen zu sehen sind
      const weit = klemm(art === "teich" ? hoch / h / 0.95 : hoch / h / 1.95, 1, 7);
      zoom(leiter(), weit, art === "teich" ? -1.05 / Math.max(1, weit * 0.6) : weit > 1.4 ? -0.35 : -0.55);
      await alle((p, i) => geh(p, stopp(p) - (i ? Math.max(abstand(), p.h) : 0)));
    },
    stationSchild: () => (station ? station.schild.clone().applyMatrix4(stand(welt)) : null),
    /** Wichtel i nimmt das Hindernis */
    async nimm(i) {
      const p = leute[i],
        t = station;
      if (i) await geh(p, t.stopp(p), 1.5);
      const raus = t.raus - i * abstand();
      if (t.art === "mauer") {
        r.klang.wusch();
        await lauf(0.1, (k) => (p.w.pose.streck = 1 - 0.14 * k));
        p.w.pose = { arme: 1 };
        await sprung(p, raus, t.hoch + 0.2 * p.h, 0.62);
        lande(p);
      } else if (t.art === "loch") {
        await geh(p, t.ort + 0.25 * t.hoch, 1.2);
        p.w.ding.visible = false;
        r.klang.rausch({ dauer: 0.3, staerke: 0.06, von: 500 });
        const v = p.x;
        await lauf(0.42, (k) => (p.x = v + (raus - 0.3 * p.h - v) * k));
        p.w.ding.visible = true;
        await geh(p, raus, 1.2);
      } else if (t.art === "teich") {
        for (const b of t.teile.blaetter) {
          await sprung(p, t.ort + b.position.x * t.hoch, 0.35 * p.h, 0.3, 0.065 * t.hoch);
          r.klang.ton(klemm(500 * p.h ** -0.3, 90, 1600), { dauer: 0.09, staerke: 0.09, art: "sine" });
          void w.fahre(b, { ort: [b.position.x, 0.02, b.position.z] }, 0.12).then(() => w.fahre(b, { ort: [b.position.x, 0.05, b.position.z] }, 0.3));
        }
        await sprung(p, raus, 0.35 * p.h, 0.3);
        lande(p, 0.6);
      } else {
        await lauf(0.25, (k) => (p.w.pose = { arme: k, blick: -0.35 * k }));
        r.klang.fang(5);
        const f = t.teile.frucht,
          y = f.position.y;
        void w.funken(einheit(t.ort, t.hoch), [0xb3203c, 0xf6a5b0, 0x86b955], { n: 16, tempo: 1.6, dauer: 0.7, groesse: 0.07 });
        await lauf(0.4, (k) => (f.scale.setScalar(1 - 0.9 * k), (f.position.y = y - 0.42 * k), (f.position.z = 0.2 * k)));
        f.visible = false;
        p.w.pose = {};
        await sprung(p, p.x, 0.22 * p.h, 0.32);
        await geh(p, raus, 1.3);
      }
      p.w.pose = {};
      p.y = 0;
    },
    /** Wichtel i kommt nicht durch. grund: "klein" oder "gross" */
    async scheitere(i, grund) {
      const p = leute[i],
        t = station,
        dreh = p.w.ding.rotation.y,
        zurKamera = () => lauf(0.2, (k) => (p.w.ding.rotation.y = dreh + (0.4 - dreh) * k));
      if (i)
        ((fokus = 1), (o = o + (p.x - leute[0].x) / z), (oSoll = -0.5), (zSoll = Math.max(p.h * 1.3, t.hoch / 1.95)), await geh(p, t.stopp(p), 1.5));
      if (t.art === "mauer") {
        p.w.pose = { blick: -0.45, arme: 0.9 };
        for (let k = 0; k < 3; k++) {
          r.klang.ton(klemm(520 * p.h ** -0.35, 90, 1900), {
            dauer: 0.12,
            staerke: 0.08,
            bis: klemm(700 * p.h ** -0.35, 110, 2400),
            art: "triangle",
          });
          await sprung(p, p.x, Math.min(0.42 * p.h, 0.6 * t.hoch), 0.34);
        }
        p.w.miene("traurig");
        naeher(p, 2.4, -0.35);
        void zurKamera();
        await lauf(0.2, (k) => (p.w.pose = { blick: -0.45 + 0.6 * k, arme: 0.9 * (1 - k) }));
      } else if (t.art === "loch") {
        const passt = p.h / t.hoch;
        p.w.miene("schreck");
        if (passt < 2.6) {
          // Kopf voran hinein, die Beine schauen heraus
          const v = p.x,
            vz = p.z,
            weg = 0.5 * p.h;
          r.klang.rausch({ dauer: 0.25, staerke: 0.15, von: 400 });
          await lauf(0.32, (k) => {
            p.w.ding.rotation.set(0, dreh + (SCHRAEG - dreh) * k, -1.42 * k);
            p.x = v + (t.ort - weg * Math.cos(SCHRAEG) - v) * k;
            p.z = vz + (weg * Math.sin(SCHRAEG) - vz) * k;
            p.y = 0.4 * t.hoch * k;
          });
          r.klang.klack();
          beben = 0.4;
          p.w.pose = { zappel: 1 };
        } else {
          await geh(p, t.ort - 0.22 * p.h, 2);
          r.klang.wumms();
          beben = 0.6;
          staub(p.x + 0.2 * p.h, 10, 1.2);
          const v = p.x;
          await lauf(0.3, (k) => {
            p.x = v - 0.35 * p.h * k;
            p.w.ding.rotation.z = 0.5 * Math.sin(k * Math.PI);
          });
          p.w.miene("traurig");
          p.w.pose = { blick: 0.35 };
        }
        await lauf(0.5, () => {});
      } else if (t.art === "teich") {
        const blatt = t.teile.blaetter[0];
        p.w.miene("schreck");
        p.w.pose = { arme: 0.8 };
        if (grund === "klein") {
          await sprung(p, t.ort - 1.4 * t.hoch, 0.4 * p.h, 0.4);
          platsch(p, t, 0.5);
          naeher(p, 1.7, -0.25);
          await lauf(0.35, (k) => (p.y = (0.04 * t.hoch - 0.3 * p.h) * k), KURVE.raus);
        } else {
          await sprung(p, t.ort - 0.92 * t.hoch, 0.35 * p.h, 0.4, 0.04 * t.hoch);
          await lauf(0.18, () => {});
          platsch(p, t, 1);
          void w.fahre(blatt, { ort: [blatt.position.x, -0.08, blatt.position.z] }, 0.2);
          await lauf(0.35, (k) => (p.y = -0.26 * p.h * k), KURVE.raus);
        }
        p.w.pose = { arme: 0.55, blick: -0.1 };
        void zurKamera();
        await lauf(0.35, () => {});
      } else if (grund === "klein") {
        const reicht = klemm(1 + (t.hoch / p.h - 1) * 0.6, 1, 1.1);
        for (let k = 0; k < 2; k++)
          await lauf(0.35, (q) => (p.w.pose = { streck: 1 + (reicht - 1) * Math.sin(q * Math.PI), arme: Math.sin(q * Math.PI), blick: -0.4 }));
        p.w.miene("traurig");
        p.w.pose = {};
        r.klang.ton(330, { dauer: 0.2, bis: 250, staerke: 0.08, art: "triangle" });
        await lauf(0.3, () => {});
        await geh(p, t.raus, 1.3);
      } else {
        await lauf(0.5, (k) => (p.w.pose = { schau: Math.sin(k * Math.PI * 2) * 0.6, blick: -0.1 }));
        p.w.pose = {};
        r.klang.ton(330, { dauer: 0.2, bis: 250, staerke: 0.08, art: "triangle" });
        await geh(p, t.raus, 1.3);
      }
    },
    /** nach einer Station: Platz für den nächsten Bogen */
    weiter() {
      bogenOrt = leiter().x + 1.75 * leiter().h;
      zoom(leiter());
      s.stelleBogen();
      const h = leiter().h;
      if (leute[1] && !leute[1].w.ding.visible) leute[1].w.ding.visible = true;
      return h;
    },
    async insZiel(jubel) {
      const h = leiter().h,
        ziel = baueZiel(),
        x = leiter().x + 1.9 * h;
      station = null;
      ziel.position.set(x, 0, 0);
      ziel.scale.setScalar(h);
      welt.add(ziel);
      zoom(leiter(), 1, 0.1);
      await alle((p, i) => geh(p, x + 0.15 * h - i * abstand()));
      await alle((p) => {
        const von = p.w.ding.rotation.y;
        return lauf(0.2, (k) => (p.w.ding.rotation.y = von + (0.25 - von) * k));
      });
      if (!jubel) return void leute.forEach((p) => p.w.miene("traurig"));
      r.klang.jubel();
      for (let k = 0; k < 2; k++)
        void w.funken([(k - 0.5) * 1.6, 1.9, -0.2], [0xc4374a, 0xf2c14e, 0x2f7f83, 0xfff6e6, 0x8a63c9], {
          n: 45,
          tempo: 3.2,
          dauer: 1.9,
          groesse: 0.09,
          schwere: 3.2,
        });
      leute.forEach((p) => (p.w.pose = { arme: 1 }));
      for (let k = 0; k < 2; k++) (await alle((p) => sprung(p, p.x, 0.3 * p.h, 0.42)), h >= 6 && ((beben = 0.7), r.klang.wumms()));
    },
    raeume() {
      w.stopp();
      tempo = 1;
      schleier.classList.remove("an");
      alleSchilderWeg();
    },
    beende() {
      vergissFormen();
    },
    schritte: () => schritt,
    lage: () => ({ z, o, x: leute.map((p) => p.x), h: leute.map((p) => p.h) }),
  };
  function lande(p, stark = 1) {
    if (p.h >= 8) ((beben = 0.9), r.klang.wumms(), staub(p.x, 14, 1.8));
    else r.klang.ton(klemm(200 * p.h ** -0.4, 60, 900), { dauer: 0.1, staerke: 0.1 * stark, art: "triangle" });
    p.w.pose = { streck: 0.86 };
    void lauf(0.16, (k) => (p.w.pose.streck = 0.86 + 0.14 * k));
  }
  function platsch(p, t, stark) {
    r.klang.platsch();
    void w.funken(einheit(p.x, 0.05 * p.h), [0xbfe6ea, 0x8fd0d8, 0xffffff], { n: 26, tempo: 1.6 + stark, dauer: 0.8, groesse: 0.08, schwere: 7 });
  }
  return s;
}
