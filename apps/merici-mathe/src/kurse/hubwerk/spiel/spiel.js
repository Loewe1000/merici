// Ablauf und Bedienung: Werte im Term stellen, Roboter losschicken, zusehen. Rechnen tut regeln.js, zeigen szene.js.
import { formel, mit, v, zahl } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import * as R from "./regeln.js";
import { tipp } from "./tipps.js";
import { pi, raeder as raederWort, satz, term } from "./worte.js";

const RAD =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' +
    "M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4" +
    "l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L1.4 13.7v-3.4l2.7-.5.8-1.9-1.5-2.2 2.4-2.4L8 4.8l1.8-.8z" +
    'M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg>',
  ROBOTER =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' +
    "M11 1h2v3.1a8.5 8.5 0 1 1-2 0zM8.6 8.2a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z" +
    'm6.8 0a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zM8 15.4c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4z"/></svg>',
  HOCH = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M5 9l7-6 7 6"/></svg>',
  RUNTER = '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M5 3l7 6 7-6"/></svg>',
  WERT = { a: "Amplitude a", n: "Faktor b", c: "Verschiebung c", d: "Mittellinie d" };

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r;
  $("schilder").innerHTML = '<svg id="mass"></svg><div id="hammer"></div><div id="ort" hidden></div><div id="luecke" hidden></div>';
  let level = null,
    ort = {},
    halle = null,
    p = null,
    e = [], // Einstellung je Schiene
    phase = "leer", // stellt, faehrt, gewonnen, verloren
    bereit = false, // der nächste Roboter sitzt auf der Schiene
    gleich = false, // „Los“ schon getippt, während er noch klettert
    gemeldet = false,
    angekommen = 0, // so viele Räder zeigt der Zähler
    nr = 0, // Laufnummer: Abläufe einer alten Partie hören auf
    masse = null, // Fahrt, an der Periode und Amplitude stehen
    spalt = null,
    gezeigt = null, // angetipptes Rad
    rechnung = null,
    frei = null, // () => Rechtecke, die eine Karte nicht verdecken soll
    nur = null, // geführter Anfang: { k: nur dieser Wert lässt sich stellen, ziel: bis hierhin } oder { k: "los" }
    nachher = ""; // Karte nach der ersten geführten Fahrt

  // ---------- Partie ----------
  function starte(l, o = {}) {
    level = l;
    ort = o;
    halle = l.zufall ? R.zufallshalle(neueSaat()) : l;
    beginne(o.erklaeren);
  }
  /**
   * Ergebnis weg und den Platz der Bühne neu messen lassen (das macht der Rahmen beim Titel). Wurde das iPad beim Ergebnis gedreht,
   * hielte er sonst dessen Höhe für die des Bedienfelds. Erst das Ergebnis, dann der Titel
   */
  function ohneErgebnis() {
    r.ende(null);
    r.titel(level.name, level.zufall ? 0 : ort.nummer);
  }
  function beginne(einfuehrung = false) {
    nr++;
    r.karteZu();
    frei = null;
    nachher = "";
    ohneErgebnis();
    p = R.neuePartie(halle);
    e = p.lage.schienen.map((s) => ({ ...s.start }));
    phase = "stellt";
    bereit = true;
    gleich = false;
    gemeldet = false;
    masse = spalt = null;
    zeigeOrt(-1);
    baueTerme();
    erlaube(null);
    szene.tipp([]);
    r.satz(satz.laengster(p.lage), true); // hält von Anfang an den Platz für die längste Meldung frei
    r.satz(level.zufall ? `Hol mit ${p.lage.robos} Robotern mindestens ${p.lage.ziel} Zahnräder.` : kursiv(level.text));
    szene.baue(p.lage); // erst jetzt hat das Bedienfeld seine Höhe
    requestAnimationFrame(() => (szene.passe(), lageDazu()));
    r.hilfe({
      tipp: [kursiv(level.tipp), stufe(2), stufe(3)],
      erklaerung: () => void fuehrung(),
      mehr: [{ text: "Neu beginnen", tu: () => beginne() }],
    });
    male();
    if (einfuehrung) return void fuehrung();
    const gesehen = r.lies().gesehen ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ gesehen: [...gesehen, level.id] });
      void r.karte(kursiv(level.neu), { knopf: "Alles klar" });
    }
  }
  const stufe = (n) => ({
    text() {
      const x = tipp(p, n);
      szene.tipp(x.raeder);
      frei = () => x.raeder.map((i) => szene.rechteck("rad", i));
      return x.text;
    },
    zu: () => ((frei = null), szene.tipp([])),
  });
  /** Die Karte geht in die Ecke, in der sie am wenigsten von dem verdeckt, was gerade wichtig ist */
  r.karteOrt((b, h) => {
    const orte = frei?.() ?? p?.lage.raeder.map((q, i) => szene.rechteck("rad", i)) ?? [];
    if (p?.lage.haemmer.length) orte.push(szene.rahmen($("hammer")));
    if (!orte.length) return null;
    const f = r.frei(),
      xs = [f.x + f.b - b - 10, f.x + 10, f.x + (f.b - b) / 2],
      ys = [f.y + 10, f.y + f.h - h - 10];
    const teil = (x, y, q) => Math.max(0, Math.min(x + b, q.x + q.b) - Math.max(x, q.x)) * Math.max(0, Math.min(y + h, q.y + q.h) - Math.max(y, q.y));
    return ys.flatMap((y) => xs.map((x) => ({ x, y, w: orte.reduce((s, q) => s + teil(x, y, q), 0) }))).reduce((p, q) => (q.w < p.w - 1 ? q : p));
  });
  /** Variablen in Leveltexten kursiv, 2π : b als Formel */
  const kursiv = (t) =>
    t
      .replace(/2π : b/g, formel(`2π : ${v("b")}`))
      .replace(/\bt = (c|\d+)/g, (_, x) => formel(`${v("t")} = ${x === "c" ? v("c") : x}`))
      .replace(/H\(t\)/g, formel(`${v("H")}(${v("t")})`))
      .replace(/h₁\(4\)/g, formel(`${v("h")}<sub>1</sub>(4)`))
      .replace(/(\d+(?:,\d)?) (s|m)\b/g, (_, x, e) => formel(mit(x, e)))
      .replace(/(^| )([abcd])(?=[ ,.])/g, (_, w, x) => w + formel(v(x)));

  // ---------- Terme ----------
  function baueTerme() {
    const viele = p.lage.schienen.length > 1,
      feld = $("feld");
    feld.innerHTML =
      `<div id="terme" class="${viele ? "zwei" : ""}">${p.lage.schienen.map((s, i) => zeile(s, i, viele)).join("")}</div>` +
      '<button id="los" class="haupt" type="button">Los</button>';
    for (const b of feld.querySelectorAll(".steller button")) stelleAn(b);
    // Am Handy zeigt nur ein Term seine Steller, der andere geht beim Antippen auf
    const terme = [...feld.querySelectorAll(".term")],
      auf = (x) => terme.forEach((t) => t.classList.toggle("auf", t === x));
    for (const t of terme) if (!t.classList.contains("grau")) r.hoer(t, "click", () => auf(t));
    auf(terme.find((t) => !t.classList.contains("grau")));
    $("los").addEventListener("click", () => void los());
    $("hammer").innerHTML = p.lage.haemmer.map((h) => `<span>${formel(`${v("H")}(${v("t")}) = `)}${term(h)}</span>`).join("");
    zeigeWerte();
  }
  function zeile(s, i, viele) {
    const wert = (k) =>
      k in s.fest
        ? `<span class="fest">${k === "n" ? pi(s.fest.n) : zahl(s.fest[k])}</span>`
        : `<span class="steller" data-i="${i}" data-k="${k}">` +
          `<button type="button" data-um="1" aria-label="${WERT[k]} größer">${HOCH}</button><output></output>` +
          `<button type="button" data-um="-1" aria-label="${WERT[k]} kleiner">${RUNTER}</button></span>`;
    const name = viele ? `${v("h")}<sub>${i + 1}</sub>` : v("h"),
      ganzFest = R.WERTE.every((k) => k in s.fest);
    const klammer = "c" in s.fest && !s.fest.c ? v("t") : `<span>(${v("t")} −</span>${wert("c")}`,
      zu = "c" in s.fest && !s.fest.c ? ")" : "))";
    return (
      `<div class="term mathe ${ganzFest ? "grau" : `s${i}`}"><span class="name">${name}(${v("t")}) =</span>` +
      `${wert("a")}<span>· sin(</span>${wert("n")}<span>·</span>${klammer}<span class="zu">${zu}</span><span>+</span>${wert("d")}</div>`
    );
  }
  function zeigeWerte() {
    for (const s of $("feld").querySelectorAll(".steller")) {
      const { i, k } = s.dataset,
        x = e[i][k],
        w = R.WAHL[k],
        j = w.indexOf(x);
      s.querySelector("output").innerHTML = k === "n" ? pi(x) : zahl(x);
      for (const b of s.querySelectorAll("button")) b.setAttribute("aria-disabled", String(!(j + Number(b.dataset.um) in w)));
    }
  }
  /** Tippen stellt um eine Stufe, Halten läuft weiter */
  function stelleAn(b) {
    let uhr = 0;
    const halt = () => (clearTimeout(uhr), (uhr = 0));
    const lauf = (pause) => (uhr = setTimeout(() => (stelle(b), lauf(110)), pause));
    r.hoer(b, "pointerdown", (ev) => {
      if (!ev.isPrimary) return;
      stelle(b);
      halt();
      lauf(420);
    });
    for (const art of ["pointerup", "pointercancel", "pointerleave"]) r.hoer(b, art, halt);
    r.hoer(b, "click", (ev) => ev.detail === 0 && stelle(b)); // Tastatur
    r.hoer(b, "contextmenu", (ev) => ev.preventDefault());
  }
  function stelle(b) {
    if (phase !== "stellt" || !b.isConnected) return;
    const { i, k } = b.parentElement.dataset,
      w = R.WAHL[k],
      j = w.indexOf(e[i][k]) + Number(b.dataset.um);
    if (!(j in w) || (nur && (nur.k !== k || nur.ziel === e[i][k]))) return;
    e[i][k] = w[j];
    klang.ton(300 + j * 22, { dauer: 0.05, staerke: 0.05, art: "triangle" });
    szene.stelle(e);
    if (spalt) ((spalt = null), szene.ohneLuecke());
    masse = null;
    if (!frei) szene.tipp([]); // das zuletzt verfehlte Rad
    zeigeWerte();
    lageDazu();
  }
  /** Während des geführten Anfangs ist nur bedienbar, was gerade dran ist. null = alles */
  function erlaube(was) {
    nur = was;
    for (const s of $("feld").querySelectorAll(".steller")) s.classList.toggle("still", !!nur && nur.k !== s.dataset.k);
    $("los").classList.toggle("still", !!nur && nur.k !== "los");
    $("los").setAttribute("aria-disabled", String(!!nur && nur.k !== "los"));
  }
  function male() {
    if (phase !== "faehrt") angekommen = p.geholt; // während der Fahrt nichts verraten
    r.zaehler(
      `<span class="paar" role="text" aria-label="${angekommen} von ${p.lage.ziel} Zahnrädern">${RAD}` +
        `<span>${angekommen}<i class="von"> von </i>${p.lage.ziel}</span></span>` +
        `<span class="paar" role="text" aria-label="noch ${p.uebrig} Roboter">${ROBOTER}${p.uebrig}</span>`,
    );
    $("blatt").classList.toggle("faehrt", phase !== "stellt");
    lageDazu();
  }

  // ---------- Fahrt ----------
  async function los() {
    if (phase !== "stellt" || (nur && nur.k !== "los")) return;
    if (!bereit) return void (gleich = true); // der Roboter klettert noch
    const viele = e.length > 1,
      falsch = e.findIndex((s) => R.anschlag(s));
    if (falsch >= 0) {
      klang.klack();
      return r.satz(satz.anschlag(R.anschlag(e[falsch]), falsch, viele), true);
    }
    const meine = nr,
      einstellung = e.map((s) => ({ ...s })),
      vorher = p.geholt,
      f = R.zug(p, einstellung);
    phase = "faehrt";
    bereit = gleich = false;
    masse = spalt = null;
    zeigeOrt(-1);
    if (!nur) r.karteZu();
    szene.tipp([]);
    male();
    klang.rausch({ dauer: 0.7, staerke: 0.12, von: 700, bis: 2600 });
    await szene.fahrt(einstellung, f, {
      rad: (_, n) => klang.fang(n - 1),
      streift: () => klang.ton(170, { dauer: 0.12, staerke: 0.1, art: "triangle" }),
      stoss: () => klang.klack(),
      faellt: () => (spalten(f), klang.ton(620, { dauer: 0.5, staerke: 0.09, bis: 170 })),
      plumps: () => klang.wumms(),
    });
    if (meine !== nr) return;
    if (level.masse) masse = einstellung;
    if (f.ende.art === "tuer") klang.glocke(p.geholt > vorher ? 784 : 520);
    r.satz(f.ende.art === "tuer" ? satz.durch(f, p) : satz.sturz(f), true);
    if (f.ende.art === "tuer" && satz.knapp(f)) szene.tipp([satz.knapp(f).nr]);
    if (p.stand === "gewonnen" && !gemeldet) return gewonnen(meine);
    if (p.stand === "verloren") return verloren(meine);
    if (gemeldet && (!p.uebrig || !p.moeglich)) return ergebnis(meine);
    void weiter(meine);
  }
  function weiter(meine) {
    phase = "stellt";
    szene.stelle(e);
    male();
    if (nachher && p.fahrten.at(-1).ende.art === "tuer") void r.karte(nachher, { knopf: "Alles klar" });
    nachher = "";
    return szene.naechsterDran().then(() => {
      if (meine !== nr) return;
      bereit = true;
      if (gleich) void los();
    });
  }
  function spalten(f) {
    spalt = f.ende;
    lageDazu();
  }

  // ---------- Ende ----------
  const knopfWeiter = () => ({ text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() });
  async function gewonnen(meine) {
    phase = "gewonnen";
    gemeldet = true;
    male();
    szene.feiere(true);
    klang.jubel();
    melde.geschafft?.();
    await szene.w.warte(0.9);
    if (meine === nr) ergebnis(meine);
  }
  function ergebnis() {
    phase = "gewonnen";
    male();
    const best = R.besterPlan(p.alle, R.alleRaeder(p.lage), p.lage.robos).n,
      rekorde = r.lies().rekord ?? {},
      alt = rekorde[level.id] ?? 0,
      n = p.geholt,
      worte = [];
    worte.push(n >= best ? "Mehr sind mit drei Robotern nicht zu holen." : `Bestwert: ${best}.`);
    if (!level.zufall) {
      if (n > alt) r.merke({ rekord: { ...rekorde, [level.id]: n } });
      if (alt > n) worte.push(`Dein Rekord: ${alt}.`);
      else if (alt && n > alt) worte.push(`Bisher waren es ${alt}.`);
    }
    const mehr = p.uebrig > 0 && p.moeglich > 0;
    if (mehr) worte.push(p.uebrig === 1 ? "Ein Roboter wartet noch." : `${p.uebrig} Roboter warten noch.`);
    r.ende({
      titel: `${raederWort(n)} geholt`,
      text: worte.join(" "),
      fest: true,
      knoepfe: [
        mehr ? { text: "Weiterfahren", tu: fahreWeiter } : { text: "Noch einmal", tu: () => beginne() },
        ...(level.zufall ? [knopfWeiter(), { text: "Neue Lage", tu: neueLage, haupt: true }] : [{ ...knopfWeiter(), haupt: true }]),
      ],
    });
  }
  function fahreWeiter() {
    ohneErgebnis();
    requestAnimationFrame(() => (szene.passe(), lageDazu()));
    r.satz(`An der Wand hängen noch ${raederWort(R.zaehl(p.da))}.`);
    void weiter(nr);
  }
  async function verloren(meine) {
    phase = "verloren";
    male();
    szene.trist();
    klang.schade();
    melde.versuch?.();
    await szene.w.warte(1.1);
    if (meine !== nr) return;
    const f = p.fahrten.at(-1);
    r.ende({
      titel: `${p.geholt} von ${p.lage.ziel} Zahnrädern`,
      text: `${f.ende.art === "tuer" ? "" : satz.sturz({ ...f, raeder: [] }) + " "}${satz.zuWenig(p)}`,
      fest: true,
      knoepfe: [...(level.zufall ? [{ text: "Neue Lage", tu: neueLage }] : []), { text: "Noch einmal", tu: () => beginne(), haupt: true }],
    });
  }
  function neueLage() {
    halle = R.zufallshalle(neueSaat(), halle.art);
    beginne();
  }

  // ---------- Schilder ----------
  const HOF = (d) => `<path class="hof" d="${d}"/><path d="${d}"/>`;
  /** Periode und Amplitude an der letzten Kurve, Höhenunterschied, Ort eines Rads, Term des Hammers */
  function lageDazu() {
    if (!p) return;
    const P = szene.punkt,
      teile = [];
    if (masse)
      masse.forEach((s, i) => {
        const q = p.lage.schienen[i],
          T = 2 * s.n;
        // Tiefpunkte (oder Hochpunkte) im Abstand einer Periode, sonst die Nulldurchgänge
        const erste = (x0) => x0 + T * Math.ceil((q.von - x0) / T - 1e-9),
          tief = erste(s.c - s.n / 2),
          hoch = erste(s.c + s.n / 2),
          null0 = erste(s.c);
        const [t0, h] =
          hoch + T <= q.bis + 1e-9 ? [hoch, s.d + s.a + 0.22] : tief + T <= q.bis + 1e-9 ? [tief, s.d - s.a - 0.22] : [null0, s.d - 0.42];
        const l = P(q.von, s.d),
          re = P(q.bis, s.d);
        teile.push(`<path class="mitte" d="M${l.x} ${l.y}H${re.x}"/>`);
        if (t0 + T <= q.bis + 1e-9) {
          const a = P(t0, h),
            b = P(t0 + T, h);
          teile.push(
            HOF(`M${a.x} ${a.y}H${b.x}M${a.x + 7} ${a.y - 5}l-7 5 7 5M${b.x - 7} ${b.y - 5}l7 5-7 5`),
            schriftAn(
              [0.5, 0.35, 0.65, 0.2, 0.8].map((k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (h > s.d ? -9 : 22) })),
              `Periode ${T} s`,
              `${T} s`,
            ),
          );
        }
        const m = hoch <= q.bis ? hoch : tief,
          o = hoch <= q.bis ? 1 : -1,
          a = P(m, s.d),
          b = P(m, s.d + o * s.a),
          z = Math.sign(b.y - a.y);
        teile.push(
          HOF(`M${a.x} ${a.y}V${b.y}M${b.x - 5} ${b.y - z * 7}l5 ${z * 7} 5 ${-z * 7}`),
          schriftAn(
            [0.5, 0.3, 0.7].flatMap((k) =>
              ["start", "end"].map((wo) => ({
                x: a.x + (wo === "end" && m > q.von + 3 ? -8 : 8),
                y: a.y + (b.y - a.y) * k + 5,
                wo: m > q.von + 3 ? wo : "start",
              })),
            ),
            `Amplitude ${zahl(s.a)} m`,
            `${zahl(s.a)} m`,
          ),
        );
      });
    if (spalt?.art === "hammer") teile.push(stossbild(spalt));
    $("mass").innerHTML = teile.join("");
    const L = $("luecke");
    L.hidden = !spalt || spalt.art === "hammer";
    if (!L.hidden) {
      L.innerHTML = mit(Math.round(Math.abs(spalt.hier - spalt.dort) * 10) / 10, "m");
      // neben dem Balken, möglichst dort, wo kein Rad hängt
      const b = L.offsetWidth,
        orte = [0.5, 0.25, 0.75].flatMap((k) => {
          const q = P(spalt.t, spalt.hier + (spalt.dort - spalt.hier) * k);
          return [{ x: q.x - 12 - b, y: q.y }, ...(spalt.art === "luecke" ? [{ x: q.x + 12, y: q.y }] : [])];
        }),
        zu = ({ x, y }) =>
          p.lage.raeder.some((q, i) => {
            const z = szene.rechteck("rad", i);
            return p.da & (1 << q.nr) && z.x < x + b && z.x + z.b > x && Math.abs(z.y + z.h / 2 - y) < z.h / 2 + 14;
          }),
        platz = orte.find((o) => !zu(o)) ?? orte[0];
      L.style.left = platz.x + "px";
      L.style.top = platz.y + "px";
    }
    const O = $("ort");
    O.hidden = !gezeigt;
    if (gezeigt) {
      const q = P(gezeigt.t, gezeigt.h),
        B = $("blatt").clientWidth;
      O.style.left = Math.max(70, Math.min(B - 70, q.x)) + "px";
      O.style.top = q.y - szene.rechteck("rad", gezeigt.nr).h * 0.62 + "px";
    }
    const h = p.lage.haemmer[0],
      H = $("hammer");
    H.hidden = !h;
    if (h) {
      const b = H.offsetWidth / 2,
        f = r.frei();
      H.style.left = Math.max(f.x + b + 6, Math.min(f.x + f.b - b - 6, P(h.t, 0).x)) + "px";
      H.style.top = szene.decke() - 6 + "px";
    }
  }
  /** Beschriftung am ersten der Orte { x, y, wo }, an dem sie kein Rad verdeckt; passt sie nirgends, die kurze; sonst am ersten Ort */
  function schriftAn(orte, ...texte) {
    const zeichen = $("blatt").clientWidth < 800 ? 8.2 : 9.6,
      haengt = p.lage.raeder
        .filter((q) => p.da & (1 << q.nr))
        .map((q) => ({ ...szene.punkt(q.t, q.h), r: (szene.punkt(0, 0).y - szene.punkt(0, 1).y) * 0.27 })),
      frei = (t, { x, y, wo }) => {
        const b = t.length * zeichen,
          l = wo === "start" ? x : wo === "end" ? x - b : x - b / 2;
        return !haengt.some((z) => z.x + z.r > l && z.x - z.r < l + b && z.y + z.r > y - 14 && z.y - z.r < y + 3);
      };
    for (const t of texte) for (const o of orte) if (frei(t, o)) return text(o.x, o.y, t, o.wo);
    return text(orte[0].x, orte[0].y, texte[0], orte[0].wo);
  }
  /** Umrisse von Hammer und Roboter zu der Zeit, zu der er unter dem Hammer wäre, mit beiden Höhen */
  function stossbild({ t, hier, dort }) {
    const a = szene.punkt(t, dort),
      b = szene.punkt(t, hier),
      m = szene.punkt(t, dort - 1).y - a.y, // Pixel je Meter
      schild = (wer, h, x, y, rand, zuerst) => {
        const z = mit(Math.round(h * 10) / 10, "m").replace(/<[^>]+>/g, ""),
          orte = [zuerst, -zuerst].map((k) => ({ x: x + k * rand * m, y, wo: k > 0 ? "start" : "end" }));
        return schriftAn(orte, ...(m > 38 ? [`${wer} ${z}`] : []), z); // am Handy nur die Zahl
      };
    let ya = a.y,
      yb = b.y + 6;
    if (Math.abs(ya - yb) < 24) ya = yb + (ya < yb ? -24 : 24);
    return (
      `<g class="umriss">${HOF(`M${a.x - 0.2 * m} ${a.y}v${-0.58 * m}h${0.4 * m}v${0.58 * m}z`)}` +
      `${HOF(`M${b.x - 0.4 * m} ${b.y}a${0.4 * m} ${0.4 * m} 0 1 1 ${0.8 * m} 0a${0.4 * m} ${0.4 * m} 0 1 1 ${-0.8 * m} 0z`)}</g>` +
      schild("Hammer", dort, a.x, ya, hier - dort > 0.9 ? 0.32 : 0.52, 1) +
      schild("Roboter", hier, b.x, yb, 0.52, -1)
    );
  }
  const text = (x, y, t, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
  function zeigeOrt(i) {
    clearTimeout(rechnung);
    gezeigt = i < 0 ? null : p.lage.raeder[i];
    if (gezeigt) {
      $("ort").innerHTML = `${v("t")} = ${zahl(gezeigt.t)}<br>${v("h")} = ${zahl(gezeigt.h)}`;
      rechnung = setTimeout(() => zeigeOrt(-1), 3500);
    }
    if (p) lageDazu();
  }
  r.beiMass(() => requestAnimationFrame(lageDazu));
  r.hoer($("bild"), "pointerdown", (ev) => {
    if (!ev.isPrimary || !p || phase === "faehrt") return;
    const i = szene.unter(ev);
    if (i >= 0) klang.tipp();
    zeigeOrt(i);
  });

  // ---------- Geführter Anfang ----------
  function fuehrung() {
    if (phase !== "stellt") return;
    const meine = nr,
      alt = () => meine !== nr,
      steller = (i, k) => $("feld").querySelector(`.steller[data-i="${i}"][data-k="${k}"]`);
    if (level.id !== "hub-1" || p.fahrten.length) return kurz();
    const nennen = (k) => () => {
      const q = szene.rahmen(steller(0, k));
      return { x: q.x + 5, y: q.y, b: q.b - 10, h: q.h }; // Ring nicht über den Nachbarzeichen
    };
    let stellt = false;
    e = p.lage.schienen.map((s) => ({ ...s.start }));
    szene.stelle(e);
    zeigeWerte();
    lageDazu();
    frei = () => {
      if (!stellt) return [szene.rechteck("tuer")];
      const o = szene.punkt(-0.4, 4.6),
        u = szene.punkt(0.6, 2.5); // hier wandert die Schiene beim Stellen
      return [{ x: o.x, y: o.y, b: u.x - o.x, h: u.y - o.y }];
    };
    return r
      .fuehre([
        {
          text: `Der Roboter rollt in ${formel(mit(9, "s"))} nach rechts zur Tür. Dabei schwingt seine Schiene auf und ab.`,
          ziel: () => szene.rechteck("tuer"),
          start: () => erlaube({ k: "" }),
          weiter: "Weiter",
        },
        {
          text:
            `So weit schwingt die Schiene von der Mitte nach oben und nach unten: ` +
            `die Amplitude ${formel(v("a"))}. Stell ${formel(v("a"))} auf 2.`,
          ziel: nennen("a"),
          start: () => ((stellt = true), erlaube({ k: "a", ziel: 2 })),
          fertig: () => alt() || e[0].a === 2,
        },
        {
          text:
            `Nach ${formel(mit(9, "s"))} ist sie ganz unten und muss an der Tür in ${formel(mit(1, "m"))} Höhe sein. ` +
            `Also gehört die Mittellinie ${formel(v("d"))} auf 3.`,
          ziel: nennen("d"),
          start: () => erlaube({ k: "d", ziel: 3 }),
          fertig: () => alt() || e[0].d === 3,
        },
        {
          text: "Schick den ersten Roboter los und sieh zu.",
          ziel: () => $("los"),
          start: () => erlaube({ k: "los" }),
          fertig: () => alt() || p.fahrten.length > 0,
        },
      ])
      .then((ganz) => {
        if (alt()) return;
        frei = null;
        erlaube(null);
        if (ganz) nachher = "Die geholten Räder sind weg. Finde für den nächsten Roboter eine Einstellung, die durch die übrigen Räder führt.";
      });
  }
  const kurz = () =>
    r.fuehre([
      {
        text: "Stell die Werte im Term ein. Vor dem Start siehst du nur, wo die Schiene bei t = 0 steht.".replace("t = 0", formel(`${v("t")} = 0`)),
        ziel: () => $("terme"),
        weiter: "Weiter",
      },
      {
        text: `Der Roboter kommt jede Sekunde ein Feld weiter. Er nimmt jedes Rad mit, über dessen Mitte er rollt.`,
        ziel: () => szene.rechteck("roboter"),
        weiter: "Weiter",
      },
      ...(p.lage.haemmer.length
        ? [
            {
              text: `Der Hammer schwingt nach dem Term ${formel(`${v("H")}(${v("t")})`)}. Der Roboter muss unter ihm hindurchpassen.`,
              ziel: () => $("hammer"),
              weiter: "Weiter",
            },
          ]
        : []),
      {
        text: "Räder zählen nur, wenn der Roboter durch die Tür kommt. Tippe auf ein Rad, um seine Zeit und Höhe zu sehen.",
        ziel: () => szene.rechteck("tuer"),
        weiter: "Weiter",
      },
    ]);

  // ---------- Prüfungen ----------
  const probe = {
    stand: () => ({
      level: level.id,
      phase,
      bereit,
      geholt: p.geholt,
      ziel: p.lage.ziel,
      uebrig: p.uebrig,
      e: e.map((s) => ({ ...s })),
      satz: $("satz").textContent,
      fuehrt: r.fuehrt(),
      ende: !$("ende").hidden,
      letzte: p.fahrten.at(-1)?.ende.art ?? null,
      szene: szene.lage(),
    }),
    raffer: (x) => szene.w.raffer(x),
    lage: () => JSON.parse(JSON.stringify(p.lage)),
    rad: (i) => szene.rechteck("rad", i),
    zug: () => R.besterPlan(p.alle, p.da, p.uebrig).plan[0]?.e[0] ?? null,
    /** stellt über die Knöpfe ein */
    stelleEin(neu) {
      neu.forEach((s, i) =>
        R.WERTE.forEach((k) => {
          const st = $("feld").querySelector(`.steller[data-i="${i}"][data-k="${k}"]`);
          if (!st) return;
          for (let j = 0; j < 20 && e[i][k] !== s[k]; j++)
            stelle(st.querySelector(`[data-um="${R.WAHL[k].indexOf(s[k]) > R.WAHL[k].indexOf(e[i][k]) ? 1 : -1}"]`));
        }),
      );
    },
    async loese(fahrten = 9) {
      const meine = nr;
      while (phase === "stellt" && meine === nr && fahrten-- > 0) {
        while (!bereit && meine === nr) await new Promise((o) => setTimeout(o, 20));
        const z = probe.zug();
        if (!z) return;
        probe.stelleEin(z);
        await los();
      }
    },
    los,
    szene,
  };
  return { starte, probe, beende: () => (nr++, clearTimeout(rechnung)) };
}
