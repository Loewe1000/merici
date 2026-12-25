// Klänge der Murmelbahn, alle im Browser erzeugt. Der AudioContext entsteht erst beim ersten Ton, also nach einem Tipp.
export function baueKlang() {
  let ac, rauschen, laut;
  const klang = {
    stumm: false,
    pling(f, dauer = 0.35, staerke = 0.16, art = "sine") {
      const c = an();
      if (!c) return;
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = art;
      o.frequency.value = f;
      g.gain.setValueAtTime(staerke, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dauer);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dauer);
    },
    /** Rollgeräusch zum Tempo, 0 = still */
    rollen(tempo) {
      const c = an();
      if (!c) return klang.ruhe();
      if (!rauschen) {
        const b = c.createBuffer(1, c.sampleRate, c.sampleRate),
          d = b.getChannelData(0);
        for (let i = 0, l = 0; i < d.length; i++) d[i] = 3 * (l = 0.94 * l + 0.06 * (Math.random() * 2 - 1));
        rauschen = c.createBufferSource();
        rauschen.buffer = b;
        rauschen.loop = true;
        laut = c.createGain();
        laut.gain.value = 0;
        rauschen.connect(laut).connect(c.destination);
        rauschen.start();
      }
      laut.gain.setTargetAtTime(Math.min(0.3, tempo * 0.03), c.currentTime, 0.04);
      rauschen.playbackRate.value = 0.5 + tempo * 0.1;
    },
    ruhe() {
      if (laut) laut.gain.value = 0;
    },
    beende() {
      void ac?.close();
    },
  };
  function an() {
    if (klang.stumm) return null;
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
    return ac;
  }
  return klang;
}
