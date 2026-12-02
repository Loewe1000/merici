// Physik 7, Abschnitt 1.8, Übung haus-verbrauch-fachsprache „Energieverbrauch“ physikalisch: Energie wird nicht verbraucht, sondern umgewandelt und an die Umgebung abgegeben.
// Stufe 1 richtige Aussage im Klassenchat wählen, Stufe 2 Aussage verbessern, Stufe 3 wer hat recht und warum.
// Alltagswörter („verbraucht“, „geht verloren“) stehen nur in Sprechblasen; alle anderen Texte nutzen die Fachsprache.
import type { BlockDef, Content, EnergyForm, Level, Rng } from "../types";
import { E, cap, listWords } from "./util-energie";
import { aufgabe, block, bubble, dreiNamen, mehrfachC, pick, sample, shuffled, step, text, wahlC, type FalschC, type Gen, type MehrC } from "./phy7-haus-kit";

interface Geraet { n: string; art: "Der" | "Die" | "Das"; im: string; ein: EnergyForm; aus: EnergyForm[] }
const G = (art: Geraet["art"], n: string, im: string, ein: EnergyForm, aus: EnergyForm[]): Geraet => ({ art, n, im, ein, aus });
const GERAETE: Geraet[] = [
  G("Der", "Fernseher", "im Fernseher", "elektrisch", ["strahlung", "schall", "thermisch"]),
  G("Die", "LED-Lampe", "in der LED-Lampe", "elektrisch", ["strahlung", "thermisch"]),
  G("Der", "Wasserkocher", "im Wasserkocher", "elektrisch", ["thermisch"]),
  G("Die", "Herdplatte", "in der Herdplatte", "elektrisch", ["thermisch"]),
  G("Der", "Föhn", "im Föhn", "elektrisch", ["thermisch", "bewegung", "schall"]),
  G("Der", "Staubsauger", "im Staubsauger", "elektrisch", ["bewegung", "schall", "thermisch"]),
  G("Die", "Waschmaschine", "in der Waschmaschine", "elektrisch", ["bewegung", "thermisch", "schall"]),
  G("Das", "Radio", "im Radio", "elektrisch", ["schall", "thermisch"]),
  G("Der", "Ventilator", "im Ventilator", "elektrisch", ["bewegung", "thermisch"]),
  G("Die", "Gasheizung", "in der Gasheizung", "chemisch", ["thermisch"]),
  G("Der", "Toaster", "im Toaster", "elektrisch", ["thermisch", "strahlung"]),
  G("Der", "Holzofen", "im Holzofen", "chemisch", ["thermisch", "strahlung"]),
];
const NICHT_HINWEIS: Partial<Record<EnergyForm, string>> = {
  hoehe: "Dabei wird nichts angehoben.", spann: "Dabei wird nichts gespannt oder gedehnt.", kern: "Dabei werden keine Atomkerne gespalten.", chemisch: "Dabei wird nichts verbrannt und kein Stoff chemisch umgesetzt.",
};

type Fehl = "verbraucht" | "weg" | "erzeugt" | "speichert";
const FEHL: Fehl[] = ["verbraucht", "weg", "erzeugt", "speichert"];

const richtigSatz = (g: Geraet) => `${g.art} ${g.n} wandelt ${E(g.ein)} in ${listWords(g.aus.map(E))} um.`;
/** falsche Aussage mit Alltagswörtern (nur für Sprechblasen) */
function falschSatz(g: Geraet, f: Fehl): string {
  const ein = E(g.ein);
  switch (f) {
    case "verbraucht": return `${g.art} ${g.n} verbraucht ${ein}, danach ist sie aufgebraucht.`;
    case "weg": return `Die ${ein} geht ${g.im} verloren.`;
    case "erzeugt": return `${g.art} ${g.n} erzeugt ${E(g.aus[0]!)}, die vorher gar nicht da war.`;
    case "speichert": return `${g.art} ${g.n} speichert die ${ein} und gibt sie nicht wieder her.`;
  }
}
function fehlMeldung(g: Geraet, f: Fehl): { message: string; code: string; tag: string } {
  const ein = E(g.ein);
  switch (f) {
    case "verbraucht": return { message: `Energie wird nicht aufgebraucht. ${g.art} ${g.n} wandelt ${ein} um, danach steckt die Energie in anderen Energiearten.`, code: "haus.aufgebraucht", tag: "Energie aufgebraucht" };
    case "weg": return { message: "Energie kann nicht einfach weg sein. Nach dem Umwandeln steckt sie in anderen Energiearten, zum Beispiel als thermische Energie in der Umgebung.", code: "haus.energie-weg", tag: "Energie weg" };
    case "erzeugt": return { message: `Energie wird nicht neu gemacht. ${g.art} ${g.n} bekommt die Energie als ${ein} und wandelt sie nur um.`, code: "haus.energie-erzeugt", tag: "Energie erzeugt" };
    case "speichert": return { message: `${g.art} ${g.n} ist kein Speicher. Die Energie fließt hindurch und wird umgewandelt.`, code: "haus.energie-gespeichert", tag: "Energie gespeichert" };
  }
}

// ---------------------------------------------------------------------------
// Stufe 1: drei Kinder, wer benutzt die Fachsprache richtig

function sprache1(rng: Rng): Gen {
  const g = pick(rng, GERAETE);
  const fehl = sample(rng, FEHL, 2);
  const namen = dreiNamen(rng);
  const saetze = shuffled(rng, [{ s: richtigSatz(g), f: null as Fehl | null }, ...fehl.map((f) => ({ s: falschSatz(g, f), f }))]);
  const rechts = saetze.findIndex((x) => x.f === null);
  const choice: Content = {
    t: "choice", options: namen.map((n) => `${n} benutzt die Fachsprache richtig`), answer: [rechts],
    mistakes: saetze.flatMap((x, option) => (x.f ? [{ option, ...fehlMeldung(g, x.f) }] : [])),
  };
  return aufgabe(null, [step("Tippe an, wer die Fachsprache aus dem Unterricht richtig benutzt.",
    [text(`Thema im Klassenchat: ${g.art} ${g.n} im Haushalt`), ...namen.map((n, i) => bubble(n, saetze[i]!.s)), choice],
    "Achte auf die Wörter für die Energie: Wird sie umgewandelt oder ist sie weg, neu gemacht oder aufgebraucht?",
    `${namen[rechts]} hat recht: ${richtigSatz(g)} Energie wird nur umgewandelt.`)], `fachsprache 1 ${g.n} ${fehl.join(",")}`);
}

// ---------------------------------------------------------------------------
// Stufe 2: Aussage verbessern, dann die Energiearten, die herauskommen

function sprache2(rng: Rng): Gen {
  const g = pick(rng, GERAETE);
  const f = pick(rng, FEHL);
  const [name] = dreiNamen(rng);
  const ein = E(g.ein);
  const wrong: FalschC[] = [
    { text: `${g.art} ${g.n} gibt die ${ein} unverändert an die Umgebung ab.`, grund: "Im Gerät wird die Energieart gewechselt. Aus der Energieart, die hineinfließt, werden andere Energiearten.", code: "haus.art-bleibt", tag: "Art bleibt gleich" },
    { text: `${g.art} ${g.n} wandelt ${ein} um, am Ende ist aber weniger Energie da als am Anfang.`, grund: "Die gesamte Energie ist am Ende genauso groß wie am Anfang. Nur die Energiearten ändern sich.", code: "haus.weniger-am-ende", tag: "weniger am Ende" },
    { text: `${g.art} ${g.n} wandelt ${ein} um, am Ende ist mehr Energie da als am Anfang.`, grund: "Es kann nicht mehr Energie da sein, als hineingeflossen ist. Die gesamte Energie bleibt gleich.", code: "haus.mehr-am-ende", tag: "mehr am Ende" },
    { text: `${g.art} ${g.n} speichert die ${ein} und gibt sie später auf einmal wieder ab.`, grund: "Das Gerät ist kein Speicher. Die Energie fließt hindurch und wird gleich umgewandelt.", code: "haus.energie-gespeichert", tag: "Energie gespeichert" },
  ];
  const richtig = `${g.art} ${g.n} wandelt ${ein} in ${listWords(g.aus.map(E))} um.`;
  const s1 = step(`Welche Aussage verbessert den Satz von ${name} so, dass die Fachsprache stimmt?`, [text(`Thema im Klassenchat: ${g.art} ${g.n} im Haushalt`), bubble(name!, falschSatz(g, f)), wahlC(rng, richtig, sample(rng, wrong, 3))],
    "Ersetze die Alltagswörter durch Fachwörter: Welche Energie geht hinein, in welche wird sie umgewandelt? Und bleibt die Gesamtenergie gleich?",
    richtig);
  // Energiearten, die herauskommen
  const haupt = g.aus.filter((a) => a !== "schall" || true);
  const distraktoren = (["hoehe", "spann", "kern", "chemisch"] as EnergyForm[]).filter((a) => a !== g.ein);
  const richtige: MehrC[] = haupt.map((a) => ({ text: cap(E(a)), grund: "Es kommt noch mehr heraus. Beobachte das Gerät: Leuchtet es, hört man es, wird es warm, bewegt sich etwas?", code: "haus.art-vergessen", tag: "Energieart vergessen" }));
  const falsche: MehrC[] = [
    { text: cap(E(g.ein)), grund: "Das ist die Energieart, die hineinfließt. Gefragt sind die Energiearten, die herauskommen.", code: "haus.eingang-statt-ausgang", tag: "Eingang gewählt" },
    ...sample(rng, distraktoren, 2).map((a) => ({ text: cap(E(a)), grund: `${cap(E(a))} kommt nicht aus ${g.art === "Die" ? "der" : "dem"} ${g.n} heraus. ${NICHT_HINWEIS[a] ?? ""}`.trim(), code: "haus.art-falsch", tag: "falsche Energieart" })),
  ];
  const s2 = step(`Welche Energiearten kommen aus ${g.art === "Die" ? "der" : "dem"} ${g.n} heraus? Wähle alle.`, [mehrfachC(rng, richtige, falsche)],
    "Beobachte, was das Gerät macht: Leuchtet es? Hört man es? Wird es warm? Bewegt sich etwas?",
    `Aus ${g.art === "Die" ? "der" : "dem"} ${g.n} ${g.aus.length === 1 ? "kommt" : "kommen"} ${listWords(g.aus.map(E))} heraus. Hinein geht ${ein}.`);
  return aufgabe(null, [s1, s2], `fachsprache 2 ${g.n} ${f} ${falschSatz(g, f)}`);
}

// ---------------------------------------------------------------------------
// Stufe 3: Klassenchat, wer hat recht und warum

interface Fall { thema: string; richtig: string; falsch: string; grund: string; falsche: FalschC[]; irrtum: string }
const F = (code: string, tag: string, text: string, grund: string): FalschC => ({ text, grund, code, tag });
const FAELLE: Fall[] = [
  { thema: "Der Stromzähler im Keller",
    richtig: "Der Stromzähler misst, wie viel elektrische Energie ins Haus geflossen und in den Geräten umgewandelt worden ist.",
    falsch: "Der Stromzähler misst, wie viel Energie das Haus verbraucht hat. Die ist danach weg.",
    grund: "Die elektrische Energie steckt nach dem Umwandeln in anderen Energiearten.",
    falsche: [F("haus.grund-falscher-ort", "falscher Ort", "Der Zähler zählt, wie viel Strom die Kraftwerke noch übrig haben.", "Der Zähler hängt im Haus. Er misst, was durch ihn ins Haus fließt, nicht den Vorrat der Kraftwerke."), F("haus.grund-weg", "Energie weg", "Der Zähler zeigt an, wie viel Energie in den Geräten verschwunden ist.", "Energie verschwindet nicht. Sie wird in den Geräten in andere Energiearten umgewandelt.")],
    irrtum: "Der Zähler zeigt, wie viel elektrische Energie umgewandelt wurde. Dass sie danach weg ist, stimmt nicht." },
  { thema: "Die Gasheizung",
    richtig: "Die Gasheizung wandelt chemische Energie des Gases in thermische Energie um.",
    falsch: "Die Gasheizung verbraucht das Gas, und die Energie darin ist danach verschwunden.",
    grund: "Beim Verbrennen wird die chemische Energie des Gases zu thermischer Energie.",
    falsche: [F("haus.grund-erzeugt", "Energie erzeugt", "Beim Verbrennen entsteht Energie, die vorher nicht da war.", "Die Energie war schon im Gas: Sie steckte als chemische Energie darin. Beim Verbrennen wird sie nur umgewandelt."), F("haus.grund-falsche-art", "falsche Energieart", "Im Gas steckt thermische Energie, die beim Anzünden freigesetzt wird.", "Im Gas steckt chemische Energie. Erst beim Verbrennen wird daraus thermische Energie.")],
    irrtum: "Die Energie ist nach dem Verbrennen nicht verschwunden. Sie steckt als thermische Energie in Luft, Wasser und Wänden." },
  { thema: "Das Licht ausschalten",
    richtig: "Das Licht der Lampe hat Wände und Möbel erwärmt: Die Strahlungsenergie steckt jetzt als thermische Energie in ihnen.",
    falsch: "Wenn ich das Licht ausmache, ist die Energie vom Licht einfach weg.",
    grund: "Wände und Möbel nehmen das Licht auf und werden dadurch ein wenig wärmer.",
    falsche: [F("haus.grund-falscher-weg", "falscher Weg", "Das Licht fliegt nach dem Ausschalten durch das Fenster in den Weltraum.", "Das Licht trifft auf Wände, Möbel und Luft und wird dort aufgenommen."), F("haus.grund-gespeichert", "Energie gespeichert", "Die Lampe speichert das Licht, bis man sie wieder einschaltet.", "Eine Lampe speichert kein Licht. Die Strahlungsenergie wird beim Auftreffen auf Gegenstände zu thermischer Energie.")],
    irrtum: "Die Strahlungsenergie des Lichts verschwindet nicht. Wenn das Licht auf Wände und Möbel trifft, wird sie zu thermischer Energie." },
  { thema: "Der Akku vom Handy",
    richtig: "Beim Entladen wandelt der Akku chemische Energie in elektrische Energie um.",
    falsch: "Wenn der Akku leer ist, ist seine Energie verbraucht und nirgendwo mehr.",
    grund: "Die Energie wurde umgewandelt und steckt jetzt in anderen Energiearten.",
    falsche: [F("haus.grund-falscher-weg", "falscher Weg", "Die Energie läuft aus dem Akku wie Wasser aus einem Loch.", "Energie läuft nicht heraus. Im Akku wird chemische Energie in elektrische Energie umgewandelt."), F("haus.grund-erzeugt", "Energie erzeugt", "Beim Laden wird im Akku neue Energie hergestellt und beim Entladen zerstört.", "Weder beim Laden noch beim Entladen wird Energie hergestellt oder zerstört. Sie wird nur umgewandelt.")],
    irrtum: "Die Energie des Akkus ist nicht weg. Sie wurde in elektrische Energie und danach in andere Energiearten umgewandelt." },
  { thema: "Energie sparen",
    richtig: "Wer Energie spart, wandelt weniger Energie um und gibt weniger an die Umgebung ab.",
    falsch: "Wer Energie spart, vernichtet weniger Energie.",
    grund: "Energie kann man nicht vernichten, nur umwandeln und abgeben.",
    falsche: [F("haus.grund-erzeugt", "Energie erzeugt", "Wer spart, hat danach mehr Energie auf der Welt.", "Die gesamte Energie auf der Welt bleibt gleich. Sparen ändert nur, wie viel umgewandelt und abgegeben wird."), F("haus.grund-gespeichert", "Energie gespeichert", "Sparen heißt, dass die Geräte die Energie für später speichern.", "Geräte speichern keine Energie für später. Sparen heißt: Es fließt weniger Energie.")],
    irrtum: "Energie kann gar nicht vernichtet werden. Beim Sparen wird weniger Energie umgewandelt und abgegeben." },
  { thema: "Das Kohlekraftwerk",
    richtig: "Ein Kohlekraftwerk wandelt chemische Energie der Kohle in elektrische Energie um.",
    falsch: "Ein Kohlekraftwerk erzeugt Energie aus dem Nichts.",
    grund: "Die Energie steckte schon als chemische Energie in der Kohle.",
    falsche: [F("haus.grund-falscher-weg", "falscher Weg", "Das Kohlekraftwerk holt die Energie aus den Steckdosen.", "Es ist umgekehrt: Vom Kraftwerk fließt elektrische Energie zu den Steckdosen."), F("haus.grund-falsche-art", "falsche Quelle", "Das Kohlekraftwerk macht die Energie aus Wasser und Luft.", "Wasser und Luft liefern hier keine Energie. Sie steckt als chemische Energie in der Kohle.")],
    irrtum: "Auch ein Kohlekraftwerk macht keine Energie aus dem Nichts. Es wandelt chemische Energie der Kohle um." },
  { thema: "Die Solaranlage auf dem Dach",
    richtig: "Die Solaranlage wandelt Strahlungsenergie der Sonne in elektrische Energie um.",
    falsch: "Eine Solaranlage macht Strom aus nichts, sie braucht keine Energie.",
    grund: "Die Solarmodule wandeln die Strahlungsenergie der Sonne um.",
    falsche: [F("haus.grund-falsche-art", "falsche Quelle", "Die Solaranlage holt die Energie aus der Luft.", "Die Energie kommt als Strahlung von der Sonne, nicht aus der Luft."), F("haus.grund-gespeichert", "Energie gespeichert", "Die Solaranlage speichert die Sonne und gibt sie später wieder ab.", "Solarmodule speichern nichts. Sie wandeln Strahlungsenergie um, solange die Sonne scheint.")],
    irrtum: "Die Solaranlage braucht die Strahlungsenergie der Sonne. Aus nichts kann sie keine elektrische Energie machen." },
  { thema: "Duschen",
    richtig: "Beim Duschen fließt das warme Wasser mit seiner thermischen Energie in den Abfluss und erwärmt Rohre und Abwasser.",
    falsch: "Beim Duschen wird die Energie des warmen Wassers verbraucht, danach ist sie weg.",
    grund: "Das warme Wasser gibt seine thermische Energie an Rohre, Abwasser und Luft ab.",
    falsche: [F("haus.grund-gespeichert", "Energie gespeichert", "Das warme Wasser speichert seine Energie im Abfluss für später.", "Im Abfluss wird nichts gespeichert. Die thermische Energie geht an die Umgebung."), F("haus.grund-falsche-art", "falsche Energieart", "Die Dusche wandelt die Energie des Wassers in elektrische Energie um.", "Eine normale Dusche hat keinen Wandler für elektrische Energie. Die thermische Energie geht an die Umgebung.")],
    irrtum: "Die thermische Energie des Wassers verschwindet nicht. Sie geht an Rohre, Abwasser und Luft, also an die Umgebung." },
  { thema: "Die Stromrechnung",
    richtig: "Auf der Stromrechnung steht, wie viel elektrische Energie bei uns im Haus umgewandelt worden ist.",
    falsch: "Auf der Stromrechnung steht, wie viel Energie wir verbraucht haben, also vernichtet.",
    grund: "Bezahlt wird die elektrische Energie, die umgewandelt wurde.",
    falsche: [F("haus.grund-falscher-ort", "falscher Ort", "Bezahlt wird die Energie, die im Kabel liegt und dort bleibt.", "Die Energie bleibt nicht im Kabel liegen. Sie wird in den Geräten umgewandelt."), F("haus.grund-falsche-art", "falsche Größe", "Bezahlt wird das Kabel, nicht die Energie.", "Das Kabel gehört dem Haus schon. Die Rechnung gilt der elektrischen Energie, die durch den Zähler geflossen ist.")],
    irrtum: "Die Rechnung gilt der elektrischen Energie, die umgewandelt wurde. Vernichtet wird keine Energie." },
  { thema: "Der Fernseher im Standby",
    richtig: "Auch im Standby wandelt ein Fernseher dauernd elektrische Energie um, vor allem in thermische Energie.",
    falsch: "Im Standby verbraucht der Fernseher keine Energie, weil er nichts tut.",
    grund: "Auch im Standby fließt elektrische Energie und wird umgewandelt.",
    falsche: [F("haus.grund-gespeichert", "Energie gespeichert", "Im Standby speichert der Fernseher Energie, bis man ihn wieder einschaltet.", "Im Standby wird nichts gespeichert. Die Energie fließt durch das Gerät und wird umgewandelt."), F("haus.grund-falscher-weg", "falscher Weg", "Im Standby fließt Energie aus dem Fernseher zurück ins Netz.", "Auch im Standby fließt die elektrische Energie ins Gerät, nicht zurück.")],
    irrtum: "Im Standby fließt weiter elektrische Energie ins Gerät, und sie wird umgewandelt." },
  { thema: "Der Holzofen",
    richtig: "Beim Verbrennen wandelt der Ofen chemische Energie des Holzes in thermische Energie um.",
    falsch: "Beim Verbrennen verschwindet die Energie des Holzes. Übrig bleibt nur Asche.",
    grund: "Die Energie des Holzes wird zu thermischer Energie.",
    falsche: [F("haus.grund-falsche-art", "Energie zu Stoff", "Die Energie des Holzes wird zu Asche.", "Asche ist ein Stoff. Energie wird nicht zu einem Stoff, sondern in andere Energiearten umgewandelt."), F("haus.grund-gespeichert", "Energie gespeichert", "Die Energie bleibt im Holz, das Holz wird nur kleiner.", "Das Holz verbrennt, und seine Energie steckt danach in anderen Energiearten.")],
    irrtum: "Die Energie des Holzes verschwindet nicht. Sie wird zu thermischer Energie." },
  { thema: "Der abkühlende Tee",
    richtig: "Wenn der Tee abkühlt, geht seine thermische Energie an Tasse und Luft.",
    falsch: "Wenn der Tee abkühlt, ist seine Energie verloren.",
    grund: "Der Tee gibt thermische Energie an Tasse und Luft ab.",
    falsche: [F("haus.grund-falsche-art", "Kälte als Energie", "Der Tee gibt Kälte ab, die die Umgebung abkühlt.", "Kälte ist keine Energie. Der Tee gibt thermische Energie an die Umgebung ab."), F("haus.grund-falsche-art", "falsche Energieart", "Der Tee wandelt die Energie von allein in elektrische Energie um.", "Ein Tee kann seine thermische Energie nicht von allein in elektrische Energie umwandeln.")],
    irrtum: "Die thermische Energie des Tees verschwindet nicht. Sie geht an Tasse und Luft, also an die Umgebung." },
];

function sprache3(rng: Rng): Gen {
  const fall = pick(rng, FAELLE);
  const [a, b] = dreiNamen(rng);
  const richtigZuerst = rng() < 0.5;
  const [sa, sb] = richtigZuerst ? [fall.richtig, fall.falsch] : [fall.falsch, fall.richtig];
  const recht = richtigZuerst ? 0 : 1;
  const s1 = step("Tippe an, wer die Fachsprache aus dem Unterricht richtig benutzt.",
    [text(`Thema im Klassenchat: ${fall.thema}`), bubble(a!, sa), bubble(b!, sb),
      { t: "choice", options: [`${a} hat recht`, `${b} hat recht`], answer: [recht], mistakes: [{ option: 1 - recht, message: fall.irrtum, code: "haus.recht-irrtum", tag: "falscher Aussage zugestimmt" }] }],
    "Vergleiche jede Aussage mit dem, was du über Energie gelernt hast: Energie wird umgewandelt, nicht vernichtet und nicht neu gemacht.", `${recht === 0 ? a : b} hat recht: ${fall.richtig}`);
  const s2 = step(`Warum hat ${recht === 0 ? a : b} recht? Wähle den Grund.`, [wahlC(rng, fall.grund, fall.falsche)], "Welcher Satz erklärt, wohin die Energie geht oder woher sie kommt?", fall.grund);
  return aufgabe(null, [s1, s2], `fachsprache 3 ${fall.thema} ${richtigZuerst}`);
}

export const hausVerbrauchFachsprache: BlockDef = block("haus-verbrauch-fachsprache", (level: Level, rng) => (level === 1 ? sprache1(rng) : level === 2 ? sprache2(rng) : sprache3(rng)));
