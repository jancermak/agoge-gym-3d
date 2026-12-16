// Kolize pro rezim prochazeni. Vse v souradnicich Blenderu (metry, pohled shora: x, y). HOTOVE A ODZKOUSENE.
// three.js pozice -> Blender: x = pos.x, y = -pos.z
export const R = 0.18;   // polomer postavy

// pudorysne rozmery vybaveni: [delka ve smeru pohledu uzivatele, sirka]
export const ROZMERY = { airbike: [1.3, 0.65], skierg: [1.25, 0.6], veslo: [2.44, 0.61], pas: [2.1, 0.9],
  lavice_osa: [1.3, 0.5], lavice: [1.3, 0.5], platforma: [0, 0] };   // platforma = da se na ni vstoupit

export function obdelnik(x, y, rot, typ) {
  const [d, s] = ROZMERY[typ];
  const pricne = Math.abs(Math.sin(rot * Math.PI / 180)) > 0.7;
  const w = pricne ? s : d, h = pricne ? d : s;
  return [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
}

// stavba: jen steny, pilire, fasada, sloupy a mezistenky. Jen o tohle se zastavi postava pri prochazeni.
export function stavba(D) {
  const b = [];
  for (const w of D.steny) b.push(w.r);
  for (const p of D.pilire) b.push(p);
  for (const f of D.pole_fasady) b.push(f.r);
  const h = D.konstanty.SLOUP_D / 2;
  for (const [x, y] of D.sloupy) b.push([x - h, y - h, x + h, y + h]);
  for (const m of D.mezistenky) b.push(m);
  return b;
}

// vsechny pevne veci krome presouvatelneho vybaveni (pro upravy rozmisteni: hlasi prekryv)
export function pevne(D) {
  const b = stavba(D);
  for (const s of D.skrinky) b.push(s.r);
  for (const l of D.lavicky_satna) b.push(l);
  for (const o of D.wc) b.push([o.p[0] - 0.2, o.p[1] - 0.35, o.p[0] + 0.2, o.p[1] + 0.35]);
  for (const g of D.rigy) for (const x of g.stojny_x) for (const y of [g.r[1], g.r[3]]) b.push([x - 0.05, y - 0.05, x + 0.05, y + 0.05]);
  b.push(D.regal.r, D.recepce_pult, D.lavice_kancelar, D.kancelar_stul, D.kancelar_police);
  for (const [x, y] of D.stolky) b.push([x - 0.4, y - 0.4, x + 0.4, y + 0.4]);
  return b;
}

// usecka kridla dveri pri otevreni t (0 = zavreno, 1 = otevreno)
export function kridlo(d, t) {
  const a = (d.zavreno + d.otevrit * t) * Math.PI / 180;
  return [d.pant[0], d.pant[1], d.pant[0] + d.s * Math.cos(a), d.pant[1] + d.s * Math.sin(a)];
}

function doUsecky(px, py, [ax, ay, bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export function volno(x, y, boxy, usecky, r = R) {
  for (const [x0, y0, x1, y1] of boxy) {
    const nx = Math.max(x0, Math.min(x, x1)), ny = Math.max(y0, Math.min(y, y1));
    if ((x - nx) ** 2 + (y - ny) ** 2 < r * r) return false;
  }
  for (const u of usecky) if (doUsecky(x, y, u) < r + 0.02) return false;
  return true;
}

// posune bod [x,y] o [dx,dy]. Narazi-li, odtlaci se kolmo od prekazky, takze klouze po stene
// a kolem rohu (zarubne) se sveze do otvoru dveri, misto aby se o nej zasekl.
export function pohyb(x, y, dx, dy, boxy, usecky) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.04));
  for (let i = 0; i < n; i++) {
    let nx = x + dx / n, ny = y + dy / n;
    for (let k = 0; k < 3; k++) {
      for (const [x0, y0, x1, y1] of boxy) {
        const px = Math.max(x0, Math.min(nx, x1)), py = Math.max(y0, Math.min(ny, y1));
        const d = Math.hypot(nx - px, ny - py);
        if (d < R && d > 1e-6) { nx = px + (nx - px) / d * R; ny = py + (ny - py) / d * R; }
      }
    }
    if (volno(nx, ny, boxy, usecky, R - 0.005)) { x = nx; y = ny; }
  }
  return [x, y];
}
