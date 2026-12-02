// Aussagen für „Wer hat recht?“ (energie-6-neu.ts): Klassenchat, zwei Aussagen in Kindersprache. Höchstens eine Aussage widerspricht dem
// Unterrichtsmodell (MATERIAL-ENERGIE-7.md). Alltagswörter und Wörter, die im Unterricht nicht vorkommen („Lichtenergie“, „Wärmeenergie“,
// „Energie ist weg“ …), stehen NUR in `falsch` (das als Sprechblase erscheint); alle anderen Texte (Gründe, Rückmeldungen, richtiggestellte
// Fassung) benutzen die Fachsprache und nennen das Alltagswort nie.

/** Eine Aussage, die dem Unterrichtsmodell widerspricht, mit der Richtigstellung und den drei Gründen */
export interface Fall {
  /** Thema im Klassenchat (kurz, ohne Lösung) */
  thema: string;
  /** richtige Aussage der anderen Person */
  ok: string;
  /** falsche Aussage in Kindersprache (nur in der Sprechblase) */
  falsch: string;
  /** richtiggestellte Fassung der falschen Aussage (ganzer Satz bzw. ganze Sätze; der Kern steht in **fett**) */
  fix: string;
  /** Gründe, warum die Aussage nicht stimmt: [richtig, Irrtum 1, Irrtum 2] */
  grund: [string, string, string];
  /** Rückmeldung, wenn Irrtum 1 bzw. Irrtum 2 gewählt wurde (ohne die Lösung zu nennen) */
  irrtum: [string, string];
  /** Tipp zur Grund-Frage */
  tipp: string;
  /** erste Rückmeldung bei falscher Wahl (konkreter Denkanstoß zu diesem Thema, ohne die Lösung) */
  pruefe: string;
}

/** Zwei richtige Aussagen (verschiedene Sätze) */
export interface FallBeide {
  thema: string;
  a: string;
  b: string;
  /** warum beide stimmen: [richtig, Irrtum 1, Irrtum 2] */
  grund: [string, string, string];
  irrtum: [string, string];
  /** die Zusammenfassung der Lösung (Fachsprache, **fett**) */
  fix: string;
  tipp: string;
  /** erste Rückmeldung bei falscher Wahl (ohne die Lösung) */
  pruefe: string;
}

/** frühere Wortlaute der richtigen Begründung (neu → alt): nur für den Fingerabdruck. Die richtige Begründung ist nie die längste der drei. */
export const GRUND_ALT: Record<string, string> = {
  "Der Föhn bläst auch die Luft heraus, darum kommt noch Bewegungsenergie dazu.": "Der Föhn bläst auch die Luft heraus: Bewegungsenergie kommt dazu.",
  "Das Wasser im See liegt hoch, darum hat es Höhenenergie.": "Weil das Wasser im See hoch über dem Tal liegt, hat es Höhenenergie.",
  "Die Energie in heißem Tee heißt thermische Energie.": "Die Energie in heißen Dingen wie Tee heißt thermische Energie.",
  "Was man hören kann, trägt Energie: die Schallenergie.": "Alles, was man hören kann, trägt Energie, die heißt Schallenergie.",
  "Nahrung speichert Energie, die chemische Energie heißt.": "Nahrung und Brennstoffe speichern Energie, die chemische Energie heißt.",
  "Energie verschwindet nicht. Sie strömt nur in die Umgebung.": "Energie verschwindet nicht. Sie wurde umgewandelt und strömt in die Umgebung.",
  "Eine Batterie speichert chemische Energie, elektrische gibt sie erst ab.": "Eine Batterie speichert chemische Energie. Elektrische Energie gibt sie erst beim Abgeben ab.",
  "Motor und Generator sind vertauscht: Der Motor nimmt elektrische Energie auf.": "Motor und Generator sind vertauscht: Der Elektromotor nimmt elektrische Energie auf.",
  "Die Bewegungsenergie wird zu thermischer Energie in Ball, Boden und Luft.": "Die Bewegungsenergie verschwindet nicht. Sie wird zu thermischer Energie in der Umgebung.",
  "Er arbeitet andersherum als das Mikrofon: aus elektrischer Energie wird Schall.": "Er wandelt in die andere Richtung um als das Mikrofon: elektrische Energie wird zu Schall.",
  "Die Höhenenergie wird zu Bewegungsenergie. Die Energie ist nicht weg.": "Die Höhenenergie wird beim Hinunterfahren zu Bewegungsenergie. Die Energie ist nicht weg.",
  "Der Akku speichert chemische Energie. Beim Laden wird elektrische umgewandelt.": "Der Akku speichert chemische Energie. Beim Laden wird elektrische Energie umgewandelt.",
  "Das Wasser liegt hoch: Der See speichert Höhenenergie, der Generator macht Strom.": "Das Wasser liegt hoch: Der See speichert Höhenenergie, erst der Generator macht Strom.",
  "Der Akku speichert chemische Energie und wandelt beim Laden und Abgeben um.": "Der Akku speichert chemische Energie, wandelt aber beim Laden und beim Abgeben um.",
  "Er speichert Spannenergie und wandelt sie beim Loslassen um.": "Aufgeblasen speichert er Spannenergie, beim Loslassen wandelt er um.",
  "Die Summe bleibt immer gleich, am Ende steckt sie in der Umgebung um den Flummi.": "Die Summe bleibt immer gleich. Am Ende steckt sie als thermische Energie in der Umgebung.",
  "Das Wasser fällt und treibt das Wasserrad an: Es nimmt Höhenenergie auf.": "Das Wasser fällt nach unten und treibt das Wasserrad an: Es nimmt Höhenenergie auf.",
  "Der Generator nimmt Bewegungsenergie auf, die das Wasserrad zuvor geliefert hat.": "Der Generator nimmt Bewegungsenergie auf, die das Wasserrad vorher aus der Höhenenergie macht.",
  "Er speichert Spannenergie und wandelt beim Loslassen in Bewegungsenergie um.": "Aufgeblasen speichert er Spannenergie, beim Loslassen wird daraus Bewegungsenergie.",
  "Beide beschreiben verschiedene Stellen der Kette, die Lampe folgt dem Dynamo.": "Beide beschreiben verschiedene Stellen derselben Kette, die Lampe folgt dem Dynamo.",
  "Beide wandeln um, aber in entgegengesetzter Richtung, an anderer Stelle.": "Beide wandeln um, aber in entgegengesetzter Richtung, jede an anderer Stelle.",
};

// ---------------------------------------------------------------------------
// Stufe 1: ein Fachwort-Fehler (Alltagswort statt der Energieart)

export const FAELLE_1: Fall[] = [
  {
    thema: "Solarzelle",
    ok: "Eine Solarzelle liefert elektrische Energie.",
    falsch: "Eine Solarzelle macht aus Lichtenergie elektrische Energie.",
    fix: "Eine Solarzelle macht aus **Strahlungsenergie** elektrische Energie.",
    grund: [
      "Das Licht der Sonne trägt Strahlungsenergie, die die Solarzelle aufnimmt.",
      "Die Solarzelle macht aus Licht nur thermische Energie und keine elektrische.",
      "Die Solarzelle erzeugt die elektrische Energie neu und nimmt keine auf.",
    ],
    irrtum: ["Die Solarzelle gibt wirklich elektrische Energie ab. Suche den Fehler an einer anderen Stelle des Satzes.", "Energie wird nicht neu erzeugt, sie wird umgewandelt. Prüfe die Namen der Energiearten."],
    tipp: "Prüfe jedes Wort, das eine Energieart benennt. Heißt sie im Unterricht wirklich so?",
    pruefe: "Beide Sätze handeln von der Solarzelle. Heißt jede Energieart darin im Unterricht wirklich so?",
  },
  {
    thema: "Herdplatte",
    ok: "Eine Herdplatte wandelt elektrische Energie um.",
    falsch: "Eine Herdplatte gibt Wärmeenergie ab.",
    fix: "Eine Herdplatte gibt **thermische Energie** ab.",
    grund: [
      "Heiße Dinge haben thermische Energie, und die gibt die Herdplatte ab.",
      "Eine Herdplatte gibt gar keine Energie ab, sie nimmt nur welche auf.",
      "Eine Herdplatte gibt Strahlungsenergie ab, weil sie manchmal rot glüht.",
    ],
    irrtum: ["Die Herdplatte gibt Energie ab, das ist richtig. Prüfe, wie die Energieart heißt.", "Die Herdplatte wird vor allem heiß. Prüfe, welche Energieart zu „heiß“ gehört."],
    tipp: "Eine Energieart hat im Unterricht einen festen Namen. Prüfe, ob der Name stimmt.",
    pruefe: "Beide Sätze handeln von der Herdplatte. Kennst du jede Energieart darin unter diesem Namen?",
  },
  {
    thema: "Stausee",
    ok: "Fließendes Wasser hat Bewegungsenergie.",
    falsch: "Das Wasser im Stausee hat Lageenergie.",
    fix: "Das Wasser im Stausee hat **Höhenenergie**.",
    grund: [
      "Das Wasser im See liegt hoch, darum hat es Höhenenergie.",
      "Das Wasser im See hat Bewegungsenergie, weil es so viel Wasser ist.",
      "Ruhendes Wasser hat keine Energie, erst fließendes hat welche.",
    ],
    irrtum: ["Ruhendes Wasser bewegt sich nicht. Achte darauf, was am Stausee besonders ist.", "Auch das Wasser, das oben liegt, hat Energie. Prüfe, wie die Energieart heißt."],
    tipp: "Wovon hängt die Energie des Wassers im See ab? Prüfe dann den Namen der Energieart.",
    pruefe: "Beide Sätze handeln von Wasser. Passen die Namen der Energiearten zu unserer Liste?",
  },
  {
    thema: "Kabel und Batterie",
    ok: "Eine Batterie kann ein Lämpchen zum Leuchten bringen.",
    falsch: "Im Kabel fließt Elektroenergie.",
    fix: "Im Kabel fließt **elektrische Energie**.",
    grund: [
      "Die Energie, die im Kabel fließt, heißt elektrische Energie.",
      "Im Kabel fließt gar keine Energie, es gibt nur den Strom.",
      "Im Kabel fließt chemische Energie, genau wie in der Batterie.",
    ],
    irrtum: ["Der Strom im Kabel trägt Energie. Prüfe den Namen der Energieart.", "In der Batterie steckt chemische Energie, im Kabel fließt eine andere Energieart."],
    tipp: "Prüfe, ob das Wort für die Energieart genauso im Unterricht vorkommt.",
    pruefe: "Beide Sätze handeln von Strom und Energie. Stehen darin nur Namen aus unserer Liste der Energiearten?",
  },
  {
    thema: "Tee",
    ok: "Ein heißer Tee gibt nach und nach Energie an die Luft ab.",
    falsch: "Der heiße Tee hat viel Wärme.",
    fix: "Der heiße Tee hat viel **thermische Energie**.",
    grund: [
      "Die Energie in heißem Tee heißt thermische Energie.",
      "Ein Tee hat keine Energie, er hat nur eine hohe Temperatur.",
      "Der Tee hat viel Strahlungsenergie, weil man den Dampf sieht.",
    ],
    irrtum: ["Der Tee hat Energie, das stimmt. Prüfe, wie die Energieart heißt.", "Dampf ist kein Licht. Prüfe, welche Energieart zu „heiß“ gehört."],
    tipp: "Sagt die Aussage, welche Energieart im Tee steckt? Wenn nicht, fehlt ihr der Name.",
    pruefe: "Beide Sätze handeln von heißen Dingen. Stehen darin nur Namen aus unserer Liste der Energiearten?",
  },
  {
    thema: "Bogen",
    ok: "Der losgelassene Bogen gibt dem Pfeil Bewegungsenergie.",
    falsch: "Der gespannte Bogen hat Federenergie.",
    fix: "Der gespannte Bogen hat **Spannenergie**.",
    grund: [
      "In gespannten und verformten Dingen steckt Spannenergie.",
      "Ein gespannter Bogen hat Höhenenergie, weil man ihn hoch hält.",
      "Ein gespannter Bogen hat noch keine Energie, erst der Pfeil danach.",
    ],
    irrtum: ["Wie hoch der Bogen gehalten wird, spielt keine Rolle. Achte darauf, was am Bogen verformt ist.", "Auch der ruhende, gespannte Bogen hat schon Energie. Prüfe den Namen der Energieart."],
    tipp: "Was ist am Bogen anders als im entspannten Zustand? Prüfe damit den Namen der Energieart.",
    pruefe: "Beide Sätze handeln vom Bogen. Heißt jede Energieart darin im Unterricht wirklich so?",
  },
  {
    thema: "Lampe",
    ok: "Eine Glühlampe wandelt elektrische Energie um.",
    falsch: "Das Licht einer Lampe ist Lichtenergie.",
    fix: "Das Licht einer Lampe trägt **Strahlungsenergie**.",
    grund: [
      "Das Licht der Lampe trägt Energie, und die heißt Strahlungsenergie.",
      "Das Licht einer Lampe ist thermische Energie, weil die Lampe heiß wird.",
      "Licht trägt gar keine Energie, es macht nur die Umgebung sichtbar.",
    ],
    irrtum: ["Die Lampe wird auch heiß, aber das Licht selbst hat einen anderen Namen.", "Licht trägt Energie. Prüfe, wie die Energieart heißt."],
    tipp: "Welche Energieart gehört zu Licht? Vergleiche mit der Aussage.",
    pruefe: "Beide Sätze handeln von der Lampe. Kennst du jede Energieart darin unter diesem Namen?",
  },
  {
    thema: "Lautsprecher",
    ok: "Ein Lautsprecher braucht elektrische Energie.",
    falsch: "Der Lautsprecher macht Klangenergie.",
    fix: "Der Lautsprecher macht **Schallenergie**.",
    grund: [
      "Was man hören kann, trägt Energie: die Schallenergie.",
      "Der Lautsprecher macht gar keine Energie, nur Geräusche und Töne.",
      "Der Lautsprecher macht Bewegungsenergie, weil die Membran wackelt.",
    ],
    irrtum: ["Was man hört, trägt Energie. Prüfe den Namen der Energieart.", "Die Membran bewegt sich zwar, aber das Ziel des Lautsprechers ist etwas, das man hört."],
    tipp: "Welche Energieart gehört zu allem, was man hören kann?",
    pruefe: "Beide Sätze handeln vom Lautsprecher. Stehen darin nur Namen aus unserer Liste der Energiearten?",
  },
  {
    thema: "Batterie",
    ok: "Eine Taschenlampe leuchtet, solange die Batterie noch Energie abgeben kann.",
    falsch: "In der Batterie steckt Stromenergie.",
    fix: "In der Batterie steckt **chemische Energie**.",
    grund: [
      "In einer Batterie steckt schon vor dem Einschalten chemische Energie.",
      "In der Batterie steckt Strahlungsenergie, weil sie Lampen leuchten lässt.",
      "In der Batterie steckt noch keine Energie, sie liefert nur den Strom.",
    ],
    irrtum: ["Die Lampe leuchtet erst später mit Strahlungsenergie. Was steckt schon vorher in der Batterie?", "In der Batterie steckt Energie. Prüfe den Namen der Energieart."],
    tipp: "Was steckt in einer Batterie, bevor sie etwas abgibt?",
    pruefe: "Beide Sätze handeln von der Batterie. Heißt jede Energieart darin im Unterricht wirklich so?",
  },
  {
    thema: "Wind",
    ok: "Im Wind steckt Bewegungsenergie.",
    falsch: "Wind hat Windenergie.",
    fix: "Wind hat **Bewegungsenergie**.",
    grund: [
      "Wind ist Luft in Bewegung, darum hat er Bewegungsenergie.",
      "Wind hat Höhenenergie, weil er hoch über dem Boden weht.",
      "Wind hat keine Energie, er ist ja nur Luft und sonst nichts.",
    ],
    irrtum: ["Wind weht nicht unbedingt von oben. Achte darauf, was die Luft tut.", "Bewegte Luft kann zum Beispiel ein Windrad drehen. Prüfe den Namen der Energieart."],
    tipp: "Was macht die Luft, wenn Wind weht? Welche Energieart gehört dazu?",
    pruefe: "Beide Sätze handeln vom Wind. Kennst du jede Energieart darin unter diesem Namen?",
  },
  {
    thema: "Kerze",
    ok: "Im Wachs der Kerze steckt chemische Energie.",
    falsch: "Eine Kerze gibt Licht und Wärme ab.",
    fix: "Eine Kerze gibt **Strahlungsenergie** und **thermische Energie** ab.",
    grund: [
      "Licht trägt Strahlungsenergie, die Energie in heißen Dingen heißt thermische Energie.",
      "Die Kerze gibt keine Energie ab, sie verbrennt nur das Wachs und ist dann leer.",
      "Eine Kerze gibt vor allem Schallenergie ab, weil die Flamme leise knistert und zischt.",
    ],
    irrtum: ["Beim Brennen gibt die Kerze Energie ab. Prüfe die Namen der Energiearten.", "Die Flamme knistert höchstens leise. Wichtiger sind Licht und heiße Luft."],
    tipp: "Wird in der Aussage jede Energieart mit ihrem Namen genannt?",
    pruefe: "Beide Sätze handeln von der Kerze. Steht jede Energieart darin mit ihrem Namen aus dem Unterricht?",
  },
  {
    thema: "Schaukel",
    ok: "Ganz unten hat die Schaukel die meiste Bewegungsenergie.",
    falsch: "Wenn die Schaukel ganz oben ist, hat sie Lageenergie.",
    fix: "Wenn die Schaukel ganz oben ist, hat sie **Höhenenergie**.",
    grund: [
      "Ganz oben ist die Schaukel am höchsten, also hat sie dort Höhenenergie.",
      "Ganz oben hat die Schaukel Bewegungsenergie, weil sie gleich losschwingt.",
      "Ganz oben hat die Schaukel keine Energie, weil sie kurz stillsteht.",
    ],
    irrtum: ["Oben steht die Schaukel kurz still. Prüfe, was sie dort hat.", "Auch wenn sie stillsteht, hat sie Energie. Prüfe, wie die Energieart heißt."],
    tipp: "Wo ist die Schaukel ganz oben, und wie heißt die Energieart dort?",
    pruefe: "Beide Sätze handeln von der Schaukel. Kennst du jede Energieart darin unter diesem Namen?",
  },
  {
    thema: "Feder",
    ok: "Eine zusammengedrückte Feder springt zurück, wenn man loslässt.",
    falsch: "In der zusammengedrückten Feder steckt Dehnenergie.",
    fix: "In der zusammengedrückten Feder steckt **Spannenergie**.",
    grund: [
      "In zusammengedrückten und gedehnten Dingen steckt Spannenergie.",
      "In der Feder steckt Bewegungsenergie, weil sie gleich springt.",
      "In der Feder steckt Höhenenergie, weil sie oben auf dem Tisch liegt.",
    ],
    irrtum: ["Die Feder bewegt sich noch nicht. Achte auf das, was an ihr verformt ist.", "Es kommt nicht darauf an, wo die Feder liegt. Prüfe den Namen der Energieart."],
    tipp: "Woran erkennst du, dass in der Feder Energie steckt? Prüfe den Namen.",
    pruefe: "Beide Sätze handeln von der Feder. Heißt jede Energieart darin im Unterricht wirklich so?",
  },
  {
    thema: "Frühstück",
    ok: "Im Brot steckt chemische Energie, die der Körper nutzen kann.",
    falsch: "Mein Körper hat Nahrungsenergie vom Frühstück.",
    fix: "Mein Körper hat **chemische Energie** vom Frühstück.",
    grund: [
      "Nahrung speichert Energie, die chemische Energie heißt.",
      "Nahrung hat keine Energie, die entsteht erst bei der Bewegung danach.",
      "Der Körper hat thermische Energie vom Essen, weil es warm ist.",
    ],
    irrtum: ["Nahrung gibt dem Körper Energie. Prüfe, wie die Energieart heißt.", "Kaltes Essen hat auch Energie. Prüfe, welche Energieart in Nahrung steckt."],
    tipp: "In welcher Energieart steckt die Energie von Nahrung und Brennstoffen?",
    pruefe: "Beide Sätze handeln vom Essen. Stehen darin nur Namen aus unserer Liste der Energiearten?",
  },
];

// ---------------------------------------------------------------------------
// Stufe 2: ein Modell-Fehler (Speicher, Wandler, Energie bleibt erhalten)

export const FAELLE_2: Fall[] = [
  {
    thema: "Handy-Akku",
    ok: "Beim Laden nimmt der Akku Energie auf.",
    falsch: "Mein Handy-Akku ist leer, die Energie ist weg.",
    fix: "Die Energie ist nicht weg: Der Akku hat seine chemische Energie abgegeben, sie steckt jetzt **in der Umgebung**.",
    grund: [
      "Energie verschwindet nicht. Sie strömt nur in die Umgebung.",
      "Die Energie steckt noch im leeren Akku, man kann sie nur nicht mehr nutzen.",
      "Die Energie ist zu Strahlungsenergie geworden und leuchtet noch im Display.",
    ],
    irrtum: ["Ein leerer Akku hat seine chemische Energie abgegeben. Beim Benutzen wird das Handy ein wenig warm. Wohin strömt diese Energie?", "Das Display ist ausgeschaltet. Achte darauf, wo die Energie landet, wenn das Handy benutzt wird."],
    tipp: "Kann Energie ganz verschwinden? Wohin strömt sie, wenn man das Handy benutzt?",
    pruefe: "Beide Sätze handeln vom Akku. Bleibt die Energie in beiden Sätzen erhalten?",
  },
  {
    thema: "Batterie",
    ok: "Beim Leuchten gibt die Batterie elektrische Energie ab.",
    falsch: "Die Batterie speichert elektrische Energie.",
    fix: "Die Batterie speichert **chemische Energie**. Elektrische Energie gibt sie erst ab.",
    grund: [
      "Eine Batterie speichert chemische Energie, elektrische gibt sie erst ab.",
      "Eine Batterie speichert gar keine Energie, sie macht sie erst, wenn man sie einschaltet.",
      "Eine Batterie speichert Strahlungsenergie, weil damit Lampen leuchten können.",
    ],
    irrtum: ["Eine Batterie speichert Energie, schon bevor man sie einschaltet. Prüfe, welche Energieart das ist.", "Die Lampe leuchtet erst später mit Strahlungsenergie. Prüfe, was die Batterie speichert."],
    tipp: "Was ist der Unterschied zwischen dem, was in der Batterie steckt, und dem, was sie abgibt?",
    pruefe: "Beide Sätze handeln von der Batterie. Was bewahrt sie auf, und was gibt sie ab?",
  },
  {
    thema: "Motor und Generator",
    ok: "Ein Dynamo am Fahrrad macht aus Bewegungsenergie elektrische Energie.",
    falsch: "Der Elektromotor macht aus Bewegungsenergie elektrische Energie.",
    fix: "Der Elektromotor macht aus **elektrischer Energie Bewegungsenergie**. Aus Bewegungsenergie elektrische Energie macht ein Generator.",
    grund: [
      "Motor und Generator sind vertauscht: Der Motor nimmt elektrische Energie auf.",
      "Ein Elektromotor macht aus Bewegungsenergie nur thermische Energie, sonst nichts.",
      "Ein Elektromotor macht aus elektrischer Energie Spannenergie, wie bei einer Feder.",
    ],
    irrtum: ["Prüfe, in welche Richtung der Motor umwandelt: Was nimmt er auf, was gibt er ab?", "Ein Motor spannt nichts. Prüfe, was er aufnimmt und was er abgibt."],
    tipp: "Ein Motor ist das Gegenstück zum Generator. Was nimmt jeder von beiden auf?",
    pruefe: "Beide Sätze handeln von Motor und Generator. Was nimmt jedes Gerät auf, was gibt es ab?",
  },
  {
    thema: "Generator und Elektromotor",
    ok: "Ein Elektromotor kann zum Beispiel einen Ventilator antreiben.",
    falsch: "Ein Generator macht aus elektrischer Energie Bewegungsenergie.",
    fix: "Ein Generator macht aus **Bewegungsenergie elektrische Energie**. Aus elektrischer Energie Bewegungsenergie macht ein Elektromotor.",
    grund: [
      "Generator und Motor sind vertauscht: Der Generator nimmt Bewegungsenergie auf.",
      "Ein Generator macht aus elektrischer Energie vor allem Schallenergie, also Lärm.",
      "Ein Generator speichert die elektrische Energie, wie es ein Akku tut.",
    ],
    irrtum: ["Ein Generator macht höchstens nebenbei etwas Geräusch. Prüfe, was er aufnimmt und was er abgibt.", "Ein Generator speichert nichts, er wandelt um. Prüfe, was er aufnimmt."],
    tipp: "Ein Generator wird zum Beispiel vom Wasser oder vom Wind angetrieben. Was nimmt er also auf?",
    pruefe: "Beide Sätze handeln von Generator und Motor. Wer nimmt welche Energieart auf?",
  },
  {
    thema: "Glühlampe",
    ok: "Eine Glühlampe nimmt elektrische Energie auf, wenn sie leuchtet.",
    falsch: "Die Glühlampe macht aus elektrischer Energie nur Licht.",
    fix: "Die Glühlampe macht aus elektrischer Energie **Strahlungsenergie**. Nebenbei strömt thermische Energie in die Umgebung.",
    grund: [
      "Die Lampe wird auch warm: Nebenbei strömt thermische Energie in die Umgebung.",
      "Die Lampe macht aus elektrischer Energie nur thermische Energie und kein Licht.",
      "Das Warmwerden der Lampe ist nur Strahlungsenergie, die man auf der Haut spürt.",
    ],
    irrtum: ["Die Lampe leuchtet auch. Prüfe, wie beides zusammenpasst.", "Strahlungsenergie trägt das Licht. Die Lampe wird auch heiß, und das ist eine andere Energieart. Prüfe, wohin sie strömt."],
    tipp: "Halte die Hand in die Nähe einer leuchtenden Glühlampe. Was spürst du?",
    pruefe: "Beide Sätze handeln von der Glühlampe. Gibt sie wirklich nur das ab, was in einem der Sätze steht?",
  },
  {
    thema: "Ball",
    ok: "Ein rollender Ball hat Bewegungsenergie.",
    falsch: "Der Ball bleibt liegen, seine Bewegungsenergie ist weg.",
    fix: "Seine Bewegungsenergie ist nicht weg: Sie ist zu **thermischer Energie** geworden und steckt in der Umgebung.",
    grund: [
      "Die Bewegungsenergie wird zu thermischer Energie in Ball, Boden und Luft.",
      "Die Bewegungsenergie ist zu Höhenenergie geworden, weil der Ball am Boden liegt.",
      "Die Bewegungsenergie wurde im Ball gespeichert, deshalb liegt er jetzt ganz ruhig.",
    ],
    irrtum: ["Der Boden liegt tief, nicht hoch. Wohin strömt die Energie beim Bremsen?", "Ein ruhender Ball hat keine Bewegungsenergie. Wo steckt die Energie dann?"],
    tipp: "Was wird beim Bremsen ein kleines bisschen wärmer? Wohin ist die Energie gekommen?",
    pruefe: "Beide Sätze handeln vom Ball. Bleibt die Energie in beiden Sätzen erhalten?",
  },
  {
    thema: "Solarzelle",
    ok: "Eine Solarzelle braucht Licht.",
    falsch: "Die Solarzelle erzeugt Energie.",
    fix: "Die Solarzelle **wandelt** Strahlungsenergie in elektrische Energie **um**. Energie wird nicht erzeugt.",
    grund: [
      "Energie wird nie neu erzeugt. Die Solarzelle wandelt Strahlungsenergie um.",
      "Die Solarzelle speichert das Sonnenlicht und gibt es später als Strom ab.",
      "Die Solarzelle macht aus Strahlungsenergie nur thermische Energie, keinen Strom.",
    ],
    irrtum: ["Eine Solarzelle ist kein Speicher wie ein Akku. Prüfe, was mit der Energie geschieht, während die Sonne scheint.", "Eine Solarzelle liefert Strom. Prüfe, welche Energieart am Ende bei ihr herauskommt."],
    tipp: "Was muss die Solarzelle aufnehmen, damit sie etwas abgeben kann?",
    pruefe: "Beide Sätze handeln von der Solarzelle. Kann ein Gerät Energie neu machen?",
  },
  {
    thema: "Wandler",
    ok: "Bei jedem Wandler bleibt die Summe der Energie gleich.",
    falsch: "Ein Wandler macht aus 10 Teilen Energie nur 8 Teile, die anderen 2 verschwinden.",
    fix: "Alle 10 Teile bleiben erhalten: 8 Teile sind nützlich, **2 Teile strömen als thermische Energie in die Umgebung**.",
    grund: [
      "Energie verschwindet nicht. Die fehlenden 2 Teile strömen in die Umgebung.",
      "Die 2 Teile bleiben im Wandler stecken und werden dort zu chemischer Energie.",
      "Der Wandler zählt nur die nützlichen Teile, die anderen gibt es gar nicht.",
    ],
    irrtum: ["Im Wandler sammelt sich nichts an. Wohin strömen die anderen 2 Teile?", "Die anderen 2 Teile gibt es wirklich. Wohin strömen sie?"],
    tipp: "Die Summe der Energie bleibt gleich. Wohin können die 2 Teile gekommen sein?",
    pruefe: "Beide Sätze handeln von der Summe der Energie. Bleibt sie in beiden gleich?",
  },
  {
    thema: "Lautsprecher und Mikrofon",
    ok: "Ein Mikrofon macht aus Schallenergie elektrische Energie.",
    falsch: "Ein Lautsprecher macht aus Schallenergie elektrische Energie.",
    fix: "Ein Lautsprecher macht aus **elektrischer Energie Schallenergie**.",
    grund: [
      "Er arbeitet andersherum als das Mikrofon: aus elektrischer Energie wird Schall.",
      "Ein Lautsprecher speichert den Schall wie ein Akku und gibt ihn später ab.",
      "Ein Lautsprecher macht aus elektrischer Energie thermische Energie, sonst nichts.",
    ],
    irrtum: ["Ein Lautsprecher speichert nichts. Prüfe, was er aufnimmt und was er abgibt.", "Der Lautsprecher wird höchstens ein wenig warm. Prüfe, was man am Ende hört."],
    tipp: "Ein Lautsprecher macht Musik. Was nimmt er dafür auf?",
    pruefe: "Beide Sätze handeln von Schall und elektrischer Energie. In welche Richtung wandelt jedes Gerät um?",
  },
  {
    thema: "Skatepark",
    ok: "Oben am Rand hat die Skaterin nur Höhenenergie.",
    falsch: "Ganz unten hat die Skaterin keine Energie mehr, weil sie nicht mehr hoch ist.",
    fix: "Ganz unten hat die Skaterin **Bewegungsenergie**. Ihre Höhenenergie ist zu Bewegungsenergie geworden.",
    grund: [
      "Die Höhenenergie wird zu Bewegungsenergie. Die Energie ist nicht weg.",
      "Ganz unten ist die Energie in die Bahn übergegangen und steckt jetzt dort.",
      "Ganz unten hat sie mehr Energie als oben, weil sie dort am schnellsten ist.",
    ],
    irrtum: ["Die Bahn wird höchstens ein wenig warm. Prüfe, was die schnelle Skaterin ganz unten hat.", "Die Summe der Energie bleibt gleich. Prüfe, ob unten mehr entstehen kann."],
    tipp: "Wie schnell ist die Skaterin ganz unten? Welche Energieart gehört zur Geschwindigkeit?",
    pruefe: "Beide Sätze handeln von der Skaterin. Bleibt die Summe der Energie in beiden Sätzen gleich?",
  },
  {
    thema: "Wasserkocher",
    ok: "Ein Wasserkocher macht Wasser heiß.",
    falsch: "Im Wasserkocher verschwindet die elektrische Energie.",
    fix: "Der Wasserkocher **wandelt elektrische Energie in thermische Energie um**. Die Energie bleibt erhalten.",
    grund: [
      "Er wandelt elektrische in thermische Energie um, die Energie bleibt dabei erhalten.",
      "Der Wasserkocher macht aus elektrischer Energie vor allem Bewegungsenergie, weil das Wasser blubbert.",
      "Der Wasserkocher holt die thermische Energie nur aus dem kalten Wasser selbst.",
    ],
    irrtum: ["Das Blubbern ist nur eine Nebensache. Prüfe, was das Wasser am Ende hat.", "Das Wasser nimmt thermische Energie auf, es erzeugt keine. Prüfe, woher sie kommt."],
    tipp: "Das Wasser wird heiß. Woher kommt die Energie dafür?",
    pruefe: "Beide Sätze handeln vom Wasserkocher. Bleibt die Energie in beiden Sätzen erhalten?",
  },
  {
    thema: "Gummiband",
    ok: "Ein losgelassenes Gummiband gibt Bewegungsenergie ab.",
    falsch: "Das gespannte Gummiband hat Bewegungsenergie, weil es gleich zurückschnellt.",
    fix: "Das gespannte Gummiband hat **Spannenergie**, weil es gedehnt ist.",
    grund: [
      "Das Gummiband ist gedehnt: In ihm steckt Spannenergie, solange es ruht.",
      "Das Gummiband hat Höhenenergie, weil es nach oben gespannt ist.",
      "In einem ruhenden Gummiband steckt keine Energie, erst wenn es losschnellt.",
    ],
    irrtum: ["Das Gummiband ruht noch. Überlege, was sich an ihm verändert hat.", "Auch ein ruhendes Gummiband kann Energie haben. Prüfe, woran man sie erkennt."],
    tipp: "Wie sieht das Gummiband aus, wenn man es spannt?",
    pruefe: "Beide Sätze handeln vom Gummiband. Was hat das gespannte Band, solange es ruht?",
  },
  {
    thema: "Akku",
    ok: "Beim Laden nimmt ein Akku elektrische Energie auf.",
    falsch: "Beim Laden speichert der Akku elektrische Energie.",
    fix: "Beim Laden wandelt der Akku elektrische Energie in **chemische Energie** um und speichert diese.",
    grund: [
      "Der Akku speichert chemische Energie. Beim Laden wird elektrische umgewandelt.",
      "Der Akku speichert beim Laden thermische Energie, denn er wird dabei warm.",
      "Beim Laden speichert der Akku gar nichts, erst beim Benutzen nimmt er Energie auf.",
    ],
    irrtum: ["Der Akku wird beim Laden warm, aber das ist nur ein Nebenstrom. Prüfe, was er aufbewahrt.", "Beim Laden nimmt der Akku Energie auf. Prüfe, in welcher Art er sie speichert."],
    tipp: "Was passiert mit der elektrischen Energie, wenn der Akku sie speichert?",
    pruefe: "Beide Sätze handeln vom Laden. In welcher Energieart bewahrt der Akku die Energie auf?",
  },
  {
    thema: "Stausee",
    ok: "Das Wasser oben im Stausee kann später eine Turbine antreiben.",
    falsch: "Der Stausee speichert elektrische Energie.",
    fix: "Der Stausee speichert **Höhenenergie**. Erst Wasserrad und Generator machen daraus elektrische Energie.",
    grund: [
      "Das Wasser liegt hoch: Der See speichert Höhenenergie, der Generator macht Strom.",
      "Der Stausee speichert Spannenergie, weil das Wasser mit großer Kraft gegen die Staumauer drückt.",
      "Der Stausee speichert gar nichts, erst das Kraftwerk darunter hat einen Speicher.",
    ],
    irrtum: ["In Spannenergie steckt etwas Gedehntes oder Zusammengedrücktes. Prüfe, wovon die Energie des Wassers im See abhängt.", "Das Wasser im See liegt hoch über dem Tal. Prüfe, was es dort oben hat."],
    tipp: "Was braucht man zwischen Stausee und Steckdose?",
    pruefe: "Beide Sätze handeln vom Stausee. Welche Energieart steckt im Wasser, das oben liegt?",
  },
];

// ---------------------------------------------------------------------------
// Stufe 3: gemischt (feine Fehler und Aussagen, bei denen beide recht haben)

export const FAELLE_3: Fall[] = [
  {
    thema: "Akku und Solarzelle",
    ok: "Eine Solarzelle ist ein Wandler und kein Speicher.",
    falsch: "Ein Akku ist nur ein Speicher und kein Wandler.",
    fix: "Ein Akku ist **Speicher und Wandler**: Beim Laden wandelt er elektrische Energie in chemische um, beim Abgeben wieder zurück.",
    grund: [
      "Der Akku speichert chemische Energie und wandelt beim Laden und Abgeben um.",
      "Ein Akku wandelt Energie nur um, gespeichert wird in ihm überhaupt nichts.",
      "Nur eine Batterie ist ein Speicher, ein Akku wandelt immer nur um, wie ein Motor.",
    ],
    irrtum: ["Ein Akku bewahrt Energie auf. Prüfe, ob er das ganz allein tut.", "Ein Akku bewahrt Energie auf, bis man sie braucht. Prüfe dann, was beim Laden geschieht."],
    tipp: "Was passiert mit der Energie beim Laden und was beim Abgeben?",
    pruefe: "Beide Sätze nennen Aufgaben von Geräten: wandeln, speichern oder beides. Prüfe die Aufgabe jedes Geräts einzeln.",
  },
  {
    thema: "Luftballon und Stausee",
    ok: "Ein Stausee ist ein Speicher.",
    falsch: "Ein Luftballon ist nur ein Wandler.",
    fix: "Ein Luftballon ist **Speicher und Wandler**: Aufgeblasen speichert er Spannenergie, beim Loslassen wandelt er sie in Bewegungsenergie um.",
    grund: [
      "Er speichert Spannenergie und wandelt sie beim Loslassen um.",
      "Ein Luftballon speichert nur die Bewegungsenergie der Luft darin.",
      "Ein Luftballon bewahrt nichts auf und wandelt auch nichts um.",
    ],
    irrtum: ["Aufgeblasen ruht der Ballon. Prüfe, was er dann aufbewahrt.", "Beim Loslassen fliegt der Ballon los. Prüfe, was dabei umgewandelt wird."],
    tipp: "Was geschieht mit der Energie des aufgeblasenen Ballons, wenn man ihn loslässt?",
    pruefe: "Beide Sätze sagen, welche Aufgabe ein Gerät hat. Überlege, was der Ballon vom Aufblasen bis zum Loslassen alles tut.",
  },
  {
    thema: "Föhn und Toaster",
    ok: "Ein Toaster macht aus elektrischer Energie thermische Energie.",
    falsch: "Der Föhn macht aus elektrischer Energie nur thermische Energie.",
    fix: "Der Föhn macht aus elektrischer Energie thermische Energie **und Bewegungsenergie**, weil er die Luft auch bewegt.",
    grund: [
      "Der Föhn bläst auch die Luft heraus, darum kommt noch Bewegungsenergie dazu.",
      "Beim Föhn kommt noch Strahlungsenergie dazu, weil die Heizdrähte glühen.",
      "Der Föhn macht aus elektrischer Energie Schallenergie, nicht thermische Energie.",
    ],
    irrtum: ["Der Föhn glüht nicht sichtbar. Prüfe, was du am Föhn noch spürst.", "Der Föhn macht warme Luft. Prüfe, was dazukommt."],
    tipp: "Was spürst du, wenn du die Hand vor einen laufenden Föhn hältst? Es sind zwei Dinge.",
    pruefe: "Beide Sätze handeln von Geräten, die warm werden. Was kommt beim Föhn heraus, was beim Toaster?",
  },
  {
    thema: "Ventilator",
    ok: "Ein Ventilator ist ein Wandler.",
    falsch: "Ein Ventilator macht aus elektrischer Energie nur Bewegungsenergie.",
    fix: "Der Ventilator macht aus elektrischer Energie Bewegungsenergie. Nebenbei strömen **thermische Energie und Schallenergie** in die Umgebung.",
    grund: [
      "Ein Ventilator rauscht und wird warm: Nebenbei strömen thermische und Schallenergie ab.",
      "Ein Ventilator macht aus elektrischer Energie auch Strahlungsenergie, weil man ihn sieht.",
      "Ein Ventilator wandelt auch Bewegungsenergie in elektrische Energie um, wie ein Dynamo.",
    ],
    irrtum: ["Man sieht den Ventilator nur, weil Licht auf ihn fällt. Prüfe, was man hört und fühlt.", "Das wäre ein Generator. Prüfe, was der Ventilator aufnimmt."],
    tipp: "Was hörst du, wenn ein Ventilator läuft, und was wird an ihm warm?",
    pruefe: "Beide Sätze handeln vom Ventilator. Was nimmt er auf, was gibt er ab, was geht nebenbei in die Umgebung?",
  },
  {
    thema: "Flummi",
    ok: "Beim Fallen wird Höhenenergie zu Bewegungsenergie.",
    falsch: "Wenn der Flummi liegt, ist die Summe aller Konten null.",
    fix: "Die Summe aller Konten bleibt gleich: Beim ruhenden Flummi steckt sie ganz in **T, der thermischen Energie** in der Umgebung.",
    grund: [
      "Die Summe bleibt immer gleich, am Ende steckt sie in der Umgebung um den Flummi.",
      "Beim ruhenden Flummi steckt die Energie noch ganz im Konto H, nur ohne Bewegung.",
      "Die Summe wird bei jedem Aufprall ein Stück kleiner, bis am Ende nichts mehr da ist.",
    ],
    irrtum: ["Der Flummi liegt am Boden, dort ist die Höhe 0. Prüfe, wo die Energie dann steckt.", "Die Summe wird nicht kleiner. Prüfe, wohin die Energie bei jedem Aufprall strömt."],
    tipp: "Wo steckt die Energie, wenn der Flummi still liegt? Rechne alle Konten zusammen.",
    pruefe: "Beide Sätze handeln von der Summe der Konten. Wie ändert sie sich beim Hüpfen?",
  },
  {
    thema: "Pumpe und Wasserrad",
    ok: "Eine Pumpe macht aus Bewegungsenergie Höhenenergie.",
    falsch: "Das Wasserrad macht aus Bewegungsenergie Höhenenergie.",
    fix: "Das Wasserrad macht aus **Höhenenergie** Bewegungsenergie. Aus Bewegungsenergie Höhenenergie macht eine Pumpe.",
    grund: [
      "Das Wasser fällt und treibt das Wasserrad an: Es nimmt Höhenenergie auf.",
      "Das Wasserrad bringt das Wasser nach oben, so wie eine Pumpe es tut.",
      "Das Wasserrad ist ein Speicher für das Wasser und wandelt selbst nichts um.",
    ],
    irrtum: ["Nach oben bringt das Wasser eine Pumpe. Prüfe, in welche Richtung das Wasser am Wasserrad fließt.", "Ein Speicher bewahrt Energie auf. Prüfe, was das Wasserrad mit der Energie des Wassers tut."],
    tipp: "Wie bewegt sich das Wasser am Wasserrad, und was gibt das Rad ab?",
    pruefe: "Beide Sätze handeln von Wasserrad und Pumpe. Wohin bewegt sich das Wasser jeweils: nach oben oder nach unten?",
  },
  {
    thema: "Fahrrad",
    ok: "Beim Radfahren wird chemische Energie zu Bewegungsenergie.",
    falsch: "Beim Radfahren geben die Muskeln elektrische Energie an die Umgebung ab.",
    fix: "Die Muskeln geben **thermische Energie** an die Umgebung ab, keine elektrische.",
    grund: [
      "Muskeln werden warm: Sie geben thermische Energie ab, keine elektrische.",
      "Muskeln geben vor allem Schallenergie ab, weil man beim Radfahren schnauft.",
      "Muskeln geben gar nichts an die Umgebung ab, alles steckt im Fahrrad.",
    ],
    irrtum: ["Das Schnaufen ist leise im Vergleich zu dem, was du beim Radfahren spürst. Prüfe, wie sich deine Haut anfühlt.", "Die Muskeln gehören nicht zum Fahrrad. Prüfe, wie sich dein Körper nach dem Radfahren anfühlt."],
    tipp: "Wie fühlt sich dein Körper nach dem Radfahren an?",
    pruefe: "Beide Sätze handeln vom Radfahren. Was geben die Muskeln an die Umgebung ab?",
  },
  {
    thema: "Kerze",
    ok: "Eine Kerze enthält chemische Energie im Wachs.",
    falsch: "Die Kerze gibt nur thermische Energie ab.",
    fix: "Die Kerze gibt thermische Energie **und Strahlungsenergie** ab, weil sie leuchtet.",
    grund: [
      "Eine Kerze leuchtet auch, darum kommt noch Strahlungsenergie dazu.",
      "Eine Kerze gibt elektrische Energie ab, weil jedes Licht Strom braucht.",
      "Eine Kerze gibt nur Strahlungsenergie ab, weil man ihr Licht sieht.",
    ],
    irrtum: ["Eine Kerze hat keinen Strom. Prüfe, was zum Leuchten gehört.", "Die Kerze macht auch warm. Prüfe, ob sie nur eines von beiden abgibt."],
    tipp: "Was kannst du an einer brennenden Kerze sehen, und was spürst du in der Nähe?",
    pruefe: "Beide Sätze handeln von der Kerze. Welche Energiearten gibt sie ab?",
  },
  {
    thema: "Wasserkraftwerk",
    ok: "Der Stausee ist ein Speicher für Höhenenergie.",
    falsch: "Im Wasserkraftwerk macht der Generator aus Höhenenergie elektrische Energie.",
    fix: "Das Wasserrad macht aus Höhenenergie **Bewegungsenergie**, und erst der Generator macht daraus elektrische Energie.",
    grund: [
      "Der Generator nimmt Bewegungsenergie auf, die das Wasserrad zuvor geliefert hat.",
      "Der Generator nimmt im Wasserkraftwerk Höhenenergie auf, direkt vom Wasser im See.",
      "Das Wasserrad speichert die Höhenenergie, bis der Generator sie später braucht.",
    ],
    irrtum: ["Das Wasser muss den Generator antreiben. Prüfe, was dazwischen liegt.", "Ein Wasserrad speichert nichts, es dreht sich. Prüfe, was es abgibt."],
    tipp: "Welche Energieart braucht ein Generator, um elektrische Energie zu machen?",
    pruefe: "Beide Sätze handeln vom Wasserkraftwerk. Was liegt in der Kette zwischen Stausee und Generator?",
  },
];

export const FAELLE_BEIDE: FallBeide[] = [
  {
    thema: "Akku",
    a: "Der Akku ist ein Speicher.",
    b: "Der Akku ist ein Wandler.",
    fix: "Der Akku ist **Speicher und Wandler**: Beim Laden und beim Abgeben wandelt er um, dazwischen speichert er chemische Energie.",
    grund: [
      "Beim Laden und Abgeben wandelt er um, dazwischen speichert er chemische Energie.",
      "Nur eine Aussage kann stimmen, denn ein Gerät hat nur eine Aufgabe, nämlich speichern.",
      "Beide stimmen nur, solange der Akku nie benutzt wird und nur herumliegt.",
    ],
    irrtum: ["Manche Dinge haben zwei Aufgaben. Prüfe, was beim Laden geschieht.", "Es kommt gerade darauf an, dass der Akku benutzt wird. Prüfe, was beim Laden und Abgeben passiert."],
    tipp: "Was geschieht mit der Energie beim Laden, dazwischen und beim Abgeben?",
    pruefe: "Hat der Akku vielleicht zwei Aufgaben? Prüfe beide Aussagen einzeln.",
  },
  {
    thema: "Luftballon",
    a: "Ein aufgeblasener Luftballon speichert Spannenergie.",
    b: "Der Luftballon macht beim Loslassen aus Spannenergie Bewegungsenergie.",
    fix: "Der Luftballon ist **Speicher und Wandler**: Aufgeblasen speichert er Spannenergie, beim Loslassen wandelt er sie um.",
    grund: [
      "Er speichert Spannenergie und wandelt beim Loslassen in Bewegungsenergie um.",
      "Er kann nicht gleichzeitig speichern und umwandeln, das schließt sich aus.",
      "Die Spannenergie wird beim Loslassen zu Höhenenergie, nicht zu Bewegungsenergie.",
    ],
    irrtum: ["Die beiden Aussagen beschreiben verschiedene Zeitpunkte. Prüfe, ob sie sich widersprechen.", "Ein ruhender Ballon fliegt noch nicht. Prüfe, was beim Loslassen entsteht."],
    tipp: "Wann beschreibt jede der beiden Aussagen den Ballon?",
    pruefe: "Sprechen die Aussagen vom gleichen Zeitpunkt? Prüfe beide einzeln.",
  },
  {
    thema: "Fahrrad",
    a: "Der Dynamo macht aus Bewegungsenergie elektrische Energie.",
    b: "Die Lampe macht aus elektrischer Energie Strahlungsenergie.",
    fix: "Beide Sätze beschreiben **verschiedene Stellen derselben Kette**: Dynamo und Lampe.",
    grund: [
      "Beide beschreiben verschiedene Stellen der Kette, die Lampe folgt dem Dynamo.",
      "Nur der Dynamo ist ein Wandler, die Lampe leuchtet einfach, ohne etwas umzuwandeln.",
      "Die Lampe müsste ebenfalls Bewegungsenergie aufnehmen, sonst stimmt der Satz nicht.",
    ],
    irrtum: ["Auch die Lampe wandelt um. Prüfe, was sie aufnimmt und was sie abgibt.", "Die Lampe bekommt ihre Energie vom Dynamo. Prüfe, was sie aufnimmt."],
    tipp: "Wo in der Kette sitzt der Dynamo, wo die Lampe?",
    pruefe: "Prüfe einzeln, was Dynamo und Lampe jeweils aufnehmen und abgeben.",
  },
  {
    thema: "Kerze",
    a: "Die Kerze gibt thermische Energie ab.",
    b: "Die Kerze gibt Strahlungsenergie ab.",
    fix: "Die Kerze hat **zwei Ziele**: Sie gibt thermische Energie und Strahlungsenergie ab.",
    grund: [
      "Die Kerze hat zwei Ausgänge: Sie gibt thermische Energie und Strahlungsenergie ab.",
      "Eine Kerze gibt immer nur eine Energieart ab, nie zwei Arten gleichzeitig.",
      "Nur die thermische Energie zählt, weil man sie spürt und das Licht keine Energie hat.",
    ],
    irrtum: ["Ein Gerät darf mehrere Energiearten abgeben. Prüfe, was du an der Kerze siehst und spürst.", "Auch das Licht trägt Energie. Prüfe, ob eine der beiden Aussagen falsch ist."],
    tipp: "Was gibt die Flamme ab? Sieh genau hin und spüre.",
    pruefe: "Prüfe einzeln, was die Kerze in jeder Aussage abgibt.",
  },
  {
    thema: "Föhn",
    a: "Der Föhn macht Luft warm.",
    b: "Der Föhn macht Wind.",
    fix: "Der Föhn hat **zwei Ziele**: Er gibt thermische Energie und Bewegungsenergie ab.",
    grund: [
      "Der Föhn hat zwei Ziele: Er gibt thermische Energie und Bewegungsenergie ab.",
      "Wind und warme Luft sind dasselbe, deshalb stimmt nur eine der Aussagen.",
      "Der Föhn macht entweder warme Luft oder Wind, je nachdem, wie man ihn einstellt.",
    ],
    irrtum: ["Wind ist bewegte Luft, warme Luft hat thermische Energie. Prüfe, ob das dasselbe ist.", "Beides geschieht gleichzeitig. Prüfe, ob man die Stufe dafür braucht."],
    tipp: "Welche Energiearten stecken in warmer, bewegter Luft?",
    pruefe: "Prüfe einzeln, was der Föhn in jeder Aussage macht.",
  },
  {
    thema: "Wasserkraftwerk",
    a: "Die Pumpe macht aus Bewegungsenergie Höhenenergie.",
    b: "Das Wasserrad macht aus Höhenenergie Bewegungsenergie.",
    fix: "Pumpe und Wasserrad wandeln in **entgegengesetzter Richtung** um, deshalb stimmen beide Sätze.",
    grund: [
      "Beide wandeln um, aber in entgegengesetzter Richtung, an anderer Stelle.",
      "Beide Sätze sagen dasselbe, nur mit anderen Wörtern, darum stimmt nur einer.",
      "Eine Aussage muss falsch sein, weil kein Gerät in beide Richtungen arbeitet.",
    ],
    irrtum: ["Die beiden Sätze sagen nicht dasselbe. Prüfe, welche Energieart jeweils zuerst genannt wird.", "Es sind zwei verschiedene Geräte. Prüfe, was jedes aufnimmt."],
    tipp: "Wo wird das Wasser hochgebracht, und wo fließt es wieder herunter?",
    pruefe: "Prüfe einzeln, was Pumpe und Wasserrad in jeder Aussage aufnehmen.",
  },
  {
    thema: "Solarzelle",
    a: "Eine Solarzelle ist ein Wandler.",
    b: "Eine Solarzelle ist kein Speicher.",
    fix: "Die Solarzelle **wandelt** Strahlungsenergie in elektrische Energie um, aber sie **speichert nichts**.",
    grund: [
      "Sie wandelt Strahlungsenergie um und speichert dabei keine Energie.",
      "Beide Sätze können nicht stimmen, denn ein Gerät ist entweder Wandler oder Speicher.",
      "Ein Wandler ist immer auch ein Speicher, weil er die Energie kurz aufbewahrt.",
    ],
    irrtum: ["Es gibt Geräte, die beides sind, aber auch Geräte, die nur eines sind. Prüfe bei der Solarzelle, ob sie Energie aufbewahrt.", "Ein Wandler ändert die Energieart, ein Speicher bewahrt sie auf. Das sind zwei verschiedene Aufgaben."],
    tipp: "Behält die Solarzelle Energie, wenn kein Licht mehr darauf fällt?",
    pruefe: "Prüfe einzeln, ob die Solarzelle Energie wandelt und ob sie etwas speichert.",
  },
];
