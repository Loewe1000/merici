// Ablauf und Bedienung: Weichen legen, Kugelzahl wählen, Schieber öffnen, nachlegen. Rechnen tut regeln.js, zeigen szene.js.
import { bruch, formel, op } from "../../spielwerk/satz.js";
import { neueSaat } from "../../spielwerk/zufall.js";
import { ARTEN, NAMEN } from "./namen.js";
import * as R from "./regeln.js";
import { br, engster, erwartung, hungerText, kauzText, restBretter, term, tipp as rechneTipp, ungefaehr } from "./tipps.js";

/** Weiche als kleine Zeichnung im Kasten, dieselbe Form wie im Brett */
function weicheHtml([z, n]) {
  const a = (z / n) * 100,
    mitte = (l, b) => l + b / 2;
  return (
    `<svg viewBox="0 0 100 58" preserveAspectRatio="none" aria-hidden="true"><path class="fl" d="M0 58V18L${a} 0V58z"/>` +
    `<path class="fr" d="M100 58V18L${a} 0V58z"/></svg>` +
    `<span class="zl" style="left:${mitte(0, a)}%">${bruch(z, n)}</span><span class="zr" style="left:${mitte(a, 100 - a)}%">${bruch(n - z, n)}</span>`
  );
}

export function baueSpiel(r, szene) {
  const { $, klang, melde } = r,
    { w } = szene;
  $("feld").innerHTML = `<div id="tafel"></div><div id="kasten" role="group" aria-label="Weichenkasten"></div>
    <div id="menge"><p id="zahl"></p><div id="regler"><button class="taste" id="minus" type="button" aria-label="10 Kugeln weniger">−</button>
    <input id="schieber" type="range" min="0" step="${R.SCHRITT}" value="0" aria-label="Zahl der Kugeln">
    <button class="taste" id="plus" type="button" aria-label="10 Kugeln mehr">+</button></div></div>
    <div id="tat"><p id="stand"></p><button id="los" class="haupt" type="button">Schieber öffnen</button></div>`;
  const geist = document.createElement("div");
  geist.id = "geist";
  geist.hidden = true;
  $("blatt").append(geist);

  let level = null,
    ort = {},
    lage = null,
    p = null,
    phase = "leer", // stellt, regnet, satt, aus (verloren, Bild steht noch), faehrt, ende
    nr = 0, // Laufnummer: Abläufe eines alten Levels hören auf
    stellung = [],
    n = 0,
    gewaehlt = null, // Weiche aus dem Kasten, die als Nächstes gelegt wird
    zielPlatz = null, // leerer Platz, der zuerst angetippt wurde
    gast = null, // Fach, dessen Rechnung und Weg zu sehen sind
    wegAn = false,
    nur = null, // Einführung: { w, k } erlaubt nur diesen Zug, "los" nur den Schieber
    zuletzt = -1e9,
    verraten = null, // die eine Weiche, die der Tipp auf diesem Brett schon genannt hat
    sperre = { wo: null, bis: 0 }; // ein Doppeltipp auf dieselbe Stelle zählt einmal
  const doppelt = (wo, e) => {
    const ja = sperre.wo === wo && e.timeStamp < sperre.bis;
    if (!ja) sperre = { wo, bis: e.timeStamp + 420 };
    return ja;
  };

  // ---------- Level und Bretter ----------
  function starte(l, o = {}) {
    level = l;
    ort = o;
    r.titel(l.name, l.zufall ? 0 : o.nummer);
    lage = l.zufall ? R.zufallslage(neueSaat()) : l;
    beginne(o.erklaeren);
  }
  /** Jedes Brett bekommt verschiedene Vögel */
  function mitArten(l) {
    return {
      ...l,
      bretter: l.bretter.map((b, i) => {
        let j = i * 2 + (i > 1 ? 1 : 0);
        return { ...b, gaeste: b.gaeste.map((g) => ({ ...g, art: g.braucht ? ARTEN[j++ % 4] : "kauz" })) };
      }),
    };
  }
  const brett = () => R.brettVon(lage, p);
  const max = () => R.maxKugeln(lage, p);
  function beginne(einfuehrung = false) {
    nr++;
    r.karteZu();
    r.ende(null);
    if (!lage.bretter[0].gaeste[0].art) lage = mitArten(lage);
    p = R.neuePartie(lage);
    const fest = lage.bretter.map((b) => b.kugeln ?? lage.kugeln);
    szene.baue({
      netz: lage.netz,
      bretter: lage.bretter,
      kugeln: lage.kugeln ? fest.reduce((a, b) => a + b, 0) : lage.vorrat,
      voll: lage.kugeln ? fest[0] : lage.vorrat,
    });
    $("feld").classList.toggle("fest", !!lage.kugeln);
    neuesBrett();
    r.satz(satz(level.text));
    if (einfuehrung) return void fuehrung();
    const gesehen = r.lies().gesehen ?? [];
    if (level.neu && !gesehen.includes(level.id)) {
      r.merke({ gesehen: [...gesehen, level.id] });
      void r.karte(satz(level.neu), { knopf: "Los" });
    }
  }
  function neuesBrett(behalte = false) {
    phase = "stellt";
    if (!behalte) {
      stellung = R.leer(lage, brett());
      verraten = null;
    }
    n = lage.kugeln ? max() : 0;
    gewaehlt = zielPlatz = null;
    gast = engster(
      brett().gaeste,
      p.da,
      brett().gaeste.reduce((a, g) => ((a[g.fach] = 1), a), []),
    ).fach;
    wegAn = false;
    hilfen();
    kasten();
    schilder();
    male();
  }
  function hilfen() {
    const stufe = (s) => ({
      text: () => {
        const t = phase === "stellt" ? rechneTipp(lage, p, stellung, s, verraten) : { text: "Sieh dir erst an, wie die Kugeln gefallen sind." };
        stufe[s] = t;
        verraten = t.verrat ?? verraten;
        return t.text;
      },
      ziel: () => {
        const t = stufe[s];
        return !t || phase !== "stellt"
          ? null
          : t.platz !== undefined
            ? szene.platzRahmen(t.platz)
            : t.fach !== undefined
              ? szene.gastRahmen(t.fach)
              : null;
      },
    });
    r.hilfe({
      tipp: [satz(level.tipp) + " ".repeat(p.nr % 2), stufe(2), stufe(3)],
      erklaerung: () => void fuehrung(),
      mehr: [{ text: "Von vorn", tu: () => beginne() }, ...(level.zufall ? [{ text: "Neue Bretter", tu: neueLage }] : [])],
    });
  }

  // ---------- Bedienfeld ----------
  function kasten() {
    const da = new Set(stellung.filter(Boolean).map((s) => s.w));
    $("kasten").innerHTML = brett()
      .weichen.map(
        (
          b,
          i,
        ) => `<button type="button" class="weiche ${da.has(i) ? "weg" : ""} ${gewaehlt === i ? "an" : ""}" data-w="${i}" 
            ${da.has(i) ? 'tabindex="-1"' : ""}
      aria-label="Weiche ${b[0]} von ${b[1]} nach links${da.has(i) ? ", liegt im Brett" : ""}">${weicheHtml(b)}</button>`,
      )
      .join("");
    $("kasten").dataset.zahl = brett().weichen.length;
  }
  /** Brüche in Leveltexten („1/4“) richtig setzen */
  const satz = (t) => t.replace(/(\d+)\/(\d+)/g, (_, z, m) => formel(bruch(z, m)));
  function male() {
    r.zaehler(`Brett ${p.nr + 1} von ${lage.bretter.length}`);
    const stellt = phase === "stellt",
      ganz = R.fertig(brett(), stellung),
      los = $("los");
    $("zahl").innerHTML = lage.kugeln
      ? `<b>${max()}</b> Kugeln rollen`
      : phase === "regnet"
        ? `<b>${p.regen.at(-1).n}</b> Kugeln rollen`
        : stellt
          ? `<b>${n}</b> von ${p.vorrat} Kugeln`
          : `<b>${p.vorrat}</b> Kugeln übrig`;
    const s = $("schieber");
    const voll = Math.max(R.SCHRITT, p.vorrat + (phase === "regnet" ? n : 0)); // der Griff bleibt beim Rollen stehen
    s.max = voll;
    s.value = n;
    s.style.setProperty("--k", `${(n / voll) * 100}%`);
    s.disabled = !stellt || !!nur;
    $("minus").disabled = !stellt || n <= 0;
    $("plus").disabled = !stellt || n >= p.vorrat;
    los.textContent = phase === "satt" && !R.letztes(lage, p) ? "Nächstes Brett" : "Schieber öffnen";
    los.disabled = !(phase === "satt" && !R.letztes(lage, p)) && !(stellt && ganz && n > 0 && (!nur || nur === "los"));
    const fehlen = stellung.filter((x, k) => !x && !brett().fest?.[k]).length;
    $("stand").innerHTML =
      stellt && !ganz
        ? `Es ${fehlen === 1 ? "fehlt noch eine Weiche" : "fehlen noch Weichen"}.`
        : lage.kugeln
          ? ""
          : p.regen.length && stellt
            ? "Du legst nach. Das geht nur einmal."
            : stellt && !n
              ? "Wie viele Kugeln sollen rollen?"
              : p.nach
                ? "Du darfst noch einmal nachlegen."
                : "Nachlegen geht nicht mehr.";
    // Verloren: Diese Angaben klängen, als ginge es auf dem Brett weiter. Ihr Platz bleibt frei
    $("feld").classList.toggle("vorbei", phase === "aus");
    tafel();
  }
  /** Rechnung zum gewählten Vogel oder Vorschau auf die nächsten Bretter */
  function tafel() {
    const e = p.regen.at(-1),
      g = brett().gaeste.find((x) => x.fach === gast),
      T = $("tafel"),
      name = g ? NAMEN[g.art] : "Korb";
    T.classList.toggle("weg", wegAn);
    const wie = (s) => s.map((x) => x && `${x.w}${x.um}`).join();
    if (e && phase !== "regnet" && wie(e.stellung) === wie(stellung)) {
      // nach dem Umbauen gilt die alte Rechnung nicht mehr
      const a = e.anteile[gast],
        t = term(lage, brett(), e.stellung, gast),
        eins = !t.includes('class="op"');
      T.innerHTML = `<p class="name">${name}</p><p class="mathe anteil">${t}${eins ? "" : `${op("=")}${br(a)}`}</p>` +
        `<p class="mathe zahl">${erwartung(a, e.n)}</p>`;
    } else if ((level.zeigt || (wegAn && g)) && phase !== "regnet") {
      const ganz = R.wege(lage.netz, gast)
        .flat()
        .every(([k]) => stellung[k] || brett().fest?.[k]);
      T.innerHTML =
        `<p class="name">Weg zum ${name}</p><p class="mathe">${term(lage, brett(), stellung, gast)}` +
        `${
          ganz && level.zeigt === "ergebnis"
            ? op("=") +
              br(
                R.wege(lage.netz, gast)
                  .map((x) => x.map(([k, s]) => R.ast(brett(), stellung, k, s)).reduce(R.mal))
                  .reduce(R.plus),
              )
            : ""
        }</p>`;
    } else if (!lage.kugeln) {
      const zeile = (b, i) =>
        `<p class="plan ${i < p.nr ? "vorbei" : i === p.nr ? "jetzt" : ""}"><span>Brett ${i + 1}</span>` +
        `<b>${liste(b.gaeste.filter((q) => q.braucht).map((q) => q.braucht))}</b>${b.gaeste.some((q) => q.hoechstens) ? "<i>mit Kauz</i>" : ""}</p>`;
      T.innerHTML = lage.bretter.map(zeile).join("");
    } else T.innerHTML = "";
  }

  // ---------- Schilder im Spielfeld ----------
  function schilder() {
    const b = brett();
    $("schilder").innerHTML =
      R.NETZE[lage.netz].knoten.map(() => '<span class="lauf l"></span><span class="lauf r"></span>').join("") +
      R.NETZE[lage.netz].faecher.map((_, f) => `<div class="fach ${b.gaeste.some((g) => g.fach === f) ? "" : "korb"}"></div>`).join("") +
      `<span class="vorrat"></span>`;
    fachText();
    vorrat();
    lege();
  }
  const laeufe = () => [...$("schilder").querySelectorAll(".lauf")],
    faecher = () => [...$("schilder").querySelectorAll(".fach")];
  const vorrat = () => ($("schilder").lastChild.textContent = szene.imBehaelter());
  function fachText(erwartet = null, vorher = null) {
    faecher().forEach((e, f) => {
      const g = brett().gaeste.find((x) => x.fach === f),
        da = p.da[f];
      e._zahl = null;
      if (!p.regen.length && !erwartet) {
        e.innerHTML = !g
          ? ""
          : g.braucht
            ? `<p>braucht <b>${g.braucht}</b></p>`
            : `<p><i>höchstens</i><i class="kurz">max.</i> <b>${g.hoechstens}</b></p>`;
        e.classList.remove("satt", "wach");
        return;
      }
      const soll = erwartet ? vorher[f] + erwartet[f] : e._soll;
      e._soll = soll;
      const ziel = !g ? "" : ` <span>${g.braucht ? `von ${g.braucht}` : `<i>(</i>max. ${g.hoechstens}<i>)</i>`}</span>`;
      e.innerHTML = `<p><b>${erwartet ? vorher[f] : da}</b>${ziel}</p>` +
        `<p class="soll"><i>erwartet</i><i class="kurz">erw.</i> ${ungefaehr(soll).text}</p>`;
      e._zahl = e.querySelector("b");
    });
  }
  function lege() {
    if (!p || !$("schilder").firstChild) return;
    const o = szene.orte(),
      an = (e, q) => {
        e.style.left = q.x + "px";
        e.style.top = q.y + "px";
      },
      l = laeufe();
    $("schilder").style.setProperty("--je", o.je + "px");
    $("schilder").classList.toggle("schmal", o.schmal);
    o.plaetze.forEach((q, k) => q.forEach((x, s) => an(l[k * 2 + s], x)));
    faecher().forEach((e, f) => an(e, o.faecher[f]));
    an($("schilder").lastChild, o.tank);
  }
  r.beiMass(() => {
    if (p) lege();
  });
  const zahlenWeg = () => laeufe().forEach((e) => (e.textContent = ""));

  // ---------- Weichen ----------
  const frei = () => phase === "stellt" && nur !== "los";
  function legeAuf(i, k, um = false, von = null) {
    if (!frei() || brett().fest?.[k] || (nur && (nur.w !== i || nur.k !== k))) return false;
    const alt = stellung[k],
      her = stellung.findIndex((s) => s?.w === i);
    if (alt?.w === i) return false;
    zahlenWeg();
    if (her >= 0) {
      // von Platz zu Platz: tauschen
      um = stellung[her].um;
      stellung[her] = alt;
      if (alt) void szene.stecke(alt.w, her, alt.um);
    } else if (alt) void szene.stecke(alt.w, null);
    stellung[k] = { w: i, um };
    void szene.stecke(i, k, um, von);
    gewaehlt = zielPlatz = null;
    nachZug();
    return true;
  }
  function insKasten(k) {
    if (!frei() || nur || !stellung[k]) return;
    zahlenWeg();
    void szene.stecke(stellung[k].w, null);
    stellung[k] = null;
    klang.tipp();
    nachZug();
  }
  function wende(k) {
    if (!frei() || nur) return;
    const s = stellung[k];
    if (!s) return;
    zahlenWeg();
    s.um = !s.um;
    void szene.drehe(s.w, s.um);
    nachZug();
  }
  function nachZug() {
    szene.leuchte(-1);
    if ($("satz").classList.contains("meldung")) r.satz(aufgabe());
    kasten();
    male();
  }
  const liste = (x) => (x.length < 2 ? x.join("") : x.slice(0, -1).join(", ") + " und " + x.at(-1));
  function aufgabe() {
    const v = brett().gaeste.filter((g) => R.fehlt(p, g)),
      k = brett().gaeste.find((g) => g.hoechstens !== undefined);
    const satz1 = liste(v.map((g) => `der ${NAMEN[g.art]} braucht ${p.regen.length ? "noch " : ""}${R.fehlt(p, g)}`));
    return `${satz1.replace(/^d/, "D")} Kugeln.${k ? ` Den Kauz dürfen höchstens ${k.hoechstens} treffen.` : ""}`;
  }
  function waehleGast(f) {
    const da = f >= 0 && (p.regen.length || brett().gaeste.some((g) => g.fach === f));
    wegAn = da && !(wegAn && gast === f);
    if (da) gast = f;
    szene.zeigeWeg(wegAn ? R.wege(lage.netz, f).flat() : null);
    klang.tipp();
    tafel();
  }

  // ---------- Regen ----------
  async function oeffne() {
    if (phase !== "stellt" || !R.fertig(brett(), stellung) || !n || (nur && nur !== "los")) return;
    const meine = nr,
      vorher = [...p.da],
      e = R.oeffne(lage, p, stellung, n);
    if (!e) return;
    if (!r.fuehrt()) r.karteZu();
    phase = "regnet";
    gewaehlt = zielPlatz = null;
    szene.leuchte(-1);
    szene.zeigeWeg(null);
    wegAn = false;
    r.satz(`${e.n} Kugeln rollen.`);
    fachText(e.erwartet, vorher);
    male();
    const l = laeufe(),
      zahl = e.zahl.map(() => [0, 0]),
      da = [...vorher],
      F = faecher(),
      b = brett();
    l.forEach((x) => (x.textContent = "0"));
    await szene.regen(b, e, {
      zaehle(k, s) {
        l[k * 2 + s].textContent = ++zahl[k][s];
        vorrat();
      },
      an(f) {
        da[f]++;
        if (F[f]._zahl) F[f]._zahl.textContent = da[f];
        const g = b.gaeste.find((x) => x.fach === f);
        if (g?.braucht && da[f] === g.braucht) {
          szene.satt(f);
          F[f].classList.add("satt");
        }
        if (g?.hoechstens !== undefined && da[f] === g.hoechstens + 1) {
          szene.weckeKauz(f);
          F[f].classList.add("wach");
        }
      },
    });
    if (meine !== nr) return;
    vorrat();
    const st = R.stand(lage, p),
      kauz = b.gaeste.find((g) => R.wach(p, g)),
      hunger = b.gaeste.filter((g) => R.fehlt(p, g));
    gast = (
      kauz ??
      (hunger.length ? engster(hunger, p.da, e.anteile.map(R.wert)) : engster(b.gaeste, b.gaeste.map(() => 0).concat(0, 0), e.anteile.map(R.wert)))
    ).fach;
    if (st === "satt") return void geschafft(meine);
    hunger.forEach((g) => szene.hungrig(g.fach));
    const grund = kauz
      ? kauzText(kauz, p.da, e, vorher)
      : hungerText(
          hunger.find((g) => g.fach === gast),
          p.da,
          e,
          vorher,
        );
    if (st === "hungrig") {
      phase = "stellt";
      n = 0;
      r.satz(`${grund} Leg nach.`, true);
      return void male();
    }
    const leer = st === "leer" ? zuWenig(0) : "";
    phase = "aus"; // Bild stehen lassen, dann das Ergebnis
    n = 0;
    r.satz(grund, true);
    male();
    await w.warte(1.5);
    if (meine === nr) verloren(leer || `${grund} ${st === "zu" && !lage.kugeln ? "Nachlegen geht nicht mehr." : ""}`.trim(), !!leer);
  }
  /** Der Vorrat reicht nicht mehr bis zum Ende. ab: 0 mit diesem Brett, 1 erst ab dem nächsten */
  const zuWenig = (ab) =>
    `Im Behälter sind noch ${p.vorrat} Kugeln. ` +
    `Für ${[ab ? "" : "dieses", R.letztes(lage, p) ? "Brett" : restBretter(lage, p.nr + 1)].filter(Boolean).join(R.letztes(lage, p) ? " " : " und ")} braucht man im Mittel ` +
    `mindestens ${Math.ceil(R.aussicht(lage, p, ab).mittel)}.`;
  async function geschafft(meine) {
    phase = "satt";
    n = 0;
    szene.jubel();
    const viele = brett().gaeste.filter((g) => g.braucht).length;
    if (R.letztes(lage, p)) {
      male();
      r.satz(`${viele > 1 ? "Alle Vögel sind" : "Der Vogel ist"} satt.`, true);
      await w.warte(1.5);
      return void (meine === nr && sieg());
    }
    // Reicht der Vorrat noch bis zum Ende? Sonst jetzt sagen, nicht erst drei Züge später
    if (!lage.kugeln && R.aussicht(lage, p, 1).chance < R.KAUM) {
      const grund = zuWenig(1);
      phase = "aus";
      male();
      r.satz(grund, true);
      await w.warte(1.5);
      return void (meine === nr && verloren(grund, true));
    }
    r.satz(
      `${viele > 1 ? "Beide Vögel sind satt." : "Der Vogel ist satt."}${lage.kugeln ? "" : ` Im Behälter sind noch ${p.vorrat} Kugeln.`}`.replace(
        "Beide",
        viele > 2 ? "Alle" : "Beide",
      ),
      true,
    );
    male();
    $("los").focus({ preventScroll: true });
  }
  async function weiter() {
    if (phase !== "satt" || R.letztes(lage, p)) return;
    const meine = nr;
    phase = "faehrt";
    if (!r.fuehrt()) r.karteZu();
    R.beginneBrett(lage, p, p.nr + 1);
    $("los").disabled = true;
    $("schilder").innerHTML = "";
    await szene.fahreZu(p.nr, lage.kugeln ? max() : undefined);
    if (meine !== nr) return;
    neuesBrett();
    r.satz(aufgabe());
  }

  // ---------- Ende ----------
  const abschluss = () => ({ text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => melde.weiter?.() });
  function sieg() {
    phase = "ende";
    r.karteZu();
    klang.jubel();
    melde.geschafft?.();
    const worte = ["Alle Vögel sind satt."];
    if (!lage.kugeln) {
      worte.push(`${p.vorrat} von ${lage.vorrat} Kugeln sind übrig.`);
      if (level.zufall) {
        const siege = (r.lies().siege ?? 0) + 1;
        r.merke({ siege });
        if (siege > 1) worte.push(`Das war deine ${siege}. geschaffte Zufallsrunde.`);
      } else {
        const alle = r.lies().rekord ?? {},
          alt = alle[level.id];
        if (alt === undefined || p.vorrat > alt) r.merke({ rekord: { ...alle, [level.id]: p.vorrat } });
        if (alt !== undefined) worte.push(p.vorrat > alt ? `Vorher waren es höchstens ${alt}.` : `Dein Rekord: ${alt} übrig.`);
      }
    }
    male();
    r.ende({
      titel: "Geschafft",
      text: worte.join(" "),
      fest: true,
      knoepfe: level.zufall
        ? [abschluss(), { text: "Neue Lage", tu: neueLage, haupt: true }]
        : [
            { text: "Noch einmal", tu: () => beginne() },
            { ...abschluss(), haupt: true },
          ],
    });
  }
  /** knapp: nicht der Regen war das Problem, sondern der Vorrat */
  function verloren(grund, knapp = false) {
    phase = "ende";
    r.karteZu();
    klang.schade();
    melde.versuch?.();
    // Reicht der Stand vom Anfang dieses Bretts noch? Sonst lieber ganz von vorn
    const reicht = !!lage.kugeln || R.aussicht(lage, { ...p, ...p.start, da: p.da.map(() => 0) }).chance > 0.35,
      hier = { text: `Brett ${p.nr + 1} noch einmal`, tu: () => void nochmal() },
      vorn = { text: "Von vorn", tu: () => beginne() };
    const weiter = lage.kugeln
      ? ""
      : reicht
        ? `Du beginnst Brett ${p.nr + 1} wieder mit ${p.start.vorrat} Kugeln${p.start.nach || !lage.nachlegen ? "" : " und ohne Nachlegen"}.`
        : `Vor Brett ${p.nr + 1} waren es nur ${p.start.vorrat}. Fang besser von vorn an.`;
    male();
    r.ende({
      titel: knapp ? "Zu wenige Kugeln" : `Brett ${p.nr + 1} hat nicht geklappt`,
      text: `${grund} ${weiter}`.trim(),
      fest: true,
      knoepfe:
        p.nr === 0
          ? [{ ...hier, text: "Noch einmal", haupt: true }]
          : reicht
            ? [vorn, { ...hier, haupt: true }]
            : [hier, { ...vorn, haupt: true }],
    });
  }
  async function nochmal() {
    const meine = ++nr;
    r.ende(null);
    R.nochmal(lage, p);
    phase = "faehrt";
    schilder();
    male();
    $("los").disabled = true;
    r.satz(aufgabe());
    await szene.zurueck();
    if (meine === nr) neuesBrett(true);
  }
  function neueLage() {
    lage = R.zufallslage(neueSaat());
    beginne();
  }

  // ---------- Geführter Anfang ----------
  /**
   * Karten liegen auf dem Bedienfeld, nie auf dem Brett: über Text und Tafel, der Kasten bleibt frei. Hochkant auf dem iPad stehen Tafel und
   * Regler neben dem Kasten, dort liegt die Karte in dieser Spalte (oder auf dem Kasten, wenn sie die Kugelzahl erklärt).
   */
  let karteFuer = null; // "menge": Die Karte erklärt den Regler
  r.karteOrt(() => {
    const o = $("blatt").getBoundingClientRect(),
      ort = (id) => {
        const q = $(id).getBoundingClientRect();
        return { x: q.left - o.left, y: q.top - o.top, b: q.width, h: q.height };
      },
      k = ort("kasten"),
      t = ort("tafel"),
      p = ort("pult"),
      K = $("karte");
    if (!k.h) return null;
    const spalten = t.x > k.x + k.b,
      q = !spalten ? p : r.fuehrt() && karteFuer === "menge" ? k : t,
      b = q.b + (spalten ? 12 : 0);
    K.style.width = b + "px";
    const h = K.offsetHeight,
      unten = spalten ? k.y + k.h : k.y - 5;
    return { x: q.x - (spalten ? 6 : 0), y: Math.max(4, unten - h), b };
  });
  function fuehrung() {
    karteFuer = null;
    if (level.id !== "weiche-1" || p.nr || p.regen.length || phase !== "stellt") return kurz();
    if (stellung.some(Boolean)) beginne();
    const meine = nr,
      alt = () => meine !== nr,
      kachel = (i) => $("kasten").querySelector(`[data-w="${i}"]`),
      da = (k) => !!stellung[k];
    const lege1 = (w, k) => () => {
      nur = { w, k };
      male();
    };
    return r
      .fuehre([
        {
          text: `Der Flamingo braucht 10 Kugeln. Zieh die Weiche mit ${formel(bruch(2, 3))} und ${formel(bruch(1, 3))} auf den obersten Platz im Brett.`,
          ziel: () => kachel(0),
          start: lege1(0, 0),
          fertig: () => alt() || da(0),
        },
        {
          text: `${formel(bruch(2, 3))} der Kugeln rollen nach links, ${formel(bruch(1, 3))} nach rechts. ` +
            `Zum Flamingo geht es links weiter. Leg dort die Weiche mit ${formel(bruch(1, 2))} hin.`,
          ziel: () => szene.platzRahmen(1),
          start: lege1(1, 1),
          fertig: () => alt() || da(1),
        },
        { text: "Die letzte Weiche kommt nach rechts.", ziel: () => szene.platzRahmen(2), start: lege1(2, 2), fertig: () => alt() || da(2) },
        {
          text: `${formel(`${bruch(2, 3)}${op("·")}${bruch(1, 2)}${op("=")}${bruch(1, 3)}`)} aller Kugeln kommen im Mittel zum Flamingo. ` +
            `Bei 60 Kugeln sind das etwa 20. Öffne den Schieber.`,
          ziel: () => $("los"),
          start: () => {
            nur = "los";
            male();
          },
          fertig: () => alt() || phase === "satt" || phase === "ende",
        },
        {
          text: "Unter jeder Weiche steht, wie viele Kugeln nach links und nach rechts gerollt sind. " +
            "Beim Vogel siehst du die erwartete und die echte Zahl. Sie sind selten gleich.",
          start: () => {
            nur = null;
          },
          weiter: "Los",
        },
      ])
      .then(() => {
        nur = null;
        if (!alt() && phase === "stellt") male();
      });
  }
  const kurz = () =>
    r.fuehre([
      {
        text:
          "Zieh Weichen aus dem Kasten ins Brett. Die Brüche sagen, welcher Anteil der Kugeln nach links und nach rechts rollt." +
          (lage.drehen ? " Ein Tipp auf eine Weiche im Brett dreht sie um." : ""),
        ziel: () => $("kasten"),
        weiter: "Weiter",
      },
      {
        text: "Tippe auf einen Vogel. Dann leuchtet der Weg zu ihm, und im Bedienfeld stehen die Brüche dieses Weges.",
        ziel: () => szene.gastRahmen(brett().gaeste.find((g) => g.braucht).fach),
        weiter: "Weiter",
      },
      lage.kugeln
        ? { text: "Öffne den Schieber. Alle Kugeln rollen los.", ziel: () => $("los"), weiter: "Los" }
        : {
            text: `Wähle, wie viele Kugeln rollen. Der Vorrat gilt für alle ${lage.bretter.length} Bretter. ` +
              `Reicht ein Regen nicht, darfst du im ganzen Level einmal nachlegen.`,
            start: () => void (karteFuer = "menge"),
            ziel: () => $("menge"),
            weiter: "Los",
          },
    ]);

  // ---------- Finger ----------
  /** griff: { art: "kachel" | "platz", w, k, x, y, id, zieht } */
  let griff = null;
  const weit = (e) => Math.hypot(e.clientX - griff.x, e.clientY - griff.y);
  const ueberFeld = (e) => {
    const q = $("pult").getBoundingClientRect();
    return e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom;
  };
  r.hoer($("kasten"), "pointerdown", (e) => {
    const b = e.target.closest("[data-w]");
    if (!b || !e.isPrimary || !frei()) return;
    const i = +b.dataset.w,
      k = stellung.findIndex((s) => s?.w === i);
    if (k >= 0) return;
    e.preventDefault();
    if (doppelt("kachel" + i, e)) return;
    griff = { art: "kachel", w: i, x: e.clientX, y: e.clientY, id: e.pointerId, war: gewaehlt === i };
    klang.tipp();
    if (zielPlatz !== null && legeAuf(i, zielPlatz)) return void (griff = null);
    gewaehlt = i;
    for (const x of $("kasten").children) x.classList.toggle("an", +x.dataset.w === i);
  });
  r.hoer($("bild"), "pointerdown", (e) => {
    if (!e.isPrimary || !p) return;
    if (["satt", "aus", "stellt"].includes(phase)) {
      const f = szene.fachUnter(e);
      if (f >= 0) return void (doppelt("fach" + f, e) || waehleGast(f));
    }
    if (!frei()) return;
    const k = szene.platzUnter(e);
    if (k < 0 || doppelt("platz" + k, e)) return;
    if (brett().fest?.[k]) {
      klang.tipp();
      return r.satz("Diese Weiche ist festgeschraubt.", true);
    }
    if (gewaehlt !== null) return void legeAuf(gewaehlt, k, false, e);
    if (!stellung[k]) {
      zielPlatz = zielPlatz === k ? null : k;
      szene.leuchte(zielPlatz ?? -1);
      klang.tipp();
      return r.satz("Wähle jetzt eine Weiche aus dem Kasten.", true);
    }
    griff = { art: "platz", w: stellung[k].w, k, x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  r.hoer(window, "pointermove", (e) => {
    if (!griff || e.pointerId !== griff.id) return;
    if (!griff.zieht) {
      if (weit(e) < 12) return;
      griff.zieht = true;
      if (griff.art === "kachel") {
        const b = $("kasten").querySelector(`[data-w="${griff.w}"]`),
          q = b.getBoundingClientRect();
        geist.innerHTML = b.innerHTML;
        geist.style.width = q.width + "px";
        geist.style.height = q.height + "px";
        geist.hidden = false;
        b.classList.add("weg");
      }
    }
    const o = $("blatt").getBoundingClientRect(),
      k = szene.platzUnter(e, 1.25);
    if (griff.art === "kachel") geist.style.transform = `translate(${e.clientX - o.left}px, ${e.clientY - o.top}px) translate(-50%, -62%)`;
    else if (!nur) szene.ziehe(griff.w, e);
    szene.leuchte(k);
  });
  function lass(e, abbruch = false) {
    if (!griff || e.pointerId !== griff.id) return;
    const g = griff,
      k = szene.platzUnter(e, 1.25),
      kurzer = !g.zieht || (weit(e) < 24 && (g.art === "kachel" || k === g.k));
    griff = null;
    geist.hidden = true;
    szene.leuchte(-1);
    if (g.art === "kachel") {
      if (!kurzer && !abbruch && !ueberFeld(e) && k >= 0 && legeAuf(g.w, k, false, e)) return;
      if (kurzer && g.war)
        gewaehlt = null; // zweiter Tipp legt sie zurück
      else if (!kurzer) gewaehlt = null;
      return kasten();
    }
    if (!stellung[g.k] || phase !== "stellt") return;
    if (kurzer) {
      if (g.zieht) void szene.stecke(g.w, g.k, stellung[g.k].um);
      if (nur) return;
      if (lage.drehen) return wende(g.k);
      insKasten(g.k);
      gewaehlt = g.w;
      return kasten();
    }
    if (!abbruch && !nur && k >= 0 && k !== g.k && !brett().fest?.[k]) return void legeAuf(g.w, k);
    if (!abbruch && !nur && (ueberFeld(e) || k < 0)) return insKasten(g.k);
    void szene.stecke(g.w, g.k, stellung[g.k].um);
  }
  r.hoer(window, "pointerup", (e) => lass(e));
  r.hoer(window, "pointercancel", (e) => lass(e, true));
  r.hoer($("kasten"), "click", (e) => {
    // Tastatur
    const b = e.target.closest("[data-w]");
    if (!b || e.detail || !frei()) return;
    const k = stellung.findIndex((s, i) => !s && !brett().fest?.[i]);
    if (k >= 0 && !stellung.some((s) => s?.w === +b.dataset.w)) legeAuf(+b.dataset.w, k);
  });
  const setzeN = (x) => {
    if (phase !== "stellt" || lage.kugeln || nur) return;
    n = Math.max(0, Math.min(p.vorrat, Math.round(x / R.SCHRITT) * R.SCHRITT));
    male();
  };
  r.hoer($("schieber"), "input", () => setzeN(+$("schieber").value));
  for (const [id, d] of [
    ["minus", -1],
    ["plus", 1],
  ]) {
    // gedrückt halten läuft weiter
    let uhr = 0;
    const halt = () => clearTimeout(uhr),
      lauf = (warte) => {
        uhr = setTimeout(() => {
          setzeN(n + d * R.SCHRITT);
          lauf(90);
        }, warte);
      };
    r.hoer($(id), "pointerdown", (e) => {
      if (!e.isPrimary || $(id).disabled) return;
      halt();
      klang.tipp();
      setzeN(n + d * R.SCHRITT);
      lauf(420);
    });
    for (const art of ["pointerup", "pointercancel"]) r.hoer(window, art, halt);
    r.hoer($(id), "pointerleave", halt);
    r.hoer($(id), "click", (e) => {
      if (!e.detail) setzeN(n + d * R.SCHRITT);
    });
  }
  r.hoer($("los"), "click", (e) => {
    if (e.timeStamp - zuletzt < 400) return; // ein Doppeltipp öffnet nur einmal
    zuletzt = e.timeStamp;
    if (phase === "satt") void weiter();
    else void oeffne();
  });
  r.hoer($("bild"), "pointermove", (e) => {
    if (e.pointerType === "mouse" && p && !griff)
      $("bild").style.cursor = szene.platzUnter(e) >= 0 && frei() ? "pointer" : szene.fachUnter(e) >= 0 && phase !== "regnet" ? "pointer" : "";
  });

  // ---------- Prüfungen ----------
  const probe = {
    stand: () => ({
      level: level.id,
      phase,
      nr: p.nr,
      vorrat: p.vorrat,
      nach: p.nach,
      verraten,
      n,
      da: [...p.da],
      stellung: stellung.map((s) => s && { ...s }),
      gewaehlt,
      satz: $("satz").textContent,
      stand: $("stand").textContent,
      fuehrt: r.fuehrt(),
      ende: !$("ende").hidden,
      titel: $("ende").querySelector("h2")?.textContent,
      regen: p.regen.map((e) => ({ n: e.n, erwartet: e.erwartet, faecher: e.faecher })),
    }),
    raffer: (x) => w.raffer(x),
    szene,
    lage: () => JSON.parse(JSON.stringify(lage)),
    plan: () => {
      const q = R.plane(lage, brett(), p.da, max());
      return { stellung: q.stellung, n: q.n, chance: q.chance };
    },
    /** Punkt zum Antippen: Platz k oder Fach f */
    platz: (k) => {
      const q = szene.platzRahmen(k);
      return { x: q.x + q.b / 2, y: q.y + q.h * 0.6 };
    },
    fach: (f) => {
      const q = szene.gastRahmen(f);
      return { x: q.x + q.b / 2, y: q.y + q.h * 0.6 };
    },
    /** legt eine Aufstellung wie das Kind: [{ w, um }], ohne Zahl nur die Weichen */
    async stelle(st, zahl) {
      st.forEach((s, k) => {
        if (!s) return;
        if (stellung[k]?.w !== s.w) legeAuf(s.w, k);
        if (stellung[k].um !== s.um) wende(k);
      });
      if (zahl !== undefined) setzeN(zahl);
      await w.warte(0.3);
    },
    oeffne,
    weiter,
    nochmal,
    setzeN,
    async loese() {
      r.karteZu();
      nur = null;
      for (let i = 0; i < 60 && !(phase === "ende" && melde && $("ende").querySelector("h2")?.textContent === "Geschafft"); i++) {
        if (phase === "stellt") {
          const q = probe.plan();
          await probe.stelle(q.stellung, q.n);
          await oeffne();
        } else if (phase === "satt" && !R.letztes(lage, p) && !$("los").disabled) await weiter();
        else if (phase === "ende") await nochmal();
        else await w.warte(0.3);
      }
      return p.vorrat;
    },
  };
  return { starte, beende: () => void nr++, probe };
}
