// Zvuky vyrobene ve WebAudio (zadne soubory). Kontext vznika az po kliknuti na "Zvuk".
export function zvuky(D) {
  let ctx = null, mokre = null, hala = null, zap = false;
  function sum(delka, utlum) {
    const b = ctx.createBuffer(1, ctx.sampleRate * delka, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, utlum);
    return b;
  }
  function zahraj(buf, frekvence, hlasitost) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = "lowpass"; f.frequency.value = frekvence; g.gain.value = hlasitost;
    s.connect(f).connect(g); g.connect(ctx.destination); g.connect(hala); s.start();
  }
  const male = D.mistnosti.filter((m) => /atna|WC|prch/i.test(m.nazev));
  return {
    prepni() {
      if (!ctx) {
        ctx = new AudioContext();
        hala = ctx.createConvolver(); hala.buffer = sum(1.8, 3);
        mokre = ctx.createGain(); mokre.gain.value = 0.25; hala.connect(mokre).connect(ctx.destination);
      }
      ctx.resume(); zap = !zap; return zap;
    },
    krok(x, y) {
      if (!zap) return;
      const uvnitr = male.some((m) => x > m.r[0] && x < m.r[2] && y > m.r[1] && y < m.r[3]);
      mokre.gain.value = uvnitr ? 0.12 : 0.25;
      zahraj(sum(0.09, 4), 500 + Math.random() * 200, 0.35);
    },
    dvere(dovreni) {
      if (!zap) return;
      zahraj(sum(0.05, 8), 2500, 0.5);
      if (dovreni) zahraj(sum(0.25, 5), 200, 0.8);
    },
  };
}
