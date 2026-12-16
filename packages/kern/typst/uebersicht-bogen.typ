// Gesprächsbögen über alle Fächer für den Elternsprechtag: je Kind eine Seite A4 hoch, mit eigener Seitenzählung. Alle Texte und Zahlen kommen fertig aus
// server/kennzahlen/druck-daten.ts (bogenDruck). Passt ein Bogen nicht auf die Seite, wird er stufenweise etwas enger gesetzt; erst wenn auch das nicht
// reicht (alle Blöcke, lange Texte), geht er auf der nächsten Seite weiter, immer mit einem ganzen Block. Name und Klasse stehen unten auf jeder Seite und oben
// auf den Folgeseiten.
#import "uebersicht-basis.typ": *
#let d = json(sys.inputs.at("daten"))

#set document(title: d.titel)
#show: grundsatz

#let seitenhoehe = 297mm - rand.top - rand.bottom
#let linienabstand = 8mm

#let uebung(u) = {
  let ha = u.hausaufgaben
  let spalten = 1 + ha.len() + if u.kurs { 1 } else { 0 }
  let k(t, ..a) = table.cell(align: center + bottom, ..a, text(0.88em, weight: "bold", t))
  let z = if ha.len() > 0 { 2 } else { 1 }
  block(breakable: false, {
    titel(u.titel)
    klein(u.satz)
    v(-0.2em)
    table(
      columns: (1.3fr, 1.1fr) + (1fr,) * (spalten - 1), align: (i, _) => if i == 0 { left } else { center }, inset: (x: 1.8mm, y: 0.42em), stroke: none,
      table.cell(rowspan: z, align: left + bottom, text(0.88em, weight: "bold")[Fach]), k(rowspan: z)[Tage mit Übung],
      ..if ha.len() > 0 { (k(colspan: ha.len(), stroke: (bottom: 0.5pt + ring))[Hausaufgaben],) } else { () },
      ..if u.kurs { (k(rowspan: z)[Kurs-Level gelöst],) } else { () },
      ..ha.map(t => k(t)),
      table.hline(stroke: 0.9pt + ink),
      ..u.zeilen.map(r => (
        table.cell(stroke: (bottom: 0.5pt + hair), text(weight: "semibold", r.fach)),
        ..if "ohne" in r { (table.cell(colspan: spalten, stroke: (bottom: 0.5pt + hair), text(fill: muted, r.ohne)),) } else { r.werte.map(w => table.cell(stroke: (bottom: 0.5pt + hair), w)) },
      )).flatten(),
    )
    v(-0.2em)
    klein(u.lesart)
  })
}

/// Themen je Fach; `schmal`: in einer halben Spalte stehen sie unter dem Fach statt daneben
#let themen(t, schmal) = {
  titel(t.titel)
  for f in t.faecher {
    let liste = stack(spacing: 0.55em, ..f.themen.map(x => grid(columns: (0.8em, 1fr), [•], x)))
    block(above: 0pt, below: 0.75em, width: 100%, breakable: false, if schmal { stack(spacing: 0.5em, text(weight: "semibold", f.fach), liste) } else { grid(columns: (26mm, 1fr), text(weight: "semibold", f.fach), liste) })
  }
}

#let verlauf(x, hoch) = block(breakable: false, {
  titel(x.titel)
  klein(x.satz)
  reihen(x.reihen, breite, hoch)
  legende(x.legende)
})

/// Die Blöcke des Bogens; `n`: Schreiblinien unter „Vereinbarungen“
#let teile(b, hoch, n) = (
    if b.hinweise.len() > 0 { kasten(b.hinweise) },
    if b.uebung != none { uebung(b.uebung) },
    if b.themen.len() == 2 { grid(columns: (1fr, 1fr), column-gutter: 8mm, ..b.themen.map(t => themen(t, true))) } else if b.themen.len() == 1 { themen(b.themen.first(), false) },
    if b.verlauf != none { verlauf(b.verlauf, hoch) },
    if b.kind { block(breakable: false, { titel[Das sagt das Kind]; v(-0.75em); linien(3, abstand: linienabstand) }) },
    if b.bemerkung != "" { block(breakable: false, { titel[Bemerkung]; zeilen(b.bemerkung) }) },
    if b.vereinbarungen != none { block(breakable: false, { titel[Vereinbarungen]; if b.vereinbarungen == "" { v(-0.75em); linien(n, abstand: linienabstand) } else { zeilen(b.vereinbarungen) } }) },
    if b.unterschriften.len() > 0 { block(breakable: false, { titel[Unterschriften]; v(9mm); grid(columns: (1fr,) * b.unterschriften.len(), column-gutter: 8mm, ..b.unterschriften.map(u => block(width: 100%, stroke: (top: 0.6pt + ink), inset: (top: 1.4mm), klein(u)))) }) },
).filter(t => t != none)
#let gesetzt(groesse, inhalt) = { set text(groesse); set block(spacing: 0.75em); inhalt }
/// Der Bogen in einer Stufe
#let inhalt(b, groesse, luft, hoch, n) = gesetzt(groesse, teile(b, hoch, n).join(v(luft, weak: true)))

// Stufen: Schriftgröße, Abstand der Blöcke, Höhe der Diagramme
#let stufen = ((10.5pt, 6mm, 9mm), (10.5pt, 5mm, 8mm), (10pt, 4.8mm, 6.6mm), (9.5pt, 4.4mm, 5.8mm), (9pt, 4mm, 5mm))
#let wenig = 4

/// Geht der Bogen nicht auf eine Seite: die Stufe, die auf der ersten Seite am wenigsten Platz übrig lässt (bis 15 mm zählt die größere Schrift)
#let stufe-mehrseitig(b, n, frei) = {
  let rest((groesse, luft, hoch)) = {
    let h = 0pt
    for t in teile(b, hoch, n) {
      let t-hoch = measure(block(width: breite, gesetzt(groesse, t))).height
      if h + t-hoch > frei { return frei - h }
      h += t-hoch + luft
    }
    0pt
  }
  let wahl = stufen.slice(0, 4).map(s => (s, rest(s)))
  let gut = wahl.find(w => w.last() <= 15mm)
  if gut != none { gut.first() } else { wahl.sorted(key: w => w.last()).first().first() }
}

#let bogen(b, nr) = page(
  paper: "a4", margin: rand, footer-descent: 4mm, header-ascent: 6mm,
  header: context if here().page() != locate(label("anfang-" + str(nr))).page() {
    set text(9.5pt)
    grid(columns: (1fr, auto), column-gutter: 6mm, [#if b.name != none [#text(weight: "bold", b.name), ]#d.klasse], text(fill: muted)[Gesprächsbogen, Fortsetzung])
    v(-1.6mm)
    line(length: 100%, stroke: 0.8pt + green-dk)
  },
  footer: context {
    let seite = counter(page).get().first()
    let alle = counter(page).at(locate(label("ende-" + str(nr)))).first()
    fusszeile((d.fuss,), links: [#if b.name != none [#b.name, ]#d.klasse], rechts: [Seite #seite von #alle])
  },
  {
    counter(page).update(1)
    [#metadata(none)#label("anfang-" + str(nr))]
    let oben = kopf("Gesprächsbogen", if b.name != none { grosser-name(b.name) } else { text(15pt, weight: "bold")[Name: #box(width: 70mm, stroke: (bottom: 0.6pt + muted))] }, angaben(b.kopf))
    oben
    v(5mm, weak: true)
    context {
      let frei = seitenhoehe - measure(block(width: breite, oben)).height - 5mm - 1mm
      let hoehe(s, n) = measure(block(width: breite, inhalt(b, ..s, n))).height
      let s = stufen.find(s => hoehe(s, wenig) <= frei)
      if s == none { inhalt(b, ..stufe-mehrseitig(b, 10, frei), 10) } else {
        // freier Platz wird zu weiteren Schreiblinien
        let mehr = if b.vereinbarungen == "" { calc.floor((frei - hoehe(s, wenig)) / linienabstand) } else { 0 }
        inhalt(b, ..s, wenig + mehr)
      }
    }
    [#metadata(none)#label("ende-" + str(nr))]
  },
)

#for (i, b) in d.boegen.enumerate() { bogen(b, i) }
