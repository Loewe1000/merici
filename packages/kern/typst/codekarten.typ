// Anmelde- und Einladungscodes zum Drucken (kern/server/code-cards.ts), vier Layouts (daten.layout):
//   karten10    A4 hoch, 2 × 5 Karten à 95 × 55 mm zum Ausschneiden (Standard, auch für Einladungen)
//   a6          A4 hoch, 4 Karten im Format A6 (105 × 148 mm) zum Ausschneiden
//   a5          A4 hoch, 2 Blätter im Format A5 quer (210 × 148 mm) mit Rand zum Lochen oder Einkleben
//   uebersicht  A4 hoch, Liste für die Lehrkraft: Name und Code aller Kinder, mehrseitig
// Daten (--input daten=daten.json): { layout, app, logo, adresse, kopf: { titel, datum, gueltig, dauer },
//   karten: [{ name, zeile, hinweis, code, gueltig, qr }] }; qr und logo sind SVG als Text, logo darf fehlen.
// Alle Werte kommen als Text in die Vorlage, nie als Markup. Nur Schwarz, Grau und das App-Logo.

#let daten = json(sys.inputs.daten)
#let layout = daten.at("layout", default: "karten10")
#let app = daten.at("app", default: none)
#let logo-svg = daten.at("logo", default: none)
#let adresse = daten.at("adresse", default: none)
#let kopf = daten.at("kopf", default: (:))
#let karten = daten.karten

#let schnitt = (paint: luma(110), thickness: 0.35mm, dash: "dashed")
#let grau = luma(70)
#let hell = luma(244)
#let linie = luma(205)

#set text(font: "Fira Sans", size: 9pt, lang: "de", hyphenate: false)
#set par(leading: 0.4em, spacing: 0pt)

// Logo (quadratisch) und App-Name nebeneinander, auf gemeinsamer Mitte
#let marke(groesse, schrift) = {
  if app == none and logo-svg == none { return }
  box(stack(dir: ltr, spacing: groesse * 0.32,
    if logo-svg != none { box(baseline: 0pt, image(bytes(logo-svg), format: "svg", width: groesse, height: groesse)) },
    if app != none { box(height: groesse, align(horizon, text(schrift, weight: "medium", app))) },
  ))
}

// Code gut lesbar: Ziffern gleich breit, etwas gesperrt
#let code-text(code, groesse) = box(text(groesse, weight: "medium", tracking: 0.1em, number-width: "tabular", code))
#let code-kasten(code, groesse, inset) = block(stroke: (paint: luma(140), thickness: 0.4mm), radius: 2mm, inset: inset, code-text(code, groesse))
#let lang(code) = code.len() > 9

// Nummernkreis in der Textzeile (ohne eigene Höhe, Ziffer nach Versalhöhe zentriert)
#let kreis-r = 2.5mm
#let ziffer(n) = text(0.82em, weight: "medium", fill: white, top-edge: "cap-height", bottom-edge: "baseline", str(n))
#let kreis(n) = context {
  let kh = measure(ziffer(0)).height
  box(width: 2 * kreis-r, place(top + left, dy: -(kreis-r + kh / 2),
    circle(radius: kreis-r, fill: black, inset: 0pt, align(center + horizon, ziffer(n)))))
}
#let schritt(n, inhalt) = par(hanging-indent: 2 * kreis-r + 2mm, leading: 0.45em)[#kreis(n)#h(2mm)#inhalt]

// ---------------------------------------------------------------------------
// karten10: 2 × 5 Karten mit Logo, auch für Einladungen

#let karte10(k) = block(width: 95mm, height: 55mm, inset: (x: 5mm, y: 4.5mm), clip: true, {
  grid(
    columns: (1fr, 29mm), rows: (29mm, 1fr), column-gutter: 3mm, row-gutter: 1mm,
    grid(
      rows: (auto, 1.2mm, auto, auto, 1fr), row-gutter: 1.1mm,
      marke(5mm, 8.5pt),
      [],
      text(13.5pt, weight: "medium", k.name),
      text(10pt, fill: grau, k.zeile),
      align(bottom, text(9.5pt, k.hinweis)),
    ),
    image(bytes(k.qr), format: "svg", width: 29mm, height: 29mm),
    grid.cell(colspan: 2, align(center + horizon, stack(
      spacing: 2mm,
      code-text(k.code, if lang(k.code) { 18pt } else { 22pt }),
      text(9pt, k.gueltig),
    ))),
  )
})

#let seiten(je, bau) = {
  for start in range(0, karten.len(), step: je) {
    if start > 0 { pagebreak() }
    bau(karten.slice(start, calc.min(start + je, karten.len())))
  }
}

// ---------------------------------------------------------------------------
// a6: 4 Karten je Seite, 105 × 148 mm

#let karte-a6(k) = block(width: 105mm, height: 148mm, inset: (x: 10mm, top: 10mm, bottom: 9mm), clip: true, {
  grid(
    rows: (auto, 6mm, auto, 1.8mm, auto, 1fr, auto, 1fr, auto, 2.5mm, auto, 1fr, auto),
    columns: 100%,
    marke(8mm, 11pt),
    [],
    text(20pt, weight: "medium", k.name),
    [],
    text(12pt, fill: grau, k.zeile),
    [],
    align(center, image(bytes(k.qr), format: "svg", width: 44mm, height: 44mm)),
    [],
    align(center, code-kasten(k.code, if lang(k.code) { 22pt } else { 30pt }, (x: 4mm, y: 3.4mm))),
    [],
    align(center, text(11pt, k.gueltig)),
    [],
    text(11.5pt, k.hinweis),
  )
})

// ---------------------------------------------------------------------------
// a5: 2 Blätter je Seite, A5 quer, links 24 mm Rand zum Lochen (2 Löcher, Abstand 80 mm, mittig) oder Einkleben

#let blatt-a5(k) = block(width: 210mm, height: 148mm, clip: true, {
  for y in (34mm, 114mm) {
    place(top + left, dx: 12mm - 2.5mm, dy: y - 2.5mm, circle(radius: 2.5mm, stroke: (paint: linie, thickness: 0.3mm)))
  }
  place(top + left, dx: 24mm, dy: 10mm, line(length: 128mm, angle: 90deg, stroke: (paint: linie, thickness: 0.3mm, dash: "dotted")))
  place(top + left, dx: 34mm, dy: 11mm, block(width: 166mm, height: 128mm, {
    grid(
      columns: (1fr, 50mm), column-gutter: 6mm,
      rows: (auto, 1fr),
      grid.cell(colspan: 2, grid(columns: (1fr, auto), align: horizon,
        marke(9mm, 12pt),
        text(12pt, fill: grau, k.zeile),
      )),
      // links: wer, Code (größtes Element), so geht es
      block(height: 100%, inset: (top: 8mm), grid(
        rows: (auto, 3mm, auto, 5mm, auto, 3mm, auto, 12mm, auto, 3mm, auto, 2.5mm, auto, 3mm, auto, 1fr),
        text(13pt, fill: grau, if lang(k.code) { "Dein Anmeldecode, gilt immer wieder" } else { "Dein Anmeldecode" }),
        [],
        text(24pt, weight: "medium", k.name),
        [],
        code-kasten(k.code, if lang(k.code) { 27pt } else { 40pt }, (x: 5mm, y: 4.5mm)),
        [],
        text(12pt, if k.gueltig.contains("aufbewahren") { k.gueltig } else { k.gueltig + " Gut aufbewahren und niemandem zeigen." }),
        [],
        text(15pt, weight: "medium", "So meldest du dich an"),
        [],
        text(14pt, schritt(1, [QR-Code rechts mit dem iPad scannen.])),
        [],
        text(14pt, schritt(2, [Auf „Anmelden“ tippen. Fertig.])),
        [],
        text(12pt, [Ohne Kamera: auf der Anmeldeseite „Mit Anmeldecode anmelden“ wählen und den Code eingeben.]),
        [],
      )),
      // rechts: QR-Code
      block(height: 100%, inset: (top: 8mm), stack(spacing: 2.5mm,
        image(bytes(k.qr), format: "svg", width: 50mm, height: 50mm),
        align(center, text(12pt, if adresse != none { adresse } else { "" })),
      )),
    )
  }))
})

// ---------------------------------------------------------------------------
// Übersicht für die Lehrkraft

#let uebersicht() = {
  set page(
    paper: "a4", margin: (x: 18mm, top: 16mm, bottom: 18mm),
    footer: context text(10pt, fill: grau, grid(columns: (1fr, auto), column-gutter: 6mm,
      [Nur für die Lehrkraft, nicht aushängen. Code verloren: in der App „neu ausstellen“.],
      [Seite #counter(page).display() von #counter(page).final().first()],
    )),
  )
  grid(columns: (1fr, auto), align: horizon,
    marke(10mm, 13pt),
    box(stroke: (paint: black, thickness: 0.4mm), radius: 1.2mm, inset: (x: 2.5mm, y: 1.6mm), text(9pt, weight: "medium", "NUR FÜR DIE LEHRKRAFT")),
  )
  v(8mm)
  text(22pt, weight: "medium", "Anmeldecodes " + kopf.at("titel", default: ""))
  v(3mm)
  text(11.5pt, fill: grau, {
    if kopf.at("datum", default: none) != none { "Erstellt am " + kopf.datum }
    if kopf.at("gueltig", default: none) != none { "  ·  " + kopf.gueltig }
    "  ·  " + str(karten.len()) + (if karten.len() == 1 { " Kind" } else { " Kinder" })
  })
  v(6mm)
  table(
    columns: (11mm, 80mm, 1fr, 25mm),
    inset: (x: 2.5mm, y: 3.2mm),
    stroke: (x, y) => (bottom: (paint: if y == 0 { black } else { luma(175) }, thickness: if y == 0 { 0.5mm } else { 0.25mm })),
    align: (x, y) => (right, left, left, center).at(x) + horizon,
    table.header(
      ..("Nr.", "Name", "Code", "ausgegeben").map(t => text(11pt, t)),
    ),
    ..karten.enumerate().map(((i, k)) => (
      text(12pt, fill: grau, str(i + 1)),
      text(15pt, k.name),
      code-text(k.code, if lang(k.code) { 16pt } else { 18pt }),
      box(width: 5.5mm, height: 5.5mm, stroke: (paint: luma(60), thickness: 0.3mm), radius: 0.5mm),
    )).flatten(),
  )
}

// ---------------------------------------------------------------------------

#if layout == "uebersicht" {
  uebersicht()
} else if layout == "a5" {
  set page(paper: "a4", margin: 0pt)
  seiten(2, seite => {
    blatt-a5(seite.at(0))
    if seite.len() > 1 {
      place(top + left, dy: 148.5mm, line(length: 210mm, stroke: schnitt))
      place(top + left, dy: 148.5mm, blatt-a5(seite.at(1)))
    }
  })
} else if layout == "a6" {
  set page(paper: "a4", margin: 0pt)
  seiten(4, seite => grid(
    columns: (105mm, 105mm), rows: 148.5mm,
    stroke: schnitt,
    ..seite.map(karte-a6),
  ))
} else {
  set page(paper: "a4", margin: (x: (210mm - 2 * 95mm) / 2, y: (297mm - 5 * 55mm) / 2))
  seiten(10, seite => grid(
    columns: (95mm, 95mm), rows: 55mm,
    stroke: schnitt,
    ..seite.map(karte10),
  ))
}
