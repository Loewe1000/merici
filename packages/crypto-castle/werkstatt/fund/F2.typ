#import "fund.typ": *
#let ean = "2315809149637"; #let z = ean.clusters().map(int); #let fehlt = (8, 10, 11)
#let Rc = ("1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100")
#let gew(i) = if calc.odd(i) { 3 } else { 1 }
#let summe = range(12).map(i => z.at(i) * gew(i)).sum(); #assert(summe == 93 and calc.rem(summe + z.at(12), 10) == 0)
#show: fundstueck.with(titel: "Der zerrissene Strichcode", nr: 2, ort: "für das Pult im Krämerladen", zeichen: tribar(1.75mm, if hell { (white, white, white) } else { (rgb("#f0b9a8"), rgb("#d98a78"), rgb("#b85a48")) }))
#v(3mm)
#brief[Bert, das klebte an der Kiste. Der linke Teil ist abgerissen, aber seine Ziffern weiß ich noch: #zahl("2 315809", size: 14pt, fill: feder). Rechts sind vier Ziffern verwischt, die Streifen sind heil. #h(2mm) Emil]
#teil("I")[Lies die fehlenden Ziffern aus den Streifen. Jede Ziffer ist sieben Felder breit.]
#let m = 3mm; #let hb = 30mm
#let streifen(s, m, h) = { let i = 0; let c = s.clusters(); while i < c.len() { if c.at(i) == "1" { let j = i; while j + 1 < c.len() and c.at(j + 1) == "1" { j += 1 }; place(dx: i * m, rect(width: (j - i + 1) * m, height: h, fill: rgb("#17100a"))); i = j }; i += 1 } }
#let x0 = 7mm + 5 * m
#align(center, box(width: 50 * m + 14mm, height: hb + 21mm, {
  let H = hb + 7mm
  place(polygon(fill: if hell { white } else { rgb("#fbf4e0") }, stroke: 0.8pt + linie, (3mm, 0mm), (50 * m + 13mm, 0mm), (50 * m + 13mm, H), (4mm, H), (1.5mm, H * 0.86), (5mm, H * 0.74), (1mm, H * 0.6), (4.5mm, H * 0.45), (0.5mm, H * 0.3), (4mm, H * 0.16)))
  place(dx: 7mm, dy: 3mm, streifen("01010", m, hb + 2mm)); place(dx: x0 + 42 * m, dy: 3mm, streifen("101", m, hb + 2mm))
  for i in range(6) { let x = x0 + 7 * i * m; place(dx: x, dy: 3mm, streifen(Rc.at(z.at(i + 7)), m, hb - 1mm))
    for k in range(1, 7) { place(dx: x + k * m, dy: hb + 2mm, line(length: 1.6mm, angle: 90deg, stroke: 0.6pt + linie.darken(25%))) }
    place(dx: x + 0.8mm, dy: H + 2mm, if i in (0, 2) { box(width: 7 * m - 1.6mm, height: 11mm, align(center + horizon, zahl(z.at(i + 7), size: 22pt))) } else { feld(w: 7 * m - 1.6mm, h: 11mm, wert: str(z.at(i + 7)), stark: i == 5) }) }
  for i in range(7) { place(dx: x0 + 7 * i * m, dy: hb + 2mm, line(length: 5mm, angle: 90deg, stroke: 1.5pt + rot)) } }))
#v(-1mm)
So sehen die zehn Ziffern aus. Dunkel ist #zahl(1, size: 12.5pt), hell ist #zahl(0, size: 12.5pt).
#v(1mm)
#grid(columns: (1fr,) * 5, row-gutter: 3mm, ..range(10).map(d => grid(columns: (6.5mm, auto), align: left + horizon, zahl(d, size: 16pt), box(width: 7 * 3mm, height: 7.5mm, fill: if hell { white } else { rgb("#fbf4e0") }, stroke: 0.6pt + linie, { streifen(Rc.at(d), 3mm, 7.5mm); for k in range(1, 7) { place(dx: k * 3mm, line(length: 7.5mm, angle: 90deg, stroke: 0.3pt + linie)) } }))))
#teil("II")[Rechne die Prüfziffer aus. Sie muss zum letzten Streifenmuster passen.]
Nimm jede Ziffer mit der Zahl darunter mal. Addiere alles. Die Prüfziffer füllt bis zum nächsten Zehner auf.
#v(1mm)
#table(columns: (17mm,) + (1fr,) * 12, rows: (9mm, 7.5mm, 10mm), align: (x, y) => if x == 0 { left + horizon } else { center + horizon }, inset: (x: 0.8mm, y: 0.6mm), stroke: (x, y) => if x > 0 { 0.8pt + tinte }, fill: (x, y) => if x > 0 and y != 1 { feldgrund },
  kopf[Ziffer], ..range(12).map(i => if i in fehlt { lsg(str(z.at(i))) } else { zahl(z.at(i), size: 15pt) }), kopf[mal], ..range(12).map(i => zahl(gew(i), size: 13pt, fill: rot)), kopf[ergibt], ..range(12).map(i => if i == 0 { zahl(2, size: 15pt) } else { lsg(str(z.at(i) * gew(i))) }))
#v(0.5mm)
#h(17mm) Summe #luecke(18mm, str(summe)) #h(10mm) bis zum nächsten Zehner fehlen #luecke(14mm, "7").
#teil("III")[Warum merkt die Kasse, wenn zwei Nachbarziffern vertauscht sind? Wann merkt sie es nicht?]
#linien(2, abstand: 9mm, inhalt: [#set par(leading: 6mm); Die Nachbarn zählen einmal und dreimal, vertauscht ändert sich die Summe. Unterscheiden sie sich um 5, ändert sie sich um 10: Das fällt nicht auf.])
#v(1fr)
#zurueck([Welche drei Ziffern fehlen unter den Streifen, und wie heißt die Prüfziffer? Stelle vier Ziffern ein, von links nach rechts.], grid(columns: 4, column-gutter: 2.5mm, ..(8, 10, 11, 12).map(i => feld(w: 12.5mm, h: 14mm, wert: str(z.at(i)), stark: true))))
