// Karten zum Ausschneiden für Anmelde- und Einladungscodes (kern/server/code-cards.ts). A4 hoch, je Seite 2 × 5 Karten
// à 95 × 55 mm mit gestrichelten Schnittkanten, QR-Code 30 mm (Ruhezone im SVG), nur Schwarz auf Weiß.
// Daten (--input daten=daten.json): { karten: [{ name, zeile, hinweis, code, gueltig, qr }] }, qr ist ein SVG als Text.
// Alle Werte kommen als Text in die Vorlage, nie als Markup.

#let daten = json(sys.inputs.daten)
#let breite = 95mm
#let hoehe = 55mm
#let schnitt = (paint: black, thickness: 0.3mm, dash: "dashed")

#set page(paper: "a4", margin: (x: (210mm - 2 * breite) / 2, y: (297mm - 5 * hoehe) / 2))
#set text(font: "Fira Sans", size: 9pt, lang: "de", hyphenate: false)
#set par(leading: 0.35em, spacing: 0pt)

#let karte(k) = block(width: breite, height: hoehe, inset: 4mm, clip: true, {
  grid(
    columns: (1fr, 30mm), rows: (30mm, 1fr), column-gutter: 4mm, row-gutter: 2mm,
    // links: Name, Klasse, Hinweis (unten bündig zum QR-Code)
    grid(
      rows: (auto, auto, 1fr), row-gutter: 1mm,
      text(11.5pt, weight: "medium", k.name),
      text(9pt, k.zeile),
      align(bottom, text(6.6pt, k.hinweis)),
    ),
    image(bytes(k.qr), format: "svg", width: 30mm, height: 30mm),
    grid.cell(colspan: 2, align(center + horizon, stack(
      spacing: 1.6mm,
      text(19pt, weight: "medium", tracking: 0.08em, number-width: "tabular", k.code),
      text(6.8pt, k.gueltig),
    ))),
  )
})

#let karten = daten.karten
#for start in range(0, karten.len(), step: 10) {
  if start > 0 { pagebreak() }
  let seite = karten.slice(start, calc.min(start + 10, karten.len()))
  grid(
    columns: (breite, breite), rows: hoehe,
    stroke: schnitt,
    ..seite.map(karte),
  )
}
