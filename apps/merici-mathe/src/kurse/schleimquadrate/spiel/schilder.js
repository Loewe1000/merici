// Schilder über der Bühne: Flächen auf den Schleimen, Breiten in den Spalten, Tafeln an den Wänden, Maß am gewählten Schleim
import { breite, flaeche, seite } from "./worte.js";

/** Tafel der Geräte: vorher, benutzt */
const GERAETE = {
  pumpe: ["Seite <span class='mathe'>· 2</span>", "<span class='wort'>Pumpe </span>leer"],
  messer: ["Fläche <span class='mathe'>: 2</span>", "<span class='wort'>Messer </span>benutzt"],
};

export function baueSchilder(r, s) {
  const feld = r.$("schilder");
  let lab = null,
    zahlen = new Map(), // Kammer → Schild
    spalten = [],
    tafeln = [],
    mass = null,
    gewaehlt = null,
    rem = 16; // Schriftgröße in Pixeln
  const neu = (klasse, html) => {
    const e = document.createElement("span");
    e.className = klasse;
    e.innerHTML = html;
    feld.append(e);
    return e;
  };
  const setze = (e, p, mehr = "") => p && (e.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)${mehr}`);

  s.w.jeBild(() => {
    if (!lab) return;
    for (const [k, e] of zahlen) setze(e, s.punkte.schleim(k));
    if (mass) {
      const m = s.punkte.kante(gewaehlt);
      mass.hidden = !m;
      if (m) {
        mass.style.width = m.b + "px";
        // Platz nach unten in rem, bis zur Wand oder bis zum Schild der Kammer darunter
        const drunter = tafeln
          .filter(({ p }) => p && Math.abs(p.x - m.x - m.b / 2) < 4 * rem && p.y > m.y)
          .reduce((a, { p }) => Math.min(a, (p.y - m.y) / rem - 1), m.drunter / rem);
        mass.classList.toggle("innen", drunter < 2.3 && drunter >= 1.3);
        mass.classList.toggle("eng", drunter < 1.3);
        mass.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`;
      }
    }
  });
  function lage() {
    rem = parseFloat(getComputedStyle(r.$("blatt")).fontSize);
    if (!lab) return;
    spalten.forEach((e, i) => setze(e, s.punkte.spalt(i)));
    tafeln.forEach((t) => setze(t.e, (t.p = s.punkte.schild(t.k))));
  }
  r.beiMass(() => requestAnimationFrame(lage));

  const z = {
    baue(neuesLab, st) {
      lab = neuesLab;
      feld.innerHTML = "";
      zahlen = new Map();
      mass = gewaehlt = null;
      spalten = [...lab.spalten, lab.aus].map((x) => neu("breite mathe", breite(x.breite)));
      tafeln = [
        ...lab.platten.map((p) => ({ k: p.k, e: neu("tafel platte", `<span class="wort">Platte </span>${breite(p.seite)}`) })),
        ...lab.geraete.map((g) => ({
          k: g.k,
          e: neu("tafel " + g.art, GERAETE[g.art][0]),
        })),
      ];
      z.stand(st);
      lage();
    },
    /** Flächen und eingerastete Platten nach dem Stand. ohne: Kammern, deren Zahl noch verborgen bleibt */
    stand(st) {
      for (const e of zahlen.values()) e.remove();
      zahlen = new Map();
      const alle = st.f.map((a, k) => [k, a]);
      if (st.raus) alle.push([-1, st.raus]);
      for (const [k, a] of alle) if (a) z.zahl(k, a);
      lab.platten.forEach((_, i) => tafeln[i].e.classList.toggle("an", !!(st.an & (1 << i))));
      lab.geraete.forEach((g, i) => {
        const e = tafeln[lab.platten.length + i].e,
          leer = !!(st.leer & (1 << i));
        e.classList.toggle("leer", leer);
        e.innerHTML = GERAETE[g.art][+leer];
      });
      z.waehle(null);
    },
    zahl(k, a) {
      zahlen.get(k)?.remove();
      const e = neu("flaeche" + (a < 16 ? " klein" : ""), `${flaeche(a)}<small class="mathe">cm²</small>`);
      zahlen.set(k, e);
      setze(e, s.punkte.schleim(k));
      return e;
    },
    ohneZahl(k) {
      zahlen.get(k)?.remove();
      zahlen.delete(k);
    },
    /** Schild zieht mit dem Schleim in eine andere Kammer um */
    zieh(von, nach) {
      const e = zahlen.get(von);
      zahlen.delete(von);
      if (e) zahlen.set(nach, e);
    },
    /** Maß an der Vorderkante: Seite als Wurzel */
    waehle(k, a) {
      mass?.remove();
      mass = null;
      gewaehlt = k;
      if (k === null) return;
      mass = neu("mass", `<i></i><b class="mathe">${seite(a)}<span class="cm"> cm</span></b>`);
    },
    /** Spalt kurz hervorheben: "eng" oder "" */
    spalt(nr, art) {
      spalten.forEach((e, i) => {
        e.classList.toggle("eng-jetzt", i === nr && art === "eng");
        e.classList.toggle("weg", i === nr && art === "weg");
      });
    },
    rechteck: (nr) => spalten[nr],
    tafel: (k) => tafeln.find((t) => t.k === k)?.e,
    lage,
  };
  return z;
}
