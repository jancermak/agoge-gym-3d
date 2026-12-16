// Majitel Jan Jirkal v kancelari: propracovanejsi figura podle fotky (vousy, vlasy v drdolu, cervene tricko
// Agoge, tetovani, hodinky) a vybavena kancelar. Mistni souradnice postavy: +x dopredu, +y doleva, +z nahoru.
import * as THREE from "three";

const PISMO = '"Helvetica Neue", -apple-system, Arial, sans-serif';
const nacti = (b64) => new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = "data:image/jpeg;base64," + b64; });
function platno(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function textura(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const mat = (color, roughness = 0.7, par = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...par });
const L = (x, y, z) => new THREE.Vector3(x, z, -y);

export async function majitel(scena, D, zB, obr, oblicej) {
  const zaznam = D.lide.find((e) => e.poza === "kancl");
  const [px, py] = zaznam.p;
  const postava = new THREE.Group();
  postava.position.copy(zB(px, py, 0)); postava.rotation.y = zaznam.rot * Math.PI / 180;
  scena.add(postava);

  const kuze = mat("#c99572", 0.62), vlasy = mat("#241a14", 0.55), tricko = mat("#d3202f", 0.8), kalhoty = mat("#1d1c1f", 0.85),
    cerna = mat("#121213", 0.35, { metalness: 0.4 }), bila = mat("#f2f0ec", 0.5);
  const koule = new THREE.SphereGeometry(1, 24, 18);
  const dej = (rodic, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.raycast = () => {}; rodic.add(o); return o; };
  const elips = (rodic, m, p, sx, sy, sz) => { const o = dej(rodic, koule, m); o.position.copy(p); o.scale.set(sx, sy, sz); return o; };
  // zuzeny valec mezi dvema body (da se prekladat za behu)
  const osa = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const dil = (m, r0, r1) => dej(postava, new THREE.CylinderGeometry(r1, r0, 1, 20), m);
  const natahni = (o, a, b) => { d.subVectors(b, a); const l = d.length() || 1e-6; o.quaternion.setFromUnitVectors(osa, d.divideScalar(l)); o.scale.set(1, l, 1); o.position.addVectors(a, b).multiplyScalar(0.5); };

  // ---------- trup s potiskem ----------
  const [tc, tg] = platno(1024, 512);
  tg.fillStyle = "#d3202f"; tg.fillRect(0, 0, 1024, 512);
  tg.fillStyle = "#ffffff"; tg.textAlign = "center"; tg.font = `800 46px ${PISMO}`;
  tg.fillText("ᐱGOGE", 296, 150); tg.fillText("GYM", 296, 196);
  tg.font = `900 66px ${PISMO}`; tg.fillText("TRENÉR", 768, 170);
  const potisk = mat("#ffffff", 0.82, { map: textura(tc) });
  const hrudnik = dej(postava, new THREE.CylinderGeometry(0.235, 0.17, 0.46, 40, 1, true), potisk, 0.015, 0.875, 0);
  hrudnik.scale.set(0.66, 1, 1); hrudnik.rotation.z = -0.07;
  elips(postava, tricko, L(0.03, 0, 1.1), 0.15, 0.09, 0.245);             // ramena
  elips(postava, tricko, L(0, 0, 0.65), 0.115, 0.09, 0.172);
  elips(postava, kalhoty, L(0, 0, 0.6), 0.135, 0.11, 0.18);               // boky
  for (const k of [-1, 1]) elips(postava, tricko, L(0.085, 0.085 * k, 1.03), 0.075, 0.08, 0.1);   // prsni svaly pod trickem
  // vlajka na levem rameni
  const [vc, vg] = platno(60, 40);
  vg.fillStyle = "#fff"; vg.fillRect(0, 0, 60, 20); vg.fillStyle = "#d7141a"; vg.fillRect(0, 20, 60, 20);
  vg.fillStyle = "#11457e"; vg.beginPath(); vg.moveTo(0, 0); vg.lineTo(28, 20); vg.lineTo(0, 40); vg.fill();
  const vlajka = dej(postava, new THREE.PlaneGeometry(0.06, 0.04), mat("#ffffff", 0.8, { map: textura(vc) }));
  vlajka.position.copy(L(0.03, 0.318, 1.085)); vlajka.rotation.y = Math.PI;

  // ---------- nohy vsede ----------
  for (const k of [-1, 1]) {
    natahni(dil(kalhoty, 0.11, 0.08), L(0, 0.1 * k, 0.57), L(0.43, 0.16 * k, 0.55));
    natahni(dil(kalhoty, 0.08, 0.055), L(0.43, 0.16 * k, 0.55), L(0.46, 0.17 * k, 0.12));
    elips(postava, kalhoty, L(0.43, 0.16 * k, 0.55), 0.085, 0.085, 0.085);
    elips(postava, mat("#e72035", 0.5), L(0.52, 0.17 * k, 0.08), 0.15, 0.065, 0.07);
    elips(postava, bila, L(0.52, 0.17 * k, 0.035), 0.16, 0.028, 0.076);
  }

  // ---------- paze ----------
  const tetovani = (() => {
    const [c, g] = platno(256, 256);
    g.fillStyle = "#c99572"; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(38,44,48,.85)"; g.lineCap = "round";
    for (let i = 0; i < 16; i++) { const x = (i * 67) % 256, y = 30 + (i * 41) % 190; g.lineWidth = 5 + i % 4 * 3; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 40, y - 45, x + 75, y + 15, x + 28, y + 45); g.stroke(); }
    return mat("#ffffff", 0.62, { map: textura(c) });
  })();
  const paze = [-1, 1].map((k) => ({
    k,
    rameno: elips(postava, tricko, L(0.03, 0.245 * k, 1.1), 0.088, 0.088, 0.088),
    horni: dil(k < 0 ? tetovani : kuze, 0.075, 0.056),                     // tetovani ma na prave ruce
    rukav: dil(tricko, 0.085, 0.074),
    loket: elips(postava, kuze, L(0, 0, 0), 0.057, 0.057, 0.057),
    predlokti: dil(k < 0 ? tetovani : kuze, 0.06, 0.038),
    dlan: elips(postava, kuze, L(0, 0, 0), 0.05, 0.03, 0.045),
    hodinky: k > 0 ? dej(postava, new THREE.CylinderGeometry(0.047, 0.047, 0.045, 20), cerna) : null,
  }));
  const displej = dej(postava, new THREE.CircleGeometry(0.028, 20), new THREE.MeshBasicMaterial({ color: 0x1d2b33 }));
  // kostra paze: rameno, loket, dlan pro psani (0) a zalozene ruce (1)
  const POZY = {
    "-1": [[[0.19, -0.3, 0.9], [0.66, -0.13, 0.82]], [[0.17, -0.29, 0.93], [0.24, 0.13, 0.965]]],
    "1": [[[0.19, 0.3, 0.9], [0.66, 0.13, 0.82]], [[0.19, 0.29, 0.95], [0.29, -0.12, 0.985]]],
  };
  const v = (p) => L(p[0], p[1], p[2]);
  function ruce(t, zalozene) {
    for (const p of paze) {
      const k = p.k, [a, b] = POZY[k];
      const loket = v(a[0]).lerp(v(b[0]), zalozene), dlan = v(a[1]).lerp(v(b[1]), zalozene);
      if (zalozene < 0.5) dlan.y += 0.016 * Math.max(0, Math.sin(t * 13 + k * 1.6)) * (1 - zalozene * 2);
      const rameno = L(0.03, 0.245 * k, 1.1);
      natahni(p.horni, rameno, loket); natahni(p.rukav, rameno, rameno.clone().lerp(loket, 0.55));
      p.loket.position.copy(loket); natahni(p.predlokti, loket, dlan); p.dlan.position.copy(dlan);
      if (p.hodinky) {
        natahni(p.hodinky, loket.clone().lerp(dlan, 0.82), loket.clone().lerp(dlan, 0.9));
        p.hodinky.scale.y = loket.distanceTo(dlan) * 0.08 / 0.045;      // geometrie ma vysku 0,045
        displej.position.copy(loket.clone().lerp(dlan, 0.86)).add(new THREE.Vector3(0.012, 0.05, 0)); displej.rotation.set(-Math.PI / 2, 0, 0);
      }
    }
  }

  // ---------- hlava ----------
  natahni(dil(kuze, 0.072, 0.062), L(0.03, 0, 1.12), L(0.05, 0, 1.25));
  const hlava = new THREE.Group(); hlava.position.copy(L(0.06, 0, 1.35)); postava.add(hlava);
  const tvarova = new THREE.Group(); tvarova.scale.set(1, 1.2, 1); hlava.add(tvarova);          // +z = oblicej
  const R = 0.122;
  const kus = (r, m, ...uhly) => dej(tvarova, new THREE.SphereGeometry(r, 32, 24, ...uhly), m);
  kus(R, kuze);
  kus(R * 1.015, new THREE.MeshStandardMaterial({ map: oblicej, transparent: true, roughness: 0.75, emissive: 0xffffff, emissiveMap: oblicej, emissiveIntensity: 0.25 }),
    Math.PI / 2 - 0.95, 1.9, 0.33, Math.PI - 0.62);
  kus(R * 1.045, vlasy, Math.PI / 2 - 1.15, 2.3, Math.PI * 0.76, Math.PI * 0.24);             // plnovous pod bradou
  const temeno = kus(R * 1.05, vlasy, 0, Math.PI * 2, 0, Math.PI * 0.5); temeno.rotation.x = -0.62;   // vlasy sesane dozadu
  kus(R * 1.035, vlasy, Math.PI / 2 + 1.25, Math.PI * 2 - 2.5, 0, Math.PI * 0.72);             // po stranach a vzadu
  dej(tvarova, koule, vlasy, 0, R * 0.82, -R * 0.72).scale.set(0.048, 0.04, 0.048);            // drdol
  dej(tvarova, new THREE.TorusGeometry(0.032, 0.008, 8, 20), cerna, 0, R * 0.72, -R * 0.66).rotation.x = 0.9;
  for (const k of [-1, 1]) dej(tvarova, koule, kuze, R * 0.99 * k, -0.005, 0).scale.set(0.014, 0.03, 0.021);

  // bublina, kdyz nekdo prijde
  const bublina = (text) => {
    const [c, g] = platno(640, 128);
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(4, 4, 632, 120, 50); g.fill();
    g.fillStyle = "#1b191a"; g.font = `700 46px ${PISMO}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 320, 66);
    return textura(c);
  };
  const hlasky = [bublina("Čau! Jdeš trénovat?"), bublina("Dřepy se samy neudělají."), bublina("Dáš si protein?")];
  const rec = new THREE.Sprite(new THREE.SpriteMaterial({ map: hlasky[0], toneMapped: false }));
  rec.scale.set(0.9, 0.18, 1); rec.position.copy(L(0.1, 0, 1.73)); rec.raycast = () => {}; rec.visible = false; postava.add(rec);

  // ---------- kancelar ----------
  const kancl = new THREE.Group(); scena.add(kancl);
  const na = (o, x, y, z, rotY = 0) => { o.position.copy(zB(x, y, z)); o.rotation.y = rotY; o.raycast = () => {}; kancl.add(o); return o; };
  const obraz = (c, sirka, x, y, z, rotY, par = {}) => na(new THREE.Mesh(new THREE.PlaneGeometry(sirka, sirka * c.height / c.width),
    new THREE.MeshBasicMaterial({ map: textura(c), toneMapped: false, color: 0xdddddd, ...par })), x, y, z, rotY);
  const ramecek = (img, w, h, popisek) => {
    const [c, g] = platno(w, h);
    g.fillStyle = "#141314"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4f2ee"; g.fillRect(14, 14, w - 28, h - 28);
    const vn = 30, dole = popisek ? 80 : vn, sw = w - 2 * vn, sh = h - vn - dole, k = Math.max(sw / img.width, sh / img.height);
    g.drawImage(img, (img.width - sw / k) / 2, (img.height - sh / k) * 0.3, sw / k, sh / k, vn, vn, sw, sh);
    if (popisek) { g.fillStyle = "#1b191a"; g.font = `800 30px ${PISMO}`; g.textAlign = "center"; g.fillText(popisek, w / 2, h - 38); }
    return c;
  };
  const [portret, tym5, g0, g5] = await Promise.all([obr.fotky.majitel, obr.fotky["tym" + obr.jmena.indexOf("Honza Jirkal")], obr.fotky.gym0, obr.fotky.gym5].map(nacti));
  const VYCHOD = -Math.PI / 2, E = 37.17;          // vychodni stena za jeho zady
  // velke logo za zady
  const [lc, lg] = platno(900, 380);
  lg.fillStyle = "#1b191a"; lg.fillRect(0, 0, 900, 380);
  lg.strokeStyle = "#e72035"; lg.lineWidth = 26; lg.beginPath(); lg.arc(170, 190, 105, 0, 7); lg.stroke();
  lg.lineJoin = "miter"; lg.beginPath(); lg.moveTo(100, 240); lg.lineTo(170, 130); lg.lineTo(240, 240); lg.stroke();
  lg.fillStyle = "#fff"; lg.textAlign = "left"; lg.font = `900 130px ${PISMO}`; lg.fillText("AGOGE", 320, 185); lg.fillText("GYM", 320, 310);
  obraz(lc, 1.5, E, 4.22, 2.35, VYCHOD);
  obraz(ramecek(tym5, 420, 500, "HEAD COACH"), 0.55, E, 3.22, 1.75, VYCHOD);
  obraz(ramecek(portret, 440, 500), 0.55, E, 5.22, 1.75, VYCHOD);
  obraz(ramecek(g0, 620, 440), 0.75, 36.1, 2.87, 1.75, Math.PI);
  obraz(ramecek(g5, 620, 440), 0.75, 35.15, 2.87, 1.75, Math.PI);
  // planovaci tabule
  const [pc, pg] = platno(700, 460);
  pg.fillStyle = "#fbfbf9"; pg.fillRect(0, 0, 700, 460); pg.strokeStyle = "#9aa0a5"; pg.lineWidth = 14; pg.strokeRect(7, 7, 686, 446);
  pg.fillStyle = "#1b191a"; pg.font = `800 40px ${PISMO}`; pg.fillText("ROZVRH TRÉNINKŮ", 40, 66);
  ["PO", "ÚT", "ST", "ČT", "PÁ"].forEach((den, i) => {
    pg.font = `700 30px ${PISMO}`; pg.fillStyle = "#1b191a"; pg.fillText(den, 58 + i * 128, 120);
    for (let j = 0; j < 4; j++) { pg.fillStyle = ["#e72035", "#2456a6", "#3f7d3a", "#e3b21c", "#d9d7d2"][(i * 2 + j * 3) % 5]; pg.fillRect(40 + i * 128, 140 + j * 72, 108, 56); }
  });
  obraz(pc, 1.1, 36.25, 5.615, 1.75, 0);
  // obrazovka monitoru k nemu
  const [mc, mg] = platno(600, 340);
  mg.fillStyle = "#10151b"; mg.fillRect(0, 0, 600, 340); mg.fillStyle = "#e72035"; mg.fillRect(0, 0, 600, 46);
  mg.fillStyle = "#fff"; mg.font = `800 26px ${PISMO}`; mg.fillText("AGOGE · REZERVACE", 18, 32);
  mg.font = `500 22px ${PISMO}`;
  ["07:00  Ranní WOD        12/14", "09:00  Osobní trénink    1/1", "12:00  Silový trénink    8/10", "17:00  Kruháč           14/14", "19:00  Vzpírání          6/8"].forEach((r, i) => mg.fillText(r, 26, 90 + i * 48));
  obraz(mc, 0.56, 34.4885, 4.66, 1.07, Math.PI / 2);
  // veci na stole
  const krabice = (w, h, hl, m, x, y, z, rotY = 0) => na(new THREE.Mesh(new THREE.BoxGeometry(w, h, hl), m), x, y, z, rotY);
  const valec = (r0, r1, h, m, x, y, z) => na(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 24), m), x, y, z);
  const [hc, hg] = platno(256, 128);
  hg.fillStyle = "#f4f2ee"; hg.fillRect(0, 0, 256, 128); hg.fillStyle = "#e72035"; hg.font = `900 64px ${PISMO}`; hg.textAlign = "center"; hg.fillText("ŠÉF", 64, 86); hg.fillText("ŠÉF", 192, 86);
  valec(0.042, 0.042, 0.1, mat("#ffffff", 0.3, { map: textura(hc) }), 34.45, 3.62, 0.815);
  valec(0.038, 0.045, 0.2, mat("#1b191a", 0.35), 34.3, 3.48, 0.865); valec(0.047, 0.047, 0.035, mat("#e72035", 0.4), 34.3, 3.48, 0.98);
  krabice(0.075, 0.008, 0.15, cerna, 34.5, 3.85, 0.772, 0.3);
  obraz(ramecek(g0, 320, 260), 0.16, 34.12, 4.85, 0.87, Math.PI / 2 - 0.5);
  // tricko na raminku
  const [kc, kg] = platno(400, 460);
  kg.fillStyle = "#d3202f"; kg.beginPath();
  [[130, 40], [20, 100], [55, 190], [100, 170], [95, 440], [305, 440], [300, 170], [345, 190], [380, 100], [270, 40], [230, 62], [170, 62]].forEach(([x, y], i) => (i ? kg.lineTo(x, y) : kg.moveTo(x, y)));
  kg.fill(); kg.fillStyle = "#fff"; kg.textAlign = "center"; kg.font = `900 44px ${PISMO}`; kg.fillText("ᐱGOGE", 200, 170); kg.fillText("GYM", 200, 214); kg.font = `800 34px ${PISMO}`; kg.fillText("TRENÉR", 200, 380);
  obraz(kc, 0.55, 32.75, 5.612, 1.55, 0, { transparent: true, alphaTest: 0.5 });
  valec(0.012, 0.012, 0.34, mat("#c9ccd0", 0.2, { metalness: 1 }), 32.75, 5.6, 1.84).rotation.z = Math.PI / 2;
  // medaile na vesaku
  krabice(0.6, 0.04, 0.02, cerna, 32.55, 2.875, 1.95);
  ["#e3b21c", "#c9ccd0", "#b0682f", "#e3b21c", "#e3b21c"].forEach((barva, i) => {
    const x = 32.32 + i * 0.115;
    krabice(0.035, 0.24, 0.006, mat(i % 2 ? "#2456a6" : "#d3202f", 0.8), x, 2.875, 1.81);
    const m = valec(0.045, 0.045, 0.012, mat(barva, 0.25, { metalness: 0.9 }), x, 2.88, 1.66); m.rotation.x = Math.PI / 2;
  });
  // sandbag 20 kg jako na fotce, kettlebelly a cinky v rohu
  const [sc, sg] = platno(512, 256);
  sg.fillStyle = "#171718"; sg.fillRect(0, 0, 512, 256); sg.fillStyle = "#3f9a3a"; sg.fillRect(40, 0, 26, 256); sg.fillRect(446, 0, 26, 256);
  sg.save(); sg.translate(256, 128); sg.rotate(-Math.PI / 2); sg.fillStyle = "#fff"; sg.font = `900 56px ${PISMO}`; sg.textAlign = "center"; sg.fillText("20KG", 0, 20); sg.restore();
  const vak = valec(0.15, 0.15, 0.62, mat("#ffffff", 0.75, { map: textura(sc) }), 36.75, 3.2, 0.15);
  vak.rotation.order = "YXZ"; vak.rotation.set(Math.PI / 2, 0.5, 0);
  [["#1b191a", 36.95, 5.35, 0.13], ["#d3202f", 36.62, 5.42, 0.11], ["#2456a6", 36.33, 5.45, 0.095]].forEach(([barva, x, y, r]) => {
    const m = mat(barva, 0.45, { metalness: 0.4 });
    na(new THREE.Mesh(koule, m), x, y, r * 0.93).scale.setScalar(r);
    na(new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, r * 0.16, 10, 24), m), x, y, r * 1.85);
  });

  const stred = new THREE.Vector3();
  let zalozene = 0, natoceni = 0, predtim = 0;
  return {
    ukaz(z) { postava.visible = z; },
    snimek(t, chodec) {
      if (!postava.visible) return;
      const dt = Math.min(0.05, t - predtim); predtim = t;
      const blizko = chodec && chodec[0] > 32.0 && chodec[0] < 37.2 && chodec[1] > 2.7 && chodec[1] < 5.7;   // jsi v kancelari
      // obcas si da ruce pres sebe jako na fotce; kdyz prijdes, podiva se na tebe
      const cil = blizko || (t % 16) > 10 ? 1 : 0;
      zalozene += Math.max(-dt * 2.2, Math.min(dt * 2.2, cil - zalozene));
      ruce(t, zalozene);
      let uhel = 0.3 * Math.sin(t * 0.5) * Math.max(0, Math.sin(t * 0.23)), sklon = 0.12 * (1 - zalozene);
      if (blizko) {
        stred.copy(zB(chodec[0], chodec[1], 1.7));
        postava.updateMatrixWorld(); postava.worldToLocal(stred).sub(hlava.position);
        uhel = Math.max(-1.3, Math.min(1.3, Math.atan2(-stred.z, stred.x)));
        sklon = Math.max(-0.45, Math.min(0.2, -Math.atan2(stred.y, Math.hypot(stred.x, stred.z))));
      }
      natoceni += (uhel - natoceni) * Math.min(1, dt * 6);
      hlava.rotation.set(0, Math.PI / 2 + natoceni, 0); hlava.rotateX(sklon);
      rec.visible = !!blizko;
      if (blizko) rec.material.map = hlasky[Math.floor(t / 4) % hlasky.length];
    },
  };
}
