// Animovane low poly postavy. Vse je ve ctyrech InstancedMesh = par vykreslovacich volani pro vsechny.
// Souradnice postavy: +x kam kouka, +y doleva, +z nahoru (jako v Blenderu), pocatek na podlaze.
import * as THREE from "three";

const FIGURINA = "#d6d0c6";   // hladka figurina ve sprse, bez obleceni a bez detailu tela
const KUZE = "#d9a47c", KALHOTY = "#1b191a", BOTY = "#f2f0ec", OCEL = "#c9ccd0", KOTOUC = "#e72035";

// hlava majitele: vetsi, s oblicejem z fotky, vlasy a drdol
function hlavaMajitele(oblicej) {
  const h = new THREE.Group(), r = 0.15;
  const koule = (polomer, barva, ...uhly) => new THREE.Mesh(new THREE.SphereGeometry(polomer, 20, 14, ...uhly), new THREE.MeshLambertMaterial({ color: barva }));
  h.add(koule(r, KUZE));
  const tvar = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 20, 16, Math.PI / 2 - 0.95, 1.9, 0.33, Math.PI - 0.62),
    new THREE.MeshBasicMaterial({ map: oblicej, transparent: true, color: 0xdddddd }));
  h.add(tvar);
  h.add(koule(r * 1.05, "#2a1d16", Math.PI / 2 + 0.95, 2 * Math.PI - 1.9, 0, 2.1));      // vlasy vzadu a po stranach
  h.add(koule(r * 1.04, "#2a1d16", 0, 2 * Math.PI, 0, 0.5));                              // temeno
  const drdol = koule(0.055, "#2a1d16"); drdol.position.set(0, r * 0.95, -r * 0.45); h.add(drdol);
  h.scale.set(1, 1.2, 1);
  return h;
}

export function figurky(scena, D, vybaveni, oblicej) {
  const seznam = D.lide;
  const N = seznam.length;
  const vytvor = (geo, max) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), max);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.raycast = () => {}; scena.add(m); return m;
  };
  const valce = vytvor(new THREE.CylinderGeometry(1, 1, 1, 7), N * 24 + 320);
  const koule = vytvor(new THREE.SphereGeometry(1, 9, 7), N * 10 + 120);
  const boty = vytvor(new THREE.BoxGeometry(1, 1, 1), N * 2 + 20);
  const pocet = new Map(), barva = new THREE.Color(), mat = new THREE.Matrix4(), q = new THREE.Quaternion();
  const s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  let poz = [0, 0], rot = 0, z0 = 0, obarvit = true;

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
  function noha(bok, chodidlo, tricko, kam = [1, 0, 0], barva = KALHOTY) {
    const [kol, kot] = koncetina(bok, chodidlo, kam, 0.45, 0.44);
    valec(bok, kol, 0.085, barva); valec(kol, kot, 0.062, barva); bod(kol, 0.075, barva);
    return [kol, kot];
    dej(boty, svet([kot[0] + 0.06, kot[1], kot[2] - 0.02]), q.setFromAxisAngle(Y, rot), s.set(0.26, 0.09, 0.12), BOTY);
  }
  function ruka(rameno, dlan, tricko, kam = [-1, 0, -0.3]) {
    const [lok, ruk] = koncetina(rameno, dlan, kam, 0.31, 0.3);
    valec(rameno, lok, 0.05, tricko); valec(lok, ruk, 0.038, KUZE); bod(rameno, 0.062, tricko); bod(ruk, 0.048, KUZE);
  }
  function trup(bok, hrud, tricko, hlavaJina, boky = KALHOTY) {
    valec(bok, hrud, 0.15, tricko); bod(bok, 0.15, boky); bod(hrud, 0.165, tricko);
    const v = [hrud[0] - bok[0], hrud[1] - bok[1], hrud[2] - bok[2]], l = Math.hypot(...v);
    const krk = hrud.map((e, i) => e + v[i] / l * 0.17), hlava = hrud.map((e, i) => e + v[i] / l * 0.3);
    valec(hrud, krk, 0.05, KUZE);
    if (!hlavaJina) bod(hlava, 0.115, KUZE);
    return hlava;
  }
  function cinka(x, z, polomer) {
    valec([x, -0.95, z], [x, 0.95, z], 0.016, OCEL);
    for (const k of [-0.74, 0.74]) valec([x, k - 0.035, z], [x, k + 0.035, z], polomer, KOTOUC);
  }

  const hlava = hlavaMajitele(oblicej);
  scena.add(hlava);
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
    kancl(t, c) {                                       // sedi a pise na klavesnici, obcas se rozhledne
      for (const k of [-1, 1]) {
        noha([0, 0.11 * k, 0.58], [0.45, 0.14 * k, 0.11], c, [0.3, 0, 1]);
        ruka([0.05, 0.23 * k, 1.04], [0.66, 0.11 * k, 0.82 + 0.02 * Math.max(0, Math.sin(t * 13 + k * 1.6))], c, [-0.2, k, -1]);
      }
      const h = trup([0, 0, 0.6], [0.06, 0, 1.03], c, true);
      hlava.position.copy(svet([h[0], h[1], h[2] + 0.04]));
      hlava.rotation.y = rot + Math.PI / 2 + 0.35 * Math.sin(t * 0.5) * Math.max(0, Math.sin(t * 0.23));
    },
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
    ukaz(z) { viditelne = z; valce.visible = koule.visible = boty.visible = hlava.visible = z; },
    snimek(t) {
      if (!viditelne) return;
      pocet.clear();
      seznam.forEach((e, i) => {
        const o = stroje[i];
        poz = o ? [o.position.x, -o.position.z] : e.p;          // jde se strojem, kdyz ho nekdo presune
        rot = (o ? o.userData.rot : e.rot) * Math.PI / 180;
        z0 = 0;
        POZY[e.poza](t + i * 1.7, e.tricko, i);
      });
      pavouk(t);
      for (const m of [valce, koule, boty]) {
        m.count = pocet.get(m) || 0; m.instanceMatrix.needsUpdate = true;
        if (obarvit && m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      obarvit = false;
    },
  };
}
