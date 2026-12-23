#import "fund.typ": *
#import "saetze.typ": saetze
#let summe(k) = saetze.at(k).filter(s => s.at(4) == none).map(s => s.at(0)).sum()
#assert((summe("tribar"), summe("eule"), summe("mond")) == (5, 6, 4))
#show: fundstueck.with(titel: "Emils Prahlerei", nr: 6, ort: "für das Pult hinter dem letzten Portal", zeichen: text(font: "UnifrakturMaguntia", size: 27pt, fill: siegelfarbe, top-edge: "bounds", bottom-edge: "bounds", "E"))
#v(3mm)
#brief[Ich, Emil, weiß alles über Zahlen, Schlüssel und Siegel! Hier steht der Beweis. #h(2mm) Emil]
#v(1mm)
Emil prahlt. Das unterstrichene Wort ist nicht immer richtig. Streiche falsche Wörter und schreibe das richtige darüber. Zähle die Werte der wahren Sätze zusammen.
#v(0.5mm)
#text(fill: rot, size: 14pt)[Bearbeite nur die Abschnitte, deren Wappen du hast.]
#v(1.5mm)
#let wort(w, richtig) = { let u = underline(offset: 1.2mm, stroke: 1.2pt + rot, w); if mit-loesung and richtig != none { box({ strike(stroke: 1.8pt + blau, u); place(left + top, dy: -4.6mm, box(width: 40mm, lsg(richtig, size: 14pt))) }) } else { u } }
#let teilwappen(k, name) = block(width: 100%, breakable: false, below: 4mm, inset: (x: 3.5mm, y: 2.6mm), stroke: 0.9pt + linie, radius: 1mm, fill: if hell { none } else { rgb(255, 246, 220, 105) }, grid(columns: (22mm, 1fr, 17mm), column-gutter: 4mm, align: (center + horizon, left + horizon, center + horizon),
  { wappen(k, 21mm); v(-1mm); text(font: "Cinzel", weight: 600, size: 13pt, fill: rot, name) },
  grid(columns: (8mm, 1fr), column-gutter: 2.5mm, rows: if k == "mond" { (11.4mm, 11.4mm, 11.4mm, 15.5mm) } else { (11.4mm,) * 4 }, align: left + bottom, ..saetze.at(k).map(((n, a, w, e, r)) => (zahl(n, size: 16pt, fill: rot), [#a #wort(w, r)#e])).flatten()),
  { kopf[Summe der wahren Sätze]; v(-1mm); feld(w: 14mm, h: 14mm, wert: str(summe(k)), stark: true) }))
#teilwappen("tribar", "Turm")
#teilwappen("eule", "Eule")
#teilwappen("mond", "Mond")
Schreibe einen eigenen wahren Satz.
#linien(1, abstand: 10mm, inhalt: [Zum Beispiel: Mit acht Bit gibt es 256 verschiedene Zahlen.])
#v(1fr)
#zurueck([Welche Summe haben die wahren Sätze bei Turm, Eule und Mond? Stelle je Wappen eine Ziffer ein und klick auf Prüfen.], grid(columns: 3, column-gutter: 4mm, row-gutter: 1.6mm, align: center, ..([Turm], [Eule], [Mond]).map(b => text(size: 13pt, b)), ..("tribar", "eule", "mond").map(k => feld(w: 13mm, h: 13mm, wert: str(summe(k)), stark: true))))
