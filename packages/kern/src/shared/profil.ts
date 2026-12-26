// App-Profil: alles, was sich zwischen den Apps nur durch Name, Fach-Wortschatz und Schlüssel unterscheidet.
// Diese Datei ist in allen Apps gleich; die Werte stehen je App in src/profil.app.ts (Browser und Server) und
// server/profil.app.ts (nur Server: Cookies, Salze, Gruppenmuster). Plattformcode liest nur hieraus, nie aus Literalen.
//
// ACHTUNG – nie ändern, sobald die App Daten hat: Speicher-Präfixe (die Browser der Kinder behalten ihre Einstellungen),
// Salze und Cookie-Namen (Pseudonyme, verschlüsselte KI-Schlüssel und Sitzungen hängen daran).

export interface AppProfil {
  /** Anzeigename: Titel, Logo-Text, Meldungen, Dateien („Merici Mathe“) */
  readonly name: string;
  /** Name mit Bindestrich: MCP-Servername, Realm, Sicherungsdateien („merici-mathe“) */
  readonly slug: string;
  /** technischer Kurzname ohne Trenner: Datenbankdatei, OIDC-Client, Speicher-Präfix („mericimathe“) */
  readonly key: string;
  /** Fachwort: „Mathe“, „Physik“, „Informatik“ – für „Ich unterrichte hier …“, Brotkrume, Schaubild-Beispiele */
  readonly fach: string;
  /**
   * Wörter der Regel „sicher“ für eine Aufgabe, die klappte (ok) bzw. nicht klappte (miss): Punkteleiste, Legende, Hinweise.
   * Fehlt der Eintrag: „ohne Lösungsweg“ / „mit Lösungsweg“ (Mathe, Physik). Informatik: „nicht gescheitert“ / „gescheitert“.
   */
  readonly geklappt?: { readonly ok: string; readonly miss: string; readonly gut?: string };
  /** Lobsatz „Du hast dir Zeit genommen und genau …“: Informatik, Musik „gearbeitet“. Fehlt der Eintrag: „gerechnet“ */
  readonly gearbeitet?: string;
  /** Grund zum Loben „Kapitel geschafft“ (Kapitel eines Kurses, nur Informatik) */
  readonly lobKapitel?: true;
  /** Wort für eine nicht geschaffte Aufgabe in den Marken einer Runde („2 mit Lösungsweg“). Fehlt der Eintrag: „mit Lösungsweg“; Informatik, Musik: „mit Lösung“ */
  readonly mitLoesung?: string;
  /** „Knobeln und Spielen“ ist für alle Kinder offen (Musik). Fehlt der Eintrag: Die Lehrkraft schaltet je Klasse und Kapitel frei (Mathe). */
  readonly knobelnOffen?: true;
  /** Die App hat Kurse oder Spiele mit „Fehler melden“ im Menü (Mathe, Physik, Informatik): Texte nennen es neben „Aufgabe melden“ */
  readonly kursMelden?: true;
  /** Wort in „Aufgaben gerechnet“ / „Aufgaben gelöst“ (Zähler, Kacheln) */
  readonly gerechnet: string;
  /** Partizip für „keine Runde … hat“ (Schulüberblick: Klasse „ruhig“): „gerechnet“ / „geübt“ */
  readonly geuebt: string;
  /** Fachkürzel in IServ-Kursnamen (ea12ma1, ga13ph2, ea12if1, EP-ma1): „ma“ / „ph“ / „if“, siehe shared/kurs-namen.ts */
  readonly kursCode: string;
  /** Wort für „Unterricht am Di, Do“ und „Wochentage mit …“ */
  readonly unterricht: string;
  /** „Mathestunde“ / „Physikstunde“ / „Unterrichtsstunde“ – Termin = Tag dieser Stunde */
  readonly stunde: string;
  readonly stunden: string;
  /** „Mathetag“ / „Physiktag“ / „Unterrichtstag“ (kein … der 5a) */
  readonly tag: string;
  /** „Mathe-Unterrichtstage“ / „Physik-Unterrichtstage“ / „Unterrichtstage“ */
  readonly unterrichtstage: string;
  /** Knopf und Dialog: „Ich unterrichte hier Mathe“ */
  readonly claim: string;
  /** „Übungen“ bzw. „Physik-Übungen“ (leerer Katalog) */
  readonly uebungen: string;
  /** Farben der E-Mails: kräftig (Kopf, Knopf; weißer Text muss gut lesbar sein) und hell (Kästen), wie --accent-strong und --accent-soft */
  readonly mailFarben: { readonly kraeftig: string; readonly hell: string };
  /** Satz unter dem Logo auf der Anmeldeseite */
  readonly loginLead: string;
  /** Beispiele in Suchfeldern und Platzhaltern (nur Beispiele, keine Logik) */
  readonly beispiele: {
    /** Suche im Katalog, lang: „runden, Brüche kürzen, Quader“ */
    readonly suche: string;
    /** Suche, kurz: „runden, Zahlenstrahl“ */
    readonly sucheKurz: string;
    /** Suche, ein Wort: „runden“ */
    readonly sucheEins: string;
    /** Überschrift einer Serie: „Teil 2: Zahlenstrahl“ */
    readonly serienTeil: string;
    /** Name eines Ordners: „Brüche“ */
    readonly ordner: string;
  };
  /**
   * Beispiele der Aufgaben-Werkstatt (nur Apps mit Werkstatt). Fehlt der Eintrag, gilt das Mathe-Beispiel „Prozentwerte“.
   * `vorlage` wählt die fertige Beispielübung („prozentwert“ oder „energie“, src/content/workshop/examples im Paket luecken).
   */
  readonly werkstatt?: {
    readonly vorlage: "prozentwert" | "energie";
    /** Name des Beispiels in der Startauswahl: „Prozentwerte“ → „Beispiel (Prozentwerte)“ */
    readonly beispielName: string;
    /** Titel der Beispielübung: „Prozentwerte im Alltag berechnen“ */
    readonly titel: string;
    /** Satz „Was wird geübt?“ der Beispielübung */
    readonly beschreibung: string;
    /** Suche in den Textkorrekturen: „Baumdiagramm oder Prozent“ */
    readonly suche: string;
  };
  /** Browser-Speicher: Präfixe und die wenigen Schlüssel, die nicht dem Schema folgen */
  readonly storage: {
    /** Punkt-Schema: „mericimathe“ → „mericimathe.nav“ */
    readonly dot: string;
    /** Bindestrich-Schema (Einstellungen, Ereignisse): „mm“ → „mm-pad-layout“ */
    readonly dash: string;
    /** frühere Schreibweise des Punkt-Präfixes, deren Schlüssel beim Start übernommen werden (nur Merici: „mathemarks“) */
    readonly legacyDot?: string;
    /** frühere Schreibweise des Bindestrich-Präfixes, beim Start übernommen, aber nur ohne Basispfad (ui/speicherSchluessel.ts);
     *  nur Informatik: „mm“, das im gemeinsamen Container mit Mathe zusammenfiele */
    readonly legacyDash?: string;
    /** Textschrift (lokal + noch nicht gesendet) */
    readonly textFont: string;
    readonly textFontDirty: string;
  };
}

export { profil } from "@app/src/profil.app";
