// Polepy na zdech: motivacni napisy, cernobile fotky, galerie tymu u recepce.
import * as THREE from "three";

const nacti = (url) => new Promise((ok, chyba) => { const i = new Image(); i.onload = () => ok(i); i.onerror = chyba; i.src = url; });
const PISMO = '"Helvetica Neue", -apple-system, Arial, sans-serif';

function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function deska(scena, canvas, sirka, poz, rotY) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sirka, sirka * canvas.height / canvas.width),
    new THREE.MeshBasicMaterial({ map: t, color: 0xd8d8d8 }));
  m.position.copy(poz); m.rotation.y = rotY; scena.add(m);
  return m;
}
// vyrez obrazku na zadany pomer (stred, mirne nahoru kvuli obliceji), cernobile s vetsim kontrastem
function cernobile(g, img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) * 0.3, sw, sh, x, y, w, h);
  const d = g.getImageData(x, y, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const s = Math.max(0, Math.min(255, (0.3 * p[i] + 0.6 * p[i + 1] + 0.1 * p[i + 2] - 128) * 1.15 + 128));
    p[i] = p[i + 1] = p[i + 2] = s;
  }
  g.putImageData(d, x, y);
}
function text(g, t, x, y, vel, barva, maxSirka) {
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = barva;
  do { g.font = `900 ${vel}px ${PISMO}`; vel -= 2; } while (g.measureText(t).width > maxSirka);
  g.fillText(t, x, y);
}
function napis(radky, w, h) {
  const [c, g] = platno(w, h);
  g.fillStyle = "#1b191a"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e72035"; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
  const krok = (h - 40) / radky.length;
  radky.forEach((r, i) => text(g, r, w / 2, 20 + krok * (i + 0.5), Math.floor(krok * 0.78), i % 2 ? "#ff2a40" : "#ffffff", w - 60));
  return c;
}
function foto(img, w, h, popisek) {
  const [c, g] = platno(w, h);
  g.fillStyle = "#1b191a"; g.fillRect(0, 0, w, h);
  const dole = popisek ? Math.round(h * 0.13) : 12;
  cernobile(g, img, 12, 12, w - 24, h - 12 - dole);
  g.fillStyle = "#e72035"; g.fillRect(12, h - dole, w - 24, 6);
  if (popisek) text(g, popisek, w / 2, h - dole / 2 + 3, Math.round(dole * 0.55), "#fff", w - 30);
  return c;
}

export async function polepy(scena, zB, obr) {
  const nacteno = async (jmeno) => nacti("data:image/jpeg;base64," + obr.fotky[jmeno]);
  const gym = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map((i) => nacteno("gym" + i)));
  const tym = await Promise.all(obr.jmena.map((_, i) => nacteno("tym" + i)));
  const majitel = tym[obr.jmena.indexOf("Honza Jirkal")];
  // stena satnoveho bloku smerem do posilovny (y = 11.148)
  const Y = 11.135, naStene = (c, sirka, x, z) => deska(scena, c, sirka, zB(x, Y, z), 0);
  naStene(napis(["ŽÁDNÉ", "VÝMLUVY"], 420, 760), 1.05, 8.7, 2.2);
  naStene(napis(["TADY SE NEVZDÁVÁ"], 1600, 240), 4.1, 13.5, 3.05);
  naStene(foto(gym[0], 640, 430), 1.95, 12.45, 1.7);
  naStene(foto(gym[1], 640, 430), 1.95, 14.55, 1.7);
  naStene(foto(majitel, 700, 800, "JAN JIRKAL · AGOGE GYM"), 2.3, 19.55, 2.0);
  naStene(napis(["BOLEST JE DOČASNÁ", "HRDOST ZŮSTÁVÁ"], 1600, 380), 4.1, 24.05, 3.0);
  naStene(foto(gym[5], 640, 430), 1.95, 23.0, 1.6);
  naStene(foto(gym[6], 640, 430), 1.95, 25.1, 1.6);
  naStene(napis(["DNES TĚŽCE", "ZÍTRA LEHCE"], 800, 380), 2.6, 30.05, 3.0);
  naStene(foto(gym[2], 640, 430), 2.1, 30.05, 1.6);
  // galerie tymu na zapadni stene recepce (x = 32.35), nad gauci
  const X = 32.362, P = Math.PI / 2;
  deska(scena, napis(["NÁŠ AGOGE TEAM"], 1400, 220), 3.4, zB(X, 14.42, 3.62), P);
  tym.forEach((img, i) => {
    const sl = i % 8, rada = Math.floor(i / 8);
    deska(scena, foto(img, 360, 420, obr.jmena[i].toUpperCase()), 0.58, zB(X, 12.25 + sl * 0.62, 2.85 - rada * 0.8), P);
  });
}

// oblicej majitele pro figurinu: vyrez z fotky s mekkym ovalnym okrajem
export async function oblicej(obr) {
  const img = await nacti("data:image/jpeg;base64," + obr.fotky.majitel);
  const k = img.width / 500;
  const [c, g] = platno(216, 284);
  g.drawImage(img, 200 * k, 36 * k, 108 * k, 142 * k, 0, 0, 216, 284);
  g.globalCompositeOperation = "destination-in";
  g.translate(108, 146); g.scale(104, 140);
  const gr = g.createRadialGradient(0, 0, 0.75, 0, 0, 1);
  gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(-1.1, -1.1, 2.2, 2.2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
