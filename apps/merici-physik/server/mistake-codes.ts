// Fehlerarten der Generatoren (mistakeCode: Kennung oder normalisiertes Stichwort) – nur diese Werte gelten im MCP als Kennung.
// Erzeugt von scripts/gen-mistake-codes.ts (Aufgaben aller Übungen × Stufen × 12 Seeds und code: "…" im Quelltext). Nicht von Hand
// bearbeiten. 722 Einträge. Gebrauch: server/mcp/anon.ts (deviceCode) – alles andere (z. B. ein Satz vom Gerät) bekommt die Marke.

export const MISTAKE_CODES: ReadonlySet<string> = new Set(
  `
abgegebene~art abstand~statt~höhe addiert addiert~statt~multipliziert addiert~statt~subtrahiert andere~energieart anfangsenergie angabe~mit~hz~gelesen
angabe~mit~v~gelesen art~vor~dem~umwandeln auch~speicher auch~wandler aufgenommen~abgegeben aus~der~luft austritt~nicht~gebrochen
batterie~statt~umgebung beschleunigung~statt~reibung bewegung~bleibt bewegung~statt~gespeichert bewegung~zu~viel bewegungsenergie
bewegungsenergie~bleibt bewegungsenergie~statt~höhenenergie binom.falsche-formel bleibt~im~holz bruch.ganze-zahl chemisch chemisch~statt~bewegung
chemisch~statt~thermisch chemische~energie~statt~spannenergie chemischer~energie~statt~thermischer~energie dehnung~statt~kraft differenz~statt~summe
doppelt doppelte~statt~gestrichelte doppelten~statt~gestrichelten dreifinger.falsch dreifinger.negativ dreifinger.nicht-senkrecht dreifinger.umgekehrt
dreifinger.unfertig durch~geteilt durchgezogene~statt~gestrichelte durchgezogenen~statt~gestrichelten ein~rauerer~boden~statt~neue~energie
ein~schritt~zu~wenig eine~kältere~bahn~statt~neue~energie ek.punkt ek.spiegel-x ek.spiegel-y ek.vertauscht elektrisch~statt~gespeichert
elektrisch~statt~thermisch elektromagnet.kern-fehlt elektromagnet.kern-nicht-erlaubt elektromagnet.noch-an elektromagnet.ohne-kern
elektromagnet.schalter-offen elektromagnet.zu-schwach elektromagnet.zu-viele-batterien elektromagnet.zu-viele-gezaehlt elektromagnet.zu-viele-windungen
elektromagnet.zu-wenige-gezaehlt elektronenkreis.energie-umgekehrt elektronenkreis.energie-zurueck elektronenkreis.richtung-verwechselt
elektronenkreis.uneinheitlich elektronenkreis.unfertig elektronenkreis.verbraucht ende.start-bewegung ende.start-thermisch ende.summe-groesser
ende.summe-kleiner ende.verschwunden endenergie endzeit~statt~dauer ener.akku-elektrisch ener.batterie-elektrisch ener.dynamo-lampe ener.hoehe-bewegung
ener.motor-generator ener.muskel-elektrisch ener.nicht-gewandelt ener.spann-bewegung ener.speicher-hinein ener.thermisch-statt ener.zu-weit
energie~statt~zeit energie~verschwunden energie~vor~dem~gerät entfernung~statt~weg erhaltung.batterie erhaltung.begruendung.batterie
erhaltung.begruendung.bewegungsenergie erhaltung.begruendung.höhenenergie erhaltung.begruendung.nachgeliefert erhaltung.begruendung.thermischer-energie
erhaltung.bewegung-oben erhaltung.c-vergessen erhaltung.erzeugt erhaltung.gleich erhaltung.gleich-hoch erhaltung.grund-fehlt erhaltung.hoehe
erhaltung.hoeher erhaltung.kleine-aenderung erhaltung.magnet erhaltung.nichts erhaltung.nur-ein-ort erhaltung.rest-bewegung erhaltung.rest-gezeigt
erhaltung.rest-hoehe erhaltung.rest-summe erhaltung.richtung erhaltung.runden erhaltung.schwerer erhaltung.start erhaltung.start-gleich
erhaltung.start-niedriger erhaltung.summe-groesser erhaltung.summe-kleiner erhaltung.t-vergessen erhaltung.vernichtet erhaltung.vertauscht
erzeugt~statt~umgewandelt faktor~statt falsch~aufgeteilt falsch~gerechnet falsche~energieart falsche~richtung falsche~seite falsche~skala
falsche~skala~abgelesen falsche~steigung falsche~stelle falsche~umgebungsenergie falscher~brennpunkt falscher~ort falscher~wandler feld.andere-quelle
feld.richtung-umgekehrt feld.unfertig fliegt~die~murmel~noch~höher~statt~bleibt~die~murmel~liegen fluss~statt~speicher form.bruch form.faktor
form.klammer-vorzeichen form.kuerzen form.normalform genauer~hinsehen genutzte~art geradeaus gerät~fehlt gespeichert~statt~erzeugt
gespeichert~statt~umgewandelt gespeichert~statt~vernichtet gespeicherte~art geteilt geteilt~statt~multipliziert gewichtskraft~statt~ortsfaktor
gezählt~statt~erzeugt gezählt~statt~vernichtet gleich~statt~größer gleich~statt~kleiner gleiche~richtung gleichung.funktionswert
groesse.einheit-unbekannt groesse.einheit-zahl groesse.faktor groesse.falsche-groesse groesse.ohne-einheit groesse.typisch groesse.wert groesse.zahl
groesse.zieleinheit größer~geworden~statt~nicht~verschwunden größer~statt~gleich größer~statt~kleiner größten~teilstrom~genommen halbe~zeit
hauptleitung~statt~zweig haus.anteil-verglichen haus.art-bleibt haus.art-falsch haus.art-vergessen haus.aufgebraucht haus.band-breiter
haus.band-verwechselt haus.eingang-gleich haus.eingang-statt-ausgang haus.eingang-statt-band haus.energie-erzeugt haus.energie-gespeichert
haus.energie-weg haus.gespart-statt-neu haus.grund-erzeugt haus.grund-falsche-art haus.grund-falscher-ort haus.grund-falscher-weg
haus.grund-gespeichert haus.grund-weg haus.haushalt-verwechselt haus.heizung-immer-zuerst haus.kategorie-grund haus.mehr-am-ende
haus.nichts-aendert-sich haus.nur-ein-band haus.nutzen-statt-umgebung haus.nutzen-statt-umgebung-kleiner haus.plus-statt-minus haus.recht-irrtum
haus.reihenfolge-umgekehrt haus.sparen-erzeugt haus.sparen-falsch haus.sparen-grund-falsch haus.sparen-vergessen haus.sparen-vernichtet
haus.traeger-art haus.umgebung-statt-nutzen haus.verhaeltnis haus.weniger-am-ende haus.zielkonflikt-anderer-fall hälfte~statt~summe höhe~statt~umgebung
höhenenergie höhenenergie~bleibt höhenenergie~statt~bewegungsenergie höhenenergie~statt~schall höhenenergie~statt~schallenergie
höhenenergie~statt~spannenergie höhenenergie~statt~thermische~energie höhenenergie~statt~thermischer~energie höher~statt~schneller im~letzten~gerät
immer~gleich~statt~immer~weniger immer~mehr~statt~immer~weniger irrtum jd.richtung joule~statt~kästchen joule.aussage-uebersehen joule.einheit-grad
joule.einheit-joule joule.einheit-kilogramm joule.einheit-liter joule.einheit-meter joule.einheit-newton joule.einheit-sekunde joule.einheit-vertauscht
joule.einheit-watt joule.energie-in-newton joule.energie-in-watt joule.energie-kraft joule.energie-leistung joule.groesser-vertauscht
joule.kette-eingang joule.kette-nutzen joule.kette-umgebung joule.kette-zwischenwert joule.kraft-in-joule joule.leistung-in-joule joule.masse-in-joule
joule.mega-falsch joule.nur-kj joule.schaetzen-zu-gross joule.schaetzen-zu-klein joule.sortieren-umgekehrt joule.temperatur-in-joule
joule.umrechnen-faktor joule.umrechnen-richtung joule.vorsatz-herum joule.zahl-zu-gross joule.zahl-zu-klein joule.zeit-in-joule kaestchen.beide
kaestchen.gelb kaestchen.rot kaestchen.unfertig kaestchen.vertauscht kaputt kehrwert kein~unterschied kette~zu~lang kette.anfang kette.ausgang
kette.doppelplatz kette.doppelt kette.eingang kette.leer kette.loesung kette.pfeil kette.pfeil-leer kette.speicher-paar kette.speicherart
kette.unbekannt kette.unfertig kleiner~statt~gleich kleiner~statt~größer kommt~die~murmel~wieder~oben~an~statt~bleibt~die~murmel~lieg kompass.richtung
kompass.umgekehrt kompass.unfertig konten-lesen.andere-saeule konten-lesen.stelle konten-lesen.summe-gezeigt konten-lesen.summe-groesser
konten-lesen.summe-kleiner konten-lesen.summe-statt-rest konten-lesen.summe-statt-t konten-lesen.t konten-lesen.zahl konten-lesen.zeit
konten.andere-stelle konten.feder-s konten.fehlt konten.leer konten.noch-nicht-verformt konten.saeule konten.summe konten.summe-abweichung
konten.t-fehlt konten.t-nicht-abgespalten konten.t-nimmt-zu konten.umkehrpunkt konten.vertauscht konten.vorheriges-bild kraft~statt~kästchen
kurve~statt~säule kw~statt~w kälter~statt~warm kälter~statt~wärmer kästchen~statt~kraft ladung.beide-neutral ladung.farbe ladung.gegenkraft-fehlt
ladung.gegenkraft-ungleich ladung.gesamt-nicht-gleich ladung.gleich-zieht-an ladung.gleichnamig-abstossen ladung.keine-wirkung
ladung.kraft-gleiche-richtung ladung.kraft-richtung-vertauscht ladung.ladung-entsteht ladung.langsam-reiben ladung.leichter ladung.magnetismus
ladung.nass-hilft ladung.nass-laden ladung.negativ-fehlt ladung.neutral-abgestossen ladung.neutral-angezogen ladung.neutral-verwechselt
ladung.papier-geladen ladung.positiv-dazu ladung.protonen-wandern ladung.richtung-vertauscht ladung.schon-geladen ladung.schwerer ladung.temperatur
ladung.unfertig ladung.ungleichnamig-anziehen ladung.waerme-statt-ladung ladung.zeichen-falsch ladung.zu-viel-gerieben ladung.zu-wenig-gerieben
lampen.beschreibung lampen.plan langsamer~statt~höher langsamer~statt~schneller leistung.addiert leistung.eine-sekunde
leistung.eingang-statt-unterschied leistung.einheit-groessenordnung leistung.einheit-vergleich leistung.geraete-vertauscht leistung.geteilt
leistung.gleich-hell-gleich leistung.insgesamt leistung.kehrwert leistung.keine-energie leistung.lampen-vertauscht leistung.mehr-watt-besser
leistung.mehr-watt-heller leistung.minute leistung.vergleich-falsch leistung.weniger-hell leistung.zeit-statt-leistung linie~statt~säule magnete.bruch
magnete.gleichnamig-abstossen magnete.nicht-gleich magnete.pol-falsch magnete.stossen-ab magnete.unfertig magnete.ungleichnamig-anziehen
magnete.ziehen-an magnete.zwei-gleiche meter~statt~kästchen minute~statt~sekunde mittelwert mond.andere-phase mond.finsternis-vertauscht
mond.gegenueber mond.nicht-in-reihe mond.voll-neu mond.zu-ab nahrung~brennstoff nahrung.ablesen-strich nahrung.addiert-statt-unterschied
nahrung.bedarf-vertauscht nahrung.bilanz-falsch nahrung.eiweiss-statt-energie nahrung.energie-verschwindet nahrung.falsche-packung
nahrung.fett-statt-energie nahrung.geteilt-statt-mal nahrung.hundert-addiert nahrung.hundert-genommen nahrung.hundert-statt-portion
nahrung.hundert-vergessen nahrung.kcal-falsche-spalte nahrung.kcal-statt-kj nahrung.kh-statt-energie nahrung.masse-addiert nahrung.masse-allein
nahrung.mehr-weniger nahrung.muskel-elektrisch nahrung.muskel-strahlung nahrung.nicht-vergleichbar nahrung.nur-eine-zutat
nahrung.nur-hundert-verglichen nahrung.portion-ignoriert nahrung.portion-statt-hundert nahrung.saeule-falsch nahrung.sortieren-umgekehrt
nahrung.tage-verglichen nahrung.umgebung-vergessen nahrung.vergleich-spalte nahrung.zwischenwert nebenbei~abgegeben nicht~beides nicht~gebrochen
nicht~parallel nicht~umgewandelt nichts~abgegeben nur~eine~kraft nur~eine~sekunde nur~hinweg nutzen~statt~umgebung oben~statt~unten optik.kein-bild
optik.loch-gross optik.loch-klein optik.lupe-fern optik.schirm-nah optik.schirm-weit paar.falsch paar.nicht-gleich paar.selber-koerper paar.unfertig
paar.verschiedene-koerper passt~hier~nicht passt~nicht~in~die~kette pause pfeil.angriff pfeil.fehlt pfeil.gegen pfeil.laenge pfeil.ohne-spitze
pfeil.richtung pfeil.senkrecht pfeil.typisch pfeile~vertauscht pfeile.ausgang-vertauscht pfeile.eingang-vertauscht phy5.ideal-plan phy5.recht-irrtum
pumpe~wasserrad quelle~statt~umgebung quellenspannung~statt~rest quellenspannung~statt~teilspannung recht.beide-irrtum recht.einseitig
recht.falsche-aussage recht.irrtum rechts~statt~unten reflektiert regler.wert regler.zu-gross regler.zu-klein reihe~nicht~fortgesetzt
richtigen~pfeil~angetippt richtigen~umgebungspfeil~angetippt richtiges~kästchen~angetippt richtung richtung~passt~nicht richtung~vertauscht
rueck.umkehrung sankey.anderes-band sankey.band-fehlt sankey.breitestes-statt-schmalstes sankey.eingang-genommen sankey.falsche-zahl
sankey.falsches-band sankey.keine-zahl sankey.mehr-als-eingang sankey.nuetzlich-gewaehlt sankey.nur-summe sankey.schmalstes-statt-breitestes
sankey.umgebung-gewaehlt sankey.zahl-abgeschrieben sankey.zu-viele schall~als~abfall schall~bleibt schall~statt~gespeichert schall~zu~viel
schallenergie~bleibt schalt.fehlt schalt.kurzschluss schalt.led-zuviel schalt.lesen-zuviel schalt.lesen-zuwenig schalt.nicht-erlaubt schalt.offen
schalt.ohne-quelle schalt.parallel schalt.spannungsmesser schalt.spannungsmesser-reihe schalt.stellen-zuviel schalt.stellen-zuwenig schalt.strommesser
schalt.strommesser-parallel schalt.verhalten schalt.verhalten-zuviel schalt.wechsel schatten.gleich-gross schatten.lage schatten.unfertig
schatten.zu-gross schatten.zu-klein schwer~statt~warm schwerer~statt~wärmer schwerkraft~statt~reibung spannenergie spannenergie~statt~bewegungsenergie
spannenergie~statt~höhenenergie spannenergie~statt~schall spannenergie~statt~schallenergie spannenergie~statt~thermische~energie
spannenergie~statt~thermischer~energie spannung~halbiert~statt~voll speicher~als~wandler speicher~statt~umgebung stillstand strahl.bildpunkt
strahl.fehlt strahl.gegen strahl.kurz strahl.punkt strahl.punkt-fehlt strahl.richtung strahl.typisch strahl.unfertig strahlung~bleibt
strahlung~statt~bewegung strahlung~statt~gespeichert strahlung~zu~viel strahlungsenergie~bleibt strom~unverändert strom.batterie-nur-antrieb
strom.draht-leer strom.eigenschaft-statt-elektronen strom.elektron-positiv strom.elektronen-aus-batterie strom.elektronen-nur-teil
strom.elektronen-weniger strom.energieart-verwechselt strom.erst-dann strom.halbleiter-haelfte strom.hin-und-her strom.isolator-leitet
strom.keine-elektronen strom.led-kaputt strom.leiter-als-huelle strom.metall-fest strom.neue-elektronen strom.nur-bis-verbraucher
strom.richtung-egal-lampe strom.richtung-egal-motor strom.wasser-isoliert strom.wirkung-vergessen strom.wirkung-verwechselt stromst.anschlag-abgelesen
stromst.anschlag-abwarten stromst.ausschlag-klein stromst.bereich-zu-gross stromst.bereich-zu-klein stromst.einheit-groessenordnung
stromst.elektronen-weg stromst.geraete-vertauscht stromst.messen-ort stromst.ort-statt-batterie stromst.reihe-batterien stromst.reihe-nimmt-ab
stromst.reihe-nimmt-zu stromst.strommesser-parallel stromst.tabelle-falsch stromst.tabelle-fehlt stromst.umrechnen-faktor stromst.umrechnen-richtung
stromst.verzweigung-gleich stromst.zweig-statt-haupt stromst.zweige-gleich stromstärke~nimmt~ab stromstärke~nimmt~zu teilstrom~halbiert
teilstrom~übernommen teilströme~addiert teilströme~subtrahiert temperatur~statt~energie term.exakt term.exponent-klammer term.funktion term.hochzahl
term.linke-seite thermisch~statt~gespeichert thermisch~statt~nutzenergie thermische~energie~statt~bewegungsenergie tiefer~statt~höher umformung.glied
umformung.rechenart umformung.vorzeichen umformung.zahl umgebung umgebung~statt~nutzen umgebung~statt~weiterleitung umgebung~vergessen
umgebung.beide-umgebung umgebung.beide-ziel umgebung.bewegung umgebung.chemisch umgebung.eingang umgebung.elektrisch umgebung.ende-gleich
umgebung.ende-mehr umgebung.immer-umgebung umgebung.immer-ziel umgebung.keine umgebung.led-gleich umgebung.led-kaestchen umgebung.led-licht
umgebung.led-mehr umgebung.led-strom umgebung.muskel-elektrisch umgebung.pfeil umgebung.schall-abfall umgebung.schall-fehlt umgebung.schall-ziel
umgebung.schall-zu-viel umgebung.strahlung umgebung.thermisch-fehlt umgebung.vergleich-gleich umgebung.vergleich-kette umgebung.vertauscht
umgebung.waerme-abfall umgebung.waerme-ziel umstellen.eigener-fehler umstellen.faktor umstellen.falsch umstellen.geteilt-statt-mal umstellen.gleichung
umstellen.kehrwert umstellen.linke-seite umstellen.mal-fehlt umstellen.mal-statt-geteilt umstellen.quadrat-vergessen umstellen.quadrat-zu-viel
umstellen.rechenart umstellen.teilen-fehlt umstellen.unbekannt umstellen.unfertig umstellen.unlesbar umstellen.vorzeichen umstellen.wurzel-schreibweise
umstellen.wurzel-vergessen umstellen.ziel-rechts umstellen.zu-viel umweg ungebrochen vergessen vergleichswert~abgeschrieben verschwunden
verschwunden~statt~nicht~verschwunden vom~lot~weg vom~spiegel~gemessen vorhersage.beobachtung vorzeichen waagerecht wandler~als~speicher
wandler~speicher weg~statt~zeit wer.hinweis-uebersehen wer.karte-vergessen wärme~als~abfall zahl.bruch zahl.einheit zahl.prozentzeichen zahl.rechnung
zahl.zwischenrechnung zeit~statt~geschwindigkeit zeit~statt~weg zerstreut ziel~als~umgebung zu~kurze~zeit zu~leicht zu~viel~energie zu~weit~gedacht
zu~wenig zum~lot~hin zurück zusammengehören~statt~energieart zwei~geräte zweigstrom~statt~hauptleitung
`.trim().split(/\s+/).map((code) => code.replace(/~/g, " ")),
);
