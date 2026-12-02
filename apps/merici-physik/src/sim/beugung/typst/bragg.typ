// Bragg-Reflexion: Atomebenen, zwei Strahlen, Umweg 2 · d · sin(θ) und die zwei auslaufenden Wellen mit Summe (schematisch vergrößert).
// Werte kommen aus bragg.stufen.ts (sys.inputs): theta in Grad, dsl = Δs/λ, modus = "verstaerkt" | "aus" | "teil", dsltext = dsl als Text mit Komma.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let th = float(sys.inputs.at("theta", default: "22"))
#let dsl = float(sys.inputs.at("dsl", default: "1"))
#let dsltext = sys.inputs.at("dsltext", default: "1,00")
#let modus = sys.inputs.at("modus", default: "verstaerkt")
#let ss = calc.sin(th * 1deg)
#let cc = calc.cos(th * 1deg)

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-3.5, -4.95), (9.4, 3.75))

  let D = 1.7          // Abstand der Netzebenen
  let u = (cc, -ss)    // Richtung der einfallenden Strahlen
  let v = (cc, ss)     // Richtung der reflektierten Strahlen
  let P1 = (0, 0)
  let P2 = (0, -D)
  let punkt(p, r, s) = (p.at(0) + s * r.at(0), p.at(1) + s * r.at(1))
  let Lein = 2.0
  let Laus = 3.0
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")

  // Netzebenen: dünne gestrichelte Linien und Atome
  for k in range(3) {
    line((-3.3, -k * D), (3.0, -k * D), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
  }
  for k in range(3) {
    for i in range(-2, 3) {
      circle((i, -k * D), radius: 0.12, fill: material, stroke: none)
    }
  }
  // Namen der Ebenen am linken Ende, unter der Linie (rechts vom Maßpfeil d, links von den Strahlen)
  content((-2.85, -0.3), hinweis[Ebene 1], anchor: "north-west")
  content((-2.85, -D - 0.3), hinweis[Ebene 2], anchor: "north-west")

  // einfallende Strahlen: zwei Segmente, die Spitze sitzt in der Mitte; reflektierte Strahlen: eine Linie mit Spitze am Ende
  for P in (P1, P2) {
    let start = punkt(P, u, -Lein)
    let mitte = punkt(P, u, -1.5)
    line(start, mitte, stroke: strahl-breite + strahl, mark: spitze)
    line(mitte, P, stroke: strahl-breite + strahl)
    line(P, punkt(P, v, Laus), stroke: strahl-breite + gebeugt, mark: spitze)
  }

  // Lote vom oberen Treffpunkt auf den unteren Strahl, Umwegstücke d · sin(θ) hervorgehoben
  let F1 = punkt(P2, u, -D * ss)
  let F2 = punkt(P2, v, D * ss)
  line(P1, F1, stroke: hilfe)
  line(P1, F2, stroke: hilfe)
  line(F1, P2, stroke: strahl-breite + mass)
  line(P2, F2, stroke: strahl-breite + mass)
  // rechte Winkel an den Fußpunkten (erst ab genügend langem Lot)
  if th >= 18 {
    let a = 0.17
    let e1 = ((P1.at(0) - F1.at(0)) / (D * cc), (P1.at(1) - F1.at(1)) / (D * cc))
    line(punkt(F1, e1, a), punkt(punkt(F1, e1, a), u, a), punkt(F1, u, a), stroke: duenn + ink)
    let f1 = ((P1.at(0) - F2.at(0)) / (D * cc), (P1.at(1) - F2.at(1)) / (D * cc))
    let rv = (-v.at(0), -v.at(1))
    line(punkt(F2, f1, a), punkt(punkt(F2, f1, a), rv, a), punkt(F2, rv, a), stroke: duenn + ink)
  }

  // Beschriftung der Umwegstücke unter der zweiten Netzebene, dünne Zeiger in mass an die Mitte der Stücke
  let m1 = ((F1.at(0) + P2.at(0)) / 2, (F1.at(1) + P2.at(1)) / 2)
  let m2 = ((F2.at(0) + P2.at(0)) / 2, (F2.at(1) + P2.at(1)) / 2)
  let ly = -D - 0.95
  let sb = (paint: mass, thickness: duenn)
  line((-0.5, ly + 0.2), m1, stroke: sb)
  line((0.5, ly + 0.2), m2, stroke: sb)
  content((-0.55, ly), beschriftung(text(fill: mass, $d dot sin(theta)$)), anchor: "east")
  content((0.55, ly), beschriftung(text(fill: mass, $d dot sin(theta)$)), anchor: "west")

  // Winkel θ zwischen einfallendem Strahl und Netzebene
  arc((0, 0), start: 180deg - th * 1deg, stop: 180deg, radius: 1.1, anchor: "origin", stroke: duenn + ink)
  if th >= 20 {
    let wl = 180deg - th * 0.5deg
    content((1.35 * calc.cos(wl), 1.35 * calc.sin(wl)), beschriftung($theta$))
  } else {
    // kleiner Winkel: Beschriftung unter der Netzebene, kurze Führungslinie an die Mitte des Bogens
    let wl = 180deg - th * 0.5deg
    let M = (1.1 * calc.cos(wl), 1.1 * calc.sin(wl))
    let L = (M.at(0) - 0.4, M.at(1) - 0.75)
    line((L.at(0) + 0.04, L.at(1) + 0.15), M, stroke: duenn + ink)
    content(L, beschriftung($theta$))
  }

  // Abstand d der Netzebenen (zwischen Ebene 1 und 2, links von allen Strahlen)
  masspfeil((-3.05, 0), (-3.05, -D), beschriftung($d$))

  // Gangunterschied und Hinweis unter dem Kristall
  content((-3.3, -4.15), beschriftung(text(fill: mass, $Delta s = 2 dot d dot sin(theta)$)), anchor: "west")
  content((-3.3, -4.65), hinweis[Winkel und Wellenlänge stark vergrößert], anchor: "west")

  // ---- Wellen rechts: beide laufen nach rechts, Welle 2 kommt später an ----
  let X0 = 5.2
  let W = 3.8
  let lw = 0.75                 // Wellenlänge im Bild
  let A = 0.38
  let xp = X0 + 0.35            // erster Berg der oberen Welle
  let s = dsl * lw              // Welle 2 ist um Δs nach links verschoben
  let y1 = 2.3
  let y2 = 0.0
  let y3 = -2.5
  let N = 200
  let welle(yc, f) = range(N + 1).map(i => { let x = X0 + i * W / N; (x, yc + f(x)) })
  let w1(x) = A * calc.cos(2 * calc.pi * (x - xp) / lw)
  let w2(x) = w1(x + s)

  for yc in (y1, y2, y3) {
    line((X0, yc), (X0 + W, yc), stroke: (paint: muted, thickness: duenn))
  }
  // größtmögliche Summe (Berge auf Bergen) als Hilfslinien
  line((X0, y3 + 2 * A), (X0 + W, y3 + 2 * A), stroke: hilfe)
  line((X0, y3 - 2 * A), (X0 + W, y3 - 2 * A), stroke: hilfe)

  line(..welle(y1, w1), stroke: kraeftig + gebeugt)
  line(..welle(y2, w2), stroke: kraeftig + gebeugt)
  let sumfarbe = if modus == "verstaerkt" { gebeugt } else if modus == "aus" { muted } else { ink }
  line(..welle(y3, x => w1(x) + w2(x)), stroke: kraeftig + sumfarbe)

  // Titel am linken Rand der Wellen
  content((3.4, y1), beschriftung[Welle von \ Ebene 1], anchor: "west")
  content((3.4, y2), beschriftung[Welle von \ Ebene 2], anchor: "west")
  content((3.4, y3), beschriftung[zusammen], anchor: "west")
  if modus == "verstaerkt" {
    content((X0 + W, y3 + 2 * A + 0.28), beschriftung(text(fill: gebeugt)[*verstärkt*]), anchor: "east")
  } else if modus == "aus" {
    content((X0 + W, y3 + 2 * A + 0.28), beschriftung(text(fill: muted)[fast ausgelöscht]), anchor: "east")
  }

  // Laufrichtung
  line((X0 + W - 1.0, 3.5), (X0 + W, 3.5), stroke: duenn + muted, mark: spitze)
  content((X0 + W - 1.1, 3.5), hinweis[Laufrichtung], anchor: "east")

  // Wellenlänge λ an der oberen Welle (zwei Berge rechts)
  let xl = xp + 3 * lw
  line((xl, y1 + A), (xl, 3.0), stroke: hilfe)
  line((xl + lw, y1 + A), (xl + lw, 3.0), stroke: hilfe)
  line((xl, 2.95), (xl + lw, 2.95), stroke: duenn + mass, mark: beidseitig)
  content((xl + lw + 0.1, 2.95), beschriftung(text(fill: mass, $lambda$)), anchor: "west")

  // Verschiebung Δs: einander entsprechende Berge (Welle 2 hinkt um Δs nach, ihr Berg liegt weiter links)
  let xr = xp + 2 * lw        // Berg der oberen Welle
  let xb = xr - s             // entsprechender Berg der unteren Welle
  let ya = 1.3
  line((xr, y1 + A), (xr, ya - 0.15), stroke: hilfe)
  line((xb, y2 + A), (xb, ya + 0.15), stroke: hilfe)
  if dsl >= 0.75 {
    line((xr, ya), (xb, ya), stroke: duenn + mass, mark: beidseitig)
  } else {
    line((xr + 0.4, ya), (xr, ya), stroke: duenn + mass, mark: (end: "stealth", fill: auto, scale: 0.7))
    line((xb - 0.4, ya), (xb, ya), stroke: duenn + mass, mark: (end: "stealth", fill: auto, scale: 0.7))
  }
  content((xr + 0.12, ya - 0.45), beschriftung(text(fill: mass)[$Delta s = #dsltext thin lambda$]), anchor: "west")
})
