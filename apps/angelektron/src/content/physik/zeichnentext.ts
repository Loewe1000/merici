// Textform der Zeichenformate (Kraftpfeile, Zeiger, Feldlinien, Dreifinger-Regel) für Vorlesen, Gutachter-Auszüge (scripts/dump-tasks.ts)
// und MCP (server/mcp/tasktext.ts). `mark` verpackt die Lösung (dump: „[[…]]“); Zahlen mit Komma.
import type { DreifingerContent, FeldlinienContent, KraftpfeileContent, PfeilAnzeige, PfeilZiel, SchaltplanContent, StrahlengangContent, ZeigerContent } from "../types";
import { aufbauText, ARTWORT, gesamtnetz, schaltSolution } from "./schaltplan";
import { strahlTextTeile } from "./strahlen";
import { deZahl } from "./skalaGeo";
import { feldRegel } from "./feldcheck";
import { dreifingerLoesung, GROESSE_NAME, RAUM_NAME } from "./dreifinger";
import { RAUM_RICHTUNGEN } from "../types";
import { richtungGrad } from "./pfeile";

type Mark = (answer: string) => string;

const z = (v: number) => deZahl(Number(v.toFixed(2)));
const pkt = (p: readonly number[]) => `(${z(p[0]!)}|${z(p[1]!)})`;
const vek = (dx: number, dy: number) => `${z(dx)}|${z(dy)}`;
const winkel = (dx: number, dy: number) => `${z(Math.round(richtungGrad(dx, dy)))}°`;

const anzeige = (p: PfeilAnzeige) => `${p.name ?? "Pfeil"} von ${pkt(p.von)} um (${vek(p.dx, p.dy)})${p.gestrichelt ? " gestrichelt" : ""}`;
const ziel = (t: PfeilZiel, mark: Mark) => `${t.name}${t.von ? ` ab ${pkt(t.von)}${t.fest ? " (fest)" : ""}` : ""}: ${mark(`(${vek(t.dx, t.dy)}), Länge ${z(Math.hypot(t.dx, t.dy))} Kästchen, Richtung ${winkel(t.dx, t.dy)}`)}`;

export function kraftText(c: KraftpfeileContent, mark: Mark): string {
  const s = c.szene;
  const kopf = `Kraftpfeile im Raster ${s.breite} × ${s.hoehe} Kästchen, Maßstab 1 Kästchen entspricht ${z(s.masstab.je)} ${s.masstab.einheit}`;
  const teile: string[] = [];
  if (s.ebene) teile.push(`schiefe Ebene ${z(s.ebene.winkel)}°`);
  for (const k of s.koerper ?? []) teile.push(`${k.name ?? k.art} bei ${pkt([k.x, k.y])}`);
  if (s.pfeile?.length) teile.push("gezeigt: " + s.pfeile.map(anzeige).join("; "));
  if (s.punkte?.length) teile.push("Angriffspunkte zum Antippen: " + s.punkte.map(pkt).join(" "));
  const g = c.draw;
  if (g?.modus === "zeichnen") teile.push("Pfeile zeichnen (Angriffspunkt antippen, Spitze ziehen; Raster " + z(s.snap ?? 0.5) + " Kästchen): " + (g.ziele ?? []).map((t) => ziel(t, mark)).join("; "));
  if (g?.modus === "waehlen" && g.waehlen) {
    const w = g.waehlen;
    teile.push(`${w.art === "wechselwirkung" ? "Wechselwirkungspaar" : "Kräftegleichgewicht"} kennzeichnen (zwei Pfeile antippen): ${mark(w.richtig.map((i) => w.pfeile[i]?.name).join(" und "))}; Pfeile: ${w.pfeile.map((p, i) => `${i + 1} ${p.name} am Körper ${p.koerper + 1}`).join(", ")}`);
  }
  return `${kopf}${teile.length ? ": " + teile.join(". ") : ""}${c.caption ? `. ${c.caption}` : ""}`;
}

export function zeigerText(c: ZeigerContent, mark: Mark): string {
  const s = c.szene;
  const teile: string[] = [];
  if (s.pfeile?.length) teile.push("gezeigt: " + s.pfeile.map(anzeige).join("; "));
  if (c.draw) teile.push("Zeiger zeichnen (Phase gegen den Uhrzeigersinn von der waagerechten Achse; Länge in Kästchen): " + c.draw.ziele.map((t) => ziel(t, mark)).join("; "));
  return `Zeigerdarstellung (Kreis mit Radius ${z(s.radius)} Kästchen)${teile.length ? ": " + teile.join(". ") : ""}${c.caption ? `. ${c.caption}` : ""}`;
}

export function feldText(c: FeldlinienContent, mark: Mark): string {
  const g = c.draw;
  const q = (x: NonNullable<FeldlinienContent["quelle"]>): string => {
    switch (x.art) {
      case "stab": return `Stabmagnet (Nordpol ${x.nord})`;
      case "hufeisen": return `Hufeisenmagnet (Nordpol ${x.nord})`;
      case "erde": return "Erde mit Magnetfeld";
      case "spule": return `Spule (Strom vorne ${x.vorne})`;
      case "leiter": return `gerader Leiter (Strom ${x.strom})`;
      case "kondensator": return `Plattenkondensator (positive Platte ${x.plus})`;
      case "ladungen": return `Punktladungen ${x.ladungen.join(" ")}`;
    }
  };
  if (g?.modus === "bild") return `Feldlinienbild wählen: ${(g.bilder ?? []).map((b, i) => `${i + 1} ${q(b)}${i === g.richtig ? " " + mark("richtig") : ""}`).join("; ")}`;
  if (g?.modus === "richtung") return `Feldlinienbild ${g.quelle ? q(g.quelle) : ""} ohne Richtung, Richtungsmarken an ${g.markiert?.length ?? 0} Linien setzen: ${mark((g.soll ?? []).map((s) => (s === 1 ? "wie gezeichnet" : "entgegen")).join(", "))}. Regel: ${g.regel ?? (g.quelle ? feldRegel(g.quelle) : "")}`;
  if (g?.modus === "kompass") return `Feldlinienbild ${g.quelle ? q(g.quelle) : ""}, Kompassnadeln drehen (rot = Nordpol der Nadel): ${(g.nadeln ?? []).map((n, i) => `Nadel ${i + 1} bei (${Math.round(n.x)}|${Math.round(n.y)}) ${mark(`${z(g.sollWinkel?.[i] ?? 0)}°`)}`).join("; ")} (Toleranz ±${z(g.tol ?? 30)}°)`;
  return `Feldlinienbild ${c.quelle ? q(c.quelle) : ""}${c.caption ? `. ${c.caption}` : ""}`;
}

export function dreifingerText(c: DreifingerContent, mark: Mark): string {
  const g = c.draw;
  const l = dreifingerLoesung(g);
  const gegeben = (["strom", "feld", "kraft"] as const).filter((s) => g.gegeben[s] !== undefined).map((s) => `${GROESSE_NAME[s]} ${RAUM_NAME[RAUM_RICHTUNGEN[g.gegeben[s]!]!]}`);
  const gesucht = g.gesucht.map((s) => `${GROESSE_NAME[s]}: ${mark(RAUM_NAME[RAUM_RICHTUNGEN[l[s]]!])}`);
  return `Dreifinger-Regel (${g.ladung}e Ladung${c.stromName ? ", " + c.stromName : ""}), gegeben: ${gegeben.join(", ")}; gesucht aus sechs Raumrichtungen: ${gesucht.join("; ")}`;
}

export function schaltText(c: SchaltplanContent, mark: Mark): string {
  const g = c.draw;
  const aufbau = g?.aufbau ?? c.aufbau;
  const kopf = aufbau ? `Schaltplan (Raster ${aufbau.breite} × ${aufbau.hoehe} Punkte)` : "Schaltplan";
  const fest = aufbau ? aufbauText(aufbau, g?.leiste) : "";
  const teile: string[] = [fest].filter(Boolean);
  if (g?.modus === "bauen") {
    teile.push(`Bauteile in der Leiste zum Setzen (Antippen: Bauteil, dann Rasterpunkt; Klemme antippen, dann zweite Klemme): ${(g.leiste ?? []).map((t) => `${ARTWORT[t.art]}${t.name ? " " + t.name.replace("_", "") : ""}`).join(", ")}`);
    if (g.struktur?.length) teile.push("Bedingungen: " + g.struktur.map((s) => (s.art === "wechsel" ? `${s.a.replace("_", "")} und ${s.b.replace("_", "")} als Wechselschaltung für ${s.lampe.replace("_", "")}` : `${s.a.replace("_", "")} und ${s.b.replace("_", "")} ${s.art === "reihe" ? "in Reihe" : "parallel"}`)).join("; "));
    if (g.szenarien?.length) teile.push("Verhalten: " + g.szenarien.map((sz) => `${Object.entries(sz.schalter ?? {}).map(([k, v]) => `${k.replace("_", "")} ${v ? "zu" : "offen"}`).join(", ") || "Ausgangszustand"}${sz.weg?.length ? `, ${sz.weg.map((n) => n.replace("_", "")).join(", ")} herausgedreht` : ""} gibt ${sz.leuchtet.length ? sz.leuchtet.map((n) => n.replace("_", "")).join(" und ") + " an" : "alles aus"}`).join("; "));
    const l = g.loesung;
    if (l) teile.push("Lösung " + mark(`${l.teile.map((p, i) => (p ? `${g.leiste?.[i]?.name?.replace("_", "") ?? ARTWORT[g.leiste![i]!.art]} bei (${p.x}|${p.y})` : null)).filter(Boolean).join(", ")}; ${l.drahte.length} Leitungen`));
  } else if (g?.modus === "lesen") {
    const m = gesamtnetz(g);
    const sol = schaltSolution(g).wahl.filter((i) => i >= 0).map((i) => m.teile[i]!.name?.replace("_", "") ?? "?");
    teile.push(`Welche Lampen leuchten? Lampen antippen: ${mark(sol.length ? sol.join(" und ") : "keine")}`);
  } else if (g?.modus === "stellen") {
    teile.push(`Schalter umlegen und Lampen herausdrehen (antippen), so dass leuchtet: ${mark((g.soll ?? []).map((n) => n.replace("_", "")).join(" und ") || "keine Lampe")}`);
  }
  return `${kopf}${teile.length ? ": " + teile.join(". ") : ""}${c.caption ? `. ${c.caption}` : ""}`;
}

export function strahlText(c: StrahlengangContent, mark: Mark): string {
  const s = c.szene;
  const teile = strahlTextTeile(s, c.draw, mark);
  return `Strahlengang im Raster ${s.breite} × ${s.hoehe} Kästchen (Punkte antippen, Raster ${deZahl(s.snap ?? 0.5)} Kästchen)${teile.length ? ": " + teile.join(". ") : ""}${c.caption ? `. ${c.caption}` : ""}`;
}
