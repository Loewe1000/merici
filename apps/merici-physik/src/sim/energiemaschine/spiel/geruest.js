// Gerüst der Oberfläche. start.js setzt es in die eigene Seite, eine Lernplattform in ihr eigenes Element (README, „Einbetten“).
export const GERUEST=`
<div id="app">
  <header class="kopf">
    <div class="kopf-level">
      <button id="levels-auf">Level</button>
      <div class="kopf-titel"><div class="eyebrow">Level <span id="level-nummer"></span></div><h1 id="titel"></h1></div>
    <div id="stern-bereich">
      <button id="sterne" aria-label="Sterne: Ziele ansehen" aria-expanded="false" aria-controls="sterne-info"><span aria-hidden="true">★</span><span aria-hidden="true">★</span></button>
      <aside id="sterne-info" aria-labelledby="sterne-titel" hidden>
        <h2 id="sterne-titel">Deine zwei Sterne</h2>
        <ol><li><b>Maschine läuft</b><p>Erreiche das Ziel des Levels.</p></li><li><b>Diagramm stimmt</b><p>Beschrifte alle Energiepfeile und Speicher richtig und prüfe sie.</p></li></ol>
        <p class="stern-hinweis" id="stern-hinweis">Zwei Sterne schalten das nächste Level frei: Maschine und Diagramm müssen fertig sein.</p>
        <p id="sterne-bestand"></p>
      </aside>
    </div>
    </div>
    <div id="ansichten" role="group" aria-label="Ansicht wählen"><button id="dg-zu" aria-pressed="true">Maschine</button><button id="ansicht-diagramm" aria-pressed="false">Diagramm</button><button id="ansicht-beides" aria-pressed="false">Beides</button></div>
    <nav class="kopf-menue" aria-label="Spielmenü"><button id="einstellungen">Einstellungen</button><button id="hilfe">Hilfe</button></nav>
  </header>
  <div class="auftragszeile">
    <section id="mission" aria-label="Auftrag"><p id="auftrag"></p><div id="freie-wahl" hidden><label>Quelle <select id="freie-quelle"></select></label><label>Ziel <select id="freie-ziel"></select></label></div></section>
    <section id="bedienung" aria-label="Maschine bedienen">
      <div id="hauptaktionen">
        <div id="lauf-werkzeuge" role="group" aria-label="Simulation"><button id="start">Starten</button><button id="reset">Stopp</button><button id="pause" aria-pressed="false">Pause</button></div>
        <div id="naechster-schritt" role="group" aria-label="Nächster Schritt"><button id="dg-auf">Beschriften</button><button id="erfolg-next">Weiter</button></div>
      </div>
    </section>
  </div>
  <div id="arbeitsbereich">
  <main id="buehne">
    <div id="ansicht-werkzeuge" class="buehnen-leiste" role="group" aria-label="Werkstattansicht"><button id="zoom-minus" aria-label="Verkleinern" title="Verkleinern"><span aria-hidden="true">−</span><span class="knopf-text">Kleiner</span></button><button id="zoom-plus" aria-label="Vergrößern" title="Vergrößern"><span aria-hidden="true">+</span><span class="knopf-text">Größer</span></button><button id="zoom-fit" aria-label="Ganze Werkstatt anzeigen" title="Ganze Werkstatt anzeigen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg><span class="knopf-text">Einpassen</span></button></div>
    <div id="arbeitswerkzeuge" class="buehnen-leiste" role="group" aria-label="Bauwerkzeuge"><button id="undo">Rückgängig</button><button id="redo">Wiederholen</button><button id="leeren">Leeren</button></div>
    <button id="pumpe-am-teil" hidden>Pumpe aus</button><canvas id="raum" aria-hidden="true"></canvas><canvas id="szene" aria-label="Maschinenbühne: Teile aus der Teilekiste an die Rückwand ziehen"></canvas>
    <div id="werkzeug" role="group" aria-label="Teil bearbeiten" hidden>
      <button id="spiegeln" aria-label="Teil spiegeln" title="Spiegeln"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M8 6 3 18h5ZM16 6l5 12h-5Z"/></svg><span class="knopf-text">Spiegeln</span></button>
      <button id="drehen" aria-label="Teil drehen" title="90° drehen · zum freien Drehen ziehen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0-2 8M20 4v6h-6"/></svg><span class="knopf-text">Drehen</span></button>
      <button id="teil-loeschen" aria-label="Teil zurücklegen" title="In die Teilekiste zurücklegen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg><span class="knopf-text">Zurücklegen</span></button>
    </div>
    <button id="griff-0" class="schienen-griff" aria-label="Linkes Schienenende ziehen" hidden>●</button><button id="griff-1" class="schienen-griff" aria-label="Rechtes Schienenende ziehen" hidden>●</button>
    <button id="griff-2" class="schienen-griff kurven-griff" aria-label="Krümmung der Schiene ziehen" title="Krümmung ziehen" hidden>◇</button>
    <div id="bilanz" hidden></div>
    <div id="blase" role="status" hidden></div>
    <button id="freigeben" hidden>Speicher freigeben</button>
    <div id="erfolg" hidden>
      <h2>Ziel erreicht! Die Glocke klingt.</h2>
      <p id="erfolg-text">Schau dir deine laufende Maschine an. Wenn du bereit bist, beschrifte ihr Energieflussdiagramm.</p>
      <button id="erfolg-ok" class="primaer">Zum Diagramm</button>
      <button id="erfolg-ansehen">Maschine ansehen</button>
    </div>
  </main>
<section id="dg" role="region" aria-labelledby="dg-titel" hidden>
  <div class="dg-seite">
    <div id="dg-kopf"><h2 id="dg-titel">Energieflussdiagramm</h2></div>
    <p id="dg-etappe"></p>
    <p id="dg-text" role="status"></p><small id="rollen-dg"></small>
    <div id="dg-wrap"><p id="dg-leer">Starte deine Maschine. Ihr Energieflussdiagramm entsteht hier während des Laufs.</p><div id="dg-band"></div></div>
    <div id="energie-auswahl" role="dialog" aria-label="Energieart wählen" hidden><div class="energie-auswahl-liste"></div></div>
    <div class="dg-aktionen"><div id="chips" aria-label="Energiearten zum Ziehen" hidden></div><div class="dg-knopfe"><span id="dg-fortschritt"></span><button id="pruefen" class="primaer" hidden>Prüfen</button><button id="export">PNG</button><button id="pdf-auf">PDF</button></div></div>
  </div>
</section>
  </div>
  <footer id="kiste-wrap">
    <div id="kiste-info" role="status" hidden></div>
    <div class="kiste-kopf"><h3>Teilekiste</h3><span id="rollen" hidden></span></div>
    <div id="kiste"></div>
  </footer>
</div>
<div id="ghost" hidden></div>
<div id="energie-ghost" aria-hidden="true" hidden></div>
<div id="export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-titel" hidden><div class="karte"><h2 id="export-titel">Dein Energieflussdiagramm</h2><p>Bild gedrückt halten und sichern – für dein Heft oder eure Präsentation.</p><img id="export-bild" alt="Energieflussdiagramm der eigenen Maschine"><button id="export-zu" class="primaer">Schließen</button></div></div>
<div id="levels" hidden>
  <div class="karte">
    <h2>Level wählen</h2>
    <div id="levels-liste"></div>
    <div class="karte-fuss"><button id="pdf-levels">Gespielte Level als PDF</button><button id="levels-zu">Schließen</button></div>
  </div>
</div>
<div id="einstellungen-dialog" role="dialog" aria-modal="true" aria-labelledby="einstellungen-titel" hidden>
  <div class="karte">
    <div class="hilfe-kopf"><h2 id="einstellungen-titel">Einstellungen</h2><button id="einstellungen-zu" aria-label="Einstellungen schließen" title="Schließen">×</button></div>
    <div id="beobachten-werkzeuge" class="einstellungs-aktionen" role="group" aria-label="Simulation und Darstellung"><button id="folge-anzeige" aria-pressed="true">Folgen</button><button id="pumpe-aus">Pumpe aus</button></div>
    <label class="verzoegerung" for="verzoegerung"><b>Startverzögerung</b><output id="verzoegerung-wert" for="verzoegerung">Mittel</output><input id="verzoegerung" type="range" min="0.03" max="2" step="0.01" value="1"><span>Fast sofort</span><span>Deutlich nacheinander</span></label>
    <label class="grafik-wahl" for="grafik"><b>Grafik</b><select id="grafik"></select><span id="grafik-info"></span></label>
    <p>Die Verzögerung macht die Reihenfolge sichtbar. Murmeln, Aufzug und Ladevorgänge behalten ihr Tempo. Die Einstellung wird gespeichert.</p>
  </div>
</div>
<div id="hilfe-dialog" role="dialog" aria-modal="true" aria-labelledby="hilfe-titel" hidden>
  <div class="karte">
    <div class="hilfe-kopf"><h2 id="hilfe-titel">So funktioniert die Maschine</h2><button id="hilfe-zu" aria-label="Hilfe schließen" title="Schließen">×</button></div>
    <ul>
      <li><b>Werkstatt bewegen:</b> Ziehe auf einer freien Fläche. Mit zwei Fingern oder + und − kannst du zoomen; das Rahmensymbol zeigt die ganze Werkstatt. Am Trackpad verschiebst du mit zwei Fingern, mit Strg und Mausrad zoomst du.</li>
      <li><b>Umgebung:</b> Am Anfang geht es nur um die Kette. Später siehst du, dass jedes Gerät einen Teil der Energie an die Umgebung abgibt. Dünnere, seltenere Energiestriche zeigen, dass weniger Energie weitergegeben wird. Im Diagramm knicken dafür Pfeile nach unten ab. Alle diese Pfeile beschriftest du gemeinsam. Die Wirkungsgrade sind vereinfachte Modellwerte.</li>
      <li><b>Kabel</b> verbinden sich von selbst mit dem nächsten freien Stromanschluss. Kabel können links, rechts, oben oder unten anschließen und umgehen die Gehäuse. Beim Ziehen siehst du die möglichen Anschlüsse und den Verlauf.</li>
      <li><b>Riemen</b> übertragen Drehung zum nächsten Rad in Reichweite (blaue Punkte).</li>
      <li><b>Die Kerze erwärmt Luft.</b> Durch Auftrieb steigt sie auf und treibt ein Windrad direkt darüber an. Im Diagramm steht die erwärmte Luft als eigener Zwischenschritt. Die Pumpe befördert Wasser nach oben.</li>
      <li><b>Licht</b> folgt der Ausrichtung der Lampe. Die Sonne strahlt nach allen Seiten. Eine Solarzelle dreht sich von selbst zum Licht. Tippe ein eigenes Teil an, um es zu spiegeln oder zu drehen.</li>
      <li>Passt die ankommende Energieart nicht zum Gerät, bleibt die Maschine dort stehen – die Sprechblase sagt, warum.</li>
      <li><b>Murmelbahn:</b> Schienen frei platzieren und an ihren durchsichtigen Endgriffen ziehen. Der dritte Griff der gebogenen Schiene verändert ihre Krümmung. Die Murmel rollt, fällt und trifft tatsächlich. „Pause“ hilft beim Beobachten; die Startverzögerung lässt sich in den Einstellungen ändern. Feder, Aufzug und Hochbehälter geben automatisch frei. Zurückkehrende Murmeln rasten an der Feder ein und werden erneut abgeschossen, solange der Antrieb Energie zum Spannen liefert.</li>
      <li>Teile mit Schloss sind fest verbaut. Eigene Teile kannst du jederzeit verschieben oder zurücklegen.</li>
      <li><b>Dauerbetrieb:</b> Die Feder löst automatisch aus. Im anschließenden Leerlauf wird die zugeführte Energie als thermische Energie an Feder, Mechanik und Umgebung abgegeben. Sobald das Ziel erreicht ist, öffnest du das Diagramm selbst mit „Beschriften“.</li>
      <li><b>Partnerarbeit:</b> Eine Person baut, die andere beschriftet. Wechselt nach fünf Leveln die Rollen.</li>
      <li><b>Hochbehälter:</b> Ist der Behälter voll, öffnet sich sein Ventil automatisch. Die Pumpe fördert nach, wenn sie weiterhin von einer Energiequelle angetrieben wird. Jeder Behälter hat einen eigenen Vorrat. „Pumpe aus“ beendet die äußere Energiezufuhr. Weitere Pumpen können aus vorgeschalteten Wasservorräten weiterlaufen, bis auch diese leer sind.</li>
      <li><b>Unser Modell:</b> Kabel stehen für einen vollständigen Stromkreis. Kerze und Heizplatte erwärmen Luft. Die aufsteigende Luft kann ein Windrad antreiben. Die Heizplatte kann außerdem einen Wasserbecher durch Kontakt erwärmen. Beim Windrad treibt die Bewegungsenergie des Luftstroms das Rad an. Auch Geräte ohne Pflichtpfeil können Energie an die Umgebung abgeben.</li>
    </ul>
  </div>
</div>
<dialog id="pdf-dialog" aria-labelledby="pdf-titel">
  <div class="pdf-kopf"><h2 id="pdf-titel">Level als PDF</h2><button id="pdf-zu" aria-label="PDF-Export schließen">×</button></div>
  <fieldset><legend>Auswahl</legend>
    <label><input type="radio" name="pdf-umfang" id="pdf-umfang-level" checked> Dieses Level</label>
    <label><input type="radio" name="pdf-umfang" id="pdf-umfang-alle"> <span id="pdf-alle-text">Alle gespielten Level</span></label>
  </fieldset>
  <p id="pdf-status" role="status" aria-live="polite"></p>
  <button id="pdf-erstellen" class="primaer">PDF herunterladen</button>
  <progress id="pdf-fortschritt" aria-label="PDF-Fortschritt" hidden></progress>
</dialog>
`;
