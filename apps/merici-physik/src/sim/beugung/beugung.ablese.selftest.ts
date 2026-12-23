// Selbsttest „Ablesen am Nonius“ der Elektronenbeugung: Spalten und Regler der Ablese-Level, Sollwert und Toleranz, Rückmeldung bei falscher Ablesung,
// Geometrie von Hauptskala und Nonius (jede Öffnung von 0 bis 80 mm), Worst-Case für h und d₁, Kontrollreihe und Einstiegslevel mit abgelesenen Werten, Texte.
// Einbinden: `runBeugungAbleseSelftest(fail)` in sim.selftest.ts aufrufen (neben runFadenSelftest).
import { levelStart, pruefeKontrollreihe, pruefeLevel, pruefeMessreihe } from "../kern/kurs";
import { ablesungEintragen, auswerten, leereTabelle, offeneAblesungen, uebernehmen } from "../kern/messtabelle";
import type { Messtabelle, SimZustand } from "../kern/typen";
import { ELEKTRONENBEUGUNG as DEF, BEUGUNG_REGLER } from "./def";
import { BEUGUNG_LEVEL } from "./kurs";
import { K, START, ableseToleranz, normalisiere, ringDurchmesser, ringSoll, ebenen, schieberSoll, schirmHelligkeit, type BeugungZustand } from "./physik";
import { NONIUS, fluchtenderStrich, liesNonius, noniusAnsicht } from "./ablese";
import { imFenster } from "../kern/ablese";

type Fail = (where: string, message: string) => void;

const ABLESE_LEVEL = ["beugung-10-nonius-ablesen", "beugung-5-messreihe", "beugung-6-h", "beugung-7-folie-x", "beugung-9-folien-vergleich"];
const level = (id: string) => BEUGUNG_LEVEL.find((l) => l.id === id)!;
const zustandVon = (id: string, teil: Partial<SimZustand> = {}): BeugungZustand => normalisiere({ ...levelStart(DEF, level(id)), ...teil });
const spalte = (z: BeugungZustand, id: string) => (DEF.spaltenFuer?.(z as unknown as SimZustand) ?? DEF.spalten).find((s) => s.id === id)!;

export function runBeugungAbleseSelftest(fail: Fail) {
  const w = "Beugung Ablesen";
  spaltenTest(fail, w);
  sollTest(fail, w);
  geometrieTest(fail, w);
  worstCaseTest(fail, w);
  reihenTest(fail, w);
  textTest(fail, w);
}

function spaltenTest(fail: Fail, w: string) {
  if (spalte(START, "D1").modus === "ablesen" || spalte(START, "D2").modus === "ablesen") fail(w, "Ohne Ablesen (Standard) sind D1 und D2 schon Ablese-Spalten");
  if (spalte(START, "U").modus === "ablesen") fail(w, "U ist eine Ablese-Spalte");
  if (START.ablesen !== 0 || normalisiere({}).ablesen !== 0 || normalisiere({ ablesen: 7 }).ablesen !== 2 || normalisiere({ ablesen: -1 }).ablesen !== 0) fail(w, "Zustandsgröße ablesen: Standard 0, Werte 0 bis 2");
  const reg = BEUGUNG_REGLER.find((r) => r.id === "ablesen");
  if (!reg || !reg.versteckt || !reg.wenn) fail(w, "Regler „ablesen“ fehlt oder ist nicht versteckt");
  // Beim Ablesen entfallen die Regler mit der Zahl der Öffnung (sie würden den Messwert verraten)
  for (const id of ["D1", "D2"]) {
    const r = BEUGUNG_REGLER.find((x) => x.id === id)!;
    const bed = [r.wenn ?? []].flat();
    if (!bed.some((b) => b.id === "ablesen" && b.in.length === 1 && b.in[0] === 0)) fail(w, `Regler ${id} bleibt beim Ablesen sichtbar (zeigt die Zahl)`);
  }
  for (const id of ABLESE_LEVEL) {
    const z = zustandVon(id);
    // abgelesen wird nur der innere Ring D1 (D2 übernimmt die App: sonst wären es 10 bis 12 Eingaben je Level)
    if (spalte(z, "D1").modus !== "ablesen") fail(w, `Level ${id}: D1 ist keine Ablese-Spalte`);
    if (spalte(z, "D2") !== undefined) fail(w, `Level ${id}: D2 steht in der Tabelle (gäbe D1 über das feste Verhältnis vor)`);
    if (!(level(id).setup.gesperrt ?? []).includes("ablesen")) fail(w, `Level ${id}: Regler „ablesen“ nicht gesperrt (das Kind könnte auf „wird eingetragen“ umstellen)`);
    if (z.zahlen) fail(w, `Level ${id}: Zahlen im Panel nicht ausgeblendet`);
  }
  for (const l of BEUGUNG_LEVEL) if (!ABLESE_LEVEL.includes(l.id) && zustandVon(l.id).ablesen !== 0) fail(w, `Level ${l.id}: Ablesen ist an`);
  // Der Einstieg kommt vor der ersten Messreihe
  const ids = BEUGUNG_LEVEL.map((l) => l.id);
  const alle = [...ids];
  if (new Set(alle).size !== alle.length) fail(w, "Level-ids doppelt");
  if (zustandVon("beugung-10-nonius-ablesen").ablesen !== 1) fail(w, "Einstiegslevel liest nicht mit Hilfslinie ab");
  if (zustandVon("beugung-7-folie-x").ablesen !== 2) fail(w, "Level Folie X liest nicht ohne Hilfslinie ab");
}

function sollTest(fail: Fail, w: string) {
  const z = zustandVon("beugung-10-nonius-ablesen", { U: 5000 });
  const [d1, d2] = ebenen(z);
  const ring = { D1: Number(ringDurchmesser(z, d1).toFixed(4)), D2: Number(ringDurchmesser(z, d2).toFixed(4)) };
  const zr = normalisiere({ ...z, ...ring });
  const m = DEF.messen(zr as unknown as SimZustand);
  if (!m.ok || !m.ablesen?.D1) { fail(w, "messen liefert keine Sollwerte zum Ablesen"); return; }
  if (m.ablesen.D2) fail(w, "messen verlangt auch D2 zum Ablesen");
  if (m.ablesen.D1.soll !== schieberSoll(zr, 1)) fail(w, "Sollwert ist nicht die eingestellte Öffnung");
  if (m.werte.D2 !== ringSoll(zr, 2)) fail(w, "D2 trägt die App nicht selbst ein (Ring auf 0,1 mm)");
  // Beim Ablesen genügt der innere Ring: der äußere Messschieber steht beliebig, „Messwert übernehmen“ klappt trotzdem
  if (!DEF.messen(normalisiere({ ...zr, D2: 0.001 }) as unknown as SimZustand).ok) fail(w, "Übernehmen hängt beim Ablesen noch am äußeren Messschieber");
  // Die Meldung beim Ablesen nennt die Richtung, aber keine Zahl und keine Größe
  const zuWeit = DEF.messen(normalisiere({ ...zr, D1: zr.D1 + 0.006 }) as unknown as SimZustand);
  const zuEng = DEF.messen(normalisiere({ ...zr, D1: zr.D1 - 0.006 }) as unknown as SimZustand);
  if (zuWeit.ok || !/zu weit/.test(zuWeit.grund) || /\d/.test(zuWeit.grund)) fail(w, `Backenmeldung beim Ablesen (zu weit) ohne Richtung oder mit Zahl: ${zuWeit.ok ? "" : zuWeit.grund}`);
  if (zuEng.ok || !/zu eng/.test(zuEng.grund) || /\d/.test(zuEng.grund)) fail(w, `Backenmeldung beim Ablesen (zu eng) ohne Richtung oder mit Zahl: ${zuEng.ok ? "" : zuEng.grund}`);
  // Toleranz fürs Anlegen: großzügiger als ohne Ablesen, 0,6 mm daneben gilt, 0,9 mm nicht
  if (!(K.schieberTolAblese > K.schieberTol)) fail(w, "Anlegen beim Ablesen nicht großzügiger als sonst");
  if (!DEF.messen(normalisiere({ ...zr, D1: zr.D1 + 0.0006 }) as unknown as SimZustand).ok || !DEF.messen(normalisiere({ ...zr, D1: zr.D1 - 0.0006 }) as unknown as SimZustand).ok) fail(w, "Backen 0,6 mm neben dem Ring gelten beim Ablesen nicht");
  if (DEF.messen(normalisiere({ ...zr, D1: zr.D1 + 0.0009 }) as unknown as SimZustand).ok) fail(w, "Backen 0,9 mm neben dem Ring gelten beim Ablesen");
  // Ein Ring ist beim Ablesen schärfer als sonst (klarer zu sehen)
  const sicht = (zz: BeugungZustand) => { const R = ringDurchmesser(zz, ebenen(zz)[0]!) / 2; return schirmHelligkeit(zz, R + 0.002, 0) / schirmHelligkeit(zz, R, 0); };
  if (!(sicht(zr) < sicht(normalisiere({ ...zr, ablesen: 0 })))) fail(w, "Ring beim Ablesen nicht schärfer");
  // Die Startöffnung steht auf Zehnteln, nicht auf ganzen Millimetern (der Nonius hat etwas zu tun)
  for (const id of ABLESE_LEVEL) { const mm = zustandVon(id).D1 * 1000; if (Math.abs(mm - Math.round(mm)) < 0.05) fail(w, `Level ${id}: Startöffnung ${mm} mm steht auf einem ganzen Millimeter`); }
  if (m.ablesen.D1.tol !== K.ableseTol.hilfe || ableseToleranz({ ablesen: 2 }) !== K.ableseTol.ohne) fail(w, "Toleranzen je Ablesestufe");
  if (!(K.ableseTol.ohne >= K.ablese && K.ableseTol.ohne < 2 * K.ablese && K.ableseTol.hilfe >= 2 * K.ablese && K.ableseTol.hilfe < 3 * K.ablese)) fail(w, "Toleranzen: ohne Hilfslinie ein Nonius-Teil, mit Hilfslinie zwei Teile");
  // Ohne Ablesen liefert messen keine Ablese-Sollwerte
  const alt = DEF.messen(normalisiere({ ...zr, ablesen: 0 }) as unknown as SimZustand);
  if (!alt.ok || alt.ablesen) fail(w, "Ohne Ablesen liefert messen Ablese-Sollwerte");
  // Übernehmen: Zeile wartet auf die Ablesung von D1; Messschieber nicht am Ring: wie immer abgelehnt
  const e = uebernehmen(DEF, zr as unknown as SimZustand, leereTabelle());
  if (e.fehler || !e.zeile || offeneAblesungen(e.zeile).join() !== "D1") { fail(w, `Übernehmen mit Ablesen: ${e.fehler ?? "Zeile ohne offene Ablesungen"}`); return; }
  if (!uebernehmen(DEF, normalisiere({ ...zr, D1: zr.D1 + 0.004 }) as unknown as SimZustand, leereTabelle()).fehler) fail(w, "Messschieber 4 mm daneben gilt (Ablesen)");
  const s1 = m.ablesen.D1.soll;
  const gut = ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", s1 + 0.0001);
  if (!gut.urteil.ok) fail(w, "Ablesung 0,1 mm daneben gilt nicht");
  if (!ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", s1).urteil.genau) fail(w, "Genaue Ablesung wird nicht als genau erkannt");
  if (ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", s1 + 0.0004).urteil.ok) fail(w, "Ablesung 0,4 mm daneben gilt (Hilfslinie)");
  const z2 = normalisiere({ ...zr, ablesen: 2 });
  const e2 = uebernehmen(DEF, z2 as unknown as SimZustand, leereTabelle());
  if (!e2.zeile) { fail(w, "Übernehmen ohne Hilfslinie"); return; }
  if (!ablesungEintragen(DEF, e2.tabelle, e2.zeile, "D1", s1 + 0.0001).urteil.ok) fail(w, "ohne Hilfslinie: 0,1 mm daneben gilt nicht");
  if (ablesungEintragen(DEF, e2.tabelle, e2.zeile, "D1", s1 + 0.0002).urteil.ok) fail(w, "ohne Hilfslinie: 0,2 mm daneben gilt");
  // Rückmeldung: nennt die Art des Fehlers und nie den Sollwert
  for (const [f, name] of [[10, "Einheit"], [0.1, "Einheit"], [1.06, "klein daneben"], [0.2, "weit daneben"], [2, "doppelt"]] as const) {
    const u = ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", s1 * f).urteil;
    if (u.ok) fail(w, `Faktor ${f} (${name}) gilt`);
    else {
      const ziffern = String(Math.round(s1 * 10000) / 10).replace(".", ",");
      if (u.hinweis.includes(ziffern) || u.hinweis.includes(String(s1 * 1000))) fail(w, `Rückmeldung verrät den Sollwert: ${u.hinweis}`);
    }
  }
  const mm = (a: number) => Math.round(a * 1e4) / 1e4;
  if (ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", mm(s1 * 10)).urteil.fehler !== "einheit-gross") fail(w, "Eingabe in cm statt mm (Faktor 10) wird nicht erkannt");
  // Nonius-Fehler: ein ganzer Millimeter daneben (falscher Hauptstrich) ist „etwas zu groß“ oder „weit daneben“, nicht richtig
  if (ablesungEintragen(DEF, e.tabelle, e.zeile, "D1", s1 + 0.001).urteil.ok) fail(w, "Ein Millimeter daneben (falscher Hauptstrich) gilt");
}

function geometrieTest(fail: Fail, w: string) {
  let n = 0;
  for (let t = 0; t <= K.schieberMax * 10000; t++) {
    const mm = t / 10;
    const a = noniusAnsicht(mm / 1000);
    n++;
    if (Math.abs(a.mm - mm) > 1e-9) { fail(w, `Öffnung ${mm} mm: Lupe rechnet ${a.mm}`); continue; }
    const flucht = fluchtenderStrich(a);
    // Was das Kind liest (ganze Millimeter links vom Nullstrich, Zehntel am fluchtenden Strich) ergibt die Öffnung
    if (Math.abs(liesNonius(a.ganz, flucht) - mm) > 1e-9) fail(w, `Öffnung ${mm} mm: Nonius-Ablesung ${liesNonius(a.ganz, flucht)} (ganz ${a.ganz}, Strich ${flucht})`);
    if (flucht !== a.strich) fail(w, `Öffnung ${mm} mm: fluchtender Strich ${flucht}, erwartet ${a.strich}`);
    // Fenster: Nullstrich, der Strich links davon und der ganze Nonius liegen im Bild, Fenster innerhalb der Skala
    const f = a.fenster;
    if (!imFenster(a.mm, f) || !imFenster(a.mm + NONIUS.teil * NONIUS.teile, f) || !imFenster(a.ganz, f)) fail(w, `Öffnung ${mm} mm: Nonius oder Hauptstrich liegt nicht im Fenster ${f.von} bis ${f.bis}`);
    if (f.von < 0 || f.bis > NONIUS.skalaBis || Math.abs(f.bis - f.von - NONIUS.breite) > 1e-9) fail(w, `Öffnung ${mm} mm: Fenster ${f.von} bis ${f.bis} ungültig`);
    if (!a.haupt.some((s) => s.art === "gross" && s.wert <= a.mm + 1e-9)) fail(w, `Öffnung ${mm} mm: keine Zentimeterzahl links vom Nullstrich`);
    if (a.haupt.length < NONIUS.breite) fail(w, `Öffnung ${mm} mm: nur ${a.haupt.length} Hauptstriche im Fenster`);
    // Das Fenster verrät die Öffnung nicht in Zahlen: es liegt auf ganzen Millimetern
    if (Math.abs(f.von - Math.round(f.von)) > 1e-9) fail(w, `Öffnung ${mm} mm: Fenster beginnt nicht auf einem ganzen Millimeter`);
  }
  if (n < 800) fail(w, `Geometrie-Test: nur ${n} Öffnungen`);
  // genau ein fluchtender Strich (außer bei ganzen Millimetern: Strich 0 und 10)
  for (const mm of [0, 12.3, 22.4, 37.9, 80]) {
    const a = noniusAnsicht(mm / 1000);
    const flucht = a.nonius.filter((x) => Math.abs(x.x - Math.round(x.x)) < 1e-9).map((x) => x.i);
    if (flucht.length !== (mm % 1 === 0 ? 2 : 1) || flucht[0] !== a.strich) fail(w, `Öffnung ${mm} mm: fluchtende Striche ${flucht.join(",")}`);
  }
}

/** Reihe der Musterlösung von `l` mit Ablesungen, die um `vz` · Toleranz neben der Öffnung liegen (vz +1, −1 oder 0 = abwechselnd); `versatz`: Öffnung um so viel neben dem wahren Ring (m) */
function reihe(id: string, vz: number, versatz = 0): Messtabelle {
  let t = leereTabelle();
  (level(id).musterloesung.messreihe ?? []).forEach((teil, i) => {
    const z0 = normalisiere({ ...levelStart(DEF, level(id)), ...teil });
    const z = normalisiere({ ...z0, D1: z0.D1 + versatz, D2: z0.D2 + versatz });
    const tol = ableseToleranz(z);
    const s = vz === 0 ? (i % 2 ? 1 : -1) : vz;
    const ue = uebernehmen(DEF, z as unknown as SimZustand, t, 30, undefined, { D1: schieberSoll(z, 1) + s * tol });
    if (ue.fehler) throw new Error(`${id}: ${ue.fehler}`);
    t = ue.tabelle;
  });
  return t;
}

function worstCaseTest(fail: Fail, w: string) {
  for (const [id, aus] of [["beugung-6-h", "D1-U"], ["beugung-7-folie-x", "D1-U"]] as const) {
    const l = level(id);
    if (l.ziel.typ !== "ergebnis") continue;
    const a = DEF.auswertungen.find((x) => x.id === aus)!;
    const soll = l.ziel.wert;
    // (a) Öffnung genau am Ring, jede Ablesung um die Toleranz daneben; (b) zusätzlich steht die Öffnung 0,6 mm neben dem Ring (nahe an der größten erlaubten Abweichung 0,7 mm beim Ablesen, die Rundung auf 0,1 mm kommt dazu)
    for (const [versatz, name] of [[0, "Öffnung am Ring"], [0.0006, "Öffnung 0,6 mm zu weit"], [-0.0006, "Öffnung 0,6 mm zu eng"]] as const) {
      for (const vz of [1, -1, 0]) {
        let t: Messtabelle;
        try { t = reihe(id, vz, versatz); } catch (e) { fail(w, `Worst-Case ${id}: ${(e as Error).message}`); continue; }
        const lauf = auswerten(a, t);
        if ("fehler" in lauf.ergebnis) { fail(w, `Level ${id}: Worst-Case-Auswertung: ${lauf.ergebnis.fehler}`); continue; }
        const abw = Math.abs(lauf.ergebnis.wert / soll - 1);
        if (abw > l.ziel.relTol) fail(w, `Level ${id}: Worst-Case (${name}, Ablesungen ${vz === 0 ? "abwechselnd" : vz > 0 ? "alle zu groß" : "alle zu klein"}) weicht um ${(abw * 100).toFixed(1)} % ab, erlaubt sind ${l.ziel.relTol * 100} %`);
      }
    }
  }
}

function reihenTest(fail: Fail, w: string) {
  // Kontrollreihe (Folien vergleichen): abgelesene Zeilen zählen, nur übernommene nicht
  const l = level("beugung-9-folien-vergleich");
  const z0 = zustandVon("beugung-9-folien-vergleich");
  const lies = (eintragen: boolean): Messtabelle => {
    let t = leereTabelle();
    for (const folie of [0, 1]) {
      const z0r = normalisiere({ ...z0, folie });
      const [d1, d2] = ebenen(z0r);
      const z = normalisiere({ ...z0r, D1: ringDurchmesser(z0r, d1), D2: ringDurchmesser(z0r, d2) });
      t = uebernehmen(DEF, z as unknown as SimZustand, t, 30, undefined, eintragen ? { D1: schieberSoll(z, 1) } : undefined).tabelle;
    }
    return t;
  };
  if (!pruefeKontrollreihe(l, DEF, lies(true)).ok) fail(w, "Kontrollreihe: abgelesene Reihe gilt nicht");
  if (pruefeKontrollreihe(l, DEF, lies(false)).ok) fail(w, "Kontrollreihe: nicht abgelesene Zeilen zählen");
  // Einstiegslevel: drei abgelesene Durchmesser genügen, nicht abgelesene zählen nicht
  const u = level("beugung-10-nonius-ablesen");
  const zu = zustandVon("beugung-10-nonius-ablesen");
  let t = leereTabelle(), t2 = leereTabelle();
  for (const U of [3000, 5000, 8000]) {
    const zr = normalisiere({ ...zu, U });
    const [d1, d2] = ebenen(zr);
    const z = normalisiere({ ...zr, D1: ringDurchmesser(zr, d1), D2: ringDurchmesser(zr, d2) }) as unknown as SimZustand;
    const zb = z as unknown as BeugungZustand;
    t = uebernehmen(DEF, z, t, 30, undefined, { D1: schieberSoll(zb, 1) }).tabelle;
    t2 = uebernehmen(DEF, z, t2).tabelle;
  }
  if (!pruefeMessreihe(u, t).ok) fail(w, "Nonius ablesen üben: drei abgelesene Durchmesser gelten nicht");
  if (pruefeMessreihe(u, t2).ok) fail(w, "Nonius ablesen üben: nicht abgelesene Zeilen zählen");
  if (pruefeLevel(u, DEF, { tabelle: t }).ok !== true) fail(w, "Nonius ablesen üben: pruefeLevel");
  // nur eine der beiden Ablesungen eingetragen: Zeile bleibt offen
  const zr = normalisiere({ ...zu, U: 3000 });
  const [d1, d2] = ebenen(zr);
  const z = normalisiere({ ...zr, D1: ringDurchmesser(zr, d1), D2: ringDurchmesser(zr, d2) });
  const halb = uebernehmen(DEF, z as unknown as SimZustand, leereTabelle(), 30, undefined, { D1: schieberSoll(z, 1) });
  if (!halb.zeile || offeneAblesungen(halb.zeile).length) fail(w, "Mit abgelesenem D1 ist die Zeile noch offen");
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const id of ABLESE_LEVEL) {
    const l = level(id);
    texte.push(l.titel, l.aufgabe, ...l.tipps, l.lernziel ?? "", l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "", l.verstaendnis?.frage ?? "", ...(l.verstaendnis?.optionen ?? []), l.verstaendnis?.erklaerung ?? "");
    if (l.ziel.typ === "messreihe" || l.ziel.typ === "kontrollreihe") texte.push(l.ziel.beschreibung);
  }
  for (const r of BEUGUNG_REGLER) texte.push(r.name, ...(r.optionen ?? []).map((o) => o.name));
  for (const t of texte) {
    const ohne = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohne)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
  }
  // die bisherigen Level-ids bleiben (Fortschritt hängt daran)
  const ids = BEUGUNG_LEVEL.map((l) => l.id);
  for (const alt of ["beugung-1-ring", "beugung-2-vorhersage", "beugung-3-magnet", "beugung-4-lambda", "beugung-5-messreihe", "beugung-6-h", "beugung-7-folie-x", "beugung-8-relativistisch", "beugung-9-folien-vergleich"]) if (!ids.includes(alt)) fail(w, `Level-id ${alt} fehlt`);
}
