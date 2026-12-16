// Druck der Ansichten „Kind“, „Klasse“, „Schule“ und der Liste zum Schuljahreswechsel. Die Daten sind eine Folge von Blöcken (server/kennzahlen/druck-daten.ts,
// Typ `Block`), A4 hoch; nur die Matrix einer Klasse mit mehr als zwei Fächern steht quer.
#import "uebersicht-basis.typ": *
#let d = json(sys.inputs.at("daten"))

#set document(title: d.titel)
#show: grundsatz
#set text(10pt)

// im Querformat zwei nebeneinander, wenn es viele sind
#let hinweise(b, eng) = layout(platz => {
  let luft = if eng { 0.62em } else { 0.85em }
  let liste(zeilen) = grid(
    columns: if b.mitFach { (auto, auto, 1fr) } else { (auto, 1fr) }, column-gutter: 2.4mm, row-gutter: luft,
    ..zeilen.map(x => (
      in-zelle(if x.positiv { z-haken() } else { z-rund("i") }),
      ..if b.mitFach { (text(fill: muted, x.fach),) } else { () },
      { if x.name != none { text(weight: "semibold", x.name + ": ") }; x.text },
    )).flatten(),
  )
  if platz.width > 220mm and b.zeilen.len() > 8 {
    // Jede Spalte für sich, damit ein umbrochener Eintrag keine Lücke in der anderen lässt; in Stapeln, die auf eine Seite passen
    for teil in b.zeilen.chunks(40) {
      let halb = calc.ceil(teil.len() / 2)
      block(below: luft, grid(columns: (1fr, 1fr), column-gutter: 8mm, liste(teil.slice(0, halb)), liste(teil.slice(halb))))
    }
  } else { liste(b.zeilen) }
})

#let karten(liste) = {
  let b = (breite - 4mm) / 2
  grid(
    columns: (1fr, 1fr), gutter: 4mm,
    ..liste.map(k => grid.cell(stroke: 0.6pt + ring, inset: 3mm, breakable: false, {
      set par(spacing: 0.6em)
      text(1.1em, weight: "bold", k.titel)
      parbreak()
      if "zustand" in k { zustand(k.zustand); parbreak() }
      if "text" in k { text(fill: muted, k.text) }
      let werte(liste) = if liste.len() > 0 { grid(columns: (1fr, auto), column-gutter: 3mm, row-gutter: 0.55em, align: (left, right), ..liste.map(((was, wert)) => (text(fill: muted, was), text(weight: "semibold", wert))).flatten()) }
      if "anteil" in k {
        // der Balken gehört zur ersten Zeile: dicht darunter, die übrigen mit Abstand
        werte(k.werte.slice(0, 1))
        block(above: 0.5em, below: 1em, width: 100%, height: 2mm, stroke: 0.5pt + ring, block(width: k.anteil * 100%, height: 100%, fill: green-dk))
        werte(k.werte.slice(1))
      } else { werte(k.werte) }
      if "diagramm" in k { parbreak(); klein(k.diagramm) }
      if "reihe" in k { v(0.1em); wochen(k.reihe, b - 6mm, 13mm) }
    })),
  )
}

#let spannen(liste) = {
  let b = breite - 30mm
  for j in liste {
    let x(v) = v / j.max * b
    block(breakable: false, width: 100%, above: 0pt, below: 1em, grid(
      columns: (30mm, 1fr), text(weight: "semibold", j.name),
      {
        box(width: b, height: 5mm, {
          place(horizon, line(length: 100%, stroke: 0.6pt + ring))
          place(horizon, dx: x(j.q1), rect(width: calc.max(1pt, x(j.q3) - x(j.q1)), height: 4mm, fill: green-mid))
          place(horizon, dx: x(j.median) - 0.8pt, rect(width: 1.6pt, height: 5mm, fill: ink))
          for k in j.klassen { place(horizon, dx: x(k.median) - 1.1mm, circle(radius: 1.1mm, fill: white, stroke: 1pt + green-dk)) }
        })
        v(-0.4em)
        klein(j.text)
        linebreak()
        j.klassen.map(k => box[#k.name: #k.median]).join(h(1em))
      },
    ))
  }
}

#let heat(b) = {
  let toene = (white, rgb("#e2f3ed"), rgb("#9fd0bf"), rgb("#3f977f"), rgb("#1f6f5a"))
  table(
    columns: (auto,) + (1fr,) * (b.spalten.len() - 1), align: (i, _) => if i == 0 { left + horizon } else { center + horizon }, inset: 0.5em, stroke: 0.6pt + white,
    table.header(..b.spalten.map(s => text(0.88em, weight: "bold", s))),
    ..b.zeilen.map(z => (text(weight: "semibold", z.name), ..z.zellen.map(c => table.cell(fill: toene.at(c.stufe), text(fill: if c.stufe >= 3 { white } else if c.stufe == 0 { muted } else { ink }, weight: if c.stufe > 0 { "semibold" } else { "regular" }, c.text))))).flatten(),
  )
}

#let vier(w) = {
  let m = calc.max(1, ..w)
  box(width: 7mm, height: 0.66em, w.enumerate().map(((i, n)) => {
    let h = calc.max(if n == 0 { 6% } else { 14% }, n / m * 100%)
    place(bottom + left, dx: i * 1.8mm, rect(width: 1.4mm, height: h, fill: if n == 0 { ring } else { green-dk }))
  }).join())
}
#let matrix(b, eng) = {
  set text(8.8pt, hyphenate: false)
  set par(leading: 0.42em)
  let kopfzelle(t, k: "", a: left) = table.cell(align: a + bottom, stroke: (bottom: 0.9pt + ink), { text(weight: "bold", t); if k != "" { linebreak(); text(0.86em, fill: muted, k) } })
  table(
    columns: (1.35fr,) + (1fr,) * b.spalten.len() + (auto, auto, auto, auto), inset: (x: 1.4mm, y: if eng { 0.8mm } else { 1.15mm }), stroke: none,
    table.header(
      kopfzelle("Kind"), ..b.spalten.map(s => kopfzelle(s.name, k: s.klein)),
      kopfzelle("Aktiv in", a: right), kopfzelle("Offene\nHausaufg.", a: right), kopfzelle("letzte\nAktivität", a: right), kopfzelle("Hinweise", a: right),
    ),
    ..b.zeilen.enumerate().map(((i, z)) => {
      let c(a: left, t) = table.cell(align: a + top, stroke: (bottom: 0.5pt + hair), fill: if calc.odd(i) { luma(248) } else { none }, breakable: false, t)
      (
        c({ text(weight: "semibold", z.name); for m in z.marken { linebreak(); plakette(m) }; for t in z.zusatz { linebreak(); text(0.86em, fill: muted, t) } }),
        ..z.zellen.map(x => c(if "text" in x { text(fill: muted, x.text) } else {
          zustand(x.zustand)
          if x.wochen.len() > 0 { h(1fr); vier(x.wochen) }
          if x.aufgaben != "" { linebreak(); text(0.9em, fill: muted, x.aufgaben) }
          for t in x.zusatz { linebreak(); text(0.86em, fill: muted, t) }
        })),
        c(a: right, z.aktiv), c(a: right, z.hausaufgaben), c(a: right, z.zuletzt), c(a: right, z.hinweise),
      )
    }).flatten(),
  )
}

// im Querformat zwei nebeneinander
#let konten(liste, eng) = layout(platz => grid(columns: (1fr,) * (if platz.width > 220mm { 2 } else { 1 }), column-gutter: 8mm, ..liste.map(z =>
  block(breakable: false, width: 100%, above: 0pt, below: 0pt, inset: (y: if eng { 0.32em } else { 0.45em }), stroke: (bottom: 0.5pt + hair), {
    text(weight: "semibold", z.name)
    if z.marke != "" { h(0.5em); plakette(z.marke) }
    if z.zustand != none { h(1em); zustand(z.zustand) }
    if z.aufgaben != "" { text(fill: muted, "  " + z.aufgaben) }
    if z.wie != "" { linebreak(); klein(z.wie) }
  }))))

#let checkliste(liste) = { v(1.5mm); for z in liste {
  block(breakable: false, width: 100%, above: 0pt, below: 0pt, inset: (y: 0.7em), stroke: (bottom: 0.5pt + hair), {
    let d = 1.25em
    par(hanging-indent: d + 0.6em, {
      if z.stand == "erledigt" { z-haken(d: d) } else { z-rund(if z.stand == "offen" { "!" } else { "?" }, d: d) }
      h(0.6em)
      text(weight: "bold", z.titel)
      if z.standText != "" { h(0.6em); plakette(z.standText) }
      linebreak()
      z.satz
      if z.klassen != "" { linebreak(); text(fill: muted, z.klassen) }
    })
  })
} }

/// Zeichenerklärung der Matrix: ● ◐ ○ im Satz sind dieselben gezeichneten Zeichen wie in der Tabelle
#let mit-zeichen(doc) = {
  show regex(" ?[●◐○] "): z => {
    if z.text.starts-with(" ") { h(1em) }
    zustand((art: ("●": "aktiv", "◐": "gelegentlich", "○": "ruhig").at(z.text.trim()), text: ""))
  }
  doc
}

/// `nach-titel`: Einleitende Sätze bleiben wie die Überschrift beim Inhalt darunter
#let baustein(b, breit, nach-titel: false, eng: false) = {
  if b.art == "titel" { if b.stufe == 1 { v(6mm, weak: true); [#metadata(b.text)<abschnitt>]; titel(b.text) } else { untertitel(b.text) } }
  else if b.art == "text" { if b.at("klein", default: false) { block(spacing: 0.75em, sticky: nach-titel, mit-zeichen(klein(b.text))) } else { zeilen(b.text) }; parbreak() }
  else if b.art == "kasten" { kasten(b.text) }
  else if b.art == "kacheln" { kacheln(b.kacheln) }
  else if b.art == "hinweise" { hinweise(b, eng) }
  else if b.art == "punkte" { stack(spacing: 0.6em, ..b.zeilen.map(z => grid(columns: (0.9em, 1fr), [•], { if z.fett != "" { text(weight: "semibold", z.fett + " ") }; z.text }))) }
  else if b.art == "tabelle" { tabelle(b.spalten, b.zeilen, schmal: b.at("schmal", default: false)) }
  else if b.art == "wochen" { if b.reihen.len() > 0 { reihen(b.reihen, breit, 11mm, name-breite: 30mm, luft: 2.8mm) }; legende(b.legende) }
  else if b.art == "karten" { karten(b.karten) }
  else if b.art == "spannen" { spannen(b.zeilen) }
  else if b.art == "heat" { heat(b) }
  else if b.art == "matrix" { matrix(b, eng) }
  else if b.art == "konten" { konten(b.zeilen, eng) }
  else if b.art == "checkliste" { checkliste(b.zeilen) }
}

#let fuss = context fusszeile(
  d.fuss,
  links: [#d.kopf.titel#if d.vermerk != "" [#h(3mm)#text(weight: "bold", fill: ink, d.vermerk)]],
  rechts: [Seite #counter(page).display() von #counter(page).final().first()],
)
/// Auf den Folgeseiten: wem das Blatt gehört und welcher Abschnitt weitergeht (nicht, wenn auf der Seite noch ein neuer beginnt)
#let folgekopf = context if here().page() > 1 {
  set text(9.5pt)
  let alle = query(<abschnitt>)
  let neu = alle.any(m => m.location().page() == here().page())
  let davor = alle.filter(m => m.location().page() < here().page())
  grid(columns: (1fr, auto), column-gutter: 6mm, text(weight: "bold", d.kopf.titel), text(fill: muted, if neu or davor.len() == 0 { "Fortsetzung" } else { "Fortsetzung: " + davor.last().value }))
  v(-1.6mm)
  line(length: 100%, stroke: 0.8pt + green-dk)
}
#for (i, s) in d.seiten.enumerate() {
  let (b, h, r) = if s.quer { (297mm, 210mm, (x: 14mm, top: 13mm, bottom: 18mm)) } else { (210mm, 297mm, rand) }
  let inhalt(eng) = {
    set text(if eng { 9.6pt } else { 10pt })
    if i == 0 { kopf(d.kopf.art, grosser-name(d.kopf.titel), none, luft: 1.2mm); v(0.2mm); text(fill: muted, d.kopf.meta); v(4mm, weak: true) }
    let nach-titel = false
    for x in s.bloecke {
      baustein(x, breite, nach-titel: nach-titel, eng: eng)
      nach-titel = x.art == "titel" or (nach-titel and x.art == "text")
    }
  }
  page(paper: "a4", flipped: s.quer, margin: r, header-ascent: if s.quer { 3.5mm } else { 6mm }, header: folgekopf, footer-descent: 4mm, footer: fuss, context {
    // Bliebe auf der letzten Seite nur ein kurzer Rest, steht alles etwas enger und eine Seite fällt weg. Je Seite gehen etwa 12 mm für Umbruch und Tabellenkopf ab.
    let seiten(eng) = calc.ceil(measure(block(width: b - 2 * r.x, inhalt(eng))).height / (h - r.top - r.bottom - 12mm))
    inhalt(seiten(true) < seiten(false))
  })
}
