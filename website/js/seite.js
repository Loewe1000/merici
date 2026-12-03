/* Merici · Werbeseite. Reines JavaScript, keine Bibliotheken, nichts wird gespeichert oder gesendet. */

// Ziel des Knopfs „Demo-Zugang anfragen“. Solange leer, zeigt der Knopf einen Hinweis im Abschnitt „Selbst ausprobieren“.
const DEMO_ANFRAGE_LINK = "mailto:kontakt@mathemensch.de?subject=Merici%20Demo-Zugang&body=Hallo%2C%0A%0Aich%20m%C3%B6chte%20Merici%20Mathe%20ausprobieren.%0A%0ASchule%20und%20F%C3%A4cher%3A%20%0A";

(() => {
  "use strict";

  /* ---------- Demo-Knopf ---------- */
  const demoHinweis = document.getElementById("demo-hinweis");
  document.querySelectorAll(".js-demo").forEach((a) => {
    if (DEMO_ANFRAGE_LINK) {
      a.href = DEMO_ANFRAGE_LINK;
    } else {
      a.addEventListener("click", () => { if (demoHinweis) demoHinweis.hidden = false; });
    }
  });

  /* ---------- Hilfen ---------- */
  const STELLEN = ["Einer", "Zehner", "Hunderter", "Tausender", "Zehntausender", "Hunderttausender"];
  const KURZ = ["E", "Z", "H", "T", "ZT", "HT"];
  const zahl = (n) => {
    const s = String(n);
    return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };
  const zufall = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const el = (tag, attrs = {}, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else e.setAttribute(k, v);
    }
    for (const k of kinder) if (k != null) e.append(k);
    return e;
  };
  const leseZahl = (s) => {
    const t = String(s).replace(/[\s.  ]/g, "");
    return /^\d+$/.test(t) ? Number(t) : null;
  };

  // Stellenwerttafel mit Pfeil unter einer Stelle (stelle: 0 = Einer)
  function tafel(n, stelle, zeile2) {
    const ziffern = String(n).split("");
    const len = ziffern.length;
    const kopf = el("tr");
    const z1 = el("tr");
    const z2 = el("tr");
    const pf = el("tr", { class: "pfeilzeile" });
    for (let i = 0; i < len; i++) {
      const st = len - 1 - i;
      kopf.append(el("th", { scope: "col" }, KURZ[st]));
      z1.append(el("td", st === stelle ? { class: "ziel" } : {}, ziffern[i]));
      if (zeile2) z2.append(el("td", {}, String(zeile2)[i]));
      pf.append(el("td", {}, st === stelle ? "↑" : ""));
    }
    const t = el("table", { class: "tafel" }, el("thead", {}, kopf), el("tbody", {}, z1, zeile2 ? z2 : pf));
    t.setAttribute("aria-label", `Stellenwerttafel von ${n}` + (zeile2 ? `, darunter ${zeile2}` : `, Pfeil auf der ${STELLEN[stelle]}stelle`));
    return t;
  }

  /* ---------- Aufgaben-Generator (Nachbau von „Zahlen auf eine vorgegebene Stelle runden“) ---------- */
  function aufgabeLeicht(fest) {
    let n = fest;
    if (!n) {
      do { n = zufall(1001, 9998); } while (n % 10 === 0 || Math.floor(n / 10) % 10 === 0 || Math.floor(n / 10) % 10 === 9);
    }
    const unten = Math.floor(n / 10) * 10;
    const oben = unten + 10;
    const h1 = Math.floor(n / 100) * 100;
    const h2 = h1 + 100;
    const hunderter = (v) => v === h1 || v === h2;
    const bildZ = () => tafel(n, 1);
    const fehlerHunderter = {
      key: "hunderter",
      kurz: "Das ist ein Hunderter. Gesucht ist ein Zehner.",
      warum: `Du hast schon an der Hunderterstelle abgeschnitten, also eine Stelle zu weit links. Die Zehner-Nachbarn liegen viel näher an ${n}: Die Ziffern bis zur Zehnerstelle bleiben stehen.`,
      weiter: `Schau in der Tafel auf die Zehnerstelle. Bis dorthin bleiben die Ziffern von ${n} stehen.`,
      bild: bildZ,
    };
    const fehlerVorne = {
      key: "vorne",
      kurz: "Die Ziffern links von der Zehnerstelle gehören auch dazu.",
      warum: `Du hast nur die Zehnerziffer von ${n} genommen. Die Nachbar-Zehner von ${n} liegen aber ganz nah bei ${n}: Alle Ziffern bis zur Zehnerstelle bleiben stehen, nur rechts davon kommen Nullen.`,
      weiter: `Lies ${n} von links bis zur Zehnerstelle ab. Alle diese Ziffern bleiben.`,
      bild: bildZ,
    };
    return {
      stufe: 0,
      ueber: "Zahlen auf eine vorgegebene Stelle runden",
      frage: `Zwischen welchen Zehnern liegt ${n}?`,
      felder: [
        { loesung: unten, label: `Zehner vor ${n}` },
        { text: `< ${n} <` },
        { loesung: oben, label: `Zehner nach ${n}` },
      ],
      tipp: `Bis zu welcher Stelle von ${n} bleiben die Ziffern stehen?`,
      beispiel: `${h1} und ${h2}`,
      fehler(i, v, alle) {
        const ziel = i === 0 ? unten : oben;
        const seite = i === 0 ? "Links" : "Rechts";
        const t1 = Math.floor(n / 1000) * 1000;
        if (v === n) return { key: "selbst", kurz: `Das ist ${n} selbst. Gesucht ist ein Zehner.`, warum: `Zehner enden auf 0. ${n} endet auf ${n % 10}, ist also selbst kein Zehner. Gesucht sind die beiden Zehner, zwischen denen ${n} liegt.`, weiter: `Mach aus der Einerziffer eine 0. Das ist der Zehner davor.`, bild: bildZ };
        if (hunderter(v)) return fehlerHunderter;
        if (v === t1 || v === t1 + 1000) return { key: "tausender", kurz: "Das ist ein Tausender. Gesucht ist ein Zehner.", warum: `Du hast an der Tausenderstelle abgeschnitten, drei Stellen zu weit links. Die Zehner-Nachbarn liegen ganz nah an ${n}.`, weiter: fehlerHunderter.weiter, bild: bildZ };
        if (v % 10 !== 0) return { key: "keinzehner", kurz: "Das ist kein Zehner. Zehner enden auf 0.", warum: `Zehner sind die Zahlen 10, 20, 30, …, sie enden immer auf 0. Deine Zahl endet auf ${v % 10}.`, weiter: `Lass die Ziffern von ${n} bis zur Zehnerstelle stehen und mach die Einerstelle zu 0.`, bild: bildZ };
        if (v < 1000 && (v === unten % 100 || v === oben % 100 || v === unten % 1000 || v === oben % 1000)) return fehlerVorne;
        if (i === 0 && v === oben) return { key: "vertauscht", kurz: "Andersherum: Links vom Zeichen < steht die kleinere Zahl.", warum: `Das Zeichen < bedeutet „ist kleiner als“. Links gehört also der Zehner hin, der kleiner ist als ${n}, rechts der größere.`, weiter: `Welcher Zehner liegt direkt unter ${n}? Der gehört nach links.` };
        if (i === 1 && v === unten) {
          if (alle && alle[0] === unten) return { key: "gleich", kurz: "Zweimal derselbe Zehner. Rechts fehlt der Zehner nach " + n + ".", warum: `Links steht schon der Zehner vor ${n}. Rechts gehört der nächste Zehner hin, der größer ist als ${n}.`, weiter: `Zähle vom linken Zehner 10 weiter.` };
          return { key: "vertauscht", kurz: "Andersherum: Rechts vom Zeichen < steht die größere Zahl.", warum: `Das Zeichen < bedeutet „ist kleiner als“. Rechts gehört also der Zehner hin, der größer ist als ${n}.`, weiter: `Welcher Zehner liegt direkt über ${n}? Der gehört nach rechts.` };
        }
        if (v === ziel - 10 || v === ziel + 10) {
          const klein = v < ziel;
          return { key: "nachbar", kurz: `${klein ? "Zu klein" : "Zu groß"}. Gesucht ist der Zehner direkt ${i === 0 ? "vor" : "nach"} ${n}.`, warum: `Zwischen deiner Zahl und ${n} liegt noch ein weiterer Zehner. Gesucht ist der Zehner, der ${n} am nächsten liegt.`, weiter: `Zähle in 10er-Schritten bis ${i === 0 ? "kurz vor" : "kurz nach"} ${n}.` };
        }
        if ((i === 0 && v > n) || (i === 1 && v < n)) return { key: "seite", kurz: `${seite} muss eine Zahl ${i === 0 ? "kleiner" : "größer"} als ${n} stehen.`, warum: `Das Zeichen < bedeutet „ist kleiner als“. Deine Zahl ${v} ist ${v > n ? "größer" : "kleiner"} als ${n}, passt also nicht auf diese Seite.`, weiter: `Such den Zehner, der direkt ${i === 0 ? "unter" : "über"} ${n} liegt.`, bild: bildZ };
        return { key: "weit", kurz: `Das ist ein Zehner, aber zu weit weg von ${n}.`, warum: `Die Nachbar-Zehner liegen höchstens 10 von ${n} entfernt. Zwischen ${v} und ${n} liegen noch viele andere Zehner.`, weiter: `Lass die Ziffern von ${n} bis zur Zehnerstelle stehen. Das ist der Zehner davor.`, bild: bildZ };
      },
      weg: () => [
        el("li", { html: "<b>Zehner erkennen.</b> Zehner sind Zahlen, die auf eine Null enden: 10, 20, 30, …" }),
        el("li", { html: `<b>Zehner davor.</b> In ${n} bleiben die Ziffern bis zur Zehnerstelle stehen, der Rest wird 0.` }, tafel(n, 1, unten)),
        el("li", { html: `<b>Zehner danach.</b> Der nächste Zehner ist um 10 größer: ${unten} + 10 = ${oben}.` }),
        el("li", { html: `<b>Ergebnis.</b> ${unten} &lt; ${n} &lt; ${oben}` }),
      ],
    };
  }

  function aufgabeRunden(stufe) {
    const k = stufe === 1 ? 3 : 4; // Tausender oder Zehntausender
    const p = 10 ** k;
    const S = STELLEN[k];
    let n;
    for (;;) {
      n = stufe === 1 ? zufall(10001, 99999) : zufall(100001, 999999);
      const d = Math.floor(n / (p / 10)) % 10;
      const z = Math.floor(n / p) % 10;
      if (n % p === 0) continue;
      if (d >= 5 && z === 9) continue; // kein Übertrag über mehrere Stellen
      if (Math.floor(n / (p / 10)) % 10 === 5 && n % (p / 10) === 0) continue;
      break;
    }
    const d = Math.floor(n / (p / 10)) % 10;
    const ab = d < 5;
    const unten = Math.floor(n / p) * p;
    const loes = ab ? unten : unten + p;
    const rund = (q) => Math.round(n / q) * q;
    const zuKlein = rund(p / 10);
    const zuGross = rund(p * 10);
    const rest = n % p;
    const zif = Math.floor(n / p) % 10;
    return {
      stufe,
      ueber: "Zahlen auf eine vorgegebene Stelle runden",
      frage: `Runde auf ${S}.`,
      felder: [{ text: `${zahl(n)} ≈` }, { loesung: loes, breit: true, label: `${zahl(n)} gerundet auf ${S}` }],
      beispiel: `${zahl(zuKlein)} (auf ${STELLEN[k - 1]} statt auf ${S} gerundet)`,
      tipp: `Welche Ziffer steht in ${zahl(n)} direkt rechts neben der ${S}stelle?` + (stufe === 2 ? " Wird daraus auf- oder abgerundet?" : ""),
      fehler(_i, v) {
        if (v === n) return { key: "nicht", kurz: "Das ist noch die Ausgangszahl. Sie ist nicht gerundet.", warum: `Du hast die Zahl abgeschrieben. Rechts von der ${S}stelle stehen noch die alten Ziffern.`, weiter: `Entscheide zuerst: auf- oder abrunden? Danach werden alle Stellen rechts der ${S}stelle 0.` };
        if (v === (ab ? unten + p : unten)) return { key: "richtung", kurz: `Schau noch einmal auf die Ziffer rechts neben der ${S}stelle.`, warum: `Ob auf- oder abgerundet wird, entscheidet nur die Ziffer direkt rechts neben der ${S}stelle, nicht die ${S}ziffer und nicht die letzte Ziffer.`, weiter: `Such diese Ziffer in ${zahl(n)} und prüfe noch einmal.`, bild: () => tafel(n, k - 1) };
        if (ab && v === unten - p) return { key: "zuweit", kurz: `Abrunden heißt nicht, die ${S}ziffer kleiner zu machen.`, warum: `Beim Abrunden bleibt die ${S}ziffer so, wie sie ist. Nur die Stellen rechts davon werden 0.`, weiter: `Lass die ${S}ziffer, wie sie ist, und mach nur die Stellen rechts davon zu 0.` };
        if (v === zuKlein) return { key: "stelle", kurz: `Das ist auf ${STELLEN[k - 1]} gerundet. Gesucht ist auf ${S}.`, warum: `Du hast die ${STELLEN[k - 1]}stelle als Rundungsstelle genommen, eine Stelle zu weit rechts.`, weiter: `Zähle in der Tafel von rechts ab: Einer, Zehner, … bis zur ${S}stelle. Das ist die Rundungsstelle.`, bild: () => tafel(n, k) };
        if (v === zuGross) return { key: "stelle", kurz: `Das ist auf ${STELLEN[k + 1]} gerundet. Gesucht ist auf ${S}.`, warum: `Du hast an der ${STELLEN[k + 1]}stelle gerundet, eine Stelle zu weit links. Die ${S}ziffer bleibt beim Runden stehen oder wird um 1 größer. Nur die Stellen rechts von ihr werden 0.`, weiter: `Zähle in der Tafel von rechts ab: Einer, Zehner, … bis zur ${S}stelle. Das ist die Rundungsstelle.`, bild: () => tafel(n, k) };
        if (v === loes + rest && v !== n) return { key: "rest", kurz: `Die Stellen rechts von der ${S}stelle werden beim Runden zu 0.`, warum: `Du hast die ${S}ziffer verändert, aber die Ziffern dahinter stehen lassen. Gerundete Zahlen enden auf Nullen.`, weiter: `Die ${S}ziffer hast du schon bedacht. Jetzt noch: Was passiert mit den Stellen rechts davon?` };
        if (v === loes / p) return { key: "nullen", kurz: "Die Nullen am Ende gehören dazu.", warum: `Beim Runden bleibt die Zahl ungefähr gleich groß. Die Stellen rechts von der ${S}stelle fallen nicht weg, sie werden zu Nullen.`, weiter: `Deine Zahl muss so viele Stellen haben wie ${zahl(n)}.` };
        for (let j = 1; j < k; j++) if (v * 10 ** j === loes) return { key: "nullen", kurz: "Da fehlen Nullen am Ende.", warum: `Zähle die Stellen: Deine Zahl ist kürzer als ${zahl(n)}. Beim Runden auf ${S} werden alle Stellen rechts von der ${S}stelle zu 0, keine fällt weg.`, weiter: `Deine Zahl muss so viele Stellen haben wie ${zahl(n)}.` };
        for (let j = 1; j < 4; j++) if (v === loes * 10 ** j) return { key: "nullen", kurz: "Da sind zu viele Nullen am Ende.", warum: `Zähle die Stellen: Deine Zahl hat mehr Stellen als ${zahl(n)}. Beim Runden auf ${S} kommt keine Stelle dazu.`, weiter: `Deine Zahl muss so viele Stellen haben wie ${zahl(n)}.` };
        // an einer anderen Stelle gerundet oder abgeschnitten
        for (let m = 1; m <= k + 1; m++) {
          if (m === k) continue;
          const q = 10 ** m;
          if (v === rund(q) || v === Math.floor(n / q) * q || v === Math.ceil(n / q) * q) {
            const S2 = STELLEN[m];
            return { key: "stelle", kurz: `Das ist auf ${S2} gerundet. Gesucht ist auf ${S}.`, warum: `Du hast die ${S2}stelle als Rundungsstelle genommen, ${Math.abs(m - k) === 1 ? "eine Stelle" : `${Math.abs(m - k)} Stellen`} zu weit ${m < k ? "rechts" : "links"}.`, weiter: `Zähle in der Tafel von rechts ab: Einer, Zehner, … bis zur ${S}stelle. Das ist die Rundungsstelle.`, bild: () => tafel(n, k) };
          }
        }
        const lenV = String(v).length, lenN = String(n).length;
        if (lenV < lenN) return { key: "nullen", kurz: "Da fehlen Stellen.", warum: `Deine Zahl ist kürzer als ${zahl(n)}. Beim Runden bleibt die Zahl ungefähr gleich groß, keine Stelle fällt weg.`, weiter: `Deine Zahl muss so viele Stellen haben wie ${zahl(n)}.` };
        if (lenV > lenN + 1) return { key: "nullen", kurz: "Da sind zu viele Stellen.", warum: `Deine Zahl ist viel größer als ${zahl(n)}. Beim Runden bleibt die Zahl ungefähr gleich groß.`, weiter: `Deine Zahl muss so viele Stellen haben wie ${zahl(n)}.` };
        if (v % p !== 0) return { key: "rest", kurz: `Eine gerundete Zahl endet hier auf ${String(p).length - 1} Nullen.`, warum: `Beim Runden auf ${S} werden alle Stellen rechts von der ${S}stelle zu 0. Bei deiner Zahl steht dort noch etwas anderes.`, weiter: `Entscheide auf- oder abrunden und mach dann alle Stellen rechts der ${S}stelle zu 0.`, bild: () => tafel(n, k) };
        return { key: "weit", kurz: `Das ist ein glatter ${S}, aber nicht der nächste zu ${zahl(n)}.`, warum: `Gerundet wird auf den ${S}, der ${zahl(n)} am nächsten liegt. Das ist entweder ${zahl(unten)} oder ${zahl(unten + p)}.`, weiter: `Schau auf die Ziffer rechts neben der ${S}stelle: Sie entscheidet zwischen ${zahl(unten)} und ${zahl(unten + p)}.`, bild: () => tafel(n, k - 1) };
      },
      weg: () => [
        el("li", { html: `<b>Rundungsstelle finden.</b> Gerundet wird auf ${S}. An der ${S}stelle steht eine ${zif}.` }, tafel(n, k)),
        el("li", { html: `<b>Ziffer rechts daneben.</b> Sie entscheidet: An der ${STELLEN[k - 1]}stelle steht eine ${d}.` }),
        el("li", { html: ab ? `<b>Auf oder ab?</b> ${d} ist kleiner als 5, also <b>abrunden</b>. Die ${S}ziffer bleibt ${zif}.` : `<b>Auf oder ab?</b> ${d} ist 5 oder größer, also <b>aufrunden</b>. Die ${S}ziffer wird ${zif + 1}.` }),
        el("li", { html: `<b>Rest wird 0.</b> Alle Stellen rechts von der ${S}stelle werden 0.` }, tafel(n, k, loes)),
        el("li", { html: `<b>Ergebnis.</b> ${zahl(n)} ≈ ${zahl(loes)}` }),
      ],
    };
  }

  /* ---------- Probeaufgabe ---------- */
  const probe = document.getElementById("probe");
  if (probe) {
    const form = document.getElementById("probe-form");
    const frage = document.getElementById("probe-titel");
    const ueber = document.getElementById("probe-ueber");
    const rueck = document.getElementById("probe-rueck");
    const pruefen = document.getElementById("probe-pruefen");
    const stufenKnoepfe = [...probe.querySelectorAll(".stufen [data-stufe]")];
    const balken = [...probe.querySelectorAll(".probe__fortschritt span")];
    const hinweis = document.getElementById("probe-hinweis");

    let aufgabe, eingaben, versuch, fertig, serie = 0, zaehler = 0, aktiv = null;

    function setzeStufe(s) {
      stufenKnoepfe.forEach((b) => {
        const an = Number(b.dataset.stufe) === s;
        b.setAttribute("aria-checked", String(an));
        b.tabIndex = an ? 0 : -1;
      });
    }

    function neu(stufe, fest) {
      aufgabe = stufe === 0 ? aufgabeLeicht(fest) : aufgabeRunden(stufe);
      setzeStufe(stufe);
      versuch = 0;
      fertig = false;
      ueber.textContent = aufgabe.ueber;
      if (hinweis) hinweis.textContent = `Probier es aus: Mach ruhig einen typischen Fehler, zum Beispiel ${aufgabe.beispiel}.`;
      frage.textContent = aufgabe.frage;
      form.replaceChildren();
      eingaben = [];
      aufgabe.felder.forEach((f) => {
        if (f.text) { form.append(el("span", { class: "zahl" }, f.text)); return; }
        const inp = el("input", { type: "text", inputmode: "numeric", "aria-label": f.label, enterkeyhint: "done", autocomplete: "off", spellcheck: "false" });
        inp.addEventListener("focus", () => { aktiv = inp; });
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); pruefe(); } });
        inp.addEventListener("input", () => inp.parentElement.classList.remove("falsch"));
        const hülle = el("span", { class: "feld" + (f.breit ? " feld--breit" : "") }, inp);
        form.append(hülle);
        eingaben.push({ inp, hülle, f });
      });
      aktiv = eingaben[0].inp;
      rueck.replaceChildren();
      pruefen.disabled = false;
      balken.forEach((b, i) => b.classList.toggle("an", i <= zaehler % balken.length));
    }

    function karte(art, ...kinder) {
      const k = el("div", { class: "rk rk--" + art }, ...kinder);
      rueck.replaceChildren(k);
      return k;
    }

    function knopf(text, fn, haupt) {
      const b = el("button", { type: "button", class: haupt ? "haupt" : "" }, text);
      b.addEventListener("click", fn);
      return b;
    }

    function weiterKnoepfe(frageText, ja, nein) {
      const box = el("div", {});
      if (frageText) box.append(el("p", { class: "rk__frage" }, frageText));
      const reihe = el("div", { class: "rk__knoepfe" });
      reihe.append(...ja.concat(nein ? [nein] : []));
      box.append(reihe);
      return box;
    }

    function naechste(stufe) {
      zaehler++;
      neu(stufe);
      eingaben[0].inp.focus({ preventScroll: true });
    }

    function pruefe() {
      if (fertig) return;
      const werte = eingaben.map((e) => leseZahl(e.inp.value));
      if (werte.some((w) => w === null)) {
        // Unfertiges kostet keinen Versuch
        karte("tipp", el("p", { class: "rk__titel" }, "Da fehlt noch etwas."), el("p", {}, "Trag in jedes Kästchen eine Zahl ein. Das kostet keinen Versuch."));
        const leer = eingaben.find((e, i) => werte[i] === null);
        if (leer) leer.inp.focus();
        return;
      }
      const falsch = eingaben.map((e, i) => werte[i] !== e.f.loesung);
      eingaben.forEach((e, i) => e.hülle.classList.toggle("falsch", falsch[i]));

      if (!falsch.some(Boolean)) {
        fertig = true;
        pruefen.disabled = true;
        eingaben.forEach((e) => e.hülle.classList.add("richtig"));
        const ersterVersuch = versuch === 0;
        serie = ersterVersuch ? serie + 1 : 0;
        const titel = el("p", { class: "rk__titel" }, ersterVersuch ? "Richtig." : "Richtig, im zweiten Versuch.");
        const s = aufgabe.stufe;
        if (ersterVersuch && serie >= 2 && s < 2) {
          karte("richtig", titel, weiterKnoepfe("Zwei Treffer in Folge. Schwerer?", [knopf("Ja, schwerer", () => { serie = 0; naechste(s + 1); }, true)], knopf("Auf dieser Stufe bleiben", () => { serie = 0; naechste(s); })), el("p", { class: "rk__klein" }, "Die App fragt nur. Die Stufe ändert sich nie von selbst."));
        } else {
          karte("richtig", titel, weiterKnoepfe(null, [knopf("Nächste Aufgabe", () => naechste(s), true)]), el("p", { class: "rk__klein" }, "Jede Aufgabe ist neu erzeugt, mit anderen Zahlen."));
        }
        return;
      }

      const idx = falsch.indexOf(true);
      const f = aufgabe.fehler(idx, werte[idx], werte);
      versuch++;

      if (versuch === 1) {
        if (f) {
          const andere = eingaben.map((e, i) => (i !== idx && falsch[i] ? aufgabe.fehler(i, werte[i], werte) : null)).filter(Boolean);
          const kinder = [el("p", { class: "rk__titel" }, f.kurz)];
          if (andere.some((a) => a.key === f.key)) kinder.push(el("p", { class: "rk__neben" }, "Derselbe Fehler steckt auch noch an anderer Stelle."));
          kinder.push(el("p", { class: "rk__label" }, "So kommst du weiter"), el("p", {}, f.weiter));
          if (f.bild) {
            const d = el("details", {}, el("summary", {}, "Bild"), el("div", {}, f.bild()));
            kinder.push(d);
          }
          kinder.push(el("details", {}, el("summary", {}, "Warum?"), el("div", {}, el("p", {}, f.warum))));
          kinder.push(el("p", { class: "rk__klein" }, "Noch ein Versuch: Ändere deine Eingabe und prüfe noch einmal."));
          karte("fehler", ...kinder);
        } else {
          karte("tipp", el("p", { class: "rk__label" }, "Tipp"), el("p", { class: "rk__titel" }, aufgabe.tipp), el("p", { class: "rk__klein" }, "Noch ein Versuch: Ändere deine Eingabe und prüfe noch einmal."));
        }
        eingaben[idx].inp.focus({ preventScroll: true });
        eingaben[idx].inp.select();
        return;
      }

      // Zweiter Fehler: Lösung mit Lösungsweg
      fertig = true;
      serie = 0;
      pruefen.disabled = true;
      eingaben.forEach((e) => { e.inp.value = zahl(e.f.loesung); e.hülle.classList.remove("falsch"); e.hülle.classList.add("richtig"); });
      const s = aufgabe.stufe;
      const kinder = [];
      if (f) kinder.push(el("p", { class: "rk__neben" }, "Noch nicht richtig: " + f.kurz));
      kinder.push(el("p", { class: "rk__titel" }, "So geht es richtig"), el("ol", { class: "weg" }, ...aufgabe.weg()));
      if (s > 0) {
        kinder.push(weiterKnoepfe("Die Aufgabe hat nicht geklappt. Leichter?", [knopf("Ja, leichter", () => naechste(s - 1), true)], knopf("Auf dieser Stufe bleiben", () => naechste(s))));
      } else {
        kinder.push(weiterKnoepfe(null, [knopf("Nächste Aufgabe", () => naechste(s), true)]));
      }
      karte("loesung", ...kinder);
    }

    pruefen.addEventListener("click", pruefe);
    form.addEventListener("submit", (e) => { e.preventDefault(); pruefe(); });

    // Tastenfeld wie in der App
    probe.querySelectorAll("[data-taste]").forEach((b) => {
      b.addEventListener("pointerdown", (e) => e.preventDefault()); // Fokus im Feld lassen
      b.addEventListener("click", () => {
        if (fertig || !aktiv) return;
        const t = b.dataset.taste;
        if (t === "weg") aktiv.value = aktiv.value.slice(0, -1);
        else if (aktiv.value.replace(/\D/g, "").length < 7) aktiv.value += t;
        aktiv.parentElement.classList.remove("falsch");
      });
    });

    // Stufen-Umschalter (Radiogruppe mit Pfeiltasten)
    stufenKnoepfe.forEach((b) => {
      b.addEventListener("click", () => { serie = 0; naechste(Number(b.dataset.stufe)); });
      b.addEventListener("keydown", (e) => {
        const i = stufenKnoepfe.indexOf(b);
        let j = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % 3;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i + 2) % 3;
        if (j !== null) { e.preventDefault(); stufenKnoepfe[j].focus(); stufenKnoepfe[j].click(); stufenKnoepfe[j].focus(); }
      });
    });

    neu(0, 2682);
  }

  /* ---------- Stufen-Beispiel (Reiter) ---------- */
  const sb = document.querySelector("[data-stufenbsp]");
  if (sb) {
    const BSP = [
      { frage: "Zwischen welchen Zehnern liegt 2748?", html: '<span class="luecke">2740</span> &lt; 2748 &lt; <span class="luecke">2750</span>' },
      { frage: "Runde auf Tausender.", html: '49 379 ≈ <span class="luecke">49 000</span>' },
      { frage: "Runde auf Zehntausender.", html: '141 085 ≈ <span class="luecke">140 000</span>' },
    ];
    const tabs = [...sb.querySelectorAll('[role="tab"]')];
    const feld = sb.querySelector('[role="tabpanel"]');
    const zeige = (i) => {
      tabs.forEach((t, j) => { t.setAttribute("aria-selected", String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      feld.setAttribute("aria-labelledby", tabs[i].id);
      feld.querySelector(".stufenbsp__frage").textContent = BSP[i].frage;
      feld.querySelector(".stufenbsp__rechnung").innerHTML = BSP[i].html;
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => zeige(i));
      t.addEventListener("keydown", (e) => {
        let j = null;
        if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft") j = (i + tabs.length - 1) % tabs.length;
        if (j !== null) { e.preventDefault(); tabs[j].focus(); zeige(j); }
      });
    });
  }

  /* ---------- Immer neue Aufgaben ---------- */
  const wuerfel = document.querySelector("[data-wuerfel]");
  if (wuerfel) {
    const liste = wuerfel.querySelector("[data-wuerfel-liste]");
    const neueZahlen = () => {
      const zahlen = [];
      while (zahlen.length < 3) {
        const n = zufall(1001, 9998);
        const z = Math.floor(n / 10) % 10;
        if (n % 10 && z > 0 && z < 9 && !zahlen.includes(n)) zahlen.push(n);
      }
      liste.replaceChildren(...zahlen.map((n) => el("li", {}, `Zwischen welchen Zehnern liegt ${n}?`)));
    };
    wuerfel.querySelector("button").addEventListener("click", neueZahlen);
  }

  /* ---------- Rundgang: Reiter, immer nur ein Kapitel sichtbar (ohne JS stehen alle untereinander) ---------- */
  const sprung = document.querySelector(".sprungleiste");
  if (sprung) {
    const links = [...sprung.querySelectorAll('a[href^="#"]')];
    const kapitel = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
    const rundgang = sprung.closest(".rundgang");
    rundgang?.classList.add("rundgang--reiter");
    sprung.querySelector("ol")?.setAttribute("role", "tablist");
    const zeige = (id, scrollen) => {
      links.forEach((a) => {
        const an = a.hash === "#" + id;
        a.setAttribute("role", "tab");
        a.setAttribute("aria-selected", String(an));
        if (an) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        if (an) {
          const ol = a.closest("ol");
          // aktiven Reiter in der waagrecht scrollbaren Leiste sichtbar halten (nur die Leiste scrollt)
          if (ol && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.offsetLeft - ol.offsetLeft - 16, behavior: "smooth" });
        }
      });
      kapitel.forEach((k) => { k.hidden = k.id !== id; k.setAttribute("role", "tabpanel"); });
      // nach dem Umschalten an den Anfang des Kapitels, falls man weiter unten war
      if (scrollen && sprung.getBoundingClientRect().top <= parseFloat(getComputedStyle(sprung).top) + 1) {
        const ziel = kapitel.find((k) => k.id === id);
        ziel?.scrollIntoView({ block: "start" });
      }
    };
    links.forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      zeige(a.hash.slice(1), true);
      history.replaceState(null, "", a.hash);
    }));
    const start = kapitel.find((k) => "#" + k.id === location.hash);
    zeige((start || kapitel[0]).id, false);
    if (start) requestAnimationFrame(() => rundgang?.scrollIntoView({ block: "start" }));
  }

  /* ---------- Großansicht ---------- */
  const dlg = document.getElementById("gross");
  if (dlg && typeof dlg.showModal === "function") {
    const bild = document.getElementById("gross-bild");
    const text = document.getElementById("gross-text");
    const dunkel = window.matchMedia("(prefers-color-scheme: dark)");
    let liste = [];
    let pos = 0;
    let ausloeser = null;

    // Blättern innerhalb eines Kapitels bzw. der Fächer, sonst über alle Bilder
    const sichtbare = (b) => [...(b.closest(".kapitel, .faecher") || document).querySelectorAll("button.bild")].filter((x) => !x.closest("[hidden]"));
    const zeige = (i) => {
      pos = (i + liste.length) % liste.length;
      const b = liste[pos];
      const quelle = dunkel.matches && b.dataset.grossDunkel ? b.dataset.grossDunkel : b.dataset.gross;
      bild.src = quelle;
      bild.alt = b.querySelector("img").alt;
      text.textContent = b.dataset.text || "";
    };
    document.querySelectorAll("button.bild").forEach((b) => b.addEventListener("click", () => {
      liste = sichtbare(b);
      ["gross-vor", "gross-zurueck"].forEach((id) => { document.getElementById(id).hidden = liste.length < 2; });
      ausloeser = b;
      zeige(liste.indexOf(b));
      dlg.showModal();
    }));
    document.getElementById("gross-zu").addEventListener("click", () => dlg.close());
    document.getElementById("gross-vor").addEventListener("click", () => zeige(pos + 1));
    document.getElementById("gross-zurueck").addEventListener("click", () => zeige(pos - 1));
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); zeige(pos + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); zeige(pos - 1); }
    });
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // Klick auf den Hintergrund
    dlg.addEventListener("close", () => { if (ausloeser) ausloeser.focus({ preventScroll: true }); });
  }
})();
