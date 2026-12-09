// Oberfläche der Musik-Spiele (Regeln und Angaben: ../index.ts). Wird von der Übungsseite (SpielSeite) und „Aufgaben verteilen“
// (SpielVorschau) geladen. Jedes Spiel meldet hier seine Komponente an:
//   registriereSpielUi(spielId, { solo: Komponente, vorschau?: Komponente })
// Die Komponente bekommt SoloProps { stufe, onFertig } (packages/kern/src/ui/spiele/registry.ts). Sie importiert nie aus
// src/ui/pause.tsx: Spiele haben keine Server-Pause (Test: src/spiele/anbindung.test.ts).
import "../index";
import "./musik-spiele.css";
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { registriereSammlung } from "../sammlung";
import { SPIEL_ID as KONZERT_ID } from "../konzert-regie";
import { KonzertRegie, KonzertRegieVorschau } from "./KonzertRegie";
import { SPIEL_ID as TREPPE_ID } from "../tonleiter-treppe";
import { TonleiterTreppe, TreppeVorschau } from "./TonleiterTreppe";
import { SPIEL_ID as SPRUNGTURM_ID } from "../intervall-sprungturm";
import { IntervallSprungturm, IntervallSprungturmVorschau } from "./IntervallSprungturm";
import { SPIEL_ID as NOTENFANG_ID } from "../notenfang";
import { NotenfangSpiel, NotenfangVorschau } from "./Notenfang";
import { SPIEL_ID as SCHLEUSE_ID } from "../akkord-schleuse";
import { TaktbahnhofSpiel, TaktbahnhofProfis, TaktbahnhofVorschau, TaktbahnhofProfisVorschau } from "./Taktbahnhof";
import { AkkordSchleuse, AkkordSchleuseVorschau, BOOTSFORMEN } from "./AkkordSchleuse";

registriereSpielUi(SPRUNGTURM_ID, { solo: IntervallSprungturm, vorschau: IntervallSprungturmVorschau });

registriereSpielUi(TREPPE_ID, { solo: TonleiterTreppe, vorschau: TreppeVorschau });

registriereSpielUi(KONZERT_ID, { solo: KonzertRegie, vorschau: KonzertRegieVorschau });
registriereSammlung(KONZERT_ID, ["Goldene Quasten", "Parkettboden", "Sternenvorhang"]);

registriereSpielUi(NOTENFANG_ID, { solo: NotenfangSpiel, vorschau: NotenfangVorschau });

registriereSpielUi("taktbahnhof", { solo: TaktbahnhofSpiel, vorschau: TaktbahnhofVorschau });
registriereSpielUi("taktbahnhof-6", { solo: TaktbahnhofProfis, vorschau: TaktbahnhofProfisVorschau });

registriereSpielUi(SCHLEUSE_ID, { solo: AkkordSchleuse, vorschau: AkkordSchleuseVorschau });
registriereSammlung(SCHLEUSE_ID, BOOTSFORMEN);

export {};
