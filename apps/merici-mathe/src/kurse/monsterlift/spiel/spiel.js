// Ablauf und Bedienung des Monsterlifts: laden, fahren, messen, rechnen, notieren.
import { formel, mit, op, zahl } from "../../spielwerk/satz.js";
import { neueSaat, wuerfel } from "../../spielwerk/zufall.js";
import { baueBrett } from "./brett.js";
import * as R from "./regeln.js";
import { baueSchilder } from "./schilder.js";
import { herkunft, kursiv, ROEMISCH, term } from "./tafel.js";
import { rueckblick } from "./rueckblick.js";
import { ladungText, tipp } from "./tipps.js";

const GOLD = '<svg class="nugget" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14l3-7 6-3 6 4 1.500 7-5 5H8z"/></svg>',
  KORB = '<svg class="korbbild" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M12 7L5 14M12 7l7 7M4 14h16l-1.500 7h-13z"/></svg>',
  WER = { rot: { v: "x", mehr: "rote", ein: "rotes" }, blau: { v: "y", mehr: "blaue", ein: "blaues" } };

export function baueSpiel(r, sz) {
  const { $ } = r,
    { w } = sz;
  let level = null,
    ort = {},
    lage = null,
    lageNr = 0,
    p = null,
    phase = "aus", // laden | fahrt | ende
    lauf = 0,
    last = { rot: 1, blau: 1 },
    notiz = { x: null, y: null },
    fertig = false,
    misst = false,
    zweite = false, // dieselben Monster zum zweiten Mal
    serie = 0, // Schichten in Folge vor dieser
    karteAnTafel = true, // Karte spricht über Zeilen: Am quer gehaltenen Handy liegt sie dann über dem Schacht
    lektion = null, // Einführung: nur diese Ladung darf fahren
    artNr = -1,
    erst = {};
  const sage = (html, meldung) => r.satz(kursiv(html), meldung),
    brett = baueBrett(r, { melde: (t) => sage(t, true), frag: zeigeRechnung, neueZeile: stelleTipps }),
    schilder = baueSchilder(r, sz);

  // ---------- Bedienfeld ----------
  const ladung = document.createElement("div");
  ladung.id = "ladung";
  const bilder = { rot: sz.bildchen("rot"), blau: sz.bildchen("blau") };
  ladung.innerHTML = ["rot", "blau"].map((a) => `<div class="karte ${a}">
      <div class="zahl"><button type="button" data-art="${a}" data-um="-1" aria-label="Ein ${WER[a].ein} weniger">−</button>
      <span class="wie"><img src="${bilder[a]}" alt="${a === "rot" ? "rote Monster" : "blaue Monster"}"><b class="mathe"></b></span>
      <button type="button" data-art="${a}" data-um="1" aria-label="Ein ${WER[a].ein} mehr">+</button></div>
      <button type="button" class="notiz" data-notiz="${WER[a].v}"></button></div>`).join("");
  const los = document.createElement("button");
  los.id = "los";
  los.type = "button";
  los.className = "haupt";
  los.textContent = "Hinabfahren";
  const wahl = document.createElement("div");
  wahl.id = "wahl";
  wahl.hidden = true;
  $("feld").append(ladung, los, wahl);

  function zeigeLast() {
    for (const a of ["rot", "blau"]) {
      const k = ladung.querySelector("." + a);
      k.querySelector("b").textContent = last[a];
      const [weniger, mehr] = k.querySelectorAll("[data-um]");
      weniger.classList.toggle("aus", last[a] <= 1);
      mehr.classList.toggle("aus", last.rot + last.blau >= lage.korb);
    }
    if (!misst) brett.offen(last.rot, last.blau); // die offene Zeile gehört bis zur Messung der laufenden Fahrt
  }
  function lade(art, um) {
    if (phase !== "laden" && phase !== "fahrt") return;
    const neu = last[art] + um;
    if (neu < 1) return void sage("Von jeder Art muss eines mit: Die roten leuchten, die blauen greifen.", true);
    if (um > 0 && last.rot + last.blau >= lage.korb) return void sage(`Der Korb ist voll, mehr als ${lage.korb} Monster passen nicht hinein.`, true);
    last[art] = neu;
    r.klang.ton(um > 0 ? (art === "rot" ? 330 : 440) : 262,
      { dauer: 0.12, staerke: 0.09, art: "triangle", bis: um > 0 ? (art === "rot" ? 392 : 523) : 220 });
    if (phase === "laden") sz.ladung(last.rot, last.blau); // unterwegs gemerkt, steigt oben um
    zeigeLast();
  }
  r.hoer(ladung, "click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.um) lade(b.dataset.art, +b.dataset.um);
    else zeigeWahl(b.dataset.notiz);
  });
  r.hoer($("bild"), "pointerdown", (e) => {
    if (phase !== "laden" || (e.button ?? 0) > 0) return;
    const m = sz.monsterBei(e);
    if (m) lade(m.art, m.drin ? -1 : 1);
  });

  // Notizen: Das Kind schreibt selbst auf, was es ausgerechnet hat. Das Spiel prüft sie nicht.
  function zeigeNotizen() {
    for (const n of ["x", "y"]) {
      const b = ladung.querySelector(`[data-notiz="${n}"]`),
        fest = lage.kennt === n;
      b.classList.toggle("fest", fest);
      b.classList.toggle("leer", !notiz[n]);
      b.innerHTML = formel(`<i class="v">${n}</i>${op("=")}${notiz[n] ? mit(notiz[n], "kg") : "?"}`);
      b.setAttribute("aria-label", notiz[n] ? `Notiz: ${n} gleich ${notiz[n]} Kilogramm` : `Gewicht ${n} notieren`);
    }
  }
  function zeigeWahl(n) {
    if (lage.kennt === n) return void sage(`Ein rotes Monster wiegt ${mit(lage.x, "kg")}, das steht fest.`, true);
    if (!wahl.hidden && wahl.dataset.n === n) return schliesseWahl();
    rechnet = null;
    wahl.dataset.n = n;
    wahl.className = n === "x" ? "rot" : "blau";
    const knopf = (k) => `<button type="button" data-k="${k ?? ""}" class="mathe${(notiz[n] ?? null) === k ? " an" : ""}">${k ?? "?"}</button>`;
    wahl.innerHTML = `<p>${formel(`<i class="v">${n}</i>`)} in kg</p><div>${Array.from({ length: R.SCHWER - R.LEICHT + 1 },
      (_, i) => knopf(i + R.LEICHT)).join("")}${knopf(null)}</div>`;
    wahl.hidden = false;
    r.klang.tipp();
  }
  const schliesseWahl = () => (wahl.hidden = true);
  // Rechte Seite einer Differenz: Das Kind zieht selbst ab und tippt das Ergebnis ein
  let rechnet = null,
    eingabe = "";
  function zeigeRechnung(z) {
    rechnet = z;
    eingabe = "";
    wahl.dataset.n = "";
    wahl.className = "rechnung";
    wahl.innerHTML = `<p></p><div>${["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"].map((k) =>
      `<button type="button" data-t="${k}" class="mathe"${k === "⌫" ? ' aria-label="Letzte Ziffer löschen"' : ""}>${k}</button>`).join("")}</div>`;
    zeigeEingabe();
    wahl.hidden = false;
  }
  const zeigeEingabe = () => (wahl.querySelector("p").innerHTML = `${formel(herkunft(rechnet))}: <b>${formel(term(rechnet.a, rechnet.b)
    + op("=") + (eingabe || "?"))}</b>`);
  function tippeZiffer(t) {
    if (t === "⌫") eingabe = eingabe.slice(0, -1);
    else if (t !== "OK") eingabe = (eingabe === "0" ? "" : eingabe).slice(0, 2) + t;
    zeigeEingabe();
    if (t !== "OK" || !eingabe) return void r.klang.tipp();
    const z = rechnet, [oben, unten] = z.her.c, [a, b] = z.her.von.map((n) => ROEMISCH[n]);
    if (brett.rechts(z, +eingabe)) {
      schliesseWahl();
      r.klang.rausch({ dauer: 0.22, staerke: 0.1, von: 3200, bis: 2400, guete: 2 });
      return void stelleTipps();
    }
    sage(`${formel(zahl(+eingabe))} stimmt noch nicht. Rechts steht in Zeile ${a} ${formel(zahl(oben))} und in Zeile ${b} ${
      formel(zahl(unten))}.`, true);
    r.klang.tipp();
    eingabe = "";
    zeigeEingabe();
  }
  r.hoer(wahl, "click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (rechnet) return tippeZiffer(b.dataset.t);
    notiz[wahl.dataset.n] = b.dataset.k ? +b.dataset.k : null;
    r.klang.rausch({ dauer: 0.12, staerke: 0.09, von: 3000, bis: 2500, guete: 2 });
    schliesseWahl();
    zeigeNotizen();
    stelleTipps();
    if (lektion?.notiz) lektion.notiz();
  });
  r.hoer($("blatt"), "pointerdown", (e) => !wahl.hidden && !e.target.closest("#wahl, .notiz") && schliesseWahl());
  // Zahlentasten am Beamer-Rechner
  r.hoer(window, "keydown", (e) => {
    if (wahl.hidden || !rechnet) return;
    const t = /^\d$/.test(e.key) ? e.key : { Backspace: "⌫", Enter: "OK" }[e.key];
    if (t) (e.preventDefault(), tippeZiffer(t));
  });

  function zaehle(gold = p.geholt.length) {
    r.zaehler(`<span class="gold">${GOLD}${gold}<span class="lang"> von </span><span class="kurz">/</span>${lage.ziel}</span>` +
      `<span class="fahrten">${KORB}${p.fahrten}<span class="lang"> ${p.fahrten === 1 ? "Fahrt" : "Fahrten"}</span></span>`);
  }

  // ---------- Fahrt ----------
  async function fahre() {
    if (phase !== "laden") return;
    schliesseWahl();
    if (lektion && (last.rot !== lektion.r || last.blau !== lektion.b)) return void sage(`Lade ${ladungText(lektion.r, lektion.b)}.`, true);
    const da = R.schonGefahren(p, last.rot, last.blau);
    if (da >= 0) return void sage(`Diese Fahrt steht schon als Zeile ${ROEMISCH[brett.zeilen().find((z) => z.her.art !== "minus" && z.a === last.rot
      && z.b === last.blau).nr]} auf der Tafel.`, true);
    const meine = lauf,
      vorher = p.geholt.length,
      f = R.fahre(p, last.rot, last.blau),
      erste = p.gefahren.length === lage.marken.length + 1,
      ist = () => meine === lauf;
    p.gefahren.at(-1).glaubt = { ...notiz };
    if (erste) merkeBeginn();
    phase = "fahrt";
    misst = true;
    los.classList.add("aus");
    zaehle(vorher); // ob es trifft, zeigt erst der Korb
    schilder.blass(true);
    r.klang.rausch({ dauer: 0.9, staerke: 0.12, von: 700, bis: 260 });
    r.klang.ton(420, { dauer: 0.9, bis: 150, staerke: 0.05, art: "triangle" });
    for (const [i, h] of [180, 230, 195, 215].entries()) r.klang.ton(h,
      { dauer: 0.3, bis: h * 1.2, staerke: 0.03 / (i + 1) + 0.012, art: "sawtooth", nach: 0.75 + i * 0.41 });
    await sz.fahre(f.d, lage.fahrten - p.fahrten > 1);
    if (!ist()) return;
    misst = false;
    r.klang.klack();
    const z = brett.fahrt(f, f.gold);
    brett.offen(last.rot, last.blau);
    stelleTipps();
    schilder.marke(z.nr, f.d, true);
    sage(meldung(f), true);
    if (f.gold) {
      await sz.hole(f.d);
      if (!ist()) return;
      sz.funkle(f.d);
      r.klang.fang(p.geholt.length * 2);
      schilder.geholt(f.d);
      zaehle();
    } else await sz.daneben(f.nah?.g ?? null, f.nah?.diff ?? 0);
    if (!ist()) return;
    await sz.hoch();
    if (!ist()) return;
    if (f.gold) {
      await sz.lade(f.d);
      if (!ist()) return;
      r.klang.klack();
    }
    schilder.blass(false);
    sz.ruhig();
    const a = R.ausgang(p);
    if (a) return void beendePartie(a);
    phase = "laden";
    los.classList.remove("aus");
    sz.ladung(last.rot, last.blau);
  }
  function meldung(f) {
    const tief = mit(f.d, "m");
    let t = f.gold ? `${tief} tief, und da liegt Gold.` : "";
    if (!f.gold && f.nah) {
      const { g, diff } = f.nah;
      t = `${tief} tief. Das Gold bei ${mit(g, "m")} liegt ${mit(Math.abs(diff), "m")} ${diff > 0 ? "tiefer" : "höher"}.`;
    }
    if (notiz.x && notiz.y) {
      const soll = f.r * notiz.x + f.b * notiz.y;
      if (soll !== f.d) t = `${tief} tief. Nach deinen Notizen wären es ${mit(soll, "m")}.`;
    }
    return t;
  }
  r.hoer(los, "click", () => void fahre());

  // ---------- Ergebnis ----------
  function beendePartie(a) {
    const meine = lauf,
      sieg = a === "sieg";
    phase = "ende";
    schliesseWahl();
    if (sieg) {
      if (!fertig) ((fertig = true), r.melde.geschafft?.());
      sz.stimmung("froh");
      sz.konfetti();
      r.klang.jubel();
    } else {
      r.melde.versuch?.();
      sz.stimmung("schade");
      r.klang.schade();
    }
    void w.warte(sieg ? 0.9 : 0.6).then(() => meine === lauf && zeigeErgebnis(sieg));
  }
  /**
   * Mit der ersten Fahrt gilt die Schicht: Beim nächsten Öffnen kommt eine andere Lage, und die Serie im Zufallslevel zählt nur, wenn die
   * Schicht zu Ende gespielt wird.
   */
  function merkeBeginn() {
    if (level.zufall) r.merke({ serie: 0 });
    else r.merke({ lagen: { ...r.lies().lagen, [level.id]: lageNr } });
  }
  function zeigeErgebnis(sieg) {
    const gebraucht = lage.fahrten - p.fahrten,
      messungen = gebraucht - p.geholt.length,
      fehlt = R.fehlen(p),
      saetze = [];
    if (sieg) {
      saetze.push(messungen ? `${gebraucht} Fahrten, davon ${messungen === 1 ? "eine Messung" : messungen + " Messungen"} ohne Gold.`
        : `${gebraucht} Fahrten, jede hat Gold getroffen. Weniger geht nicht.`);
      if (level.zufall) {
        const neu = serie + 1, rekord = Math.max(neu, r.lies().rekord ?? 0);
        r.merke({ serie: neu, rekord });
        saetze.push(`Schichten in Folge: ${neu}${rekord > neu ? `, dein Rekord ist ${rekord}` : ""}.`);
      }
    } else {
      const gold = fehlt === 1 ? "Es fehlt noch 1 Goldstück" : `Es fehlen noch ${fehlt} Goldstücke`,
        rest = ["keine Fahrt ist mehr übrig", "nur 1 Fahrt ist übrig"][p.fahrten] ?? `nur ${p.fahrten} Fahrten sind übrig`;
      saetze.push(`${gold}, aber ${rest}.`);
    }
    r.karteZu();
    const wer = (a, g) => `<span class="${a}"><img src="${bilder[a]}" alt="">${
        formel(`<i class="v">${WER[a].v}</i>${op("=")}${mit(g, "kg")}`)}</span>`,
      beide = `<div class="wer">${wer("rot", lage.x)}${wer("blau", lage.y)}</div>`;
    if (!sieg) return zeigeNiederlage(saetze[0], beide);
    const wege = lage.gold.map((g) => {
      const da = p.geholt.includes(g), l = R.wege(lage, g)[0];
      return `<li class="${da ? "da" : ""}">${GOLD}${l
        ? formel(`${zahl(g)}${op("=")}${l[0]}${op("·")}<b class="rot">${lage.x}</b>${op("+")}${l[1]}${op("·")}<b class="blau">${lage.y}</b>`)
        : `${formel(g)} geht nicht`}</li>`;
    }).join("");
    r.ende({
      titel: "Geschafft",
      text: `<p>${saetze.join(" ")}</p>${beide}<ul class="wege">${wege}</ul>`,
      knoepfe: level.zufall ? [{ text: "Neue Lage", tu: () => beginne("weiter"), haupt: true }]
        : [{ text: "Noch einmal", tu: () => beginne("weiter") },
          { text: ort.letztes ? "Zur Übersicht" : "Weiter", tu: () => r.melde.weiter?.(), haupt: true }],
    });
  }
  /** Die Tafel bleibt stehen. Dieselben Monster kommen einmal wieder, erst danach verrät das Spiel ihre Gewichte */
  function zeigeNiederlage(satz, beide) {
    const zeilen = brett.zeilen().filter((z) => z.her.art === "fahrt" || z.her.art === "alt"),
      blick = rueckblick(p, zeilen.map((z) => z.nr)),
      nochmal = !level.zufall && !zweite;
    $("blatt").classList.add("rueck");
    brett.still(blick.zeilen);
    r.ende({
      titel: "Nicht genug Gold",
      text: `<p>${satz}</p><p>${kursiv(blick.text)}</p>${nochmal ? "" : beide}`,
      knoepfe: [nochmal ? { text: "Dieselben Monster", tu: () => beginne("gleich"), haupt: true }
        : { text: level.zufall ? "Neue Lage" : "Neue Monster", tu: () => beginne("weiter"), haupt: true }],
    });
  }

  // ---------- Beginn ----------
  function waehleLage(weiter) {
    if (!level.zufall) {
      if (weiter) lageNr = (lageNr + 1) % level.lagen.length;
      return { ...level.regel, ...level.lagen[lageNr] };
    }
    const saat = erst.saat ?? neueSaat(), z = wuerfel(saat);
    let nr = erst.art ?? z.ganz(0, level.arten.length - 1);
    if (erst.art === undefined && nr === artNr) nr = (nr + 1) % level.arten.length;
    artNr = nr;
    erst = {};
    return R.erzeuge(level.arten[nr], saat);
  }
  /** wie: "weiter" = nächste Lage, "gleich" = dieselben Monster noch einmal, sonst die Lage lageNr */
  function beginne(wie) {
    lauf++;
    w.stopp();
    r.ende(null);
    schliesseWahl();
    $("blatt").classList.remove("rueck");
    zweite = wie === "gleich";
    if (!zweite) lage = waehleLage(wie === "weiter");
    serie = r.lies().serie ?? 0;
    p = R.neuePartie(lage);
    fertig = misst = false;
    lektion = null;
    last = { rot: 1, blau: 1 };
    notiz = { x: lage.kennt === "x" ? lage.x : null, y: null };
    phase = "laden";
    los.classList.remove("aus");
    sz.neu(lage);
    sz.ladung(1, 1, true);
    brett.neu(level.werkzeug, level.rechne);
    schilder.neu(lage);
    for (const f of p.gefahren) schilder.marke(brett.fahrt(f).nr, f.d);
    zeigeNotizen();
    zeigeLast();
    zaehle();
    sage(level.zufall ? zufallsText() : level.text);
    stelleTipps();
  }
  function zufallsText() {
    const n = lage.niete ? " Ein Goldstück ist nicht zu erreichen." : "";
    const gold = lage.gold.length > lage.ziel ? `${lage.ziel} von ${lage.gold.length} Goldstücken` : `${lage.ziel} Goldstücke`;
    return `Hol ${gold} mit höchstens ${lage.fahrten} Fahrten.${n}${serie ? " Brichst du ab, endet deine Serie." : ""}`;
  }

  // ---------- Einführung ----------
  async function fuehre() {
    const meine = lauf, drin = () => meine === lauf;
    karteAnTafel = false;
    if (level.id !== "lift-1" || phase !== "laden" || p.gefahren.length) {
      await r.fuehre([
        { text: "Der Korb hängt an einer Feder. Für jedes Kilogramm sinkt er genau einen Meter.", ziel: () => sz.schachtFeld(), weiter: "Weiter" },
        { text: kursiv("Alle roten Monster wiegen gleich viel, nämlich x Kilogramm, und alle blauen y Kilogramm. "
          + "Tippe auf Plus und Minus oder auf die Monster selbst."), ziel: () => ladung, weiter: "Weiter" },
        { text: "Jede Fahrt gibt eine Zeile auf der Tafel. Aus zwei passenden Zeilen kannst du beide Gewichte ausrechnen und unten notieren.",
          ziel: () => $("tafel"), weiter: "Weiter" },
        { text: "Oben steht, wie viel Gold du brauchst und wie viele Fahrten übrig sind. Reichen die Fahrten nicht mehr, ist die Schicht zu Ende.",
          ziel: () => $("zaehler"), weiter: "Los" },
      ]);
      return;
    }
    const soll = { r: 2, b: 1 };
    lektion = { ...soll };
    const ganz = await r.fuehre([
      { text: `Der Korb hängt an einer Feder. Für jedes Kilogramm sinkt er genau einen Meter. Rechts im Fels liegt Gold.`, weiter: "Weiter" },
      { text: `Ein rotes Monster wiegt ${mit(lage.x, "kg")}. Was ein blaues wiegt, weißt du noch nicht. Lade ${ladungText(2, 1)}.`,
        ziel: () => ladung.querySelector(".zahl"), fertig: () => !drin() || (last.rot === 2 && last.blau === 1) },
      { text: "Schick den Korb hinab und sieh nach, wie tief er sinkt.", ziel: () => los,
        fertig: () => !drin() || phase === "fahrt" || p.gefahren.length > 0 },
    ]);
    if (!drin()) return;
    if (!ganz) return void (lektion = null);
    while (drin() && phase !== "laden" && phase !== "ende") await new Promise((f) => setTimeout(f, 80));
    if (!drin() || phase === "ende") return;
    const d = p.gefahren[0].d;
    lektion = {
      r: 0, b: 0, // bis zur Notiz keine zweite Fahrt
      notiz() {
        if (!notiz.y || notiz.y === lage.y) return;
        const probe = formel(`2${op("·")}${lage.x}${op("+")}${notiz.y}${op("=")}${2 * lage.x + notiz.y}`);
        sage(`${probe}, der Korb hing aber bei ${mit(d, "m")}.`, true);
      },
    };
    const zeile = formel(`2${op("·")}${lage.x}${op("+")}<i class="v">y</i>${op("=")}${d}`);
    const zwei = await r.fuehre([
      { text: kursiv(`Der Korb hing bei ${mit(d, "m")}, also ist<br>${zeile}<br>Rechne y aus und notiere es hier.`),
        ziel: () => (wahl.hidden ? ladung.querySelector('[data-notiz="y"]') : null), fertig: () => !drin() || notiz.y === lage.y },
      { text: "Jetzt kennst du beide Gewichte. Such für jedes Gold eine Ladung, die genau so viel wiegt, wie das Gold tief liegt.",
        ziel: () => sz.goldFeld(lage.gold[0]), weiter: "Los" },
    ]);
    if (!drin()) return;
    lektion = null;
    if (zwei) sage(`Hol das Gold bei ${mit(lage.gold[0], "m")} und bei ${mit(lage.gold[1], "m")}. Du hast noch ${p.fahrten} Fahrten.`);
  }
  const NEU = {
    minus: "Zieh eine Zeile auf eine andere. Dann werden sie voneinander abgezogen. Links rechnet die Tafel, rechts rechnest du. "
      + "Du kannst auch beide nacheinander antippen.",
    um: "Tippst du eine Zeile an, kannst du sie nach x oder y umstellen. "
      + "Zieh sie dann auf eine andere Zeile, um sie einzusetzen.",
    mal: "Tippst du eine Zeile an, kannst du sie auch vervielfachen. Beide Seiten werden dann mit 2 oder 3 malgenommen.",
  };
  async function neuerung() {
    const t = level.karte ?? NEU[level.neu];
    karteAnTafel = true;
    if (t) await r.karte(kursiv(t), { knopf: "Los" });
  }
  // Die Karte liegt auf dem leeren Teil der Tafel: So bleiben Korb, Monster, Gold, Satz und Knöpfe zu sehen
  r.karteOrt(() => {
    const o = $("blatt").getBoundingClientRect(),
      q = $("tafel").getBoundingClientRect(),
      k = $("karte");
    if (!q.height) return null;
    if (o.width > o.height && o.height < 500 && karteAnTafel) return { x: 6, y: 56, b: Math.min(330, $("pult").offsetLeft - 14) };
    const hochkant = o.width < 500,
      breit = hochkant ? o.width - 12 : q.width + 8;
    k.style.width = breit + "px";
    const h = k.offsetHeight,
      y = Math.max(q.top - 4, Math.min($("zeilen").lastElementChild.getBoundingClientRect().bottom + 8, q.bottom - h + 4));
    return { x: hochkant ? 6 : q.right - o.left - breit + 4, y: Math.max(4, Math.min(y - o.top, o.height - h - 4)), b: breit };
  });

  function tippStufe(stufe) {
    let t = null;
    return {
      text: () => ((t = phase === "laden" || phase === "fahrt" ? tipp(p, brett.zeilen(), notiz, stufe, level.werkzeug)
        : { text: "Die Schicht ist zu Ende. Beginne eine neue." }), t.ziel?.zeilen && brett.betone(t.ziel.zeilen),
      (karteAnTafel = !t.ziel?.gold), kursiv(t.text)),
      ziel: () => (t?.ziel?.gold ? sz.goldFeld(t.ziel.gold) : null),
      zu: () => brett.betone([]),
    };
  }
  /** Neuer Stand, neue Tipps: Das Kind beginnt wieder bei Stufe 1 (der Rahmen merkt das am geänderten Text) */
  let tippTakt = 0;
  function stelleTipps() {
    r.hilfe({
      tipp: [kursiv(level.tipp) + " ".repeat(++tippTakt % 2), tippStufe(2), tippStufe(3)],
      erklaerung: () => void fuehre(),
      mehr: [{ text: "Neue Monster", tu: () => (r.karteZu(), breche(), beginne("weiter")) }],
    });
  }
  /** Eine angefangene Zufallsschicht aufgeben zählt als Versuch */
  const breche = () => level.zufall && phase !== "ende" && p.gefahren.length > lage.marken.length && r.melde.versuch?.();
  const spiel = {
    starte(neu, wo = {}) {
      level = neu;
      ort = wo;
      const zuletzt = r.lies().lagen?.[level.id];
      lageNr = level.zufall || ort.erklaeren || zuletzt === undefined ? 0 : (zuletzt + 1) % level.lagen.length;
      artNr = -1;
      r.karteZu();
      r.titel(level.name, ort.nummer);
      beginne();
      if (ort.erklaeren) void fuehre();
      else void neuerung();
    },
    beende() {
      lauf++;
      phase = "aus";
    },
    probe: {
      stand: () => ({ level: level?.id, phase, geholt: p?.geholt.length, fahrten: p?.fahrten, last: { ...last }, notiz: { ...notiz },
        zeilen: brett.zeilen().length, lage, satz: $("satz").textContent }),
      raffer: (x) => w.raffer(x),
      saat(saat, art) {
        r.karteZu();
        erst = { saat, art };
        beginne("weiter");
      },
      lage(nr) {
        r.karteZu();
        lageNr = nr;
        beginne();
      },
      async lade(a, b) {
        while (last.rot > 1) lade("rot", -1);
        while (last.blau > 1) lade("blau", -1);
        while (last.rot < a) lade("rot", 1);
        while (last.blau < b) lade("blau", 1);
      },
      async loese() {
        r.karteZu();
        for (let i = 0; i < 9; i++) {
          while (phase === "laden") {
            const n = R.planeWeiter(p);
            let [a, b] = [n.r, n.b];
            if (!a) [a, b] = R.ladungen(lage.korb).find(([x, y]) => R.schonGefahren(p, x, y) < 0);
            if (R.eindeutig(p)) ((notiz = { x: lage.x, y: lage.y }), zeigeNotizen());
            await spiel.probe.lade(a, b);
            await fahre();
          }
          if (R.ausgang(p) === "sieg") return true;
          await w.warte(2);
          beginne("weiter");
        }
        return false;
      },
      tipp: (s) => tipp(p, brett.zeilen(), notiz, s, level.werkzeug),
      partie: () => p,
      brett,
      sz,
      ort: (name) => (name === "gold" ? lage.gold.map((g) => sz.goldOrt(g)) : sz.rampeOrt(name)),
    },
  };
  return spiel;
}
