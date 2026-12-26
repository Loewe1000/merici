// Ablauf einer Partie: gegen die App (alles im Browser, die App zieht nach kurzer Pause) oder zu zweit an zwei Tablets
// (der Server hält den Stand; der Browser fragt mit langem Warten nach neuen Zügen). Beide liefern dieselbe Form, damit
// die Spielbretter nicht wissen müssen, gegen wen gespielt wird.
import { useCallback, useEffect, useRef, useState } from "react";
import { SPIELE } from "../../spiele";
import { anderer, type GegnerStufe, type Sitz } from "../../spiele/types";
import { spieleApi, type RaumSicht } from "./spiele-api";

export interface Partie<S, Z> {
  stand: S;
  sitz: Sitz;
  amZug: Sitz | null;
  sieger: Sitz | null;
  /** Name des Gegners („die App“ bzw. Vorname) */
  gegner: string;
  /** Zug senden; Rückgabe = Fehlertext oder null */
  zug: (z: Z) => Promise<string | null>;
  /** zu zweit: der andere hat das Spiel verlassen */
  verlassen?: boolean;
  /** zu zweit: Verbindung gerade gestört */
  stoerung?: string | null;
}

const APP_PAUSE_MS = 700;

export function useAppPartie<S, Z>(spiel: string, variante: string, stufe: GegnerStufe, beginnt: Sitz, onEnde: (gewonnen: boolean) => void): Partie<S, Z> {
  const def = SPIELE[spiel];
  const [stand, setStand] = useState<S>(() => {
    let s = def.start(variante, Math.random, beginnt) as S;
    // die App stellt sofort auf (Schiffe); Züge mit amZug === null gelten als „Aufstellen“
    if (def.amZug(s) === null && def.sieger(s) === null) {
      const z = def.appZug(s, 1, stufe, Math.random);
      const neu = def.zug(s, 1, z);
      if (typeof neu !== "string") s = neu as S;
    }
    return s;
  });
  const gemeldet = useRef(false);
  const amZug = def.amZug(stand) as Sitz | null;
  const sieger = def.sieger(stand) as Sitz | null;

  useEffect(() => {
    if (amZug !== 1) return;
    const t = setTimeout(() => {
      setStand((s) => {
        if (def.amZug(s) !== 1) return s;
        const neu = def.zug(s, 1, def.appZug(s, 1, stufe, Math.random));
        return typeof neu === "string" ? s : (neu as S);
      });
    }, APP_PAUSE_MS);
    return () => clearTimeout(t);
  }, [amZug, stand, def, stufe]);

  useEffect(() => {
    if (sieger === null || gemeldet.current) return;
    gemeldet.current = true;
    onEnde(sieger === 0);
  }, [sieger, onEnde]);

  const zug = useCallback(async (z: Z) => {
    const neu = def.zug(stand, 0, z);
    if (typeof neu === "string") return neu;
    setStand(neu as S);
    return null;
  }, [def, stand]);

  return { stand: def.sicht(stand, 0) as S, sitz: 0, amZug, sieger, gegner: "die App", zug };
}

export function useRaumPartie<S, Z>(start: RaumSicht): Partie<S, Z> & { raum: RaumSicht; nochmal: () => Promise<string | null> } {
  const def = SPIELE[start.spiel];
  const [raum, setRaum] = useState<RaumSicht>(start);
  const [stoerung, setStoerung] = useState<string | null>(null);
  const fassung = useRef(start.fassung);

  useEffect(() => {
    let aus = false;
    const schleife = async () => {
      while (!aus) {
        try {
          const neu = await spieleApi.raum(start.id, fassung.current);
          if (aus) return;
          setStoerung(null);
          if (neu.fassung > fassung.current) { fassung.current = neu.fassung; setRaum(neu); }
          if (neu.verlassen) return;
        } catch (error) {
          if (aus) return;
          setStoerung((error as Error).message || "Die Verbindung ist gerade gestört.");
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
    };
    void schleife();
    return () => { aus = true; };
  }, [start.id]);

  const sende = useCallback(async (anfrage: Promise<RaumSicht>) => {
    try {
      const neu = await anfrage;
      if (neu.fassung > fassung.current) { fassung.current = neu.fassung; setRaum(neu); }
      return null;
    } catch (error) {
      return (error as Error).message;
    }
  }, []);
  const zug = useCallback((z: Z) => sende(spieleApi.zug(raum.id, z)), [raum.id, sende]);
  const nochmal = useCallback(() => sende(spieleApi.nochmal(raum.id)), [raum.id, sende]);

  const stand = raum.stand as S;
  return {
    raum, stand, sitz: raum.sitz, amZug: def.amZug(stand) as Sitz | null, sieger: def.sieger(stand) as Sitz | null,
    gegner: raum.gegner ?? "dein Gegenüber", zug, nochmal, verlassen: raum.verlassen, stoerung,
  };
}

export { anderer };
