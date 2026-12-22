// Loben-Karten (server/praise.ts): Vertrag zwischen Server und Oberfläche.
//   GET  /api/me/praise                                → PraiseCard[] (Kind: eigene Karten, neueste zuerst)
//   POST /api/me/praise/:id/open                       → { ok }   (Kind tippt die Karte an: „geöffnet“; /seen ist ein Alias)
//   POST /api/me/praise/:id/thanks                     → { ok }   (optionales „Danke“, ein Tipp)
//   GET  /api/classes/:id/praise?days=               → PraiseOverviewRow[] (Lehrkraft, Ansehen-Zugriff)
//   GET  /api/classes/:id/praise/queue                → PraiseQueue (Kinder mit Anlass, ohne Rangliste)
//   DELETE /api/classes/:id/praise/:pid               → { ok }   (Karte zurückziehen, Bearbeiten-Zugriff)
//   GET  /api/classes/:id/students/:sid/praise         → { reasons, sent } (Lehrkraft)
//   POST /api/classes/:id/students/:sid/praise {blockIds?, message?, templateIds?, compose?} → PraiseCard (Lehrkraft, Bearbeiten-Zugriff)
//   GET  /api/me/praise-templates                      → PraiseTemplateSet (Lehrkraft, privat: die eigenen Vorlagen, sonst Startwerte)
//   PUT  /api/me/praise-templates {templates: {grund: [{id?, text}]}} → PraiseTemplateSet (leere Liste = zurück auf die Startwerte)

import { profil } from "./profil.ts";

/** Hintergrundmotive der Karte (Bilder unter /lob/<motiv>.webp) */
export const PRAISE_MOTIFS = ["sonne", "wiese", "sterne", "wellen"] as const;
export type PraiseMotif = (typeof PRAISE_MOTIFS)[number];

/** Ruhezeit je Kind: so viele Tage nach einer Karte nur mit besonderem Anlass „Lob fällig“ (server/praise.ts: praiseDue) */
export const PRAISE_QUIET_DAYS = 28;

/** Pseudo-Übung des Anlasses „viel geübt“ (Fleiß): keine echte Übung, title = „an 4 der letzten 7 Tage geübt“ bzw. „52 Aufgaben in den letzten 7 Tagen geübt“ */
export const PRAISE_FLEISS_ID = "@fleiss";

/**
 * Ein Anlass (Grund) einer Karte. Neu: ein Anlass je Grund (blockId = "@sicher", "@besser", "@tage", "@aufgaben", "@trend", "@streak");
 * die einzelnen Übungen von „sicher“/„besser“ stehen in ids/titles. Alte Karten haben eine Übung je Anlass (blockId = Übung) und
 * „fleiss“ (viel geübt); sie werden weiter gelesen.
 */
/** Umfang von „Kapitel sicher“: ganzes Kapitel, ein ganzes Unterkapitel oder nur die bisher verteilten Übungen */
export type PraiseScope = "kapitel" | "abschnitt" | "verteilt";

export interface PraiseReason {
  blockId: string;
  title: string;
  kind: "sicher" | "besser" | "fleiss" | "tage" | "aufgaben" | "trend" | "streak" | "kapitel" | "dran" | "kapitelsicher";
  /** zusammengefasste Übungen (sicher/besser) bzw. Kapitel (kapitel): IDs und Titel */
  ids?: string[];
  titles?: string[];
  /** kapitelsicher, passend zu titles: was „sicher“ umfasst (fehlt bei alten Karten = ganzes Kapitel) */
  scopes?: PraiseScope[];
  /** Anzahl Übungen (sicher/besser) */
  count?: number;
  /** tage: Übungstage in den letzten 7 Tagen */
  days?: number;
  /** aufgaben: Aufgaben in den letzten 7 Tagen */
  tasks?: number;
  /** streak: Wochen in Folge mit erreichtem Wochenziel */
  weeks?: number;
}

const ALL_GROUND_KEYS = ["sicher", "besser", "tage", "aufgaben", "trend", "streak", "kapitel", "dran", "kapitelsicher", "allgemein"] as const;
export type PraiseGround = (typeof ALL_GROUND_KEYS)[number];
/** Gründe zum Loben, zu denen die Lehrkraft Vorlagen hat (allgemein = ohne Anlass); „kapitel“ (Kurse) nur, wo das Fach es im Profil angibt */
export const PRAISE_GROUND_KEYS: readonly PraiseGround[] = ALL_GROUND_KEYS.filter((key) => key !== "kapitel" || !!profil.lobKapitel);
export const PRAISE_GROUND_IDS: Record<Exclude<PraiseGround, "allgemein">, string> = { sicher: "@sicher", besser: "@besser", tage: "@tage", aufgaben: "@aufgaben", trend: "@trend", streak: "@streak", kapitel: "@kapitel", dran: "@dran", kapitelsicher: "@kapitelsicher" };

/** Schwellen der Gründe (Server: server/praise.ts, lernstand-rules.ts), hier nur zur Anzeige */
export interface PraiseGroundInfo { key: PraiseGround; label: string; hint: string; placeholders: string[]; defaults: string[] }

/** Text-Bausteine zum Antippen: konkret, verdient, auf den Lernweg bezogen (nicht „du bist schlau“) */
export const PRAISE_SNIPPETS = [
  "Du bist drangeblieben, das sieht man.",
  `Du hast dir Zeit genommen und genau ${profil.gearbeitet ?? "gerechnet"}.`,
  "Du hast aus deinen Fehlern gelernt und es nochmal versucht.",
  "Deine Übung von dieser Woche hat sich gelohnt.",
  "Du hast eine schwierigere Stufe gewagt.",
  "Du hast regelmäßig geübt, das zahlt sich aus.",
] as const;

const ALL_GROUNDS: readonly PraiseGroundInfo[] = [
  {
    key: "sicher", label: "Übungen jetzt sicher", hint: "Seit Montag der letzten Woche in mindestens 5 Übungen sicher geworden, alle zusammen in einem Satz.",
    placeholders: ["name", "anzahl", "übungen", "übung"],
    defaults: ["{anzahl} Übungen kannst du jetzt sicher, stark!", "Bei {übungen} bist du jetzt sicher, super!", "Das Üben hat sich gelohnt: {übungen} kannst du jetzt sicher."],
  },
  {
    key: "besser", label: "Deutlich besser geworden", hint: `In einer Übung auf derselben Stufe deutlich öfter ${profil.geklappt ? "ohne Scheitern" : "ohne Lösungsweg"} gelöst. Wird nicht mehr vorgeschlagen, gilt nur noch für ältere Karten.`,
    placeholders: ["name", "anzahl", "übungen", "übung"],
    defaults: ["Bei {übungen} bist du deutlich besser geworden, stark!", "{name}, bei {übungen} sieht man, dass sich das Üben lohnt."],
  },
  {
    key: "tage", label: "An vielen Tagen geübt", hint: "In den letzten 7 Tagen an mindestens 5 verschiedenen Tagen geübt.",
    placeholders: ["name", "tage"],
    defaults: ["In den letzten 7 Tagen hast du an {tage} Tagen geübt, so bleibt es hängen!", "An {tage} der letzten 7 Tage geübt, das zahlt sich aus."],
  },
  {
    key: "aufgaben", label: "Viele Aufgaben geübt", hint: "In den letzten 7 Tagen mindestens 100 Aufgaben geübt.",
    placeholders: ["name", "aufgaben"],
    defaults: ["Du hast {aufgaben} Aufgaben geübt, toll drangeblieben!", "{aufgaben} Aufgaben in den letzten 7 Tagen, das ist richtig viel Übung."],
  },
  {
    key: "trend", label: "Positiver Trend", hint: "In den letzten 14 Tagen deutlich mehr Aufgaben gleich richtig gelöst als in den 14 Tagen davor (mindestens 15 Prozentpunkte, je mindestens 20 Aufgaben).",
    placeholders: ["name"],
    defaults: ["Du wirst von Woche zu Woche besser, das sieht man!", "Dein Üben wirkt: Du löst immer mehr Aufgaben gleich beim ersten Versuch."],
  },
  {
    key: "streak", label: "Langer Wochenziel-Streak", hint: "Das Wochenziel in mindestens 4 Wochen erreicht (Ferien zählen nicht, eine verpasste Woche je 4 Wochen wird überbrückt).",
    placeholders: ["name", "wochen"],
    defaults: ["Seit {wochen} Wochen erreichst du dein Wochenziel, das ist stark!", "{wochen} Wochen am Ball geblieben, Respekt!"],
  },
  {
    key: "kapitel", label: "Kapitel geschafft", hint: "In den letzten 14 Tagen alle Pflicht-Level eines Kurs-Kapitels gelöst (Kurse, nicht Übungen).",
    placeholders: ["name", "anzahl", "kapitel"],
    defaults: ["{kapitel} hast du geschafft, das war viel Knobelarbeit!", "Du hast {kapitel} komplett gelöst, stark drangeblieben!", "Geschafft: {kapitel}. Auf zum nächsten Schritt!"],
  },
  {
    key: "dran", label: "Drangeblieben", hint: "Eine Übung fiel in der ersten Runde schwer (unter 60 % ohne Lösungsweg) und ist nach mindestens 4 Runden jetzt sicher. Besonderer Anlass: wird auch vorgeschlagen, wenn das Kind kürzlich gelobt wurde.",
    placeholders: ["name", "anzahl", "übungen", "übung"],
    defaults: ["Bei {übung} hast du nicht aufgegeben, und jetzt kannst du es sicher. Stark!", "{übung} war am Anfang schwer. Du bist drangeblieben und kannst es jetzt sicher!", "{name}, du hast bei {übungen} so lange geübt, bis es sicher sitzt. Das ist echtes Durchhalten!"],
  },
  {
    key: "kapitelsicher", label: "Ganzes Kapitel sicher", hint: "Seit Montag der letzten Woche in allen verteilten Übungen eines Kapitels sicher (mindestens 2 Übungen). Ist nicht das ganze Kapitel verteilt, nennt die Karte stattdessen das Unterkapitel oder die verteilten Übungen, ohne diese Vorlagen. Besonderer Anlass: wird auch vorgeschlagen, wenn das Kind kürzlich gelobt wurde.",
    placeholders: ["name", "kapitel"],
    defaults: ["Im ganzen Kapitel {kapitel} bist du jetzt sicher. Großartig!", "{kapitel}: Alle Übungen kannst du jetzt sicher. Darauf kannst du stolz sein!"],
  },
  {
    key: "allgemein", label: "Allgemein (ohne Anlass)", hint: "Sätze zum Antippen, wenn es keinen Anlass gibt oder du etwas ergänzen willst.",
    placeholders: ["name"],
    defaults: [...PRAISE_SNIPPETS],
  },
];
export const PRAISE_GROUNDS: readonly PraiseGroundInfo[] = ALL_GROUNDS.filter((ground) => PRAISE_GROUND_KEYS.includes(ground.key));

export interface PraiseTemplate { id: string; text: string }
export type PraiseTemplates = Record<PraiseGround, PraiseTemplate[]>;
export interface PraiseTemplateSet { templates: PraiseTemplates; /** Grund hat eigene Vorlagen (sonst Startwerte) */ custom: Record<PraiseGround, boolean> }

export const PRAISE_TEMPLATE_MAX_LENGTH = 200;
export const PRAISE_TEMPLATES_PER_GROUND = 8;

/** Startwerte mit festen IDs („default:sicher:0“), damit auch sie im Wechsel nicht doppelt kommen */
export function defaultPraiseTemplates(): PraiseTemplates {
  return Object.fromEntries(PRAISE_GROUNDS.map((g) => [g.key, g.defaults.map((text, i) => ({ id: `default:${g.key}:${i}`, text }))])) as PraiseTemplates;
}

/** Vorname = erstes Wort des Namens */
export const praiseFirstName = (name: string): string => name.normalize("NFC").trim().split(/\s+/)[0] ?? "";

/** Welcher Grund gehört zu einem Anlass (alte Karten: „fleiss“ nach dem Titel) */
export function groundOfReason(r: Pick<PraiseReason, "kind" | "title">): Exclude<PraiseGround, "allgemein"> {
  if (r.kind !== "fleiss") return r.kind;
  return /^\d+ Aufgaben/.test(r.title) ? "aufgaben" : "tage";
}

/**
 * Übungen im Lobsatz: eine wird genannt („„Runden““), mehrere nur gezählt („3 Übungen“), eine Liste von Übungstiteln
 * liest sich wie vom Programm geschrieben, nicht von der Lehrkraft
 */
const exercisesText = (titles: readonly string[]): string =>
  titles.length === 1 ? `„${titles[0]}“` : `${titles.length} Übungen`;

/** Werte der Platzhalter für einen Anlass */
export function praiseVars(r: PraiseReason, firstName: string): Record<string, string> {
  const vars: Record<string, string> = { name: firstName };
  const titles = r.titles?.length ? r.titles : [r.title];
  if (r.kind === "sicher" || r.kind === "besser" || r.kind === "dran") {
    vars["anzahl"] = String(r.count ?? titles.length);
    vars["übungen"] = exercisesText(titles);
    vars["übung"] = titles[0] ? `„${titles[0]}“` : "";
  }
  if (r.kind === "kapitelsicher") vars["kapitel"] = titles.map((t) => `„${t}“`).join(" und ");
  if (r.kind === "tage" || r.kind === "fleiss") vars["tage"] = String(r.days ?? /an (\d+)/.exec(r.title)?.[1] ?? "");
  if (r.kind === "aufgaben" || r.kind === "fleiss") vars["aufgaben"] = String(r.tasks ?? /(\d+) Aufgaben/.exec(r.title)?.[1] ?? "");
  if (r.kind === "kapitel") {
    vars["anzahl"] = String(r.count ?? titles.length);
    vars["kapitel"] = titles.length === 1 ? `Das Kapitel „${titles[0]}“` : `${titles.length} Kapitel`;
  }
  if (r.kind === "streak") vars["wochen"] = String(r.weeks ?? /(\d+)/.exec(r.title)?.[1] ?? "");
  return vars;
}

/** Platzhalter {name} … ersetzen; „{anzahl} Übungen“ wird bei 1 zu „1 Übung“; Schreibweise ue/ö-frei ({uebungen}) geht auch */
export function renderPraiseTemplate(text: string, vars: Record<string, string>): string {
  let t = text.replace(/\{uebungen\}/g, "{übungen}").replace(/\{uebung\}/g, "{übung}");
  if (vars["anzahl"] === "1") t = t.replace(/\{anzahl\}(\s+)Übungen/g, "{anzahl}$1Übung");
  return t.replace(/\{([^{}]*)\}/g, (all, key: string) => (key in vars ? vars[key]! : all)).replace(/\s{2,}/g, " ").trim();
}

/** Platzhalter eines Textes, die es nicht gibt (für Fehlermeldungen beim Speichern) */
export function unknownPlaceholders(text: string, allowed: readonly string[]): string[] {
  const ok = new Set([...allowed, ...allowed.map((a) => a.replace("ü", "ue"))]);
  return [...text.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!).filter((k) => !ok.has(k));
}

/**
 * Satz aus den Vorlagen der gewählten Anlässe: je Anlass eine Vorlage des passenden Grundes. `avoid` = zuletzt für dieses Kind
 * verwendete Vorlagen-IDs (neueste zuerst), die kommen nur, wenn es nichts anderes gibt (dann die am längsten nicht benutzte);
 * `shift` dreht die Auswahl weiter („anderer Satz“). Ohne Vorlage für den Grund: der Standardsatz (praiseSentence).
 */
/** Vorlagen zu „Kapitel sicher“ sprechen vom ganzen Kapitel: bei Unterkapitel oder nur Verteiltem gilt der eigene Satz */
const isWholeChapters = (r: PraiseReason) => r.kind !== "kapitelsicher" || (r.scopes ?? []).every((s) => s === "kapitel");

/** Satz zu „Kapitel sicher“ je Umfang */
function chapterSentences(r: Pick<PraiseReason, "title" | "titles" | "scopes">): string[] {
  const titles = r.titles?.length ? r.titles : [r.title];
  const of = (scope: PraiseScope) => titles.filter((_, i) => (r.scopes?.[i] ?? "kapitel") === scope).map((t) => `„${t}“`).join(" und ");
  const whole = of("kapitel"), part = of("abschnitt"), given = of("verteilt");
  return [
    whole ? `Im Kapitel ${whole} bist du jetzt in allen Übungen sicher. Großartig!` : "",
    part ? `Im Unterkapitel ${part} bist du jetzt in allen Übungen sicher. Großartig!` : "",
    given ? `In ${given} kannst du jetzt alle Übungen sicher, die bisher dran waren. Großartig!` : "",
  ].filter(Boolean);
}

export function composePraise(input: { reasons: readonly PraiseReason[]; templates: PraiseTemplates; name: string; avoid?: readonly string[]; shift?: number }): { text: string; used: string[] } {
  const avoid = input.avoid ?? [];
  const parts: { text: string; id: string | null }[] = [];
  for (const r of input.reasons) {
    const pool = isWholeChapters(r) ? input.templates[groundOfReason(r)] ?? [] : [];
    if (!pool.length) { const text = praiseSentence([r]); if (text) parts.push({ text, id: null }); continue; }
    const fresh = pool.filter((t) => !avoid.includes(t.id));
    const pick = fresh.length ? fresh[(input.shift ?? 0) % fresh.length]! : [...pool].sort((a, b) => avoid.indexOf(b.id) - avoid.indexOf(a.id))[((input.shift ?? 0)) % pool.length]!;
    parts.push({ text: renderPraiseTemplate(pick.text, praiseVars(r, input.name)), id: pick.id });
  }
  // zu lang für das Textfeld: hintere Sätze weglassen
  while (parts.length > 1 && parts.map((p) => p.text).join(" ").length > 280) parts.pop();
  return { text: parts.map((p) => p.text).join(" ").slice(0, 280), used: parts.map((p) => p.id).filter((id): id is string => !!id) };
}

export interface PraiseCard {
  id: string;
  /** Name der Lehrkraft (null = Konto gelöscht) */
  from: string | null;
  reasons: PraiseReason[];
  message: string | null;
  motif: PraiseMotif;
  createdAt: string;
  /** Kind hat die Karte geöffnet (Wegklicken zählt nicht); gleich `opened`, bleibt als Übergang */
  seen: boolean;
  opened: boolean;
  openedAt: string | null;
  thanked: boolean;
  thankedAt: string | null;
}

/** Zeile der Lob-Übersicht der Klasse (Lehrkraft) */
export interface PraiseOverviewRow {
  id: string;
  studentId: string;
  studentName: string;
  reasons: PraiseReason[];
  message: string | null;
  createdAt: string;
  openedAt: string | null;
  thankedAt: string | null;
  from: string | null;
}

/** Kind in der Warteschlange von „Lob verteilen“ */
export interface PraiseQueueKid {
  studentId: string;
  name: string;
  reasons: PraiseReason[];
  /** letzte Karte (ISO) oder null = noch nie */
  lastPraisedAt: string | null;
  /** seit mindestens 4 Wochen keine Karte */
  longAgo: boolean;
  /** „Lob fällig“ (dieselbe Regel wie Startseite und Kinderliste) */
  due: boolean;
  /** mit besonderem Anlass (drangeblieben, Kapitel sicher): fällig auch in der Ruhezeit */
  special: boolean;
  /** zuletzt für dieses Kind verwendete Vorlagen der Lehrkraft (neueste zuerst), für den Wechsel der Sätze */
  recentTemplateIds: string[];
}

export interface PraiseQueue {
  /** die Vorlagen der Lehrkraft (oder Startwerte) */
  templates: PraiseTemplates;
  /** in dieser Klasse hat diese Woche noch niemand eine Karte bekommen */
  weekEmpty: boolean;
  /** zuerst „Lob fällig“, dann weitere mit Anlass, dann lange nicht gelobt; wer in den letzten 4 Wochen eine Karte bekam, nur mit besonderem Anlass */
  kids: PraiseQueueKid[];
  /** ganze Klasse, überschneidungsfrei (Summe = total): Lob fällig · weitere mit Anlass · ohne Anlass · kürzlich gelobt · nicht angemeldet */
  counts?: { total: number; due: number; withReason: number; noReason: number; praisedRecent: number; notLoggedIn: number };
}

/**
 * Standardsatz aus den Anlässen (Vorbelegung für die Lehrkraft; bei alten Karten ohne Satz auch das, was das Kind liest):
 * „Bei „Zahlen in die Stellenwerttafel eintragen“ bist du jetzt sicher, super!“ bzw. „… bist du deutlich besser geworden, stark!“;
 * mehrere Übungen nur als Anzahl („Bei 3 Übungen …“). Leer ohne Anlass. Zu lang (über 280 Zeichen, Grenze des Textfelds) → nur die Anzahl.
 */
export function praiseSentence(reasons: readonly Pick<PraiseReason, "title" | "kind" | "titles" | "scopes" | "count" | "days" | "tasks" | "weeks">[]): string {
  if (!reasons.length) return "";
  const titlesOf = (kind: "sicher" | "besser" | "dran") => reasons.filter((r) => r.kind === kind).flatMap((r) => r.titles?.length ? r.titles : [r.title]);
  const sure = titlesOf("sicher");
  const better = titlesOf("besser");
  const fleiss = reasons.find((r) => r.kind === "fleiss" || r.kind === "tage" || r.kind === "aufgaben");
  const extra = [
    reasons.some((r) => r.kind === "trend") ? "Du wirst von Woche zu Woche besser, das sieht man!" : "",
    reasons.find((r) => r.kind === "kapitel") ? chapterSentence(reasons.find((r) => r.kind === "kapitel")!) : "",
    reasons.find((r) => r.kind === "streak") ? `Seit ${reasons.find((r) => r.kind === "streak")?.weeks ?? "mehreren"} Wochen erreichst du dein Wochenziel, stark!` : "",
  ].filter(Boolean);
  const fleissText = () => !fleiss ? "" : fleiss.kind === "tage" ? fleissSentence(`an ${fleiss.days ?? ""} der letzten`) : fleiss.kind === "aufgaben" ? fleissSentence(`${fleiss.tasks ?? ""} Aufgaben`) : fleissSentence(fleiss.title);
  const special = [
    ...reasons.filter((r) => r.kind === "kapitelsicher").flatMap(chapterSentences),
    ...(() => { const t = titlesOf("dran"); return t.length ? [`Bei ${exercisesText(t)} bist du drangeblieben, und jetzt kannst du es sicher. Stark!`] : []; })(),
  ];
  const parts = [
    ...special,
    sure.length ? `Bei ${exercisesText(sure)} bist du jetzt sicher, super!` : "",
    better.length ? `Bei ${exercisesText(better)} bist du deutlich besser geworden, stark!` : "",
    fleissText(),
    ...extra,
  ].filter(Boolean);
  const text = parts.join(" ");
  if (text.length <= 280) return text;
  return [
    ...special,
    sure.length ? `Bei ${sure.length} ${sure.length === 1 ? "Übung" : "Übungen"} bist du jetzt sicher, super!` : "",
    better.length ? `Bei ${better.length} ${better.length === 1 ? "Übung" : "Übungen"} bist du deutlich besser geworden, stark!` : "",
    fleissText(),
    ...extra,
  ].filter(Boolean).join(" ");
}

/** „Das Kapitel „Feste Wiederholungen“ hast du geschafft, stark!“ bzw. „Du hast 3 Kapitel geschafft, stark!“ */
function chapterSentence(r: Pick<PraiseReason, "title" | "titles" | "count">): string {
  const titles = r.titles?.length ? r.titles : [r.title];
  return titles.length === 1 ? `Das Kapitel „${titles[0]}“ hast du geschafft, stark!` : `Du hast ${r.count ?? titles.length} Kapitel geschafft, stark!`;
}

/** Fleiß-Teil aus dem Anlass-Titel: „… an 4 Tagen geübt“ → Tage; „… 52 Aufgaben geübt“ → Aufgaben */
function fleissSentence(title: string): string {
  const days = /an (\d+) der letzten/.exec(title)?.[1];
  if (days) return `In den letzten 7 Tagen hast du an ${days} Tagen geübt, so bleibt es hängen!`;
  const tasks = /(\d+) Aufgaben/.exec(title)?.[1];
  return tasks ? `Du hast ${tasks} Aufgaben geübt, toll drangeblieben!` : "Du hast viel geübt, toll drangeblieben!";
}

/** Was das Kind auf der Karte liest: der Satz der Lehrkraft, sonst der aus den Anlässen gebildete */
export const praiseCardText = (card: Pick<PraiseCard, "message" | "reasons">): string => card.message?.trim() || praiseSentence(card.reasons);

/** ab so vielen Tagen ohne Öffnen wird „noch nicht geöffnet“ grau (vorher: neutral, kein Druck) */
export const PRAISE_UNOPENED_DAYS = 7;

export interface PraiseInfo { reasons: PraiseReason[]; sent: PraiseCard[]; templates: PraiseTemplates; recentTemplateIds: string[] }
