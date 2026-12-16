// Realisticke materialy: PBR, textury kreslene na canvas (vcetne reliefu), odlesky z jednoducheho okoli
// a jemne stiny v koutech (misto draheho ambient occlusion).
import * as THREE from "three";
import { jeMobil } from "./mobil.js";

let zrno = 12345;
const nahoda = () => (zrno = (zrno * 16807) % 2147483647) / 2147483647;
const V = 512;
function platno(w = V, h = V) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function textura(c, barevna = true) {
  const t = new THREE.CanvasTexture(c);
  if (barevna) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const seda = (v) => `rgb(${v},${v},${v})`;
function zrnka(g, n, barvy, max) {
  for (let i = 0; i < n; i++) { g.fillStyle = barvy[i % barvy.length]; const r = 0.6 + nahoda() * max; g.fillRect(nahoda() * V, nahoda() * V, r, r); }
}
function skvrny(g, n, rgb, sila, rmax) {          // velke mekke mapy, at plocha neni jednolita
  for (let i = 0; i < n; i++) {
    const x = nahoda() * V, y = nahoda() * V, r = rmax * (0.3 + nahoda());
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${sila})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
// normalova mapa z vyskove (svetlejsi = vys)
function normaly(vyska, sila) {
  const w = vyska.width, h = vyska.height;
  const src = vyska.getContext("2d").getImageData(0, 0, w, h).data;
  const [c, g] = platno(w, h), cil = g.createImageData(w, h), p = cil.data;
  const z = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (z(x - 1, y) - z(x + 1, y)) * sila, dy = (z(x, y + 1) - z(x, y - 1)) * sila;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    p[i] = 128 + 127 * dx / l; p[i + 1] = 128 + 127 * dy / l; p[i + 2] = 128 + 127 / l; p[i + 3] = 255;
  }
  g.putImageData(cil, 0, 0);
  return textura(c, false);
}

// ---------- vzory: kazdy vrati [barevne platno, vyskove platno] ----------
const VZORY = {
  guma() {                                                   // cerna pryz s barevnym granulatem, desky 1 x 1 m
    const [c, g] = platno(), [v, h] = platno();
    g.fillStyle = seda(205); g.fillRect(0, 0, V, V);
    skvrny(g, 40, "0,0,0", 0.08, 120);
    zrnka(g, 9000, [seda(255), seda(150), seda(175), seda(235)], 2.2);
    zrnka(g, 420, ["#ff6a78", "#dfe6ee"], 2.4);
    h.fillStyle = seda(140); h.fillRect(0, 0, V, V); zrnka(h, 9000, [seda(200), seda(80), seda(120)], 2.5);
    for (const x of [g, h]) { x.strokeStyle = x === g ? "rgba(0,0,0,.45)" : seda(20); x.lineWidth = 3; x.strokeRect(0, 0, V, V); }
    return [c, v];
  },
  vinyl() {                                                  // velkoformatova dlazba se sparou
    const [c, g] = platno(), [v, h] = platno();
    h.fillStyle = seda(180); h.fillRect(0, 0, V, V);
    for (const x of [0, 1]) for (const y of [0, 1]) {
      g.fillStyle = seda(232 + Math.floor(nahoda() * 20)); g.fillRect(x * V / 2, y * V / 2, V / 2, V / 2);
    }
    skvrny(g, 90, "90,90,95", 0.07, 70); zrnka(g, 2500, [seda(215), seda(255)], 2);
    for (const [x, barva] of [[g, "rgba(70,70,75,.7)"], [h, seda(30)]]) {
      x.strokeStyle = barva; x.lineWidth = 4;
      for (const i of [0, 1, 2]) { x.beginPath(); x.moveTo(i * V / 2, 0); x.lineTo(i * V / 2, V); x.moveTo(0, i * V / 2); x.lineTo(V, i * V / 2); x.stroke(); }
    }
    return [c, v];
  },
  drevo() {                                                  // dubova prkna s leta a suky
    const [c, g] = platno(), [v, h] = platno(), n = 6, s = V / n;
    h.fillStyle = seda(180); h.fillRect(0, 0, V, V);
    for (let i = 0; i < n; i++) {
      const t = 0.82 + nahoda() * 0.18;
      g.fillStyle = `rgb(${250 * t},${238 * t},${224 * t})`; g.fillRect(0, i * s, V, s);
      for (let k = 0; k < 26; k++) {
        const y = i * s + 2 + nahoda() * (s - 4), a = 0.08 + nahoda() * 0.22, ohyb = (nahoda() - 0.5) * 14;
        g.strokeStyle = `rgba(110,68,32,${a})`; g.lineWidth = 0.6 + nahoda() * 1.8;
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(V * 0.3, y + ohyb, V * 0.7, y - ohyb, V, y); g.stroke();
        h.strokeStyle = `rgba(60,60,60,${a})`; h.lineWidth = g.lineWidth; h.beginPath(); h.moveTo(0, y); h.bezierCurveTo(V * 0.3, y + ohyb, V * 0.7, y - ohyb, V, y); h.stroke();
      }
      if (nahoda() < 0.6) {
        const x = nahoda() * V, y = i * s + s * (0.3 + nahoda() * 0.4);
        for (let r = 9; r > 1; r -= 2) { g.strokeStyle = "rgba(90,52,24,.35)"; g.beginPath(); g.ellipse(x, y, r * 2, r * 0.7, 0, 0, 7); g.stroke(); }
      }
      const spoj = nahoda() * V;
      for (const [x, barva] of [[g, "rgba(60,36,18,.6)"], [h, seda(40)]]) { x.fillStyle = barva; x.fillRect(0, i * s, V, 2); x.fillRect(spoj, i * s, 2.5, s); }
    }
    return [c, v];
  },
  omitka() {
    const [c, g] = platno(), [v, h] = platno();
    g.fillStyle = seda(246); g.fillRect(0, 0, V, V); skvrny(g, 50, "150,140,120", 0.035, 150); zrnka(g, 5000, [seda(238), seda(253)], 2.5);
    h.fillStyle = seda(128); h.fillRect(0, 0, V, V); skvrny(h, 700, "255,255,255", 0.14, 9); skvrny(h, 700, "0,0,0", 0.14, 9);
    return [c, v];
  },
  beton() {                                                  // pohledovy beton: mraky, pory, otisky bedneni
    const [c, g] = platno(), [v, h] = platno();
    g.fillStyle = seda(232); g.fillRect(0, 0, V, V);
    skvrny(g, 130, "95,90,80", 0.09, 90); skvrny(g, 80, "255,255,255", 0.12, 70); zrnka(g, 5000, [seda(228), seda(236), seda(222)], 1.4);
    h.fillStyle = seda(150); h.fillRect(0, 0, V, V); skvrny(h, 120, "0,0,0", 0.08, 40);
    for (let i = 0; i < 35; i++) {
      const x = nahoda() * V, y = nahoda() * V, r = 0.4 + nahoda() * 0.9;
      for (const [k, b] of [[g, "rgba(70,65,55,.3)"], [h, seda(80)]]) { k.fillStyle = b; k.beginPath(); k.arc(x, y, r, 0, 7); k.fill(); }
    }
    for (const [x, barva] of [[g, "rgba(90,85,75,.22)"], [h, seda(70)]]) { x.fillStyle = barva; x.fillRect(0, 0, V, 3); }
    return [c, v];
  },
  latka() {
    const [c, g] = platno(), [v, h] = platno();
    g.fillStyle = seda(225); g.fillRect(0, 0, V, V); h.fillStyle = seda(128); h.fillRect(0, 0, V, V);
    for (let i = 0; i < V; i += 4) for (let j = 0; j < V; j += 4) {
      const t = nahoda(), sud = ((i + j) / 4) % 2;
      g.fillStyle = seda(190 + Math.floor(t * 65)); g.fillRect(i, j, sud ? 4 : 2, sud ? 2 : 4);
      h.fillStyle = seda(sud ? 210 : 60); h.fillRect(i, j, 3, 3);
    }
    return [c, v];
  },
  kuze() {                                                   // jemne zrno polstrovani a lakovane oceli
    const [v, h] = platno();
    h.fillStyle = seda(128); h.fillRect(0, 0, V, V); skvrny(h, 2500, "255,255,255", 0.2, 4); skvrny(h, 2500, "0,0,0", 0.2, 4);
    return [null, v];
  },
  kartac() {                                                 // kartacovany kov / pozink
    const [c, g] = platno();
    g.fillStyle = seda(232); g.fillRect(0, 0, V, V);
    for (let i = 0; i < 1400; i++) { g.strokeStyle = `rgba(${i % 2 ? "255,255,255" : "120,125,130"},.22)`; const y = nahoda() * V, x = nahoda() * V; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + nahoda() * 160, y); g.stroke(); }
    return [c, null];
  },
};

// material z Blenderu -> vlastnosti. vzor, dlazdice (m), sila reliefu
const M = {
  Guma:     { r: 0.88, vzor: "guma", m: 1.0, rel: 2.2, barva: 0x39393d },
  Vinyl:    { r: 0.34, vzor: "vinyl", m: 1.2, rel: 1.5 },
  Drevo:    { r: 0.42, vzor: "drevo", m: 1.1, rel: 1.6 },
  Omitka:   { r: 0.93, vzor: "omitka", m: 1.6, rel: 1.4 },
  Bila:     { r: 0.7, vzor: "omitka", m: 1.6, rel: 0.7 },
  Beton:    { r: 0.82, vzor: "beton", m: 2.2, rel: 1.8 },
  Strop:    { r: 0.9, vzor: "beton", m: 3.0, rel: 1.6 },
  Hlavice:  { r: 0.84, vzor: "beton", m: 2.2, rel: 1.8 },
  Teren:    { r: 0.95, vzor: "beton", m: 3.0, rel: 2 },
  Latka:    { r: 0.96, vzor: "latka", m: 0.45, rel: 1.6 },
  Koberec:  { r: 0.98, vzor: "latka", m: 0.3, rel: 2.5 },
  Polstr:   { r: 0.46, vzor: "kuze", m: 0.35, rel: 1.1, barva: 0x252527 },
  PolstrC:  { r: 0.44, vzor: "kuze", m: 0.35, rel: 1.1 },
  Cerna:    { r: 0.42, kov: 0.35, vzor: "kuze", m: 0.25, rel: 0.35, barva: 0x242223 },
  Cervena:  { r: 0.36, kov: 0.2 },
  Litina:   { r: 0.5, kov: 0.65, vzor: "kuze", m: 0.2, rel: 0.5, barva: 0x333437 },
  Plast:    { r: 0.34, barva: 0x26272a },
  Ocel:     { r: 0.38, kov: 0.85, barva: 0x55585c },
  Chrom:    { r: 0.16, kov: 1.0, barva: 0xdde0e4 },
  Hlinik:   { r: 0.36, kov: 0.9, vzor: "kartac", m: 0.5 },
  Cink:     { r: 0.42, kov: 0.8, vzor: "kartac", m: 0.8 },
  Zrcadlo:  { r: 0.02, kov: 1.0, odraz: 1.6 },
  Keramika: { r: 0.08 },
  Sklo:     { r: 0.04, kov: 0.1, odraz: 1.5 },
  Zluta:    { r: 0.45 }, Modra: { r: 0.42 }, Zelena: { r: 0.6 }, List: { r: 0.6 }, Tabule: { r: 0.85 }, Kuze: { r: 0.7 },
};

// odlesky: mala mistnost se svitidly prevedena na mapu okoli
export function okoli(renderer, scene) {
  const s = new THREE.Scene();
  const plocha = (w, h, barva, x, y, z, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: barva, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
  };
  const c = (v) => new THREE.Color(v, v, v);
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 9, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.36, 0.34, 0.31), side: THREE.BackSide })));
  plocha(20, 20, c(0.07), 0, -4.4, 0, Math.PI / 2);
  for (const x of [-6, 0, 6]) for (const z of [-5, 3]) plocha(3, 0.35, c(9), x, 4.4, z, Math.PI / 2);
  for (const x of [-6, -2, 2, 6]) { plocha(2.6, 1.6, new THREE.Color(2.2, 2.5, 2.9), x, 1.6, -9.9); plocha(2.6, 1.6, new THREE.Color(1.4, 1.5, 1.7), x, 1.6, 9.9); }
  const gen = new THREE.PMREMGenerator(renderer);
  scene.environment = gen.fromScene(s, 0.03).texture;
  gen.dispose();
}

// nahradi materialy z glTF a doplni UV podle skutecnych rozmeru
export function materialy(koren) {
  const textury = new Map(), hotove = new Map(), uvHotove = new Set();
  const vzor = (jmeno, rel) => {
    const k = jmeno + rel;
    if (!textury.has(k)) {
      const [c, v] = VZORY[jmeno]();
      textury.set(k, { map: c && textura(c), normalMap: v && normaly(v, rel) });
    }
    return textury.get(k);
  };
  koren.updateMatrixWorld(true);
  koren.traverse((o) => {
    if (!o.isMesh) return;
    const stary = o.material, p = M[stary.name] || {};
    if (!hotove.has(stary)) {
      const n = new THREE.MeshStandardMaterial({ name: stary.name, color: stary.color, map: stary.map,
        transparent: stary.transparent, opacity: stary.opacity, alphaTest: stary.alphaTest, side: stary.side,
        emissive: stary.emissive, emissiveIntensity: stary.emissiveIntensity,
        roughness: p.r ?? stary.roughness, metalness: p.kov ?? 0, envMapIntensity: p.odraz ?? 1 });
      if (p.barva !== undefined) n.color.setHex(p.barva);
      if (p.vzor && !n.map) {
        const t = vzor(p.vzor, p.rel || 1);
        n.map = t.map || null;
        if (t.normalMap && !jeMobil) n.normalMap = t.normalMap;
      }
      if (stary.name === "Sklo") { n.opacity = 0.2; n.depthWrite = false; }
      hotove.set(stary, n);
    }
    o.material = hotove.get(stary);
    if (!p.vzor || uvHotove.has(o.geometry)) return;
    uvHotove.add(o.geometry);
    const g = o.geometry, poz = g.attributes.position, nor = g.attributes.normal, uv = new Float32Array(poz.count * 2);
    for (let i = 0; i < poz.count; i++) {
      const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
      const [u, v] = ay >= ax && ay >= az ? [poz.getX(i), poz.getZ(i)] : ax >= az ? [poz.getZ(i), poz.getY(i)] : [poz.getX(i), poz.getY(i)];
      uv[2 * i] = u / p.m; uv[2 * i + 1] = v / p.m;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  });
}

// jemne ztmaveni podel paty sten, pod stropem a kolem sloupu
export function kouty(scena, D, zB) {
  const [c, g] = platno(8, 128);
  const gr = g.createLinearGradient(0, 128, 0, 0);
  gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.35, "rgba(0,0,0,.2)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const poz = [], uv = [];
  // pruh od hrany (a-b) smerem o vektor v; u hrany tmavy
  const pruh = (a, b, v) => {
    const A = zB(...a), B = zB(...b), A2 = zB(a[0] + v[0], a[1] + v[1], a[2] + v[2]), B2 = zB(b[0] + v[0], b[1] + v[1], b[2] + v[2]);
    for (const [p, u, w] of [[A, 0, 0], [B, 1, 0], [B2, 1, 1], [A, 0, 0], [B2, 1, 1], [A2, 0, 1]]) { poz.push(p.x, p.y, p.z); uv.push(u, w); }
  };
  const obvod = (x0, y0, x1, y1, z, sirka) => {             // stin na podlaze vne obdelniku
    pruh([x0, y0, z], [x1, y0, z], [0, -sirka, 0]); pruh([x0, y1, z], [x1, y1, z], [0, sirka, 0]);
    pruh([x0, y0, z], [x0, y1, z], [-sirka, 0, 0]); pruh([x1, y0, z], [x1, y1, z], [sirka, 0, 0]);
  };
  for (const w of D.steny) {
    const [x0, y0, x1, y1] = w.r;
    obvod(x0, y0, x1, y1, 0.008, 0.35);
  }
  for (const r of D.pilire) obvod(...r, 0.009, 0.3);
  const s = D.konstanty.SLOUP_D / 2 - 0.02;
  for (const [x, y] of D.sloupy) obvod(x - s, y - s, x + s, y + s, 0.01, 0.4);
  const [ox0, oy0, ox1, oy1] = D.hala.obrys, H = D.konstanty.H_STROP - 0.005;
  pruh([ox0, oy0 + 0.004, H], [ox1, oy0 + 0.004, H], [0, 0, -0.6]); pruh([ox0, oy1 - 0.004, H], [ox1, oy1 - 0.004, H], [0, 0, -0.6]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, mat);
  m.raycast = () => {}; m.renderOrder = 1; scena.add(m);
  return m;
}
