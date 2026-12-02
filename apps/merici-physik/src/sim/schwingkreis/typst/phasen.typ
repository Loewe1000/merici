// Schwingkreis in acht Phasen einer Periode: Kondensator (elektrisches Feld), Spule (Magnetfeld), Strom und Energiebalken (Erklär-Level „schwingkreis-e-energie“)
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let k = int(sys.inputs.at("k", default: "0"))      // Zeit in Achteln der Periode
#let num = int(sys.inputs.at("num", default: "0"))  // Bruch t/T, gekürzt
#let den = int(sys.inputs.at("den", default: "1"))
#let phi = 2 * calc.pi * k / 8
#let c = calc.cos(phi)    // U/U0
#let s = calc.sin(phi)    // |I|/I0, Richtung: positiv = Uhrzeigersinn (Kondensator oben entlädt sich)
#let eps = 0.05
#let e-el = c * c
#let e-mag = s * s

#let xc = 1.2     // Kondensator
#let xs = 5.6     // Spule
#let y-oben = 5.2
#let y-unten = 1.6
#let y-pl-o = 3.9
#let y-pl-u = 2.9

// Anzahl der Zeichen je Stärke
#let anz(v, n) = int(calc.min(n, calc.round(n * calc.abs(v))))
#let verteile(x0, x1, n) = range(n).map(i => x0 + (x1 - x0) * (i + 0.5) / n)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.35, -0.2), (11.4, 6.75))

  // Zeitangabe
  content((-0.3, 6.45), beschriftung[
    #if k == 0 [$t = 0$] else if num == den [$t = T$] else [$t = frac(#str(num), #str(den)) thin T$]
  ], anchor: "west")

  // Leitungen
  line((xc, y-oben), (xs, y-oben), stroke: normal + ink)
  line((xc, y-unten), (xs, y-unten), stroke: normal + ink)
  line((xc, y-oben), (xc, y-pl-o), stroke: normal + ink)
  line((xc, y-pl-u), (xc, y-unten), stroke: normal + ink)

  // Kondensatorplatten
  line((xc - 0.75, y-pl-o), (xc + 0.75, y-pl-o), stroke: kraeftig + ink)
  line((xc - 0.75, y-pl-u), (xc + 0.75, y-pl-u), stroke: kraeftig + ink)

  // Ladungszeichen und Feldpfeile (Anzahl nach Betrag der Spannung)
  let n = anz(c, 4)
  if n > 0 {
    let oben = if c > 0 { $+$ } else { $-$ }
    let unten = if c > 0 { $-$ } else { $+$ }
    for x in verteile(xc - 0.62, xc + 0.62, n) {
      content((x, y-pl-o + 0.2), text(size: 10pt, fill: ink, oben))
      content((x, y-pl-u - 0.2), text(size: 10pt, fill: ink, unten))
      let (ya, yb) = if c > 0 { (y-pl-o - 0.1, y-pl-u + 0.1) } else { (y-pl-u + 0.1, y-pl-o - 0.1) }
      line((x, ya), (x, yb), stroke: normal + strahl, mark: spitze)
    }
  }

  // Spule: Windungen als Trochoide
  let y0 = 2.3
  let y1 = 4.5
  let turns = 5
  let a = (y1 - y0) / (2 * calc.pi * turns)
  let b = 0.17
  let pts = range(turns * 48 + 1).map(i => {
    let u = calc.pi / 2 + 2 * calc.pi * turns * i / (turns * 48)
    (xs + 0.42 * calc.cos(u), y0 + a * (u - calc.pi / 2) - b * calc.sin(u) + b)
  })
  line((xs, y-oben), (xs, y1 + 0.0), stroke: normal + ink)
  line(..pts.map(p => (p.at(0), p.at(1) + 0.0)), stroke: normal + ink)
  line((xs, y0 + 0.0), (xs, y-unten), stroke: normal + ink)

  // Strom: Pfeil auf der oberen Leitung, Länge nach Betrag
  let m = anz(s, 3)
  if s > eps {
    let l = 0.5 + 0.55 * calc.abs(s) * 2
    line((3.4 - l / 2, y-oben), (3.4 + l / 2, y-oben), stroke: (paint: akzent, thickness: 2.2pt), mark: (end: "stealth", fill: akzent, scale: 0.8))
    content((3.4, y-oben + 0.42), t($I$, fill: akzent))
  } else if s < -eps {
    let l = 0.5 + 0.55 * calc.abs(s) * 2
    line((3.4 + l / 2, y-oben), (3.4 - l / 2, y-oben), stroke: (paint: akzent, thickness: 2.2pt), mark: (end: "stealth", fill: akzent, scale: 0.8))
    content((3.4, y-oben + 0.42), t($I$, fill: akzent))
  } else {
    content((3.4, y-oben + 0.4), hinweis[kein Strom])
  }

  // Magnetfeld: Pfeile im Inneren der Spule (Linkswendel: Strom von oben nach unten gibt B nach oben), Richtung nach Stromrichtung
  if m > 0 {
    for x in (xs,) {
      let (ya, yb) = if s > 0 { (2.7, 4.1) } else { (4.1, 2.7) }
      line((x, ya), (x, yb), stroke: (paint: akzent, thickness: 1.6pt), mark: spitze)
    }
    content((xs + 0.85, 3.4), t($B$, fill: akzent))
  }

  // Beschriftung der Bauteile
  content((xc, 1.08), beschriftung[Kondensator], anchor: "center")
  content((xc, 0.66), hinweis[elektrisches Feld], anchor: "center")
  content((xs + 0.2, 1.08), beschriftung[Spule], anchor: "center")
  content((xs + 0.2, 0.66), hinweis[Magnetfeld], anchor: "center")

  // Energiebalken
  let yb = 1.6
  let h = 3.6
  let bx = (8.45, 9.45, 10.45)
  let w = 0.62
  line((bx.at(0) - 0.4, yb), (bx.at(2) + w + 0.1, yb), stroke: normal + ink)
  content((bx.at(0) - 0.4, yb + h + 0.55), hinweis[Energie], anchor: "west")
  // E_el
  if e-el > 0.001 { rect((bx.at(0), yb), (bx.at(0) + w, yb + h * e-el), fill: strahl, stroke: none) }
  // E_mag
  if e-mag > 0.001 { rect((bx.at(1), yb), (bx.at(1) + w, yb + h * e-mag), fill: akzent, stroke: none) }
  // Summe (gestapelt)
  if e-el > 0.001 { rect((bx.at(2), yb), (bx.at(2) + w, yb + h * e-el), fill: strahl, stroke: none) }
  if e-mag > 0.001 { rect((bx.at(2), yb + h * e-el), (bx.at(2) + w, yb + h), fill: akzent, stroke: none) }
  rect((bx.at(2), yb), (bx.at(2) + w, yb + h), stroke: duenn + muted, fill: none)
  line((bx.at(0) - 0.1, yb + h), (bx.at(1) + w + 0.1, yb + h), stroke: (paint: muted, thickness: duenn, dash: "dotted"))
  content((bx.at(0) + w / 2, yb - 0.4), t($E_"el"$), anchor: "center")
  content((bx.at(1) + w / 2, yb - 0.4), t($E_"mag"$), anchor: "center")
  content((bx.at(2) + w / 2, yb - 0.4), t($E_"ges"$), anchor: "center")
})
