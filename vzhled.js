// Vzhled: textury materialu (kreslene na canvas, zadne soubory), stitky na dverich, svitici LED logo, stiny pod stroji.
import * as THREE from "three";

function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function textura(c, opakovat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opakovat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
let zrno = 12345;
const nahoda = () => (zrno = (zrno * 16807) % 2147483647) / 2147483647;
function sum(g, n, barvy, max) {
  for (let i = 0; i < n; i++) { g.fillStyle = barvy[i % barvy.length]; const r = 1 + nahoda() * max; g.fillRect(nahoda() * 256, nahoda() * 256, r, r); }
}
// material -> [kresba 256x256, velikost dlazdice v metrech]
const VZORY = {
  Guma: [(g) => { g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 256, 256); sum(g, 2600, ["#ffffff", "#a8a8a8", "#c4c4c4"], 2);
    g.strokeStyle = "#9a9a9a"; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }, 1.0],
  Vinyl: [(g) => { g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 256, 256); sum(g, 700, ["#e2e2e2", "#ffffff"], 3);
    g.strokeStyle = "#b8b8b8"; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); g.strokeRect(128, 0, 128, 128); g.strokeRect(0, 128, 128, 128); }, 1.2],
  Drevo: [(g) => { for (let i = 0; i < 8; i++) { const v = 205 + Math.floor(nahoda() * 50); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i * 32, 256, 32);
      g.strokeStyle = "rgba(90,60,30,.22)"; for (let k = 0; k < 6; k++) { const y = i * 32 + 3 + nahoda() * 26; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 5 * nahoda(), 170, y - 5 * nahoda(), 256, y); g.stroke(); }
      g.fillStyle = "rgba(60,40,20,.45)"; g.fillRect(0, i * 32, 256, 1.5); g.fillRect(nahoda() * 256, i * 32, 2, 32); } }, 1.2],
  Omitka: [(g) => { g.fillStyle = "#f7f7f7"; g.fillRect(0, 0, 256, 256); sum(g, 1500, ["#f3f3f3", "#fbfbfb"], 3); }, 2.0],
  Beton: [(g) => { g.fillStyle = "#f0f0f0"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { const x = nahoda() * 256, y = nahoda() * 256, r = 8 + nahoda() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(120,115,105,.07)"); gr.addColorStop(1, "rgba(120,115,105,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    sum(g, 900, ["#e8e8e8", "#f9f9f9"], 2); }, 2.5],
  Latka: [(g) => { g.fillStyle = "#e8e8e8"; g.fillRect(0, 0, 256, 256); sum(g, 5000, ["#ffffff", "#c0c0c0"], 2); }, 0.6],
};
VZORY.Bila = VZORY.Omitka; VZORY.Strop = VZORY.Beton; VZORY.Hlavice = VZORY.Beton;
VZORY.Koberec = VZORY.Latka;

// prida materialum textury a geometriim UV podle skutecnych rozmeru (dlazdice nezavisi na velikosti dilu)
export function otexturuj(koren) {
  const tex = new Map(), hotove = new Set();
  koren.updateMatrixWorld(true);
  koren.traverse((o) => {
    if (!o.isMesh || !VZORY[o.material.name]) return;
    const [kresli, m] = VZORY[o.material.name];
    if (!tex.has(kresli)) { const [c, g] = platno(256, 256); kresli(g); tex.set(kresli, textura(c)); }
    if (!o.material.map) { o.material.map = tex.get(kresli); o.material.needsUpdate = true; }
    const g = o.geometry;
    if (hotove.has(g)) return;
    hotove.add(g);
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const [u, v] = ay >= ax && ay >= az ? [p.getX(i), p.getZ(i)] : ax >= az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
      uv[2 * i] = u / m; uv[2 * i + 1] = v / m;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  });
}

const NAZVY = { satna_treneri: "ŠATNA TRENÉŘI", satna_muzi: "ŠATNA MUŽI", satna_zeny: "ŠATNA ŽENY", wc_treneri: "WC TRENÉŘI",
  wc_muzi: "WC MUŽI", wc_zeny: "WC ŽENY", sprchy_treneri: "SPRCHY TRENÉŘI", sprchy_muzi: "SPRCHY MUŽI", sprchy_zeny: "SPRCHY ŽENY",
  kancelar: "KANCELÁŘ", uklid: "ÚKLID A SKLAD", vchod: "VCHOD", sachta_103a_s: "ŠACHTA", sachta_103b_s: "ŠACHTA", sachta_120_s: "ŠACHTA", schodiste: "SCHODIŠTĚ" };

function cedule(text, sirka) {
  const [c, g] = platno(512, 112);
  g.fillStyle = "#1b191a"; g.fillRect(0, 0, 512, 112); g.fillStyle = "#e72035"; g.fillRect(0, 96, 512, 16);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  let v = 58;
  do { g.font = `700 ${v}px -apple-system, "Helvetica Neue", Arial, sans-serif`; v -= 2; } while (g.measureText(text).width > 480);
  g.fillText(text, 256, 50);
  return new THREE.Mesh(new THREE.PlaneGeometry(sirka, sirka * 112 / 512), new THREE.MeshBasicMaterial({ map: textura(c, false), toneMapped: false }));
}
// cedulky na obou stranach kridla (kridlo ma lokalni osu X po sirce dveri), otaci se s dvermi
export function stitkyDveri(dvere, D) {
  for (const o of dvere) {
    const id = o.name.slice(5), d = D.dvere.find((e) => e.id === id);
    const text = NAZVY[id] || (id.startsWith("kab_wc") ? "WC" : null);
    if (!d || !text) continue;
    for (const strana of [1, -1]) {
      const m = cedule(text, Math.min(d.s - 0.12, 0.66));
      m.position.set(d.s / 2, 1.58, 0.027 * strana);
      if (strana < 0) m.rotation.y = Math.PI;
      o.add(m);
    }
  }
}
// cedule na zdi u botniku
export function cedulka(scena, text, poz, rotY, sirka) {
  const m = cedule(text, sirka); m.position.copy(poz); m.rotation.y = rotY; scena.add(m);
}

// LED logo: cerne casti loga na bilou, cervene zustanou, kolem zare
export function ledLogo(mesh) {
  const img = mesh.material.map.image, w = 1024, h = Math.round(w * img.height / img.width);
  const [c, g] = platno(w, h);
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h), p = data.data;
  for (let i = 0; i < p.length; i += 4)
    if (p[i] < 110 && p[i + 1] < 110) { p[i] = p[i + 1] = p[i + 2] = 255; }
    else { p[i] = 255; p[i + 1] = 42; p[i + 2] = 64; }
  g.putImageData(data, 0, 0);
  const t = textura(c, false); t.flipY = mesh.material.map.flipY;
  mesh.material = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false });
  mesh.renderOrder = 2; mesh.castShadow = false;
  // zare: rozmazana kopie o neco vetsi
  const k = 1.3, [zc, z] = platno(w, h);
  z.shadowBlur = 45; z.shadowOffsetX = w * 2;
  const x0 = (w - w / k) / 2, y0 = (h - h / k) / 2;
  for (const barva of ["#ff5060", "#ffd9c0"]) { z.shadowColor = barva; z.drawImage(c, x0 - w * 2, y0, w / k, h / k); }
  const zt = textura(zc, false); zt.flipY = t.flipY;
  const geo = mesh.geometry.clone();
  geo.computeBoundingBox();
  const s = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-s.x, -s.y, -s.z); geo.scale(k, k, k); geo.translate(s.x, s.y, s.z);
  const n = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.normal, 0);
  geo.translate(-0.004 * n.x, -0.004 * n.y, -0.004 * n.z);
  const zare = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: zt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.9 }));
  zare.position.copy(mesh.position); zare.quaternion.copy(mesh.quaternion); zare.scale.copy(mesh.scale); zare.renderOrder = 1;
  mesh.parent.add(zare);
}

// mekky "kontaktni" stin pod vybavenim (levne, bez dalsich svetel)
export function stinyPod(vybaveni, ROZMERY) {
  const [c, g] = platno(128, 128);
  g.shadowColor = "rgba(0,0,0,.75)"; g.shadowBlur = 22; g.shadowOffsetX = 256; g.fillStyle = "#000"; g.fillRect(22 - 256, 22, 84, 84);
  const mat = new THREE.MeshBasicMaterial({ map: textura(c, false), transparent: true, depthWrite: false, opacity: 0.55 });
  for (const o of vybaveni) {
    const r = ROZMERY[o.userData.typ];
    if (!r || !r[0]) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r[0] * 1.35, r[1] * 1.5), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.raycast = () => {};
    o.add(m);
  }
}
