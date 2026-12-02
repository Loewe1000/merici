// Lernstand einer Klasse als PDF (A4 quer), Daten aus server/export-class.ts (classExportData).
// Seite 1: Jetzt wichtig + Kapitel mit „Kinder je Stand“. Danach je Kapitel das Raster (Kinder × Übungen),
// zuletzt die Kinder (Stand je Kapitel, Hausaufgaben). Dieselben vier Stände wie in der App, immer mit Symbol:
// ✓ sicher · ◐ auf dem Weg · ! noch schwierig · ○ noch nicht geübt. Auch in Schwarz-Weiß lesbar: die Balken haben
// je Stand ein eigenes Muster (voll · schräg gestreift · Gitter · leer), alle Texte mindestens 9 pt.
// Die Legende steht einmal in der Fußzeile jeder Seite.
//   typst compile klasse.typ --input daten=daten.json
#let d = json(sys.inputs.at("daten", default: "daten.json"))

// ---------- Farben der App (src/styles.css) ----------
#let ink = rgb("#1d2b2f")
#let muted = rgb("#5d6b6f")
#let hair = rgb("#dde3e0")
#let soft = rgb("#eef1ef")
#let ring = rgb("#9aa8a3")
#let green = rgb("#1f6f5a")
#let sand = rgb("#e2b448")
#let sand-dk = rgb("#a07a1c")
#let coral = rgb("#d85a30")
#let coral-dk = rgb("#a8401f")

#set document(title: "Lernstand Klasse " + d.klasse)
#set text(font: "Source Sans 3", size: 10pt, fill: ink, lang: "de", number-type: "lining")
#set par(leading: 0.5em, spacing: 0.7em)

// ---------- Symbole ----------
#let sym(s, size: 3.6mm) = {
  let r = size / 2
  if s == "sicher" {
    box(width: size, height: size, baseline: 18%, {
      place(circle(radius: r, fill: green))
      place(line(start: (size * 0.27, size * 0.52), end: (size * 0.44, size * 0.68), stroke: (paint: white, thickness: size * 0.12, cap: "round")))
      place(line(start: (size * 0.44, size * 0.68), end: (size * 0.74, size * 0.34), stroke: (paint: white, thickness: size * 0.12, cap: "round")))
    })
  } else if s == "weg" {
    box(width: size, height: size, baseline: 18%, {
      place(circle(radius: r - size * 0.04, stroke: size * 0.08 + sand-dk))
      place(dx: r, box(width: r, height: size, clip: true, place(dx: -r, circle(radius: r, fill: sand-dk))))
    })
  } else if s == "hilfe" {
    box(width: size, height: size, baseline: 18%, {
      place(circle(radius: r, fill: coral))
      place(line(start: (r, size * 0.22), end: (r, size * 0.58), stroke: (paint: white, thickness: size * 0.14, cap: "round")))
      place(dx: r - size * 0.08, dy: size * 0.68, circle(radius: size * 0.08, fill: white))
    })
  } else {
    box(width: size, height: size, baseline: 18%, circle(radius: r - size * 0.05, stroke: (paint: ring, thickness: size * 0.09, dash: "densely-dashed")))
  }
}
// Füllung je Stand für Balken: Farbe UND Muster, damit die Stände auch im Schwarz-Weiß-Druck auseinanderfallen
#let streifen(fg, bg) = tiling(size: (2.2mm, 2.2mm), {
  place(rect(width: 100%, height: 100%, fill: bg, stroke: none))
  place(line(start: (0mm, 2.2mm), end: (2.2mm, 0mm), stroke: 0.8pt + fg))
  place(line(start: (-0.2mm, 0.2mm), end: (0.2mm, -0.2mm), stroke: 0.8pt + fg))
  place(line(start: (2.0mm, 2.4mm), end: (2.4mm, 2.0mm), stroke: 0.8pt + fg))
})
#let gitter(fg, bg) = tiling(size: (1.6mm, 1.6mm), {
  place(rect(width: 100%, height: 100%, fill: bg, stroke: none))
  place(line(start: (0mm, 0.8mm), end: (1.6mm, 0.8mm), stroke: 0.8pt + fg))
  place(line(start: (0.8mm, 0mm), end: (0.8mm, 1.6mm), stroke: 0.8pt + fg))
})
#let farbe(s) = if s == "sicher" { green } else if s == "weg" { streifen(sand-dk, sand.lighten(35%)) } else if s == "hilfe" { gitter(coral-dk, coral.lighten(70%)) } else { white }
#let muster-box(s, w, h, rechts: true) = box(width: w, height: h, fill: farbe(s),
  stroke: (top: 0.5pt + ink, bottom: 0.5pt + ink, left: 0.5pt + ink, right: if rechts { 0.5pt + ink } else { 0.5pt + ink }))
#let stand(s) = [#sym(s) #h(0.6mm) #d.woerter.at(s)]

// Stufenpunkte l · m · s: gefüllt = auf dieser Stufe sicher
#let punkte(stufen, sicher, size: 1.6mm) = stack(dir: ltr, spacing: 0.7mm,
  ..stufen.map(l => circle(radius: size / 2, fill: if sicher.contains(l) { green } else { none }, stroke: if sicher.contains(l) { none } else { 0.5pt + ring })))

// Kinder je Stand als Balken + Zahlen
#let kinderbalken(k, breite: 60mm, hoehe: 3.4mm) = {
  let gesamt = k.sicher + k.weg + k.hilfe + k.offen
  let teile = ("sicher", "weg", "hilfe", "offen").filter(s => k.at(s) > 0)
  stack(dir: ttb, spacing: 1.2mm,
    box(width: breite, height: hoehe, radius: 1mm, clip: true, fill: soft, stroke: 0.5pt + ink,
      stack(dir: ltr, ..teile.map(s => box(width: breite * k.at(s) / calc.max(gesamt, 1), height: hoehe, fill: farbe(s), stroke: (right: 0.5pt + ink))))),
    text(9pt, stack(dir: ltr, spacing: 2.5mm, ..("sicher", "weg", "hilfe", "offen").map(s =>
      text(fill: if k.at(s) == 0 { muted } else { ink }, [#sym(s, size: 2.8mm)#h(0.5mm)*#k.at(s)*]))))
  )
}

// Legende: einmal, klein in der Fußzeile jeder Seite (Muster = Balken, Symbol = Raster und Listen)
#let legende-zeile = text(9pt, fill: muted, {
  for s in ("sicher", "weg", "hilfe", "offen") [#box(baseline: 0.2mm, muster-box(s, 6mm, 2.6mm, rechts: true)) #sym(s, size: 3mm) #d.woerter.at(s) #h(3.5mm)]
  [#box(baseline: -0.3mm, punkte((1, 2, 3), (1, 2))) #h(0.8mm) Stufen leicht · mittel · schwer (gefüllt = sicher)]
})

#set page(
  paper: "a4", flipped: true,
  margin: (x: 12mm, top: 12mm, bottom: 19mm),
  footer-descent: 3mm,
  footer: context {
    legende-zeile
    v(-1mm)
    text(9pt, fill: muted)[#d.app.name · Klasse #d.klasse #h(1fr) Übungsdaten, keine Leistungsbewertung · vertraulich #h(4mm) Seite #counter(page).display() von #counter(page).final().first()]
  },
)

#let titel(body) = block(below: 3mm, width: 100%, {
  text(15pt, weight: "bold", fill: green, body)
  v(-1.8mm)
  line(length: 100%, stroke: 0.8pt + green.lighten(55%))
})

// ---------- Kopf ----------
#grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
  [
    #text(9pt, fill: muted)[#d.app.name · Lernstand]
    #v(-2mm)
    #text(24pt, weight: "bold")[Klasse #d.klasse]
  ],
  text(10pt)[#d.zeitraum \ #text(fill: muted)[Stand #d.stand#if d.pseudo [ · Namen als Nummern]]])
#v(-1mm)
#line(length: 100%, stroke: 1.2pt + green)
#v(3mm)

// ---------- Seite 1: Jetzt wichtig + Kapitel ----------
#let w = d.wichtig
#grid(columns: (95mm, 1fr), column-gutter: 8mm,
  [
    #titel[Jetzt wichtig]
    #if w.probleme.len() == 0 and w.nachfragen.len() == 0 and w.loben.len() == 0 [
      #text(fill: muted)[Gerade nichts Dringendes.]
    ]
    #if w.probleme.len() > 0 {
      text(10pt, weight: "bold")[Häufige Fehler]
      v(1mm)
    }
    #for p in w.probleme.slice(0, calc.min(4, w.probleme.len())) {
      block(below: 2.2mm, grid(columns: (5mm, 1fr), column-gutter: 1.5mm, sym("hilfe", size: 3.4mm),
        [*#p.titel* \ #text(9pt, fill: muted)[#p.ort · #p.warum]]))
    }
    #if w.probleme.len() > 4 {
      text(9pt, fill: muted)[und #(w.probleme.len() - 4) weitere]
      v(2mm)
    }
    #if w.nachfragen.len() > 0 {
      block(below: 2.2mm, grid(columns: (5mm, 1fr), column-gutter: 1.5mm, sym("offen", size: 3.4mm),
        [*Lange nicht geübt: #w.nachfragen.len()* \ #text(9pt, fill: muted)[#w.nachfragen.map(n => n.name + " (" + n.text + ")").join(", ")]]))
    }
    #if w.loben.len() > 0 {
      block(below: 2.2mm, grid(columns: (5mm, 1fr), column-gutter: 1.5mm, sym("sicher", size: 3.4mm),
        [*Lob passt: #w.loben.len()* \ #text(9pt, fill: muted)[#w.loben.map(n => n.name).join(", ")]]))
    }
    #v(1mm)
    #text(9pt)[Letzte Woche (KW #w.kw) haben *#w.geuebt von #w.schueler* Schüler:innen geübt.]
  ],
  [
    #titel[Kapitel: Schüler:innen je Stand]
    #table(
      columns: (1fr, 66mm),
      stroke: (x, y) => (top: if y > 0 { 0.5pt + hair } else { none }),
      inset: (x: 1.5mm, y: 1.6mm),
      align: (left + horizon, left + horizon),
      table.header(text(9pt, fill: muted, weight: "bold")[Kapitel · Abschnitt], text(9pt, fill: muted, weight: "bold")[Schüler:innen je Stand]),
      ..d.kapitel.map(k => (
        [*#k.nummer · #k.titel* \ #text(9pt, fill: muted)[#k.verteilt Übungen verteilt]],
        kinderbalken(k.kinder, breite: 62mm),
        ..k.abschnitte.map(a => (
          pad(left: 4mm, text(9.5pt)[#a.nummer #a.titel]),
          kinderbalken(a.kinder, breite: 62mm, hoehe: 2.6mm),
        )).flatten(),
      )).flatten()
    )
  ])

// Abschnitte als zusammenhängende Spaltengruppen (Überschrift über alle ihre Übungen)
#let gruppen(uebungen) = {
  let out = ()
  for u in uebungen {
    if out.len() > 0 and out.last().titel == u.abschnitt { out.last().n += 1 } else { out.push((titel: u.abschnitt, n: 1)) }
  }
  out
}

// ---------- Raster je Kapitel ----------
#for r in d.raster {
  pagebreak()
  titel[Kapitel #r.nummer · #r.titel]
  let n = r.uebungen.len()
  let spalte = calc.min(16mm, (273mm - 34mm) / calc.max(n, 1))
  table(
    columns: (34mm, ..range(n).map(_ => spalte)),
    stroke: (x, y) => (
      top: if y > 1 { 0.4pt + hair } else { none },
      left: if x > 0 and (x == 1 or r.uebungen.at(x - 1).abschnitt != r.uebungen.at(x - 2).abschnitt) { 0.6pt + hair } else { none },
    ),
    inset: (x: 0.8mm, y: 1.1mm),
    align: (x, y) => if x == 0 { left + horizon } else { center + horizon },
    table.header(
      text(9pt, fill: muted, weight: "bold")[Abschnitt],
      ..gruppen(r.uebungen).map(g => table.cell(colspan: g.n, align: left + bottom, text(9pt, fill: muted, weight: "bold", if g.n == 1 { g.titel.split(" ").first() } else { g.titel }))),
      align(left + bottom, text(9pt, fill: muted, weight: "bold")[Schüler:in]),
      ..r.uebungen.map(u => align(left + bottom, rotate(-90deg, reflow: true, box(width: 46mm, text(9pt, hyphenate: false, u.titel))))),
    ),
    ..r.kinder.map(k => (
      [*#k.name* \ #text(9pt, fill: muted)[#d.woerter.at(k.stand)]],
      ..k.zellen.enumerate().map(((i, z)) => stack(dir: ttb, spacing: 0.9mm, align(center, sym(z.s, size: 3.8mm)),
        if z.s != "offen" { align(center, punkte(r.uebungen.at(i).stufen, z.sicher, size: 1.4mm)) } else { v(1.4mm) })),
    )).flatten(),
    table.hline(stroke: 0.8pt + ring),
    text(9pt, weight: "bold")[sicher / geübt],
    ..r.uebungen.map(u => text(9pt)[*#u.kinder.sicher* / #(u.kinder.sicher + u.kinder.weg + u.kinder.hilfe)#if u.kinder.hilfe > 0 [ \ #text(fill: coral-dk)[#u.kinder.hilfe schwierig]]]),
  )
}

// ---------- Kinder ----------
#pagebreak()
#titel[Schüler:innen: Stand je Kapitel und Hausaufgaben]
#let kaps = if d.kinder.len() > 0 { d.kinder.first().kapitel.map(k => k.nummer) } else { () }
#table(
  columns: (34mm, 26mm, ..kaps.map(_ => 1fr), 34mm),
  stroke: (x, y) => (top: if y > 0 { 0.4pt + hair } else { none }),
  inset: (x: 1.2mm, y: 1.5mm),
  align: (x, y) => left + horizon,
  table.header(
    text(9pt, fill: muted, weight: "bold")[Name],
    text(9pt, fill: muted, weight: "bold")[Zuletzt],
    ..kaps.map(n => text(9pt, fill: muted, weight: "bold")[Kapitel #n]),
    text(9pt, fill: muted, weight: "bold")[Hausaufgaben \ #text(weight: "regular")[pünktlich · später · versäumt]],
  ),
  ..d.kinder.map(k => (
    [*#k.name*],
    text(9pt, fill: muted)[#if k.nieAngemeldet [nie angemeldet] else if k.zuletzt == none [–] else [#k.zuletzt]],
    ..k.kapitel.map(c => if c.geuebt == 0 { text(9pt, fill: muted)[noch nicht geübt] } else {
      [#sym(c.stand, size: 3.2mm) #h(0.5mm) #text(9pt)[*#c.sicher* / #c.geuebt sicher #text(fill: muted)[· #c.aufgaben Aufg.]]]
    }),
    text(9pt)[#text(fill: green)[*#k.ha.puenktlich*] · #k.ha.spaeter · #text(fill: if k.ha.versaeumt > 0 { coral-dk } else { ink })[*#k.ha.versaeumt*]#if k.ha.laufend > 0 [ #text(fill: muted)[(#k.ha.laufend laufen)]]],
  )).flatten()
)
#v(2mm)
#text(9pt, fill: muted)[„x/y sicher“: sichere von den geübten Übungen im Kapitel. Aufg. = bearbeitete Aufgaben im Zeitraum. #d.at("sicherText", default: "")]
