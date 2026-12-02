// Datenschutz für jeden KI-Freitext („Nenne ein Gerät“, „Sag es in einem Satz“, „Wo ist die Energie geblieben?“): der feste Hinweis über
// dem Eingabefeld und der Vorfilter gegen persönliche Angaben. Läuft im Browser (vor dem Senden) und auf dem Server (vor dem Aufruf der KI).
// Der Filter urteilt nicht über Physik. Er hält nur Texte zurück, die nach einer Angabe über eine Person aussehen. Großgeschriebene Namen
// erkennt man ohne Wörterbuch nicht sicher: dafür sind der Hinweis im Baustein und dieser Filter zusammen da.

/** Hinweis über jedem KI-Eingabefeld (eine Konstante für alle Bausteine; der Selbsttest sucht genau diesen Text im gerenderten Baustein) */
export const KI_HINWEIS = "Deine Antwort prüft eine KI. Schreib keine Namen und nichts über dich oder andere Menschen.";

/** Rückmeldung, wenn der Text zurückgehalten wird (kein Versuch, nichts geht an die KI) */
export const TEXT_PERSOENLICH = "Schreib bitte keine persönlichen Angaben.";

/** klein, Umlaute aufgelöst: so werden die Muster verglichen („heiße“ und „heisse“ gelten gleich) */
function falte(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/\s+/g, " ").trim();
}

const PERSONEN = "mama|papa|mutti|vati|mutter|vater|eltern|bruder|schwester|geschwister|oma|opa|omi|opi|tante|onkel|cousin|cousine|freund|freundin|freunde|lehrer|lehrerin|klassenlehrer|klassenlehrerin|nachbar|nachbarin|trainer|trainerin";
const STRASSENENDUNG = "strasse|str|weg|allee|platz|gasse|ring|damm|ufer|chaussee|steig|pfad";

/** Muster im gefalteten Text (klein, ohne Umlaute); jedes steht für eine Art persönlicher Angabe */
const MUSTER: readonly RegExp[] = [
  // E-Mail-Adresse
  /[a-z0-9._%+-]+\s?(?:@|\(at\)|\[at\])\s?[a-z0-9.-]+/,
  /@[a-z0-9]/,
  // Telefon- oder Handynummer: mindestens sieben Ziffern, auch mit Leerzeichen, Strichen oder Klammern dazwischen
  /(?:\+|\b00)?\d(?:[\s().\/-]?\d){6,}/,
  // Straße mit Hausnummer: „Bahnhofstraße 12“, „Hauptstr. 3a“, „Bahnhof Straße 5“
  new RegExp(`\\b[a-z-]{3,}(?:${STRASSENENDUNG})\\.?\\s*\\d{1,4}\\s?[a-z]?\\b`),
  /\b[a-z-]{3,}\s(?:strasse|str\.?|allee|gasse|weg)\s*\d{1,4}\s?[a-z]?\b/,
  // Geburtsdatum, Geburtstag, Alter
  /\b\d{1,2}\s?\.\s?\d{1,2}\s?\.\s?(?:\d{4}|\d{2})\b/,
  /\bgeboren\b|\bgeburtsdatum\b|\bgeburtstag\b|\bgeburtsort\b/,
  /\bich bin \d{1,2}(?:\s?jahre(?: alt)?)?\b|\bbin \d{1,2} jahre alt\b|\bich werde \d{1,2}\b/,
  // Name und Wohnort
  /\bich heisse\b|\bich heiss\b|\bheisse ich\b|\bich hiess\b|\bmein name\b|\bmeinen namen\b|\bmein nachname\b|\bmein vorname\b|\bmein spitzname\b|\bunser name\b|\bnamens\b/,
  /\bich wohne\b|\bwohne in\b|\bwohne bei\b|\bwohne an\b|\bwohnen in\b|\bwohnt in\b|\bwir wohnen\b|\bmein wohnort\b|\bmeine adresse\b|\bmeine anschrift\b|\bmeine postleitzahl\b|\bich lebe in\b|\bich komme aus\b|\bich stamme aus\b/,
  /\bmeine telefonnummer\b|\bmeine handynummer\b|\bmeine nummer\b|\bmeine mail\b|\bmeine e-mail\b|\bmeine email\b|\bmeine whatsapp\b|\bmein instagram\b|\bmein snapchat\b|\bmein tiktok\b/,
  // Schule und Klasse
  /\bich gehe (?:in die|auf die|zur|zum) (?:schule|klasse|\d)|\bich bin in der klasse\b|\bich bin in klasse\b|\bmeine klasse\b|\bmeine schule\b/,
  /\bklasse\s?\d{1,2}\s?[a-f]\b|\b\d{1,2}\s?[a-f]\s?klasse\b/,
  // Familie und Bekannte mit Besitz („mein Bruder heißt …“, „meine Mutter benutzt …“)
  new RegExp(`\\b(?:mein|meine|meinem|meiner|meinen|unser|unsere|unserem|unserer|unseren)\\s+(?:${PERSONEN})\\b`),
];

/** „Ich bin Anna“, „Ich bin ein Junge“: groß geschriebenes Wort nach „ich bin“ (am Original geprüft, die Muster oben sind gefaltet) */
const ICH_BIN_GROSS = /(?:^|[^\p{L}])[Ii]ch bin (?:[Ee]in |[Ee]ine |[Dd]er |[Dd]ie |[Dd]as )?\p{Lu}\p{Ll}+/u;

/**
 * Enthält der Text eine persönliche Angabe (E-Mail, Telefonnummer, Straße mit Hausnummer, Geburtsdatum, „ich heiße“, „mein Name ist“,
 * „wohne in“, Klasse mit Buchstabe, Familie mit „mein/meine“ …)? Kein Urteil über Physik; Fehlalarme bei „Föhn“ oder
 * „Die Energie geht an die Umgebung.“ gibt es nicht (Selbsttest).
 */
export function enthaeltPersoenliches(text: string): boolean {
  if (typeof text !== "string" || !text.trim()) return false;
  if (ICH_BIN_GROSS.test(text.normalize("NFKC"))) return true;
  const gefaltet = falte(text);
  return MUSTER.some((muster) => muster.test(gefaltet));
}
