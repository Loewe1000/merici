#import "fund.typ": *
#let erg = "5236"; #assert(calc.rem(7 + 15, 26) == 22 and calc.fact(8) == 40320 and calc.floor(40320 * 2 / 60 / 24) == 56)
#show: fundstueck.with(titel: "Gutachten für Königin Anna", nr: 4, ort: "für das Gutachterpult in der Wappenkammer", zeichen: eule(10mm, siegelfarbe, siegelgrund))
#v(3mm)
#brief[Vier Händler bieten mir ein Verfahren an. Prüfe sie streng: Emil kennt jedes Verfahren, nur den Schlüssel kennt er nicht. Und er kann rechnen lassen. #h(2mm) Anna]
#teil("I")[Lies die vier Angebote.]
#let ang(b, n, t, i) = (marke("kasten", 4mm, text(font: "Cinzel", weight: 700, size: 14pt, fill: if hell { white } else { rgb("#ffe9c4") }, top-edge: "bounds", bottom-edge: "bounds", b), [#text(fill: rot, size: 14pt, n) \ #t]), feld(w: 14mm, h: 14mm, wert: erg.at(i), stark: true))
#grid(columns: (1fr, 14mm), column-gutter: 4mm, row-gutter: (1mm, 6mm, 6mm, 6mm), align: horizon,
  [], align(center, kopf[Grund]),
  ..ang("A", [zweimal verschieben], [„Erst verschiebe ich um 7, dann noch einmal um 15. Zwei Schlüssel, doppelt sicher.“], 0),
  ..ang("B", [neue Zeichen], [„Meine Zeichen hat noch niemand gesehen. Einen Schlüssel braucht es nicht.“], 1),
  ..ang("C", [acht Spalten], [„Spaltentausch mit acht Spalten: 40~320 Schlüssel. Von Hand säße Emil 56 Tage daran.“], 2),
  ..ang("D", [ein Jahr lang], [„Jeder Buchstabe bekommt ein beliebiges Zeichen. So schreibt Ihr ein Jahr lang.“], 3))
#teil("II")[Welcher Grund spricht gegen welches Angebot? Trag seine Nummer oben ein.]
Zwei Gründe sind falsch und bleiben übrig.
#v(1mm)
#let gr(n, t) = marke("kreis", 3.6mm, zahl(n, size: 14pt, fill: rot), t)
#block(width: 100%, fill: if hell { none } else { rgb(255, 246, 220, 120) }, stroke: 0.8pt + linie, radius: 1mm, inset: (x: 4mm, top: 4.6mm, bottom: 3.6mm), stack(spacing: 6mm,
  gr(1, [Alle Buchstaben stehen noch da. Das ist gar keine Verschlüsselung.]),
  gr(2, [Wer das Verfahren herausfindet, liest alles. Sonst ist nichts geheim.]),
  gr(3, [Von Hand sind das viele Schlüssel, für einen Computer nicht.]),
  gr(4, [Das Verfahren ist öffentlich bekannt. Darum kann es nicht sicher sein.]),
  gr(5, [Zusammen ist das nur eine einzige Verschiebung. Es bleiben 25 Schlüssel.]),
  gr(6, [Schlüssel gibt es genug. Aber in langen Texten verrät das Zählen die Buchstaben.])))
#teil("III")[Ergänze den Satz mit deinen Worten: Ein gutes Verfahren muss …]
#linien(2, abstand: 10mm, inhalt: [#set par(leading: 6.6mm); … auch halten, wenn alle es kennen und nur der Schlüssel geheim ist. Es braucht so viele Schlüssel, dass kein Computer alle probiert, und es darf keine Häufigkeiten verraten.])
#v(1fr)
#zurueck([Welcher Grund spricht gegen Angebot A, B, C~und~D? Stelle je eine Nummer von 1 bis 6 ein.], grid(columns: 4, column-gutter: 2.5mm, row-gutter: 1.4mm, align: center, ..("A", "B", "C", "D").map(b => text(font: "Cinzel", weight: 600, size: 12pt, b)), ..erg.clusters().map(z => feld(w: 12.5mm, h: 13mm, wert: z, stark: true))))
