// Tipps in Stufen für „Kobold am Tor“. Stufe 1 steht in level.js, Stufe 2 und 3 rechnet der Löser aus dem jetzigen Stand.
// Ohne DOM: tipp(…) gibt { art, text (HTML), feld (Platte mit Ring) oder ring: "tor" | "sprung" | "drehen" | "aktionen", felder (Sprungziele, alle gleich markiert),
// zug (nur für Tests: was verraten ist) }
import {
  bestes, faktor, gehtNoch, guterWeg, koboldZug, offen, ohneAktionen, schloss, schritte, spalte, spruenge, umgedreht, wert, zeile, ziehe,
} from "./regeln.js";

const HILFE = { springen: "Springen", drehen: "Umdrehen" };
/** Wo eine Platte liegt, vom Schlüsselloch oder vom Steinling aus. Verlassene Reihen sind weggebrochen, darum nie vom Rand aus gezählt */
export function wo(b, von, i) {
  const runter = b.hoch - 1 - zeile(b, i),
    rechts = b.breit - 1 - spalte(b, i);
  if (!runter && rechts === 1) return "links neben dem Schlüsselloch";
  if (!rechts && runter === 1) return "über dem Schlüsselloch";
  if (i === von + 1) return "rechts neben dem Steinling";
  if (i === von + b.breit) return "unter dem Steinling";
  const dr = spalte(b, i) - spalte(b, von),
    du = zeile(b, i) - zeile(b, von);
  return `vom Steinling aus ${[dr && `${dr} nach rechts`, du && `${du} nach unten`].filter(Boolean).join(" und ")}`;
}
/** Stand nach dem eigenen Zug und nach der Antwort des Kobolds, wenn dieser noch auf eine Platte zieht */
function weiter(s, zug, kobold) {
  const ich = ziehe(s, zug),
    k = ich.dran === "kobold" && ich.ort !== schloss(s.brett) ? koboldZug(ich, kobold) : null,
    p = k && ich.platten[k.nach];
  return { ich, p, danach: k ? ziehe(ich, k) : ich };
}
/** schreib: { zahl(b), platte(p), kette(vorher, p, q) (Rechnung ohne Ergebnis, q: Platte des Kobolds danach, wenn er noch zieht) } → HTML */
export function tipp(s, stufe, kobold, schreib) {
  const { zahl, platte } = schreib,
    b = s.brett,
    ziel = zahl(b.ziel),
    P = (i) => platte(s.platten[i]),
    hat = [s.sprung && "springen", s.drehen && "drehen"].filter(Boolean),
    hilfen = hat.map((h) => HILFE[h]).join(" und ");
  if (!gehtNoch(s, kobold)) return { art: "vorbei", text: `Dieses Tor geht nicht mehr auf${hat.length ? `, auch nicht mit ${hilfen}` : ""}.` };
  const weg = guterWeg(s, kobold),
    zug = weg.verlauf[s.verlauf.length].zug,
    eigene = weg.verlauf
      .slice(s.verlauf.length)
      .filter((e) => e.wer === "du" && e.zug.art !== "drehen" && e.vorher.platten[e.zug.nach])
      .map((e) => ({ nach: e.zug.nach, p: e.vorher.platten[e.zug.nach] })),
    letzter = eigene.length < 2,
    ohne = offen(bestes(ohneAktionen(s), kobold)),
    richtung = (i) => (i === s.ort + 1 ? "rechts" : "unten"),
    wege = schritte(b, s.ort).sort((x, y) => x - y),
    w = weiter(s, { art: "gehen", nach: wege[0] }, kobold),
    kobolds = (x) => (x.p ? ` Der Kobold zieht dann auf ${platte(x.p)}, danach sind es ${zahl(x.danach.zahl)}.` : "");

  if (stufe === 2) {
    if (!ohne) {
      // Welche Hilfe reicht für sich allein?
      const kann = hat.filter((h) => offen(bestes({ ...s, sprung: h === "springen", drehen: h === "drehen" }, kobold)));
      return { art: "hilfe", kann, ring: kann.length !== 1 ? "aktionen" : kann[0] === zug.art ? { springen: "sprung", drehen: "drehen" }[zug.art] : undefined,
        text: `Nur mit Gehen kommst du hier nicht mehr auf mindestens ${ziel}. ` +
          (kann.length ? `${kann.map((h) => HILFE[h]).join(" oder ")} kann noch helfen.` : `${hilfen} zusammen können noch helfen.`) };
    }
    if (wege.length === 1) return { art: "einer", feld: wege[0], text: `Es geht nur noch nach ${richtung(wege[0])}. Rechne aus, ob das auch ohne ${hilfen} reicht.` };
    if (letzter)
      return { art: "letzter", ring: "tor",
        text: `Das ist dein letzter Zug an diesem Tor${w.p ? ", danach zieht noch einmal der Kobold" : ""}. Du hast ${zahl(s.zahl)}, am Ende müssen es mindestens ${ziel} sein.` };
    // Führt der Vergleich „mein Zug, seine Antwort“ zum Ziel, rechnet der Tipp eine Seite vor. Sonst zeigt er, worauf es später ankommt
    const zwei = wege.map((nach) => weiter(s, { art: "gehen", nach }, kobold).danach),
      groesser = wert(zwei[0].zahl) >= wert(zwei[1].zahl) ? 0 : 1,
      klar = gehtNoch(zwei[groesser], kobold) && (wert(zwei[0].zahl) !== wert(zwei[1].zahl) || gehtNoch(zwei[1], kobold));
    if (klar)
      return { art: "vergleich", feld: wege[0],
        text: `Gehst du nach rechts auf ${P(wege[0])}, hast du ${zahl(w.ich.zahl)}.${kobolds(w)} Rechne genauso für den Weg nach unten.` };
    const stark = eigene.slice(1).reduce((x, y) => (wert(faktor(y.p)) > wert(faktor(x.p)) ? y : x)),
      f = faktor(stark.p);
    if (wert(f) > 1)
      return { art: "spaeter", feld: stark.nach,
        text: `Merk dir ${platte(stark.p)}, ${wo(b, s.ort, stark.nach)}.` +
          (stark.p.art === "geteilt" ? ` Das ist dasselbe wie ${platte({ art: "mal", ...f, dez: null })}.` : "") + " Halte dir den Weg dorthin offen." };
    return { art: "weit", text: "Hier reicht es nicht, nur auf die nächste Zahl zu sehen. Rechne drei Züge weit: du, der Kobold, wieder du." };
  }

  // ---------- Stufe 3 ----------
  if (zug.art === "drehen") {
    const p = s.platten[zug.nach];
    return { art: "drehen", feld: zug.nach, zug, text: `Dreh die Platte ${platte(p)} um, sie liegt ${wo(b, s.ort, zug.nach)}. Dann steht dort ${platte(umgedreht(p))}, und du bist noch einmal dran.` };
  }
  if (wege.length === 1 && ohne) return { art: "einer", feld: wege[0], text: `Hier reicht es ohne ${hilfen}.` };
  if (letzter) {
    // Für jeden Weg die Rechnung bis zum Tor, auch der Zug des Kobolds. Ausrechnen und vergleichen bleibt übrig
    const springt = zug.art === "springen",
      ziele = springt ? spruenge(b, s.ort).sort((x, y) => x - y) : wege,
      name = (nach) => {
        const dr = spalte(b, nach) - spalte(b, s.ort);
        return springt ? ["2 nach unten", "schräg", "2 nach rechts"][dr] : richtung(nach);
      },
      danach = ziele.map((nach) => weiter(s, { art: zug.art, nach }, kobold).p),
      zeilen = ziele.map((nach, i) => `<span>${name(nach)}</span> <span>${schreib.kette(s.zahl, s.platten[nach], danach[i])}</span>`),
      einer = ziele.length === 1,
      vorweg = einer ? `Von hier geht nur ein Sprung${danach[0] ? ", danach zieht der Kobold" : ""}. `
        : danach[0] ? `Nach ${springt ? "dem Sprung" : "dir"} zieht noch der Kobold. ` : "",
      rechne = danach[0] ? "Rechne beide Züge" : einer ? "Rechne ihn aus" : `Rechne ${springt ? "jeden Sprung" : "beide Wege"} aus`;
    return { art: "rechnung", ziele, ...(springt ? { felder: ziele, ring: "sprung" } : {}),
      text: `${vorweg}${rechne} und vergleiche mit ${ziel}:<span class="rechnungen">${zeilen.join(" ")}</span>` };
  }
  const x = weiter(s, zug, kobold),
    braucht = [...new Set(weg.verlauf.slice(s.verlauf.length + 1).flatMap((e) => HILFE[e.zug.art] ?? []))].join(" und "),
    geht = `geht das Tor noch auf${braucht ? `, mit ${braucht}` : ""}.`;
  return { art: "zug", feld: zug.nach, zug,
    text: (zug.art === "springen" ? `Spring auf ${P(zug.nach)}, ${wo(b, s.ort, zug.nach)}. ` : `Geh nach ${richtung(zug.nach)} auf ${P(zug.nach)}. `) +
      (x.p ? `Nach dem Zug des Kobolds sind es ${zahl(x.danach.zahl)}, von dort ${geht}` : `Von dort ${geht}`) };
}
/** Was zu tun ist, wenn dieses Tor verloren ist. auf: offene Tore, rest: Tore, die noch kommen */
export function nachVorbei(auf, rest, noetig, neu) {
  const fehlt = noetig - auf;
  if (rest >= fehlt) return fehlt === 1 ? "Dir fehlt noch ein Tor, spiel hier zu Ende und dann am nächsten weiter." : `Dir fehlen noch ${fehlt} Tore, die nächsten ${rest} müssen aufgehen.`;
  return `Spiel zu Ende und sieh dir an, wo es gekippt ist, oder wähle hinter dem Fragezeichen „${neu}“.`;
}
