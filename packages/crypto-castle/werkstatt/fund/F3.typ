#import "fund.typ": *
// --input zeichen=aus: ohne die Burg der Geheimzeichen, wenn die Klasse die Freimaurer-Schrift nicht hatte (F3b, F3d)
// --input zaehler=aus: ohne den Zähler, wenn die Klasse die Häufigkeitsanalyse nicht hatte (F3c, F3d)
#let zeichen = sys.inputs.at("zeichen", default: "an") == "an"
#let zaehler = sys.inputs.at("zaehler", default: "an") == "an"
#let wieviele = if zeichen { "vier" } else { "drei" }
#let nacht = 8 * 60; #let versuche = calc.div-euclid(nacht, 2); #let anz = (25, 24 - 2 + 1, 0, 5 * 4 * 3 * 2)
#assert(nacht == 480 and versuche == 240 and anz == (25, 23, 0, 120))
#show: fundstueck.with(titel: "Emils Angriffsplan", nr: 3, ort: "für die Burgen in der Roten Halle", zeichen: eule(10mm, siegelfarbe, siegelgrund))
#v(3mm)
#brief[#if zeichen [Vier] else [Drei] Burgen, #wieviele Verfahren. Ich kenne sie alle, nur die Schlüssel kenne ich nicht. Eine Nacht hat 8 Stunden, ein Versuch dauert 2 Minuten. Welche Burg fällt, bevor es hell wird? #h(2mm) Emil]
#let burg(motiv, name) = align(center, { box(width: 34mm, height: 27mm, { let g = if hell { white } else { rgb("#d9c39a") }; let st = 1pt + tinte
  let zinne(x, y, b, n) = { let w = b / (2 * n - 1); let p = ((x, y + 2mm),); for i in range(n) { p += ((x + 2 * i * w, y + 2mm), (x + 2 * i * w, y), (x + (2 * i + 1) * w, y), (x + (2 * i + 1) * w, y + 2mm)) }; p }
  let turm(x, y, b, n) = place(polygon(fill: g, stroke: st, ..zinne(x, y, b, n), (x + b, 27mm), (x, 27mm)))
  turm(0mm, 2mm, 8mm, 3); turm(26mm, 2mm, 8mm, 3); turm(6mm, 8mm, 22mm, 5)
  place(top + center, dy: 11mm, box(width: 18mm, height: 14mm, align(center + horizon, motiv))) }); v(-1.5mm); text(size: 13pt, name) })
#let l = 1pt + rot
#v(2mm)
#grid(columns: (1fr,) * (if zeichen { 4 } else { 3 }), burg(stack(spacing: 1.6mm, zahl("ABCDE", size: 12pt, fill: rot), zahl("DEFGH", size: 12pt)), [Caesar]), burg(box(width: 17mm, height: 7mm, { place(dy: 1mm, rect(width: 17mm, height: 5mm, stroke: 1pt + tinte, radius: 2.5mm)); for i in range(5) { place(dx: 2.2mm + i * 2.6mm, dy: 1mm, line(start: (0mm, 5mm), end: (2mm, 0mm), stroke: 1.6pt + rot)) } }), [Riemen]), ..if zeichen { (burg(box(width: 16mm, height: 8mm, { place(line(start: (7mm, 0mm), end: (7mm, 7mm), stroke: 1.6pt + rot)); place(line(start: (0mm, 7mm), end: (7mm, 7mm), stroke: 1.6pt + rot)); place(dx: 9mm, rect(width: 7mm, height: 7mm, stroke: 1.6pt + rot)); place(dx: 11.8mm, dy: 2.8mm, circle(radius: 0.7mm, fill: rot)) }), [Geheimzeichen]),) }, burg(grid(columns: 5, column-gutter: 0.6mm, ..(3, 1, 5, 2, 4).map(n => rect(width: 2.9mm, height: 9mm, inset: 0mm, stroke: 0.9pt + rot, align(center + horizon, zahl(n, size: 9.5pt))))), [Spaltentausch]))
#teil("I")[Wie viele Versuche schafft Emil in einer Nacht?]
8 Stunden sind #luecke(18mm, "480") Minuten. Geteilt durch 2 sind das #luecke(18mm, "240") Versuche.
#teil("II")[Fülle jede Zeile aus. Kreuze an, womit Emil zuerst ans Ziel kommt.]
#let kreuz(da) = box(width: 5.5mm, height: 5.5mm, stroke: 1pt + tinte, fill: feldgrund, if da and mit-loesung { place(line(start: (0.8mm, 0.8mm), end: (4.7mm, 4.7mm), stroke: 2pt + blau)); place(line(start: (4.7mm, 0.8mm), end: (0.8mm, 4.7mm), stroke: 2pt + blau)) })
#let z(..k) = if zaehler { k.pos() } else { () } // Spalte des Zählers
#let sp(t) = kopf(text(size: 11.5pt, t))
#set text(hyphenate: false)
#table(columns: (34mm, 1fr, 25mm, 25mm, ..(if zaehler { (16mm,) * 3 } else { (20mm,) * 2 })), rows: (11mm,) + (15.5mm,) * (if zeichen { 4 } else { 3 }), align: (x, y) => if x < 2 { left + horizon } else { center + horizon }, inset: (x: 1.4mm, y: 0.8mm), stroke: (x, y) => if y > 0 { 0.8pt + tinte }, fill: (x, y) => if y > 0 and x > 1 { feldgrund },
  sp[Verfahren], sp[Der Schlüssel ist …], sp[wie viele \ Schlüssel?], sp[wie lange \ höchstens?], sp[Kenner], sp[Schlüssel- \ bund], ..z(sp[Zähler]),
  [Caesar], [die Verschiebung], lsg("25"), lsg("50 min"), kreuz(false), kreuz(true), ..z(kreuz(false)),
  [Riemen, \ 25 Buchstaben], [der Umfang, \ von 2 bis 24], lsg("23"), lsg("46 min"), kreuz(false), kreuz(true), ..z(kreuz(false)),
  ..if zeichen { ([Geheimzeichen], [keiner, die Tabelle ist für alle gleich], lsg("0"), lsg("sofort"), kreuz(true), kreuz(false), ..z(kreuz(false))) },
  [Spaltentausch, \ 5 Spalten], [die Reihenfolge \ der Spalten], align(center + top, { v(0.4mm); zahl("5·4·3·2·1", size: 9.5pt); v(1.6mm); lsg("120") }), lsg("240 min"), kreuz(false), kreuz(true), ..z(kreuz(false)))
#v(-0.5mm)
#text(size: 12pt, fill: feder)[#text(fill: rot)[Kenner:] kennt nur das Verfahren. #text(fill: rot)[Schlüsselbund:] probiert alle Schlüssel.#if zaehler [ #text(fill: rot)[Zähler:] zählt Buchstaben.] \ Umfang 1 und 25 lassen den Text, wie er ist. Darum zählen sie nicht.]
#v(1.5mm)
Und wenn alle 26 Buchstaben beliebig vertauscht sind? Das sind 26 · 25 · 24 · … Schlüssel. \ Reicht eine Nacht? #luecke(30mm, "nein")
#teil("III")[Welches der #wieviele Verfahren hält am längsten? Reicht das?]
#linien(2, abstand: 9mm, inhalt: [#set par(leading: 6mm); Der Spaltentausch, 240 Minuten. Das ist nur eine halbe Nacht, also reicht es nicht. Mit einem Computer geht es sofort.])
#v(1fr)
#block(width: 100%, inset: (x: 4mm, y: 3.2mm), stroke: 1.2pt + rot, radius: 1mm, fill: if hell { none } else { rgb(255, 246, 220, 120) }, { text(font: "Cinzel", weight: 600, size: 11.5pt, fill: rot)[Zurück in die Burg]; linebreak(); [Stelle jede Zeile gleich an ihrer Burg ein.] })
