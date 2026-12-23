// Potenzial im Plattenkondensator: Feldlinien und gestrichelte Linien gleichen Potenzials (quer dazu) in gleichen Schritten; zwei Punkte auf derselben Linie.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-1.5, -2.35), (9.4, 2.35))

  let h = 3.2
  let l = 6.0
  platten(h, l: l)
  // Feldlinien von der Plus-Platte (oben) zur Minus-Platte (unten)
  linienpfeile(range(6).map(i => ((0.5 + i * 1.0, h / 2), (0.5 + i * 1.0, -h / 2), 0.66)))
  // Linien gleichen Potenzials: 0 V an der Minus-Platte, 200 V an der Plus-Platte
  for (i, wert) in ((0, 0), (1, 50), (2, 100), (3, 150), (4, 200)) {
    let y = -h / 2 + i * h / 4
    line((0, y), (l + 0.25, y), stroke: (paint: mass, thickness: 1.1pt, dash: "dashed"))
    content((l + 0.4, y), beschriftung(text(fill: mass)[#if i == 4 [$phi = #wert "V"$] else [#wert V]]), anchor: "west")
  }
  // zwei Punkte auf der Linie mit 100 V
  for (x, name) in ((1.0, $P$), (5.0, $R$)) {
    circle((x, 0), radius: 0.09, fill: akzent, stroke: none)
    content((x, 0.12), beschriftung(name), anchor: "south")
  }
  ladung((-0.5, h / 2 + 0.07), true, r: 0.16)
  ladung((-0.5, -h / 2 - 0.07), false, r: 0.16)
})
