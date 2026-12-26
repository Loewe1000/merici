// Regeln des Käsezolls, ohne DOM und three.js.
//
// tag     { kaese (Käsekoffer unter KOFFER), lohn (je gefundenem Käse), auf (je geöffnetem Koffer), nase (je Koffer beim zweiten Hund),
//           strafe (je entwischtem Käse), hunde: { name: [Prozent Gebell bei Käse, Prozent Gebell bei den anderen] }, zwei (zweiter Hund erlaubt) }
// anlage  Platz → was dort steht. "" ist der Anfang, "b" der Ast „bellt“, "s" der Ast „still“,
//         "bs" dahinter „still“ beim zweiten Hund …
//         Wert: Name eines Hundes, "auf" oder "zu". Jeder Hund steht höchstens einmal.
export const KOFFER = 1000;
export const ARTEN = ["auf", "zu"];
export const istHund = (x) => !!x && !ARTEN.includes(x);
const rund = (x) => Math.round(x * 1000) / 1000 + 0; // + 0 macht aus −0 eine 0

/** Wege, die es bei dieser Anlage gibt: erst der Anfang, dann die Äste, hinter einem zweiten Hund dessen Äste */
export function plaetze(anlage) {
  const aus = [""];
  if (!istHund(anlage[""])) return aus;
  for (const a of ["b", "s"]) {
    aus.push(a);
    if (istHund(anlage[a])) aus.push(a + "b", a + "s");
  }
  return aus;
}
export const enden = (anlage) => plaetze(anlage).filter((p) => p !== "" && !istHund(anlage[p]));

/** Darf `was` auf den Platz? */
export function erlaubt(tag, anlage, platz, was) {
  if (platz === "") return istHund(was) && was in tag.hunde;
  if (!plaetze(anlage).includes(platz)) return false;
  if (!istHund(was)) return ARTEN.includes(was);
  return !!tag.zwei && platz.length === 1 && was in tag.hunde;
}

/** Neue Anlage mit `was` auf dem Platz. Ein Hund, der schon steht, wechselt den Platz, ein verdrängter geht zurück oder tauscht. */
export function setze(tag, anlage, platz, was) {
  if (!erlaubt(tag, anlage, platz, was)) return anlage;
  const neu = { ...anlage };
  if (istHund(was)) {
    const alt = Object.keys(neu).find((p) => neu[p] === was),
      dort = neu[platz];
    if (alt === platz) return anlage;
    if (alt !== undefined) neu[alt] = istHund(dort) ? dort : alt === "" ? null : "zu";
  }
  neu[platz] = was;
  return sauber(neu);
}
/** Hund wegnehmen */
export function nimm(anlage, platz) {
  return sauber({ ...anlage, [platz]: platz === "" ? null : "zu" });
}
/** nur Plätze, die es gibt, leere sind „zu“ */
function sauber(anlage) {
  if (!istHund(anlage[""])) {
    // Hund am Anfang fehlt: Der Rest bleibt gemerkt, bis wieder einer dort steht
    return anlage;
  }
  const aus = { "": anlage[""] };
  for (const a of ["b", "s"]) {
    aus[a] = anlage[a] ?? "zu";
    for (const c of ["b", "s"]) if (istHund(aus[a])) aus[a + c] = anlage[a + c] ?? "zu";
  }
  return aus;
}
export const leer = () => ({ "": null, b: "zu", s: "zu" });

/** Die Tafel eines Hundes: von k Käsekoffern und a anderen */
export function tafel([beiKaese, beiAndern], k, a) {
  const bk = rund((k * beiKaese) / 100),
    ba = rund((a * beiAndern) / 100);
  return { bk, ba, sk: rund(k - bk), sa: rund(a - ba) };
}

/** Der ganze Tag mit erwarteten Zahlen: Tafeln der Hunde, Äste mit Kosten und Ertrag, Summe */
export function rechne(tag, anlage) {
  const hunde = [],
    aeste = [],
    geh = (platz, k, a) => {
      const was = anlage[platz] ?? "zu",
        n = rund(k + a);
      if (istHund(was)) {
        const t = tafel(tag.hunde[was], k, a),
          kosten = platz === "" ? 0 : rund(n * (tag.nase ?? 0));
        hunde.push({ platz, hund: was, k, a, ...t, kosten });
        geh(platz + "b", t.bk, t.ba);
        geh(platz + "s", t.sk, t.sa);
      } else {
        const lohn = was === "auf" ? rund(k * tag.lohn) : 0,
          kosten = was === "auf" ? rund(n * tag.auf) : rund(k * (tag.strafe ?? 0));
        aeste.push({ platz, art: was, k, a, n, lohn, kosten, ertrag: rund(lohn - kosten) });
      }
    };
  geh("", tag.kaese, KOFFER - tag.kaese);
  const summe = rund(aeste.reduce((s, x) => s + x.ertrag, 0) - hunde.reduce((s, x) => s + x.kosten, 0));
  return { hunde, aeste, summe, funde: rund(aeste.reduce((s, x) => s + (x.art === "auf" ? x.k : 0), 0)) };
}

/** Alle Anlagen dieses Tages */
export function alleAnlagen(tag) {
  const H = Object.keys(tag.hunde),
    aus = [],
    ast = (frei) => [...ARTEN.map((x) => [x]), ...(tag.zwei ? frei.flatMap((h) => ARTEN.flatMap((x) => ARTEN.map((y) => [h, x, y]))) : [])];
  for (const h of H) {
    const frei = H.filter((x) => x !== h);
    for (const b of ast(frei)) for (const s of ast(frei.filter((x) => x !== b[0]))) {
      const an = { "": h, b: b[0], s: s[0] };
      if (b.length > 1) (an.bb = b[1]), (an.bs = b[2]);
      if (s.length > 1) (an.sb = s[1]), (an.ss = s[2]);
      aus.push(an);
    }
  }
  return aus;
}
/** Alle Anlagen mit Tageswert, beste zuerst. Bei gleichem Wert die mit weniger Hunden */
export function rangliste(tag) {
  return alleAnlagen(tag)
    .map((anlage) => ({ anlage, wert: rechne(tag, anlage).summe, teile: Object.keys(anlage).length }))
    .sort((x, y) => y.wert - x.wert || x.teile - y.teile);
}
/** Beste Anlage auf kurzem Weg: Die beiden Äste sind voneinander unabhängig, nur derselbe Hund kann nicht an beiden stehen.
 * mit: Hund am Anfang vorgegeben */
export function bestes(tag, mit = null) {
  const F = tag.strafe ?? 0,
    H = Object.keys(tag.hunde),
    ende = (k, a) => {
      const auf = k * tag.lohn - (k + a) * tag.auf,
        zu = -k * F;
      return auf > zu ? { wert: auf, art: "auf" } : { wert: zu, art: "zu" };
    };
  let best = null;
  for (const h of mit ? [mit] : H) {
    const t = tafel(tag.hunde[h], tag.kaese, KOFFER - tag.kaese),
      wege = [[t.bk, t.ba], [t.sk, t.sa]].map(([k, a]) => {
        const l = [{ ...ende(k, a), hund: null }];
        if (tag.zwei) for (const g of H) {
          if (g === h) continue;
          const q = tafel(tag.hunde[g], k, a),
            b = ende(q.bk, q.ba),
            s = ende(q.sk, q.sa);
          l.push({ wert: b.wert + s.wert - (k + a) * (tag.nase ?? 0), art: g, hund: g, b: b.art, s: s.art });
        }
        return l;
      });
    for (const b of wege[0]) for (const s of wege[1]) {
      if (b.hund && b.hund === s.hund) continue;
      const wert = rund(b.wert + s.wert),
        zahl = !!b.hund + !!s.hund;
      if (best && (wert < best.wert || (wert === best.wert && zahl >= best.zahl))) continue;
      const anlage = { "": h, b: b.art, s: s.art };
      if (b.hund) (anlage.bb = b.b), (anlage.bs = b.s);
      if (s.hund) (anlage.sb = s.b), (anlage.ss = s.s);
      best = { wert, zahl, anlage };
    }
  }
  return best;
}
/** Ab diesem Anteil Käse lohnt sich das Aufmachen (0 bis 1) */
export const schwelle = (tag) => tag.auf / (tag.lohn + (tag.strafe ?? 0));
export const kurz = (an) => {
  const x = (p) => (istHund(an[p]) ? `${an[p]}(${x(p + "b")},${x(p + "s")})` : an[p] === "auf" ? "+" : "-");
  return x("");
};

/** Fracht Nummer i eines Levels: 0 ist die Angabe des Levels, danach reihum die anderen. Im Text wechselt nur das Ziel. */
export function fracht(level, i) {
  const l = level.frachten ?? [],
    n = i % (l.length + 1);
  if (!n) return level;
  return { ...level, ...l[n - 1], text: level.text.replace(String(level.ziel), String(l[n - 1].ziel)) };
}
/** So viele Läufe gibt es je Fracht: jeder Tag einmal und danach die Wiederholungen */
export const laeufe = (level) => (level.tage?.length ?? 1) + (level.mehr ?? 1);

/** Lage eines Levels oder Zufallstags → Tage mit allen Angaben. geheim: Die Käsezahl steht nicht da */
export const tageVon = (lage) =>
  lage.tage.map((t) => ({ lohn: lage.lohn, auf: lage.auf, nase: lage.nase ?? 0, strafe: lage.strafe ?? 0, zwei: !!lage.zwei, hunde: lage.hunde,
    kaese: lage.kaese, geheim: !!lage.geheim, ...t }));

/** Was sich an einem Tag zeigt: von jeder Tafel, was gezählt oder aufgemacht wurde. Ist die Käsezahl geheim, bleibt der Rest offen (null). */
export function sichtbar(tag, anlage) {
  const aus = {},
    e = rechne(tag, anlage),
    offen = (platz) => {
      if (!istHund(anlage[platz])) return anlage[platz] === "auf";
      return offen(platz + "b") && offen(platz + "s");
    };
  for (const h of e.hunde) {
    const b = !tag.geheim || offen(h.platz + "b"),
      s = !tag.geheim || offen(h.platz + "s");
    aus[schluessel(anlage, h.platz)] = { bk: b ? h.bk : null, ba: b ? h.ba : null, b: rund(h.bk + h.ba), sk: s ? h.sk : null, sa: s ? h.sa : null,
      s: rund(h.sk + h.sa) };
  }
  return aus;
}
/** Eine Tafel gehört zu einem Hund und zu dem Weg, auf dem die Koffer zu ihm kommen: „bello“ oder „bello b mimi“ */
export const schluessel = (anlage, platz) => (platz === "" ? anlage[""] : `${anlage[""]} ${platz} ${anlage[platz]}`);

/** Der wichtigste Grund, warum eine Anlage weniger bringt: { art, ast oder hund, verlust } */
export function grund(tag, anlage) {
  const e = rechne(tag, anlage),
    F = tag.strafe ?? 0,
    // Was hätte die andere Entscheidung am Ende dieses Astes gebracht?
    falsch = e.aeste.map((x) => {
      const anders = x.art === "auf" ? -x.k * F : x.k * tag.lohn - x.n * tag.auf;
      return { ast: x, verlust: rund(anders - x.ertrag) };
    }).filter((x) => x.verlust > 0).sort((x, y) => y.verlust - x.verlust)[0];
  if (falsch) return { art: falsch.ast.art === "auf" ? "umsonst" : "liegengelassen", ...falsch };
  const nase = e.hunde.find((h) => h.platz !== "" && anlage[h.platz + "b"] === anlage[h.platz + "s"]);
  if (nase) return { art: "nase", hund: nase, verlust: nase.kosten };
  // Alle Äste sind richtig entschieden: Wo steckt das meiste Geld?
  const leer = e.aeste.filter((x) => x.art === "auf").sort((x, y) => y.a - x.a)[0],
    weg = e.aeste.filter((x) => x.art === "zu").sort((x, y) => y.k - x.k)[0],
    kostetLeer = leer ? leer.a * tag.auf : 0,
    kostetWeg = weg ? weg.k * (tag.lohn + F) : 0;
  return kostetLeer >= kostetWeg && leer ? { art: "leer", ast: leer, verlust: kostetLeer } : { art: "weg", ast: weg, verlust: kostetWeg };
}
