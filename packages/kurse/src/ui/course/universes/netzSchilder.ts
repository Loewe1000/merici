/**
 * Netzwerkzentrale: Schilder und Zettel über dem Diorama als HTML. So bleiben Adressen in jeder Größe scharf und lesbar. Jedes Schild hängt an
 * einem Punkt der Welt und wird bei jedem gezeichneten Bild nachgeführt.
 */
import * as THREE from "three";
import type { Schild } from "./netzOrte";

type Art = "schild" | "nummer" | "zettel" | "paketnr";
interface Eintrag { el: HTMLElement; ort: THREE.Vector3; inhalt: string; b: number; h: number; art: Art; sichtbar: boolean; daneben?: boolean; ab?: [number, number] }
interface Platz { x: number; y: number; e: Eintrag }

/** Freier Platz für einen fahrenden Zettel: so nah wie möglich an (x, y), ohne ein Schild zu berühren */
function freierPlatz({ x, y, e }: Platz, feste: Platz[], breite: number, oben: number, hoehe: number): [number, number] {
  const [xs, ys] = [[x], [y]];
  for (const f of feste) {
    const b = (f.e.b + e.b) / 2 + 5;
    xs.push(f.x - b, f.x + b);
    ys.push(f.y - f.e.h - 13, f.y + e.h + 5);
  }
  // Der bisherige Platz zählt mit, damit der Zettel unterwegs nicht hin und her springt.
  const [ax, ay] = e.ab ? [x + e.ab[0], y + e.ab[1]] : [x, y];
  let [beste, weit]: [[number, number], number] = [[x, y], Infinity];
  for (const px of xs) {
    if (px < e.b / 2 + 5 || px > breite - e.b / 2 - 5) continue;
    for (const py of ys) {
      const d = Math.hypot(px - x, py - y) + 0.6 * Math.hypot(px - ax, py - ay);
      if (d >= weit || py < oben + e.h || py > hoehe - 6) continue;
      if (feste.some((f) => Math.abs(px - f.x) < (f.e.b + e.b) / 2 + 4 && py > f.y - f.e.h - 12 && py - e.h < f.y + 4)) continue;
      [beste, weit] = [[px, py], d];
    }
  }
  return beste;
}

const teil = (tag: string, klasse: string, text = ""): HTMLElement => {
  const e = document.createElement(tag);
  e.className = klasse;
  e.textContent = text;
  return e;
};

/** Schlosszeichen als SVG-Knoten, ohne HTML-Text */
function schloss(): SVGSVGElement {
  const form = (name: string, werte: Record<string, string>): SVGElement => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [k, v] of Object.entries(werte)) e.setAttribute(k, v);
    return e;
  };
  const svg = form("svg", { viewBox: "0 0 16 18", width: "14", height: "16", "aria-hidden": "true" }) as SVGSVGElement;
  svg.append(
    form("rect", { x: "2", y: "8", width: "12", height: "9", rx: "2", fill: "currentColor" }),
    form("path", { d: "M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8", fill: "none", stroke: "currentColor", "stroke-width": "1.8" }),
  );
  return svg;
}

export class Schilder {
  private liste = new Map<string, Eintrag>();
  private p = new THREE.Vector3();
  constructor(private schicht: HTMLElement) {}

  private hole(id: string, art: Art): Eintrag {
    let e = this.liste.get(id);
    if (!e) {
      e = { el: teil("div", `netz-schild ist-${art}`), ort: new THREE.Vector3(), inhalt: "", b: 0, h: 0, art, sichtbar: true };
      e.el.dataset.id = id;
      this.schicht.appendChild(e.el);
      this.liste.set(id, e);
    }
    return e;
  }
  /** Schild eines Ortes; wechselt der Inhalt, wird neu gemessen. */
  schild(s: Schild): void {
    const e = this.hole(s.id, "schild");
    const inhalt = JSON.stringify(s);
    if (e.inhalt === inhalt) return;
    const war = e.el.dataset.marke;
    e.inhalt = inhalt;
    e.el.dataset.marke = s.marke ?? "";
    e.el.dataset.brief = s.brief ?? "";
    if (war !== undefined && s.marke && war !== s.marke) {
      // Neustart der kurzen Bewegung
      e.el.classList.remove("ist-neu");
      void e.el.offsetWidth;
      e.el.classList.add("ist-neu");
    }
    const kinder: HTMLElement[] = [];
    if (s.titel) {
      const kopf = teil("strong", "netz-schild__titel", s.titel);
      if (s.nr) {
        const nr = teil("span", "netz-nr", String(s.nr));
        nr.dataset.nr = String(((s.nr - 1) % 5) + 1);
        kopf.prepend(nr);
      }
      if (s.punkt) {
        const punkt = teil("span", "netz-punkt");
        punkt.dataset.nr = String(s.punkt);
        kopf.prepend(punkt);
      }
      kinder.push(kopf);
    }
    if (s.ip) {
      const ip = teil("span", "netz-ip");
      ip.setAttribute("aria-label", s.ip);
      const teile = s.ip.split(".");
      const netz = teil("span", "is-net", teile.slice(0, 3).join("."));
      ip.append(netz, ".", teil("span", "is-host", teile[3]));
      kinder.push(ip);
    }
    if (s.brief === "zu") {
      const siegel = teil("span", "netz-siegel");
      siegel.setAttribute("role", "img");
      siegel.setAttribute("aria-label", "verschlüsselt");
      siegel.append(schloss());
      kinder.push(siegel);
    }
    for (const z of s.zeilen ?? []) kinder.push(teil("span", s.fest ? "netz-schild__zeile ist-fest" : "netz-schild__zeile", z));
    e.el.replaceChildren(...kinder);
    this.miss(e);
  }
  /** Nummer an der Leitung */
  nummer(nr: number, ort: THREE.Vector3): void {
    const e = this.hole(`nr${nr}`, "nummer");
    e.el.className = "netz-schild ist-nummer netz-nr";
    e.el.dataset.nr = String(((nr - 1) % 5) + 1);
    e.el.textContent = String(nr);
    e.ort.copy(ort);
    this.miss(e);
  }
  /** Zettel, der mit einem Päckchen mitfährt; leerer Text blendet ihn aus. */
  zettel(id: string, text: string, ort?: THREE.Vector3, schlecht = false, art: Art = "zettel"): void {
    const e = this.hole(id, art);
    if (ort) e.ort.copy(ort);
    if (!e.sichtbar) e.ab = undefined;
    e.sichtbar = !!text;
    e.el.hidden = !text;
    e.el.dataset.marke = schlecht ? "schlecht" : "";
    if (text && e.inhalt !== text) {
      e.inhalt = text;
      e.el.textContent = text;
      this.miss(e);
    }
  }
  /** Das Schild am Band verschwindet, solange sein Päckchen mit eigenem Zettel fährt. */
  unterwegs(an: boolean): void {
    this.liste.get("eingang")?.el.classList.toggle("ist-unterwegs", an);
  }
  /** Anschlussnummern kurz aufleuchten lassen */
  blinke(nummern: number[]): void {
    for (const nr of nummern) {
      const e = this.liste.get(`nr${nr}`);
      if (!e) continue;
      e.el.classList.remove("ist-blink");
      void e.el.offsetWidth;
      e.el.classList.add("ist-blink");
    }
  }
  /** Punkt, an dem das Schild hängt; `daneben`: der Punkt liegt links vom Schild statt darunter. */
  ort(id: string, x: number, y: number, z: number, daneben = false): void {
    const e = this.liste.get(id);
    if (!e) return;
    e.ort.set(x, y, z);
    e.daneben = daneben;
  }
  private miss(e: Eintrag): void {
    e.b = e.el.offsetWidth;
    e.h = e.el.offsetHeight;
  }
  /** Nach dem Laden der Schrift oder einer neuen Größe */
  neuMessen(): void {
    for (const e of this.liste.values()) this.miss(e);
  }
  /** Alle Schilder an ihre Punkte im Bild setzen; am Rand bleiben sie ganz im Bild. */
  folge(kamera: THREE.Camera, breite: number, hoehe: number, oben: number, bild = breite): void {
    const feste: Platz[] = [];
    const fahrende: Platz[] = [];
    const nummern: Platz[] = [];
    for (const e of this.liste.values()) {
      if (!e.sichtbar) continue;
      this.p.copy(e.ort).project(kamera);
      let x = ((this.p.x + 1) / 2) * bild;
      let y = ((1 - this.p.y) / 2) * hoehe;
      if (e.daneben) { x += e.b / 2; y += e.h / 2; }
      if (e.art === "schild" || e.art === "zettel") {
        x = Math.min(breite - e.b / 2 - 5, Math.max(e.b / 2 + 5, x));
        y = Math.max(oben + e.h, y);
      }
      if (e.art === "schild") feste.push({ x, y, e });
      else if (e.art === "zettel") fahrende.push({ x, y, e });
      else {
        if (e.art === "nummer") nummern.push({ x, y, e });
        this.stelle(e, x, y);
      }
    }
    // Das Schild am Band gibt die Anschlussnummern frei: Es rückt nach links, solange es dabei bei seinem Band bleibt.
    const eingang = feste.find((f) => f.e.el.dataset.id === "eingang");
    for (const n of eingang ? nummern : []) {
      const f = eingang!;
      if (n.y + n.e.h / 2 < f.y - f.e.h || n.y - n.e.h / 2 > f.y || Math.abs(n.x - f.x) >= (n.e.b + f.e.b) / 2 + 3) continue;
      const x = Math.max(f.e.b / 2 + 5, n.x - (n.e.b + f.e.b) / 2 - 3);
      if (x < f.x && f.x - x < 48) f.x = x;
    }
    // Schilder, die sich überdecken würden, weichen nach oben aus (die vorderen zuerst). Ist dort kein Platz, rückt bei
    // kleiner Überdeckung das untere ein Stück tiefer.
    feste.sort((a, b) => b.y - a.y);
    for (let runde = 0; runde < 8; runde++) {
      for (let i = 1; i < feste.length; i++) {
        for (let k = 0; k < i; k++) {
          const [f, g] = [feste[i], feste[k]];
          const breit = (f.e.b + g.e.b) / 2 + 4;
          const [fo, go] = [f.y - f.e.h, g.y - g.e.h];
          if (Math.abs(f.x - g.x) >= breit || fo >= g.y + 3 || f.y <= go - 3) continue;
          // Nur am Rand überdeckt: zur Seite rücken, das ist der kürzere Weg.
          const knapp = breit - Math.abs(f.x - g.x) < 30;
          if (!knapp && go - 4 - f.e.h >= oben) f.y = go - 4;
          else if (!knapp && oben + f.e.h + 4 - go < 26) { f.y = oben + f.e.h; g.y = f.y + g.e.h + 4; }
          else {
            // Seitlich auseinander, jedes um die Hälfte
            const schub = (breit - Math.abs(f.x - g.x)) / 2;
            const s = f.x < g.x ? -1 : 1;
            // Das Schild am Band bleibt bei seinem Päckchen, nur das andere rückt.
            const fest = f.e.el.dataset.id === "eingang" ? f : g.e.el.dataset.id === "eingang" ? g : undefined;
            for (const [q, r] of [[f, s], [g, -s]] as const) if (q !== fest) q.x = Math.min(breite - q.e.b / 2 - 5, Math.max(q.e.b / 2 + 5, q.x + r * schub * (fest ? 2 : 1)));
          }
        }
      }
    }
    for (const f of feste) this.stelle(f.e, f.x, f.y);
    // Fahrende Zettel weichen den Schildern weich aus, beide bleiben lesbar.
    const imWeg = feste.filter((f) => f.e.b && !f.e.el.classList.contains("ist-unterwegs"));
    for (const z of fahrende) {
      const [px, py] = freierPlatz(z, imWeg, breite, oben, hoehe);
      const ziel: [number, number] = [px - z.x, py - z.y];
      const ab = z.e.ab ?? ziel;
      z.e.ab = [ab[0] + (ziel[0] - ab[0]) * 0.4, ab[1] + (ziel[1] - ab[1]) * 0.4];
      z.e.el.classList.toggle("ist-abseits", Math.hypot(...z.e.ab) > 8);
      this.stelle(z.e, z.x + z.e.ab[0], z.y + z.e.ab[1]);
    }
  }
  private stelle(e: Eintrag, x: number, y: number): void {
    e.el.style.transform = e.art === "nummer" || e.art === "paketnr" ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)` : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }
  dispose(): void {
    this.schicht.replaceChildren();
    this.liste.clear();
  }
}
