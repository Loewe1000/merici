// Gesprächsbogen (App-Name aus d.app) – eine Seite A4, Du-Form.
// Daten kommen ausschließlich aus JSON (Vertrag: gespraechsbogen-beispiel.json, erzeugt von server/export.ts talkSheetData).
// Der Server kopiert die Vorlage mit den Daten in ein eigenes Verzeichnis und ruft auf (server/export.ts compileTypst):
//   typst compile --root <dir> --font-path server/typst/fonts --ignore-system-fonts --input daten=daten.json <dir>/bogen.typ
// Austauschbar: weitere Vorlagen als server/typst/<name>.typ ablegen und mit GESPRAECHSBOGEN_VORLAGE=<name>.typ wählen.
#let d = json(sys.inputs.at("daten", default: "gespraechsbogen-beispiel.json"))
#let opt = d.optionen

// ---------- Farben der App (src/styles.css) ----------
#let ink = rgb("#1d2b2f")
#let muted = rgb("#5d6b6f")
#let line-c = rgb("#dde3e0")
#let ring = rgb("#9aa8a3")
#let green = rgb("#2b8c72")        // --accent
#let green-dk = rgb("#1f6f5a")     // --accent-strong, --lv-high
#let green-soft = rgb("#e2f3ed")   // --accent-soft
#let coral = rgb("#d85a30")        // --accent-2, --lv-low
#let coral-dk = rgb("#993c1d")     // --accent-2-strong
#let coral-soft = rgb("#faece7")   // --accent-2-soft
#let sand = rgb("#e2b448")         // --lv-mid
#let sand-dk = rgb("#8a5a00")      // --hint
#let sand-soft = rgb("#fff6dc")    // --hint-soft
#let lv-col = (coral, sand, green-dk) // leicht, mittel, schwer – wie die Stufen-Punkte der App

#set document(title: "Mein Lernstand in " + d.app.fach + ": " + d.schueler.name)
#set text(font: "Source Sans 3", size: 9.6pt, fill: ink, lang: "de", number-type: "lining")
#set par(leading: 0.45em, spacing: 0.6em)
#set page(
  paper: "a4",
  margin: (x: 13mm, top: 15mm, bottom: 12mm),
  background: place(top, rect(width: 100%, height: 5mm, fill: green)),
  footer: context align(right, text(7.8pt, fill: muted)[
    #d.schueler.name · #d.schueler.klasse #h(2mm) Zeitraum #d.zeitraum.kurz #h(2mm) Stand #d.stand
  ]),
)

// ---------- Bausteine ----------
#let r = 2.5mm
#let small(body, c: muted) = text(8pt, fill: c, body)

// Stufen-Glyphe: drei Balken, unten leicht, Mitte mittel, oben schwer.
// geschafft = voll, geübt = halb gefüllt, offen = leer. Im Graustufendruck: voll / halb / leer.
#let bar(state, c, w, h) = box(width: w, height: h, radius: 0.3mm, clip: true,
  stroke: if state == "offen" { 0.5pt + ring } else { 0.5pt + c },
  fill: if state == "geschafft" { c } else { white },
  if state == "geuebt" { place(left, box(width: 50%, height: 100%, fill: c)) })
#let lv3(stufen, w: 3.6mm, h: 0.95mm, gap: 0.45mm) = box(baseline: 0.5mm, stack(dir: btt, spacing: gap,
  ..range(3).map(i => bar(stufen.at(i), lv-col.at(i), w, h))))

#let status-pill(s) = {
  let (lab, f, c, st) = if s == "sicher" { ("sicher", green-dk, white, none) }
    else if s == "weg" { ("auf dem Weg", sand, ink, none) }
    else if s == "schwierig" { ("noch schwierig", white, rgb("#993c1d"), 0.8pt + rgb("#993c1d")) }
    else { ("noch nicht geübt", white, muted, (paint: ring, dash: "dashed", thickness: 0.8pt)) }
  box(fill: f, stroke: st, radius: 99pt, inset: (x: 2.2mm, y: 0.8mm), text(8pt, weight: "bold", fill: c, lab))
}

// Abschnittskopf: farbige Nummer + Titel + Akzentlinie
#let head(n, title, c, aside: none) = block(above: 0mm, below: 2mm, {
  grid(columns: (auto, 1fr, auto), column-gutter: 2.2mm, align: horizon,
    box(width: 5.6mm, height: 5.6mm, radius: 50%, fill: c, align(center + horizon, text(8.5pt, weight: "bold", fill: white, str(n)))),
    text(11.5pt, weight: "bold", fill: c.darken(15%), title),
    if aside != none { small(aside) })
  v(-1.2mm)
  line(length: 100%, stroke: 0.9pt + c.lighten(55%))
})
#let sec(body) = block(width: 100%, below: 4.4mm, breakable: false, body)

#let arrow-up = box(baseline: 0.2mm, height: 2.6mm, width: 2.8mm, curve(stroke: (paint: green, thickness: 1pt, cap: "round", join: "round"),
  curve.move((0mm, 2.4mm)), curve.line((1mm, 1.2mm)), curve.line((1.6mm, 1.8mm)), curve.line((2.7mm, 0.3mm)),
  curve.move((1.7mm, 0.3mm)), curve.line((2.7mm, 0.3mm)), curve.line((2.7mm, 1.3mm))))

// ---------- Kopf ----------
#grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
  [
    #box(width: 4mm, height: 4mm, radius: 1mm, fill: green, align(center + horizon, text(7.5pt, weight: "bold", fill: white)[M]))
    #h(1mm) #text(8.5pt, weight: "bold", fill: green-dk)[#d.app.name]
    #v(-1mm)
    #text(19pt, weight: "bold", fill: green-dk)[Mein Lernstand in #d.app.fach]
    #v(-2.5mm)
    #text(10.5pt)[*#d.schueler.name* · Klasse #d.schueler.klasse · #d.zeitraum.text]
  ],
  text(9pt, fill: muted)[Gespräch am #box(width: 32mm, stroke: (bottom: 0.6pt + muted))[#h(1mm)]],
)
#v(1mm)
#line(length: 100%, stroke: 1.4pt + green-dk)
#v(2mm)

// ---------- 1 Das hast du geleistet ----------
#if opt.geleistet {
  let g = d.geleistet
  let tile(big, unit, lab, bg, c) = box(width: 100%, height: 19mm, fill: bg, radius: r, inset: (x: 2.6mm, y: 2.2mm), align(top + left, {
    text(16pt, weight: "bold", fill: c, big); if unit != none { text(9.5pt, weight: "semibold", fill: c, " " + unit) }
    v(0.2mm); text(8.3pt, fill: ink.lighten(15%), lab)
  }))
  let tiles = grid(columns: (1fr,) * 4, column-gutter: 2.2mm,
    tile(str(g.tage), "Tage", [an denen du geübt hast], green-soft, green-dk),
    tile(str(g.aufgaben), none, [Aufgaben bearbeitet, #g.freiwillig davon freiwillig], sand-soft, sand-dk),
    tile(str(g.hausaufgaben.erledigt), "von " + str(g.hausaufgaben.faellig), [Hausaufgaben erledigt#if g.hausaufgaben.laufend > 0 [, eine läuft noch]], green-soft, green-dk),
    box(width: 100%, height: 19mm, fill: green-dk, radius: r, inset: (x: 2.6mm, y: 2.2mm), align(top + left, {
      text(16pt, weight: "bold", fill: white, str(g.sicher)); v(0.2mm)
      text(8.3pt, fill: white)[Übungen sicher#if g.sicherSchwer > 0 [, #g.sicherSchwer davon sogar auf schwer]]
    })),
  )
  let weeks = if opt.wochen {
    let w = d.wochen
    let mx = calc.max(..w.map(x => x.hausaufgabe + x.freiwillig))
    let hmax = 13mm
    let col(x) = {
      let n = x.hausaufgabe + x.freiwillig
      stack(dir: ttb, spacing: 0.5mm,
        align(center, text(6.8pt, fill: muted, if n > 0 { str(n) } else { " " })),
        stack(dir: ttb,
          box(width: 5.4mm, height: hmax * x.freiwillig / mx, fill: sand, radius: (top: if x.freiwillig > 0 { 0.8mm } else { 0mm })),
          box(width: 5.4mm, height: hmax * x.hausaufgabe / mx, fill: green, radius: (top: if x.freiwillig == 0 { 0.8mm } else { 0mm })),
        ))
    }
    box({
      small[Aufgaben je Woche (ab Montag)]
      v(0.4mm)
      block(stroke: (bottom: 0.6pt + muted), grid(columns: w.len(), column-gutter: 1.6mm, align: center + bottom, ..w.map(col)))
      v(-1.2mm)
      grid(columns: (5.4mm,) * w.len(), column-gutter: 1.6mm, align: center, ..w.map(x => text(6.6pt, fill: muted, x.montag)))
      v(-0.6mm)
      text(7pt, fill: muted)[#box(width: 2.2mm, height: 2.2mm, fill: green, radius: 0.4mm) Hausaufgabe #h(1.5mm) #box(width: 2.2mm, height: 2.2mm, fill: sand, radius: 0.4mm) freiwillig]
    })
  }
  sec({
    head(1, "Das hast du geleistet", green)
    grid(columns: if weeks != none { (1fr, auto) } else { (1fr,) }, column-gutter: 5mm, align: bottom, tiles, weeks)
    if opt.hausaufgabenEinzeln {
      v(1.5mm)
      grid(columns: (1fr, auto, 1fr, auto), column-gutter: (2mm, 6mm, 2mm), row-gutter: 1.6mm,
        ..d.hausaufgaben.map(h => (text(8.3pt, h.titel), small[bis #h.bis · #h.stand])).flatten())
    }
  })
}

// ---------- 2 Deine Kapitel ----------
#let kapitel = d.kapitel.filter(k => k.zeigen)
#if opt.kapitel and kapitel.len() > 0 {
  let legend = text(7.8pt, fill: muted, {
    lv3(("geschafft", "geschafft", "offen"), w: 4.4mm, h: 1.2mm, gap: 0.55mm)
    h(1.2mm); [Stufen: unten #text(fill: coral-dk)[leicht], Mitte #text(fill: sand-dk)[mittel], oben #text(fill: green-dk)[schwer]]
    h(4mm); lv3(("geschafft",) * 3); h(1mm); [sicher]
    h(3.5mm); lv3(("geuebt",) * 3); h(1mm); [geübt]
    h(3.5mm); lv3(("offen",) * 3); h(1mm); [noch nicht geübt]
    h(4mm); [*Sicher* = auf mittel oder schwer 8 der letzten 10 Aufgaben ohne Lösungsweg, oder die letzte Runde dort mit mindestens 5 Aufgaben zu mindestens 80 %]
    if opt.zahlenAnStufen { linebreak(); [Zahlen: Anteil ohne Lösungsweg in %, leicht · mittel · schwer] }
  })
  let row(u) = block(breakable: false, above: 0mm, below: 1.35mm, grid(columns: (auto, 1fr, auto, auto), column-gutter: 1.8mm, align: horizon,
    lv3(u.stufen),
    text(8.8pt, u.titel),
    if u.at("besser", default: false) { text(7.6pt, weight: "bold", fill: green)[#arrow-up besser] },
    if opt.zahlenAnStufen { text(7pt, fill: muted, u.ohneLoesungsweg.map(p => if p == none { "–" } else { str(p) }).join(" · ")) },
  ))
  let chap(k) = {
    let alle = k.abschnitte.map(a => a.uebungen).flatten()
    let sicher = alle.filter(u => u.stufen.at(1) == "geschafft" or u.stufen.at(2) == "geschafft").len()
    let accent = if k.status == "sicher" { green-dk } else if k.status == "weg" { sand } else { ring }
    block(width: 100%, breakable: false, below: 2mm, stroke: (left: 2.2mm + accent, rest: 0.6pt + line-c), radius: r, inset: (left: 4mm, right: 3mm, y: 2.2mm), {
      grid(columns: (1fr, auto), align: horizon,
        text(10pt)[#text(fill: muted, weight: "semibold")[Kapitel #k.nummer] #h(0.6mm) *#k.titel*],
        {
          text(8.8pt)[*#sicher* von #alle.len() Übungen sicher]
          h(2mm)
          box(baseline: 0.4mm, stack(dir: ltr, spacing: 0.5mm, ..alle.map(u => {
            let ok = u.stufen.at(1) == "geschafft" or u.stufen.at(2) == "geschafft"
            box(width: 2.2mm, height: 2.8mm, radius: 0.4mm, fill: if ok { green-dk } else { white }, stroke: 0.5pt + if ok { green-dk } else { ring })
          })))
          h(2mm)
          status-pill(k.status)
        })
      if opt.einzelneUebungen {
        v(0.6mm)
        // zwei Spalten, nach Zeilen ausgeglichen (Abschnittstitel zählen 0,8 Zeilen, stehen nie allein am Spaltenende)
        let items = ()
        for a in k.abschnitte { items.push(("h", a.titel)); for u in a.uebungen { items.push(("u", u)) } }
        let wt(it) = if it.at(0) == "h" { 0.8 } else { 1 }
        let total = items.map(wt).sum()
        let (acc, cut) = (0, items.len())
        for (i, it) in items.enumerate() { acc += wt(it); if acc >= total / 2 { cut = i + 1; break } }
        if cut > 0 and items.at(cut - 1).at(0) == "h" { cut -= 1 }
        let render(part) = for it in part {
          if it.at(0) == "h" { block(above: 2mm, below: 1mm, text(7.4pt, weight: "bold", fill: green-dk, tracking: 0.04em, upper(it.at(1)))) }
          else { row(it.at(1)) }
        }
        grid(columns: (1fr, 1fr), column-gutter: 6mm, render(items.slice(0, cut)), render(items.slice(cut)))
      }
    })
  }
  sec({
    head(2, "Deine Kapitel", green-dk)
    v(-0.6mm)
    legend
    v(1.2mm)
    for k in kapitel { chap(k) }
  })
}

// ---------- 3 Da bist du besser geworden ----------
#if opt.besser and d.besser.len() > 0 {
  let sq(k, n) = box(baseline: 0.3mm, stack(dir: ltr, spacing: 0.6mm, ..range(n).map(i =>
    box(width: 2.8mm, height: 2.8mm, radius: 0.5mm, fill: if i < k { green } else { white }, stroke: 0.5pt + if i < k { green } else { ring }))))
  let card(b) = box(width: 100%, height: 100%, fill: green-soft, radius: r, inset: (x: 2.6mm, y: 2.2mm), {
    text(8.8pt, weight: "bold", b.titel); linebreak()
    small[Stufe #b.stufe]
    v(0.8mm)
    grid(columns: (auto, auto, auto), column-gutter: 1.8mm, row-gutter: 1.2mm, align: horizon,
      small(b.vorher.datum), sq(b.vorher.richtig, b.vorher.von), text(8pt)[#b.vorher.richtig von #b.vorher.von],
      small(b.jetzt.datum), sq(b.jetzt.richtig, b.jetzt.von), text(8pt, weight: "bold", fill: green-dk)[#b.jetzt.richtig von #b.jetzt.von],
    )
  })
  sec({
    head(3, "Da bist du besser geworden", green, aside: [Kästchen: gleich im ersten Versuch richtig])
    grid(columns: (1fr,) * 3, column-gutter: 2.2mm, rows: 21mm, ..d.besser.slice(0, calc.min(3, d.besser.len())).map(card))
  })
}

// ---------- 4 Das könntest du noch üben ----------
#if opt.nochUeben and d.nochUeben.uebungen.len() > 0 {
  let card(u) = box(width: 100%, height: 100%, fill: coral-soft, radius: r, stroke: (paint: coral, thickness: 0.7pt, dash: "dashed"), inset: (x: 2.6mm, y: 2.2mm),
    grid(columns: (auto, 1fr), column-gutter: 2.2mm,
      lv3(u.stufen, w: 4.4mm, h: 1.2mm, gap: 0.55mm),
      { text(8.8pt, weight: "bold", u.titel); linebreak(); text(7.9pt, fill: coral-dk, u.tipp) }))
  sec({
    head(4, "Das könntest du noch üben", coral, aside: d.nochUeben.at("hinweis", default: none))
    grid(columns: (1fr,) * 3, column-gutter: 2.2mm, rows: 15mm, ..d.nochUeben.uebungen.slice(0, calc.min(3, d.nochUeben.uebungen.len())).map(card))
  })
}

// ---------- 5 Das nehmen wir uns vor ----------
#if opt.ziele {
  let lc = sand-dk.lighten(35%)
  let goal = grid(columns: (4.6mm, 1fr, 30mm), column-gutter: 2.5mm, align: bottom,
    box(width: 4.6mm, height: 4.6mm, radius: 1mm, stroke: 0.9pt + sand-dk, fill: white),
    box(width: 100%, height: 7.5mm, stroke: (bottom: 0.7pt + lc)),
    box(width: 100%, height: 7.5mm, stroke: (bottom: 0.7pt + lc), inset: (bottom: 1mm), align(bottom + left, small[bis])),
  )
  sec({
    head(5, "Das nehmen wir uns vor", sand-dk)
    block(width: 100%, fill: sand-soft, radius: r, inset: (x: 3mm, top: 0.5mm, bottom: 3mm), {
      for i in range(opt.at("zieleAnzahl", default: 2)) { goal; v(1mm) }
      if opt.unterschriften {
        v(6mm)
        grid(columns: (1fr,) * 3, column-gutter: 7mm,
          ..(d.schueler.vorname, "Erziehungsberechtigte", "Lehrkraft").map(s =>
            box(width: 100%, stroke: (top: 0.7pt + lc), inset: (top: 1mm), small(s))))
      }
    })
  })
}
