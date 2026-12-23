#import "fund.typ": *
#let bild = ("................", ".......##.......", "##..###..###..##", "################", "##..########..##", "################", "######....######", "######....######")
#let zeigen = (1, 3, 4, 6, 8)          // Bild steht da, Zahlen fehlen. Bei den übrigen Zeilen ist es umgekehrt.
#let laeufe(z) = { let r = (); let v = "."; let n = 0; for c in z.clusters() { if c == v { n += 1 } else { r.push(n); v = c; n = 1 } }; r.push(n); r }
#let bits = bild.map(z => laeufe(z).len() * 5); #let kurz = bits.map(b => calc.min(b, 16)); #let summe = kurz.sum() + 8
#assert(summe == 112)
#show: fundstueck.with(titel: "Emils Nachtbild", nr: 1, ort: "für das Schreibpult am Binärplatz", zeichen: tribar(1.75mm, if hell { (white, white, white) } else { (rgb("#f0b9a8"), rgb("#d98a78"), rgb("#b85a48")) }))
#v(3.5mm)
#hand(size: 16pt)[Bert, heute Nacht schicke ich dir ein Bild. Ein volles Feld ist eine 1, ein leeres eine 0. Das sind 16 Bit je Zeile. Oft geht es kürzer: Ich zähle abwechselnd *leer, voll, leer, voll …* und schicke nur die Zahlen. Jede Zeile beginnt mit leer. Ist das erste Feld voll, schreibe ich zuerst eine 0. Für jede Zeile nehme ich den kürzeren Weg. Leider hat es geregnet. #h(2mm) Emil]
#teil("I")[Alle Zahlen sollen gleich viele Bit haben. Die größte ist #zahl(16, size: 13pt, fill: rot).]
#h(6mm) Emil braucht für jede Zahl #luecke(14mm, "5") Bit.
#teil("II")[Ergänze, was der Regen verwischt hat: Zahlen, Bild und Bit.]
#let c = 4.75mm; #let zh = 12.4mm
#let voll = if hell { tiling(size: (1.1mm, 1.1mm), { place(line(start: (0%, 100%), end: (100%, 0%), stroke: 0.9pt + tinte)) }) } else { tinte }
#let bz(i) = box(width: 16 * c, height: zh - 2.2mm, { for (j, x) in bild.at(i).clusters().enumerate() { let da = (i + 1) in zeigen; place(dx: j * c, rect(width: c, height: zh - 2.2mm, fill: if x == "#" and da { voll } else if x == "#" and mit-loesung { blau.lighten(35%) } else { feldgrund }, stroke: 0.5pt + (if x == "#" and da { rgb("#8a6a3c") } else { linie.darken(15%) }))) }; place(rect(width: 16 * c, height: zh - 2.2mm, stroke: 0.9pt + tinte)); place(dx: 8 * c, line(angle: 90deg, length: zh - 2.2mm, stroke: 1pt + rot)) })
#let zz(i) = { let l = laeufe(bild.at(i)).map(str); if (i + 1) in zeigen and i != 0 { lsg(l.join(h(1.6mm))) } else { zahl(l.join(" "), size: 14pt) } }
#table(columns: (7mm, 16 * c + 3mm, 1fr, 14mm, 15mm, 16mm), rows: (12mm, ..range(8).map(_ => zh)), align: center + horizon, inset: 0.8mm, stroke: (x, y) => if y > 0 and x > 1 { 0.8pt + tinte }, fill: (x, y) => if y > 0 and x > 1 { feldgrund },
  [], kopf[Bild], kopf[Zahlen], kopf(text(size: 10.5pt)[wie viele \ Zahlen]), kopf(text(size: 10.5pt)[Bit als \ Zahlen]), kopf(text(size: 10.5pt)[kürzerer \ Weg: Bit]),
  ..range(8).map(i => (zahl(i + 1, fill: rot, size: 13pt), bz(i), zz(i), if i == 0 { zahl(1, size: 14pt) } else { lsg(str(laeufe(bild.at(i)).len())) }, lsg(str(bits.at(i))), lsg(str(kurz.at(i))))).flatten())
#v(-1.5mm)
#align(right, grid(columns: 2, column-gutter: 3mm, row-gutter: 1.6mm, align: right + horizon, [Merkbits, eins je Zeile: Zahlen oder Bild?], box(width: 16mm, align(center, zahl("+ 8", size: 14pt))), text(fill: rot)[Emils Nachricht zusammen], feld(w: 16mm, h: 9.5mm, wert: str(summe))))
#teil("III")[Welche Zeilen schickt Emil als Bild? Woran erkennt man das schon vor dem Rechnen?]
#linien(2, abstand: 10mm, inhalt: [Zeilen 3, 5, 7 und 8. Dort wechseln leer und voll oft. Ab vier Zahlen (20 Bit) ist das Bild kürzer.])
#v(1fr)
#zurueck([Wie viele Bit hat Emils Nachricht zusammen? \ Stelle drei Ziffern ein und klick auf Prüfen.], grid(columns: 3, column-gutter: 2.5mm, ..str(summe).clusters().map(z => feld(w: 14mm, h: 15mm, wert: z, stark: true))))
