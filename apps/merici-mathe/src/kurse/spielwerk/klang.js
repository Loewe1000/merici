// Klänge, alle im Browser erzeugt. Der AudioContext entsteht erst beim ersten Ton, also nach einem Tipp.
export function baueKlang(stumm = false) {
  let ac, gesamt, rausch;
  function an() {
    if (klang.stumm) return null;
    if (!ac) {
      ac = new AudioContext();
      gesamt = ac.createDynamicsCompressor();
      gesamt.connect(ac.destination);
    }
    if (ac.state === "suspended") void ac.resume();
    return ac;
  }
  const klang = {
    stumm,
    /** Ton: Höhe in Hz, bis = Höhe am Ende (gleitet), nach = Sekunden bis zum Einsatz */
    ton(hz, { dauer = 0.3, staerke = 0.14, art = "sine", bis = hz, nach = 0 } = {}) {
      const c = an();
      if (!c) return;
      const t = c.currentTime + nach,
        o = c.createOscillator(),
        g = c.createGain();
      o.type = art;
      o.frequency.setValueAtTime(hz, t);
      if (bis !== hz) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(staerke, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(g).connect(gesamt);
      o.start(t);
      o.stop(t + dauer + 0.02);
    },
    /** Rauschen durch einen Filter: Wind, Wasser, Schere, Motor. von/bis = Filterfrequenz */
    rausch({ dauer = 0.4, staerke = 0.2, von = 900, bis = von, art = "bandpass", guete = 1, nach = 0 } = {}) {
      const c = an();
      if (!c) return;
      if (!rausch) {
        rausch = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = rausch.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = c.currentTime + nach,
        q = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain();
      q.buffer = rausch;
      q.loop = true;
      f.type = art;
      f.Q.value = guete;
      f.frequency.setValueAtTime(von, t);
      f.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      g.gain.setValueAtTime(staerke, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      q.connect(f).connect(g).connect(gesamt);
      q.start(t, Math.random() * 0.5);
      q.stop(t + dauer + 0.02);
    },
    // Fertige Klänge
    tipp: () => klang.ton(520, { dauer: 0.07, staerke: 0.06, art: "triangle" }),
    klack: () => (klang.ton(190, { dauer: 0.09, staerke: 0.2, bis: 110, art: "triangle" }), klang.rausch({ dauer: 0.05, staerke: 0.12, von: 2200 })),
    wumms: () => (klang.ton(110, { dauer: 0.35, staerke: 0.4, bis: 40 }), klang.rausch({ dauer: 0.2, staerke: 0.25, von: 300, art: "lowpass" })),
    wusch: () => klang.rausch({ dauer: 0.4, staerke: 0.16, von: 500, bis: 2400 }),
    platsch: () => (klang.rausch({ dauer: 0.6, staerke: 0.3, von: 1800, bis: 350 }), klang.ton(240, { dauer: 0.25, staerke: 0.12, bis: 90 })),
    glocke: (hz = 880) => (klang.ton(hz, { dauer: 1.1 }), klang.ton(hz * 2.76, { dauer: 0.5, staerke: 0.05 })),
    schade: () => (klang.ton(311, { dauer: 0.22, art: "triangle" }), klang.ton(233, { dauer: 0.4, art: "triangle", nach: 0.18 })),
    /** aufsteigend, stufe 0, 1, 2 …: für Ketten und gesammelte Dinge */
    fang: (stufe = 0) => klang.ton(523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(stufe, 10)] / 12), { dauer: 0.35 }),
    jubel: () => [0, 4, 7, 12].forEach((h, i) => klang.ton(523 * 2 ** (h / 12), { dauer: 0.5, nach: i * 0.1 })),
    beende() {
      void ac?.close();
      ac = null;
      klang.stumm = true;
    },
  };
  return klang;
}
