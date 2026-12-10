/// <reference types="node" />
// Prüfungen der Aufgabenformate Z (Zuordnen), K mit Folge (`ziele`), gezielte Rückmeldung (`falsch`) und N mit festen Noten
// (`gegeben`). Zwei Teile:
//   · `formatBefunde(aufgabe)`: Regeln, die jede echte Aufgabe dieser Formate erfüllen muss (läuft im Selbsttest je Übung, Stufe, Seed).
//   · `pruefeFormate()`: Beispielaufgaben je Format mit Musterantwort (richtig), falschen Antworten (Fehlercode, Hinweis) und
//     gezielten Antworten; läuft einmal je Selbsttest, auch wenn keine Übung das Format nutzt.
import { gleich, tonAusMidi, tonName, type Ton } from "@schule/noten/src/tonhoehe";
import { zuordnungsFehler } from "@schule/kern/src/zuordnen";
import type { Aufgabe, AufgabeAlle, AufgabeC, AufgabeK, AufgabeN, AufgabeZ, Anzeige } from "./musik/aufgaben";
import { schrittAlsAufgabe } from "./musik/kette";
import { falscheAntwort, gezielteAntworten, richtigeAntwort } from "./musik/antworten";
import { hinweisNenntFremdeKarte, pruefeAufgabe, pruefeFolge, pruefeKette } from "./musik/pruefen";
import { fehlerArt, fehlerArten } from "./musik/zusammenfassung";
import { musikInhaltOf } from "./musik/defs";
import { bauePaare } from "./musik/zuordnen-bau";
import { zufall } from "./musik/zufall";

export interface FormatBefund {
  regel: string;
  beispiel: string;
  /** nur Warnung (kein Fehler im Selbsttest), z. B. ein Hinweis, den pruefeZ zur Laufzeit ohnehin überspringt */
  warnung?: boolean;
}

const KEBAB = /^[a-z]+(?:-[a-z]+)*$/;
const schlecht = (t: string) => /—| – |"|undefined|NaN|\[object/.test(t);

/** Regeln für Aufgaben der Formate Z, K (Folge, falsch) und N (gegeben, falsch) */
export function formatBefunde(a: AufgabeAlle): FormatBefund[] {
  const out: FormatBefund[] = [];
  const f = (regel: string, beispiel = "") => out.push({ regel, beispiel });
  const w = (regel: string, beispiel = "") => out.push({ regel, beispiel, warnung: true });
  const falschEintrag = (code: string, hinweis: string) => {
    if (!KEBAB.test(code)) f("Fehlercode nicht in Kebab-Schreibweise ohne Zahlen", code);
    if (!hinweis.trim()) f("gezielter Hinweis leer", code);
    if (schlecht(hinweis)) f("gezielter Hinweis mit Gedankenstrich, geraden Anführungszeichen oder undefined", hinweis);
    if (hinweis.length > 220) f("gezielter Hinweis länger als zwei Sätze (über 220 Zeichen)", hinweis);
  };

  if (a.format === "Z") {
    const lIds = a.links.map((k) => k.id);
    const rIds = a.rechts.map((k) => k.id);
    for (const t of zuordnungsFehler(lIds, rIds, a.loesung)) f(`Zuordnen: ${t}`);
    if (a.links.length < 3 || a.links.length > 4) f("Zuordnen: nicht 3 bis 4 Paare", String(a.links.length));
    if (a.rechts.length < a.links.length || a.rechts.length > a.links.length + 2) f("Zuordnen: Zahl der rechten Karten unpassend", String(a.rechts.length));
    const texte = [...a.links, ...a.rechts].map((k) => k.text);
    if (new Set(texte).size !== texte.length) f("Zuordnen: zwei Karten mit gleichem Text", texte.join(" | "));
    if ([...a.links, ...a.rechts].some((k) => !k.text.trim())) f("Zuordnen: Karte ohne Text");
    // Lösung nicht an der Reihenfolge ablesbar
    if (a.links.length >= 3 && a.links.every((k, i) => a.rechts[i]?.id === a.loesung[k.id])) f("Zuordnen: rechte Karten stehen in der Reihenfolge der Lösung");
    else if (a.links.some((k, i) => a.rechts[i]?.id === a.loesung[k.id])) f("Zuordnen: ein Paar steht auf gleicher Höhe");
    const lJson = a.links.map((k) => JSON.stringify(k.anzeige));
    if (new Set(lJson).size !== lJson.length) f("Zuordnen: zwei linke Karten gleich");
    // Ein Hinweis nennt nur Karten seines Paares, sonst verrät er einen Partner (pruefeZ überspringt ihn dann, er käme nie an)
    const fremd = (h: string, links: string, rechts: string) => hinweisNenntFremdeKarte(a, h, links, rechts);
    for (const fe of a.falsch ?? []) {
      if (!lIds.includes(fe.links) || !rIds.includes(fe.rechts)) f("Zuordnen: falsch-Eintrag mit unbekannter Karte", `${fe.links}/${fe.rechts}`);
      else if (a.loesung[fe.links] === fe.rechts) f("Zuordnen: falsch-Eintrag beschreibt das richtige Paar", fe.links);
      else if (fremd(fe.hinweis, fe.links, fe.rechts)) w("Zuordnen: falsch-Hinweis nennt eine Karte außerhalb seines Paares (wird übersprungen)", fe.hinweis);
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
    for (const [id, h] of Object.entries(a.hinweiseRechts ?? {})) {
      if (!rIds.includes(id)) f("Zuordnen: Hinweis für unbekannte rechte Karte", id);
      if (schlecht(h) || !h.trim()) f("Zuordnen: Hinweis leer oder mit Gedankenstrich", h);
      if (fremd(h, "", id)) w("Zuordnen: hinweiseRechts nennt eine andere Karte als die gewählte (wird übersprungen)", `${id}: ${h}`);
    }
    for (const [id, h] of Object.entries(a.hinweise ?? {})) {
      if (!lIds.includes(id)) f("Zuordnen: Hinweis für unbekannte Karte", id);
      if (schlecht(h) || !h.trim()) f("Zuordnen: Hinweis leer oder mit Gedankenstrich", h);
      // Der Hinweis darf die Lösung nicht nennen: der Text der richtigen rechten Karte steht nicht darin
      const richtig = a.rechts.find((r) => r.id === a.loesung[id])?.text;
      if (richtig && richtig.length >= 3 && h.includes(richtig)) f("Zuordnen: Hinweis nennt die Lösung", `${id}: ${h}`);
      else if (fremd(h, id, "")) w("Zuordnen: Hinweis der linken Karte nennt eine andere Karte (wird übersprungen)", `${id}: ${h}`);
    }
    for (const k of a.links) if (!a.hinweise?.[k.id]) f("Zuordnen: linke Karte ohne eigenen Hinweis (allgemeiner Satz greift)", k.id);
  }

  if (a.format === "K") {
    if (a.ziele) {
      if (a.ziele.length < 2) f("Folge: weniger als zwei Ziele");
      if (a.ziel !== a.ziele[0]) f("Folge: ziel ist nicht die erste Taste", `${a.ziel} / ${a.ziele[0]}`);
      if (a.ziele.some((m) => m < a.von || m > a.bis)) f("Folge: Ziel außerhalb der Klaviatur");
      if (new Set(a.ziele).size !== a.ziele.length) f("Folge: Taste kommt zweimal vor (Markierung unklar)", a.ziele.join(","));
      if (a.zielToene && a.zielToene.length !== a.ziele.length) f("Folge: zielToene hat nicht so viele Einträge wie ziele");
      if (a.vorgabe?.some((m) => a.ziele!.includes(m))) f("Folge: vorgegebene Taste ist auch Ziel");
    } else if (a.zielToene) f("zielToene ohne ziele");
    for (const fe of a.falsch ?? []) {
      if (fe.taste < a.von || fe.taste > a.bis) f("falsch-Eintrag: Taste außerhalb der Klaviatur", String(fe.taste));
      if ((a.ziele ?? [a.ziel]).includes(fe.taste) && (fe.schritt === undefined || a.ziele?.[fe.schritt] === fe.taste)) f("falsch-Eintrag: Taste ist richtig", String(fe.taste));
      if (fe.schritt !== undefined && (!a.ziele || fe.schritt < 0 || fe.schritt >= a.ziele.length)) f("falsch-Eintrag: schritt außerhalb der Folge", String(fe.schritt));
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
  }

  if (a.format === "N") {
    if (a.gegeben?.some((t) => gleich(t, a.ziel))) f("N: gegebene Note ist die gesuchte", tonName(a.ziel));
    if (a.gegeben && a.gegeben.length < 1) f("N: gegeben ist leer");
    for (const fe of a.falsch ?? []) {
      if (a.nurName ? fe.ton.stamm === a.ziel.stamm && fe.ton.vz === a.ziel.vz : fe.ton.stamm === a.ziel.stamm && fe.ton.vz === a.ziel.vz && fe.ton.oktave === a.ziel.oktave) f("falsch-Eintrag: Note ist richtig", tonName(fe.ton));
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
  }

  if (a.format === "H") {
    const luecken = a.toene.length - 1;
    if (a.toene.length < 2) f("H: weniger als zwei Noten");
    if (a.halbtoene.length === 0) f("H: keine Lücke mit Halbtonschritt (Lösung leer)");
    if (a.halbtoene.some((k) => k < 0 || k >= luecken)) f("H: Lücke außerhalb der Reihe", a.halbtoene.join(","));
    if (new Set(a.halbtoene).size !== a.halbtoene.length || a.halbtoene.some((k, i) => i > 0 && k <= a.halbtoene[i - 1])) f("H: halbtoene nicht aufsteigend und verschieden", a.halbtoene.join(","));
    if (a.halbtoene.length >= luecken) f("H: jede Lücke ist ein Halbtonschritt (nichts zu entscheiden)");
  }

  if (a.format === "V") {
    if (a.ziel.length !== a.toene.length) f("V: ziel hat nicht so viele Einträge wie toene", `${a.ziel.length} / ${a.toene.length}`);
    if (a.toene.some((t) => t.vz !== 0)) f("V: Stammtöne tragen schon ein Vorzeichen");
    if (a.ziel.every((x) => x === 0)) f("V: kein Vorzeichen gesucht (nichts zu setzen)");
  }

  if (a.format === "C") {
    if (a.schritte.length < 2) f("Kette: weniger als zwei Schritte");
    a.schritte.forEach((_, i) => {
      for (const b of formatBefunde(schrittAlsAufgabe(a, i))) out.push({ ...b, regel: `Schritt ${i + 1}: ${b.regel}` });
    });
  }

  // gezielte Antworten kommen mit ihrem Fehlercode an
  if (a.format !== "S") {
    for (const g of gezielteAntworten(a)) {
      const p = pruefeAufgabe(a, g.antwort);
      const codes = p.fehlercodes ?? [p.fehlercode];
      if (p.richtig || !codes.includes(g.fehlercode)) f("gezielte Rückmeldung kommt nicht an", `erwartet ${g.fehlercode}, bekommen ${p.richtig ? "richtig" : p.fehlercode}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Beispielaufgaben

const basis = { station: "Test", kompetenz: "test-format", titel: "Test", auftrag: "Test.", tipps: ["a", "b", "c"] as const, erklaerung: "Erklärung." };
const text = (t: string): Anzeige => ({ art: "text", text: t });
const vz = (art: "kreuz" | "b", anzahl: number): Anzeige => ({ art: "vorzeichnung", schluessel: "violin", vorzeichnung: { art, anzahl } });

function beispielZ(seed: number): AufgabeZ {
  const rng = zufall(seed);
  const tonarten = [
    { name: "G-Dur", v: vz("kreuz", 1), text: "ein Kreuz" },
    { name: "D-Dur", v: vz("kreuz", 2), text: "zwei Kreuze" },
    { name: "F-Dur", v: vz("b", 1), text: "ein b" },
    { name: "B-Dur", v: vz("b", 2), text: "zwei b" },
  ];
  const paare = rng.auswahl(tonarten, 4).map((t) => ({ links: { anzeige: text(t.name), text: t.name }, rechts: { anzeige: t.v, text: t.text } }));
  const karten = bauePaare(rng, paare);
  const idVon = (name: string) => karten.links.find((k) => k.text === name)!.id;
  const rechtsVon = (t: string) => karten.rechts.find((k) => k.text === t)!.id;
  return {
    ...basis,
    id: "beispiel-z",
    seed,
    format: "Z",
    ...karten,
    koepfe: ["Tonart", "Vorzeichen"],
    falsch: [{ links: idVon("G-Dur"), rechts: rechtsVon("ein b"), fehlercode: "kreuz-b-verwechselt", hinweis: "Kreuz und b sind verwechselt. Prüfe, ob die Tonart Kreuze oder b hat." }],
    hinweise: Object.fromEntries(karten.links.map((k) => [k.id, "Zähle die Vorzeichen noch einmal und prüfe, ob es Kreuze oder b sind."])),
  };
}

function beispielFolge(seed: number): AufgabeK {
  const start = seed % 2 === 0 ? 60 : 62;
  const ziele = [0, 2, 4, 5, 7, 9, 11, 12].map((d) => start + d).slice(0, 5);
  return {
    ...basis,
    id: "beispiel-folge",
    seed,
    format: "K",
    reiz: text("Tippe die Töne der Reihe nach."),
    von: 60,
    bis: 77,
    ziel: ziele[0],
    ziele,
    zielToene: ziele.map(() => undefined),
    falsch: [{ taste: start + 1, schritt: 0, fehlercode: "halbton-uebersehen", hinweis: "Die Folge beginnt auf einer weißen Taste." }],
  };
}

function beispielTaste(): AufgabeK {
  return {
    ...basis,
    id: "beispiel-taste",
    seed: 1,
    format: "K",
    reiz: text("e′"),
    von: 60,
    bis: 72,
    ziel: 64,
    falsch: [{ taste: 63, fehlercode: "vorzeichen-fehlt", hinweis: "Das ist eine schwarze Taste. e′ ist weiß." }],
  };
}

function beispielNote(): AufgabeN {
  const c: Ton = { stamm: "c", oktave: 4, vz: 0 };
  const g: Ton = { stamm: "g", oktave: 4, vz: 0 };
  return {
    ...basis,
    id: "beispiel-note",
    seed: 1,
    format: "N",
    schluessel: "violin",
    ziel: { stamm: "e", oktave: 4, vz: 0 },
    vorzeichen: true,
    gegeben: [c, g],
    falsch: [{ ton: { stamm: "f", oktave: 4, vz: 0 }, fehlercode: "ton-verwechselt", hinweis: "Die Terz liegt zwei Stufen über dem Grundton, nicht drei." }],
  };
}

/** Kette mit allen fünf Antwortarten: S, N, K, H und V */
function beispielKette(seed: number): AufgabeC {
  const kopf = { tipps: ["a", "b", "c"] as const, erklaerung: "Erklärung." };
  const tn = (stamm: Ton["stamm"], oktave: number): Ton => ({ stamm, oktave, vz: 0 });
  const toene = [tn("d", 4), tn("e", 4), tn("f", 4), tn("g", 4), tn("a", 4), tn("h", 4), tn("c", 5), tn("d", 5)];
  return {
    ...basis,
    id: "beispiel-kette",
    seed,
    format: "C",
    reiz: text("D-Dur"),
    schritte: [
      {
        ...kopf,
        format: "S",
        titel: "Wähle",
        auftrag: "Wie viele Töne?",
        optionen: [
          { id: "o0", text: "7", hinweis: "Zähle noch einmal, der Oktavton zählt mit.", fehlercode: "reihe-zu-kurz" },
          { id: "o1", text: "8" },
        ],
        richtig: "o1",
      },
      { ...kopf, format: "N", titel: "Setze", auftrag: "Setze e′.", schluessel: "violin", ziel: tn("e", 4), falsch: [{ ton: tn("f", 4), fehlercode: "ton-verwechselt", hinweis: "Das ist f′, gesucht ist der Ton davor." }] },
      { ...kopf, format: "K", titel: "Tippe", auftrag: "Tippe e′.", reiz: text("e′"), von: 60, bis: 72, ziel: 64, falsch: [{ taste: 63, fehlercode: "vorzeichen-fehlt", hinweis: "Das ist eine schwarze Taste. e′ ist weiß." }] },
      { ...kopf, format: "H", titel: "Markiere", auftrag: "Markiere die Halbtonschritte.", schluessel: "violin", toene, halbtoene: [2, 6] },
      { ...kopf, format: "V", titel: "Setze Zeichen", auftrag: "Setze die Vorzeichen.", schluessel: "violin", toene, ziel: [0, 0, 1, 0, 0, 0, 1, 0] },
    ],
  };
}

/** Beispiele je Format durchprüfen; gibt die Fehler als Texte zurück (leer = in Ordnung) */
export function pruefeFormate(): string[] {
  const fehler: string[] = [];
  const t = (bedingung: boolean, text: string) => {
    if (!bedingung) fehler.push(`Formate: ${text}`);
  };
  const beispiele: Aufgabe[] = [...[1, 2, 3, 4, 5, 6].map(beispielZ), ...[1, 2, 3, 4].map(beispielFolge), beispielTaste(), beispielNote(), ...[1, 2, 3].map(beispielKette)];

  for (const a of beispiele) {
    const ort = `${a.id} (Seed ${a.seed})`;
    for (const b of formatBefunde(a)) fehler.push(`Formate: ${ort}: ${b.regel}${b.beispiel ? ` (${b.beispiel})` : ""}`);
    t(pruefeAufgabe(a, richtigeAntwort(a)).richtig, `${ort}: Musterantwort nicht richtig`);
    for (let v = 0; v < 6; v++) {
      const p = pruefeAufgabe(a, falscheAntwort(a, v));
      t(!p.richtig, `${ort}: falsche Antwort Variante ${v} als richtig erkannt`);
      t(!!p.fehlercode && !!p.hinweis, `${ort}: falsche Antwort Variante ${v} ohne Fehlercode oder Hinweis`);
      const art = fehlerArt(a, p);
      t(!!art && art.tag !== "Antwort falsch", `${ort}: Fehlercode ${p.fehlercode} ohne Stichwort`);
      if (p.hinweis && schlecht(p.hinweis)) fehler.push(`Formate: ${ort}: Hinweis mit Gedankenstrich oder geraden Anführungszeichen: ${p.hinweis}`);
    }
    for (const g of gezielteAntworten(a)) {
      const p = pruefeAufgabe(a, g.antwort);
      t(!p.richtig && (p.fehlercodes ?? [p.fehlercode]).includes(g.fehlercode), `${ort}: gezielte Antwort ${g.fehlercode} kommt nicht an (${p.fehlercode})`);
    }
  }

  // Z: Einzelheiten
  const z = beispielZ(3);
  const ids = z.links.map((k) => k.id);
  t(pruefeAufgabe(z, {}).fehlercode === "leer", "Z ohne Paare ist „leer“");
  t(pruefeAufgabe(z, { paare: { [ids[0]]: z.loesung[ids[0]] } }).fehlercode === "unvollstaendig", "Z mit einem Paar ist „unvollstaendig“");
  const getauscht = pruefeAufgabe(z, falscheAntwort(z, 0));
  t((getauscht.paare ?? []).filter((x) => !x.richtig).length === 2, "Z: Tausch zweier Paare ergibt zwei falsche Paare");
  t((getauscht.fehlercodes ?? []).length === 2, "Z: ein Fehlercode je falschem Paar");
  t(fehlerArten(z, getauscht).length >= 1, "Z: fehlerArten liefert Arten");
  // Hinweis der gewählten rechten Karte geht vor dem der linken; ein Hinweis, der eine fremde Karte nennt, wird übersprungen
  const l0 = z.links[0];
  const falschR = z.rechts.find((r) => r.id !== z.loesung[l0.id])!;
  const fremdeKarte = z.rechts.find((r) => r.id !== falschR.id)!;
  const paareFalsch = { ...z.loesung, [l0.id]: falschR.id };
  const tauschPartner = z.links.find((k) => z.loesung[k.id] === falschR.id);
  if (tauschPartner) paareFalsch[tauschPartner.id] = z.loesung[l0.id];
  const hinweisVon = (aufgabe: AufgabeZ) => pruefeAufgabe(aufgabe, { paare: paareFalsch }).paare?.find((x) => x.links === l0.id)?.hinweis;
  const mitRechts: AufgabeZ = { ...z, falsch: [], hinweiseRechts: { [falschR.id]: "Bei dieser Karte: Zähle die Vorzeichen noch einmal." } };
  t(hinweisVon(mitRechts) === "Bei dieser Karte: Zähle die Vorzeichen noch einmal.", "Z: hinweiseRechts der gewählten Karte kommt vor hinweise");
  const verraet: AufgabeZ = { ...mitRechts, falsch: [{ links: l0.id, rechts: falschR.id, fehlercode: "verraet-partner", hinweis: `Das gehört zu „${fremdeKarte.text}“.` }] };
  const pv = pruefeAufgabe(verraet, { paare: paareFalsch }).paare?.find((x) => x.links === l0.id);
  t(pv?.hinweis === "Bei dieser Karte: Zähle die Vorzeichen noch einmal." && pv?.fehlercode === "verraet-partner", "Z: Hinweis mit fremder Karte wird übersprungen, Fehlercode bleibt");
  t(formatBefunde(verraet).some((b) => b.warnung), "Z: Hinweis mit fremder Karte gibt eine Warnung");
  const gemischt = { ...z, links: [...z.links].reverse(), rechts: [...z.rechts].reverse() };
  t(JSON.stringify(musikInhaltOf(z)) === JSON.stringify(musikInhaltOf(gemischt)), "Z: Inhalt (contentKey) hängt nicht von der Reihenfolge der Karten ab");

  // K Folge: erster Fehler, Stelle, Richtung, Reihenfolge
  const f = beispielFolge(2);
  const zl = f.ziele!;
  const stelle = (tasten: number[]) => pruefeFolge(f, tasten);
  t(stelle([zl[0]]).fehlercode === "unvollstaendig", "Folge: zu wenige Tasten sind „unvollstaendig“");
  t(stelle([]).fehlercode === "leer", "Folge: keine Taste ist „leer“");
  t(stelle([...zl, zl[0]]).fehlercode === "zu-viele-tasten", "Folge: zu viele Tasten");
  const p1 = stelle([zl[0], zl[1], zl[2] + 1, zl[3], zl[4]]);
  t(p1.stelle === 2 && !p1.richtig, "Folge: Stelle des ersten Fehlers wird gemeldet");
  t(stelle([zl[0], zl[2], zl[1], zl[3], zl[4]]).fehlercode === "folge-reihenfolge", "Folge: vertauschte Töne geben „folge-reihenfolge“");
  t(stelle([zl[0], zl[0] - 2, zl[2], zl[3], zl[4]]).fehlercode === "folge-richtung", "Folge: falsche Richtung gibt „folge-richtung“");
  t((stelle([f.falsch![0].taste, zl[1], zl[2], zl[3], zl[4]]).fehlercode) === "halbton-uebersehen", "Folge: gezielte Taste an der Stelle gibt ihren Code");
  t(tonName(tonAusMidi(zl[0])).length > 0, "Folge: Tonnamen");

  // K: gezielte Taste, N: gezielte Note und feste Note
  t(pruefeAufgabe(beispielTaste(), { taste: 63 }).fehlercode === "vorzeichen-fehlt", "K: gezielte Taste kommt an");
  const n = beispielNote();
  t(pruefeAufgabe(n, { ton: { stamm: "f", oktave: 4, vz: 0 } }).fehlercode === "ton-verwechselt", "N: gezielte Note kommt an");
  t(pruefeAufgabe(n, { ton: { stamm: "c", oktave: 4, vz: 0 } }).fehlercode === "schon-gegeben", "N: feste Note noch einmal gesetzt gibt „schon-gegeben“");
  t(pruefeAufgabe(n, { ton: { stamm: "e", oktave: 4, vz: 0 } }).richtig, "N: die richtige Note ist richtig");

  // Kette: Prüfung je Schritt, Fehlercode mit Schritt, H und V
  const k = beispielKette(1);
  const gut = richtigeAntwort(k);
  const mit = (i: number, e: object) => ({ schritte: (gut.schritte ?? []).map((x, j) => (j === i ? { ...x, ...e } : x)) });
  t(pruefeKette(k, gut.schritte).richtig, "Kette: Musterantwort richtig");
  t(pruefeKette(k, undefined).schritt === 0, "Kette: ohne Eingaben hängt sie am ersten Schritt");
  t(pruefeAufgabe(k, mit(0, { wahl: "o0" })).schritt === 0, "Kette: falscher erster Schritt wird gemeldet");
  const spaet = pruefeAufgabe(k, mit(4, { zeichen: [0, 0, 0, 0, 0, 0, 1, 0] }));
  t(spaet.schritt === 4 && spaet.fehlercode === "vorzeichen-fehlt", `Kette: fehlendes Zeichen im letzten Schritt (${spaet.fehlercode})`);
  const artSpaet = fehlerArt(k, spaet);
  t(artSpaet?.code === "musik.test-format.s5-vorzeichen-fehlt" && !!artSpaet.tag.startsWith("Schritt 5: "), `Kette: Fehlercode und Stichwort nennen den Schritt (${artSpaet?.code})`);
  t(!pruefeAufgabe(k, mit(3, { luecken: [2] })).richtig && pruefeAufgabe(k, mit(3, { luecken: [2] })).fehlercode === "unvollstaendig", "H: eine von zwei Stellen ist „unvollstaendig“");
  t(pruefeAufgabe(k, mit(3, { luecken: [2, 6, 0] })).fehlercode === "zu-viele-markiert", "H: eine Stelle zu viel");
  t(pruefeAufgabe(k, mit(3, { luecken: [2, 4] })).fehlercode === "halbton-stelle-falsch", "H: falsche Stelle");
  t(pruefeAufgabe(k, mit(3, { luecken: [2, 5] })).fehlercode === "stammton-halbtoene", "H: Halbton der Stammtöne (h und c) statt des Bauplans");
  t(pruefeAufgabe(k, mit(3, { luecken: [] })).fehlercode === "leer", "H: ohne Markierung ist „leer“");
  t(pruefeAufgabe(k, mit(4, { zeichen: undefined })).fehlercode === "leer", "V: ohne Eingabe ist „leer“");
  t(pruefeAufgabe(k, mit(4, { zeichen: [0, 0, 1, 0, 0, 0, 1, 1] })).fehlercode === "vorzeichen-zuviel", "V: Zeichen zu viel");
  t(pruefeAufgabe(k, mit(4, { zeichen: [0, 0, -1, 0, 0, 0, 1, 0] })).fehlercode === "vorzeichen-falsch", "V: falsches Zeichen");
  const gemischtK = { ...k, schritte: k.schritte.map((s) => (s.format === "S" ? { ...s, optionen: [...s.optionen].reverse() } : s)) } as AufgabeC;
  t(JSON.stringify(musikInhaltOf(k)) === JSON.stringify(musikInhaltOf(gemischtK)), "Kette: Inhalt (contentKey) hängt nicht von der Reihenfolge der Optionen ab");
  return fehler;
}
