// Physik 5, Kapitel 1.2 „Magnetfeld“ (Katalog JG05-06): magnet-feldlinien (Bild wählen, Richtung setzen, Kompassnadeln drehen: vorhandenes Format feldlinien)
// und magnet-staerke-abstand (Abstandsversuch mit Regler: Büroklammern bleiben hängen; Szene t: "magnetszene"). Rein qualitativ, keine Formeln.
import type { BlockDef, Content, FeldQuelle, Level, Rng } from "../types";
import { bildGap, kompassGap, richtungGap } from "../physik/feldcheck";
import { nadelPlaetze } from "../physik/feldGeo";
import { KLAMMERN_ZAHL, klammernBei } from "../physik/magnetszene";
import { zahlGap } from "../physik/formatkit";
import { aufgabe, block, magnet, magnetBild, pick, sample, shuffled, step, vorhersageSchritte, wahl, type Gen } from "./phy5-kit";

// ---------------------------------------------------------------------------
// magnet-feldlinien: Magnetfeld mit Feldlinien und Kompassnadeln

// Die Regel erscheint nur in Rückmeldungen nach einem Fehler: als Denkfrage, nie als fertige Regel.
const NORD_REGEL = "Prüfe noch einmal: An welchem Pol beginnen die Feldlinien außen, und an welchem enden sie?";
const PFEIL_REGEL = "Schau auf die Pfeile an den Polen: Laufen die Linien dort auf den Pol zu oder von ihm weg?";
const ALT_PAAR_REGEL = "Schau auf die beiden Pole in der Mitte. Was passiert dort mit den Linien?";
const NADEL_REGEL = "Welchen Pol des Magneten sucht der rote Nordpol der Nadel?";
const BILD_REGEL = "Wo beginnen und wo enden die Feldlinien eines Stabmagneten?";
const stab = (nord: "links" | "rechts"): Extract<FeldQuelle, { art: "stab" }> => ({ art: "stab", nord });
const huf = (nord: "links" | "rechts"): Extract<FeldQuelle, { art: "hufeisen" }> => ({ art: "hufeisen", nord });
const seite = (rng: Rng): "links" | "rechts" => (rng() < 0.5 ? "links" : "rechts");
/** alt = die Lücke mit der früheren Regel: nur der Wortlaut der Rückmeldung wurde verbessert, der Fingerabdruck bleibt */
const feld = (draw: ReturnType<typeof bildGap>, quelle?: FeldQuelle, alt?: ReturnType<typeof bildGap>): Content => ({ t: "feldlinien", ...(quelle ? { quelle } : {}), draw, ...(alt ? { keyAs: [{ t: "feldlinien", ...(quelle ? { quelle } : {}), draw: alt }] } : {}) });
const ALT_NORD = "Außerhalb des Magneten laufen die Feldlinien vom Nordpol zum Südpol. Der rote Nordpol der Nadel zeigt in diese Richtung.";

const PAAR_ART: Record<"SN" | "NS" | "NN" | "SS", { ungleich: boolean; text: string }> = {
  SN: { ungleich: true, text: "Links liegt ein Südpol, rechts ein Nordpol. Die Feldlinien laufen vom Nordpol zum Südpol." },
  NS: { ungleich: true, text: "Links liegt ein Nordpol, rechts ein Südpol. Die Feldlinien laufen vom Nordpol zum Südpol." },
  NN: { ungleich: false, text: "Links und rechts liegen zwei Nordpole. Die Feldlinien weichen einander aus." },
  SS: { ungleich: false, text: "Links und rechts liegen zwei Südpole. Die Feldlinien weichen einander aus." },
};

/** Fragen zu Dichte und Richtung der Feldlinien (Stufe 2) */
const FELD_FRAGEN: { frage: string; richtig: string; falsch: { text: string; grund: string }[]; hint: string }[] = [
  { frage: "Wo liegen die Feldlinien am dichtesten?", richtig: "An den Polen.",
    falsch: [{ text: "In der Mitte des Magneten.", grund: "Schau auf das Bild: Wo liegen die Linien eng beieinander?" }, { text: "Weit weg vom Magneten.", grund: "Wie liegen die Linien weit weg vom Magneten, eng oder weit auseinander?" }],
    hint: "Schau dir an, wo die Linien eng und wo sie weit auseinanderliegen." },
  { frage: "Was bedeutet es, wenn die Feldlinien weit auseinanderliegen?", richtig: "Dort ist das Magnetfeld schwächer.",
    falsch: [{ text: "Dort ist das Magnetfeld stärker.", grund: "Schau auf das Bild: Wo ist das Feld am stärksten, und wie liegen die Linien dort?" }, { text: "Dort gibt es keinen Magneten mehr.", grund: "Hört das Magnetfeld an einer bestimmten Stelle plötzlich auf?" }],
    hint: "Vergleiche eine Stelle mit eng liegenden Linien mit einer Stelle, an der sie weit auseinanderliegen." },
  { frage: "Woran richtet sich eine Kompassnadel in der Nähe eines Magneten aus?", richtig: "An den Feldlinien des Magneten.",
    falsch: [{ text: "Nur an der Himmelsrichtung Norden.", grund: "Nahe am Magneten ist sein Feld stärker als das der Erde. Wonach richtet sich die Nadel dann?" }, { text: "An dem Ort, an dem der Magnet liegt.", grund: "Zeigt die Nadel auf einen Ort oder in eine Richtung?" }],
    hint: "Welche Richtung zeigt eine Nadel an der Stelle, an der sie liegt?" },
  { frage: "Wo ist das Magnetfeld besonders stark?", richtig: "Dicht an den Polen.",
    falsch: [{ text: "Weit weg vom Magneten.", grund: "Wie liegen die Linien weit weg vom Magneten, eng oder weit auseinander? Was heißt das für das Feld?" }, { text: "Überall gleich stark.", grund: "Liegen die Linien im Bild überall gleich eng? Was heißt das für das Feld?" }],
    hint: "Wo liegen die Linien im Bild besonders eng beieinander?" },
  { frage: "Wo ist das Magnetfeld besonders schwach?", richtig: "Weit weg vom Magneten.",
    falsch: [{ text: "Dicht an den Polen.", grund: "Wie liegen die Linien an den Polen, eng oder weit auseinander? Was heißt das für das Feld?" }, { text: "Überall gleich schwach.", grund: "Liegen die Linien im Bild überall gleich weit auseinander? Was heißt das für das Feld?" }],
    hint: "Wo liegen die Linien im Bild weit auseinander?" },
  { frage: "Was zeigt dir eine Feldlinie an einer Stelle?", richtig: "Die Richtung einer Kompassnadel an dieser Stelle.",
    falsch: [{ text: "Den Weg, auf dem eine Büroklammer zum Magneten fliegt.", grund: "Fliegt eine Büroklammer entlang der Linien? Was zeigt dir eine Kompassnadel an?" }, { text: "Die Stelle, an der der Magnet aufhört.", grund: "Hört der Magnet dort auf, wo eine Linie verläuft? Wohin zeigt der Pfeil an der Linie?" }],
    hint: "Denk an die Kompassnadel in der Nähe eines Magneten. In welche Richtung zeigt sie?" },
];

function magnetFeldlinien(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const nord = seite(rng);
    const richtig = stab(nord);
    const bilder = shuffled(rng, [richtig, huf(seite(rng)), { art: "erde" } as FeldQuelle]);
    const plaetze = sample(rng, nadelPlaetze(richtig), 2);
    return aufgabe("Ein Magnet hat ein Magnetfeld. Man kann es mit Feldlinien zeichnen.", [
      step("Welches Bild zeigt die Feldlinien dieses Stabmagneten?", [magnetBild([magnet(nord === "links")], { caption: "ein Stabmagnet" }), feld(bildGap(bilder, bilder.indexOf(richtig), BILD_REGEL), undefined, bildGap(bilder, bilder.indexOf(richtig), ALT_NORD))],
        "Die Feldlinien laufen außen von einem Pol des Stabmagneten zum anderen. Welche Form passt zu einem Stab?", "Beim Stabmagneten laufen die Feldlinien in Bögen vom Nordpol außen herum zum Südpol."),
      step("Mit Kompassnadeln kannst du das Feld untersuchen. Dreh jede Nadel so, dass ihr roter Nordpol in Richtung der Feldlinien zeigt.", [feld(kompassGap(richtig, plaetze, NADEL_REGEL), richtig, kompassGap(richtig, plaetze, ALT_NORD))],
        "Antippen dreht die Nadel, auch Ziehen geht. Welchen Pol des Magneten sucht der rote Nordpol der Nadel?", "Die Nadeln legen sich entlang der Feldlinien. Ihr roter Nordpol zeigt vom Nordpol des Magneten weg zum Südpol hin."),
    ], `feld 1 ${nord}`);
  }
  if (level === 2) {
    const q = pick(rng, [stab("links"), stab("rechts"), huf("links"), huf("rechts")]);
    const f = pick(rng, FELD_FRAGEN);
    const marken = pick(rng, [2, 3]);
    return aufgabe("Dieses Bild zeigt die Feldlinien eines Magneten. Die Pfeile fehlen noch.", [
      step("Tippe die Fragezeichen an, bis der Pfeil in die Richtung der Feldlinie zeigt.", [feld(richtungGap(q, marken, NORD_REGEL), q, richtungGap(q, marken, ALT_NORD))],
        "Außen laufen die Feldlinien vom Nordpol zum Südpol. Such zuerst den roten Nordpol.", "Die Pfeile zeigen außen vom Nordpol zum Südpol."),
      step(f.frage, [{ t: "feldlinien", quelle: q }, wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    ], `feld 2 ${q.art} ${f.frage} ${marken}`);
  }
  // Stufe 3: zwei Magnete, Bild wählen, Nadeln drehen, Folgerung
  const mitte = pick(rng, ["SN", "NS", "NN", "SS"] as const);
  const q: FeldQuelle = { art: "paar", mitte };
  const andere = (["SN", "NS", "NN", "SS"] as const).filter((m) => PAAR_ART[m].ungleich !== PAAR_ART[mitte].ungleich);
  const bilder = shuffled(rng, [q, { art: "paar", mitte: pick(rng, andere) } as FeldQuelle, { art: "paar", mitte, umgekehrt: true } as FeldQuelle & { umgekehrt: boolean }]) as (FeldQuelle & { umgekehrt?: boolean })[];
  const richtig = bilder.findIndex((b) => b.art === "paar" && b.mitte === mitte && !b.umgekehrt);
  const links = mitte[0] === "S", rechts = mitte[1] === "N"; // nordLinks je Magnet
  const intro = pick(rng, ["Zwei Stabmagnete liegen in einer Reihe, mit etwas Abstand.", "Du legst zwei Stabmagnete nebeneinander. Zwischen ihnen bleibt eine Lücke.", "Zwei Magnete liegen mit den Polen einander zugewandt auf dem Tisch."]);
  const plaetze = shuffled(rng, nadelPlaetze(q)).slice(0, 3);
  const art = PAAR_ART[mitte];
  return aufgabe(intro, [
    step("Welches Bild zeigt das Magnetfeld der beiden Magnete?", [magnetBild([magnet(links), magnet(rechts)], { caption: "so liegen die Magnete" }), feld(bildGap(bilder, richtig, PFEIL_REGEL), undefined, bildGap(bilder, richtig, ALT_PAAR_REGEL))],
      "Schau auf die beiden Pole in der Mitte. Ziehen sie sich an oder stoßen sie sich ab? Und in welche Richtung zeigen die Pfeile?", art.text),
    step("Dreh die Nadeln so, dass ihr roter Nordpol in Richtung der Feldlinien zeigt.", [feld(kompassGap(q, plaetze, NADEL_REGEL), q)],
      "An jeder Stelle zeigt die Nadel in Richtung der Feldlinie. Welchen Pol sucht der Nordpol der Nadel?", "Die Nadeln zeigen, wie die Feldlinien an ihrem Ort verlaufen."),
    step("Du drehst einen der beiden Magnete um, sodass seine Pole die Plätze tauschen. Was geschieht dann zwischen den beiden Magneten?", [wahl(rng, art.ungleich
      ? "Sie stoßen sich ab."
      : "Sie ziehen sich an.", art.ungleich
      ? [{ text: "Sie ziehen sich weiter an.", grund: "Vorher zogen sich die Magnete an. Haben sich die Pole in der Mitte durch das Umdrehen geändert?" }, { text: "Sie ziehen sich nur schwächer an.", grund: "Die Magnete bleiben gleich stark. Was ändert sich beim Umdrehen an den Polen in der Mitte?" }]
      : [{ text: "Sie stoßen sich weiter ab.", grund: "Vorher stießen sich die Magnete ab. Haben sich die Pole in der Mitte durch das Umdrehen geändert?" }, { text: "Sie stoßen sich nur schwächer ab.", grund: "Die Magnete bleiben gleich stark. Was ändert sich beim Umdrehen an den Polen in der Mitte?" }])],
      "Welche beiden Pole liegen sich nach dem Umdrehen gegenüber?", art.ungleich ? "Nach dem Umdrehen liegen sich gleiche Pole gegenüber: Die Magnete stoßen sich ab." : "Nach dem Umdrehen liegen sich verschiedene Pole gegenüber: Die Magnete ziehen sich an."),
  ], `feld 3 ${mitte} ${intro}`);
}

// ---------------------------------------------------------------------------
// magnet-staerke-abstand: je näher, desto stärker (Abstandsregler, Büroklammern bleiben hängen)

const abstandBild = (staerke: number, abstand: number, extra: { regler?: boolean; vergleich?: number; caption?: string } = {}): Content => ({
  t: "magnetszene", szene: { art: "abstand", staerke, abstand, ...(extra.regler ? { regler: true } : {}), ...(extra.vergleich !== undefined ? { vergleich: extra.vergleich } : {}) }, ...(extra.caption ? { caption: extra.caption } : {}),
});

const AUSPROBIEREN = "Probiere es selbst aus: Ziehe den Magneten nach oben oder unten oder schiebe den Regler.";

const ABSTAND_VERMUTUNGEN: { frage: string; vermutungen: string[]; richtig: number; beobachtung: string }[] = [
  { frage: "Du ziehst den Magneten langsam von den Büroklammern weg. Wie viele bleiben hängen?", vermutungen: ["Es bleiben immer mehr hängen.", "Es bleiben immer weniger hängen.", "Es bleiben immer gleich viele hängen."], richtig: 1, beobachtung: "Je weiter der Magnet weg ist, desto weniger Büroklammern bleiben hängen." },
  { frage: "Du schiebst den Magneten langsam näher an die Büroklammern heran. Wie viele hängen dann am Magneten?", vermutungen: ["Es hängen immer mehr daran.", "Es hängen immer weniger daran.", "Es hängen immer gleich viele daran."], richtig: 0, beobachtung: "Je näher der Magnet kommt, desto mehr Büroklammern hängen an ihm." },
  { frage: "Wo hält der Magnet die meisten Büroklammern fest?", vermutungen: ["ganz nah an den Büroklammern", "bei 3 cm Abstand", "bei 6 cm Abstand"], richtig: 0, beobachtung: "Ganz nah an den Büroklammern hält der Magnet die meisten fest." },
  { frage: "Hält der Magnet bei 6 cm Abstand noch Büroklammern fest?", vermutungen: ["Ja, einige.", "Nein, keine mehr."], richtig: 1, beobachtung: "Bei 6 cm Abstand wirkt der Magnet auf die Büroklammern zu schwach. Keine bleibt hängen." },
];

/** Je-desto-Sätze mit einer Lücke (eigener Gegenstand, nicht der Satz aus der Beobachtung); beide Lücken getrennt abzufragen würde richtige Paare falsch werten */
const JE_DESTO: { vor: string; nach: string; richtig: string; falsch: string }[] = [
  { vor: "Je näher eine Büroklammer am Magneten liegt, desto ", nach: " wird sie angezogen.", richtig: "stärker", falsch: "schwächer" },
  { vor: "Je weiter ein Eisennagel vom Magneten entfernt ist, desto ", nach: " wirkt der Magnet auf ihn.", richtig: "schwächer", falsch: "stärker" },
  { vor: "Je größer der Abstand zwischen Magnet und Eisenfeilspänen ist, desto ", nach: " Späne bleiben am Magneten hängen.", richtig: "weniger", falsch: "mehr" },
  { vor: "Je kleiner der Abstand zwischen Magnet und Stecknadeln ist, desto ", nach: " Stecknadeln hängen am Magneten.", richtig: "mehr", falsch: "weniger" },
];

/** Anwendungen des Zusammenhangs in neuer Lage (nicht nur Je-desto-Sätze abschreiben) */
const ANWENDUNGEN: { frage: string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  { frage: "Du willst mit einem Magneten möglichst viele Stecknadeln aus einer Dose holen. Wie hältst du ihn?", richtig: "Dicht über die Stecknadeln.",
    falsch: [{ text: "So hoch, wie dein Arm reicht.", grund: "Wo hat der Magnet in deinem Versuch die meisten Büroklammern gehalten?" }, { text: "Das ist egal, der Abstand ändert nichts.", grund: "Blieb im Versuch die Zahl der hängenden Büroklammern immer gleich?" }] },
  { frage: "Ein Magnet hält eine Schranktür zu. Öffnet sich die Tür einen Spalt, fällt sie von selbst auf. Woran liegt das?", richtig: "Der Abstand wird größer, der Magnet wirkt schwächer.",
    falsch: [{ text: "Der Magnet wird kleiner, wenn die Tür sich bewegt.", grund: "Verändert sich der Magnet selbst, wenn sich die Tür bewegt?" }, { text: "Die Tür wird schwerer, wenn sie sich öffnet.", grund: "Ändert sich das Gewicht der Tür, wenn sie sich bewegt?" }] },
];

function selectTeil(rng: Rng, richtig: string, falsch: string) {
  const o = shuffled(rng, [richtig, falsch]);
  return { gap: "select" as const, options: o, answer: o.indexOf(richtig) };
}

function magnetAbstandStufe1(rng: Rng): Gen {
  const v = pick(rng, ABSTAND_VERMUTUNGEN);
  const staerke = pick(rng, [8, 9, 10, 11, 12]);
  const start = pick(rng, [2, 3, 4]);
  const steps = vorhersageSchritte({
    frage: v.frage,
    situation: [abstandBild(staerke, start, { caption: "so beginnt der Versuch" })],
    vermutungen: v.vermutungen, richtig: v.richtig, beobachtung: v.beobachtung,
    beobachtungBild: [abstandBild(staerke, start, { regler: true, caption: AUSPROBIEREN })],
    warum: "Was ändert sich mit dem Abstand?",
    erklaerung: wahl(rng, "Wie stark der Magnet wirkt.", [
      { text: "Wie groß der Magnet ist.", grund: "Hat sich der Magnet auf dem Bild verändert, als du ihn bewegt hast, oder nur sein Abstand?" },
      { text: "Wie schwer die Büroklammern sind.", grund: "Hast du etwas an den Büroklammern verändert oder nur den Magneten bewegt?" },
      { text: "Ob der Magnet die Büroklammern berührt.", grund: "Hingen auch Büroklammern am Magneten, die er gar nicht berührt hat?" },
    ]),
    hint: "Probiere es mit dem Regler aus und zähle jedes Mal die hängenden Büroklammern.",
    explanation: "Die Wirkung eines Magneten wird mit dem Abstand schwächer: Je näher, desto stärker.",
  });
  if (rng() < 0.4) {
    const an = pick(rng, ANWENDUNGEN);
    return aufgabe("Versuch: Ein Magnet wird über zwölf Büroklammern gehalten.", [
      ...steps,
      step(an.frage, [wahl(rng, an.richtig, an.falsch)], "Denk an deinen Versuch: Wann wirkte der Magnet am stärksten?", an.richtig),
    ], `abstand 1 ${v.frage} ${staerke} ${start} ${an.frage}`);
  }
  const j = pick(rng, JE_DESTO);
  const parts = [j.vor, selectTeil(rng, j.richtig, j.falsch), j.nach];
  return aufgabe("Versuch: Ein Magnet wird über zwölf Büroklammern gehalten.", [
    ...steps,
    step("Ein anderer Versuch, derselbe Zusammenhang. Ergänze den Je-desto-Satz.", [{ t: "text", parts }], "Denk an deinen Versuch: Wann wirkte der Magnet am stärksten?", `${j.vor}${j.richtig}${j.nach}`),
  ], `abstand 1 ${v.frage} ${staerke} ${start} ${j.nach}`);
}

function magnetAbstandStufe2(rng: Rng): Gen {
  const staerke = pick(rng, [8, 9, 10, 11, 12]);
  const ziel = pick(rng, [1, 2, 3, 4]);
  const n = klammernBei(staerke, ziel);
  const start = pick(rng, [0, 5, 6].filter((d) => d !== ziel));
  // typische Fehlwerte: Anzahl in der Anfangsstellung, alle Büroklammern, die auf dem Tisch liegenden
  const fehlerWerte: { wert: number; frage: string }[] = [];
  for (const f of [
    { wert: klammernBei(staerke, start), frage: "Hast du den Magneten auf den verlangten Abstand gestellt? Zähle bei diesem Abstand, nicht in der Anfangsstellung." },
    { wert: KLAMMERN_ZAHL, frage: "Zähle nur die Büroklammern, die am Magneten hängen. Liegen nicht auch welche auf dem Tisch?" },
    { wert: KLAMMERN_ZAHL - n, frage: "Zählst du die Büroklammern am Magneten oder die, die auf dem Tisch liegen?" },
  ]) if (f.wert !== n && !fehlerWerte.some((g) => g.wert === f.wert)) fehlerWerte.push(f);
  const ablesen = step(`Stelle den Magneten auf ${ziel} cm Abstand. Zähle die Büroklammern, die am Magneten hängen.`, [
    abstandBild(staerke, start, { regler: true, caption: "Ziehe den Magneten oder schiebe den Regler." }),
    { t: "text", parts: [`Bei ${ziel} cm Abstand hängen `, zahlGap(n, { fehler: fehlerWerte }), " Büroklammern am Magneten."] },
  ], "Stelle den Regler genau auf den Abstand. Dann zählst du die Büroklammern, die am Magneten hängen und nicht auf dem Tisch liegen.", `Bei ${ziel} cm hängen ${n} Büroklammern am Magneten. Stelle dazu den Regler auf ${ziel} cm und zähle die Büroklammern, die am Magneten hängen.`);

  const abstaende = [0, 1, 2, 3, 4, 5];
  const werte = abstaende.map((d) => klammernBei(staerke, d));
  const tab: Content = { t: "table", head: [["Abstand zum Magneten"], ["hängende Büroklammern"]], rows: abstaende.map((d, i) => [[`${d} cm`], [String(werte[i])]]) };
  const aussage = step("Welche Aussage passt zur Messreihe?", [tab, wahl(rng, "Je größer der Abstand, desto weniger Büroklammern hängen am Magneten.", [
    { text: "Je größer der Abstand, desto mehr Büroklammern hängen am Magneten.", grund: "Werden die Zahlen in der rechten Spalte von oben nach unten größer oder kleiner?" },
    { text: "Der Abstand spielt keine Rolle.", grund: "Sind alle Zahlen in der rechten Spalte gleich?" },
    { text: `Bei 0 cm hängen die wenigsten Büroklammern.`, grund: `Bei 0 cm hängen ${werte[0]} Büroklammern. Ist das die kleinste Zahl in der Spalte?` },
  ])], "Lies die rechte Spalte von oben nach unten und vergleiche die erste mit der letzten Zahl.", "Mit wachsendem Abstand nimmt die Zahl der hängenden Büroklammern ab.");

  // Lücke in der Messreihe: Zahl zwischen den Nachbarn wählen
  // Schritt 3 nutzt einen anderen Magneten mit eigener Messreihe: Die Zahlen aus Schritt 1 und 2 stehen nicht darüber.
  const staerke2 = pick(rng, [4, 5, 6, 7]);
  const werte2 = abstaende.map((d) => klammernBei(staerke2, d));
  const luecke = pick(rng, [1, 2, 3].filter((d) => werte2[d - 1]! > werte2[d]! && werte2[d]! > werte2[d + 1]!));
  const ergebnis = werte2[luecke]!, davor = werte2[luecke - 1]!, danach = werte2[luecke + 1]!;
  const falschGross = davor + pick(rng, [1, 2]);
  const falschKlein = Math.max(0, danach - 1);
  const zeilen = abstaende.slice(0, 5).map((d, i) => [[`${d} cm`], [d === luecke ? "?" : String(werte2[i])]]);
  const fehlt = step(`Ein schwächerer Magnet wird in denselben Abständen geprüft. Bei ${luecke} cm ist die Zahl in der Messreihe verschmiert. Welche Zahl passt?`, [
    { t: "table", head: [["Abstand zum Magneten"], ["hängende Büroklammern"]], rows: zeilen },
    wahl(rng, String(ergebnis), [
      { text: String(falschGross), grund: `Bei ${luecke - 1} cm hängen schon ${davor}. Weiter weg können es nicht mehr werden.` },
      ...(falschKlein < danach ? [{ text: String(falschKlein), grund: `Bei ${luecke + 1} cm hängen noch ${danach}. Näher am Magneten müssen es mindestens so viele sein.` }] : []),
    ]),
  ], "Die Zahl muss kleiner sein als die Zahl darüber und größer als die Zahl darunter.", `Bei ${luecke} cm hängen ${ergebnis} Büroklammern: weniger als bei ${luecke - 1} cm und mehr als bei ${luecke + 1} cm.`);
  return aufgabe("Versuch: Ein Magnet wird in verschiedenen Abständen über zwölf Büroklammern gehalten.", [ablesen, aussage, fehlt], `abstand 2 ${staerke} ${ziel} ${luecke} ${staerke2}`);
}

const FAIR_PLAENE: { frage: (a: string, b: string) => string; richtig: string; falsch: { text: string; grund: string }[] }[] = [
  {
    frage: () => "Du willst herausfinden, welcher von zwei Magneten stärker ist. Wie gehst du vor?",
    richtig: "Gleicher Abstand, gleich viele gleiche Büroklammern, nur der Magnet wechselt.",
    falsch: [
      { text: "Den einen Magneten nah und den anderen weit weg halten und zählen.", grund: "Wenn ein Magnet nah und der andere weit weg ist: Woran liegt dann der Unterschied?" },
      { text: "Für jeden Magneten andere Gegenstände nehmen und zählen, was hängt.", grund: "Der eine Magnet hebt vielleicht leichtere Gegenstände. Kann man die Magnete dann vergleichen?" },
    ],
  },
  {
    frage: (a, b) => `Ben hält Magnet ${a} direkt auf die Büroklammern und Magnet ${b} fünf Zentimeter darüber. Unter beiden liegen gleich viele Büroklammern. Dann sagt er, Magnet ${a} sei stärker. Was ist an seinem Versuch nicht fair?`,
    richtig: "Der Abstand ist nicht gleich.",
    falsch: [
      { text: "Die Büroklammern waren verschieden groß.", grund: "Davon steht nichts im Text. Achte darauf, was Ben bei den beiden Magneten verschieden gemacht hat." },
      { text: "Er hat nur einmal gezählt.", grund: "Einmal zählen reicht für diesen Vergleich. Achte darauf, wie Ben die Magnete gehalten hat." },
    ],
  },
  {
    frage: (a, b) => `Lena hält Magnet ${a} und Magnet ${b} gleich nah. Unter Magnet ${a} liegen Büroklammern, unter Magnet ${b} kleine Stecknadeln. Was ist an ihrem Versuch nicht fair?`,
    richtig: "Die Gegenstände sind verschieden.",
    falsch: [
      { text: "Die Magnete sind gleich weit weg.", grund: "Gleicher Abstand ist bei einem fairen Vergleich richtig. Der Fehler liegt woanders." },
      { text: "Es liegen zu wenige Gegenstände da.", grund: "Davon steht nichts im Text. Achte darauf, was unter den beiden Magneten liegt." },
    ],
  },
  {
    frage: () => "Zwei Magnete sollen fair verglichen werden. Was darf sich bei diesem Versuch ändern?",
    richtig: "Nur der Magnet wird gewechselt.",
    falsch: [
      { text: "Der Magnet und der Abstand werden gewechselt.", grund: "Wenn sich der Magnet und der Abstand ändern: Woran liegt dann der Unterschied?" },
      { text: "Der Abstand und die Gegenstände werden gewechselt.", grund: "Wenn sich der Abstand und die Gegenstände ändern: Weißt du dann, ob der Magnet den Unterschied macht?" },
    ],
  },
];

function magnetAbstandStufe3(rng: Rng): Gen {
  const stark = pick(rng, [10, 11, 12]), schwach = pick(rng, [4, 5, 6]);
  const aStark = rng() < 0.5;
  const sA = aStark ? stark : schwach, sB = aStark ? schwach : stark;
  const start = 6;
  const probe = step("Probiere aus: Welcher Magnet ist stärker?", [abstandBild(sA, start, { regler: true, vergleich: sB, caption: "Beide Magnete sind gleich weit von ihren Büroklammern entfernt. Ziehe einen Magneten oder schiebe den Regler." }),
    { t: "choice", options: ["Magnet A", "Magnet B", "Beide sind gleich stark."], answer: [aStark ? 0 : 1], mistakes: [{ option: aStark ? 1 : 0, message: "Schiebe beide Magnete auf denselben Abstand. An welchem hängen dann mehr Büroklammern?" }, { option: 2, message: "Hängen bei gleichem Abstand an beiden Magneten gleich viele Büroklammern?" }] }],
    "Beide Magnete haben immer denselben Abstand. Bei welchem hängen mehr Büroklammern?", `Magnet ${aStark ? "A" : "B"} ist stärker: Bei gleichem Abstand hängen mehr Büroklammern an ihm.`);
  const plan = pick(rng, FAIR_PLAENE);
  const [a, b] = rng() < 0.5 ? ["A", "B"] : ["B", "A"];
  const fair = step(plan.frage(a, b), [wahl(rng, plan.richtig, plan.falsch)], "Was soll bei einem fairen Vergleich gleich bleiben? Und was darf sich ändern?", plan.richtig);
  return aufgabe("Versuch: Zwei Magnete sollen verglichen werden.", [probe, fair], `abstand 3 ${sA} ${sB} ${start} ${plan.richtig}`);
}

// ---------------------------------------------------------------------------

export const phy5MagnetFeldBlocks: BlockDef[] = [
  block("magnet-feldlinien", magnetFeldlinien),
  block("magnet-staerke-abstand", (level, rng) => (level === 1 ? magnetAbstandStufe1(rng) : level === 2 ? magnetAbstandStufe2(rng) : magnetAbstandStufe3(rng))),
];

