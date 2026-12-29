// Textures calculées une seule fois au démarrage : grain, nuages, fumée, sol, planètes.
const TEX = (() => {
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s / (1 - 2 * a + a || 1); };
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function pixels(w, h, f) { const c = mk(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const p = f(k / w, j / h, k, j); d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = p[3] * 255; } x.putImageData(d, 0, 0); return c; }
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const grain = pixels(160, 160, (u, v, x, y) => { const n = hash(x + 5, y + 91) - .5, g = n > 0 ? 255 : 0; return [g, g, g, Math.abs(n) * .2]; });
  const cloud = s => pixels(280, 90, (u, v) => {
    const n = fbm(u * 5 + s * 13, v * 3.2 + s * 7), e = 1 - Math.hypot((u - .5) * 2, (v - .6) * 2.3), a = ss(.36, .78, n * .75 + e * .5 - .02) * ss(0, .22, e);
    const l = ss(.2, .95, v) * .75 + (n - .5) * .7; return [...lerp([164, 94, 96], [255, 221, 184], Math.max(0, Math.min(1, l))), a * .95]; });
  const puff = s => pixels(110, 110, (u, v) => {
    const r = Math.hypot(u - .5, v - .5) * 2, n = fbm(u * 5 + s * 9, v * 5 + s * 4), a = ss(1, .45, r + (n - .5) * .9) * ss(1, .72, r), l = .55 + (.5 - u) * .45 + (.45 - v) * .55 + (n - .5) * 1.1;
    return [...lerp([146, 104, 98], [255, 241, 228], Math.max(0, Math.min(1, l))), a * .95]; });
  const clouds = [1, 2, 3].map(cloud), puffs = [1, 2, 3, 4].map(puff), cache = {};
  const EXO = { ocean: [[8, 74, 120], [70, 150, 130], [214, 200, 140], [250, 252, 250], .62], roche: [[96, 52, 60], [150, 84, 62], [228, 160, 108], [250, 216, 180], .5], terre: [[16, 84, 104], [70, 120, 76], [196, 176, 112], [248, 250, 246], .5], glace: [[120, 168, 196], [190, 216, 230], [246, 250, 252], [255, 255, 255], .46], foret: [[18, 88, 96], [34, 96, 58], [120, 164, 72], [244, 250, 236], .4] };
  function planet(k) { // calotte vue d'en haut : le soleil est à gauche
    if (cache[k]) return cache[k];
    const craters = Array.from({ length: 46 }, (_, i) => [hash(i, 3), hash(i, 7), .008 + hash(i, 11) ** 3 * .06]);
    return cache[k] = pixels(720, 330, (u, v) => {
      const X = (u - .5) * 2, y = v * 330 / 360, Y = 1 - y, r = Math.hypot(X, Y); if (r > 1) return [0, 0, 0, 0];
      const z = Math.sqrt(1 - r * r), px = X / (z + .35), py = Y / (z + .35); let c;
      if (k === 'mars') { const n = fbm(px * 2.2 + 3, py * 3.4), m = fbm(px * 9, py * 13 + 4); c = lerp([122, 48, 30], [232, 142, 92], ss(.28, .72, n) * .75 + m * .3); if (Math.abs(fbm(px * 2 + 8, py * 2) - .5) < .018) c = lerp(c, [70, 26, 20], .6); }
      else if (k === 'jup') { const w = fbm(px * 2.4, py * 7) * .5, b = fbm(3, py * 9 + w * 1.4, 4), n = fbm(px * 6 + 2, py * 26); c = lerp(lerp([150, 88, 58], [240, 214, 176], ss(.34, .62, b)), [252, 240, 218], n * .35); }
      else if (k === 'sat') { const b = fbm(5, py * 7 + fbm(px * 2, py * 3) * .4, 4), n = fbm(px * 4, py * 22); c = lerp(lerp([176, 136, 84], [246, 224, 170], ss(.3, .66, b)), [255, 244, 212], n * .3); }
      else if (EXO[k]) { const [a, b, d, e, sea] = EXO[k], n = fbm(px * 2.1 + a[0], py * 2.6 + a[1]), m = fbm(px * 8 + 3, py * 9), q = fbm(px * 3 + 9, py * 5 + fbm(px * 2, py * 2) * 2.4); c = n > sea ? lerp(b, d, ss(.35, .65, m)) : lerp(a, lerp(a, d, .4), ss(sea - .2, sea, n)); c = lerp(c, e, ss(.52, .72, q) * .85); }
      else if (k === 'lune') { const n = fbm(px * 2 + 1, py * 2.6), m = fbm(px * 14, py * 16); c = lerp([112, 110, 106], [214, 210, 200], ss(.34, .62, n) * .7 + m * .4); }
      else { const n = fbm(px * 1.7 + 6.3, py * 2.1 + 2), m = fbm(px * 8, py * 8); c = n > .53 ? lerp(lerp([62, 104, 66], [186, 156, 100], ss(.4, .62, m)), [236, 232, 220], ss(.66, .72, n) * .5) : lerp([10, 58, 92], [36, 136, 158], ss(.38, .53, n)); const q = fbm(px * 3.2 + 20, py * 5 + fbm(px * 2, py * 2) * 2.2); c = lerp(c, [250, 250, 246], ss(.5, .7, q) * .92); }
      if (k === 'lune' || k === 'mars') for (const [a, b, s] of craters) { const d = Math.hypot(px - (a - .5) * 4, (py - b * 2.4) * 1.3) / (s * 3); if (d < 1) { const e = (px - (a - .5) * 4) / (s * 3); c = d > .74 ? lerp(c, e > 0 ? [250, 236, 214] : [40, 30, 28], .3) : lerp(c, e < 0 ? [30, 24, 24] : [240, 220, 200], .22 * Math.abs(e) + .06); } }
      const li = Math.max(.1, Math.min(1.12, .62 - X * .55 + z * .25 + Y * .1)); c = c.map(q => Math.min(255, q * li));
      if (k !== 'lune') c = lerp(c, k !== 'earth' ? [255, 176, 130] : [150, 226, 240], ss(.45, 0, z) * .65 * li);
      return [...c, ss(1, .994, r)]; });
  }
  // Paysage complet (relief, mer, sol, dalle), l'horizon est à y = 90.
  let site = 'cap';
  const LAND = { // crêtes, bande d'eau, sol
    cap: { r: [[58, 1.1, '#d98a78', '#eaa287'], [40, 2.3, '#a5605b', '#cf826c'], [22, 4.2, '#5f4448', '#9a5f56']], g: ['#8a6250', '#6d4a3e', '#35231f'] },
    guyane: { r: [[34, 1.4, '#a99a78', '#d9b98a'], [30, 2.8, '#4d6b4b', '#8c9560'], [22, 6.5, '#1f3b2c', '#48693f']], g: ['#6a6a40', '#475232', '#1c2618'], palm: 1 },
    floride: { r: [[12, 1.2, '#b98f7c', '#e0b08c'], [12, 3.4, '#5d6f58', '#a09468'], [9, 7, '#2f4838', '#66744a']], g: ['#8c8258', '#5f6442', '#272c1e'], palm: 1 },
    mer: { r: [], g: ['#9aa4a4', '#5e6b70', '#1d2a2f'], deck: 1 },
  };
  function land(W, gh, D, padX, padY) { const L = LAND[site] || LAND.cap;
    const T = 90, H = T + gh + 40, c = mk(W * D, H * D), g = c.getContext('2d'); g.scale(D, D); let R = 1; const rnd = () => hash(R++, 77), grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
    L.r.forEach(([h, f, a, b], i) => {
      const top = x => T - 6 - h * (.25 + .95 * fbm(x / W * 5 * f + i * 31, i * 9, 5)) * (.75 + .25 * i / 2);
      g.fillStyle = grad(T - h, T, a, b); g.beginPath(); g.moveTo(0, T); for (let x = 0; x <= W + 2; x += 2) g.lineTo(x, top(x)); g.lineTo(W + 2, T); g.fill();
      for (let x = 0; x < W; x += 2) { const d = top(x + 2) - top(x - 2); g.strokeStyle = d > 0 ? 'rgba(48,26,40,.2)' : 'rgba(255,214,170,.24)'; g.beginPath(); g.moveTo(x, top(x)); g.lineTo(x + d * 2 + rnd() * 5, top(x) + 4 + rnd() * h * .4); g.stroke(); }
    });
    const sea0 = L.deck ? 34 : 7; g.fillStyle = grad(T - sea0, T + 12, '#c98873', '#1f5f6c'); g.fillRect(0, T - sea0, W, sea0 + 13);
    for (let i = 0; i < W * (L.deck ? 2 : .8); i++) { const y = T - sea0 + 1 + rnd() * (sea0 + 10), x = rnd() * W, near = Math.max(0, 1 - Math.abs(x - W * .27) / (W * .13)); g.fillStyle = rnd() < near ? `rgba(255,232,190,${.5 + rnd() * .5})` : rnd() < .5 ? 'rgba(12,52,64,.4)' : 'rgba(240,176,150,.35)'; g.fillRect(x, y, 3 + rnd() * 13, .8); }
    g.fillStyle = grad(T + 8, H, ...L.g); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, T + 9 + (L.deck ? 0 : fbm(x / 34, 3) * 5)); g.lineTo(W + 4, H); g.fill();
    if (L.deck) { g.strokeStyle = 'rgba(18,30,34,.35)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 9; i++) { const y = T + 9 + Math.pow(i / 9, 1.7) * gh; g.moveTo(0, y); g.lineTo(W, y); } for (let i = -12; i < 13; i++) { g.moveTo(W / 2 + i * W * .07, T + 9); g.lineTo(W / 2 + i * W * .16, H); } g.stroke(); g.fillStyle = '#d5452b'; g.fillRect(0, T + 9, W, 3); g.strokeStyle = '#e4ebe8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, T - 3); g.lineTo(W, T - 3); for (let x = 0; x < W; x += 16) { g.moveTo(x, T - 3); g.lineTo(x, T + 9); } g.stroke(); }
    for (let i = 0; i < (L.deck ? 0 : W * gh / 26); i++) { const k = rnd(), y = T + 15 + k * (gh + 22), s = .5 + k * 2.4, x = rnd() * W; g.fillStyle = rnd() < .55 ? `rgba(34,20,18,${.12 + rnd() * .25})` : `rgba(240,184,144,${.08 + rnd() * .22})`; g.beginPath(); g.ellipse(x, y, s * (1 + rnd() * 2), s * .5, 0, 0, 7); g.fill(); }
    for (let i = 0; i < (L.deck ? 0 : W / 5); i++) { const k = rnd(), x = rnd() * W, y = T + 14 + k * gh, h = 2 + k * 8; g.strokeStyle = rnd() < .5 ? '#3d3a2c' : '#a98358'; g.lineWidth = .8; g.beginPath(); for (let j = -2; j < 3; j++) { g.moveTo(x, y); g.quadraticCurveTo(x + j, y - h * .6, x + j * 2.2, y - h); } g.stroke(); }
    if (L.palm) for (let i = 0; i < 9; i++) { const x = W * (.02 + i * .125 + rnd() * .06), y = T + 13 + rnd() * 5, h = 15 + rnd() * 17, b = (rnd() - .5) * 9; if (Math.abs(x - padX) < W * .1) continue; g.strokeStyle = '#33291f'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + b, y - h); g.stroke(); g.lineWidth = 1.8; for (let j = 0; j < 7; j++) { const a = Math.PI * (1.02 + j * .16), r = 8 + rnd() * 5; g.strokeStyle = j % 2 ? '#24452f' : '#55753f'; g.beginPath(); g.moveTo(x + b, y - h); g.quadraticCurveTo(x + b + Math.cos(a) * r * .7, y - h + Math.sin(a) * r * .8 - 2, x + b + Math.cos(a) * r * 1.2, y - h + Math.sin(a) * r * .3 + 4); g.stroke(); } }
    // piste et dalle de béton
    const y = T + padY, w = Math.min(W * .3, 210), road = (dy, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(0, y + dy + 8); g.quadraticCurveTo(padX * .5, y + dy + 14, padX, y + dy + 8); g.stroke(); };
    road(2, '#4a3a36', 9); road(0, '#8d7a70', 7); road(-2, 'rgba(255,222,190,.25)', 1);
    g.fillStyle = '#2b1f1e'; g.beginPath(); g.ellipse(padX + 8, y + 15, w, 15, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.ellipse(padX + 8, y + 11, w * .97, 14, 0, 0, 7); g.clip(); g.fillStyle = grad(y - 3, y + 25, '#c0aa9c', '#7f6c64'); g.fillRect(padX - w, y - 5, w * 2 + 20, 34);
    g.strokeStyle = 'rgba(50,34,32,.4)'; g.lineWidth = 1; g.beginPath(); for (let i = -7; i < 8; i++) { g.moveTo(padX + i * w * .13, y - 4); g.lineTo(padX + i * w * .2, y + 28); } for (const q of [2, 9, 18]) { g.moveTo(padX - w, y + q); g.lineTo(padX + w + 20, y + q); } g.stroke();
    const q = g.createRadialGradient(padX, y + 9, 2, padX, y + 9, w * .55); q.addColorStop(0, 'rgba(22,14,14,.85)'); q.addColorStop(1, 'rgba(22,14,14,0)'); g.fillStyle = q; g.fillRect(padX - w, y - 5, w * 2, 34); g.restore();
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = .7; g.fillRect(0, 0, W, H);
    return { c, T, H };
  }
  const once = (k, f) => cache[k] || (cache[k] = f());
  const sea = (W, h, D) => once(['sea', W, h, D].join(), () => { const c = mk(W * D, h * D), g = c.getContext('2d'); g.scale(D, D); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#d98f73'); q.addColorStop(.12, '#4b7a80'); q.addColorStop(1, '#0a2f3b'); g.fillStyle = q; g.fillRect(0, 0, W, h);
    for (let i = 0; i < W * 5; i++) { const k = hash(i, 21) ** 1.6, y = k * h, x = hash(i, 22) * W * 1.1 - 10, sun = Math.max(0, 1 - Math.abs(x - W * .24) / (W * (.07 + k * .2))); g.strokeStyle = hash(i, 23) < sun ? `rgba(255,226,170,${.3 + .5 * hash(i, 24)})` : hash(i, 25) < .5 ? 'rgba(6,34,46,.4)' : 'rgba(150,196,196,.22)'; g.lineWidth = .6 + k * 1.8; const l = 4 + k * 34; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 1 - k * 4, x + l, y); g.stroke(); }
    g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, h); return c; });
  // Sol lunaire ou martien : la ligne de contact est à 32 % de la hauteur
  const surface = (kind, W, H, D) => once(['sol', kind, W, H, D].join(), () => { const h = H * .5, c = mk(W * D, h * D), g = c.getContext('2d'), m = kind === 'mars'; g.scale(D, D); const rock = kind === 'aster';
    const P = m ? [['#a5634c', '#d99470'], ['#8a4532', '#c4714e'], ['#c26a45', '#4f2015']] : rock ? [['#3d3430', '#8a7564'], ['#4a3d36', '#a88f78'], ['#8f7b68', '#241c19']] : [['#4a4a4a', '#8c8a86'], ['#5c5b59', '#aaa7a0'], ['#b9b5ab', '#3b3a39']];
    P.forEach(([a, b], i) => { const y0 = h * [.2, .25, .3][i], am = h * [.24, .15, .035][i], top = x => y0 - am * (fbm(x / W * [4, 6, 9][i] + i * 40 + (m ? 7 : 0), i * 5) * 1.7 - .35), q = g.createLinearGradient(0, y0 - am, 0, i < 2 ? y0 + am : h); q.addColorStop(0, i < 2 ? b : a); q.addColorStop(1, i < 2 ? a : b); g.fillStyle = q; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= W + 3; x += 3) g.lineTo(x, top(x)); g.lineTo(W + 3, h); g.fill();
      if (i < 2) for (let x = 0; x < W; x += 2) { const d = top(x + 2) - top(x - 2); g.strokeStyle = d > 0 ? 'rgba(20,10,12,.24)' : 'rgba(255,240,220,.2)'; g.beginPath(); g.moveTo(x, top(x)); g.lineTo(x + d * 2, top(x) + am * (.2 + hash(x, i) * .6)); g.stroke(); } });
    for (let i = 0; i < 26; i++) { const k = hash(i, 31), y = h * (.36 + k * .62), x = hash(i, 32) * W, r = 4 + k * k * W * .12 * hash(i, 33); g.fillStyle = 'rgba(20,12,12,.38)'; g.beginPath(); g.ellipse(x, y, r, r * .28, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,232,206,.42)'; g.lineWidth = 1 + k; g.beginPath(); g.ellipse(x, y, r, r * .28, 0, .2, 2.9); g.stroke(); }
    for (let i = 0; i < W * 3; i++) { const k = hash(i, 41), y = h * (.33 + k * .67), x = hash(i, 42) * W, s = .5 + k * 3.4 * hash(i, 43); g.fillStyle = 'rgba(16,8,8,.4)'; g.beginPath(); g.ellipse(x + s * .8, y + s * .3, s * 1.5, s * .5, 0, 0, 7); g.fill(); g.fillStyle = m ? '#cf835f' : '#c9c5bb'; g.globalAlpha = .7; g.beginPath(); g.ellipse(x, y - s * .2, s, s * .7, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, h); g.fillRect(0, 0, W, h); return c; });
  const lz = (W, gh, D, x, y) => once(['lz', site, W, gh, D, x, y].join(), () => land(W, gh, D, x, y));
  return { set site(v) { site = v; }, lz, sea, surface, grain, clouds, puffs, planet, land, fbm, hash };
})();
