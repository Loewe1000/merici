// Spannung am Kondensator bei gewählter Spule und Kapazität, dazu die Vergleichskurve (Erklär-Level „schwingkreis-e-thomson“)
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let T-ms = float(sys.inputs.at("T", default: "0.77"))     // Periodendauer in ms
#let T0-ms = float(sys.inputs.at("T0", default: "0.77"))   // Vergleichskurve
#let T-text = sys.inputs.at("Ttext", default: "0,77")
#let L-text = sys.inputs.at("Ltext", default: "7,5")
#let C-text = sys.inputs.at("Ctext", default: "2")
#let s = 2.0       // cm je ms
#let amp = 1.1
#let bis = 5.0     // Zeitachse bis 5 ms
#let y0 = 1.9      // Mittellinie

#let kurve(Tm, farbe, breite, dash: none) = {
  import cetz.draw: *
  let n = calc.max(60, int(calc.ceil(bis / Tm * 20)))
  line(..range(n + 1).map(j => { let x = bis * j / n; (x * s, y0 + amp * calc.cos(2 * calc.pi * x / Tm)) }), stroke: (paint: farbe, thickness: breite, dash: dash))
}

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.9, -1.2), (bis * s + 0.9, 3.65))

  // Achsen: Nulllinie dünn, Zeitachse unter den Kurven
  let ya = y0 - amp - 0.35
  line((0, y0), (bis * s, y0), stroke: duenn + muted)
  line((0, y0 - amp - 0.15), (0, y0 + amp + 0.15), stroke: duenn + muted)
  content((-0.12, y0 + amp), t($U_C$, fill: strahl), anchor: "east")
  line((0, ya), (bis * s + 0.35, ya), stroke: duenn + muted, mark: (end: "stealth", fill: muted, scale: 0.6))
  content((bis * s + 0.45, ya), t($t$), anchor: "west")
  for ms in range(0, 6) {
    line((ms * s, ya - 0.08), (ms * s, ya + 0.08), stroke: duenn + muted)
    content((ms * s, ya - 0.18), t(str(ms), fill: muted), anchor: "north")
  }
  content((bis * s + 0.45, ya - 0.4), t("ms", fill: muted), anchor: "west")

  // Vergleich und gewählte Kurve
  kurve(T0-ms, muted, 1pt, dash: "dashed")
  kurve(T-ms, strahl, strahl-breite)

  // Periodendauer der gewählten Kurve: erstes Maximum bei t = 0 bis zum nächsten
  let x2 = T-ms * s
  let yb = y0 + amp + 0.55
  line((0, y0 + amp + 0.08), (0, yb + 0.12), stroke: (paint: mass, thickness: duenn, dash: "dotted"))
  line((x2, y0 + amp + 0.08), (x2, yb + 0.12), stroke: (paint: mass, thickness: duenn, dash: "dotted"))
  line((0, yb), (x2, yb), stroke: duenn + mass, mark: beidseitig)
  content((x2 + 0.18, yb), t($T = #T-text thin "ms"$, fill: mass), anchor: "west")

  // Legende
  let yl = -1.0
  line((0.0, yl), (0.6, yl), stroke: (paint: muted, thickness: 1pt, dash: "dashed"))
  content((0.75, yl), hinweis[Vergleich: $L = "7,5" thin "mH"$, $C = 2 thin "µF"$], anchor: "west")
  line((5.4, yl), (6.0, yl), stroke: strahl-breite + strahl)
  content((6.15, yl), hinweis[gewählt: $L = #L-text thin "mH"$, $C = #C-text thin "µF"$], anchor: "west")
})
