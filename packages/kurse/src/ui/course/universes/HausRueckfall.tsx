import type { Aktoren, AktorName, Messwerte, Sensor } from "../../../course/universes/haus";
import { zahlText } from "./HausLeiste";

/** Smarthaus ohne WebGL: derselbe Stand als einfache Zeichnung. Geräte, die das Level nicht braucht, sind blass. */
export function HausRueckfall({ m, aktoren, sensorRel, aktorRel }: { m: Messwerte; aktoren: Aktoren; sensorRel: ReadonlySet<Sensor>; aktorRel: ReadonlySet<AktorName> }) {
  const tag = m.stunde >= 6 && m.stunde < 20;
  const winkel = (m.stunde % 12) * 30;
  const saeule = Math.max(4, Math.min(44, ((m.temp + 10) / 45) * 44));
  const s = (name: Sensor) => (sensorRel.has(name) ? "r-teil" : "r-teil is-egal");
  const a = (name: AktorName) => (aktorRel.has(name) ? "r-teil" : "r-teil is-egal");
  const wort = (x: number, y: number, text: string, art: "ein" | "aus") => <text x={x} y={y} className={`r-wort is-${art}`}>{text}</text>;
  return (
    <svg className="haus-rueckfall" viewBox="0 0 720 340" aria-hidden="true">
      <rect x="-900" y="-900" width="2600" height="1800" className={tag ? "r-tag" : "r-nacht"} />
      <rect x="-900" y="318" width="2600" height="900" className="r-gras" />
      <circle cx="52" cy="56" r="22" className={tag ? "r-sonne" : "r-mond"} />
      {sensorRel.has("regen") && m.regen && <path d="M640 40l-8 26M668 34l-8 26M696 40l-8 26M654 80l-8 26M682 74l-8 26" className="r-regen" />}
      <path d="M70 112 190 40h340l120 72z" className="r-dach" />
      <path d="M100 112h520v206H100z" className="r-wand" />
      <path d="M352 112v70" className="r-kante" />
      <text x="180" y="131" className="r-wort r-raum">Wohnzimmer</text>
      <text x="602" y="131" className="r-wort r-raum">Flur</text>
      <g className={a("fenster")}>
        <path d="M124 146h92v76h-92z" className="r-glas" />
        <path d={aktoren.fenster ? "M124 146l24 14v76l-24-14zM216 146l-24 14v76l24-14z" : "M170 146v76M124 184h92"} className="r-kante" />
        {wort(170, 244, `Fenster ${aktoren.fenster ? "auf" : "zu"}`, "aus")}
      </g>
      <g className={s("temp")}>
        <rect x="236" y="136" width="14" height="54" rx="7" className="r-papier" />
        <rect x="240" y={186 - saeule} width="6" height={saeule} className="r-rot" />
        <circle cx="243" cy="192" r="9" className="r-rot" />
        {wort(243, 220, `${m.temp} °C`, "ein")}
      </g>
      <g className={a("lampe")}>
        {aktoren.lampe && <circle cx="300" cy="160" r="44" className="r-schein" />}
        <path d="M300 112v30M280 160q20-34 40 0z" className={aktoren.lampe ? "r-licht" : "r-metall"} />
        {wort(300, 186, `Lampe ${aktoren.lampe ? "an" : "aus"}`, "aus")}
      </g>
      <g className={a("heizung")}>
        {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={262 + i * 14} y="250" width="11" height="42" rx="5" className={aktoren.heizung ? "r-orange" : "r-metall"} />)}
        {wort(303, 310, `Heizung ${aktoren.heizung ? "an" : "aus"}`, "aus")}
      </g>
      <g className={s("hell")}>
        <circle cx="200" cy="80" r="12" className="r-licht" opacity={0.2 + m.hell / 125} />
        {wort(200, 108, `Licht ${m.hell}`, "ein")}
      </g>
      <g className={s("regen")}>
        <rect x="480" y="66" width="34" height="12" rx="4" className={m.regen ? "r-blau" : "r-papier"} />
        {wort(497, 100, `Regen ${m.regen ? "ja" : "nein"}`, "ein")}
      </g>
      <g className={s("stunde")}>
        <circle cx="384" cy="148" r="20" className="r-papier" />
        <path d="M384 148v-15" className="r-kante" transform={`rotate(${winkel} 384 148)`} />
        {wort(384, 186, `${m.stunde} Uhr`, "ein")}
      </g>
      <g className={s("bewegung")}>
        <circle cx="456" cy="140" r="9" className={m.bewegung ? "r-blau" : "r-papier"} />
        {sensorRel.has("bewegung") && m.bewegung && <path d="M440 316v-26a14 14 0 1 1 28 0v26z" className="r-blau" />}
        {wort(456, 168, `Bewegung ${m.bewegung ? "ja" : "nein"}`, "ein")}
      </g>
      <g className={a("anzeige")}>
        <rect x="376" y="204" width="136" height="56" rx="8" className="r-schirm" />
        <text x="444" y="241" className="r-schirm-text" style={{ fontSize: Math.min(30, 200 / Math.max(1, zahlText(aktoren.anzeige).length)) }}>{aktoren.anzeige === null ? "" : zahlText(aktoren.anzeige)}</text>
        {wort(444, 278, "Anzeige", "aus")}
      </g>
      <g className={a("alarm")}>
        <path d="M546 150a16 16 0 0 1 32 0v8h-32z" className={aktoren.alarm ? "r-rot" : "r-metall"} />
        {wort(562, 176, `Alarm ${aktoren.alarm ? "an" : "aus"}`, "aus")}
      </g>
      <g className={s("tuer")}>
        <rect x="534" y="190" width="58" height="128" className="r-loch" />
        <path d={sensorRel.has("tuer") && m.tuer ? "M592 190v128l-20 14V202z" : "M534 190h58v128h-58z"} className="r-tuer" />
        {wort(563, 334, `Tür ${m.tuer ? "offen" : "zu"}`, "ein")}
      </g>
    </svg>
  );
}
