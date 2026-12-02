/**
 * Winkeralphabet: Texte und Rückmeldungen, die die Armstellungen beim Namen nennen (Erklärung, Reihen-Tipps,
 * Rückmeldung beim Senden und beim Lesen). Die Prüfung selbst (richtig/falsch, Fehlercode) bleibt in pruefen.ts;
 * hier wird nur der Hinweistext genauer.
 */
import type { AufgabeE, AufgabeF, AufgabeT, Pruefung } from "./aufgaben";
import { ARM_NAMEN, WINKER, winkerBuchstabe } from "./codes";
import { normalisiere, pruefeT } from "./pruefen";

/** Zwei Sätze, die beide Arme eines Buchstabens beschreiben (von vorn gesehen). */
export function winkerBeschreibung(buchstabe: string): string {
  const [links, rechts] = WINKER[buchstabe];
  return `Der Arm links im Bild zeigt ${ARM_NAMEN[links]}. Der Arm rechts im Bild zeigt ${ARM_NAMEN[rechts]}.`;
}

/** Die Reihen der Tafel: Buchstaben, bei denen ein Arm gleich bleibt und der andere Schritt für Schritt wandert. */
const REIHEN: readonly { buchstaben: string; text: string }[] = [
  {
    buchstaben: "ABCD",
    text: "A bis D gehören zusammen. Der Arm rechts im Bild hängt gerade nach unten. Der Arm links im Bild geht Schritt für Schritt höher, bis er gerade nach oben zeigt.",
  },
  {
    buchstaben: "EFG",
    text: "E bis G gehören zusammen. Der Arm links im Bild hängt gerade nach unten. Der Arm rechts im Bild geht Schritt für Schritt tiefer, von schräg nach oben bis schräg nach unten.",
  },
  {
    buchstaben: "IKLMN",
    text: "I und K bis N gehören zusammen. Der Arm links im Bild zeigt schräg nach unten. Der Arm rechts im Bild geht Schritt für Schritt tiefer, von schräg nach oben über den Körper (I) bis schräg nach unten (N).",
  },
  {
    buchstaben: "OPQRS",
    text: "O bis S gehören zusammen. Der Arm links im Bild zeigt waagerecht nach außen. Der Arm rechts im Bild geht Schritt für Schritt tiefer, von schräg nach oben über den Körper (O) bis schräg nach unten (S).",
  },
  {
    buchstaben: "TUY",
    text: "T, U und Y gehören zusammen. Der Arm links im Bild zeigt schräg nach oben, nach außen. Der Arm rechts im Bild geht Schritt für Schritt tiefer: gerade nach oben (T), schräg nach oben (U), waagerecht (Y).",
  },
  {
    buchstaben: "H",
    text: "H gehört zu den Buchstaben, bei denen der Arm links im Bild waagerecht nach außen zeigt (B, H und O bis S). Bei H geht der Arm rechts im Bild schräg nach unten über den Körper.",
  },
  {
    buchstaben: "JV",
    text: "J und V gehören zu D. Bei allen dreien zeigt der Arm links im Bild gerade nach oben. Der Arm rechts im Bild unterscheidet sie: gerade nach unten (D), waagerecht nach außen (J), schräg nach unten, nach außen (V).",
  },
  {
    buchstaben: "WX",
    text: "W und X gehören zusammen. Der Arm links im Bild zeigt schräg nach oben über den Körper. Der Arm rechts im Bild unterscheidet sie: waagerecht nach außen (W), schräg nach unten, nach außen (X).",
  },
  {
    buchstaben: "Z",
    text: "Z steht allein. Der Arm links im Bild geht über den Körper schräg nach unten, der Arm rechts im Bild zeigt waagerecht nach außen.",
  },
];

/** Der Reihen-Satz zu einem Buchstaben (für Tipps und Erklärung). */
export function winkerReihe(buchstabe: string): string {
  return REIHEN.find((r) => r.buchstaben.includes(buchstabe))?.text ?? "";
}

/** Allgemeiner Reihen-Tipp ohne einen bestimmten Buchstaben zu verraten. */
export const WINKER_REIHEN_TIPP =
  "Die Tafel hat Reihen. Bei A bis D hängt der Arm rechts im Bild gerade nach unten, bei E bis G der Arm links im Bild. Bei O bis S zeigt der Arm links im Bild waagerecht.";

/** Name einer Armstellung (von vorn gesehen). */
const ARMNAME = (stellung: number): string => ARM_NAMEN[stellung] ?? "?";

/**
 * Rückmeldung beim Senden: nennt den Arm, der schon stimmt, den Buchstaben, den die Arme gerade zeigen, und ob die
 * Arme vertauscht sind. Fehlercode und Richtig/Falsch kommen unverändert aus `pruefeE`.
 */
export function winkerSendeRueckmeldung(p: Pruefung, a: AufgabeE, paar: readonly number[]): Pruefung {
  if (p.richtig || !a.zielPaar || !a.buchstabe) return p;
  const [zl, zr] = a.zielPaar;
  const [l, r] = [Number(paar[0]), Number(paar[1])];
  const saetze: string[] = [];
  if (l === zr && r === zl && zl !== zr) {
    saetze.push("Die beiden Arme sind vertauscht. Der Arm links im Bild ist Nutrottos rechter Arm.");
  } else if (l === zl) {
    saetze.push(`Der Arm links im Bild stimmt schon. Prüfe den Arm rechts im Bild.`);
  } else if (r === zr) {
    saetze.push(`Der Arm rechts im Bild stimmt schon. Prüfe den Arm links im Bild.`);
  } else {
    saetze.push("Beide Arme sind noch nicht richtig.");
  }
  const gezeigt = winkerBuchstabe(l, r);
  if (gezeigt && gezeigt !== a.buchstabe) saetze.push(`Deine Arme zeigen den Buchstaben ${gezeigt}. Gesucht ist ${a.buchstabe}.`);
  else if (!gezeigt) saetze.push(`Mit diesen Armen gibt es keinen Buchstaben. Gesucht ist ${a.buchstabe}.`);
  return { ...p, hinweis: saetze.join(" ") };
}

const ZAHLWORT = (liste: readonly number[]): string => {
  if (liste.length === 1) return `Der ${liste[0]}. Buchstabe stimmt`;
  if (liste.length === 2) return `Der ${liste[0]}. und der ${liste[1]}. Buchstabe stimmen`;
  return `Die Buchstaben ${liste.slice(0, -1).join(", ")} und ${liste[liste.length - 1]} stimmen`;
};

/**
 * Prüfung für „Nutrotto winkt“: wie `pruefeT`, aber bei richtiger Länge wird gesagt, welche Figuren (Nummer unter dem
 * Bild) noch nicht stimmen, und ob links und rechts vertauscht gelesen wurden.
 */
export function pruefeWinkerLesen(a: AufgabeT, eingabe: string): Pruefung {
  const p = pruefeT(a, eingabe);
  if (p.richtig || p.fehlercode !== "zeichen-falsch") return p;
  const soll = normalisiere(a.erwartet[0] ?? "");
  const ist = normalisiere(eingabe);
  if (soll.length !== ist.length) return p;
  const falsch: number[] = [];
  let vertauscht = false;
  for (let i = 0; i < soll.length; i++) {
    if (soll[i] === ist[i]) continue;
    falsch.push(i + 1);
    const paar = WINKER[soll[i]];
    if (paar && paar[0] !== paar[1] && winkerBuchstabe(paar[1], paar[0]) === ist[i]) vertauscht = true;
  }
  if (!falsch.length) return p;
  const kopf =
    falsch.length === soll.length
      ? "Noch kein Buchstabe stimmt. Lies zuerst den Arm links im Bild, dann den Arm rechts im Bild."
      : `${ZAHLWORT(falsch)} noch nicht. Sieh dir die Figuren mit diesen Nummern noch einmal an.`;
  return { ...p, hinweis: vertauscht ? `${kopf} Hast du links und rechts im Bild vertauscht?` : kopf };
}

/** Erklärung nach „Nutrotto winkt“: jeder Buchstabe des Wortes mit seinen beiden Armstellungen. */
export function winkerWortErklaerung(wort: string): string {
  const zeilen = wort
    .split("")
    .map((b, i) => `${b} (Figur ${i + 1}): Links im Bild ${ARMNAME(WINKER[b][0])}. Rechts im Bild ${ARMNAME(WINKER[b][1])}.`);
  return `Das Wort heißt ${wort}.\n${zeilen.join("\n")}`;
}

/** Die zwei Wörter von „Zwei Wörter winken“: die Figuren vor und nach der Pause (beide Arme unten), als Buchstaben. */
function satzWoerter(a: AufgabeT): string[] {
  const reiz = a.reiz[0];
  if (!reiz || reiz.art !== "winker") return [];
  const woerter: string[] = [""];
  for (const [l, r] of reiz.folge) {
    if (l === 0 && r === 0) woerter.push("");
    else woerter[woerter.length - 1] += winkerBuchstabe(l, r) ?? "?";
  }
  return woerter.filter(Boolean);
}

/**
 * Prüfung für „Zwei Wörter winken“: wie `pruefeWinkerLesen` (welche Buchstaben stimmen noch nicht), dazu der Hinweis,
 * wenn nur eines der beiden Wörter getippt wurde. Leerzeichen zwischen den Wörtern sind erlaubt und zählen nicht.
 */
export function pruefeWinkerSatz(a: AufgabeT, eingabe: string): Pruefung {
  const p = pruefeWinkerLesen(a, eingabe);
  if (p.richtig) return p;
  const ist = normalisiere(eingabe);
  const woerter = satzWoerter(a);
  if (ist && woerter.length === 2 && woerter.some((w) => w === ist))
    return {
      richtig: false,
      fehlercode: "winker-wort-fehlt",
      hinweis: "Du hast nur ein Wort getippt. Nutrotto winkt zwei Wörter. Die Pause trennt sie.",
    };
  if (p.fehlercode === "laenge-falsch")
    return { ...p, hinweis: `${p.hinweis ?? ""} Die Pause (beide Arme unten) ist kein Buchstabe, sie trennt nur die Wörter.`.trim() };
  return p;
}

/**
 * Hinweis für „Wo hat sich Nutrotto verwinkt?“: Wer eine richtige Figur antippt, erfährt, welchen Buchstaben sie zeigt
 * und dass er zum Wort passt. Die falsche Figur wird nie genannt. Fehlercode und Richtig/Falsch bleiben aus `pruefeF`.
 */
export function winkerFehlerHinweis(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (basis.richtig || gewaehlt === undefined || !a.winker || !a.richtig) return basis;
  const paar = a.winker[gewaehlt];
  if (!paar || gewaehlt === a.fehlerIndex) return basis;
  const gezeigt = winkerBuchstabe(paar[0], paar[1]);
  const wort = a.richtig.join("");
  if (gezeigt && gezeigt === a.richtig[gewaehlt])
    return {
      ...basis,
      hinweis: `Figur ${gewaehlt + 1} zeigt ein ${gezeigt}. Das passt zum ${gewaehlt + 1}. Buchstaben von ${wort}. Such weiter.`,
    };
  return basis;
}
