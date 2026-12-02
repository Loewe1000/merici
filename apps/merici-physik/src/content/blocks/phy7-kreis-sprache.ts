// Physik 7, Abschnitt 4.3: Sprache und Bedeutung (kreis-fachsprache, kreis-bedeutung).
// kreis-fachsprache: „Strom wird verbraucht“ und ähnliche Alltagssätze in Fachsprache sagen (Elektronen kreisen, Energie wird übertragen und umgewandelt).
// Stufe 3 setzt den Satz aus Lücken zusammen (statt Freitext mit KI: das Merkmals-Wissen für KI-Sätze liegt in physik/satz-wissen.ts und ist nur für Energie 1.2 und 1.5 gebaut).
// kreis-bedeutung: Wozu man elektrische Energie nutzt, was sie praktisch macht und was ohne sie ausfällt.
// Die Wörter „verbraucht“ und „geht verloren“ stehen nur in den Sprechblasen der Kinder als Fehlvorstellung, nie in einer Antwortmöglichkeit.
import type { BlockDef, Content, Inline, Level, Rng, SelectGap } from "../types";
import { aufgabe, bubble, einName, koerbe, pick, sample, step, wahl, werHatRecht, zweiNamen, type Falsch, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { block } from "./phy11-util";
import { elektronenkreisBild, elektronenkreisSzene } from "./phy7-kreis-kit";
import { choiceOf, selectOf, type Opt } from "./util-energie";

const F = (t: string, grund: string): Falsch => ({ text: t, grund });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// kreis-fachsprache

interface Thema { thema: string; alltag: string; fach: string; falsch: Falsch[] }
const THEMEN: Thema[] = [
  { thema: "Lampe im Stromkreis", alltag: "Die Lampe verbraucht den Strom.", fach: "Die Lampe wandelt Energie um, die Elektronen laufen weiter.",
    falsch: [F("Die Lampe nimmt die Elektronen auf, danach sind sie weg.", "Die Elektronen bleiben nicht in der Lampe. Sie laufen durch sie hindurch und zurück zur Batterie."), F("Die Lampe erzeugt die Energie, die sie abgibt.", "Energie wird nicht erzeugt. Die Lampe bekommt sie über den Stromkreis und wandelt sie um."), F("Die Lampe lässt nur so viele Elektronen durch, wie sie braucht.", "In allen Teilen des Kreises laufen gleich viele Elektronen.")] },
  { thema: "Leere Batterie", alltag: "Der Strom in der Batterie ist alle.", fach: "Die Batterie hat keine chemische Energie mehr, die sie abgeben kann.",
    falsch: [F("Die Elektronen sind aus der Batterie herausgelaufen und verschwunden.", "Elektronen verschwinden nicht. Sie kreisen auch durch die Batterie."), F("Die Batterie hat ihren ganzen Strom an die Lampe abgegeben.", "Strom ist kein Vorrat in der Batterie. Gespeichert ist chemische Energie."), F("Die Batterie ist kaputt, weil zu viele Elektronen durch sie gelaufen sind.", "Dass Elektronen durch die Batterie laufen, macht sie nicht leer. Leer ist sie, wenn ihre gespeicherte Energie abgegeben ist.")] },
  { thema: "Schnelligkeit", alltag: "Der Strom rast durch das Kabel.", fach: "Die Elektronen wandern langsam durch das Kabel, die Energie wird aber sofort übertragen.",
    falsch: [F("Die Elektronen rasen so schnell wie Licht durch das Kabel.", "Die Elektronen wandern sehr langsam durch den Draht."), F("Die Energie muss erst langsam bis zur Lampe wandern, deshalb dauert es kurz.", "Die Elektronen sind schon im ganzen Draht. Sobald der Kreis geschlossen ist, wird die Energie sofort übertragen."), F("Die Lampe leuchtet erst, wenn die ersten Elektronen angekommen sind.", "Es muss kein Elektron erst ankommen. Alle bewegen sich gleichzeitig.")] },
  { thema: "Hinter der Lampe", alltag: "Hinter der Lampe kommt weniger Strom zurück.", fach: "Hinter der Lampe sind genauso viele Elektronen unterwegs wie davor.",
    falsch: [F("Die Lampe behält einige Elektronen für sich.", "Die Lampe behält keine Elektronen. Es sind vor und hinter ihr gleich viele."), F("Hinter der Lampe sind die Elektronen langsamer, deshalb ist es weniger.", "Die Elektronen sind überall gleich schnell. Es kommt nicht weniger zurück."), F("Hinter der Lampe laufen keine Elektronen mehr.", "Der Kreis ist geschlossen, die Elektronen laufen bis zur Batterie zurück.")] },
  { thema: "Schalter", alltag: "Ich mache den Strom an.", fach: "Ich schließe den Stromkreis.",
    falsch: [F("Ich fülle die Batterie wieder auf.", "Ein Schalter ändert nichts an der Batterie. Er schließt den Weg."), F("Ich erzeuge die Elektronen für die Lampe.", "Elektronen sind schon im Draht. Der Schalter lässt sie nur im Kreis laufen."), F("Ich öffne den Stromkreis.", "Beim Öffnen ist der Weg unterbrochen. Zum Anschalten schließt du den Kreis.")] },
  { thema: "Elektromotor", alltag: "Der Motor braucht Strom zum Drehen.", fach: "Der Motor wandelt elektrische Energie in Bewegungsenergie um.",
    falsch: [F("Der Motor wandelt Elektronen in Bewegung um.", "Die Elektronen laufen durch den Motor hindurch und bleiben Elektronen. Umgewandelt wird Energie."), F("Hinter dem Motor fließt kein Strom mehr.", "Doch: Die Elektronen laufen weiter, hinter dem Motor fließt genauso viel Strom. Umgewandelt wird nur die Energie."), F("Der Motor speichert Strom und gibt ihn als Bewegung ab.", "Ein Motor speichert nichts. Er wandelt die Energie sofort um.")] },
  { thema: "Handy laden", alltag: "Das Handy zieht Strom aus der Steckdose.", fach: "Das Handy bekommt Energie über das Kabel und speichert sie im Akku.",
    falsch: [F("Das Handy saugt Elektronen aus der Steckdose und behält sie.", "Das Handy behält keine Elektronen. Sie laufen im Kreis. Der Akku speichert Energie."), F("Das Handy erzeugt beim Laden die Energie selbst.", "Energie wird nicht erzeugt. Sie wird über das Kabel zum Akku übertragen."), F("Im Akku sammeln sich die Elektronen, bis er voll ist.", "Im Akku wird chemische Energie gespeichert, keine Elektronen.")] },
  { thema: "Weg des Stroms", alltag: "Der Strom fließt in die Lampe hinein.", fach: "Die Elektronen laufen durch die Lampe, dort wird Energie umgewandelt.",
    falsch: [F("Der Strom fließt in die Lampe und bleibt dort.", "Der Strom bleibt nirgends. Die Elektronen laufen durch die Lampe weiter."), F("In der Lampe halten die Elektronen an, weil dort der Strom endet.", "Der Kreis ist geschlossen, nichts endet in der Lampe."), F("Die Lampe zieht die Energie aus den Elektronen und hält sie fest.", "Die Lampe wandelt die Energie um und gibt Strahlungsenergie und thermische Energie ab. Sie hält nichts fest.")] },
  { thema: "Quelle", alltag: "Die Batterie liefert den Strom.", fach: "Die Batterie gibt Energie in den Stromkreis ab.",
    falsch: [F("Die Batterie liefert die Elektronen für den Stromkreis.", "Die Elektronen sind schon im Draht. Die Batterie überträgt Energie."), F("Die Batterie produziert Energie, solange sie angeschlossen ist.", "Eine Batterie produziert keine Energie. Sie gibt gespeicherte chemische Energie ab."), F("Die Batterie verteilt die Elektronen gleichmäßig auf die Lampen.", "Die Elektronen sind schon im ganzen Kreis. Die Batterie verteilt sie nicht, sie treibt sie an.")] },
  { thema: "Solarzelle", alltag: "Die Solarzelle macht Strom aus Licht.", fach: "Die Solarzelle wandelt Strahlungsenergie in elektrische Energie um.",
    falsch: [F("Die Solarzelle erzeugt Elektronen aus Licht.", "Die Elektronen sind schon im Draht. Die Solarzelle gibt elektrische Energie in den Stromkreis ab."), F("Die Solarzelle speichert Licht und gibt es später als Strom ab.", "Eine Solarzelle speichert nichts. Sie wandelt Strahlungsenergie sofort um."), F("Die Solarzelle macht aus Licht thermische Energie und gibt sie ab.", "Die Solarzelle liefert elektrische Energie, keine thermische Energie.")] },
  { thema: "Dynamo", alltag: "Der Dynamo macht Strom.", fach: "Der Dynamo wandelt Bewegungsenergie in elektrische Energie um.",
    falsch: [F("Der Dynamo erzeugt Energie aus nichts.", "Energie wird nie aus nichts erzeugt. Der Dynamo bekommt Bewegungsenergie."), F("Der Dynamo erzeugt die Elektronen im Kabel.", "Die Elektronen sind schon im Kabel. Der Dynamo bringt sie in Bewegung."), F("Der Dynamo wandelt elektrische Energie in Bewegung um.", "Das macht ein Motor. Der Dynamo arbeitet in die andere Richtung.")] },
  { thema: "Kabel", alltag: "Das Kabel ist voller Strom.", fach: "Im Kabel bewegen sich Elektronen, sobald der Kreis geschlossen ist.",
    falsch: [F("Im Kabel ist Energie gespeichert, bis sie gebraucht wird.", "Ein Kabel speichert keine Energie. Es überträgt sie nur."), F("Im Kabel sind Elektronen nur, wenn die Batterie angeschlossen ist.", "In einem Metalldraht sind immer frei bewegliche Elektronen, auch ohne Batterie."), F("Das Kabel erzeugt die Elektronen für die Lampe.", "Das Kabel erzeugt nichts. Die Elektronen sind schon da.")] },
  { thema: "warme Lampe", alltag: "Die Lampe wird heiß, weil der Strom sie erhitzt.", fach: "Ein Teil der Energie geht als thermische Energie an die Umgebung.",
    falsch: [F("Die Lampe wird warm, weil die Elektronen dort stehen bleiben.", "Die Elektronen bleiben nicht stehen, sie laufen durch die Lampe weiter."), F("Die Lampe erzeugt die thermische Energie aus nichts.", "Aus nichts entsteht keine Energie. Die thermische Energie stammt aus der elektrischen Energie."), F("Die Lampe wird warm, weil die Batterie sie erhitzt.", "Die Batterie liefert elektrische Energie. Warm wird die Lampe, weil sie einen Teil davon in thermische Energie umwandelt.")] },
];

/** Satz im Klassenchat: wer verbessert die Aussage richtig? (Alltagssatz, richtig, falsch, Grund) */
const RECHT_SPRACHE: RechtFall[] = [
  { thema: "Strom und Lampe", richtig: "Der Strom wird nicht verbraucht. Die Elektronen kreisen, nur die Energie wird in der Lampe umgewandelt.", falsch: "Der Strom wird in der Lampe verbraucht, deshalb leuchtet sie.",
    grund: "Hinter der Lampe fließen genauso viele Elektronen wie davor.", falscheGruende: [F("Der Strom ist nach der Lampe weg, sonst wäre die Batterie nie leer.", "Leer wird die Batterie, weil ihre gespeicherte Energie abgegeben ist, nicht weil Elektronen fehlen."), F("Die Lampe leuchtet, weil sie die Elektronen festhält.", "Die Lampe hält keine Elektronen fest. Sie wandelt Energie um.")], irrtum: "Nicht ganz. Was geschieht in der Lampe mit den Elektronen, was mit der Energie?" },
  { thema: "Strom fließt in die Lampe", richtig: "Die Elektronen laufen durch die Lampe hindurch. Die Lampe bekommt die Energie vom Stromkreis.", falsch: "Der Strom fließt in die Lampe hinein und bleibt dort.",
    grund: "Der Kreis ist geschlossen, nichts bleibt in der Lampe hängen.", falscheGruende: [F("Der Strom endet in der Lampe, deshalb ist dort Licht.", "Es endet nichts in der Lampe. Hinter ihr laufen genauso viele Elektronen wie davor."), F("Der Strom wird in der Lampe zu Licht.", "Strom wird nicht zu Licht. Elektrische Energie wird in Strahlungsenergie umgewandelt.")], irrtum: "Nicht ganz. Was geschieht mit den Elektronen in der Lampe?" },
  { thema: "Energie sparen", richtig: "Wer Energie spart, lässt Geräte weniger elektrische Energie umwandeln.", falsch: "Wer Strom spart, lässt weniger Elektronen im Draht kreisen.",
    grund: "Gespart wird Energie, Elektronen bleiben immer erhalten.", falscheGruende: [F("Wer Strom spart, hält Elektronen in der Batterie zurück.", "Die Quelle treibt die Elektronen an. Sie laufen im Kreis weiter, man kann sie nicht zurückhalten."), F("Man kann nur Energie sparen, wenn man die Kabel kürzer macht.", "Kürzere Kabel ändern kaum etwas. Weniger Energie braucht ein Gerät, das weniger umwandelt oder kürzer läuft.")], irrtum: "Nicht ganz. Was lässt sich beim Sparen wirklich verändern?" },
  { thema: "Netzgerät", richtig: "Das Netzgerät gibt Energie an das Gerät ab. Die Elektronen laufen im Kreis durch das Gerät.", falsch: "Aus dem Netzgerät kommt der Strom und ist im Gerät weg.",
    grund: "Im geschlossenen Kreis bleiben die Elektronen erhalten, nur Energie wird umgewandelt.", falscheGruende: [F("Der Strom wird im Gerät in thermische Energie verwandelt und ist dann weg.", "Strom wird nicht verwandelt. Die elektrische Energie wird umgewandelt, die Elektronen laufen weiter."), F("Im Netzgerät ist Strom gespeichert, wie in einer Batterie.", "Ein Netzgerät speichert nichts. Es gibt Energie ab, die es aus dem Stromnetz bekommt.")], irrtum: "Nicht ganz. Was geschieht im Gerät mit den Elektronen?" },
];

/** Gerät für die Lückensätze (Stufe 3): Name, Artikel, Energieart, die es abgibt */
interface Geraet { name: string; art: "der" | "die" | "das"; aus: string; sagt: string }
const GERAETE3: Geraet[] = [
  { name: "Glühlampe", art: "die", aus: "Strahlungsenergie", sagt: "Eine Glühlampe leuchtet." },
  { name: "LED", art: "die", aus: "Strahlungsenergie", sagt: "Eine LED leuchtet." },
  { name: "Elektromotor", art: "der", aus: "Bewegungsenergie", sagt: "Ein Elektromotor dreht sich." },
  { name: "Ventilator", art: "der", aus: "Bewegungsenergie", sagt: "Ein Ventilator läuft." },
  { name: "Lautsprecher", art: "der", aus: "Schallenergie", sagt: "Ein Lautsprecher spielt Musik." },
  { name: "Türklingel", art: "die", aus: "Schallenergie", sagt: "Eine Türklingel klingelt." },
  { name: "Heizdraht", art: "der", aus: "thermische Energie", sagt: "Ein Heizdraht wird heiß." },
];
/** Falsche Energiearten für die Lücke: nur solche, die das Gerät auch nebenbei nicht abgibt (Glühlampe und Motor werden warm, der Motor brummt, der Heizdraht glüht; Batterie und Heizdraht passen zusammen, ein Toaster am Netz nicht) */
const FALSCHE_ARTEN: Record<string, string[]> = {
  "Glühlampe": ["chemische Energie", "Höhenenergie", "Spannenergie", "Schallenergie", "Bewegungsenergie"],
  "LED": ["chemische Energie", "Höhenenergie", "Spannenergie", "Schallenergie", "Bewegungsenergie"],
  "Elektromotor": ["chemische Energie", "Höhenenergie", "Spannenergie", "Strahlungsenergie"],
  "Ventilator": ["chemische Energie", "Höhenenergie", "Spannenergie", "Strahlungsenergie"],
  "Lautsprecher": ["chemische Energie", "Höhenenergie", "Spannenergie", "Strahlungsenergie"],
  "Türklingel": ["chemische Energie", "Höhenenergie", "Spannenergie", "Strahlungsenergie"],
  "Heizdraht": ["chemische Energie", "Höhenenergie", "Spannenergie", "Schallenergie"],
};
const DATIV = { der: "dem", die: "der", das: "dem" } as const;

const sel = (rng: Rng, richtig: string, falsch: [string, string][]): SelectGap => selectOf(rng, [{ label: richtig, ok: true }, ...falsch.map(([label, message]) => ({ label, ok: false, wrong: { message } }) as Opt)]);
const satz = (...parts: Inline[]): Content => ({ t: "text", parts });

/** Lückensatz Familie A: Verbraucher im Stromkreis */
function satzVerbraucher(rng: Rng): { situation: string; inhalt: Content; erklaerung: string; schluessel: string } {
  const g = pick(rng, GERAETE3);
  const quelle = pick(rng, [{ von: "von der Batterie", falsch: "aus dem Kabel" }, { von: "von der Batterie", falsch: "aus dem Draht der Leitung" }]);
  const andere = sample(rng, FALSCHE_ARTEN[g.name]!, 2);
  const dat = `${DATIV[g.art]}\u00a0${g.name}`, nom = `${g.art}\u00a0${g.name}`;
  const g1 = sel(rng, "kreisen im Stromkreis", [[`bleiben in ${dat} hängen`, "Die Elektronen bleiben nirgends hängen. Der Stromkreis ist geschlossen, sie kreisen."], ["laufen nur bis zum Verbraucher und hören dort auf", "Der Weg endet nicht beim Verbraucher. Er führt zur Batterie zurück."]]);
  const g2 = sel(rng, "elektrische Energie", [["Strom", "Umgewandelt wird Energie, nicht Strom. Der Strom, die laufenden Elektronen, bleibt erhalten."], ["Elektronen", "Elektronen sind keine Energie. Sie laufen weiter und übertragen Energie."]]);
  const g3 = sel(rng, g.aus, andere.map((e) => [e, `Das ist nicht das, was ${nom} abgibt, wenn du ${g.art === "die" ? "sie" : "ihn"} benutzt.`] as [string, string]));
  const g4 = sel(rng, quelle.von, [[quelle.falsch, "Das Kabel überträgt die Energie nur. Sie kommt aus der Batterie."], [`aus ${dat}`, "Der Verbraucher bekommt die Energie, er liefert sie nicht."]]);
  return {
    situation: `${g.sagt} Im Stromkreis liegt eine Batterie.`,
    inhalt: satz("Die Elektronen ", g1, ". ", cap(nom), " wandelt ", g2, " in ", g3, " um. Die Energie kommt ", g4, "."),
    erklaerung: `Die Elektronen kreisen im Stromkreis. ${cap(nom)} wandelt elektrische Energie in ${g.aus} um. Die Energie kommt von der Batterie.`,
    schluessel: `A ${g.name}`,
  };
}

/** Lückensatz Familie B: Schalter öffnen */
function satzSchalter(rng: Rng): { situation: string; inhalt: Content; erklaerung: string; schluessel: string } {
  const g = pick(rng, GERAETE3);
  const dat = `${DATIV[g.art]}\u00a0${g.name}`;
  const g1 = sel(rng, "unterbricht den Stromkreis", [["nimmt der Batterie die Energie weg", "Die Batterie behält ihre Energie. Der Schalter unterbricht nur den Weg."], ["vernichtet die Elektronen im Draht", "Die Elektronen bleiben im Draht. Sie kreisen nur nicht mehr."]]);
  const g2 = sel(rng, "kreisen nicht mehr", [["verschwinden aus dem Draht", "Die Elektronen verschwinden nicht, sie bleiben im Draht."], ["laufen schneller", "Bei offenem Schalter laufen sie nicht schneller, sondern gar nicht mehr im Kreis."]]);
  const g3 = sel(rng, "bekommt keine Energie mehr", [["gibt noch lange Energie ab", `${cap(g.art)} ${g.name} bekommt keine Energie, wenn der Kreis offen ist, und kann deshalb keine abgeben.`], ["wandelt die Elektronen weiter um", "Umgewandelt wird Energie, und die kommt bei offenem Schalter nicht an."]]);
  return {
    situation: `${g.sagt} Dann öffnest du den Schalter.`,
    inhalt: satz("Ein offener Schalter ", g1, ". Die Elektronen ", g2, ". ", cap(`${g.art}\u00a0${g.name}`), " ", g3, "."),
    erklaerung: `Der offene Schalter unterbricht den Stromkreis. Die Elektronen kreisen nicht mehr, ${g.art} ${g.name} bekommt keine Energie mehr.`,
    schluessel: `B ${g.name} ${dat}`,
  };
}

/** Lückensatz Familie C: Akku laden */
function satzAkku(rng: Rng): { situation: string; inhalt: Content; erklaerung: string; schluessel: string } {
  const g1 = sel(rng, "elektrische Energie", [["Strom", "Der Akku nimmt Energie auf, nicht Strom. Die Elektronen laufen im Kreis."], ["Elektronen", "Elektronen sind keine Energie. Sie übertragen sie."]]);
  const g2 = sel(rng, "chemische Energie", [["elektrische Energie", "Im Akku ist die Energie nicht elektrisch gespeichert, sondern chemisch."], ["Elektronen", "Gespeichert sind nicht die Elektronen. Sie kreisen im Stromkreis."]]);
  const g3 = sel(rng, "elektrische Energie", [["chemische Energie", "Was der Akku abgibt, ist elektrische Energie. Chemische Energie steckt im Akku."], ["Strom", "Er gibt Energie ab, nicht Strom."]]);
  return {
    situation: "Du lädst einen Akku und benutzt ihn später.",
    inhalt: satz("Beim Laden nimmt der Akku ", g1, " auf. Er bewahrt sie als ", g2, " auf. Beim Benutzen gibt er ", g3, " ab."),
    erklaerung: "Der Akku nimmt beim Laden elektrische Energie auf und bewahrt sie als chemische Energie auf. Beim Benutzen gibt er elektrische Energie ab.",
    schluessel: "C",
  };
}

/** Themen, zu denen der Kreis mit Elektronen und Energie gezeigt wird (Verbraucher im Bild) */
const BILD: Record<string, "lampe" | "motor"> = {
  "Lampe im Stromkreis": "lampe", "Elektromotor": "motor", "Schnelligkeit": "lampe", "Hinter der Lampe": "lampe", "Weg des Stroms": "lampe", "Quelle": "lampe", "Kabel": "lampe", "warme Lampe": "lampe",
};

function fachsprache(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const [a, b] = sample(rng, THEMEN, 2) as [Thema, Thema];
    // Zu Themen rund um den Stromkreis gibt es den Kreis zum Ausprobieren: Schalter schließen, Elektronen und Energie anschauen
    const szenen: string[] = [];
    const frage = (t: Thema, tipp: string) => {
      const last = BILD[t.thema];
      const bild: Content[] = [];
      if (last) {
        const szene = elektronenkreisSzene(rng, { last });
        szenen.push(JSON.stringify(szene));
        bild.push(elektronenkreisBild({ szene, zeigen: "beides", wahl: true }));
      }
      return step(`Welche Aussage stimmt in der Physik? Thema: ${t.thema}.`, [...bild, wahl(rng, t.fach, t.falsch)], tipp, t.fach);
    };
    const s1 = frage(a, "Geht es in der Aussage um Elektronen oder um Energie?"), s2 = frage(b, "Welche Aussage sagt genau, was mit Elektronen und mit Energie geschieht?");
    return aufgabe(pick(rng, [`${name} will im Physikunterricht genau sprechen.`, "In der Physik sagt man es genauer als im Alltag.", `${name} prüft Sätze auf ihre Fachsprache.`]), [s1, s2], `fach 1 ${a.thema} ${b.thema} ${szenen.join("")} ${name}`);
  }
  if (level === 2) {
    const [n1, n2] = zweiNamen(rng);
    void n2;
    const t = pick(rng, THEMEN);
    // Klassenchat zum passenden Thema, damit der Wechsel nach Schritt 1 nicht abrupt ist
    const nahe: Record<string, string> = { "Lampe im Stromkreis": "Strom und Lampe", "Hinter der Lampe": "Strom und Lampe", "Weg des Stroms": "Strom fließt in die Lampe", "warme Lampe": "Strom und Lampe", "Handy laden": "Netzgerät", "Quelle": "Netzgerät", "Leere Batterie": "Netzgerät", "Dynamo": "Energie sparen", "Solarzelle": "Energie sparen" };
    const fall = RECHT_SPRACHE.find((f) => f.thema === nahe[t.thema]) ?? pick(rng, RECHT_SPRACHE);
    return aufgabe(null, [
      step(`Wie sagt man den Satz von ${n1} in der Physik richtig?`, [bubble(n1, t.alltag), wahl(rng, t.fach, t.falsch)],
        "Strom wird nicht aufgebraucht. Überlege, was mit den Elektronen und was mit der Energie geschieht.", t.fach),
      ...werHatRecht(rng, fall),
    ], `fach 2 ${t.thema} ${fall.thema} ${n1} ${n2}`);
  }
  const fam = pick(rng, [satzVerbraucher, satzVerbraucher, satzSchalter, satzSchalter, satzAkku]);
  const s = fam(rng);
  // Klassenchat passend zum Lückensatz (Lampe und Verbraucher, Schalter, Akku und Netzgerät)
  // Der Chat nennt dasselbe Gerät wie die Aufgabe: Lampe und LED passen zu den Lampen-Fällen, bei anderen Geräten nimmt er einen Fall ohne Lampe
  const gerat = GERAETE3.find((x) => s.schluessel.includes(x.name))?.name;
  const wunsch = fam === satzAkku ? "Netzgerät" : gerat === "Glühlampe" || gerat === "LED" ? (fam === satzSchalter ? "Strom fließt in die Lampe" : "Strom und Lampe") : "Energie sparen";
  const basis = RECHT_SPRACHE.find((f) => f.thema === wunsch) ?? pick(rng, RECHT_SPRACHE);
  const fall: RechtFall = (gerat === "LED" || gerat === "Glühlampe") && /Lampe/.test(JSON.stringify(basis)) ? JSON.parse(JSON.stringify(basis).replace(/Lampe/g, gerat)) : basis;
  return aufgabe(s.situation, [
    step("Bilde den Satz in Fachsprache: Wähle in jeder Lücke die richtige Möglichkeit.", [s.inhalt], "Lies jeden Satz langsam: Geht es um Elektronen oder um Energie?", s.erklaerung),
    ...werHatRecht(rng, fall),
  ], `fach 3 ${s.schluessel} ${fall.thema} ${name}`);
}

// ---------------------------------------------------------------------------
// kreis-bedeutung

const BEDEUTUNG: { energie: string; geraete: string[] }[] = [
  { energie: "Strahlungsenergie", geraete: ["Glühlampe", "LED-Taschenlampe", "Straßenlaterne", "Nachttischlampe", "Fahrradlicht", "Bildschirm am Laptop"] },
  { energie: "Bewegungsenergie", geraete: ["Staubsauger", "Ventilator", "Bohrmaschine", "Mixer", "Elektroroller", "Modelleisenbahn"] },
  { energie: "Schallenergie", geraete: ["Lautsprecher", "Türklingel", "Radio", "Wecker", "Hupe am E-Bike", "Kopfhörer"] },
  { energie: "thermische Energie", geraete: ["Herdplatte", "Toaster", "Wasserkocher", "Bügeleisen", "Tauchsieder", "Heizplatte"] },
];

/** Je Gerät eine eigene Denkfrage (ohne die Energieart zu nennen) */
const BEDEUTUNG_DENK: Record<string, string> = {
  "Glühlampe": "Was brauchst du von der Glühlampe, wenn es dunkel ist?",
  "LED-Taschenlampe": "Wozu hältst du die Taschenlampe in die Dunkelheit?",
  "Straßenlaterne": "Was soll die Laterne für Fußgänger in der Nacht tun?",
  "Nachttischlampe": "Warum schaltest du abends die Nachttischlampe an?",
  "Fahrradlicht": "Was sollen andere am Fahrradlicht erkennen?",
  "Bildschirm am Laptop": "Was passiert am Bildschirm, damit du etwas lesen kannst?",
  "Staubsauger": "Was muss sich im Staubsauger drehen, damit er saugt?",
  "Ventilator": "Was macht der Ventilator mit der Luft im Zimmer?",
  "Bohrmaschine": "Was tut der Bohrer, wenn du ihn ansetzt?",
  "Mixer": "Was geschieht mit dem Quirl im Mixer?",
  "Elektroroller": "Was soll der Elektroroller mit dir auf der Straße tun?",
  "Modelleisenbahn": "Was soll die Lok auf den Schienen machen?",
  "Lautsprecher": "Was nehmen deine Ohren am Lautsprecher wahr?",
  "Türklingel": "Woran merkst du, dass jemand klingelt?",
  "Radio": "Was hörst du, wenn das Radio eingeschaltet ist?",
  "Wecker": "Wie weckt dich der Wecker am Morgen?",
  "Hupe am E-Bike": "Wie warnt die Hupe andere Menschen?",
  "Kopfhörer": "Was kommt aus den Kopfhörern in dein Ohr?",
  "Herdplatte": "Was spürst du, wenn du dich der Herdplatte näherst?",
  "Toaster": "Was geschieht mit dem Brot im Toaster?",
  "Wasserkocher": "Was geschieht mit dem Wasser im Wasserkocher?",
  "Bügeleisen": "Wozu muss die Sohle des Bügeleisens warm werden?",
  "Tauchsieder": "Was soll der Tauchsieder mit dem Wasser tun?",
  "Heizplatte": "Was gibt die Heizplatte an die Umgebung ab?",
};

const VORTEILE_RICHTIG: { text: string; warum: string }[] = [
  { text: "Elektrische Energie lässt sich über Kabel leicht weit transportieren.", warum: "Mit Kabeln kommt die Energie vom Kraftwerk bis ins Haus." },
  { text: "Elektrische Energie lässt sich mit einem Schalter sofort ein- und ausschalten.", warum: "Der Schalter schließt den Kreis, und sofort kommt Energie an." },
  { text: "Elektrische Energie lässt sich in viele andere Energiearten umwandeln.", warum: "Aus elektrischer Energie werden Licht, Bewegung, Schall und thermische Energie." },
  { text: "Elektrische Energie lässt sich im Zimmer nutzen, ohne dass dort etwas verbrennt.", warum: "Eine Lampe im Zimmer gibt keine Abgase ab." },
  { text: "Mit Batterien und Akkus kann man Energie überall hin mitnehmen.", warum: "Batterie und Akku speichern chemische Energie und geben sie als elektrische Energie ab." },
  { text: "Viele Geräte arbeiten mit derselben Energieart: Man braucht nur eine Steckdose.", warum: "Die Steckdose liefert elektrische Energie für Lampe, Radio und Herd." },
  { text: "Elektrische Energie lässt sich genau dosieren, zum Beispiel beim Dimmen einer Lampe.", warum: "Man kann steuern, wie viel Energie ein Gerät umwandelt." },
];
const VORTEILE_FALSCH: { text: string; grund: string }[] = [
  { text: "Elektrische Energie ist unbegrenzt, man kann sie überall erzeugen.", grund: "Energie wird nie aus nichts erzeugt. Kraftwerke wandeln andere Energiearten um." },
  { text: "Elektrische Energie lässt sich im Kabel speichern, bis man sie braucht.", grund: "Im Kabel wird nichts gespeichert. Es überträgt die Energie nur." },
  { text: "Man braucht für elektrische Energie keine Quelle.", grund: "Ohne Quelle wird keine Energie übertragen. Ein Stromkreis braucht Batterie, Dynamo oder Steckdose." },
  { text: "Elektrische Energie kann nur Licht machen.", grund: "Aus elektrischer Energie werden auch Bewegung, Schall und thermische Energie." },
  { text: "Elektrische Energie verschwindet im Gerät, die Elektronen sind danach weg.", grund: "Die Elektronen kreisen weiter. Die Energie verschwindet nicht, sie wird umgewandelt." },
  { text: "Elektrische Energie ist immer die einzige Möglichkeit, ein Zimmer zu heizen.", grund: "Man kann auch mit Gas, Holz oder Öl heizen. Elektrische Energie ist nur eine von mehreren Möglichkeiten." },
  { text: "Elektrische Energie muss immer in der Nähe des Kraftwerks genutzt werden.", grund: "Mit Kabeln wird sie über weite Strecken zu den Verbrauchern übertragen." },
];

const BEDEUTUNG_FRAGEN: { frage: string; richtig: string; falsch: Falsch[]; hint: string }[] = [
  { frage: "Warum kann man elektrische Energie leicht weit transportieren?", richtig: "Die Elektronen im Draht übertragen die Energie durch das Kabel.", falsch: [F("Man füllt sie in Tanks und fährt sie hin.", "Elektrische Energie wird nicht getragen, sie wird in Kabeln übertragen."), F("Sie fliegt von selbst durch die Luft zum Haus.", "Elektrische Energie braucht Kabel, in denen sich Elektronen bewegen."), F("Sie wird mit Lastwagen gebracht.", "Lastwagen transportieren Brennstoffe, aber keine elektrische Energie.")], hint: "Wie kommt die Energie vom Kraftwerk in die Steckdose?" },
  { frage: "Was macht einen Schalter für elektrische Energie so praktisch?", richtig: "An und aus geht sofort, ohne Anzünden.", falsch: [F("Man kann damit die Elektronen zählen.", "Ein Schalter zählt nichts. Er öffnet und schließt den Kreis."), F("Man erzeugt damit neue Energie.", "Energie wird nicht erzeugt. Der Schalter schließt nur den Stromkreis."), F("Man füllt damit die Batterie auf.", "Ein Schalter lädt keine Batterie.")], hint: "Vergleiche mit einer Kerze oder einem Holzofen." },
  { frage: "Warum sind Batterien und Akkus nützlich?", richtig: "Sie liefern Energie auch ohne Steckdose.", falsch: [F("Sie erzeugen Energie aus nichts.", "Batterien erzeugen keine Energie. Sie geben gespeicherte chemische Energie ab."), F("Sie liefern ständig neue Elektronen.", "Die Elektronen sind schon im Draht. Die Batterie gibt Energie ab."), F("Sie sind unbegrenzt haltbar.", "Eine Batterie ist leer, wenn ihre gespeicherte Energie abgegeben ist.")], hint: "Was brauchst du, wenn es keine Steckdose gibt?" },
];

const ORTE: { ort: string; richtig: string[]; falsch: { text: string; grund: string }[] }[] = [
  { ort: "zu Hause", richtig: ["Der Kühlschrank hört auf zu kühlen.", "Das Licht an der Decke geht aus.", "Der Elektroherd wird nicht mehr heiß.", "Das WLAN-Gerät und der Fernseher gehen aus."],
    falsch: [{ text: "Die Taschenlampe mit Batterien geht auch aus.", grund: "Die Taschenlampe hängt nicht am Stromnetz." }, { text: "Das Fahrrad ohne Licht kann nicht mehr fahren.", grund: "Das Fahrrad fährt mit deiner Muskelkraft, es braucht keine elektrische Energie aus dem Netz." }, { text: "Eine Kerze brennt nicht mehr.", grund: "Eine Kerze brennt, weil ihr Wachs chemische Energie abgibt. Elektrische Energie braucht sie nicht." }] },
  { ort: "in einem Krankenhaus", richtig: ["Der Kaffeeautomat im Foyer geht aus.", "Der Fernseher im Wartezimmer geht aus.", "Kühlschränke für Medikamente werden langsam warm.", "Aufzüge bleiben stehen."],
    falsch: [{ text: "Das Stethoskop funktioniert nicht mehr.", grund: "Ein Stethoskop leitet Schall durch Schläuche. Elektrische Energie braucht es nicht." }, { text: "Das Fieberthermometer aus Glas zeigt nichts mehr an.", grund: "Ein Glasthermometer arbeitet ohne elektrische Energie." }, { text: "Die Taschenlampe der Ärztin mit Batterien geht aus.", grund: "Die Taschenlampe hängt nicht am Stromnetz." }] },
  { ort: "in einer Schule", richtig: ["Die Lampen im Flur gehen aus.", "Der Beamer und die Computer funktionieren nicht.", "Die elektrische Klingel läutet nicht.", "Die Pumpe der Heizung fällt aus."],
    falsch: [{ text: "Die Kreidetafel lässt sich nicht mehr beschreiben.", grund: "Kreide schreibt mit Muskelkraft, elektrische Energie braucht sie nicht." }, { text: "Die Armbanduhr mit Batterie bleibt stehen.", grund: "Die Armbanduhr hängt nicht am Stromnetz. Sie läuft weiter." }, { text: "Der Taschenrechner mit Solarzelle funktioniert nicht mehr, obwohl es hell ist.", grund: "Die Solarzelle wandelt Strahlungsenergie des Lichts in elektrische Energie um. Das Stromnetz braucht sie nicht." }] },
  { ort: "in einem Supermarkt", richtig: ["Die Kühltruhen werden langsam warm.", "Die Kassen funktionieren nicht mehr.", "Die automatischen Türen gehen nicht mehr auf.", "Die Beleuchtung fällt aus."],
    falsch: [{ text: "Die Einkaufswagen rollen nicht mehr.", grund: "Einkaufswagen rollen durch Muskelkraft, nicht durch elektrische Energie." }, { text: "Das Brot im Regal ist sofort schlecht.", grund: "Brot hält ohne Strom noch einige Tage. Nur gekühlte Ware ist betroffen." }, { text: "Die Taschenlampe des Wachmanns geht aus.", grund: "Die Taschenlampe hängt nicht am Stromnetz." }] },
  { ort: "auf einem Bauernhof", richtig: ["Die Melkmaschine bleibt stehen.", "Die Lüftung im Stall fällt aus.", "Die elektrische Wasserpumpe arbeitet nicht mehr.", "Die Stalllampen gehen aus."],
    falsch: [{ text: "Der Traktor mit Dieselmotor bleibt sofort stehen.", grund: "Ein Dieselmotor wandelt chemische Energie des Diesels um. Er braucht keinen Strom aus dem Netz." }, { text: "Das Fahrrad im Keller lässt sich nicht mehr fahren.", grund: "Das Fahrrad fährt mit deiner Muskelkraft. Es braucht keinen Strom." }, { text: "Die Taschenlampe des Bauern geht aus.", grund: "Die Taschenlampe hängt nicht am Stromnetz." }] },
  { ort: "an einem Bahnhof", richtig: ["Elektrische Züge bleiben stehen.", "Anzeigetafeln und Lautsprecher fallen aus.", "Fahrkartenautomaten funktionieren nicht mehr.", "Rolltreppen bleiben stehen."],
    falsch: [{ text: "Ein Dieselzug bleibt sofort stehen.", grund: "Ein Dieselzug bezieht seine Energie aus dem Diesel, nicht aus dem Stromnetz." }, { text: "Die Dampflok fährt nicht mehr.", grund: "Eine Dampflok braucht Kohle, nicht elektrische Energie." }, { text: "Die Taschenlampe des Schaffners geht aus.", grund: "Die Taschenlampe hängt nicht am Stromnetz." }] },
];

const HILFE: { frage: string; richtig: string; falsch: Falsch[] }[] = [
  { frage: "Das Stromnetz fällt aus. Was kann helfen, damit wichtige Geräte weiterarbeiten?", richtig: "Ein Notstromaggregat, das Diesel als Quelle nutzt.",
    falsch: [F("Ein längeres Kabel: Es liefert dann mehr Energie.", "Ein Kabel liefert keine Energie, es überträgt sie nur."), F("Ein dickerer Stecker: Er speichert Strom.", "Ein Stecker speichert keine Energie."), F("Ein zweiter Schalter: Er erzeugt neue Energie.", "Ein Schalter erzeugt keine Energie. Er öffnet und schließt den Kreis.")] },
  { frage: "Welche Geräte laufen bei einem Stromausfall weiter?", richtig: "Geräte mit Batterie oder Akku laufen weiter.",
    falsch: [F("Alle Geräte, denn Energie geht nie aus.", "Geräte am Netz bekommen keine Energie mehr, wenn das Netz ausfällt."), F("Nur Geräte mit langem Kabel.", "Die Länge des Kabels ändert nichts. Entscheidend ist die Quelle."), F("Geräte, die gerade eingeschaltet sind.", "Eingeschaltet hilft nichts, wenn die Quelle fehlt.")] },
  { frage: "Warum ist eine Taschenlampe mit Batterie bei Stromausfall nützlich?", richtig: "Ihre Batterie ist eine eigene Quelle.",
    falsch: [F("Sie braucht keine Energie.", "Auch die Taschenlampe braucht Energie, sie kommt aus der Batterie."), F("Sie erzeugt ihre Energie selbst aus der Dunkelheit.", "Energie entsteht nicht aus nichts."), F("Sie bekommt Energie aus der Luft.", "Die Energie stammt aus der Batterie.")] },
];

function bedeutung(level: Level, rng: Rng): Gen {
  const name = einName(rng);
  if (level === 1) {
    const namen = BEDEUTUNG.map((b) => b.energie);
    const vorrat: KorbKarte[] = BEDEUTUNG.flatMap((b, korb) => sample(rng, b.geraete, 2).map((text) => ({ text, korb })));
    const fehler = Object.fromEntries(vorrat.map((c) => [c.text, BEDEUTUNG_DENK[c.text] ?? "Stell dir das Gerät eingeschaltet vor: Was siehst, hörst oder spürst du?"]));
    const korb = koerbe(rng, namen, vorrat, pick(rng, [6, 7]), fehler);
    const f = pick(rng, BEDEUTUNG_FRAGEN);
    return aufgabe(pick(rng, [`${name} schaut sich Geräte im Haus an.`, "Elektrische Energie wird in Alltagsgeräten umgewandelt.", `${name} fragt sich, was aus der elektrischen Energie im Gerät wird.`]), [
      step("Sortiere die Geräte nach der Energieart, die du an ihnen nutzt.", [korb], "Wofür nutzt du das Gerät?", korb.left.map((l, i) => `${l}: ${korb.right[korb.answer[i]!]}`).join(". ") + "."),
      step(f.frage, [wahl(rng, f.richtig, f.falsch)], f.hint, f.richtig),
    ], `bedeutung 1 ${korb.left.join(",")} ${f.frage} ${name}`);
  }
  if (level === 2) {
    const ort = pick(rng, ["im Haus", "in der Stadt", "in der Schule", "auf dem Bauernhof", "in einer Werkstatt"]);
    const r = sample(rng, VORTEILE_RICHTIG, 2);
    const w = sample(rng, VORTEILE_FALSCH, 2);
    const opts: Opt[] = [
      ...r.map((x) => ({ label: x.text, ok: true, missing: { message: `Auch das stimmt. ${x.warum}` } }) as Opt),
      ...w.map((x) => ({ label: x.text, ok: false, wrong: { message: x.grund } }) as Opt),
    ];
    const h = pick(rng, HILFE);
    return aufgabe(pick(rng, [`Du schaust dich ${ort} um: Überall steckt elektrische Energie.`, `${name} zählt auf, was ${ort} mit elektrischer Energie läuft.`, `Elektrische Energie wird ${ort} ständig genutzt.`]), [
      step("Warum nutzen Menschen so viel elektrische Energie?", [choiceOf(rng, opts, true)], "Prüfe jede Aussage einzeln: Stimmt sie für Lampe, Herd und Radio?", r.map((x) => x.warum).join(" ")),
      step(h.frage, [wahl(rng, h.richtig, h.falsch)], "Woher bekommt ein Gerät seine Energie, wenn das Netz nichts mehr liefert?", h.richtig),
    ], `bedeutung 2 ${ort} ${r.map((x) => x.text.length).join(",")} ${w.map((x) => x.text.length).join(",")} ${h.frage}`);
  }
  const o = pick(rng, ORTE);
  const r = sample(rng, o.richtig, 3);
  const w = sample(rng, o.falsch, 3);
  const vorrat: KorbKarte[] = [...r.map((text) => ({ text, korb: 0 })), ...w.map((x) => ({ text: x.text, korb: 1 }))];
  const fehler: Record<string, string> = {
    ...Object.fromEntries(r.map((x) => [x, "Doch, das passiert: Das Gerät hängt am Stromnetz und bekommt dann keine Energie."])),
    ...Object.fromEntries(w.map((x) => [x.text, x.grund])),
  };
  const h = pick(rng, HILFE);
  const korb = koerbe(rng, ["Das passiert wirklich", "Das passiert nicht"], vorrat, 6, fehler);
  return aufgabe(pick(rng, [`Das Stromnetz fällt ${o.ort} viele Stunden lang aus.`, `Ein Unwetter legt das Stromnetz lahm. Du bist ${o.ort}.`, `Ein Stromausfall betrifft die ganze Gegend. Du bist ${o.ort}.`]), [
    step("Sortiere die Aussagen: Was passiert beim Stromausfall wirklich, was nicht?", [korb], "Betroffen sind Geräte, die elektrische Energie aus dem Netz brauchen.", `Das passiert wirklich: ${r.join(" ")}`),
    step(h.frage, [wahl(rng, h.richtig, h.falsch)], "Woher bekommt ein Gerät seine Energie, wenn das Netz nichts mehr liefert?", h.richtig),
  ], `bedeutung 3 ${o.ort} ${korb.left.join("|")} ${h.frage}`);
}

export const phy7KreisSpracheBlocks: BlockDef[] = [
  block("kreis-fachsprache", fachsprache),
  block("kreis-bedeutung", bedeutung),
];
