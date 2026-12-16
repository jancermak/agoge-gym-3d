// Zvuky vyrobene ve WebAudio (zadne soubory). Kontext vznika az po kliknuti na "Zvuk".
export function zvuky(D) {
  let ctx = null, mokre = null, hala = null, zap = false, casovac = null, beat = 0, dalsi = 0, bus = null;
  function start() {
    if (ctx) return;
    ctx = new AudioContext();
    hala = ctx.createConvolver(); hala.buffer = sum(1.8, 3);
    mokre = ctx.createGain(); mokre.gain.value = 0.25; hala.connect(mokre).connect(ctx.destination);
  }
  // jednoducha posilovaci smycka: kopak, virbl, hi-hat a basa (130 BPM), vsechno vyrobene v prohlizeci
  function tik(t, typ, f, delka, hlasitost) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = typ; o.frequency.setValueAtTime(f, t);
    if (typ === "sine") o.frequency.exponentialRampToValueAtTime(f / 3, t + delka);
    g.gain.setValueAtTime(hlasitost, t); g.gain.exponentialRampToValueAtTime(0.001, t + delka);
    o.connect(g).connect(bus); o.start(t); o.stop(t + delka);
  }
  function sumik(t, frekvence, delka, hlasitost) {
    const z = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    z.buffer = sum(delka, 4); f.type = "highpass"; f.frequency.value = frekvence; g.gain.value = hlasitost;
    z.connect(f).connect(g).connect(bus); z.start(t);
  }
  function smycka() {
    const krok = 60 / 130 / 2;
    while (dalsi < ctx.currentTime + 0.25) {
      const i = beat % 16;
      if (i % 2 === 0) tik(dalsi, "sine", 130, 0.22, 0.9);
      if (i % 4 === 2) sumik(dalsi, 1500, 0.14, 0.35);
      sumik(dalsi, 7000, 0.04, i % 2 ? 0.18 : 0.09);
      if (![0, 8].includes(i)) tik(dalsi, "sawtooth", [55, 55, 65.4, 49][Math.floor(beat / 16) % 4], 0.18, i % 2 ? 0.16 : 0.08);
      beat++; dalsi += krok;
    }
  }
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
    prepni() { start(); ctx.resume(); zap = !zap; return zap; },
    hudba() {
      start(); ctx.resume();
      if (casovac) { clearInterval(casovac); casovac = null; bus.disconnect(); return false; }
      bus = ctx.createBiquadFilter(); bus.type = "lowpass"; bus.frequency.value = 9000;
      const g = ctx.createGain(); g.gain.value = 0.22; bus.connect(g).connect(ctx.destination);
      dalsi = ctx.currentTime + 0.05; beat = 0; casovac = setInterval(smycka, 60); return true;
    },
    // v satnach a sprchach je hudba tlumena pres zed
    misto(x, y) { if (casovac) bus.frequency.value = male.some((m) => x > m.r[0] && x < m.r[2] && y > m.r[1] && y < m.r[3]) ? 500 : 9000; },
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
