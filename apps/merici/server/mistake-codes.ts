// Fehlerarten der Generatoren (mistakeCode: Kennung oder normalisiertes Stichwort) – nur diese Werte gelten im MCP als Kennung.
// Erzeugt von scripts/gen-mistake-codes.ts (Aufgaben aller Übungen × Stufen × 12 Seeds und code: "…" im Quelltext). Nicht von Hand
// bearbeiten. 4113 Einträge. Gebrauch: server/mcp/anon.ts (deviceCode) – alles andere (z. B. ein Satz vom Gerät) bekommt die Marke.

export const MISTAKE_CODES: ReadonlySet<string> = new Set(
  `
a~nur~rechts~eingesetzt a~statt~a a.addiert a.durch-x a.e-vergessen a.e-vorzeichen a.kehrwert a.nicht-geteilt a.nicht-quadriert a.nicht-verteilt
a.spiegel a.spiegelung a.streckung a.vergessen a.vier a.vorzeichen a.y-wert ab~falscher~stelle~gezählt abbildung~geprüft abbrechen~vermutet
abbrechend~vermutet abgebrochen~geschrieben abgeleitet abgerundet abgeschnitten abgeschrieben abgezogen abl.groesser abl.halbieren abl.rand
abl.veraenderung abl.verdoppeln abl.x-statt-y abl.y-statt-x ableiten.konstante ableiten.nicht ableiten.zu-wenig ableitung~fehlt
ableitung~mit~funktion~verwechselt ableitung~passt~nicht ableitung~verwechselt ableitungsebene ablesefehler ablesen~falsch~beurteilt ablesen.achse
ablesen.eingesetzt ablesen.vorzeichen ablesen.xy abn.auf-statt-um abn.auf-um abn.dezimal abn.differenz abn.ein-quotient abn.einmal abn.kehrwert
abn.linear abn.mal-n abn.prozentzahl abn.rate-statt-faktor abn.startwert abn.stellen abn.um-statt-auf abn.zunahme abrechnung~verfehlt
abschnitte~statt~striche abschnitte~vertauscht absolut absolut~statt~relativ absolute~häufigkeit absolutglied~fehlt abstand abstand~geprüft
abstand~nicht~verglichen abstand~statt~faktor abstand~verglichen abstand~verwechselt abstand~verzählt abstand~zählen abstand.fehlend abstand.grenze
abstand.nicht-quadriert abstand.summe-statt-wurzel abstand.tr-dezimal abstand.umkehr abstand.verdoppelt abstand.vorzeichen-quadrat abstand.wurzel
abstände~verglichen abwechselnd abweichung~falsch~beurteilt abweichung~statt~wert abweichung~überschätzt abweichung~übersehen abweichungen~addiert
achse achse~gefunden achse~liegt~in~e achse~verwechselt achse~übersehen achsen~vertauscht achsen.vertauscht achsenabschnitt~falsch achseneinteilung
achsenlage~vertauscht achsenlänge add.stelle-fehlt add.uebertrag addiert addiert~statt~erweitert addiert~statt~multipliziert addiert~statt~subtrahiert
ahochx.a-statt-ln ahochx.faktor ahochx.faktor-ck ahochx.potenzregel ahochx.vorzeichen alle~achsen~gezählt alle~diagonalen alle~flächen~gezählt
alle~gezählt alle~kinder alle~nullen~gezählt alle~paare~finden alle~stimmen alle~teile~gezählt alle~teile~statt~rest alle~zahlen~prüfen
alle~ziffern~vorn alles~addiert alles~aufgehoben alles~integrierbar alles~statt~rest alles~umgerechnet als~faktor als~primzahl alte~anzahl alte~ordnung
alte~summe alter~median alter~mittelwert alter~schattenpunkt alter~wert amplitude.doppelt amplitude.negativ amplitude.vergessen amplitude.von-null
amplitude.vorzeichen andere~dezimalzahl andere~drehrichtung andere~fehlerart andere~form andere~größe andere~lösung andere~primfaktoren
andere~rechenart andere~regel andere~seite andere~verknüpfung andere~wirkung andere~ziffer anderer~grund anderer~prozentsatz anderer~wert
anderes~lagemaß andersherum aneinandergehängt anfang~abgeschrieben anfang~beachten anfang~statt~ende anfang.vorzeichen anfang.y0
anfangsgeschwindigkeit~statt~zeit anfangswert anfangswert~fehlt anfangswert~statt~menge anfangsziffer~statt~quersumme angaben~vergleichen
angaben~verketten angaben~zuordnen angebot.bonus angenommen ansicht~gefunden ansicht~geprüft ansichten~unterscheiden anteil~falsch~verglichen
anteil~färben anteil~statt~ganzes anteil~statt~rest anteil~statt~verhältnis anteil~umrechnen anteil~vergessen anteil~vergleichen anteil~verwechselt
anteil~zuordnen anteile anteile~addiert anteile~aller~gegenstände~zählen anteile~vergleichen anteile~verglichen anzahl anzahl~abgezogen
anzahl~bezweifelt anzahl~dazwischen~zählen anzahl~der~flächen anzahl~der~kästchen anzahl~der~lösungen anzahl~der~spalten anzahl~der~teile
anzahl~statt~anteil anzahl~statt~ausprägung anzahl~statt~platz anzahl~statt~wert anzahl~vergessen anzeige~deuten anzeige~wörtlich~genommen
argument~abgeleitet arm~vollkommen~reich asym.null asym.pol asym.senkrecht asym.unendlich asym.vertauscht asym.vorzeichen asym.zaehler asymptote.eins
asymptote.null asymptote.vorzeichen auf~hunderter~gerundet auf~hunderttausender~gerundet auf~millionen~gerundet auf~tausender~gerundet
auf~zehner~gerundet auf~zehnmillionen~gerundet auf~zehntausender~gerundet aufgerundet aufpunkt~statt~normalenvektor aufteilen~nicht~erkannt augenzahlen
ausdr.faktor-fehlt ausdr.grenze ausdr.reihenfolge ausgleich~fehlt ausgleich~verwechselt ausgleich.hoehe ausgleich.steigung
ausgleichsrichtung~verwechselt ausklammern.b ausklammern.doppelt ausklammern.e-doppelt ausklammern.eins-vergessen ausklammern.faktor
ausklammern.hochzahl ausklammern.klammer ausklammern.nicht-geteilt ausklammern.vorzeichen aussage~falsch aussage~falsch~gestellt aussage~fehlt
aussage~geprüft aussage~prüfen aussage~stimmt aussage~ungeprüft aussage~zu~streng aussage~überprüfen aussage~übersehen aussage.abschnitt
aussage.konstante aussage.prop aussage.stelle aussage.wert auswahl~geprüft auswahl~prüfen auswahl~unvollständig auswahlgruppe auswahlstufe auswerten
außerhalb~gezählt b.ohne-c b.plus-c b.punkt b.vorzeichen basis~statt~exponent basis.geteilt basis.kehrwert basiswinkel baum.ast baum.bruch-addiert
baum.nenner-addiert baum.nur-letzter-ast baum.pfad-addiert baum.summe-1 bc.vertauscht bedingung~nicht~erfüllt bedingung~nicht~geprüft
bedingung~vergessen beginn~der~periode begr.ableitung-vorzeichen begr.faktor-vergessen begr.g-wie-f begr.hochzahl begr.k-nicht-geteilt
begr.k-vorzeichen begr.kehrwert begr.nicht-geteilt begr.produkt begr.t-nicht-geteilt begr.t-vorzeichen begr.vorzeichen begr.zusammenfassen
begrenzt.anfangswert begrenzt.grenze begrenzt.s begrenzt.vorzeichen begrenzt.zurueck begrenzungsflächen begriffe.art begriffe.vertauscht begründung
begründung~bezweifelt begründung~passt~nicht begründung~prüfen begründung~verfehlt beide beide~bestätigt beide~bezweifelt beide~faktoren~prüfen
beide~groß beide~klein beide~richtungen beide~ränder~gezählt beide~seiten beides~falsch beim~eliminieren~und~einsetzen~mit~vorzeichen~rechnen
beispiel~bestätigt~die~aussage berührpunkt~fehlt berührstelle bestand~statt~rate bestand.abnahme-vorzeichen bestand.betraege bestand.fl-vorzeichen
bestand.nur-aenderung bestand.vorzeichen bestand.zeit-ab-wechsel betrag~gebildet betrag~gesetzt betrag~statt~wert betrag~vergessen betrag~zu~früh
betrag.fehlend betrag.nicht-quadriert betrag.rechte-seite betrag.wurzel beträge~addiert beträge~multipliziert beurteilen.negativ beurteilung
bew.einheit bew.geteilt bew.nicht-geteilt bew.start bew.summe bew.umrechnung bew.wurzel bew.zeile beweis.kehrwert bewertung~verfehlt bild~in~cm
bild~und~wirklichkeit bild.innere-statt-aeussere bild.nullstelle-vorzeichen bildeindruck bilder~prüfen bildpunkt~zuordnen binom.faktor-quadrat
binom.falsch binom.falsche-formel binom.minusklammer binom.mitte-fehlt binom.mitte-halb binom.mittelglied-als-b binom.mittelglied-einfach
binom.mittelglied-fehlt binom.nicht-quadriert binom.quadrat-minus binom.quadrat-negativ binom.quadrat-verdoppelt binom.vorzeichen binom.wurzel
binomisch~quadrieren bis~zur~nächsten~figur bleibt~gleich bogen.formel bogen.grad bogen.kaestchen bogen.kehrwert bogen.ohne-pi bogen.pi-360
bogen.teilen box.anteil box.ausreisser box.lesen-q box.marke box.median-hälfte box.mitte box.nicht-gemittelt box.reihenfolge box.spannweite box.tabelle
box.vertauscht box.viertel boxvgl.ausreisser boxvgl.lage boxvgl.spannweite breite breiten~statt~poldistanzen bruch~als~zahl~gelesen bruch~eingeordnet
bruch~zu~klein bruch.ganze-zahl bruch.ganzzahlig bruch.kehrwert bruch.kuerzen bruch.minus-minus bruch.minus-nenner bruch.natuerlich-als-bruch
bruch.nenner-null bruch.vorzeichen bruchdarstellung~geprüft bruchfeld~zuordnen bruchfelder~zuordnen bruchteil~bezweifelt bruchteil~geprüft
bruchteil~vergessen bruchteil~zählen bruchteil-übertrag bruchzahlen~ordnen brüche~nach~ihrer~größe~vergleichen buchstabe~als~x buchstabe~bleibt
bündel~als bündel~doppelt bündel~verzählt bündel~übersehen c c~als~faktor c~behauptet c~zu~klein c.differenz c.null c.scheitel c.vorzeichen
cent~falsch~umgerechnet cent~vergessen cent~über cm~dazugezählt cm~fehlen cm~vergessen d~addiert d~im~vektor d~k~d d~k~d~mit~vorzeichen
d~nicht~eingesetzt d~vergessen d.vorzeichen daneben darst.breit darst.hoehe darst.verschoben daten~als~modell def.faktor def.vorzeichen
definitionsbereich defmenge.nicht-geteilt defmenge.relation defmenge.vorzeichen derselbe~platz dezimalzahl dezimalzahl~statt~prozent
dezimalzahlen~vergleichen diagonale diagonale~oder~seite diagonalen~einer~ecke diagonalen-eigenschaft dichte dichte.anteil dichte.mal die~zahl~selbst
diff.art diff.reihenfolge diff.vorzeichen differenz differenz~statt~faktor differenz~statt~quotient differenz~statt~teiler differenz~statt~wurzel
differenz.vorzeichen differenz.wert diffq. diffq.doppelt-negativ diffq.dx-dy diffq.dy-vorzeichen diffq.endwert diffq.falsche-stelle
diffq.gesamt-statt-abschnitt diffq.kehrwert diffq.kehrwert-wert diffq.mittel-statt-moment diffq.nenner-summe diffq.nur-delta-y diffq.plus
diffq.plus-zeit diffq.potenz-vorzeichen diffq.rate-als-dauer diffq.reihenfolge diffq.wert-statt-rate diffq.werte-geteilt diffq.wurzel-vergessen
diffq.zeit-minus dist.faktor-nicht-verteilt dist.faktor-uebernehmen dist.faktor-vor-klammer dist.gleichwertig dist.klammer-dividend dist.klammer-inhalt
dist.minus-vorzeichen dist.stufenzahl dist.weg-wahl dist.zeichen div.durch-sich-selbst div.durch-zehn div.null-ergebnis div.nullen div.nullen-kuerzen
div.quotient div.teil-fehlt div.teile-verknuepfen div.zerlegung-zahl division~durch division~durch~fehlt division~durch~left~vec~n~right
division~durch~left~vec~n~right~vergessen division~durch~n division~durch~overrightarrow~ab~overrightarrow~ab division~durch~vec~u~vec~u
division~durch~vec~v~vec~v division~vergessen divisor~beachten divisor~prüfen dk.produkt-statt-rest dk.rest-falsch dm~fehlen doppelt~gefordert
doppelt~gezählt doppelt~halbiert doppelt~umgerechnet dot.faktoren dot.fehlend dot.summe dot.summe-statt-produkt dot.vorzeichen dot.wurzel
drachen~kein~parallelogramm drehsymmetrisch drei~nullen~gestrichen drei~viertel drei.kehrwert dreieck.basiswinkel dreieck.fehlend
dreieck.nicht-quadriert dreieck.stumpf dreieck.summe-fehlt dreieck.summe-statt-rest dreiecke~zählen dreieckszahlen dreisatz~abgelehnt dreisatz.folge
dreisatz.gegenteil dreisatz.gleich dreisatz.null dreisatz.rechnung dreisatz.rechts-zahl dreisatz.richtung dreisatz.unglatt dreisatz.ziel
dreisatz.zwischenzeile dritte~wurzel durch durch~alle~teile~teilen durch~geteilt durch~k~teilen durch~prozentzahl~geteilt durch~vergessen durchmesser
durchmesser~statt~radius durchschnitt~als~maximum durchschnitt~als~überall~gültig durchschnitt~bilden durchschnitt~statt~zeitpunkt e~als~konstante
e~wie~konstante e~zu~groß e~zu~klein e.null e.seite e.vergessen ebene~gedreht ebene.kehrwert ebene.mal ebene.nicht-geteilt ebene.null-zaehlen
echt~oder~unecht echten~bruch~gewählt echtes~gebäude eck.diagonale ecke~kante~fläche ecke~statt~mitte ecken~statt~diagonalen ecken~und~kanten~zählen
ecken~zählen eckpunkt~setzen efkt.asymptote-faktor efkt.asymptote-shift efkt.y-achse-ohne-eins eigenschaft~fehlt eigenschaft~geprüft ein~platz~daneben
ein~schnittpunkt ein~teil~bestimmen ein~teil~zu~viel ein~teil~zu~wenig ein~zeitpunkt~gewählt eine~gruppe eine~null~gestrichen eine~säule eine~vergessen
eine~zu~viel einen~schritt~zu~früh einen~schritt~zu~weit einer~als~zehner einer~fehlen einer~zu~früh~abgezogen einer-schritte~verzählt einerschritte
einerteil~vergessen einfach~halbiert einfach~malgenommen einfacher~achsenabstand eingetragen einheit einheit~geprüft einheit~prüfen einheit~vergessen
einheit~vergessen~zu~quadrieren einheit~verloren einheit~verwechselt einheit~von~v einheit~wählen einheit~zu~weit einheit.ms einheit.richtung
einheiten~verglichen einheiten~übersehen einheitentafel.auffuellen einheitentafel.null-dazwischen einheitentafel.null-vor-komma einheitentafel.zu-weit
einmal~zu~viel einmal~zu~wenig einordnung~größer~als~prüfen einordnung~kleiner~als~prüfen einordnung~zwischen~und~prüfen eins~zu~klein einsatz.alt
einsatz.faktor einsatz.in-v einsatz.v-null einsatz.vergessen einschachteln.potenz einsetzen einsetzen.Grenzen~vertauscht einsetzen.a-vergessen
einsetzen.addiert einsetzen.falsche~Grenze einsetzen.klammer einsetzen.nur-f einsetzen.vorzeichen einsetzen.xy einzelne~vergessen ek.bereich
ek.faktor-fehlt ek.gegenueber ek.halbe-drehung ek.k-eins ek.k-mal-n ek.k-vorzeichen ek.komplement ek.negativ ek.nur-einmal ek.punkt ek.r-statt-k
ek.sin-cos-symmetrie ek.spiegel-x ek.spiegel-y ek.supplement ek.ueber360 ek.vertauscht ek.vorzeichen ek.wert elog.ln-fehlt elog.nicht-aufgeloest
elog.vorzeichen en~stehen~gelassen ende~minus~anfang ende~vertauscht enden~prüfen endnull~weggelassen endpunkt endziffer endziffer~falsch
endziffer~falsch~gedeutet endziffer~mitgezählt endziffer~nicht endziffer~nicht~beachtet endziffer~nicht~passend endziffer~statt~quersumme entbündeln
entwicklung~falsch ergebnis~bezweifelt ergebnis~nicht~geprüft ergänzung~berechnen ergänzung~oder~ganze~statt~rest ergänzung~statt~rest ergänzungswinkel
erheben erk.k-r-vertauscht erk.k-r-vertauscht2 erk.k-vorzeichen erk.r-gleich-k erk.r-vorzeichen ersparnis~statt~preis erst~subtrahiert
erste~verschiedene~stelle erstes~modell erwwert.maximum erwwert.ungewichtet euro~vergessen ex.hoehen exp.2b exp.addiert exp.b2-addiert exp.basis
exp.faktor-vergessen exp.hochzahl-abgeleitet exp.null exp.potenz-mal exp.potenzregel exp.startwert exp.vorzeichen expgl.faktor-vergessen expgl.mal
expgl.minus-faktor expgl.plus expgl.verschiebung expgl.zusammengefasst expgl.zweiter-faktor expl.differenz expl.linear expl.schritte expl.startwert
expl.vertauscht exponent~falsch exponent~prüfen exptrig.reihenfolge expw.abgerundet expw.einheit expw.klammer expw.linear expw.mal-n expw.ohne-start
expw.plus expw.vorzeichen-n extra-teil~vergessen extrem.y-exponent extrem.y-faktor extrem.y-vorzeichen extremstelle extremstelle~von~f extremum.stelle
extremwert extremwerte f~eingetragen f~f~behauptet f~statt~f f~statt~g f~u~addiert f~u~angenommen f~u~statt~f~u f~z~statt~integral fach.divisor-ganz
fach.produkt-summe fach.produkt-wert fach.rolle fach.veraenderung fach.vergleich-groesser fach.vertauscht fach.wort-produkt fach.wort-summe fachbegriff
fakt.a-fehlt fakt.vorzeichen faktor faktor~aus~sin~α faktor~bleibt~stehen faktor~c~vergessen faktor~falsch faktor~fehlt faktor~für~radius
faktor~größer~als~wählen faktor~in~die~klammer faktor~in~e faktor~k~falsch faktor~left~vec~n~right faktor~left~vec~n~right~fehlt faktor~n~fehlt
faktor~nicht~quadriert faktor~nur~in~zeile faktor~prüfen faktor~quadriert faktor~statt faktor~statt~grenzwert faktor~statt~produkt faktor~vergessen
faktor~weggelassen faktor.alt faktor.alte-tabelle faktor.b-hoch faktor.b-quadrat faktor.betrag faktor.differenz faktor.halbiert faktor.kehrwert
faktor.nicht-quadriert faktor.ohne-grenze faktor.plus faktor.prozent faktor.rate faktor.richtung faktoren~fehlen faktoren~verschieden fakultät
fall.faktor2 fall.wurzel fallweg~statt~höhe falsch~abgelesen falsch~beurteilt falsch~eingetragen falsch~entschieden falsch~gedeutet falsch~gerechnet
falsch~geteilt falsch~malgenommen falsch~mit~dem~zähler~gerechnet falsch~multipliziert falsch~quadriert falsch~umgestellt falsch~verglichen
falsch~verrechnet falsch~verschoben falsche~achse falsche~anzahl falsche~aussage falsche~bedingung falsche~begründung falsche~definition
falsche~deutung falsche~drehrichtung falsche~ecke falsche~einheit falsche~entscheidung falsche~extremart falsche~fehlerart falsche~formel
falsche~gleichung falsche~grenze falsche~grenzen falsche~grundfunktion falsche~gruppe falsche~größe falsche~hochzahl falsche~konstante
falsche~koordinate falsche~lücke falsche~nachbarn falsche~nachbarn~addiert falsche~nullstelle falsche~regel falsche~richtung falsche~schrittweite
falsche~seite falsche~seite~übertragen falsche~skala falsche~spalte falsche~stelle falsche~summe falsche~umrechnungszahl falsche~ursache
falsche~verkettung falsche~zahl falsche~zahl~übernommen falsche~zeile falsche~zeitzahl falsche~zelle falsche~ziffer falsche~zutat
falsche~äußere~funktion falschen~prozentsatz~gewählt falscher~abstand falscher~anfangsbestand falscher~anfangswert falscher~aufhängepunkt
falscher~ausdruck falscher~bereich falscher~bruch falscher~cos-wert falscher~exponent falscher~extremwert falscher~faktor falscher~graph
falscher~grenzwert falscher~grund falscher~körper falscher~nenner falscher~punkt falscher~rand falscher~schritt falscher~stützpunkt falscher~summand
falscher~term falscher~vektor falscher~vergleich falscher~winkel falscher~zeitpunkt falsches~bestätigt falsches~ergebnis falsches~paar
falsches~rechenzeichen falsches~vorzeichen fast~gleich fehlende~fläche fehlende~teile~bestimmen fehlende~werte fehlendes~statt~rest fehler~suchen
fehler~übernommen fehler~übersehen fehler.fehlerzeile fehler.uebernommen fehler.unveraendert fehlerart~erkennen fehlerart~geprüft fehlerart~verwechselt
fehlerart~zuordnen fehlerquote fehlersuche.abgeschrieben ffstrich.vertauscht ffstrich.wert-statt-stelle figur~vergleichen figuren~zählen
fkt.gleicher-punkt fkt.gleicher-wert fkt.senkrecht-test fkt.tabelle-uebersehen fl.kehrwert fl.mal flaeche.betraege flaeche.betrag-statt-integral
flaeche.dreieck-halbieren flaeche.halb flaeche.hoehe flaeche.integral-statt-flaeche flaeche.nur-breite flaeche.nur-erste flaeche.nur-hoehe flaeche.sin
flaeche.summe flaeche.trapez-rechteck flaeche.vorzeichen flasche~vergessen fläche fläche~unter~der~achse flächen~übereinander flächeneinheit
flächeneinheit~prüfen flächeninhalt flächeninhalt~falsch~angesetzt folge~fehlt folge~passt~nicht folgefehler folgefehler~gewählt folgerung form~geprüft
form~passt~nicht form.bruch form.faktor form.klammer-vorzeichen form.kuerzen form.normalform formel~passt~nicht formel.nenner formel.summe
formel.umstellen formel.zaehler fragestellung frequenz.b frequenz.kehrwert frequenz.pi-doppelt fs.add fs.diff fs.gh fs.hg fs.kehrwert fs.q fs.stuetz
fs3.nicht-geteilt fs3.q fs3.vz fstrich. fstrich.f-selbst fstrich.flacher fstrich.gerade fstrich.konstant fstrich.nullstelle fstrich.steiler
fstrich.vorzeichen fstrich.zwei-nullstellen fwert.b-vergessen fwert.mal fwert.minus-m fwert.quadrat-doppelt fwert.quadrat-minus fwert.vorzeichen
fwert.ziffern fälle~statt~anteile führende g~a~vergessen g~fehlen g~nötig~geglaubt ganz~hinten ganze~bezweifelt ganze~doppelt ganze~erweitern
ganze~falsch~abgezogen ganze~fehlen ganze~funktion ganze~gezählt ganze~gruppen ganze~im~zähler~vergessen ganze~länge ganze~minute
ganze~nicht~abgetrennt ganze~nicht~abgezogen ganze~nicht~gezählt ganze~nicht~mal~nenner ganze~nicht~umgerechnet ganze~pro~person
ganze~strecke~als~nenner ganze~stunde ganze~umrechnen ganze~und~rest ganze~und~rest~vertauscht ganze~vergessen ganze~vergleichen ganze~zuordnen
ganze~zählen ganze~übersehen ganzer~körper ganzer~tag ganzer~term~negiert ganzer~weg ganzer~wert ganzes~bestimmen ganzes~ergänzen
ganzes~geteilt~statt~malgenommen ganzes~statt~ganze ganzes~vergessen ganzes~zählen gauss.paar-fehlt gauss.paar-gleich gauss.paare-anzahl
gauss.paare-doppelt gauss.paarwert gauss.zaehlen gefärbte~gezählt gefärbte~teile~zählen gegebene~menge~fehlgedeutet gegenbeispiel~suchen
gegenbeispiel~übersehen gegenereignis gegenrichtung gegenseite~übertragen gegenteil gegenteil~gewählt gegenvektor gegenvektor~fehlt
gegenwinkel~statt~nachbarwinkel gegenüberliegende~flächen geht~größer gehört~dazu gekürzten~nenner~prüfen gekürzten~zähler~prüfen gemeinsame~reihe
gemeinsamen~teiler~prüfen gemeinsamen~teiler~übersehen gemeinsamer~aber~nicht~kleinster~nenner gemeinsamer~punkt gemeinsamer~teiler gemischt~geblieben
gen.folgefehler gen.fremdfehler gen.probe gen.rechenfehler gen.rechenfehler-probe gen.rueckwaerts gen.rueckwaerts-rolle gen.um-eins gen.vergleichen
genau~die~hälfte genau~prüfen geo.betraege geo.dreieck-halbieren geo.vorzeichen gerade gerade~in~e gerade~statt~quersumme gerade~ziffer gerade.achse
gerade.differenz gerade.senkrecht gerade.senkrecht-stelle gerade.stumpf gerade.vorzeichen gerechte~teilung gerundet gerundeter~zwischenwert
ges.benennen ges.betrag ges.faktor-doppelt ges.faktor-fehlt ges.nullen-anhaengen ges.nullen-streichen ges.paar-fehlt ges.paar-uebertrag ges.runde-zahl
ges.stufenzahl-mal ges.summand-fehlt ges.umformung gesamtschritte~prüfen gesamtsumme gesamtzahl gesamtzahl~eingetragen gespiegelt gespiegelter~graph
geteilt geteilt~statt~multipliziert gewicht~vergessen gewölbte~fläche gf.Scheitel~statt~Nullstelle gf.max-min gf.vertauscht ggt~bestimmen ggt~statt~kgv
ggt~verschätzt ggt~übernommen gk.anzahl gk.eins gk.kehrwert gk.reihenfolge gk.verschoben gk.vorzeichen gleich gleich~angenommen gleich~gewählt
gleich~groß~angenommen gleich~hoch gleich~oft gleich~vermutet gleich~verteilt gleich~weit gleich~übersehen gleich.kehrwert gleich.nicht-geteilt
gleich.stuetz-fehlt gleich.vorzeichen gleiche~breiten gleiche~rechenart gleiche~richtung gleiche~teile~angenommen gleiche~zeile
gleiche~zähler~vergleichen gleiche-stelle gleicher~fehler gleicher~grenzwert gleicher~nenner gleicher~wert gleiches-b.m gleiches-b.ursprung
gleichgesetzt gleichnamig gleichung.bereich gleichung.funktionswert gleichung.zweite-loesung gleichwertig gleichwertig~erweitern
gleichwertige~gleichung~gewählt gleichwertigen~bruch~gewählt gleichwertigkeit~übersehen gliedweise~integriert gm.ablese-richtung gm.diagonal-uebertrag
gm.diagonale-falsch gm.diagonale-zehnerziffer gm.diagonale-zwei-ziffern gm.kaestchen-zwei-ziffern gm.zehner-einer-vertauscht gm.zeile-fehlt
gm.zeilen-mehr gp.nicht-geteilt gp.vorzeichen grad grad~gerade~ungerade grad~statt~länge grad~statt~minuten grafisch.y-wert graph.b-statt-m
graph.b-vorzeichen graph.falscher-graph graph.hoch-tief graph.m-statt-b graph.m-vorzeichen graph.nur-v graph.nur-v0 graph.scheitel-b graph.scheitel-vz
graph.u-an-x0 graph.ungueltig graph.vertauscht graph.x-statt-y graphen~verwechselt grenz.breite grenz.endlos-irrational grenz.erreicht grenz.glied
grenz.irrational grenz.konstanten grenz.konvergenz grenz.naeherung grenz.nenner-divergent grenz.neun grenz.null grenz.richtung grenz.summand
grenz.unendlich-durch-unendlich grenz.vorzeichen-divergent grenz.zaehler-divergent grenze~eingetragen grenze~fehlt grenze~gewählt grenze~mitgezählt
grenze~nicht~geprüft grenze~vergessen grenze~verschoben grenze~verwechselt grenze.c grenze.letzter grenze.rand grenze.start grenze.umstellen
grenze.vorzeichen grenzen~mitgezählt grenzen~prüfen grenzen~vergessen grenzen~vergleichen grenzen~vertauscht grenzregel grenzverhalten
grenzwerte~verschieden griechischer~buchstabe großer~abstand grund~passt~nicht grund~verfehlt grundfigur grundgesamtheit grundkörper~erkennen grundwert
gruppe~falsch gruppe~ignoriert gruppen~und~rest gruppenanteil gruppengröße größe~einschätzen größe~verwechselt größenvergleich~prüfen
größer~statt~kleiner größere~streuung~bevorzugt größere~zahl größere~zahl~links größeren~teiler~suchen größte~gelegt größte~rate größter~wert
guete.nicht-quadriert guete.vorzeichen gv.grad gv.vorzeichen h~vergessen haeufigkeit.daten-statt-modell haeufigkeit.modell-statt-daten halb~ergänzt
halbe~seite halbe~statt~viertel halbe~stunde halber~schritt halber~vollwinkel halber~winkel halbierung~falsch~beurteilt hat~eine~nullstelle
herleiten.binom-mittelglied herleiten.binom3 herleiten.h-bleibt herleiten.kein-abzug herleiten.teilweise-gekuerzt heron.formel heron.stabil
hilf.ausgleich-fehlt hilf.ausgleich-menge hilf.ausgleich-richtung hilf.hilfszahl hilf.zuviel-menge hilfsaufgabe~verwechselt hintere~punkte~setzen
hinweg~statt~rückweg hinweis~verletzt hist.fehlt hist.haeufigkeit hist.saeule hmethode.binom-mittelglied hmethode.binom3-glied hmethode.h-glied
hmethode.h2-fehlt hmethode.kein-abzug hmethode.null-im-bruch hmethode.teilweise-gekuerzt hoch~und~tief~vertauscht hochpunkt hochzahl~der~funktion
hochzahl~größer hochzahl~nicht~verringert hochzahl~um~erhöhen hochzahl~vergessen hochzahl~verändert hochzahl.vertauscht hochzahlen
hochzahlen~falsch~verbunden hochzahlrichtung hunderter~statt~zehner hwz.ab-null hwz.achse hwz.anzahl hwz.auf-statt-um hwz.exponent hwz.geteilt
hwz.geteilt-n hwz.hoch hwz.kehrwert hwz.linear hwz.prozent hwz.viertel hyp.a-mit hyp.a-vergessen hyp.a-vorzeichen hyp.exponent-eins hyp.kehrwert
hyp.kein-kehrwert hyp.mal-statt-geteilt hyp.minus-im-nenner hyp.minus-statt-kehrwert hyp.tab-vorzeichen hyp.vorzeichen hypfak.differenz hypfak.geteilt
hypfak.kehrwert hypfak.mal-n hypfak.n-vorzeichen hypfak.nur-x hypfak.potenz-statt-n hypfak.vorzeichen hypfak.vorzeichen-potenz hypfak.y-statt-a
hälfte~vergessen häufigster~wert höchste~säule höchstens~die~hälfte höchstpreis~übersehen höhe~statt~fläche höhe~und~breite identisch immer~links
immer~rechts immer~zehn inhalt~statt~anzahl innen~statt~außen innenkörper~fehlt innere~ableitung~falsch innere~ableitung~fehlt innerster~faktor~fehlt
integral~statt~fläche integral.falsche-stelle integral.grenze-vertauscht integral.grenzen-vertauscht integral.ja-konstante integral.reihenfolge
integral.trapez-rechteck integral.vorzeichen integrand~statt~stammfunktion integrierbarkeit intervall.form intervall.klammer intervall.semikolon
intervall.teil intervall.unendlich intervall.vertauscht intervall.vorzeichen intervall.zu-gross intervall.zu-klein intlin.eins intlin.vorzeichen
iso.halbieren ist~realistisch j~u~nicht je~minute jeder~k-te~falsch~gelesen jedes~k-te~falsch~gelesen k~statt~zeitpunkt
k~t~d~nach~t~auflösen~durch~k~teilen k0.abnahme k0.ein-satz k0.einfach k0.linear k0.mal k0.mittelwert k0.vertauscht k11.ableitung-bruch
k11.ableitung-exponent k11.ableitung-konstante k11.ableitung-potenz k11.ablesen k11.anzahl k11.anzahl-art k11.art-falsch k11.art-vertauscht
k11.ausmultiplizieren k11.bedingung-zuordnen k11.bereich-vertauscht k11.breite-halb k11.def-bereich k11.diffbar-art k11.differenzierbar-art
k11.doppelnullstelle k11.einsetzen k11.einsetzen-konstante k11.f-statt-fs k11.f2-aussage k11.f2-null-kein-extrem k11.f2-null-kein-wende
k11.f2-vorzeichen k11.f3-kriterium k11.f3-null-kein-wende k11.falsche-funktion k11.fehler-uebersehen k11.fehler-zeile k11.fehler-zu-streng
k11.folgerung-falsch k11.folgerung-vergessen k11.funktionswert k11.gerade-b k11.gerade-steigung k11.global k11.globalverhalten k11.grad-graph
k11.graph-text k11.graph-wahl k11.halbe-loesung k11.koerperform k11.kruemmung-vertauscht k11.links-rechts k11.max-min-vertauscht k11.merkmale
k11.nahtstelle-links k11.nb-fehlt k11.nb-umstellen k11.null-gleich-extrem k11.nullfaktor k11.nur-x k11.oberflaeche k11.rand-innen k11.rand-statt-extrem
k11.rand-vergessen k11.rand-vergleich k11.sach-notation k11.sattel-als-extrem k11.skizze-falsch k11.skizze-verlauf k11.stetig-nicht-diffbar
k11.stetigkeit-art k11.stetigkeit-jn k11.strategie-reihenfolge k11.strategie-ueberfluessig k11.strategie-umgekehrt k11.strategie-zuordnen
k11.stueck-falsch k11.symmetrie k11.tangente-b k11.tangente-m k11.term-graph k11.vergleich k11.vorzeichen k11.vz k11.vz-produkt k11.vz-testwert
k11.wurzel k11.xy-vertauscht k11.y-achsenabschnitt k11.y-falsch k11.y-in-fs k11.zielgroesse-falsch k11.zu-oft-abgeleitet k11.zunahme-abnahme
k11.zweimal-abgeleitet k5.einheiten-faktor k5.einheiten-gemischt k5.einheiten-nicht-umgerechnet k5.einheiten-richtung k5.einheiten-stufe
k5.ergaenzen-gebaut k5.ergaenzen-plus k5.ergaenzen-quader k5.ergaenzen-stuecke k5.fehler-angezweifelt k5.fehler-art k5.fehler-richtig-gewaehlt
k5.fehler-uebernommen k5.fehler-uebersehen k5.fehler-zeile k5.flaeche-add k5.flaeche-umfang k5.gemischt-faktor k5.gemischt-groesse k5.groesser-stufe
k5.groesser-zugross k5.kante-einheit k5.kante-einmal k5.kante-minus k5.kleiner-gleich k5.kleiner-komma k5.kleiner-nullen k5.liter-verwechselt
k5.luecken-einheit k5.luecken-gleich k5.luecken-richtung k5.luecken-stufen k5.luecken-uebersehen k5.methode-gross k5.methode-zaehlen
k5.mindestwuerfel-baustein k5.mindestwuerfel-kante k5.netz-breite k5.netz-hoehe k5.netz-rechteck k5.o-einmal k5.o-kantensumme k5.o-laenge k5.o-sechsmal
k5.o-vergessen k5.o-volumen k5.offen-boden k5.offen-zuviel k5.ordnen-einheit k5.ordnen-faktor k5.ordnen-masszahl k5.ordnen-stufe k5.ordnen-stufen
k5.ordnen-umgekehrt k5.prisma-halb k5.prisma-keile k5.rechenwege-halb k5.rechenwege-uebersehen k5.rechenwege-umfang k5.rechnen-add k5.rechnen-einheit
k5.rechnen-einheiten k5.rechnen-faktor k5.rechnen-mal k5.rechnen-rechenzeichen k5.rechnen-tage k5.rechnen-vorhanden k5.rueckwaerts-flaeche
k5.rueckwaerts-ganz k5.rueckwaerts-halb k5.rueckwaerts-umfang k5.rueckwaerts-vier k5.sach-fuellhoehe k5.sach-ganz k5.sach-kante k5.sach-mal
k5.sach-minus k5.sach-preis k5.schaetzen-einheit k5.schaetzen-groesse k5.schaetzen-umrechnen k5.skalieren-add k5.skalieren-anzahl
k5.skalieren-eine-kante k5.skalieren-flaeche k5.skalieren-kante k5.skalieren-volumen k5.skalieren-zwei k5.teilflaechen-doppelt
k5.teilflaechen-gegenueber k5.teilflaechen-paar k5.verdeckt-fehlerart k5.verdeckt-mehrfach k5.verdeckt-schicht k5.verdeckt-sichtbar
k5.verdeckt-ungeprueft k5.vergleich-aussehen k5.vergleich-halb k5.vergleich-paar k5.vergleich-zaehlen k5.vol-add k5.vol-faktor10 k5.vol-faktor100
k5.vol-flaeche k5.vol-grundflaeche k5.vol-kantensumme k5.vol-liter k5.vol-oberflaeche k5.vol-richtung k5.vol-stufe k5.w-dreimal k5.w-flaeche
k5.w-kantensumme k5.w-oberflaeche k5.wb-kleben k5.wb-quadrat k5.wb-sichtbar k5.wb-vergessen k5.wuerfelkante-einheit k5.wuerfelkante-flaeche
k5.wuerfelkante-quadrat k5.zaehlen-doppelt k5.zaehlen-fehlt k5.zaehlen-oben k5.zaehlen-schicht k5.zaehlen-sichtbar k5.zahlen-add k5.zahlen-falsch
k5.zahlen-uebersehen k5.zerlegen-doppelt k5.zerlegen-produkt k5.zerlegen-summe k5.zerlegen-uebersehen k5.zerlegen-vergessen k5.zus-doppelt k5.zus-fehlt
k5.zus-gleich k5.zus-hoehe k5.zus-laenge k5.zus-luecke k5.zus-oben k5.zus-quader k5.zus-saeulen k5.zus-stufe k5.zus-stufe-flaeche kanten~beim~falten
kantenlänge kantenlängen~vergleichen kantenmodell karte~doppelt karte~fehlt kartenlänge kegel~im~innern kehrwert kehrwert~fehlt kein~ausreißer
kein~gegenbeispiel kein~gemeinsamer~teiler kein~gleichmäßiges~wachstum kein~hauptnenner kein~hyperbel-graph kein~median kein~minus kein~schnittpunkt
kein~teiler kein~unterschied kein~vielfaches kein~viertel kein~vorzeichenwechsel keine~achse keine~aussage keine~begründung keine~besondere~stelle
keine~drehung keine~dreieckszahl keine~ganze~zahl keine~halbe~drehung keine~nachbarn keine~nullstelle keine~stammfunktion keine~symmetrieebene
keine~ursprungsgerade keine~vorgaben keine~äußere~funktion keine~überschneidung kette.auslassen kette.faktor-neu kette.falsch-eingesetzt
kette.hochzahl-bleibt kette.innere kette.innere-fehlt kette.klammer-verloren kette.loesung kette.start-weiter kette.unfertig kettenregel kg~fehlen
kg~vergessen kg~zu~viel kgv~bestimmen kgv~statt~ggt kgv~und~ggt kgv~verschätzt kgv~übernommen klammer klammer~fehlt klammer~verkürzt klammer.vorzeichen
klammern2.nur-zwei klammern2.teilprodukt-fehlt klammern2.vorzeichen klass.randwert klasse~fehlt kleiner~winkel kleinere~größe~nicht~addiert
kleinere~zahl~rechts kleinerer~wert kleinste~gelegt km~statt~m km~statt~sm km~vergessen km~zu~viel knapp~daneben koeffizient~vergessen
koerper.flaechendiagonale koerper.halbieren koerper.kante-flaeche kol.addiert kol.b-statt-produkt kol.differenz kol.kehrwert komma~falsch~gelesen
komma~falsch~verschoben komma~nur~eine~stelle komma~vergessen komma~verrutscht komma~weggelassen komma~zu~weit komma~zu~weit~links komma~zu~weit~rechts
kommafehler komplex.wurzel komponentenweise~multipliziert konstante~als~funktion konstante~außen konstante~bleibt konstante~erfunden konstante~falsch
konstante~fehlt konstante~rate~angenommen konstante~vergessen konstante~übersehen koord.vertauscht koord.vorzeichen koord.zaehlen koordinate~verglichen
koordinaten~ablesen koordinaten~summiert koordinaten~vertauscht kopie~statt~spiegelung korrekte~kürzung kosinussatz.cos90 kosinussatz.form
kosinussatz.nenner kosinussatz.paar kosinussatz.pythagoras kosinussatz.reihenfolge kosinussatz.stumpf kosinussatz.vorzeichen kosinussatz.wurzel
kr.betraege-addiert kr.ergaenzung kr.tan-statt-winkel kr.wurzel kreis~falsch~gedeutet kreis.achse kreis.einheit kreis.ohne-achse kreis.ohne-sockel
kriterium~geprüft krümmung ks.fix ks.fix-mal ks.nur-kosten ks.nur-var ks.vorzeichen kurs.innenwinkel kästchen~doppelt~gezählt kästchen~in~millimeter
kästchen~in~zentimeter kästchen~ohne~spiegelbild kästchen~statt~cm kästchen~statt~mm kästchen~vergessen kästchen~zählen kästchenmuster
körperform~erkennen kürzbarkeit~geprüft kürzen~als~grund kürzen~gefordert kürzen~ohne~grenze kürzester~weg kürzungsfaktor~prüfen l~statt~l laengste
lage lage~geprüft lage~täuscht lage~verwechselt lage~zur~achse lage.konstant lage.nicht-geteilt lage.stuetz-fehlt lage.vorzeichen lage.zaehlen
lange~reihe leerflächen~beachten left~vec~n~right~statt~left~vec~n~right left~vec~v~right~statt~vec~v~vec~v leibniz.geteilt leibniz.in-f
leibniz.naeherung leibniz.ohne-dx leibniz.reihenfolge leibniz.zu-frueh lesen.hoehe lesen.median letzte~ziffern~nicht~geprüft
letzte~zwei~ziffern~nicht~geprüft letzten~schritt~wiederholt lg.kehrwert lg.quotient lg.vertauscht lgs.rechts lgs.umstellen lgs.vertauscht lgs.vorz-a
lgs.vorzeichen lin.addiert lin.mal-statt-geteilt lin.minus-klammer lin.sammeln lin.vorzeichen lineare~innere~funktion~übersehen linet.eins
linet.kehrwert linet.vorzeichen linie~als linie~geprüft linie~gewählt linie~verwechselt linien~gezählt linienart linke~randwerte links~davon
linpot.b-statt-a linpot.eins linpot.vorzeichen lm.bedingung lm.doppelt lm.fehlt lm.gerade lm.gerade-vertauscht lm.halbes-paar lm.hat-loesungen
lm.nicht-alle lm.nur-eine lm.paar-vertauscht lm.vorzeichen lm.widerspruch ln~statt~e ln~statt~e-regel ln~vergessen ln~weggelassen ln.bleibt ln.e-bleibt
ln.e0 ln.eins ln.exakt ln.hochzahl ln.innere-fehlt ln.kehrwert ln.ln-bleibt ln.ln-e ln.ln1 ln.mal ln.minus ln.nenner ln.potenzgesetz ln.vorzeichen
ln.wert-vertauscht ln.wurzel lnfkt.nicht-getauscht lnfkt.vorzeichen lnfl.reihenfolge log.basis-10 log.basis-exponent log.basis-wert log.durch-b
log.eins log.exponent-wert log.geteilt log.quotient log.vertauscht log.vorzeichen log.wert-basis log.wert-exponent logregel.hoch logregel.produkt-mal
lokal.durchschnitt lokal.dx-dy lokal.stelle-statt-rate lokal.vorzeichen lokal.wert-statt-rate länge länge~ablesen längeneinheit lücke~übersehen
lücken~vergleichen m~fehlen m~vergessen m~zu~viel mal mal~falsch mal~gezählt mal~statt~geteilt mal~zu~groß mal~zu~klein malgenommen
malgenommen~statt~geteilt mauer.faktor mauer.spitze mauer.teilen max.nur-c max.vorzeichen maximum maßstab maßstabszahl mb.eins mb.konstant
mb.nicht-geteilt mb.null mb.umstellen mb.vertauscht median median~mitgedacht mehl~vergessen mehr~anteil~angenommen mehr~gegenstände~verteilen
mehr~personen~teilen mehr~stellen~größer mehrdeutiger~zeilenwert meiste~werte meldung~geglaubt menge.radius-quadrat menge.vorzeichen
messfehler~vermutet messmethode messung~geprüft messung~ignoriert messwerte~geprüft meter~nicht~abgegeben meter~statt~cm meter~vergessen mg~fehlen
millimeter~vergessen millionen~statt~tausend minimum minus~statt~geteilt minus~verschoben minus~vor~der~klammer minuten~umrechnen mit~gerechnet
mit~teilen~durch~verwechselt mitgezählt mitte mitte~falsch mitte~gewählt mitte~mitgezählt mitte~statt~senkrechte mitte~verfehlt mitte~vergessen
mitte~von~aa mitte.abstand mitte.vorzeichen mittel~der~vier mittel.k mittel.ungewichtet mittel.unten mittelwert mittelwert~bevorzugt
mittelwert~übersehen mittlere~komponente mittlere~zeile mitverschoben mm~fehlen modalwert modell~als~daten modell.teil monat~vergessen monate~gezählt
monate~verrutscht ms.gleich ms.vz ms3.summe ms3.wurzel mul.einmaleins mul.nullen mul.pruefen mul.teil-fehlt mul.teile-alle mul.zusammenzaehlen
multiplikationsprobe~prüfen multipliziert multipliziert~statt~geteilt muster~deuten muster~nicht~genutzt möglichkeit~nicht~geprüft
möglichkeit~übersehen n n~p~t~n~u~d~nach~t~auflösen n~p~t~n~vec~u~d~nach~t~auflösen n~s~t~n~u~d~nach~t~auflösen n~statt~platz n~statt~summe
nach~dem~einsetzen~entsteht~eine~gleichung~der~form~n~p~t~n~ nach~dem~parameter~abgeleitet nach~erster~ziffer nach~x~ableiten nachbar-hunderter
nachbar-tausender nachbar-zehner nachbarbalken nachbarbuchstabe nachbarlinie nachbarpaar~vertauscht nachbarsäule nachbarwinkel~statt~gegenwinkel
nachbarziffer~nicht~verringert nachfolger~genommen nachfolger~statt~vorgänger nachkommastellen~als~ganze~zahl nachkommateil
naeherung.differenz-vergessen naeherung.durch-x0 naeherung.letzter-eintrag naeherung.tabellenwert name~des~strahls name~des~vielecks nebendiagonale
nebenwinkel nebenwinkel~statt~innenwinkel nebenwinkel~statt~scheitelwinkel neg.exp-gleich neg.exp-groesser neg.nenner-positiv neg.vorzeichen
negative~hochzahl negativer~bestand negativer~flächeninhalt negatives~quadrat nenner nenner~a nenner~addiert nenner~allein~betrachtet
nenner~als~divisor nenner~als~prozentsatz nenner~auf~teilbarkeit~prüfen nenner~beibehalten nenner~bestimmen nenner~bezweifelt nenner~erweitern
nenner~falsch nenner~falsch~bestimmt nenner~falsch~gewählt nenner~hinters~komma nenner~kürzen nenner~nicht~addieren nenner~nicht~geprüft
nenner~nicht~passend nenner~prüfen nenner~statt~ergebnis nenner~statt~hochzahl nenner~statt~restzähler nenner~teilen nenner~und~abschnitte~prüfen
nenner~und~bruchteil~prüfen nenner~und~zähler~vertauscht nenner~unverändert nenner~vergessen nenner~verschoben nenner~verwechselt nenner~verändert
nenner~zu~groß nenner~zu~klein nenner~zählt~zu~wenig netz~und~körper neue~spitze neun.abstand neun.letzte-eins neun.potenz neun.runden nicht~abgeleitet
nicht~abgezogen nicht~addiert nicht~alle~gefunden nicht~auf~strich nicht~aufgefüllt nicht~aufgeteilt nicht~beide~teilbar nicht~berechenbar
nicht~das~kleinste nicht~der~größte nicht~der~kleinste nicht~die~größte nicht~die~größte~zahl nicht~die~höchste nicht~die~kleinste nicht~die~niedrigste
nicht~die~schwäche nicht~durch~den~nenner~geteilt nicht~durch~den~zähler~geteilt nicht~durch~neuen~exponenten~geteilt nicht~entbündelt nicht~ersetzt
nicht~erweitert nicht~ganz~geteilt nicht~ganzrational nicht~gebündelt nicht~gedreht nicht~gekürzt nicht~gerundet nicht~gespiegelt nicht~geteilt
nicht~gleich nicht~gleichwertig nicht~größer nicht~halbiert nicht~in~cm nicht~integriert nicht~jede~stelle~passt nicht~kleiner nicht~komponentenweise
nicht~malgenommen nicht~nachgerechnet nicht~nur~ein~punkt nicht~nur~primzahlen nicht~quadriert nicht~realistisch nicht~sortiert nicht~umgekehrt
nicht~umgerechnet nicht~umgetauscht nicht~verdoppelt nicht~verschoben nicht~vertauscht nicht~vollständig~gekürzt nicht~weit~genug~zerlegt
nichtlineare~innere~funktion nichts~geändert noch~cm noch~einmal~geteilt noch~in~cent noch~in~g noch~meter noch~mm normale.b-fehlt normale.b-vorzeichen
normale.in-f normale.kehrwert normale.nur-kehrwert normale.nur-vorzeichen normale.tangente normale.tangente-steigung null~angehängt null~einordnen
null~fehlt null~gestrichen null~teilen null~verloren null~verändert~den~wert null~vorn null~zu~viel null~zu~wenig null~übersehen null.aussage
null.divisor-ergebnis null.durch-eins null.geteilt-null null.gleiche-zahl null.kehrwert null.konstant null.mal null.mal-eins null.mal-null
null.plus-minus null.vorzeichen null.y-achse nullanteil~prüfen nullen nullen~am~ende nullen~entbündelt nullen~ergänzt nullen~fehlen nullen~gezählt
nullen~hinten nullen~vergessen nullen~vorne~vergessen nullen~weggelassen nullregel nullstelle nullstelle~gewählt nullstelle~verwechselt nullstelle.b
nullstelle.vorzeichen nullstellen nummer~statt~grundzahl nummer~verschätzt nummer~verwechselt nur~a~abgelesen nur~abgezogen nur~addiert nur~b~abgelesen
nur~bis~z nur~cm nur~das~extra-teil nur~dazugelegt nur~der~abstand nur~der~halbe~weg nur~der~stellenwert nur~die nur~die~breite nur~die~einerziffer
nur~die~euro nur~die~höhe nur~die~ziffer nur~durch nur~ein~anteil nur~ein~bezug~verschoben nur~ein~ganzes~gerechnet nur~ein~mittlerer~wert
nur~ein~nenner nur~ein~teil nur~ein~viertel nur~ein~wert nur~eine~bestätigt nur~eine~gruppe nur~eine~poldistanz nur~eine~regel~beachtet
nur~eine~reihe~geprüft nur~eine~strecke nur~eine~säule nur~eine~zahl~geprüft nur~eine~zahl~verändert nur~eine~zeile nur~eine~ziffer
nur~eine~zutat~gezählt nur~ende~gerade nur~erste~ziffer nur~erster~summand nur~gerechnet nur~große~zahl nur~höhe nur~k nur~mal nur~mitte nur~mittelwert
nur~monoton nur~nenner~erweitert nur~nenner~gekürzt nur~r nur~s nur~schritte~gezählt nur~senkrecht nur~sichtbares nur~spannweite nur~steigend
nur~stellen~gezählt nur~striche nur~summe nur~t nur~teile~gezählt nur~teilweise~gekürzt nur~verdecktes nur~verschiebung nur~vielfaches~von
nur~vor~dem~komma nur~vorn~groß nur~waagerecht nur~weggenommen nur~x nur~zahlen~verglichen nur~zehnmal nur~zähler~erweitert nur~zähler~gekürzt
nächste~natürliche~zahl nächstes~ganzes ober-~und~unterart oberer~graph obergrenze obersumme~falsch obersumme~gewählt obersumme~zu~klein og.hoehe
og.negativ og.wert og.wurzel ohne~einheit ohne~gewichtung ohne~pro op.geteilt-mal op.geteilt-minus op.mal-plus op.plus-minus operation ortsvektor
ortsvektor~fehlt p~nicht~multipliziert pa.kehrwert pa.nicht-aufgeloest pa.nicht-aufgeloest2 pa.nur-A pa.vorzeichen pa.vorzeichen2 pa.vorzeichen3 pa.vz
pa.vz2 par.addiert par.c-statt-m par.differenz par.kehrwert par.m-statt-x par.nicht-geteilt par.produkt par.vorzeichen para.vertauscht para.vorzeichen
parabel.vertauscht parallel~in~e parallel~statt~identisch parallel~verwechselt parallele~seite~cd parallele.b param.a-d param.a-plus-c
param.a-vorzeichen param.b-kehrwert param.b-ohne-c param.b-wert param.c-vorzeichen param.exponent-teilen param.hochzahl param.integral-fehlt
param.kehrwert param.nicht-geteilt param.nullstelle param.periode-statt-b param.vertauscht param.vorzeichen param.wert-statt-t param.wie-variable
parameter~abgeleitet parameter~in~der~nullstelle parameter~verwechselt parameter~verändert parameter~weggelassen parameter~wie~variable
partner~vergessen passende~fläche passende~kanten passt~nicht passt~nicht~zu~t pendel.2pi pendel.faktor pendel.quadrieren pendel.wurzel per.differenz
per.faktor per.rechts per.vorperiode periode~doppelt~gezählt periode~vermutet periode~zu~kurz periode~zu~lang periode~übersehen periode.gesamt
periode.halbe periode.pausen periode.rest periode.zaehlen periodenstrich~prüfen personen~gezählt personen~im~zähler personenzahl~als~nenner
pfade.anzahl pfade.hochzahlen pfeilrichtung pflicht-eigenschaften plan~statt~wirklichkeit planquadrat planquadrat~suchen planquadrat~und~koordinaten
platz~statt~wert plus~statt~mal position~zu~groß position~zu~klein pot.a-mit-potenziert pot.a-vergessen pot.basis-exp pot.behauptung pot.eins-null
pot.exp-basis pot.exp-mal-basis pot.exp-plus pot.exp-teilen pot.exp-zwei-faktor pot.faktor-fehlt pot.faktor-zuviel pot.faktoren-anzahl-zehner
pot.faktoren-zaehlen pot.hoch-eins pot.hoch-null pot.k-eins pot.k-vorzeichen pot.kein-exponent pot.kommastellen pot.mal-exponent pot.mal-statt-geteilt
pot.malpunkt pot.malpunkte pot.null pot.probe-gross pot.probe-klein pot.quadrat-bedeutung pot.quadrat-einer pot.quadrat-halbe pot.quadrat-nullen
pot.r-statt-k pot.rechnung pot.schreibweise pot.term-vergessen pot.vertauscht pot.vorrang-klammer pot.vorrang-nur-zahl pot.vorrang-potenz
pot.vorrang-punkt pot.vorzeichen pot.vorzeichen-gerade pot.vorzeichen-ungerade pot.zehner pot.zehner-faktor pot.zehner-nullen pot.zeichen
potenz.exp-gleich potenz.exp-plus potenz.faktor-eins potenz.faktor-fehlt potenz.faktor-neu potenz.hochzahl-bleibt potenz.mal potenz.mal-exponent
potenz.negativ potenz.negativ-exponent potenz.null potenz.regel potenz.vor-punkt potenzgesetz~falsch potenzregel potenzregel~auf~e potenzregel~auf~ex
potenzregel~falsch potenzregel~unvollständig potfkt.a-n potfkt.a-null potfkt.a-vorzeichen potfkt.exp-mal potfkt.faktor-summe potfkt.n-eins
potfkt.pot-pot potganz.minus-als-vorzeichen potganz.vorzeichen potgesetz.durch-statt-minus potgesetz.mal-statt-plus potgesetz.plus-statt-mal
potgesetz.plus-statt-minus potgesetz.reihenfolge potgesetz.summe-als-produkt potrat.geteilt pp.nicht-geteilt pp.r-fehlt pp.s-fehlt pp.vertauscht
pp.vorzeichen preis~statt~ersparnis preis~vergessen preis~wird~größer preisvergleich primfaktoren~zusammenführen primzahl~prüfen probe probe~fehlt
probe~nicht~gemacht probe.add-regel probe.kehrwert probe.mult-regel probe.nicht-gerechnet probe.nicht-geteilt probe.null-zeile probe.potenz
probe.stuetz probe.stuetz-fehlt probe.t-fehlt probe.vorzeichen probe.wurzel produkt produkt~statt~hauptnenner produkt~statt~kgv produkt~stimmt~nicht
produkt.e-potenzregel produkt.minus produkt.summand-fehlt produkt.u-strich-v-strich produkte~gleich~übersehen produkte~verschieden produktregel
prognose.b prognose.falsche-gerade prognose.gerundete-werte prognose.log prognose.negativ prognose.teilen proj.betrag-b proj.durch-a proj.vorzeichen
prozent prozent~auf~falsche~menge~bezogen prozent~statt~anzahl prozent~statt~dezimalzahl prozent.dezimal prozent.gegen prozentsatz~statt~winkel
prozentzahl~passt~nicht pruef.dezimal pruef.differenz pruef.faktor pruef.kehrwert pruef.linear pruef.zeitraum prüfzeile~stimmt ps.addiert ps.geteilt
ps.nicht-aufgeloest ps.vorzeichen ps3.faktor ps3.u punkt~auf~der~achse punkt~falsch punkt~nicht~geprüft punkt~schritt~links punkt~schritt~rechts
punkt~schritte~links punkt~schritte~rechts punkt~statt~mitte punkt~und~bildpunkt punkt~vor~strich punkt.seite punkt.vorzeichen punkt.y-statt-x
punkte~gewählt punkte~im~gleichen~abstand punkte.hoehe punkte.koordinate punkte.nicht-geteilt punkte.stuetz punkte.vorzeichen punktmenge punktprobe
punktprobe~geht~auf punktprobe~scheitert punktsymmetrisch q q~statt~differenz q.mal q.umgekehrt qd.ganze-basis qd.ohne-abzug qd.summe qd.wurzel
qe.a-vergessen qe.nicht-halbiert qe.nicht-quadriert qe.quadrat-in-klammer qe.reihenfolge qe.vergessen qe.vorzeichen qu.minus qu.nur-a quader.k0
quader.k1 quader.k2 quadrat quadrat~statt~wurzel quadrat~vergessen quadrat.halb quadrat.quadriert quadrat.verdoppelt quadrat.vorzeichen
quadratzahl~statt~dreieckszahl quadriert~addieren querstrich~vergessen quersumme quersumme~falsch quersumme~falsch~gedeutet quersumme~gerade~ungerade
quersumme~nicht~geprüft quoten~vergleichen quotient~als~ganze quotient~berechnen quotient~prüfen quotient~zuordnen quotient.kehrwert
quotienten~gleich~übersehen quotienten~verschieden quotientengesetz~falsch quotientenregel r~statt~r rabatt~nicht~gezählt radien~subtrahiert
radius~statt~durchmesser radius~und~höhe~vertauscht rand rand~dabei randkästchen~geschätzt randkästchen~schätzen randstücke~schätzen randwert
randwerte~ausschließen randzahl~mitgezählt rate~als~wert rate~statt~bestand rate~statt~menge rate~statt~vorzeichenwechsel rate~und~bestand~verwechselt
rate.auf-statt-um rate.dezimal rate.faktor rate.faktor-als-rate rate.geteilt rate.kehrwert rate.linear rate.nicht-geteilt rate.ohne-eins
rate.prozentzahl rate.stellen raute.halbwinkel raute.nachbarwinkel rechenart~geprüft rechenart~verwechselt rechenzeichen~verwechselt rechnen~abgewartet
rechnerfehler~vermutet rechnung~geglaubt rechnung~nicht~geprüft rechnung~vertauscht rechter~winkel rechtes~bild~falsch~gezählt regel~als~messfehler
regel~als~rundung regel~angenommen regel~falsch~angewendet regel~für regel~max~verwechselt regel~min~verwechselt regel~statt~konstante
regel~verwechselt regel~zu~streng~geprüft regel~übersehen regel.exp-groesser regel.exp-nicht-kleiner regel.faktor-fehlt regel.glied-fehlt
regel.konstante regel.linear regel.vertauscht regel.vorzeichen regeln~des~schrägbilds regeln.faktor-addiert regeln.funktion-verwechselt
regeln.grenzen-vorzeichen regeln.multipliziert regeln.nur-ein-teil regeln.vorzeichen regeln.zerlegen-minus regeln.zwischenstelle regler.wert
regler.zu-gross regler.zu-klein regression.abwurf regression.e regression.faktor regression.k regression.ln regression.negativ regression.teil
regression.trendexp regression.verdopplung regression.wert reihe~vergessen reihenfolge reihenfolge~der~ecken reihenfolge~der~grenzen
reihenfolge~umgekehrt reihenfolge~vergleichen reihenfolge~vertauscht reihenfolge~verwechselt reihenstart rek.anfang-mal-n rek.differenz-statt-faktor
rek.faktor-statt-differenz rek.mal-statt-plus rek.plus-statt-mal rek.rate rek.schritte rek.startwert rekursiv.ohne-c rekursiv.reihenfolge
rest~abgeschrieben rest~als~zähler rest~berücksichtigen rest~bestimmen rest~dazuzählen rest~falsch rest~falsch~berechnet rest~gerechnet rest~in~cm
rest~in~mm rest~in~s rest~ist~keine~ganze rest~nicht rest~nicht~beachtet rest~nicht~geprüft rest~nicht~geteilt rest~statt~anteil
rest~statt~gesamtschritte rest~statt~prozentwert rest~statt~teil rest~statt~teile rest~und~nenner~prüfen rest~vergessen rest~weggelassen
rest~wird~nenner rest~zu~groß rest~zuordnen rest~übersehen richtig~gerundet richtige~aussage~gewählt richtige~auswahl~fehlt richtige~zeile~bezweifelt
richtige~zeile~gewählt richtiges~bezweifelt richtung richtung~aus~koordinaten richtung~der~verschiebung richtung~falsch richtung~geraten
richtung~vertauscht richtung~verwechselt richtungen~kollinear richtungen~nicht~kollinear richtungsvektor riemann.alle-werte riemann.breiten-summe
riemann.eins-durch-n riemann.hoehen-summe riemann.intervall-statt-dx riemann.nur-u riemann.ober-statt-unter riemann.rand-statt-breite
riemann.summe-statt-produkt riemann.unter-statt-ober rs.c-vergessen rs.n-gleich rs.n-klein rs.parität rs.vorzeichen rueck.folge rueck.gleich
rueck.rechnung rueck.reihenfolge rueck.umkehrung rund.abgeschnitten rund.zu-genau rund.zu-grob rund.zwischen rund.zwischenergebnis runde~körper
rundung~falsch~gedeutet rundung~vermutet rundung~übersehen s s.ohne-c s.potenz-null s.vertauscht s.vorzeichen s.x1 sach.anfang sach.anfang-minus
sach.anteil sach.anzahl sach.b-vergessen sach.cent-abschreiben sach.cent-entbuendeln sach.cent-euro sach.cent-uebertrag sach.drittel sach.einzahlung
sach.gesamt-statt-rest sach.halbe-flaeche sach.hoehe sach.hohlraum sach.in-f sach.in-h sach.kehrwert sach.klammer sach.komma sach.laenge-vergessen
sach.mal-exponent sach.nicht-geteilt sach.nur-faktor sach.plus-minus sach.r-fehlt sach.rechenart sach.reihenfolge sach.s-fehlt sach.teil-fehlt
sach.uebrig sach.vertauscht sach.wurzel sach.zuwachs satz~für~satz sc.in-f sc.k-eins sc.k-vorzeichen sc.sonderwert sc.vorzeichen schaetzen.nachbar
scheitel~von~u scheitel.c scheitel.ursprung scheitel.vorzeichen-d scheitel.vorzeichen-e scheitel.xy-vertauscht scheitelpunkt
scheitelwinkel~statt~nebenwinkel schenkel schenkel~gezählt schluss~von~der~spannweite schn.nicht-geteilt schneidende~ebenen schneidende~gerade
schnittfläche schnittform~geprüft schnittgerade schnittpunkt schon~mehr~als~das~ganze schon~vorhandener~teil schritt~ausgelassen schritt~geprüft
schritt~verzählt schritt~übersprungen schritte~nach~dem~ganzen schritte~verzählt schritte~zählen schrittweise~gerundet schrittweite~eines~ganzen~prüfen
schrägbild~prüfen schusswinkel schwankung~angenommen schwelle.zu-frueh schätzung sd.verringert-falsch sd.zehn-fehlt seite~aus~dem~flächeninhalt
seite~aus~dem~umfang seite~des~strahls seite~statt~fläche seiten~und~winkel seiten~vergessen seiten~vertauscht seitenlängen~erschließen
seitenlängen~verglichen seitenmitte~statt~mitte seitenvergleich seitenänderung~prüfen sekunden~durch sekunden~fehlen selber~bruch seltener~wert
senkrecht~gespiegelt sensitivität sg.vorzeichen sichtbare~und~verdeckte~kanten sin~cos~verwechselt sin~ohne~minus sin~statt~cos sin-cos.vertauscht
sin.c-fallend sin.c-halbe sin.c-hochpunkt sin.c-periode sin.c-tiefpunkt sin.hochpunkt sinussatz.kehrwert sinussatz.ohne-sin sinussatz.paar
sinussatz.stumpf sinussatz.umstellen sinussatz.winkel-s situation~falsch~gelesen sk.ohne-anfang sk.rate-statt-menge sk3.nicht-geteilt sk3.vz sk3.wurzel
skala~falsch skalarprodukt~statt~beträge skizze~anlegen skizze.doppelt skizze.gespiegelt skizze.nicht-quadriert skizze.ohne-a skizze.ohne-c
skizze.reihenfolge skizze.richtung skizze.s-x skizze.seite skizze.vertauscht skizze.x-richtung sl.einerziffer sl.ergaenzung sl.ergaenzung-zehn
sl.kein-uebertrag sl.naechste-stelle sl.probe sl.spalte-zehn sl.uebertrag-beachten sl.uebertrag-spalte sl.zeichen-einerspalte sl.zeichen-vertauscht
sm.uebertrag-vergessen sn.vorzeichen sp.parität sp.vorzeichen spalte~e~fehlt spalte~geraten spannvektor spannweite~bevorzugt spannweite~varianz
spiegel.achse spiegel.kehrwert spiegel.vorzeichen spiegelpunkt spiegelung spiegelung~vergessen spitzer~statt~stumpfer~winkel spur.anzahl spur.drei
spur.nicht-geteilt spur.vorzeichen spurpunkt~passt~nicht spurpunkt~vertauscht ss.hole-uebertrag ss.uebertrag-groesse ss.uebertrag-vergessen
ss.uebertrag-zu-viel stammbruch~falsch stammbruch~verwechselt stammf.abgeleitet stammf.bruch-divisor stammf.exponent-gleich stammf.exponent-kleiner
stammf.exponent-teilen stammf.innere-fehlt stammf.innere-multipliziert stammf.innere-vorzeichen stammf.konstante-integrieren stammf.ln-fehlt
stammf.neg-exponent-falsch stammf.neg-exponent-vorzeichen stammf.trig-vorzeichen stammfunktion~existiert~angeblich~nicht stammfunktion~übersehen
start~bei~null start.einmal start.mal start.q start.x1 start.x2 startpunkt startpunkt~fehlt startwert~vergessen startzahl~festgehalten
startzahl~mitgezählt startzeit~übernommen statt steckbrief~vergleichen steigen~und~fallen~vertauscht steigt steigung~achsenabschnitt steigung~fehlt
steigung.100-90 steigung.betrag steigung.kehrwert steigung.proportional steigung.prozent steigung.reihenfolge steigung.vorzeichen stelle~ablesen
stelle~falsch stelle~fehlt stelle~gibt~s~nicht stelle~nicht~geprüft stelle~vergessen stelle~verwechselt stelle~zu~früh stelle~zu~viel stelle~zu~weit
stelle.betrag stelle.eingesetzt stelle.f-statt-v stelle.faktor-p stelle.hochzahl stelle.in-f stelle.inv-minus stelle.inv-quadrat stelle.konstante
stelle.nur-a stelle.nur-aussen stelle.nur-aussen2 stelle.nur-innen stelle.sqrt-zwei stelle.vorzeichen stelle.vp-zwei stelle.vprime-faktor
stelle.y-aus-fstrich stellen~gezählt stellen~vergleichen stellen~verzählt stellenwert~der~null stellenwert~prüfen stellenwert~verwechselt
stellenzahl~falsch stetig~behauptet stichprobe stimmt~doch streck.kehrwert streck.s-eins streck.vorzeichen streck.x-eins strecke~abtragen
streckung~nicht~beachtet streu.k streu.n-1 streu.nicht-quadriert streu.ohne-gewicht streu.ungewichtet streu.wurzel streuung~nicht~bedacht
strich~als~ganzes strich~zu~kurz strich~zu~lang striche~dazwischen striche~falsch~bewertet striche~gezählt striche~statt~zahlen striche~übersprungen
strichwert~falsch stufe~abgezogen stufe~verrutscht stufe~verwechselt stufe~zu~hoch stufe~zu~tief stufe.arithmetisch stufe.ein-satz stufe.summe
stunde~vergessen stücke~addieren stücke~statt~anteil stückpreis stützpunkt stützpunkt~statt~fußpunkt stützpunktprobe stützvektor
stützvektor~nicht~subtrahiert sub.kleinere-groessere sub.null-minus sub.stelle-fehlt sub.stelle-verloren sub.uebergang subtrahiert
subtrahiert~statt~addiert subtrahiert~statt~geteilt summand~abgeleitet summand~bleibt summand~fehlt summand~nicht~angepasst summand~nicht~teilbar
summand~vergessen summe summe~der~beträge summe~der~nenner summe~geprüft summe~klassengröße summe~nicht~geprüft summe~schon~zusammengefasst
summe~statt~differenz summe~statt~wurzel summe~stimmt~nicht summe.durch-n summe.eins summe.einzel summe.n-quadrat summe.pfade summe.wurzel
sv.kommaschritt sv.nullen sv.potenz-mal sv.vorzeichen sw.div-abziehen sw.div-mal-statt-geteilt sw.div-null-ergebnis sw.div-null-zu-viel
sw.div-nullen-streichen sw.div-probe-falsch sw.div-produkt sw.div-produkt-ziffern sw.div-rest-antwort sw.div-rest-fehlt sw.div-rest-plus
sw.div-rest-uebrig sw.div-rest-vergessen sw.div-rest-zu-gross sw.div-runterholen sw.div-schaetzung sw.div-stelle-uebersprungen sw.div-subtraktion
sw.div-zahlenraetsel sw.div-ziffer-pruefen sw.div-zu-gross sw.div-zu-klein sw.einerziffer-faktor sw.eingerueckt sw.eingerueckt-null sw.ergaenzung
sw.ergebnis-oben sw.kleinere-groessere sw.mal-statt-plus sw.mult-eins sw.mult-letzter-uebertrag sw.mult-null sw.mult-uebertrag-alt
sw.mult-uebertrag-erst sw.null-fehlt sw.null-oben sw.null-zu-viel sw.plus-statt-minus sw.sach-anteil sw.sach-einheit sw.sach-einheit-richtung
sw.sach-einnahmen sw.sach-ende sw.sach-gramm sw.sach-gruppe-vergessen sw.sach-hoehen sw.sach-kosten-mal sw.sach-mehr-weniger
sw.sach-mehr-weniger-zeichen sw.sach-meter sw.sach-ohne-rest sw.sach-personen sw.sach-reihen sw.sach-rest-keinplatz sw.sach-rueckwaerts sw.sach-start
sw.sach-teil-weg sw.sach-teile-fehlen sw.sach-teilstrecke sw.sach-ueberschlag sw.sach-zeit sw.sach-zuschuss sw.spalte-nachrechnen sw.stellengerecht
sw.subtrahend-summe sw.teilprodukt-uebertrag sw.teilprodukte-mehr sw.teilprodukte-pruefen sw.uebertrag-groesse sw.uebertrag-vergessen
sw.uebertrag-zu-viel sw.untere-vergessen sw.untere-ziffer-stehen sw.zahlenraetsel-zwischen sw.zehnerziffer sw.zwei-ziffern symmetrie symmetrie~geprüft
symmetrie.gleich symmetrie.y symmetrie.y-achse symmetrieebene säule~stimmt säule~vergessen säulen~gezählt säulenhöhe t t~an~einer~stelle
t~d~faktor~vor~t t~mit~abstand~verwechselt t~statt~t t~u~allein t~vec~u~allein t~vergessen t~zu~viel tabelle~passt~nicht tabelle.schritt
tafel~falsch~gelesen tafel.rand-minus-rand tafel.rand-statt-schnitt tag~mit tage~statt~stunden tan.vereinfachen tang.beruehrstelle tang.innere-fehlt
tang.ohne-potenz tang.p-statt-x0 tang.richtung tang.vorzeichen tangente. tangente.b-fehlt tangente.b-umgekehrt tangente.b-vorzeichen tangente.dx-dy
tangente.dy-vorzeichen tangente.in-f tangente.ohne-y0 tangente.parallel tangente.sekante tangente.steil tangente.stelle-statt-steigung
tangente.vertauscht tangente.vorzeichen tangente.x0-statt-y0 tangente.y-aus-fstrich tangente.y0-als-b tarif.fest-mal-x tarif.ohne-fest tarif.vertauscht
tausch.kehrwert tausch.vorzeichen tausend~statt~millionen tausender~statt~hunderter teil~statt~ganzes teil~statt~rest teil~vergessen teil.verhaeltnis
teilbarkeit~geprüft teilbarkeit~nicht~geprüft teilbarkeit~prüfen teile~addieren teile~im~ganzen teile~pro~ganzes teile~statt~menge teile~statt~prozent
teile~vertauscht teile~zählen teile-anzahl teilen teilen~funktioniert~angeblich teilen~statt~subtrahieren teilen~vergessen teiler~als~ergebnis
teiler~nicht~geprüft teiler~oder~vielfaches teiler~passt~nicht teiler~prüfen teiler~statt~grundzahl teiler~und~vielfaches~vertauscht teiler~vergessen
teilerfremd teilfläche~fehlt teilfläche~zu~viel teilgröße~prüfen teilintervalle~falsch teilweise~gezählt term~passt~nicht term.andere-seite
term.baum-anfang term.baum-blatt term.baum-reihenfolge term.baum-schritte term.baum-zeichen term.differenz term.einer-fehlen term.exakt
term.exponent-klammer term.funktion term.gegenbeispiel term.hochzahl term.kehrwert term.klammer term.klammer-eckig term.klammer-minus
term.klammer-punkt term.klammer-rund term.klammer-wert term.linke-seite term.links-rechts term.n-geteilt term.nur-x term.ohne-klammer
term.potenz-statt-a term.potenz-statt-n term.punkt-strich term.reihenfolge-teilen term.stur-links term.subtrahiert term.text-passt-nicht
term.text-zuordnung term.vergleich term.vorzeichen term.y-statt-a term.zeichen term.zeichen-luecke term.zwischenergebnis test.nur-einer test.nur-kranke
test.sens-statt-ppv tf.betraege tf.integral-statt-flaeche tf.nur-ein-teil tf.symmetrie-vorzeichen tf.vorzeichen tiefe~verkürzt tr.modus trapez.formel
trapez.ueberstand treppe~gewählt treppenfunktion treppenfunktion~stetig trig.argument-abgeleitet trig.augenhoehe trig.beziehung trig.cos-bleibt
trig.faktor-fehlt trig.falsche-funktion trig.falsche-kathete trig.fehler-uebernommen trig.gleiche-funktion trig.herleitung trig.kehrwert
trig.komplement trig.konstante trig.pythagoras trig.rad trig.rolle trig.sin-bleibt trig.sin-cos trig.sonderwert-vertauscht trig.umkehr-falsch
trig.umstellen trig.verhaeltnis trig.vertauscht trig.vorzeichen trig.winkelsumme trig.zwei-dreiecke tsc.b-fehlt tsc.in-f tsc.nur-x tsc.pi-vorzeichen
tsc.vorzeichen tsc.vorzeichen-wert tsc.x-fehlt tsc.y0-als-b ue.alle-aufgerundet ue.andere-stelle ue.cent-runden ue.cent-weggelassen ue.entscheiden
ue.euro-cent ue.exakt ue.falsche-rechnung ue.geht-nicht-auf ue.gewohnt ue.nicht-gerundet ue.nullen ue.preis-fehlt ue.rundung-pruefen ue.rundungsziffer
ue.stelle-pruefen ue.zahl-vergessen ue.zu-grob uhrzeit~geprüft umfang umfang~statt~auswahl umfang~statt~fläche umformen.ausmultiplizieren
umformen.exponent-vorzeichen umformen.nenner-einmal umformen.nenner-vergessen umformen.produkt-gliedweise umformen.vorzeichen umformung umformung.glied
umformung.rechenart umformung.vorzeichen umformung.zahl umgedreht~gerechnet umgekehrt umgekehrt~gerechnet umgekehrt~sortiert umgerechnet umk.faktor
umk.groesse umk.hochzahl umk.hochzahl2 umk.mal-geteilt umk.nullen umk.plus-minus umk.pruefen-geteilt umk.pruefen-mal umk.vertauscht
umk.zahl-abgeschrieben umkehr.c umkehr.kehrwert umkehr.nicht-aufgeloest umkehr.vorzeichen umkehr.wurzel umkehrfunktion umkehrung umlaufsinn umr.anzahl
umr.geteilt umr.hoch-statt-wurzel umr.linear umr.mal-statt-hoch umrechnen umrechnung~falsch umrechnungszahl~zu~groß umrechnungszahl~zu~klein umstellung
umwandlung~prüfen umweg unabhängig~von~n und unechten~bruch~geprüft ungenau~verglichen ungeordnet ungerade ungerade~ziffer ungewichtet ungleich~gewählt
ungleich~vermutet ungleiche~stücke~gezählt ungleiche~teile unnötig~verschieden unt.nicht-geteilt unt.q-statt-g unt.vorzeichen unter~und~ober~vertauscht
untere~grenze~fehlt untergrenze unterhalb~gezählt unterschied unterschied~abgezogen unterschied~addiert unterschied~eingetragen unterschied~gerechnet
untersumme~falsch untersumme~gewählt unverändert v~statt~s v~statt~v v~t~statt~integral variable~als~faktor varianz~falsch~gedeutet
varianz.falscher-mittelwert varianz.mittelwert-vergessen varianz.mu-statt-v varianz.mu-vergessen varianz.nicht-gewichtet varianz.nicht-quadriert
varianz.v-statt-sigma vec~b~addiert vec~c~subtrahiert vec~u~vec~n~als~orthogonal~gelesen vec~u~vec~n~falsch~gelesen vec~u~vec~n~nach~a~auflösen
ved.elf-rand ved.elf-summe ved.elf-uebertrag ved.elf-vertauscht ved.elf-zehn ved.elf-ziffern ved.endergebnis-zu-frueh ved.halbieren ved.kreuz-hinten
ved.kreuz-mitte ved.kreuz-produkt ved.kreuz-reihenfolge ved.kreuz-uebertrag ved.mal-zehn ved.rest-halbieren ved.zehnfaches-halbieren ver.beide
ver.divisor ver.nachrechnen ver.richtung verdeckte~ecken verdeckte~kanten verdoppelt verdopplung.linear verdopplung.prozent verfeinern.nicht-gerundet
verfeinern.vorzeichen vergessen vergleich vergleich~falsch vergleich~fehlt vergleich~mit~d~fehlt vergleich~verdreht vergleich~vertauscht vergleichen
vergleichsweg~prüfen vergleichszeichen~prüfen verglichen vergrößerung vergrößerungen verhältnis~lesen verhältnis~vertauscht verhältnis~überlesen
verkettet~statt~multipliziert verkleinerung verkleinerungen verlauf~passt~nicht verlauf~verwechselt verlauf.anfangswert verlesen
vermuten.ableitung-statt-quotient vermuten.basis vermuten.kehrwert verrechnet verrutscht verschiebelänge verschiebung~vergessen verschiebung~übernommen
verschiebung. verschiebung.achse verschiebung.addiert verschiebung.betrag verschiebung.falsch verschiebung.falsche-richtung verschiebung.minus
verschiebung.null verschiebung.richtung verschiebung.richtung-x verschiebung.richtung-y verschiebung.start-vergessen verschiebung.unveraendert
verschiebung.vergessen verschiebung.vertauscht verschiebung.x-vorzeichen verschiebung.xy verschiebung.y-verschiebung verschiebung.y-vorzeichen
verschiebungsregel verschiedene~hochzahlen verschoben verschrieben vertauschen~vermutet vertauschen.zu-viel vertauschen.zu-wenig vertauscht
verteilung~prüfen verwechselt verzählt veränderung~vergleichen vft.absolut-relativ vft.prozent viel~zu~billig viel~zu~hoch viel~zu~kurz viel~zu~lang
viel~zu~leicht viel~zu~niedrig viel~zu~schwer viel~zu~teuer vieleck.anzahl vieleck.halbieren vieleck.mittelpunktswinkel vielfaches
vielfaches~statt~grundzahl vielfaches~von vier~nullen~gestrichen vier~quadrate~im~block vier~ziffern viereck.360 viereck.delta-fehlt
viereck.flaeche-umfang viereck.richtung viereck.wurzel viertel~statt~halb viertel~statt~hälfte volle~drehung volle~grade~fehlen voller~umfang
vollständig~kürzen vollwinkel vollwinkel~statt~gestreckt vom~falschen~ende vom~ursprung~zählen von~links~gezählt von~rechts~verglichen
vorgaben~übersehen vorgänger~genommen vorgänger~statt~nachfolger vorn vorne~abgeschnitten vorrang.punkt-vor-potenz vorrang.strich-zuerst
vorschrift~nicht~angewendet vorschrift~nicht~geprüft vorzeichen vorzeichen~bei~s vorzeichen~bei~sin~cos vorzeichen~bei~t vorzeichen~beim~umstellen
vorzeichen~der~grenzen vorzeichen~der~hochzahl vorzeichen~der~stammfunktion vorzeichen~der~teilflächen vorzeichen~des~faktors vorzeichen~des~integrals
vorzeichen~des~parameters vorzeichen~f~u vorzeichen~faktor vorzeichen~für~x~u vorzeichen~im~exponenten vorzeichen~mittlere~komponente
vorzeichen~nicht~umgekehrt vorzeichen~vergessen vorzeichen~vertauscht vorzeichen~von~f vorzeichen~von~vec~b vorzeichen~von~vec~c vorzeichen~zahl
vorzeichen.betrag vorzeichen.hoehe vorzeichenwechsel vorzeichenwechsel~übersehen vs.f-statt-G vs.wert-statt-stelle w.vorzeichen wa.altes-produkt
wa.plus-mal wa.probe wa.rollen wa.veraenderung wa.wert-summe wa.zehner waagerecht waagerecht~gespiegelt wachs.differenz-statt-faktor
wachs.differenz-vorzeichen wachs.halbiert wachs.linear-statt-exp wachs.mittelwert wachs.quotient-kehrwert wachs.rueckwaerts-linear
wachs.rueckwaerts-mal wachs.schritte wachstum.linear wahr~entschieden wechsel~übersehen weg~entlang~des~längengrades weg~statt~differenz
weg~statt~koordinate weg.betraege weg.dreieck-halbieren weg.ende weg.nur-erstes weg.nur-hin weg.nur-zweites weg.ohne-start weg.ortsaenderung weg.umkehr
weiter~kürzen weiße~gezählt weiße~teile~gezählt wendepunkt weniger~anteil~angenommen weniger~stellen~größer weniger~änderung wert~ergänzt
wert~statt~anzahl wert~statt~stelle wert~statt~änderung wert~stimmt wert~vergleichen wert.negativ wertebereich wertemenge~R wertepaar~falsch
widerspruch~in~der~prüfzeile wie~bei wie~bei~metern wie~ein~teil~gezählt wie~ganze~zahl wie~gesprochen wieder~malgenommen wiederholung~nicht~erkannt
wind.rechts2 winkel~geprüft winkel~gezählt winkel~verglichen winkel.betrag-quadrat winkel.betrag-summe winkel.bogenmass winkel.cos-statt-winkel
winkel.ergaenzung winkel.ergaenzung-fehlt winkel.ergaenzung-zuviel winkel.halb winkel.in-f winkel.kehrwert winkel.klammer winkel.kollinear-90
winkel.kollinear-vertauscht winkel.m-als-alpha winkel.prozent winkel.radikand-summe winkel.schnitt-stumpf winkel.skala winkel.sonder-verwechselt
winkel.vorzeichen winkel.wurzel-fehlt winkelart winkelpaar winkelsumme winkelteile wird~größer wirklichkeit~statt~bild wirkung~vergessen
wiss.stellenzahl wl.vorrat wl.vorzeichen wm.anderer-wert wm.rand wm.vorzeichen wm.x-statt-y wo.fehlerart-bestimmen wo.spalte-richtig wo.weitere-spalte
wurzel~nicht~gezogen wurzel~statt~quadrat wurzel~vergessen wurzel~verloren wurzel.bruch-mal wurzel.exponent-2 wurzel.faktor
wurzel.faktor-nicht-quadriert wurzel.faktor-x wurzel.geteilt wurzel.halb-fehlt wurzel.halbiert wurzel.hochzahl-gleich wurzel.hochzahl-kleiner
wurzel.mal-exponent wurzel.mal-zwei wurzel.negativ wurzel.nenner-ohne-wurzel wurzel.nicht-radiziert wurzel.nicht-umgekehrt wurzel.quadriert
wurzel.radikand wurzel.rest-potenz wurzel.teilweise wurzel.unveraendert wurzel.verschachtelt wurzel.vertauscht wurzel.vorzeichen-exponent wurzel.wert
wurzel.zaehler wurzel.zusammenfassen würfel~aus~dem~netz würfel~zählen würfelecken x~fehlt x~in~e~einsetzen~und~nach~x~auflösen x~mitgezählt
x~nicht~gespiegelt x~und~x~aus~dem~system~der~beiden~ebenen~bestimmen x~und~y~vertauscht x~vergessen y~nicht~gespiegelt y-achse
y-verschiebung~auf~f~übertragen y-verschiebung~auf~g~übertragen zaehl.sprung zaehl.sprung-runde-zahl zaehl.sprung-teil-fehlt zaehl.sprung-wert
zaehl.sprung-ziel zaehl.sprung-ziffern zaehl.startzahl zaehl.summanden zaehl.zehnerschritte zahl~aus~dem~wort zahl~bestätigt~die~regel zahl~doppelt
zahl~eingeordnet zahl~geteilt zahl~nicht~geprüft zahl~nicht~zerlegt zahl~selbst~gewählt zahl~selbst~mitgezählt zahl~statt~abstand
zahl~statt~hundertstel zahl~verdoppelt zahl~verwechselt zahl.bruch zahl.einheit zahl.prozentzeichen zahl.rechnung zahl.zwischenrechnung
zahlen~aneinander zahlen~vertauscht zahlen~zusammengeschoben zahlendreher zahlenreihenfolge~vertauscht zaun.addiert zaun.nicht-halbiert zaun.umgekehrt
zb.beweis-teilbar zb.differenz-quadrat zb.element zb.irrational-in-q zb.irrational-verkannt zb.keine-wurzel-rational zb.naeherung zb.nicht-kleinster
zb.nie-manchmal-immer zb.ordnen-betrag zb.ordnen-stellen zb.quadrat-doppelt zb.quadratzahl zb.rational-verkannt zb.unendlich-irrational
zb.viele-stellen zb.wurzel-irrational zb.wurzelgesetz zb.zu-klein zehner~statt~hunderter zehner~verändert zehner-cent zehnerpotenz.exponent
zehnerpotenz.exponent-vorzeichen zehnerpotenz.normform zehnerpotenz.vorzeichen zehnerteil~statt~einer zehnerwert~verwechselt zehnerzahl~zu~klein
zehnerziffer~statt~wert zehnerübergang zehnerübergang~fehlt zehnerübergang~vergessen zehnmal~zu~groß zehntel~zu~groß zehntel~zu~klein zeichen~falsch
zeichen~verdreht zeichen~vertauscht zeichen~verwechselt zeile~falsch~gedeutet zeile~oder~spalte zeile~richtig zeile~vergessen zeile~verrutscht
zeile~verwechselt zeilen~gezählt zeilen~statt~n zeilen~vertauscht zeit.c-einmal zeit.dezimal zeit.jahreszahl zeit.sprung zeit.vorher
zeitraum~statt~zeitpunkt zentimeter~und~kästchen zentrum~geprüft zerl.abziehen-addiert zerl.einer-als-zehner zerl.nur-innere zerl.reihenfolge
zerl.schritt-verkuerzt zerl.stellenwert zerl.teil-fehlt ziffer~doppelt ziffer~fehlt ziffer~prüfen ziffer~vergessen ziffer~zu~viel ziffern~als~cm
ziffern~als~g ziffern~als~kg ziffern~als~m ziffern~als~mg ziffern~als~mm ziffern~aneinander ziffern~falsch~gelesen ziffern~falsch~gesetzt
ziffern~stellenweise~vertauscht ziffern~vergleichen ziffern~vertauscht zins.einfach zins.einfach-statt-zz zins.endkapital zins.gesamt zins.jahre
zins.mal-n zins.ohne-eins zins.prozentzahl zins.stellen zinssatz.faktor zinssatz.geteilt zinssatz.halbiert zinssatz.linear zinssatz.ohne-wurzel
zu~allgemein zu~fein zu~flach zu~früh~abgelesen zu~früh~aufgehört zu~früh~gestoppt zu~grob zu~groß zu~groß~geschätzt zu~hoch zu~klein
zu~klein~geschätzt zu~klein~gewählt zu~klein~gezeichnet zu~kurz zu~lang zu~oft~geteilt zu~pauschal zu~schnell zu~schnell~aufgegeben
zu~schnell~bestätigt zu~selten~geteilt zu~spät~verglichen zu~steil zu~streng zu~viel zu~viel~abgezogen zu~viel~ergänzt zu~viel~gestrichen
zu~viel~geteilt zu~viel~gezählt zu~viele~achsen zu~viele~ganze zu~viele~gezählt zu~viele~nullen zu~viele~stellen zu~viele~striche zu~vorsichtig
zu~weit~abgerundet zu~weit~links zu~weit~rechts zu~wenig zu~wenig~gestrichen zu~wenig~gezählt zu~wenig~platz zu~wenige~achsen zu~wenige~ganze
zu~wenige~nullen zu~wenige~stellen zu~wenige~striche zuordnung~geprüft zusammengesetzte~figur zusammengesetzte~zahl zusatzangabe zutat~vergessen
zuwachs~als~gleich~angenommen zuwachs~nicht~erhöht zuwachs~vergessen zw.reihenfolge zwei~bedingungen zwei~nullen~zu~viel zwei~s zwei~senkrechte
zwei~stellen~verschoben zwei~vertauscht zwei.nicht-groesster zweite~ableitung zweiter~betragsfall zweiter~summand~vergessen zwischen~den~grenzen
zwischenergebnis zwischenergebnis~gerundet zwischenstufe zwischenwerte~angenommen zwischenwerte~übersehen zwischenzahlen~übersprungen
zwm.integral-statt-flaeche zwm.reihenfolge zwm.vorzeichen zylindersumme~statt~differenz zähler~addiert zähler~als~dividend zähler~als~prozentsatz
zähler~auf~teilbarkeit~prüfen zähler~ausgelassen zähler~bestimmen zähler~betrachtet zähler~bezweifelt zähler~erweitern zähler~falsch
zähler~gleichnamiger~brüche~vergleichen zähler~hinters~komma zähler~kürzen zähler~malgenommen zähler~nicht~addieren zähler~nicht~erweitert
zähler~nicht~mit~erweitert zähler~nicht~verkleinert zähler~passt~nicht zähler~statt~abstand zähler~statt~nenner zähler~statt~zahl zähler~teilen
zähler~und~nenner zähler~und~nenner~ordnen zähler~und~nenner~vertauscht zähler~und~nenner~zuordnen zähler~und~schritte~prüfen
zähler~und~teiler~vertauscht zähler~unverändert zähler~vergessen zähler~verschoben zähler~zu~groß zähler~zu~klein änderung~nicht~wert
äquator~statt~breitenkreis äquatorumfang äußere~ableitung~vergessen öffnung~verglichen über~kreuz über~null~tauschen überall überall~gerade
überall~ungerade übernommen überschneidung~übersehen überschritten übersehen überstand~prüfen übertrag~bleibt~stehen übertrag~vergessen β
δ~und~d~verwechselt δx~fehlt π π~gerundet π~vor~einem~teil π~zu~viel
`.trim().split(/\s+/).map((code) => code.replace(/~/g, " ")),
);
