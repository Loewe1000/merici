// Spannung am Kondensator mit Widerstand: gedämpfte Schwingung mit Einhüllender, Grenzfall und Kriechfall (Erklär-Level „schwingkreis-e-daempfung“)
#import "/packages/kern/typst/bild.typ": *
#show: bild

#let t(x, ..a) = beschriftung(text(..a, x))

#let art = sys.inputs.at("art", default: "schwach")          // ungedaempft, schwach, grenzfall, kriech
#let abkl = float(sys.inputs.at("delta", default: "0"))     // Abklingkonstante in 1/s
#let w = float(sys.inputs.at("w", default: "8165"))          // ω_d (schwach) oder b = √(δ² − ω₀²) (kriech) in 1/s
#let R-text = sys.inputs.at("Rtext", default: "0")
#let s = 2.5       // cm je ms
#let amp = 1.2
#let bis = 4.0     // Zeitachse bis 4 ms
#let y0 = 2.0      // Mittellinie

// Spannung am Kondensator, normiert auf U_0, t in s
#let uc(tt) = {
  let e = calc.exp(-abkl * tt)
  if art == "ungedaempft" { calc.cos(w * tt) }
  else if art == "schwach" { e * (calc.cos(w * tt) + abkl / w * calc.sin(w * tt)) }
  else if art == "grenzfall" { e * (1 + abkl * tt) }
  else { e * (calc.cosh(w * tt) + abkl / w * calc.sinh(w * tt)) }
}

#cetz.canvas(length: 1cm, {
  import cetz.draw: *
  rahmen((-0.9, -1.35), (bis * s + 0.9, 3.95))

  // Achsen
  let ya = y0 - amp - 0.4
  line((0, y0), (bis * s, y0), stroke: duenn + muted)
  line((0, y0 - amp - 0.15), (0, y0 + amp + 0.15), stroke: duenn + muted)
  content((-0.12, y0 + amp), t($U_C$, fill: strahl), anchor: "east")
  line((0, ya), (bis * s + 0.35, ya), stroke: duenn + muted, mark: (end: "stealth", fill: muted, scale: 0.6))
  content((bis * s + 0.45, ya), t($t$), anchor: "west")
  for ms in range(0, 5) {
    line((ms * s, ya - 0.08), (ms * s, ya + 0.08), stroke: duenn + muted)
    content((ms * s, ya - 0.18), t(str(ms), fill: muted), anchor: "north")
  }
  content((bis * s + 0.45, ya - 0.4), t("ms", fill: muted), anchor: "west")

  // Einhüllende (nur bei Schwingung mit Widerstand): ∝ e^(−δ·t)
  if art == "schwach" {
    let n = 160
    let a0 = calc.sqrt(1 + calc.pow(abkl / w, 2))   // genaue Einhüllende der Kurve: U_0 · √(1 + (δ/ω_d)²) · e^(−δ·t)
    for vz in (1, -1) {
      line(..range(n + 1).map(j => bis * j / n).filter(x => a0 * calc.exp(-abkl * x / 1000) <= 1.0).map(x => (x * s, y0 + vz * amp * a0 * calc.exp(-abkl * x / 1000))), stroke: (paint: mass, thickness: 1pt, dash: "dashed"))
    }
  }

  // Kurve
  let n = 360
  line(..range(n + 1).map(j => { let x = bis * j / n; (x * s, y0 + amp * uc(x / 1000)) }), stroke: strahl-breite + strahl)

  // Legende unter der Zeitachse
  let yl = -1.05
  line((0.0, yl), (0.6, yl), stroke: strahl-breite + strahl)
  content((0.75, yl), hinweis[Spannung am Kondensator], anchor: "west")
  if art == "schwach" {
    line((5.2, yl), (5.8, yl), stroke: (paint: mass, thickness: 1pt, dash: "dashed"))
    content((5.95, yl), hinweis[Einhüllende $prop e^(-delta dot t)$], anchor: "west")
  }

  // Angaben oben
  content((0, y0 + amp + 0.65), t($R = #R-text thin Omega$), anchor: "west")
  content((bis * s, y0 + amp + 0.65), t(if art == "ungedaempft" { [ungedämpft] } else if art == "schwach" { [gedämpfte Schwingung] } else if art == "grenzfall" { [aperiodischer Grenzfall] } else { [Kriechfall] }, fill: mass), anchor: "east")
})
