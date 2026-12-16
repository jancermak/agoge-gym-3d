// Telefon a tablet: ovladani schovane v menu, pri prochazeni vyzva k otoceni, joystick pro chuzi vlevo,
// joystick pro rozhlizeni vpravo a tlacitko E.
export const jeMobil = matchMedia("(pointer: coarse)").matches && matchMedia("(hover: none)").matches;

const CSS = `
.mobil #panel { top:auto; max-height:62dvh; overflow-y:auto; background:#1b191af2; padding:12px 10px calc(70px + env(safe-area-inset-bottom)); }
.mobil:not(.menu) #panel { display:none !important; }
.mobil.chodi #panel, .mobil.chodi #m-lista, .mobil.chodi #napoveda, .mobil #b-chuze, .mobil #b-uprava, .mobil #b-grafika { display:none !important; }
.mobil input, .mobil button, .mobil select { font-size:16px; min-height:40px; }
.mobil #hlaska { display:none !important; }
#m-lista { position:fixed; left:0; right:0; bottom:calc(10px + env(safe-area-inset-bottom)); display:flex; gap:8px; justify-content:center; z-index:3; }
#m-lista button { min-height:46px; padding:8px 18px; background:var(--panel); }
#m-lista #m-jdi { background:var(--cervena); border-color:var(--cervena); font-weight:700; }
#m-ovladani { position:fixed; inset:0; z-index:3; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; }
#m-hled { right:calc(26px + env(safe-area-inset-right)); }
#m-joy { left:calc(26px + env(safe-area-inset-left)); }
.m-kriz { position:absolute; bottom:calc(22px + env(safe-area-inset-bottom)); width:128px; height:128px; border-radius:50%; background:#1b191a66; border:2px solid #ffffff55; }
.m-kriz span { position:absolute; left:0; right:0; top:-22px; text-align:center; font-size:12px; text-shadow:0 0 4px #000; pointer-events:none; }
.m-paka { pointer-events:none; position:absolute; left:36px; top:36px; width:52px; height:52px; border-radius:50%; background:#ffffffcc; }
#m-e, #m-ven { position:absolute; border-radius:50%; background:#1b191aaa; border:2px solid #ffffff55; color:#fff; touch-action:none; }
#m-e { right:calc(174px + env(safe-area-inset-right)); bottom:calc(28px + env(safe-area-inset-bottom)); width:68px; height:68px; font-size:26px !important; font-weight:700; }
#m-e.aktivni { background:var(--cervena); border-color:#fff; }
#m-ven { right:calc(26px + env(safe-area-inset-right)); top:calc(12px + env(safe-area-inset-top)); width:44px; height:44px; }
#m-popis { position:absolute; right:calc(174px + env(safe-area-inset-right)); bottom:calc(104px + env(safe-area-inset-bottom)); background:var(--panel); padding:6px 12px; border-radius:8px; }
#m-plocha { position:fixed; inset:0; z-index:6; background:#0d0c0df2; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; text-align:center; padding:24px; font-size:18px; line-height:1.6; }
#m-plocha ol { text-align:left; margin:0; }
#m-otoc { position:fixed; inset:0; z-index:4; background:#0d0c0df2; display:none; flex-direction:column; align-items:center; justify-content:center; gap:18px; text-align:center; padding:24px; font-size:19px; }
#m-otoc svg { width:110px; height:110px; animation:m-tocit 2.4s ease-in-out infinite; }
@keyframes m-tocit { 0%,20% { transform:rotate(0) } 60%,100% { transform:rotate(-90deg) } }
@media (orientation: portrait) { .mobil.chodi #m-otoc { display:flex; } }
`;

export function mobil({ chuze, vstup, konec, akce, camera }) {
  if (!jeMobil) return;
  document.body.classList.add("mobil");
  const styl = document.createElement("style"); styl.textContent = CSS; document.head.append(styl);
  const prvek = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); const e = d.firstChild; document.body.append(e); return e; };
  const lista = prvek(`<div id="m-lista"><button id="m-jdi">Procházet</button><button id="m-menu" aria-label="Menu" aria-expanded="false">☰ Menu</button></div>`);
  const ovl = prvek(`<div id="m-ovladani" hidden><div class="m-kriz" id="m-joy"><span>chůze</span><div class="m-paka"></div></div><div class="m-kriz" id="m-hled"><span>rozhlížení</span><div class="m-paka"></div></div><div id="m-popis" hidden></div>
    <button id="m-e" aria-label="Akce">E</button><button id="m-ven" aria-label="Ukončit procházení">✕</button></div>`);
  const otoc = prvek(`<div id="m-otoc"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.4"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 19h2"/></svg>
    <div>Otoč telefon na šířku</div><button id="m-zpet">Zpět</button></div>`);
  const q = (s) => lista.querySelector(s) || ovl.querySelector(s) || otoc.querySelector(s);
  const menu = (ano) => { document.body.classList.toggle("menu", ano); q("#m-menu").setAttribute("aria-expanded", ano); q("#m-menu").textContent = ano ? "✕ Zavřít" : "☰ Menu"; };
  q("#m-menu").onclick = () => menu(!document.body.classList.contains("menu"));
  q("#m-jdi").onclick = () => { menu(false); if (!zPlochy) naCelou(); vstup(); };
  q("#m-ven").onclick = q("#m-zpet").onclick = () => konec();
  // cela obrazovka: kde to prohlizec umi (Android, iPad), zapne se rovnou; iPhone to umi jen pres ikonu na plose
  const zPlochy = navigator.standalone || matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
  const naCelou = () => {
    const el = document.documentElement, zadost = el.requestFullscreen || el.webkitRequestFullscreen;
    if (zadost && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) { Promise.resolve(zadost.call(el)).catch(() => {}); return true; }
    return false;
  };
  if (!zPlochy) {
    const radek = document.createElement("div"); radek.className = "rada";
    const b = document.createElement("button"); b.textContent = "⛶ Celá obrazovka"; radek.append(b); document.querySelector("#panel").append(radek);
    b.onclick = () => {
      menu(false);
      if (naCelou()) return;
      const okno = prvek(`<div id="m-plocha"><b>Jak na celou obrazovku</b><ol><li>Ťukni na Sdílet <span aria-hidden="true">(čtverec se šipkou)</span></li>
        <li>Zvol „Přidat na plochu“</li><li>Otevři Agoge 3D z plochy</li></ol><button>Rozumím</button></div>`);
      okno.querySelector("button").onclick = () => okno.remove();
    };
  }
  // po vyberu pohledu menu zavrit
  document.querySelector("#r-pohledy").addEventListener("click", () => menu(false));

  // dva joysticky: vlevo chuze, vpravo hlava. Tazeni jinde po displeji taky rozhlizi.
  const tah = new Map();                                     // prst -> co ovlada
  const nakloneni = { x: 0, y: 0 };
  const paka = (joy, x, y) => { joy.querySelector(".m-paka").style.transform = `translate(${x * 38}px, ${y * 38}px)`; };
  const vychylka = (joy, e) => {
    const r = joy.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    paka(joy, x, y);
    return [x, y];
  };
  const chuzeJoy = q("#m-joy"), hledJoy = q("#m-hled");
  const rozhled = (dx, dy) => {
    chuze.uhelY -= dx;
    chuze.uhelX = Math.max(-1.4, Math.min(1.4, chuze.uhelX - dy));
  };
  const pohni = (e) => {
    const t = tah.get(e.pointerId);
    if (!t) return;
    if (t.co === "chuze") { const [x, y] = vychylka(chuzeJoy, e); chuze.joy = [x, -y]; }
    else if (t.co === "hlava") [nakloneni.x, nakloneni.y] = vychylka(hledJoy, e);
    else { rozhled((e.clientX - t.x) * 0.006, (e.clientY - t.y) * 0.005); t.x = e.clientX; t.y = e.clientY; }
  };
  const zvedni = (e) => {
    const t = tah.get(e.pointerId);
    if (!t) return;
    tah.delete(e.pointerId);
    if (t.co === "chuze") { chuze.joy = null; paka(chuzeJoy, 0, 0); }
    if (t.co === "hlava") { nakloneni.x = nakloneni.y = 0; paka(hledJoy, 0, 0); }
  };
  const pust = () => { tah.clear(); chuze.joy = null; nakloneni.x = nakloneni.y = 0; paka(chuzeJoy, 0, 0); paka(hledJoy, 0, 0); };
  ovl.addEventListener("pointerdown", (e) => {
    if (e.target.tagName === "BUTTON") return;
    e.preventDefault();
    const co = e.target === chuzeJoy ? "chuze" : e.target === hledJoy ? "hlava" : "tah";
    tah.set(e.pointerId, { co, x: e.clientX, y: e.clientY });
    ovl.setPointerCapture(e.pointerId);
    pohni(e);
  });
  ovl.addEventListener("pointermove", pohni);
  ovl.addEventListener("pointerup", zvedni); ovl.addEventListener("pointercancel", zvedni);
  // pravy joystick otaci hlavou plynule, dokud je vychyleny
  let minuly = performance.now();
  const otacej = (ted) => {
    const dt = Math.min(0.05, (ted - minuly) / 1000); minuly = ted;
    const krivka = (v) => v * Math.abs(v);                   // jemne u stredu, rychle na kraji
    if (chuze.aktivni && (nakloneni.x || nakloneni.y)) rozhled(krivka(nakloneni.x) * 2.6 * dt, krivka(nakloneni.y) * 1.7 * dt);
    requestAnimationFrame(otacej);
  };
  requestAnimationFrame(otacej);
  q("#m-e").addEventListener("pointerdown", (e) => { e.preventDefault(); akce(); });

  // stav: rezim prochazeni, napoveda u dveri, zaber na vysku
  const hlaska = document.querySelector("#hlaska");
  let chodil = false;
  setInterval(() => {
    if (chuze.aktivni !== chodil) {
      chodil = chuze.aktivni; pust(); menu(false);
      document.body.classList.toggle("chodi", chodil); ovl.hidden = !chodil;
    }
    const dvere = chodil && !hlaska.hidden;
    q("#m-e").classList.toggle("aktivni", dvere);
    q("#m-popis").hidden = !dvere;
    if (dvere) q("#m-popis").textContent = hlaska.textContent.replace("E: ", "");
    const zoom = chodil ? 1 : Math.min(1, Math.max(0.45, innerWidth / innerHeight / 1.3));    // na vysku ukazat cely model
    if (Math.abs(camera.zoom - zoom) > 0.01) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
  }, 120);
}
