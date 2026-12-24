// Wege in die Kurse: Karte auf der Startseite, Eintrag in der Navigation, Zeile am Ende des passenden Kapitels.
// Kinder sehen sie nur, wenn für sie ein Kurs offen ist; Gäste nie.
import { ArrowRight, LockOpen, Play } from "lucide-react";
import { naechstesOffenes, offeneKapitel, sichtbareKapitel, sichtbareKurse, type KinderKurs } from "./kurs";
import { KursBild } from "./KursBild";
import { useKurse } from "./useKurse";
import "./kinderkurs.css";

interface Props { kurse: readonly KinderKurs[]; jahrgaenge: readonly number[] }

function useSichtbar({ kurse, jahrgaenge }: Props) {
  const { laedt, zugang, stand } = useKurse();
  return { zugang, stand, sichtbar: laedt || !zugang ? [] : sichtbareKurse(zugang, kurse, jahrgaenge) };
}

export function KursStartKarte(props: Props) {
  const { sichtbar, zugang, stand } = useSichtbar(props);
  if (!sichtbar.length) return null;
  const begonnen = (k: KinderKurs) => k.kapitel.some((c) => c.level.some((l) => stand.has(l.id)));
  const offen = sichtbar.map((kurs) => ({ kurs, level: naechstesOffenes(offeneKapitel(zugang, kurs), stand) })).filter((e) => e.level);
  const dran = offen.find((e) => begonnen(e.kurs)) ?? offen[0];
  const kurs = dran?.kurs ?? sichtbar[0]!;
  return (
    <section className="section" aria-labelledby="kikurs-start">
      <h2 id="kikurs-start" className="kid-h2">{sichtbar.length === 1 ? "Dein Kurs" : "Deine Kurse"}</h2>
      <div className="kikurs-start">
        <KursBild kurs={kurs} />
        <strong>{kurs.titel}</strong>
        <span className="kikurs-knoepfe">
          {dran && <a className="button primary" href={`#/kurs/${kurs.id}/${dran.level}`}>{begonnen(kurs) ? "Weiter" : "Los geht’s"} <ArrowRight size={18} aria-hidden="true" /></a>}
          <a className="button secondary" href={sichtbar.length === 1 ? `#/kurs/${kurs.id}` : "#/kurs"}>{sichtbar.length === 1 ? "Alle Level" : "Alle Kurse"}</a>
        </span>
      </div>
    </section>
  );
}

export function KursNavLink({ aktiv, ...props }: Props & { aktiv: boolean }) {
  const { sichtbar } = useSichtbar(props);
  if (!sichtbar.length) return null;
  return <a className={"nav-link" + (aktiv ? " active" : "")} href="#/kurs" aria-current={aktiv ? "page" : undefined}>Kurse</a>;
}

/** Zeile „Kurs: …“ am Ende eines Kapitels (Kurse mit thema = dieses Kapitel); `freigeben` = Kursseite der Lehrkraft, macht daraus ihre Ansicht */
export function KapitelKurse({ kurse, kapitelId, freigeben }: { kurse: readonly KinderKurs[]; kapitelId: string; freigeben?: string }) {
  const { laedt, zugang } = useKurse();
  if (laedt || (!freigeben && !zugang)) return null;
  const passend = kurse.filter((k) => k.thema === kapitelId && (freigeben || sichtbareKapitel(zugang, k).length > 0));
  if (!passend.length) return null;
  return (
    <ul className="kikurs-kapitel" aria-label="Kurse zu diesem Kapitel">
      {passend.map((k) => (
        <li key={k.id}>
          <span>Kurs:</span> {freigeben
            ? <>{k.titel} <a className="button ghost small" href={`#/kurs/${k.id}`}><Play size={16} aria-hidden="true" /> Ausprobieren</a> <a className="button ghost small" href={freigeben}><LockOpen size={16} aria-hidden="true" /> Freigeben</a></>
            : <a href={`#/kurs/${k.id}`}>{k.titel}</a>}
        </li>
      ))}
    </ul>
  );
}
