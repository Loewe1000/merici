// Einschalten einer Spule (Erklär-Level „induktion-e-selbst“): Strom I(t) und Induktionsspannung U_ind(t) für eine Spule mit 2000 Windungen an 6 V.
// Werte aus einschalten.stufen.ts (sys.inputs): tau in ms, iend in mA (= 6 V / R), tautext und iendtext als Text mit Komma.
// Feste Achsen je Eisenkern-Wahl: Zeit 0 bis 80 ms (ohne Eisenkern 0 bis 10 ms, gestreckt, weil dort alles viel schneller geht), Strom 0 bis 600 mA, Spannung −6 V bis 0.
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let tz = float(sys.inputs.at("tau", default: "24"))
#let iend = float(sys.inputs.at("iend", default: "600"))
#let tautext = sys.inputs.at("tautext", default: "24")
#let iendtext = sys.inputs.at("iendtext", default: "600")
#let TEND = float(sys.inputs.at("tend", default: "80"))   // Ende der Zeitachse in ms (80, ohne Eisenkern 10)
#let TSTEP = float(sys.inputs.at("tstep", default: "20"))  // Abstand der Teilstriche in ms

// Zeitpunkte: fein in den ersten fünf Zeitkonstanten, dann gröber bis 80 ms
#let zeiten = {
  let fein = range(0, 41).map(i => i * tz / 8).filter(x => x <= TEND)
  let letzter = fein.last()
  fein + range(1, 41).map(i => i * TEND / 40).filter(x => x > letzter + 0.5) + (if letzter < TEND { (TEND,) } else { () })
}

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-1.3, -4.0), (9.6, 3.0))

  let W = 6.4
  let H1 = 1.9
  let y2 = -1.4          // Nulllinie der Spannung
  let H2 = 1.5
  let yb = y2 - H2       // untere Kante
  let px(t) = t / TEND * W
  let py1(i) = i / 600 * H1
  let py2(u) = y2 + u / 6 * H2
  let hilfe = (paint: muted, thickness: duenn, dash: "dotted")

  // senkrechte Hilfslinien bei 20, 40, 60, 80 ms und Zeitbeschriftung unten
  let nt = int(TEND / TSTEP)
  for k in range(1, nt + 1) {
    line((px(TSTEP * k), 0), (px(TSTEP * k), yb), stroke: (paint: linie, thickness: duenn, dash: "dotted"))
  }
  for k in range(nt + 1) {
    content((px(TSTEP * k), yb - 0.15), hinweis[#int(TSTEP * k)], anchor: "north")
  }
  if TEND < 80 {
    content((W + 0.35, yb - 0.62), hinweis[Zeitachse gestreckt], anchor: "north-west")
  }
  content((W + 0.35, yb - 0.15), hinweis[$t$ in ms], anchor: "north-west")

  // Strom
  line((0, -0.1), (0, H1 + 0.3), stroke: duenn + ink, mark: spitze)
  line((-0.1, 0), (W + 0.3, 0), stroke: duenn + ink, mark: spitze)
  content((0, H1 + 0.55), beschriftung(text(fill: strahl)[Strom $I$ in mA]), anchor: "west")
  content((-0.12, 0), hinweis[0], anchor: "east")
  content((-0.12, py1(600)), hinweis[600], anchor: "east")
  line((-0.06, py1(600)), (0.06, py1(600)), stroke: duenn + ink)
  line((0, py1(iend)), (W, py1(iend)), stroke: (paint: muted, thickness: duenn, dash: "dashed"))
  content((W + 0.12, py1(iend)), beschriftung[Endwert \ #iendtext mA], anchor: "west")
  // Anfangssteigung bis zum Endwert: sie trifft den Endwert nach der Zeit τ
  line((0, 0), (px(calc.min(tz, TEND)), py1(iend)), stroke: (paint: mass, thickness: 1pt, dash: "dashed"))
  line((px(tz), py1(iend)), (px(tz), yb), stroke: (paint: mass, thickness: duenn, dash: "dotted"))
  line(..zeiten.map(t => (px(t), py1(iend * (1 - calc.exp(-t / tz))))), stroke: kraeftig + strahl)
  circle((px(tz), py1(iend * (1 - calc.exp(-1)))), radius: 0.08, fill: strahl, stroke: none)

  // Induktionsspannung
  line((0, yb - 0.1), (0, y2 + 0.3), stroke: duenn + ink, mark: spitze)
  line((-0.1, y2), (W + 0.3, y2), stroke: duenn + ink, mark: spitze)
  content((0, y2 + 0.55), beschriftung(text(fill: akzent)[Induktionsspannung $U_"ind"$ in V]), anchor: "west")
  content((-0.12, y2), hinweis[0], anchor: "east")
  content((-0.12, py2(-6)), hinweis[−6], anchor: "east")
  line((-0.06, py2(-6)), (0.06, py2(-6)), stroke: duenn + ink)
  line(..zeiten.map(t => (px(t), py2(-6 * calc.exp(-t / tz)))), stroke: kraeftig + akzent)

  // Zeitkonstante
  content((px(tz) + 0.1, yb - 0.55), beschriftung(text(fill: mass)[$tau = #tautext "ms"$]), anchor: "north-west")
})
