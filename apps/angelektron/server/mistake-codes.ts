// Fehlerarten der Generatoren (mistakeCode: Kennung oder normalisiertes Stichwort) – nur diese Werte gelten im MCP als Kennung.
// Erzeugt von scripts/gen-mistake-codes.ts (Aufgaben aller Übungen × Stufen × 12 Seeds und code: "…" im Quelltext). Nicht von Hand
// bearbeiten. 389 Einträge. Gebrauch: server/mcp/anon.ts (deviceCode) – alles andere (z. B. ein Satz vom Gerät) bekommt die Marke.

export const MISTAKE_CODES: ReadonlySet<string> = new Set(
  `
abgegebene~art andere~energieart anfangsenergie art~vor~dem~umwandeln auch~speicher auch~wandler aufgenommen~abgegeben aus~der~luft
batterie~statt~umgebung beschleunigung~statt~reibung bewegung~bleibt bewegung~statt~gespeichert bewegung~zu~viel bewegungsenergie
bewegungsenergie~bleibt bewegungsenergie~statt~höhenenergie binom.falsche-formel bleibt~im~holz bruch.ganze-zahl chemisch chemisch~statt~bewegung
chemisch~statt~thermisch chemische~energie~statt~spannenergie chemischer~energie~statt~thermischer~energie differenz~statt~summe doppelt
doppelte~statt~gestrichelte doppelten~statt~gestrichelten dreifinger.falsch dreifinger.negativ dreifinger.nicht-senkrecht dreifinger.umgekehrt
dreifinger.unfertig durchgezogene~statt~gestrichelte durchgezogenen~statt~gestrichelten ein~rauerer~boden~statt~neue~energie
eine~kältere~bahn~statt~neue~energie ek.punkt ek.spiegel-x ek.spiegel-y ek.vertauscht elektrisch~statt~gespeichert elektrisch~statt~thermisch
ende.start-bewegung ende.start-thermisch ende.summe-groesser ende.summe-kleiner ende.verschwunden endenergie ener.akku-elektrisch
ener.batterie-elektrisch ener.dynamo-lampe ener.hoehe-bewegung ener.motor-generator ener.muskel-elektrisch ener.nicht-gewandelt ener.spann-bewegung
ener.speicher-hinein ener.thermisch-statt ener.zu-weit energie~verschwunden energie~vor~dem~gerät erhaltung.batterie erhaltung.begruendung.batterie
erhaltung.begruendung.bewegungsenergie erhaltung.begruendung.höhenenergie erhaltung.begruendung.nachgeliefert erhaltung.begruendung.thermischer-energie
erhaltung.bewegung-oben erhaltung.c-vergessen erhaltung.erzeugt erhaltung.gleich erhaltung.gleich-hoch erhaltung.grund-fehlt erhaltung.hoehe
erhaltung.hoeher erhaltung.kleine-aenderung erhaltung.magnet erhaltung.nichts erhaltung.nur-ein-ort erhaltung.rest-bewegung erhaltung.rest-gezeigt
erhaltung.rest-hoehe erhaltung.rest-summe erhaltung.richtung erhaltung.runden erhaltung.schwerer erhaltung.start erhaltung.start-gleich
erhaltung.start-niedriger erhaltung.summe-groesser erhaltung.summe-kleiner erhaltung.t-vergessen erhaltung.vernichtet erhaltung.vertauscht
erzeugt~statt~umgewandelt falsche~energieart falsche~stelle falsche~umgebungsenergie falscher~ort falscher~wandler feld.alle-umgekehrt
feld.andere-quelle feld.richtung feld.richtung-umgekehrt feld.unfertig fliegt~die~murmel~noch~höher~statt~bleibt~die~murmel~liegen fluss~statt~speicher
form.bruch form.faktor form.klammer-vorzeichen form.kuerzen form.normalform genauer~hinsehen genutzte~art gerät~fehlt gespeichert~statt~erzeugt
gespeichert~statt~umgewandelt gespeichert~statt~vernichtet gespeicherte~art gezählt~statt~erzeugt gezählt~statt~vernichtet gleich~statt~größer
gleich~statt~kleiner gleichung.funktionswert groesse.einheit-unbekannt groesse.faktor groesse.falsche-groesse groesse.ohne-einheit groesse.typisch
groesse.wert groesse.zahl groesse.zieleinheit größer~geworden~statt~nicht~verschwunden größer~statt~gleich größer~statt~kleiner hälfte~statt~summe
höhe~statt~umgebung höhenenergie höhenenergie~bleibt höhenenergie~statt~bewegungsenergie höhenenergie~statt~schall höhenenergie~statt~schallenergie
höhenenergie~statt~spannenergie höhenenergie~statt~thermische~energie höhenenergie~statt~thermischer~energie höher~statt~schneller im~letzten~gerät
immer~gleich~statt~immer~weniger immer~mehr~statt~immer~weniger irrtum jd.richtung joule~statt~kästchen kaestchen.beide kaestchen.gelb kaestchen.rot
kaestchen.unfertig kaestchen.vertauscht kaputt kette~zu~lang kette.anfang kette.ausgang kette.doppelplatz kette.doppelt kette.eingang kette.leer
kette.loesung kette.pfeil kette.pfeil-leer kette.speicher-paar kette.speicherart kette.unbekannt kette.unfertig kleiner~statt~gleich
kleiner~statt~größer kommt~die~murmel~wieder~oben~an~statt~bleibt~die~murmel~lieg kompass.richtung kompass.umgekehrt kompass.unfertig
konten-lesen.andere-saeule konten-lesen.stelle konten-lesen.summe-gezeigt konten-lesen.summe-groesser konten-lesen.summe-kleiner
konten-lesen.summe-statt-rest konten-lesen.summe-statt-t konten-lesen.t konten-lesen.zahl konten-lesen.zeit konten.andere-stelle konten.feder-s
konten.fehlt konten.leer konten.noch-nicht-verformt konten.saeule konten.summe konten.summe-abweichung konten.t-fehlt konten.t-nicht-abgespalten
konten.t-nimmt-zu konten.umkehrpunkt konten.vertauscht konten.vorheriges-bild kurve~statt~säule kälter~statt~warm kälter~statt~wärmer
langsamer~statt~höher langsamer~statt~schneller linie~statt~säule meter~statt~kästchen nahrung~brennstoff nebenbei~abgegeben nicht~beides
nicht~umgewandelt nichts~abgegeben nutzen~statt~umgebung oben~statt~unten paar.falsch paar.nicht-gleich paar.selber-koerper paar.unfertig
paar.verschiedene-koerper passt~hier~nicht passt~nicht~in~die~kette pfeil.angriff pfeil.fehlt pfeil.gegen pfeil.laenge pfeil.ohne-spitze pfeil.richtung
pfeil.senkrecht pfeil.typisch pfeile~vertauscht pfeile.ausgang-vertauscht pfeile.eingang-vertauscht pumpe~wasserrad quelle~statt~umgebung
recht.beide-irrtum recht.einseitig recht.falsche-aussage recht.irrtum rechts~statt~unten regler.wert regler.zu-gross regler.zu-klein
richtigen~pfeil~angetippt richtigen~umgebungspfeil~angetippt richtiges~kästchen~angetippt richtung~passt~nicht richtung~vertauscht rueck.umkehrung
schall~als~abfall schall~bleibt schall~statt~gespeichert schall~zu~viel schallenergie~bleibt schalt.fehlt schalt.kurzschluss schalt.led-zuviel
schalt.lesen-zuviel schalt.lesen-zuwenig schalt.nicht-erlaubt schalt.offen schalt.ohne-quelle schalt.spannungsmesser schalt.spannungsmesser-reihe
schalt.stellen-zuviel schalt.stellen-zuwenig schalt.strommesser schalt.strommesser-parallel schalt.verhalten schalt.verhalten-zuviel schalt.wechsel
schwer~statt~warm schwerer~statt~wärmer schwerkraft~statt~reibung spannenergie spannenergie~statt~bewegungsenergie spannenergie~statt~höhenenergie
spannenergie~statt~schall spannenergie~statt~schallenergie spannenergie~statt~thermische~energie spannenergie~statt~thermischer~energie
speicher~als~wandler speicher~statt~umgebung strahl.bildpunkt strahl.fehlt strahl.gegen strahl.kurz strahl.punkt strahl.punkt-fehlt strahl.richtung
strahl.typisch strahl.unfertig strahlung~bleibt strahlung~statt~bewegung strahlung~statt~gespeichert strahlung~zu~viel strahlungsenergie~bleibt
term.exakt term.exponent-klammer term.funktion term.hochzahl term.linke-seite thermisch~statt~gespeichert thermisch~statt~nutzenergie
thermische~energie~statt~bewegungsenergie tiefer~statt~höher umformung.glied umformung.rechenart umformung.vorzeichen umformung.zahl umgebung
umgebung~statt~nutzen umgebung~statt~weiterleitung umgebung~vergessen umgebung.beide-umgebung umgebung.beide-ziel umgebung.bewegung umgebung.chemisch
umgebung.eingang umgebung.elektrisch umgebung.ende-gleich umgebung.ende-mehr umgebung.immer-umgebung umgebung.immer-ziel umgebung.keine
umgebung.led-gleich umgebung.led-kaestchen umgebung.led-licht umgebung.led-mehr umgebung.led-strom umgebung.muskel-elektrisch umgebung.pfeil
umgebung.schall-abfall umgebung.schall-fehlt umgebung.schall-ziel umgebung.schall-zu-viel umgebung.strahlung umgebung.thermisch-fehlt
umgebung.vergleich-gleich umgebung.vergleich-kette umgebung.vertauscht umgebung.waerme-abfall umgebung.waerme-ziel umstellen.eigener-fehler
umstellen.faktor umstellen.falsch umstellen.geteilt-statt-mal umstellen.gleichung umstellen.kehrwert umstellen.linke-seite umstellen.mal-fehlt
umstellen.mal-statt-geteilt umstellen.quadrat-vergessen umstellen.quadrat-zu-viel umstellen.rechenart umstellen.teilen-fehlt umstellen.unbekannt
umstellen.unfertig umstellen.unlesbar umstellen.vorzeichen umstellen.wurzel-schreibweise umstellen.wurzel-vergessen umstellen.ziel-rechts
umstellen.zu-viel umweg vergessen verschwunden verschwunden~statt~nicht~verschwunden vorhersage.beobachtung vorzeichen wandler~als~speicher
wandler~speicher wer.hinweis-uebersehen wer.karte-vergessen wärme~als~abfall zahl.bruch zahl.einheit zahl.prozentzeichen zahl.rechnung
zahl.zwischenrechnung ziel~als~umgebung zu~leicht zu~viel~energie zu~weit~gedacht zu~wenig zusammengehören~statt~energieart zwei~geräte
`.trim().split(/\s+/).map((code) => code.replace(/~/g, " ")),
);
