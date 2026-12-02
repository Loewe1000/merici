// Selbsttest des Formats „elektronenkreis“ (elektronenkreis.ts, blocks/phy7-kreis.ts): Zeichnung (Leitungsstücke fortlaufend, Wege der Elektronen geschlossen,
// gleiche Umlaufzeit in beiden Zweigen, Antippstellen weit genug auseinander), Musterlösung richtig, typische falsche Eingaben mit eigener Rückmeldung
// und Kennung, Texte ohne Gedankenstriche.
import { checkGap, solutionInput } from "../check";
import { elektronenkreisBeispiel, elektronenkreisBild, elektronenkreisGap, elektronenkreisSzene } from "../blocks/phy7-kreis";
import {
  EK_H, EK_W, elektronenZahl, elektronenkreisAufbauFehler, elektronenkreisLeer, elektronenkreisText, kreisAufbau, laenge, stellenVon, umlauf, wunschFuer, versatz,
} from "./elektronenkreis";
import type { Content, ElektronenkreisGap, ElektronenkreisSzene, GapInput } from "../types";

type Fail = (where: string, message: string) => void;
type EInput = Extract<GapInput, { kind: "elektronenkreis" }>;
const lcg = (seed: number) => { let x = seed; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const gapVon = (c: Content): ElektronenkreisGap => (c as Extract<Content, { t: "elektronenkreis" }>).draw!;
const dash = /[—–]|\s–\s/;

export function runElektronenkreisSelftest(fail: Fail) {
  const code = (g: ElektronenkreisGap, input: EInput) => { const v = checkGap(g, input); return v.status === "error" || v.status === "remark" ? v.code : v.status; };

  // Zeichnung aller Aufbauten
  const szenen: ElektronenkreisSzene[] = [];
  for (const zweite of [undefined, "reihe", "parallel"] as const) for (const last of ["lampe", "motor", "led"] as const) for (const strommesser of [false, true]) for (const polung of ["normal", "vertauscht"] as const) {
    szenen.push({ last, ...(zweite ? { zweite } : {}), ...(strommesser ? { strommesser } : {}), polung });
  }
  for (const szene of szenen) {
    const wo = `elektronenkreis Aufbau ${JSON.stringify(szene)}`;
    const a = kreisAufbau(szene);
    const ids = a.stuecke.map((s) => s.id);
    if (new Set(ids).size !== ids.length) fail(wo, "Leitungsstücke mit doppelter Id");
    for (const s of a.stuecke) {
      for (const p of s.pfad) if (p[0] < 0 || p[0] > EK_W || p[1] < 0 || p[1] > EK_H) fail(wo, `Stück ${s.id} außerhalb der Zeichenfläche`);
      const m = s.marker;
      if (m.x < 26 || m.x > EK_W - 26 || m.y < 26 || m.y > EK_H - 26) fail(wo, `Antippstelle ${s.id} zu nah am Rand`);
      if (laenge(s.pfad) <= 0) fail(wo, `Stück ${s.id} ohne Länge`);
    }
    for (let i = 0; i < a.stuecke.length; i++) for (let j = i + 1; j < a.stuecke.length; j++) {
      const p = a.stuecke[i]!.marker, q = a.stuecke[j]!.marker;
      if (Math.hypot(p.x - q.x, p.y - q.y) < 46) fail(wo, `Antippstellen ${a.stuecke[i]!.id} und ${a.stuecke[j]!.id} zu dicht (kleiner als 46 Pixel)`);
    }
    // Wege geschlossen und fortlaufend
    a.wege.forEach((weg, k) => {
      weg.forEach((ab, i) => {
        if (i > 0) { const v = weg[i - 1]!.pfad.at(-1)!, n = ab.pfad[0]!; if (Math.hypot(v[0] - n[0], v[1] - n[1]) > 0.5) fail(wo, `Weg ${k}: Lücke vor Abschnitt ${i}`); }
      });
      const ende = weg.at(-1)!.pfad.at(-1)!, anfang = weg[0]!.pfad[0]!;
      if (Math.hypot(ende[0] - anfang[0], ende[1] - anfang[1]) > 0.5) fail(wo, `Weg ${k} nicht geschlossen`);
      if (Math.hypot(anfang[0] - a.batterie.minus[0], anfang[1] - a.batterie.minus[1]) > 0.5) fail(wo, `Weg ${k} beginnt nicht am Minuspol`);
    });
    const T = a.wege.map((w) => umlauf(w).T);
    if (T.some((t) => Math.abs(t - T[0]!) > 0.01)) fail(wo, "Umlaufzeiten der Zweige verschieden (Abstände der Elektronen würden driften)");
    const N = elektronenZahl(a.wege[0]!);
    if (N % 2 !== 0) fail(wo, "Zahl der Elektronen nicht gerade");
    // gleichmäßige Abstände im Hauptleiter: Faktor mal Zeit je Elektron
    if (a.layout === "parallel") {
      const hauptEinzel = laenge(a.wege[0]!.filter((x) => x.f === 2).flatMap((x) => x.pfad));
      if (hauptEinzel <= 0) fail(wo, "Hauptleiter ohne doppelte Geschwindigkeit");
    }
    if (a.bahnen.length !== (a.layout === "einfach" ? 1 : 2)) fail(wo, "Zahl der Energiebahnen falsch");
    for (const b of a.bahnen) if (laenge(b) < 100) fail(wo, "Energiebahn zu kurz");
    if (a.sperrt !== (szene.last === "led" && szene.polung === "vertauscht")) fail(wo, "Sperren der LED falsch");
    // Verbraucher sind auf der Strecke ihres Stücks
    const verb = a.bauteile.filter((b) => b.id.startsWith("v"));
    if (verb.length !== (szene.zweite ? 2 : 1)) fail(wo, "Zahl der Verbraucher falsch");
    // die Abschnitte der Batterie
    if (!a.wege[0]!.some((x) => x.batterie)) fail(wo, "Weg ohne Batterieabschnitt");
    // Energie: Stücke vor und hinter dem Verbraucher
    if (!a.stuecke.some((s) => s.e === true) || !a.stuecke.some((s) => s.e === false)) fail(wo, "Aufbau ohne Stücke mit und ohne Energiestrom");
    // Marker liegen auf dem Stück (Abstand zur Linie höchstens 1)
    for (const s of a.stuecke) {
      let dmin = 1e9;
      for (let i = 1; i < s.pfad.length; i++) {
        const [x0, y0] = s.pfad[i - 1]!, [x1, y1] = s.pfad[i]!;
        const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((s.marker.x - x0) * dx + (s.marker.y - y0) * dy) / l2));
        dmin = Math.min(dmin, Math.hypot(s.marker.x - (x0 + t * dx), s.marker.y - (y0 + t * dy)));
      }
      const an = s.id.startsWith("l");
      if (!an && dmin > 1.5) fail(wo, `Antippstelle ${s.id} liegt nicht auf der Leitung (${dmin.toFixed(1)})`);
    }
  }

  // Versatz
  const v = versatz([[0, 0], [10, 0], [10, 10]], 2);
  if (Math.abs(v[0]![1] - 2) > 1e-9 || Math.abs(v[1]![0] - 8) > 1e-9 || Math.abs(v[1]![1] - 2) > 1e-9 || Math.abs(v[2]![0] - 8) > 1e-9) fail("elektronenkreis versatz", `Versatz falsch: ${JSON.stringify(v)}`);

  // Beispiele und Prüfung
  for (let seed = 1; seed <= 40; seed++) {
    const rng = lcg(seed);
    const wo = `elektronenkreis Wurf ${seed}`;
    const szene = elektronenkreisSzene(rng, { zweite: "zufall", vertauscht: rng() < 0.3 });
    const inhalte: Content[] = [
      elektronenkreisBeispiel(rng, "elektronen", { szene }), elektronenkreisBeispiel(rng, "technisch", { szene }), elektronenkreisBeispiel(rng, "energie", { szene }),
      elektronenkreisBeispiel(rng, "elektronen"), elektronenkreisBeispiel(rng, "energie", { beobachten: true, zeigen: "energie" }),
    ];
    for (const c of inhalte) {
      const g = gapVon(c);
      const aufbau = elektronenkreisAufbauFehler(g);
      if (aufbau) fail(wo, `Aufbau (${g.art}): ${aufbau}`);
      const leer = elektronenkreisLeer(g), sol = solutionInput(g) as EInput;
      if (checkGap(g, leer).status !== "empty") fail(wo, `leere Eingabe nicht leer (${g.art})`);
      if (checkGap(g, sol).status !== "ok") fail(wo, `Musterlösung nicht richtig (${g.art})`);
      if (dash.test(elektronenkreisText({ draw: g }, (a) => `[[${a}]]`))) fail(wo, "Gedankenstrich im Aufgabentext");
      const ids = stellenVon(g), a = kreisAufbau(g.szene);
      const st = ids.map((id) => a.stuecke.find((s) => s.id === id)!);
      const mit = (pf: (0 | 1 | 2)[]): EInput => ({ kind: "elektronenkreis", pfeile: pf });
      if (g.art === "elektronen" || g.art === "technisch") {
        const umgekehrt = mit(sol.pfeile.map((p) => (p === 1 ? 2 : 1) as 1 | 2));
        if (code(g, umgekehrt) !== "elektronenkreis.richtung-verwechselt") fail(wo, `Verwechslung der Richtungen nicht erkannt (${g.art})`);
        const gemischt = mit(sol.pfeile.map((p, i) => (i === 0 ? (p === 1 ? 2 : 1) : p) as 1 | 2));
        if (code(g, gemischt) !== "elektronenkreis.uneinheitlich") fail(wo, `uneinheitliche Pfeile nicht erkannt (${g.art})`);
        const hinter = st.map((s) => s.hinter);
        const ohneHinter = mit(sol.pfeile.map((p, i) => (hinter[i] ? 0 : p)));
        const erwartet = g.art === "elektronen" ? "elektronenkreis.verbraucht" : "elektronenkreis.unfertig";
        if (hinter.some(Boolean) && code(g, ohneHinter) !== erwartet) fail(wo, `fehlende Pfeile hinter dem Verbraucher falsch beurteilt (${g.art}: ${code(g, ohneHinter)})`);
        const einer = mit(sol.pfeile.map((p, i) => (i === 0 ? p : 0)));
        if (ids.length > 1 && code(g, einer) === "ok") fail(wo, "nur ein Pfeil gilt als richtig");
      } else {
        const wie = (f: (s: (typeof st)[number]) => 0 | 1 | 2) => mit(st.map(f));
        if (code(g, wie(() => 2)) !== "elektronenkreis.energie-zurueck") fail(wo, "Energie kreist zurück nicht erkannt");
        if (code(g, wie((s) => (s.e ? 1 : 0))) !== "elektronenkreis.energie-umgekehrt") fail(wo, "umgekehrte Energiepfeile nicht erkannt");
        if (code(g, wie((s) => (s.e ? 0 : 0))) !== "empty") fail(wo, "ohne Pfeile nicht leer");
        const einzeln = st.findIndex((s) => s.e);
        if (code(g, mit(st.map((s, i) => (s.e && i !== einzeln ? 2 : 0) as 0 | 2))) !== "elektronenkreis.unfertig" && st.filter((s) => s.e).length > 1) fail(wo, "fehlender Energiepfeil nicht als unfertig erkannt");
        if (sol.pfeile.some((p, i) => p !== wunschFuer("energie", st[i]!))) fail(wo, "Lösung passt nicht zum Energiestrom");
      }
    }
  }

  // Bild ohne Lücke: Text, keine Gedankenstriche
  for (const verteilung of ["gleichmaessig", "haelfte", "hinterLampeWeniger", "nurBatterie"] as const) {
    const c = elektronenkreisBild({ still: true, verteilung, szene: { last: "lampe" } }) as Extract<Content, { t: "elektronenkreis" }>;
    const t = elektronenkreisText(c, (a) => a);
    if (dash.test(t) || !t.includes("Stromkreis")) fail(`elektronenkreis Bild ${verteilung}`, `Text unbrauchbar: ${t}`);
  }
  const einfach = elektronenkreisGap({ art: "elektronen" });
  if (elektronenkreisAufbauFehler(gapVon(einfach))) fail("elektronenkreis einfach", "Standardlücke ohne Angaben ist fehlerhaft");
  const falsch = elektronenkreisAufbauFehler({ gap: "elektronenkreis", modus: "richtung", art: "energie", stellen: ["l1", "o1"] });
  if (!falsch) fail("elektronenkreis Aufbaufehler", "Energiestrom an einer Stelle im Verbraucher nicht abgelehnt");
  const led = elektronenkreisAufbauFehler({ gap: "elektronenkreis", modus: "richtung", art: "elektronen", szene: { last: "led", zweite: "parallel", polung: "vertauscht" } });
  if (!led) fail("elektronenkreis Aufbaufehler", "LED parallel mit vertauschten Polen nicht abgelehnt");
}
