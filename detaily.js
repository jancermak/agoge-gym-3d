// Drobnosti, ktere delaji gym zivym: sprintovaci draha, loga na platformach, casomiry, tabule s treninkem,
// hodiny se skutecnym casem, unikova cedule a stojany na magnezium.
import * as THREE from "three";

const PISMO = '"Helvetica Neue", -apple-system, Arial, sans-serif';
function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function textura(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function deska(c, sirka, vyska, par = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sirka, vyska), new THREE.MeshBasicMaterial({ map: textura(c), toneMapped: false, ...par }));
  m.raycast = () => {};
  return m;
}
const R = -Math.PI / 2;

export function detaily(scena, D, zB, model, vybaveni) {
  const pridej = (m, x, y, z, rotY = 0) => { m.position.copy(zB(x, y, z)); m.rotation.y = rotY; scena.add(m); return m; };

  // ---------- sprintovaci draha z umele travy podel satnoveho bloku ----------
  {
    const x0 = 6.2, x1 = 30.2, sirka = 1.25, pxm = 128;
    const [c, g] = platno(Math.round((x1 - x0) * pxm), Math.round(sirka * pxm));
    g.fillStyle = "#1f4d2b"; g.fillRect(0, 0, c.width, c.height);
    let z = 7;
    for (let i = 0; i < 26000; i++) { z = (z * 16807) % 2147483647; g.fillStyle = ["#2a6338", "#17391f", "#347746"][i % 3]; g.fillRect(z % c.width, (z >> 8) % c.height, 2, 3); }
    g.fillStyle = "#f2f0ec"; g.fillRect(0, 6, c.width, 5); g.fillRect(0, c.height - 11, c.width, 5);
    g.font = `900 54px ${PISMO}`; g.textAlign = "center"; g.textBaseline = "middle";
    for (let m = 0; m * 2 <= x1 - x0; m++) { const x = m * 2 * pxm; g.fillRect(x, 6, 5, c.height - 12); if (m && x < c.width - 60) g.fillText(`${m * 2} m`, x + 62, c.height / 2); }
    const t = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, sirka), new THREE.MeshStandardMaterial({ map: textura(c), roughness: 1 }));
    t.rotation.x = R; t.position.copy(zB((x0 + x1) / 2, 10.15, 0.009)); t.receiveShadow = true; scena.add(t);
  }

  // ---------- logo na vzpiracskych platformach ----------
  let logo = null;
  model.traverse((o) => { if (!logo && o.isMesh && o.material.name === "Logo" && o.material.map) logo = o.material.map.image; });
  if (logo) {
    const [c, g] = platno(512, Math.round(512 * logo.height / logo.width));
    g.drawImage(logo, 0, 0, c.width, c.height);
    for (const p of vybaveni.filter((o) => o.userData.typ === "platforma")) {
      const m = deska(c, 0.78, 0.78 * c.height / c.width, { transparent: true, opacity: 0.85, depthWrite: false, color: 0xbbbbbb });
      m.rotation.x = R; m.position.set(0, 0.043, 1.05); p.add(m);
    }
  }

  // ---------- intervalove casomiry na jizni stene a na zapadni nad tabulemi ----------
  const [cc, cg] = platno(512, 192);
  const casomira = textura(cc);
  const mat = new THREE.MeshBasicMaterial({ map: casomira, toneMapped: false });
  const hodiny = (x, y, z, rotY) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.56), mat); pridej(m, x, y, z, rotY); };
  hodiny(8.3, 0.012, 2.1, Math.PI); hodiny(24.0, 0.012, 2.1, Math.PI); hodiny(0.04, 7.55, 2.75, Math.PI / 2);
  let posledniS = -1;
  function kresliCasomiru(t) {
    const s = Math.floor(t);
    if (s === posledniS) return;
    posledniS = s;
    const v = s % 30, prace = v < 20, zbyva = prace ? 20 - v : 30 - v, kolo = Math.floor(s / 30) % 8 + 1;
    cg.fillStyle = "#0b0a0a"; cg.fillRect(0, 0, 512, 192);
    cg.strokeStyle = "#3a3739"; cg.lineWidth = 10; cg.strokeRect(5, 5, 502, 182);
    cg.textBaseline = "middle"; cg.textAlign = "center";
    cg.font = `900 34px ${PISMO}`; cg.fillStyle = "#f2f0ec"; cg.fillText(`KOLO ${kolo}/8 · ${prace ? "MAKÁME" : "PAUZA"}`, 256, 40);
    cg.font = `900 118px "Courier New", monospace`; cg.fillStyle = prace ? "#ff2a40" : "#35e06a"; cg.fillText(`00:${String(zbyva).padStart(2, "0")}`, 256, 122);
    casomira.needsUpdate = true;
  }

  // ---------- kridove tabule na zapadni stene ----------
  const tabule = (nadpis, radky, y) => {
    const [c, g] = platno(440, 480);
    g.fillStyle = "#1f2422"; g.fillRect(0, 0, 440, 480);
    g.strokeStyle = "#8a6a43"; g.lineWidth = 16; g.strokeRect(8, 8, 424, 464);
    g.fillStyle = "#f4f1e8"; g.textAlign = "center"; g.font = `700 52px "Marker Felt", "Chalkboard SE", cursive`; g.fillText(nadpis, 220, 78);
    g.textAlign = "left"; g.font = `34px "Chalkboard SE", "Comic Sans MS", cursive`;
    radky.forEach((r, i) => g.fillText(r, 42, 150 + i * 56));
    pridej(deska(c, 1.1, 1.2), 0.036, y, 1.6, Math.PI / 2);
  };
  tabule("DNEŠNÍ WOD", ["5 kol na čas:", "400 m veslo", "15× dřep s činkou", "12× shyb", "9× burpee", "Time cap 25:00"], 6.9);
  tabule("VÝZVA TÝDNE", ["100 burpees na čas", "Zapiš svůj výsledek:", "1. ______________", "2. ______________", "3. ______________", "Dáš to? 💪"], 8.2);

  // ---------- hodiny na stene kancelare ukazuji skutecny cas ----------
  const [hc, hg] = platno(256, 256);
  const cifernik = textura(hc);
  pridej(new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), new THREE.MeshBasicMaterial({ map: cifernik, toneMapped: false })), 34.5, 2.684, 3.2, 0);
  let posledniH = -1;
  function kresliHodiny() {
    const d = new Date(), s = d.getSeconds();
    if (s === posledniH) return;
    posledniH = s;
    hg.fillStyle = "#f4f2ee"; hg.fillRect(0, 0, 256, 256);
    hg.strokeStyle = "#1b191a"; hg.lineCap = "round";
    const rucka = (u, delka, sirka, barva) => { hg.strokeStyle = barva; hg.lineWidth = sirka; hg.beginPath(); hg.moveTo(128, 128); hg.lineTo(128 + delka * Math.sin(u), 128 - delka * Math.cos(u)); hg.stroke(); };
    for (let i = 0; i < 12; i++) { const u = i * Math.PI / 6; hg.lineWidth = i % 3 ? 4 : 9; hg.beginPath(); hg.moveTo(128 + 102 * Math.sin(u), 128 - 102 * Math.cos(u)); hg.lineTo(128 + 118 * Math.sin(u), 128 - 118 * Math.cos(u)); hg.stroke(); }
    rucka((d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, 62, 10, "#1b191a");
    rucka(d.getMinutes() * Math.PI / 30, 92, 7, "#1b191a");
    rucka(s * Math.PI / 30, 100, 3, "#e72035");
    cifernik.needsUpdate = true;
  }

  // ---------- unikova cedule nad vchodem ----------
  {
    const [c, g] = platno(256, 96);
    g.fillStyle = "#0f8a4a"; g.fillRect(0, 0, 256, 96);
    g.fillStyle = "#fff"; g.font = `900 38px ${PISMO}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("VÝCHOD →", 128, 50);
    pridej(deska(c, 0.6, 0.225), 37.15, 10.03, 2.45, -Math.PI / 2);
  }

  // ---------- stojany s magneziem u platforem ----------
  const cerna = new THREE.MeshStandardMaterial({ color: 0x222224, roughness: 0.4, metalness: 0.5 });
  const krida = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 1 });
  for (const x of [9.2, 12.0, 20.2, 23.0]) {
    const g = new THREE.Group();
    const dil = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; m.raycast = () => {}; g.add(m); };
    dil(new THREE.CylinderGeometry(0.17, 0.19, 0.03, 20), cerna, 0.015);
    dil(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 10), cerna, 0.45);
    dil(new THREE.CylinderGeometry(0.2, 0.12, 0.14, 24, 1, true), cerna, 0.93);
    dil(new THREE.SphereGeometry(0.17, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), krida, 0.82);
    pridej(g, x, 1.55, 0);
  }

  return { snimek(t) { kresliCasomiru(t); kresliHodiny(); } };
}
