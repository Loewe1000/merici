// Gemeinsame Zeichenhilfen der Kondensator-Abbildungen (Datei mit _: wird nicht selbst übersetzt).
// Farben: + = akzent, − = strahl, Platten = material, Feldlinien = ink, Maße und Kräfte = mass.
#import "/packages/kern/typst/bild.typ": *

/// Ladungszeichen: Kreis mit Minus oder Plus (r: Radius in cm). Das Zeichen ist ein Linienzug statt Text (kleinere Dateien).
#let ladung(p, plus, r: 0.085) = {
  import cetz.draw: *
  let f = if plus { akzent } else { strahl }
  let (x, y) = p
  let a = r * 0.55
  circle(p, radius: r, fill: papier, stroke: 0.7pt + f)
  if plus {
    line((x - a, y), (x + a, y), (x, y), (x, y + a), (x, y - a), stroke: 0.7pt + f)
  } else {
    line((x - a, y), (x + a, y), stroke: 0.7pt + f)
  }
}

/// Sammelpfade: Viele gleichartige Formen (Kreise, Striche) werden als ein einziger Pfad gezeichnet statt als je ein Pfad.
/// Das hält die SVG-Dateien klein. Alle Pfade einer Gruppe teilen ein Fenster, das die Punkte (x, y in cm, Zeichenkoordinaten) umschließt.
#let fenster(punkte, rand: 0.3) = {
  let xs = punkte.map(p => p.at(0))
  let ys = punkte.map(p => p.at(1))
  let x0 = calc.min(..xs) - rand
  let yo = calc.max(..ys) + rand
  (x0: x0, yo: yo, b: calc.max(..xs) + rand - x0, h: yo - calc.min(..ys) + rand)
}

/// Pfadteile eines Kreises um p mit Radius r (Koordinaten im Fenster, y nach unten)
#let kreis-teile(fen, p, r) = {
  let k = 0.5523
  let cx = (p.at(0) - fen.x0) * 1cm
  let cy = (fen.yo - p.at(1)) * 1cm
  let rr = r * 1cm
  (
    curve.move((cx + rr, cy)),
    curve.cubic((cx + rr, cy + k * rr), (cx + k * rr, cy + rr), (cx, cy + rr)),
    curve.cubic((cx - k * rr, cy + rr), (cx - rr, cy + k * rr), (cx - rr, cy)),
    curve.cubic((cx - rr, cy - k * rr), (cx - k * rr, cy - rr), (cx, cy - rr)),
    curve.cubic((cx + k * rr, cy - rr), (cx + rr, cy - k * rr), (cx + rr, cy)),
    curve.close(),
  )
}

/// Pfadteile einer Strecke von p nach q
#let strecke-teile(fen, p, q) = (
  curve.move(((p.at(0) - fen.x0) * 1cm, (fen.yo - p.at(1)) * 1cm)),
  curve.line(((q.at(0) - fen.x0) * 1cm, (fen.yo - q.at(1)) * 1cm)),
)

/// Zeichnet die Pfadteile als einen Pfad im Fenster (stil: fill, stroke)
#let pfad(fen, teile, ..stil) = {
  import cetz.draw: *
  content((fen.x0, fen.yo), box(width: fen.b * 1cm, height: fen.h * 1cm, curve(..stil, ..teile.flatten())), anchor: "north-west", padding: 0pt)
}

/// Viele Ladungszeichen (Kreis mit Plus oder Minus) als zwei Pfade. punkte: Mittelpunkte; plus: Plus oder Minus.
#let ladungen(punkte, plus, r: 0.085) = {
  if punkte.len() > 0 {
    let f = if plus { akzent } else { strahl }
    let fen = fenster(punkte, rand: r + 0.05)
    let a = r * 0.55
    pfad(fen, punkte.map(p => kreis-teile(fen, p, r)), fill: papier, stroke: 0.7pt + f)
    pfad(fen, punkte.map(p => {
      let (x, y) = p
      let t = strecke-teile(fen, (x - a, y), (x + a, y))
      if plus { t + strecke-teile(fen, (x, y - a), (x, y + a)) } else { t }
    }), stroke: 0.7pt + f)
  }
}

/// Feldlinien mit Pfeilspitzen als zwei Pfade (Linien, Spitzen). linien: Array aus (p, q) oder (p, q, pos): von p nach q, die Spitze sitzt
/// bei pos (0 bis 1, Standard 1 = am Ende von q). Spitze: 0,14 cm lang, 0,09 cm breit, hinten leicht eingezogen.
#let linienpfeile(linien, strich: 0.7pt, laenge: 0.14, breite: 0.09, spitzen: true) = {
  let punkte = linien.map(l => (l.at(0), l.at(1))).fold((), (acc, t) => acc + t)
  let fen = fenster(punkte, rand: 0.2)
  let teile = linien.map(l => strecke-teile(fen, l.at(0), l.at(1)))
  let kopf = linien.map(l => {
    let (p, q) = (l.at(0), l.at(1))
    let t = if l.len() > 2 { l.at(2) } else { 1.0 }
    let dx = q.at(0) - p.at(0)
    let dy = q.at(1) - p.at(1)
    let len = calc.sqrt(dx * dx + dy * dy)
    let (ux, uy) = (dx / len, dy / len)
    let spitze = (p.at(0) + dx * t, p.at(1) + dy * t)
    let um(f, w) = (spitze.at(0) - ux * f - uy * w, spitze.at(1) - uy * f + ux * w)
    let ecke(pt) = ((pt.at(0) - fen.x0) * 1cm, (fen.yo - pt.at(1)) * 1cm)
    (curve.move(ecke(spitze)), curve.line(ecke(um(laenge, breite / 2))), curve.line(ecke(um(laenge * 0.75, 0.0))), curve.line(ecke(um(laenge, -breite / 2))), curve.close())
  })
  pfad(fen, teile, stroke: strich + ink)
  if spitzen { pfad(fen, kopf, fill: ink, stroke: none) }
}

/// Plattenpaar in der Seitenansicht: untere Fläche der oberen Platte bei +h/2, obere Fläche der unteren Platte bei −h/2 (Länge l ab x = 0)
#let platten(h, l: 8.0, t: 0.14) = {
  import cetz.draw: *
  rect((0, h / 2), (l, h / 2 + t), fill: material, stroke: none)
  rect((0, -h / 2 - t), (l, -h / 2), fill: material, stroke: none)
}

/// Spannungsquelle (Batteriezeichen) bei x, mittig auf y = 0: langer Strich oben (+), kurzer dicker unten (−)
#let batterie(x) = {
  import cetz.draw: *
  line((x - 0.42, 0.17), (x + 0.42, 0.17), stroke: 1pt + ink)
  line((x - 0.22, -0.17), (x + 0.22, -0.17), stroke: 2.4pt + ink)
}
