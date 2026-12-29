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
  function planet(k) { // calotte vue d'en haut : le soleil est à gauche
    if (cache[k]) return cache[k];
    const craters = Array.from({ length: 46 }, (_, i) => [hash(i, 3), hash(i, 7), .008 + hash(i, 11) ** 3 * .06]);
    return cache[k] = pixels(720, 330, (u, v) => {
      const X = (u - .5) * 2, y = v * 330 / 360, Y = 1 - y, r = Math.hypot(X, Y); if (r > 1) return [0, 0, 0, 0];
      const z = Math.sqrt(1 - r * r), px = X / (z + .35), py = Y / (z + .35); let c;
      if (k === 'mars') { const n = fbm(px * 2.2 + 3, py * 3.4), m = fbm(px * 9, py * 13 + 4); c = lerp([122, 48, 30], [232, 142, 92], ss(.28, .72, n) * .75 + m * .3); if (Math.abs(fbm(px * 2 + 8, py * 2) - .5) < .018) c = lerp(c, [70, 26, 20], .6); }
      else if (k === 'lune') { const n = fbm(px * 2 + 1, py * 2.6), m = fbm(px * 14, py * 16); c = lerp([112, 110, 106], [214, 210, 200], ss(.34, .62, n) * .7 + m * .4); }
      else { const n = fbm(px * 1.7 + 6.3, py * 2.1 + 2), m = fbm(px * 8, py * 8); c = n > .53 ? lerp(lerp([62, 104, 66], [186, 156, 100], ss(.4, .62, m)), [236, 232, 220], ss(.66, .72, n) * .5) : lerp([10, 58, 92], [36, 136, 158], ss(.38, .53, n)); const q = fbm(px * 3.2 + 20, py * 5 + fbm(px * 2, py * 2) * 2.2); c = lerp(c, [250, 250, 246], ss(.5, .7, q) * .92); }
      if (k !== 'earth') for (const [a, b, s] of craters) { const d = Math.hypot(px - (a - .5) * 4, (py - b * 2.4) * 1.3) / (s * 3); if (d < 1) { const e = (px - (a - .5) * 4) / (s * 3); c = d > .74 ? lerp(c, e > 0 ? [250, 236, 214] : [40, 30, 28], .3) : lerp(c, e < 0 ? [30, 24, 24] : [240, 220, 200], .22 * Math.abs(e) + .06); } }
      const li = Math.max(.1, Math.min(1.12, .62 - X * .55 + z * .25 + Y * .1)); c = c.map(q => Math.min(255, q * li));
      if (k !== 'lune') c = lerp(c, k === 'mars' ? [255, 176, 130] : [150, 226, 240], ss(.45, 0, z) * .65 * li);
      return [...c, ss(1, .994, r)]; });
  }
  // Paysage complet (relief, mer, sol, dalle), l'horizon est à y = 90.
  function land(W, gh, D, padX, padY) {
    const T = 90, H = T + gh + 40, c = mk(W * D, H * D), g = c.getContext('2d'); g.scale(D, D); let R = 1; const rnd = () => hash(R++, 77), grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
    [[58, 1.1, '#d98a78', '#eaa287'], [40, 2.3, '#a5605b', '#cf826c'], [22, 4.2, '#5f4448', '#9a5f56']].forEach(([h, f, a, b], i) => {
      const top = x => T - 6 - h * (.25 + .95 * fbm(x / W * 5 * f + i * 31, i * 9, 5)) * (.75 + .25 * i / 2);
      g.fillStyle = grad(T - h, T, a, b); g.beginPath(); g.moveTo(0, T); for (let x = 0; x <= W + 2; x += 2) g.lineTo(x, top(x)); g.lineTo(W + 2, T); g.fill();
      for (let x = 0; x < W; x += 2) { const d = top(x + 2) - top(x - 2); g.strokeStyle = d > 0 ? 'rgba(48,26,40,.2)' : 'rgba(255,214,170,.24)'; g.beginPath(); g.moveTo(x, top(x)); g.lineTo(x + d * 2 + rnd() * 5, top(x) + 4 + rnd() * h * .4); g.stroke(); }
    });
    g.fillStyle = grad(T - 7, T + 12, '#c98873', '#1f5f6c'); g.fillRect(0, T - 7, W, 20);
    for (let i = 0; i < W * .8; i++) { const y = T - 6 + rnd() * 17, x = rnd() * W, near = Math.max(0, 1 - Math.abs(x - W * .27) / (W * .13)); g.fillStyle = rnd() < near ? `rgba(255,232,190,${.5 + rnd() * .5})` : rnd() < .5 ? 'rgba(12,52,64,.4)' : 'rgba(240,176,150,.35)'; g.fillRect(x, y, 3 + rnd() * 13, .8); }
    g.fillStyle = grad(T + 8, H, '#8a6250', '#6d4a3e', '#35231f'); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 4; x += 4) g.lineTo(x, T + 9 + fbm(x / 34, 3) * 5); g.lineTo(W + 4, H); g.fill();
    for (let i = 0; i < W * gh / 26; i++) { const k = rnd(), y = T + 15 + k * (gh + 22), s = .5 + k * 2.4, x = rnd() * W; g.fillStyle = rnd() < .55 ? `rgba(34,20,18,${.12 + rnd() * .25})` : `rgba(240,184,144,${.08 + rnd() * .22})`; g.beginPath(); g.ellipse(x, y, s * (1 + rnd() * 2), s * .5, 0, 0, 7); g.fill(); }
    for (let i = 0; i < W / 5; i++) { const k = rnd(), x = rnd() * W, y = T + 14 + k * gh, h = 2 + k * 8; g.strokeStyle = rnd() < .5 ? '#3d3a2c' : '#a98358'; g.lineWidth = .8; g.beginPath(); for (let j = -2; j < 3; j++) { g.moveTo(x, y); g.quadraticCurveTo(x + j, y - h * .6, x + j * 2.2, y - h); } g.stroke(); }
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
  return { grain, clouds, puffs, planet, land, fbm, hash };
})();
