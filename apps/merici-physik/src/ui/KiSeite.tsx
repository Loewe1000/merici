// Verwaltung → „KI“: eine Seite für alle KI-Einstellungen. Oben „Auf einen Blick“ (Werkstatt-Chat, Werkstatt-Bilder,
// Freitext der Kinder: Anbieter, Modell, Schlüssel, Verbrauch), darunter ein Umschalter zwischen den Einstellungen der
// Werkstatt (gemeinsamer Baustein AdminAi) und denen des Freitexts (KiAdmin). Die Bausteine selbst bleiben unverändert.
import { lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { Bot, Hammer, Image as ImageIcon, MessageSquare } from "lucide-react";
import type { AiSettings, AiUserUsage, KiAdminAntwort, KiAntwortenListe } from "../shared/api-types";
import { kiModelleAusText } from "../shared/api-types";
import { api } from "../api";
import { Loading } from "@schule/kern/src/ui/common";
import { href } from "./router";
import { KiAdmin } from "./KiFreitext";
import "./ki-freitext.css";

const AdminAi = lazy(() => import("@schule/luecken/src/ui/workshop/ai/AdminAi").then((module) => ({ default: module.AdminAi })));

export type KiBereich = "werkstatt" | "freitext";

const ANBIETER_NAME: Record<string, string> = { schul: "Schul-KI", openrouter: "OpenRouter", aus: "aus", kein: "kein", deepseek: "DeepSeek", openai: "OpenAI", custom: "eigener Anbieter" };
const zahl = (n: number) => n.toLocaleString("de-DE");

interface Blick {
  ai: AiSettings | null;
  usage: AiUserUsage[] | null;
  ki: KiAdminAntwort | null;
  antworten: KiAntwortenListe | null;
}

/** Karte der Übersicht; ein Tipp öffnet die passenden Einstellungen */
function Karte({ icon, titel, zustand, ok, zeilen, onOpen, aktiv }: { icon: ReactNode; titel: string; zustand: string; ok: boolean; zeilen: ReactNode[]; onOpen: () => void; aktiv: boolean }) {
  return (
    <button type="button" className={"ki-karte" + (aktiv ? " aktiv" : "")} onClick={onOpen} aria-pressed={aktiv}>
      <span className="ki-karte-kopf">{icon}<strong>{titel}</strong><span className={"ki-karte-zustand " + (ok ? "an" : "aus")}>{zustand}</span></span>
      {zeilen.map((z, i) => <span key={i} className="ki-karte-zeile">{z}</span>)}
    </button>
  );
}

export function KiSeite({ start = "werkstatt" }: { start?: KiBereich }) {
  const [bereich, setBereich] = useState<KiBereich>(start);
  const [blick, setBlick] = useState<Blick>({ ai: null, usage: null, ki: null, antworten: null });
  const [geladen, setGeladen] = useState(false);

  // jede Quelle für sich: fehlt eine (z. B. Recht oder Netz), bleiben die anderen Karten nutzbar
  const laden = useCallback(async () => {
    const [ai, usage, ki, antworten] = await Promise.allSettled([api.aiSettings(), api.aiUsage(), api.kiAdmin(), api.kiAntworten("offen")]);
    const wert = <T,>(r: PromiseSettledResult<T>): T | null => (r.status === "fulfilled" ? r.value : null);
    setBlick({ ai: wert(ai), usage: wert(usage), ki: wert(ki), antworten: wert(antworten) });
    setGeladen(true);
  }, []);
  // beim Wechsel neu laden, damit gerade Gespeichertes in der Übersicht steht
  useEffect(() => { void laden(); }, [laden, bereich]);

  const { ai, usage, ki, antworten } = blick;
  const tokens = usage?.reduce((s, r) => s + r.chatTokens, 0) ?? null;
  const bilder = usage?.reduce((s, r) => s + r.images, 0) ?? null;
  const e = ki?.einstellungen;
  const modelle = e ? kiModelleAusText(e.modell) : [];
  const freitextAn = !!e && e.anbieter !== "aus" && !ki?.grund;

  return (
    <div className="ki-seite">
      <h2 className="section-title">Auf einen Blick</h2>
      {!geladen ? <Loading /> : (
        <div className="ki-karten">
          <Karte
            icon={<MessageSquare size={18} aria-hidden="true" />} titel="Werkstatt: Chat" aktiv={bereich === "werkstatt"} onOpen={() => setBereich("werkstatt")}
            ok={!!ai?.chat.keySet} zustand={ai ? (ai.chat.keySet ? "bereit" : "Schlüssel fehlt") : "nicht geladen"}
            zeilen={ai ? [`${ANBIETER_NAME[ai.chat.provider] ?? ai.chat.provider} · ${ai.chat.model || "kein Modell"}`, tokens === null ? "Verbrauch nicht geladen" : `Diesen Monat: ${zahl(tokens)} Tokens`] : []}
          />
          <Karte
            icon={<ImageIcon size={18} aria-hidden="true" />} titel="Werkstatt: Bilder" aktiv={bereich === "werkstatt"} onOpen={() => setBereich("werkstatt")}
            ok={!!ai?.image.keySet} zustand={ai ? (ai.image.keySet ? "bereit" : "Schlüssel fehlt") : "nicht geladen"}
            zeilen={ai ? [ai.image.model || "kein Modell", bilder === null ? "Verbrauch nicht geladen" : `Diesen Monat: ${zahl(bilder)} Bilder`] : []}
          />
          <Karte
            icon={<Bot size={18} aria-hidden="true" />} titel="Freitext der Kinder" aktiv={bereich === "freitext"} onOpen={() => setBereich("freitext")}
            ok={freitextAn} zustand={e ? (freitextAn ? "läuft" : ki?.grund ? "pausiert" : "aus") : "nicht geladen"}
            zeilen={e ? [
              `${ANBIETER_NAME[e.anbieter]}${e.ersatz !== "kein" ? `, Ersatz ${ANBIETER_NAME[e.ersatz]}` : ""}`,
              ...(e.anbieter === "openrouter" || e.ersatz === "openrouter" ? [`${modelle[0] ?? "kein Modell"}${modelle.length > 1 ? ` und ${modelle.length - 1} weitere` : ""}`] : []),
              ki ? `Heute ${zahl(ki.zaehler.heute)}, diesen Monat ${zahl(ki.zaehler.monat)} Aufrufe` : "",
              ...(ki?.kontingentLeer.length ? [`Kontingent erschöpft: ${ki.kontingentLeer.map((a) => ANBIETER_NAME[a]).join(", ")}${!ki.grund ? ", der Ersatz übernimmt" : ""}`] : []),
            ].filter(Boolean) : []}
          />
        </div>
      )}
      {antworten && antworten.offen > 0 && (
        <p className="ki-nachpruefen"><a href={href.teacherAdmin("kiantworten")}>{antworten.offen === 1 ? "1 Antwort der KI wartet auf dein Nachprüfen." : `${antworten.offen} Antworten der KI warten auf dein Nachprüfen.`}</a></p>
      )}

      <div className="seg ki-bereich" role="tablist" aria-label="Einstellungen">
        <button type="button" role="tab" aria-selected={bereich === "werkstatt"} className={bereich === "werkstatt" ? "on" : ""} onClick={() => setBereich("werkstatt")}><Hammer size={16} aria-hidden="true" /> Werkstatt</button>
        <button type="button" role="tab" aria-selected={bereich === "freitext"} className={bereich === "freitext" ? "on" : ""} onClick={() => setBereich("freitext")}><Bot size={16} aria-hidden="true" /> Freitext der Kinder</button>
      </div>
      <p className="muted small-print ki-bereich-text">
        {bereich === "werkstatt"
          ? "Für Lehrkräfte in der Werkstatt: Chat zum Schreiben von Aufgaben und Bilder. Verbrauch und Limits je Lehrkraft."
          : "Für Kinder bei „Nenne ein Gerät“: Anbieter, Modelle, Schlüssel, Limits und Protokoll."}
      </p>
      <div role="tabpanel">
        {bereich === "werkstatt" ? <Suspense fallback={<Loading />}><AdminAi /></Suspense> : <KiAdmin />}
      </div>
    </div>
  );
}
