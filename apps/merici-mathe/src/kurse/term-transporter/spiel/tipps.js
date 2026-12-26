// Tipps in Stufen. Stufe 1 ist der Rat des Levels (level.js), Stufe 2 ein Blick auf das jetzige Netz,
// Stufe 3 ein Teil des Wegs. Stufe 2 und 3 rechnet das Spiel aus dem Netz aus: Der Löser kennt alle Wege,
// die alle Ausgänge richtig beliefern, und nimmt den, für den am wenigsten umgebaut werden muss.
//
// Ohne Bildschirm. tipp(…) gibt { art, text, zeig }: `text` ist reiner Text (Formeln setzt html.js),
// `zeig` nennt die Teile, die das Spiel hervorhebt. Für die Prüfung kommen bei Stufe 3 dazu: `weg` (der Weg,
// aus dem der Tipp stammt), `fehlt` (Verbindungen, die dafür noch fehlen) und `verrät` (die davon genannten).

import { gleicheLadung, ladung, liesMaschine, maschinenText, bruch, plus, wende, wertBei, zahlText } from "./band.js";
import { LEER, amTor, benutzt, fahrplan, gebaut, teile, termAn } from "./netz.js";

const ZAHLWORT = ["", "einmal", "zweimal", "dreimal", "viermal", "fünfmal", "sechsmal", "siebenmal", "achtmal", "neunmal"];
const ANZAHL = ["", "eine", "zwei", "drei", "vier", "fünf"];
const FACHE = { 2: "das Doppelte", 3: "das Dreifache", 4: "das Vierfache", 5: "das Fünffache" };
const gross = (t) => t[0].toUpperCase() + t.slice(1);
const gleich = (p, q) => p.von === q.von && p.nach === q.nach;
const strich = (n) => maschinenText(n).replace(" ", "\u00a0");

// --- Der Löser -------------------------------------------------------------------------------

/** Alles, was vor `id` liegt, `id` eingeschlossen. `rein`: Teil -> woher seine Bänder kommen */
function davor(rein, id, da = new Set()) {
  if (da.has(id)) return da;
  da.add(id);
  for (const q of rein[id] ?? []) davor(rein, q, da);
  return da;
}

const LOESUNGEN = new WeakMap();
/** Alle Wege, die jeden Ausgang richtig beliefern: { rein, kanten, geraete, schluessel, weite } */
export function loesungen(level) {
  if (LOESUNGEN.has(level)) return LOESUNGEN.get(level);
  const op = Object.fromEntries(level.maschinen.map(([o], i) => [`m${i}`, o]));
  const ort = Object.fromEntries(teile(level, LEER).map((t) => [t.id, t.ort]));
  const quellen = ["tor", ...Object.keys(op)];
  const einzeln = quellen.map((q) => [q]);
  const paare = quellen.flatMap((p, i) => quellen.slice(i).map((q) => [p, q]));
  const aus = [];
  const suche = (offen, rein) => {
    if (!offen.length) {
      const term = {};
      const lies = (id) => (term[id] ??= id === "tor" ? amTor(level)
        : op[id] === "+" ? ((p, q) => ladung(plus(p.a, q.a), plus(p.b, q.b)))(...rein[id].map(lies))
          : op[id] ? wende(lies(rein[id][0]), op[id]) : lies(rein[id][0]));
      if (!level.ausgaenge.every((a) => gleicheLadung(lies(a.name), ladung(...a.ziel)))) return;
      const kanten = Object.entries(rein).flatMap(([nach, q]) => q.map((von) => ({ von, nach })));
      const geraete = Object.keys(rein).filter((id) => op[id]);
      aus.push({
        rein, kanten, geraete, term,
        schluessel: geraete.flatMap((id) => (op[id] === "+" ? [] : [op[id]])).sort().join(" "),
        weite: kanten.reduce((w, { von, nach }) => w + Math.abs(ort[von][0] - ort[nach][0]) + Math.abs(ort[von][1] - ort[nach][1]), 0),
      });
      return;
    }
    const [id, ...rest] = offen;
    for (const q of op[id] === "+" ? paare : einzeln) {
      if (q.some((s) => davor(rein, s).has(id))) continue; // kein Kreis
      // Ohne Kopierer kommt aus jedem Teil nur ein Band
      if (!level.kopierer && Object.values(rein).some((w) => w.includes(q[0]))) continue;
      suche([...rest, ...new Set(q.filter((s) => s !== "tor" && !rein[s] && !rest.includes(s)))], { ...rein, [id]: q });
    }
  };
  suche(level.ausgaenge.map((a) => a.name), {});
  LOESUNGEN.set(level, aus);
  return aus;
}

/** Das Netz ohne Felder und Kopierer: welches Gerät beliefert welches? */
export function verbindungen(netz) {
  const quelle = (id) => {
    const s = netz.kopierer[id] && netz.straenge.find((q) => q.nach === id);
    return s ? quelle(s.von) : id;
  };
  return netz.straenge.filter((s) => s.nach && !netz.kopierer[s.nach]).map((s) => ({ von: quelle(s.von), nach: s.nach }));
}

/** Gehört diese Verbindung zu einem Weg, den das Kind schon gefunden hat? */
const ausAltemWeg = (level, schon, k) => loesungen(level).some((w) => schon.includes(w.schluessel) && w.kanten.some((q) => gleich(q, k)));

/** Was für diesen Weg noch fehlt und welche Bänder ihm im Weg sind */
function abstand(level, jetzt, weg) {
  const fehlt = [...weg.kanten];
  const uebrig = jetzt.filter((k) => {
    const i = fehlt.findIndex((q) => gleich(q, k));
    if (i >= 0) fehlt.splice(i, 1);
    return i < 0;
  });
  const falsch = uebrig.filter((k) => weg.rein[k.nach] || (!level.kopierer && weg.kanten.some((q) => q.von === k.von)));
  // Was das Kind schon gelegt hat, zählt mehr als ein kurzer Weg
  return { weg, fehlt, falsch, preis: fehlt.length + 3 * uebrig.length };
}

/** Der Weg, für den am wenigsten umzubauen ist. `schon`: Wege, die das Kind gefunden hat und nicht noch einmal sucht */
export function naechsterWeg(level, netz, schon = []) {
  const alle = loesungen(level);
  const neu = alle.filter((w) => !schon.includes(w.schluessel));
  const jetzt = verbindungen(netz);
  return (neu.length ? neu : alle).map((w) => abstand(level, jetzt, w))
    .sort((p, q) => p.preis - q.preis || p.weg.kanten.length - q.weg.kanten.length || p.weg.weite - q.weg.weite)[0];
}

// --- Sprache -----------------------------------------------------------------------------------

function namen(level) {
  const alle = teile(level, LEER);
  const bei = Object.fromEntries(alle.map((t) => [t.id, t]));
  const viele = level.ausgaenge.length > 1;
  /** Gibt es ein Gerät zweimal, sagt der Name dazu, welches gemeint ist */
  const seite = (t) => {
    const z = alle.find((q) => q !== t && q.art === t.art && q.op === t.op);
    if (!z) return "";
    return t.ort[0] !== z.ort[0] ? (t.ort[0] < z.ort[0] ? "linke" : "rechte") : t.ort[1] < z.ort[1] ? "obere" : "untere";
  };
  /** fall: "wer", "wen" oder "wem" */
  const nenne = (id, fall = "wer") => {
    const t = bei[id];
    if (t.art === "tor") return level.dach ? { wer: "die Fabrik", wen: "die Fabrik", wem: "der Fabrik" }[fall] : { wer: "das Tor", wen: "das Tor", wem: "dem Tor" }[fall];
    if (t.art === "ausgang") return viele ? `Ausgang ${id}` : { wer: "der Ausgang", wen: "den Ausgang", wem: "dem Ausgang" }[fall];
    const s = seite(t);
    if (t.art === "summe") return `${{ wer: "der", wen: "den", wem: "dem" }[fall]} ${s && `${s}${fall === "wer" ? "" : "n"} `}Zusammenzähler`;
    return `${fall === "wem" ? "der" : "die"} ${s && `${s}${fall === "wem" ? "n" : ""} `}Maschine ${strich(t.op)}`;
  };
  const wem = (id) => nenne(id, "wem");
  return {
    bei, viele, nenne,
    zu: (id) => (viele && bei[id].art === "ausgang" ? `zum ${wem(id)}` : wem(id).replace(/^dem/, "zum").replace(/^der/, "zur")),
    von: (id) => wem(id).replace(/^dem/, "vom").replace(/^der/, "von der"),
  };
}

/** a · x + b, oder null, wenn dafür ein Bruch wie 1/3 nötig wäre */
export function kurz({ a, b }) {
  const [p, q] = [zahlText(a), zahlText(b)];
  if (`${p}${q}`.includes("/")) return null;
  const x = a.z === 0 ? "" : p === "1" ? "x" : p === "−1" ? "−x" : `${p} · x`;
  if (b.z === 0) return x || "0";
  return x ? `${x} ${b.z < 0 ? "−" : "+"} ${q.replace("−", "")}` : q;
}

/** Was an einem Teil ankommt, so wie das Netz es baut; sehr lange Terme zusammengefasst */
function termText(level, netz, id) {
  const t = gebaut(level, netz, id, level.dach && { text: level.dach.schild, form: "zahlsumme" });
  return t.length <= 26 ? t : kurz(termAn(level, netz, id)) ?? t;
}

const sollBei = (a, x) => wertBei(ladung(...a.ziel), x);

// --- Stufe 2: Blick auf das jetzige Netz ----------------------------------------------------------

/** Was am Ausgang ankommt, verglichen mit dem Auftrag */
function vergleiche(level, netz, { weg }, a) {
  const ist = termAn(level, netz, a.name);
  const soll = ladung(...a.ziel);
  const rein = {};
  for (const { von, nach } of verbindungen(netz)) (rein[nach] ??= []).push(von);
  const inZahlen = () => {
    const x = level.proben.findLast((p) => !zahlText(wertBei(ist, p)).includes("/") && zahlText(wertBei(ist, p)) !== zahlText(sollBei(a, p)));
    if (!x) return `Gebraucht wird ${a.schild}.`;
    const [wird, gebraucht] = [zahlText(wertBei(ist, x)), zahlText(sollBei(a, x))];
    return level.dach ? `Für x = ${x} ist das ${wird}, gebraucht wird ${gebraucht}.` : `Aus ${x} wird damit ${wird}, gebraucht wird ${gebraucht}.`;
  };
  if (a.zeige === "zahlen") return inZahlen();
  // Dieselben zwei Maschinen, aber andersherum?
  const punkt = (id) => { const o = level.maschinen[id.slice(1)]?.[0]; return o && o !== "+" ? "*:".includes(o[0]) : null; };
  const da = [...davor(rein, a.name)].filter((id) => punkt(id) !== null);
  for (const p of da) {
    const q = da.find((id) => punkt(id) !== punkt(p) && davor(rein, id).has(p) && davor(weg.rein, a.name).has(id) && davor(weg.rein, p).has(id));
    if (q) return `Soll ${strich(level.maschinen[p.slice(1)][0])} wirklich vor ${strich(level.maschinen[q.slice(1)][0])} rechnen?`;
  }
  for (const k of [2, 3, 4, 5]) {
    const fach = (l) => ladung(bruch(l.a.z * k, l.a.n), bruch(l.b.z * k, l.b.n));
    if (gleicheLadung(fach(soll), ist)) return `Das ist ${FACHE[k]} von dem, was gebraucht wird.`;
    if (gleicheLadung(fach(ist), soll)) return `Gebraucht wird ${FACHE[k]} davon.`;
  }
  const minus = (p, q) => plus(p, bruch(-q.z, q.n));
  const [c, d] = [minus(soll.a, ist.a), minus(soll.b, ist.b)];
  const um = kurz(ladung(bruch(Math.abs(c.z), c.n), bruch(Math.abs(d.z), d.n)));
  if (!um) return inZahlen();
  if (!c.z) return `Für jedes x ist das um ${um} zu ${d.z > 0 ? "klein" : "groß"}.`;
  // Ohne Zusammenzähler lässt sich kein x dazulegen, dort hilft nur malnehmen
  const mal = (n) => n.n === 1 && ZAHLWORT[n.z];
  if (!d.z && !level.maschinen.some(([o]) => o === "+") && mal(ist.a) && mal(soll.a)) return `Darin steckt x ${mal(ist.a)}, gebraucht wird es ${mal(soll.a)}.`;
  // Was fehlt, nennt der Tipp nur, wenn es sich in dieser Halle auch bauen lässt
  const baubar = loesungen(level).some((w) => Object.values(w.term).some((l) => gleicheLadung(l, ladung(c, d))));
  if (c.z > 0 && d.z >= 0 && baubar) return `Es fehlt noch ${um}.`;
  if (c.z < 0 && d.z <= 0) return `Davon ist ${um} zu viel.`;
  return inZahlen();
}

/** Wohin es noch gehen soll, ohne einen Term zu verraten, der nicht dasteht */
function wasFehlt(level, a, wann = "jetzt noch") {
  if (a.zeige === "zahlen") { const x = level.proben.at(-1); return `Aus ${x} soll aber ${zahlText(sollBei(a, x))} werden.`; }
  // Auf dem Rückweg fehlt nichts, dort muss etwas weg
  if (level.dach) return `Was muss ${wann} passieren, damit ${a.schild} herauskommt?`;
  return `Was fehlt ${wann === "vorher" ? "" : "noch "}${a.zeige === "worte" ? "bis zum Auftrag" : `bis ${a.schild}`}?`;
}

function stufe2(level, netz, stand, schon) {
  const { nenne, viele, bei } = namen(level);
  const { weg, falsch } = stand;
  const an = Object.fromEntries(level.ausgaenge.map((a) => [a.name, termAn(level, netz, a.name)]));
  const stimmt = (a) => an[a.name] && gleicheLadung(an[a.name], ladung(...a.ziel));
  const ort = (a) => (viele ? `Bei ${a.name}` : "Am Ausgang");

  const jetzt = verbindungen(netz);
  const rein = Object.fromEntries(jetzt.map((k) => [k.nach, jetzt.filter((q) => q.nach === k.nach).map((q) => q.von)]));
  /** Alles bis hierhin gehört auch zum Weg, aus dem der Tipp stammt */
  const passt = (id) => [...davor(rein, id)].every((q) => q === "tor" || (weg.rein[q] && !falsch.some((k) => k.nach === q)));
  /** Bis hierhin sind es die Maschinen eines Wegs, den das Kind schon gefunden hat: nicht falsch, aber auch nicht der andere */
  const hatte = (id) => !passt(id) && loesungen(level).some((w) => schon.includes(w.schluessel)
    && [...davor(rein, id)].every((q) => !bei[q].op || (w.rein[q] && (rein[q] ?? []).every((v) => w.rein[q].includes(v)))));

  const daneben = level.ausgaenge.find((a) => an[a.name] && !stimmt(a));
  if (daneben) {
    if (hatte(rein[daneben.name][0]))
      return { art: "hatte", zeig: [daneben.name], text: `${ort(daneben)} kommt gerade ${termText(level, netz, daneben.name)} an. ${andererWeg(level, weg, schon, davor(rein, daneben.name))}` };
    const direkt = jetzt.some((k) => k.von === "tor" && k.nach === daneben.name);
    return {
      art: "daneben", zeig: [daneben.name],
      text: direkt ? `${viele ? `Das Band zu ${daneben.name}` : "Dein Band"} führt an allen Maschinen vorbei. ${wasFehlt(level, daneben, "vorher")}`
        : `${ort(daneben)} kommt gerade ${termText(level, netz, daneben.name)} an. ${vergleiche(level, netz, stand, daneben)}`,
    };
  }

  const offene = level.ausgaenge.filter((a) => !stimmt(a));
  const [offen] = offene;
  const fertig = level.ausgaenge.filter(stimmt).map((a) => `Ausgang ${a.name} stimmt. `).join("");
  /** Der gute Ausgang und die offene Stelle in einem Satz: Mehr als zwei Sätze hat kein Tipp */
  const mit = (satz) => (fertig ? fertig.replace(/\. $/, ", ") + satz[0].toLowerCase() + satz.slice(1) : satz);
  const zu = viele ? `zu Ausgang ${offen.name}` : "zum Auftrag";

  // Ein Ausgang stimmt, aber auf eine Art, die dem anderen seine Maschinen nimmt
  const besetzt = viele && loesungen(level).every((w) => abstand(level, jetzt, w).falsch.length);
  if (fertig && besetzt)
    return { art: "besetzt", zeig: [offen.name], text: `${fertig}So lässt sich ${nenne(offen.name)} aber nicht mehr beliefern.` };

  // Vom Ausgang zurück bis zu dem Gerät, dem noch etwas fehlt
  const rueck = (id) => {
    const da = jetzt.filter((k) => k.nach === id);
    if (da.length < (bei[id].op === "+" ? 2 : 1)) return id;
    return da.map((k) => (k.von === "tor" || termAn(level, netz, k.von) ? null : rueck(k.von))).find(Boolean);
  };
  const luecke = rueck(offen.name);
  if (luecke !== offen.name) {
    const hinein = jetzt.find((k) => k.nach === luecke);
    const gut = passt(offen.name);
    const term = hinein && (hinein.von === "tor" ? "x" : termAn(level, netz, hinein.von) && termText(level, netz, hinein.von));
    const ist = term ? `In ${nenne(luecke, "wen")} fährt schon ${term}.`
      : !gut && !fertig && jetzt.some((k) => k.von === luecke && k.nach === offen.name) ? `Zuletzt rechnet hier ${nenne(luecke)}.`
        : `${gross(nenne(luecke))} liegt schon auf dem Weg ${viele ? `zu ${offen.name}` : "zum Ausgang"}.`;
    if (hatte(offen.name)) return { art: "hatte", zeig: [luecke], text: `${ist} ${andererWeg(level, weg, schon, davor(rein, luecke))}` };
    return { art: "luecke", zeig: [luecke], text: `${mit(ist)} ${!gut ? `Passt das ${zu}?` : term ? wasFehlt(level, offen) : "Was muss dort hineinfahren?"}` };
  }

  // Noch kein Band am Ausgang: das Gerät, bei dem schon am meisten gerechnet ist
  const tiefe = (id) => (id === "tor" ? 0 : 1 + Math.max(...jetzt.filter((k) => k.nach === id).map((k) => tiefe(k.von))));
  const da = Object.keys(bei).filter((id) => bei[id].op && jetzt.some((k) => k.nach === id) && termAn(level, netz, id)).sort((p, q) => tiefe(q) - tiefe(p));
  const genau = da.find((id) => gleicheLadung(termAn(level, netz, id), ladung(...offen.ziel)));
  if (genau && hatte(genau)) return { art: "hatte", zeig: [genau], text: `Hinter ${nenne(genau, "wem")} kommt ${termText(level, netz, genau)} heraus. Das passt, aber diese Maschinen hattest du schon.` };
  if (genau) return { art: "genau", zeig: [genau], text: `Hinter ${nenne(genau, "wem")} kommt ${termText(level, netz, genau)} heraus. Das passt ${zu}${besetzt ? `, aber Ausgang ${offene.at(-1).name} geht so nicht mehr` : ""}.` };
  // Ein brauchbarer Anfang zählt für jeden Ausgang, zu dem er führt
  for (const a of offene) {
    const id = da.find((q) => passt(q) && davor(weg.rein, a.name).has(q));
    if (!id) continue;
    const t = termText(level, netz, id);
    // Kommt hier dasselbe heraus wie an dem Ausgang, der stimmt? Dann so, wie es dort auf der Tafel steht
    const wie = level.ausgaenge.find((q) => stimmt(q) && gleicheLadung(termAn(level, netz, id), ladung(...q.ziel)));
    const schonDa = wie ? `${wie.schild} ist also schon da` : `und hinter ${nenne(id, "wem")} kommt ${level.dach ? kurz(termAn(level, netz, id)) ?? t : t} heraus`;
    return { art: "weiter", zeig: [id], text: fertig ? `${fertig.slice(0, -2)}, ${schonDa}. ${wasFehlt(level, a)}` : `Bisher liefert dein Band ${t}. ${wasFehlt(level, a)}` };
  }
  if (da.length) {
    if (hatte(da[0])) {
      const bis = [...davor(rein, da[0])].filter((id) => bei[id].op);
      const summe = bis.some((id) => bei[id].op === "+");
      const diese = bis.length > 1 ? `diese ${summe ? "Geräte" : "Maschinen"}` : summe ? "diesen Zusammenzähler" : "diese Maschine";
      return { art: "hatte", zeig: [da[0]], text: `Bisher liefert dein Band ${termText(level, netz, da[0])}, ${diese} hattest du schon. ${andererWeg(level, weg, schon, davor(rein, da[0]))}` };
    }
    return { art: "abweg", zeig: [da[0]], text: `${fertig ? mit(`Hinter ${nenne(da[0], "wem")} kommt ${termText(level, netz, da[0])} heraus.`) : `Bisher liefert dein Band ${termText(level, netz, da[0])}.`} Passt das ${zu}?` };
  }
  const halb = jetzt.find((k) => k.von === "tor" && bei[k.nach].op === "+" && passt(k.nach));
  if (halb && !fertig) return { art: "halb", zeig: [halb.nach], text: `In ${nenne(halb.nach, "wen")} fährt schon ${level.dach ? level.dach.schild : "x"}. Ihm fehlt noch ein zweites Band.` };
  return { art: "leer", zeig: [], text: amAnfang(level, stand, schon) };
}

/** Worin sich der gesuchte Weg vom gefundenen unterscheidet. `gebaut`: Davon nennt der Tipp am liebsten eins */
function andererWeg(level, weg, schon, gebaut = new Set()) {
  const ohne = level.maschinen.flatMap(([o], i) => (o !== "+" && !weg.geraete.includes(`m${i}`) && schon.every((s) => s.split(" ").includes(o)) ? [`m${i}`] : []));
  const id = ohne.find((q) => gebaut.has(q)) ?? ohne[0];
  return id ? `Der andere Weg kommt ohne ${namen(level).nenne(id, "wen")} aus.` : "Gesucht ist jetzt ein anderer Weg.";
}

/** Noch nichts gebaut: wie viele Geräte es braucht */
function amAnfang(level, { weg }, schon) {
  const [k, n] = [weg.geraete.length, level.maschinen.length];
  if (k === 1) {
    const [p, q] = level.proben;
    const a = level.ausgaenge[0];
    return `Aus ${p} soll ${zahlText(sollBei(a, p))} werden, aus ${q} soll ${zahlText(sollBei(a, q))} werden. Kommt beide Male gleich viel dazu?`;
  }
  const geraete = level.maschinen.some(([o]) => o === "+") ? "Geräte" : "Maschinen";
  if (schon.length && !schon.includes(weg.schluessel)) return `${andererWeg(level, weg, schon)} Er braucht ${ANZAHL[k]} ${geraete}.`;
  const andere = loesungen(level).map((w) => w.geraete.length);
  const viel = Math.max(...andere) !== Math.min(...andere) ? `${k === Math.min(...andere) ? "Ein Weg braucht nur" : "Dein Weg braucht"} ${ANZAHL[k]} der ${ANZAHL[n]} ${geraete}.`
    : k === n ? `Du brauchst alle ${ANZAHL[n]} ${geraete}.` : `Du brauchst ${ANZAHL[k]} der ${ANZAHL[n]} ${geraete}.`;
  if (level.ausgaenge.length > 1) {
    const beide = weg.geraete.filter((id) => level.ausgaenge.every((a) => davor(weg.rein, a.name).has(id)));
    if (beide.length === 1) return `${viel} ${geraete === "Geräte" ? "Eins" : "Eine"} davon rechnet für beide Ausgänge.`;
  }
  const oft = weg.kanten.filter((q) => q.von === "tor").length;
  // Vier x aus zwei Bändern: Das Kind zählt vier, der Tipp spricht dann nicht von zwei x
  if (oft > 1 && oft !== level.ausgaenge[0].schild.split("x").length - 1)
    return weg.geraete.filter((id) => level.maschinen[id.slice(1)][0] === "+").length > 1
      ? "Du brauchst beide Zusammenzähler. Was kommt aus dem ersten heraus, und wie oft brauchst du das?"
      : `${viel} ${gross(ANZAHL[oft])} Bänder kommen dabei ${namen(level).von("tor")}.`;
  if (oft > 1) return `${viel} Das x wird dabei ${ZAHLWORT[oft]} gebraucht.`;
  return `${viel} ${weg.kanten.some((q, i) => weg.kanten.some((p, j) => j > i && p.von === q.von)) ? "Was musst du kopieren?"
    : level.wege || level.dach ? `${geraete === "Geräte" ? "Welches" : "Welche"} rechnet zuerst?` : "Welche kommt im Auftrag nicht vor?"}`;
}

// --- Stufe 3: ein Teil des Wegs -------------------------------------------------------------------

function stufe3(level, netz, { weg, fehlt, falsch }, schon, fertig) {
  const { nenne, zu, von, bei, viele } = namen(level);
  const gib = (art, text, zeig, verraet = []) => ({ art, text, zeig, weg, fehlt, verraet });
  const jetzt = verbindungen(netz);

  // Eine einzige Maschine zu nennen wäre schon alles: Dann probiert das Kind eine aus und urteilt selbst
  if (weg.geraete.length === 1 && (falsch.length || fehlt.length > 1)) {
    const x = level.proben[1];
    const andere = level.maschinen.map((_, i) => `m${i}`).find((id) => !weg.rein[id]);
    return gib("probe", `Schick die ${x} in Gedanken durch ${nenne(andere, "wen")}. Kommt ${zahlText(sollBei(level.ausgaenge[0], x))} heraus?`, [andere]);
  }

  const art = (id) => (bei[id].op === "+" ? "summe" : bei[id].op && liesMaschine(bei[id].op).art);
  const steht = (id) => jetzt.some((k) => (k.von === id || k.nach === id) && !falsch.includes(k) && weg.kanten.some((q) => gleich(q, k)));
  /** Es gibt noch ein Gerät derselben Art, das nicht gebraucht wird: Diese Wahl gehört dem Kind, solange es sie nicht getroffen hat */
  const wahl = (id) => !!bei[id].op && !steht(id) && Object.keys(bei).some((q) => q !== id && bei[q].op && !weg.rein[q] && art(q) === art(id));

  const zuViel = !fertig && falsch.flatMap((k) => [k.von, k.nach]).find((id) => bei[id].op && !weg.rein[id]);
  if (zuViel) {
    const rest = [...davor(Object.fromEntries(Object.keys(bei).map((id) => [id, jetzt.filter((k) => k.nach === id).map((k) => k.von)])), zuViel)].filter((id) => id !== zuViel && id !== "tor");
    const bleibt = rest.length && rest.every((id) => weg.rein[id] && !falsch.some((k) => k.nach === id));
    return gib("zuviel", `${gross(nenne(zuViel, "wen"))} brauchst du hier nicht.${bleibt ? " Alles davor kann so bleiben." : ""}`, [zuViel]);
  }

  const statt = fehlt.length === 1 && falsch.find((k) => k.nach === fehlt[0].nach);
  if (statt) {
    const { von: u, nach: v } = statt;
    const vonZu = `${von(u)} ${zu(v)}`.replace(/ Zusammenzähler( zum \S+ Zusammenzähler)$/, "$1");
    const eins = jetzt.filter((k) => k.von === u && k.nach === v).length > 1 && weg.rein[v].includes(u);
    return gib("band", `${eins ? "Eins der beiden Bänder" : "Das Band"} ${vonZu} gehört dort nicht hin. Was muss stattdessen ankommen?`, [u, v]);
  }

  /** Von diesem Ausgang war in Stufe 2 die Rede, weil dort das Falsche ankommt */
  const daneben = level.ausgaenge.find((a) => ((l) => l && !gleicheLadung(l, weg.term[a.name]))(termAn(level, netz, a.name)))?.name;
  const dazu = daneben ? davor(weg.rein, daneben) : new Set();
  // Was hinter diesem Gerät herauskommt, hat Stufe 2 schon genannt
  const offen = level.ausgaenge.find((a) => !termAn(level, netz, a.name))?.name;
  const genau = (k) => k.nach === offen && k.von !== "tor" && ((l) => l && gleicheLadung(l, weg.term[offen]))(termAn(level, netz, k.von));
  const raete = fehlt.filter((k, i) => fehlt.findIndex((q) => gleich(q, k)) === i).map((k) => {
    const [u, v] = [k.von, k.nach];
    const nennt = fehlt.filter((q) => gleich(q, k));
    const mehrere = weg.kanten.filter((q) => q.von === u).length > 1;
    const wo = bei[v].art === "ausgang" ? "ende" : u === "tor" ? "anfang" : "mitte";
    const genannt = { ende: [u], anfang: [v], mitte: [u, v] }[wo];
    const bekannt = ausAltemWeg(level, schon, k);
    const da = falsch.filter((q) => q.nach === v);
    const text = {
      ende: () => (viele ? `Für ${nenne(v)} rechnet zuletzt ${nenne(u)}.` : `Zuletzt rechnet ${nenne(u)}, gleich vor dem Ausgang.`),
      anfang: () => (art(v) === "summe" ? `In ${nenne(v, "wen")} ${nennt.length > 1 ? "führen zwei Bänder" : "führt ein Band"} direkt ${von("tor")}.`
        : mehrere ? `Ein Band führt ${von("tor")} direkt ${zu(v)}.` : `Zuerst rechnet ${nenne(v)}. Dorthin führt das Band ${von("tor")}.`),
      mitte: () => (art(v) === "summe" ? `In ${nenne(v, "wen")} ${nennt.length > 1 ? "führen zwei Bänder" : "führt ein Band"} ${von(u)}.`
        : `${gross(zu(v))} führt das Band ${von(u)}${da.length === 1 ? `, nicht das ${von(da[0].von)}` : ""}.`),
    }[wo];
    return {
      nennt, text, u, v, wo, bekannt, zeig: genannt,
      wahl: wahl(u) || wahl(v),
      wert: { ende: 3, anfang: 2, mitte: 1 }[wo] + (da.length && wo === "mitte" ? 2 : 0) + (wo === "ende" ? davor(weg.rein, v).size / 10 : 0) - (bekannt ? 5 : 0) - (genau(k) ? 4 : 0) + (dazu.has(v) ? 4 : 0),
    };
  }).sort((p, q) => q.wert - p.wert);

  const rat = raete.find((r) => !r.wahl && r.nennt.length * 2 <= fehlt.length);
  // Übrig ist nur noch, was das Kind selbst wählen soll oder schon kennt: Dann nennt der Tipp den Platz, nicht das Gerät
  const platz = [...new Set(raete.flatMap((r) => [r.v, r.u]))].find((id) => wahl(id) && fehlt.length > 1 && fehlt.some((k) => k.nach === id));
  if (rat && !(rat.bekannt && platz)) return gib(rat.wo, rat.text(), rat.zeig, rat.nennt);
  if (platz) {
    const danach = weg.kanten.find((k) => k.von === platz).nach;
    const paar = weg.rein[danach];
    if (paar.length === 2 && paar[0] !== paar[1] && paar.every((q) => wahl(q) && fehlt.some((k) => k.nach === q)))
      return gib("platz", `In ${nenne(danach, "wen")} führen zwei Bänder. Auf jedem rechnet vorher genau eine Maschine.`, [danach]);
    const vor = weg.rein[platz][0];
    return gib("platz", `Zwischen ${nenne(vor, "wem")} und ${nenne(danach, "wem")} fehlt noch genau eine Maschine.`, [vor, danach]);
  }

  // Ein einziger Zug fehlt noch
  const { u, v, nennt } = raete[0];
  if (bei[v].art === "ausgang") {
    const kopiert = jetzt.some((k) => k.von === u);
    return gib("letztes", `${viele ? `Es fehlt nur noch das Band zum ${nenne(v)}.` : "Es fehlt nur noch das Band zum Ausgang."}${kopiert ? " Zieh es aus einem Band heraus, das schon liegt." : ""}`, [v]);
  }
  const term = kurz(weg.term[u]);
  if (nennt.length > 1) return gib("letztes", `${gross(nenne(v, "wem"))} fehlen noch beide Bänder. Zusammen müssen sie ${kurz(weg.term[v])} bringen.`, [v]);
  return gib("letztes", bei[v].op === "+" ? `${gross(nenne(v, "wem"))} fehlt noch ein Band. Es muss ${term} bringen.` : `${gross(zu(v))} fehlt noch ein Band. Es muss ${term} bringen.`, [v]);
}

// --- Alles zusammen ---------------------------------------------------------------------------------

/** Beim Bauen. `schon`: Schlüssel der Wege (benutzt), die das Kind in dieser Halle schon gefunden hat */
export function tipp(level, netz, stufe, schon = []) {
  if (stufe < 2) return { art: "rat", text: level.tipp, zeig: [] };
  // Sind alle Wege gefunden, gilt wieder jeder
  const kennt = level.wege > schon.length ? schon : [];
  const fertig = level.ausgaenge.every((a) => { const l = termAn(level, netz, a.name); return l && gleicheLadung(l, ladung(...a.ziel)); });
  const noch = fertig && kennt.includes(benutzt(level, netz));
  if (fertig && !noch) return { art: "fertig", text: "Dein Netz passt. Drück auf Los.", zeig: [] };
  const stand = naechsterWeg(level, netz, kennt);
  if (stufe > 2) return stufe3(level, netz, stand, kennt, fertig);
  return noch ? { art: "schon", text: `Das passt, aber diese Maschinen hattest du schon. ${amAnfang(level, stand, kennt).split(/(?<=[.?]) /)[0]}`, zeig: [] } : stufe2(level, netz, stand, kennt);
}

/** Bei der Frage nach dem letzten Paket: Das Netz steht, jetzt wird gerechnet. Der Rat zum Bauen hilft da nicht mehr, es gibt zwei Stufen */
export function tippZurFrage(level, netz, stufe, ausgang) {
  const x = level.letztes;
  if (stufe < 2) {
    return { art: "frage", zeig: [], text: level.dach
      ? `Aus der Fabrik kommt ${zahlText(wertBei(amTor(level), x))}. Rechne damit den Weg durch deine Maschinen.`
      : `Dein Netz rechnet ${termText(level, netz, ausgang)}. Setz für x die ${x} ein.` };
  }
  const rein = {};
  for (const { von, nach } of verbindungen(netz)) (rein[nach] ??= []).push(von);
  const dabei = davor(rein, ausgang);
  const halte = fahrplan(level, netz, x).halte.filter((h) => h.art !== "kopierer" && dabei.has(h.teil));
  const [h] = halte;
  return { art: "frage", zeig: [h.teil], text: halte.length > 1 ? `Die erste Rechnung ist ${h.text}. Wie geht es weiter?` : `Rechne ${h.frage}.` };
}
