// Rückmeldung im Spiel: zeigt die letzten zwei Meldungen untereinander (die ältere blasser). Meldungen verschwinden nicht von selbst;
// die Mindestzeit (4 s in Stufe 1 und 2, 2,5 s in Stufe 3) steuert das Spiel über seine Uhr (der Nebel steht, solange eine Meldung gelesen wird).
export interface Meldung {
  id: number;
  text: string;
}

export function Rueckmeldung({ meldungen, leer }: { meldungen: readonly Meldung[]; leer?: string }) {
  const letzte = meldungen.slice(-2);
  return (
    <div className="treppe-meldung" role="status" aria-live="polite">
      {letzte.length === 0 && leer ? <p className="leer">{leer}</p> : letzte.map((m, i) => <p key={m.id} className={i === letzte.length - 1 ? "neu" : "alt"}>{m.text}</p>)}
    </div>
  );
}
