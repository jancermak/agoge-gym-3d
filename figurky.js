// Animovane postavy. Vse je v par InstancedMesh = malo vykreslovacich volani pro vsechny.
// Souradnice postavy: +x kam kouka, +y doleva, +z nahoru (jako v Blenderu), pocatek na podlaze.
import * as THREE from "three";

const FIGURINA = "#d6d0c6";   // hladka figurina ve sprse, bez obleceni a bez detailu tela
const VLASY = ["#2a1d16", "#6b4423", "#111010", "#b98a4e", "#4a2f1d", "#8a3b1c"];
const KUZE = "#d9a47c", KALHOTY = "#1b191a", BOTY = "#f2f0ec", OCEL = "#c9ccd0", KOTOUC = "#e72035";

// potisk trenerskeho tricka: vpredu logo Agoge, na zadech TRENÉR
function potisk(radky) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  radky.forEach(([text, velikost, x, y]) => { g.font = `900 ${velikost}px "Helvetica Neue", -apple-system, Arial, sans-serif`; g.fillText(text, x, y, 240); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const CERVENA = "#e72035";

export function figurky(scena, D, vybaveni) {
  const seznam = D.lide.filter((e) => e.poza !== "kancl");   // majitele resi majitel.js
  const N = seznam.length;
  const vytvor = (geo, max) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.72, envMapIntensity: 0.7 }), max);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.raycast = () => {}; scena.add(m); return m;
  };
  const valce = vytvor(new THREE.CylinderGeometry(1, 1, 1, 14), N * 24 + 340);
  const kuzely = vytvor(new THREE.CylinderGeometry(0.72, 1, 1, 14), N * 14);      // zuzujici se koncetiny a trup
  const koule = vytvor(new THREE.SphereGeometry(1, 16, 12), N * 34 + 160);
  const boty = vytvor(new THREE.BoxGeometry(1, 1, 1), 40);
  const vlasy = vytvor(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), N);
  const stitky = (radky, sirka, vyska) => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(sirka, vyska),
      new THREE.MeshStandardMaterial({ map: potisk(radky), transparent: true, alphaTest: 0.3, roughness: 0.8 }), N);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.raycast = () => {}; scena.add(m); return m;
  };
  const logaTricek = stitky([["ᐱGOGE", 66, 128, 36], ["GYM", 66, 128, 96]], 0.2, 0.1);
  const napisy = stitky([["TRENÉR", 64, 128, 64]], 0.32, 0.16);
  const VSE = [valce, kuzely, koule, boty, vlasy, logaTricek, napisy];
  const pocet = new Map(), barva = new THREE.Color(), mat = new THREE.Matrix4(), q = new THREE.Quaternion();
  const s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), qv = new THREE.Quaternion(), Zos = new THREE.Vector3(0, 0, 1);
  let poz = [0, 0], rot = 0, z0 = 0, obarvit = true, osoba = 0;

  const svet = ([x, y, z]) => new THREE.Vector3(poz[0] + x * Math.cos(rot) - y * Math.sin(rot), z + z0, -(poz[1] + x * Math.sin(rot) + y * Math.cos(rot)));
  function dej(mesh, p, quat, meritko, b) {
    const i = pocet.get(mesh) || 0;
    mesh.setMatrixAt(i, mat.compose(p, quat, meritko));
    if (obarvit) mesh.setColorAt(i, barva.set(b));
    pocet.set(mesh, i + 1);
  }
  let prebarvit = null;                                  // kdyz je nastaveno, cela postava ma jednu barvu
  function valec(a, b, r, c) {
    if (prebarvit && (c === KUZE || c === FIGURINA)) c = prebarvit;
    const A = svet(a), B = svet(b);
    d.subVectors(B, A); const l = d.length() || 1e-6;
    q.setFromUnitVectors(Y, d.divideScalar(l));
    dej(valce, A.add(B).multiplyScalar(0.5), q, s.set(r, l, r), c);
  }
  const bod = (p, r, c) => dej(koule, svet(p), q.identity(), s.set(r, r, r), prebarvit && (c === KUZE || c === FIGURINA) ? prebarvit : c);
  // dvoukloubova koncetina: z "od" do "do", koleno/loket uhyba smerem "kam"
  function koncetina(od, k, kam, l1, l2) {
    const v = [k[0] - od[0], k[1] - od[1], k[2] - od[2]];
    let l = Math.hypot(...v) || 1e-6;
    const u = v.map((e) => e / l); l = Math.min(l, l1 + l2 - 0.002);
    const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const sk = u[0] * kam[0] + u[1] * kam[1] + u[2] * kam[2];
    const w = kam.map((e, i) => e - u[i] * sk), wl = Math.hypot(...w) || 1;
    return [od.map((e, i) => e + u[i] * a + w[i] / wl * h), od.map((e, i) => e + u[i] * l)];
  }
  // zuzujici se dil: silnejsi u "a", slabsi u "b"; pricne muze byt splostely (rx = hloubka, ry = sirka)
  const osaX = new THREE.Vector3(), osaZ = new THREE.Vector3(), baze = new THREE.Matrix4();
  function dil(a, b, rx, ry, c) {
    const A = svet(a), B = svet(b);
    d.subVectors(B, A); const l = d.length() || 1e-6; d.divideScalar(l);
    osaX.set(Math.cos(rot), 0, -Math.sin(rot)).addScaledVector(d, -(d.x * Math.cos(rot) - d.z * Math.sin(rot))).normalize();
    osaZ.crossVectors(osaX, d);
    q.setFromRotationMatrix(baze.makeBasis(osaX, d, osaZ));
    dej(kuzely, A.add(B).multiplyScalar(0.5), q, s.set(rx, l, ry), prebarvit && (c === KUZE || c === FIGURINA) ? prebarvit : c);
  }
  const elips = (p, rx, ry, rz, c) => dej(koule, svet(p), q.setFromAxisAngle(Y, rot), s.set(rx, rz, ry), prebarvit && (c === KUZE || c === FIGURINA) ? prebarvit : c);
  const mezi = (a, b, t) => a.map((e, i) => e + (b[i] - e) * t);
  function noha(bok, chodidlo, tricko, kam = [1, 0, 0], barva = KALHOTY) {
    const [kol, kot] = koncetina(bok, chodidlo, kam, 0.45, 0.44);
    const sortky = barva === KALHOTY && osoba % 2 === 0, holen = sortky ? KUZE : barva;
    dil(bok, kol, 0.095, 0.095, sortky ? KUZE : barva); bod(kol, 0.068, holen);
    dil(kol, kot, 0.068, 0.068, holen); bod(kot, 0.048, holen);
    if (sortky) { valec(bok, mezi(bok, kol, 0.68), 0.098, KALHOTY); bod(bok, 0.098, KALHOTY); }
    if (!prebarvit && barva !== KUZE) {                  // bota s podrazkou
      elips([kot[0] + 0.05, kot[1], kot[2] - 0.015], 0.13, 0.062, 0.055, osoba % 3 ? BOTY : "#e72035");
      elips([kot[0] + 0.05, kot[1], kot[2] - 0.055], 0.14, 0.068, 0.024, "#1b191a");
      if (sortky) valec(mezi(kol, kot, 0.82), kot, 0.052, "#f2f0ec");   // ponozky
    } else elips([kot[0] + 0.05, kot[1], kot[2] - 0.02], 0.11, 0.05, 0.035, barva === KUZE ? KUZE : holen);
    return [kol, kot];
  }
  function ruka(rameno, dlan, tricko, kam = [-1, 0, -0.3]) {
    const [lok, ruk] = koncetina(rameno, dlan, kam, 0.31, 0.3);
    const tilko = !prebarvit && osoba % 3 === 1;
    elips(rameno, 0.07, 0.07, 0.07, tilko ? KUZE : tricko);
    dil(rameno, lok, 0.058, 0.058, KUZE); if (!tilko) valec(rameno, mezi(rameno, lok, 0.55), 0.06, tricko);   // kratky rukav
    bod(lok, 0.043, KUZE); dil(lok, ruk, 0.045, 0.045, KUZE);
    bod(ruk, 0.035, KUZE); elips([ruk[0] + 0.025, ruk[1], ruk[2] - 0.008], 0.05, 0.028, 0.035, KUZE);        // dlan
  }
  function trup(bok, hrud, tricko, hlavaJina, boky = KALHOTY) {
    const pas = mezi(bok, hrud, 0.36);
    elips(bok, 0.12, 0.15, 0.12, boky);
    valec(bok, pas, 0.112, tricko);
    dil(hrud, pas, 0.13, 0.19, tricko);                  // hrudnik se k pasu zuzuje
    elips(hrud, 0.13, 0.19, 0.12, tricko);
    const v = [hrud[0] - bok[0], hrud[1] - bok[1], hrud[2] - bok[2]], l = Math.hypot(...v);
    const krk = hrud.map((e, i) => e + v[i] / l * 0.18), hlava = hrud.map((e, i) => e + v[i] / l * 0.3);
    if (tricko === CERVENA && !prebarvit) {
      const nahoru = v.map((e) => e / l), vpred = [nahoru[2], 0, -nahoru[0]];
      for (const [mesh, strana] of [[logaTricek, 1], [napisy, -1]]) {
        const stred = mezi(bok, hrud, 0.8).map((e, i) => e + vpred[i] * 0.138 * strana);
        const P = svet(stred);
        const Zn = svet(stred.map((e, i) => e + vpred[i] * strana)).sub(P).normalize();
        const Yn = svet(stred.map((e, i) => e + nahoru[i])).sub(P).normalize();
        q.setFromRotationMatrix(baze.makeBasis(new THREE.Vector3().crossVectors(Yn, Zn), Yn, Zn));
        dej(mesh, P, q, s.set(1, 1, 1), "#ffffff");
      }
    }
    valec(hrud, krk, 0.047, KUZE);
    if (!hlavaJina) {
      const [x, y, z] = hlava;
      elips(hlava, 0.103, 0.096, 0.12, KUZE);
      if (!prebarvit) {                                  // oci, nos, usi, pusa, vlasy
        for (const k of [-1, 1]) {
          elips([x + 0.094, y + 0.034 * k, z + 0.012], 0.01, 0.016, 0.011, "#f6f3ee"); bod([x + 0.103, y + 0.034 * k, z + 0.012], 0.0075, "#26180f");
          elips([x + 0.096, y + 0.036 * k, z + 0.035], 0.007, 0.025, 0.006, VLASY[osoba % VLASY.length]);
          elips([x, y + 0.097 * k, z], 0.02, 0.013, 0.032, KUZE);
        }
        elips([x + 0.103, y, z - 0.012], 0.018, 0.015, 0.022, KUZE);
        elips([x + 0.088, y, z - 0.055], 0.012, 0.032, 0.008, "#8a4a40");
        dej(vlasy, svet([x - 0.012, y, z + 0.018]), q.setFromAxisAngle(Y, rot).multiply(qv.setFromAxisAngle(Zos, 0.42)), s.set(0.115, 0.118, 0.11), VLASY[osoba % VLASY.length]);
        if (osoba % 4 === 2) { bod([x - 0.12, y, z + 0.02], 0.05, VLASY[osoba % VLASY.length]); dil([x - 0.13, y, z + 0.01], [x - 0.17, y, z - 0.18], 0.035, 0.035, VLASY[osoba % VLASY.length]); }   // culik
      }
    }
    return hlava;
  }
  function cinka(x, z, polomer) {
    valec([x, -0.95, z], [x, 0.95, z], 0.016, OCEL);
    for (const k of [-0.74, 0.74]) valec([x, k - 0.035, z], [x, k + 0.035, z], polomer, KOTOUC);
  }

  const deska = (p, m, c) => dej(boty, svet(p), q.setFromAxisAngle(Y, rot), s.set(m[0], m[2], m[1]), c);
  function sprchovani(t, c, zena) {
    prebarvit = FIGURINA;
    for (const k of [-1, 1]) {
      noha([0, 0.1 * k, 0.95], [0, 0.14 * k, 0.11], FIGURINA, [1, 0, 0], FIGURINA);
      const a = t * 6 + k * 1.5;
      ruka([0, 0.22 * k, 1.4], [0.07 + 0.06 * Math.sin(a), 0.11 * k + 0.05 * Math.cos(a), 1.74], FIGURINA, [0.3, k, -0.2]);
    }
    trup([0, 0, 0.97], [0.01, 0, 1.38], FIGURINA, false, FIGURINA);
    prebarvit = null;
    if (zena) { valec([-0.09, 0, 1.76], [-0.13, 0.02 * Math.sin(t * 3), 1.25], 0.07, "#6b3f22"); bod([-0.03, 0, 1.75], 0.12, "#6b3f22"); }
    for (let i = 0; i < 14; i++) bod([0.02 + 0.1 * Math.sin(i * 2.4), 0.1 * Math.cos(i * 2.4), 1.79 + 0.03 * Math.sin(t * 3 + i)], 0.035, "#ffffff");
    for (let j = 0; j < 14; j++) {                      // prameny vody z hlavice
      const u = j * 2.39996, r = 0.16 + 0.2 * ((j * 0.618) % 1);
      for (let i = 0; i < 6; i++) {
        const f = (t * 1.7 + i / 6 + j * 0.137) % 1, p = (g) => [-0.02 + r * g * Math.cos(u), r * g * Math.sin(u), 2.06 - 2.03 * g];
        valec(p(f), p(Math.min(1, f + 0.11)), 0.012, i % 2 ? "#3fa9ff" : "#9fd8ff");
      }
    }
    for (let i = 0; i < 16; i++) {                      // cakance na podlaze
      const f = (t * 2.3 + i * 0.21) % 1, u = i * 2.39996, r = 0.12 + 0.3 * f;
      bod([r * Math.cos(u), r * Math.sin(u), 0.04 + 0.12 * Math.sin(f * Math.PI)], 0.012, "#9ed8ff");
    }
    valec([0, 0, 0.026], [0, 0, 0.03], 0.36, "#7fb6d8");   // kaluz
  }
  const POZY = {
    zachod(t, c) {                                      // sedi na zachode, kalhoty u kotniku, v ruce mobil
      const MODRE = "#2456a6";
      for (const k of [-1, 1]) {
        const boky = [0, 0.1 * k, 0.55];
        const [kol, kot] = noha(boky, [0.42, 0.15 * k, 0.11 + (k > 0 ? 0.05 * Math.max(0, Math.sin(t * 7)) : 0)], c, [0.2, 0, 1], KUZE);
        valec(boky, boky.map((e, i) => e + (kol[i] - e) * 0.55), 0.095, MODRE);                 // trenky
        valec([kot[0] - 0.01, kot[1], kot[2] + 0.02], [kot[0] - 0.04, kot[1], kot[2] + 0.17], 0.105, KALHOTY);   // kalhoty dole
      }
      ruka([0, 0.22, 1.0], [0.27, 0.07, 0.95], c, [-0.3, 1, -1]);
      ruka([0, -0.22, 1.0], [0.27, -0.05, 0.93 + 0.015 * Math.max(0, Math.sin(t * 9))], c, [-0.3, -1, -1]);   // palec scrolluje
      trup([-0.02, 0, 0.57], [0.04, 0, 0.98], c, false, MODRE);
      deska([0.31, 0.01, 1.01], [0.018, 0.09, 0.17], "#111111");
      deska([0.299, 0.01, 1.01], [0.006, 0.072, 0.145], Math.sin(t * 9) > 0 ? "#9fd8ff" : "#c4e8ff");   // sviti displej
    },
    sprcha(t, c) {                                      // myje si hlavu, tece voda
      sprchovani(t, c, false);
    },
    sprchaZ(t, c) {                                     // figurina s dlouhymi vlasy
      sprchovani(t, c, true);
    },
    beh(t, c) {
      const f = t * 8.5, h = 1.14 + 0.03 * Math.abs(Math.sin(f));
      for (const k of [-1, 1]) {
        const a = f + (k > 0 ? 0 : Math.PI);
        noha([-0.1, 0.1 * k, h], [-0.1 + 0.36 * Math.sin(a), 0.11 * k, 0.29 + 0.22 * Math.max(0, Math.cos(a))], c);
        ruka([-0.03, 0.22 * k, h + 0.43], [-0.02 - 0.3 * Math.sin(a), 0.25 * k, h + 0.2 + 0.1 * Math.max(0, -Math.sin(a))], c);
      }
      trup([-0.1, 0, h], [-0.02, 0, h + 0.42], c);
    },
    veslo(t, c) {
      const f = (Math.sin(t * 2.6) + 1) / 2;            // 0 = natazeny dopredu, 1 = zaklon
      const bokx = -0.13 - 0.42 * f, hrx = bokx + 0.18 - 0.4 * f;
      for (const k of [-1, 1]) {
        noha([bokx, 0.1 * k, 0.55], [0.4, 0.13 * k, 0.38], c, [0, 0, 1]);
        ruka([hrx, 0.22 * k, 0.99], [0.33 - 0.75 * Math.min(1, f * 1.15), 0.13 * k, 0.72 + 0.1 * f], c, [-1, k, -0.3]);
      }
      trup([bokx, 0, 0.57], [hrx, 0, 0.97], c);
    },
    kolo(t, c) {
      const f = t * 6;
      for (const k of [-1, 1]) {
        const a = f + (k > 0 ? 0 : Math.PI);
        noha([-0.32, 0.1 * k, 1.05], [0.17 * Math.cos(a), 0.2 * k, 0.42 + 0.17 * Math.sin(a)], c, [1, 0, 0.6]);
        ruka([-0.1, 0.22 * k, 1.47], [0.03 + 0.15 * Math.sin(a), 0.26 * k, 1.28], c, [-0.3, k, -1]);
      }
      trup([-0.32, 0, 1.06], [-0.13, 0, 1.45], c);
    },
    ski(t, c) {
      const f = (Math.sin(t * 2.8) + 1) / 2;            // 0 = ruce nahore, 1 = stazeno
      const bok = [-0.28 - 0.12 * f, 0, 0.98 - 0.2 * f], hr = [-0.2 + 0.08 * f, 0, 1.42 - 0.34 * f];
      for (const k of [-1, 1]) {
        noha([bok[0], 0.11 * k, bok[2]], [-0.2, 0.15 * k, 0.11], c);
        ruka([hr[0], 0.22 * k, hr[2] + 0.03], [0.15 - 0.4 * f, 0.2 * k, 1.92 - 1.1 * f], c, [0, k, -0.5]);
      }
      trup(bok, hr, c);
    },
    drep(t, c) {
      const f = Math.pow((Math.sin(t * 1.9) + 1) / 2, 1.3);  // 0 = stoj, 1 = dole
      const bok = [-0.27 * f, 0, 0.97 - 0.45 * f], hr = [-0.27 * f + 0.02 + 0.2 * f, 0, bok[2] + 0.45 - 0.07 * f];
      for (const k of [-1, 1]) {
        noha([bok[0], 0.12 * k, bok[2]], [0.02, 0.24 * k, 0.11], c, [1, 0.6 * k, 0]);
        ruka([hr[0], 0.22 * k, hr[2]], [hr[0] - 0.06, 0.48 * k, hr[2] + 0.08], c, [-0.4, 0.3 * k, -1]);
      }
      trup(bok, hr, c);
      cinka(hr[0] - 0.1, hr[2] + 0.08, 0.22);
    },
    bench(t, c) {
      const f = (Math.sin(t * 2.1) + 1) / 2;
      const z = 0.78 + 0.36 * f;
      for (const k of [-1, 1]) {
        noha([0.1, 0.12 * k, 0.56], [0.55, 0.24 * k, 0.11], c, [0, 0, 1]);
        ruka([-0.3, 0.21 * k, 0.6], [-0.3, 0.4 * k, z - 0.02], c, [0, k, -0.4]);
      }
      trup([0.08, 0, 0.59], [-0.32, 0, 0.6], c);
      cinka(-0.3, z, 0.18);
    },
    stoj(t, c, i) {
      const v = 0.012 * Math.sin(t * 1.6 + i);
      for (const k of [-1, 1]) {
        noha([v, 0.1 * k, 0.97], [0, 0.13 * k, 0.11], c);
        ruka([v, 0.22 * k, 1.42], [0.04 + v, 0.29 * k, 0.87], c);
      }
      trup([v, 0, 0.99], [v * 1.5, 0, 1.39], c);
    },
  };

  // pavouk na mise na damskem zachode: obcas popoleze nozkama
  function pavouk(t) {
    const x = 22.296, y = 14.78, z = 0.47;              // vrch mistni desky
    poz = [x, y]; rot = Math.PI / 2; z0 = 0;
    bod([0, 0, z], 0.035, "#151112"); bod([0.045, 0, z - 0.004], 0.022, "#151112");
    for (const k of [-1, 1]) {
      bod([0.064, 0.009 * k, z + 0.006], 0.006, "#ff2a40");
      for (let i = 0; i < 4; i++) {
        const u = (35 + i * 37) * Math.PI / 180, hyb = Math.max(0, Math.sin(t * 9 + i * 2 + k)) * 0.02 * (Math.sin(t * 0.8) > 0.4);
        const kol = [0.06 * Math.cos(u), 0.07 * k * Math.sin(u), z + 0.04 + hyb];
        valec([0, 0.015 * k, z], kol, 0.005, "#151112");
        valec(kol, [0.13 * Math.cos(u), 0.13 * k * Math.sin(u), z - 0.035 + hyb], 0.004, "#151112");
      }
    }
  }
  const stroje = seznam.map((e) => e.stroj && vybaveni.filter((o) => o.userData.typ === e.stroj[0]).sort((a, b) => a.name.localeCompare(b.name))[e.stroj[1]]);
  let viditelne = true;
  return {
    ukaz(z) { viditelne = z; VSE.forEach((m) => { m.visible = z; }); },
    snimek(t) {
      if (!viditelne) return;
      pocet.clear();
      seznam.forEach((e, i) => {
        const o = stroje[i];
        poz = o ? [o.position.x, -o.position.z] : e.p;          // jde se strojem, kdyz ho nekdo presune
        rot = (o ? o.userData.rot : e.rot) * Math.PI / 180;
        z0 = 0; osoba = i;
        POZY[e.poza](t + i * 1.7, e.tricko, i);
      });
      pavouk(t);
      for (const m of VSE) {
        m.count = pocet.get(m) || 0; m.instanceMatrix.needsUpdate = true;
        if (obarvit && m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      obarvit = false;
    },
  };
}
