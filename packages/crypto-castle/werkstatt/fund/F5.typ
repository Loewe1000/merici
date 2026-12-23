#import "fund.typ": *
#let paare(n) = calc.quo(n * (n - 1), 2); #assert((3, 4, 5, 12).map(paare) == (3, 6, 10, 66) and paare(13) - paare(12) == 12)
#show: fundstueck.with(titel: "Zwölf Boten", nr: 5, ort: "für das Pult im Mausoleum", zeichen: mond(10mm, siegelfarbe, siegelgrund))
#v(3mm)
#brief[Ich schicke zwölf Boten aus. Je zwei von ihnen sollen einander schreiben können, ohne dass die übrigen mitlesen. Wie viele Schlüssel muss der Schmied machen? Bei zwölf verliere ich den Überblick. Fang klein an. #h(2mm) Anna]
#teil("I")[Verbinde jeden Boten mit jedem. Jeder Strich ist ein gemeinsamer Schlüssel.]
#let bild(n, da) = { let r = 21mm; let R = 26mm; let P = range(n).map(i => { let w = -90deg + i * 360deg / n; (R + r * calc.cos(w), R + r * calc.sin(w)) })
  align(center, { box(width: 2 * R, height: if n == 3 { 40mm } else if n == 4 { 52mm } else { 48mm }, { for i in range(n) { for j in range(i) { if da or mit-loesung { place(line(start: P.at(i), end: P.at(j), stroke: if da { 1.6pt + rot } else { 1.6pt + blau })) } } }
    for (x, y) in P { place(dx: x - 3.6mm, dy: y - 3.6mm, circle(radius: 3.6mm, fill: tinte)) } }) }) }
#grid(columns: (1fr,) * 3, align: center + bottom, row-gutter: 2.5mm, bild(3, true), bild(4, false), bild(5, false), [3 Boten: #box(width: 14mm, height: 5mm, outset: (bottom: 1.2mm), stroke: (bottom: 0.9pt + tinte), align(center + horizon, zahl(3, size: 14pt))) Striche], [4 Boten: #luecke(14mm, "6") Striche], [5 Boten: #luecke(14mm, "10") Striche])
#teil("II")[Fülle die Tabelle aus. Bei Schlüsselpaaren hat jeder Bote sein eigenes Paar.]
#let kz(t) = zahl(t, size: 16pt)
#table(columns: (1fr,) + (19mm,) * 4 + (39mm,), rows: (11mm, 14mm, 14mm), align: (x, y) => if x == 0 { left + horizon } else { center + horizon }, inset: (x: 2mm, y: 1mm), stroke: 0.8pt + tinte, fill: (x, y) => if x > 0 and y > 0 { feldgrund },
  [Boten], kz(3), kz(4), kz(5), kz(12), text(style: "italic", size: 17pt)[n],
  [gemeinsame Schlüssel, \ einer für je zwei], kz(3), lsg("6"), lsg("10"), lsg("66"), lsg("n · (n - 1) : 2"),
  [Schlüsselpaare, \ eins für jeden Boten], kz(3), lsg("4"), lsg("5"), lsg("12"), lsg("n"))
#v(0.5mm)
#text(fill: feder)[Bei zwölf Boten kannst du nicht mehr zeichnen. Überlege: Wie viele Partner hat ein Bote? Warum zählst du dabei jeden Strich doppelt?]
#teil("III")[Ein 13. Bote kommt dazu. Was muss heimlich übergeben werden?]
Bei gemeinsamen Schlüsseln:
#v(-1mm)
#linien(1, abstand: 9mm, inhalt: [12 neue Schlüssel, einer für jeden der zwölf anderen.])
#v(2.5mm)
Bei Schlüsselpaaren:
#v(-1mm)
#linien(1, abstand: 9mm, inhalt: [Nichts. Er macht sein Paar selbst und zeigt den öffentlichen Schlüssel allen.])
#v(1fr)
#zurueck([Wie viele gemeinsame Schlüssel brauchen zwölf Boten, wie viele Schlüsselpaare? Stelle je zwei Ziffern ein.], grid(columns: (auto, 4mm, auto), row-gutter: 1.6mm, align: center, kopf[gemeinsame Schlüssel], [], kopf[Schlüsselpaare], ..("66", none, "12").map(w => if w != none { grid(columns: 2, column-gutter: 2mm, ..w.clusters().map(z => feld(w: 12.5mm, h: 13mm, wert: z, stark: true))) })))
