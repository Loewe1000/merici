# Erzeugt die Kataloge (Jahrgang → Kapitel → Abschnitt → Block) aus docs/KATALOG-KLASSE-<N>.md.
# Aufruf im Projektordner: python3 scripts/generate-catalog.py          (alle vorhandenen Jahrgänge 5–13)
#                          python3 scripts/generate-catalog.py 6        (nur Klasse 6)
#                          python3 scripts/generate-catalog.py 5 6 7    (mehrere)
#
# Aufbau der Katalogdatei (Ausschnitt):
#   ## Kapitel 1 – Titel                      (optional mit „(S. …)“)
#   ### 1.1 Abschnittstitel                   (optional mit „(S. …)“, „(Streifzug, fakultativ)“, „– App-Teil A: …“)
#   - `block-id` **Titel** `[neu]` – Kurzbeschreibung
#     - Typ: … · Digital: …
#     - leicht: … · mittel: … · schwer: …
#
# eA/gA (Jahrgang 12/13): Tag `[eA]` (in Backticks, wie `[neu]`) am Ende der Kapitel-, Abschnitts- oder Block-Überschrift
# (Kapitel/Abschnitt: VOR der Seitenangabe) kennzeichnet Inhalte nur für das erhöhte Anforderungsniveau. Kein Tag = gA und eA.
#   ## Kapitel 4 – Kurvenanpassung `[eA]` (S. GK – · LK 112–135)
#   - `id` **Titel** `[neu]` `[eA]` – Beschreibung          (Mehrfach-Tags erlaubt)
# Entwürfe: Tag `[Entwurf]` (in Backticks) an der Kapitel- oder Übungszeile (Kapitel: VOR der Seitenangabe) schreibt "entwurf": true. Ein
# Entwurfs-Kapitel (mit allen Übungen) bzw. eine Entwurfs-Übung ist erst nach „Veröffentlichen“ (Verwaltung → Prüfung → Entwürfe) für alle
# da; vorher sehen sie nur Admins und Lehrkräfte mit dem Recht „Aufgaben prüfen“. Kein Tag = wie bisher.
#   ## Kapitel 3 – Neues Thema `[Entwurf]`
#   - `id` **Titel** `[neu]` `[Entwurf]` – Beschreibung
# Die Ausgabe schreibt "level": "eA" nur dort, wo das Tag steht; die Vererbung (Kapitel → Abschnitt → Block) macht die Laufzeit.
# Die Auswertung endet bei „## Kapitel N – Komplexe Aufgaben“, „## Teil 3“ oder „## Anhang“.
import re, json, os, sys

GRADES = range(5, 14)

def book_config(grade):
    """Buch-ID, Titel, Export-Name, Zieldatei und ID-Präfix eines Jahrgangs."""
    doc = f"docs/KATALOG-KLASSE-{grade}.md"
    title = "Mathematik Jahrgang 12/13" if grade == 12 else f"Mathematik Klasse {grade}"
    # Klasse 5–7: Dateinamen und ID-Präfixe bleiben aus Kompatibilitätsgründen wie bisher
    # (Kapitel-/Abschnitts-/Block-IDs stehen in Zuweisungen, Freigaben und Ergebnissen).
    legacy = {
        5: ("src/content/catalog.ts", ""),
        6: ("src/content/catalog6.ts", "f6-"),
        7: ("src/content/catalog7.ts", "f7-"),
    }
    book_id, export_name = f"klasse-{grade}", f"klasse{grade}"
    if grade in legacy:
        target, prefix = legacy[grade]
    else:
        target, prefix = f"src/content/catalog{grade}.ts", f"k{grade}-"
    return doc, book_id, title, export_name, target, prefix

# Anzeigetitel, die nicht wörtlich aus einer Vorlage stammen sollen (die Abschnitts-ID entsteht weiter aus dem Titel der Katalogdatei)
TITLE_OVERRIDES = {"Abgedreht!": "Glücksräder mit Winkeln"}

def slug(s):
    s = s.lower()
    for a, b in [("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")]:
        s = s.replace(a, b)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

COV_MAP = {"5a": "taught", "5a teilw.": "partly", "neu": "new", "Zusatz": "extra"}

EA_TAG = re.compile(r'\s*`\[eA\]`')

def split_ea(text):
    """(Text ohne `[eA]`, True wenn das Tag vorkam)"""
    return EA_TAG.sub('', text), bool(EA_TAG.search(text))

DRAFT_TAG = re.compile(r'\s*`\[Entwurf\]`')

def split_draft(text):
    """(Text ohne `[Entwurf]`, True wenn das Tag vorkam)"""
    return DRAFT_TAG.sub('', text), bool(DRAFT_TAG.search(text))

def build(grade):
    doc, book_id, book_title, export_name, target, prefix = book_config(grade)
    src = open(doc, encoding='utf-8').read().split('\n')
    book = {"id": book_id, "title": book_title, "grade": grade, "chapters": []}
    chap = sec = blk = None
    for line in src:
        if re.match(r'^## Kapitel \d+ – Komplexe Aufgaben', line) or line.startswith('## Teil 3') or line.startswith('## Anhang'):
            break
        m = re.match(r'^## Kapitel (\d+) – (.+?)(?: \(S\. ([^)]+)\))?\s*$', line)
        if not m and line.startswith('## '):
            chap = sec = blk = None; continue  # andere Teile (Übersicht, Anhänge) überspringen
        if m:
            ctitle, cea = split_ea(m[2])
            ctitle, cdraft = split_draft(ctitle)
            chap = {"id": prefix + "kapitel-" + m[1], "number": m[1], "title": ctitle.strip(), "sections": []}
            if cea: chap["level"] = "eA"
            if cdraft: chap["entwurf"] = True
            book["chapters"].append(chap); sec = None; blk = None; continue
        m = re.match(r'^### (.+)$', line)
        if m and chap:
            head, sea = split_ea(m[1])
            optional = "fakultativ" in head
            # „### Knobeln und Spielen (Knobeln, fakultativ)“: Extra-Abschnitt am Kapitelende, zählt nicht für „sicher“
            knobeln = "(Knobeln" in head
            pm = re.search(r'\s*\(S\. ([^)]+)\)', head)
            pages = pm[1] if pm else ""
            if pm:
                head = head[:pm.start()] + head[pm.end():]
            part = re.search(r'\s*– App-Teil ([AB]): ([^(]+)', head)
            if part:
                head = head[:part.start()]
            title = re.sub(r'\s*\((?:Streifzug, |Knobeln, )?fakultativ\)', '', head).strip()
            nm = re.match(r'^(\d+\.\d+) (.+)$', title)
            number, name = (nm[1], nm[2]) if nm else ("", title)
            if name.startswith("Streifzug: "): name = name[len("Streifzug: "):]
            if part: name = f"{name} – {part[2].strip()}"
            sid = prefix + slug((number + "-" if number else "streifzug-") + name)
            if knobeln: sid = prefix + chap["number"] + "-knobeln"
            sec = {"id": sid, "number": number, "title": ("Streifzug: " if not number and not knobeln else "") + TITLE_OVERRIDES.get(name, name), "blocks": []}
            if optional: sec["optional"] = True
            if knobeln: sec["knobeln"] = True
            if sea: sec["level"] = "eA"
            chap["sections"].append(sec); blk = None; continue
        m = re.match(r'^- `([a-z0-9-]+)` \*\*(.+?)\*\*((?: `\[[^\]]+\]`)*) – (.+)$', line)
        if m and sec is not None:
            tags = re.findall(r'`\[([^\]]+)\]`', m[3])
            covtags = [t for t in tags if t not in ("eA", "Entwurf")]
            cov = COV_MAP.get(covtags[0], "new") if covtags else "new"
            blk = {"id": m[1], "title": m[2], "description": m[4].strip(), "coverage": cov, "levels": {}, "typeHint": "", "digital": ""}
            if "eA" in tags: blk["level"] = "eA"
            if "Entwurf" in tags: blk["entwurf"] = True
            sec["blocks"].append(blk); continue
        if blk and line.startswith('  - Typ:'):
            t = line[len('  - Typ:'):].strip()
            parts = t.split(' · Digital: ')
            blk["typeHint"] = parts[0].strip()
            blk["digital"] = parts[1].strip() if len(parts) > 1 else ""
            continue
        if blk and re.match(r'^  - leicht:', line):
            for key, lv in [("leicht", 1), ("mittel", 2), ("schwer", 3)]:
                mm = re.search(key + r': (.+?)(?= · (?:leicht|mittel|schwer):|$)', line)
                if mm: blk["levels"][str(lv)] = mm[1].strip()
            continue
    # Abschnitte ohne Blöcke weglassen
    for c in book["chapters"]:
        c["sections"] = [s for s in c["sections"] if s["blocks"]]
    ids = [b["id"] for c in book["chapters"] for s in c["sections"] for b in s["blocks"]]
    assert len(ids) == len(set(ids)), "doppelte IDs"
    sids = [s["id"] for c in book["chapters"] for s in c["sections"]]
    assert len(sids) == len(set(sids)), [x for x in sids if sids.count(x) > 1]
    print(f"Klasse {grade}:", len(book["chapters"]), "Kapitel,", len(sids), "Abschnitte,", len(ids), "Blöcke →", target)
    ea_c = sum(1 for c in book["chapters"] if c.get("level"))
    ea_s = sum(1 for c in book["chapters"] for s in c["sections"] if s.get("level"))
    ea_b = [(c, s, b) for c in book["chapters"] for s in c["sections"] for b in s["blocks"] if b.get("level")]
    if ea_c or ea_s or ea_b:
        print(f"  davon eA (ausdrücklich): {ea_c} Kapitel, {ea_s} Abschnitte, {len(ea_b)} Blöcke")
        for c, s, b in ea_b:
            if c.get("level") or s.get("level"):
                print(f"  WARNUNG überflüssiges [eA] an Block {b['id']} (Kapitel/Abschnitt schon eA)")
    for c in book["chapters"]:
        print(" ", c["number"], c["title"], sum(len(s["blocks"]) for s in c["sections"]), [s["number"] or "SZ" for s in c["sections"]])
    nolevels = [b["id"] for c in book["chapters"] for s in c["sections"] for b in s["blocks"] if not b["levels"]]
    print("  ohne Stufen:", len(nolevels), nolevels[:5])
    out = f"// AUTOMATISCH ERZEUGT aus {doc} – nicht von Hand ändern, sondern die .md anpassen und neu erzeugen.\n"
    out += "// Nur Struktur, Titel und eigene Kurzbeschreibungen.\n"
    out += 'import type { Book } from "./types";\n\n'
    out += f"export const {export_name}: Book = " + json.dumps(book, ensure_ascii=False, indent=2) + ";\n"
    open(target, 'w', encoding='utf-8').write(out)

if __name__ == "__main__":
    grades = [int(a) for a in sys.argv[1:]] or [g for g in GRADES if os.path.exists(book_config(g)[0])]
    for grade in grades:
        if grade not in GRADES:
            sys.exit(f"Klasse {grade} wird nicht unterstützt (5–13).")
        if not os.path.exists(book_config(grade)[0]):
            sys.exit(f"{book_config(grade)[0]} fehlt.")
        build(grade)
