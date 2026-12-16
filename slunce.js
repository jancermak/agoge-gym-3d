// Poloha slunce (zjednoduseny NOAA vypocet, presnost cca 0.5 stupne). HOTOVE A ODZKOUSENE.
// mesic 1-12, den 1-31, hodina = mistni cas v Praze jako desetinne cislo (13.5 = 13:30)
export function poloha(mesic, den, hodina, lat, lon) {
  const rad = Math.PI / 180;
  const dny = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const n = dny[mesic - 1] + den;
  const posun = (mesic >= 4 && mesic <= 10) ? 2 : 1;          // letni / zimni cas (priblizne)
  const utc = hodina - posun;
  const g = 2 * Math.PI / 365 * (n - 1 + (utc - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = utc * 60 + eqt + 4 * lon;                         // pravy slunecni cas v minutach
  const ha = (tst / 4 - 180) * rad;
  const fi = lat * rad;
  const sinV = Math.sin(fi) * Math.sin(dek) + Math.cos(fi) * Math.cos(dek) * Math.cos(ha);
  const vyska = Math.asin(sinV);
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(fi) - Math.tan(dek) * Math.cos(fi)) + Math.PI;
  return { vyska: vyska / rad, azimut: (az / rad) % 360 };     // azimut od severu po smeru hodin
}

// Smer KE slunci v souradnicich three.js [x, y, z]. azimutOsyX = D.poloha.azimut_osy_x
export function smer(vyska, azimut, azimutOsyX) {
  const rad = Math.PI / 180, c = Math.cos(vyska * rad);
  const u = (azimut - azimutOsyX) * rad;                        // uhel od osy +X po smeru hodin
  const bx = c * Math.cos(u), by = -c * Math.sin(u), bz = Math.sin(vyska * rad);  // Blender
  return [bx, bz, -by];
}
