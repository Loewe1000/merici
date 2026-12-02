// Physik 5, Kapitel 3 Optik, offene Blöcke zur Lochkamera (3.6): optik-loch-konstruktion, optik-loch-groesse, optik-loch-bau. Rein qualitativ.
import type { BlockDef, Content, Level, OptikbildContent, Rng, StrahlGap, StrahlSzene } from "../types";
import { lochkameraAufgabe } from "../physik/strahlen";
import { tabelle } from "../physik/formatkit";
import { aufgabe, block, optikbankBild, ordnen, type Gen } from "./phy5-kit";
import { fairerVersuch, fragen, luecken, pick, sample, satzAus, shuffled, step, strahlBild, strahlGap, wahl, type Frage, type Teil } from "./phy5-optik-kit";

const optikbild = (c: Omit<OptikbildContent, "t">): Content => ({ t: "optikbild", ...c });
const lochSzene = (g: number, s: number, loch = 0.2) => ({ art: "loch" as const, gegenstand: "pfeil" as const, g, s, loch });

// ---------------------------------------------------------------------------
// optik-loch-konstruktion

const KONSTR_FRAGEN: Frage[] = [
  { frage: "Warum kreuzen sich die Strahlen im Loch?", richtig: "Das Licht läuft geradeaus: oben hinein, unten hinaus.", falsch: [{ text: "Das Loch lenkt das Licht von oben nach unten um.", grund: "Wird das Licht im Loch abgelenkt, oder läuft es weiter, wie es kam? Von welcher Seite kommt jeder der beiden Strahlen?" }, { text: "Der Schirm zieht das Licht stark zu sich heran.", grund: "Ein Schirm zieht nichts an. Er fängt das Licht nur auf, das bei ihm ankommt." }], hint: "Zeichne die Strahlen von der Spitze und vom Fuß." },
  { frage: "Wie steht der Pfeil im Bild auf dem Schirm?", richtig: "auf dem Kopf", falsch: [{ text: "aufrecht, genau wie der Pfeil", grund: "Schau, wo die Spitze im Bild liegt: Sie liegt nicht oben." }, { text: "waagerecht, auf der Seite liegend", grund: "Spitze und Fuß liegen im Bild nicht nebeneinander, sondern übereinander." }], hint: "Wo liegt die Spitze des Pfeils im Bild?" },
  { frage: "Was passiert mit dem Strahl im Loch?", richtig: "Er läuft geradeaus weiter und knickt nicht ab.", falsch: [{ text: "Er knickt im Loch zur Seite ab.", grund: "Was sollte ein leeres Loch am Weg des Lichts ändern? Denke an deine Zeichnung." }, { text: "Er wird im Loch erst aufgehalten und endet dort.", grund: "Das Loch ist frei. Das Licht geht hindurch, sonst gäbe es kein Bild." }], hint: "Wie läuft Licht, wenn ihm nichts im Weg steht?" },
  { frage: "Warum geht von der Spitze des Pfeils nur ein Strahl durch das Loch?", richtig: "Nur ein dünnes Bündel passt durch das kleine Loch.", falsch: [{ text: "Die Spitze sendet nur einen einzigen Strahl aus.", grund: "Jeder Punkt des Pfeils sendet Licht in alle Richtungen. Das Loch lässt nur einen kleinen Teil davon durch." }, { text: "Das Loch macht aus vielen Strahlen genau einen.", grund: "Das Loch ändert die Strahlen nicht, es hält die meisten nur auf." }], hint: "Wie groß ist das Loch im Vergleich zum Pfeil?" },
];
/** Stufe 1 liest nicht ab, was Schritt 1 gerade gezeichnet hat */
const KONSTR_FRAGEN_1 = [KONSTR_FRAGEN[2]!, KONSTR_FRAGEN[3]!];
const KONSTR_FRAGEN_2 = [KONSTR_FRAGEN[0]!, KONSTR_FRAGEN[1]!];
const KONSTR_REGEL = "Wohin läuft dein Strahl hinter dem Loch weiter?";
function lochKonstruktion(level: Level, rng: Rng): Gen {
  // Pfeilspitze immer deutlich über der Lochachse (der Fuß liegt darunter): sonst läuft der Strahl von der Spitze nach oben
  const hRoh = pick(rng, [2, 3, 4]), b = pick(rng, [4, 5, 6, 7]);
  const h = ({ 2: 3.5, 3: 4, 4: 5 } as Record<number, number>)[hRoh]!;
  const a = lochkameraAufgabe({ h, b });
  a.draw.regel = KONSTR_REGEL;
  if (level === 1) {
    const ziel = pick(rng, [0, 1]);
    const draw: StrahlGap = { ...a.draw, ziele: [a.draw.ziele[ziel]!], loesung: { strahlen: [{ pfad: a.draw.ziele[ziel]!.pfad, farbe: 2 }] } };
    const wo = ziel === 0 ? "von der Spitze des Pfeils" : "vom Fußpunkt des Pfeils";
    const z = step(`Zeichne den Strahl ${wo} durch das Loch bis zum Schirm. Tippe den Anfang, das Loch und ein Stück Weg hinter dem Loch an.`, [strahlGap(a.szene, draw)],
      "Wo startet der Strahl, durch welchen Punkt muss er, und wohin zeigt er danach?", ziel === 0 ? "Der Strahl von der Spitze kommt von oben, geht durch das Loch und läuft dahinter nach unten weiter." : "Der Strahl vom Fußpunkt kommt von unten, geht durch das Loch und läuft dahinter nach oben weiter.");
    return aufgabe("Vor einer Lochkamera steht ein Pfeil.", [z, ...fragen(rng, KONSTR_FRAGEN_1, 1)], `lochk 1 ${hRoh} ${b} ${ziel}`);
  }
  if (level === 2) {
    const tT = a.draw.ziele[0]!.treffer!;
    const draw: StrahlGap = { ...a.draw, punkte: [{ name: "Bildpunkt B der Spitze", x: tT[0], y: tT[1] }], punktHinweis: "Wo trifft der Strahl von der Spitze auf den Schirm?" };
    const z = step("Zeichne die Strahlen von der Spitze und vom Fußpunkt durch das Loch bis zum Schirm. Tippe danach den Punkt B an, an dem das Bild der Pfeilspitze liegt.", [strahlGap(a.szene, draw)],
      "Der Strahl von der Spitze zeigt, wo die Spitze im Bild liegt.", "Der Strahl von der Spitze trifft den Schirm im Punkt B, der Strahl vom Fußpunkt trifft ihn an einer anderen Stelle.");
    return aufgabe("Vor einer Lochkamera steht ein Pfeil.", [z, ...fragen(rng, KONSTR_FRAGEN_2, 1)], `lochk 2 ${hRoh} ${b}`);
  }
  const b2 = pick(rng, [3, 4, 5, 6, 7, 8].filter((x) => Math.abs(x - b) >= 2));
  const a2 = lochkameraAufgabe({ h, b: b2 });
  a2.draw.regel = KONSTR_REGEL;
  const groesser = b2 > b;
  // Schritt 1: Der Schirm wird verschoben, das Kind konstruiert für die neue Stellung neu (Stufe 2 hatte einen festen Schirm und den Bildpunkt)
  const zeichne = step("Der Schirm der Lochkamera wird verschoben. Zeichne die Strahlen von der Spitze und vom Fußpunkt durch das Loch bis zum neuen Schirm.", [strahlGap(a2.szene, a2.draw)], "Wo gehen die Strahlen vom Pfeil durch die Blende, und wo treffen sie jetzt auf den Schirm?", "Die Strahlen laufen geradeaus durch das Loch. Der Schirm steht an einer anderen Stelle, deshalb treffen sie ihn an anderen Punkten als vorher.");
  const mitLoesung = (an: typeof a): StrahlSzene => { const lo = an.draw.loesung!; return { ...an.szene, strahlen: lo.strahlen, pfeile: [...(an.szene.pfeile ?? []), ...(lo.pfeile ?? [])] }; };
  const f = step("Vergleiche die Zeichnung vorher mit der Zeichnung nachher. Wie verändert sich das Bild auf dem Schirm?", [strahlBild(mitLoesung(a), "vorher"), strahlBild(mitLoesung(a2), "nachher"), wahl(rng, groesser ? "Das Bild wird größer." : "Das Bild wird kleiner.", [{ text: groesser ? "Das Bild wird kleiner." : "Das Bild wird größer.", grund: "Vergleiche die Höhe des Bildes B in beiden Bildern." }, { text: "Das Bild bleibt gleich groß.", grund: groesser ? "Die Strahlen laufen bis zum Schirm weiter. Liegt das Bild bei weiter entferntem Schirm in derselben Höhe?" : "Die Strahlen laufen nur bis zum Schirm. Liegt das Bild bei näherem Schirm in derselben Höhe?" }])],
    "Vergleiche die Höhe des Bildes auf dem Schirm.", groesser ? "Je weiter der Schirm vom Loch entfernt ist, desto größer ist das Bild." : "Je näher der Schirm am Loch ist, desto kleiner ist das Bild.");
  return aufgabe("Vor einer Lochkamera steht ein Pfeil.", [zeichne, f], `lochk 3 ${hRoh} ${b} ${b2}`);
}

// ---------------------------------------------------------------------------
// optik-loch-groesse

const GROESSE_SAETZE: { regler: ("loch" | "schirm" | "gegenstand")[]; szene: () => ReturnType<typeof lochSzene>; satz: Teil[]; frage: string }[] = [
  { regler: ["loch"], szene: () => lochSzene(5, 3, 0.2), frage: "Verändere die Größe des Loches und schau, wie das Bild reagiert.", satz: ["Je größer das Loch, desto ", { richtig: "heller", falsch: [{ text: "dunkler", grund: "Kommt bei einem großen Loch mehr oder weniger Licht auf den Schirm?" }, { text: "kleiner", grund: "Was ändert sich am Bild, wenn du das Loch vergrößerst: die Größe oder die Helligkeit?" }] }, " ist das Bild."] },
  { regler: ["loch"], szene: () => lochSzene(5, 3, 0.9), frage: "Verändere die Größe des Loches und schau, wie das Bild reagiert.", satz: ["Je größer das Loch, desto ", { richtig: "unschärfer", falsch: [{ text: "schärfer", grund: "Vergleiche die Ränder des Bildes bei kleinem und bei großem Loch. Wo sind sie klarer?" }, { text: "größer", grund: "Schau auf die Ränder des Bildes: Sind sie klar oder verschwommen?" }] }, " ist das Bild."] },
  { regler: ["loch"], szene: () => lochSzene(6, 3.5, 0.5), frage: "Verändere die Größe des Loches und schau, wie das Bild reagiert.", satz: ["Je kleiner das Loch, desto ", { richtig: "schärfer", falsch: [{ text: "unschärfer", grund: "Vergleiche die Ränder des Bildes bei kleinem und bei großem Loch. Wo sind sie klarer?" }, { text: "heller", grund: "Wie viel Licht kommt durch ein kleines Loch auf den Schirm?" }] }, " ist das Bild."] },
  { regler: ["schirm"], szene: () => lochSzene(5, 2.5, 0.15), frage: "Verschiebe den Schirm und schau, wie sich das Bild verändert.", satz: ["Je weiter der Schirm vom Loch entfernt ist, desto ", { richtig: "größer", falsch: [{ text: "kleiner", grund: "Vergleiche die Höhe des Bildes bei nahem und bei weitem Schirm." }, { text: "heller", grund: "Die Helligkeit hängt von der Lochgröße ab. Schau auf die Höhe des Bildes." }] }, " ist das Bild."] },
  { regler: ["schirm"], szene: () => lochSzene(6, 5, 0.15), frage: "Verschiebe den Schirm und schau, wie sich das Bild verändert.", satz: ["Je näher der Schirm am Loch ist, desto ", { richtig: "kleiner", falsch: [{ text: "größer", grund: "Vergleiche die Höhe des Bildes bei nahem und bei weitem Schirm." }, { text: "unschärfer", grund: "Schau auf die Höhe des Bildes: Was ändert sich beim Verschieben des Schirms?" }] }, " ist das Bild."] },
  { regler: ["gegenstand"], szene: () => lochSzene(5, 3.5, 0.15), frage: "Verschiebe den Pfeil und schau, wie sich das Bild verändert.", satz: ["Je näher der Pfeil am Loch steht, desto ", { richtig: "größer", falsch: [{ text: "kleiner", grund: "Vergleiche die Höhe des Bildes bei nahem und bei weitem Pfeil." }, { text: "dunkler", grund: "Schau auf die Höhe des Bildes, wenn du den Pfeil verschiebst." }] }, " ist das Bild."] },
  { regler: ["gegenstand"], szene: () => lochSzene(8, 3.5, 0.15), frage: "Verschiebe den Pfeil und schau, wie sich das Bild verändert.", satz: ["Je weiter der Pfeil vom Loch entfernt ist, desto ", { richtig: "kleiner", falsch: [{ text: "größer", grund: "Vergleiche die Höhe des Bildes bei nahem und bei weitem Pfeil." }, { text: "heller", grund: "Schau auf die Höhe des Bildes, wenn du den Pfeil verschiebst." }] }, " ist das Bild."] },
];

function tabelleLoch(rng: Rng) {
  const gruppen = shuffled(rng, [[1], [2], [3, 4], [6, 8], [10]]).slice(0, 3).map((g) => pick(rng, g)).sort((a, b) => a - b);
  const durchm = gruppen;
  const hell = ["sehr dunkel", "dunkel", "mittel", "hell", "sehr hell"], scharf = ["sehr scharf", "scharf", "etwas unscharf", "unscharf", "sehr unscharf"];
  const idx = durchm.map((d) => (d <= 1 ? 0 : d <= 2 ? 1 : d <= 4 ? 2 : d <= 8 ? 3 : 4));
  const rows = durchm.map((d, i) => [[`${d} mm`], [hell[idx[i]!]!], [scharf[idx[i]!]!]]);
  return { durchm, hell: idx.map((i) => hell[i]!), scharf: idx.map((i) => scharf[i]!), tab: tabelle(["Lochdurchmesser", "Helligkeit des Bildes", "Schärfe des Bildes"], rows) };
}

function lochGroesse(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const f = pick(rng, GROESSE_SAETZE);
    const sz = f.szene();
    const z = step(`${f.frage} Ergänze danach den Satz.`, [optikbankBild(sz, f.regler, { stumm: true }), luecken(rng, f.satz)], "Schiebe den Regler und beobachte das Bild auf dem Schirm.", satzAus(f.satz));
    const g = pick(rng, GROESSE_SAETZE.filter((x) => x.regler[0] !== f.regler[0]));
    const sz2 = g.szene();
    const z2 = step(`${g.frage} Ergänze danach den Satz.`, [optikbankBild(sz2, g.regler, { stumm: true }), luecken(rng, g.satz)], "Schiebe den Regler und beobachte das Bild auf dem Schirm.", satzAus(g.satz));
    return aufgabe("An der Optikbank steht ein Pfeil vor einer Lochkamera.", [z, z2], `lgroesse 1 ${satzAus(f.satz)} ${satzAus(g.satz)}`);
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const t = tabelleLoch(rng);
      const hellster = t.durchm.length - 1;
      const f1 = step("Welches Loch gibt das hellste Bild?", [t.tab, wahl(rng, `${t.durchm[hellster]} mm`, t.durchm.slice(0, hellster).map((d) => ({ text: `${d} mm`, grund: "Dieses Loch lässt weniger Licht durch. Das Bild ist dunkler." })))],
        "Ein größeres Loch lässt mehr Licht durch.", `Das Loch mit ${t.durchm[hellster]} mm gibt das hellste Bild.`);
      const f2 = step("Welches Loch gibt das schärfste Bild?", [t.tab, wahl(rng, `${t.durchm[0]} mm`, t.durchm.slice(1).map((d) => ({ text: `${d} mm`, grund: "Bei diesem Loch ist das Bild unschärfer. Je kleiner das Loch, desto schärfer das Bild." })))],
        "Ein kleines Loch gibt schärfere Bilder.", `Das Loch mit ${t.durchm[0]} mm gibt das schärfste Bild.`);
      const satz: Teil[] = ["Je größer das Loch, desto ", { richtig: "heller", falsch: [{ text: "dunkler", grund: "Lies in der Tabelle die Spalte der Helligkeit von oben nach unten. Wird das Bild heller oder dunkler?" }] }, " und desto ", { richtig: "unschärfer", falsch: [{ text: "schärfer", grund: "Lies in der Tabelle die Spalte der Schärfe von oben nach unten. Wird das Bild schärfer oder unschärfer?" }] }, " ist das Bild."];
      const f3 = step("Ergänze den Satz.", [t.tab, luecken(rng, satz)], "Vergleiche die Zeilen der Tabelle von oben nach unten.", satzAus(satz));
      return aufgabe("Du hast eine Lochkamera mit verschieden großen Löchern ausprobiert und das Bild beobachtet.", sample(rng, [f1, f2, f3], 2), `lgroesse 2a ${t.durchm.join()}`);
    }
    const [g, gabst, schritt] = pick(rng, [[8, 20, 5], [12, 20, 5], [6, 12, 3], [10, 20, 4]]) as [number, number, number];
    const abst = [1, 2, 3].map((k) => k * schritt);
    const bild = abst.map((x) => (g * x) / gabst);
    const tab = tabelle(["Abstand Schirm zum Loch (cm)", "Höhe des Bildes (cm)"], abst.map((x, i) => [[String(x)], [String(bild[i]).replace(".", ",")]]));
    const satz: Teil[] = ["Je weiter der Schirm vom Loch entfernt ist, desto ", { richtig: "größer", falsch: [{ text: "kleiner", grund: "Vergleiche die Bildhöhen in der Tabelle von oben nach unten." }, { text: "dunkler", grund: "In der Tabelle steht nichts über die Helligkeit. Was steht in der zweiten Spalte?" }] }, " ist das Bild."];
    const f1 = step("Ergänze den Satz mit Hilfe der Tabelle.", [tab, luecken(rng, satz)], "Vergleiche die Bildhöhen von oben nach unten.", satzAus(satz));
    const i = Math.floor(rng() * 3);
    const f2 = step(`Bei welchem Abstand ist das Bild ${i === 0 ? "am kleinsten" : "am größten"}?`, [tab, wahl(rng, `${abst[i === 0 ? 0 : 2]} cm`, abst.filter((_, k) => k !== (i === 0 ? 0 : 2)).map((x) => ({ text: `${x} cm`, grund: "Suche in der Tabelle die passende Bildhöhe." })))],
      "Suche in der Tabelle.", `Bei ${abst[i === 0 ? 0 : 2]} cm.`);
    return aufgabe(`Eine Lochkamera bildet einen Gegenstand (${g} cm hoch) ab. Der Gegenstand bleibt am gleichen Platz, nur der Schirm wird verschoben.`, [f1, f2], `lgroesse 2b ${g} ${schritt} ${i}`);
  }
  type V = { name: string; werte: [string, string] };
  const LOCH: V = { name: "die Lochgröße", werte: ["kleines Loch", "großes Loch"] }, SCHIRM: V = { name: "der Schirmabstand", werte: ["Schirm nah", "Schirm weit"] };
  type Gegenstand = { nom: string; gen: string; kurz: string; werte: [string, string] };
  const GEGENSTAENDE: Gegenstand[] = [{ nom: "der Pfeil", gen: "des Pfeils", kurz: "Pfeil", werte: ["Pfeil nah", "Pfeil weit"] }, { nom: "die Kerze", gen: "der Kerze", kurz: "Kerze", werte: ["Kerze nah", "Kerze weit"] }];
  const gegenstand = pick(rng, GEGENSTAENDE);
  const OBJ: V = { name: "der Gegenstandsabstand", werte: gegenstand.werte };
  /** Reihenfolge der beiden Dinge, die gleich bleiben sollen (ändert die Antwortzeilen) */
  const umgekehrt = rng() < 0.5;
  const rest = (a: V, b: V): V[] => (umgekehrt ? [b, a] : [a, b]);
  /** eig: beobachtete Eigenschaft des Bildes, erg: Beobachtung bei Versuch A und B (Messtabelle für den Schluss) */
  const specs: { frage: string; variablen: V[]; eig: string; erg: [string, string]; schluss: string; falsch: { text: string; grund: string }[] }[] = [
    { frage: "Du willst herausfinden, wie die Lochgröße die Helligkeit des Bildes verändert. Welcher Aufbau ist fair?", variablen: [LOCH, ...rest(SCHIRM, OBJ)], eig: "Helligkeit des Bildes", erg: ["dunkel", "hell"], schluss: "Je größer das Loch, desto heller ist das Bild.",
      falsch: [{ text: "Je größer das Loch, desto dunkler ist das Bild.", grund: "Vergleiche in der Tabelle die Helligkeit bei kleinem und bei großem Loch noch einmal." }, { text: "Die Lochgröße ändert die Helligkeit des Bildes nicht.", grund: "In der Tabelle sind die Bilder verschieden hell. Die Lochgröße macht also einen Unterschied." }] },
    { frage: "Du willst herausfinden, wie der Schirmabstand die Größe des Bildes verändert. Welcher Aufbau ist fair?", variablen: [SCHIRM, ...rest(LOCH, OBJ)], eig: "Größe des Bildes", erg: ["klein", "groß"], schluss: "Je weiter der Schirm vom Loch entfernt ist, desto größer ist das Bild.",
      falsch: [{ text: "Je weiter der Schirm vom Loch entfernt ist, desto kleiner ist das Bild.", grund: "Vergleiche in der Tabelle die Größe des Bildes bei nahem und bei weitem Schirm noch einmal." }, { text: "Der Schirmabstand ändert die Größe des Bildes nicht.", grund: "In der Tabelle sind die Bilder verschieden groß. Der Schirmabstand macht also einen Unterschied." }] },
    { frage: `Du willst herausfinden, wie der Abstand ${gegenstand.gen} die Größe des Bildes verändert. Welcher Aufbau ist fair?`, variablen: [OBJ, ...rest(LOCH, SCHIRM)], eig: "Größe des Bildes", erg: ["groß", "klein"], schluss: `Je weiter ${gegenstand.nom} vom Loch weg ist, desto kleiner ist das Bild.`,
      falsch: [{ text: `Je weiter ${gegenstand.nom} vom Loch weg ist, desto größer ist das Bild.`, grund: `Vergleiche in der Tabelle die Größe des Bildes bei nahem und bei weitem ${gegenstand.kurz} noch einmal.` }, { text: `Der Abstand ${gegenstand.gen} ändert die Größe des Bildes nicht.`, grund: `In der Tabelle sind die Bilder verschieden groß. Der Abstand ${gegenstand.gen} macht also einen Unterschied.` }] },
    { frage: "Du willst herausfinden, wie die Lochgröße die Schärfe des Bildes verändert. Welcher Aufbau ist fair?", variablen: [LOCH, ...rest(OBJ, SCHIRM)], eig: "Schärfe des Bildes", erg: ["scharf", "unscharf"], schluss: "Je kleiner das Loch, desto schärfer ist das Bild.",
      falsch: [{ text: "Je kleiner das Loch, desto unschärfer ist das Bild.", grund: "Vergleiche in der Tabelle die Schärfe bei kleinem und bei großem Loch noch einmal." }, { text: "Die Lochgröße ändert die Schärfe des Bildes nicht.", grund: "In der Tabelle sind die Bilder verschieden scharf. Die Lochgröße macht also einen Unterschied." }] },
  ];
  const sp = pick(rng, specs);
  const plan = fairerVersuch(rng, { frage: sp.frage, variablen: sp.variablen, hint: "Bei einem fairen Versuch änderst du nur eine Sache. Alles andere bleibt gleich.", erkl: "Nur eine Sache ist anders. Dann weißt du, woher ein Unterschied im Bild kommt." });
  const messung = tabelle(["Versuch", "Aufbau", sp.eig], [[["A"], [sp.variablen[0]!.werte[0]], [sp.erg[0]]], [["B"], [sp.variablen[0]!.werte[1]], [sp.erg[1]]]]);
  const schluss = step("Der faire Versuch ist durchgeführt. Alles andere war bei A und B gleich. Die Tabelle zeigt, was du am Bild beobachtet hast. Welcher Schluss ist richtig?", [messung, wahl(rng, sp.schluss, sp.falsch)], "Vergleiche in der Tabelle die Zeilen A und B: Was wurde geändert, und was hat sich dabei am Bild verändert?", sp.schluss);
  return aufgabe(null, [plan, schluss], `lgroesse 3 ${sp.frage}`);
}

// ---------------------------------------------------------------------------
// optik-loch-bau

/** Denkfrage je Teil, wenn ihm eine falsche Aufgabe zugeordnet wird */
const TEIL_GRUND = ["Teil A: Was passiert mit dem Bild, wenn durch die Wand Licht von außen hineinkommt?", "Teil B: Welches Teil macht das Bild scharf, und wie groß darf es dafür sein?", "Teil C: Auf welchem Teil siehst du das Bild?"];
const TEILE_AUFGABE = ["lässt kein Licht von außen herein", "lässt nur dünne Lichtbündel herein", "fängt das Bild auf, man sieht es von hinten"];
const BAU_FRAGEN: Frage[] = [
  { frage: "Warum muss die Schachtel innen dunkel sein?", richtig: "Sonst wirft sie Licht zurück und das Bild wird blass.", falsch: [{ text: "Dunkle Schachteln lassen das Bild heller leuchten.", grund: "Eine dunkle Schachtel leuchtet nicht. Sie wirft nur kaum Licht zurück." }, { text: "Damit man das dunkle Loch in der Schachtel besser sieht.", grund: "Die Farbe der Wand ändert die Größe des Lochs nicht." }], hint: "Denke an Streuung und an helle Wände." },
  { frage: "Warum bestehen die Wände der Lochkamera nicht aus Glas?", richtig: "Glas ließe Licht von außen herein und überstrahlt das Bild.", falsch: [{ text: "Glas ist viel zu schwer und zu teuer für eine Pappschachtel.", grund: "Es kommt nicht auf das Gewicht an, sondern darauf, woher das Licht kommt." }, { text: "Glas wirft das ganze Licht ins Loch zurück.", grund: "Glas lässt Licht durch. Es kommt dann von allen Seiten herein, nicht nur durchs Loch." }], hint: "Nur durch das Loch soll Licht kommen." },
  { frage: "Warum muss das Loch sehr klein sein?", richtig: "Ein kleines Loch gibt ein scharfes Bild.", falsch: [{ text: "Ein kleines Loch macht das Bild heller.", grund: "Durch ein kleines Loch geht weniger Licht. Das Bild ist scharf, aber dunkler." }, { text: "Ein kleines Loch macht das Bild größer.", grund: "Die Größe des Bildes hängt vom Abstand des Schirms ab, nicht von der Lochgröße." }], hint: "Denke an Lochgröße und Schärfe." },
  { frage: "Was passiert, wenn du das Loch mit dem Daumen zuhältst?", richtig: "Das Bild verschwindet.", falsch: [{ text: "Das Bild wird heller.", grund: "Mit dem Daumen kommt weniger Licht herein, nicht mehr." }, { text: "Das Bild steht dann aufrecht.", grund: "Ob das Bild aufrecht steht, hängt nicht vom Daumen ab. Ohne Licht gibt es gar kein Bild." }], hint: "Ohne Licht gibt es kein Bild." },
  { frage: "Wohin musst du schauen, um das Bild zu sehen?", richtig: "von hinten auf das Pergamentpapier", falsch: [{ text: "durch das Loch in die Schachtel", grund: "Durch das Loch siehst du nur einen kleinen Ausschnitt. Das Bild entsteht auf dem Pergamentpapier." }, { text: "von vorn auf die Alufolie", grund: "Auf der Alufolie entsteht kein Bild, sie hat nur das Loch." }], hint: "Das Bild entsteht auf dem Schirm." },
  { frage: "Warum nimmt man Pergamentpapier und kein dickes Papier als Schirm?", richtig: "Es scheint durch, man sieht das Bild von hinten.", falsch: [{ text: "Pergament ist schwerer und stabiler.", grund: "Es kommt nicht auf das Gewicht an, sondern darauf, dass das Licht durchscheint." }, { text: "Pergament macht das Bild größer und viel heller.", grund: "Der Schirm ändert die Größe des Bildes nicht. Das hängt vom Abstand zum Loch ab." }], hint: "Das Bild soll von der anderen Seite zu sehen sein." },
  { frage: "Wie viele Löcher gehören vorn in die Lochkamera?", richtig: "ein kleines Loch", falsch: [{ text: "mehrere große Löcher", grund: "Mit mehreren großen Löchern entstehen mehrere unscharfe Bilder übereinander." }, { text: "gar kein Loch", grund: "Ohne Loch kommt kein Licht in die Schachtel. Dann entsteht kein Bild." }], hint: "Wie viel Licht soll auf welchem Weg hineinkommen?" },
  { frage: "Womit stichst du das Loch in die Alufolie?", richtig: "mit einer Nadel", falsch: [{ text: "mit einem Hammer und einem Nagel", grund: "Damit wird das Loch viel zu groß. Es soll winzig sein." }, { text: "mit einer Schere", grund: "Eine Schere schneidet ein großes Loch. Ein winziges Loch gibt ein scharfes Bild." }], hint: "Wie groß soll das Loch werden?" },
  { frage: "Wie steht das Bild auf dem Pergamentpapier?", richtig: "auf dem Kopf", falsch: [{ text: "aufrecht, wie der Gegenstand", grund: "Das Licht läuft geradeaus durch das Loch. Von oben kommt es unten an." }, { text: "auf der Seite liegend", grund: "Spitze und Fuß liegen im Bild übereinander, nicht nebeneinander." }], hint: "Das Licht läuft durchs Loch geradeaus weiter." },
  { frage: "Wo sieht man das Bild auf dem Pergamentpapier am besten?", richtig: "in einem dunklen Raum", falsch: [{ text: "im grellen Sonnenlicht", grund: "Dann fällt viel Licht von außen auf das Papier. Das schwache Bild geht darin unter." }, { text: "mit einer Lampe direkt hinter dem Papier", grund: "Die Lampe blendet von hinten. Das schwache Bild ist dann nicht mehr zu erkennen." }], hint: "Das Bild ist nur schwach. Was würde es überstrahlen?" },
  { frage: "Woher kommt das Licht, aus dem das Bild entsteht?", richtig: "vom Gegenstand durch das Loch", falsch: [{ text: "von der Schachtel, die selbst leuchtet", grund: "Eine Schachtel erzeugt kein Licht. Sie hält nur Licht von außen ab." }, { text: "vom Pergamentpapier, das selbst leuchtet", grund: "Das Papier erzeugt kein Licht. Es fängt nur das Licht auf, das ankommt." }], hint: "Was leuchtet von allein, und was wird nur beleuchtet?" },
  { frage: "Wie kommt das Licht von einem Punkt des Gegenstandes zum Schirm?", richtig: "auf geradem Weg durch das Loch", falsch: [{ text: "auf einem Bogen um das Loch herum", grund: "Licht läuft geradeaus. Es biegt nicht um die Kante der Schachtel." }, { text: "auf einem Zickzackweg durch die Schachtel", grund: "Licht läuft geradeaus und knickt nicht von allein ab." }], hint: "Wie läuft Licht in einem Stück Luft?" },
  { frage: "Du willst mit der Lochkamera eine Kerze ansehen. Wie hältst du sie?", richtig: "Das Loch zeigt zur Kerze.", falsch: [{ text: "Der Schirm zeigt zur Kerze.", grund: "Der Schirm liegt hinten. Das Licht muss durch das Loch hereinkommen." }, { text: "Eine Seitenwand zeigt zur Kerze.", grund: "Durch die Wand kommt kein Licht herein. Wo gehört das Licht hinein?" }], hint: "Wo geht das Licht in die Schachtel hinein?" },
  { frage: "Was liegt zwischen dem Loch und dem Schirm?", richtig: "nur dunkler Raum in der Schachtel", falsch: [{ text: "eine Linse, die das Licht bündelt", grund: "Bei der Lochkamera sorgt allein das kleine Loch für das Bild. Eine Linse gehört nicht dazu." }, { text: "ein Spiegel, der das Licht umlenkt", grund: "Ein Spiegel würde das Licht zurückwerfen. Hier läuft es geradeaus zum Schirm." }], hint: "Was gehört zur Lochkamera, und was nicht?" },
];
/** Stufe 3, Schritt 2: nichts, was schon in Stufe 1 gefragt wird */
const BAU_FRAGEN_3: Frage[] = [
  { frage: "Was passiert, wenn du das Loch mit der Nadel viel zu groß machst?", richtig: "Das Bild wird hell, aber unscharf.", falsch: [{ text: "Das Bild verschwindet ganz.", grund: "Durch ein großes Loch kommt sogar mehr Licht. Ein Bild entsteht trotzdem, nur unscharf." }, { text: "Das Bild steht dann aufrecht.", grund: "Die Größe des Lochs ändert nicht, wie das Bild steht." }], hint: "Denke an Lochgröße, Helligkeit und Schärfe." },
  { frage: "Wozu braucht die Lochkamera die Alufolie vor dem Loch?", richtig: "In dünne Folie lässt sich ein winziges Loch stechen.", falsch: [{ text: "Die Folie macht das Bild viel bunter und heller.", grund: "Die Folie hat keinen Einfluss auf die Farben. Sie trägt nur das Loch." }, { text: "Die Folie ist der Schirm, auf dem das Bild entsteht.", grund: "Der Schirm ist das Pergamentpapier auf der anderen Seite." }], hint: "Ein kleines Loch gibt ein scharfes Bild." },
  { frage: "Wohin richtest du das Loch, damit das Bild hell wird?", richtig: "auf einen hellen Gegenstand, zum Beispiel das Fenster", falsch: [{ text: "auf eine dunkle Zimmerecke, denn dort stört kein Licht", grund: "Aus einer dunklen Ecke kommt kaum Licht. Das Bild bliebe dunkel." }, { text: "auf den Pergamentschirm, denn dort entsteht das Bild", grund: "Das Loch muss zum Gegenstand zeigen. Der Schirm liegt auf der anderen Seite der Kamera." }], hint: "Von welchem Gegenstand soll viel Licht ins Loch fallen?" },
  { frage: "Dein Bild ist sehr dunkel. Du willst es heller machen, ohne es unscharf zu machen. Was hilft?", richtig: "Du leuchtest den Gegenstand stärker an.", falsch: [{ text: "Du stichst ein viel größeres Loch.", grund: "Ein viel größeres Loch macht das Bild hell, aber unscharf." }, { text: "Du verschließt das Loch ganz.", grund: "Ohne Licht gibt es gar kein Bild." }], hint: "Von wo kommt das Licht für das Bild?" },
  { frage: "Du siehst auf dem Pergamentpapier nur Helles, kein Bild. Was hilft?", richtig: "Du legst ein dunkles Tuch über Kopf und Kamera.", falsch: [{ text: "Du stichst ein zweites Loch neben das erste.", grund: "Ein zweites Loch lässt noch mehr Licht herein und gibt ein zweites Bild." }, { text: "Du nimmst Glas statt Pergamentpapier.", grund: "Durch Glas geht das Licht einfach hindurch. Es fängt kein Bild auf." }], hint: "Was überstrahlt das schwache Bild von hinten?" },
  { frage: "Du willst, dass das Bild auf dem Schirm größer wird. Was machst du?", richtig: "Du machst die Kamera länger.", falsch: [{ text: "Du machst das Loch größer.", grund: "Ein größeres Loch macht das Bild heller und unschärfer, aber nicht größer." }, { text: "Du klebst schwarzes Papier hinein.", grund: "Das hilft, dass das Bild nicht blass wird. Die Größe ändert es nicht." }], hint: "Wovon hängt die Größe des Bildes ab?" },
];
type BauVariante = { motiv: Omit<OptikbildContent, "t" | "motiv">; symptom: string; erklaerung: string };
const BAU: Record<string, BauVariante> = {
  gross: { motiv: { loch: "gross" }, symptom: "Das Bild auf dem Pergamentpapier ist hell, aber ganz verschwommen.", erklaerung: "Das Loch ist zu groß. Von jedem Punkt kommt ein dickes Lichtbündel an, und das Bild wird unscharf." },
  durch: { motiv: { loch: "klein", wand: "durchsichtig" }, symptom: "Auf dem Pergamentpapier ist nur ein heller Schimmer zu sehen, aber kein Bild.", erklaerung: "Eine Wand ist durchsichtig. Licht von außen fällt hinein und überstrahlt das Bild." },
  fehlt: { motiv: { loch: "fehlt" }, symptom: "Auf dem Pergamentpapier siehst du gar nichts, es bleibt dunkel.", erklaerung: "Es fehlt das Loch. Ohne Loch kommt kein Licht von dem Gegenstand in die Schachtel." },
  schirm: { motiv: { loch: "klein", schirm: "fehlt" }, symptom: "Das Licht geht hinten hinaus. Man kann das Bild nirgends auffangen.", erklaerung: "Es fehlt der Schirm. Ohne Pergamentpapier ist nichts da, was das Bild auffängt." },
};
const BAUANLEITUNGEN: { kiste: string; schritte: string[]; gleichrangig?: number[][] }[] = [
  { kiste: "Schachtel", schritte: ["Suche eine Schachtel, die kein Licht durchlässt.", "Schneide in eine Schmalseite ein Fenster und klebe Pergamentpapier davor.", "Schneide in die gegenüberliegende Schmalseite ein zweites Fenster.", "Klebe Alufolie über das zweite Fenster.", "Stich mit einer Nadel ein winziges Loch in die Alufolie.", "Halte das Loch zur Kerze und schau von hinten auf das Pergamentpapier."] },
  { kiste: "Pappröhre", gleichrangig: [[1, 2]], schritte: ["Nimm eine lange Pappröhre.", "Verschließe ein Ende mit Pergamentpapier.", "Verschließe das andere Ende mit Alufolie.", "Stich mit einer Nadel ein winziges Loch in die Alufolie.", "Halte die Alufolie zum Fenster und schau auf das Pergamentpapier."] },
  { kiste: "Becher", gleichrangig: [[1, 2]], schritte: ["Nimm zwei Pappbecher, die ineinanderpassen.", "Schneide bei Becher 1 den Boden heraus und klebe Pergamentpapier davor.", "Stich mit einer Nadel ein winziges Loch in den Boden von Becher 2.", "Stecke Becher 1 in Becher 2, sodass sich die offenen Seiten berühren.", "Halte das Loch zur Kerze und schau auf das Pergamentpapier."] },
  { kiste: "Karton", schritte: ["Suche einen Karton, der kein Licht durchlässt.", "Schneide in die Rückwand ein Fenster und klebe Pergamentpapier davor.", "Schneide danach in die Vorderwand ein kleines Quadrat und klebe Alufolie darüber.", "Stich mit einer Nadel ein winziges Loch in die Alufolie.", "Lege ein dunkles Tuch über deinen Kopf und die Rückwand und schau auf das Pergamentpapier."] },
  { kiste: "Keksdose", schritte: ["Nimm eine leere Keksdose mit Deckel.", "Schneide zuerst in den Deckel ein Fenster und klebe Pergamentpapier hinein.", "Schneide danach in den Boden ein kleines Fenster und klebe Alufolie darüber.", "Stich mit einer Nadel ein winziges Loch in die Alufolie.", "Halte das Loch zum Fenster und schau auf das Pergamentpapier."] },
  { kiste: "Dose", schritte: ["Nimm eine leere Dose, bei der der Deckel schon abgenommen ist.", "Spanne zuerst Pergamentpapier über die offene Seite.", "Bitte danach einen Erwachsenen, in den Boden der Dose ein winziges Loch zu schlagen.", "Wickle zum Schluss schwarzes Papier um die Dose, damit kein Licht seitlich eindringt.", "Halte das Loch zu einer hellen Lampe und schau auf das Pergamentpapier."] },
];

/** Reihenfolge mit gleichrangigen Schritten (z. B. beide Enden der Röhre verschließen) und Hinweis auf den ersten falschen Platz */
function ordnenBau(rng: Rng, schritte: string[], gleichrangig?: number[][]) {
  let o = ordnen(rng, schritte, "vom ersten bis zum letzten Schritt", gleichrangig);
  for (let i = 0; i < 30 && !o.answer.some((a, k) => a !== k); i++) o = ordnen(rng, schritte, "vom ersten bis zum letzten Schritt", gleichrangig);
  const n = schritte.length;
  const placeHints = schritte.map((_, i) => (i === 0 ? "Womit fängt der Bau an? Was brauchst du als Erstes?" : i === n - 1 ? "Was tust du erst ganz zum Schluss, wenn alles gebaut ist?" : `An Platz ${i + 1} passt noch nicht der richtige Schritt. Was muss davor schon fertig sein?`));
  return { ...o, placeHints };
}

function lochBau(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const marken = optikbild({ motiv: "lochkamera", marken: true, loch: pick(rng, ["klein", "mittel"] as const) });
    const rechts = shuffled(rng, TEILE_AUFGABE);
    const zuo = step("Welche Aufgabe hat welches Teil der Lochkamera? Ordne zu.", [marken, { t: "match", left: ["Teil A", "Teil B", "Teil C"], right: rechts, answer: [rechts.indexOf(TEILE_AUFGABE[0]!), rechts.indexOf(TEILE_AUFGABE[1]!), rechts.indexOf(TEILE_AUFGABE[2]!)], mistakes: TEIL_GRUND.flatMap((message, left) => rechts.flatMap((_, right) => (right === rechts.indexOf(TEILE_AUFGABE[left]!) ? [] : [{ left, right, message }]))) }],
      "Schau auf das Bild: Wo ist die Schachtel, wo das Loch, wo der Schirm? Überlege dann, was jedes Teil tut.", "A ist die Schachtel: Sie lässt kein Licht von außen herein. B ist das Loch: Es lässt nur dünne Lichtbündel herein. C ist das Pergamentpapier: Es fängt das Bild auf.");
    const fs = fragen(rng, BAU_FRAGEN, 1);
    return aufgabe("So ist eine Lochkamera gebaut.", [zuo, ...fs], "lochbau 1 " + rechts.join() + (marken as { loch?: string }).loch + fs.map((x) => x.instruction).join());
  }
  if (level === 2) {
    const sy = sample(rng, Object.keys(BAU), 2);
    const ss = sy.map((k) => {
      const andere = sample(rng, Object.keys(BAU).filter((x) => x !== k), 2);
      const alle = shuffled(rng, [k, ...andere]);
      const mistakes = alle.flatMap((v, i) => (v === k ? [] : [{ option: i, message: `Bei Bau ${String.fromCharCode(65 + i)} würdest du etwas anderes sehen: ${BAU[v]!.symptom} Das passt nicht zu deiner Beobachtung.` }]));
      return step(`Du hast eine Lochkamera gebaut. Du beobachtest: ${BAU[k]!.symptom} Welcher Bau passt dazu?`, [{ t: "choice", options: alle.map((_, i) => String.fromCharCode(65 + i)), answer: [alle.indexOf(k)], cards: alle.map((v) => optikbild({ motiv: "lochkamera", ...BAU[v]!.motiv })), mistakes }],
        "Schau auf Loch, Seitenwände und Schirm.", BAU[k]!.erklaerung);
    });
    return aufgabe(null, ss, `lochbau 2 ${sy.join()} ${ss.map((s) => (s.content[0] as { options: string[] }).options.join()).join()}`);
  }
  const anl = pick(rng, BAUANLEITUNGEN);
  const o = step(`Du baust eine Lochkamera (Material: ${anl.kiste}). Bringe die Schritte in die richtige Reihenfolge.`, [ordnenBau(rng, anl.schritte, anl.gleichrangig)],
    "Erst die Teile, dann das Loch, zuletzt der Versuch.", anl.schritte.map((s, i) => `${i + 1}. ${s}`).join("\n"));
  const mitAlufolie = anl.schritte.some((x) => x.includes("Alufolie"));
  const fs = fragen(rng, mitAlufolie ? BAU_FRAGEN_3 : BAU_FRAGEN_3.filter((f) => f !== BAU_FRAGEN_3[1]), 1);
  return aufgabe(null, [o, ...fs], `lochbau 3 ${anl.kiste} ${fs[0]!.instruction}`);
}

// ---------------------------------------------------------------------------

export const phy5OptikLochBlocks: BlockDef[] = [
  block("optik-loch-konstruktion", lochKonstruktion),
  block("optik-loch-groesse", lochGroesse),
  block("optik-loch-bau", lochBau),
];
