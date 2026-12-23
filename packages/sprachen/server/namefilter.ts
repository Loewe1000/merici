// Namensfilter für Text, den Kinder (oder anonyme Personen) geschrieben haben und den Autor:innen bzw. MCP-Clients sehen:
// Wörter, die einem Vor-/Nachnamen oder Accountnamen einer Person der Schule (Schüler:innen und Lehrkräfte) gleichen, werden zu
// „[Name]“; E-Mail-Adressen und lange Zahlenfolgen (Telefonnummern) ebenfalls.
//
// Gegen Umgehungen wird vor dem Vergleich vereinheitlicht (der ausgegebene Text bleibt dabei unverändert, nur die Treffer
// werden ersetzt):
//  - Zeichen ohne Breite und Formatzeichen (Null-Breite-Leerzeichen, weiches Trennzeichen, Richtungszeichen) fallen für den Vergleich
//    weg (im ausgegebenen Text bleiben sie stehen, damit Emoji-Sequenzen mit ZWJ heil bleiben)
//  - NFKC (Voll-/Hochbreite, Ligaturen), Akzente weg, kyrillische/griechische Look-alikes → lateinisch (Мarlene)
//  - Leetspeak: 0→o, 1→i/l, 3→e, 4→a, 5→s, 7→t (Marl3ne)
//  - aufgesplittert: „M a r l e n e“, „M.a.r.l.e.n.e“, „Mar-lene“, „JO NAS“, „L😀i😀n😀a“ (Teile über kurze Trennungen ohne
//    Buchstaben werden zusammengesetzt; ersetzt wird nur, wenn das Ganze genau ein Name der Schule ist)
//  - Genitiv („Linas“) und Verkleinerungsformen („Marlenchen“, „Linchen“, „Timmi“, „Lisilein“)

import { all, type Db } from "./db.ts";
import { normalizeName, personNameTokens } from "@schule/kern/src/content/names.ts";

/** häufige Look-alikes (Kyrillisch, Griechisch) → lateinischer Kleinbuchstabe */
const HOMOGLYPHS: Record<string, string> = {
  "а": "a", "в": "b", "е": "e", "ё": "e", "з": "3", "и": "u", "й": "u", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t", "у": "y", "х": "x",
  "ь": "b", "і": "i", "ї": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "ԛ": "q", "ԝ": "w", "һ": "h", "ӏ": "l", "ү": "y", "ѡ": "w",
  "α": "a", "β": "b", "γ": "y", "ε": "e", "ι": "i", "κ": "k", "ν": "v", "ο": "o", "ρ": "p", "τ": "t", "υ": "u", "χ": "x", "μ": "u", "η": "n",
  // Kleinkapitälchen (Latin Extended-D/IPA: ʟɪɴᴀ)
  "ᴀ": "a", "ʙ": "b", "ᴄ": "c", "ᴅ": "d", "ᴇ": "e", "ꜰ": "f", "ɢ": "g", "ʜ": "h", "ɪ": "i", "ᴊ": "j", "ᴋ": "k", "ʟ": "l", "ᴍ": "m", "ɴ": "n", "ᴏ": "o", "ᴘ": "p",
  "ʀ": "r", "ꜱ": "s", "ᴛ": "t", "ᴜ": "u", "ᴠ": "v", "ᴡ": "w", "ʏ": "y", "ᴢ": "z",
  // Armenisch (sehen lateinischen Kleinbuchstaben ähnlich)
  "օ": "o", "ս": "u", "ց": "g", "ո": "n", "հ": "h", "ԍ": "g", "ɡ": "g",
};
// Cherokee (Großbuchstaben U+13A0…, Kleinbuchstaben U+AB70… – toLowerCase wandelt dorthin) und Kanadische Silbenschrift sehen lateinischen Buchstaben ähnlich
const CHEROKEE_LOOKALIKES: Record<string, string> = { "Ꭰ": "d", "Ꭱ": "r", "Ꭺ": "a", "Ᏼ": "b", "Ꮯ": "c", "Ꭼ": "e", "Ꮐ": "g", "Ꮋ": "h", "Ꭻ": "j", "Ꮶ": "k", "Ꮮ": "l", "Ꮇ": "m", "Ꮲ": "p", "Ꮪ": "s", "Ꭲ": "t", "Ꮩ": "v", "Ꮃ": "w", "Ꮓ": "z", "Ꮖ": "i", "Ꭵ": "i", "Ꮢ": "r", "Ꮤ": "w", "Ꮒ": "h" };
for (const [upper, latin] of Object.entries(CHEROKEE_LOOKALIKES)) HOMOGLYPHS[upper] = HOMOGLYPHS[upper.toLowerCase()] = latin;
Object.assign(HOMOGLYPHS, { "ᗩ": "a", "ᗷ": "b", "ᑕ": "c", "ᗞ": "d", "ᗪ": "d", "ᗴ": "e", "ᖴ": "f", "ᘜ": "g", "ᕼ": "h", "ᒍ": "j", "ᒪ": "l", "ᗰ": "m", "ᑎ": "n", "ᑭ": "p", "ᖇ": "r", "ᔕ": "s", "ᑌ": "u", "ᐯ": "v", "ᗯ": "w", "ᘔ": "z" });
/** Buchstaben, die NFD nicht zerlegt (Ł, Ø, Đ …) */
const FOLD: Record<string, string> = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ı": "i", "þ": "th", "ħ": "h", "ŧ": "t" };
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" };

interface Piece { ch: string; kind: "L" | "D" | "S"; start: number; end: number }

/** Text in vereinheitlichte Zeichen zerlegen; jedes Zeichen weiß, wo es im Original steht */
function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  let index = 0;
  for (const original of text) {
    const start = index;
    index += original.length;
    // Formatzeichen (ZWJ, Null-Breite-Leerzeichen …) zählen beim Vergleich nicht, bleiben im Text aber unverändert stehen
    if (/^\p{Cf}$/u.test(original)) continue;
    for (const part of original.normalize("NFKC").toLowerCase()) {
      const base = [...part.normalize("NFD").replace(/\p{M}/gu, "")].map((c) => FOLD[c] ?? c).join("");
      for (const c of base) {
        const mapped = HOMOGLYPHS[c] ?? c;
        if (LEET[mapped] !== undefined) out.push({ ch: mapped, kind: "D", start, end: index });
        else if (/\p{L}/u.test(mapped)) out.push({ ch: mapped, kind: "L", start, end: index });
        else out.push({ ch: mapped, kind: "S", start, end: index });
      }
    }
  }
  return out;
}

interface Word { letters: string; /** wie letters, aber „1“ als l */ lettersL: string; plain: string; start: number; end: number; hasLetter: boolean }

/** Wörter: zusammenhängende Buchstaben (und Leet-Ziffern); `letters` mit Ziffern→Buchstaben, `plain` nur die echten Buchstaben */
function words(list: Piece[]): Word[] {
  const out: Word[] = [];
  let i = 0;
  while (i < list.length) {
    if (list[i].kind === "S") { i++; continue; }
    let j = i;
    let letters = "";
    let lettersL = "";
    let plain = "";
    while (j < list.length && list[j].kind !== "S") {
      const leet = list[j].kind === "D";
      letters += leet ? LEET[list[j].ch] : list[j].ch;
      lettersL += leet ? (list[j].ch === "1" ? "l" : LEET[list[j].ch]) : list[j].ch;
      if (list[j].kind === "L") plain += list[j].ch;
      j++;
    }
    out.push({ letters, lettersL, plain, start: list[i].start, end: list[j - 1].end, hasLetter: plain.length > 0 });
    i = j;
  }
  return out;
}

/** gewöhnliche Wörter, die auch Nachnamen sind: klein geschrieben sind sie Text („die Zahl ist klein“), kein Name */
const COMMON_WORDS = new Set(["klein", "gross", "groß", "lang", "kurz", "jung", "alt", "neu", "weiss", "weiß", "schwarz", "braun", "fuchs", "wolf", "vogel", "fisch", "bauer", "koch", "berg", "stein", "wald", "winter", "sommer", "hahn", "kaiser", "koenig", "könig", "frank", "frei", "fromm", "gut", "hart", "kluge", "klug", "krause", "lustig", "mann", "sauer", "scharf", "schnell", "stark", "voll", "weber", "zimmer"]);
/** klein geschriebene gewöhnliche Wörter, die nie ersetzt werden (die frühere große Wortliste aus den Mathe-Inhalten entfällt; neue Inhalte können sie hier ergänzen) */
const COMMON_LOWERCASE_WORDS: ReadonlySet<string> = COMMON_WORDS;

/** Anreden und Titel: nie ein Namensbestandteil (Konten heißen z. B. „Frau Demo“) */
const SALUTATIONS = new Set(["frau", "herr", "herrn", "fraeulein", "frl", "dr", "prof"]);

/** Ziffernwert eines Zeichens aus Unicode „Nd“ (NFKC für Vollbreite/mathematische Ziffern, sonst die Zeichenblöcke der gängigen Schriften); null = keine Ziffer */
const DIGIT_BLOCKS = [0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0xf20, 0x1040, 0x17e0, 0x1810];
function digitValue(ch: string): number | null {
  const folded = ch.normalize("NFKC");
  if (/^[0-9]$/.test(folded)) return Number(folded);
  const cp = ch.codePointAt(0)!;
  for (const start of DIGIT_BLOCKS) if (cp >= start && cp < start + 10) return cp - start;
  return null;
}

export function makeNameFilter(db: Db): (text: string) => string {
  const tokens = new Set<string>();
  /** die Namen selbst, wie sie geschrieben werden (klein, ohne Akzente) – nur sie sind von der Liste gewöhnlicher Wörter ausgenommen */
  const rawTokens = new Set<string>();
  /** Nachnamen (auch zweibuchstabige wie „Li“ und gewöhnliche Wörter wie „fuchs“): werden direkt hinter einem erkannten Vornamen auch klein geschrieben mit ersetzt */
  const surnames = new Set<string>();
  const fold = (token: string) => [...token.toLowerCase().replace(/ß/g, "s").normalize("NFD").replace(/\p{M}/gu, "")].map((c) => FOLD[c] ?? c).join("");
  for (const row of all<{ name: string; account: string | null }>(db, "SELECT name, account FROM users")) {
    // „Vorname Nachname“ → alles nach dem ersten Teil; „Nachname, Vorname“ → der Teil vor dem Komma
    const comma = row.name.indexOf(",");
    const nameTokens = comma >= 0 ? personNameTokens(row.name.slice(0, comma)) : personNameTokens(row.name).slice(1);
    for (const token of [...nameTokens, ...personNameTokens(row.account ?? "").slice(1)]) for (const form of [fold(token), token.toLowerCase().replace(/ß/g, "ss"), normalizeName(token), normalizeName(fold(token))]) if (form.length >= 2) surnames.add(form);
    // Doppelnamen auch zusammengeschrieben („Anna-Lena“ → „AnnaLena“)
    const joined = row.name.split(/[\s,]+/).filter((word) => /[-‐‑]/.test(word)).map((word) => word.replace(/[-‐‑]/g, ""));
    for (const part of [row.name, row.account ?? "", ...joined]) for (const token of personNameTokens(part)) {
      // „Müller“ als „mueller“ (so schreibt normalizeName Umlaute) UND als „muller“ (Umlautpunkte weg – so liest der Filter
      // getippte Wörter und so tippen Kinder ohne Umlaut-Taste); ß ebenso als ss und s
      const plain = [...token.toLowerCase().replace(/ß/g, "s").normalize("NFD").replace(/\p{M}/gu, "")].map((c) => FOLD[c] ?? c).join("");
      for (const raw of [token.toLowerCase(), plain, token.toLowerCase().replace(/ß/g, "ss"), token.toLowerCase().replace(/ß/g, "s")]) rawTokens.add(raw);
      for (const norm of new Set([normalizeName(token), normalizeName(plain)])) if (norm.length >= 3 && !SALUTATIONS.has(norm)) tokens.add(norm);
    }
  }
  // Wortstämme von Verkleinerungsformen: der Name selbst (ab 4 Buchstaben) oder ohne den letzten Buchstaben, wenn der Stamm
  // dann noch mindestens 4 Buchstaben hat (Marlene → Marlenchen, Marlen → Marlchen); kürzere Stämme träfen Fremdwörter (Mari → Märchen)
  const stems = new Set<string>();
  for (const token of tokens) {
    if (token.length >= 4) stems.add(token);
    if (token.length >= 5) stems.add(token.slice(0, -1));
  }
  const SUFFIXES = ["chens", "chen", "leins", "lein", "is", "i"];

  /** Ist das (vereinheitlichte, kleingeschriebene) Wort ein Name der Schule? */
  const isName = (word: string, compound = true, orig?: string): boolean => {
    const norm = normalizeName(word);
    if (norm.length < 3) return false;
    if (tokens.has(norm)) return true;
    // zusammengeschrieben: zwei Namensteile („MarleneSchneider“, „SchneiderMarlene“) oder Vorname + Initial („linak“)
    // (am getippten Wort zerlegen – normalizeName zieht Doppelbuchstaben zusammen: „Lina Am“ darf nicht zu „lina“ + „m“ werden)
    const raw = word.toLowerCase();
    for (let cut = 3; compound && cut <= raw.length - 1; cut++) {
      if (raw[cut - 1] === raw[cut]) continue; // Doppelbuchstabe an der Schnittstelle: nicht teilen
      const head = normalizeName(raw.slice(0, cut));
      const tailRaw = raw.slice(cut);
      if (tokens.has(head) && tokens.has(normalizeName(tailRaw))) return true;
      // Vorname + einzelner Buchstabe („LinaK“): nur mit Großbuchstaben an beiden Stellen; ganz klein („linak“) erst ab 5 Buchstaben
      // im Namen – sonst träfe es Wörter wie „kann“ (Can + n), „rennen“ (Rene + n)
      if (tailRaw.length === 1 && tokens.has(head)) {
        const o = orig && orig.length === raw.length ? orig : undefined;
        const capitals = !!o && /\p{Lu}/u.test(o[0]) && /\p{Lu}/u.test(o[cut]);
        if (capitals ? head.length >= 3 : head.length >= 5) return true;
      }
    }
    // Initial vor dem Nachnamen („MSchneider“, „Mschneider“) – wie „SchneiderM“; Nachname ab 4 Buchstaben, kein gewöhnliches Wort
    if (compound && raw.length >= 5) {
      const tail = normalizeName(raw.slice(1));
      if (tail.length >= 4 && tokens.has(tail) && !COMMON_WORDS.has(raw.slice(1))) return true;
    }
    if (word.endsWith("s") && tokens.has(normalizeName(word.slice(0, -1)))) return true;
    for (const suffix of SUFFIXES) {
      if (!word.endsWith(suffix)) continue;
      const stem = normalizeName(word.slice(0, -suffix.length));
      if (stem.length >= 4 && stems.has(stem)) return true;
    }
    return false;
  };

  /**
   * Trennung zwischen zwei Wörtern: kurz, ohne Buchstaben – höchstens drei Zeichen (Leerzeichen, Satzzeichen, Emoji), mehrere
   * Leerzeichen zählen wie eines; ein Zeilenumbruch nur als Silbentrennung („Mar-⏎lene“)
   */
  const isGap = (from: number, to: number, text: string): boolean => {
    const between = text.slice(from, to).replace(/\p{Cf}/gu, "").replace(/[ \t]+/g, " ");
    if (!between.length || /\p{L}/u.test(between)) return false;
    if (/[\r\n]/.test(between)) return /^[-‐‑­]\s*\r?\n\s*$/.test(between);
    return [...between].length <= 3;
  };

  const filterOne = (input: string): string => {
    const spans: [number, number, string][] = [];

    // E-Mail-Adressen und lange Zahlenfolgen: auf dem Text ohne Formatzeichen suchen, die Treffer auf den Originaltext zurückrechnen
    let stripped = "";
    const origin: number[] = [];
    for (let i = 0; i < input.length;) {
      const cp = input.codePointAt(i)!;
      const ch = String.fromCodePoint(cp);
      if (!/^\p{Cf}$/u.test(ch)) {
        // Vollbreite, mathematische und andere Ziffernschriften (٠١٢…) → 0–9 (eine Stelle je Zeichen, damit die Lage im Original stimmt)
        const digit = /^\p{Nd}$/u.test(ch) ? digitValue(ch) : null;
        if (digit !== null) { stripped += String(digit); origin.push(i + ch.length - 1); } else for (let k = 0; k < ch.length; k++) { stripped += ch[k]; origin.push(i + k); }
      }
      i += ch.length;
    }
    // große Zahlen in Rechenaufgaben sind keine Telefonnummern: Tausendergruppen mit Leerzeichen („1 000 000 000“) und lange
    // Ziffernfolgen direkt vor/hinter Einheit, Währung oder Rechenzeichen („1500000 Euro“, „25000000 : 5“); Nummern mit
    // führender 0 oder + bleiben Nummern
    const grouped: [number, number][] = [];
    for (const m of stripped.matchAll(/(?<![\d+])[1-9]\d{0,2}(?: \d{3}){1,}(?!\d)/g)) grouped.push([m.index!, m.index! + m[0].length]);
    // Einheit hinter der Zahl: nur bis 9 Ziffern (Handynummern haben 10–13); Rechenzeichen zählen nur, wenn sie wirklich rechnen
    // (Zahl oder „)“ davor, bzw. Zahl oder „(“ dahinter) – „Handy-4915112345678“, „Nummer=…“ sind keine Rechnungen
    const UNIT_AFTER = /^\s?(?:[€$%°]|(?:euro|eur|cent|ct|dollar|km|cm|mm|dm|m|kg|mg|g|t|l|ml|hl|s|min|h|stück|personen|einwohner|jahre|tonnen|meter)(?![\p{L}\d]))/iu;
    const OP_AFTER = /^\s?[+\-−·×÷*/:=<>^]\s?[\d(]/;
    const OP_BEFORE = /[\d)]\s?[+\-−·×÷*/:=<>^]\s?$/;
    const CURRENCY_BEFORE = /[€$]\s?$/;
    for (const [pattern, label] of [[/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[E-Mail]"], [/(?:\+\d{1,3}|0\d{2,5})[\s/-]?\d[\d\s/-]{4,}\d|\d{3,5}[ /-]\d{6,}|\d{7,}|(?<![\d.])\d{2,5}(?:\.\d{2,5}){2,}(?![\d])|(?<!\d)\d(?: \d){8,}(?!\d)/g, "[Nummer]"]] as [RegExp, string][]) {
      for (const m of stripped.matchAll(pattern)) {
        if (label === "[Nummer]") {
          const start = m.index!, end = start + m[0].length;
          if (grouped.some(([gs, ge]) => start >= gs && start < ge && (start > gs || end <= ge))) continue;
          // Punkt-getrennt („0151.2345.6789“): nur, wenn es keine Zahl mit Tausenderpunkten ist („100.000.000“) und mindestens 9 Ziffern hat
          if (/^\d+(?:\.\d+)+$/.test(m[0]) && (m[0].replace(/\./g, "").length < 9 || (!m[0].startsWith("0") && /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(m[0])))) continue;
          if (/^\d+$/.test(m[0]) && !m[0].startsWith("0")) {
            const after = stripped.slice(end);
            const before = stripped.slice(Math.max(0, start - 4), start);
            // Rechnungen: Rechenzeichen mit Zahl/Klammer auf der anderen Seite, Währung davor, Einheit dahinter (nur bis 9 Ziffern)
            if (OP_BEFORE.test(before) || OP_AFTER.test(after) || CURRENCY_BEFORE.test(before)) continue;
            if (m[0].length <= 9 && UNIT_AFTER.test(after)) continue;
          }
        }
        spans.push([origin[m.index!], origin[m.index! + m[0].length - 1] + 1, label]);
      }
    }

    const list = pieces(input);
    const all_ = words(list);

    // 1. einzelne Wörter: mit Leet-Ziffern gelesen und nur die Buchstaben („Mia5“)
    const joinedToName = (index: number): boolean => {
      for (const other of [index - 1, index + 1]) {
        const o = all_[other];
        if (!o || !o.hasLetter || COMMON_WORDS.has(o.plain)) continue;
        const [from, to] = other < index ? [o.end, all_[index].start] : [all_[index].end, o.start];
        if (to - from === 1 && /[_.\-‐‑]/.test(input.slice(from, to)) && (isName(o.letters, false) || isName(o.plain, false))) return true;
      }
      return false;
    };
    /** Ein Wort prüfen; `text`/`base`: der Text, aus dem das Wort stammt, und seine Lage im Eingabetext. Ergebnis: Treffer? */
    const scanWord = (w: Word, text: string, base: number, near: boolean): boolean => {
      // Nachnamen, die zugleich gewöhnliche Wörter sind („klein“, „lang“), klein geschrieben nicht ersetzen
      // – aber nur, wenn das Wort allein steht: „tim_gross“ / „tim.gross“ (direkt neben einem Namen über _ . -) ist ein Name
      if (COMMON_WORDS.has(w.plain) && !/\p{Lu}/u.test(text.slice(w.start, w.end)) && !near) return false;
      // Klein geschriebene gewöhnliche Wörter („kann“, „Monat“ klein, „rennen“) nie ersetzen, auch wenn ein Name ähnlich geschrieben wird
      // (Can/kann, Mona/monat) – außer das Wort ist genau (Buchstabe für Buchstabe) der Name einer Person
      const written = text.slice(w.start, w.end).replace(/\p{Cf}/gu, "");
      if (written === written.toLowerCase() && COMMON_LOWERCASE_WORDS.has(written) && !rawTokens.has(written)) return false;
      const candidates = new Set<string>();
      if (w.hasLetter && w.letters !== w.plain) { candidates.add(w.letters); candidates.add(w.lettersL); }
      if (w.plain) candidates.add(w.plain);
      if ([...candidates].some((candidate) => isName(candidate, true, written))) { spans.push([base + w.start, base + w.end, "[Name]"]); return true; }
      return false;
    };
    for (const [wi, w] of all_.entries()) {
      if (scanWord(w, input, 0, joinedToName(wi))) continue;
      // Name mit angeklebtem Wort: an Großbuchstaben-Grenzen („LinaIstDoof“, „xxLinaxx“) und an Formatzeichen („Lina⁠Kuchen“) zerlegen
      // und die Teile einzeln prüfen; ein Teil nach einer Großbuchstaben-Grenze darf zusätzlich mit einem kurzen Rest beginnen („Linaxx“)
      const whole = input.slice(w.start, w.end);
      const cuts: number[] = [];
      let previous = "";
      let offset = 0;
      for (const ch of whole) {
        if (/^\p{Cf}$/u.test(ch)) cuts.push(offset, offset + ch.length);
        else {
          if (/\p{Lu}/u.test(ch) && /\p{Ll}/u.test(previous)) cuts.push(offset, offset);
          previous = ch;
        }
        offset += ch.length;
      }
      if (!cuts.length) continue;
      const bounds: [number, number][] = [];
      let from = 0;
      for (let k = 0; k < cuts.length; k += 2) { if (cuts[k] > from) bounds.push([from, cuts[k]]); from = cuts[k + 1]; }
      if (from < whole.length) bounds.push([from, whole.length]);
      for (const [bi, [ps, pe]] of bounds.entries()) {
        const part = whole.slice(ps, pe);
        const partPieces = pieces(part);
        for (const pw of words(partPieces)) {
          if (!pw.hasLetter) continue;
          // Bezeichner wie „maxTotal“, „canCombine“, „xMax“: kurze Teile (unter 4 Buchstaben) nur, wenn das ganze Wort groß beginnt („BenIstBlöd“)
          if (pw.plain.length < 4 && !/^\p{Lu}/u.test(whole)) continue;
          if (scanWord(pw, part, w.start + ps, false)) continue;
          if (bi === 0 && ps === 0) continue;
          const wr = part.slice(pw.start, pw.end);
          if (!/^\p{Lu}/u.test(wr)) continue;
          // Name + kurzer Rest („Linaxx“): nur ab 4 Buchstaben im Namen, Rest höchstens 4 Buchstaben und kein gewöhnliches Wort
          const letterIdx = partPieces.map((pc, ix) => (pc.kind === "L" && ix >= 0 ? ix : -1)).filter((ix) => ix >= 0);
          for (let k = 4; k < letterIdx.length && letterIdx.length - k <= 4; k++) {
            const head = letterIdx.slice(0, k).map((ix) => partPieces[ix].ch).join("");
            const rest = letterIdx.slice(k).map((ix) => partPieces[ix].ch).join("");
            if (COMMON_LOWERCASE_WORDS.has(rest) || !isName(head, false)) continue;
            spans.push([w.start + ps, w.start + ps + partPieces[letterIdx[k - 1]].end, "[Name]"]);
            break;
          }
        }
      }
    }

    // 2. aufgesplittert: benachbarte Wörter zusammensetzen („M a r l e n e“, „Mar-lene“)
    const MAX_JOIN = 14;
    for (let i = 0; i < all_.length; i++) {
      if (!all_[i].hasLetter) continue;
      let joined = all_[i].letters;
      let joinedL = all_[i].lettersL;
      for (let j = i + 1; j < all_.length && j - i < MAX_JOIN && joined.length <= 24; j++) {
        // auch zwei längere Teile über ein Leerzeichen („JO NAS“): ersetzt wird nur, wenn das Ganze genau ein Name ist
        if (!isGap(all_[j - 1].end, all_[j].start, input)) break;
        if (!all_[j].hasLetter) break;
        joined += all_[j].letters;
        joinedL += all_[j].lettersL;
        // über Leerzeichen zusammengesetzte Teile nur als ganzer Name (nicht als Vorname + Wort/Initial – „Lina Am Ende“)
        if (joined.length >= 3 && (isName(joined, false) || isName(joinedL, false))) { spans.push([all_[i].start, all_[j].end, "[Name]"]); break; }
      }
    }

    // Nach einem erkannten Namen: ein folgendes Wort, das ein Nachname der Schule ist, auch klein geschrieben mitnehmen („anna fuchs“,
    // „Kim li“); sonst der Initial des Nachnamens: „Ben A.“, „Ben A.s Heft“; ein Großbuchstabe ohne Punkt nur am Satz-/Textende
    // („… war Jonas F“, „Jonas F, …“) – sonst könnte es eine Variable sein („Ole B und C“). Formatzeichen dazwischen zählen nicht.
    const extra: [number, number, string][] = [];
    for (const span of spans) {
      if (span[2] !== "[Name]") continue;
      let rest = "";
      const restOrigin: number[] = [];
      for (let i = span[1]; i < input.length && rest.length < 64;) {
        const ch = String.fromCodePoint(input.codePointAt(i)!);
        if (!/^\p{Cf}$/u.test(ch)) for (let k = 0; k < ch.length; k++) { rest += ch[k]; restOrigin.push(i + k); }
        i += ch.length;
      }
      const endOf = (length: number) => (length >= restOrigin.length ? (restOrigin.length ? restOrigin[restOrigin.length - 1] + 1 : span[1]) : restOrigin[length]);
      const next = /^[ \t\u00a0\u202f]{1,3}(\p{L}+)/u.exec(rest);
      if (next && (surnames.has(fold(next[1])) || surnames.has(normalizeName(fold(next[1]))))) {
        const wordStart = next[0].length - next[1].length;
        extra.push([restOrigin[wordStart], endOf(next[0].length), "[Name]"]);
        continue;
      }
      const initial = /^[ \t\u00a0\u202f]{1,3}\p{Lu}(?:\.s?(?!\p{L})|(?=[ \t]*(?:$|[!?)\n])))/u.exec(rest);
      if (initial) span[1] = endOf(initial[0].length);
    }

    spans.push(...extra);
    if (!spans.length) return input;
    spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let result = "";
    let at = 0;
    for (const [start, end, label] of spans) {
      if (start < at) { if (end > at) { at = Math.max(at, end); } continue; }
      result += input.slice(at, start) + label;
      at = end;
    }
    return result + input.slice(at);
  };
  // sehr lange Texte am Stück kürzen statt zu teilen (an einer Stückgrenze rutschte ein Name durch): die Suche nach
  // Teilwörtern wächst bei Satzzeichen-Ketten quadratisch, 20 000 Zeichen kosten höchstens rund eine halbe Sekunde
  const MAX = 20_000;
  return (input) => {
    if (input.length <= MAX) return filterOne(input);
    // vor dem letzten Wort kürzen, damit kein halber Name stehen bleibt
    let cut = MAX;
    // auch Ziffern, Bindestrich, @ . _ + und ein halbes Ersatzzeichenpaar: keine halbe Telefonnummer, Mail-Adresse oder Doppelname
    // (Zifferngruppen mit einzelnem Leerzeichen oder / dazwischen gehören zusammen: „01511 2345678“)
    while (cut > 0 && (/[\p{L}\p{N}\-@._+\uD800-\uDFFF]/u.test(input[cut - 1] ?? "") || (/[ /]/.test(input[cut - 1] ?? "") && /\d/.test(input[cut - 2] ?? "") && /\d/.test(input[cut] ?? "")))) cut--;
    return filterOne(input.slice(0, cut)) + " … [gekürzt]";
  };
}
