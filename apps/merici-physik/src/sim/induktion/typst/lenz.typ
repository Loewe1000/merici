// Lenzsche Regel an einer Leiterschleife in Aufsicht (Erklär-Level „induktion-e-lenz“): äußeres Feld (blau), seine Änderung (kleines Fluss-Diagramm),
// Induktionsstrom (orange) und das Gegenfeld in der Mitte. Werte aus lenz.stufen.ts (sys.inputs): feld = "ein" (B zeigt in die Zeichenebene hinein)
// oder "aus" (heraus), k = Änderung des Feldbetrags von −3 (schnell schwächer) bis 3 (schnell stärker), 0 = konstant.
#import "/packages/kern/typst/bild.typ": *
#import "_hilfen.typ": feldsymbol, fsym
#show: bild

#let hinein = sys.inputs.at("feld", default: "ein") == "ein"
#let k = int(sys.inputs.at("k", default: "1"))
#let ak = calc.abs(k)
// Gegenfeld: bei stärker werdendem Feld entgegengesetzt, bei schwächer werdendem gleichgerichtet
#let ind-hinein = if k > 0 { not hinein } else { hinein }
// Strom: Gegenfeld heraus = gegen den Uhrzeigersinn, hinein = im Uhrzeigersinn
#let gegen-uhr = not ind-hinein

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-6.0, -3.45), (5.7, 3.0))

  // ---- links: Fluss gegen die Zeit (nur die Richtung der Änderung) ----
  let x0 = -5.5
  let W = 3.2
  let y0 = -0.9
  line((x0, y0 - 0.9), (x0, y0 + 1.9), stroke: duenn + ink, mark: spitze)
  line((x0 - 0.1, y0 - 0.9), (x0 + W + 0.3, y0 - 0.9), stroke: duenn + ink, mark: spitze)
  content((x0 + W + 0.3, y0 - 0.62), beschriftung($t$), anchor: "east")
  content((x0 + 0.12, y0 + 1.95), beschriftung($|italic(Phi)|$), anchor: "west")
  let ym = y0 + 0.5
  let dy = 0.38 * k
  line((x0 + 0.5, ym - dy), (x0 + W - 0.2, ym + dy), stroke: kraeftig + mass, mark: if k == 0 { none } else { spitze })
  let txt = if k > 0 { "Fluss wächst" } else if k < 0 { "Fluss sinkt" } else { "Fluss bleibt gleich" }
  content((x0 + 0.1, y0 - 1.25), beschriftung(text(fill: mass, txt)), anchor: "north-west")

  // ---- Mitte: Feld, Schleife, Gegenfeld ----
  let cx = 1.2
  let h = 1.65
  rect((cx - 2.4, -2.4), (cx + 2.4, 2.4), fill: flaeche, stroke: normal + linie)
  for i in range(6) {
    for j in range(6) {
      let p = (cx - 2.0 + 0.8 * i, -2.0 + 0.8 * j)
      if k == 0 or calc.abs(p.at(0) - cx) > 0.95 or calc.abs(p.at(1)) > 0.95 {
        fsym(p, hinein, strahl)
      }
    }
  }
  let ecken = ((cx - h, -h), (cx + h, -h), (cx + h, h), (cx - h, h))
  let folge = if gegen-uhr { (0, 1, 2, 3) } else { (0, 3, 2, 1) }
  let farbe = if k == 0 { material } else { akzent }
  let dicke = if k == 0 { 2.4pt } else { (1.4 + 0.5 * ak) * 1pt }
  for i in range(4) {
    let a = ecken.at(folge.at(i))
    let b = ecken.at(folge.at(calc.rem(i + 1, 4)))
    let m = ((a.at(0) + b.at(0)) / 2, (a.at(1) + b.at(1)) / 2)
    if k == 0 {
      line(a, b, stroke: dicke + farbe)
    } else {
      line(a, m, stroke: dicke + farbe, mark: (end: "stealth", fill: auto, scale: 0.9))
      line(m, b, stroke: dicke + farbe)
    }
  }

  // Gegenfeld in der Mitte
  if k != 0 {
    circle((cx, 0), radius: 0.42, fill: papier, stroke: normal + akzent)
    feldsymbol((cx, 0), ind-hinein, akzent, r: 0.26, dicke: 1pt)
    content((cx + 0.55, -0.02), beschriftung(text(fill: akzent)[$B_"ind"$]), anchor: "west")
  }

  // Aussage unter dem Bild
  let aussage = if k == 0 { "kein Induktionsstrom" } else if gegen-uhr { "Induktionsstrom: gegen den Uhrzeigersinn" } else { "Induktionsstrom: im Uhrzeigersinn" }
  content((cx + 0.15, -2.75), beschriftung(text(fill: if k == 0 { muted } else { akzent }, aussage)), anchor: "north")
  content((cx - 2.4, 2.5), beschriftung(text(fill: strahl)[Magnetfeld $B$ #if hinein [hinein] else [heraus]]), anchor: "south-west")
})
