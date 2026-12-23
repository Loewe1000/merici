// Hörbarer Ton für Akustik-Versuche (WebAudio, ohne Dateien): Er startet nur per Knopf, hat eine Lautstärke und endet beim Ausschalten,
// beim Verlassen der Seite (Komponente weg, Adresse gewechselt) und wenn die App in den Hintergrund geht.
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import "./sim.css";

export type KurvenForm = "sine" | "square" | "triangle" | "sawtooth";

/** lauteste Stufe als Verstärkung (voll ausgesteuert wäre unangenehm) */
const MAX = 0.3;
const blende = 0.03;
/** Scharfe Kurvenformen klingen bei gleicher Amplitude lauter */
const ausgleich: Record<KurvenForm, number> = { sine: 1, triangle: 0.9, square: 0.45, sawtooth: 0.5 };
const hoerbar = (f: number) => Math.min(12000, Math.max(20, Number.isFinite(f) ? f : 440));

let kontext: AudioContext | null = null;

interface Lauf { osz: OscillatorNode; verstaerker: GainNode }

export function TonKnopf({ frequenz, form = "sine", name = "Ton" }: { /** in Hz; ändert sie sich, gleitet der laufende Ton mit */ frequenz: number; form?: KurvenForm; /** Beschriftung des Knopfs („Ton“, „Stimmgabel“) */ name?: string }) {
  const [an, setAn] = useState(false);
  const [laut, setLaut] = useState(50);
  const lauf = useRef<Lauf | null>(null);
  const kann = typeof window !== "undefined" && "AudioContext" in window;

  const stopp = useCallback(() => {
    const l = lauf.current;
    lauf.current = null;
    setAn(false);
    if (!l || !kontext) return;
    l.verstaerker.gain.setTargetAtTime(0, kontext.currentTime, blende);
    l.osz.stop(kontext.currentTime + blende * 6);
    l.osz.onended = () => l.verstaerker.disconnect();
  }, []);

  const start = () => {
    kontext ??= new AudioContext();
    // iPad: Der Kontext darf erst nach einer Berührung laufen
    void kontext.resume();
    const osz = kontext.createOscillator(), verstaerker = kontext.createGain();
    osz.type = form;
    osz.frequency.value = hoerbar(frequenz);
    verstaerker.gain.value = 0;
    osz.connect(verstaerker).connect(kontext.destination);
    osz.start();
    lauf.current = { osz, verstaerker };
    setAn(true);
  };

  useEffect(() => {
    const l = lauf.current;
    if (!l || !kontext) return;
    l.osz.type = form;
    l.osz.frequency.setTargetAtTime(hoerbar(frequenz), kontext.currentTime, blende);
    l.verstaerker.gain.setTargetAtTime((MAX * ausgleich[form] * laut) / 100, kontext.currentTime, blende);
  }, [frequenz, form, laut, an]);

  useEffect(() => {
    const verborgen = () => { if (document.hidden) stopp(); };
    window.addEventListener("hashchange", stopp);
    window.addEventListener("pagehide", stopp);
    document.addEventListener("visibilitychange", verborgen);
    return () => {
      window.removeEventListener("hashchange", stopp);
      window.removeEventListener("pagehide", stopp);
      document.removeEventListener("visibilitychange", verborgen);
      stopp();
    };
  }, [stopp]);

  if (!kann) return null;
  return (
    <div className="sim-ton" role="group" aria-label={name}>
      <button type="button" className={"sp-knopf" + (an ? " gewaehlt" : "")} aria-pressed={an} onClick={an ? stopp : start}>
        {an ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />} {name} {an ? "aus" : "an"}
      </button>
      <label>
        Lautstärke
        <input type="range" min={0} max={100} step={5} value={laut} onChange={(e) => setLaut(Number(e.target.value))} />
      </label>
    </div>
  );
}
