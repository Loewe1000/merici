// Auswertungsfläche der Interferenz-Simulation: Schirmbild mit Intensitätskurve und Messpunkt (antippen oder ziehen), Zeigerkette am Messpunkt,
// Draufsicht mit Gangunterschied Δs = g·sin(α) und Vergleich mit der Kleinwinkelnäherung. Zeichnet nur aus dem Zustand (kern/welle.ts).
import { useEffect, useMemo, useRef } from "react";
import { ChevronLeft, ChevronRight, Crosshair } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import type { PanelProps } from "../ui/panelTyp";
import { intensitaetsKurve, sinWinkel, zeigerKette, spektralRgb } from "../kern/welle";
import { SchirmLupe } from "./lupe";
import { musterFarben } from "./weiss";
import { SKALA, lupeFuer, lupeMoeglich, lupenProfil } from "./ablese";
import { aufbau, ausschnittHalb, ausschnittPassend, intensitaetAm, marken, naechsteMarke, normalisiere, K, type InterferenzZustand } from "./physik";

const B = 900, H = 250;
const STREIFEN = 64;
const de = (v: number, stellen: number) => v.toFixed(stellen).replace(".", ",").replace("-", "−");
const zahl = (v: number, signifikant = 3) => String(Number(v.toPrecision(signifikant))).replace(".", ",").replace("-", "−");

/** schöne Schrittweite für Teilstriche (mm) */
function schritt(breiteMm: number): number {
  const roh = breiteMm / 6;
  const e = Math.floor(Math.log10(roh));
  const f = roh / 10 ** e;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * 10 ** e;
}

function musterBild(z: InterferenzZustand, halb: number): HTMLCanvasElement {
  const A = aufbau(z);
  const c = document.createElement("canvas");
  c.width = B; c.height = 1;
  const g = c.getContext("2d")!;
  const rgb = musterFarben({ struktur: A.struktur, lam: A.lam, farbe: A.weiss ? undefined : farbeLaser(z), a: z.a, halb, n: B, proben: 8 });
  const bild = g.createImageData(B, 1);
  for (let i = 0; i < B; i++) {
    bild.data[i * 4] = Math.round(rgb[i * 3]! * 255); bild.data[i * 4 + 1] = Math.round(rgb[i * 3 + 1]! * 255); bild.data[i * 4 + 2] = Math.round(rgb[i * 3 + 2]! * 255); bild.data[i * 4 + 3] = 255;
  }
  g.putImageData(bild, 0, 0);
  return c;
}

/** Anzeigefarbe eines Lasers (für die Szene und das Schirmbild) */
export function farbeLaser(z: InterferenzZustand): [number, number, number] {
  return z.licht === 0 ? [1, 0.12, 0.06] : z.licht === 1 ? [0.25, 1, 0.3] : z.licht === 2 ? [0.25, 0.4, 1] : spektralRgb(aufbau(z).lam1 || 550e-9);
}

export default function InterferenzPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const A = aufbau(z);
  const halb = ausschnittHalb(z);
  const leinwand = useRef<HTMLCanvasElement>(null);
  const schluessel = JSON.stringify([z.licht, z.lambdaX, z.blende, z.N, z.b, z.a, z.kurve, z.scheibe, z.halb]);
  // Muster und Kurven ändern sich nur mit dem Aufbau, nicht mit dem Messpunkt (schnelles Ziehen)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const muster = useMemo(() => musterBild(z, halb), [schluessel, halb]);
  const mit = naechsteMarke(z);
  const liste = marken(z);
  const s = z.s;
  const sFrei = !gesperrt.includes("s");
  /** Ablesen: Die Zahlen, die k und d_k verraten (s, α, Ordnung am Messpunkt, Marken im Bild), fehlen. Das Kind zählt und liest an der Lupe ab. */
  const ab = z.ablesen > 0;
  /** Messpunkt von Hand: keine Sprünge zu den Maxima und keine Ordnungsmarken, sonst wäre nichts zu suchen */
  const frei = z.freihand === 1 || z.ablesen === 2;
  const feinSchritt = Math.max(0.0001, Math.round((halb / 300) * 1e4) / 1e4);
  const fein = (richtung: 1 | -1) => onAendern("s", Math.max(-K.schirmHalb, Math.min(K.schirmHalb, Number((s + richtung * feinSchritt).toFixed(4)))));
  const lupe = useMemo(() => (ab && lupeMoeglich(z) ? lupeFuer(z) : null), [ab, z.licht, z.lambdaX, z.blende, z.N, z.b, z.a, z.s, z.scheibe, z.halb]); // eslint-disable-line react-hooks/exhaustive-deps
  const profil = useMemo(() => (lupe ? lupenProfil(z, lupe.fenster, 240) : []), [lupe, z.licht, z.lambdaX, z.blende, z.N, z.b, z.a]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Ausschnitt anpassen: nur anbieten, wenn der festgelegte deutlich nicht zum Muster passt */
  const passend = ausschnittPassend(z);
  const anpassbar = z.halb > 0 && z.scheibe !== 1 && !gesperrt.includes("halb") && Math.abs(passend / z.halb - 1) > 0.25;
  /** auf dem Schirm liegen Maxima, aber keines im Ausschnitt */
  const weiterAussen = !A.weiss && liste.length === 0 && marken({ ...z, halb: K.schirmHalb }).length > 0;

  // ---- Zeichnen
  useEffect(() => {
    const cv = leinwand.current;
    if (!cv) return;
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, B, H);
    g.fillStyle = "#05080e";
    g.fillRect(0, 0, B, H);
    const hStreifen = z.kurve ? STREIFEN : 140;
    g.imageSmoothingEnabled = false;
    g.drawImage(muster, 0, 0, B, 1, 0, 0, B, hStreifen);
    const x = (m: number) => ((m + halb) / (2 * halb)) * B;
    const untenY = H - 36;
    // Intensitätskurve
    if (z.kurve) {
      const oben = hStreifen + 14, hoehe = untenY - oben;
      g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, untenY + .5); g.lineTo(B, untenY + .5); g.stroke();
      const lams = A.weiss ? [650e-9, 532e-9, 445e-9] : [A.lam1];
      const farben = A.weiss ? ["#ff6a5a", "#5aff7a", "#6a8aff"] : ["#ffe27a"];
      // Hülle: die Spaltfunktion des einzelnen Spalts (gestrichelt), nur bei Doppelspalt, Mehrfachspalt und Gitter mit einer Wellenlänge
      if (!A.weiss && A.blende.art !== "einzel") {
        const h = intensitaetsKurve({ N: 1, g: 0, b: A.struktur.b }, A.lam1, z.a, halb, B);
        g.beginPath();
        for (let i = 0; i < B; i++) { const y = untenY - h[i]! * hoehe; if (i === 0) g.moveTo(i, y); else g.lineTo(i, y); }
        g.setLineDash([9, 7]); g.strokeStyle = "#8fd0ff"; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
      }
      lams.forEach((l, j) => {
        const k = intensitaetsKurve(A.struktur, l, z.a, halb, B);
        g.beginPath();
        for (let i = 0; i < B; i++) { const y = untenY - k[i]! * hoehe; if (i === 0) g.moveTo(i, y); else g.lineTo(i, y); }
        g.strokeStyle = farben[j]!; g.lineWidth = 2.5; g.stroke();
      });
      g.fillStyle = "#cfd8e3"; g.font = "italic 22px -apple-system, BlinkMacSystemFont, system-ui, sans-serif";
      g.fillText("I", 8, oben + 14);
      g.font = "20px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.fillText("/", 17, oben + 14);
      g.font = "italic 22px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.fillText("I", 26, oben + 14);
      g.font = "17px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.fillText("0", 35, oben + 19);
    }
    // Skala in mm
    const breite = 2 * halb * 1000;
    const st = schritt(breite);
    g.fillStyle = "#cfd8e3"; g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.5; g.font = "26px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.textAlign = "center";
    for (let m = Math.ceil(-halb * 1000 / st) * st; m <= halb * 1000 + 1e-9; m += st) {
      const px = x(m / 1000);
      g.beginPath(); g.moveTo(px, untenY + 1); g.lineTo(px, untenY + 8); g.stroke();
      g.fillText(String(Number(m.toPrecision(6))).replace(".", ",").replace("-", "−"), Math.min(B - 26, Math.max(26, px)), untenY + 32);
    }
    g.textAlign = "left";
    // Marken der Ordnungen (nur bei Laser, wenn nicht zu viele)
    if (liste.length <= 14 && !A.weiss && !ab && !frei) {
      g.fillStyle = "#9fb4ca"; g.font = "20px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.textAlign = "center";
      for (const e of liste) for (const sg of [1, -1]) {
        const px = x(sg * e.s);
        if (px < 4 || px > B - 4) continue;
        g.beginPath(); g.moveTo(px - 4, hStreifen + 1); g.lineTo(px + 4, hStreifen + 1); g.lineTo(px, hStreifen - 6); g.closePath(); g.fill();
        g.fillText(String(e.k), px, hStreifen + 19);
      }
      g.textAlign = "left";
    }
    // Messpunkt
    const px = x(Math.max(-halb, Math.min(halb, s)));
    g.strokeStyle = "#ffd23f"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px, untenY); g.stroke();
    g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(px, 10, 8, 0, 2 * Math.PI); g.fill();
    if (Math.abs(s) > halb) { g.fillStyle = "#ffd23f"; g.font = "22px -apple-system, BlinkMacSystemFont, system-ui, sans-serif"; g.fillText("außerhalb", px < B / 2 ? px + 10 : px - 80, 30); }
  }, [muster, s, halb, z.kurve, liste.length, A.weiss, A.lam1, A.struktur, z.a, ab, frei]);

  const setzeAusEreignis = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sFrei) return;
    const r = e.currentTarget.getBoundingClientRect();
    const v = (((e.clientX - r.left) / r.width) * 2 - 1) * halb;
    onAendern("s", Math.max(-K.schirmHalb, Math.min(K.schirmHalb, Number((Math.round(v * 1e4) / 1e4).toFixed(4)))));
  };
  const ziehen = useRef(false);

  const spring = (richtung: 1 | -1) => {
    // Marken auf dieselbe Rundung wie der Messpunkt (0,1 mm) bringen, sonst liefert die Suche die Marke, auf der man schon steht
    const r4 = (v: number) => Number(v.toFixed(4));
    // nur Marken im gezeigten Ausschnitt: Der Knopf führt nie aus dem Schirmbild hinaus
    const sichtbar = (m: number) => Math.abs(m) <= halb + 5e-5;
    const alle = [...new Set([...liste.map((e) => r4(e.s)), ...liste.map((e) => r4(-e.s)), 0])].filter(sichtbar).sort((p, q) => p - q);
    const naechst = richtung > 0 ? alle.find((m) => m > s + 5e-5) : [...alle].reverse().find((m) => m < s - 5e-5);
    if (naechst !== undefined) onAendern("s", naechst);
  };

  // ---- Zahlen am Messpunkt
  const sinA = sinWinkel(s, z.a);
  const alphaGrad = (Math.asin(sinA) * 180) / Math.PI;
  const tanA = s / z.a;
  const alphaRad = Math.asin(sinA);
  const lamZeiger = A.weiss ? 550e-9 : A.lam1;
  const kette = useMemo(() => (A.blende.art === "einzel" ? einzelspaltKette(A.struktur.b, lamZeiger, sinA) : zeigerKette(A.struktur, lamZeiger, sinA)), [A.struktur, A.blende.art, lamZeiger, sinA]);
  const lamBekannt = z.licht !== 4;
  const deltaS = A.gMass * Math.abs(sinA);
  const einzel = A.blende.art === "einzel";
  const inMitte = Math.abs(s) < 0.0004;
  /** Der Messpunkt liegt außerhalb des gezeigten Ausschnitts (z. B. mit dem Regler gesetzt): Dann sagt der Text nichts über Maxima im Bild */
  const draussen = Math.abs(s) > halb + 5e-5;
  /** Sprungknöpfe: gibt es in dieser Richtung noch eine Marke im Ausschnitt? */
  const r4m = (v: number) => Number(v.toFixed(4));
  const sichtMarken = [...new Set([...liste.map((e) => r4m(e.s)), ...liste.map((e) => r4m(-e.s)), 0])].filter((m) => Math.abs(m) <= halb + 5e-5);
  const hatRechts = sichtMarken.some((m) => m > s + 5e-5);
  const hatLinks = sichtMarken.some((m) => m < s - 5e-5);
  // Phasendifferenz: im Maximum auf ganze Grad runden (der Messpunkt ist nur auf 0,1 mm genau gesetzt)
  const deltaGradRoh = (kette.delta * 180) / Math.PI;
  // Steht der Messpunkt (auf 0,1 mm genau) auf einer Marke, ist Δφ = k · 360° genau; die Rundung der Lage soll nicht als 2879,4° erscheinen
  const aufMarke = A.weiss || einzel ? undefined : liste.find((e) => Math.abs(Math.abs(s) - r4m(e.s)) < 5e-5);
  const deltaGrad = aufMarke ? 360 * aufMarke.k : Math.abs(deltaGradRoh - Math.round(deltaGradRoh / 360) * 360) < 1 ? Math.round(deltaGradRoh / 360) * 360 : deltaGradRoh;

  return (
    <div className="sim-panel zweispaltig ifz" aria-label="Schirmbild, Zeiger und Draufsicht">
      <section className={"sp-karte" + (lupe ? " mit-lupe" : "")} aria-labelledby="sp-schirm">
        <h3 id="sp-schirm">Schirmbild</h3>
        <canvas
          ref={leinwand}
          className="sp-leinwand"
          width={B}
          height={H}
          tabIndex={0}
          role="slider"
          aria-label="Messpunkt auf dem Schirm"
          aria-valuemin={ab ? 0 : -halb * 1000}
          aria-valuemax={ab ? 100 : halb * 1000}
          aria-valuenow={ab ? Math.round(((s + halb) / (2 * halb)) * 100) : Number((s * 1000).toFixed(1))}
          aria-valuetext={ab ? `Messpunkt auf dem Schirm${draussen ? ", außerhalb des gezeigten Ausschnitts" : ""}. Die Lage liest du an der Lupe ab.` : `${de(s * 1000, 1)} Millimeter von der Mitte${draussen ? ", außerhalb des gezeigten Ausschnitts" : inMitte ? ", Maximum 0. Ordnung" : mit > 0 ? `, ${einzel ? "Minimum" : "Maximum"} ${mit}. Ordnung` : ""}`}
          onPointerDown={(e) => { ziehen.current = true; e.currentTarget.setPointerCapture(e.pointerId); setzeAusEreignis(e); }}
          onPointerMove={(e) => { if (ziehen.current) setzeAusEreignis(e); }}
          onPointerUp={() => { ziehen.current = false; }}
          onPointerCancel={() => { ziehen.current = false; }}
          onKeyDown={(e) => {
            const d = (e.shiftKey ? 10 : 1) * Math.max(0.0001, Math.round((halb / 90) * 1e4) / 1e4);
            if (e.key === "ArrowLeft") onAendern("s", Math.max(-K.schirmHalb, Number((s - d).toFixed(4))));
            else if (e.key === "ArrowRight") onAendern("s", Math.min(K.schirmHalb, Number((s + d).toFixed(4))));
            else if (e.key === "Home") onAendern("s", 0);
            else return;
            e.preventDefault();
          }}
        />
        <div className="sp-knoepfe">
          <button type="button" className="sp-knopf" disabled={!sFrei || (!frei && !hatLinks)} onClick={() => (frei ? fein(-1) : spring(-1))}><ChevronLeft size={18} aria-hidden="true" /> {frei ? "fein" : einzel ? "Minimum" : "Maximum"}</button>
          <button type="button" className="sp-knopf" disabled={!sFrei} onClick={() => onAendern("s", 0)}><Crosshair size={18} aria-hidden="true" /> Mitte</button>
          <button type="button" className="sp-knopf" disabled={!sFrei || (!frei && !hatRechts)} onClick={() => (frei ? fein(1) : spring(1))}>{frei ? "fein" : einzel ? "Minimum" : "Maximum"} <ChevronRight size={18} aria-hidden="true" /></button>
          {anpassbar && <button type="button" className="sp-knopf" onClick={() => onAendern("halb", Number(passend.toFixed(3)))}>Ausschnitt anpassen</button>}
        </div>
        {lupe && (
          <SchirmLupe
            fenster={lupe.fenster} teil={SKALA.teil} zahlenJe={SKALA.zahlenJe} skalaVon={SKALA.von} profil={profil} farbe={farbeLaser(z)} kurve={z.kurve}
            hilfslinie={z.ablesen === 1 && lupe.marke !== null ? lupe.marke : undefined} messpunkt={lupe.messpunkt}
            beschreibung={`Lupe am Messpunkt: Muster auf dem Schirm, darunter ein Maßband in Millimetern. Gesucht ist die Mitte ${einzel ? "des dunklen Minimums" : "des hellen Streifens"}.`}
          />
        )}
        {ab && !lupe && <p className="sp-hinweis" role="status">Mit Weißlicht gibt es keine einzelnen Maxima zum Ablesen. Wähle einen Laser.</p>}
        <ul className="sp-werte">
          {!ab && <li><span className="sp-bez">Abstand von der Mitte:</span><RichText text={`$s = ${de(s * 1000, 1).replace(",", "{,}")}\\,\\mathsf{mm}$`} /></li>}
          {!ab && <li className="sp-nebenwert"><span className="sp-bez">Winkel:</span><RichText text={`$\\alpha = ${de(alphaGrad, 3).replace(",", "{,}")}\\,^{\\circ}$`} /></li>}
          {ab && draussen && <li className="sp-breit"><RichText text="Der Messpunkt liegt außerhalb des gezeigten Ausschnitts. Ziehe ihn oder nutze die Knöpfe, um ihn zurückzuholen." /></li>}
          {!ab && !frei && <li className="sp-breit"><RichText text={draussen ? "Der Messpunkt liegt außerhalb des gezeigten Ausschnitts. Ziehe ihn oder nutze die Knöpfe, um ihn zurückzuholen." : inMitte && !A.weiss ? (einzel ? "Der Messpunkt steht auf dem Hauptmaximum in der Mitte, $k = 0$." : "Der Messpunkt steht auf dem Maximum der Ordnung $k = 0$ (Mitte).") : mit > 0 ? `Der Messpunkt steht auf dem ${einzel ? "Minimum" : "Maximum"} der Ordnung $k = ${mit}$.` : (A.weiss ? "Weißlicht: kein einzelnes Maximum, die Farben liegen nebeneinander." : !einzel && intensitaetAm(z) < 0.01 ? "Der Messpunkt steht auf einem Minimum (dunkle Stelle)." : `Der Messpunkt steht auf keinem ${einzel ? "Minimum" : "Maximum"}.`)} /></li>}
          {weiterAussen && <li className="sp-breit">Die nächsten {einzel ? "Minima" : "Maxima"} liegen außerhalb des gezeigten Ausschnitts.</li>}
          <li className={ab ? "sp-nebenwert" : undefined}><span className="sp-bez">Intensität:</span><RichText text={`$\\frac{I}{I_{0}} = ${de(intensitaetAm(z), 3).replace(",", "{,}")}$`} /></li>
        </ul>
        <p className="sp-hinweis">Tippe oder ziehe im Schirmbild, um den Messpunkt zu setzen.{z.halb > 0 && z.scheibe !== 1 ? " Der Ausschnitt bleibt beim Verstellen gleich" : " Der Ausschnitt ist auf das Muster zugeschnitten"}, die Skala zeigt Millimeter.{ab ? " Zähle die Ordnung vom Maximum in der Mitte aus und lies den Abstand an der Lupe ab." : ""}{z.kurve && !A.weiss && A.blende.art !== "einzel" ? " Die gestrichelte Kurve ist die Hülle des Einzelspalts." : ""}</p>
      </section>

      <div className="sp-spalte">
        <section className="sp-karte" aria-labelledby="sp-zeiger">
          <h3 id="sp-zeiger" data-kurz="Zeigerkette">Zeigerkette am Messpunkt</h3>
          <ZeigerBild N={A.struktur.N} kette={kette} einzel={einzel} />
          <p className="sp-zusatz"><RichText text={`Jeder Pfeil ist die Teilwelle ${einzel ? "eines schmalen Streifens im Spalt" : "eines Spalts"}. Die Summe ist rot und darunter gezeichnet. Das Quadrat ihrer Länge ist $\\frac{I}{I_{0}} = ${de(kette.betrag2, 3).replace(",", "{,}")}$.`} /></p>
          {einzel && <p className="sp-zusatz"><RichText text={intensitaetAm(z) < 0.003 ? "Hier ist die Kette zu einem geschlossenen Ring gebogen: Die Summe ist null, es ist dunkel." : "Je weiter du dich von der Mitte entfernst, desto stärker biegt sich die Kette zu einem Kreisbogen. Im Minimum schließt sie sich zu einem Ring."} /></p>}
          {lamBekannt && !ab && A.struktur.N > 1 && <p className="sp-zusatz"><RichText text={`Zwei benachbarte Pfeile sind um $\\Delta\\varphi = \\frac{2\\pi \\cdot g \\cdot \\sin(\\alpha)}{\\lambda} = ${de(deltaGrad, 1).replace(",", "{,}")}\\,^{\\circ}$ gegeneinander gedreht${A.weiss ? " (gerechnet für $\\lambda = 550\\,\\mathsf{nm}$)" : ""}.`} /></p>}
        </section>

        {z.scheibe !== 1 && <section className="sp-karte" aria-labelledby="sp-drauf">
          <h3 id="sp-drauf" data-kurz="Draufsicht">Draufsicht: Gangunterschied</h3>
          <DraufsichtBild alphaGrad={alphaGrad} einzel={einzel} />
          {!einzel && (
            <p className="sp-zusatz"><RichText text={lamBekannt && !A.weiss && !ab
              ? `Der Gangunterschied benachbarter Spalte ist $\\Delta s = g \\cdot \\sin(\\alpha) = ${zahl(deltaS * 1e6)}\\,\\mathsf{\\mu m}$. Im Maximum ist er ein ganzes Vielfaches von $\\lambda$.`
              : "Der Gangunterschied benachbarter Spalte ist $\\Delta s = g \\cdot \\sin(\\alpha)$. Im Maximum ist er ein ganzes Vielfaches der Wellenlänge."} /></p>
          )}
          {!ab && <ul className="sp-werte">
            <li><RichText text={`$\\sin(\\alpha) = ${zahl(Math.abs(sinA), 4).replace(".", "{,}")}$`} /></li>
            <li><RichText text={`$\\tan(\\alpha) = \\frac{s}{a} = ${zahl(Math.abs(tanA), 4).replace(".", "{,}")}$`} /></li>
            <li><RichText text={`$\\alpha = ${zahl(Math.abs(alphaRad), 4).replace(".", "{,}")}$ (Bogenmaß)`} /></li>
            <li><RichText text={`Abweichung $\\sin(\\alpha)$ zu $\\tan(\\alpha)$: $${zahl(Math.abs(sinA) > 0 ? (Math.abs(tanA / sinA - 1)) * 100 : 0, 2).replace(".", "{,}")}\\,\\%$`} /></li>
          </ul>}
          <p className="sp-hinweis"><RichText text={"Bei kleinen Winkeln sind $\\sin(\\alpha)$, $\\tan(\\alpha)$ und $\\alpha$ im Bogenmaß (Winkel als Länge auf dem Einheitskreis) fast gleich: die Kleinwinkelnäherung. Bei Gittern mit großen Winkeln musst du genau mit $\\sin(\\alpha)$ rechnen."} /></p>
        </section>}
      </div>
    </div>
  );
}

/**
 * Zeigerkette des Einzelspalts: Der Spalt besteht aus vielen schmalen Streifen, jeder Teilzeiger ist gegen den Nachbarn ein kleines Stück gedreht.
 * Die Kette ist ein Kreisbogen der Länge 1 mit dem Gesamtwinkel 2β (β = π·b·sin(α)/λ). Die Summe ist die Sehne sin(β)/β; bei β = k·π schließt sich der Bogen zum Ring.
 */
function einzelspaltKette(b: number, lam: number, sinA: number): ReturnType<typeof zeigerKette> {
  const beta = (Math.PI * b * sinA) / lam;
  const M = 40;
  const punkte: [number, number][] = [];
  if (Math.abs(beta) < 1e-6) { for (let i = 0; i <= M; i++) punkte.push([i / M, 0]); }
  else {
    // Tangentenwinkel θ läuft von −β bis +β; Ort = Integral über (cos θ, sin θ) bei Bogenlänge 1
    for (let i = 0; i <= M; i++) {
      const th = -beta + (2 * beta * i) / M;
      punkte.push([(Math.sin(th) + Math.sin(beta)) / (2 * beta), (Math.cos(beta) - Math.cos(th)) / (2 * beta)]);
    }
  }
  const p0 = punkte[0]!, p1 = punkte[M]!;
  const ende: [number, number] = [p1[0] - p0[0], p1[1] - p0[1]];
  return { punkte: punkte.map((q) => [q[0] - p0[0], q[1] - p0[1]] as [number, number]), ende, betrag2: ende[0] ** 2 + ende[1] ** 2, delta: 0, laenge: 1 / M };
}

function ZeigerBild({ N, kette, einzel = false }: { N: number; kette: ReturnType<typeof zeigerKette>; einzel?: boolean }) {
  const W = 300, Hh = 200, rand = 18;
  // Die Kette wird in das Bild eingepasst: Ihre Ausdehnung bestimmt Maßstab und Lage, egal in welche Richtung die Pfeile zeigen
  const xs = kette.punkte.map((q) => q[0]), ys = kette.punkte.map((q) => q[1]);
  const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const skala = Math.min(250, (W - 2 * rand) / Math.max(x2 - x1, 1e-9), (Hh - 2 * rand) / Math.max(y2 - y1, 1e-9));
  const x0 = (W - (x2 - x1) * skala) / 2 - x1 * skala;
  const y0 = (Hh + (y2 - y1) * skala) / 2 + y1 * skala;
  const p = kette.punkte.map(([x, y]) => [x0 + x * skala, y0 - y * skala] as const);
  const einzeln = !einzel && N <= 10;
  const ende = p[p.length - 1]!;
  const start = p[0]!;
  // Die Summe steht versetzt neben der Kette (nach unten, bei senkrechter Lage nach rechts), sonst verdeckt sie im Maximum die Zeiger
  const sx = ende[0] - start[0], sy = ende[1] - start[1];
  const laenge = Math.hypot(sx, sy);
  const dunkel = kette.betrag2 < 0.03;
  let nx = laenge > 0 ? -sy / laenge : 0, ny = laenge > 0 ? sx / laenge : 1;
  if (ny < -1e-6 || (Math.abs(ny) <= 1e-6 && nx < 0)) { nx = -nx; ny = -ny; }
  const v = 26;
  const zwei = einzeln && N === 2;
  /** liegen die beiden Zeiger fast aufeinander (Minimum), rückt der zweite ein Stück zur Seite */
  const gegen = zwei && kette.betrag2 < 0.12;
  return (
    <svg className="sp-svg" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={`Zeigerkette aus ${einzel ? "vielen Teilzeigern" : `${N} Zeigern`}, Intensität im Verhältnis zur Mitte ${kette.betrag2.toFixed(2).replace(".", ",")}`}>
      <defs>
        <marker id="zp-pfeil" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#2563eb" /></marker>
        <marker id="zp-pfeil2" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#138a5c" /></marker>
        <marker id="zp-summe" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#b3372c" /></marker>
      </defs>
      {einzeln
        ? p.slice(1).map((q, i) => {
          const zweiter = zwei && i === 1;
          const dy = gegen && zweiter ? -10 : 0;
          return <line key={i} x1={p[i]![0]} y1={p[i]![1] + dy} x2={q[0]} y2={q[1] + dy} stroke={zweiter ? "#138a5c" : "#2563eb"} strokeWidth={3} markerEnd={zweiter ? "url(#zp-pfeil2)" : "url(#zp-pfeil)"} />;
        })
        : <polyline points={p.map((q) => q.join(",")).join(" ")} fill="none" stroke="#2563eb" strokeWidth={2} />}
      {!dunkel && laenge > 2 && <line x1={start[0] + nx * v} y1={start[1] + ny * v} x2={ende[0] + nx * v} y2={ende[1] + ny * v} stroke="#b3372c" strokeWidth={5} markerEnd="url(#zp-summe)" />}
      {zwei && [0, 1].map((i) => {
        const a = p[i]!, b = p[i + 1]!;
        // Beschriftung an der Mitte des Zeigers; im Maximum und dazwischen oben, im Minimum der zweite über, der erste unter dem Paar
        const y = (a[1] + b[1]) / 2 + (gegen ? (i ? -20 : 24) : -12);
        return <text key={i} x={(a[0] + b[0]) / 2} y={y} textAnchor="middle" fontSize={17} fontWeight={600} fill={i ? "#138a5c" : "#2563eb"}>Zeiger {i + 1}</text>;
      })}
      {!dunkel && laenge > 2 && <text x={(start[0] + ende[0]) / 2 + nx * (v + 18)} y={(start[1] + ende[1]) / 2 + ny * (v + 18) + 5} textAnchor="middle" fontSize={17} fontWeight={600} fill="#b3372c">Summe</text>}
      {dunkel && <text x={W / 2} y={Hh - 10} textAnchor="middle" fill="#b3372c" fontSize={18}>Summe fast null: dunkel</text>}
      <circle cx={start[0]} cy={start[1]} r={4} fill="#2563eb" />
    </svg>
  );
}

function DraufsichtBild({ alphaGrad, einzel }: { alphaGrad: number; einzel: boolean }) {
  const a = Math.abs(alphaGrad);
  const zeichnen = a < 0.5 ? 0 : Math.max(a, 20);
  const phi = (zeichnen * Math.PI) / 180;
  const sign = alphaGrad < 0 ? -1 : 1;
  // Spalte S1 (oben) und S2 (unten), Strahlrichtung u
  const g = 64, xS = 40, yM = 130;
  const S1 = [xS, yM - g / 2], S2 = [xS, yM + g / 2];
  const u = [Math.cos(phi), -sign * Math.sin(phi)];
  const L = 330;
  const ds = g * Math.sin(phi);
  // Fußpunkt: von S1 aus senkrecht auf den Strahl von S2
  const Q = [S2[0]! + ds * u[0]!, S2[1]! + ds * u[1]!];
  return (
    <svg className="sp-svg" viewBox="0 0 440 250" role="img" aria-label={einzel ? "Draufsicht: Randstrahlen des Spalts" : "Draufsicht: zwei Strahlen mit Gangunterschied"}>
      <line x1={xS} y1={yM} x2={xS + L} y2={yM} stroke="#8a97a8" strokeDasharray="5 5" />
      <rect x={xS - 6} y={yM - g / 2 - 24} width={12} height={24} fill="#3b4656" />
      <rect x={xS - 6} y={yM - g / 2 + 4} width={12} height={g - 8} fill="#3b4656" />
      <rect x={xS - 6} y={yM + g / 2 + 0} width={12} height={24} fill="#3b4656" />
      {[S1, S2].map((q, i) => <line key={i} x1={q[0]} y1={q[1]} x2={q[0]! + L * u[0]!} y2={q[1]! + L * u[1]!} stroke={i === 0 ? "#2563eb" : "#138a5c"} strokeWidth={3} />)}
      {zeichnen > 0 && <>
        <line x1={S1[0]} y1={S1[1]} x2={Q[0]} y2={Q[1]} stroke="#6b5a00" strokeWidth={2} strokeDasharray="4 4" />
        <line x1={S2[0]} y1={S2[1]} x2={Q[0]} y2={Q[1]} stroke="#d23b2f" strokeWidth={6} />
        <text x={(S2[0]! + Q[0]!) / 2 + 6} y={(S2[1]! + Q[1]!) / 2 + 24} fill="#d23b2f"><tspan fontStyle="italic">Δs</tspan></text>
        <path d={`M ${xS + 54} ${yM} A 54 54 0 0 ${sign > 0 ? 0 : 1} ${xS + 54 * Math.cos(phi)} ${yM - sign * 54 * Math.sin(phi)}`} fill="none" stroke="#1c2733" strokeWidth={2} />
        <text x={xS + 62} y={yM - sign * 14}><tspan fontStyle="italic">α</tspan></text>
      </>}
      <text x={xS - 30} y={yM + 4}><tspan fontStyle="italic">{einzel ? "b" : "g"}</tspan></text>
      <line x1={xS - 14} y1={S1[1]} x2={xS - 14} y2={S2[1]} stroke="#1c2733" strokeWidth={1.5} />
      <text x={xS + L - 90} y={36}>zum Schirm</text>
      <text x={8} y={242} className="sp-klein">{zeichnen !== a && a >= 0.5 ? "Winkel zur Deutlichkeit vergrößert gezeichnet" : zeichnen !== a ? "" : ""}</text>
    </svg>
  );
}
