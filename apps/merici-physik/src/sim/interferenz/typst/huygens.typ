// Elementarwellen am Doppelspalt (Huygens): von jedem Spalt laufen Kreiswellen aus (Bögen = Wellenberge im Abstand λ). Dort, wo sich Berge
// treffen, entstehen die Maxima; ihre Richtungen sind gestrichelt. Schematisch ist der Spaltabstand g = 3 · λ, die Maxima liegen bei sin(α) = k/3.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-2.5, -4.5), (6.6, 4.0))

  let lam = 0.55
  let g = 3 * lam
  let S1 = (0, g / 2)
  let S2 = (0, -g / 2)
  let wmax = 52deg

  // Wellenberge der beiden Elementarwellen
  for m in range(1, 7) {
    arc(S1, start: -wmax, stop: wmax, radius: m * lam, anchor: "origin", stroke: (paint: strahl, thickness: 0.8pt))
    arc(S2, start: -wmax, stop: wmax, radius: m * lam, anchor: "origin", stroke: (paint: gebeugt, thickness: 0.8pt))
  }

  // Richtungen der Maxima
  let L = 4.35
  for k in (0, 1, 2) {
    let a = calc.asin(k / 3)
    for sg in (1, -1) {
      if k == 0 and sg == -1 { continue }
      let aa = sg * a
      line((0, 0), (L * calc.cos(aa), L * calc.sin(aa)), stroke: (paint: akzent, thickness: 1.2pt, dash: "dashed"))
    }
    // Beschriftung am Ende der oberen Linie
    let t = beschriftung(text(fill: akzent)[$k = #k$])
    content(((L + 0.15) * calc.cos(a), (L + 0.15) * calc.sin(a)), t, anchor: "west")
    if k > 0 {
      content(((L + 0.15) * calc.cos(a), -(L + 0.15) * calc.sin(a)), beschriftung(text(fill: akzent)[$k = −#k$]), anchor: "west")
    }
  }
  // Blende mit zwei Spalten
  let w = (paint: ink, thickness: 2.4pt, cap: "butt")
  line((0, 3.2), (0, g / 2 + 0.12), stroke: w)
  line((0, g / 2 - 0.12), (0, -g / 2 + 0.12), stroke: w)
  line((0, -g / 2 - 0.12), (0, -3.2), stroke: w)
  circle(S1, radius: 0.07, fill: strahl, stroke: none)
  circle(S2, radius: 0.07, fill: gebeugt, stroke: none)
  content((-0.3, g / 2 + 0.05), hinweis[Spalt 1], anchor: "south-east")
  content((-0.3, -g / 2 - 0.05), hinweis[Spalt 2], anchor: "north-east")
  masspfeil((-1.0, g / 2), (-1.0, -g / 2), beschriftung(text(fill: mass, $g$)), farbe: mass, seite: "west")
  content((-2.45, -4.25), hinweis[Bögen: Wellenberge der Elementarwellen im Abstand $lambda$; hier $g = 3 thin lambda$], anchor: "west")
})
