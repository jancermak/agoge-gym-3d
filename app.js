import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { poloha, smer } from "./slunce.js";
import { pevne, stavba, obdelnik, kridlo, pohyb, volno, ROZMERY } from "./kolize.js";
import { stitkyDveri, cedulka, ledLogo, stinyPod } from "./vzhled.js";
import { figurky } from "./figurky.js";
import { materialy, okoli, kouty } from "./materialy.js";
import { majitel } from "./majitel.js";
import { detaily } from "./detaily.js";
import { polepy, oblicej } from "./polepy.js";
import { zvuky } from "./zvuky.js";
import { mobil, jeMobil } from "./mobil.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const $ = (s) => document.querySelector(s);
const stav = (t) => { $("#stav").textContent = t; };
const zB = (x, y, z = 0) => new THREE.Vector3(x, z, -y);       // Blender ma osu Z nahoru
const meze = (v, a, b) => Math.max(a, Math.min(b, v));
let klic;

async function nacti(jmeno, verze) {
  const r = await fetch(`data/${jmeno}.bin?v=${verze}`);
  if (!r.ok) throw new Error("Chybí soubor " + jmeno);
  const b = new Uint8Array(await r.arrayBuffer());
  const gz = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, klic, b.subarray(12));
  return new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
async function odemkni(heslo) {
  const info = await (await fetch("data/klic.json", { cache: "no-cache" })).json();
  const sul = Uint8Array.from(atob(info.sul), (c) => c.charCodeAt(0));
  const zaklad = await crypto.subtle.importKey("raw", new TextEncoder().encode(heslo.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  klic = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: sul, iterations: info.iterace, hash: "SHA-256" },
    zaklad, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await nacti("obsah.json", info.verze)));
}

const ULOZENE = "agoge-heslo";
$("#formular").addEventListener("submit", async (e) => {
  e.preventDefault();
  stav("Ověřuji heslo…");
  let obsah;
  try { obsah = await odemkni($("#heslo").value); }
  catch (err) {
    if (err.name === "OperationError") localStorage.removeItem(ULOZENE);
    stav(err.name === "OperationError" ? "Nesprávné heslo." : "Nepodařilo se načíst data."); return;
  }
  localStorage.setItem(ULOZENE, $("#heslo").value);   // v tomto prohlizeci uz se ptat nebude
  $("#formular button").disabled = true;
  try { stav("Načítám model…"); await spust(obsah); $("#brana").hidden = true; }
  catch (err) { console.error(err); stav("Model se nepodařilo zobrazit: " + err.message); $("#formular button").disabled = false; }
});

if (localStorage.getItem(ULOZENE)) { $("#heslo").value = localStorage.getItem(ULOZENE); $("#formular").requestSubmit(); }

async function spust(obsah) {
  const D = obsah.dispozice, K = D.konstanty;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, jeMobil ? 1.25 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.body.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbcd8f0);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 300);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  });
  const stiny = () => { renderer.shadowMap.needsUpdate = true; };

  // ---------- model ----------
  const gltf = await new GLTFLoader().parseAsync(await nacti("model.glb", obsah.verze), "");
  scene.add(gltf.scene);
  materialy(gltf.scene);
  okoli(renderer, scene);
  kouty(scene, D, zB);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const sklo = o.material.name === "Sklo";
    o.castShadow = !sklo && !["Zarivka", "Displej"].includes(o.material.name);
    o.receiveShadow = true;
  });
  const skupina = (p) => gltf.scene.children.filter((o) => o.name.startsWith(p));
  const dvere = skupina("door_"), vybaveni = skupina("eq_"), svitidla = skupina("svit_"), volitelne = skupina("vr_"), lide = skupina("os_");
  const strop = [...skupina("st_strop"), ...skupina("st_hlavice")];
  // LED loga u recepce; staticke postavy z Blenderu nahradi animovane
  const led = [];
  gltf.scene.traverse((o) => { if (o.isMesh && /^st_logo_[12]$/.test(o.name)) led.push(o); });
  lide.forEach((o) => o.removeFromParent());
  // nehybne casti sloucit podle materialu = mene vykreslovacich volani (plynulost)
  function sluc(objekty, jmeno) {
    const podle = new Map(), cil = new THREE.Group();
    cil.name = jmeno;
    gltf.scene.updateMatrixWorld(true);
    for (const o of objekty) {
      o.traverse((m) => {
        if (!m.isMesh) return;
        const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
        for (const a of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(a)) g.deleteAttribute(a);
        const k = m.material.uuid + Object.keys(g.attributes).sort() + !!g.index;
        if (!podle.has(k)) podle.set(k, { mat: m.material, cast: m.castShadow, g: [] });
        podle.get(k).g.push(g);
      });
    }
    for (const { mat, cast, g } of podle.values()) {
      const m = new THREE.Mesh(mergeGeometries(g), mat);
      m.castShadow = cast; m.receiveShadow = true; cil.add(m);
    }
    objekty.forEach((o) => o.removeFromParent());
    gltf.scene.add(cil);
    return cil;
  }
  const zlaby = skupina("st_zlaby");   // kabelove zlaby pod stropem, v pohledu shora prekazi
  sluc(gltf.scene.children.filter((o) => o.name.startsWith("st_") && !strop.includes(o) && !zlaby.includes(o) && !led.includes(o)), "st_slouceno");
  const svitidlaVse = sluc(svitidla, "svit_slouceno");
  const jmenoId = (o) => o.name.slice(5);
  for (const o of dvere) o.userData.zaklad = o.quaternion.clone();
  for (const o of vybaveni) {
    o.userData.typ = o.name.slice(3).replace(/_?\d+$/, "");
    const v = D.vybaveni.filter((e) => e.typ === o.userData.typ)
      .sort((a, b) => zB(...a.p).distanceTo(o.position) - zB(...b.p).distanceTo(o.position))[0];
    o.userData.rot = v ? v.rot : 0;
    o.userData.puvodni = { poz: o.position.clone(), q: o.quaternion.clone(), rot: o.userData.rot };
  }
  volitelne.forEach((o) => { o.visible = false; });
  led.forEach(ledLogo);
  stitkyDveri(dvere, D);
  stinyPod(vybaveni, ROZMERY);
  cedulka(scene, "AGOGE SHOP", zB(34.6, 5.79, 2.78), Math.PI, 1.5);
  [["PROTEIN", 35.6, 2.13], ["PROTEIN", 33.6, 2.13], ["KREATIN A VITAMINY", 33.8, 1.58], ["ŠEJKRY", 35.85, 1.58],
   ["TYČINKY", 33.3, 1.03], ["TRIČKA", 34.9, 1.03], ["PITÍ", 36.1, 1.03]].forEach(([t, x, z]) => cedulka(scene, t, zB(x, 6.08, z), Math.PI, 0.45));
  cedulka(scene, "PROSÍM, ZUJTE SE", zB(38.65, 16.9, 2.05), 0, 1.7);
  const obr = JSON.parse(new TextDecoder().decode(await nacti("foto.json", obsah.verze)));
  await polepy(scene, zB, obr);
  const ziveDetaily = detaily(scene, D, zB, gltf.scene, vybaveni);
  const postavy = figurky(scene, D, vybaveni);
  const jan = await majitel(scene, D, zB, obr, await oblicej(obr));
  cedulka(scene, "JAN JIRKAL, MAJITEL", zB(33.89, 4.2, 0.64), -Math.PI / 2, 0.9);
  // bublinky nad zachodem a sprchou
  const bublina = (text, p) => { const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.beginPath(); x.roundRect(4, 4, 504, 120, 50); x.fill();
    x.fillStyle = "#1b191a"; x.font = "700 52px -apple-system, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 256, 66);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false })); s.material.map.colorSpace = THREE.SRGBColorSpace;
    s.scale.set(0.9, 0.225, 1); s.position.copy(p); s.raycast = () => {}; scene.add(s); return s; };
  const bubliny = [
    { s: bublina("", zB(11.66, 14.95, 2.35)), texty: ["Obsazeno!", "Ještě 5 minut…", "Kdo vzal papír?!"] },
    { s: bublina("", zB(11.72, 13.7, 2.5)), texty: ["♪ Eye of the tiger ♪", "Au, ledová!", "♪ la la laaa ♪"], u: [11.72, 12.9] },
    { s: bublina("", zB(22.3, 13.7, 2.5)), texty: ["♪ la la laaa ♪", "Kde mám šampon?", "Ještě minutku!"], u: [22.3, 12.9] },
  ];
  const texturaBubliny = (text) => { const t = bublina(text, new THREE.Vector3()); scene.remove(t); return t.material.map; };
  bubliny.forEach((b) => { b.mapy = b.texty.map(texturaBubliny); b.s.material.map = b.mapy[0]; });
  const zavri = texturaBubliny("Hej, zavři dveře!");

  // ---------- svetla a slunce ----------
  const nebe = new THREE.HemisphereLight(0xfff8ee, 0x6d665c, 1);
  const slunce = new THREE.DirectionalLight(0xffffff, 3);
  slunce.castShadow = true;
  slunce.shadow.mapSize.setScalar(jeMobil ? 2048 : 4096);
  Object.assign(slunce.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
  slunce.shadow.bias = -0.0005; slunce.shadow.normalBias = 0.03;
  slunce.target.position.set(20, 0, -8.6);
  scene.add(nebe, slunce, slunce.target);
  const lampy = [];
  for (const x of [6, 20, 34]) for (const y of [4, 13]) {
    const l = new THREE.PointLight(0xfff1d6, 0, 14);
    l.position.copy(zB(x, y, 4.0)); scene.add(l); lampy.push(l);
  }
  let zarivka = null;
  gltf.scene.traverse((o) => { if (o.isMesh && o.material.name === "Zarivka") zarivka = o.material; });
  const cas = { mesic: new Date().getMonth() + 1, hodina: 14, svetla: null, hraje: false };
  const barvy = { noc: new THREE.Color(0x0b1020), svit: new THREE.Color(0xe8a070), den: new THREE.Color(0xbcd8f0) };
  function nastavCas() {
    const p = poloha(cas.mesic, 21, cas.hodina, D.poloha.lat, D.poloha.lon);
    const s = smer(p.vyska, p.azimut, D.poloha.azimut_osy_x);
    slunce.position.set(20 + s[0] * 60, s[1] * 60, -8.6 + s[2] * 60);
    slunce.intensity = 3 * meze(p.vyska / 20, 0, 1);
    slunce.color.set(p.vyska < 10 ? 0xffb070 : 0xfff4e5);
    const den = meze((p.vyska + 6) / 30, 0, 1);
    const zapnuto = cas.svetla ?? true;
    nebe.intensity = 0.15 + 0.7 * den + (zapnuto ? 0.35 : 0);
    scene.environmentIntensity = 0.15 + 0.45 * den + (zapnuto ? 0.4 : 0);
    if (p.vyska < 0) scene.background.copy(barvy.noc).lerp(barvy.svit, meze((p.vyska + 8) / 8, 0, 1));
    else scene.background.copy(barvy.svit).lerp(barvy.den, meze(p.vyska / 15, 0, 1));
    const zap = cas.svetla ?? true;          // v gymu se sviti, dokud to uzivatel nevypne
    lampy.forEach((l) => { l.intensity = zap ? 24 : 0; });
    if (zarivka) zarivka.emissiveIntensity = zap ? 2 : 0.05;
    $("#b-svetla").classList.toggle("aktivni", zap);
    const h = Math.floor(cas.hodina), m = Math.round((cas.hodina - h) * 60);
    $("#hodina-text").textContent = `${h}:${String(m).padStart(2, "0")}`;
    $("#hodina").value = cas.hodina;
    stiny();
  }
  const svetlaPrepni = () => { cas.svetla = !$("#b-svetla").classList.contains("aktivni"); nastavCas(); };

  // ---------- panel ----------
  const tlacitko = (rada, text, fn, id) => {
    const b = document.createElement("button");
    b.textContent = text; b.onclick = () => { fn(b); b.blur(); }; if (id) b.id = id;
    $(rada).append(b); return b;
  };
  const prepinac = (rada, text, zapnuto, fn) => {
    const l = document.createElement("label"), i = document.createElement("input");
    i.type = "checkbox"; i.checked = zapnuto; i.onchange = () => { fn(i.checked); i.blur(); };
    l.append(i, text); $(rada).append(l);
  };
  const prvek = (rada, html) => { const s = document.createElement("span"); s.innerHTML = html; $(rada).append(s); return s; };

  let prejezd = null;
  function pohled(v, hned) {
    const cil = { poz: zB(...v.poz), cil: zB(...v.cil), fov: v.fov };
    prejezd = { z: { poz: camera.position.clone(), cil: controls.target.clone(), fov: camera.fov }, do: cil, t: hned ? 1 : 0 };
    bezStropu(v.bez_stropu);
  }
  function bezStropu(ano) {
    strop.forEach((s) => s.traverse((o) => { if (o.isMesh) { o.material.colorWrite = !ano; o.material.depthWrite = !ano; } }));
    svitidlaVse.visible = !ano;
    zlaby.forEach((o) => { o.visible = !ano; });
    // pohled "do domecku": strop nestini a prostor je svetlejsi
    strop.forEach((s) => s.traverse((o) => { if (o.isMesh) o.castShadow = !ano; }));
    renderer.toneMappingExposure = ano ? 1.15 : 1;
    stiny();
  }
  D.pohledy.forEach((v) => tlacitko("#r-pohledy", v.nazev, () => { if (chuze.aktivni) konec(); pohled(v); }));

  tlacitko("#r-nastroje", "Procházet (Tab)", () => vstup(), "b-chuze").classList.add("aktivni");
  prvek("#r-nastroje", `<input id="hodina" type="range" min="5" max="22" step="0.25" aria-label="Hodina"><b id="hodina-text"></b>
    <select id="mesic" aria-label="Měsíc"></select>`);
  const mesice = [[cas.mesic, "dnešní měsíc"], [3, "březen"], [6, "červen"], [9, "září"], [12, "prosinec"]];
  mesice.forEach(([m, t]) => $("#mesic").add(new Option(t, m)));
  $("#hodina").oninput = (e) => { cas.hodina = +e.target.value; cas.hraje = false; nastavCas(); };
  $("#mesic").onchange = (e) => { cas.mesic = +e.target.value; nastavCas(); e.target.blur(); };
  tlacitko("#r-nastroje", "▶ Den", () => { cas.hraje = !cas.hraje; if (cas.hraje) cas.hodina = 6; });
  tlacitko("#r-nastroje", "Světla (L)", svetlaPrepni, "b-svetla");
  tlacitko("#r-nastroje", "Měřit (M)", () => mereniPrepni(), "b-mereni");
  tlacitko("#r-nastroje", "Smazat měření", () => smazMereni());
  const zvuk = zvuky(D);
  tlacitko("#r-nastroje", "Zvuk", (b) => b.classList.toggle("aktivni", zvuk.prepni()));
  tlacitko("#r-nastroje", "Hudba", (b) => b.classList.toggle("aktivni", zvuk.hudba()));
  tlacitko("#r-nastroje", "Upravit rozmístění", (b) => upravaPrepni(b), "b-uprava");
  prepinac("#r-nastroje", "Lidé", true, (z) => { postavy.ukaz(z); jan.ukaz(z); bubliny.forEach((b) => { b.s.visible = z; }); });
  prepinac("#r-nastroje", "Prvky současného gymu", false, (z) => { volitelne.forEach((o) => { o.visible = z; }); stiny(); });
  tlacitko("#r-nastroje", "Zapomenout heslo", () => { localStorage.removeItem(ULOZENE); location.reload(); });
  // grafika: kdyz by se prochazeni trhalo, samo se snizi rozliseni
  const rozliseni = [Math.min(devicePixelRatio, 1.6), Math.min(devicePixelRatio, 1.25), 1, 0.8];
  let stupen = 0, pomale = 0, rucne = false;
  const nastavStupen = (n) => { stupen = n; renderer.setPixelRatio(rozliseni[n]); renderer.setSize(innerWidth, innerHeight); $("#b-grafika").textContent = `Grafika: ${["nejlepší", "vysoká", "střední", "úsporná"][n]} (G)`; };
  const grafikaPrepni = () => { rucne = true; nastavStupen((stupen + 1) % rozliseni.length); };
  tlacitko("#r-nastroje", "Grafika: nejlepší (G)", grafikaPrepni, "b-grafika");
  let popisky = false;
  prepinac("#r-nastroje", "Popisky místností", false, (z) => { popisky = z; if (!z) stitky.forEach((s) => { s.el.hidden = true; }); });
  const stitky = D.mistnosti.map((m) => {
    const el = document.createElement("div");
    el.className = "stitek"; el.hidden = true; el.textContent = `${m.id} ${m.nazev}, ${String(m.plocha).replace(".", ",")} m²`;
    $("#stitky").append(el);
    return { el, p: zB((m.r[0] + m.r[2]) / 2, (m.r[1] + m.r[3]) / 2, 1.2) };
  });

  // ---------- prochazeni ----------
  const chuze = { aktivni: false, x: D.start.p[0], y: D.start.p[1], uhelY: 0, uhelX: 0, krok: 0, zamek: false, vyska: 0, vz: 0 };
  const smerStartu = D.start.uhel * Math.PI / 180;   // uhel od osy +X v pudorysu
  chuze.uhelY = smerStartu - Math.PI / 2;
  const klavesy = new Set();
  const stavDveri = Object.fromEntries(D.dvere.map((d) => [d.id, { t: 0, cil: 0 }]));
  const pevneBoxy = pevne(D);       // pro upravy rozmisteni
  const boxy = stavba(D);           // pri prochazeni: stroje, nabytek i lidi jdou projit
  const usecky = () => D.dvere.filter((d) => stavDveri[d.id].t === 0).map((d) => kridlo(d, 0));   // brani jen zavrene dvere

  function vstup() {
    if (chuze.aktivni) return konec();
    upravaKonec();
    chuze.aktivni = true; prejezd = null; controls.enabled = false; klavesy.clear();
    bezStropu(false);
    $("#b-chuze").textContent = "Ukončit (Esc)";
    $("#kriz").hidden = false; $("#napoveda").hidden = false; $("#panel").hidden = true;
    $("#napoveda").innerHTML = "<b>WASD</b> chůze · <b>Shift</b> běh · <b>mezerník</b> skok · <b>E</b> dveře<br><b>L</b> světla · <b>M</b> měření · <b>H</b> nápověda · <b>Esc</b> zpět";
    camera.fov = 75; camera.updateProjectionMatrix();
    // bez zamceni kurzoru se rozhlizi tazenim mysi
    if (!jeMobil) renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
  }
  function konec() {
    if (!chuze.aktivni) return;
    chuze.aktivni = false; controls.enabled = true;
    if (document.pointerLockElement) document.exitPointerLock();
    $("#b-chuze").textContent = "Procházet (Tab)";
    $("#kriz").hidden = true; $("#napoveda").hidden = true; $("#hlaska").hidden = true; $("#panel").hidden = false;
    const p = camera.position.clone(), d = camera.getWorldDirection(new THREE.Vector3());
    controls.target.copy(p).addScaledVector(d, 4);
  }
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement) chuze.zamek = true;
    else if (chuze.zamek) { chuze.zamek = false; konec(); }
  });
  let tazeni = null;
  addEventListener("pointermove", (e) => {
    if (jeMobil || !chuze.aktivni || (!document.pointerLockElement && !(e.buttons & 1))) return;
    chuze.uhelY -= e.movementX * 0.002;
    chuze.uhelX = meze(chuze.uhelX - e.movementY * 0.002, -1.4, 1.4);
  });

  function dvereVDohledu() {
    const f = [-Math.sin(chuze.uhelY), Math.cos(chuze.uhelY)];
    let nej = null, nejD = 1.8;
    for (const d of D.dvere) {
      const k = kridlo(d, stavDveri[d.id].t), sx = (k[0] + k[2]) / 2 - chuze.x, sy = (k[1] + k[3]) / 2 - chuze.y;
      const l = Math.hypot(sx, sy);
      if (l < nejD && (sx * f[0] + sy * f[1]) / (l || 1) > 0.7) { nej = d; nejD = l; }
    }
    return nej;
  }
  function akce() {
    const d = dvereVDohledu();
    if (!d || d.zamceno) return;
    stavDveri[d.id].cil = stavDveri[d.id].cil ? 0 : 1;
    zvuk.dvere(false);
  }
  function animujDvere(dt) {
    for (const o of dvere) {
      const id = jmenoId(o), s = stavDveri[id], d = D.dvere.find((e) => e.id === id);
      if (!s || s.t === s.cil) continue;
      const t = s.cil > s.t ? Math.min(s.cil, s.t + dt * 2) : Math.max(s.cil, s.t - dt * 2);
      if (chuze.aktivni && t === 0 && !volno(chuze.x, chuze.y, [], [kridlo(d, 0)])) continue;   // ve dverich se nezavrou na cloveka
      s.t = t;
      o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.otevrit * t * Math.PI / 180).multiply(o.userData.zaklad);
      if (t === 0) zvuk.dvere(true);
      stiny();
    }
  }
  function krokChuze(dt) {
    const v = (klavesy.has("ShiftLeft") || klavesy.has("ShiftRight") ? 4.0 : 1.6) * dt;
    const je = (...k) => k.some((c) => klavesy.has(c)) ? 1 : 0;
    const vpred = je("KeyW", "ArrowUp") - je("KeyS", "ArrowDown"), vpravo = je("KeyD", "ArrowRight") - je("KeyA", "ArrowLeft");
    const [jx, jy] = chuze.joy || [0, 0];                      // joystick na telefonu
    if (vpred || vpravo || jx || jy) {
      const f = [-Math.sin(chuze.uhelY), Math.cos(chuze.uhelY)], r = [Math.cos(chuze.uhelY), Math.sin(chuze.uhelY)];
      const n = Math.hypot(vpred, vpravo) || 1;
      const vx = vpravo / n + jx * 1.6, vy = vpred / n + jy * 1.6;
      const [x, y] = pohyb(chuze.x, chuze.y, (f[0] * vy + r[0] * vx) * v, (f[1] * vy + r[1] * vx) * v, boxy, usecky());
      chuze.krok += Math.hypot(x - chuze.x, y - chuze.y);
      chuze.x = x; chuze.y = y;
      if (chuze.krok > (v / dt > 2 ? 1.1 : 0.7)) { chuze.krok = 0; zvuk.krok(chuze.x, chuze.y); }
    }
    if (chuze.vyska > 0 || chuze.vz > 0) {                  // skok: gravitace
      chuze.vz -= 9.81 * dt; chuze.vyska += chuze.vz * dt;
      if (chuze.vyska <= 0) { chuze.vyska = 0; chuze.vz = 0; zvuk.krok(chuze.x, chuze.y); }
    }
    camera.position.copy(zB(chuze.x, chuze.y, K.OCI + chuze.vyska));
    camera.rotation.set(chuze.uhelX, chuze.uhelY, 0, "YXZ");
    const d = dvereVDohledu();
    $("#hlaska").hidden = !d;
    if (d) $("#hlaska").textContent = d.zamceno ? "Zamčeno" : stavDveri[d.id].cil ? "E: zavřít" : "E: otevřít";
  }

  addEventListener("keydown", (e) => {
    if (e.code === "Tab") { e.preventDefault(); vstup(); return; }
    if (e.code === "Escape") { konec(); return; }
    if (e.code === "Space" && chuze.aktivni) { e.preventDefault(); if (chuze.vyska === 0 && !e.repeat) chuze.vz = 3.3; }
    if (e.code === "KeyL") svetlaPrepni();
    if (e.code === "KeyG") grafikaPrepni();
    if (e.code === "KeyM") mereniPrepni();
    if (e.code === "KeyF") $("#fps").hidden = !$("#fps").hidden;
    if (e.code === "KeyH" && chuze.aktivni) $("#napoveda").hidden = !$("#napoveda").hidden;
    if (e.code === "KeyE" && chuze.aktivni) akce();
    if (e.code === "KeyR" && uprava.vybrany) otoc(uprava.vybrany);
    klavesy.add(e.code);
  });
  addEventListener("keyup", (e) => klavesy.delete(e.code));
  addEventListener("blur", () => klavesy.clear());

  // ---------- mereni ----------
  const ray = new THREE.Raycaster();
  const mereni = { zap: false, a: null, skupina: new THREE.Group(), stitky: [] };
  scene.add(mereni.skupina);
  const cervena = new THREE.MeshBasicMaterial({ color: 0xff2a3f, depthTest: false });
  function bod(p) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), cervena);
    k.position.copy(p); k.renderOrder = 10; mereni.skupina.add(k);
  }
  function mereniPrepni() { mereni.zap = !mereni.zap; mereni.a = null; $("#b-mereni").classList.toggle("aktivni", mereni.zap); }
  function smazMereni() { mereni.skupina.clear(); mereni.stitky.forEach((s) => s.el.remove()); mereni.stitky = []; mereni.a = null; }
  const viditelny = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function zasah(ndc, co) {
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(co, true).find((h) => viditelny(h.object) && h.object.material.name !== "Sklo" && h.object.material.colorWrite);
  }
  function mer(ndc, vodorovne) {
    const h = zasah(ndc, [gltf.scene]);
    if (!h) return;
    const p = h.point.clone();
    if (!mereni.a) { mereni.a = p; bod(p); return; }
    if (vodorovne) p.y = mereni.a.y;
    const cara = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mereni.a, p]), new THREE.LineBasicMaterial({ color: 0xff2a3f, depthTest: false }));
    cara.renderOrder = 10; mereni.skupina.add(cara); bod(p);
    const el = document.createElement("div"), m = (v) => v.toFixed(2).replace(".", ",");
    el.className = "stitek"; el.innerHTML = `<b>${m(mereni.a.distanceTo(p))} m</b><br>vodorovně ${m(Math.hypot(p.x - mereni.a.x, p.z - mereni.a.z))} m`;
    $("#stitky").append(el);
    mereni.stitky.push({ el, p: mereni.a.clone().add(p).multiplyScalar(0.5) });
    mereni.a = null;
  }

  // ---------- upravy rozmisteni ----------
  const uprava = { zap: false, vybrany: null, tahne: false };
  const ram = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }));
  ram.rotation.x = -Math.PI / 2; ram.visible = false; scene.add(ram);
  const KLIC = "agoge-varianta-";
  function obdelnikVybaveni(o) {
    return o.userData.typ === "platforma" ? [o.position.x - 1, -o.position.z - 1, o.position.x + 1, -o.position.z + 1]
      : obdelnik(o.position.x, -o.position.z, o.userData.rot, o.userData.typ);
  }
  function ukazRam() {
    const o = uprava.vybrany;
    ram.visible = !!o;
    if (!o) return;
    const a = obdelnikVybaveni(o);
    const kriz = (b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const jine = vybaveni.filter((j) => j !== o && !["platforma", o.userData.typ === "platforma" ? "lavice_osa" : ""].includes(j.userData.typ));
    const kolize = pevneBoxy.some(kriz) || (o.userData.typ !== "platforma" && jine.some((j) => kriz(obdelnikVybaveni(j))));
    ram.material.color.set(kolize ? 0xff2a3f : 0x40c060);
    ram.scale.set(a[2] - a[0], a[3] - a[1], 1);
    ram.position.copy(zB((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, 0.06));
  }
  const spolu = (o) => o.userData.typ !== "platforma" ? []
    : vybaveni.filter((j) => j.userData.typ === "lavice_osa" && Math.hypot(j.position.x - o.position.x, j.position.z - o.position.z) < 0.3);
  function zmena() { ukazRam(); stiny(); }
  function otoc(o) {
    for (const k of [o, ...spolu(o)]) { k.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.PI / 12); k.userData.rot = (k.userData.rot + 15) % 360; }
    zmena();
  }
  function upravaPrepni(b) {
    if (uprava.zap) return upravaKonec();
    uprava.zap = true; b.classList.add("aktivni"); $("#r-rozmisteni").hidden = false;
    pohled(D.pohledy.find((v) => v.nazev === "Shora"));
    $("#napoveda").hidden = false; $("#napoveda").innerHTML = "Táhni stroj myší · <b>R</b> otočí o 15° · červeně = překáží";
  }
  function upravaKonec() {
    uprava.zap = false; uprava.vybrany = null; uprava.tahne = false; controls.enabled = !chuze.aktivni;
    $("#b-uprava").classList.remove("aktivni"); $("#r-rozmisteni").hidden = true; $("#napoveda").hidden = true; ukazRam();
  }
  const data = () => Object.fromEntries(vybaveni.map((o) => [o.name, [o.position.x, o.position.z, o.quaternion.toArray(), o.userData.rot]]));
  function pouzij(v) {
    for (const o of vybaveni) {
      const z = v?.[o.name];
      if (z) { o.position.x = z[0]; o.position.z = z[1]; o.quaternion.fromArray(z[2]); o.userData.rot = z[3]; }
      else { o.position.copy(o.userData.puvodni.poz); o.quaternion.copy(o.userData.puvodni.q); o.userData.rot = o.userData.puvodni.rot; }
    }
    zmena();
  }
  const seznam = document.createElement("select");
  function obnovSeznam() {
    seznam.length = 0; seznam.add(new Option("Uložené varianty…", ""));
    Object.keys(localStorage).filter((k) => k.startsWith(KLIC)).sort().forEach((k) => seznam.add(new Option(k.slice(KLIC.length), k)));
  }
  obnovSeznam(); $("#r-rozmisteni").append(seznam);
  seznam.onchange = () => { if (seznam.value) pouzij(JSON.parse(localStorage[seznam.value])); };
  tlacitko("#r-rozmisteni", "Uložit variantu", () => {
    const n = prompt("Název varianty:");
    if (n) { localStorage[KLIC + n] = JSON.stringify(data()); obnovSeznam(); seznam.value = KLIC + n; }
  });
  tlacitko("#r-rozmisteni", "Obnovit původní", () => { pouzij(null); seznam.value = ""; });
  tlacitko("#r-rozmisteni", "Stáhnout JSON", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data())], { type: "application/json" }));
    a.download = "agoge-rozmisteni.json"; a.click();
  });
  const soubor = document.createElement("input");
  soubor.type = "file"; soubor.accept = ".json";
  soubor.onchange = async () => { if (soubor.files[0]) pouzij(JSON.parse(await soubor.files[0].text())); };
  tlacitko("#r-rozmisteni", "Nahrát JSON", () => soubor.click());

  // ---------- mys ----------
  const ndc = (e) => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  const podlaha = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  renderer.domElement.addEventListener("pointerdown", (e) => {
    tazeni = [e.clientX, e.clientY];
    if (!uprava.zap) return;
    const h = zasah(ndc(e), vybaveni);
    let o = h?.object;
    while (o && !vybaveni.includes(o)) o = o.parent;
    uprava.vybrany = o || null;
    if (o) {
      ray.setFromCamera(ndc(e), camera);
      const p = ray.ray.intersectPlane(podlaha, new THREE.Vector3());
      uprava.posun = o.position.clone().sub(p); uprava.tahne = true; controls.enabled = false;
    }
    ukazRam();
  });
  addEventListener("pointermove", (e) => {
    if (!uprava.tahne) return;
    ray.setFromCamera(ndc(e), camera);
    const p = ray.ray.intersectPlane(podlaha, new THREE.Vector3());
    if (!p) return;
    const o = uprava.vybrany, pary = spolu(o), krok = (v) => Math.round(v * 20) / 20;
    const dx = krok(p.x + uprava.posun.x) - o.position.x, dz = krok(p.z + uprava.posun.z) - o.position.z;
    for (const k of [o, ...pary]) { k.position.x += dx; k.position.z += dz; }
    zmena();
  });
  addEventListener("pointerup", (e) => {
    if (uprava.tahne) { uprava.tahne = false; controls.enabled = true; return; }
    if (!mereni.zap || e.target !== renderer.domElement || !tazeni) return;
    if (chuze.aktivni) mer(new THREE.Vector2(0, 0), e.shiftKey);
    else if (Math.hypot(e.clientX - tazeni[0], e.clientY - tazeni[1]) <= 5) mer(ndc(e), e.shiftKey);
  });

  // ---------- smycka ----------
  nastavCas();
  pohled(D.pohledy.find((v) => v.nazev === "Axonometrie"), true);
  $("#panel").hidden = false;
  let minule = performance.now(), snimky = 0, odkdy = minule;
  const v = new THREE.Vector3();
  function popisek(s) {
    v.copy(s.p).project(camera);
    s.el.hidden = v.z > 1;
    s.el.style.left = (v.x + 1) / 2 * innerWidth + "px";
    s.el.style.top = (1 - v.y) / 2 * innerHeight + "px";
  }
  renderer.setAnimationLoop((ted) => {
    const dt = meze((ted - minule) / 1000, 0, 0.05); minule = ted;
    if (cas.hraje) { cas.hodina = Math.min(21, cas.hodina + dt * 0.5); if (cas.hodina >= 21) cas.hraje = false; nastavCas(); }
    animujDvere(dt);
    postavy.snimek(ted / 1000);
    jan.snimek(ted / 1000, chuze.aktivni ? [chuze.x, chuze.y] : null);
    ziveDetaily.snimek(ted / 1000);
    if (chuze.aktivni) zvuk.misto(chuze.x, chuze.y);
    bubliny.forEach((b, i) => {
      const blizko = b.u && chuze.aktivni && Math.hypot(chuze.x - b.u[0], chuze.y - b.u[1]) < 1.6;
      b.s.material.map = blizko ? zavri : b.mapy[(Math.floor(ted / 3500) + i) % b.mapy.length];
    });
    if (chuze.aktivni) krokChuze(dt);
    else {
      if (prejezd) {
        prejezd.t = Math.min(1, prejezd.t + dt / 0.8);
        const t = prejezd.t * prejezd.t * (3 - 2 * prejezd.t);
        camera.position.lerpVectors(prejezd.z.poz, prejezd.do.poz, t);
        controls.target.lerpVectors(prejezd.z.cil, prejezd.do.cil, t);
        camera.fov = prejezd.z.fov + (prejezd.do.fov - prejezd.z.fov) * t;
        camera.updateProjectionMatrix();
        if (prejezd.t === 1) prejezd = null;
      }
      controls.update();
    }
    renderer.render(scene, camera);
    if (popisky) stitky.forEach(popisek);
    mereni.stitky.forEach(popisek);
    snimky++;
    if (ted - odkdy > 500) {
      $("#fps").textContent = `${Math.round(snimky * 1000 / (ted - odkdy))} fps · ${renderer.info.render.calls} volání · ${renderer.info.render.triangles} troj.`;
      const fps = snimky * 1000 / (ted - odkdy);
      pomale = fps < 45 && fps > 8 && !document.hidden && ted > 6000 ? pomale + 1 : 0;
      if (!rucne && pomale >= 6 && stupen < rozliseni.length - 1) { nastavStupen(stupen + 1); pomale = 0; }
      snimky = 0; odkdy = ted;
    }
  });
  mobil({ chuze, vstup, konec, akce, camera });
  window.__agoge = { scene, chuze, cas, nastavCas, stavDveri, camera, renderer, vybaveni, dvere };   // pro zkouseni
}
