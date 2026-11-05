// Anleitung zur Werkstatt in Lehrersprache: was eine Übung ist, „Deine erste Übung“ als durchgespieltes Beispiel (Bruch erweitern,
// mit kleinen SVG-Bildern), wer freigibt, die Begriffe Typst · Platzhalter {{…}} · slot, die Stufen des Editors, Testen,
// KI-Assistent und die Formel-Schreibweise. Als Dialog aus der Übersicht und aus dem Editor erreichbar.
import { BookOpen } from "lucide-react";
import { Dialog } from "@schule/kern/src/ui/common";

/** Wie weit ist der Weg einer Übung? (Bild, kein Bedienelement) */
function FlowPicture() {
  const steps = ["Entwurf", "Testen", "Einreichen", "Freigegeben"];
  return (
    <svg className="ws-guide-flow" viewBox="0 0 560 78" role="img" aria-label="Weg einer Übung: Entwurf, Testen, Einreichen, Freigegeben">
      {steps.map((label, index) => {
        const x = 8 + index * 138;
        const last = index === steps.length - 1;
        return (
          <g key={label}>
            <rect x={x} y="14" width="118" height="46" rx="12" className={last ? "ws-flow-box last" : "ws-flow-box"} />
            <text x={x + 59} y="42" textAnchor="middle" className="ws-flow-text">{label}</text>
            {!last && <path d={`M${x + 122} 37 h12 m-5 -5 l5 5 l-5 5`} className="ws-flow-arrow" />}
          </g>
        );
      })}
    </svg>
  );
}

/** So sieht eine Aufgabe mit Platzhaltern aus: links die Vorlage, rechts das, was die Kinder sehen */
function PlaceholderPicture() {
  return (
    <div className="ws-guide-pair" aria-label="Beispiel für Platzhalter">
      <div>
        <span className="small-print muted">Du schreibst</span>
        <code className="ws-guide-code">Ein {"{{ding}}"} kostet {"{{G}}"} €.</code>
      </div>
      <span className="ws-guide-arrow" aria-hidden="true">→</span>
      <div>
        <span className="small-print muted">Schüler:innen sehen (zufällig)</span>
        <p className="ws-guide-shown">Ein Rucksack kostet 240 €.</p>
        <p className="ws-guide-shown">Ein Fahrrad kostet 600 €.</p>
      </div>
    </div>
  );
}


/** Schritt 2: drei Zufallszahlen – der Name, die Art und ein Beispielwert; z darf n benutzen */
function VarsPicture() {
  const rows = [
    { name: "n", text: "ganze Zahl von 2 bis 9", example: "7" },
    { name: "z", text: "ganze Zahl von 1 bis n − 1", example: "3" },
    { name: "k", text: "ganze Zahl von 2 bis 5", example: "4" },
  ];
  return (
    <svg className="ws-guide-pic" viewBox="0 0 560 176" role="img" aria-label="Drei Zufallszahlen: n von 2 bis 9, z von 1 bis n minus 1, k von 2 bis 5">
      {rows.map((row, index) => {
        const y = 10 + index * 54;
        return (
          <g key={row.name}>
            <rect x="8" y={y} width="544" height="46" rx="10" className="ws-pic-box" />
            <rect x="20" y={y + 9} width="44" height="28" rx="7" className="ws-pic-field" />
            <text x="42" y={y + 29} textAnchor="middle" className="ws-pic-mono">{row.name}</text>
            <text x="80" y={y + 29} className="ws-pic-text">{row.text}</text>
            <text x="540" y={y + 29} textAnchor="end" className="ws-pic-note">Beispiel: {row.example}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Schritt 3 und 4: Vorlage mit Platzhaltern und Feldern → das sehen die Kinder (Beispiel) */
function FormulaPicture() {
  return (
    <svg className="ws-guide-pic" viewBox="0 0 560 140" role="img" aria-label="Die Formel {{z}}/{{n}} = slot(0)/slot(1) wird zu 3/7 = ☐/☐ mit zwei Antwortfeldern">
      <rect x="8" y="10" width="300" height="120" rx="10" className="ws-pic-box" />
      <text x="20" y="32" className="ws-pic-note">Du schreibst (Typst)</text>
      <text x="20" y="72" className="ws-pic-mono">{"{{z}}/{{n}} = slot(0)/slot(1)"}</text>
      <text x="20" y="108" className="ws-pic-note">Feld 0: {"{{z * k}}"} · Feld 1: {"{{n * k}}"}</text>
      <path d="M318 70 h22 m-7 -7 l7 7 l-7 7" className="ws-flow-arrow" />
      <rect x="352" y="10" width="200" height="120" rx="10" className="ws-pic-box shown" />
      <text x="364" y="32" className="ws-pic-note">Schüler:innen sehen (zufällig)</text>
      <text x="394" y="68" textAnchor="middle" className="ws-pic-big">3</text>
      <line x1="382" y1="76" x2="406" y2="76" className="ws-pic-line" />
      <text x="394" y="106" textAnchor="middle" className="ws-pic-big">7</text>
      <text x="430" y="86" textAnchor="middle" className="ws-pic-big">=</text>
      <rect x="456" y="44" width="40" height="30" rx="6" className="ws-pic-gap" />
      <line x1="452" y1="82" x2="500" y2="82" className="ws-pic-line" />
      <rect x="456" y="90" width="40" height="30" rx="6" className="ws-pic-gap" />
    </svg>
  );
}

/** Schritt 6: gemeinsamer Wert und ein anderer Wert für Stufe 2 */
function LevelsPicture() {
  return (
    <svg className="ws-guide-pic" viewBox="0 0 560 124" role="img" aria-label="k ist in Stufe 1 eine Zahl von 2 bis 5, in Stufe 2 eine Zahl von 5 bis 9">
      <rect x="8" y="10" width="544" height="44" rx="10" className="ws-pic-box" />
      <text x="20" y="38" className="ws-pic-text" fontWeight="700">k</text>
      <text x="52" y="38" className="ws-pic-note">Stufe 1</text>
      <text x="120" y="38" className="ws-pic-text">ganze Zahl von 2 bis 5</text>
      <rect x="8" y="66" width="544" height="44" rx="10" className="ws-pic-box shown" />
      <text x="20" y="94" className="ws-pic-text" fontWeight="700">k</text>
      <text x="52" y="94" className="ws-pic-note">Stufe 2</text>
      <text x="120" y="94" className="ws-pic-text">ganze Zahl von 5 bis 9</text>
      <text x="540" y="94" textAnchor="end" className="ws-pic-note">eigener Wert</text>
    </svg>
  );
}

export function GuideLink({ onOpen, compact }: { onOpen: () => void; /** nur das Symbol (z. B. in der engen Leiste des Editors) */ compact?: boolean }) {
  if (compact) return <button type="button" className="icon-button ws-guide-link" aria-label="Anleitung" title="Anleitung zur Werkstatt" onClick={onOpen}><BookOpen size={20} aria-hidden="true" /></button>;
  return <button type="button" className="button ghost small ws-guide-link" onClick={onOpen}><BookOpen size={16} aria-hidden="true" /> Anleitung</button>;
}

export function GuideDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Anleitung zur Werkstatt" subtitle="Eigene Übungen bauen, ohne Programmieren" onClose={onClose} wide actions={<button type="button" className="button primary" onClick={onClose}>Verstanden</button>}>
      <div className="ws-guide">
        <section>
          <h3>Was ist eine Übung?</h3>
          <p>Eine Übung ist <strong>eine Vorlage</strong>: Du legst fest, welche Zahlen oder Namen zufällig gezogen werden und wie die Aufgabe aussieht. Aus der Vorlage entstehen beliebig viele verschiedene Aufgaben. Tipps, Fehlerkarten und Lösungsweg funktionieren wie bei den eingebauten Übungen.</p>
          <FlowPicture />
        </section>

        <section>
          <h3>Deine erste Übung: Brüche erweitern</h3>
          <p>Wir bauen zusammen eine Übung, in der Schüler:innen einen Bruch erweitern (<em>„Erweitere 3/7 mit 4“</em>) und 12/28 eintippen. Stelle oben im Editor die Bearbeitungsstufe <strong>Mittel</strong> ein, dann siehst du alles, was du dafür brauchst.</p>
          <ol className="ws-guide-steps">
            <li>
              <h4>Übung anlegen</h4>
              <p>In der Werkstatt auf <strong>Neue Übung</strong>. Der Titel nennt eine Handlung: „Brüche erweitern“. Wähle den Platz im Katalog (Klasse, Kapitel, Abschnitt) und für deine erste Übung den Start <strong>Leer</strong> (das Beispiel mit den Prozentwerten ist zum Anschauen und Abwandeln da). Es entsteht ein Entwurf, den zunächst nur du (und die Moderation) siehst. „Leer“ ist wirklich leer: keine Zufallswerte, keine Felder, nur ein leerer Schritt, alles Weitere baust du in den folgenden Schritten selbst auf.</p>
            </li>
            <li>
              <h4>Zufallszahlen anlegen</h4>
              <p>Im Bereich <strong>Zufallswerte</strong> auf <strong>Variable hinzufügen</strong>. Eine Variable ist eine Zahl, die bei jeder Aufgabe neu gezogen wird. Lege drei an: <code>n</code> für den Nenner (ganze Zahl von 2 bis 9), <code>z</code> für den Zähler (ganze Zahl <strong>von 1 bis <code>n − 1</code></strong>, also immer kleiner als der Nenner) und <code>k</code> für die Zahl, mit der erweitert wird (von 2 bis 5). Den Namen änderst du direkt im Namensfeld, überall wird er nachgezogen. Eine <strong>Rechnung</strong> wie <code>{"G * p / 100"}</code> wählst du als Art „berechnet (Rechnung)“.</p>
              <VarsPicture />
              <p className="small-print muted">Beim Zähler soll <code>z</code> kleiner als <code>n</code> sein. Klicke ins Feld „bis“: Darunter erscheinen die Variablen, die du schon angelegt hast. Ein Klick auf <code>n</code> setzt sie ein (eine Zahl, die schon dasteht, wird ersetzt). Dann schreibst du dahinter <code>- 1</code>, sodass im Feld „bis“ <code>n - 1</code> steht und im Feld „von“ eine <code>1</code>. Spätere Variablen werden nicht angeboten, denn sie gibt es an dieser Stelle noch nicht.</p>
            </li>
            <li>
              <h4>Formel mit Feldern bauen</h4>
              <p>Im Kasten <strong>Schritt 1</strong> (nicht bei der Situation darüber, dort gibt es keine Felder) auf <strong>Darstellung hinzufügen</strong> und <strong>Formel</strong> wählen. Eine Formel ist für Brüche das Richtige, weil sie wie im Heft aussieht. Schreibe sie in Typst (die Schreibweise stellst du oben bei „Formeln“ ein):</p>
              <p><code className="ws-guide-code">{"{{z}}/{{n}} = slot(0)/slot(1)"}</code></p>
              <p><code>{"{{z}}"}</code> und <code>{"{{n}}"}</code> sind <strong>Platzhalter</strong>: An ihrer Stelle steht bei jeder Aufgabe die gezogene Zahl. <code>slot(0)</code> und <code>slot(1)</code> sind die <strong>Felder</strong>, in die die Schüler:innen schreiben. Du musst sie nicht tippen: Setze den Cursor an die Stelle und klicke auf <strong>Feld einfügen</strong>. In dem Menü wählst du die Art des Feldes (Zahl, Auswahl, Term, Gleichung, Intervall, Bruch, Potenz), für unser Beispiel <strong>Zahl</strong>; das Feld wird dann an dieser Stelle eingesetzt. Platzhalter setzt du mit <strong>Wert einfügen</strong> (erscheint, sobald du in das Textfeld klickst) oder indem du <code>{"{{"}</code> tippst.</p>
              <FormulaPicture />
            </li>
            <li>
              <h4>Antworten festlegen</h4>
              <p>Unter der Formel steht für jedes Feld ein Kästchen: „Feld 0: Antwort …“, „Feld 1: Antwort …“. Klicke auf eins und trage die richtige Antwort als Rechnung ein: für Feld 0 <code>{"{{z * k}}"}</code>, für Feld 1 <code>{"{{n * k}}"}</code>. Unter dem Eingabefeld steht „Beispiel: …“, so siehst du sofort, was bei den gezogenen Zahlen herauskommt. Die Nummer ist die in der Formel: Feld 0 ist <code>slot(0)</code>. Tippst du <code>slot(1)</code> selbst in die Formel, legt der Editor das Kästchen dafür gleich an (fehlt eines, klicke auf „Feld N anlegen“). Ein neues Feld hat noch <strong>keine Antwort</strong>. Bis du eine einträgst, steht dort in Rot „Antwort fehlt“ und der Test schlägt an.</p>
              <p>Ab „Mittel“ kannst du darunter bei <strong>Typische Fehler</strong> einen häufigen falschen Wert samt kurzer Rückmeldung eintragen (z. B. Fehlerwert <code>{"{{z}}"}</code> für Feld 0, also der unveränderte Zähler, Rückmeldung „Du hast nur den Nenner erweitert. Auch der Zähler wird mit der Zahl multipliziert.“; ein Fehlerwert darf nie die richtige Antwort treffen, sonst meldet der Test einen Fehler). Weitere Angaben dazu (Erklärung, „auch nah dran“, Bedingungen) gibt es im Modus „Experte“.</p>
            </li>
            <li>
              <h4>Arbeitsauftrag, Tipp und Lösung</h4>
              <p>Schreibe in den Arbeitsauftrag „Erweitere <code>{"{{z}}"}</code>/<code>{"{{n}}"}</code> mit <code>{"{{k}}"}</code>.“ und in den Tipp „Rechne Zähler und Nenner mal <code>{"{{k}}"}</code>.“, ohne das Ergebnis zu verraten. Die kurze Lösung darf die Rechnung zeigen: <code>{"{{z}}"}</code>/<code>{"{{n}}"}</code> = <code>{"{{z * k}}"}</code>/<code>{"{{n * k}}"}</code>.</p>
            </li>
            <li>
              <h4>Stufen anders festlegen</h4>
              <p>Unter „Allgemein“ legst du mit <strong>Stufe 2 hinzufügen</strong> eine zweite Stufe an und beschreibst sie („größere Zahlen“). Dann bekommt <code>k</code> in den Zufallswerten den Link <strong>Stufe 2: anders festlegen</strong>: dort stellst du „von 5 bis 9“ ein, Stufe 1 behält 2 bis 5. Braucht eine Stufe eine ganz andere Aufgabe, wählst du über der Aufgabe <strong>eigene Aufgabe für Stufe 2</strong>.</p>
              <LevelsPicture />
            </li>
            <li>
              <h4>Speichern</h4>
              <p><strong>Speichern</strong> legt immer eine neue Version an, nichts geht verloren. Mach das, bevor du testest: Eingereicht und freigegeben wird immer die gespeicherte Version.</p>
            </li>
            <li>
              <h4>Testen und einreichen</h4>
              <p>Rechts siehst du die Vorschau mit gezogenen Beispielzahlen (<strong>Neue Zufallswerte</strong> zieht neu). Mit <strong>Selbst lösen</strong> spielst du die Aufgabe wie eine Schüler:in durch. Der Knopf <strong>Testen</strong> prüft viele Aufgaben auf einmal: Gibt es Fehler? Stimmen die Musterlösungen? Sind genug verschiedene Aufgaben möglich? Ist der Test grün, klicke auf <strong>Einreichen</strong> (ist die Version noch nicht getestet, wird sie dabei automatisch getestet). Ab jetzt sieht die Aufgaben-Moderation die Übung und kann Kommentare schreiben.</p>
            </li>
            <li>
              <h4>Freigabe</h4>
              <p>Die <strong>Aufgaben-Moderation</strong> prüft und gibt die Übung frei. Erst dann ist sie für alle Schüler:innen im Katalog sichtbar und kann als Hausaufgabe gegeben werden. Freigegeben wird nur eine <strong>eingereichte</strong> Version; nur Admins können Entwürfe auch direkt freigeben. Änderst du später etwas, entsteht eine neue Version; die Schüler:innen sehen so lange die freigegebene, bis die neue freigegeben ist.</p>
            </li>
          </ol>
        </section>

        <section>
          <h3>Drei Begriffe, die dir begegnen</h3>
          <dl className="ws-guide-terms">
            <div><dt>Typst</dt><dd>Eine Schreibweise für Formeln, kürzer als TeX: <code>3/4</code> für einen Bruch, <code>sqrt(x)</code> für die Wurzel, <code>x^2</code> für die Potenz. Du kannst jede Vorlage umschalten; die Formeln werden umgewandelt.</dd></div>
            <div><dt>Platzhalter <code>{"{{…}}"}</code></dt><dd>Eine Stelle im Text, an der bei jeder Aufgabe ein gezogener oder berechneter Wert steht: <code>{"{{k}}"}</code> oder <code>{"{{z * k}}"}</code>. Im Einfach-Modus erscheinen sie als farbige Marken mit einem Beispielwert.</dd></div>
            <div><dt>slot (Feld in der Formel)</dt><dd>Das Antwortfeld in einer Formel: <code>slot(0)</code> ist das erste Feld, <code>slot(1)</code> das zweite. In TeX heißt es <code>{"\\slot{0}"}</code>. Die Antworten legst du darunter bei „Felder“ fest.</dd></div>
          </dl>
        </section>

        <section>
          <h3>Zufallswerte und Platzhalter genauer</h3>
          <PlaceholderPicture />
          <ul>
            <li><code>randint(2, 9)</code> zieht eine ganze Zahl, <code>pick("Rucksack", "Fahrrad")</code> wählt eins aus.</li>
            <li>Mit <strong>Bedingungen</strong> schließt du ungünstige Zahlen aus, z. B. dass das Ergebnis glatt aufgeht.</li>
            <li>Kommazahlen schreibst du in Rechnungen mit Punkt (<code>1.5</code>), das Malzeichen ist Pflicht (<code>2 * a</code>).</li>
          </ul>
        </section>

        <section>
          <h3>Einfach · Mittel · Experte</h3>
          <p>Der Schalter über dem Editor bestimmt, wie viel du siehst. An der Übung selbst ändert er nichts.</p>
          <ul>
            <li><strong>Einfach:</strong> nur Texte ändern (auch die Beschreibung der Stufen). Stufen hinzufügen oder entfernen und Hilfsmittel wählen geht erst ab „Mittel“. Ideal, um eine vorhandene Übung abzuwandeln.</li>
            <li><strong>Mittel:</strong> Felder, Schritte, Zufallszahlen, Stufen, Hilfsmittel und einfache typische Fehler.</li>
            <li><strong>Experte:</strong> Tipps, ausführliche Fehlerhinweise, Lösungswege, Generator und die Vorlage als JSON.</li>
          </ul>
          <p>Unabhängig davon hat jede Übung bis zu drei <strong>Aufgabenstufen</strong> (leicht · mittel · schwer), die Schüler:innen beim Üben durchlaufen.</p>
        </section>

        <section>
          <h3>Der Prüfbericht</h3>
          <p>Nach „Testen“ steht rechts der Bericht. Pflicht sind mindestens 5 verschiedene Aufgaben je Stufe, gut sind 20, besser 60. Ein Klick auf einen Fehler zeigt dir genau diese Aufgabe in der Vorschau.</p>
        </section>

        <section>
          <h3>KI-Assistent</h3>
          <p>Im Reiter „KI-Assistent“ beschreibst du in einem Satz, was du brauchst („Mach Stufe 2 mit Dezimalzahlen“ oder „Behebe die Fehler aus dem Prüfbericht“). Die KI schlägt eine geänderte Vorlage vor. Sie wird erst nach <strong>Übernehmen</strong> eingesetzt, und mit „Rückgängig“ kommst du zurück. Es gehen nur Aufgabeninhalte an die KI, keine Daten von Schüler:innen.</p>
        </section>

        <section>
          <h3>Formeln: TeX oder Typst</h3>
          <table className="ws-guide-table">
            <thead><tr><th>Bedeutung</th><th>TeX</th><th>Typst</th></tr></thead>
            <tbody>
              <tr><td>Bruch</td><td><code>{"\\frac{3}{4}"}</code></td><td><code>3/4</code></td></tr>
              <tr><td>Wurzel</td><td><code>{"\\sqrt{x}"}</code></td><td><code>sqrt(x)</code></td></tr>
              <tr><td>Potenz</td><td><code>{"x^{2}"}</code></td><td><code>x^2</code></td></tr>
              <tr><td>Feld</td><td><code>{"\\slot{0}"}</code></td><td><code>slot(0)</code></td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </Dialog>
  );
}
