// Gesprächsbogen für alle Apps (Name und Fach aus d.app; gemeinsame Vorlage im Kern, die Daten baut talkSheetData der App) – idealer Entwurf (nach Kritik von Kind, Elternteil, Lehrkraft)
// Eine Seite A4, Du-Form. Fünf Blöcke: Geleistet · Deine Kapitel (Abschnitte als Balken) ·
// Besser geworden | Als Nächstes · Ziele mit Unterschriften. Einzige echte Grafik: die Abschnitts-Balken
// (dazu optional eine kleine Wochenleiste im Geleistet-Block).
//   typst compile gespraechsbogen-ideal.typ --input daten=gespraechsbogen-ideal-daten/standard.json
// Schrift nur Source Sans 3 – je App in server/typst/fonts (--ignore-system-fonts). Vertrag der Daten: gespraechsbogen-beispiel.json (daneben).
// Die Daten-Dateien erzeugt gespraechsbogen-ideal-build.sh aus gespraechsbogen-beispiel.json
// (gleiches Schema, nur andere Werte unter `optionen`, `kapitel[].zeigen` bzw. anderer Zeitraum).
#let d = json(sys.inputs.at("daten", default: "gespraechsbogen-beispiel.json"))
#let opt = d.optionen
#let o(k, dflt: false) = opt.at(k, default: dflt)

// ---------- Farben der App (src/styles.css) ----------
#let ink = rgb("#1d2b2f")          // --ink
#let muted = rgb("#5d6b6f")        // --muted
#let hair = rgb("#dde3e0")         // --line
#let ring = rgb("#9aa8a3")         // --lv-ring
#let green = rgb("#2b8c72")        // --accent
#let green-dk = rgb("#1f6f5a")     // --accent-strong / --lv-high
#let green-soft = rgb("#e2f3ed")   // --accent-soft
#let green-mid = rgb("#9fd0bf")    // Zwischenton für „geübt“ (hell, in Graustufen deutlich heller als „sicher“)
#let coral-dk = rgb("#993c1d")     // --accent-2-strong
#let coral-soft = rgb("#faece7")   // --accent-2-soft
#let sand = rgb("#e2b448")         // --lv-mid
#let sand-dk = rgb("#8a5a00")      // --hint
// Wochensäulen wie in der App: Hausaufgabe Grün, freiwillig hellgrün (Koralle nur für Stand und Fehler)
#let chart = rgb("#2b8c72")
#let chart-lt = rgb("#a9d8c8")

#set document(title: "Mein Lernstand in " + d.app.fach + ": " + d.schueler.name)
#set text(font: "Source Sans 3", size: 11.5pt, fill: ink, lang: "de", number-type: "lining")
#set par(leading: 0.55em, spacing: 0.8em)
#let dicht-seite = (opt.at("einzelneUebungen", default: false) and opt.at("kapitel", default: false)) or (opt.at("haeufigeFehler", default: true) and d.at("haeufigeFehler", default: ()).len() > 0)
#set page(
  paper: "a4",
  margin: (x: 18mm, top: if dicht-seite { 14mm } else { 16mm }, bottom: if dicht-seite { 13mm } else { 15mm }),
  footer: context text(8.5pt, fill: muted)[#d.schueler.name · Klasse #d.schueler.klasse #h(4mm) Zeitraum #d.zeitraum.kurz #h(4mm) Stand #d.stand],
)

// ---------- Bausteine ----------
#let titel(body, farbe: green-dk, rechts: none) = block(above: 0mm, below: 3mm, width: 100%, {
  grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
    text(14pt, weight: "bold", fill: farbe, body),
    if rechts != none { text(9.5pt, fill: muted, rechts) })
  v(-1.6mm)
  line(length: 100%, stroke: 0.8pt + farbe.lighten(60%))
})
// Mit einzelnen Übungen wird der Bogen dichter gesetzt, damit er auf eine Seite passt.
// Häufige Fehler (höchstens 2, mit Beispielaufgabe und Regel; Daten vom Server, nie die Eingabe des Kindes): macht den Bogen dichter.
#let fehler = if o("haeufigeFehler", dflt: true) { d.at("haeufigeFehler", default: ()).slice(0, calc.min(2, d.at("haeufigeFehler", default: ()).len())) } else { () }
#let dicht = (o("einzelneUebungen") and o("kapitel")) or fehler.len() > 0
#let luft = [#v(if dicht { 3mm } else { 5mm }) #v(1fr)]

// Zustand einer Übung: kommt vom Server (dieselbe Regel wie in der App); sonst aus den Stufen abgeleitet.
#let zustand(u) = {
  let z = u.at("zustand", default: none)
  if z != none { z }
  else if u.stufen.at(1) == "geschafft" or u.stufen.at(2) == "geschafft" { "sicher" }
  else if u.stufen.at(0) == "geschafft" { "leicht" }
  else if u.stufen.any(s => s != "offen") { "geuebt" } else { "offen" }
}

// Ein Feld je Übung: dunkel = sicher, hell = auf dem Weg, Koralle mit ! = noch schwierig, gestrichelt = noch nicht geübt.
// „auf leicht geschafft“ ist KEIN eigener Stand, sondern eine Abstufung von „auf dem Weg“: gleiche helle Farbe,
// unteres Drittel dunkel (wie die unterste Stufe in der Stufen-Glyphe). In Graustufen: voll / hell mit Fuß / hell / leer.
#let halb = gradient.linear(dir: ttb, (green-mid, 0%), (green-mid, 60%), (green-dk, 60%), (green-dk, 100%))
#let feld(z, w: 8.5mm, h: 4.6mm) = box(width: w, height: h, radius: 1mm,
  fill: if z == "sicher" { green-dk } else if z == "leicht" { halb } else if z == "geuebt" { green-mid } else if z == "schwierig" { coral-soft } else { none },
  stroke: if z == "sicher" { 0.8pt + green-dk } else if z == "geuebt" or z == "leicht" { 0.6pt + green } else if z == "schwierig" { 0.8pt + coral-dk } else { (paint: ring, thickness: 0.8pt, dash: "densely-dashed") },
  if z == "schwierig" { align(center + horizon, text(size: h * 0.62, weight: "bold", fill: coral-dk)[!]) })

#let status-wort(s) = {
  if s == "sicher" { ("sicher", green-dk, white, none) }
  else if s == "weg" { ("auf dem Weg", green-mid, ink, 0.6pt + green) }
  else if s == "schwierig" { ("noch schwierig", coral-soft, coral-dk, 0.8pt + coral-dk) }
  else { ("noch nicht geübt", white, muted, 0.8pt + ring) }
}
#let status-pill(s, im: false) = {
  let (lab, f, c, st) = status-wort(s)
  if im { lab = "sicher im Geübten" }
  box(fill: f, stroke: st, radius: 99pt, inset: (x: 2.6mm, y: 1mm), text(10pt, weight: "bold", fill: c, lab))
}

// ---------- Kopf ----------
#grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
  [
    #text(9.5pt, weight: "bold", fill: green-dk, tracking: 0.08em)[#upper(d.app.name) · MEIN LERNSTAND]
    #v(-2mm)
    #text(if d.schueler.name.len() > 24 { 19pt } else { 26pt }, weight: "bold")[#d.schueler.name]
  ],
  [
    #text(11.5pt)[Klasse #d.schueler.klasse · #d.zeitraum.text] \
    #v(1mm)
    #text(10pt, fill: muted)[Gespräch am #box(width: 30mm, stroke: (bottom: 0.6pt + muted))[#h(1mm)]]
  ])
#v(0mm)
#line(length: 100%, stroke: 1.2pt + green-dk)
#v(5mm)

// ---------- 1 Das hast du geleistet ----------
#if o("geleistet") {
  let g = d.geleistet
  let hs = g.hausaufgaben
  titel[Das hast du geleistet]
  // Kacheln passen sich an: Zahl schrumpft, wenn sie zu breit ist; alle Kacheln einer Zeile
  // wachsen gemeinsam, wenn ein Text mehr Zeilen braucht (nie überlappen).
  let mit-wochen = o("wochen") and d.at("wochen", default: ()).len() > 0
  let ix = 3.6mm
  let it = if dicht { 2.6mm } else { 3.5mm }
  let zg = if dicht { 24pt } else { 30pt }
  let roh = (
    (str(g.tage), [Tage geübt], if d.at("wochen", default: ()).len() > 0 [in #d.wochen.len() Wochen] else { none }),
    (if hs.faellig > 0 and hs.erledigt == hs.faellig [alle #hs.faellig] else [#hs.erledigt von #hs.faellig], [Hausaufgaben erledigt],
      { let n = hs.at("laufend", default: 0); let v = hs.at("vorzeitig", default: 0)
        let teile = (if n == 1 [eine läuft noch] else if n > 1 [#n laufen noch] else { none }, if v > 0 [#v vorzeitig erledigt] else { none }).filter(t => t != none)
        if teile.len() > 0 { teile.join([ · ]) } else { none } }),
    (str(g.sicher), [Übungen sicher],
      { let teile = (if g.at("sicherSchwer", default: 0) > 0 [#g.sicherSchwer davon sogar auf schwer] else { none },
          if g.at("leichtGeschafft", default: 0) > 0 [dazu #g.at("aufDemWeg", default: g.leichtGeschafft) auf dem Weg, davon #g.leichtGeschafft auf leicht geschafft] else { none }).filter(t => t != none)
        if teile.len() > 0 { teile.join(linebreak()) } else { none } }),
  )
  layout(platz => {
  let kw = if mit-wochen { (platz.width - 3 * 3.5mm) / 4.8 } else { (platz.width - 2 * 4mm) / 3 }
  // dritte Kachel (Übungen sicher, mehrere Zeilen Zusatz) etwas breiter, wenn die Wochenleiste daneben steht
  let faktor = if mit-wochen { (1, 1, 1.4) } else { (1, 1, 1) }
  let innen-von(i) = kw * faktor.at(i) - 2 * ix
  let zahl-von(z, innen) = {
    let t = text(zg, weight: "bold", fill: green-dk, z)
    let b = measure(t).width
    if b > innen { text(zg * (innen / b), weight: "bold", fill: green-dk, z) } else { t }
  }
  let unten-von(was, dazu) = {
    text(11.5pt, weight: "semibold", was)
    if dazu != none { linebreak(); text(10pt, fill: muted, dazu) }
  }
  let bedarf = calc.max(..roh.enumerate().map(((i, (z, was, dazu))) =>
    measure(zahl-von(z, innen-von(i))).height + measure(block(width: innen-von(i), unten-von(was, dazu))).height + 2 * it + 2.5mm))
  let hk = calc.max(if dicht { 27mm } else { 31mm }, bedarf)
  let kacheln = roh.enumerate().map(((i, (z, was, dazu))) => block(width: 100%, height: hk, fill: green-soft, radius: 2mm, inset: (x: ix, y: it), {
    zahl-von(z, innen-von(i))
    v(1fr)
    unten-von(was, dazu)
  }))
  // Wochenleiste: gestapelte Säulen, Zahl darüber (kein Hover auf Papier).
  let wochen = if o("wochen") and d.at("wochen", default: ()).len() > 0 {
    let w = d.wochen
    let maxi = calc.max(..w.map(x => x.hausaufgabe + x.freiwillig), 1)
    let hmax = if dicht { 6.5mm } else { 8.5mm }
    block(width: 100%, height: hk, stroke: 0.8pt + hair, radius: 2mm, inset: (x: 3mm, top: 2.4mm, bottom: 2mm), {
      [#text(10pt, weight: "semibold")[Aufgaben je Woche] #h(1fr) #text(10.5pt, weight: "bold")[#g.aufgaben]]
      v(1fr)
      grid(columns: (1fr,) * w.len(), column-gutter: 1.2mm, align: center + bottom,
        ..w.map(x => {
          let s = x.hausaufgabe + x.freiwillig
          stack(dir: ttb, spacing: 0.6mm,
            text(8pt, fill: muted, str(s)),
            box(width: 100%, height: s / maxi * hmax, clip: true, radius: (top: 0.8mm), stack(dir: ttb,
              box(width: 100%, height: x.freiwillig / maxi * hmax, fill: chart-lt),
              box(width: 100%, height: x.hausaufgabe / maxi * hmax, fill: chart))))
        }))
      v(0.8mm)
      grid(columns: (1fr,) * w.len(), column-gutter: 1.2mm, align: center,
        ..w.map(x => text(7.5pt, fill: muted, x.montag)))
      v(1mm)
      text(8.5pt, fill: muted)[#box(width: 2.4mm, height: 2.4mm, fill: chart, radius: 0.4mm) Hausaufgabe #h(1fr)
        #box(width: 2.4mm, height: 2.4mm, fill: chart-lt, radius: 0.4mm) freiwillig (#g.freiwillig)]
    })
  } else { none }
  if wochen != none {
    grid(columns: (1fr, 1fr, 1.4fr, 1.4fr), column-gutter: 3.5mm, ..kacheln, wochen)
  } else {
    grid(columns: (1fr, 1fr, 1fr), column-gutter: 4mm, ..kacheln)
    v(2mm)
    text(10.5pt)[Insgesamt *#g.aufgaben Aufgaben* bearbeitet, #g.freiwillig davon freiwillig.]
  }
  })
  if o("hausaufgabenEinzeln") and d.at("hausaufgaben", default: ()).len() > 0 {
    v(2.5mm)
    grid(columns: (1fr, 1fr), column-gutter: 8mm, row-gutter: 1.6mm,
      ..d.hausaufgaben.map(h => grid(columns: (1fr, auto), column-gutter: 2mm,
        text(10pt, h.titel), text(9.5pt, fill: muted)[bis #h.bis · #h.stand])))
  }
  luft
}

// ---------- 2 Deine Kapitel ----------
#let kap = d.kapitel.filter(k => k.at("zeigen", default: true))
#if o("kapitel") and kap.len() > 0 {
  let einzeln = o("einzelneUebungen")
  let zahlen = einzeln and o("zahlenAnStufen")
  // Legende: Feld und Wort mittig zueinander (vorher Grundlinien-Versatz – das Feld mit „!“ saß anders als die leeren)
  let leg(z, wort) = box(grid(columns: 2, column-gutter: 1.2mm, align: horizon, feld(z, w: 4.5mm, h: 3.2mm), wort))
  titel(rechts: text(8.5pt)[
    #leg("sicher")[sicher] #h(2.5mm)
    #box(grid(columns: 4, column-gutter: 1.2mm, align: horizon, feld("geuebt", w: 4.5mm, h: 3.2mm), [auf dem Weg (davon], feld("leicht", w: 4.5mm, h: 3.2mm), [auf leicht geschafft)])) #h(2.5mm)
    #leg("schwierig")[noch schwierig] #h(2.5mm)
    #leg("offen")[noch nicht geübt]
  ])[Deine Kapitel]
  text(if dicht { 9pt } else { 10pt }, fill: muted)[*#d.at("zielText", default: "")* #d.at("sicherText", default: "Sicher heißt: Stufe mittel sicher.") Geübt = mindestens eine Runde gemacht.#if zahlen [ Zahlen: Prozent ohne Hilfe gelöst, schwer | mittel | leicht.]]
  v(if dicht { 0mm } else { 2mm })
  for k in kap {
    let alle = k.abschnitte.map(a => a.uebungen).flatten()
    let sicher = alle.filter(u => zustand(u) == "sicher").len()
    let leicht = alle.filter(u => zustand(u) == "leicht").len()
    block(width: 100%, breakable: false, above: 3mm, below: 0mm, {
      block(width: 100%, below: 1.2mm, inset: (bottom: 1.4mm), stroke: (bottom: 0.8pt + ink.lighten(70%)),
        grid(columns: (1fr, auto), column-gutter: 3mm, align: (left + horizon, right + horizon),
          {
            text(12pt)[#text(fill: muted)[Kapitel #k.nummer] #h(1.5mm) *#k.titel*]
            // Kapitelzeile: sicher, auf dem Weg (davon auf leicht geschafft), geübt; eine Zeile
            let geuebt = alle.filter(u => zustand(u) != "offen").len()
            let weg = alle.filter(u => zustand(u) == "geuebt" or zustand(u) == "leicht").len()
            linebreak()
            text(10pt)[*#sicher* sicher #text(fill: muted)[·] #if weg > 0 [*#weg* auf dem Weg#if leicht > 0 [, davon #leicht leicht geschafft] #text(fill: muted)[·] ]#text(fill: muted)[#geuebt/#alle.len() geübt]]
          },
          status-pill(k.status, im: k.at("imGeuebten", default: false))))
      for (i, a) in k.abschnitte.enumerate() {
        let zs = a.uebungen.map(zustand)
        let s = zs.filter(z => z == "sicher").len()
        block(width: 100%, above: 0mm, below: 0mm, inset: (y: if dicht { 1mm } else { 1.6mm }), stroke: if i > 0 { (top: 0.5pt + hair) } else { none }, {
          grid(columns: (1fr, 52mm, 40mm), column-gutter: 3mm, align: (left + horizon, left + horizon, right + horizon),
            text(11.5pt, a.titel),
            // alle Übungen eines Abschnitts in einer Zeile: ab 7 Feldern werden sie schmaler statt umzubrechen
            { let fw = calc.min(7.5mm, (52mm - (zs.len() - 1) * 1mm) / calc.max(1, zs.len())); box(zs.map(z => feld(z, w: fw)).join(h(1mm))) },
            { let g = zs.filter(z => z != "offen").len(); if g == 0 { text(10.5pt, fill: muted)[noch nicht geübt] } else { text(10.5pt)[#s von #g #text(fill: muted)[geübten sicher]] } })
          if einzeln {
            v(0.2mm)
            pad(left: 3mm, grid(columns: (1fr, 1fr), column-gutter: 6mm, row-gutter: 0.8mm,
              ..a.uebungen.map(u => grid(columns: (4mm, 1fr, auto), column-gutter: 1.4mm, align: (left + horizon, left, right),
                feld(zustand(u), w: 3.2mm, h: 3.2mm),
                text(9.5pt, u.titel),
                if zahlen { text(8.5pt, fill: muted, u.ohneLoesungsweg.rev().map(p => if p == none { "–" } else { str(p) }).join(" | ")) }))))
          }
        })
      }
    })
  }
  luft
}

// ---------- 3 Besser geworden | Als Nächstes ----------
#let besser = if o("besser") { d.at("besser", default: ()) } else { () }
#let naechstes = if o("nochUeben") { d.nochUeben.uebungen } else { () }
#let max-eintraege = if o("einzelneUebungen") { 2 } else { 3 }
#let spalte-besser = if besser.len() > 0 {
  titel[Da bist du besser geworden]
  for b in besser.slice(0, calc.min(max-eintraege, besser.len())) {
    block(width: 100%, below: 2.6mm, breakable: false,
      grid(columns: (1fr, auto), column-gutter: 3mm, align: (left + top, right + top),
        [#text(11pt, b.titel) \ #text(9pt, fill: muted)[Stufe #b.stufe]],
        [#text(12pt, fill: muted)[#b.vorher.richtig von #b.vorher.von] #text(11pt, fill: muted)[→] #text(13pt, weight: "bold", fill: green-dk)[#b.jetzt.richtig von #b.jetzt.von]]))
  }
  text(9.5pt, fill: muted)[Ohne Hilfe gelöst: erste gegen letzte Runden, gleiche Stufe.]
}
#let spalte-naechstes = if naechstes.len() > 0 {
  titel[Das übst du als Nächstes]
  let hinweis = d.nochUeben.at("hinweis", default: none)
  for u in naechstes.slice(0, calc.min(max-eintraege, naechstes.len())) {
    block(width: 100%, below: 2.6mm, breakable: false,
      grid(columns: (5mm, 1fr), align: (left + top, left + top),
        text(11pt, weight: "bold", fill: green-dk)[→],
        [#text(11pt, u.titel)#if hinweis == none and u.at("tipp", default: none) != none [ \ #text(9.5pt, fill: muted, u.tipp)]]))
  }
  if hinweis != none {
    block(width: 100%, fill: green-soft, radius: 1.5mm, inset: (x: 3mm, y: 2mm),
      text(10.5pt, weight: "semibold", fill: green-dk, hinweis))
  }
}
#if besser.len() > 0 and naechstes.len() > 0 {
  grid(columns: (1fr, 1fr), column-gutter: 9mm, spalte-besser, spalte-naechstes)
  luft
} else if besser.len() > 0 or naechstes.len() > 0 {
  if besser.len() > 0 { spalte-besser } else { spalte-naechstes }
  luft
}

// ---------- 3b Häufige Fehler ----------
#if fehler.len() > 0 {
  titel(farbe: coral-dk)[Häufige Fehler]
  grid(columns: (1fr,) * fehler.len(), column-gutter: 7mm, align: top,
    ..fehler.map(f => block(width: 100%, breakable: false, inset: (left: 2.6mm, y: 0.4mm), stroke: (left: 1.2pt + coral-dk.lighten(40%)), {
      text(10.5pt, weight: "bold")[#f.uebung]
      linebreak()
      text(10pt)[Fehler: *#f.art* #text(9.5pt, fill: muted)[· in #f.runden Runden#if f.selbst > 0 [, #f.selbst× selbst verbessert]]]
      let b = f.at("beispiel", default: none)
      if b != none {
        linebreak()
        text(10pt)[Beispielaufgabe: #b.aufgabe]
        if "falsch" in b {
          linebreak()
          text(10pt)[Oft kommt heraus: *#b.falsch* #text(fill: muted)[statt] *#b.richtig*]
        }
      }
      if "regel" in f {
        linebreak()
        text(10pt, fill: green-dk)[Merke: #f.regel]
      }
    })))
  luft
}

// ---------- 4 Das nehmen wir uns vor ----------
#if o("ziele") {
  titel[Das nehmen wir uns vor]
  // Ohne Unterschriften bekommen die Zielzeilen mehr Schreibraum (Kinderschrift).
  let zh = if dicht and d.schueler.name.len() > 24 { 5mm } else if dicht { 7mm } else if o("unterschriften") { 10mm } else { 13mm }
  for i in range(calc.max(1, calc.min(3, o("zieleAnzahl", dflt: 2)))) {
    grid(columns: (6mm, 1fr, 32mm), column-gutter: 3mm, align: bottom,
      box(width: 4.4mm, height: 4.4mm, stroke: 0.9pt + ring, radius: 1mm),
      box(width: 100%, height: zh, stroke: (bottom: 0.6pt + ink.lighten(30%))),
      box(width: 100%, height: zh, stroke: (bottom: 0.6pt + ink.lighten(30%)), inset: (bottom: 1.4mm),
        align(bottom + left, text(9.5pt, fill: muted)[bis])))
  }
  if o("unterschriften") {
    v(if dicht and d.schueler.name.len() > 24 { 3mm } else if dicht { 5mm } else { 12mm })
    grid(columns: (1fr,) * 3, column-gutter: 10mm,
      ..(d.schueler.vorname, "Erziehungsberechtigte", "Lehrkraft").map(s =>
        box(width: 100%, stroke: (top: 0.6pt + ink.lighten(30%)), inset: (top: 1.6mm), text(10pt, fill: muted, s))))
  } else { v(4mm) }
}
