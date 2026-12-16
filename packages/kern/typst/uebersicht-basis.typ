// Bausteine der Drucke aus der Verwaltung und aus „Alle Fächer“ (Gesprächsbogen, Elternabend, Kind, Klasse, Schule, Schuljahr). Farben, Schrift und
// Anmutung wie beim Gesprächsbogen eines Fachs (gespraechsbogen-ideal.typ). Die Daten baut server/kennzahlen/druck-daten.ts. Texte stehen dort als Werte
// und werden hier nur ausgegeben, nie mit eval oder als Auszeichnung gelesen.

#let ink = rgb("#1d2b2f")
#let muted = rgb("#55636a")
#let hair = rgb("#dde3e0")
#let ring = rgb("#9aa8a3")
#let green = rgb("#2b8c72")
#let green-dk = rgb("#1f6f5a")
#let green-soft = rgb("#e2f3ed")
#let green-mid = rgb("#9fd0bf")
#let chart-lt = rgb("#a9d8c8")

#let rand = (x: 18mm, top: 16mm, bottom: 18mm)
#let breite = 210mm - 2 * 18mm
// Versalhöhe und Höhe der Kleinbuchstaben von Source Sans 3 je Schriftgröße: danach sitzen gezeichnete Zeichen mittig zur Zeile
#let versal = 0.66
#let mittel = 0.486

#let grundsatz(doc) = {
  set text(font: "Source Sans 3", size: 10.5pt, fill: ink, lang: "de", number-type: "lining", hyphenate: false, overhang: false, costs: (runt: 800%))
  set par(leading: 0.52em, spacing: 0.75em, linebreaks: "optimized")
  doc
}

/// Text aus den Daten mit seinen Zeilenumbrüchen; ein kurzes letztes Wort steht nie allein in einer Zeile
#let zeilen(t) = t.split("\n").map(z => z.replace(regex("(\S) (\S{1,8})$"), m => m.captures.join("\u{a0}"))).join(linebreak())

#let klein(t) = text(0.88em, fill: muted, zeilen(t))

/// Überschrift eines Abschnitts: nie allein am Seitenende
#let titel(t) = block(above: 0pt, below: 0.75em, width: 100%, sticky: true, {
  set text(1.25em, weight: "bold", fill: green-dk)
  block(width: 100%, inset: (bottom: 0.36em), stroke: (bottom: 0.8pt + green-dk.lighten(55%)), t)
})
#let untertitel(t) = block(above: 1.4em, below: 0.5em, sticky: true, text(1.05em, weight: "bold", t))

/// Kopf des Blatts: kleine Versalzeile (Klassen wie „7a“ bleiben klein), Name oder Titel, rechts die Angaben
#let kopf(art, name, rechts, luft: 0pt) = {
  grid(
    columns: (1fr, auto), column-gutter: 8mm, align: (left + bottom, left + bottom),
    pad(bottom: luft, stack(spacing: 2.8mm, text(9.5pt, weight: "bold", fill: green-dk, tracking: 0.08em, art.split(" ").map(w => if w.contains(regex("\d")) { w } else { upper(w) }).join(" ")), par(leading: 0.35em, name))),
    rechts,
  )
  v(-0.5mm)
  line(length: 100%, stroke: 1.2pt + green-dk)
}
#let grosser-name(t) = text(if t.len() > 44 { 16pt } else if t.len() > 24 { 19pt } else { 26pt }, weight: "bold", t)
/// Angaben rechts im Kopf; ohne Wert eine Linie zum Ausfüllen
#let angaben(paare) = grid(
  columns: 2, column-gutter: 3mm, row-gutter: 1.6mm,
  ..paare.map(((was, wert)) => (
    text(10pt, fill: muted, was),
    if wert == none { box(width: 30mm, height: 0.7em, stroke: (bottom: 0.6pt + muted)) } else { text(10pt, weight: "semibold", wert) },
  )).flatten(),
)

/// Linien zum Schreiben
#let linien(n, abstand: 8mm) = for _ in range(n) { block(above: 0pt, below: 0pt, width: 100%, height: abstand, stroke: (bottom: 0.6pt + ring)) }

/// Hinweis über dem Inhalt, auch ohne Farbe als Kasten zu erkennen
#let kasten(texte) = pad(left: 1.2pt, block(width: 100%, fill: luma(244), stroke: (left: 2.4pt + muted), inset: (x: 3mm, y: 2mm), breakable: false, stack(spacing: 0.55em, ..texte.map(zeilen))))

// ---------- Tabelle ----------
/// `schmal`: wenige kurze Zahlen stehen neben der ersten Spalte statt am rechten Rand
#let tabelle(spalten, zeilen-liste, schmal: false) = {
  let n = spalten.len()
  set text(hyphenate: false)
  // kurze Tabellen bleiben zusammen, sonst stünde leicht nur die letzte Zeile auf der nächsten Seite
  block(width: 100%, breakable: zeilen-liste.len() > 14, table(
    columns: if schmal { (36mm,) + (26mm,) * (n - 1) } else { (1fr,) + (auto,) * (n - 1) },
    align: (i, _) => if spalten.at(i).at("zahl", default: false) { right + bottom } else { left + bottom },
    inset: (x: 1.8mm, y: 0.42em), stroke: none, column-gutter: 0pt,
    fill: (_, y) => if y > 0 and zeilen-liste.at(y - 1).at("art", default: "") == "summe" { green-soft } else { none },
    table.header(..spalten.map(s => table.cell(stroke: (bottom: 0.9pt + ink), {
      text(0.88em, weight: "bold", s.titel)
      if s.at("klein", default: "") != "" { linebreak(); text(0.8em, fill: muted, s.klein) }
    }))),
    ..zeilen-liste.map(z => {
      let art = z.at("art", default: "")
      z.zellen.enumerate().map(((i, t)) => table.cell(stroke: (bottom: 0.5pt + hair), text(weight: if i == 0 or art == "summe" { "semibold" } else { "regular" }, zeilen(t))))
    }).flatten(),
  ))
}

// ---------- Wochendiagramm ----------
#let schraffur = tiling(size: (3.4pt, 3.4pt), {
  place(line(start: (-10%, 110%), end: (110%, -10%), stroke: 0.55pt + muted))
})
#let hell = 0.7pt + green-dk
/// Füllung und Rand der Arten: gefüllt, hell mit Rand, schraffiert; sie unterscheiden sich auch in Graustufen
#let muster(art) = if art == "ferien" { (schraffur, 0.4pt + ring) } else if art == "laufend" { (chart-lt, hell) } else { (green-dk, none) }

/// Balken je Woche in einer festen Breite. `stufen`: Namen der Stufen statt Zahlen (Elternabend)
#let wochen(reihe, b, hoch, achse: true, stufen: none) = {
  let links = if stufen == none { 6mm } else { 33mm }
  let oben = if stufen == none { 3.4mm } else { 1.5mm }
  let unten = if achse { 7.6mm } else { 1mm }
  let n = calc.max(1, reihe.punkte.len())
  let w = (b - links) / n
  let skala = calc.max(1, reihe.max)
  let mit-zahlen = stufen == none and w >= 4.2mm
  // Beschriftung von der letzten Woche aus gezählt, so dicht wie der Platz es zulässt
  let schritt = calc.max(if n > 8 { 2 } else { 1 }, calc.ceil(11mm / w))
  let an(x, y, ausrichtung, inhalt) = place(top + left, dx: x, dy: y, ausrichtung(inhalt))
  box(width: b, height: oben + hoch + unten, {
    set text(8pt, fill: muted, hyphenate: false)
    let wand(y, t) = place(top + left, dy: y - 4pt, box(width: links - 1.6mm, height: 8pt, align(right + horizon, text(top-edge: "x-height", bottom-edge: "baseline", t))))
    if stufen == none {
      // Mit Zahlen über den Balken reicht ein kurzer Strich am Höchstwert, eine Linie liefe durch die Zahlen
      if mit-zahlen { place(top + left, dx: links - 1.2mm, dy: oben, line(length: 1.2mm, stroke: 0.6pt + ring)) } else { place(top + left, dx: links, dy: oben, line(length: b - links, stroke: 0.4pt + hair)) }
      wand(oben, str(skala))
      wand(oben + hoch, "0")
    } else {
      for (i, s) in stufen.enumerate() {
        let y = oben + hoch - i / skala * hoch
        if i > 0 { place(top + left, dx: links, dy: y, line(length: b - links, stroke: 0.4pt + hair)) }
        wand(y, s)
      }
    }
    for (i, p) in reihe.punkte.enumerate() {
      let x = links + i * w
      let lauf = reihe.laufend and i == n - 1
      let h = p.wert / skala * hoch
      if p.ferien {
        let (f, s) = muster("ferien")
        place(top + left, dx: x + 0.04 * w, dy: oben, rect(width: 0.92 * w, height: hoch, fill: f, stroke: s))
      } else if p.wert > 0 {
        let (f, s) = muster(if lauf { "laufend" } else { "balken" })
        place(top + left, dx: x + 0.12 * w, dy: oben + hoch - h, rect(width: 0.76 * w, height: h, fill: f, stroke: s))
        if mit-zahlen { place(top + left, dx: x, dy: oben + hoch - h - 3.1mm, box(width: w, align(center, text(fill: ink, top-edge: "cap-height", bottom-edge: "baseline", str(p.wert))))) }
      } else {
        // mit Luft zur Achse: Läge der Strich auf ihr, wirkte er je nach Auflösung verschieden dick
        place(top + left, dx: x + 0.12 * w, dy: oben + hoch - 2.5pt, rect(width: 0.76 * w, height: 0.9pt, fill: muted))
      }
      if achse and calc.rem(n - 1 - i, schritt) == 0 {
        context {
          let t = align(center, stack(spacing: 2.4pt, p.kw, text(7.5pt, p.datum)))
          let bb = calc.max(measure(p.kw).width, measure(text(7.5pt, p.datum)).width)
          // die letzte Beschriftung ragt nicht über die Achse hinaus
          place(top + left, dx: calc.min(x + w / 2 - bb / 2, b - bb), dy: oben + hoch + 1mm, box(width: bb, t))
        }
      }
    }
    place(top + left, dx: links, dy: oben + hoch, line(length: b - links, stroke: 0.8pt + ink))
  })
}

#let legende(eintraege) = if eintraege.len() > 0 {
  set text(0.84em, fill: muted)
  par(leading: 0.5em, eintraege.map(e => box({
    let (f, s) = if e.art == "leer" { (muted, none) } else { muster(e.art) }
    // Feld mittig zur Versalhöhe
    let hoch = if e.art == "leer" { 0.9pt } else { 0.8em }
    box(width: 1.3em, place(top + left, dy: -(hoch / 2 + versal * 0.5em), rect(width: 1.3em, height: hoch, fill: f, stroke: s)))
    h(0.4em)
    e.text
  })).join(h(1.4em)))
}

/// Mehrere Reihen untereinander: links der Name, die Wochen nur unter der letzten
#let reihen(liste, b, hoch, name-breite: 26mm, luft: 1mm) = {
  let mit = liste.filter(r => r.punkte != none)
  v(1.2mm)
  for r in liste {
    let letzte = mit.len() > 0 and r == mit.last()
    // Fach ohne Zahlen: eine Zeile mit Linien wie in einer Tabelle
    if r.punkte == none { block(width: b, above: 1.6mm, below: 2.6mm, inset: (y: 0.42em), stroke: (y: 0.5pt + hair), breakable: false, grid(columns: (name-breite + 6mm, 1fr), text(weight: "semibold", r.name), text(fill: muted, r.ohne))) }
    else { block(width: b, above: 0pt, below: luft, breakable: false, grid(
      columns: (name-breite, 1fr),
      align(left, pad(top: 3.4mm + hoch / 2 - 0.5em, {
        text(weight: "semibold", r.name)
        if r.at("klein", default: "") != "" { linebreak(); text(0.84em, fill: muted, r.klein) }
      })),
      wochen(r, b - name-breite, hoch, achse: letzte),
    )) }
  }
}

// ---------- gezeichnete Zeichen ----------
/// Zeichen mit fester Breite ohne eigene Höhe in der Zeile, mittig zur Versalhöhe
#let zeichen(d, inhalt, h: versal) = box(width: d, place(top + left, dy: -(d / 2 + h * 0.5em), box(width: d, height: d, inhalt)))
/// In einer eigenen Tabellenzelle braucht das Zeichen eine Zeile, auf deren Grundlinie es steht
#let in-zelle(z) = { z; box(width: 0pt, hide("X")) }
#let mitte(t) = place(center + horizon, text(0.78em, weight: "bold", top-edge: "bounds", bottom-edge: "bounds", t))
#let haken(d, farbe) = place(top + left, curve(stroke: (paint: farbe, thickness: 0.13 * d, cap: "round", join: "round"), curve.move((0.27 * d, 0.53 * d)), curve.line((0.44 * d, 0.69 * d)), curve.line((0.74 * d, 0.34 * d))))
#let z-haken(d: 1.15em) = context { let d = d.to-absolute(); zeichen(d, { place(circle(radius: d / 2, fill: green-dk)); haken(d, white) }) }
#let z-rund(t, d: 1.15em) = context { let d = d.to-absolute(); zeichen(d, { place(circle(radius: d / 2, stroke: 0.8pt + ink)); mitte(t) }) }

/// Zustand eines Kindes in einem Fach: voll, halb, leer, Strich, Kreuz
#let zustand(z) = {
  let s = 0.7pt + ink
  let bild = if z.art == "aktiv" { d => place(circle(radius: d / 2, fill: green-dk, stroke: 0.7pt + green-dk)) }
    else if z.art == "gelegentlich" { d => { place(circle(radius: d / 2, stroke: 0.7pt + green-dk)); place(box(width: d / 2, height: d, clip: true, circle(radius: d / 2, fill: green-dk))) } }
    else if z.art == "ruhig" { d => place(circle(radius: d / 2, stroke: 0.9pt + muted)) }
    else if z.art == "nichts-zugewiesen" { d => place(dy: d / 2, line(length: d, stroke: 1pt + muted)) }
    else if z.art == "nie-angemeldet" { d => { place(line(start: (0.12 * d, 0.12 * d), end: (0.88 * d, 0.88 * d), stroke: 1pt + muted)); place(line(start: (0.12 * d, 0.88 * d), end: (0.88 * d, 0.12 * d), stroke: 1pt + muted)) } }
    else { none }
  if bild != none { context { let d = 0.66em.to-absolute(); zeichen(d, bild(d)) }; h(0.35em) }
  z.text
}
#let plakette(t) = box(stroke: 0.5pt + ring, radius: 2pt, inset: (x: 0.35em), outset: (y: 0.22em), text(0.82em, fill: muted, t))

/// Kacheln mit großer Zahl, höchstens drei nebeneinander, alle einer Zeile gleich hoch; die letzte Zeile füllt die Breite
#let kacheln(liste) = {
  let s = if liste.len() == 4 { 2 } else { calc.min(3, liste.len()) }
  let rest = calc.rem(liste.len(), s)
  grid(
    columns: (1fr,) * 6, gutter: 3mm,
    ..liste.enumerate().map(((i, k)) => grid.cell(colspan: if i < liste.len() - rest { calc.quo(6, s) } else { calc.quo(6, rest) }, fill: green-soft, inset: (x: 3.2mm, y: 2.8mm), breakable: false, {
      set par(leading: 0.42em, spacing: 0.5em)
      block(below: 2.2mm, {
        text(19pt, weight: "bold", fill: green-dk, k.zahl)
        if k.at("von", default: none) != none { text(11pt, fill: muted)[ #k.von] }
      })
      text(weight: "semibold", k.label)
      linebreak()
      text(0.86em, fill: muted, k.klein)
    })),
  )
}

/// Fußzeile: erst wem das Blatt gehört und die Seite, darunter die festen Sätze über die ganze Breite. So bricht auch ein langer Name nichts um.
#let fusszeile(saetze, links: none, rechts: none) = {
  set text(8.5pt, fill: muted)
  set par(leading: 0.45em)
  line(length: 100%, stroke: 0.5pt + ring)
  v(-1.2mm)
  stack(spacing: 0.5em, ..if links != none { (grid(columns: (1fr, auto), column-gutter: 6mm, links, rechts),) } else { () }, ..if saetze.len() > 0 { (saetze.join(linebreak()),) } else { () })
}
