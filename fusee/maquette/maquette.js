// Maquette « base vivante » : un cycle complet, de l'usine à la récupération, dans une seule scène de 400 unités de large
{
const $ = q => document.querySelector(q), cv = $('#cv'), c = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mid = (a, b, p) => a + (b - a) * p, cl = p => Math.max(0, Math.min(1, p)), ease = p => { p = cl(p); return p * p * (3 - 2 * p); }, seg = (t, a, b) => cl((t - a) / (b - a));
const img = {}; let W = 390, H = 450, D = 1, U = 1, VH = 460, G = 330, bg = null, time = 0;
// --- état ---
const s = { money: 251.9, lv: { hall: 0, bras: 0, tapis: 0, soute: 0, pompe: 0, moteur: 0, arms: 0, rev: 0 }, fly: 0, tab: 1, speed: 1, cine: 0 };
const dur = () => ({ roll: 3.5 * .85 ** s.lv.hall, load: 7.4 * .85 ** s.lv.tapis, count: Math.max(3, 4.2 - .4 * s.lv.pompe), up: 4.8, back: 18.5 * .92 ** s.lv.rev }), cargo = () => 8 + s.lv.soute * 2, unit = () => 2.85 * 1.15 ** s.lv.moteur, NAMES = ['roll', 'load', 'count', 'up', 'back'];
let ph = 0, t = 0, paid = 0, pops = [], sats = [];
const cycle = () => Object.values(dur()).reduce((a, b) => a + b), done = () => NAMES.slice(0, ph).reduce((a, n) => a + dur()[n], 0) + t;
const UPS = {
  hall: ['Transporteur', () => `Sortie en ${dur().roll.toFixed(1).replace('.', ',')} s`, 'plus rapide', 9], bras: ['Équipe de nuit', () => `Fusée suivante prête en ${((cycle() - dur().roll) / (1 + .25 * s.lv.bras)).toFixed(0)} s`, '25 % plus vite', 14],
  tapis: ['Tapis roulant', () => `Chargement en ${dur().load.toFixed(1).replace('.', ',')} s`, '15 % plus vite', 8], soute: ['Soute', () => `${cargo()} satellites`, '+2 satellites', 16],
  pompe: ['Pompes', () => `Remplissage niveau ${s.lv.pompe + 1}`, 'compte à rebours plus court', 7], moteur: ['Moteurs', () => `${unit().toFixed(2).replace('.', ',')} M$ par satellite`, '+15 %', 18],
  arms: ['Bras de capture', () => `${Math.min(99, 85 + s.lv.arms * 5)} % de réussite`, '+5 %', 12], rev: ['Révision en mer', () => `Retour en ${dur().back.toFixed(0)} s`, '8 % plus vite', 11],
};
const TABS = [['Usine', 'hall', 'bras', 'La fusée suivante se monte pendant que l’autre vole.', 0], ['Chargement', 'tapis', 'soute', 'Les satellites montent un à un dans la soute.', 1], ['Tir', 'pompe', 'moteur', 'Pleins, compte à rebours, décollage.', 2], ['Récupération', 'arms', 'rev', 'Booster puis vaisseau, attrapés par la tour en mer.', 4]];
const cost = k => UPS[k][3] * 1.7 ** s.lv[k], M = x => x.toFixed(x < 100 ? 1 : 0).replace('.', ',') + ' M$';
// --- images ---
const pic = (k, x, y, w, h = w) => { const i = img[k]; if (i) c.drawImage(i, x, y, w, h); };
const glow = (x, y, r, col, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .4})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
const add = f => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; }, lg = (a, b, d, e, ...q) => { const g = c.createLinearGradient(a, b, d, e); q.forEach((k, i) => g.addColorStop(i / (q.length - 1), k)); return g; };
function smoke(x, y, r, n, seed, a = 1) { for (let i = 0; i < n; i++) { const q = i * 2.4 + seed * .25, z = r * (.55 + TEX.hash(i, 5) * .6), k = .2 + TEX.hash(i, 9) * .95; c.globalAlpha = a; c.drawImage(TEX.puffs[i % 4], x + Math.cos(q) * r * k * 1.15 - z / 2, y - Math.abs(Math.sin(q)) * r * k * .5 - z * .6, z, z); } c.globalAlpha = 1; }
function flame(x, y, w, l) { l *= .9 + Math.sin(time * 47) * .06 + Math.sin(time * 71) * .06; add(() => { glow(x, y + l * .3, l * 1.2, '255,120,50', .6); for (const [k, a, b] of [[1.2, 'rgba(255,96,40,.6)', 'rgba(255,60,20,0)'], [.8, 'rgba(255,170,80,.9)', 'rgba(255,110,40,0)'], [.45, '#fff', 'rgba(255,220,160,0)']]) { const e = y + l * (.45 + k * .5); c.fillStyle = lg(0, y, 0, e, a, a, b); c.beginPath(); c.moveTo(x - w * k * .7, y); c.bezierCurveTo(x - w * k * 1.4, y + (e - y) * .35, x - w * k * .4, y + (e - y) * .8, x, e); c.bezierCurveTo(x + w * k * .4, y + (e - y) * .8, x + w * k * 1.4, y + (e - y) * .35, x + w * k * .7, y); c.fill(); } }); }
const K = 150; // hauteur de la fusée
const rocket = (part, x, y, rot = 0, z = 1, piv = 0) => { c.save(); c.translate(x, y - piv * z); c.rotate(rot); c.scale(z, z); pic(part, -K * 30 / 166, piv - K * 164 / 166, K * 60 / 166, K); c.restore(); };
function paintRocket() { // couleurs, nom et emblème de l'entreprise
  const tint = k => { const I = img[k], w = I.naturalWidth, h = I.naturalHeight, q = document.createElement('canvas'), n = document.createElement('canvas'); q.width = n.width = w; q.height = n.height = h; const g = q.getContext('2d', { willReadFrequently: true }), m = n.getContext('2d', { willReadFrequently: true }); g.drawImage(I, 0, 0); m.drawImage(img[k + '_m'], 0, 0, w, h); const P = g.getImageData(0, 0, w, h), d = P.data, z = m.getImageData(0, 0, w, h).data; for (let i = 0; i < d.length; i += 4) { const v = z[i + 1] / 255; if (v > .02) [.95, .27, .15].forEach((a, j) => { d[i + j] = d[i + j] * (1 - v) + v * d[i + j] * a; }); } g.putImageData(P, 0, 0); return q; };
  const b = tint('condor_b'), u = tint('condor_u'); let g = b.getContext('2d'); g.scale(6, 6); g.translate(33, 118); g.rotate(-Math.PI / 2); g.font = '700 8px "Barlow Condensed","Roboto Condensed",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#12262d'; g.fillText('Cap Orbite', 0, 0, 57);
  g = u.getContext('2d'); g.scale(6, 6); g.fillStyle = '#d5361c'; g.beginPath(); g.arc(24.5, 39, 3.2, 0, 7); g.fill(); g.strokeStyle = '#0f3b46'; g.lineWidth = 1; g.beginPath(); g.moveTo(20, 41); g.quadraticCurveTo(24, 35.500, 29, 37.500); g.stroke();
  const q = document.createElement('canvas'); q.width = 360; q.height = 996; g = q.getContext('2d'); g.drawImage(u, 0, 0); g.drawImage(b, 0, 0); img.b = b; img.u = u; img.full = q;
}
// --- plan de la base ---
const X = { hall: 60, tank: 122, pad: 174, tow: 206, coast: 252, cat: 312, ctow: 350 }, hatch = () => G - K * .73, belt = () => G + 78;
const orbit = p => [mid(-30, 430, p), 118 - Math.sin(p * Math.PI) * 24]; // l'orbite, au-dessus de la base
function backdrop() { // tout ce qui ne bouge pas, dessiné une fois
  bg = document.createElement('canvas'); bg.width = W * D * 1.6; bg.height = H * D * 1.6; const g = bg.getContext('2d'), z = bg.width / 400; g.scale(z, z);
  const l = (y, h, ...q) => { const r = g.createLinearGradient(0, y, 0, y + h); q.forEach((k, i) => r.addColorStop(i / (q.length - 1), k)); return r; };
  g.fillStyle = l(0, G, '#061c28', '#123f52', '#7d6674', '#e88f6c', '#ffd49a'); g.fillRect(0, 0, 400, VH); for (let i = 0; i < 90; i++) { g.globalAlpha = .3 + TEX.hash(i, 3) * .6; g.fillStyle = '#fff'; const r = .4 + TEX.hash(i, 4) * .7; g.fillRect(TEX.hash(i, 1) * 400, TEX.hash(i, 2) * G * .45, r, r); } g.globalAlpha = 1;
  g.globalCompositeOperation = 'lighter'; const sx = 270, sy = G - 26, r = g.createRadialGradient(sx, sy, 0, sx, sy, 150); r.addColorStop(0, 'rgba(255,190,110,.6)'); r.addColorStop(1, 'rgba(255,170,96,0)'); g.fillStyle = r; g.fillRect(0, 0, 400, VH); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(sx, sy, 17, 0, 7); g.fill();
  for (const [a, h, col, f] of [[1, 34, '#a8584f', 5], [4, 20, '#6f3a3c', 9]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, G + 20); for (let x = 0; x <= 400; x += 2) g.lineTo(x, G + 6 - h * TEX.fbm(x / 400 * f + a * 7, a) * (x > 235 && a === 4 ? cl((285 - x) / 50) : 1)); g.lineTo(400, G + 20); g.fill(); }
  // mer, en coupe
  const sea = G + 14; g.fillStyle = l(sea, 60, '#d98f73', '#3d7f8c', '#124a5a'); g.fillRect(X.coast - 40, sea, 200, VH); g.fillStyle = l(sea + 14, VH - sea, 'rgba(10,60,76,.2)', '#06222c'); g.fillRect(X.coast - 40, sea + 14, 200, VH);
  // sol, en coupe : la falaise descend dans l'eau
  g.beginPath(); g.moveTo(-5, G); g.lineTo(X.coast - 8, G); g.quadraticCurveTo(X.coast + 4, G + 4, X.coast + 2, G + 18); for (let y = G + 18; y < VH + 8; y += 7) g.lineTo(X.coast + (y - G) * .09 + (TEX.hash(y | 0, 8) - .5) * 5, y); g.lineTo(-5, VH + 8); g.closePath(); g.save(); g.fillStyle = l(G, VH - G, '#7a5140', '#4a2f29', '#251a1b'); g.fill(); g.clip();
  for (let i = 0; i < 8; i++) { g.strokeStyle = `rgba(20,8,8,${.22 - i * .015})`; g.lineWidth = 1.4; g.beginPath(); for (let x = -5; x < 290; x += 5) g.lineTo(x, G + 14 + i * 15 + TEX.fbm(x / 60, i * 3) * 10); g.stroke(); } for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(20,10,10,.3)' : 'rgba(255,210,170,.13)'; g.beginPath(); g.ellipse(TEX.hash(i, 21) * 280, G + 8 + TEX.hash(i, 22) * (VH - G), 1 + TEX.hash(i, 23) * 3, .8 + TEX.hash(i, 24) * 1.6, i, 0, 7); g.fill(); }
  g.fillStyle = l(G, 7, '#b98a6a', 'rgba(120,80,60,0)'); g.fillRect(-5, G, 270, 7);
  // tunnel du tapis et puits de l'ascenseur
  const by = belt(); g.fillStyle = '#0d1a20'; g.beginPath(); g.roundRect(148, by - 26, X.tow - 148 + 12, 36, 5); g.roundRect(X.tow - 11, G - 1, 22, by - G + 10, 3); g.fill(); g.fillStyle = l(by - 26, 34, '#33464d', '#16262c'); g.beginPath(); g.roundRect(150, by - 24, X.tow - 142 + 1, 32, 4); g.roundRect(X.tow - 9, G - 1, 18, by - G + 8, 2); g.fill();
  g.fillStyle = '#ffe2ac'; for (let x = 160; x < X.tow - 14; x += 14) g.fillRect(x, by - 23, 6, 1.4); g.strokeStyle = '#7d8f94'; g.lineWidth = .8; for (const e of [-7, 7]) { g.beginPath(); g.moveTo(X.tow + e, G); g.lineTo(X.tow + e, by + 6); g.stroke(); }
  // conduites de carburant
  for (const [x, col, q] of [[X.tank - 8, '#d5361c', 0], [X.tank + 12, '#1d8496', 5]]) { g.lineCap = 'round'; for (const [w, k] of [[4.2, '#101a1e'], [2.6, col]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(x, G - 2); g.lineTo(x, G + 9 + q); g.lineTo(X.pad + 5 - q * 2, G + 9 + q); g.lineTo(X.pad + 5 - q * 2, G - 4); g.stroke(); } }
  g.restore(); const gr = g.createPattern(TEX.grain, 'repeat'); g.save(); g.scale(1 / z, 1 / z); g.globalAlpha = .7; g.fillStyle = gr; g.fillRect(0, 0, bg.width, bg.height); g.restore();
}
const CARGO = ['meteo', 'obs', 'nav', 'telecom', 'science', 'internet'];
function crate(p, i) { // un satellite : atelier, tapis, ascenseur, passerelle, soute
  const by = belt(), y1 = hatch(), L = [[36, by], [X.tow, by], [X.tow, y1], [X.pad + 4, y1]], l = [170, by - y1, 28], T = l[0] + l[1] + l[2]; let d = p * T, j = 0; while (j < 2 && d > l[j]) d -= l[j++]; const q = cl(d / l[j]), x = mid(L[j][0], L[j + 1][0], q), y = mid(L[j][1], L[j + 1][1], q), z = 21 * (j === 2 ? 1 - q * .75 : 1);
  if (j) { c.fillStyle = '#d5361c'; c.fillRect(x - 8, y, 16, 1.6); } else { c.fillStyle = '#e8efee'; c.fillRect(x - 7, y - 1.5, 14, 2); } pic(CARGO[i % 6], x - z / 2, y - z * .82, z); return [x, y];
}
const pop = (x, y, m) => pops.push({ x, y: y - (pops.filter(p => p.t < .5 && Math.abs(p.x - x) < 40).length % 4) * 11, m, t: 0 });
function label(x, y, a, b, p, col = '#ff9a5c') { // étiquette d'une étape
  const z = Math.max(1, 11 / (11 * U * cam.z)); c.save(); c.translate(x, y); c.scale(z / Math.max(1, cam.z * .8), z / Math.max(1, cam.z * .8)); c.font = '700 11px "Barlow Condensed","Roboto Condensed",sans-serif'; const w = Math.max(48, c.measureText(a + '  ' + b).width + 12); c.fillStyle = 'rgba(8,30,38,.78)'; c.beginPath(); c.roundRect(-w / 2, -11, w, 21, 4); c.fill(); c.textAlign = 'left'; c.fillStyle = '#d6e6e6'; c.fillText(a, -w / 2 + 6, 1); c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(b, w / 2 - 6, 1); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-w / 2 + 6, 5, w - 12, 2); c.fillStyle = col; c.fillRect(-w / 2 + 6, 5, (w - 12) * cl(p), 2); c.restore();
}
// --- trajectoires ---
const padY = () => G - 9, catY = () => G - 20;
function ascent(t) { const a = Math.max(0, t - .5); return { x: X.pad + Math.max(0, a - 1) ** 2 * 3.2, y: padY() - 13.2 * a * a, r: ease((a - 1.4) / 3) * .42 }; }
function boosterAt(q) { // q : secondes depuis la séparation ; attrapé à 6,2
  const o = ascent(dur().up), a = cl(q / 6.2), e = 1 - (1 - a) ** 1.7; return { x: mid(o.x, X.cat, ease(a * 1.15)), y: q < 1.4 ? o.y + 14 * q - 16 * Math.sin(q / 1.4 * Math.PI) : mid(o.y + 19.6, catY(), (e - .355) / .645 < 0 ? 0 : cl(((q - 1.4) / 4.8) ** .9 * (2 - ((q - 1.4) / 4.8) ** .9) * 1)), r: o.r + (q < 2.4 ? ease(q / 2) * -.75 : mid(-.75, -o.r, ease((q - 2.4) / 2.6))), on: (q > .9 && q < 2.1) || (q > 4 && q < 6.2) };
}
function shipAt(q) { // orbite, livraison, retour ; attrapé à 15
  const o = ascent(dur().up); if (q < 3.2) { const p = ease(q / 3.2), [x, y] = orbit(.62); return { x: mid(o.x, x, p), y: mid(o.y - 40, y, 1 - (1 - p) ** 2) + 0, r: mid(o.r, 1.5, p), z: mid(1, .36, p), on: q > .4 && q < 2.8, mode: 0 }; }
  if (q < 9.2) { const p = .62 + (q - 3.2) / 6 * .5, [x, y] = orbit(p); return { x, y, r: 1.5 + (p - .8) * .5, z: .36, on: false, mode: 1 }; }
  const p = cl((q - 9.6) / 5.4), e = p * (2 - p), flip = ease((p - .52) / .26); return { x: mid(430, X.cat, 1 - (1 - p) ** 1.8), y: mid(40, catY() - K * .5 + 4, e * mid(.82, 1, p)) , r: mid(-1.35, 0, flip), z: mid(.55, 1, cl(p * 1.7)), on: p > .56 && p < 1, mode: 2, hot: Math.sin(Math.PI * cl(p / .5)), hide: q < 9.6 };
}
// --- caméra ---
let cam = { x: 200, y: 200, z: 1 };
function aim(focus, dt) { const to = s.cine && focus ? focus : [200, VH / 2, 1], k = 1 - Math.exp(-dt * (s.cine ? 2.6 : 4)); cam.z += (to[2] - cam.z) * k; cam.x += (to[0] - cam.x) * k; cam.y += (to[1] - cam.y) * k; const hx = 200 / cam.z, hy = VH / 2 / cam.z; cam.x = Math.max(hx, Math.min(400 - hx, cam.x)); cam.y = Math.max(hy, Math.min(VH - hy, cam.y)); }
function towerPic(k, x, y, h, w) { pic(k, x - w / 2, y - h * .982, w, h); }
function draw(dt) {
  const d = dur(), n = cargo(), step = NAMES[ph], back = step === 'back' ? t / d.back * 18.5 : -1; let focus = null, cap = '';
  c.setTransform(D * U * cam.z, 0, 0, D * U * cam.z, D * U * (200 - cam.x * cam.z), D * U * (VH / 2 - cam.y * cam.z)); c.drawImage(bg, 0, 0, 400, VH);
  for (let i = 0; i < 4; i++) { c.globalAlpha = .5; const x = ((i * 137 + time * (2 + i)) % 560) - 150; c.drawImage(TEX.clouds[i % 3], x, G * (.28 + i * .13), 150, 46); } c.globalAlpha = 1;
  // orbite, station et satellites en service
  c.setLineDash([5, 5]); c.strokeStyle = 'rgba(160,220,235,.4)'; c.lineWidth = .9; c.beginPath(); for (let p = 0; p <= 1.001; p += .04) c.lineTo(...orbit(p)); c.stroke(); c.setLineDash([]);
  { const [x, y] = orbit((time * .006 + .16) % 1); for (const [k, u, v, z] of [['solaire_ar', 0, 0, 40], ['tubeh', 8.500, -1.500, 20], ['coeur', 17, -3, 20], ['solaire_av', 0, 0, 20], ['labom', -17, 3, 20]]) pic(k, x + u - z / 2, y + v - z / 2, z); }
  for (const o of sats) { o.p += dt * .012; o.a = Math.min(1, o.a + dt); const [x, y] = orbit(o.p % 1); c.globalAlpha = o.a; pic(o.k, x - 8, y - 8 + o.v, 16); c.globalAlpha = 1; }
  // mer et plateforme de capture
  const sea = G + 14; pic('plateforme', X.cat + 12 - 77, G + 2 - 77 * .5 - 21, 154);
  c.fillStyle = 'rgba(14,74,90,.55)'; c.beginPath(); c.moveTo(X.coast - 3, VH); c.lineTo(X.coast + 2, sea + 12); for (let x = X.coast; x <= 400; x += 3) c.lineTo(x, sea + 12 + Math.sin(x * .16 + time * 1.6) * 1.3 + Math.sin(x * .07 - time) * 1.2); c.lineTo(400, VH); c.fill();
  c.lineWidth = .8; for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(190,235,240,${.32 - i * .05})`; c.beginPath(); for (let x = X.coast + 6 + i * 2; x <= 400; x += 3) c.lineTo(x, sea + 12 + i * 15 + Math.sin(x * .13 + time * (1.5 - i * .2) + i * 2) * 1.6); c.stroke(); }
  towerPic('tourc', X.ctow, G - 6, K * 1.24, K * .36);
  // hall : la prochaine fusée se monte pendant le vol
  const hz = K / .77, hy = G + 2, roll = step === 'roll' ? ease(t / d.roll) : 1, prog = step === 'roll' ? 0 : cl((done() - d.roll) / (cycle() - d.roll) * (1 + .25 * s.lv.bras)); pic('hall', X.hall - hz / 2, hy - hz * .966, hz);
  if (prog > 0) { const h = K * prog, y = G - 5; c.save(); c.globalAlpha = .16; rocket('full', X.hall, y); c.globalAlpha = 1; c.beginPath(); c.rect(X.hall - 40, y - h, 80, h + 6); c.clip(); rocket('full', X.hall, y); c.restore(); if (prog < .99 && s.speed) add(() => { for (let i = 0; i < 9; i++) { const q = (time * 2.2 + i * .37) % 1, a = i * 2.1; c.fillStyle = `rgba(255,${190 + i % 3 * 20},120,${1 - q})`; c.fillRect(X.hall + (i % 2 ? 9 : -9) + Math.cos(a) * q * 9, y - h + q * q * 14 - q * 5, 1.1, 1.1); } const f = TEX.hash(time * 14 | 0, 4) > .4 ? .9 : .3; glow(X.hall - 9, y - h, 10, '190,225,255', f); glow(X.hall + 9, y - h, 10, '255,220,170', 1.2 - f); }); }
  if (step === 'roll' && roll < .3) rocket('full', mid(X.hall, X.pad, roll), G - 9); pic('hallf', X.hall - hz / 2, hy - hz * .966, hz);
  // cuves, pas de tir, tour
  const fuel = step === 'load' ? ease(t / d.load) : ph > 1 ? 1 : 0; for (const [k, x, z, a, b] of [['cuvek', X.tank - 8, 40, '#ff8a66', '#d5361c'], ['cuvem', X.tank + 13, 34, '#7fe0ee', '#1d8496']]) { pic(k, x - z / 2, G - z * .92, z); const p = ph < 2 ? 1 - fuel * .7 : .3 + .7 * prog, h = z * .4; c.fillStyle = '#14262c'; c.fillRect(x - 2.6, G - z * .3 - h - .6, 5.2, h + 1.2); c.fillStyle = lg(x - 2, 0, x + 2, 0, a, b); c.fillRect(x - 2, G - z * .3 - h * p, 4, h * p); }
  towerPic('tour', X.tow, G, K * 1.12, K * .29); c.fillStyle = lg(0, G - 8, 0, G, '#93a2a4', '#2c4046'); c.beginPath(); c.roundRect(X.pad - 25, G - 7, 62, 7, 2); c.fill();
  const linked = step === 'load' || step === 'count'; pic('poutre', X.pad + (linked ? 6 : 18), hatch() + 1, X.tow - X.pad - (linked ? 2 : 14), 6);
  // atelier souterrain et tapis
  pic('salle', 3, belt() - 53, 152, 152 * 250 / 640); for (let x = 144; x < X.tow + 6; x += 29.5) pic('tapis', x, belt() - 1, 30, 6);
  if (s.speed && !calm) add(() => { const f = TEX.hash(time * 9 | 0, 7); glow(52, belt() - 15, 7, '180,220,255', f > .5 ? .8 : .15); glow(116, belt() - 15, 7, '255,210,150', f < .5 ? .7 : .15); });
  if (step !== 'load') for (let i = 0; i < 3; i++) { const x = 40 + i * 32; pic(CARGO[(s.fly + i) % 6], x - 10, belt() - 17, 20); }
  let loaded = ph > 1 ? n : 0;
  // --- étapes ---
  if (step === 'roll') { const x = mid(X.hall, X.pad, roll); pic('porteur', x - 24, G - 13, 48, 48 * 150 / 420); if (roll >= .3) rocket('full', x, G - 9); focus = [x, G - 70, 1.9]; cap = 'Sortie de l’usine'; }
  if (step === 'load') {
    rocket('full', X.pad, padY()); const tr = 2.9, gap = (d.load - tr - .3) / (n - 1); let lead = [90, belt()]; for (let i = n - 1; i >= 0; i--) { const p = (t - i * gap) / tr; if (p >= 1) loaded++; else if (p > 0) { const at = crate(p, i + s.fly); if (i <= loaded + 1) lead = at; } }
    c.fillStyle = 'rgba(10,28,34,.9)'; c.fillRect(X.pad - 7, hatch() - 8, 6, 26); c.fillStyle = '#ffb45c'; c.fillRect(X.pad - 6.200, hatch() + 17 - 24 * loaded / n, 4.400, 24 * loaded / n); // la soute se remplit
    add(() => { for (let i = 0; i < 5; i++) { const q = (time * .9 + i / 5) % 1; glow(mid(X.tank, X.pad, q), G + 11, 4, '255,220,180', .7); } }); if (!calm) for (let i = 0; i < 4; i++) { const a = (time * .3 + i / 4) % 1; c.globalAlpha = .4 * (1 - a); const z = 8 + a * 22; c.drawImage(TEX.puffs[i], X.pad - 8 - a * 18 - z / 2, G - 50 + a * 10 - z / 2, z, z); } c.globalAlpha = 1;
    focus = t < d.load * .4 ? [120, belt() - 20, 2.1] : [X.pad + 10, hatch() + 20, 2]; cap = `${loaded} satellite${loaded > 1 ? 's' : ''} sur ${n} à bord`;
  }
  if (step === 'count') { const q = d.count - t; if (q < 1) { smoke(X.pad, G, 34 * (1 - q), 10, t); flame(X.pad, padY(), 6, 24 * (1 - q)); } rocket('full', X.pad, padY()); focus = [X.pad + 8, G - 70, 1.8]; cap = q > 3 ? 'Pleins terminés' : String(Math.ceil(q)); }
  if (step === 'up') { const a = ascent(t); smoke(X.pad, G + 1, 30 + Math.min(3, t) * 16, 20, t * 1.2, Math.max(0, 1 - t / 5)); c.save(); c.translate(a.x, a.y - K * .5); c.rotate(a.r); flame(0, K * .5, 6.500, 34 + t * 7); c.restore(); if (!calm) for (let i = 1; i < 10; i++) { const b = ascent(t - i * .12); if (t - i * .12 < .6) break; const z = 9 + i * 3; c.globalAlpha = .5 - i * .045; c.drawImage(TEX.puffs[i % 4], b.x - z / 2, b.y + 26 - z / 2, z, z); } c.globalAlpha = 1; rocket('full', a.x, a.y, a.r, 1, K * .5); focus = [a.x, a.y - 60, 1.7]; cap = t < 1.6 ? 'Décollage' : 'En route vers l’orbite'; }
  let caught = 0;
  if (back >= 0) {
    const q = back, b = boosterAt(q), o = shipAt(q), barge = mid(470, X.cat - 6, ease((q - 6.6) / 1.8)) + 170 * ease((q - 16.6) / 1.8), low = ease((q - 8.6) / 1), dk = G + 20 + Math.sin(time * 1.4) * .6;
    const arms = (y, shut, front) => { const L = X.ctow - 8 - (X.cat - 12), off = (front ? 6 : -6) * (1 - shut); c.save(); c.translate(X.cat - 12, y + off); c.globalAlpha = front ? 1 : .8; pic('poutre', 0, front ? -1 : -5, L, front ? 8 : 6); if (front) { c.fillStyle = '#d5361c'; c.fillRect(-1, 0, 3, 5); } c.restore(); };
    const armY = q < 9.6 ? catY() - K * .455 + low * 34 : catY() - K * .42 + ease((q - 15.6) / .9) * 30, shut = q < 9.6 ? ease((q - 5.4) / .7) * (1 - ease((q - 9.2) / .4)) : ease((q - 14.3) / .7) * (1 - ease((q - 16.2) / .4));
    arms(armY, shut, false);
    if (q > 6.6) { pic('barge', barge - 62, dk - 30, 124, 124 * 160 / 460); }
    // premier étage
    if (q < 6.2) { smoke(X.cat, G - 6, 26 * ease((q - 4.6) / 1.4), 12, t, .8); c.save(); c.translate(b.x, b.y - K * .27); c.rotate(b.r); if (b.on) flame(0, K * .27, 4.500, q > 4 ? 24 : 18); c.restore(); rocket('b', b.x, b.y, b.r, 1, K * .27); }
    else { const y = q < 8.6 ? catY() : mid(catY(), dk - 6, low); if (q < 7.6) smoke(X.cat, G - 6, 28, 12, t, .8 * (1 - seg(q, 6.2, 7.6))); rocket('b', X.cat - 6 + (q > 9 ? barge - (X.cat - 6) - 26 * ease((q - 9.6) / 1) : 0) + (q < 8.6 ? 6 : 6 * (1 - low)), y); }
    // vaisseau
    if (!o.hide) { if (q < 15) { c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.scale(o.z, o.z); if (o.hot) add(() => glow(0, 6, 46, '255,120,70', .85 * o.hot)); if (o.on) flame(0, K * .235, 4.500, o.mode ? 22 : 30); pic('u', -K * 30 / 166, -K * .235 - K * .02, K * 60 / 166, K); c.restore(); } else { const l2 = ease((q - 15.8) / .8), y = mid(catY() + 4, dk - 6, l2); if (q < 16) smoke(X.cat, G - 6, 26, 12, t, .8 * (1 - seg(q, 15, 16))); c.save(); c.translate(q > 16.6 ? barge + 18 : mid(X.cat, X.cat + 12, l2), y); pic('u', -K * 30 / 166, -K * .47, K * 60 / 166, K); c.restore(); } }
    arms(armY, shut, true);
    // livraison en orbite
    const need = Math.floor(seg(q, 3.6, 8.2) * n + .001); while (paid < need) { sats.push({ p: .62 + (q - 3.2) / 6 * .5 - .03, v: (paid % 3 - 1) * 5, a: 0, k: CARGO[(paid + s.fly) % 6] }); sats = sats.slice(-16); s.money += unit(); pop(Math.min(350, o.x), 152, '+' + M(unit())); paid++; }
    caught = q > 15 ? 2 : q > 6.2 ? 1 : 0; for (const [a, m] of [[6.2, 'Booster attrapé'], [15, 'Vaisseau attrapé']]) if (q > a && q - dt * s.speed * 18.5 / d.back <= a) { pop(X.cat, G - 105, m); add(() => glow(X.cat, armY, 40, '255,220,160', .9)); }
    focus = q < 1.2 ? [b.x, b.y - 30, 1.5] : q < 7 ? [b.x, b.y - 40, 1.8] : q < 9.3 ? [o.x, o.y + 20, 2.2] : q < 15.8 ? [o.x, o.y, 1.8] : [X.cat, G - 30, 1.7];
    cap = q < 1.2 ? 'Séparation des étages' : q < 5.6 ? 'Le booster revient' : q < 7.6 ? 'Booster attrapé' : q < 9.4 ? 'Satellites en orbite' : q < 14.6 ? 'Le vaisseau rentre' : q < 17 ? 'Vaisseau attrapé' : 'En révision, prête à revoler';
  }
  // étiquettes et gains
  if (!s.cine && VH > 440) { label(X.hall, G - hz * .93, 'Usine', `${Math.round(prog * 100)} %`, prog); label(X.pad + 18, G - K * 1.13, ph > 2 ? 'Pas de tir' : 'Soute', ph > 2 ? 'libre' : `${loaded}/${n}`, ph > 2 ? 0 : loaded / n, '#ffb45c'); label(X.cat + 16, G - K * 1.32, 'Capture', caught ? `${caught}/2` : `${Math.min(99, 85 + s.lv.arms * 5)} %`, caught ? caught / 2 : 0, '#7fe0a8'); }
  for (const p of pops) { p.t += dt; c.globalAlpha = Math.max(0, 1 - Math.max(0, p.t - 1) / .8); c.font = `700 ${12 / Math.sqrt(cam.z)}px "Barlow Condensed","Roboto Condensed",sans-serif`; c.textAlign = 'center'; c.lineWidth = 2.4; c.strokeStyle = 'rgba(4,24,30,.85)'; c.strokeText(p.m, p.x, p.y - p.t * 9); c.fillStyle = '#9ff0c0'; c.fillText(p.m, p.x, p.y - p.t * 9); } c.globalAlpha = 1; pops = pops.filter(p => p.t < 1.8);
  aim(focus, dt); if ($('#cap').textContent !== cap) $('#cap').textContent = cap;
}
// --- interface ---
const set = (el, h) => { if (el.innerHTML !== h && el._h !== h) { el._h = h; el.innerHTML = h; } };
function ui() {
  set($('#hud'), `<div><span class="n">${M(s.money)}</span><small>+${M(cargo() * unit() / cycle() * 60)} par minute</small></div><div><span class="n">Vol ${s.fly + 1}</span><small>Condor ${s.fly ? 'réutilisée' : 'neuve'}</small></div>`);
  const [n, a, b, d, go] = TABS[s.tab], card = k => { const [q, now, more] = UPS[k], full = s.lv[k] >= 3; return `<div class="card"><h3>${q}</h3><p>${now()}${full ? '' : `<br><b>${more}</b>`}</p><button class="buy" data-u="${k}" ${full || s.money < cost(k) ? 'disabled' : ''}>${full ? 'Au maximum' : M(cost(k))}</button></div>`; };
  set($('#panel'), `<div class="head"><div><h2>${n}</h2><p>${d}</p></div><button class="go" data-g="${go}">Voir</button></div><div class="cards">${card(a)}${card(b)}</div>`);
  const D0 = dur(), P = [ph ? cl((done() - D0.roll) / (cycle() - D0.roll) * (1 + .25 * s.lv.bras)) : 1, ph > 1 ? 1 : ph === 1 ? t / D0.load : 0, ph > 3 ? 1 : ph > 1 ? (t + (ph > 2 ? D0.count : 0)) / (D0.count + D0.up) : 0, ph > 3 ? t / D0.back : 0]; document.querySelectorAll('#tabs i b').forEach((e, i) => { e.style.width = cl(P[i]) * 100 + '%'; });
}
$('#tabs').innerHTML = TABS.map((x, i) => `<button data-t="${i}" aria-pressed="${i === s.tab}">${x[0]}<i><b></b></i></button>`).join('');
const tab = i => { s.tab = i; document.querySelectorAll('#tabs button').forEach((e, j) => e.setAttribute('aria-pressed', i === j)); ui(); }, jump = i => { ph = i; t = 0; paid = 0; };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target === cv && !s.cine) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 400, y = (e.clientY - r.top) / U; tab(x > X.coast ? 3 : y > G + 12 ? 1 : x < 105 ? 0 : 2); } return; } const d = b.dataset;
  if (d.t) tab(+d.t); if (d.u && s.money >= cost(d.u)) { s.money -= cost(d.u); const r = t / dur()[NAMES[ph]]; s.lv[d.u]++; t = r * dur()[NAMES[ph]]; ui(); } if (d.g) { jump(+d.g); if (!s.speed) $('[data-s="1"]').click(); }
  for (const k of ['s', 'c']) if (d[k]) { s[k === 's' ? 'speed' : 'cine'] = +d[k]; b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); } });
function size() { const r = $('#scene').getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; U = W / 400; VH = H / U; G = VH - (VH < 440 ? 96 : 112); if (img.full) backdrop(); }
const ALL = { ...DECOR }; for (const k of ['condor_b', 'condor_u', 'condor_b_m', 'condor_u_m', 'tour', 'tourc', 'poutre', 'cuvek', 'cuvem', 'solaire_ar', 'solaire_av', 'coeur', 'labom', 'tubeh', ...CARGO]) ALL[k] = ART[k];
Promise.all(Object.keys(ALL).map(k => new Promise(ok => { const i = img[k] = new Image(); i.onload = i.onerror = ok; i.src = 'data:image/webp;base64,' + ALL[k]; }))).then(() => {
  ui(); size(); paintRocket(); backdrop(); addEventListener('resize', size); new ResizeObserver(size).observe($('#scene')); if (calm) { s.speed = 1; }
  let prev = 0, n = 0; const loop = now => { const dt = Math.min(.05, (now - prev) / 1000); prev = now; time += dt * (s.speed ? 1 : 0); t += dt * s.speed; if (t >= dur()[NAMES[ph]]) { t = 0; ph++; if (ph > 4) { ph = 0; paid = 0; s.fly++; } } draw(s.speed ? dt : 0); if (!(n++ % 10)) ui(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  window.maq = { s, jump, at(p, x, cine) { ph = p; t = x; s.speed = 0; s.cine = cine ? 1 : 0; }, X };
});
}
