{
const $ = id => document.getElementById(id), KEY = 'cap-orbite-v1', DAY = 2000;
let trouble = null, tab = 'base', speed = 1, acc = 0, flight = null, down = false, dirty = true, last = {}, held = null, sub = 'tech', bsub = 'jeu', owed = 0, osub = 'sat', usub = 'ch', gpv = '', probe = null, stock = null;

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- dessins : une seule source SVG, pour les listes et pour la scène ---------- */
// personnalisation : couleur du corps [nom, 6 nuances, encre], couleur vive [nom, moyenne, sombre, claire], emblème
const SKINS = [['Blanc', ['#c9cfce', '#fff', '#f1f0ea', '#a9b4b5', '#6d7f83', '#93a3a5'], '#0f3b46'], ['Nuit', ['#22343d', '#6b8592', '#2d4552', '#16262e', '#0a151a', '#2c414b'], '#f3e3c8'], ['Sable', ['#cdb58f', '#fff1d3', '#ead2a6', '#ad8f63', '#73593a', '#9c8160'], '#4a2d16'], ['Menthe', ['#a5cfc3', '#eefff8', '#c6e8dc', '#7ea99d', '#4b7268', '#77a095'], '#0f3b46']];
const ACCS = [['Rouge', '#d5361c', '#7d1c0c', '#ff7a5c'], ['Turquoise', '#1b8ea3', '#0b4653', '#6fdcec'], ['Or', '#d39a25', '#7a5210', '#ffe08a'], ['Violet', '#7a52b8', '#3c2466', '#c4a4f4']];
const LOGOS = [['Planète', a => `<circle r="2.2" fill="${a}"/><path d="M-3.2 1.4q3-4 6-2.4" stroke="#0f3b46" stroke-width=".7" fill="none"/>`], ['Étoile', a => `<path d="M0-3.200l.9 2.100 2.300.200-1.700 1.500.5 2.300L0 1.700l-2 1.200.5-2.300-1.700-1.500 2.300-.200z" fill="${a}"/>`], ['Montagne', a => `<path d="M-3.400 2.400L-.6-2.400l1.500 2.300.9-1.200 1.900 3.700z" fill="${a}"/><path d="M-1.300-1.200l.7-1.200.8 1.200-.8.500z" fill="#fff"/>`], ['Gypaète', a => `<path d="M-3.600-1.300q2.200-.6 3.600 1.300 1.400-1.900 3.600-1.300-1.700.9-2.200 2.300L.5 1.200 0 2.900l-.5-1.700-.9-.2q-.5-1.400-2.200-2.300z" fill="${a}"/>`]];
const brand = () => (G.s && G.s.brand) || { n: 'Cap Orbite', skin: 0, acc: 0, logo: 0 };
const SHAPES = { // demi-largeur, hauteur totale, hauteur du premier étage, couleur
  moineau: [6, 96, 58, '#f7f7f4'], faucon: [7, 140, 88, '#f7f7f4'], lourd: [7, 140, 88, '#f7f7f4'], condor: [13, 160, 92, '#c4d0d2'], titan: [17, 164, 94, '#c4d0d2'],
  get perso() { const d = G.s ? G.s.design : DESIGN, [w, h, b] = [[5.5, 104, 62], [7, 130, 80], [8.5, 150, 93], [10, 160, 99]][d.size]; return [d.side ? w * .8 : w, h, b]; }, get perso1() { return this.perso; },
};
const steely = id => id === 'condor' || id === 'titan', twin = id => id === 'lourd' || (id === 'perso' && !!G.s && !!G.s.design.side), broad = id => steely(id) || twin(id);
// images 3D (outils/modeles.py) : une seule copie dans la page, les listes y renvoient
const TINT = [[1, 1, 1], [.2, .29, .37], [1, .86, .62], [.7, .95, .86]], hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const img = {}, defs = document.body.appendChild(document.createElement('div')); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; defs.setAttribute('aria-hidden', 'true');
defs.innerHTML = '<svg width="0" height="0">' + Object.keys(ART).filter(k => SATS[k] || /^(roverv|oeil4|bulle|port$|essaim|tete|moteur|coque|elec|panneau)/.test(k)).map(k => `<image id="i-${k}" width="64" height="64" href="data:image/webp;base64,${ART[k]}"/>`).join('') + Object.keys(ROCKETS).flatMap(r => ['full', 'boost', 'up'].map(q => `<image id="r-${r}-${q}" y="6" height="166"/>`)).join('') + '</svg>';
const sprite = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const satArt = f => sprite(f === 'rover' ? 'roverv' : f), partArt = sprite, face = a => sprite('tete' + a.i % 4);
function rocketArt(id, part) { const H = SHAPES[id][1]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${part ? (broad(id) ? '10 6 60 166' : '15 6 50 166') : `${40 - (H + 8) * .4} ${166 - H} ${(H + 8) * .8} ${H + 8}`}" aria-hidden="true"><use href="#r-${id}-${part || 'full'}"/></svg>`; }
const sheet = (w, h) => { const q = document.createElement('canvas'); q.width = q.naturalWidth = w; q.height = w && h; q.complete = true; return q; };
function tinted(k) { // couleurs de l'entreprise : le calque _m dit où peindre (rouge = coque, vert = bande)
  const I = img[k], M = img[k + '_m'], w = I.naturalWidth, h = I.naturalHeight, q = sheet(w, h), g = q.getContext('2d', { willReadFrequently: true }), n = sheet(w, h), m = n.getContext('2d', { willReadFrequently: true }), s = TINT[brand().skin], a = hex(ACCS[brand().acc][1]);
  g.drawImage(I, 0, 0); if (!M) return q; m.drawImage(M, 0, 0, w, h); const P = g.getImageData(0, 0, w, h), d = P.data, z = m.getImageData(0, 0, w, h).data, dark = brand().skin === 1 ? .55 : 0;
  for (let i = 0; i < d.length; i += 4) { const u = z[i] / 255, v = z[i + 1] / 255; if (!d[i + 3] || u + v < .02) continue; const l = Math.max(0, (d[i] + d[i + 1] + d[i + 2]) / 3 - 205) * dark; for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - u - v) + u * (d[i + j] * s[j] + l) + v * d[i + j] * (a[j] * 1.12 + .03); }
  g.putImageData(P, 0, 0); return q;
}
let painted = '', emblem = null, iconT = 0;
function compose(id, part, L) { // assemble une fusée : 6 points par unité de dessin
  const [w, H, B] = SHAPES[id], base = id.replace('1', ''), steel = steely(id), two = twin(id), src = id === 'lourd' ? 'faucon' : base === 'perso' ? 'p' + (G.s ? G.s.design : DESIGN).size : id, W = two || steel ? 60 : 50, q = sheet(W * 6, 996), g = q.getContext('2d'), sx = base === 'perso' && two ? .8 : 1, c = W / 2, bd = brand(), yb = 164 - B, sk = SKINS[bd.skin];
  g.scale(6, 6); const put = (k, x) => { const i = L[k], z = i.naturalWidth / 6 * sx; g.drawImage(i, x - z / 2, 0, z, 166); };
  const sides = two && part !== 'up' && id !== 'perso1' ? [c - 2 * w - 2, c + 2 * w + 2] : [];
  if (part !== 'boost') { put(src + '_u', c); const z = steel ? w / 9.5 : w / 6; g.save(); g.translate(c - w * (steel ? .42 : .22), 164 - H + (steel ? 34 : 20)); g.scale(z, z); g.drawImage(emblem, -4, -4, 8, 8); g.restore(); }
  if (part !== 'up') {
    for (const x of sides) { put(src + '_b', x); const z = 20 * w / 7; g.drawImage(L.nez, x - z / 2, yb - z + .4, z, z); }
    put(src + '_b', c); g.save(); g.translate(c + w * (steel ? .22 : .3), yb + B * .5); g.rotate(-Math.PI / 2); g.font = `700 ${steel ? 8 : w * 1.02}px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif`; g.textAlign = 'center'; g.fillStyle = steel ? '#12262d' : sk[2]; g.globalAlpha = .85; g.fillText(bd.n, 0, 0, B * .62); g.restore();
  }
  return q;
}
function paint() { // l'ancienne image reste affichée jusqu'à ce que la nouvelle soit prête
  const k = JSON.stringify([brand(), G.s && G.s.design]); if (k === painted || !img.ok) return; painted = k; const I = new Image(), a = ACCS[brand().acc];
  I.onload = () => {
    if (k !== painted) return; emblem = I; const L = {}, get = n => L[n] = L[n] || tinted(n); for (const n in ART) if (/^(moineau|faucon|condor|titan)_[bu]$/.test(n) || n === 'nez' || n === `p${(G.s ? G.s.design : DESIGN).size}_b` || n === `p${(G.s ? G.s.design : DESIGN).size}_u`) get(n);
    for (let i = 0; i < 10; i++) img['pas' + i] = tinted('astro' + i);
    const todo = []; for (const r in ROCKETS) for (const p of ['full', 'boost', 'up']) { const q = img[r + p] = compose(r, p, L); todo.push([`r-${r}-${p}`, q, broad(r) ? 10 : 15]); } img.perso1boost = compose('perso1', 'boost', L);
    clearTimeout(iconT); const next = () => { const x = todo.shift(); if (!x) return; const [n, q, u] = x, s = sheet(q.width / 2, 498), e = document.getElementById(n); s.getContext('2d').drawImage(q, 0, 0, s.width, 498); e.setAttribute('x', u); e.setAttribute('width', q.width / 6); e.setAttribute('href', s.toDataURL('image/webp', .9)); iconT = setTimeout(next, 12); }; next();
  };
  I.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 8 8" width="96" height="96">${LOGOS[brand().logo][1](a[1])}</svg>`);
}
Promise.all(Object.keys(ART).map(k => new Promise(ok => { const i = img[k] = new Image(); i.onload = i.onerror = ok; i.src = 'data:image/webp;base64,' + ART[k]; }))).then(() => { img.ok = 1; paint(); });

/* ---------- pages ---------- */
const t0 = x => Math.floor(x).toLocaleString('fr-FR'), dec = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const btn = (a, v, txt, off, cls = '') => `<button class="b ${cls}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${txt}</button>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></div>`;
const dots = l => `<span class="dots" aria-label="niveau ${l} sur 3">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const row = (art, h, p, right = '', extra = '') => `<div class="r ${art ? '' : 'w'}">${art || ''}<div><h3>${h}</h3><div class="p">${p}</div>${extra}</div><div>${right}</div></div>`;
function upg(b) {
  const s = G.s, x = BUILD[b], l = s.lvl[b], c = x.c[l], nx = x.v[l + 1];
  if (b === 'pas2') return row('', x.n, l ? 'En service : deux tirs peuvent se suivre.' : 'Un deuxième pas au second plan : deux tirs peuvent se suivre.', c === undefined ? '' : btn('upg', b, 'Construire<br>' + fmt(c), s.money < c));
  return row('', x.n, `${dec(x.v[l])} ${x.u}${nx !== undefined ? `, puis ${dec(nx)}` : ' (niveau maximal)'}`, c === undefined ? '' : btn('upg', b, 'Agrandir<br>' + fmt(c), s.money < c));
}
// --- courbes de la bourse : une seule ligne, la valeur du jour touché s'affiche au-dessus ---
const pcts2 = x => Math.round(x * 100);
const quote = v => fmt(v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100);
function curve(id, L, mark) { // L : un cours par jour, le dernier est celui d'aujourd'hui
  const n = L.length; if (n < 3) return '<p class="p">La courbe apparaîtra dans quelques jours.</p>'; const lo0 = Math.min(...L, mark || 1e15), hi0 = Math.max(...L, mark || 0), pad = Math.max((hi0 - lo0) * .12, hi0 * .01), lo = lo0 - pad, hi = hi0 + pad, X = i => i / (n - 1) * 300, Y = v => 104 - (v - lo) / (hi - lo) * 96, line = L.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const on = probe && probe.id === id, i = on ? Math.max(0, Math.min(n - 1, Math.round(probe.q * (n - 1)))) : n - 1, ago = n - 1 - i;
  return `<div class="cv" data-cv="${id}"><div class="cvt"><b>${quote(L[i])}</b> <span>${ago ? `il y a ${ago} jour${ago > 1 ? 's' : ''}` : 'aujourd’hui'}, pour 1 %</span></div><div class="cvg"><svg viewBox="0 0 300 108" preserveAspectRatio="none" role="img" aria-label="Cours sur ${n - 1} jours : de ${quote(L[0])} à ${quote(L[n - 1])}, plus bas ${quote(lo0)}, plus haut ${quote(hi0)}"><path d="${line}L300 108L0 108Z" fill="#0f7f96" opacity=".12"/>${[8, 56, 104].map(y => `<path d="M0 ${y}H300" stroke="#c9d6d5" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}${mark ? `<path d="M0 ${Y(mark).toFixed(1)}H300" stroke="#4d666c" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>` : ''}<path d="${line}" fill="none" stroke="#0f7f96" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${on ? `<path d="M${X(i)} 0V108" stroke="#0c2a31" stroke-width="1" vector-effect="non-scaling-stroke"/>` : ''}</svg><i style="left:${(X(i) / 3).toFixed(2)}%;top:${(Y(L[i]) / 1.08).toFixed(2)}%"></i></div><div class="cvx"><span>il y a ${n - 1} j</span>${mark ? '<span>pointillés : prix payé</span>' : ''}<span>aujourd’hui</span></div></div>`;
}
const spark = L => { const lo = Math.min(...L), hi = Math.max(...L); return `<svg class="spk" viewBox="0 0 60 26" aria-hidden="true"><path d="${L.map((v, i) => `${i ? 'L' : 'M'}${(i / (L.length - 1) * 56 + 1).toFixed(1)} ${(23 - (v - lo) / (hi - lo || 1) * 20).toFixed(1)}`).join('')}" fill="none" stroke="#0f7f96" stroke-width="2" stroke-linejoin="round"/></svg>`; };
const move = (a, b) => { const q = Math.round((b / a - 1) * 100); return q ? `<span class="${q > 0 ? 'good' : 'bad'}">${q > 0 ? '▲ +' : '▼ −'}${Math.abs(q)} %</span>` : '<span>stable</span>'; };
function firmSheet(k) { // fiche d'une entreprise cotée
  const s = G.s, x = G.firm(k), v = G.quoteOf(k) / 100, h = s.bourse.hold[k], L = G.past(k).map(v => v / 100), n = h ? h.n : 0, left = G.room2(k), riv = x.riv !== undefined, buy = q => { const m = Math.min(q, left), c = v * m * (1 + TRADE); return btn('stk', `${k}:${q}`, `Acheter ${dec(m)} %<br>${fmt(c)}`, left <= 0 || s.money < c); };
  let o = `<h2>${x.n}</h2><p class="p">${riv ? `Votre rival au classement. Chaque pour cent rapporte ${quote(x.v * x.y / 100)} par jour. À 51 %, vous en prenez le contrôle : il quitte les courses et devient votre filiale.` : `${x.d}. Chaque pour cent rapporte ${quote(x.v * x.y / 100)} par jour. Dès ${SEAT} %, vous siégez au conseil : ${x.perk}.`}</p>` + curve('f' + k, L, h ? h.c / h.n : 0);
  if (h) { const w = v * h.n * (1 - TRADE), g = w - h.c; o += `<p>Vous possédez <b>${dec(h.n)} %</b>, payés ${fmt(h.c)}. Vendus maintenant : ${fmt(w)}, ${Math.abs(g) < .5 ? 'autant que votre mise' : `soit <b class="${g > 0 ? 'good' : 'bad'}">${g > 0 ? '+' : '−'}${fmt(Math.abs(g))}</b>`}.</p>`; } else o += '<p class="p">Au pire, une action perd de sa valeur. Vous ne pouvez jamais perdre plus que la somme placée.</p>';
  if (riv && n >= 51) o += btn('ctrl', x.riv, 'Prendre le contrôle', 0, 'hot big'); else o += `<div class="row" style="margin-top:12px">${buy(5)}${buy(10)}</div>`;
  if (h) o += `<div class="row" style="margin-top:10px">${btn('stk', `${k}:-${Math.min(5, n)}`, `Vendre ${dec(Math.min(5, n))} %`, 0, 'alt')}${btn('stk', `${k}:-100`, 'Tout vendre', 0, 'alt')}</div>`;
  return o + `<p class="p" style="margin-top:12px">Frais de bourse : ${TRADE * 100} % à chaque opération.</p><div style="height:12px"></div>` + btn('close', '', 'Fermer', 0, 'alt big');
}
const PAGES = {
  bourse() {
    const s = G.s, b = s.bourse, own = Object.keys(b.hold), val = own.reduce((a, k) => a + G.quoteOf(k) / 100 * b.hold[k].n, 0);
    let h = `<h2>${esc(s.brand.n)} en bourse</h2>`;
    if (!b.on) h += `<p class="p">Vendez une partie de votre entreprise pour recevoir beaucoup d’argent d’un coup. Vous gardez toujours la majorité : 49 % au plus sont à vendre.</p>` + row('', 'Entrer en bourse', G.canList() ? `Vous vendez 10 % et recevez environ ${fmt(G.worth() * 1.08 * .1 * .965)}` : `Il faut 5 tirs réussis (${Math.min(5, s.st.ok)} sur 5) et 3 contrats livrés (${Math.min(3, s.st.contracts)} sur 3)`, btn('ipo', '', 'Voir', !G.canList(), 'hot'));
    else {
      h += curve('moi', b.h.map(v => v / 100)); h += `<div class="kv"><div><b>${fmt(Math.round(b.px))}</b><span>valeur de l’entreprise</span></div><div><b>${100 - pcts2(b.fl)} %</b><span>à vous</span></div><div><b>${Math.round(b.conf)} / 100</b><span>confiance</span></div></div>${bar(b.conf / 100)}<p class="p" style="margin-top:8px">Un tir réussi ou un contrat livré augmente la confiance, un échec la fait baisser. Le cours suit la confiance et vos revenus.</p>`;
      const up = Math.min(.05, FLOAT_MAX - b.fl), dn = Math.min(.05, b.fl), c = b.px * dn * (1 + dn * .125) * (1 + TRADE);
      h += `<div class="row" style="margin-top:12px">${btn('issue', '', up > .001 ? `Vendre ${pcts2(up)} %<br>+${fmt(b.px * up * (1 - up * .15) * (1 - TRADE))}` : 'Maximum<br>vendu', up < .001)}${btn('recall', '', dn > .001 ? `Racheter ${pcts2(dn)} %<br>${fmt(c)}` : 'Tout est<br>à vous', dn < .001 || s.money < c, 'alt')}</div>`;
      const g = b.goal, q = G.goalGot(); h += '<h2>Objectif des actionnaires</h2>' + (g ? row('', g.k === 'ok' ? `${g.n} tirs réussis` : `${g.n} contrats livrés`, `Encore ${g.left} jours. Prime : ${fmt(g.m)}`, `<b class="num" style="font-size:22px">${q} / ${g.n}</b>`, bar(q / g.n)) : `<p class="p">${b.won ? `${b.won} objectif${b.won > 1 ? 's' : ''} atteint${b.won > 1 ? 's' : ''}. ` : ''}Le prochain arrive dans ${Math.max(1, b.next - s.day)} j. S’il est manqué, seule la confiance baisse.</p>`);
      h += `<h2>Part des bénéfices versée</h2><p class="p">Verser un dividende augmente peu à peu la confiance. Il vous coûte ${G.payout() ? fmt(G.payout()) + ' par jour' : 'zéro en ce moment'}.</p><div class="seg">${DIVS.map((x, i) => `<button class="b ${b.div === i ? '' : 'alt'}" data-a="div" data-v="${i}" aria-pressed="${b.div === i}">${x.n}</button>`).join('')}</div>`;
    }
    h += `<h2>Acheter des actions</h2>${own.length ? `<div class="kv"><div><b>${fmt(Math.round(val))}</b><span>vos actions</span></div><div><b>+${quote(G.divRev())}</b><span>par jour</span></div><div><b>${own.filter(k => G.seat(k) && FIRMS[k]).length}</b><span>conseil${own.filter(k => G.seat(k) && FIRMS[k]).length > 1 ? 's' : ''}</span></div></div>` : '<p class="p">Achetez quand le cours est bas, revendez quand il est haut. Chaque action rapporte aussi un peu tous les jours. Le jeu n’achète jamais d’actions sans vous.</p>'}`;
    h += G.listed().map(k => { const x = G.firm(k), L = G.past(k, 30), n = b.hold[k], v = L[30] / 100; return `<div class="r w"><div><h3>${x.n}</h3><div class="stk">${spark(L)}<div class="p">${x.d}<br>${quote(v)} pour 1 % ${move(L[0], L[30])}${n ? `<br><b>Vous avez ${dec(n.n)} %</b>${G.seat(k) && x.perk ? `, ${x.perk}` : ''}` : ''}</div></div></div><div>${btn('firm', k, 'Ouvrir', 0, n ? '' : 'alt')}</div></div>`; }).join('');
    return h + '<p class="p" style="margin-top:10px">Les pourcentages montrent l’évolution sur 30 jours.</p>';
  },
  base() {
    const todo = G.s.finds.length, seg = [['jeu', 'Mission'], ['fin', 'Argent'], ['bou', 'Bourse'], ['riv', 'Rivaux'], ['mus', 'Musée'], ['opt', 'Options']].map(([i, n]) => `<button class="b ${bsub === i ? '' : 'alt'}" data-a="bsub" data-v="${i}" aria-pressed="${bsub === i}">${n}${i === 'fin' && todo ? '<i></i>' : ''}</button>`).join('');
    return `<div class="seg six">${seg}</div>` + (bsub === 'bou' ? PAGES.bourse() : bsub === 'fin' ? PAGES.argent() : bsub === 'riv' ? PAGES.rivaux() : bsub === 'mus' ? PAGES.musee() : bsub === 'opt' ? PAGES.options() : PAGES.mission());
  },
  jour() {
    const s = G.s, x = G.daily(), [n, k] = DAILY[x.k], [m, q] = G.dayPay(), g = Math.min(k, G.dayGot());
    return `<section class="day"><div><small>Défi du jour${x.run ? `, série de ${x.run} jour${x.run > 1 ? 's' : ''}` : ''}</small><h3>${n}</h3>${x.ok ? '<div class="p">Réussi ! Le prochain arrive demain, avec une récompense plus grande.</div>' : `<div class="p">Récompense : ${fmt(m)} et ${q} recherche</div>${k > 1 ? bar(g / k) : ''}`}</div><b class="num good" style="font-size:22px">${x.ok ? 'Gagné' : `${g} / ${k}`}</b></section>`;
  },
  histoire() {
    const s = G.s, k = s.story.k; if (!k) return ''; const q = STORIES[k], n = Object.keys(s.story.done).length;
    return `<section class="tale"><div class="p">Histoire ${n + 1} sur ${Object.keys(STORIES).length}</div><h2>${q.n}</h2><div class="p">${q.d}</div><div class="row" style="margin-top:12px">${btn('tale', '', 'Vivre l’histoire', 0, 'hot')}</div></section>`;
  },
  enchere() {
    const s = G.s, b = s.bid; if (!b) return ''; const p = G.bidNext(), ok = G.bidOk();
    return `<section class="ev"><div class="r" style="border:0;padding:0">${satArt(b.f)}<div><h2 style="margin:0 0 4px">Enchère : ${SATS[b.f].n}</h2><div class="p">${esc(b.who)} choisira le moins cher. ${RIVALS[b.riv].n} propose ${fmt(b.p)}. Cela vous coûterait environ ${fmt(b.c)}, fusée comprise. Il reste ${b.left} j.</div></div><div></div></div><div class="row" style="margin-top:10px">${btn('bid', '', `Proposer ${fmt(p)}`, !ok)}${btn('bidout', '', 'Laisser au rival', 0, 'alt')}</div>${ok ? '' : `<p class="p" style="margin-top:8px">${s.jobs.length >= 4 ? 'Vous avez déjà 4 contrats en cours.' : 'Plus bas, vous n’y gagneriez presque rien.'}</p>`}</section>`;
  },
  pilotes() {
    const s = G.s; return '<h2 id="pil">Missions à piloter</h2><p class="p">Vous tenez les commandes. Chaque étoile ajoute 10 % aux revenus de ce monde, pour toujours. Un vol raté ne coûte rien.</p>' + Object.entries(PILOT).map(([k, P]) => { const p = s.pil[k], n = G.stars(k), w = G.pilWait(k), op = !!s.st.sat[k], go = G.pilReady(k);
      return row(satArt(k), P.n, `${P.d}<br>${op ? `<span class="star" role="img" aria-label="${n} étoiles sur 3">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>${p && p.best && P.m ? ` record ${p.best} ${P.m}` : ''}${w ? `<br>Prochain départ dans ${w} j` : ''}` : `S’ouvre avec : ${SATS[k].n}`}`, btn('pilot', go ? k : k + ':1', go ? 'Partir' : 'S’entraîner', 0, go ? '' : 'alt')); }).join('');
  },
  rovers() {
    const s = G.s, v = s.rov, mars = !!s.st.sat.mars, wait = v.at - s.day; let h = '<h2 id="rov">Rover martien</h2>'; const cav = Object.keys(v.cave).length;
    if (!mars) return h + row(satArt('rover'), 'Un rover vous attend sur Mars', 'Il se conduit au doigt dès votre premier habitat. En attendant, essayez-le dans le désert, sans gain.', btn('rover', 'essai', 'Essayer', 0, 'alt'));
    h += row(satArt('rover'), v.n ? `${v.n} sortie${v.n > 1 ? 's' : ''}` : 'Prêt pour sa première sortie', `Roches : recherche et argent. Glace : jusqu’à +25 % de revenus pour la colonie (${Math.min(25, v.ice)} % acquis). Grottes trouvées : ${cav} sur 3, ${CAVE_HOME} logements chacune.${wait > 0 ? `<br>Batterie en charge, ${wait} j` : ''}`);
    return h + Object.entries(LANDS).map(([i, x]) => { const op = G.rovOpen(i); return row('', x.n, op ? `${x.d}<br>${v.cave[i] ? 'Grotte découverte' : 'Une grotte à trouver'}${v.best[i] ? `, record ${v.best[i]} m` : ''}` : `S’ouvre après ${x.need} sorties`, op ? btn('rover', i, wait > 0 ? `Dans ${wait} j` : 'Partir', wait > 0) : ''); }).join('') + row('', 'Désert d’entraînement', 'Sans gain, autant de fois que vous voulez', btn('rover', 'essai', 'Essayer', 0, 'alt'));
  },
  etoiles() {
    const s = G.s, e = s.exo, n = G.scopes(), S4 = e.a, w = e.go && e.L.find(w => w.i === e.go.w), hello = e.hello && e.L.find(w => w.i === e.hello); let h = '';
    if (hello) h += `<section class="tale"><div class="p">Message reçu</div><h2>L’arche est arrivée</h2><div class="p">Le voyage vers ${hello.n} est terminé. L’équipage vous envoie ses premières images.</div><div class="row" style="margin-top:12px">${btn('hello', '', 'Voir l’arrivée', 0, 'hot')}</div></section>`;
    h += '<h2>Télescopes</h2>' + row(satArt('science'), e.ready ? 'Une étoile à examiner' : e.scan ? 'Observation en cours' : `${n} télescope${n > 1 ? 's' : ''} en service`, e.ready ? 'Trouvez l’étoile dont la lumière baisse : une planète passe devant.' : e.scan ? `Encore ${e.scan} j` : n ? `Chercher une planète autour d’une autre étoile. Plus vous avez de télescopes, plus c’est rapide.` : `Lancez d’abord un télescope sans contrat${s.tech.science ? '' : `, après la recherche « ${TECHS.science.n} »`}.`, e.ready ? btn('star', '', 'Regarder', 0, 'hot') : e.scan ? '' : btn('scan', '', `Observer<br>${SCAN} pts`, !n || s.sci < SCAN));
    h += '<h2>Mondes découverts</h2>' + ([...e.L].sort((a, b) => b.hab - a.hab).map(w => `<div class="r"><canvas data-w="${w.k}" width="104" height="104" style="position:static;width:52px;height:52px;border-radius:50%"></canvas><div><h3>${w.n}</h3><div class="p">${w.ty}, à ${w.al} années-lumière<br>${w.home ? `<span class="good">Habité depuis le jour ${w.home}</span>` : `Habitable à ${w.hab} %`}</div>${w.home ? '' : bar(w.hab / 100)}</div><div>${w.home ? btn('hello', w.i, 'Revoir', 0, 'alt') : S4 > 3 && !e.go ? btn('sail', w.i, 'Partir', w.hab < HAB, 'hot') : ''}</div></div>`).join('') || '<p class="p">Aucun pour l’instant. Chaque découverte rapporte 20 points de recherche.</p>');
    h += '<h2>Vaisseau-arche</h2>' + (w ? row(satArt('arche'), `En route vers ${w.n}`, `Arrivée dans ${e.go.left} j`, '', bar(1 - e.go.left / SAIL)) : row(satArt('arche'), `${S4} section${S4 > 1 ? 's' : ''} sur 4`, s.tech.etoile ? `${s.sats.arche ? `${s.sats.arche} prête${s.sats.arche > 1 ? 's' : ''} à lancer. ` : ''}Produisez les sections à l’usine et lancez-les avec la Léviathan. Il faut aussi un monde habitable à ${HAB} %.` : `Le grand but final : emmener des colons vers une autre étoile. Recherche : « ${TECHS.etoile.n} ».`, S4 ? btn('yard', '', 'Voir', 0, 'alt') : '', bar(S4 / 4)));
    return h;
  },
  album() { const L = album(); return `<h2>Album photo</h2>` + (L.length ? `<div class="photos">${L.map((x, i) => `<button data-a="pic" data-v="${i}" aria-label="Photo du jour ${x.d}"><img src="${x.src}" alt="Photo du jour ${x.d}"></button>`).join('')}</div><p class="p" style="margin-top:8px">L’album garde vos ${ALBUM_MAX} dernières photos.</p>` : '<p class="p">Pendant une cinématique, touchez « Photo » pour figer l’image, choisir le cadrage et la garder ici.</p>'); },
  musee() {
    const s = G.s, F = Object.keys(ROCKETS).filter(i => s.st.fly[i]), n = Object.keys(s.ach).length, all = Object.keys(ACHS).length;
    let h = `<h2>Musée</h2>` + (F.length ? F.map(i => { const v = s.st.fly[i], g = s.st.good && s.st.good[i], d = s.st.first && s.st.first[i]; return row(rocketArt(i), ROCKETS[i].n, `${v} vol${v > 1 ? 's' : ''}${g ? `, ${g} réussi${g > 1 ? 's' : ''} depuis la 1.8` : ''}${d ? `<br>Premier vol au jour ${d}` : ''}`); }).join('') + `<p style="margin:12px 0">${btn('hall', '', 'Visiter le hall', 0, 'alt big')}</p>` : '<p class="p">Chaque modèle de fusée entre au musée après son premier vol.</p>') + PAGES.album();
    return h + `<h2>Médailles (${n} sur ${all})</h2>${bar(n / all)}<div class="medals">${Object.entries(ACHS).map(([i, [t, d]]) => `<div class="${s.ach[i] ? 'on' : ''}"><svg viewBox="0 0 40 46" aria-hidden="true"><path d="M12 2h16l-4 14h-8z" fill="${s.ach[i] ? ACCENT() : '#b8c4c4'}"/><circle cx="20" cy="29" r="14" fill="${s.ach[i] ? '#e0b04a' : '#cfd8d8'}"/><circle cx="20" cy="29" r="10.500" fill="${s.ach[i] ? '#ffe39a' : '#e4eaea'}"/><path d="M20 21.500l2.300 4.900 5.300.6-3.900 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.900-3.700 5.300-.6z" fill="${s.ach[i] ? '#b57a1c' : '#b8c4c4'}"/></svg><b>${t}</b><span>${d}</span></div>`).join('')}</div>`;
  },
  plan() {
    const s = G.s, R = ROCKETS.perso, d = s.design; if (!s.tech.bureau) return `<h2>Bureau d’études</h2><p class="p">Recherchez « ${TECHS.bureau.n} » pour dessiner votre propre fusée.</p>`;
    const busy = G.busy(), pick = (k, t) => `<h2>${t}</h2><div class="seg plan">${PLANS[k].map((x, i) => { const no = x.tech && !s.tech[x.tech]; return `<button class="b ${d[k] === i ? '' : 'alt'}" data-a="plot" data-v="${k}:${i}" aria-pressed="${d[k] === i}" ${busy && d[k] !== i || no ? 'disabled' : ''}>${x.n}</button>`; }).join('')}</div>`;
    return `<h2>${esc(R.n)}</h2><div class="draft">${rocketArt('perso')}<div><div class="kv" style="grid-template-columns:1fr 1fr;margin:0"><div><b>${dec(G.cap('perso'))} t</b><span>orbite basse</span></div><div><b>${dec(G.reach('perso', 'geo'))} t</b><span>géostationnaire</span></div><div><b>${fmt(R.cost)}</b><span>${R.days} jours</span></div><div><b>${Math.round(R.rel * 100)} %</b><span>fiabilité de base</span></div></div><p class="p" style="margin-top:8px">${t0(R.t)} t de ${R.fuel === 'k' ? 'kérosène' : 'méthane'} par vol. Premier étage récupérable.</p></div></div>`
      + (busy ? `<p class="bad" style="margin-top:10px">Une ${esc(R.n)} est déjà construite ou en chantier. Lancez-la avant de changer le plan.</p>` : '') + pick('size', 'Taille') + pick('eng', 'Moteurs') + `<p class="p">${PLANS.eng[d.eng].d}${s.tech.metha ? '' : '. Le méthane demande la filière méthane'}</p>` + pick('side', 'Propulseurs d’appoint') + pick('stage', 'Étages') + '<p class="p">Un troisième étage ajoute 35 % de charge au-delà de l’orbite basse.</p><h2>Banc d’essai</h2>'
      + row('', `Essai des moteurs${dots(d.test)}`, `Chaque essai réussi ajoute 2 points de fiabilité. Changer le plan remet les essais à zéro.`, d.test > 2 ? '<b class="good">Complet</b>' : btn('bench', '', 'Tester<br>' + fmt(G.benchCost()), s.money < G.benchCost())) + row('', 'Nom', 'Il s’affiche partout dans le jeu', btn('rname', '', 'Renommer', 0, 'alt')) + `<p style="margin-top:12px">${btn('tab', 'usine', 'La produire à l’usine', 0, 'big')}</p>`;
  },
  mondes() {
    const s = G.s, n = f => s.orbit.filter(o => o.f === f).length, P = G.orePrice(), up = G.orePrice(s.day + 3) > P; let h = PAGES.colonie() + PAGES.rovers() + PAGES.pilotes() + '<h2>Au-delà de Mars</h2>';
    h = h.replace(/<h2>Au-delà de Mars<\/h2>$/, '<h2>Autres mondes</h2>');
    h += [['cite', 'Lune', 'Une base où l’on vit toute l’année'], ['venus', 'Vénus', 'Trop chaude au sol, douce dans les nuages'], ['titanm', 'Titan', 'Une lune de Saturne avec des lacs de méthane'], ['mineur', 'Ceinture d’astéroïdes', 'Des minerais rares à revendre'], ['sonde', 'Jupiter', 'Une planète géante, 1 300 fois la Terre'], ['anneau', 'Saturne', 'Le bout du voyage']].map(([f, t, d]) => row(satArt(f), t, s.st.sat[f] ? `${n(f)} ${SATS[f].n.toLowerCase().replace('titan', 'Titan')} en service<br>${f === 'mineur' ? `+${dec(n(f) * .7 * G.boost(f))} t de minerais` : `+${fmt(G.rev(f) * n(f))} et +${dec(G.sciOf(f) * n(f))} recherche`} par jour` : `${d}<br>${s.tech[SATS[f].tech] ? `À produire à l’usine, ${dec(SATS[f].t)} t` : `Recherche : ${TECHS[SATS[f].tech].n}`}`, s.st.sat[f] && f !== 'mineur' ? btn('vfar', f, 'Voir', 0, 'alt') : '')).join('');
    if (s.st.sat.mineur) h += '<h2>Minerais</h2>' + row('', `${dec(Math.floor(s.ore * 10) / 10)} t en stock`, `Cours du jour : ${dec(P)} M$ la tonne, <span class="${up ? 'good' : 'bad'}">${up ? 'en hausse' : 'en baisse'}</span>`, btn('ore', '', `Vendre<br>${fmt(Math.floor(s.ore) * P)}`, s.ore < 1));
    return h;
  },
  rivaux() {
    const s = G.s, me = G.score(), L = [...G.rivals().filter(r => !r.own), { n: s.brand.n, c: ACCENT(), p: me, moon: !!s.st.sat.lune, mars: !!s.st.sat.mars, jup: !!s.st.sat.sonde, me: 1 }].sort((a, b) => b.p - a.p), top = Math.max(1, L[0].p), r = s.riv || {}, who = x => x === 'vous' ? 'vous' : esc(x), wait = r.next > s.day ? r.next - s.day : 0;
    let h = `<h2>Classement</h2>` + L.map((x, i) => { const c = x.me ? 0 : G.price(x.i); return `<div class="r w"><div><h3>${i + 1}. ${esc(x.n)}${x.me ? ' <span class="good">(vous)</span>' : ''}</h3><div class="p">${x.jup ? 'Présent jusqu’à Jupiter' : x.mars ? 'Présent sur la Lune et sur Mars' : x.moon ? 'Présent sur la Lune' : 'En orbite terrestre'}, ${t0(x.p)} points</div><div class="bar"><i style="width:${(x.p / top * 100).toFixed(1)}%;background:${x.c}"></i></div></div><div>${x.me ? '' : btn('buyriv', x.i, `Racheter<br>${fmt(c)}`, me <= x.p || s.money < c, 'alt')}</div></div>`; }).join('');
    h += `<p class="p" style="margin-top:10px">Vous pouvez racheter un rival dès que votre score dépasse le sien. Sa filiale vous rapporte ensuite de l’argent chaque jour et il quitte les courses.</p>`;
    const own = Object.entries(s.own); if (own.length) h += '<h2>Vos filiales</h2>' + own.map(([i, x]) => row('', RIVALS[i].n, `Rachetée au jour ${x.d}, +${fmt(x.rev)} par jour`)).join('');
    h += '<h2>Les trois courses</h2>'; const race = (k, n, m) => row('', n, r[k] ? `Gagnée par ${who(r[k])}` : `Encore ouverte : ${fmt(m)} pour vous si vous arrivez avant les autres`);
    h += race('moon', 'Premiers sur la Lune', 120) + race('mars', 'Premiers sur Mars', 300); const d = r.j0 === undefined ? 0 : (s.day - r.j0) * G.mode().riv, lead = G.rivals().filter(x => !x.own).map(x => ({ n: x.n, k: Math.min(1, d / RIVALS[x.i].jup), c: x.c })).sort((a, b) => b.k - a.k);
    h += r.j0 === undefined ? row('', 'Premiers vers Jupiter', 'Le départ sera donné quand Mars sera atteinte') : r.jup || !lead.length ? race('jup', 'Premiers vers Jupiter', JUP_WIN) : row('', 'Premiers vers Jupiter', `${fmt(JUP_WIN)} au premier arrivé. Voici où en sont les sondes de vos rivaux :`, '', lead.map(x => `<div class="p" style="margin-top:6px">${x.n}, ${Math.round(x.k * 100)} %</div><div class="bar" style="margin-top:2px"><i style="width:${(x.k * 100).toFixed(1)}%;background:${x.c}"></i></div>`).join(''));
    return h + '<h2>Démarchage</h2>' + row('', 'Prendre un client à un rival', `L’offre arrive dans Mission et paie 25 % de plus que d’habitude.`, btn('poach', '', wait ? `Dans ${wait} j` : 'Démarcher<br>' + fmt(POACH), wait || s.offers.length >= 5 || s.money < POACH)) + '<p class="p" style="margin-top:10px">Des enchères s’ouvrent aussi dans Mission après vos deux premiers contrats.</p>';
  },
  equipage() {
    const s = G.s, eng = () => { if (!s.st.contracts && !s.staff.length) return '<h2>Ingénieurs</h2><p class="p">Livrez un premier contrat et des ingénieurs voudront vous rejoindre.</p>';
      return `<h2>Ingénieurs (${s.staff.length} sur ${STAFF_MAX})</h2>` + s.staff.map(a => row(face(a), esc(a.n), `${DOMAINS[a.r].n}, niveau ${a.lv} sur 5<br>${DOMAINS[a.r].d}`, `<b class="num good" style="font-size:20px">${a.r === 'propu' || a.r === 'logiciel' ? '+' : '−'}${Math.round(a.lv * DOMAINS[a.r].v * 100)}${a.r === 'propu' ? (a.lv * DOMAINS[a.r].v * 100 < 1.5 ? ' pt' : ' pts') : ' %'}</b>`, a.lv < 5 ? bar(a.xp / (STAFF_LV * a.lv)) : '')).join('')
        + s.staffc.map(a => row(face(a), esc(a.n), `${DOMAINS[a.r].n} : ${DOMAINS[a.r].d}${talent(a) === 'vif' ? '. Apprend deux fois plus vite' : ''}`, btn('engage', a.i, 'Engager<br>' + fmt(G.staffCost()), s.money < G.staffCost()))).join('') + `<p class="p" style="margin-top:10px">Un ingénieur progresse tout seul en travaillant. Salaire : ${fmt(STAFF_PAY)} par jour.</p>`; };
    if (!s.tech.equipage) return `<h2>Astronautes</h2><p class="p">Recherchez « ${TECHS.equipage.n} » au labo (il faut d’abord la Faucon et l’avionique fiable). Vous pourrez alors recruter des astronautes, emmener des touristes et habiter une station.</p>` + eng();
    const st = a => a.st === 'base' ? (a.lv ? (mor(a) < TIRED ? '<span class="bad">Épuisé, au repos quelques jours</span>' : 'Disponible') : 'À entraîner') : `${{ train: 'À l’entraînement', sta: 'Dans la station', vol: 'En mission' }[a.st]}, encore ${Math.ceil(a.left)} j`, md = a => `<div class="mood" role="img" aria-label="Moral ${Math.round(mor(a))} sur 100"><i style="width:${mor(a)}%;background:${mor(a) > 55 ? '#37a07a' : mor(a) > 30 ? '#e0a03a' : '#d5452b'}"></i></div>`;
    let h = `<h2>Astronautes</h2><div class="kv"><div><b>${G.free().length} / ${s.crew.length}</b><span>disponibles</span></div><div><b>${s.tour}</b><span>touristes en attente</span></div><div><b>${(s.sats.capsule || 0) + s.miss.length}</b><span>capsules</span></div></div>`;
    h += s.crew.map(a => row(face(a), esc(a.n), `${GRADES[a.lv]}, ${ROLES[a.r].n.toLowerCase()} niveau ${a.lv} sur 5<br>${TALENTS[talent(a)].n}. ${st(a)}`, `<div class="row" style="flex-direction:column;align-items:stretch">${a.st === 'base' && a.lv < 5 ? btn('train', a.i, 'Entraîner<br>' + fmt(G.trainCost(a)), s.money < G.trainCost(a)) : ''}${btn('card', a.i, 'Carrière', 0, 'alt')}</div>`, md(a))).join('') || '<p class="p">Personne pour l’instant. Recrutez ci-dessous : l’entraînement commence aussitôt et dure 8 jours.</p>';
    if (s.crew.length) { const w = (s.fete || 0) - s.day; h += row('', 'Soirée d’équipe', `+25 de moral pour tout le monde. Les missions fatiguent, le repos à la base remonte le moral.`, btn('party', '', w > 0 ? `Dans ${w} j` : 'Organiser<br>' + fmt(G.partyCost()), w > 0 || s.money < G.partyCost(), 'alt')); }
    h += `<h2>Candidatures</h2>` + (s.crew.length >= CREW_MAX ? `<p class="p">Votre équipe est complète (${CREW_MAX}).</p>` : s.cand.map(a => row(face(a), esc(a.n), `${ROLES[a.r].n} : ${ROLES[a.r].d}<br>${TALENTS[talent(a)].n} : ${TALENTS[talent(a)].d}`, btn('hire', a.i, 'Recruter<br>' + fmt(HIRE), s.money < HIRE))).join(''));
    return h + eng() + `<h2>Comment voler</h2><p class="p">Produisez une capsule à l’usine, chargez-la dans Tir, puis choisissez des touristes ou la station. La capsule revient et resservira. Si une fusée rate son tir, la tour de secours sauve toujours l’équipage.</p>`;
  },
  station() {
    const s = G.s, m = s.sta.m; if (!s.tech.station) return `<h2>Station spatiale</h2><p class="p">Recherchez « ${TECHS.station.n} » au labo, après les vols habités et la récupération des étages.</p>`;
    let h = `<h2>Station spatiale</h2>`;
    if (m.coeur) {
      const g = G.grid(), on = held !== null && g[held] ? g[held] : null, tip = { labom: 'Laboratoire : +25 % contre des panneaux solaires, −15 % contre un hôtel (trop bruyant).', hotel: 'Hôtel : +30 % sur la rangée du bas, face à la Terre, +20 % contre une serre.', verger: 'Serre : économise des vivres, moitié plus contre des panneaux solaires.', solaire: 'Panneaux : +20 % sur toute la station. Les laboratoires et les serres aiment les avoir pour voisins.', quai: 'Quai : deux places d’équipage, où qu’il soit.' };
      h += `<div class="kv"><div><b>+${dec(G.staRev())}</b><span>M$ par jour</span></div><div><b>+${dec(G.staSci())}</b><span>recherche par jour</span></div><div><b>${G.aboard().length} / ${G.seats()}</b><span>à bord</span></div></div>` + row('', 'Vivres', s.sta.sup > 0 ? `${Math.floor(s.sta.sup / G.eat())} jours d’avance` : '<span class="bad">Station en sommeil. Envoyez un ravitailleur pour la réveiller.</span>', '', bar(s.sta.sup / 270));
      h += `<h2>Plan de la station</h2><div class="cells">${Array.from({ length: SW * SH }, (_, i) => { const f = g[i], q = f ? G.fit(g, i) : 1; return `<button class="${f ? 'on' : ''}" data-a="cell" data-v="${i}" aria-pressed="${held === i}" aria-label="${f ? SATS[f].n : 'Place libre'}, colonne ${i % SW + 1}, rangée ${Math.floor(i / SW) + 1}">${f ? satArt(f) : ''}${q !== 1 ? `<b style="color:${q > 1 ? '#8ff0c4' : '#ffb09c'}">×${dec(q)}</b>` : ''}</button>`; }).join('')}</div><p class="p" style="margin-top:8px">${on ? `${tip[on]} Touchez sa nouvelle place.` : 'Touchez un module, puis la place où le mettre. Déplacer est gratuit, et tout doit rester relié au module central.'}</p><p style="margin:12px 0">${btn('vsta', '', 'Voir la station', 0, 'alt big')}</p>`;
    } else h += '<p class="p">Lancez d’abord le module central. Il part avec 90 jours de vivres. Vous placerez ensuite chaque module où vous voulez.</p>';
    h += '<h2>Modules</h2>' + ['coeur', 'labom', 'hotel', 'solaire', 'verger', 'quai'].map(f => row(satArt(f), SATS[f].n, `${SATS[f].d}<br>${s.sats[f] ? `${s.sats[f]} prêt à lancer` : `${dec(SATS[f].t)} t, ${fmt(SATS[f].cost)} à l’usine`}`, `<b class="num" style="font-size:20px">${m[f] || 0} / ${SATS[f].max}</b>`)).join('');
    return h + `<p class="p" style="margin-top:10px">Chaque astronaute à bord ajoute 15 % à tout ce que rapporte la station.</p>`;
  },
  colonie() {
    const s = G.s; if (!s.st.sat.mars) return `<h2>Colonie martienne</h2><p class="p">Elle commence avec votre premier habitat sur Mars. Il faut la Condor et la recherche « ${TECHS.mars.n} ».</p>`;
    const cap = G.colCap(), b = Object.entries({ logements: 5 * s.st.sat.mars + G.cval('dome'), serres: G.cval('serre'), énergie: G.cval('energie') }).sort((a, b) => a[1] - b[1])[0];
    return `<h2>Colonie martienne</h2><div class="kv"><div><b>${s.col.pop}</b><span>habitants</span></div><div><b>${cap}</b><span>places au total</span></div><div><b>+${dec(G.colRev())}</b><span>M$ par jour</span></div></div>${bar(s.col.pop / Math.max(1, cap))}<p class="p" style="margin-top:8px">${s.col.pop < cap ? 'La population grandit toute seule, tous les 10 jours.' : `Pour grandir, il faut plus de : ${b[0]}.`}</p><p style="margin:12px 0">${btn('vcol', '', 'Voir la colonie', 0, 'alt big')}</p><h2>Construire</h2>`
      + Object.entries(COL).map(([i, x]) => { const l = s.col[i], p = x.c[l]; return row('', x.n + dots(l), `${dec(x.v[l])} ${x.u}${p ? `, puis ${dec(x.v[l + 1])}` : ''}${i === 'usinem' && !l ? '<br>Permet aussi au vaisseau Condor de revenir de Mars' : ''}`, p ? btn('settle', i, 'Construire<br>' + fmt(p), s.money < p) : '<b class="good">Complet</b>'); }).join('') + `<p class="p" style="margin-top:10px">Un nouvel habitat amène 3 habitants, un vaisseau de colons 6.</p>`;
  },
  options() {
    const old = before(), bd = G.s.brand, sw = (k, L, q) => `<div class="sw" role="group" aria-label="${q}">${L.map((x, i) => `<button data-a="look" data-v="${k}:${i}" aria-pressed="${bd[k] === i}" aria-label="${x[0]}">${k === 'logo' ? `<svg viewBox="-5 -5 10 10" aria-hidden="true">${x[1](ACCS[bd.acc][1])}</svg>` : `<i style="background:${k === 'skin' ? `linear-gradient(90deg,${x[1].join()})` : x[1]}"></i>`}</button>`).join('')}</div>`;
    return '<h2>Partie</h2>' + row('', 'Nouvelle partie', `Repartir de zéro au jour 1. Vous en êtes au jour ${G.s.day}.`, btn('ask0', '', 'Recommencer', 0, 'hot'))
      + (old ? row('', 'Partie précédente', `Jour ${old.day}, ${fmt(old.money)} en caisse. Elle prendra la place de la partie en cours, que vous pourrez reprendre de la même façon.`, btn('swap', '', 'Reprendre', 0, 'alt')) : '')
      + row('', 'Changer d’appareil', 'Envoyez votre partie vers une tablette ou un autre téléphone, ou chargez celle reçue.', btn('save', '', 'Envoyer ou recevoir', 0, 'alt'))
      + `<h2>Votre entreprise</h2><div class="r">${rocketArt('faucon')}<div><h3>${esc(bd.n)}</h3><div class="p">Le nom et les couleurs apparaissent sur vos fusées, dans la base et les cinématiques.</div></div><div>${btn('name', '', 'Renommer', 0, 'alt')}</div></div>` + row('', 'Fuselage', '', sw('skin', SKINS, 'Couleur du fuselage')) + row('', 'Couleur vive', '', sw('acc', ACCS, 'Couleur vive')) + row('', 'Emblème', '', sw('logo', LOGOS, 'Emblème'))
      + `<h2>Difficulté</h2><div class="seg">${Object.entries(MODES).map(([i, x]) => `<button class="b ${G.s.mode === i ? '' : 'alt'}" data-a="mode" data-v="${i}" aria-pressed="${G.s.mode === i}">${x.n}</button>`).join('')}</div><p class="p">${G.mode().d} Hors ligne : ${G.mode().away} jours au plus, un jour toutes les ${AWAY_MIN} minutes.</p>`
      + '<h2>Réglages</h2>' + (droid ? row('', 'Rappels sur le téléphone', 'Fusée prête, équipage de retour, contrat urgent. Jamais entre 21 h et 8 h.', `<button class="b ${G.s.pref.notif ? '' : 'alt'}" data-a="notif" aria-pressed="${!!G.s.pref.notif}">${G.s.pref.notif ? 'Activés' : 'Activer'}</button>`) : '') + row('', 'Visite guidée', 'Les premiers pas, étape par étape', btn('tour', '', 'Revoir', 0, 'alt')) + row('', 'Cinématiques', G.s.cine === 'court' ? 'Courtes, en plein écran' : G.s.cine === 'base' ? 'Sur la base : la fusée part de l’accueil' : 'Longues, en plein écran', btn('cine', '', 'Changer', 0, 'alt')) + [['mus', 'Musique', 'Une ambiance pour chaque lieu et chaque cinématique'], ['fx', 'Sons', 'Moteurs, boutons et explosions'], ['voix', 'Voix du compte à rebours', 'Selon la voix installée sur votre téléphone']].map(([k, n, d]) => row('', n, d, `<button class="b ${G.s.pref[k] ? '' : 'alt'}" data-a="snd" data-v="${k}" aria-pressed="${!!G.s.pref[k]}">${G.s.pref[k] ? 'Activé' : 'Coupé'}</button>`)).join('') + row('', 'Intro', 'La cinématique d’ouverture', btn('intro', '', 'Revoir', 0, 'alt'))
      + `<p class="p" style="margin-top:12px">Cap Orbite ${meta('version')}</p>`;
  },
  argent() {
    const s = G.s, line = (n, v) => v ? `<span>${n} : ${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}</span><br>` : '';
    let h = `<h2>Chaque jour</h2><div class="kv"><div><b>${dec(G.income())}</b><span>M$ gagnés</span></div><div><b>${dec(G.upkeep() + G.interest())}</b><span>M$ de frais</span></div><div><b>${Math.round(s.rep)} / 100</b><span>réputation</span></div></div>`;
    h += `<p class="p">${line('Satellites et constellations', G.satRev())}${line('Brevets et licences', G.royal())}${line('Visites et boutique', G.val('visite') * G.spot().vis)}${line('Station', G.staRev())}${line('Colonie martienne', G.colRev())}${line('Filiales et nouveau monde', G.ownRev())}${line('Dividendes reçus', G.divRev())}${line('Ateliers', G.partRev())}${line('Entretien et salaires', -G.upkeep())}${line('Intérêts', -G.interest())}${line('Dividendes versés', -G.payout())}</p>`;
    if (G.broke()) h += row('', 'Plan de sauvetage', 'Un investisseur remet 40 M$ en caisse et réduit la dette bancaire à 80 M$. Vous perdez 10 points de réputation.', btn('rescue', '', 'Accepter', 0, 'hot'));
    const c = BUILD.visite.c[s.lvl.visite], nx = BUILD.visite.v[s.lvl.visite + 1];
    h += '<h2>Ouvrir au public</h2>' + row('', 'Visites et boutique', `${s.lvl.visite ? `+${fmt(G.val('visite'))} par jour` : 'Le public paie pour voir la base'}${c ? `, puis +${fmt(nx)}` : ' (maximum)'}`, c ? btn('upg', 'visite', fmt(c), s.money < c) : '<b class="good">Complet</b>');
    h += '<h2>Inventions du labo</h2>' + (s.finds.map(x => row('', x.n, `Vendre tout de suite, ou louer ${fmt(x.rev)} par jour pendant ${FIND_LIFE} jours`, `<div class="row" style="flex-wrap:nowrap">${btn('sell', x.i, 'Vendre<br>' + fmt(x.sell), 0)}${btn('use', x.i, 'Louer<br>' + fmt(x.rev * FIND_LIFE), 0, 'alt')}</div>`)).join('') || `<p class="p">Le labo trouve une invention tous les ${FIND_EVERY} jours. Plus il est grand, plus elle vaut cher.</p>`);
    h += s.deals.map(x => row('', x.n, `Louée : +${fmt(x.rev)} par jour, encore ${x.left} j`)).join('');
    h += '<h2>Brevets</h2>' + (Object.keys(TECHS).filter(t => s.tech[t]).sort((a, b) => (s.pat[a] !== undefined) - (s.pat[b] !== undefined)).map(t => { const p = s.pat[t]; return row('', TECHS[t].n, p === undefined ? `Rapporterait ${fmt(G.patRev(t))} par jour, sans limite` : p ? `Dossier à l’examen, ${p} j` : `+${fmt(G.patRev(t))} par jour`, p === undefined ? btn('pat', t, 'Déposer<br>' + fmt(G.patCost(t)), s.money < G.patCost(t)) : p ? '' : '<b class="good">Accordé</b>'); }).join('') || '<p class="p">Chaque recherche terminée au Labo peut devenir un brevet qui rapporte tous les jours.</p>');
    const pct = r => (r * 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
    const loan = ([i, L]) => { const a = s.asks[i], m = s.loans[i]; return row('', L.n, m ? `Reste ${fmt(m)} à rendre, intérêts ${pct(L.r)} % par jour` : a ? (a.no ? `Demande refusée. Nouvel essai dans ${a.left} j` : `Réponse dans ${a.left} j`) : !G.has(L) ? `Il faut la recherche « ${TECHS[L.tech].n} »` : `${fmt(L.m)}, intérêts ${pct(L.r)} % par jour<br>${Math.round(G.chance(i) * 100)} % de chances, réponse en ${L.d} j`, m ? btn('back', i, 'Rendre<br>' + fmt(Math.min(L.m / 4, m)), s.money <= 0, 'alt') : a || !G.has(L) ? '' : btn('ask', i, 'Demander')); };
    h += '<h2>Prêts publics</h2>' + Object.entries(LOANS).filter(x => x[1].pub).map(loan).join('') + '<h2>Prêts privés</h2>' + Object.entries(LOANS).filter(x => !x[1].pub).map(loan).join('');
    return h + row('', 'Banque', `Immédiat. Dette : ${fmt(s.debt)} sur ${fmt(LOAN_MAX)}. Intérêts de 0,1 % par jour.`, `<div class="row" style="flex-wrap:nowrap">${btn('borrow', '', '+' + LOAN, s.debt + LOAN > LOAN_MAX, 'alt')}${btn('repay', '', 'Rendre', !s.debt || s.money <= 0, 'alt')}</div>`);
  },
  mission() {
    const s = G.s, g = GOALS[s.goal]; let h = '';
    if (s.ev) { const e = EVENTS[s.ev.k]; h += `<section class="ev"><div class="r" style="border:0;padding:0">${satArt(e.a)}<div><h2 style="margin:0 0 4px">${e.n}</h2><div class="p">${e.seq ? 'La suite de votre décision. ' : ''}${e.d} Réponse sous ${s.ev.left} j.</div></div><div></div></div><div class="row" style="margin-top:10px">${e.o.map((o, i) => { const q = G.evCost(o); return btn('ev', i, o.t + (q ? '<br>' + fmt(q) : ''), s.money < q, i ? 'alt' : ''); }).join('')}</div></section>`; }
    if (g) { const [a, b] = g.g(s); h += `<section class="goal"><div class="p">Objectif ${s.goal + 1} sur ${GOALS.length}</div><h2 style="margin:2px 0 4px">${g.n}</h2><div class="p">${g.h}</div>${b > 1 ? bar(a / b) : ''}<div class="p" style="margin-top:6px">Récompense : ${fmt(g.m)}${g.s ? `, ${g.s} recherche` : ''}</div></section>`; }
    h += PAGES.jour() + PAGES.histoire() + PAGES.enchere();
    if (s.sos) { const q = SOS[s.sos.k]; h += `<section class="ev"><h2 style="margin:0 0 4px">${q.n}</h2><div class="p">${q.d} Il reste ${s.sos.left} j. Prime : ${fmt(s.sos.pay)}, moitié plus si l’amarrage est parfait.</div><div class="row" style="margin-top:10px">${btn('rescue2', '', s.sats.capsule ? 'Préparer le sauvetage' : 'Il faut une capsule : voir l’usine')}${btn('ddrill', s.sos.k, 'S’entraîner', 0, 'alt')}</div></section>`; }
    if (s.jobs.length) h += '<h2>Contrats en cours</h2>' + s.jobs.map(j => row(satArt(j.f), SATS[j.f].n, `${esc(j.who)}<br><span class="${j.left < 20 ? 'bad' : ''}">${j.left} jours restants</span>, ${s.sats[j.f] ? 'satellite prêt' : s.lines.some(l => l.id === j.f) ? 'satellite en fabrication' : 'satellite à fabriquer'}`, `<b class="num" style="font-size:20px">${fmt(j.pay)}</b>`)).join('');
    h += '<h2>Offres des clients</h2>' + (s.offers.map(o => row(satArt(o.f), SATS[o.f].n, `${esc(o.who)}<br>${fmt(o.pay)}, dont 25 % à la signature. À lancer sous ${o.days} jours.`, btn('sign', o.i, 'Signer', s.jobs.length >= 4))).join('') || '<p class="p">Une nouvelle offre arrive dans quelques jours.</p>');
    if (G.broke()) h += row('', 'Plus d’argent ?', 'Un plan de sauvetage vous attend.', btn('bsub', 'fin', 'Voir', 0, 'hot'));
    return h;
  },
  robot() {
    const b = G.s.bot, n = Object.values(b.on).filter(Boolean).length; let g = '', i = KEEP.indexOf(b.keep);
    let h = `<h2>Pilote automatique</h2><p class="p">Activez ce que vous ne voulez plus faire à la main. Chaque règle dit ce qu’elle fait ou ce qu’elle attend.</p>${speed ? '' : '<p class="bad" style="margin-top:8px">Le temps est en pause : rien n’avance. Touchez x1 ou x3.</p>'}`
      + row('', 'Réserve d’argent', 'Les achats automatiques n’y touchent jamais', `<div class="step"><button class="b alt" data-a="keep" data-v="-1" aria-label="Baisser la réserve" ${i ? '' : 'disabled'}>−</button><b style="min-width:92px;white-space:nowrap">${fmt(b.keep)}</b><button class="b alt" data-a="keep" data-v="1" aria-label="Augmenter la réserve" ${i < KEEP.length - 1 ? '' : 'disabled'}>+</button></div>`)
      + `<div class="row" style="margin:12px 0">${btn('bot', 'all', 'Tout activer', n === Object.keys(BOT).length)}${btn('bot', 'none', 'Tout couper', !n, 'alt')}</div>`;
    for (const k in BOT) { const [q, t, d] = BOT[k], on = !!b.on[k], [c, m] = G.botState(k); if (q !== g) h += `<h2>${g = q}</h2>`; h += row('', t, d + (m ? `<br><span class="${c === 'wait' ? 'bad' : 'good'}">${m}</span>` : ''), `<button class="b ${on ? '' : 'alt'}" data-a="bot" data-v="${k}" aria-pressed="${on}" aria-label="${t}">${on ? 'Activé' : 'Coupé'}</button>`); }
    return h + '<h2>Journal</h2>' + (b.log.map(x => `<div class="r w"><div class="p">${esc(x.t)}</div><div class="p">jour ${x.d}</div></div>`).join('') || '<p class="p">Rien encore. Les actions automatiques s’afficheront ici.</p>');
  },
  production() {
    const s = G.s, K = Object.entries(PARTS), rev = G.partRev(), series = (k, L) => Object.entries(L).filter(([i, x]) => G.has(x) || G.target(k, i)).map(([i, x]) => { const v = k + ':' + i, a = G.target(k, i), [c, m] = G.autoState(k, i); return row(k === 'r' ? rocketArt(i) : satArt(i), x.n, `<span class="${c === 'wait' ? 'bad' : c === 'ok' ? 'good' : ''}">${m}</span><br>${G.stock(k, i)} en réserve ou en chantier, ${fmt(G.quote(k, i).cost)} pièce`, `<div class="step"><button class="b alt" data-a="aim" data-v="${v}:-1" aria-label="Garder un ${esc(x.n)} de moins" ${a ? '' : 'disabled'}>−</button><b>${a}</b><button class="b ${a ? 'alt' : ''}" data-a="aim" data-v="${v}:1" aria-label="Garder un ${esc(x.n)} de plus" ${a < AUTO_MAX && !(x.max && (s.sta.m[i] || 0) + a >= x.max) ? '' : 'disabled'}>+</button></div>`); }).join('');
    const auto = `<h2>Production automatique</h2><p class="p">Touchez + pour choisir combien en garder en réserve. L’usine fabrique, puis remplace ce que vous lancez.</p>${speed ? '' : '<p class="bad" style="margin-top:8px">Le temps est en pause : rien n’avance. Touchez x1 ou x3.</p>'}` + row('', `Chantiers : ${s.lines.length} sur ${G.val('usine')} occupé${s.lines.length > 1 ? 's' : ''}`, 'Plus de chantiers, plus de fabrications en même temps') + upg('usine') + row('', 'Contrats, tirs, recherche', 'Tout cela peut aussi tourner tout seul', btn('usub', 'bot', 'Régler', 0, 'alt')) + '<h2>Fusées</h2>' + series('r', ROCKETS) + '<h2>Satellites et modules</h2>' + series('s', SATS);
    return auto + `<h2>Ateliers</h2><p class="p">Ils fabriquent des pièces chaque jour. Avec elles, fusées et satellites coûtent jusqu’à deux fois moins cher et sortent plus vite. Stock plein : le surplus est vendu tout seul.</p><div class="kv"><div><b>${rev < 0 ? '−' : '+'}${dec(Math.abs(rev))}</b><span>M$ par jour</span></div><div><b>${dec(K.reduce((a, [p, x]) => a + x.v[s.shop[p]], 0))}</b><span>pièces par jour</span></div><div><b>${fmt(K.reduce((a, [p, x]) => a + Math.floor(s.parts[p]) * x.val, 0))}</b><span>valeur du stock</span></div></div>`
      + K.map(([p, x]) => { const l = s.shop[p], c = x.c[l], n = Math.floor(s.parts[p]); return row(partArt(p), x.n + dots(l), `${l ? `${dec(x.v[l])} par jour, ${n} sur ${G.room(p)} en stock` : x.d}${c !== undefined ? `<br>${l ? 'Puis' : 'Produirait'} ${dec(x.v[l + 1])} par jour` : ''}`, `<div style="display:grid;gap:6px">${c === undefined ? '<b class="good">Complet</b>' : btn('shop', p, `${l ? 'Agrandir' : 'Ouvrir'}<br>${fmt(c)}`, s.money < c)}${n ? btn('sellp', p, `Vendre<br>${fmt(n * x.val * SURPLUS)}`, 0, 'alt') : ''}</div>`, l ? bar(s.parts[p] / G.room(p)) : ''); }).join('');
  },
  usine() {
    const seg = [['ch', 'Chantiers'], ['prod', 'Production'], ['bot', 'Automatique']].map(([i, n]) => `<button class="b ${usub === i ? '' : 'alt'}" data-a="usub" data-v="${i}" aria-pressed="${usub === i}">${n}</button>`).join('');
    return `<div class="seg">${seg}</div>` + (usub === 'bot' ? PAGES.robot() : usub === 'prod' ? PAGES.production() : PAGES.chantiers());
  },
  chantiers() {
    const s = G.s, max = G.val('usine'), full = s.lines.length >= max;
    let h = `<h2>Chantiers (${s.lines.length} sur ${max})</h2>`;
    h += s.lines.map(l => row(l.k === 'r' ? rocketArt(l.id) : satArt(l.id), (l.k === 'r' ? ROCKETS : SATS)[l.id].n, `Prêt dans ${l.left} j`, '', bar(1 - l.left / l.tot))).join('');
    h += s.fix.map(x => row(rocketArt(x.id, x.neuf === 'vaisseau' ? 'boost' : x.neuf === 'booster' ? 'up' : ROCKETS[x.id].ship ? undefined : 'boost'), `Révision ${ROCKETS[x.id].n}`, (x.neuf ? `Avec ${x.neuf} neuf. ` : '') + (x.left > 0 ? `Prête dans ${x.left} j, ${fmt(x.pay)} à la sortie` : `Attend ${fmt(x.pay)} pour sortir`))).join('');
    if (!s.lines.length) h += '<p class="p">Rien en fabrication. Lancez une fusée ou un satellite ci-dessous.</p>';
    h += '<h2>Fusées</h2>' + Object.entries(ROCKETS).map(([i, r]) => row(rocketArt(i), `${G.has(r) ? G.ver(i) : r.n}${n(s.rockets.filter(x => x.id === i).length)}`,
      G.has(r) ? `${r.d}<br>${dec(G.cap(i))} t en orbite basse, ${r.days} j, ${r.t} t de ${r.fuel === 'k' ? 'kérosène' : 'méthane'}` : `À rechercher au labo`, G.has(r) ? make('r', i) + (i === 'perso' ? `<p style="margin:6px 0 0">${btn('draw', '', 'Le plan', 0, 'alt')}</p>` : '') : '')).join('');
    h += '<h2>Satellites, par fonction</h2>' + Object.entries(SATS).filter(x => !x[1].kind).map(([i, x]) => row(satArt(i), `${x.n}${n(s.sats[i])}`,
      G.has(x) ? `${x.d}<br>${dec(x.t)} t, ${ORBITS[x.o].n}, ${x.days} j<br>${[x.rev && '+' + fmt(G.rev(i)), x.sci && '+' + dec(G.sciOf(i)) + ' recherche', x.ore && `+${dec(x.ore * G.boost(i))} t de minerais`].filter(Boolean).join(' et ')} par jour` : 'À rechercher au labo', G.has(x) ? make('s', i) : '')).join('');
    h += '<h2>Vols habités, station et colonie</h2>' + (s.tech.equipage ? Object.entries(SATS).filter(x => x[1].kind).map(([i, x]) => row(satArt(i), `${x.n}${n(s.sats[i])}`, G.has(x) ? `${x.d}<br>${dec(x.t)} t, ${ORBITS[x.o].n}, ${x.days} j` : `Recherche : ${TECHS[x.tech].n}`, G.has(x) ? make('s', i) : '')).join('') : `<p class="p">Recherchez « ${TECHS.equipage.n} » au labo.</p>`);
    return h + '<h2>Installations</h2>' + upg('usine');
    function make(k, i) { const q = G.quote(k, i), full0 = (k === 'r' ? ROCKETS : SATS)[i].cost; return btn('mk', k + ':' + i, `Produire<br>${fmt(q.cost)}${q.cost < full0 ? `<br><small>au lieu de ${dec(full0)}</small>` : ''}`, full || s.money < q.cost); }
    function n(k) { return k ? ` <span class="good">(${k} en stock)</span>` : ''; }
  },
  fuel() {
    const s = G.s;
    return Object.entries(FUEL).map(([f, x]) => {
      if (!G.has(x)) return `<h2>${x.n}</h2><p class="p">La filière méthane alimente la Condor. Elle se débloque au labo.</p>`;
      const c = G.val(x.cuve), r = G.val(x.raff), full = s.fuel[f] >= c - .01, q = Math.min(f === 'k' ? 20 : 100, c - s.fuel[f]);
      return `<h2>${x.n}</h2><div class="kv"><div><b>${t0(s.fuel[f])} t</b><span>sur ${t0(c)} t</span></div><div><b>${s.on[f] && !full ? '+' + r : 0} t</b><span>par jour</span></div><div><b>${fmt(x.make * r)}</b><span>coût par jour</span></div></div>${bar(s.fuel[f] / c)}
      <div class="row" style="margin:12px 0">${btn('valve', f, s.on[f] ? 'Arrêter la production' : 'Reprendre la production', 0, 'alt')}${btn('buy', f, full ? 'Cuves pleines' : `Livraison express ${dec(Math.ceil(q))} t, ${fmt(q * x.buy)}`, full || s.money < q * x.buy)}</div>
      ${upg(x.raff)}${upg(x.cuve)}<p class="p" style="margin-top:10px">Un plein : ${Object.values(ROCKETS).filter(r => r.fuel === f).map(r => `${r.n} ${r.t} t`).join(', ')}.</p>`;
    }).join('');
  },
  tir() {
    const s = G.s, p = G.plan();
    let h = '<h2>Fusée</h2>';
    h += s.rockets.length ? `<div class="pick" data-keep="r">${s.rockets.map(r => `<button data-a="rk" data-v="${r.u}" aria-pressed="${r.u === s.load.u}">${rocketArt(r.id)}${G.ver(r.id)}<br>${r.fl ? r.fl + (r.fl > 1 ? ' vols' : ' vol') : 'neuve'}</button>`).join('')}</div>` : `<p class="p">Aucune fusée prête. Produisez-en une à l’usine.</p>`;
    h += '<h2>Chargement</h2>'; const st = Object.keys(SATS).filter(f => s.sats[f] > 0);
    h += st.map(f => { const n = s.load.sats[f] || 0, j = s.jobs.filter(j => j.f === f).length;
      return row(satArt(f), SATS[f].n, `${dec(SATS[f].t)} t vers ${ORBITS[SATS[f].o].n}<br>${s.sats[f]} en stock${j ? `, ${j} attendu${j > 1 ? 's' : ''} par un client` : ''}`,
        `<div class="step"><button class="b alt" data-a="less" data-v="${f}" aria-label="Retirer ${SATS[f].n}" ${n ? '' : 'disabled'}>−</button><b>${n}</b><button class="b alt" data-a="more" data-v="${f}" aria-label="Ajouter ${SATS[f].n}" ${n < s.sats[f] ? '' : 'disabled'}>+</button></div>`); }).join('') || '<p class="p">Aucun satellite en stock. Choisissez une fonction à l’usine.</p>';
    const two = (a, k, L) => `<div class="seg" style="margin:10px 0">${L.map(([v, n]) => `<button class="b ${String(s.pref[k]) === v ? '' : 'alt'}" data-a="${a}" data-v="${v}" aria-pressed="${String(s.pref[k]) === v}">${n}</button>`).join('')}</div>`;
    if (s.load.sats.capsule) h += `<h2>Mission de la capsule</h2>${two('trip', 'trip', [['tour', 'Touristes'], ['sta', 'Station'], ...(s.sos || s.pref.trip === 'sos' ? [['sos', 'Sauvetage']] : [])])}<p class="p">${s.pref.trip === 'sos' ? (s.sos ? `${SOS[s.sos.k].n} : ${fmt(s.sos.pay)}. Vous piloterez l’amarrage au doigt.` : 'Aucun appel à l’aide en ce moment.') : s.pref.trip === 'sta' ? 'Vos astronautes disponibles rejoignent la station pour 60 jours.' : `${s.tour} touriste${s.tour > 1 ? 's attendent' : ' attend'}, ${fmt(G.fare(p.team && p.team[0]))} la place.`}${p.team && p.team.length ? ` À bord : ${p.team.map(a => esc(a.n)).join(', ')}.` : ''}</p>`;
    if (p.r && p.R.re && s.tech.recup) h += `<h2>Atterrissage</h2>${two('hand', 'hand', [['false', 'Automatique'], ['true', 'Au doigt']])}<p class="p">${s.pref.hand ? 'Vous freinez vous-même en maintenant le doigt. Un contact très doux donne une révision à moitié prix. « Passer » rend la main au pilote automatique.' : `${Math.round(G.back(p.r.id) * 100)} % de chances de récupération.`}</p><p style="margin-top:8px">${btn('drill', p.r.id, 'S’entraîner, sans risque', 0, 'alt')}</p>`;
    if (p.r) {
      h += `<div class="kv"><div><b class="${p.mass > p.cap ? 'bad' : ''}">${dec(p.mass)} / ${dec(p.cap)} t</b><span>vers ${ORBITS[p.orb].n}${G.tanked(p.orb) ? ', plein en orbite compris' : ''}</span></div><div><b>${t0(s.fuel[p.R.fuel])} / ${p.R.t} t</b><span>de ${p.R.fuel === 'k' ? 'kérosène' : 'méthane'}</span></div><div><b>${Math.round(p.p * 100)} %</b><span>de réussite</span></div></div>${bar(p.mass / p.cap)}`;
      h += row('', WEATHER[s.wx].n, s.wx === 'vent' ? 'Le vent retire 8 points de réussite.' : s.wx === 'orage' ? 'La météo change tous les 3 jours.' : 'Bonnes conditions de tir.');
      h += row('', 'Assurance', `${fmt(p.ins)}, rembourse 80 % en cas d’échec.`, `<button class="b alt" data-a="ins" aria-pressed="${s.load.ins}">${s.load.ins ? 'Assuré' : 'Assurer'}</button>`);
    }
    h += `<div style="margin-top:16px">${p.e.map(e => `<p class="bad">${e}</p>`).join('')}<p style="margin-top:8px">${btn('go', '', 'Lancer', !p.ok, 'hot big')}</p></div><h2>Installations</h2>${upg('pas')}${s.tech.lourd ? upg('pas2') : row('', BUILD.pas2.n, `Recherchez « ${TECHS.lourd.n} » : deux tirs peuvent alors se suivre.`)}<h2>Bases de lancement</h2>` + Object.entries(SITES).map(([i, x]) => { const own = s.sites[i], on = s.site === i; return row('', x.n, x.d, on ? '<b class="good">Ici</b>' : btn('move', i, own ? 'S’installer' : `Ouvrir<br>${fmt(x.c)}`, !own && s.money < x.c, own ? 'alt' : '')); }).join('') + '<p class="p" style="margin-top:10px">Déménager est gratuit entre vos bases et bloque le pas de tir 2 jours.</p>';
    return h;
  },
  orbite() {
    const seg = [['sat', 'Satellites'], ['crew', 'Équipage'], ['sta', 'Station'], ['col', 'Mondes'], ['exo', 'Étoiles']].map(([i, n]) => `<button class="b ${osub === i ? '' : 'alt'}" data-a="osub" data-v="${i}" aria-pressed="${osub === i}">${n}</button>`).join('');
    return `<div class="seg five">${seg}</div>` + PAGES[{ sat: 'satellites', crew: 'equipage', sta: 'station', col: 'mondes', exo: 'etoiles' }[osub]]();
  },
  satellites() {
    const s = G.s, g = {}; for (const o of s.orbit) (g[o.f] = g[o.f] || []).push(o);
    let h = `<h2>Satellites en service</h2><div class="kv"><div><b>${s.orbit.length}</b><span>actifs</span></div><div><b>${dec(G.satRev())}</b><span>M$ par jour</span></div><div><b>${s.st.ok} / ${s.st.launch}</b><span>tirs réussis</span></div></div>`;
    h += Object.keys(SATS).filter(f => g[f]).map(f => { const m = Math.min(...g[f].map(o => o.left)); return row(satArt(f), `${SATS[f].n} × ${g[f].length}`, `${SATS[f].ore ? `+${dec(SATS[f].ore * G.boost(f) * g[f].length)} t de minerais` : SATS[f].rev ? '+' + fmt(G.rev(f) * g[f].length) : '+' + dec(G.sciOf(f) * g[f].length) + ' recherche'} par jour<br>${m < 40 ? '<span class="bad">' : '<span>'}prochaine fin de vie dans ${m} j</span>`); }).join('') || '<p class="p">Rien là-haut pour l’instant. Un satellite lancé sans contrat vous appartient et rapporte chaque jour.</p>';
    h += '<h2>Dépôt en orbite</h2>' + row(satArt('plein'), s.tech.ravit ? `${s.depot} plein${s.depot > 1 ? 's' : ''} sur ${DEPOT}` : 'À rechercher', s.tech.ravit ? `Chaque vaisseau-citerne lancé ajoute un plein (${s.sats.plein || 0} en stock). Un plein donne +40 % de charge vers la Lune, Mars et au-delà ; il n’est utilisé que si votre charge en a besoin.` : `Recherchez « ${TECHS.ravit.n} » au labo, après « ${TECHS.navire.n} ».`, s.tech.ravit ? btn('mk', 's:plein', `Produire<br>${fmt(G.quote('s', 'plein').cost)}`, s.lines.length >= G.val('usine') || s.money < G.quote('s', 'plein').cost) : '', s.tech.ravit ? bar(s.depot / DEPOT) : '');
    h += '<h2>Constellations</h2><p class="p">Dès 3 satellites du même type, les clients s’abonnent : vous touchez un bonus chaque jour et ces satellites s’usent deux fois moins vite.</p>';
    h += Object.keys(NAMES).map(f => { if (!G.has(SATS[f])) return row(satArt(f), `Constellation ${NAMES[f]}`, `${SATS[f].n}, à rechercher au labo`); const k = (g[f] || []).length, l = G.tier(f), nx = CONST[l];
      return row(satArt(f), `Constellation ${NAMES[f]}${dots(l)}`, `${l ? `Abonnements : +${fmt(G.subs(f))} par jour<br>` : ''}${nx ? `${k} sur ${nx[0]} satellites ${SATS[f].n}, puis +${nx[1] * 100} %` : `${k} satellites, bonus maximum de +${CONST[2][1] * 100} %`}`, '', nx ? bar(k / nx[0]) : ''); }).join('');
    return h;
  },
  labo() {
    const seg = [['tech', 'Recherche'], ['maj', 'Mises à jour'], ['plan', 'Ma fusée'], ['gp', 'Projets']].map(([i, n]) => `<button class="b ${sub === i ? '' : 'alt'}" data-a="sub" data-v="${i}" aria-pressed="${sub === i}">${n}</button>`).join('');
    return `<div class="seg four">${seg}</div>` + (sub === 'gp' ? PAGES.projets() : sub === 'plan' ? PAGES.plan() : sub === 'maj' ? PAGES.maj() : PAGES.tech());
  },
  maj() {
    const s = G.s, price = c => `${fmt(c[0])}<br>${c[1]} pts`, no = c => s.money < c[0] || s.sci < c[1];
    let h = `<div class="kv"><div><b>${t0(s.sci)}</b><span>points de recherche</span></div><div><b>${fmt(s.money)}</b><span>en caisse</span></div></div><p class="p">Une mise à jour profite aussitôt à toutes les fusées du modèle, et aux satellites déjà en orbite.</p>`;
    for (const [i, r] of Object.entries(ROCKETS)) { if (!G.has(r)) continue;
      h += `<h2>${G.ver(i)}</h2>` + row(rocketArt(i), `${dec(G.cap(i))} t en orbite basse`, r.re ? (s.tech.recup ? `${Math.round(G.back(i) * 100)} % de récupération${r.ship ? ', booster et vaisseau' : ''}` : 'Récupération à rechercher') : 'Usage unique');
      for (const [k, x] of Object.entries(UPS)) { if (k === 're' && !(r.re && s.tech.recup)) continue; const l = G.lv(i, k), c = G.upCost(i, k); h += row('', x.n + dots(l), c ? 'Prochain niveau : ' + x.t(l + 1) : x.t(l) + ' (maximum)', c ? btn('upr', i + ':' + k, price(c), no(c)) : '<b class="good">Complet</b>'); } }
    return h + '<h2>Logiciel des satellites</h2>' + Object.entries(SATS).filter(([, x]) => !x.kind && G.has(x)).map(([f, x]) => { const l = s.su[f] || 0, c = G.satCost(f); return row(satArt(f), x.n + dots(l), `${l ? `+${l * 12} % acquis` : 'Version d’origine'}${c ? `, puis +${(l + 1) * 12} % de rendement` : ''}`, c ? btn('ups', f, price(c), no(c)) : '<b class="good">Complet</b>'); }).join('');
  },
  projets() {
    const s = G.s, v = view2(), per = k => PROJ[k].sci ? `+${G.gain(k)} recherche par jour` : `+${fmt(G.gain(k))} par jour`;
    return `<h2>Grands projets</h2><p class="p">Des chantiers géants, étape par étape. Chaque étape finie rapporte aussitôt, et se voit à l’écran.</p><div style="height:12px"></div>` + Object.entries(PROJ).map(([k, P]) => {
      const g = s.gp[k] || { n: 0, left: 0 }, c = G.projCost(k), op = G.projOpen(k), on = v === k, st = P.st, nx = st ? P.names[g.n] : `Anneau de miroirs n° ${g.n + 1}`, gain = c ? (st ? (P.rev || P.sci)[g.n] : P.inc) : 0;
      return `<section class="gp ${on ? 'on' : ''}"><div class="r" style="border:0;padding:0">${satArt({ oeil: 'oeil4', ville: 'bulle', asc: 'port', ess: 'essaim' }[k])}<div><h3>${P.n}</h3><div class="p">${P.d}</div></div><div>${on ? '<b class="good">À l’écran</b>' : btn('gpv', k, 'Voir', 0, 'alt')}</div></div>`
        + (st ? `<div class="stp" role="img" aria-label="${g.n} étapes sur ${st.length}">${st.map((_, i) => `<i class="${i < g.n ? 'on' : i === g.n && g.left ? 'now' : ''}"></i>`).join('')}</div>` : '')
        + `<div class="p">${g.n ? `${st ? `${g.n} étape${g.n > 1 ? 's' : ''} sur ${st.length}` : `${g.n} anneau${g.n > 1 ? 'x' : ''} en service`} : ${per(k)}.` : ''} ${st ? `À la fin : ${P.end[0].toLowerCase() + P.end.slice(1)}` : `Chaque anneau rapporte ${fmt(P.inc)} par jour.`}</div>`
        + (!c ? `<div class="row" style="margin-top:10px">${btn('gpin', k, 'Revoir l’inauguration', 0, 'alt')}</div>` : !op ? `<p class="p" style="margin-top:6px"><b>Il faut : ${[...P.r.filter(t => !s.tech[t]).map(t => TECHS[t].n), ...(k === 'ville' && !s.st.sat.mars ? ['un habitat sur Mars'] : [])].join(', ')}.</b></p>` : g.left ? `<p style="margin:10px 0 6px"><b>En construction : ${nx}</b>, encore ${g.left} j</p>${bar(1 - g.left / P.days)}` : `<p style="margin:10px 0 6px"><b>Prochaine étape : ${nx}</b><br><span class="p">+${P.sci ? `${gain} recherche` : fmt(gain)} par jour, ${P.days} jours de travaux</span></p>${btn('gp', k, `Construire<br>${fmt(c[0])} et ${t0(c[1])} pts`, s.money < c[0] || s.sci < c[1], 'big')}`) + '</section>'; }).join('');
  },
  tech() {
    const s = G.s, e = Object.entries(TECHS), li = ([i, x]) => row('', x.n, x.d + (s.tech[i] ? '' : G.open(i) ? '' : `<br>Demande : ${x.r.filter(r => !s.tech[r]).map(r => TECHS[r].n).join(', ')}`), s.tech[i] ? '<b class="good">Acquis</b>' : btn('tech', i, x.c + ' pts', !G.open(i) || s.sci < x.c), !s.tech[i] && G.open(i) ? bar(s.sci / x.c) : '');
    return `<h2>Recherche</h2><div class="kv"><div><b>${t0(s.sci)}</b><span>points</span></div><div><b>+${dec(G.sciDay())}</b><span>par jour</span></div><div><b>${Object.keys(s.tech).length} / ${e.length}</b><span>acquises</span></div></div><p class="p">Chaque lancement rapporte aussi des points, surtout les premières fois.</p>${upg('labo')}`
      + e.filter(([i]) => !s.tech[i] && G.open(i)).map(li).join('') + Object.entries(BRANCHES).map(([b, B]) => { const L = e.filter(([, x]) => x.g === b), ok = L.filter(([i]) => s.tech[i]).length, shut = L.filter(([i]) => !s.tech[i] && !G.open(i)), n = s.inf[b] || 0, c = G.infCost(b);
        return `<h2>${B.n} <span style="white-space:nowrap;color:var(--mute);font-size:.75em">${ok} sur ${L.length}</span></h2>` + (G.endless(b) ? row('', B.inf, `Recherche sans fin, niveau ${n}. ${n ? `Acquis : +${n * B.k} % ${B.u}.<br>` : ''}Chaque niveau ajoute ${B.k} % ${B.u}.`, btn('study', b, c + ' pts', s.sci < c), bar(s.sci / c)) : (shut.map(li).join('') || '<p class="p">La suite est à rechercher ci-dessus.</p>') + `<p class="p" style="margin-top:8px">Une fois la branche finie : une recherche sans fin, +${B.k} % ${B.u} à chaque niveau.</p>`); }).join('')
      + (e.some(([i, x]) => !x.g && !s.tech[i] && !G.open(i)) ? '<h2>Plus tard</h2>' + e.filter(([i, x]) => !x.g && !s.tech[i] && !G.open(i)).map(li).join('') : '') + (Object.keys(s.tech).length ? '<h2>Déjà acquis</h2>' + e.filter(([i]) => s.tech[i]).map(li).join('') : '');
  },
};
const view2 = () => gpv || Object.keys(PROJ).find(k => G.s.gp[k] && G.s.gp[k].left) || Object.keys(PROJ).find(k => G.step(k)) || Object.keys(PROJ).find(k => G.projOpen(k)) || 'oeil'; // projet montré à l'écran
const TABS = [['base', 'Base', '<path d="M3 21h18M5 21V10l7-6 7 6v11M10 21v-6h4v6"/>'], ['usine', 'Usine', '<path d="M3 21V9l6 4V9l6 4V4h5v17zM8 17h2M14 17h2"/>'], ['fuel', 'Carburant', '<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>'],
  ['tir', 'Tir', '<path d="M12 2c4 4 4 9 3 14H9C8 11 8 6 12 2zM9 12l-4 5 4-1M15 12l4 5-4-1M12 19v3"/>'], ['orbite', 'Orbite', '<circle cx="12" cy="12" r="4"/><path d="M4 17c-3-4 12-16 16-10S8 21 4 17z"/>'], ['labo', 'Labo', '<path d="M9 3h6M10 3v7l-6 10h16l-6-10V3M7 15h10"/>']];

function put(id, h) { if (last[id] !== h) { last[id] = h; $(id).innerHTML = h; return true; } }
function render() {
  dirty = false; paint(); const s = G.s, n = G.trend();
  put('hud', `<div><div class="num">${fmt(s.money)}</div><small>${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))} par jour</small></div><div><div class="num">Jour ${s.day}</div><small>${t0(s.sci)} recherche, ${WEATHER[s.wx].n.split(',')[0].toLowerCase()}</small></div>`);
  const td = G.todo().length; if (put('todo', `À faire${td ? `<i>${td}</i>` : ''}`)) $('todo').setAttribute('aria-label', td ? `À faire : ${td}` : 'Rien à faire pour l’instant');
  const alert = { labo: Object.keys(TECHS).some(i => !s.tech[i] && G.open(i) && s.sci >= TECHS[i].c), usine: !s.lines.length, tir: s.rockets.length > 0 && Object.values(s.sats).some(x => x > 0), base: !!s.ev || !!s.story.k || !!s.bid || (s.offers.length > 0 && !s.jobs.length), orbite: s.crew.some(a => a.st === 'base' && !a.lv) || !!s.exo.ready || !!s.exo.hello || (!!s.sta.m.coeur && s.sta.sup < 20) };
  put('nav', TABS.map(([i, l, p]) => `<button data-a="tab" data-v="${i}" ${tab === i ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${l}${alert[i] && tab !== i ? '<i></i>' : ''}</button>`).join(''));
  const f = document.activeElement, k = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : null, sc = document.querySelector('.pick'), sx = sc ? sc.scrollLeft : 0;
  if (put('main', PAGES[tab]())) {
    for (const e of document.querySelectorAll('[data-w]')) { const g = e.getContext('2d'), q = TEX.planet(e.dataset.w); g.drawImage(q, 0, 0, 104, 54); g.save(); g.translate(0, 104); g.scale(1, -1); g.drawImage(q, 0, 0, 104, 54); g.restore(); }
    const p = document.querySelector('.pick'); if (p) p.scrollLeft = sx;
    if (k && !document.contains(f)) { const e = document.querySelector(`#app [data-a="${k[0]}"]${k[1] !== undefined ? `[data-v="${CSS.escape(k[1])}"]` : ''}`); if (e) e.focus({ preventScroll: true }); }
  }
  $('app').classList.toggle('home', tab === 'base'); $('cam').setAttribute('aria-pressed', !!s.pref.cam); coach(); for (const b of $('speed').children) b.setAttribute('aria-pressed', +b.dataset.v === speed);
}
// messages : une ligne sous la scène, jamais par-dessus la page ; tout se relit dans le journal
const news = []; let unread = 0, calmTo = 0, lineT = 0;
function toast(m, auto) {
  if (/^(Défi|Médaille|Objectif)/.test(m)) chime(); news.unshift({ d: G.s ? G.s.day : 1, m }); news.length = Math.min(news.length, 80); unread++;
  $('toast').lastElementChild.innerHTML = `<span>Journal</span><i>${unread > 99 ? '99+' : unread}</i>`;
  clearTimeout(lineT); const wait = auto ? calmTo - Date.now() : 0; if (wait > 0) lineT = setTimeout(line, wait, m, 1500); else line(m, auto ? 1500 : 3000);
}
function line(m, ms) { // chaque message reste lisible 1,5 s au moins, 3 s si c'est une réponse à votre geste
  const e = $('toast'); calmTo = Date.now() + ms; e.firstElementChild.textContent = m; e.classList.remove('new'); void e.offsetWidth; e.classList.add('new');
}
function todo() { // tout ce qui attend une décision, et un toucher pour y aller
  const L = G.todo(), W = G.soon(); dialog(`<h2>À faire maintenant</h2>${L.length ? L.map(x => `<button class="do" data-a="goto" data-v="${x.go}">${satArt(x.a)}<span><b>${esc(x.t)}</b><span class="p">${esc(x.d)}</span></span></button>`).join('') : '<p class="p" style="margin:10px 0 18px">Rien ne vous attend : la base travaille toute seule.</p>'}${W.length ? `<h2>Bientôt</h2>${W.map(([d, n, w]) => `<div class="r w"><div><h3>${esc(n)}</h3><div class="p">${w}</div></div><div><b>${d} j</b></div></div>`).join('')}` : ''}<div class="stick">${btn('close', '', 'Fermer')}</div>`);
}
function journal() {
  unread = 0; $('toast').lastElementChild.innerHTML = '<span>Journal</span><i>0</i>'; let d = 0;
  dialog(`<h2>Journal</h2>${news.length ? `<ul class="log">${news.map(x => `<li><small>${x.d === d ? '' : `Jour ${d = x.d}`}</small><span>${esc(x.m)}</span></li>`).join('')}</ul>` : '<p class="p" style="margin:10px 0 18px">Rien pour l’instant. Les nouvelles de la base s’écriront ici.</p>'}<div class="stick">${btn('close', '', 'Fermer')}</div>`); $('dlg').firstElementChild.scrollTop = 0;
}
function dialog(h) { // une fenêtre qu'on peut fermer a toujours sa croix en haut, même quand son contenu dépasse l'écran
  $('dlg').firstElementChild.innerHTML = (h.includes('data-a="close"') ? '<button class="x" data-a="close" aria-label="Fermer"></button>' : '') + h; $('dlg').firstElementChild.scrollTop = 0; $('dlg').hidden = false; const b = $('dlg').querySelector('button:not(.x)'); if (b) b.focus({ preventScroll: true }); }
// --- visite guidée : [texte, ce qu'il faut montrer, étape finie ?] ---
const STEPS = [
  ['Bienvenue ! Un satellite météo est en fabrication. Ouvrez Usine pour le voir.', 'nav [data-v=usine]', () => tab === 'usine'],
  ['Le voilà dans les chantiers. Touchez x3 pour accélérer le temps jusqu’à sa sortie.', '#speed [data-v="3"]', s => s.sats.meteo > 0 || s.st.launch > 0],
  ['Il est prêt ! Ouvrez Tir.', 'nav [data-v=tir]', s => tab === 'tir' || s.st.launch > 0],
  ['Chargez le satellite avec le bouton +.', '[data-a=more]', s => Object.values(s.load.sats).some(n => n > 0) || s.st.launch > 0],
  ['Tout est vert ? Touchez Lancer, plus bas. En cas d’orage, patientez.', '[data-a=go]', s => s.st.launch > 0],
  ['Un contrat paie bien mieux. Dans Base, signez une offre.', 'nav [data-v=base],[data-a=sign]', s => s.jobs.length > 0 || s.st.contracts > 0],
  ['À l’usine, produisez la fusée et le satellite demandés, puis lancez-les.', 'nav [data-v=usine]', s => s.st.contracts > 0],
  ['Vos points de recherche débloquent tout le reste. Ouvrez Labo et faites une recherche.', 'nav [data-v=labo]', s => Object.keys(s.tech).length > 0],
  ['Vous savez tout ! Astuce : Usine > Automatique peut faire le travail répétitif à votre place.', '', () => false]];
function coach() {
  const s = G.s; while (STEPS[s.tuto] && STEPS[s.tuto][2](s)) s.tuto++; const q = STEPS[s.tuto]; $('coach').hidden = !q; $('app').classList.toggle('guide', !!q); const end = s.tuto === STEPS.length - 1;
  put('coach', q ? `<div><small>Visite guidée, étape ${s.tuto + 1} sur ${STEPS.length}</small><br>${q[0]}</div>${btn('skipt', '', end ? 'Terminer' : 'Passer', 0, end ? '' : 'alt')}` : ''); put('hint', q && q[1] ? q[1].split(',').map(x => `#app ${x}`).join() + '{animation:hint 1.2s infinite alternate}' : '');
}
// --- absence : la base tourne sans vous, et l'app Android peut vous prévenir ---
const droid = window.CapAndroid && window.CapAndroid.plan ? window.CapAndroid : null, later = [];
function sleep() { if (!G.s) return; store(); if (droid) try { const now = new Date(), L = new Map(); if (G.s.pref.notif && speed) for (const [m, a, b] of G.reminders()) { const d = new Date(+now + m * 6e4), h = d.getHours(); if (h >= 21) d.setDate(d.getDate() + 1); if (h >= 21 || h < 8) d.setHours(8, 30, 0, 0); L.set(+d, [Math.round((d - now) / 6e4), a, b]); }
  if (G.s.pref.notif) { const d = new Date(+now); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); const n = G.s.daily && G.s.daily.ok ? G.s.daily.run : 0; L.set(+d, [Math.round((d - now) / 6e4), 'Défi du jour', n ? `Un nouveau défi vous attend. Votre série : ${n} jour${n > 1 ? 's' : ''}` : 'Un nouveau défi vous attend']); } droid.plan(JSON.stringify([...L.entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]))); } catch (e) { /* facultatif */ } }
function wake() { const s = G.s; if (!s) return; const now = Date.now(); if (s.at && !s.halt) owed += Math.max(0, now - s.at) / 6e4; s.at = now; }
function back() {
  const q = G.away(owed); owed = 0; if (!q) return; dirty = true; store(); const li = [q.ok && `${q.ok} tir${q.ok > 1 ? 's' : ''} réussi${q.ok > 1 ? 's' : ''}`, q.c && `${q.c} contrat${q.c > 1 ? 's' : ''} livré${q.c > 1 ? 's' : ''}`, q.sci >= 1 && `+${t0(q.sci)} recherche`, q.pop > 0 && `+${q.pop} habitants sur Mars`, ...[...new Set(q.log)].map(esc)].filter(Boolean);
  later.push(`<h2>En votre absence</h2><p>${q.d} jour${q.d > 1 ? 's' : ''} ${q.d > 1 ? 'ont' : 'a'} passé à la base${q.max ? ', le maximum' : ''}. Les échéances des contrats ont attendu.</p><p class="num" style="font-size:40px;font-weight:700;margin:10px 0" ><span class="${q.m < 0 ? 'bad' : 'good'}">${q.m < 0 ? '−' : '+'}${fmt(Math.abs(q.m))}</span></p>${q.m < 0 ? '<p class="p">Votre pilote automatique a investi une partie de la caisse.</p>' : ''}${li.length ? `<ul>${li.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${btn('close', '', 'Reprendre', 0, 'big')}`);
}
const OLD = 'cap-orbite-avant';
const keep = () => { try { localStorage.setItem(OLD, JSON.stringify(G.s)); } catch (e) { /* stockage indisponible */ } };
const before = () => { try { const o = JSON.parse(localStorage.getItem(OLD)); return o && o.v === 1 && typeof o.money === 'number' ? o : null; } catch (e) { return null; } };
const store = () => { G.s.at = Date.now(); G.s.halt = speed === 0; try { localStorage.setItem(KEY, JSON.stringify(G.s)); } catch (e) { /* stockage indisponible : le code de sauvegarde reste possible */ } };

let coming = null;
const pack = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.s))));
function offer(x) { // une partie reçue : on montre ce qu'elle contient avant de remplacer la partie en cours
  let o = null; const q0 = String(x || ''), code = (q0.slice(Math.max(0, q0.indexOf('eyJ'))).replace(/\s+/g, '').match(/^[A-Za-z0-9+/=]+/) || [''])[0]; // une messagerie peut couper les lignes
  try { o = decode(code); } catch (e) { /* texte incomplet */ }
  if (!o || o.v !== 1 || typeof o.money !== 'number') { const m = $('codemsg'), q = 'Aucune partie trouvée. Copiez le message en entier, puis réessayez.'; if (m) m.textContent = q; else toast(q); return; }
  coming = o; const n = o.brand && o.brand.n ? esc(String(o.brand.n)) : 'Partie reçue', line = (d, m) => `jour ${+d || 0}, ${fmt(+m || 0)}`; dialog(`<h2>Charger cette partie ?</h2><p><b>${n}</b> : ${line(o.day, o.money)}</p><p class="p" style="margin:6px 0 14px">Elle remplace la partie de cet appareil (${line(G.s.day, G.s.money)}), que vous pourrez reprendre dans Options.</p><div class="row">${btn('take', '', 'Charger')}${btn('close', '', 'Annuler', 0, 'alt')}</div>`);
}
const receive = () => { if (flight || !$('dlg').hidden) return void setTimeout(receive, 1500); try { const x = window.CapAndroid && window.CapAndroid.received && window.CapAndroid.received(); if (x) offer(x); } catch (e) { /* ancienne app */ } };
const decode = x => { const q = atob(x); try { return JSON.parse(decodeURIComponent(escape(q))); } catch (e) { return JSON.parse(q); } };
const ACT = {
  study(b) { if (G.study(b)) toast(`${BRANCHES[b].inf} : niveau ${G.s.inf[b]}`); }, gpv(v) { gpv = v; $('main').scrollTop = 0; },
  gp(k) { if (!G.begin(k)) return; gpv = k; store(); toast(`${PROJ[k].n} : les travaux commencent`); }, gpin(k) { gpv = k; play({ make: () => openShot(k), done: render }); },
  ipo() { const m = G.worth() * 1.08 * .1; dialog(`<h2>Entrer en bourse ?</h2><p>Vous vendez 10 % de ${esc(G.s.brand.n)} et recevez environ <b class="good">${fmt(m * .965)}</b> tout de suite.</p><ul><li>Vous gardez au moins 51 % : vous décidez toujours de tout.</li><li>Les actionnaires fixent parfois un objectif. Réussi, il rapporte une prime.</li><li>Une petite part de vos bénéfices leur est versée. Vous pouvez la couper.</li><li>Vous pourrez racheter vos actions plus tard.</li></ul><div class="row">${btn('ipo2', '', 'Entrer en bourse', 0, 'hot')}${btn('close', '', 'Plus tard', 0, 'alt')}</div>`); },
  ipo2() { shut(); const m = G.list(); if (m) { store(); play({ make: () => bellShot(m), done: () => { render(); toast(`${esc(G.s.brand.n)} est en bourse : +${fmt(m)}`); } }); } },
  issue() { const m = G.issue(.05); if (m) toast(`Actions vendues : +${fmt(m)}`); }, recall() { const c = G.recall(.05); if (c) toast('Actions rachetées, le cours monte un peu'); }, div(v) { G.s.bourse.div = +v; },
  firm(v) { stock = v; dialog(firmSheet(v)); }, stk(v) { const [k, n] = v.split(':'), q = +n > 0 ? G.buyStock(k, +n) : G.sellStock(k, -n); if (q) toast(+n > 0 ? `Actions ${G.firm(k).n} achetées` : `Actions vendues : +${fmt(q)}`); dialog(firmSheet(k)); }, ctrl(v) { if (G.control(+v)) { shut(); toast(`${RIVALS[v].n} devient votre filiale`); } },
  cell(v) { const i = +v, g = G.grid(); if (held === null) { if (g[i] && i !== CORE) held = i; else if (i === CORE) toast('Le module central ne bouge pas'); return; } if (i !== held && !G.shift(held, i)) toast('Impossible : tout doit rester relié au module central'); held = null; },
  tale() { const k = G.s.story.k; if (!k) return; const q = STORIES[k]; play({ make: () => taleShot(k, 0, t => t < 2.6 ? q.n : '', 6.6), done() { render(); dialog(`<h2>${q.n}</h2><p>${q.d}</p><div style="margin-top:14px">${q.o.map((o, i) => { const p = Math.round(G.luck(o) * 100); return `<p style="margin:0 0 6px">${btn('tell', i, o.t, 0, i ? 'alt big' : 'big')}</p><p class="p" style="margin:0 0 14px">${p === 100 ? 'Sans risque' : `${p} % de chances. ${o.role ? `Un astronaute en ${ROLES[o.role].n.toLowerCase()} aide. ` : ''}Même en cas d’échec, vous y gagnez.`}</p>`; }).join('')}</div>`); } }); },
  tell(v) { $('dlg').hidden = true; const q = G.tell(+v); if (!q) return; store(); play({ make: () => taleShot(q.k, 1, t => t < 3 ? (q.win ? 'Pari gagné' : 'Il s’en est fallu de peu') : '', 6.6), done() { render(); dialog(`<h2>${STORIES[q.k].n}</h2><p>${q.t}</p><ul><li>+${fmt(q.m)}</li><li>+${q.sci} recherche</li>${q.rep ? `<li>+${q.rep} points de réputation</li>` : ''}</ul>${btn('close', '', 'Continuer', 0, 'big')}`); } }); },
  bid() { const b = G.s.bid, r = b && RIVALS[b.riv].n, q = G.bidDown(); if (q === 'won') toast('Enchère remportée : contrat signé, avance reçue'); else if (q) toast(`${r} baisse encore : ${fmt(G.s.bid.p)}`); }, bidout: () => G.bidOut(),
  buyriv(v) { const n = RIVALS[v].n; dialog(`<h2>Racheter ${n} ?</h2><p>${fmt(G.price(+v))}, et la filiale rapportera ${fmt(Math.round(G.price(+v) * .8) / 100)} par jour. Il vous restera ${fmt(G.s.money - G.price(+v))}.</p><div class="row">${btn('buyriv2', v, 'Racheter')}${btn('close', '', 'Annuler', 0, 'alt')}</div>`); }, buyriv2(v) { $('dlg').hidden = true; if (G.buyRival(+v)) { toast(`${RIVALS[v].n} rejoint votre groupe`); chime(); } },
  engage(v) { if (G.engage(+v)) toast('Bienvenue au bureau des ingénieurs'); }, party() { if (G.party()) toast('Belle soirée : +25 de moral'); },
  card(v) { const a = G.s.crew.find(a => a.i === +v); if (!a) return; const T = TALENTS[talent(a)]; dialog(`<div class="r" style="border:0">${face(a)}<div><h2 style="margin:0">${esc(a.n)}</h2><div class="p">${GRADES[a.lv]}, ${ROLES[a.r].n.toLowerCase()}, ${a.fl} mission${a.fl > 1 ? 's' : ''}</div></div><div></div></div><p><b>Talent : ${T.n}.</b> ${T.d[0].toUpperCase() + T.d.slice(1)}.</p><p style="margin-top:8px"><b>Moral : ${Math.round(mor(a))} sur 100.</b> ${mor(a) < TIRED ? 'Trop fatigué pour voler.' : mor(a) < 50 ? 'Un peu de repos ferait du bien.' : 'En pleine forme.'}</p><h3 style="margin-top:14px">Carrière</h3>${a.log && a.log.length ? `<ul class="log">${a.log.map(x => { const [d, ...m] = x.split(' : '); return `<li><small>${esc(d)}</small><span>${esc(m.join(' : '))}</span></li>`; }).join('')}</ul>` : '<p class="p" style="margin:6px 0 16px">Ses missions s’inscriront ici.</p>'}${btn('close', '', 'Fermer', 0, 'big')}`); },
  rover(v) { let shot; $('dlg').hidden = true; if (v !== 'essai' && (!G.rovReady() || !G.rovOpen(v))) return; const M = () => shot.m; play({ make: () => [shot = roverShot(v)], done() {
    const q = M(); if (v === 'essai') { render(); dialog(`<h2>${Math.round(q.m)} m parcourus</h2><p>${q.s} roches et ${q.ice} blocs de glace. Prenez de l’élan avant les montées, et relâchez en descente pour économiser la batterie.</p><div class="row">${btn('rover', 'essai', 'Recommencer')}${btn('close', '', 'Fermer', 0, 'alt')}</div>`); return; }
    if (q.m < 5 && !q.s) { render(); toast('Sortie annulée, la batterie reste pleine'); return; } const had = G.s.rov.cave[v], out = G.rover({ land: v, s: q.s, ice: q.ice, cave: q.cave, m: q.m }); G.goals(); store(); const end = () => { render(); dialog(`<h2>${q.cave && !had ? 'Une grotte sur Mars' : 'Le rover est rentré'}</h2><ul>${(out || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Continuer', 0, 'big')}`); };
    if (q.cave && !had) play({ make: () => [{ d: 6.4, fade: 1, f(t, p) { cavern(v === 'plaine' ? 'mars' : 'ice', t, p); cap(t < 3 ? 'Sous la surface' : 'Un abri pour la colonie'); } }], done: end }); else end(); } }); },
  news() { journal(); }, todo() { todo(); },
  goto(v) { const [a, b, id] = v.split(':'); $('dlg').hidden = true; tab = a; held = null; if (a === 'base') bsub = b; else if (a === 'orbite') osub = b; else if (a === 'labo') sub = b; else if (a === 'usine') usub = b; $('main').scrollTop = 0; render(); const e = id && $(id); if (e) $('main').scrollTop = e.offsetTop - $('main').offsetTop - 8; },
  pilot(v) {
    const [k, tr] = v.split(':'), P = PILOT[k]; let shot; $('dlg').hidden = true; if (!tr && !G.pilReady(k)) return; play({ make: () => [shot = { cite: () => roverShot('lune'), venus: venusShot, titanm: titanShot }[k]()], done() {
      const q = shot.m, score = k === 'cite' ? Math.round(q.m) : q.s, n = P.u.filter(u => score >= u).length, res = k === 'titanm' ? (q.over ? ['L’explorateur a touché trop fort, mais il est solide.', 'Posé, loin des balises.', 'Bien posé, tout près des balises.', 'Pile entre les balises, tout en douceur.'][n] : '') : `${score} ${P.m}`;
      if (k === 'titanm' ? !q.over : score < 3 && !q.over) { render(); toast('Mission annulée, vous pourrez repartir quand vous voulez'); return; }
      const x = tr ? null : G.pilot(k, score), nx = P.u[n], tip = nx ? (k === 'cite' ? `Prochaine étoile à ${nx} m. Ralentissez avant chaque cratère : un choc coûte beaucoup de batterie.` : k === 'venus' ? `Prochaine étoile à ${nx} récoltes. Montez par petites pressions.` : 'Freinez tôt et corrigez le vent par petites pressions.') : 'Trois étoiles, bravo !'; if (x) { G.goals(); store(); if (n > 2) chime(); }
      render(); dialog(`<h2>${P.n}</h2><p class="star" style="font-size:34px" role="img" aria-label="${n} étoiles sur 3">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</p><p>${res}</p>${x ? `<ul>${x.out.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}<p class="p" style="margin:8px 0 14px">${tip}</p><div class="row">${btn('pilot', k + ':1', tr ? 'Recommencer' : 'S’entraîner', 0, tr ? '' : 'alt')}${btn('close', '', 'Fermer', 0, tr ? 'alt' : '')}</div>`);
    } });
  },
  scan() { if (G.scan()) toast('Télescopes pointés'); },
  star() { let ok; $('dlg').hidden = true; play({ make: () => [starShot(q => { ok = q; })], done() { const w = ok && G.found(); G.goals(); store(); render(); if (w) dialog(`<h2>${w.n}</h2><p>${w.ty}, à ${w.al} années-lumière. Habitable à ${w.hab} %.</p><p class="p">${w.hab >= HAB ? 'On pourrait y vivre : ce monde peut accueillir l’arche.' : `Il faudrait ${HAB} % pour y envoyer l’arche. Continuez à chercher : vos télescopes trouvent des mondes de plus en plus accueillants.`}</p><p style="margin-top:14px">${btn('close', '', 'Continuer', 0, 'big')}</p>`); else if (ok === false) toast('Pas trouvée. Regardez encore, c’est gratuit'); } }); },
  yard() { play({ make: () => [{ d: 8, fade: 1, f(t, p) { yard(G.s.exo.a, 9 + t, p); cap(G.s.exo.a > 3 ? 'L’arche est prête' : `${G.s.exo.a} section${G.s.exo.a > 1 ? 's' : ''} sur 4`); } }], done: render }); },
  sail(v) { const w = G.s.exo.L.find(w => w.i === +v); if (!w) return; dialog(`<h2>Partir pour ${w.n} ?</h2><p>L’arche emmène mille colons à ${w.al} années-lumière. Elle arrivera dans ${SAIL} jours et vous enverra des nouvelles.</p><div class="row">${btn('sail2', v, 'Départ', 0, 'hot')}${btn('close', '', 'Pas encore', 0, 'alt')}</div>`); },
  sail2(v) { $('dlg').hidden = true; const w = G.s.exo.L.find(w => w.i === +v); if (!G.sail(+v)) return; store(); TEX.planet('sat'); play({ make: () => sailShots(w), done: render }); },
  hello(v) { const e = G.s.exo, w = e.L.find(w => w.i === +(v || e.hello)); if (!w) return; const first = !v; TEX.planet(w.k); play({ make: () => helloShots(w), done() { if (first) e.hello = 0; G.goals(); store(); render(); if (first) dialog(`<h2>Vous avez atteint une autre étoile</h2><p>Tout a commencé par un atelier, une cuve et une seule fusée. ${w.n} rapporte maintenant ${fmt(25)} par jour, et une nouvelle arche peut partir vers un autre monde.</p><p style="margin-top:14px">${btn('close', '', 'Continuer l’aventure', 0, 'big')}</p>`); } }); },
  pic(v) { const L = album(), x = L[+v]; if (!x) return; dialog(`<img src="${x.src}" alt="Photo du jour ${x.d}"><p class="p" style="margin:8px 0 12px">Jour ${x.d}. ${window.CapAndroid && window.CapAndroid.photo ? 'Elle est aussi dans les photos de votre téléphone.' : 'Appuyez longuement sur l’image pour l’enregistrer, si votre navigateur le permet.'}</p><div class="row">${btn('close', '', 'Fermer')}${btn('delpic', v, 'Supprimer', 0, 'alt')}</div>`); }, delpic(v) { const L = album(); L.splice(+v, 1); try { localStorage.setItem(ALBUM, JSON.stringify(L)); } catch (e) { /* facultatif */ } $('dlg').hidden = true; dirty = true; },
  tab(v) { tab = v; $('main').scrollTop = 0; }, speed(v) { speed = +v; },
  upg: v => G.upgrade(v), tech: v => { if (G.research(v)) toast(`${TECHS[v].n} : acquis`); }, mk: v => G.make(...v.split(':')),
  sub(v) { sub = v; $('main').scrollTop = 0; }, upr: v => { const [i, k] = v.split(':'); if (G.updateRocket(i, k)) toast(`${G.ver(i)} : mise à jour installée`); }, ups: v => { if (G.updateSat(v)) toast(`${SATS[v].n} : mise à jour envoyée en orbite`); },
  buy: v => G.buyFuel(v, v === 'k' ? 20 : 100), valve(v) { G.s.on[v] = !G.s.on[v]; }, sign: v => { if (G.sign(+v)) toast('Contrat signé, avance reçue'); },
  bsub(v) { bsub = v; $('main').scrollTop = 0; }, ask: v => { if (G.ask(v)) toast(`Demande envoyée : réponse dans ${LOANS[v].d} jours`); }, back: v => G.payBack(v), pat: v => { if (G.patent(v)) toast('Dossier déposé'); }, sell: v => { if (G.sellFind(+v)) toast('Invention vendue'); }, use: v => { if (G.useFind(+v)) toast('Invention louée'); },
  usub(v) { usub = v; $('main').scrollTop = 0; }, aim(v) { const [k, i, d] = v.split(':'), n = G.s.lines.length; G.aim(k, i, +d); if (G.s.lines.length > n) toast(`${(k === 'r' ? ROCKETS : SATS)[i].n} : chantier démarré`); }, bot: v => G.setBot(v), keep: v => G.keepAt(+v), shop: v => { if (G.shopUp(v)) toast(`${PARTS[v].n} : atelier agrandi`); }, sellp: v => { const m = G.sellParts(v); if (m) toast(`Pièces vendues : +${fmt(m)}`); },
  osub(v) { osub = v; held = null; $('main').scrollTop = 0; }, hire: v => { if (G.hire(+v)) toast('Bienvenue dans l’équipe, entraînement commencé'); }, train: v => G.train(+v), settle: v => { if (G.settle(v)) toast(`${COL[v].n} : construction terminée`); }, poach: () => { if (G.poach()) toast('Un client change de camp : voyez Mission'); }, ev: v => G.answer(+v),
  fixit() { if (!trouble || !G.pay(G.repair(trouble.id))) return; trouble = null; $('dlg').hidden = true; launch(true); },
  delay() { trouble = null; $('dlg').hidden = true; G.s.pad = Math.max(G.s.pad, 2); toast('Tir reporté : l’équipe répare, le pas de tir est prêt dans 2 jours'); },
  dare() { if (!trouble) return; G.malus = trouble.bad.p; trouble = null; $('dlg').hidden = true; launch(true); G.malus = 0; },
  trip(v) { G.s.pref.trip = v; }, hand(v) { G.s.pref.hand = v === 'true'; }, look(v) { const [k, i] = v.split(':'); G.s.brand[k] = +i; },
  name() { dialog(`<h2>Nom de l’entreprise</h2><label for="nm">14 caractères au maximum</label><input id="nm" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(G.s.brand.n)}"><div class="row">${btn('setname', '', 'Enregistrer')}${btn('close', '', 'Annuler', 0, 'alt')}</div>`); $('nm').focus(); },
  setname() { const n = $('nm').value.trim().slice(0, 14); if (!n) return; G.s.brand.n = n; $('dlg').hidden = true; },
  drill(v) { let r; play({ make: () => [handShot(v, (ok, top, kmh) => { r = [ok, top, kmh]; })], done() { render(); if (r) dialog(`<h2>${r[1] ? 'Parfait' : r[0] ? 'Bien posé' : 'Trop vite'}</h2><p>Contact à ${r[2]} km/h. ${r[1] ? 'En vrai, la révision coûterait moitié moins cher.' : r[0] ? 'Sous 20 km/h, l’atterrissage est parfait.' : 'Il faut toucher sous 44 km/h. Laissez tomber au début, puis freinez à mi-hauteur.'}</p><div class="row">${btn('drill', v, 'Recommencer')}${btn('close', '', 'Fermer', 0, 'alt')}</div>`); } }); $('dlg').hidden = true; },
  vsta() { play({ make: () => [{ d: 7, fade: 1, f: stationView }], done: render }); }, vcol() { play({ make: () => [{ d: 8, fade: 1, f: colony }], done: render }); },
  mode(v) { G.s.mode = v; }, plot(v) { const [k, i] = v.split(':'); G.plot(k, +i); }, draw() { tab = 'labo'; sub = 'plan'; $('main').scrollTop = 0; }, move(v) { const own = G.s.sites[v]; if (G.move(v)) toast(own ? `Installation : ${SITES[v].n}` : `Nouvelle base : ${SITES[v].n}`); }, ore() { const m = G.sellOre(); if (m) toast(`Minerais vendus : +${fmt(m)}`); },
  bench() { const q = G.bench(); if (q) play({ make: () => bench(q.ok), done() { render(); store(); toast(q.ok ? 'Essai réussi : +2 points de fiabilité' : 'Essai raté : 5 points de recherche tout de même'); } }); },
  rname() { dialog(`<h2>Nom de la fusée</h2><label for="nm">12 caractères au maximum</label><input id="nm" maxlength="12" autocomplete="off" spellcheck="false" value="${esc(G.s.design.n)}"><div class="row">${btn('setrname', '', 'Enregistrer')}${btn('close', '', 'Annuler', 0, 'alt')}</div>`); $('nm').focus(); }, setrname() { const n = $('nm').value.trim().slice(0, 12); if (!n) return; G.s.design.n = n; $('dlg').hidden = true; },
  hall() { const L = Object.keys(ROCKETS).filter(i => G.s.st.fly[i]); play({ make: () => [{ d: 3 + L.length * 1.8, fade: 1, f: (t, p) => hall(L, t, p) }], done: render }); }, vfar(v) { play({ make: () => [{ d: 8, fade: 1, f: (t, p) => flyby(SATS[v].o, v, t, p) }], done: render }); },
  rescue2() { $('main').scrollTop = 0; if (!G.s.sats.capsule) { tab = 'usine'; usub = 'ch'; return; } G.s.pref.trip = 'sos'; tab = 'tir'; const R = G.s.rockets.filter(r => G.lifts(r.id, 'capsule')).sort((a, b) => ROCKETS[a.id].cap - ROCKETS[b.id].cap)[0]; if (R) G.s.load.u = R.u; G.s.load.sats = { capsule: 1 }; },
  ddrill(v) { let r; play({ make: () => [dockShot(v, d => { r = d; })], done() { render(); if (r !== undefined) dialog(`<h2>${['Presque', 'Amarrage réussi', 'Amarrage parfait'][r]}</h2><p>${['Touchez du côté où se trouve la cible, par petites pressions, puis laissez glisser.', 'Encore plus au centre et la prime augmente de moitié.', 'En vrai, la prime augmente de moitié.'][r]}</p><div class="row">${btn('ddrill', v, 'Recommencer')}${btn('close', '', 'Fermer', 0, 'alt')}</div>`); } }); $('dlg').hidden = true; },
  tour() { G.s.tuto = 0; tab = 'base'; bsub = 'jeu'; $('main').scrollTop = 0; }, skipt() { G.s.tuto = -1; }, notif() { const p = G.s.pref; p.notif = !p.notif; if (p.notif) try { droid.ask(); } catch (e) { /* ancienne app */ } },
  borrow: () => G.borrow(), repay: () => G.repay(), rescue: () => G.rescue(),
  rk(v) { G.s.load.u = +v; }, more(v) { const l = G.s.load.sats; l[v] = Math.min(G.s.sats[v], (l[v] || 0) + 1); }, less(v) { const l = G.s.load.sats; l[v] = Math.max(0, (l[v] || 0) - 1); },
  ins() { G.s.load.ins = !G.s.load.ins; }, go: launch, intro, cine() { G.s.cine = { long: 'court', court: 'base' }[G.s.cine] || 'long'; }, cam() { G.s.pref.cam = !G.s.pref.cam; }, snd(k) { const p = G.s.pref; p[k] = !p[k]; if (k === 'mus') amb(p.mus); if (k === 'voix' && p.voix) speak('Trois, deux, un, décollage'); }, close() { $('dlg').hidden = true; },
  ask0() { dialog(`<h2>Recommencer à zéro ?</h2><p>Vos fusées, satellites et recherches repartent du début. La partie du jour ${G.s.day} reste gardée dans Options tant que vous n’en recommencez pas une autre. Choisissez la difficulté :</p>${Object.entries(MODES).map(([i, x]) => row('', x.n, x.d, btn('wipe', i, 'Commencer', 0, i === 'normal' ? 'hot' : 'alt'))).join('')}<p style="margin-top:14px">${btn('close', '', 'Continuer ma partie', 0, 'big')}</p>`); },
  wipe(v) { keep(); $('dlg').hidden = true; G.s = G.fresh(MODES[v] ? v : 'normal'); news.length = unread = 0; bsub = 'jeu'; tab = 'base'; $('main').scrollTop = 0; store(); toast('Nouvelle partie'); intro(); },
  swap() { const o = before(); if (!o) return; keep(); if (G.load(o)) { G.s.at = Date.now(); bsub = 'jeu'; $('main').scrollTop = 0; store(); toast(`Retour au jour ${G.s.day}`); } },
  save() { dialog(`<h2>Changer d’appareil</h2><h3>Envoyer ma partie</h3><p class="p">La partie part d’ici et reste aussi sur cet appareil. Choisissez Quick Share, un e-mail ou une messagerie.</p><div style="margin:10px 0 18px">${btn('send', '', 'Envoyer ma partie', 0, 'big')}</div><h3>Recevoir une partie</h3><p class="p">Sur l’autre appareil, copiez le message reçu en entier, ouvrez le jeu ici, puis touchez « Coller ».</p><div class="row" style="margin-top:10px">${btn('paste', '', 'Coller la partie reçue')}${btn('close', '', 'Fermer', 0, 'alt')}</div><p id="codemsg" class="p" role="status" style="margin-top:8px"></p>`); },
  send() {
    const x = 'Ma partie Cap Orbite, jour ' + G.s.day + '. Copiez tout ce message, puis dans le jeu : Base > Options > Envoyer ou recevoir > Coller.\n\n' + pack() + '.', app = window.CapAndroid, m = q => { if ($('codemsg')) $('codemsg').textContent = q; }, hand = () => { dialog(`<h2>Envoyer ma partie</h2><p class="p">L’envoi direct n’est pas possible ici. Copiez ce texte et envoyez-le vous.</p><textarea id="code" readonly spellcheck="false" aria-label="Texte de la partie"></textarea><div class="row">${btn('copy', '', 'Copier')}${btn('close', '', 'Fermer', 0, 'alt')}</div><p id="codemsg" class="p" role="status"></p>`); $('code').value = x; };
    store(); try { if (app && app.share) { app.share(x); return m('Choisissez comment l’envoyer.'); } if (navigator.share) return void navigator.share({ title: 'Ma partie Cap Orbite', text: x }).then(() => m('Partie envoyée.'), e => { if (e.name !== 'AbortError') hand(); }); } catch (e) { /* partage refusé : copie à la main */ } hand();
  },
  copy() { $('code').select(); const m = t => { $('codemsg').textContent = t; }, no = () => m(document.execCommand && document.execCommand('copy') ? 'Texte copié.' : 'Copie refusée. Le texte est sélectionné : copiez-le à la main.'); try { navigator.clipboard.writeText($('code').value).then(() => m('Texte copié.'), no); } catch (e) { no(); } },
  paste() {
    const hand = () => { dialog(`<h2>Recevoir une partie</h2><label for="code">Collez ici le message reçu</label><textarea id="code" spellcheck="false"></textarea><div class="row">${btn('import', '', 'Charger')}${btn('close', '', 'Fermer', 0, 'alt')}</div><p id="codemsg" class="p" role="status"></p>`); $('code').focus(); };
    try { if (window.CapAndroid && window.CapAndroid.paste) return offer(window.CapAndroid.paste()); if (navigator.clipboard && navigator.clipboard.readText) return void navigator.clipboard.readText().then(offer, hand); } catch (e) { /* presse-papiers refusé */ } hand();
  },
  import() { offer($('code').value); },
  take() { if (!coming) return; keep(); if (G.load(coming)) { G.s.at = Date.now(); $('dlg').hidden = true; $('main').scrollTop = 0; store(); toast(`Partie chargée, jour ${G.s.day}. L’ancienne est gardée dans Options`); } coming = null; },
};
for (const e of ['pointerdown', 'pointermove']) addEventListener(e, x => { const q = cv.getBoundingClientRect(); ptr.x = x.clientX - q.left; ptr.y = x.clientY - q.top; }, true);
for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(n, e => { // toucher une courbe montre la valeur de ce jour-là
  const g = e.target.closest && e.target.closest('.cv'), was = probe; if (g && (n === 'pointerdown' || n === 'pointermove')) { const b = g.querySelector('.cvg').getBoundingClientRect(); probe = { id: g.dataset.cv, q: Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) }; } else probe = null;
  if (!probe && !was) return; const id = (probe || was).id, k = id.slice(1), el = document.querySelector(`[data-cv="${id}"]`); if (!el || !G.s) return; const h = G.s.bourse.hold[k], x = document.createElement('div'); x.innerHTML = id === 'moi' ? curve(id, G.s.bourse.h.map(v => v / 100)) : curve(id, G.past(k).map(v => v / 100), h ? h.c / h.n : 0); const w = x.firstElementChild; el.querySelector('.cvt').innerHTML = w.querySelector('.cvt').innerHTML; el.querySelector('.cvg').innerHTML = w.querySelector('.cvg').innerHTML; last.main = null;
}, { passive: true });
addEventListener('pointerdown', () => { down = true; try { if (G.s && (G.s.pref.mus || G.s.pref.fx)) ctx(); } catch (e) { /* le son est facultatif */ } }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; }, true);
const shut = () => { const b = $('dlg').querySelector('[data-a=close]'); if (b) b.click(); };
function goBack() { // touche Retour du téléphone : renvoie false quand il n'y a plus rien à fermer
  if (flight) { if (pho) SHOOT.close(); else if (!flight.shots[flight.i].play) endCine(); return true; }
  if (!$('dlg').hidden) { shut(); return true; } if (tab === 'base') return false; ACT.tab('base'); render(); return true;
}
addEventListener('keydown', e => { if (e.key === 'Escape') goBack(); });
$('app').addEventListener('click', e => {
  if (flight && (pho || e.target.closest('#snap'))) { const b = e.target.closest('[data-p]'); if (b) SHOOT[b.dataset.p](b.dataset.v); else if (!pho) SHOOT.open(); return; }
  if (flight) { if (e.target.closest('#skip')) endCine(); else if (flight.st > .5 && !flight.shots[flight.i].play) nextShot(); return; }
  if (e.target === cv && tab === 'base') { const t = base.hit(ptr.x, ptr.y); if (t) { tick(); ACT.tab(t); render(); } return; }
  if (e.target === $('dlg')) { shut(); return; } // toucher à côté de la fenêtre la ferme
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  tick(); ACT[b.dataset.a](b.dataset.v); G.goals(); if (!flight) { render(); store(); }
});

/* ---------- lancement ---------- */
let audio = null, rumble = null, score = null, echo = null, ambi = null, nextBar = 0, barN = 0;
const fx = () => !!G.s && G.s.pref.fx, mus = () => !!G.s && G.s.pref.mus;
function ctx() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; }
function hiss(sec) { const a = ctx(), b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 3; } const n = a.createBufferSource(); n.buffer = b; return n; }
function crackle(sec) { // les claquements secs d'un moteur-fusée
  const a = ctx(), b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < .0011) v = (Math.random() * 2 - 1) * (.4 + Math.random()); v *= .982; d[i] = v * (.4 + Math.random() * .6); } const n = a.createBufferSource(); n.buffer = b; return n;
}
function rumbleTo(v) { // grondement des moteurs : souffle grave, corps et claquements ; 0 = silence
  if (!fx()) v = 0; if (!v && !rumble) return;
  try {
    if (!rumble) {
      const a = ctx(), g = a.createGain(), cp = a.createDynamicsCompressor(); g.gain.value = 0; cp.connect(g).connect(a.destination);
      const layer = (n, type, f, q, vol, rate) => { const l = a.createBiquadFilter(), m = a.createGain(); n.loop = true; n.playbackRate.value = rate; l.type = type; l.frequency.value = f; l.Q.value = q; m.gain.value = vol; n.connect(l).connect(m).connect(cp); n.start(); return m; };
      layer(hiss(3), 'lowpass', 110, 1.2, 2.2, .6); layer(hiss(2.3), 'bandpass', 420, .5, 1.1, 1); const k = layer(crackle(2.7), 'highpass', 700, .4, 0, 1); const lfo = a.createOscillator(), lg2 = a.createGain(); lfo.frequency.value = 7.3; lg2.gain.value = .12; lfo.connect(lg2).connect(g.gain); lfo.start(); rumble = { g, k, lg2, v: 0 };
    }
    if (rumble.v !== v) { rumble.v = v; const t = audio.currentTime; rumble.g.gain.setTargetAtTime(v, t, .18); rumble.lg2.gain.setTargetAtTime(v * .16, t, .18); rumble.k.gain.setTargetAtTime(v > .4 ? v * 1.5 : 0, t, .4); }
  } catch (e) { /* le son est facultatif */ }
}
function tone(f, d, vol = .12, type = 'sine') { if (!fx()) return; try { const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(a.destination); o.start(); o.stop(t + d); } catch (e) { /* facultatif */ } }
const tick = () => tone(1250, .035, .035, 'triangle');
function chime() { if (!fx() || !audio) return; [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .5, .07, 'triangle'), i * 90)); }
function speak(m) { if (!m || !fx() || !G.s.pref.voix) return; try { if (window.CapAndroid && window.CapAndroid.say) window.CapAndroid.say(m); else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(m); u.lang = 'fr-FR'; u.rate = 1.15; u.pitch = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) { /* facultatif */ } }
function bang(v) { if (!fx()) return; try { const n = hiss(2), g = audio.createGain(), t = audio.currentTime; n.playbackRate.value = v > .5 ? .7 : 1.6; g.gain.setValueAtTime(v * 1.6, t); g.gain.exponentialRampToValueAtTime(.001, t + (v > .5 ? 2.2 : .35)); n.connect(g).connect(audio.destination); n.start(); n.stop(t + 2.4); if (v > .5) { const o = audio.createOscillator(), h = audio.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.1); h.gain.setValueAtTime(.7, t); h.gain.exponentialRampToValueAtTime(.001, t + 1.4); o.connect(h).connect(audio.destination); o.start(t); o.stop(t + 1.5); } } catch (e) { /* facultatif */ } }
function music(sec) { // nappe des cinématiques, durée en secondes, 0 = fondu de sortie
  try {
    if (score) { score.gain.cancelScheduledValues(audio.currentTime); score.gain.setTargetAtTime(0, audio.currentTime, .25); const o = score; setTimeout(() => o.disconnect(), 1500); score = null; }
    if (!sec || !mus()) return; const a = ctx(), out = a.createGain(), lp = a.createBiquadFilter(), t = a.currentTime; lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, t); lp.frequency.linearRampToValueAtTime(1300, t + sec); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.085, t + 2); lp.connect(out).connect(a.destination); score = out;
    const C = [[110, 164.8, 220, 261.6], [87.3, 174.6, 220, 261.6], [130.8, 196, 261.6, 329.6], [98, 196, 246.9, 293.7]], L = 4;
    for (let i = 0; i * L < Math.min(90, sec) + 1; i++) for (const f of C[i % 4]) for (const u of [-3, 3]) { const o = a.createOscillator(), g = a.createGain(), s = t + i * L; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = u; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.3, s + 1); g.gain.setValueAtTime(.3, s + L - .4); g.gain.linearRampToValueAtTime(0, s + L + .6); o.connect(g).connect(lp); o.start(s); o.stop(s + L + .7); }
  } catch (e) { /* facultatif */ }
}
// --- ambiance de chaque lieu, composée au fil de l'eau : [accords, notes de l'arpège, densité, timbre, rythme] ---
const PLACES = {
  base: [[[110, 164.8, 220], [130.8, 196, 246.9], [87.3, 130.8, 220], [98, 146.8, 246.9]], [440, 523, 659, 784], .4, 'triangle', ''],
  usine: [[[82.4, 123.5, 196], [98, 146.8, 196], [110, 164.8, 220], [73.4, 110, 185]], [330, 392, 494], .25, 'square', 'metal'],
  fuel: [[[65.4, 98, 164.8], [73.4, 110, 174.6]], [262, 330, 392], .16, 'sine', 'goutte'],
  tir: [[[73.4, 110, 174.6], [73.4, 116.5, 174.6], [65.4, 98, 155.6], [73.4, 110, 146.8]], [294, 349, 440], .16, 'triangle', 'coeur'],
  orbite: [[[130.8, 196, 293.7], [110, 164.8, 277.2], [146.8, 220, 329.6], [98, 196, 293.7]], [880, 988, 1175, 1319], .34, 'sine', ''],
  labo: [[[110, 220, 329.6], [123.5, 185, 311], [98, 196, 293.7], [110, 164.8, 277.2]], [659, 740, 880, 1109], .55, 'triangle', ''],
};
function amb(on) { try { if (ambi && audio) ambi.gain.setTargetAtTime(on && mus() ? 1 : 0, audio.currentTime, on ? 1.2 : .3); nextBar = 0; } catch (e) { /* facultatif */ } }
function music2() { // programme la mesure suivante, une à la fois
  if (!audio || audio.state !== 'running' || flight || !mus() || document.hidden) return;
  try {
    const a = audio, t0 = a.currentTime, L = 4.8; if (!ambi) { ambi = a.createGain(); ambi.gain.value = 1; ambi.connect(a.destination); echo = a.createDelay(1); echo.delayTime.value = .42; const fb = a.createGain(); fb.gain.value = .42; echo.connect(fb).connect(echo); echo.connect(ambi); }
    if (nextBar < t0) nextBar = t0 + .1; if (nextBar - t0 > .6) return; const s = nextBar, [C, N, dens, type, beat] = PLACES[tab]; nextBar += L; const ch = C[barN++ % C.length];
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.connect(ambi); for (const f of ch) for (const d of [-4, 4]) { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.013, s + 1.6); g.gain.setValueAtTime(.013, s + L - .5); g.gain.linearRampToValueAtTime(0, s + L + 1); o.connect(g).connect(lp); o.start(s); o.stop(s + L + 1.1); }
    const pluck = (f, at, v, ty, len = .9) => { const o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.setValueAtTime(f, at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.exponentialRampToValueAtTime(.0004, at + len); o.connect(g); g.connect(ambi); g.connect(echo); o.start(at); o.stop(at + len + .05); return o; };
    for (let i = 0; i < 8; i++) if (Math.random() < dens) pluck(N[Math.floor(Math.random() * N.length)], s + i * L / 8, type === 'square' ? .005 : .018, type);
    if (beat === 'metal') for (const i of [0, 3, 4, 7]) { pluck(1850 + (i % 2) * 420, s + i * L / 8, .006, 'triangle', .16); if (i % 4 === 0) pluck(70, s + i * L / 8, .06, 'sine', .3); }
    if (beat === 'coeur') for (let i = 0; i < 4; i++) for (const e of [0, .22]) pluck(58, s + i * L / 4 + e, e ? .05 : .08, 'sine', .32);
    if (beat === 'goutte') for (let i = 0; i < 3; i++) { const at = s + Math.random() * L, o = pluck(520, at, .022, 'sine', .3); o.frequency.exponentialRampToValueAtTime(1150, at + .09); }
  } catch (e) { /* facultatif */ }
}

/* ---------- scène ---------- */
const cv = $('cv'), c = cv.getContext('2d'); let W = 0, H = 0, D = 1, time = 0;
const ro = new ResizeObserver(() => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; draw(); }); ro.observe(cv);
const mix = (a, b, k) => 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * k)).join() + ')';
const stars = Array.from({ length: 150 }, (_, i) => [TEX.hash(i, 1), TEX.hash(i, 2), .5 + TEX.hash(i, 3) ** 4 * 1.8, i % 9 ? '#fff' : '#ffd2b0']);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (k, x, y, w, h) => { const i = img[k]; if (i && i.complete && i.naturalWidth) c.drawImage(i, x, y, w, h); };
const grain = c.createPattern(TEX.grain, 'repeat');
let land = null, landKey = '';
function glow(x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .4})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
const lg = (x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
function flame(x, y, w, l) {
  const j = calm.matches ? 1 : .9 + Math.sin(time * 47) * .06 + Math.sin(time * 71) * .06, tip = y + l * j;
  c.globalCompositeOperation = 'lighter'; glow(x, y + l * .3, l * 1.1, '255,120,50', .55);
  for (const [k, a, b] of [[1.25, 'rgba(255,96,40,.6)', 'rgba(255,60,20,0)'], [.85, 'rgba(255,170,80,.9)', 'rgba(255,110,40,0)'], [.45, '#fff', 'rgba(255,220,160,0)']]) {
    const e = y + (tip - y) * (.45 + k * .45); c.fillStyle = lg(0, y, 0, e, a, a, b); c.beginPath(); c.moveTo(x - w * k * .7, y); c.bezierCurveTo(x - w * k * 1.5, y + (e - y) * .35, x - w * k * .5, y + (e - y) * .8, x, e); c.bezierCurveTo(x + w * k * .5, y + (e - y) * .8, x + w * k * 1.5, y + (e - y) * .35, x + w * k * .7, y); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 3; i++) { const q = y + l * (.12 + i * .13), r = w * (.34 - i * .08); c.beginPath(); c.moveTo(x, q - r); c.lineTo(x + r * .7, q); c.lineTo(x, q + r); c.lineTo(x - r * .7, q); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}
function smoke(x, y, r, n, seed, a = 1) { c.globalAlpha = a; for (let i = 0; i < n; i++) { const q = i * 2.4 + seed * .25, s = r * (.55 + TEX.hash(i, 5) * .6), k = .2 + TEX.hash(i, 9) * .95; c.drawImage(TEX.puffs[i % 4], x + Math.cos(q) * r * k * 1.15 - s / 2, y - Math.abs(Math.sin(q)) * r * k * .5 - s * .6, s, s); } c.globalAlpha = 1; }
function scene(fl) {
  const s = G.s, t = fl ? fl.t - 3 : -3, up = Math.max(0, t), alt = fl ? up * up * 34 : 0, sp = fl ? Math.min(1, up / 5.5) : 0;
  const gh = fl ? Math.max(90, H * .16) : Math.max(84, H * .33), base = H - gh, gy = base + alt, storm = s.wx === 'orage' && !fl ? 1 : 0, off = gh * (fl ? .5 : .2);
  camera(); TEX.site = s.site;
  const m = (a, b, z) => mix(a.map((x, i) => x + (z[i] - x) * storm * .7), b, sp);
  const g = c.createLinearGradient(0, 0, 0, Math.max(H * .7, base)); [[0, [16, 58, 76], [3, 12, 18], [38, 52, 60]], [.38, [96, 96, 112], [4, 20, 28], [66, 78, 84]], [.68, [214, 118, 100], [6, 32, 42], [104, 106, 106]], [1, [255, 204, 146], [16, 72, 88], [160, 140, 126]]].forEach(([k, a, b, z]) => g.addColorStop(k, m(a, b, z)));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [x, y, r, col] of stars) { c.globalAlpha = Math.max(sp, y < .4 ? (.6 - y) * (1 - storm) : 0) * (calm.matches ? .9 : .75 + .25 * Math.sin(time * 2 + x * 90)); c.fillStyle = col; c.fillRect(x * W, y * H * (fl ? 1 : .7), r, r); } c.globalAlpha = 1;
  const k = fl ? Math.min(H * .34, 300) : H * .52, home = W * .72, px = W * (fl ? .72 - .22 * Math.min(1, up / 2.5) : .72), pad = gy + off, r = fl ? fl.o.r : s.rockets.find(r => r.u === s.load.u);
  if (gy < H + 300) {
    const sx = W * .27, sy = gy - Math.min(base * .17, 70), sr = Math.min(W, 520) * .062;
    c.globalAlpha = 1 - storm * .75; glow(sx, sy, W * .62, '255,190,120', .55); glow(sx, sy, sr * 3.4, '255,236,190', .9); c.fillStyle = lg(0, sy - sr, 0, sy + sr, '#fffdf0', '#ffe0a0'); c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill(); c.globalAlpha = 1;
    [[.1, .36, 210, 0], [.5, .2, 270, 1], [.86, .42, 230, 2], [.32, .07, 170, 1], [1.12, .13, 220, 0]].forEach(([x, y, w, i]) => { const q = ((x + (calm.matches ? 0 : time * (s.wx === 'vent' ? .014 : .003))) % 1.5) * (W + 280) / 1.3 - 280, z = Math.max(1, W / 420) * (storm ? 1.35 : 1); c.globalAlpha = storm ? 1 : .88; c.drawImage(TEX.clouds[i], q, gy - base * (1 - y), w * z, w * z * .34); }); c.globalAlpha = 1;
    if (storm) { c.fillStyle = 'rgba(38,50,56,.45)'; c.fillRect(0, 0, W, H); }
    const key = [W, H, !!fl, D, s.site].join(); if (key !== landKey) { landKey = key; land = TEX.land(W, gh, D, home, off); }
    c.drawImage(land.c, 0, gy - land.T, W, land.H); if (alt) { c.fillStyle = '#35231f'; c.fillRect(0, gy + gh + 38, W, H); }
    buildings(s, gy + (fl ? gh * .45 : gh * .24));
    // projecteurs
    c.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { const x = home + d * k * .42, y = pad + 6; c.fillStyle = lg(x, y, home, pad - k * .8, 'rgba(255,232,196,.3)', 'rgba(255,232,196,0)'); c.beginPath(); c.moveTo(x, y); c.lineTo(home - k * .16, pad - k * .85); c.lineTo(home + k * .2, pad - k * .85); c.fill(); glow(x, y, 11, '255,240,210', .9); } c.globalCompositeOperation = 'source-over';
    tower(home + k * .17, pad, k, home, !fl || t < 0);
  }
  if (fl) fly(fl, t, k, px, pad, gy);
  else {
    if (s.sta.m.coeur) { const a = calm.matches ? .5 : time * .012 % 1; drawStation(a * (W + 120) - 60, H * .43 - Math.sin(a * Math.PI) * H * .06, 15, s.sta.m, -.08); }
    const sky = s.orbit.filter(o => !FAR.includes(SATS[o.f].o)).slice(-14), n = sky.length; for (let i = 0; i < n; i++) { const o = sky[n - 1 - i], a = ((i / n) + (calm.matches ? 0 : time * .008)) % 1; pic(o.f, a * (W + 40) - 30, H * .3 - Math.sin(a * Math.PI) * H * .07 + (i % 2) * 12, 20, 20); }
    if (r) { rocket(r.id, 'full', px, pad, k); vapour(px, pad, k); }
    else { c.fillStyle = '#fff'; c.font = '600 15px "Barlow Condensed","Roboto Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('Pas de tir libre', px - 14, pad - 14); }
    if (storm) { c.strokeStyle = '#dfeaea'; c.globalAlpha = .4; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 90; i++) { const x = i * 47 % W, y = (i * 83 + (calm.matches ? 0 : time * 420)) % H; c.moveTo(x, y); c.lineTo(x - 4, y + 13); } c.stroke(); c.globalAlpha = 1; }
  }
  if (!flight) { c.fillStyle = grain; c.globalAlpha = .55; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function tower(x, pad, k, home, arm) {
  const h = k * .97, w = Math.max(13, k * .075); if (arm) for (const q of [.5, .74]) pic('poutre', home + k * .035, pad - k * q - k * .02, x - home - k * .02, k * .045);
  pic('tour', x + w / 2 - k * .143, pad - k * 1.08, k * .286, k * 1.1);
  if (calm.matches || Math.sin(time * 3) > -.2) { c.globalCompositeOperation = 'lighter'; glow(x + w / 2, pad - k * 1.03, 12, '255,70,40', .95); c.globalCompositeOperation = 'source-over'; }
  c.fillStyle = lg(0, pad, 0, pad + 8, '#8a989a', '#24373c'); c.fillRect(home - k * .17, pad, k * .34 + w + 8, 7); c.strokeStyle = 'rgba(10,24,28,.6)'; c.lineWidth = 1; c.beginPath(); for (let q = home - k * .17 + 6; q < x + w + 6; q += 8) { c.moveTo(q, pad + 1); c.lineTo(q, pad + 7); } c.stroke();
  c.fillStyle = '#152428'; c.fillRect(home - k * .13, pad + 7, 5, 8); c.fillRect(home + k * .13, pad + 7, 5, 8);
}
function rocket(id, part, x, y, k) { const w = broad(id) ? 60 : 50; pic(id + part, x - k * w / 332, y - k * 164 / 166, k * w / 166, k); }
function buildings(s, y) {
  const u = Math.min(W / 400, 1.5), n = s.lvl.usine + 1; c.fillStyle = 'rgba(28,16,16,.45)'; c.beginPath(); c.ellipse((20 + n * 16) * u, y + 2, (22 + n * 18) * u, 5 * u, 0, 0, 7); c.fill();
  for (let i = n - 1; i >= 0; i--) { const z = 44 * u, x = (24 + i * 31) * u, on = i < s.lines.length; pic(on ? 'usine1' : 'usine', x - z / 2, y - z * .9, z, z); if (on) { c.globalCompositeOperation = 'lighter'; glow(x - 3 * u, y - 5 * u, 22 * u, '255,180,90', .5); c.globalCompositeOperation = 'source-over'; } }
  let x = (24 + n * 31) * u;
  for (const [f, a, b] of [['k', '#ff8a66', '#d5361c'], ['m', '#7fe0ee', '#1d8496']]) { if (!G.has(FUEL[f])) continue;
    const z = (36 + s.lvl[FUEL[f].cuve] * 7) * u, p = s.fuel[f] / G.val(FUEL[f].cuve), h = z * .4, w = z * .1, v = y - z * .29; pic('cuve' + f, x - z / 2, y - z * .91, z, z);
    c.fillStyle = '#14262c'; c.beginPath(); c.roundRect(x - w / 2 - 1, v - h - 1, w + 2, h + 2, 2); c.fill(); c.fillStyle = lg(x - w / 2, 0, x + w / 2, 0, a, b); c.fillRect(x - w / 2, v - h * p, w, h * p); x += z * .72; }
}
/* ---------- cinématiques : une liste de plans { d: durée, f: dessin(t, p), cap, tele, snd, fade } ---------- */
let view = { z: 1, x: 0, y: 0 }, shake = 0;
const ease = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }, mid = (a, b, p) => a + (b - a) * p;
let pho = null; // photo : { t, d, z, r, x, y, f, time }
const FILTERS = [['Naturel', 'none'], ['Chaud', 'sepia(.35) saturate(1.35) contrast(1.05)'], ['Froid', 'hue-rotate(-14deg) saturate(1.1) contrast(1.05)'], ['Affiche', 'contrast(1.3) saturate(1.5)'], ['Noir et blanc', 'grayscale(1) contrast(1.15)']];
function camera() {
  if (pho) { // cadrage du joueur par-dessus celui du plan ; le bord de l'image ne se voit jamais
    const a = Math.abs(pho.r), C = Math.cos(a), N = Math.sin(a), z = pho.z * Math.max((W * C + H * N) / W, (W * N + H * C) / H), mx = (W * z - W * C - H * N) / 2, my = (H * z - W * N - H * C) / 2, q = Math.cos(pho.r), n = Math.sin(pho.r);
    pho.x = Math.max(-mx, Math.min(mx, pho.x)); pho.y = Math.max(-my, Math.min(my, pho.y)); pho.k = z; c.setTransform(D * z * q, D * z * n, -D * z * n, D * z * q, D * W / 2, D * H / 2); c.translate(pho.x / z - W / 2, pho.y / z - H / 2);
    const v = view, hx = W / 2 / v.z, hy = H / 2 / v.z, x = Math.max(hx, Math.min(W - hx, v.x)), y = Math.max(hy, Math.min(H - hy, v.y)); c.translate(W / 2 - x * v.z, H / 2 - y * v.z); c.scale(v.z, v.z); return;
  }
  const z = view.z, hx = W / 2 / z, hy = H / 2 / z, x = Math.max(hx, Math.min(W - hx, view.x)), y = Math.max(hy, Math.min(H - hy, view.y)), q = calm.matches ? 0 : shake;
  c.setTransform(D * z, 0, 0, D * z, D * (W / 2 - x * z + Math.sin(time * 61) * q), D * (H / 2 - y * z + Math.cos(time * 53) * q));
}
const look = (z = 1, x = W / 2, y = H / 2, q = 0) => { view = { z, x, y }; shake = q; camera(); };
function cap(m) { if (hush) return; if ($('cap').textContent !== m) { $('cap').textContent = m; $('cap').className = /^\d$/.test(m) ? 'count' : ''; } }
const add = f => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
function vapour(px, pad, k) { if (calm.matches) return; for (let i = 0; i < 6; i++) { const a = (time * .28 + i / 6) % 1, z = k * (.05 + a * .2); c.globalAlpha = .5 * (1 - a) * Math.min(1, a * 6); c.drawImage(TEX.puffs[i % 4], px - k * .03 - a * k * .26 - z / 2, pad - k * (i % 2 ? .34 : .12) + a * k * .06 - z / 2, z, z); } c.globalAlpha = 1; }
function blast(x, y, e, k) {
  if (e < 0) return; c.globalAlpha = Math.max(0, 1 - e / 3);
  add(() => { glow(x, y, k * (.4 + e * .9), '255,150,70', Math.max(0, 1 - e * .7)); glow(x, y, k * .5, '255,255,230', Math.max(0, 1 - e * 1.4)); });
  for (let i = 0; i < 30; i++) { const a = i * 2.4, d = e * (30 + i % 5 * 24), z = (34 + i % 4 * 22) * (.6 + e * .7); c.drawImage(TEX.puffs[i % 4], x + Math.cos(a) * d - z / 2, y + Math.sin(a) * d + e * e * 8 - z / 2, z, z); }
  for (let i = 0; i < 34; i++) { const a = i * 1.7, d = e * (90 + i % 6 * 34), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d + e * e * 34; c.fillStyle = i % 3 ? '#ffb060' : '#8a9a9d'; c.save(); c.translate(u, v); c.rotate(a + e * 5); c.fillRect(-3, -1.5, 4 + i % 4 * 2, 3); c.restore(); }
  c.globalAlpha = 1; if (e < .22) { c.fillStyle = `rgba(255,246,226,${.85 * (1 - e / .22)})`; c.fillRect(-W, -H, W * 3, H * 3); }
}
const WIDE = { moineau: .04, faucon: .04, lourd: .13, condor: .075, titan: .1, get perso() { return twin('perso') ? .12 : .045; } };
// Ascension vue du sol, appelée par scene()
function fly(f, t, k, px, pad, gy) {
  const o = f.o, w = k * WIDE[f.id], dead = !o.win && t > f.boom, ry = t < 0 ? pad : Math.max(H * .62, pad - t * t * 62);
  if (t < 0) { vapour(px, pad, k); if (t > -1) { smoke(px, pad + 12, k * .5 * (t + 1), 14, 0); flame(px, pad, w, k * .16 * (t + 1)); } return rocket(f.id, 'full', px, pad, k); }
  if (gy < H + 260) { smoke(W * .72 - (W * .72 - px) * .3, pad + 16, k * (.5 + t * .4), 30, t); if (t < 3) add(() => glow(px, pad, k * .8, '255,130,60', .5 - t * .16)); }
  // couches de nuages traversées
  if (t > 1.8 && !calm.matches) for (let i = 0; i < 6; i++) { const y = ((t * (1.1 + i % 3 * .35) + i * .37) % 1.5 - .3) * H; c.globalAlpha = Math.min(.55, (t - 1.8) * .5) * Math.max(0, 1 - Math.max(0, t - 4) / 1.4); c.drawImage(TEX.clouds[i % 3], (i * .43 % 1.2 - .35) * W, y, W * .9, W * .34); } c.globalAlpha = 1;
  if (!dead) for (let i = 1; i < 9; i++) { const z = w * (2 + i * .9); c.globalAlpha = .5 - i * .05; c.drawImage(TEX.puffs[i % 4], px - z / 2 + Math.sin(i * 3 + t * 5) * w * .4, ry + k * .2 + i * w * 1.5, z, z); } c.globalAlpha = 1;
  if (dead) return blast(px, ry - k * .4, t - f.boom, k);
  flame(px, ry, w, k * (.25 + t * .03)); rocket(f.id, 'full', px, ry, k);
}
function space(q = 1) {
  c.fillStyle = lg(0, 0, 0, H, '#02080c', '#061a22', '#0c3643'); c.fillRect(-W, -H, W * 3, H * 3);
  for (const [x, y, r, col] of stars) { c.globalAlpha = q * (.6 + .4 * Math.sin(time * 2 + x * 90)); c.fillStyle = col; c.fillRect(x * W, y * H, r, r); } c.globalAlpha = 1;
}
function globe(kind, Y, R) {
  const col = { earth: '110,214,240', mars: '255,150,100', lune: '200,200,190' }[kind];
  add(() => { const h = c.createRadialGradient(W / 2, Y + R, R * .97, W / 2, Y + R, R * 1.12); h.addColorStop(0, `rgba(${col},${kind === 'lune' ? .1 : .6})`); h.addColorStop(1, `rgba(${col},0)`); c.fillStyle = h; c.fillRect(-W, Y - R * .15, W * 3, H * 2); });
  c.drawImage(TEX.planet(kind), W / 2 - R, Y, R * 2, R * 2 * 330 / 720);
}
const lens = (x, y, a) => add(() => { glow(x, y, W * .55, '255,236,200', .55 * a); glow(x, y, W * .06, '255,255,245', a); [[.35, 16], [.62, 28], [1.2, 40], [1.45, 12]].forEach(([k, r], i) => glow(mid(x, W / 2, k), mid(y, H / 2, k), r, i % 2 ? '120,220,235' : '255,170,120', .28 * a)); c.fillStyle = `rgba(255,236,206,${.22 * a})`; c.fillRect(-W, y - 1, W * 3, 2); });

// --- plans ---
function onboard(f, t, p) { // caméra fixée au premier étage
  look(1.04, W / 2, H / 2, 5 * (1 - p) + 1);
  c.fillStyle = lg(0, 0, 0, H, mix([44, 104, 130], [2, 8, 12], ease(p * 1.3)), mix([214, 138, 112], [10, 44, 56], ease(p))); c.fillRect(-W, -H, W * 3, H * 3);
  if (p > .4) for (const [x, y, r] of stars) { c.globalAlpha = (p - .4) * 1.4; c.fillStyle = '#fff'; c.fillRect(x * W, y * H * .6, r, r); } c.globalAlpha = 1;
  const R = mid(W * 5, Math.max(W * 1.15, H * .7), ease(p)); globe('earth', H * mid(.5, .6, p), R); lens(W * .88, H * .2, .8);
  if (!calm.matches) for (let i = 0; i < 7; i++) { const q = (t * 1.9 + i * .29) % 1; c.globalAlpha = Math.max(0, .75 - p * 1.3) * Math.sin(q * Math.PI); const z = W * (.5 + q * 1.5); c.drawImage(TEX.clouds[i % 3], W * (i * .37 % 1) - z / 3, H * (.1 + q * 1.1), z, z * .34); } c.globalAlpha = 1;
  const k = Math.min(H * 2.3, W * 5), wide = f.id === 'titan' ? .58 : steely(f.id) ? .75 : 1; c.save(); c.translate(W * .2, H * .72); c.rotate(.09); flame(0, 0, k * .045 * wide, H * .42); rocket(f.id, 'boost', 0, 0, k * wide); c.restore();
}
function split(f, t, p) { // séparation des étages
  const a = Math.max(0, t - .7), k = Math.min(H * .52, 460), w = k * .04, y = H * .7; look(mid(1.35, 1, ease(p)), W / 2, H * .5, t < .7 ? 3 : Math.max(0, 6 - a * 9));
  space(); globe('earth', H * .9, Math.max(W * 1.2, H * .8)); lens(W * .1, H * .24, .7); const by = y + a * a * 40 + a * 14, uy = y - a * a * 26, sy = uy - k * (SHAPES[f.id][2] + .5) / 166;
  if (t < .7) flame(W / 2, y, k * WIDE[f.id], k * .3);
  c.save(); c.translate(W / 2 - a * 12, by); c.rotate(-a * .06); rocket(f.id, 'boost', 0, 0, k); c.restore();
  if (a > 0 && a < 1.4) for (let i = 0; i < 10; i++) { const z = k * (.08 + a * .16), d = a * k * .3; c.globalAlpha = Math.max(0, .7 - a * .5); c.drawImage(TEX.puffs[i % 4], W / 2 + Math.cos(i * .63) * d - z / 2, sy + k * .02 + Math.sin(i * .63) * d * .3 - z / 2, z, z); } c.globalAlpha = 1;
  if (a > .5) flame(W / 2, sy, w * 1.2, k * .24); rocket(f.id, 'up', W / 2, uy, k);
}
function barge(f, t, p, d, good) { // retour du premier étage sur la barge
  const hz = H * .6, deck = H * .8, touch = 4, k = Math.min(H * .55, 480), a = Math.max(0, 1 - t / touch), x = W / 2 + a * a * W * .22, y = deck - a * a * H * 1.25, dead = !good && t > touch;
  look(mid(1, 1.22, ease(p)), W / 2, H * .72, t > touch - 1.6 && t < touch + .4 ? 3.5 : dead ? Math.max(0, 12 - (t - touch) * 8) : 0);
  dusk(hz, t);
  c.drawImage(TEX.sea(W, H - hz + 40, D), 0, hz, W, H - hz + 40);
  const bob = calm.matches ? 0 : Math.sin(time * 1.3) * 2, dy = deck + bob;
  c.fillStyle = 'rgba(8,30,38,.5)'; c.beginPath(); c.ellipse(W / 2, dy + 34, W * .44, 12, 0, 0, 7); c.fill();
  c.fillStyle = lg(0, dy + 8, 0, dy + 32, '#53676c', '#16272c'); c.beginPath(); c.moveTo(W * .08, dy + 9); c.lineTo(W * .92, dy + 9); c.lineTo(W * .88, dy + 33); c.lineTo(W * .12, dy + 33); c.fill(); c.fillStyle = '#d5452b'; c.fillRect(W * .085, dy + 12, W * .83, 3);
  c.fillStyle = lg(W * .08, 0, W * .92, 0, '#a7a09a', '#7c8081', '#4c5a5e'); c.beginPath(); c.moveTo(W * .2, dy - 13); c.lineTo(W * .8, dy - 13); c.lineTo(W * .92, dy + 10); c.lineTo(W * .08, dy + 10); c.fill();
  c.strokeStyle = 'rgba(255,240,214,.85)'; c.lineWidth = 2; for (const r of [.2, .11]) { c.beginPath(); c.ellipse(W / 2, dy - 1, W * r, r * 45, 0, 0, 7); c.stroke(); } c.fillStyle = grain; c.fillRect(W * .08, dy - 13, W * .84, 46);
  for (const u of [.13, .87]) { c.fillStyle = '#22363b'; c.fillRect(W * u - 2, dy - 30, 4, 36); add(() => glow(W * u, dy - 32, 16, '255,110,70', .9)); }
  if (!dead) {
    const near = ease((t - touch + 1.6) / 1.4), tilt = good ? a * -.16 : a * -.16 + ease((t - 2.4) / 1.6) * .34, legs = ease((t - touch + 1.5) / .9), on = t < touch;
    if (near > 0) smoke(W / 2, dy + 8, W * .36 * near, 18, t * .8, on ? .9 : Math.max(0, .9 - (t - touch) * .45));
    booster(f.id, x, y + bob, k, tilt, legs, on && t > .8 ? mid(.2, .3, near) : 0);
  } else blast(W / 2, dy - k * .14, t - touch, k);
  cap(t < touch - .4 ? twin(f.id) ? 'Le corps central vise la barge' : 'Retour du premier étage' : good ? 'Étage posé' : t > touch ? 'Étage perdu' : '');
}
// --- retours sur terre ---
function dusk(hz, t) {
  c.fillStyle = lg(0, 0, 0, hz, '#123f52', '#7d6674', '#e88f6c', '#ffd49a'); c.fillRect(-W, -H, W * 3, H * 3); add(() => glow(W * .24, hz - 14, W * .6, '255,170,96', .42)); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(W * .24, hz - 14, W * .055, 0, 7); c.fill();
  [[-.1, .2, 1], [.45, .1, 0], [.5, .36, 2]].forEach(([u, v, i]) => c.drawImage(TEX.clouds[i], W * u + t * 3, H * v, W * .8, W * .27));
}
const shore = (hz, x, dy) => { TEX.site = G.s.site; const l = TEX.lz(W, H - hz, D, x, dy); c.drawImage(l.c, 0, hz - l.T, W, l.H); };
function booster(id, x, y, k, tilt, legs, fl) { // premier étage, pieds dépliables
  c.save(); c.translate(x, y - legs * k * .035); c.rotate(tilt); if (fl) flame(0, 0, k * (steely(id) ? .05 : .026), k * fl);
  if (!steely(id)) { const w = k * SHAPES[id][0] / 166; c.lineCap = 'round'; for (const e of [-1, 1]) { c.strokeStyle = lg(e * w, 0, e * (w + k * .085), 0, '#0f1518', '#4a5458', '#1a2225'); c.lineWidth = k * .01; c.beginPath(); c.moveTo(e * w, -k * .1 * (1 - legs * .5)); c.lineTo(e * (w + legs * k * .085), mid(-k * .02, k * .035, legs)); c.moveTo(e * w, -k * .02); c.lineTo(e * (w + legs * k * .085), mid(-k * .02, k * .035, legs)); c.stroke(); } }
  rocket(id === 'lourd' ? 'faucon' : id === 'perso' ? 'perso1' : id, 'boost', 0, 0, k); c.restore();
}
function landZone(f, t, p, good) { // Faucon : atterrissage sur la terre ferme, à deux pour la Faucon lourd
  const hz = H * .6, deck = H * .8, touch = 4, k = Math.min(H * .5, 440), two = twin(f.id), X = two ? [.35, .67] : [.5];
  look(mid(1, 1.2, ease(p)), W / 2, H * .72, t > touch - 1.6 && t < touch + .4 ? 3.5 : !good && t > touch ? Math.max(0, 12 - (t - touch) * 8) : 0); dusk(hz, t); shore(hz, W * .49, deck - hz - 9);
  c.strokeStyle = 'rgba(255,246,226,.8)'; c.lineWidth = 2; for (const u of X) for (const r of [.1, .055]) { c.beginPath(); c.ellipse(W * u, deck + 4, W * r, W * r * .16, 0, 0, 7); c.stroke(); }
  X.forEach((u, i) => {
    const q = t - i * .35, a = Math.max(0, 1 - q / touch), near = ease((q - touch + 1.6) / 1.4), on = q < touch;
    if (!on && !good) return blast(W * u, deck - k * .14, q - touch, k * .8);
    if (near > 0) smoke(W * u, deck + 10, W * (two ? .24 : .34) * near, 14, t * .8 + i, on ? .85 : Math.max(0, .85 - (q - touch) * .45));
    booster(f.id, W * u + a * a * W * (i ? .2 : -.2) * (two ? 1 : -1), deck - a * a * H * 1.25, k, (i || !two ? -.16 : .16) * a + (good ? 0 : ease((q - 2.4) / 1.6) * .34), ease((q - touch + 1.5) / .9), on && q > .8 ? mid(.2, .3, near) : 0);
  });
  cap(t < touch - .4 ? (two ? 'Retour des deux propulseurs' : 'Retour du premier étage') : good ? (two ? 'Double atterrissage' : 'Étage posé') : t > touch ? 'Étage perdu' : '');
}
const big = () => flight && steely(flight.id) ? flight.id : 'condor';
function ship(x, y, k, rot, fl) { // vaisseau Condor, positionné par son centre
  c.save(); c.translate(x, y); c.rotate(rot); if (fl) flame(0, k * .205, k * .04, k * fl); rocket(big(), 'up', 0, k * .759, k); c.restore();
}
function catcher(x, base, h) { // tour de capture
  const w = Math.max(26, W * .085); pic('tourc', x + w / 2 - h * .165, base - h * 1.08, h * .33, h * 1.1); add(() => glow(x + w / 2, base - h * 1.04, 18, '255,70,40', .9)); return w;
}
function arm(x, y, tip, off, front) { // un bras : poutre treillis entre la tour et le véhicule
  const l = Math.hypot(tip - x - 14, off), q = front ? 34 : 27; c.save(); c.translate(x + 14, y); c.rotate(Math.atan2(off, tip - x - 14)); if (!front) c.globalAlpha = .82; pic('poutre', 0, -q / 2, l, q); c.globalAlpha = 1; if (front) { c.fillStyle = ACCENT(); c.beginPath(); c.roundRect(l - 7, -q * .3, 8, q * .6, 2); c.fill(); } c.restore();
}
function capture(part, t, p, good) { // la tour attrape le booster ou le vaisseau
  const hz = H * .62, deck = H * .82, B = part === 'boost', touch = B ? 4.2 : 5, k = Math.min(H * .62, W * 1.35), x = W * .43, tx = W * .68, ay = deck - k * .56, a = Math.max(0, 1 - t / touch), on = t < touch, dead = !on && !good, shut = good ? ease((t - touch + 1) / 1) : ease((t - touch + 1) / 1) * .5;
  look(mid(1, 1.2, ease(p)), W * .52, H * .58, t > touch - 1.8 && t < touch + .3 ? 3.5 : dead ? Math.max(0, 14 - (t - touch) * 8) : 0); dusk(hz, t); shore(hz, W * .6, deck - hz - 9);
  catcher(tx, deck + 4, k * .86); arm(tx, ay, x - k * .1, -k * .07 * (1 - shut), false);
  const near = ease((t - touch + 1.8) / 1.6); if (near > 0) smoke(x, deck + 12, W * .36 * near, 18, t * .8, on ? .7 : Math.max(0, .7 - (t - touch) * .4));
  if (dead) blast(x, ay + k * .15, t - touch, k * .9);
  else if (B) booster(big(), x - a * a * W * .5, ay + k * 84 / 166 - a * a * H * 1.15, k, -.2 * a * Math.min(1, a * 3) + (good ? 0 : ease((t - 3) / 1.2) * .3), 0, on && t > .7 ? mid(.2, .26, near) : 0);
  else { const flip = ease((t - 1.8) / 1.3), wob = calm.matches ? 0 : Math.sin(t * 5) * .04 * (1 - flip); ship(x - a * a * W * .15, ay + k * .03 - Math.pow(a, 1.4) * H * .48, k, 1.5 * (1 - flip) - Math.sin(Math.PI * ease((t - 2.2) / 2)) * .16 + wob + (good ? 0 : ease((t - 3.8) / 1.2) * .4), on && t > 1.9 ? mid(.14, .24, flip) : 0); }
  if (!dead) arm(tx, ay + 6, x - k * .1, k * .08 * (1 - shut), true); else arm(tx, ay + 6, x + k * .12, k * .06, true);
  if (good && !on && t - touch < .5) add(() => { for (const e of [-1, 1]) glow(x + e * k * .08, ay + 4, k * .09, '255,214,150', 1 - (t - touch) * 2); });
  cap(B ? (t < touch - .5 ? 'Retour du booster' : good ? 'Booster attrapé' : t > touch ? 'Booster perdu' : '') : t < 1.8 ? 'Le vaisseau tombe à plat' : t < 3.4 ? 'Retournement' : good && !on ? 'Vaisseau attrapé' : dead ? 'Vaisseau perdu' : '');
}
function reentry(t, p) { // le bouclier chauffe
  look(mid(1.25, 1, ease(p)), W / 2, H * .5, 2 + 4 * p); const heat = Math.sin(Math.PI * Math.min(1, p * 1.05)), x = W / 2, y = H * .46, k = Math.min(H * .8, W * 1.7);
  space(1 - p * .7); globe('earth', H * mid(.8, .66, p), Math.max(W * 1.7, H)); lens(W * .1, H * .2, .6);
  add(() => { glow(x, y + k * .08, k * .5, '255,96,60', .75 * heat); glow(x + k * .04, y + k * .12, k * .3, '255,190,120', .8 * heat);
    for (let i = 0; i < 34; i++) { const u = (TEX.hash(i, 61) - .5) * k * .44, q = (t * (1.4 + TEX.hash(i, 62)) + TEX.hash(i, 63)) % 1, l = k * (.12 + TEX.hash(i, 64) * .25), v = y + k * .1 - l - q * k * .75; c.fillStyle = lg(0, v, 0, v + l, 'rgba(255,90,120,0)', `rgba(255,${150 + i % 4 * 25},90,${.5 * heat * (1 - q)})`); c.fillRect(x + u, v, 2 + i % 3, l); } });
  ship(x, y, k, 1.32 + (calm.matches ? 0 : Math.sin(t * 4) * .02), 0);
  add(() => { c.save(); c.translate(x, y); c.rotate(-.25 + .02); for (const [r, w, col] of [[1, 9, '255,120,90'], [.96, 4, '255,220,170']]) { c.strokeStyle = `rgba(${col},${.75 * heat})`; c.lineWidth = w; c.beginPath(); c.ellipse(0, -k * .03, k * .27 * r, k * .145 * r, 0, .25, Math.PI - .25); c.stroke(); } c.restore(); });
}
function fairing(f, t, p) { // ouverture de la coiffe
  const k = Math.min(H * 1.25, W * 2.6), [w, h, B] = SHAPES[f.id], S = img[f.id + 'up'], iw = (S && S.naturalWidth || 300) / 2, x = W / 2, y = H * .8 + k * B / 166 * .78, open = ease((t - 1) / 2.6), u = k / 498, fy = (170 - h + 36 - 6) * 3, top = y - k * 164 / 166;
  look(mid(1.25, 1, ease(p)), W / 2, H * .45, t > 1 && t < 1.35 ? 4 : 0); space(); globe('earth', H * .82, Math.max(W * 1.3, H * .85)); lens(W * .9, H * .18, .8);
  const ship = f.o.list[0][0], z = k * 2 * (w + 3) / 166 * 1.25; if (!S || !S.complete) return;
  c.drawImage(S, 0, fy * 2, iw * 2, 996 - fy * 2, x - iw * u / 2, top + fy * u, iw * u, (498 - fy) * u);
  if (open > .02) pic(ship, x - z / 2, top + fy * u - z * .92, z, z);
  for (const e of [-1, 1]) { c.save(); c.translate(x + e * open * W * .42, top + fy * u - open * k * .03 + open * open * k * .1); c.rotate(e * open * .85); const sx = e < 0 ? 0 : iw / 2; c.drawImage(S, sx * 2, 0, iw, fy * 2, e < 0 ? -iw * u / 2 : 0, -fy * u, iw * u / 2, fy * u); c.restore(); }
  add(() => glow(x, top + fy * u, k * .12, '255,214,150', t > 1 ? Math.max(0, .9 - (t - 1) * 1.4) : 0));
}
function deploy(f, t, p) { // satellites au-dessus de la planète
  const o = f.o, kind = o.orb === 'lune' || o.orb === 'mars' ? o.orb : 'earth', q = ease(t / 2), far = { leo: .7, meo: .78, geo: .86 }[o.orb] || .7;
  look(mid(1.12, 1, ease(p)), W / 2, H * .5); space(); lens(W * mid(.02, .2, p), H * .2, .8); globe(kind, H * (1 - (1 - far) * q), Math.max(W * .95, H * .62) * (o.orb === 'geo' ? .7 : 1));
  const L = o.list.flatMap(([f, n]) => Array(n).fill(f)).slice(0, 10), cols = Math.min(4, L.length), z = Math.min(150, W * .85 / cols);
  L.forEach((s, i) => { const x = W / 2 + (i % cols - (cols - 1) / 2) * z * ease((t - i * .12) / 2), y = H * .42 + Math.floor(i / 4) * z * .9 + (1 - q) * H * .3; c.save(); c.translate(x, y); c.rotate(Math.sin(t * .5 + i) * .12 + (1 - q) * .8); const r = z * .9 * mid(.35, 1, q); pic(s, -r / 2, -r / 2, r, r); c.restore(); const g = (t * .5 + i * .3) % 1; if (g < .12) add(() => glow(x - r * .3, y - r * .05, 26, '255,255,255', .9)); });
}
function soil(kind, t) { // ciel et sol de la Lune ou de Mars
  const gy = H * .76;
  if (kind === 'mars') { c.fillStyle = lg(0, 0, 0, gy, '#3b2430', '#a65b44', '#efb084'); c.fillRect(-W, -H, W * 3, H * 3); add(() => { glow(W * .24, gy - H * .16, W * .5, '150,200,230', .5); glow(W * .24, gy - H * .16, W * .07, '255,255,250', 1); }); for (let i = 0; i < 3; i++) { c.globalAlpha = .35; c.drawImage(TEX.clouds[i], W * (i * .35 - .2) + t * 5, H * (.18 + i * .1), W * .8, W * .2); } c.globalAlpha = 1; }
  else if (kind === 'aster') { space(); lens(W * .22, H * .24, .7); for (let i = 0; i < 9; i++) { const z = W * (.02 + TEX.hash(i, 81) * .09), u = (TEX.hash(i, 82) * W + t * (3 + i % 3 * 3)) % (W * 1.2) - W * .1, v = H * (.14 + TEX.hash(i, 83) * .42); c.fillStyle = lg(u - z, v - z, u + z, v + z, '#cbb39a', '#6b584b', '#14100f'); c.beginPath(); for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283 + t * .05 * (i % 2 ? 1 : -1), q = z * (.65 + TEX.hash(i * 9 + j, 84) * .45); c[j ? 'lineTo' : 'moveTo'](u + Math.cos(a) * q, v + Math.sin(a) * q * .8); } c.fill(); } }
  else { c.fillStyle = '#020507'; c.fillRect(-W, -H, W * 3, H * 3); for (const [u, v, r, col] of stars) { c.fillStyle = col; c.fillRect(u * W, v * gy, r, r); } const R = W * .17; add(() => glow(W * .25, gy - H * .085, R * 1.7, '110,200,230', .35)); c.drawImage(TEX.planet('earth'), W * .25 - R, gy - H * .085 - R * .917, R * 2, R * 2 * 330 / 720); }
  c.drawImage(TEX.surface(kind, W, H, D), 0, gy - H * .16, W, H * .5);
}
function ground(kind, t, p, what = kind) { // arrivée sur la Lune ou sur Mars
  const mars = kind === 'mars', rock = kind === 'aster', own = rock ? 'mineur' : what === 'cite' ? 'cite' : kind, gy = H * .76, touch = 3.8, a = Math.max(0, 1 - t / touch), z = Math.min(H * .24, W * .5), x = W * .52 + a * a * W * .2, y = gy - a * a * H * .85;
  look(mid(1, 1.25, ease(p)), W * .5, H * .66, t > 2 && t < touch ? 2.5 : 0);
  soil(kind, t);
  const old = Math.min(5, G.s.st.sat[own] || 0); for (let i = 0; i < old; i++) { const q = z * (.36 + i % 2 * .1), u = [.84, .14, .3, .7, .95][i] * W, v = gy - H * .015 + i % 2 * H * .012; if (mars) add(() => glow(u, v - q * .3, q * .8, '255,190,110', .5)); pic(own, u - q / 2, v - q, q, q); }
  c.fillStyle = 'rgba(14,8,8,.42)'; c.beginPath(); c.ellipse(W * .52 + z * .12, gy + 2, z * .5 * (1.1 - a * .8), z * .06, 0, 0, 7); c.fill();
  const near = ease((t - 2) / 1.6), on = t < touch; if (on) flame(x, y - z * .06, z * .07, z * mid(.35, .5, near));
  pic(what, x - z / 2, y - z * (what === 'mars' ? .97 : .95), z, z);
  if (near) { smoke(W * .52, gy + 8, W * .42 * near, 20, t * .7, on ? .75 : Math.max(0, .75 - (t - touch) * .4)); if (mars) { c.globalAlpha = .2 * near; c.fillStyle = '#d9784f'; c.fillRect(-W, gy - H * .05, W * 3, H * .3); c.globalAlpha = 1; } }
  if (!on && mars) { const b = ease((t - touch) / 1.2); add(() => glow(x, y - z * .35, z * .8, '255,196,110', .6 * b)); }
  if (!on && rock) add(() => { for (let i = 0; i < 14; i++) { const q = (t * 1.6 + i * .37) % 1, a = -Math.PI * (.15 + TEX.hash(i, 85) * .7); c.fillStyle = `rgba(255,${190 + i % 3 * 20},110,${1 - q})`; c.fillRect(x + Math.cos(a) * q * z * .7, gy + Math.sin(a) * q * z * .4, 2.5, 2.5); } glow(x, gy, z * .25, '255,190,110', .6); });
  cap(rock ? (t < touch ? 'Descente vers l’astéroïde' : old ? `Foreuse n° ${G.s.st.sat.mineur + 1} en marche` : 'Premier forage') : t < touch ? (mars ? 'Descente vers Mars' : 'Descente vers la Lune') : what === 'colon' ? 'Six nouveaux habitants' : what === 'cite' ? (old ? `Base lunaire n° ${old + 1}` : 'Première base habitée sur la Lune') : what === 'atterr' ? 'L’équipage est sur la Lune' : mars ? (old ? `Habitat n° ${G.s.st.sat.mars + 1} sur Mars` : 'Premier habitat sur Mars') : old ? `Module n° ${G.s.st.sat.lune + 1} sur la Lune` : 'Contact avec la Lune');
}
// --- équipage, station, colonie ---
const ACCENT = () => ACCS[G.s.brand.acc][1];
function astro(x, y, k, ph = null, arm = 0) { // astronaute vu de trois quarts, pieds en (x, y), hauteur k ; ph = phase de marche
  const i = ph === null ? (arm ? 9 : 8) : ((Math.round(ph / Math.PI * 4) % 8) + 8) % 8, h = k * 1.1, b = ph === null ? 0 : Math.abs(Math.cos(ph)) * k * .02; pic('pas' + i, x - h * .385, y - h * .94 - b, h * .77, h);
}
function boarding(f, t, p) { // passerelle d'accès
  const n = f.o.team.length, y = H * .66, k = Math.min(H * .17, W * .34), rx = W * .86, R = Math.min(H * 2.4, W * 4.6); look(mid(1.18, 1, ease(p)), W * .55, H * .55); dusk(H * .9, t); shore(H * .9, W * .3, H * .06);
  rocket(f.id, 'full', rx, y + R * .72, R);
  c.fillStyle = lg(0, y, 0, y + 12, '#a8b6b8', '#3a4f55'); c.fillRect(-W, y, W * 1.72, 9); c.fillStyle = lg(0, y + 30, 0, y + 40, '#5b7076', '#1b2e34'); c.fillRect(-W, y + 32, W * 1.72, 7); c.strokeStyle = '#40565c'; c.lineWidth = 3; c.beginPath(); for (let x = -20; x < W * .72; x += 26) { c.moveTo(x, y + 9); c.lineTo(x + 13, y + 33); c.lineTo(x + 26, y + 9); } c.stroke();
  for (let i = n - 1; i >= 0; i--) { const x = mid(-W * .1, W * .74, ease(p * 1.05)) - i * k * .72; astro(Math.min(x, W * .72), y, k, x < W * .7 ? t * 6.5 + i : null, i === 0 && t > 2.6 ? 1 : 0); }
  c.strokeStyle = '#d8dedb'; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, y - k * .42); c.lineTo(W * .7, y - k * .42); for (let x = 0; x < W * .72; x += 44) { c.moveTo(x, y); c.lineTo(x, y - k * .42); } c.stroke();
  add(() => { for (let i = 0; i < 4; i++) glow(W * (.08 + i * .2), y - k * .44, 20, '255,214,150', .8); glow(W * .74, y - k * .5, k, '255,236,200', .5); });
}
// vue de trois quarts : chaque case de la grille est projetée comme les modules (28° de côté, 20° de plongée)
const cell = i => { const u = i % SW - 2, v = Math.floor(i / SW) - 1; return [u * .795, v * .846 - u * .145]; };
const module = (n, x, y, k, s = 1.17) => pic(n, x - k * s / 2, y - k * s / 2, k * s, k * s);
function drawStation(x, y, k, m, a = 0) { // k = largeur d'un module ; chaque module est à la place choisie par le joueur
  const g = G.grid(), L = Object.keys(g).map(Number).sort((a, b) => (b % SW - a % SW) * .44 + (Math.floor(b / SW) - Math.floor(a / SW)) * .34); c.save(); c.translate(x, y); c.rotate(a);
  for (const i of L) if (g[i] === 'solaire') { const [u, v] = cell(i); module('solaire_ar', u * k, v * k, k, 2.34); }
  for (const i of L) { const [u, v] = cell(i); if (i % SW < SW - 1 && g[i + 1]) { const [p, q] = cell(i + 1); module('tubeh', (u + p) / 2 * k, (v + q) / 2 * k, k); } if (g[i + SW]) { const [p, q] = cell(i + SW); module('tubev', (u + p) / 2 * k, (v + q) / 2 * k, k); } }
  for (const i of L) { const [u, v] = cell(i); module(g[i] === 'solaire' ? 'solaire_av' : g[i], u * k, v * k, k); } c.restore();
}
function orbitBg(p) { look(mid(1.15, 1, ease(p)), W / 2, H * .5); space(); globe('earth', H * mid(.76, .7, p), Math.max(W * 1.15, H * .75)); lens(W * mid(.06, .18, p), H * .18, .8); }
function tanks(x, y, k, a, on, fill, t) { // vaisseau-citerne arrimé au vaisseau : a = écart, on = transfert en cours
  const id = G.has(ROCKETS.titan) ? 'titan' : 'condor', gx = x + a * W * .5, gy = y + k * .27 + a * H * .14, m = k * .5; c.save(); c.translate(x, y - k * .13); c.rotate(Math.PI / 2 - .06); rocket(id, 'up', 0, k * .67, k * .92); c.restore();
  c.save(); c.translate(gx, gy); c.rotate(.05 + a * .5); pic('plein', -m / 2, -m / 2, m, m); c.restore(); if (a > .02 && !calm.matches) add(() => glow(gx + m * .4, gy, m * .3, '200,230,255', .5 * Math.abs(Math.sin(t * 9))));
  if (a < .02) { for (const u of [-.07, .07]) { c.lineCap = 'round'; c.strokeStyle = '#2a3a42'; c.lineWidth = Math.max(3, k * .018); c.beginPath(); c.moveTo(x + u * k, y - k * .04); c.lineTo(x + u * k, y + k * .1); c.stroke(); } if (on) add(() => { for (const u of [-.07, .07]) for (let i = 0; i < 4; i++) glow(x + u * k, mid(y + k * .1, y - k * .05, (t * 1.1 + i / 4) % 1), k * .035, '130,225,255', .95); }); }
  if (on || fill >= 1) { const w = k * .5, h = Math.max(4, k * .022), v = y - k * .3; c.fillStyle = 'rgba(4,20,28,.75)'; c.beginPath(); c.roundRect(x - w / 2 - 3, v - 3, w + 6, h + 6, h); c.fill(); c.fillStyle = '#7fe0ee'; c.beginPath(); c.roundRect(x - w / 2, v, Math.max(h, w * fill), h, h / 2); c.fill(); }
}
function refuel(t, p, own) { const a = Math.pow(Math.max(0, 1 - t / 2.8), 2), q = Math.max(0, Math.min(1, (t - 3.2) / 2.6)); orbitBg(p); tanks(W / 2, H * .44, Math.min(W * .78, H * .6), a, t > 3.2 && q < 1, q, t); if (t > 2.8 && t < 3.3) add(() => glow(W / 2, H * .5, W * .3, '255,224,170', 1 - (t - 2.8) * 2)); cap(t < 2.8 ? (own ? 'Le vaisseau-citerne approche' : 'Rendez-vous avec le dépôt') : q < 1 ? 'Transfert du carburant' : own ? 'Dépôt rempli' : 'Plein fait, cap sur la destination'); }
function frame(more = []) { // cadre la station : échelle et décalage pour la montrer entière et aussi grande que possible
  const L = Object.entries(G.grid()).map(([i, f]) => [...cell(+i), f === 'solaire' ? .98 : .5]).concat(more.map(q => [...q, .5])), x0 = Math.min(...L.map(q => q[0])) - .5, x1 = Math.max(...L.map(q => q[0])) + .5, y0 = Math.min(...L.map(q => q[1] - q[2])), y1 = Math.max(...L.map(q => q[1] + q[2])), k = Math.min(W * .9 / (x1 - x0), H * .46 / (y1 - y0), W * .36, H * .2);
  return [k, W / 2 - (x0 + x1) / 2 * k, H * .42 - (y0 + y1) / 2 * k];
}
function dock(f, t, p) { // amarrage
  const what = f.o.list[0][0], m = null, a = Math.pow(Math.max(0, 1 - t / 3.4), 2), core = what === 'coeur', low = Object.keys(G.grid()).map(i => cell(+i)).sort((a, b) => b[1] - a[1])[0] || [0, 0], to = core ? [0, 0] : ['cargo', 'capsule'].includes(what) ? [low[0], low[1] + .74] : cell(Math.max(0, G.slot(what))), [k, x, y] = core ? [Math.min(W * .36, H * .2), W / 2, H * .42] : frame([to]); orbitBg(p);
  if (!core) drawStation(x, y, k, m, 0); const [tx, ty] = to; c.save(); c.translate(x + tx * k + a * W * .5, y + ty * k + a * H * .2); c.rotate(a * .7); module(what, 0, 0, k, what === 'solaire' ? 1.98 : 1.17); c.restore();
  if (a > .02 && !calm.matches) add(() => { const g = (t * 3) % 1; glow(x + tx * k + a * W * .5 + k * .5, y + ty * k + a * H * .2, k * .25, '200,230,255', .5 * (1 - g)); });
  if (t > 3.4 && t < 4) add(() => glow(x + tx * k, y + ty * k, k * .7, '255,224,170', 1 - (t - 3.4) / .6)); cap(t < 3.4 ? (core ? 'Mise en place du module central' : 'Approche de la station') : core ? 'Votre station est née' : 'Amarrage réussi');
}
function stationView(t, p) { orbitBg(p); const [k, x, y] = frame(), z = mid(.9, 1, ease(p)); drawStation(W / 2 + (x - W / 2) * z, H * .42 + (y - H * .42) * z, k * z, G.s.sta.m, calm.matches ? 0 : Math.sin(t * .4) * .05); for (let i = 0; i < Math.min(2, G.aboard().length); i++) { c.save(); c.translate(W * (.24 + i * .5), H * .6 + Math.sin(t + i) * 8); c.rotate((i ? .4 : -.5) + Math.sin(t * .5) * .15); astro(0, 30, H * .075, null, 1); c.restore(); } cap(G.on() ? `${G.aboard().length} astronaute${G.aboard().length > 1 ? 's' : ''} à bord` : 'Station en sommeil'); }
function chute(t, p) { // retour sous parachutes
  const hz = H * .72, touch = 4.2, a = Math.max(0, 1 - t / touch), x = W * .5 + a * W * .08, y = H * .82 - a * H * .5, k = Math.min(W * .26, H * .15), sw = calm.matches ? 0 : Math.sin(t * 1.6) * .07 * a; look(mid(1, 1.12, ease(p)), W / 2, H * .6); dusk(hz, t); c.drawImage(TEX.sea(W, H - hz + 40, D), 0, hz, W, H - hz + 40);
  c.save(); c.translate(x, y); c.rotate(sw); const open = a > 0 ? 1 : Math.max(0, 1 - (t - touch) / 1.4);
  for (const e of [-1, 0, 1]) { const u = e * k * 1.05 * (2 - open), v = -k * (e ? 2.2 : 2.5) * open, r = k * .72; c.strokeStyle = 'rgba(40,50,54,.6)'; c.lineWidth = 1; c.beginPath(); for (const q of [-1, -.3, .3, 1]) { c.moveTo(0, -k * .4); c.lineTo(u + q * r, v); } c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff4e4' : ACCENT(); const g = q => u - r + q * r / 3; c.beginPath(); c.moveTo(g(i), v); c.quadraticCurveTo(u + (g(i) - u) * .8, v - r * .9 * open, u, v - r * .95 * open); c.quadraticCurveTo(u + (g(i + 1) - u) * .8, v - r * .9 * open, g(i + 1), v); c.fill(); } c.fillStyle = lg(u - r, 0, u + r, 0, 'rgba(255,255,255,.28)', 'rgba(20,12,24,.3)'); c.beginPath(); c.ellipse(u, v, r, r * .95 * open, 0, Math.PI, 0); c.fill(); }
  c.restore(); c.save(); c.translate(x, y); c.rotate(sw); pic('capsule', -k / 2, -k * .8, k, k); c.restore();
  if (!a) { const e = t - touch; for (let i = 0; i < 26; i++) { const q = TEX.hash(i, 71) * 3.14 + 3.14, v = k * (1 + TEX.hash(i, 72) * 1.6); c.fillStyle = `rgba(255,246,232,${Math.max(0, .9 - e)})`; c.fillRect(x + Math.cos(q) * v * e * 1.2, y + Math.sin(q) * v * e * 1.6 + e * e * k * 2.4, 3, 4); } c.strokeStyle = `rgba(255,240,220,${Math.max(0, .7 - e * .4)})`; c.lineWidth = 2; for (const r of [.5, .9]) { c.beginPath(); c.ellipse(x, y + 4, k * (r + e * .7), k * (r + e * .7) * .16, 0, 0, 7); c.stroke(); } }
  cap(a ? 'La tour de secours a fonctionné' : 'Équipage sain et sauf');
}
function moonwalk(f, t, p) {
  const gy = H * .76, k = Math.min(H * .2, W * .4); look(mid(1.03, 1.12, ease(p)), W * .5, H * .64); soil('lune', t); const z = Math.min(H * .24, W * .5); c.fillStyle = 'rgba(8,8,10,.5)'; c.beginPath(); c.ellipse(W * .2, gy, z * .5, z * .06, 0, 0, 7); c.fill(); pic('atterr', W * .2 - z / 2, gy - z * .94, z, z);
  const fx = W * .62, up = ease((t - 2.6) / 1), y = gy + H * .045; [[0, .5], [1, .82]].forEach(([i, u]) => { const x = mid(W * (.24 + i * .18), W * u, ease(t / (2.4 + i * .5))), go = t < 2.4 + i * .5, hop = go && !calm.matches ? Math.abs(Math.sin(t * 3 + i)) * k * .1 : 0; c.fillStyle = 'rgba(6,6,8,.55)'; c.beginPath(); c.ellipse(x + k * .1, y + 2, k * .26, k * .035, 0, 0, 7); c.fill(); for (let q = 0; q < 9; q++) { const v = W * .3 + q * W * .055; if (v < x - 6) { c.fillStyle = 'rgba(10,10,12,.5)'; c.beginPath(); c.ellipse(v, y + 6 + q % 2 * 5, 5, 1.8, 0, 0, 7); c.fill(); } } astro(x, y - hop, k, go ? t * 4 + i : null, !go ? 1 : 0); });
  if (up) { c.fillStyle = '#d8dedb'; c.fillRect(fx, y - k * 1.9 * up, 3, k * 1.9 * up); c.fillStyle = lg(fx, 0, fx + k * .8, 0, ACCENT(), '#fff3e2', ACCENT()); c.beginPath(); const v = y - k * 1.87 * up; c.moveTo(fx + 3, v); for (let q = 0; q <= 10; q++) c.lineTo(fx + 3 + q * k * .075 * up, v + Math.sin(q * .9) * 2.5); for (let q = 10; q >= 0; q--) c.lineTo(fx + 3 + q * k * .075 * up, v + k * .45 + Math.sin(q * .9) * 2.5); c.fill(); c.fillStyle = '#0c2a31'; c.font = `700 ${Math.round(k * .13)}px "Barlow Condensed","Roboto Condensed",sans-serif`; c.textAlign = 'center'; c.fillText(G.s.brand.n, fx + 3 + k * .375, v + k * .28, k * .66); }
  cap(t < 2.6 ? 'Premiers pas' : f.o.team.map(a => a.n.split(' ')[0]).join(' et '));
}
function colony(t, p) { // la ville martienne grandit avec ses bâtiments
  const gy = H * .76, s = G.s, C = s.col, u = Math.min(W / 400, 1.6); look(mid(1.35, 1, ease(p)), mid(W * .3, W * .5, ease(p)), H * .66); soil('mars', t);
  const dome = (x, y, r, col, plants) => { c.fillStyle = 'rgba(20,8,8,.4)'; c.beginPath(); c.ellipse(x + r * .2, y + 2, r * 1.2, r * .16, 0, 0, 7); c.fill(); add(() => glow(x, y - r * .3, r * 1.7, col, .4)); const z = r * 2.6; if (plants) pic('serre', x - z / 2, y - z * .92, z, z); else pic('dome', x - z / 2, y - z * .95, z, z); };
  for (let i = 0; i < C.energie * 4; i++) { const x = W * (.05 + i * .078), y = gy - H * .03 + (i % 2) * 5, z = 32 * u; pic('champ', x + 10 * u - z / 2, y - z * .86, z, z); }
  for (let i = 0; i < C.usinem; i++) { const x = W * .8 + i * 30 * u, y = gy + 4, z = 82 * u; pic('reacteur', x + 10 * u - z / 2, y - z * .92, z, z); smoke(x + 12 * u, y - z * .8, 14 * u, 4, t + i, .4); }
  for (let i = 0; i < Math.min(4, s.st.sat.mars || 0); i++) { const q = 62 * u; pic('mars', W * (.06 + i * .2), gy + H * .012 - q * .97 + i % 2 * 8, q, q); }
  for (let i = 0; i < C.serre; i++) dome(W * (.2 + i * .27), gy + H * .06, 34 * u, '150,230,150', true); for (let i = 0; i < C.dome; i++) dome(W * (.36 + i * .25), gy + H * .13, (40 + i * 6) * u, '255,200,130', false);
  for (let i = 0; i < Math.min(9, Math.ceil(C.pop / 5)); i++) { const v = 8 * (i % 2 ? 1 : -1), x = ((W * (i * .137 + .1) + t * v) % (W * 1.1) + W * 1.1) % (W * 1.1), y = gy + H * (.075 + (i % 4) * .035); c.save(); if (v < 0) { c.translate(x, 0); c.scale(-1, 1); astro(0, y, 30 * u, t * 5 + i); } else astro(x, y, 30 * u, t * 5 + i); c.restore(); }
  cap(`${C.pop} habitant${C.pop > 1 ? 's' : ''} sur Mars`);
}
// --- atterrissage au doigt : maintenir pour freiner ---
function handShot(id, end) {
  const M = { h: 1, v: -.14, fuel: 1, on: 0, t: 0, over: 0 }, shot = { d: Infinity, play: 1, fade: 1, snd: () => !M.over && M.on > .1 ? .5 * M.on : 0 };
  shot.f = t => {
    const dt = Math.min(.05, t - M.t); M.t = t; const cond = steely(id), two = twin(id), deck = H * .82, k = Math.min(H * (cond ? .56 : .46), W * 1.2), hz = H * .62;
    if (!M.over && t > .7) {
      const want = down && M.fuel > 0 ? 1 : 0; M.on += (want - M.on) * Math.min(1, dt * 9); if (want) M.fuel = Math.max(0, M.fuel - dt / 4.2); M.v += (M.on * .38 - .16) * dt; M.h = Math.min(1.05, M.h + M.v * dt); if (M.h >= 1.05 && M.v > 0) M.v = 0;
      if (M.h <= 0) { M.h = 0; const q = -M.v; M.over = q < .075 ? 3 : q < .17 ? 2 : 1; M.kmh = Math.round(q * 260); M.end = t; bang(M.over > 1 ? .3 : 1); shot.d = t + 2.6; end(M.over > 1, M.over === 3, M.kmh); }
    }
    look(1, W / 2, H / 2, M.over === 1 ? Math.max(0, 12 - (t - M.end) * 8) : M.on * 2); dusk(hz, t); shore(hz, W * (cond ? .6 : .49), deck - hz - 9); const e = M.over ? t - M.end : 0, X = two ? [.32, .62] : [cond ? .43 : .47], dead = M.over === 1, near = Math.max(0, 1 - M.h * 2.6) * M.on, ay = deck - k * .56;
    if (cond) { catcher(W * .68, deck + 4, k * .9); arm(W * .68, ay, W * .43 - k * .1, -k * .07 * (M.over > 1 ? 0 : 1), false); }
    else { c.strokeStyle = 'rgba(255,246,226,.85)'; c.lineWidth = 2; for (const u of X) for (const r of [.1, .055]) { c.beginPath(); c.ellipse(W * u, deck + 4, W * r, W * r * .16, 0, 0, 7); c.stroke(); } }
    for (const u of X) { const x = W * u, y = (cond ? ay + k * 84 / 166 : deck) - M.h * H * .66; if (near > 0) smoke(x, deck + 10, W * .3 * near, 12, t * .8, .8); if (dead) blast(x, y - k * .14, e, k * .7); else booster(id, x, y, k, 0, ease((.45 - M.h) * 4), !M.over && M.on > .05 ? .28 * M.on : 0); }
    if (cond) arm(W * .68, ay + 6, W * .43 - k * .1, k * .08 * (M.over > 1 ? 0 : 1), true);
    // instruments : vitesse (zone verte = bon contact) et carburant
    const gx = W - 34, g0 = H * .24, gh = H * .36, q = Math.min(1, Math.max(0, -M.v) / .6); c.fillStyle = 'rgba(2,8,11,.6)'; c.beginPath(); c.roundRect(gx - 12, g0 - 26, 36, gh + 60, 10); c.fill(); c.fillStyle = lg(0, g0, 0, g0 + gh, '#d5452b', '#e89a3c'); c.fillRect(gx, g0, 12, gh); c.fillStyle = '#37c08a'; c.fillRect(gx, g0 + gh * (1 - .17 / .6), 12, gh * .17 / .6); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(gx - 9, g0 + gh * (1 - q) - 6); c.lineTo(gx + 1, g0 + gh * (1 - q)); c.lineTo(gx - 9, g0 + gh * (1 - q) + 6); c.fill(); c.font = '600 12px "Barlow Condensed","Roboto Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('km/h', gx + 6, g0 - 9); c.fillText(String(Math.round(Math.max(0, -M.v) * 260)), gx + 6, g0 + gh + 22);
    c.fillStyle = 'rgba(2,8,11,.6)'; c.beginPath(); c.roundRect(16, H * .24 - 26, 116, 44, 10); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText('Carburant', 26, H * .24 - 9); c.fillStyle = '#4c6066'; c.fillRect(26, H * .24, 96, 8); c.fillStyle = M.fuel > .3 ? '#37c08a' : '#ff6a4d'; c.fillRect(26, H * .24, 96 * M.fuel, 8);
    cap(M.over === 3 ? 'Atterrissage parfait' : M.over === 2 ? (cond ? 'Booster attrapé' : 'Étage posé') : M.over ? 'Trop vite' : t < .7 ? 'À vous de jouer' : M.fuel <= 0 ? 'Plus de carburant' : 'Maintenez le doigt pour freiner'); $('tele').textContent = M.over ? `Contact à ${M.kmh} km/h` : `Altitude ${t0(M.h * 1500)} m`;
  };
  return shot;
}
// --- mondes lointains ---
function disc(kind, x, y, R) { // planète entière : la calotte et son reflet
  const i = TEX.planet(kind), col = kind === 'sat' ? '255,226,170' : '255,190,140'; add(() => glow(x, y, R * 1.5, col, .3)); c.drawImage(i, x - R, y - R, R * 2, R + .5); c.save(); c.translate(x, y); c.scale(1, -1); c.drawImage(i, -R, -R, R * 2, R + .5); c.restore();
  if (kind === 'jup') for (const [k, col] of [[1, 'rgba(250,226,196,.7)'], [.82, 'rgba(176,64,40,.85)'], [.45, 'rgba(214,106,70,.8)']]) { c.fillStyle = col; c.beginPath(); c.ellipse(x - R * .22, y + R * .36, R * .2 * k, R * .105 * k, .05, 0, 7); c.fill(); }
  c.save(); c.beginPath(); c.arc(x, y, R, 0, 7); c.clip(); c.fillStyle = lg(x - R, y - R * .5, x + R, y + R * .7, 'rgba(2,8,12,0)', 'rgba(2,8,12,.15)', 'rgba(2,8,12,.88)'); c.fillRect(x - R, y - R, R * 2, R * 2); c.restore();
}
function rings(x, y, R, front) { c.save(); c.translate(x, y); c.rotate(-.24); for (let i = 0; i < 26; i++) { const k = 1.28 + i * .042; if (i === 15 || i === 16) continue; c.strokeStyle = `rgba(${225 - i * 2},${200 - i * 2},${160 - i},${.3 + TEX.hash(i, 91) * .55})`; c.lineWidth = R * .037; c.beginPath(); c.ellipse(0, 0, R * k, R * k * .27, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); c.stroke(); } c.restore(); }
function flyby(kind, what, t, p) { // survol de Jupiter ou de Saturne
  look(mid(1.2, 1, ease(p)), W * .5, H * .46); space(); const R = Math.min(W * .34, H * .24) * mid(.7, 1.08, ease(p)), x = W * mid(.68, .6, p), y = H * .38; lens(W * .06, H * .2, .7);
  if (kind === 'titane') { const q = R * .52, u = x - R * 1.25, v = y - R * .55; rings(u, v, q, false); disc('sat', u, v, q); rings(u, v, q, true); } if (kind === 'sat') rings(x, y, R, false); disc(kind, x, y, R); if (kind === 'sat') rings(x, y, R, true);
  for (const [a, d, r, col] of kind === 'venus' || kind === 'titane' ? [] : kind === 'jup' ? [[.4, 1.7, .05, '#e8c95a'], [2.4, 2.1, .042, '#dfe9ee'], [3.5, 1.5, .06, '#a08a78']] : [[.9, 2.5, .05, '#d9a04e'], [3.6, 2.1, .034, '#e9f1f4']]) { const u = x + Math.cos(a + t * .05) * R * d, v = y + Math.sin(a + t * .05) * R * d * .5; c.fillStyle = lg(u - R * r, 0, u + R * r, 0, '#fff', col, '#14181a'); c.beginPath(); c.arc(u, v, R * r, 0, 7); c.fill(); }
  const z = Math.min(W * .44, H * .26) * mid(1.25, .85, ease(p)); c.save(); c.translate(W * mid(-.1, .36, ease(t / 4)), H * mid(.78, .66, ease(t / 4))); c.rotate(-.25 + Math.sin(t * .5) * .05); pic(what, -z / 2, -z / 2, z, z); c.restore(); if (t > 4.4 && t < 4.7) add(() => glow(W * .36, H * .62, z * .5, '255,255,255', .8));
  cap(kind === 'venus' ? 'En approche de Vénus' : kind === 'titane' ? 'En approche de Titan' : t < 2.6 ? (kind === 'jup' ? 'En approche de Jupiter' : 'En approche de Saturne') : kind === 'jup' ? 'La planète géante' : 'Les anneaux, enfin');
}
function air(v, t, gy, go = 0) { // ciel de Vénus (v) ou de Titan ; go = distance parcourue
  c.fillStyle = v ? lg(0, 0, 0, H, '#e7b56a', '#f6d79a', '#e2a35a', '#a5642e') : lg(0, 0, 0, gy, '#3a2010', '#8a4d1a', '#d98b35', '#f2b765'); c.fillRect(-W, -H, W * 3, H * 3); add(() => { glow(W * .22, H * .2, W * (v ? .7 : .42), v ? '255,244,210' : '255,206,130', v ? .7 : .5); });
  const band = (y, k, col, s) => { c.fillStyle = col; c.beginPath(); c.moveTo(-W, H * 2); for (let i = 0; i <= 90; i++) { const u = i / 90, x = -W * .1 + u * W * 1.2; c.lineTo(x, y + Math.sin(u * 11 * k + t * s + go * k * 3) * H * .014 + Math.sin(u * 5.3 * k - t * s * .6 + k + go * k * 1.5) * H * .024 + (s ? 0 : Math.sin(u * 31 * k) * H * .004)); } c.lineTo(W * 2, H * 2); c.fill(); };
  if (v) { band(H * .62, 1, 'rgba(244,206,140,.75)', .12); band(H * .74, 1.4, 'rgba(222,160,88,.75)', .17); for (let i = 0; i < 6; i++) { c.globalAlpha = .7; const w = W * (.6 + i % 3 * .2), u = (((i * .37 * W + t * (9 + i * 3) - go * W * .3 * (1 + i % 3 * .5)) % (W * 1.8) + W * 1.8) % (W * 1.8)) - W * .6; c.drawImage(TEX.clouds[i % 3], u, H * (.12 + i * .13), w, w * .32); } c.globalAlpha = 1; }
  else { band(gy - H * .1, .9, 'rgba(120,64,24,.7)', 0); band(gy - H * .045, 1.7, 'rgba(84,42,16,.85)', 0); c.fillStyle = lg(0, gy, 0, H, '#b9742f', '#4a2811', '#170c06'); c.fillRect(-W, gy, W * 3, H); c.strokeStyle = 'rgba(255,214,150,.35)'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const y = gy + 5 + i * i * H * .0013 + i * 3, w = W * (.05 + TEX.hash(i, 61) * .16), u = W * TEX.hash(i, 62) + Math.sin(t * .8 + i) * 6; c.beginPath(); c.moveTo(u - w, y); c.quadraticCurveTo(u, y - 1.5, u + w, y); c.stroke(); } }
}
function haze(kind, t, p, what) { // descente dans les nuages de Vénus, ou sur un lac de Titan
  const v = kind === 'venus', a = Math.pow(Math.max(0, 1 - t / 4.2), 1.7), gy = H * .72, z = Math.min(W * .62, H * .42) * mid(.8, 1.05, ease(p)), x = W * (.5 + a * .18), bob = calm.matches ? 0 : Math.sin(t * 1.4) * H * .008, y = (v ? H * .43 : gy - z * .24) - a * H * .7 + bob; look(mid(1.08, 1, ease(p)), W / 2, H / 2);
  air(v, t, gy);
  if (!v) { c.save(); c.globalAlpha = .28 * (1 - a); c.translate(0, gy * 2 + z * .1); c.scale(1, -1); pic(what, x - z / 2, y - z / 2, z, z); c.restore(); if (a < .05 && !calm.matches) for (let i = 0; i < 3; i++) { const q = (t * .5 + i / 3) % 1; c.strokeStyle = `rgba(255,222,170,${.5 * (1 - q)})`; c.beginPath(); c.ellipse(x, gy + z * .06, z * (.25 + q * .4), z * (.03 + q * .05), 0, 0, 7); c.stroke(); } }
  pic(what, x - z / 2, y - z / 2, z, z); if (a > .02) add(() => { for (const e of [-1, 1]) glow(x + e * z * .22, y + z * .3, z * .16, '255,190,120', a * 1.4 * (.6 + .4 * Math.sin(t * 40 + e))); });
  if (v) { for (let i = 0; i < 4; i++) { c.globalAlpha = .85; const w = W * (.8 + i % 2 * .3), u = ((i * .5 * W + t * (26 + i * 9)) % (W * 2)) - W * .8; c.drawImage(TEX.clouds[i % 3], u, H * (.66 + i * .07), w, w * .32); } c.globalAlpha = 1; }
  cap(v ? (t < 4 ? 'Descente dans les nuages' : 'La station flotte à 50 km d’altitude') : t < 4 ? 'Dans la brume orange' : 'Posé sur un lac de méthane');
}
// --- grands projets : n = étapes finies, q = avancement de l'étape en cours (0 = rien en chantier) ---
const weld = (x, y, r, t) => add(() => { for (let i = 0; i < 3; i++) if (TEX.hash(t * 11 | 0, i + 60) > .45) glow(x + (TEX.hash(t * 11 | 0, i + 70) - .5) * r * 2, y + (TEX.hash(t * 11 | 0, i + 80) - .5) * r, r * .3, '190,225,255', .95); });
const GP = {
  oeil(n, q, t) {
    space(); globe('earth', H * .88, Math.max(W * 1.15, H * 1.1)); lens(W * .1, H * .2, .55); const k = Math.min(W * .8, H * .84), x = W * .5, y = H * .55 + (calm.matches ? 0 : Math.sin(t * .4) * 3); c.save(); c.translate(x, y); c.rotate(Math.sin(t * .12) * .03);
    if (!n) { c.globalAlpha = q ? .22 : .16; pic('oeil4', -k / 2, -k / 2, k, k); c.globalAlpha = 1; } else pic('oeil' + Math.min(4, n), -k / 2, -k / 2, k, k); if (q) { c.globalAlpha = q * .85; pic('oeil' + Math.min(4, n + 1), -k / 2, -k / 2, k, k); c.globalAlpha = 1; } c.restore();
    if (n > 1) add(() => { const a = (t * .16) % 1; if (a < .4) glow(x + (a / .4 - .5) * k * .44, y - k * .02 + (a / .4 - .5) * k * .1, k * .1, '255,226,160', Math.sin(a / .4 * 3.14) * .75); });
    if (q && !calm.matches) { for (let i = 0; i < 3; i++) { const a = t * .35 + i * 2.1, u = x + Math.cos(a) * k * .4, v = y + Math.sin(a) * k * .2; if (i < 2) { c.save(); c.translate(u, v); c.rotate(Math.sin(a) * .4); astro(0, k * .05, k * .1); c.restore(); } else pic('cargo', u - k * .07, v - k * .07, k * .14, k * .14); } weld(x + Math.sin(t * .7) * k * .25, y, k * .08, t); }
  },
  ville(n, q, t) {
    look(); const gy = H * .76; soil('mars', t); const u = Math.min(W / 400, H / 330) * 1.05, one = (k, x, y, z, i) => { const done = i < n, p = done ? 1 : i === n && q ? q : 0, h = k === 'tourm' ? z * 460 / 384 : z; if (!p) { return; } c.fillStyle = 'rgba(20,8,8,.42)'; c.beginPath(); c.ellipse(x + z * .06, y + 1, z * .4, z * .045, 0, 0, 7); c.fill(); if (done) add(() => glow(x, y - h * .3, z * .8, '255,200,130', .32)); c.save(); if (!done) { c.beginPath(); c.rect(x - z, y - h * p, z * 2, h * p + 9); c.clip(); } pic(k, x - z / 2, y - h * (k === 'bulle' ? .7 : .87), z, h); c.restore();
      if (!done) { const top = y - h * .87 * p; c.strokeStyle = '#d5452b'; c.lineWidth = 1.6; const gx = x + z * .42, gh = h * .95; c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y - gh); c.moveTo(gx + z * .12, y - gh * .93); c.lineTo(x - z * .3, y - gh * .93); c.stroke(); c.strokeStyle = '#333'; c.lineWidth = .8; const l = x + Math.sin(t * .4) * z * .25; c.beginPath(); c.moveTo(l, y - gh * .93); c.lineTo(l, top); c.stroke(); if (!calm.matches) weld(l, top, z * .1, t); } };
    for (let i = 0; i < 6; i++) { const z = 26 * u; pic('champ', W * (.04 + i * .075) - z / 2, gy - z * .9 + i % 2 * 4, z, z); }
    one('tourm', W * .5, gy + H * .015, 176 * u, 4); one('tourm', W * .82, gy + H * .03, 104 * u, 3); one('tourm', W * .2, gy + H * .03, 112 * u, 1); if (n > 3) one('tourm', W * .93, gy + H * .045, 84 * u, 3);
    one('bulle', W * .34, gy + H * .09, 168 * u, 0); one('bulle', W * .72, gy + H * .12, 188 * u, 2);
    if (!n && !q) { c.globalAlpha = .3; const z = 168 * u; pic('bulle', W * .5 - z / 2, gy + H * .08 - z * .7, z, z); c.globalAlpha = 1; } for (let i = 0; i < 2 + n * 2; i++) { const v = 7 * (i % 2 ? 1 : -1), x = ((W * (i * .19 + .1) + t * v) % (W * 1.1) + W * 1.1) % (W * 1.1), y = gy + H * (.15 + i % 4 * .022); c.save(); c.translate(x, 0); if (v < 0) c.scale(-1, 1); astro(0, y, 19 * u, t * 5 + i); c.restore(); }
  },
  asc(n, q, t) {
    const gy = H * .8, x = W * .5; look(); c.fillStyle = lg(0, 0, 0, gy, '#02070f', '#06182c', '#12456a', '#4b93b4', '#f0b98a'); c.fillRect(0, 0, W, H); add(() => { for (const [u, v, r, col] of stars) { if (v > .6) continue; c.globalAlpha = 1 - v / .6; c.fillStyle = col; c.fillRect(u * W, v * gy, r, r); } c.globalAlpha = 1; glow(W * .14, gy - H * .02, W * .5, '255,196,130', .6); glow(W * .14, gy - H * .02, W * .06, '255,246,220', 1); });
    for (let i = 0; i < 4; i++) { c.globalAlpha = .5; const w = W * .6; c.drawImage(TEX.clouds[i % 3], ((i * .45 * W + t * (3 + i)) % (W * 1.7)) - W * .5, gy - H * (.13 + i * .055), w, w * .26); } c.globalAlpha = 1;
    c.fillStyle = lg(0, gy, 0, H, '#e2a67d', '#3b7f8f', '#0d3a4c'); c.fillRect(0, gy, W, H - gy); for (let i = 0; i < 14; i++) { const y = gy + 3 + i * i * H * .0011, w = W * (.04 + TEX.hash(i, 41) * .14), u = W * TEX.hash(i, 42) + Math.sin(t + i) * 5; c.fillStyle = 'rgba(255,232,206,.4)'; c.fillRect(u - w / 2, y, w, 1); }
    const z = Math.min(W * .4, H * .38), by = gy + H * .07, top = H * .36, tip = by - z * .83, one = (i, f) => { if (i < n) f(1); else if (i === n && q) f(q); };
    if (!n && !q) { c.globalAlpha = .3; pic('ancre', x - z / 2, by - z * .74, z, z); c.setLineDash([5, 6]); c.strokeStyle = '#d6eef2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, tip); c.lineTo(x, top); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    one(1, p => { const y1 = mid(tip, p < 1 ? top : -5, p < 1 ? p : n > 2 ? mid(0, 1, (tip - top) / (tip + 5)) : 1); add(() => { c.fillStyle = 'rgba(140,225,255,.13)'; c.fillRect(x - 6, y1, 12, tip - y1 + z * .12); }); c.strokeStyle = lg(0, y1, 0, tip, '#e9f6fa', '#9fb9c2', '#33434b'); c.lineWidth = 1.4; for (const e of [-2.6, 0, 2.6]) { c.beginPath(); c.moveTo(x + e * .5, y1); c.lineTo(x + e, tip + z * .12); c.stroke(); } if (p < 1) weld(x, y1, 9, t); });
    one(0, p => { c.save(); if (p < 1) { c.beginPath(); c.rect(x - z, by - z * .8 * p, z * 2, z * 2); c.clip(); } c.save(); c.globalAlpha *= .25; c.translate(0, by * 2 + z * .06); c.scale(1, -1); pic('ancre', x - z / 2, by - z * .74, z, z); c.restore(); pic('ancre', x - z / 2, by - z * .74, z, z); c.restore(); if (p < 1) weld(x, by - z * .8 * p, z * .12, t); });
    one(3, p => { const m = p < 1 ? 1 : 3; for (let i = 0; i < m; i++) { const a = p < 1 ? .1 + p * .1 : (t * .05 + i / m) % 1, w = z * mid(.3, .13, a), y = mid(tip - w * .2, top + z * .1, a); pic('nacelle', x - w / 2, y - w / 2, w, w); add(() => glow(x, y, w * .5, '255,214,150', .45)); } });
    one(4, p => { const w = z * 1.5; c.globalAlpha = p < 1 ? .25 + p * .6 : 1; pic('port', x - w / 2, top - w * .5, w, w); c.globalAlpha = 1; if (p < 1) weld(x + Math.sin(t) * w * .3, top, w * .08, t); else if (!calm.matches) for (let i = 0; i < 3; i++) { const a = (t * .06 + i / 3) % 1, s = w * .13; pic(['capsule', 'cargo', 'telecom'][i], mid(-s, W + s, a) - s / 2, top - H * .1 + i * H * .07 + Math.sin(a * 6) * 6, s, s); } });
    if (n < 5) one(2, p => { const w = z * .95; c.globalAlpha = p < 1 ? .25 + p * .6 : 1; pic('port', x - w / 2, top - w * .5, w, w); c.globalAlpha = 1; if (p < 1) weld(x + Math.sin(t) * w * .3, top, w * .1, t); });
  },
  ess(n, q, t) {
    look(); space(); const x = W * .5, y = H * .47, R = Math.min(W, H) * .15, L = Math.min(7, Math.ceil((n + (q ? 1 : 0)) / 3)) || 1; add(() => { glow(x, y, R * 5, '255,150,60', .5); glow(x, y, R * 2.4, '255,196,110', .8); });
    const orb = (front) => { for (let j = 0; j < L; j++) { const r = R * (1.75 + j * .42), tilt = [-.35, .5, -.05, .85, -.7, .25, 1.1][j], full = Math.min(3, n - j * 3), m = full * 8 + (q && j === Math.floor(n / 3) ? Math.ceil(q * 8) : 0); c.save(); c.translate(x, y); c.rotate(tilt); if (!front) { c.strokeStyle = 'rgba(255,206,130,.16)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, r, r * .3, 0, 0, 7); c.stroke(); } for (let i = 0; i < m; i++) { const a = i / Math.max(8, m) * 6.283 + (calm.matches ? 0 : t * (.12 - j * .01)), s = Math.sin(a); if (s > 0 !== front) continue; const u = Math.cos(a) * r, v = s * r * .3, z = R * (.3 + s * .13); c.save(); c.translate(u, v); c.rotate(-tilt); if (!front) c.globalAlpha = .75; pic('essaim', -z / 2, -z / 2, z, z); c.restore(); if (TEX.hash(i, j + 5) > .6) add(() => glow(u, v, z * .8, '255,226,160', .5 + .4 * Math.sin(t * 2 + i))); } c.restore(); } };
    orb(false); c.fillStyle = (() => { const g = c.createRadialGradient(x - R * .2, y - R * .2, 0, x, y, R); g.addColorStop(0, '#fffdf0'); g.addColorStop(.55, '#ffe08a'); g.addColorStop(.9, '#ffa63c'); g.addColorStop(1, '#ff7a1e'); return g; })(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); add(() => { for (let i = 0; i < 9; i++) { const a = i * .7 + t * .05; glow(x + Math.cos(a) * R * .6, y + Math.sin(a * 1.3) * R * .6, R * .3, '255,255,220', .2 + .15 * Math.sin(t + i)); } }); orb(true);
    if (!n && !q) { const z = R * 1.3; c.globalAlpha = .45; pic('essaim', x + R * 1.5 - z / 2, y + R * .8 - z / 2, z, z); c.globalAlpha = 1; }
  },
};
const openShot = k => [{ d: 9, fade: 1, mood: 'fete', f(t, p) { const n = G.step(k); GP[k](n, 0, t + 4); if (k !== 'oeil') fireworks(t, H * .5); cap(t < 4 ? PROJ[k].n : k === 'asc' ? 'La Terre et l’espace sont reliés' : k === 'ville' ? 'Une ville est née sur Mars' : 'Un nouvel œil sur l’univers'); } }];
// --- missions à piloter ---
const label = (s, x, y, z = 14, w = 600, al = 'center') => { c.font = `${w} ${z}px "Barlow Condensed","Roboto Condensed",sans-serif`; c.textAlign = al; c.fillText(s, x, y); };
const panel = (x, y, w, h) => { c.fillStyle = 'rgba(2,8,11,.6)'; c.beginPath(); c.roundRect(x, y, w, h, 12); c.fill(); c.fillStyle = '#fff'; };
let nimbus = null; // nuage d'orage dessiné une seule fois
function cumulus() {
  if (nimbus) return nimbus; nimbus = document.createElement('canvas'); nimbus.width = 320; nimbus.height = 200; const g = nimbus.getContext('2d');
  for (let i = 0; i < 34; i++) { const a = TEX.hash(i, 201) * 6.283, d = Math.sqrt(TEX.hash(i, 202)), x = 160 + Math.cos(a) * d * 100, y = 104 + Math.sin(a) * d * 44, q = 26 + TEX.hash(i, 203) * 30, k = g.createRadialGradient(x, y, 0, x, y, q), up = y < 92; k.addColorStop(0, up ? 'rgba(126,88,96,.55)' : 'rgba(58,30,46,.7)'); k.addColorStop(1, up ? 'rgba(126,88,96,0)' : 'rgba(58,30,46,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); } return nimbus;
}
function venusShot() { // maintenir pour monter, relâcher pour descendre
  const D0 = 46, sd = Math.floor(Math.random() * 90), way = q => .47 + .27 * Math.sin(q * .52 + sd) + .08 * Math.sin(q * 1.31 + sd * 2), gas = Array.from({ length: 20 }, (_, i) => ({ q: 3.6 + i * 2.1, y: way(3.6 + i * 2.1) })), bad = Array.from({ length: 11 }, (_, i) => { const q = 6.7 + i * 3.7, y = way(q); return { q, y: y > .47 ? y - .34 - TEX.hash(i, sd) * .08 : y + .34 + TEX.hash(i, sd) * .08, z: .8 + TEX.hash(i, sd + 1) * .5 }; });
  const M = { t: 0, y: .5, v: 0, hp: 100, s: 0, go: 0, over: 0, hit: -9, gas, bad }, shot = { d: Infinity, play: 1, fade: 1, quit: 'Rentrer', m: M, snd: () => !M.over && down ? .05 : 0 };
  shot.f = t => {
    const dt = Math.min(.05, t - M.t); M.t = t; const X = W * .28, top = H * .3, sp = H * .46, Y = y => top + y * sp, V = W * .3, z = Math.min(W * .3, H * .2); let hot = 0;
    if (!M.over && t > .8) { M.go += dt; M.v += ((down ? -1.15 : .8) - M.v * 1.5) * dt; M.y += M.v * dt; if (M.y < 0) { M.y = 0; M.v = Math.max(0, M.v); } if (M.y > 1.04) { M.y = 1.04; M.v = Math.min(0, M.v); } hot = M.y > .9 ? 1 : 0; if (hot) M.hp -= dt * 13;
      for (const o of gas) if (!o.got && Math.abs((o.q - M.go) * V) < z * .42 && Math.abs(Y(o.y) - Y(M.y)) < z * .48) { o.got = t; M.s++; tone(620 + M.s * 22, .12); }
      for (const o of bad) if (!o.hit && Math.abs((o.q - M.go) * V) < z * .6 * o.z && Math.abs(Y(o.y) - Y(M.y)) < z * .4) { o.hit = t; M.hit = t; M.hp -= 24; bang(.25); }
      if (M.hp <= 0 || M.go > D0) { M.hp = Math.max(0, M.hp); M.over = 1; M.end = t; shot.d = t + 3; if (M.hp > 0) tone(880, .4); } }
    const sh = t - M.hit < .5 ? 7 : 0; look(1, W / 2, H / 2, sh); air(true, t, 0, M.go);
    c.fillStyle = lg(0, Y(.86), 0, H, 'rgba(150,50,20,0)', 'rgba(150,46,18,.6)', 'rgba(110,26,12,.9)'); c.fillRect(-W, Y(.86), W * 3, H); if (hot) add(() => glow(X, Y(1), W * .6, '255,120,50', .4));
    for (const o of bad) { const x = X + (o.q - M.go) * V; if (x < -W * .4 || x > W * 1.4) continue; const y = Y(o.y), w = z * 1.9 * o.z; c.drawImage(cumulus(), x - w, y - w * .62, w * 2, w * 1.24);
      if (TEX.hash(Math.floor(t * 5), Math.round(o.q * 9)) > .72 || o.hit && t - o.hit < .4) { add(() => glow(x, y, w * .55, '190,200,255', .75)); c.strokeStyle = '#eef2ff'; c.lineWidth = 2; c.beginPath(); let u = x, v = y; c.moveTo(u, v); for (let i = 0; i < 5; i++) { u += (TEX.hash(i, Math.floor(t * 9)) - .5) * w * .3; v += w * .12; c.lineTo(u, v); } c.stroke(); } }
    for (const o of gas) { const x = X + (o.q - M.go) * V, g = o.got ? (t - o.got) * 2.5 : 0; if (x < -40 || x > W + 60 || g >= 1) continue; const y = Y(o.y) + Math.sin(t * 2 + o.q) * 4, q = z * .15 * (1 + g); add(() => glow(x, y, q * 2.6, '150,255,235', .55 * (1 - g))); c.globalAlpha = 1 - g; c.fillStyle = lg(x - q, y - q, x + q, y + q, '#f4fffb', '#6fdcc8', '#1d8a86'); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x - q * .35, y - q * .35, q * .22, 0, 7); c.fill(); c.globalAlpha = 1; }
    const y = Y(M.y) + (M.over && !M.hp ? (t - M.end) * -H * .2 : 0); if (down && !M.over) add(() => glow(X, y + z * .16, z * .5, '255,190,110', .5)); c.save(); c.translate(X, y); c.rotate(Math.max(-.25, Math.min(.25, M.v * .3))); pic('venus', -z * .62, -z * .6, z * 1.24, z * 1.24); c.restore(); if (sh) spark2(X, y, z * .5, t);
    panel(16, H * .2, W - 32, 46); label('Coque', 28, H * .2 + 18, 14, 600, 'left'); c.fillStyle = '#4c6066'; c.fillRect(28, H * .2 + 27, W * .3, 9); c.fillStyle = M.hp > 35 ? '#37c08a' : '#ff6a4d'; c.fillRect(28, H * .2 + 27, W * .3 * Math.max(0, M.hp) / 100, 9); c.fillStyle = '#fff'; label(String(M.s), W * .55, H * .2 + 21, 20, 700); label('récoltes', W * .55, H * .2 + 38, 13, 500); const n = PILOT.venus.u.filter(u => M.s >= u).length; label(n ? '★'.repeat(n) : `★ à ${PILOT.venus.u[0]}`, W * .72, H * .2 + 28, 16); label(`${Math.max(0, Math.ceil(D0 - M.go))} s`, W * .87, H * .2 + 29, 20, 700);
    cap(M.over ? (M.hp > 0 ? 'Récolte terminée' : 'Coque abîmée, on remonte') : hot ? 'Trop chaud, remontez !' : t - M.hit < 1.4 ? 'Orage !' : t < 3.6 ? 'Appuyez pour monter' : t < 6.5 ? 'Évitez les nuages sombres' : '');
  }; return shot;
}
const spark2 = (x, y, r, t) => add(() => { for (let i = 0; i < 6; i++) glow(x + (TEX.hash(i, Math.floor(t * 20)) - .5) * r * 2, y + (TEX.hash(i + 9, Math.floor(t * 20)) - .5) * r * 2, r * .2, '200,210,255', .9); });
function titanShot() { // toucher à gauche ou à droite : on freine, et on glisse de ce côté
  const goal = .3 + Math.random() * .4, side = goal > .5 ? -1 : 1, sd = Math.random() * 9, M = { t: 0, x: goal + side * (.3 + Math.random() * .04), y: 1, u: 0, v: -.05, fuel: 1, on: 0, s: 0, over: 0, goal }, shot = { d: Infinity, play: 1, fade: 1, quit: 'Rentrer', m: M, snd: () => !M.over && M.on > .1 ? .35 * M.on : 0 };
  shot.f = t => {
    const dt = Math.min(.05, t - M.t); M.t = t; const gy = H * .72, z = Math.min(W * .34, H * .22), side = ptr.x < W / 2 ? -1 : 1, wind = .05 * Math.sin(t * .55 + sd) + .025 * Math.sin(t * 1.3 + sd * 2);
    if (!M.over && t > .8) { const go = down && M.fuel > 0 ? 1 : 0; M.on += (go - M.on) * Math.min(1, dt * 9); if (go) M.fuel = Math.max(0, M.fuel - dt / 7.5); M.v += (M.on * .15 - .062 - M.v * .28) * dt; M.u += (M.on * side * .17 + wind - M.u * .75) * dt; M.y = Math.min(1.04, M.y + M.v * dt); if (M.y >= 1.04 && M.v > 0) M.v = 0; M.x += M.u * dt; if (M.x < .1 || M.x > .9) { M.x = Math.max(.1, Math.min(.9, M.x)); M.u = 0; }
      if (M.y <= 0) { M.y = 0; const q = -M.v, d = Math.abs(M.x - goal); M.kmh = Math.round(q * 200); M.over = 1; M.end = t; M.s = q > .12 ? 0 : q < .075 && d < .055 ? 3 : d < .14 ? 2 : 1; bang(M.s ? .12 : .5); if (M.s) tone(500 + M.s * 160, .3); shot.d = t + 3; } }
    const e = M.over ? t - M.end : 0; look(1, W / 2, H / 2, M.over && !M.s ? Math.max(0, 9 - e * 9) : M.on * .8); air(false, t, gy); for (let i = 0; i < 16; i++) { const u = ((i * .137 * W + t * wind * 900 + i * i * 13) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * .1, v = H * (.24 + TEX.hash(i, 71) * .44); c.fillStyle = 'rgba(255,222,170,.25)'; c.fillRect(u, v, 10 + Math.abs(wind) * 400, 1.2); }
    const gx = W * goal, py = gy + H * .035, near = .08 * W + z * .24; c.strokeStyle = 'rgba(150,255,235,.75)'; c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(gx, py, near, near * .16, 0, 0, 7); c.stroke(); c.setLineDash([]); for (const q of [-1, 1]) { const u = gx + q * near, b = py + Math.sin(t * 1.6 + q) * 2; c.fillStyle = lg(u - 6, 0, u + 6, 0, '#ffb08c', '#e0482c', '#7c2010'); c.beginPath(); c.moveTo(u - 7, b + 3); c.lineTo(u - 3, b - 17); c.lineTo(u + 3, b - 17); c.lineTo(u + 7, b + 3); c.fill(); add(() => glow(u, b - 20, 15, '150,255,235', .5 + .5 * Math.sin(t * 5))); }
    const x = W * M.x, y = py - z * .3 - M.y * H * .42 + (M.over ? Math.sin(e * 3) * 2 * Math.min(1, e) : 0), lean = Math.max(-.22, Math.min(.22, M.u * .9)); if (M.y < .4) { c.save(); c.globalAlpha = .25 * (1 - M.y / .4); c.translate(0, py * 2 + M.y * H * .2); c.scale(1, -1); pic('titanm', x - z / 2, py - z * .8, z, z); c.restore(); } if (M.over) for (let i = 0; i < 3; i++) { const q = e * .5 - i * .2; if (q > 0 && q < 1) { c.strokeStyle = `rgba(255,226,180,${.7 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, py, z * (.3 + q * .8), z * (.05 + q * .11), 0, 0, 7); c.stroke(); } }
    if (M.over && !M.s && e < 1.2) for (let i = 0; i < 14; i++) { const a = -Math.PI * (.12 + .76 * i / 13), q = z * 1.1 * e; c.fillStyle = `rgba(255,214,150,${1 - e / 1.2})`; c.beginPath(); c.arc(x + Math.cos(a) * q, py + Math.sin(a) * q + e * e * z * .7, 3.5, 0, 7); c.fill(); } if (M.on > .05 && !M.over) for (const q of [-1, 1]) flame(x + q * z * .2, y + z * .26, z * .045, z * .28 * M.on); c.save(); c.translate(x, y); c.rotate(lean); pic('titanm', -z / 2, -z / 2, z, z); c.restore();
    panel(16, H * .2, W - 32, 46); label('Carburant', 28, H * .2 + 18, 14, 600, 'left'); c.fillStyle = '#4c6066'; c.fillRect(28, H * .2 + 27, W * .28, 9); c.fillStyle = M.fuel > .3 ? '#37c08a' : '#ff6a4d'; c.fillRect(28, H * .2 + 27, W * .28 * M.fuel, 9); const kmh = Math.round(Math.max(0, -M.v) * 200); c.fillStyle = kmh > 24 ? '#ff9a80' : kmh > 15 ? '#ffd98a' : '#8df0c4'; label(`${M.over ? M.kmh : kmh} km/h`, W * .55, H * .2 + 21, 20, 700); c.fillStyle = '#fff'; label(kmh > 24 ? 'trop vite' : 'vitesse', W * .55, H * .2 + 38, 13, 500); const wl = wind * 420; label('vent', W * .82, H * .2 + 38, 13, 500); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(W * .82 - wl, H * .2 + 16); c.lineTo(W * .82 + wl, H * .2 + 16); const s = Math.sign(wl); c.lineTo(W * .82 + wl - s * 6, H * .2 + 11); c.moveTo(W * .82 + wl, H * .2 + 16); c.lineTo(W * .82 + wl - s * 6, H * .2 + 21); c.stroke();
    if (!M.over) for (const q of [-1, 1]) { const u = W * (.5 + q * .37), v = H * .78, on = M.on > .1 && side === q; c.fillStyle = `rgba(2,8,11,${on ? .85 : .45})`; c.beginPath(); c.arc(u, v, 30, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(u + q * 13, v); c.lineTo(u - q * 8, v - 12); c.lineTo(u - q * 8, v + 12); c.fill(); }
    cap(M.over ? ['Contact trop rapide', 'Posé, loin des balises', 'Bien posé', 'Pile entre les balises'][M.s] : t < 3.5 ? 'Visez entre les deux balises' : t < 7 ? 'Touchez à gauche ou à droite' : M.fuel <= 0 ? 'Plus de carburant' : '');
  }; return shot;
}
// --- sauvetage : tirer la capsule vers la cible du bout du doigt ---
const ptr = { x: 0, y: 0 };
function dockShot(kind, end) {
  const M = { t: 0, x: W * .24, y: -H * .13, u: 0, v: 0, z: 1, over: 0 }, shot = { d: Infinity, play: 1, fade: 1, snd: () => !M.over && down ? .06 : 0, m: M };
  shot.f = t => {
    const dt = Math.min(.05, t - M.t); M.t = t; const cx = W / 2, cy = H * .46, U = Math.min(W, H * .6), r = Math.hypot(M.x, M.y);
    if (!M.over && t > 1) {
      M.z = Math.max(0, M.z - dt / 11); let ax = Math.sin(t * .7) * U * .05, ay = Math.cos(t * .53) * U * .045; if (down) { ax -= (ptr.x - cx) * .85; ay -= (ptr.y - cy) * .85; }
      M.u = (M.u + ax * dt) * Math.exp(-1.1 * dt); M.v = (M.v + ay * dt) * Math.exp(-1.1 * dt); M.x = Math.max(-W * .45, Math.min(W * .45, M.x + M.u * dt)); M.y = Math.max(-H * .3, Math.min(H * .3, M.y + M.v * dt));
      if (!M.z) { M.over = r < U * .055 ? 3 : r < U * .16 ? 2 : 1; M.end = t; bang(.3); shot.d = t + 2.4; end(M.over - 1); }
    }
    look(); space(); globe('earth', H * .84, Math.max(W * 1.2, H * .8)); lens(W * .9, H * .16, .5);
    if (M.over) { const q = ease((t - M.end) * 1.4); M.x *= 1 - q * .2; M.y *= 1 - q * .2; }
    const z = U * mid(.95, .16, M.z), x = cx + M.x, y = cy + M.y; c.save(); c.translate(x, y); c.rotate(kind === 'panne' ? Math.sin(t * .4) * .1 : .08); if (kind === 'panne') { pic('telecom', -z / 2, -z / 2, z, z); if (Math.sin(t * 9) > .75) add(() => glow(z * .1, 0, z * .3, '150,210,255', .9)); } else pic('capsule', -z / 2, -z / 2, z, z); c.restore();
    const good = M.over ? M.over === 3 : r < U * .055, near = M.over ? M.over > 1 : r < U * .16; c.strokeStyle = good ? '#49e0a2' : near ? '#ffd27a' : '#ff7a5c'; c.lineWidth = 2; for (const k of [.055, .16]) { c.beginPath(); c.arc(cx, cy, U * k, 0, 7); c.stroke(); } c.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(cx + a * U * .19, cy + b * U * .19); c.lineTo(cx + a * U * .27, cy + b * U * .27); } c.stroke(); if (!M.over && !near) { c.setLineDash([5, 6]); c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke(); c.setLineDash([]); }
    if (down && !M.over) add(() => glow(ptr.x, ptr.y, 40, '140,220,255', .5));
    cap(M.over === 3 ? 'Amarrage parfait' : M.over === 2 ? 'Amarrage réussi' : M.over ? 'L’ordinateur termine l’amarrage' : 'Touchez du côté de la cible pour vous aligner'); $('tele').textContent = `Distance ${Math.round(M.z * 200)} m`;
  };
  return shot;
}
function bench(ok) { // essai au banc : l'étage est bridé au sol
  return [{ d: ok ? 6 : 6.4, fade: 1, boom: ok ? 0 : 3.2, snd: t => t > 1 && t < (ok ? 5 : 3.2) ? .65 : 0, f(t, p) {
    const hz = H * .62, y = H * .74, k = Math.min(H * .5, W * 1.1), x = W * .5, on = t > 1 && t < (ok ? 5 : 3.2), dead = !ok && t > 3.2; look(mid(1.3, 1, ease(p)), x, H * .64, on ? 4 : dead ? Math.max(0, 12 - (t - 3.2) * 6) : 0); dusk(hz, t); shore(hz, W * .5, H * .2);
    if (on || t > 1) smoke(x, y + H * .06, W * .5 * ease((t - 1) / 1.5), 22, t, on ? .95 : Math.max(0, .9 - (t - (ok ? 5 : 3.2)) * .4)); c.strokeStyle = '#1d3238'; c.lineWidth = 6; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(x + e * k * .2, y + H * .08); c.lineTo(x + e * k * .13, y - k * .5); c.moveTo(x + e * k * .19, y); c.lineTo(x + e * k * .05, y - k * .12); c.moveTo(x + e * k * .16, y - k * .28); c.lineTo(x + e * k * .05, y - k * .36); } c.stroke();
    if (dead) blast(x, y - k * .1, t - 3.2, k * .9); else { if (on) flame(x, y, k * .05, k * .3); rocket('perso1', 'boost', x, y, k); } cap(t < 1 ? 'Banc d’essai' : on ? 'Pleine poussée' : ok ? 'Moteurs validés' : t > 3.6 ? 'Le moteur a cédé' : ''); } }];
}
function hall(L, t, p) { // le musée : travelling devant les fusées qui ont volé
  const fl = H * .8, gap = Math.min(W * .62, 330), k = Math.min(H * .56, W * 1.25), X = mid(0, (L.length - 1) * gap, ease(p)); look(); c.fillStyle = lg(0, 0, 0, H, '#0a1c22', '#1c3d47', '#0a1a1f'); c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,214,160,.08)'; for (let i = -2; i < L.length * 3 + 3; i++) { const x = W / 2 + i * gap / 2 - X * .6; c.fillRect(x, H * .1, 5, fl - H * .1); } c.fillStyle = lg(0, fl, 0, H, '#5b4a40', '#170f0e'); c.fillRect(0, fl, W, H);
  L.forEach((id, i) => { const x = W / 2 + i * gap - X; if (x < -gap || x > W + gap) return; add(() => { c.fillStyle = lg(0, H * .08, 0, fl, 'rgba(255,240,210,.34)', 'rgba(255,240,210,.03)'); c.beginPath(); c.moveTo(x - 8, H * .08); c.lineTo(x - k * .24, fl); c.lineTo(x + k * .24, fl); c.lineTo(x + 8, H * .08); c.fill(); }); c.save(); c.globalAlpha = .16; c.translate(x, fl + 12); c.scale(1, -.4); rocket(id, 'full', 0, 0, k); c.restore(); c.fillStyle = lg(x - k * .2, 0, x + k * .2, 0, '#c9a24a', '#fff0b8', '#7a5210'); c.beginPath(); c.ellipse(x, fl + 6, k * .2, k * .035, 0, 0, 7); c.fill(); c.fillStyle = '#23363b'; c.beginPath(); c.ellipse(x, fl + 2, k * .19, k * .032, 0, 0, 7); c.fill(); rocket(id, 'full', x, fl, k);
    c.fillStyle = '#ffe9c4'; c.textAlign = 'center'; c.font = '700 22px "Barlow Condensed","Roboto Condensed",sans-serif'; c.fillText(ROCKETS[id].n, x, fl + k * .035 + 34); c.font = '500 15px "Barlow Condensed","Roboto Condensed",sans-serif'; const n = G.s.st.fly[id]; c.fillText(`${n} vol${n > 1 ? 's' : ''}`, x, fl + k * .035 + 54); }); cap('Le musée');
}
function hangar(id, t, p) { // présentation d'une nouvelle fusée
  const open = ease((t - .6) / 2.2), fl = H * .8, k = Math.min(H * .62, W * 1.5), w = W * .36 * open, up = ease(p); look(mid(1.35, 1, up), W / 2, mid(H * .68, H * .5, up), t > .6 && t < 2.6 ? 1 : 0);
  c.fillStyle = lg(0, 0, 0, H, '#081a20', '#12333c', '#0a1d23'); c.fillRect(-W, -H, W * 3, H * 3); c.fillStyle = 'rgba(0,0,0,.28)'; for (let x = 0; x < W; x += 9) c.fillRect(x, 0, 3, fl);
  c.save(); c.beginPath(); c.rect(W / 2 - w, H * .12, w * 2, fl - H * .12); c.clip(); c.fillStyle = lg(0, H * .1, 0, fl, '#225a6c', '#c9786a', '#ffcf94'); c.fillRect(0, 0, W, fl); add(() => glow(W / 2, fl - H * .1, W * .7, '255,220,160', .9)); c.drawImage(TEX.clouds[1], W * .1, H * .3, W * .8, W * .27); c.restore();
  for (const e of [-1, 1]) { const x = W / 2 + e * w; c.fillStyle = lg(x, 0, x + e * 12, 0, '#ffd9a8', '#3b5a62'); c.fillRect(e < 0 ? x - 8 : x, H * .12, 8, fl - H * .12); }
  c.fillStyle = '#1d3f49'; c.fillRect(0, H * .1, W, 9); c.strokeStyle = '#1d3f49'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 9; i++) { c.moveTo(W * i / 8, H * .1); c.lineTo(W * (i + .5) / 8, H * .055); c.lineTo(W * (i + 1) / 8, H * .1); } c.stroke();
  c.fillStyle = lg(0, fl, 0, H, '#3a4c50', '#0b191d'); c.fillRect(0, fl, W, H); c.save(); c.globalAlpha = .22 * open; c.translate(W / 2, fl); c.scale(1, -.5); rocket(id, 'full', 0, 0, k); c.restore();
  add(() => { c.fillStyle = lg(0, fl, 0, H, `rgba(255,206,146,${.5 * open})`, 'rgba(255,206,146,0)'); c.beginPath(); c.moveTo(W / 2 - w, fl); c.lineTo(W / 2 + w, fl); c.lineTo(W / 2 + w * 1.7, H); c.lineTo(W / 2 - w * 1.7, H); c.fill(); });
  c.fillStyle = '#132a31'; c.fillRect(W / 2 - k * .17, fl - 5, k * .34, 9); rocket(id, 'full', W / 2, fl - 4, k);
  add(() => { for (const e of [-1, 1]) { const x = W * (.5 + e * .42); c.fillStyle = lg(x, H * .1, W / 2, fl, `rgba(220,240,240,${.3 * ease(t / 1.2)})`, 'rgba(220,240,240,0)'); c.beginPath(); c.moveTo(x - 5, H * .11); c.lineTo(W / 2 - k * .16, fl); c.lineTo(W / 2 + k * .16, fl); c.lineTo(x + 5, H * .11); c.fill(); glow(x, H * .11, 24, '240,250,250', .9); } });
  if (!calm.matches) { c.fillStyle = '#ffe2b4'; for (let i = 0; i < 40; i++) { c.globalAlpha = .5 * open * TEX.hash(i, 8); c.fillRect((TEX.hash(i, 1) * W + t * 9 * (i % 3 + 1)) % W, (TEX.hash(i, 2) * fl + t * 5) % fl, 1.6, 1.6); } c.globalAlpha = 1; }
  const v = Math.max(0, 1 - t / 1.6); if (v) { c.fillStyle = `rgba(3,10,13,${v * .8})`; c.fillRect(-W, -H, W * 3, H * 3); }
}

// --- outils des cinématiques 1.9 ---
let hush = false; const quiet = f => { hush = true; try { f(); } finally { hush = false; } };
function bolt(x, y0, y1, seed) { c.beginPath(); c.moveTo(x, y0); for (let i = 1; i <= 9; i++) c.lineTo(x + (TEX.hash(seed + i, 61) - .5) * W * .16, mid(y0, y1, i / 9)); }
function crystals(x, y, k, col, n = 5, seed = 0) { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .34 + (TEX.hash(i + seed, 62) - .5) * .2, h = k * (.5 + TEX.hash(i + seed, 63) * .7), w = h * .17; c.save(); c.translate(x + (i - (n - 1) / 2) * k * .16, y); c.rotate(a); c.fillStyle = lg(-w, 0, w, 0, `rgba(${col},.8)`, 'rgba(240,250,255,.85)', `rgba(${col.split(',').map(v => Math.round(v * .5))},.9)`); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * .78); c.lineTo(0, -h); c.lineTo(w, -h * .78); c.lineTo(w, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, -h); c.lineTo(w * .15, 0); c.stroke(); c.restore(); } add(() => glow(x, y - k * .4, k * 1.2, col, .16)); }
function cavern(kind, t, p) { // grotte : la lampe de l'astronaute éveille les cristaux
  const mars = kind === 'mars', col = mars ? '255,170,120' : '130,220,255', gy = H * .74, k = Math.min(H * .2, W * .4), x = mid(W * .1, W * .4, ease(t / 3.4)); look(mid(1.02, 1.2, ease(p)), W * .55, H * .6);
  c.fillStyle = lg(0, 0, 0, H, '#04080c', mars ? '#2c1512' : '#0d2230', mars ? '#1a0b09' : '#07141d'); c.fillRect(-W, -H, W * 3, H * 3); add(() => { glow(x + k * 1.5, gy - k * .8, W * .6, '255,240,205', .35); glow(W * .72, H * .5, W * .6, col, .3 * ease(t / 3)); });
  for (const [s, base, amp, a, b] of [[3, H * .3, H * .2, mars ? '#5b2c22' : '#29485a', '#0a0c10'], [8, H * .16, H * .22, mars ? '#3a1a14' : '#152c3a', '#04070a']]) { c.fillStyle = lg(0, base + amp, 0, 0, a, b); c.beginPath(); c.moveTo(-5, -5); for (let u = 0; u <= W + 8; u += 8) { const q = TEX.fbm(u / W * 5 + s, s) * 1.6 - .3; c.lineTo(u, base + amp * q + (TEX.hash(Math.floor(u / 24), s) > .6 ? (12 - Math.abs(u % 24 - 12)) * 2.6 : 0)); } c.lineTo(W + 8, -5); c.fill(); }
  c.fillStyle = lg(0, gy - 20, 0, H, mars ? '#7a4030' : '#35586a', mars ? '#1c0d0a' : '#08151d'); c.beginPath(); c.moveTo(-5, H + 5); for (let u = 0; u <= W + 8; u += 8) c.lineTo(u, gy - TEX.fbm(u / W * 6 + 2, 9) * 20 + 8); c.lineTo(W + 8, H + 5); c.fill();
  [[.62, .02, .12, 5], [.82, .07, .2, 6], [.95, -.01, .11, 4], [.5, .13, .09, 4], [.12, .11, .12, 5]].forEach(([u, v, s, n], i) => crystals(W * u, gy + H * v, H * s * ease((t - .4 - i * .35) / 1.6) + 2, col, n, i * 7));
  add(() => { c.fillStyle = lg(x + k * .2, 0, x + k * 2.6, 0, 'rgba(255,240,205,.4)', 'rgba(255,240,205,0)'); c.beginPath(); c.moveTo(x + k * .17, gy - k * .84); c.lineTo(x + k * 2.6, gy - k * 1.7); c.lineTo(x + k * 2.6, gy + k * .1); c.fill(); }); astro(x, gy + 6, k, t < 3.4 ? t * 4 : null, t > 3.6 ? 1 : 0);
}
function aurora(t, y, h, a) { add(() => { for (let j = 0; j < 3; j++) for (let x = -10; x < W + 10; x += 7) { const q = TEX.fbm(x / W * 2.4 + j * 5 + t * .06, j + t * .04), z = h * (.35 + q * 1.1), u = y + Math.sin(x / W * 5 + j * 2 + t * .3) * h * .22 + j * h * .16; c.fillStyle = lg(0, u - z, 0, u, 'rgba(120,90,255,0)', `rgba(${j === 1 ? '70,220,200' : '80,255,150'},${a * q * .55})`, `rgba(180,255,190,${a * q * .2})`); c.fillRect(x, u - z, 7.500, z); } }); }
function cometAt(x, y, k, ang, t) { c.save(); c.translate(x, y); c.rotate(ang); add(() => { for (let i = 0; i < 46; i++) { const a = (TEX.hash(i, 64) - .5) * .5, l = k * (3 + TEX.hash(i, 65) * 6), b = i % 3; c.strokeStyle = lg(0, 0, l, l * a, `rgba(${b ? '170,225,255' : '255,225,180'},${.1 + TEX.hash(i, 66) * .2})`, 'rgba(120,190,255,0)'); c.lineWidth = k * (.05 + TEX.hash(i, 67) * .22); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .5, l * a * .7 + Math.sin(t * 2 + i) * 2, l, l * a * 1.5); c.stroke(); } glow(0, 0, k * 2.4, '180,230,255', .8); glow(0, 0, k * .7, '255,255,255', 1); }); c.restore(); }
function fireworks(t, y) { add(() => { for (let i = 0; i < 9; i++) { const q = t * .8 - i * .42; if (q < 0 || q > 1.5) continue; const x = W * (.12 + TEX.hash(i, 68) * .76), v = y * (.35 + TEX.hash(i, 69) * .6), col = ['255,120,90', '120,230,255', '255,215,120', '190,150,255'][i % 4], R = W * .24 * (1 - Math.pow(1 - Math.min(1, q), 3)); for (let j = 0; j < 34; j++) { const a = j / 34 * 6.283, r = R * (.7 + TEX.hash(j, i) * .4); const X = x + Math.cos(a) * r, Y = v + Math.sin(a) * r + q * q * 26; c.strokeStyle = `rgba(${col},${Math.max(0, 1 - q / 1.5)})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .72, v + Math.sin(a) * r * .72 + q * q * 12); c.lineTo(X, Y); c.stroke(); if (j % 3 === 0) glow(X, Y, 9, '255,255,235', Math.max(0, 1 - q / 1.4)); } glow(x, v, R * .8, col, .3 * Math.max(0, 1 - q)); } }); }
function storm(t, a) { for (let i = 0; i < 16; i++) { const z = W * (.7 + TEX.hash(i, 74) * .8), x = ((TEX.hash(i, 75) * 2 * W + t * W * (.5 + TEX.hash(i, 76) * .6)) % (W * 2.6)) - W * 1.2; c.globalAlpha = a * .55; c.drawImage(TEX.puffs[i % 4], x, H * (.05 + TEX.hash(i, 77) * .7), z * 1.6, z * .7); } c.globalAlpha = a * .5; c.fillStyle = '#b4603a'; c.fillRect(-W, -H, W * 3, H * 3); c.globalAlpha = 1; c.strokeStyle = `rgba(255,205,160,${.45 * a})`; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 80; i++) { const x = (TEX.hash(i, 78) * W * 1.4 + t * W * 1.7) % (W * 1.4) - W * .2, y = TEX.hash(i, 79) * H; c.moveTo(x, y); c.lineTo(x + 26, y + 3); } c.stroke(); }
function iceworld(t, sky, plume) { // plaine glacée d'Europe
  space(); disc('jup', W * .74, H * .28, Math.min(W * .27, H * .2)); const gy = H * .66; if (plume) add(() => { for (let i = 0; i < 60; i++) { const q = (t * .35 + i / 60) % 1, a = (TEX.hash(i, 82) - .5) * .7, h = H * .5; c.fillStyle = `rgba(200,235,255,${.5 * (1 - q)})`; c.beginPath(); c.arc(W * .3 + a * q * W * .55, gy - (q * 1.7 - q * q * .9) * h, 2 + q * 9, 0, 7); c.fill(); } c.fillStyle = lg(0, gy - H * .5, 0, gy, 'rgba(190,230,255,0)', 'rgba(220,245,255,.75)'); c.beginPath(); c.moveTo(W * .27, gy + 4); c.lineTo(W * .12, gy - H * .5); c.lineTo(W * .48, gy - H * .5); c.lineTo(W * .33, gy + 4); c.fill(); });
  for (const [s, y, am, a, b] of [[4, gy, H * .05, '#a9c8d6', '#4d7488'], [11, gy + H * .07, H * .045, '#dcecf2', '#355a6d']]) { c.fillStyle = lg(0, y - am, 0, H, a, b); c.beginPath(); c.moveTo(-5, H + 5); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, y - am * (TEX.fbm(x / W * 7 + s, s) * 1.5 - .3) - (TEX.hash(Math.floor(x / 30), s) > .8 ? am * .5 : 0)); c.lineTo(W + 6, H + 5); c.fill(); }
  c.strokeStyle = 'rgba(150,80,60,.28)'; c.lineWidth = 1.4; for (let i = 0; i < 12; i++) { c.beginPath(); let x = TEX.hash(i, 83) * W, y = gy + H * .08; c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (TEX.hash(i * 7 + j, 84) - .5) * W * .22; y += H * .05; c.lineTo(x, y); } c.stroke(); }
}
function deep(t, p) { // l'océan sous la glace
  look(mid(1.15, 1, ease(p)), W / 2, H * .5); c.fillStyle = lg(0, 0, 0, H, '#1d6076', '#07303f', '#010a10'); c.fillRect(-W, -H, W * 3, H * 3); const y = mid(-H * .05, H * .3, ease(t / 4)), x = W * .5, k = Math.min(W * .3, H * .17);
  c.fillStyle = lg(0, 0, 0, H * .16, '#d9eef4', '#3b7f95'); c.beginPath(); c.moveTo(0, 0); for (let u = 0; u <= W + 8; u += 8) c.lineTo(u, H * .06 + TEX.fbm(u / W * 6, 3) * H * .13); c.lineTo(W + 8, 0); c.fill(); add(() => { c.fillStyle = lg(0, y, 0, H, 'rgba(255,246,214,.5)', 'rgba(255,246,214,0)'); c.beginPath(); c.moveTo(x - 6, y + k * .4); c.lineTo(x - W * .5, H); c.lineTo(x + W * .5, H); c.lineTo(x + 6, y + k * .4); c.fill(); });
  add(() => { for (let i = 0; i < 9; i++) { const a = ease((t - 1.6 - i * .22) / 1.4), u = W * (.08 + TEX.hash(i, 85) * .84) + Math.sin(t * .5 + i) * 16, v = H * (.48 + TEX.hash(i, 86) * .44) + Math.sin(t * .8 + i * 2) * 12, r = W * (.025 + TEX.hash(i, 87) * .05), col = ['110,255,220', '255,140,230', '130,190,255'][i % 3], b = 1 + Math.sin(t * 2.4 + i) * .14; glow(u, v, r * 3, col, .5 * a); c.fillStyle = `rgba(${col},${.5 * a})`; c.beginPath(); c.ellipse(u, v, r * b, r * .75, 0, Math.PI, 0); c.quadraticCurveTo(u, v + r * .35, u - r * b, v); c.fill(); c.strokeStyle = `rgba(${col},${.5 * a})`; c.lineWidth = 1.3; c.beginPath(); for (let j = -2; j < 3; j++) { c.moveTo(u + j * r * .35, v); c.quadraticCurveTo(u + j * r * .4 + Math.sin(t * 3 + j + i) * r * .5, v + r * 1.2, u + j * r * .3, v + r * 2.4); } c.stroke(); } });
  c.fillStyle = 'rgba(210,240,250,.5)'; for (let i = 0; i < 50; i++) c.fillRect(TEX.hash(i, 88) * W, (TEX.hash(i, 89) * H + t * 9) % H, 1.6, 1.6); c.strokeStyle = '#8c9a9d'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - k * .3); c.stroke(); pic('sonde', x - k / 2, y - k / 2, k, k);
}
function relic(t, p) { // l'objet des anneaux
  look(mid(1, 1.3, ease(p)), W * .5, H * .44); space(); c.save(); c.globalAlpha = .9; disc('sat', W * .1, H * .86, W * .55); rings(W * .1, H * .86, W * .55, true); c.restore(); const x = W * .5, y = H * .4, a = Math.min(W * .17, H * .1), b = a * 2.5; add(() => { for (const n of [2, 3, 5, 7]) { const q = (t * .5 + n * .13) % 1; c.strokeStyle = `rgba(140,220,255,${.5 * (1 - q)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, a * (1 + q * 3), b * (1 + q * 1.4), .2, 0, 7); c.stroke(); } glow(x, y, b * 1.3, '110,200,255', .35); });
  c.save(); c.translate(x, y); c.rotate(.2); c.fillStyle = lg(-a, 0, a, 0, '#3d5866', '#070c10', '#010203', '#16242c'); c.beginPath(); c.ellipse(0, 0, a, b, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(160,225,255,.55)'; c.lineWidth = 1.4; c.stroke(); add(() => { for (let i = 0; i < 11; i++) { const on = ease((t - 1 - i * .28) * 3), u = Math.sin(i * 2.1) * a * .5, v = (i - 5) * b * .16; c.fillStyle = `rgba(190,240,255,${on})`; c.beginPath(); c.arc(u, v, 3, 0, 7); c.fill(); if (i) { c.strokeStyle = `rgba(150,220,255,${on * .6})`; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.sin((i - 1) * 2.1) * a * .5, (i - 6) * b * .16); c.lineTo(u, v); c.stroke(); } if (i === 8) glow(u, v, 26 * on, '255,214,120', .9); } }); c.restore();
}
function night(f) { f(); c.fillStyle = 'rgba(6,8,26,.58)'; c.fillRect(-W, -H, W * 3, H * 3); }
// les dix histoires : [ouverture, dénouement]
const TALES = {
  orage: [(t, p) => { const w = G.s.wx; G.s.wx = 'orage'; look(mid(1, 1.5, ease(p)), W * .7, H * .62, 1.6); scene(null); G.s.wx = w; const n = Math.floor(t * 2.4), on = TEX.hash(n, 60) > .5 && t * 2.4 % 1 < .4; if (on) add(() => { c.strokeStyle = '#e9f4ff'; c.lineWidth = 2.6; bolt(W * (.15 + TEX.hash(n, 59) * .7), 0, H * .62, n * 11); c.stroke(); c.fillStyle = 'rgba(190,215,255,.3)'; c.fillRect(-W, -H, W * 3, H * 3); }); }, (t, p) => { const w = G.s.wx; G.s.wx = 'calme'; look(mid(1.7, 1, ease(p)), W * .7, H * .6); scene(null); G.s.wx = w; add(() => { for (let i = 0; i < 6; i++) { c.strokeStyle = `rgba(${['255,90,80', '255,170,80', '255,240,120', '110,230,140', '110,180,255', '190,130,255'][i]},${.22 * ease(t / 2)})`; c.lineWidth = W * .012; c.beginPath(); c.arc(W * .5, H * .78, W * (.62 - i * .012), Math.PI, 0); c.stroke(); } }); }],
  fantome: [(t, p) => { orbitBg(p); const x = mid(W * .9, W * .5, ease(p)), y = H * .38, k = W * .3; c.save(); c.translate(x, y); c.rotate(t * .5); c.globalAlpha = .9; pic('meteo', -k / 2, -k / 2, k, k); c.globalAlpha = .4; c.fillStyle = '#3a2a1c'; c.beginPath(); c.arc(0, 0, k * .2, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1; add(() => { const q = t * 1.1 % 1; glow(x, y, k * .3, '255,70,50', q < .3 ? .9 : .1); for (let i = 0; i < 3; i++) { const r = (t * .4 + i / 3) % 1; c.strokeStyle = `rgba(255,170,130,${.5 * (1 - r)})`; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, k * (.3 + r * 1.2), 0, 7); c.stroke(); } }); }, (t, p) => { orbitBg(p); const k = W * .3; c.save(); c.translate(W * .6, H * .36); c.rotate(.2 + Math.sin(t * .4) * .06); pic('meteo', -k / 2, -k / 2, k, k); c.restore(); const x = mid(-W * .1, W * .26, ease(t / 3)); c.save(); c.translate(x, H * .52); c.rotate(.9); pic('capsule', -k * .5, -k * .5, k, k); c.restore(); add(() => { for (let i = 0; i < 5; i++) { const r = (t * .7 + i / 5) % 1; c.fillStyle = `rgba(130,255,200,${1 - r})`; c.beginPath(); c.arc(mid(W * .6, x, r), mid(H * .36, H * .52, r), 3.5, 0, 7); c.fill(); } glow(W * .6, H * .36, k * .6, '130,255,200', .35); }); }],
  comete: [(t, p) => { look(mid(1.1, 1, p), W / 2, H / 2); space(); globe('earth', H * .72, Math.max(W * 1.1, H * .7)); cometAt(mid(W * .95, W * .34, ease(p)), mid(H * .12, H * .42, ease(p)), W * .05, -.62, t); }, (t, p) => { look(mid(1, 1.08, p), W / 2, H * .5); space(); cometAt(W * mid(.5, .38, p), H * mid(.24, .3, p), W * .075, -.5, t); const hz = H * .74; c.save(); c.globalAlpha = 1; shore(hz, W * .5, H * .16); c.restore(); c.fillStyle = lg(0, hz - H * .2, 0, hz, 'rgba(4,10,26,0)', 'rgba(4,10,26,.72)'); c.fillRect(-W, hz - H * .2, W * 3, H); for (let i = 0; i < 17; i++) { const x = W * (.03 + i * .06), h = H * (.05 + TEX.hash(i, 92) * .025), y = H * .92 + (i % 3) * 8; c.fillStyle = '#04090d'; c.beginPath(); c.arc(x, y - h, h * .16, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - h * .17, y - h * .82, h * .34, h, 5); c.fill(); if (i % 4 === 1) { c.strokeStyle = '#04090d'; c.lineWidth = h * .1; c.beginPath(); c.moveTo(x, y - h * .7); c.lineTo(x + h * .3, y - h * 1.15); c.stroke(); } } }],
  tempete: [(t, p) => { look(mid(1.1, 1, ease(p)), W / 2, H * .5, t > 3 ? 1.5 : 0); space(); add(() => { glow(-W * .1, H * .3, W * 1.1, '255,140,50', .9); glow(-W * .1, H * .3, W * .5, '255,235,180', 1); }); globe('earth', H * .8, Math.max(W * 1.15, H * .75)); drawStation(W * .6, H * .42, Math.min(W * .13, H * .1), null, Math.sin(t * .4) * .06); add(() => { c.lineWidth = 1.5; for (let i = 0; i < 90; i++) { const x = (TEX.hash(i, 93) * W * 1.3 + t * W * (.5 + TEX.hash(i, 94))) % (W * 1.4) - W * .2, y = TEX.hash(i, 95) * H * .9; c.strokeStyle = `rgba(255,${190 + i % 50},120,${.75 * ease(t / 2.5)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + i % 20, y + 3); c.stroke(); } }); }, (t, p) => { orbitBg(p); aurora(t, H * .8, H * .24, ease(t / 2)); drawStation(W * .5, H * .36, Math.min(W * .15, H * .11), null, Math.sin(t * .3) * .04); }],
  lune: [(t, p) => { look(mid(1, 1.5, ease(p)), W * .66, H * .74); soil('lune', t); const z = Math.min(H * .2, W * .4); pic('lune', W * .22 - z / 2, H * .76 - z * .95, z, z); const x = W * .72, y = H * .85; c.fillStyle = '#04070a'; c.beginPath(); c.ellipse(x, y, W * .19, H * .022, 0, 0, 7); c.fill(); add(() => { const a = .55 + Math.sin(t * 2) * .25; glow(x, y, W * .3, '90,200,255', a); c.fillStyle = lg(0, y - H * .3, 0, y, 'rgba(120,215,255,0)', `rgba(150,225,255,${a * .5})`); c.beginPath(); c.moveTo(x - W * .16, y); c.lineTo(x - W * .24, y - H * .3); c.lineTo(x + W * .24, y - H * .3); c.lineTo(x + W * .16, y); c.fill(); }); }, (t, p) => cavern('ice', t, p)],
  panne: [(t, p) => { look(mid(1, 1.12, p), W / 2, H * .5, t > 1.6 && t < 2.4 ? 4 : 0); space(); disc('mars', W * .16, H * .2, W * .07); const z = Math.min(H * .5, W); ship(W * .56, H * .5 + Math.sin(t * .7) * 6, z, -.5 + t * .025, t < 1.6 ? .3 : 0); if (t > 1.6) add(() => { for (let i = 0; i < 16; i++) { const q = (t * 1.3 + i / 16) % 1, a = 1 + TEX.hash(i, 96) * 1.6; c.fillStyle = `rgba(255,190,110,${1 - q})`; c.fillRect(W * .66 + Math.cos(a) * q * W * .2, H * .6 + Math.sin(a) * q * W * .22, 3, 3); } glow(W * .66, H * .6, W * .2, '255,120,60', Math.sin(t * 13) > .4 ? .8 : .15); }); }, (t, p) => { look(mid(1.15, 1, ease(p)), W / 2, H * .5); space(); disc('mars', W * .2, H * .24, W * mid(.12, .2, ease(p))); const z = Math.min(H * .5, W); ship(W * .58, H * .54, z, -.45, t > 3 ? .3 : 0); if (t > 3) add(() => glow(W * .7, H * .68, W * .3, '255,190,120', .5)); const x = W * .3 + Math.sin(t * .8) * 8, y = H * .6 + Math.cos(t * .6) * 8; c.strokeStyle = '#e8efee'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(W * .4, H * .72, W * .56, H * .58); c.stroke(); c.save(); c.translate(x, y); c.rotate(-.5); astro(0, H * .05, H * .1, null, 1); c.restore(); }],
  poussiere: [(t, p) => { quiet(() => colony(t, 1)); storm(t, mid(.35, 1, ease(t / 3))); }, (t, p) => { quiet(() => colony(t, p)); storm(t, Math.max(0, .9 - t * .4)); add(() => glow(W * .24, H * .55, W * .8, '255,226,170', .35 * ease(t / 3))); }],
  bebe: [(t, p) => { night(() => quiet(() => colony(t, 1 - p * .7))); add(() => { for (const [x, y, r, col] of stars) { c.fillStyle = col; c.globalAlpha = .8; c.fillRect(x * W, y * H * .5, r, r); } c.globalAlpha = 1; glow(W * .36, H * .82, W * .3, '255,205,130', .7 + Math.sin(t * 3) * .12); }); }, (t, p) => { night(() => quiet(() => colony(t, 1))); fireworks(t, H * .42); }],
  ocean: [(t, p) => { look(mid(1, 1.2, ease(p)), W * .4, H * .6); iceworld(t, 0, true); const z = Math.min(W * .28, H * .16); pic('sonde', mid(W, W * .5, ease(t / 3)), H * .36 + Math.sin(t) * 5, z, z); }, deep],
  signal: [(t, p) => { quiet(() => flyby('sat', 'anneau', t * .8, p)); add(() => { const n = [2, 3, 5, 7], q = t * .9 % 4, i = Math.floor(q); for (let j = 0; j < n[i]; j++) { const r = q % 1 - j * .09; if (r > 0) { c.strokeStyle = `rgba(140,225,255,${.8 * (1 - r)})`; c.lineWidth = 2; c.beginPath(); c.arc(W * .78, H * .44, r * W * .7, 0, 7); c.stroke(); } } glow(W * .78, H * .44, 30, '170,230,255', 1); }); }, relic],
};
const taleShot = (k, i, text, d) => [{ d, fade: 1, snd: k === 'orage' && !i ? .1 : 0, mood: k, f(t, p) { TALES[k][i](t, p); cap(text(t)); } }];
// --- entrée en bourse : la cloche, le grand écran, les confettis ---
const bellShot = m => [{ d: 7.5, fade: 1, snd: t => t > 1.5 && t < 2.6 ? .25 : 0, mood: 'fete', f(t, p) {
  const still = calm.matches, z = Math.min(W, H * .95), gy = H * .8; c.fillStyle = lg(0, 0, 0, H, '#071a26', '#12384a', '#0a1f2b'); c.fillRect(0, 0, W, H);
  c.save(); for (let i = -7; i <= 7; i++) { c.fillStyle = lg(0, 0, 0, gy, 'rgba(120,190,210,.16)', 'rgba(120,190,210,.03)'); c.beginPath(); c.moveTo(W / 2 + i * W * .075, 0); c.lineTo(W / 2 + i * W * .075 + 3, 0); c.lineTo(W / 2 + i * W * .13 + 4, gy); c.lineTo(W / 2 + i * W * .13, gy); c.fill(); } c.restore();
  const sw = Math.min(W * .9, H * 1.1), sh = Math.min(H * .34, sw * .5), sx = (W - sw) / 2, sy = H * .235, y0 = sy + sh * .86, q = ease((t - 1.6) / 3.6); // écran
  add(() => glow(W / 2, sy + sh / 2, sw * .75, '60,170,200', .3)); c.fillStyle = '#03101a'; c.beginPath(); c.roundRect(sx - 5, sy - 5, sw + 10, sh + 10, 9); c.fill(); c.fillStyle = lg(0, sy, 0, sy + sh, '#0d3446', '#082230'); c.beginPath(); c.roundRect(sx, sy, sw, sh, 6); c.fill(); c.save(); c.clip();
  c.strokeStyle = 'rgba(150,215,230,.16)'; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(sx, sy + sh * i / 6); c.lineTo(sx + sw, sy + sh * i / 6); c.stroke(); } const P = i => [sx + sw * i / 40, y0 - sh * .5 * (Math.pow(i / 40, 1.5) + .07 * Math.sin(i * .9) + .04 * Math.sin(i * 2.3))], n = 2 + q * 38, L = []; for (let i = 0; i <= n; i++) L.push(P(i));
  c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineTo(L[L.length - 1][0], sy + sh); c.lineTo(sx, sy + sh); c.fillStyle = lg(0, sy, 0, sy + sh, 'rgba(90,235,190,.5)', 'rgba(90,235,190,0)'); c.fill(); c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = '#7ff0c8'; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); const E = L[L.length - 1]; add(() => glow(E[0], E[1], 16, '140,255,210', .9));
  const e = sh * .3; c.drawImage(emblem, sx + sw * .035, sy + sh * .09, e, e); c.fillStyle = '#eefaf8'; c.textAlign = 'left'; let f = sh * .17; c.font = `700 ${f}px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif`; const room = sw * .9 - e, w0 = c.measureText(G.s.brand.n).width; if (w0 > room) { f *= room / w0; c.font = `700 ${f}px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif`; } c.fillText(G.s.brand.n, sx + sw * .06 + e, sy + sh * .23); c.font = `600 ${sh * .11}px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif`; c.fillStyle = '#7ff0c8'; c.fillText(`+${fmt(Math.round(m * q))}`, sx + sw * .06 + e, sy + sh * .37); c.restore();
  c.fillStyle = lg(0, gy - H * .05, 0, H, '#2b4a57', '#0b1d26'); c.fillRect(0, gy, W, H - gy); c.fillStyle = 'rgba(190,235,245,.35)'; c.fillRect(0, gy, W, 1.5); c.save(); c.globalAlpha = .16; c.beginPath(); c.rect(0, gy, W, H - gy); c.clip(); add(() => glow(W / 2, gy, sw * .6, '110,240,210', .5)); c.restore();
  const bx = W * .5, by = H * .67, k = z * .09, a = still || t < 1.5 ? 0 : Math.sin((t - 1.5) * 8) * .42 * Math.exp(-(t - 1.5) * .55); // cloche
  c.strokeStyle = lg(0, by - k, 0, gy, '#d9c08a', '#6d5324'); c.lineWidth = k * .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - k * 1.25, gy); c.lineTo(bx - k * 1.05, by - k * .5); c.quadraticCurveTo(bx, by - k * 1.5, bx + k * 1.05, by - k * .5); c.lineTo(bx + k * 1.25, gy); c.stroke();
  c.save(); c.translate(bx, by - k * .92); c.rotate(a); const br = c.createLinearGradient(-k * .8, 0, k * .8, 0); ['#5f3f12', '#c8963a', '#ffe9ab', '#e0ae4e', '#8a5f1e', '#4a300d'].forEach((x, i) => br.addColorStop(i / 5, x)); c.fillStyle = '#5b3c12'; c.beginPath(); c.arc(-a * k * .4, k * 1.42, k * .15, 0, 7); c.fill(); c.fillStyle = br; c.beginPath(); c.moveTo(-k * .16, 0); c.bezierCurveTo(-k * .62, k * .1, -k * .42, k * .9, -k * .82, k * 1.22); c.quadraticCurveTo(0, k * 1.42, k * .82, k * 1.22); c.bezierCurveTo(k * .42, k * .9, k * .62, k * .1, k * .16, 0); c.fill(); c.strokeStyle = 'rgba(70,42,8,.55)'; c.lineWidth = k * .035; for (const v of [.42, .95]) { const u = v < .5 ? .47 : .6; c.beginPath(); c.moveTo(-k * u, k * v); c.quadraticCurveTo(0, k * (v + .1), k * u, k * v); c.stroke(); } c.restore(); if (t > 1.5 && t < 3.4) add(() => glow(bx, by, k * (1.4 + (t - 1.5) * 1.6), '255,220,140', .5 * (1 - (t - 1.5) / 1.9)));
  for (let i = 0; i < 17; i++) { const x = W * (i + .5) / 17 + TEX.hash(i, 3) * 8, h = z * (.13 + TEX.hash(i, 5) * .03), y = H * 1.0 + h * .1, up = t > 1.8 && i % 3 !== 1, hop = still || !up ? 0 : Math.abs(Math.sin(t * 5 + i)) * h * .08; c.fillStyle = '#04111a'; c.beginPath(); c.arc(x, y - h - hop, h * .17, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - h * .3, y - h * .82 - hop, h * .6, h, h * .22); c.fill(); if (up) { c.strokeStyle = '#04111a'; c.lineWidth = h * .13; c.beginPath(); c.moveTo(x - h * .22, y - h * .7 - hop); c.lineTo(x - h * .4, y - h * 1.24 - hop); c.moveTo(x + h * .22, y - h * .7 - hop); c.lineTo(x + h * .38, y - h * 1.28 - hop); c.stroke(); } }
  if (t > 1.7) for (let i = 0; i < 90; i++) { const q = still ? .4 : (t - 1.7) / 5 + TEX.hash(i, 8) * .5 - .25; if (q < 0) continue; const x = W * TEX.hash(i, 11) + Math.sin(t * 2 + i) * 9, y = -10 + q * H * (.8 + TEX.hash(i, 12) * .6), s = 3 + TEX.hash(i, 13) * 3; c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.scale(1, .35 + .65 * Math.abs(Math.sin(t * 5 + i))); c.fillStyle = ['#ff6a4d', '#ffd070', '#7ff0c8', '#eefaf8', '#62b8e8'][i % 5]; c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }
  cap('Entrée en bourse');
} }];
// --- vaisseau-arche ---
function arche(x, y, k, n, t, rot = 0, fl = 0) { // k = longueur ; n = sections assemblées
  c.save(); c.translate(x, y); c.rotate(rot); const h = k * 360 / 640;
  if (fl) { c.save(); c.translate(-k * .44, k * .053); c.rotate(Math.PI / 2 - .119); for (const e of [-.032, 0, .032]) flame(e * k, 0, k * .028, k * .32 * fl); c.restore(); }
  const f = calm.matches ? 0 : t * 1.9, i = Math.floor(f); if (n < 4) pic('nef' + n, -k / 2, -h / 2, k, h); else { pic('nef4' + i % 6, -k / 2, -h / 2, k, h); c.globalAlpha = f - i; pic('nef4' + (i + 1) % 6, -k / 2, -h / 2, k, h); c.globalAlpha = 1; }
  c.restore();
}
function yard(n, t, p) { orbitBg(p); const k = Math.min(W * .86, H * .6), a = Math.pow(Math.max(0, 1 - t / 3.4), 2); arche(W / 2, H * .4, k, n, t, -.14); if (a > .001) { const z = k * .3; pic('arche', W * .62 + a * W * .7, H * .4 - z * .7 - a * H * .15, z, z); } if (t > 3.4 && t < 4) add(() => glow(W * .55, H * .4, k * .4, '255,224,170', 1 - (t - 3.4) / .6)); }
const EXOCOL = { ocean: '120,220,240', roche: '255,180,130', terre: '150,230,220', glace: '200,235,255', foret: '170,240,170' };
function exoSky(w, x, y, R, t) { add(() => { glow(W * .1, H * .16, W * .7, '255,205,150', .5); glow(W * .1, H * .16, W * .1, '255,250,235', 1); glow(W * .26, H * .1, W * .05, '255,150,110', 1); glow(x, y, R * 1.35, EXOCOL[w.k], .4); }); disc(w.k, x, y, R); }
const sailShots = w => [
  { d: 6, fade: 1, snd: t => t > 2 ? .4 : .05, f(t, p) { orbitBg(p); const q = ease((t - 2) / 4); arche(mid(W * .45, W * .9, q), mid(H * .42, H * .24, q), Math.min(W * .86, H * .6) * mid(1, .5, q), 4, t, -.3, t > 2 ? 1 : 0); cap(t < 2.4 ? 'Mille passagers, une seule arche' : `En route pour ${w.n}`); } },
  { d: 5.6, fade: 1, snd: .25, f(t, p) { look(mid(1.15, 1, p), W / 2, H * .5); space(); const R = Math.min(W * .36, H * .24), x = W * mid(.8, .2, p), y = H * .36; rings(x, y, R, false); disc('sat', x, y, R); rings(x, y, R, true); arche(W * mid(.2, .62, ease(p)), H * .68, W * .66, 4, t, -.12, .7); cap('Dernier regard sur Saturne'); } },
  { d: 5, fade: 1, snd: .5, f(t, p) { look(1, W / 2, H / 2, 2); c.fillStyle = '#01050a'; c.fillRect(0, 0, W, H); const v = ease(t / 2.4); add(() => { for (let i = 0; i < 170; i++) { const a = TEX.hash(i, 97) * 6.283, q = (TEX.hash(i, 98) + t * (.12 + v * .7)) % 1, r = q * q * Math.hypot(W, H) * .6, l = 2 + v * q * 110; c.strokeStyle = `rgba(${i % 4 ? '190,225,255' : '255,220,190'},${q})`; c.lineWidth = .6 + q * 1.8; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r, H * .44 + Math.sin(a) * r); c.lineTo(W / 2 + Math.cos(a) * (r + l), H * .44 + Math.sin(a) * (r + l)); c.stroke(); } glow(W / 2, H * .44, W * .3 * (1 + v), '200,230,255', .7 * v); }); cap(`${w.al} années-lumière`); } }];
const helloShots = w => [
  { d: 6.4, fade: 1, snd: .2, f(t, p) { look(mid(1.2, 1, ease(p)), W / 2, H * .5); space(); exoSky(w, W * .62, H * .42, Math.min(W * .42, H * .27) * mid(.6, 1, ease(p)), t); arche(mid(-W * .3, W * .36, ease(t / 4.4)), H * .7, W * .62, 4, t, -.1, t < 3.4 ? .6 : 0); cap(t < 3.2 ? 'Après un très long voyage' : w.n); } },
  { d: 7.4, fade: 1, snd: t => t < 3 ? .3 : 0, clank: 3, f(t, p) { newLand(w, t, p, false); cap(t < 3 ? 'Première descente' : `Premiers pas sur ${w.n}`); } },
  { d: 7, fade: 1, f(t, p) { newLand(w, t, p, true); cap(t < 3.4 ? 'Quelques années plus tard' : 'Une nouvelle maison'); } }];
function newLand(w, t, p, town) { // paysage du nouveau monde, selon son climat
  const [s0, s1, s2, g0, g1, g2] = { ocean: ['#123a5c', '#4a9cb5', '#ffe0b0', '#7fb8a8', '#e2cf9c', '#2c5a56'], roche: ['#35213c', '#a8604f', '#ffcf9a', '#8a5a4a', '#b07a5c', '#3d2320'], terre: ['#173f5a', '#6aaab0', '#ffe4b8', '#5f8a6a', '#7fa35c', '#24402c'], glace: ['#152a4a', '#7fa9c9', '#f4ddd8', '#9dbccb', '#dfeef4', '#4a6d82'], foret: ['#1a3a4c', '#5fa08c', '#ffe6a8', '#3f7355', '#4f8a48', '#173322'] }[w.k];
  const gy = H * .72; look(mid(town ? 1.3 : 1.05, town ? 1 : 1.14, ease(p)), W * .5, H * .62, !town && t > 1.4 && t < 3 ? 2 : 0); c.fillStyle = lg(0, 0, 0, gy, s0, s1, s2); c.fillRect(-W, -H, W * 3, H * 3); for (const [x, y, r] of stars.slice(0, 50)) { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x * W, y * H * .3, r, r); }
  add(() => { glow(W * .26, gy - H * .14, W * .6, '255,225,170', .6); glow(W * .26, gy - H * .14, W * .09, '255,255,240', 1); glow(W * .46, gy - H * .2, W * .05, '255,150,110', 1); }); c.globalAlpha = .5; disc('lune', W * .8, H * .2, W * .1); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { c.globalAlpha = .6; c.drawImage(TEX.clouds[i], W * (i * .4 - .2) + t * 4, H * (.24 + i * .1), W * .8, W * .22); } c.globalAlpha = 1;
  [[2, .13, 3, g0, 0], [5, .08, 5, g1, .03], [9, .03, 8, g1, .1]].forEach(([s, h, f, col, dy], i) => { const y = gy + H * dy; c.fillStyle = lg(0, y - H * h, 0, i < 2 ? y + H * .06 : H, col, g2); c.beginPath(); c.moveTo(-5, H + 5); for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, y - H * h * (TEX.fbm(x / W * f + s * 7, s) * 1.6 - .3)); c.lineTo(W + 6, H + 5); c.fill(); if (i === 1 && w.k === 'ocean') { c.fillStyle = lg(0, y, 0, y + H * .06, '#6fc6cf', '#1f6d80'); c.fillRect(-5, y, W + 10, H * .055); } });
  if (w.k === 'foret' || w.k === 'terre' || w.k === 'ocean') for (let i = 0; i < 26; i++) { const x = TEX.hash(i, 101) * W, y = gy + H * (.07 + TEX.hash(i, 102) * .05), h = H * (.03 + TEX.hash(i, 103) * .05); const q = h * 1.9; c.fillStyle = 'rgba(10,20,24,.25)'; c.beginPath(); c.ellipse(x + q * .1, y, q * .3, q * .05, 0, 0, 7); c.fill(); pic(w.k === 'ocean' ? 'arbrev' : 'arbre', x - q / 2, y - q * .93, q, q); } else for (let i = 0; i < 5; i++) crystals(W * (.08 + i * .21), gy + H * .1, H * .05, w.k === 'glace' ? '150,220,255' : '255,180,130', 4, i * 5);
  const z = Math.min(H * .24, W * .5), a = town ? 0 : Math.pow(Math.max(0, 1 - t / 3), 2), x = W * (town ? .16 : .3), y = gy + H * .12; if (town) { const u = Math.min(W / 400, 1.6); [[.4, .13, 40], [.66, .11, 52], [.86, .15, 36], [.54, .19, 46]].forEach(([q, v, r], i) => { const X = W * q, Y = gy + H * v, R = r * u * ease((t - i * .3) / 1.2); add(() => glow(X, Y - R * .4, R * 1.8 + 1, '255,214,140', .5)); const o = R * 2.7; pic(i % 2 ? 'dome' : 'serre', X - o / 2, Y - o * (i % 2 ? .95 : .92), o, o); }); }
  if (a) flame(x, y - a * H - z * .05, z * .07, z * .4); pic('colon', x - z / 2, y - a * H - z * .95, z, z); if (!town && t > 1.6 && t < 5) smoke(x, y + 6, W * .3, 14, t, Math.min(.7, (5 - t) * .35));
  if (!town && t > 3.4) for (let i = 0; i < 3; i++) { const q = ease((t - 3.4 - i * .3) / 2.6), X = mid(x, W * (.55 + i * .16), q); astro(X, y + H * .02 + i * 5, H * .11, q < 1 ? t * 5 + i : null, q >= 1 && i !== 1 ? 1 : 0); } else if (town) for (let i = 0; i < 5; i++) astro(W * ((i * .19 + t * .012) % 1), y + H * .08 + i % 2 * 9, H * .055, t * 4 + i);
}
// --- télescope : une seule étoile baisse de lumière quand sa planète passe devant ---
function starShot(end) {
  const n = 9, good = Math.floor(Math.random() * n), P = Array.from({ length: n }, (_, i) => [(.18 + i % 3 * .32) + (Math.random() - .5) * .14, .24 + Math.floor(i / 3) * .17 + (Math.random() - .5) * .07, 7 + Math.random() * 7]), M = { t: 0, was: false, bad: {}, over: 0, good, P }, per = 2.8, lum = (i, t) => { const q = (t / per) % 1; return i === good && q < .2 ? 1 - .6 * Math.min(1, Math.sin(q / .2 * Math.PI) * 1.8) : 1; };
  const shot = { d: Infinity, play: 1, fade: 1, m: M, f(t) {
    const tap = down && !M.was && t > .6; M.was = down; if (tap && !M.over) { let b = -1, bd = W * .13; P.forEach(([x, y], i) => { const d = Math.hypot(ptr.x - x * W, ptr.y - y * H); if (d < bd && !M.bad[i]) { bd = d; b = i; } }); if (b === good) { M.over = 2; } else if (b >= 0) { M.bad[b] = 1; if (Object.keys(M.bad).length > 2) M.over = 1; } if (M.over) { M.end = t; shot.d = t + 3.4; tone(M.over > 1 ? 880 : 220, .4); end(M.over > 1); } }
    look(); space(1); c.globalAlpha = .35; c.fillStyle = lg(0, H * .1, W, H * .8, 'rgba(90,60,140,.5)', 'rgba(30,110,130,.3)', 'rgba(150,70,60,.35)'); c.fillRect(0, 0, W, H); c.globalAlpha = 1; const z = M.over > 1 ? ease((t - M.end) / 1.2) : 0;
    P.forEach(([x, y, r], i) => { const l = lum(i, t), on = i === good && z, X = mid(x * W, on ? W / 2 : x * W, z), Y = mid(y * H, on ? H * .4 : y * H, z), R = on ? mid(r, W * .16, z) : r; c.globalAlpha = i === good ? 1 : 1 - z * .8; add(() => { glow(X, Y, R * 5, i % 3 ? '255,215,160' : '170,210,255', .75 * l); glow(X, Y, R * 1.8, '255,255,245', l); }); if (on) { c.fillStyle = lg(X - R, Y, X + R, Y, '#fff6d8', '#ffd27a', '#e07a3a'); c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); c.fillStyle = '#050b10'; c.beginPath(); c.arc(X + mid(-R * 1.5, R * 1.5, ((t - M.end) / 3.4) % 1), Y + R * .15, R * .17, 0, 7); c.fill(); } c.globalAlpha = 1; if (M.bad[i]) { c.strokeStyle = '#ff7a5c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X - 11, Y - 11); c.lineTo(X + 11, Y + 11); c.moveTo(X + 11, Y - 11); c.lineTo(X - 11, Y + 11); c.stroke(); } });
    c.strokeStyle = 'rgba(160,220,230,.35)'; c.lineWidth = 1; c.beginPath(); c.arc(W / 2, H * .42, Math.min(W * .47, H * .32), 0, 7); c.moveTo(W / 2, H * .1); c.lineTo(W / 2, H * .13); c.stroke();
    cap(M.over > 1 ? 'Une planète passe devant son étoile' : M.over ? 'L’étoile a filé, réessayez' : 'Une étoile baisse de lumière\u00a0: touchez-la');
  } }; return shot;
}
// --- rover : toucher à droite pour avancer, à gauche pour reculer ---
const RLAND = {
  plaine: { sky: ['#3b2430', '#a65b44', '#efb084'], far: ['#b06a50', '#8d4a36', '#6d3425'], g: ['#c26a45', '#7d3a26', '#35130d'], h: x => 1.5 * Math.sin(x / 13) + .55 * Math.sin(x / 4.3 + 1), grip: 1, cave: 300, rock: '#8d4a34' },
  canyon: { sky: ['#2c1a2c', '#8c4438', '#f0a070'], far: ['#a4523c', '#7c3527', '#53211a'], g: ['#a94f34', '#672a1c', '#280d09'], h: x => 3.4 * Math.sin(x / 16) + 1.5 * Math.sin(x / 6.2 + 2) + .3 * Math.sin(x / 2.1), grip: 1.1, cave: 380, rock: '#6e2f20' },
  pole: { sky: ['#1d2340', '#6d6f96', '#f0c0b0'], far: ['#b7b6cc', '#8e92b0', '#6a6f92'], g: ['#e9f0f6', '#9db2c8', '#3f5670'], h: x => 2.1 * Math.sin(x / 15) + .8 * Math.sin(x / 5.3), grip: .6, cave: 400, rock: '#9fb4c6' },
  lune: { sky: ['#010306', '#03070b', '#0a1014'], far: ['#77797c', '#5a5c60', '#3f4145'], g: ['#a9abad', '#5d5f63', '#1c1d20'], h: x => { const q = ((x - 14) % 46 + 46) % 46 - 23, a = Math.abs(q); return 1.7 * Math.sin(x / 15) + .2 * Math.sin(x / 2.6) + (x < 20 ? 0 : a < 8 ? -2.6 * (1 - (a / 8) ** 2) + .9 * (a / 8) ** 4 : a < 14 ? .9 * (1 - (a - 8) / 6) ** 2 : 0); }, grip: .8, grav: 1.62, cave: 0, rock: '#77797d' },
  essai: { sky: ['#2d5a72', '#c98a6e', '#ffd39a'], far: ['#c9876a', '#a86a52', '#7f4d3d'], g: ['#c99a68', '#8a6040', '#3d2619'], h: x => 1.4 * Math.sin(x / 13) + .5 * Math.sin(x / 4.3 + 1), grip: 1, cave: 0, rock: '#8d6a4e' },
};
function roverShot(land) {
  const L = RLAND[land], h = x => L.h(x) * Math.min(1, Math.max(0, x) / 14), it = []; for (let i = 0; i < 17; i++) { const x = 18 + i * 25 + TEX.hash(i, land.length + 3) * 12; it.push({ x, k: land === 'pole' ? (i % 2 ? 'ice' : 's') : i % 5 === 3 ? 'ice' : 's' }); } for (let i = 1; i < 6; i++) it.push({ x: i * 80 + 4, k: 'sun' });
  const M = { t: 0, x: 3, y: 0, v: 0, vy: 0, air: false, bat: 100, s: 0, ice: 0, cave: 0, m: 0, over: 0, msg: '', mt: -9, a: 0, it }, G0 = L.grav || 3.7, moon = land === 'lune', note = (t, m) => { M.msg = m; M.mt = t; };
  const shot = { d: Infinity, play: 1, fade: 1, quit: 'Rentrer', mood: 'mars', m: M, snd: () => !M.over && down && M.bat > 0 ? .05 : 0, f(t) {
    let dt = Math.min(.1, t - M.t); M.t = t; const go = !M.over && t > .8 && down ? (ptr.x > W * .5 ? 1 : -1) : 0; M.go = go;
    if (!M.over && t > .8) for (; dt > 1e-6; dt -= .02) { const q = Math.min(.02, dt), sl = (h(M.x + .4) - h(M.x - .4)) / .8, n = Math.sqrt(1 + sl * sl);
      if (!M.air) M.v += (go * 7.5 * L.grip - G0 * 1.3 * sl / n) * q; M.v *= Math.exp(-(go ? .42 : L.grip < 1 ? .5 : 1.1) * q); M.v = Math.max(-6, Math.min(11, M.v)); const x = Math.max(1, M.x + M.v / (M.air ? 1 : n) * q); if (x === 1) M.v = 0;
      if (M.air) { M.vy -= G0 * q; M.y += M.vy * q; if (M.y <= h(x)) { const hit = M.v * sl - M.vy; M.air = false; if (hit > (moon ? 1.7 : 3)) { M.bat -= hit * (moon ? 2 : 1.4); bang(.2); if (hit > (moon ? 2.4 : 5)) note(t, moon ? 'Choc ! Ralentissez avant les cratères' : 'Aïe, doucement !'); } M.y = h(x); } } else { const vy = (h(x) - h(M.x)) / q; if (h(x) < M.y + M.vy * q - G0 * q * q - .004 && M.vy > .8) { M.air = true; M.y += M.vy * q; } else { M.vy = vy; M.y = h(x); } }
      M.x = x; M.bat -= (.8 + Math.abs(go) * 2.3) * q; M.m = Math.max(M.m, x - 3); }
    if (!M.air) M.a += (Math.atan((h(M.x + .8) - h(M.x - .8)) / 1.6) - M.a) * .35;
    if (!M.over) { for (const o of it) if (!o.got && Math.abs(o.x - M.x) < 1.3 && M.y - h(o.x) < 2.4) { o.got = t; if (o.k === 's') { M.s++; tone(740, .12); } else if (o.k === 'ice') { M.ice++; tone(990, .2); } else { M.bat = Math.min(100, M.bat + 24); tone(520, .25); note(t, 'Batterie rechargée'); } } if (L.cave && !M.cave && M.x > L.cave) { M.cave = 1; note(t, 'Une grotte ! Continuez'); tone(660, .5); } if (M.bat <= 0) { M.bat = 0; M.over = 1; shot.d = t + 2.6; } }
    // décor
    look(); const k = Math.min(W / 15, H / 20), cx = M.x + W * .12 / k, Y0 = H * .66, sy = Y0 + M.y * k * .55, X = x => W * .42 + (x - M.x) * k, Y = y => sy - y * k; c.fillStyle = lg(0, 0, 0, H * .7, ...L.sky); c.fillRect(0, 0, W, H); if (moon) { const R = W * .15; for (const [x, y, r, q] of stars) { c.fillStyle = q; c.fillRect(x * W, y * H * .62, r, r); } add(() => glow(W * .72, H * .43, R * 1.8, '110,200,230', .4)); c.drawImage(TEX.planet('earth'), W * .72 - R, H * .43 - R * .917, R * 2, R * .917); } if (land === 'pole') { for (const [x, y, r] of stars) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x * W, y * H * .4, r, r); } }
    add(() => { const col = land === 'essai' ? '255,226,170' : '170,210,235'; if (!moon) glow(W * .24, H * .34, W * .55, col, .5); glow(W * .2, H * .34, W * (moon ? .2 : .07), '255,255,250', 1); }); for (let i = 0; i < 3 && !moon; i++) { c.globalAlpha = .4; c.drawImage(TEX.clouds[i], ((W * (i * .5) - M.x * 2 + t * 4) % (W * 1.8) + W * 1.8) % (W * 1.8) - W * .8, H * (.14 + i * .08), W * .8, W * .22); } c.globalAlpha = 1;
    L.far.forEach((col, i) => { const q = [.08, .2, .42][i], base = H * [.52, .57, .63][i] + M.y * k * q * .5, am = H * [.17, .12, .08][i]; c.fillStyle = lg(0, base - am, 0, base + am, col, L.g[1]); c.beginPath(); c.moveTo(-5, H); for (let x = 0; x <= W + 8; x += 8) { const u = (x + M.x * k * q) / W * [2.4, 3.4, 5][i] + i * 17; let v = TEX.fbm(u, i * 3 + 1); if (land === 'canyon') v = Math.round(v * 7) / 7 * .7 + v * .3; c.lineTo(x, base - am * (v * 1.7 - .45)); } c.lineTo(W + 8, H); c.fill(); });
    const x0 = M.x - W * .45 / k, x1 = M.x + W * .62 / k; if (L.cave && x1 > L.cave - 4) { const u = X(L.cave + 7), v = Y(h(L.cave + 7)), r = k * 7; c.fillStyle = lg(u - r, v - r, u + r, v, L.far[1], L.g[2]); c.beginPath(); c.moveTo(u - r * 1.3, v + k * 2); for (let i = 0; i <= 14; i++) { const a = Math.PI * (1 + i / 14), q = r * (1 + TEX.hash(i, 104) * .3); c.lineTo(u + Math.cos(a) * q * 1.2, v + Math.sin(a) * q); } c.lineTo(u + r * 1.3, v + k * 2); c.fill(); c.fillStyle = '#080507'; c.beginPath(); c.ellipse(u, v + k * .6, r * .7, r * .74, 0, Math.PI, 0); c.fill(); crystals(u - r * .3, v + 3, k * 2.2, land === 'plaine' ? '255,170,120' : '130,220,255', 5); crystals(u + r * .34, v + 3, k * 1.7, land === 'plaine' ? '255,170,120' : '130,220,255', 4, 9); }
    c.fillStyle = lg(0, Y0 - k * 2, 0, H, ...L.g); c.beginPath(); c.moveTo(-5, H + 5); for (let u = x0; u <= x1 + .4; u += .35) c.lineTo(X(u), Y(h(u))); c.lineTo(W + 5, H + 5); c.fill(); c.strokeStyle = land === 'pole' ? 'rgba(255,255,255,.9)' : 'rgba(255,214,176,.6)'; c.lineWidth = 2; c.beginPath(); for (let u = x0; u <= x1 + .4; u += .35) c.lineTo(X(u), Y(h(u))); c.stroke();
    for (let j = 1; j < 5; j++) { c.strokeStyle = `rgba(20,8,8,${.16 - j * .02})`; c.lineWidth = 1.5; c.beginPath(); for (let u = x0; u <= x1 + 1; u += 1) c.lineTo(X(u), Y(h(u) * (1 - j * .14) - j * 1.3 - Math.sin(u * .7 + j) * .16)); c.stroke(); }
    for (let i = Math.floor(x0); i < x1 + 1; i++) { const q = TEX.hash(i, 105); if (q > .45) { const s = k * (.06 + TEX.hash(i, 106) ** 3 * .5), u = X(i + q), v = Y(h(i + q)); c.fillStyle = lg(u - s, v - s, u + s, v, L.g[0], L.rock, '#1c0d0b'); c.beginPath(); c.moveTo(u - s, v + 2); c.lineTo(u - s * .7, v - s * .6); c.lineTo(u, v - s); c.lineTo(u + s * .8, v - s * .4); c.lineTo(u + s, v + 2); c.fill(); } const d = 1 + TEX.hash(i, 107) * 8, u = X(i), v = Y(h(i) - d); c.fillStyle = q > .5 ? 'rgba(18,8,8,.28)' : 'rgba(255,225,200,.16)'; c.beginPath(); c.ellipse(u, v, k * (.1 + q * .3), k * .09, 0, 0, 7); c.fill(); }
    for (const o of it) { if (o.x < x0 - 2 || o.x > x1 + 2) continue; const u = X(o.x), v = Y(h(o.x)), g = o.got ? (t - o.got) * 2 : 0; if (o.k === 'sun') { c.strokeStyle = '#33484d'; c.lineWidth = 3; c.beginPath(); c.moveTo(u, v); c.lineTo(u, v - k * 1.5); c.stroke(); c.save(); c.translate(u, v - k * 1.7); c.rotate(-.35); c.fillStyle = o.got ? '#33484d' : lg(-k, 0, k, 0, '#6fc3dc', '#123f66'); c.fillRect(-k, -k * .14, k * 2, k * .28); c.restore(); if (!o.got) add(() => glow(u, v - k * 1.7, k * 1.4, '120,220,255', .5 + Math.sin(t * 3) * .15)); continue; } if (g >= 1) continue; c.save(); c.globalAlpha = 1 - g; if (o.k === 'ice') crystals(u, v - g * k * 3, k * .9, '130,220,255', 3, Math.round(o.x)); else { const s = k * .42, w = v - s * .7 - g * k * 3; add(() => glow(u, w, k * 1.2, '255,210,110', .55 + Math.sin(t * 4 + o.x) * .2)); c.fillStyle = lg(u - s, w - s, u + s, w + s, '#fff0b8', '#d3862e', '#6b2f14'); c.beginPath(); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283, q = s * (.75 + TEX.hash(j + Math.round(o.x), 108) * .4); c[j ? 'lineTo' : 'moveTo'](u + Math.cos(a) * q, w + Math.sin(a) * q); } c.fill(); } c.restore(); }
    // rover
    const rx = X(M.x), ry = Y(M.y), z = k * 3.4, sp = Math.abs(M.v); if (sp > 1.5 && !M.air) smoke(rx - Math.sign(M.v) * z * .42, ry + 3, z * .3 * Math.min(1, sp / 7), 7, t * 5, .4); c.fillStyle = 'rgba(16,6,6,.35)'; c.beginPath(); c.ellipse(rx, Y(h(M.x)) + 3, z * .42, z * .06, -M.a, 0, 7); c.fill(); c.save(); c.translate(rx, ry); c.rotate(-M.a); pic('rover', -z / 2, -z * .885 + Math.sin(M.x * 2.3) * Math.min(1, sp / 5) * 1.5, z, z);
    for (const e of [-.3, 0, .3]) { const r = z * .122; c.save(); c.translate(e * z, -z * .115); c.rotate(M.x / 1.1); pic('roue', -r, -r, r * 2, r * 2); c.restore(); } c.restore(); add(() => glow(rx + Math.cos(M.a) * z * .3, ry - z * .74 - Math.sin(M.a) * z * .3, z * .3, '140,230,245', .5));
    // instruments
    const bx = 16, by = H * .2; c.fillStyle = 'rgba(2,8,11,.6)'; c.beginPath(); c.roundRect(bx, by, W - 32, 48, 12); c.fill(); c.fillStyle = '#fff'; c.font = '600 14px "Barlow Condensed","Roboto Condensed",sans-serif'; c.textAlign = 'left'; c.fillText('Batterie', bx + 12, by + 18); c.fillStyle = '#4c6066'; c.fillRect(bx + 12, by + 27, W * .32, 9); c.fillStyle = M.bat > 30 ? '#37c08a' : '#ff6a4d'; c.fillRect(bx + 12, by + 27, W * .32 * M.bat / 100, 9); c.textAlign = 'center'; c.fillStyle = '#fff'; [[.52, M.s, 'roches'], [.68, M.ice, 'glace'], [.85, Math.round(M.m) + ' m', moon ? '★'.repeat(PILOT.cite.u.filter(u => M.m >= u).length) || `★ à ${PILOT.cite.u[0]} m` : 'distance']].forEach(([u, a, b]) => { c.font = '700 20px "Barlow Condensed","Roboto Condensed",sans-serif'; c.fillText(a, W * u, by + 21); c.font = '500 13px "Barlow Condensed","Roboto Condensed",sans-serif'; c.fillText(b, W * u, by + 38); });
    c.globalAlpha = .5; c.fillStyle = 'rgba(2,8,11,.7)'; for (const e of [-1, 1]) { const u = W * (.5 + e * .37), v = H * .8, on = go === e; c.globalAlpha = on ? .9 : .45; c.beginPath(); c.arc(u, v, 30, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#fff'; for (const e of [-1, 1]) { const u = W * (.5 + e * .37), v = H * .8; c.beginPath(); c.moveTo(u + e * 13, v); c.lineTo(u - e * 8, v - 12); c.lineTo(u - e * 8, v + 12); c.fill(); }
    cap(M.over ? 'Batterie vide, retour à la base' : t - M.mt < 2.2 ? M.msg : t < 4 ? 'Touchez à droite pour avancer' : t < 7 ? (moon ? 'Ralentissez avant les cratères' : 'Ramassez les roches brillantes') : '');
  } }; return shot;
}

// --- montages ---
const sceneAt = t => scene({ ...flight, t });
function launchShots(f) {
  const o = f.o, short = G.s.cine === 'court', L = [], pad = () => [W * .72, H - Math.max(90, H * .16) * .5], k = () => Math.min(H * .34, 300);
  const special = SATS[o.list[0][0]].kind, crew = o.team.length > 0; f.hand = o.R.re && G.s.tech.recup && G.s.pref.hand;
  if (crew && !short) L.push({ d: 4.6, fade: 1, cap: 'L’équipage monte à bord', f: (t, p) => boarding(f, t, p) });
  if (!short) L.push({ d: 3.4, fade: 1, cap: `${ROCKETS[f.id].n}, pleins terminés`, tele: [0, 0, 0, 0], f(t, p) { const [x, y] = pad(); look(2.6, x + 10, mid(y - 20, y - k() * .85, ease(p))); sceneAt(0); } });
  L.push({ d: 3, snd: t => t > 1.9 ? .45 : 0, tele: [0, 0, 0, 0], beep: [0, 1, 2], f(t, p) { const [x, y] = pad(); cap(String(Math.max(1, Math.ceil(3 - t)))); look(short ? 1.4 : mid(2.9, 2.3, p), x, y - 30, t > 2 ? (t - 2) * 5 : 0); sceneAt(t); } });
  if (!o.win) { L.push({ d: f.boom + 3, say: 'Décollage', snd: t => t < f.boom ? .7 : 0, boom: f.boom, tele: [0, 11, 0, 1900], f(t) { cap(t < 1.6 ? 'Décollage' : t > f.boom + .5 ? 'Perte du véhicule' : ''); look(t < 1 ? mid(1.5, 1, ease(t)) : 1, W * .6, H * .6, t < f.boom ? Math.max(1.2, 6 - t * 2) : Math.max(0, 15 - (t - f.boom) * 9)); sceneAt(3 + t); } }); if (crew) L.push({ d: 6, fade: 1, f: chute }); return L; }
  L.push({ d: short ? 3.2 : 4.6, snd: .8, say: 'Décollage', tele: [0, 14, 0, 2300], f(t) { cap(t < 1.8 ? 'Décollage' : ''); look(mid(1.5, 1, ease(t / 1.6)), W * .6, H * .65, Math.max(1, 7 - t * 2)); sceneAt(3 + t); } });
  if (!short) L.push({ d: 4, snd: .5, cap: 'Caméra embarquée', tele: [14, 62, 2300, 7600], f: (t, p) => onboard(f, t, p) });
  L.push({ d: short ? 2.4 : 3.6, snd: t => t < .7 ? .4 : .12, clank: .7, cap: 'Séparation des étages', tele: [66, 98, 7900, 9200], f: (t, p) => split(f, t, p) });
  // mode court : on entre dans le plan juste avant le contact
  const back = (d, touch, ok, f) => { const z = short ? touch - 2 : 0; L.push({ d: d - z, fade: 1, snd: t => t + z > .8 && t + z < touch ? .55 : 0, clank: ok ? touch - z : 0, boom: ok ? 0 : touch - z, f: (t, p) => f(t + z, (t + z) / d) }); };
  if (o.R.re && G.s.tech.recup) {
    if (f.hand) L.push(handShot(f.id, (ok, top) => { o.back = ok; o.perfect = top; o.hand = 1; }));
    else if (steely(f.id)) back(6.6, 4.2, o.back, (t, p) => capture('boost', t, p, o.back));
    else { back(6.4, 4, o.back, (t, p) => landZone(f, t, p, o.back)); if (twin(f.id) && o.back && !short) back(6.2, 4, true, (t, p) => barge(f, t, p, 6.2, true)); }
  }
  if (!short && !steely(f.id) && special !== 'crew') L.push({ d: 4, fade: 1, clank: 1, cap: 'Ouverture de la coiffe', tele: [140, 190, 16000, 24000], f: (t, p) => fairing(f, t, p) });
  if (G.thirsty(o)) L.push({ d: 6.8, fade: 1, clank: 2.8, f: (t, p) => refuel(t, p, false) });
  const orb = ORBITS[o.orb].n; if (special === 'mod' || special === 'cargo' || (special === 'crew' && G.s.pref.trip === 'sta')) L.push({ d: short ? 4.6 : 6, fade: 1, clank: 3.4, f: (t, p) => dock(f, t, p) });
  else if (special === 'plein') L.push({ d: 6.8, fade: 1, clank: 2.8, f: (t, p) => refuel(t, p, true) });
  else if (special === 'arche') L.push({ d: 6.4, fade: 1, clank: 3.4, f(t, p) { const n = G.s.exo.a; yard(t < 3.4 ? n : n + 1, t, p); cap(t < 3.4 ? `Section ${n + 1} de l’arche` : n > 2 ? 'L’arche est complète' : 'Section amarrée'); } });
  else if (special === 'crew' && G.s.pref.trip === 'sos' && G.s.sos) L.push(dockShot(G.s.sos.k, d => { o.dock = d; }));
  else if (o.orb === 'venus' || o.orb === 'titane') { L.push({ d: 5, fade: 1, f: (t, p) => flyby(o.orb, o.list[0][0], t, p) }); L.push({ d: 6.6, fade: 1, snd: .06, f: (t, p) => haze(o.orb, t, p, o.list[0][0]) }); }
  else if (o.orb === 'jup' || o.orb === 'sat') L.push({ d: 8, fade: 1, f: (t, p) => flyby(o.orb, o.list[0][0], t, p) });
  else if (o.orb !== 'aster') L.push({ d: short ? 3 : 4.6, fade: 1, cap: o.orb === 'lune' ? 'En vue de la Lune' : o.orb === 'mars' ? 'En vue de Mars' : orb[0].toUpperCase() + orb.slice(1), tele: { leo: [550, 550, 27300, 27300], meo: [20200, 20200, 13900, 13900], geo: [35786, 35786, 11100, 11100] }[o.orb], f: (t, p) => deploy(f, t, p) });
  if (['lune', 'mars', 'aster'].includes(o.orb)) L.push({ d: 6.6, fade: 1, snd: t => t < 3.8 ? .3 : 0, clank: 3.8, f: (t, p) => ground(o.orb, t, p, o.list[0][0]) });
  if (special === 'walk') L.push({ d: 6, fade: 1, f: (t, p) => moonwalk(f, t, p) });
  if (o.orb === 'mars' && G.s.col.pop && !short) L.push({ d: 6, fade: 1, f: colony });
  if (o.home) { if (!short) L.push({ d: 4.4, fade: 1, snd: .35, cap: 'Rentrée du vaisseau', tele: [95, 58, 26500, 13000], f: reentry }); back(7.6, 5, o.ship, (t, p) => capture('up', t, p, o.ship)); }
  return L;
}
const introShots = () => [
  { d: 4.6, fade: 1, cap: 'Cap Orbite', f(t, p) { look(mid(1.3, 1, ease(p)), W / 2, H * .6); space(); lens(W * mid(.1, .3, p), H * .3, ease(t / 2)); globe('earth', H * .66, Math.max(W, H * .62)); const x = mid(-.1, 1.05, p) * W; c.save(); c.translate(x, H * .5 - Math.sin(p * 3) * 30); c.rotate(-.25); pic('telecom', -34, -34, 68, 68); c.restore(); } },
  { d: 4.4, fade: 1, cap: 'Un atelier, une cuve, une seule fusée', f(t, p) { look(mid(1.9, 1.5, ease(p)), mid(W * .1, W * .62, ease(p)), H * .7); scene(null); } },
  { d: 4.2, cap: 'Votre premier pas de tir', f(t, p) { look(mid(2.4, 1, ease(p)), W * .72, mid(H * .72, H * .5, ease(p))); scene(null); } }];
const rollShots = id => [{ d: 6, fade: 1, snd: t => t > .6 && t < 2.6 ? .12 : 0, clank: .6, f(t, p) { cap(t > 2 ? `Nouvelle fusée : ${ROCKETS[id].n}` : ''); hangar(id, t, p); } }];

function play(f) { pho = null; amb(false); flight = { ...f, t: 0, i: 0, st: 0 }; flight.shots = f.make(flight); $('app').classList.add('fly'); music(flight.shots.reduce((a, s) => a + Math.min(12, s.d), 0)); cap(''); }
function nextShot() { flight.i++; flight.st = 0; cap(''); rumbleTo(0); if (flight.i >= flight.shots.length) endCine(); }
function endCine() { const f = flight; if (!f) return; rumbleTo(0); music(0); flight = null; pho = null; look(); cap(''); $('snap').hidden = true; amb(true); $('tele').textContent = ''; $('app').classList.remove('fly'); f.done(); }
function finish() { // vignette et grain communs à tous les plans
  c.setTransform(D, 0, 0, D, 0, 0); const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, 'rgba(2,10,14,0)'); v.addColorStop(1, 'rgba(2,10,14,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H); c.fillStyle = grain; c.globalAlpha = .55; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
}
function cine(dt) {
  if (!W) return; if (pho) { const s = flight.shots[flight.i]; time = pho.time + pho.t; quiet(() => s.f(pho.t, Math.min(1, pho.t / s.d))); finish(); return; }
  const q0 = flight.shots[flight.i], sk = q0.quit || 'Passer'; if ($('skip').textContent !== sk) $('skip').textContent = sk; $('snap').hidden = !!q0.play || flight.st < .5;
  const f = flight, s = f.shots[f.i], b = f.st, t = f.st += dt, hit = x => x && b < x && t >= x, p = Math.min(1, t / s.d); f.t += dt;
  if (s.cap) cap(s.cap); if (s.beep) for (const x of s.beep) if (b <= x && t > x) { tone(x === 2 ? 1040 : 780, .16); speak(['Trois', 'Deux', 'Un'][x]); }
  if (s.say && !b) speak(s.say);
  if (hit(s.boom)) bang(1); if (hit(s.clank)) bang(.25); rumbleTo(typeof s.snd === 'function' ? s.snd(t) : s.snd || 0);
  const q = s.tele, v0 = q && mid(q[2], q[3], p); $('tele').textContent = q ? `Altitude ${t0(mid(q[0], q[1], p))} km\nVitesse ${t0(Math.round(v0 / 10) * 10)} km/h` : '';
  s.f(t, p); finish();
  const nx = f.shots[f.i + 1], k = Math.max(s.fade ? 1 - t / .45 : 0, nx && nx.fade ? 1 - (s.d - t) / .3 : 0); if (k > 0) { c.fillStyle = `rgba(2,8,11,${Math.min(1, k)})`; c.fillRect(0, 0, W, H); }
  const bar = H * .075 * ease(f.t / .7); c.fillStyle = '#02080b'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
  if (t >= s.d) nextShot();
}
function launch(ok) {
  if (base.hold) return; const pl = G.plan(), bad = ok ? null : pl.ok && G.fault(.12);
  if (bad) { trouble = { bad, id: pl.r.id }; const c0 = G.repair(pl.r.id); tone(330, .3); return dialog(`<h2>Compte à rebours arrêté</h2><p><b>${bad.n}.</b> ${bad.d}</p><p class="p" style="margin:10px 0 14px">Réussite prévue : ${Math.round(pl.p * 100)} %. Si vous tentez le tir quand même : ${Math.round(Math.max(0, pl.p - bad.p) * 100)} %.</p>${btn('fixit', '', `Réparer et tirer, ${fmt(c0)}`, G.s.money < c0, 'big')}<div class="row" style="margin-top:8px">${btn('delay', '', 'Reporter de 2 jours, gratuit', 0, 'alt')}${btn('dare', '', 'Tenter quand même', 0, 'hot')}</div>`); }
  const o = G.roll(); G.malus = 0; if (!o) return; if (G.s.cine === 'base' && !(o.R.re && G.s.tech.recup && G.s.pref.hand) && !(G.s.pref.trip === 'sos' && G.s.sos && SATS[o.list[0][0]].kind === 'crew')) { tab = 'base'; $('main').scrollTop = 0; return base.launch(o); }
  if (o.win && ['lune', 'mars', 'jup', 'sat', 'venus', 'titane'].includes(o.orb)) TEX.planet(o.orb); play({ o, id: o.r.id, boom: 2.4 + Math.random() * 1.6, make: launchShots, done: () => landed(o) });
}
function landed(o) {
  const out = G.land(o); G.goals(); render(); store();
  dialog(`<h2>${o.win ? (o.dock !== undefined ? 'Sauvetage réussi' : o.list[0][0] === 'arche' ? 'L’arche grandit' : o.orb === 'aster' ? 'Forage lancé' : o.orb === 'jup' ? 'Jupiter est atteinte' : o.orb === 'sat' ? 'Saturne est atteinte' : o.orb === 'venus' ? 'Vénus est atteinte' : o.orb === 'titane' ? 'Titan est atteint' : o.list[0][0] === 'cite' ? 'La base lunaire est ouverte' : o.team.length && o.orb === 'leo' ? 'Équipage en orbite' : o.orb === 'mars' ? 'Mars est habitée' : o.orb === 'lune' ? 'Alunissage réussi' : 'Mise en orbite réussie') : 'La fusée a explosé'}</h2><ul>${out.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Continuer', 0, 'big')}`);
}
function intro() { play({ make: introShots, done() { G.s.seen.intro = 1; render(); store(); } }); }
function draw(dt = 0) { if (W && G.s && !flight) base.draw(dt); }
/* ---------- base vivante : l'accueil montre la vraie partie, de l'usine à la récupération ---------- */
const base = (() => {
  const K = 150, WH = 640, G0 = 528, X0 = -230, XW = 860, X = { hall: 60, tank: 122, pad: 174, tow: 206, coast: 252, cat: 312, ctow: 350, far: 143, quay: 240, bed: 226 }, BY = G0 + 78, PY = G0 - 9;
  const cam = { x: 200, y: 400, z: 1 }, pad = { id: '', p: 1 }, sg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const GONE = 7, TOUCH = 6.5, SLOT = 12.5, TAIL = 21, FK = .5, CYCLE = 320; // départ hors de l'écran ; contact et durée d'un passage à la tour
  let U = 1, bgs = [], key = '', shade = null, clock = 0, wait = null, act = [], pops = [], rum = 0, own = null, text = '';
  const B = { hold: null };
  B.push = (o, gain) => { wait = { o, id: o.r.id, gain }; }; // les tirs trop rapprochés : seul le dernier est montré, le journal les garde tous
  B.launch = o => { B.hold = wait = { o, id: o.r.id, gain: 0, s: G.s }; };
  const top = id => PY - K * SHAPES[id][1] / 166, hatch = id => top(id) + K * SHAPES[id][1] / 166 * .2, wide = id => K * WIDE[id];
  const load = f => 3.2 + (f.n - 1) * .5;
  function free(from) { let t = from; for (const f of [...act].sort((a, b) => a.t0 - b.t0)) for (const r of [f.b, f.v].sort((a, b) => a - b)) if (r && t < r + SLOT && r < t + SLOT) t = r + SLOT; for (const f of act) for (const r of [f.b, f.v]) if (r && t < r + SLOT && r < t + SLOT) return free(t + .5); return t; }
  function start(far) { // le tir en attente commence ; far = depuis le deuxième pas de tir
    const f = wait, o = f.o; wait = null; f.far = far; f.sats = o.list.flatMap(([k, n]) => Array(n).fill(k === 'rover' ? 'roverv' : k)).slice(0, 8); f.n = f.sats.length; f.t0 = clock; f.t1 = clock + (far ? 5 : load(f) + 3); f.boom = o.win ? 0 : 3; f.steel = steely(f.id);
    if (o.win && o.R.re && G.s.tech.recup) f.b = free(f.t1 + 13); if (f.b) act.push(f); if (o.home) f.v = free(f.t1 + 36); if (!f.b) act.push(f);
  }
  function step(dt) {
    const s = G.s; if (own !== s) { own = s; act = []; pops = []; wait = B.hold = null; pad.id = ''; }
    const rate = B.hold ? 1 : !speed || !$('dlg').hidden ? 0 : speed > 1 ? 1.5 : 1; dt *= rate; clock += dt;
    act = act.filter(f => clock < Math.max(f.t1 + 9, f.b ? f.b + TAIL : 0, f.v ? f.v + TAIL : 0));
    const busy = act.find(f => !f.far && clock < f.t1 + 4.5), last = Math.max(0, ...act.flatMap(f => [f.b || 0, f.v || 0]));
    const next = s.rockets.find(r => r.u === s.load.u), id = busy ? '' : wait ? wait.id : next ? next.id : '';
    if (!busy) {
      if (!pad.id && id) { pad.id = id; pad.p = pad.seen ? 0 : 1; } pad.seen = 1;
      if (pad.id !== id) { if (id || pad.p < 1) { pad.p -= dt / 2; if (pad.p <= 0) { pad.id = id; pad.p = 0; } } else pad.id = ''; } else if (pad.id) pad.p = Math.min(1, pad.p + dt / 3.4);
      if (wait && pad.id === wait.id && pad.p >= 1 && (B.hold || (last < clock + 40 && s.wx !== 'orage'))) {
        start(false); pad.id = ''; pad.p = 0;
      }
    }
    if (busy && wait && !B.hold && s.lvl.pas2 && s.wx !== 'orage' && last < clock + 40 && !act.some(f => f.far && clock < f.t1 + 9)) start(true);
    if (B.hold && act.includes(B.hold)) { // tir du joueur suivi depuis l'accueil
      const f = B.hold, t = clock - f.t1; for (let i = 0; i < 3; i++) if (t >= i - 3 && t - dt < i - 3) { tone(i > 1 ? 1040 : 780, .16); speak(['Trois', 'Deux', 'Un'][i]); } if (t >= 0 && t - dt < 0) speak('Décollage');
      if (t > (f.boom ? f.boom + 2.4 : GONE)) { B.hold = null; const m = s.money; if (f.s === s) { landed(f.o); if (s.money > m) pops.push({ x: 200, y: 300, m: '+' + fmt(s.money - m), t: 0 }); } }
    }
    for (const f of act) { const at = x => x && clock >= x && clock - dt < x, loud = tab === 'base'; if (f.gain > 0 && at(f.t1 + 10)) pops.push({ x: 200, y: 300, m: '+' + fmt(f.gain), t: 0 }); if (loud && f.boom && at(f.t1 + f.boom)) bang(f.s ? 1 : .3); for (const [r, ok] of [[f.b, f.o.back], [f.v, f.o.ship]]) if (r && at(r + TOUCH)) { if (loud) bang(ok ? .1 : .3); pops.push({ x: X.cat, y: G0 - 100, m: ok ? 'Récupéré' : 'Perdu', bad: !ok, t: 0 }); } }
    let v = 0; if (rate && tab === 'base') for (const f of act) { const t = clock - f.t1; if (t > -1 && t < GONE && !(f.boom && t > f.boom)) v = Math.max(v, (f.s ? .6 : .16) * (1 - sg(t, 3, GONE))); for (const r of [f.b, f.v]) if (r) { const q = clock - r; if (q > 3 && q < TOUCH) v = Math.max(v, .12 * sg(q, 3, 4)); } }
    if (v !== rum) rumbleTo(rum = v); return dt;
  }
  // les quatre heures : ciel, étoiles, astre [x, y, rayon, couleur, halo, portée, force], mer, voile des lointains, lumière ambiante
  const SKY = [
    { sky: ['#041820', '#0b2f3e', '#174a5c', '#7d6674', '#e88f6c', '#ffd49a'], stars: .8, sun: [270, G0 - 26, 17, '#fff3d0', '255,190,110', 190, .6], sea: ['#d98f73', '#3d7f8c', '#124a5a'], rim: 'rgba(255,214,170,.24)', mist: '#ffcf9c', streak: '#ffc7a0', amb: [255, 252, 250] },
    { sky: ['#1b5f9a', '#2f82ba', '#5ba6cf', '#93c8dc', '#c4e1e4', '#eef0df'], stars: 0, sun: [352, 292, 13, '#fffdf2', '255,246,214', 170, .4], sea: ['#a5d2d8', '#3797a6', '#11606f'], veil: ['#8fb3bd', .62], rim: 'rgba(255,248,226,.26)', mist: '#e4eeea', streak: '#ffffff', amb: [255, 255, 255] },
    { sky: ['#17183a', '#33275a', '#6d3a6c', '#c0556a', '#f28a54', '#ffc26a'], stars: .45, sun: [22, G0 - 44, 21, '#ffe3a8', '255,140,70', 260, .7], sea: ['#e08a62', '#6d5a80', '#26375e'], veil: ['#8a3f62', .2], rim: 'rgba(255,170,110,.32)', mist: '#ff9d6b', streak: '#ff9a78', amb: [255, 220, 206] },
    { sky: ['#050a22', '#0a1638', '#132650', '#1e3a68', '#34557f', '#54749a'], stars: 1, sun: [286, 334, 12, '#f6f4e6', '190,205,255', 130, .5], sea: ['#6f8cb4', '#24507c', '#0e2c50'], veil: ['#16264c', .5], rim: 'rgba(170,195,255,.16)', mist: '#6d8cc0', streak: '#9db4e6', amb: [104, 122, 178] },
  ];
  const veil = {};
  const nightly = ['aurore', 'comete', 'etoiles'];
  function hour() { const h = B.fix !== undefined ? B.fix : G.s.fx && nightly.includes(G.s.fx.k) ? 3 : (clock / CYCLE * 4) % 4, i = Math.floor(h), f = ease((h - i - .72) / .28), j = (i + 1) % 4, A = SKY[i].amb, Z = SKY[j].amb; return { i, j, f, amb: A.map((v, n) => mid(v, Z[n], f)), night: i === 3 ? 1 - f : i === 2 ? f : 0 }; }
  function light(now, lamps, x0, y0, k) { // carte de lumière : la nuit assombrit tout, sauf autour des projecteurs et des flammes
    if (Math.min(...now.amb) > 250) return; const w = Math.ceil(W / 5), h = Math.ceil(H / 5); shade = shade || document.createElement('canvas'); if (shade.width !== w || shade.height !== h) { shade.width = w; shade.height = h; } const g = shade.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgb(${now.amb.map(Math.round)})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.setTransform(k / 5, 0, 0, k / 5, (W / 2 - x0 * k) / 5, (H / 2 - y0 * k) / 5);
    for (const [x, y, r, col, a, sq = 1] of lamps) { if (a <= .01) continue; g.save(); g.translate(x, y); g.scale(1, sq); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.45, `rgba(${col},${a * .55})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(shade, 0, 0, W * D, H * D); c.restore();
  }
  const pales = [], pale = i => { if (!pales[i]) { const q = TEX.clouds[i], v = pales[i] = document.createElement('canvas'), g = v.getContext('2d'); v.width = q.width; v.height = q.height; g.drawImage(q, 0, 0); g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(0, 0, 0, v.height); l.addColorStop(0, 'rgba(255,255,255,.92)'); l.addColorStop(1, 'rgba(214,226,236,.8)'); g.fillStyle = l; g.fillRect(0, 0, v.width, v.height); } return pales[i]; }; // nuages blancs du plein jour
  // --- la vie au sol
  function person(x, y, k, col, ph = null, arm = 0, hat = '#fff') { // silhouette détaillée, pieds en (x, y) ; ph = phase de marche
    const s = ph === null ? 0 : Math.sin(ph) * k * .16, w = k * .13; c.lineCap = 'round'; c.fillStyle = 'rgba(8,10,14,.35)'; c.beginPath(); c.ellipse(x + k * .1, y, k * .3, k * .07, 0, 0, 7); c.fill();
    c.strokeStyle = '#1c2b38'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y - k * .46); c.lineTo(x - s - k * .03, y); c.moveTo(x, y - k * .46); c.lineTo(x + s + k * .03, y); c.stroke(); c.strokeStyle = col; c.lineWidth = w * .8; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(x + e * k * .1, y - k * .74); c.lineTo(x + e * k * (arm ? .24 : .15) - e * s * .5, y - k * (arm ? .98 : .45)); } c.stroke();
    c.fillStyle = col; c.beginPath(); c.roundRect(x - k * .12, y - k * .8, k * .24, k * .38, k * .06); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - k * .12, y - k * .62, k * .24, k * .045); c.fillStyle = '#d9a583'; c.beginPath(); c.arc(x, y - k * .9, k * .095, 0, 7); c.fill(); if (hat) { c.fillStyle = hat; c.beginPath(); c.arc(x, y - k * .92, k * .115, Math.PI, 0); c.fill(); }
  }
  const spr = (k, x, y, w, h, flip) => { if (!flip) return pic(k, x - w / 2, y, w, h); c.save(); c.translate(x, 0); c.scale(-1, 1); pic(k, -w / 2, y, w, h); c.restore(); };
  const shadow = (x, w, y = G0 + 1.5) => { c.fillStyle = 'rgba(8,10,14,.38)'; c.beginPath(); c.ellipse(x, y, w, 1.8, 0, 0, 7); c.fill(); };
  function wheels(k, x, w, flip, on = true) { shadow(x, w * .42); spr(k, x, G0 + 1.5 - w * .45, w, w / 2, flip); if (on) lampsOn.push([x + (flip ? -1 : 1) * w * .42, G0 - w * .09, flip ? -1 : 1]); }
  let lampsOn = [];
  function life(s, f0, up, roll, now) { // techniciens, camions-citernes, navette des astronautes, visiteurs
    const still = calm.matches, t = still ? 9 : clock, soon = act.find(f => !f.far && f.t1 - clock < 3.2 && clock < f.t1 + 5), crew = f0 && f0.o.team.length, T = t % 34, drive = p => mid(-34, X.tank - 34, ease(p));
    if (!crew) { if (T < 7) wheels('camion', drive(T / 7), 32, false); else if (T < 17) { wheels('camion', X.tank - 34, 32, false); c.strokeStyle = '#1b2a30'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X.tank - 44, G0 - 7); c.quadraticCurveTo(X.tank - 26, G0 + 5, X.tank - 9, G0 - 5); c.stroke(); person(X.tank - 19, G0 + 1, 8, '#f2762e', null, 0); } else if (T < 24) wheels('camion', drive(1 - (T - 17) / 7), 32, true); }
    else { const q = clock - f0.t0, l = load(f0), go = ease(q / 1.4), back = ease((q - l + .4) / 1.6), x = mid(mid(20, 138, go), 0, back); if (back < 1) wheels('navette', x, 36, back > 0); for (let i = 0; i < Math.min(3, f0.o.team.length + 1); i++) { const p = sg(q - 1.5 - i * .35, 0, 1.9); if (p > 0 && p < 1) person(mid(146, X.tow - 6, p), G0 + 1, 8.6, '#f4f6f6', q * 9 + i, 0, '#dfe9ec'); } }
    if (!soon && !still) { const L = [[88, 26, 1.1, '#f2762e', '#fff'], [152, 22, .8, '#f2c22e', '#2a7f9a'], [196, 18, 1.4, '#f2762e', '#f2c22e'], [40, 30, .9, '#2a9fb0', '#fff']]; L.slice(0, 2 + Math.min(2, s.lvl.usine)).forEach(([x, w, v, col, hat], i) => { const p = t * v * .16 + i * .37, k = Math.floor(p), q = p - k, walk = q < .6, a = TEX.hash(k, 90 + i) - .5, b = TEX.hash(k + 1, 90 + i) - .5, u = x + mid(a, b, ease(q / .6)) * w; person(u, G0 + 1.4, 8, col, walk ? t * 8 + i : null, !walk && k % 3 === 0 ? 1 : 0, hat); }); }
    else if (soon) for (let i = 0; i < 3; i++) person(26 + i * 6, G0 + 1.4, 8, ['#f2762e', '#f2c22e', '#2a9fb0'][i], null, clock > soon.t1 && Math.sin(clock * 7 + i) > 0 ? 1 : 0);
    const n = [0, 3, 5, 8, 11][s.lvl.visite] || 0, joy = up.length || (soon && clock > soon.t1 - 1); for (let i = 0; i < n; i++) { const x = 214 + (i * 7.3 % 27) + (i % 2), hop = joy && !still ? Math.abs(Math.sin(clock * 5 + i * 1.7)) * 1.6 : 0; person(x, G0 + 2 + (i % 3) * .8 - hop, i % 4 === 3 ? 5.6 : 7.4, ['#c8452f', '#2f7fa8', '#e0b13c', '#7a5aa8', '#3f9a6c', '#e8eef0'][i % 6], null, joy && i % 2 ? 1 : 0, i % 3 ? '' : '#e8d3a0'); }
    if (joy && n && !still) add(() => { for (let i = 0; i < 3; i++) if (TEX.hash(clock * 9 | 0, i + 40) > .8) glow(216 + TEX.hash(clock * 9 | 0, i + 50) * 26, G0 - 5, 7, '235,245,255', 1); });
  }
  function heaven(k, high, left, right) { // les événements du ciel se voient depuis la base
    const t = calm.matches ? 4 : time, w = right - left;
    if (k === 'aurore') { // dessinée en petit dix fois par seconde, puis agrandie : c'est un voile flou
      if (!veil.cv) { veil.cv = document.createElement('canvas'); veil.cv.width = 184; veil.cv.height = 100; veil.t = -9; } if (Math.abs(t - veil.t) > .1) { veil.t = t; const g = veil.cv.getContext('2d'); g.clearRect(0, 0, 184, 100); g.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 3; b++) for (let i = 0; i < 46; i++) { const p = i / 45, y = 48 + b * 17 + Math.sin(p * 7 + t * .22 + b * 2) * 10 + Math.sin(p * 17 - t * .3) * 3, h = 37 + 17 * Math.sin(p * 11 + t * .5 + b), a = (.2 + .24 * (.5 + .5 * Math.sin(p * 23 - t * .8 + b * 3))) * (b === 2 ? .6 : 1), l = g.createLinearGradient(0, y - h, 0, y + 4), q = ['70,255,110', '60,240,150', '190,110,235'][b]; l.addColorStop(0, `rgba(${b === 2 ? '255,90,170' : '60,190,160'},0)`); l.addColorStop(.55, `rgba(${q},${a * .6})`); l.addColorStop(.92, `rgba(${q},${a})`); l.addColorStop(1, `rgba(${q},0)`); g.fillStyle = l; g.fillRect(i * 4, y - h, 4, h + 4); } }
      add(() => c.drawImage(veil.cv, left - 5, high + 30, w + 10, 208)); }
    if (k === 'comete') { const p = calm.matches ? .4 : (t * .008) % 1, x = left + w * (.78 - p * .42), y = high + 112 + p * 40; add(() => { for (let j = 0; j < 2; j++) { c.save(); c.translate(x, y); c.rotate(-.42 - j * .16); const L = j ? 120 : 165, g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, j ? 'rgba(255,232,190,.55)' : 'rgba(130,205,255,.6)'); g.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -1.6); c.quadraticCurveTo(L * .5, -4 - j * 5, L, -8 - j * 9); c.lineTo(L, 7 + j * 5); c.quadraticCurveTo(L * .5, 4 + j * 3, 0, 1.6); c.fill(); c.restore(); } glow(x, y, 15, '190,230,255', .8); glow(x, y, 4, '255,255,255', 1); }); }
    if (k === 'etoiles' && !calm.matches) add(() => { for (let i = 0; i < 9; i++) { const q = t * .55 + i * .37, n = Math.floor(q), f = q - n; if (f > .3) continue; const x = left + TEX.hash(n, i) * w, y = high + 70 + TEX.hash(n, i + 20) * 150, d = f / .3, a = Math.sin(d * 3.14), g = c.createLinearGradient(x - d * 62, y + d * 27, x - d * 62 + 30, y + d * 27 - 13); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(170,205,255,0)'); c.strokeStyle = g; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - d * 62, y + d * 27); c.lineTo(x - d * 62 + 30, y + d * 27 - 13); c.stroke(); } });
  }
  function whales(t) { [[0, 1], [38, .6]].forEach(([d, z], i) => { const p = ((t * .05 + i * .06) % 1), x = X.coast + 150 - p * 90 + d, y = G0 + 66 + i * 5, up = Math.sin(p * 18.8 + i) * 5 * z; if (up < -1) return; c.save(); c.beginPath(); c.rect(x - 40, y - 40, 90, 41); c.clip(); c.fillStyle = lg(0, y - 11 * z, 0, y, '#5d7787', '#22343f'); c.beginPath(); c.moveTo(x - 24 * z, y + 2); c.bezierCurveTo(x - 20 * z, y - 7 * z - up, x + 2 * z, y - 9 * z - up, x + 15 * z, y - 1); c.quadraticCurveTo(x + 21 * z, y - 2 - up, x + 27 * z, y - 9 * z - up * .6); c.quadraticCurveTo(x + 27 * z, y - 3, x + 20 * z, y + 3); c.fill(); if (up > 3 * z) { c.strokeStyle = 'rgba(235,248,255,.75)'; c.lineWidth = 1; for (const e of [-3, -1, 1, 3]) { c.beginPath(); c.moveTo(x - 14 * z, y - 6 * z - up); c.quadraticCurveTo(x - 14 * z + e, y - 20 * z - up, x - 14 * z + e * 2.4, y - 15 * z - up); c.stroke(); } } c.restore(); c.strokeStyle = 'rgba(225,244,248,.55)'; c.lineWidth = .8; c.beginPath(); c.ellipse(x, y, 25 * z, 1.8, 0, 0, 3.14); c.stroke(); }); }
  function cat(t) { // la mascotte : elle marche, s'assoit, repart
    const q = t % 26, go = q < 9 || (q > 15 && q < 24), left = q > 15, x = q < 9 ? mid(84, 122, q / 9) : q < 15 ? 122 : mid(122, 84, Math.min(1, (q - 15) / 9)), y = G0 + 2, w = Math.sin(t * 11); c.save(); c.translate(x, y); c.scale(left ? -1 : 1, 1); c.strokeStyle = c.fillStyle = '#e08a3c'; c.lineCap = 'round'; c.lineWidth = 1.1;
    if (go) { c.beginPath(); c.ellipse(0, -3.6, 3.6, 1.6, 0, 0, 7); c.fill(); c.beginPath(); for (const [u, e] of [[-2.6, 1], [-1.8, -1], [2, 1], [2.8, -1]]) { c.moveTo(u, -3); c.lineTo(u + e * w * .9, 0); } c.moveTo(-3.4, -4); c.quadraticCurveTo(-6, -5, -5.6, -8 + w * .4); c.stroke(); c.translate(4, -5.6); } else { c.beginPath(); c.ellipse(0, -2.8, 2, 3, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-1.6, -.6); c.quadraticCurveTo(-5, 0, -5 + Math.sin(t * 2), -2.4); c.stroke(); c.translate(.8, -6.6); }
    c.beginPath(); c.arc(0, 0, 1.7, 0, 7); c.fill(); c.beginPath(); c.moveTo(-1.5, -.8); c.lineTo(-1.2, -2.9); c.lineTo(-.1, -1.5); c.moveTo(.2, -1.5); c.lineTo(1.3, -2.9); c.lineTo(1.5, -.8); c.fill(); c.fillStyle = '#fff3e0'; c.beginPath(); c.arc(1, .5, .7, 0, 7); c.fill(); c.restore();
  }
  function picket(t) { // piquet de grève devant l'atelier
    [[70, '#f2c22e'], [79, '#2a9fb0'], [89, '#f2762e'], [98, '#c94f6d'], [107, '#7fb04a']].forEach(([x, col], i) => { const h = calm.matches ? 0 : Math.abs(Math.sin(t * 2.6 + i)) * 1.4, y = G0 + 2 - h * .4; person(x, y, 11, col, null, 1, i % 2 ? '#fff' : '#f2c22e'); c.strokeStyle = '#6b4a2c'; c.lineWidth = .8; c.beginPath(); c.moveTo(x + 2.6, y - 10); c.lineTo(x + 2.6, y - 20 - h); c.stroke(); if (i % 2 === 0) { c.fillStyle = '#f6f2e6'; c.fillRect(x - 3.4, y - 25 - h, 12, 6.4); c.fillStyle = '#c23a24'; c.fillRect(x - 1.8, y - 23.4 - h, 8.8, 1.1); c.fillRect(x - 1.8, y - 21.2 - h, 6, 1.1); } });
  }
  function boat(s, now) { if (s.lvl.visite < 2) return; const u = X.coast + 124 + Math.sin(clock * .05) * 46, y = G0 + 46 + (calm.matches ? 0 : Math.sin(time * 1.1) * .8), left = Math.cos(clock * .05) < 0; c.save(); c.globalAlpha = .22; c.translate(0, y * 2 + 6); c.scale(1, -1); spr('bateau', u, y - 20, 58, 27, left); c.restore(); spr('bateau', u, y - 20, 58, 27, left); c.strokeStyle = 'rgba(235,248,250,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(u - 24, y + 1.4); c.quadraticCurveTo(u, y + 3.4, u + 26, y + 1); c.stroke(); lampsOn.push([u, y - 8, 0]); }
  // --- la grue du quai décharge l'étage récupéré, un porteur le ramène à l'usine
  const part = (f, ship, x, y, legs = 0) => { if (ship) { c.save(); c.translate(x, y - K * .21); rocket(f.id, 'up', 0, K * .759, K); c.restore(); } else for (const u of twin(f.id) && !f.steel ? [-9, 9] : [0]) booster(f.id, x + u, y, K, 0, legs, 0); };
  const JIB = 190, crane = () => { shadow(X.quay + 2, 14); const i = img.grue, n = i && i.naturalWidth; if (!n || !i.complete) return; for (const [u, v, w, h] of [[.28, .03, .66, .22], [.43, .25, .14, .73]]) c.drawImage(i, u * n, v * n, w * n, h * n, X.quay + JIB * (u - .5), G0 + 1 + JIB * (v - .962), JIB * w, JIB * h); }; // flèche et mât seulement : le reste de l'image est vide
  function haul(f, q, ship) { // après la récupération
    const legs = !f.steel && !ship, y0 = legs ? deck() - 7 : deck() - 6, up = ease((q - 9.7) / 1.7), across = ease((q - 11.3) / 1.9), down = ease((q - 13) / 1.3), x = mid(X.cat, X.bed, across), y = mid(mid(y0, G0 - 26, up), G0 - 10, down), h = K * (ship ? .42 : steely(f.id) ? .7 : .72), top = y - h;
    if (q > 11.8 && q < 14.4) { shadow(X.bed, 22); pic('porteur', X.bed - 24, G0 - 13, 48, 17); } const jy = G0 - JIB * .806; c.strokeStyle = '#26363c'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 1, jy); c.lineTo(x - 1, top - 5); c.moveTo(x + 1, jy); c.lineTo(x + 1, top - 5); c.moveTo(x, top - 6); c.lineTo(x - 5, top + 3); c.moveTo(x, top - 6); c.lineTo(x + 5, top + 3); c.stroke(); c.fillStyle = ACCENT(); c.fillRect(x - 3.5, top - 8, 7, 3); c.fillStyle = '#2b3a40'; c.fillRect(x - 5, jy - 2, 10, 3.4); part(f, ship, x, y, legs ? 1 - up : 0);
  }
  function homeward(f, q, ship) { const p = ease((q - 14.4) / 6.2), x = mid(X.bed, X.hall, p); shadow(x, 24); pic('porteur', x - 24, G0 - 13, 48, 17); part(f, ship, x, G0 - 10); if (!calm.matches && p < 1) add(() => { if (Math.sin(clock * 9) > 0) glow(x - 23, G0 - 8, 7, '255,170,50', .9); }); }
  const sil = (part, id, x, y, rot = 0, piv = 0) => { c.save(); c.translate(x, y - piv); c.rotate(rot); rocket(id, part, 0, piv, K); c.restore(); };
  function backdrop(n) { // tout ce qui ne bouge pas, dessiné une fois par heure, par site et par taille d'écran
    const z = Math.min(3, W / 400 * D * 1.15), k = [z.toFixed(2), G.s.site].join(); if (k !== key) { key = k; bgs = []; } const old = bgs.find(q => q.n === n); if (old) return old.cv;
    const S = SKY[n], L = TEX.LAND[G.s.site] || TEX.LAND.cap, bg = document.createElement('canvas'); bg.width = XW * z; bg.height = WH * z; bgs = [...bgs.slice(-1), { n, cv: bg }]; const g = bg.getContext('2d'); g.scale(z, z); g.translate(-X0, 0);
    const l = (y, h, ...q) => { const r = g.createLinearGradient(0, y, 0, y + h); q.forEach((k, i) => r.addColorStop(i / (q.length - 1), k)); return r; }, R = X0 + XW, yG = G0;
    g.fillStyle = l(60, yG - 60, ...S.sky); g.fillRect(X0, 0, XW, WH); const [sx, sy, sr, sc, halo, hr, ha] = S.sun, lite = f => { g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = 'source-over'; }, ball = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.4, `rgba(${col},${a * .35})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    if (S.stars) { for (let i = 0; i < 420; i++) { g.globalAlpha = S.stars * (.3 + TEX.hash(i, 3) * .7); g.fillStyle = ['#fff', '#cfe0ff', '#ffe6c8'][i % 3]; const r = .4 + TEX.hash(i, 4) ** 3 * 1.3; g.fillRect(X0 + TEX.hash(i, 1) * XW, TEX.hash(i, 2) * yG * (n === 3 ? .8 : .62), r, r); } g.globalAlpha = 1; }
    if (n === 3) lite(() => { for (let i = 0; i < 70; i++) { const p = i / 70, x = X0 + p * XW * 1.05, y = 330 - p * 300 + (TEX.hash(i, 61) - .5) * 46; ball(x, y, 26 + TEX.hash(i, 62) * 40, i % 3 ? '120,140,210' : '190,150,190', .05); } for (let i = 0; i < 500; i++) { const p = TEX.hash(i, 63), q = (TEX.hash(i, 64) + TEX.hash(i, 65) + TEX.hash(i, 66) - 1.5) * 70; g.fillStyle = `rgba(230,236,255,${.2 + TEX.hash(i, 67) * .5})`; g.fillRect(X0 + p * XW, 330 - p * 290 + q, .6, .6); } }); // Voie lactée
    lite(() => ball(sx, sy, hr, halo, ha)); g.fillStyle = sc; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    if (n === 3) { g.save(); g.clip(); for (const [u, v, q] of [[-4, -3, 4], [3, 2, 5], [-2, 5, 3], [5, -5, 2.5]]) { g.fillStyle = 'rgba(120,130,160,.35)'; g.beginPath(); g.ellipse(sx + u, sy + v, q, q * .8, .4, 0, 7); g.fill(); } g.restore(); }
    for (let i = 0; i < 16; i++) { const y = yG - 20 - TEX.hash(i, 71) * 210, x = X0 + TEX.hash(i, 72) * XW, w = 60 + TEX.hash(i, 73) * 170; g.globalAlpha = .1 + TEX.hash(i, 74) * .16; g.fillStyle = S.streak; g.beginPath(); g.ellipse(x, y, w, 1.2 + TEX.hash(i, 75) * 3, 0, 0, 7); g.fill(); } g.globalAlpha = 1; // voiles de nuages lointains
    L.r.forEach(([h, f, a, b], i) => { h *= .75; const y = x => yG + 7 - h * (.2 + .95 * TEX.fbm(x / 400 * 4 * f + i * 31 + 40, i * 9, 5)) * (i ? sg(-x, -290, -225) : 1); g.fillStyle = l(yG - h, h, a, b); g.beginPath(); g.moveTo(X0, yG + 24); for (let x = X0; x <= R; x += 2) g.lineTo(x, y(x)); g.lineTo(R, yG + 24); g.fill(); if (S.veil) { g.globalAlpha = S.veil[1] * (1 - i * .3); g.fillStyle = S.veil[0]; g.fill(); g.globalAlpha = 1; }
      g.lineWidth = .7; for (let x = X0; x < R; x += 3) { const d = y(x + 2) - y(x - 2), v = y(x); g.strokeStyle = d > 0 ? 'rgba(24,16,30,.17)' : S.rim; g.beginPath(); g.moveTo(x, v); g.lineTo(x + d * 2 + TEX.hash(x + 999 | 0, i) * 4, Math.min(yG + 8, v + 3 + TEX.hash(x + 999 | 0, i + 5) * h * .4)); g.stroke(); } });
    g.globalAlpha = .5; g.fillStyle = l(yG - 46, 56, S.mist + '00', S.mist); g.fillRect(X0, yG - 46, XW, 56); g.globalAlpha = 1; // brume au ras du sol
    const sea = yG + 14; g.fillStyle = l(sea - 4, 60, ...S.sea); g.fillRect(X.coast - 40, sea - 4, 500, WH); g.fillStyle = l(sea + 14, WH - sea, 'rgba(10,60,76,.2)', '#06222c'); g.fillRect(X.coast - 40, sea + 14, 500, WH);
    g.beginPath(); g.moveTo(X0, yG); g.lineTo(X.coast - 8, yG); g.quadraticCurveTo(X.coast + 4, yG + 4, X.coast + 2, yG + 18); for (let y = yG + 18; y < WH + 8; y += 7) g.lineTo(X.coast + (y - yG) * .09 + (TEX.hash(y | 0, 8) - .5) * 5, y); g.lineTo(X0, WH + 8); g.closePath(); g.save(); g.fillStyle = l(yG, WH - yG, ...L.g); g.fill(); g.clip();
    for (let i = 0; i < 8; i++) { g.strokeStyle = `rgba(10,8,8,${.22 - i * .015})`; g.lineWidth = 1.4; g.beginPath(); for (let x = X0; x < 290; x += 5) g.lineTo(x, yG + 14 + i * 15 + TEX.fbm(x / 60 + 9, i * 3) * 10); g.stroke(); } for (let i = 0; i < 180; i++) { g.fillStyle = i % 3 ? 'rgba(20,10,10,.3)' : 'rgba(255,220,190,.13)'; g.beginPath(); g.ellipse(X0 + TEX.hash(i, 21) * 520, yG + 8 + TEX.hash(i, 22) * (WH - yG), 1 + TEX.hash(i, 23) * 3, .8 + TEX.hash(i, 24) * 1.6, i, 0, 7); g.fill(); }
    g.fillStyle = l(yG, 7, S.rim.replace(/[\d.]+\)$/, '.5)'), S.rim.replace(/[\d.]+\)$/, '0)')); g.fillRect(X0, yG, 500, 7);
    const by = BY; g.fillStyle = '#0d1a20'; g.beginPath(); g.roundRect(148, by - 26, X.tow - 136, 36, 5); g.roundRect(X.tow - 11, yG - 1, 22, by - yG + 10, 3); g.fill(); g.fillStyle = l(by - 26, 34, '#33464d', '#16262c'); g.beginPath(); g.roundRect(150, by - 24, X.tow - 141, 32, 4); g.roundRect(X.tow - 9, yG - 1, 18, by - yG + 8, 2); g.fill();
    g.fillStyle = '#ffe2ac'; for (let x = 160; x < X.tow - 14; x += 14) g.fillRect(x, by - 23, 6, 1.4); g.strokeStyle = '#7d8f94'; g.lineWidth = .8; for (const e of [-7, 7]) { g.beginPath(); g.moveTo(X.tow + e, yG); g.lineTo(X.tow + e, by + 6); g.stroke(); }
    for (const [x, col, q] of [[X.tank - 8, '#d5361c', 0], [X.tank + 12, '#1d8496', 5]]) { g.lineCap = 'round'; for (const [w, k] of [[4.2, '#101a1e'], [2.6, col]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(x, yG - 2); g.lineTo(x, yG + 9 + q); g.lineTo(X.pad + 5 - q * 2, yG + 9 + q); g.lineTo(X.pad + 5 - q * 2, yG - 4); g.stroke(); } }
    g.restore(); for (const [k, x, z] of [['usine1', -70, 60], ['usine', -122, 52], ['usine', -186, 66]]) if (img[k].complete) { g.fillStyle = 'rgba(10,10,14,.35)'; g.beginPath(); g.ellipse(x + 4, yG + 1.5, z * .56, 3, 0, 0, 7); g.fill(); g.drawImage(img[k], x - z / 2, yG + 1 - z * .9, z, z); }
    g.save(); g.scale(1 / z, 1 / z); g.globalAlpha = .7; g.translate(X0 * z, 0); g.fillStyle = g.createPattern(TEX.grain, 'repeat'); g.fillRect(0, 0, bg.width, bg.height); g.restore(); return bg;
  }
  function crate(k, p, id) { // un satellite : atelier, tapis, ascenseur, passerelle, soute
    const y1 = hatch(id) + 14, L = [[36, BY], [X.tow, BY], [X.tow, y1], [X.pad + 4, y1]], l = [170, BY - y1, 28]; let d = p * (l[0] + l[1] + l[2]), j = 0; while (j < 2 && d > l[j]) d -= l[j++];
    const q = Math.min(1, d / l[j]), x = mid(L[j][0], L[j + 1][0], q), y = mid(L[j][1], L[j + 1][1], q), z = 21 * (j === 2 ? 1 - q * .75 : 1); if (j) { c.fillStyle = ACCENT(); c.fillRect(x - 8, y, 16, 1.6); } else { c.fillStyle = '#e8efee'; c.fillRect(x - 7, y - 1.5, 14, 2); } pic(k, x - z / 2, y - z * .82, z, z); return [x, y];
  }
  function label(x, y, a, b, p = 0, col = '#ff9a5c') {
    if ((y - cam.y) * U * cam.z + H / 2 < 74) return; c.save(); c.translate(x, y); const z = Math.max(1, 1 / U); c.scale(z, z); c.font = '700 12px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif'; const w = Math.max(46, c.measureText(a + (b ? '  ' + b : '')).width + 12); c.fillStyle = 'rgba(8,30,38,.8)'; c.beginPath(); c.roundRect(-w / 2, -12, w, p ? 22 : 18, 4); c.fill(); c.fillStyle = '#d6e6e6'; c.textAlign = b ? 'left' : 'center'; c.fillText(a, b ? -w / 2 + 6 : 0, 1); if (b) { c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(b, w / 2 - 6, 1); }
    if (p) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-w / 2 + 6, 5, w - 12, 2); c.fillStyle = col; c.fillRect(-w / 2 + 6, 5, (w - 12) * Math.min(1, p), 2); } c.restore();
  }
  const rise = t => { const a = Math.max(0, t - .4); return { x: X.pad + Math.max(0, a - 1.5) ** 2 * 1.5, y: PY - 7 * a * a - 1.3 * a ** 3, r: ease((a - 1.5) / 4) * .16 }; };
  const puff = (i, x, y, z, a) => { if (a > 0) { c.globalAlpha = a; c.drawImage(TEX.puffs[i % 4], x - z / 2, y - z / 2, z, z); } };
  const burst = (x, y, e, k) => { c.save(); c.translate(x, y); c.scale(.5, .5); const w = W, h = H; W = H = 0; blast(0, 0, e, k); W = w; H = h; c.restore(); };
  function climb(f, t) { // la fusée monte, sort par le haut de l'écran et ne laisse que sa traînée
    if (t < 9) smoke(X.pad, G0 + 1, 30 + Math.min(3, t) * 16, 20, t * 1.2, Math.max(0, 1 - t / 8)); const end = f.boom || GONE;
    if (!calm.matches) for (let i = 1, a = .3; i < 46; i++) { for (let j = 0; j < 3; j++) a -= (7 * a * a + 1.3 * a ** 3 - i * 9) / (14 * a + 3.9 * a * a); const b = a + .4, e = t - b; if (e < 0 || b > end) break; const q = rise(b), z = 13 + e * 8; puff(i, q.x + Math.sin(i * 3) * 2 + e * 1.5, q.y + 4, z, .5 * (1 - e / 5)); } c.globalAlpha = 1;
    const a = rise(f.boom ? Math.min(t, f.boom) : t); if (f.boom && t > f.boom) return burst(a.x, a.y - K * .45, t - f.boom, 150); if (t > GONE + 1) return;
    c.save(); c.translate(a.x, a.y - K * .4); c.rotate(a.r); flame(0, K * .4, wide(f.id), 34 + t * 6); c.restore(); sil('full', f.id, a.x, a.y, a.r, K * .4);
  }
  const deck = () => G0 + 20 + (calm.matches ? 0 : Math.sin(time * 1.4) * .6);
  function catcher2(q) { const L = X.ctow - 8 - (X.cat - 12), low = q.low * 32; return (front) => { const off = (front ? 6 : -6) * (1 - q.shut); c.save(); c.translate(X.cat - 12, q.y + off + low); c.globalAlpha = front ? 1 : .8; pic('poutre', 0, front ? -1 : -5, L, front ? 8 : 6); if (front) { c.fillStyle = ACCENT(); c.fillRect(-1, 0, 3, 5); } c.restore(); }; }
  function home(f, q, ship) { // retour d'un étage : il descend du ciel, puis la barge l'emmène
    const good = ship ? f.o.ship : f.o.back, p = sg(q, 0, TOUCH), dk = deck(), on = q < TOUCH, legs = !f.steel && !ship, off = ease((q - 11.8) / 3) * 340, come = legs ? ease(q / 4) : ease((q - 6.4) / 1.8), bx = X.cat - 2 + (1 - come) * 330 + (good || legs ? off : 0);
    const e = 1 - (1 - p) ** 1.9, near = ease((q - TOUCH + 1.7) / 1.5), arms = legs ? null : catcher2({ shut: ease((q - TOUCH + 1) / .9) * (good ? 1 - ease((q - 9.3) / .4) : .5), y: ship ? G0 - 20 - K * .42 : G0 - 20 - K * .455, low: good ? ease((q - 8.4) / 1) * (1 - ease((q - 10.4) / 1)) : 0 });
    const held = good && q >= 9.7; if (arms && q < SLOT) arms(false); if (legs || good) pic('barge', bx - 62, dk - 30, 124, 124 * 160 / 460); const floor = legs ? dk - 7 : G0 - 20;
    if (held) haul(f, q, ship);
    else if (!on && !good) burst(X.cat, floor - K * .2, q - TOUCH, 130);
    else if (ship) { const flip = ease((p - .56) / .24), low = ease((q - 8.4) / 1), y = on ? mid(-60, floor, e) : mid(floor, dk - 6, low), cy = y - K * .21, x = X.cat + (1 - p) * 34 - (on ? Math.sin(p * 9) * 2 * (1 - flip) : 0), hot = 1 - sg(q, 1.6, 3.4); if (near > 0) smoke(X.cat, G0 - 6, 26 * near, 12, time, on ? .8 : Math.max(0, .8 - (q - TOUCH) * .8)); c.save(); c.translate(x, cy); c.rotate(1.45 * (1 - flip) + (good || p < .8 ? 0 : (p - .8) * 1.5)); if (hot > 0) add(() => glow(0, 8, 50, '255,120,70', .8 * hot)); if (on && p > .54) flame(0, K * .205, wide(f.id) * .7, 24); rocket(f.id, 'up', 0, K * .759, K); c.restore(); }
    else {
      const two = legs && twin(f.id), L = two ? [-20, 16] : [0]; L.forEach((u, i) => { const w = Math.max(0, q - i * .35), pp = sg(w, 0, TOUCH), ee = 1 - (1 - pp) ** 1.9, fly = w < TOUCH, low = f.steel ? ease((q - 8.4) / 1) : 0, y = fly ? mid(-60, floor, ee) : mid(floor, dk - 6, low), x = X.cat + u - (1 - pp) ** 2 * (60 - i * 90);
        if (near > 0) smoke(X.cat + u, floor + 5, 26 * near, 10, time + i, fly ? .8 : Math.max(0, .8 - (q - TOUCH) * .8)); booster(f.id, x, y, K, (i ? .12 : -.12) * (1 - pp) + (good ? 0 : ease((pp - .7) / .3) * .3), legs ? ease((pp - .78) / .16) : 0, fly && pp > .5 ? (near > 0 ? .17 : .12) : 0); });
    }
    if (arms && q < SLOT) arms(true);
  }
  B.hit = (x, y) => { const u = (x - W / 2) / (U * cam.z) + cam.x, v = (y - H / 2) / (U * cam.z) + cam.y; return v > G0 + 14 && u < 230 ? 'usine' : u < 104 && v > G0 - 200 ? 'usine' : u < 146 && v > G0 - 44 ? 'fuel' : u < 236 && v > G0 - 170 ? 'tir' : v < G0 - 165 ? 'orbite' : ''; };
  // --- la station et la ville martienne, vivantes, quand on les gère
  let flying = false, T2 = 0;
  function far(dt) {
    const s = G.s, sta = tab === 'orbite' && osub === 'sta' && s.sta.m.coeur, col = tab === 'orbite' && osub === 'col' && s.st.sat.mars, dep = tab === 'orbite' && osub === 'sat' && s.tech.ravit, big = tab === 'labo' && sub === 'gp'; flying = !!(sta || col || dep || big) && !calm.matches; if (!sta && !col && !dep && !big) return false;
    if (speed && !calm.matches) T2 += dt; const t = calm.matches ? 12 : T2, keep = hush; hush = true; try { if (big) { const k = view2(), g = s.gp[k] || { n: 0, left: 0 }; look(); GP[k](g.n, g.left ? Math.max(.06, 1 - g.left / PROJ[k].days) : 0, t); say2(g.left ? `${PROJ[k].n} : travaux en cours, ${g.left} j` : g.n ? PROJ[k].n : `${PROJ[k].n}, à construire`); } else if (sta) station(t); else if (col) mars(t); else depot(t); } finally { hush = keep; } c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = lg(0, 0, 0, 74, 'rgba(4,22,28,.6)', 'rgba(4,22,28,0)'); c.fillRect(0, 0, W, 74); return true;
  }
  const jet = (x, y, r, a) => { if (a > .02) add(() => glow(x, y, r, '200,230,255', a * (.35 + .4 * Math.abs(Math.sin(time * 14))))); };
  function station(t) {
    const s = G.s; look(); space(); globe('earth', H * .84, Math.max(W * 1.15, H * 1.1)); lens(W * .9, H * .2, .6); const [k, x, y] = frame(), sw = Math.sin(t * .3) * .02; c.save(); c.translate(0, H * .05); drawStation(x, y, k, s.sta.m, sw);
    const n = Math.floor(t / 30), q = t % 30, what = n % 2 ? 'cargo' : 'capsule', low = Object.keys(G.grid()).map(i => cell(+i)).sort((a, b) => b[1] - a[1])[0] || [0, 0], tx = x + low[0] * k, ty = y + (low[1] + .74) * k, a = q < 8 ? (1 - ease(q / 8)) : q > 21 ? ease((q - 21) / 8) ** 1.5 : 0, side = n % 4 < 2 ? 1 : -1, ax = tx + side * a * W * .75, ay = ty + a * H * .28, r = k * mid(.95, 1.25, 1 - a);
    c.save(); c.translate(ax, ay); c.rotate(side * a * .6); module(what, 0, 0, k, r / k); c.restore(); if (a > .01) { jet(ax + side * k * .42, ay, k * .22, Math.min(1, a * 3)); if (q < 8) jet(ax - side * k * .3, ay - k * .2, k * .12, .6); } if (q > 8 && q < 8.7) add(() => glow(tx, ty, k * .6, '255,224,170', 1 - (q - 8) / .7));
    for (let i = 0; i < Math.min(2, G.aboard().length); i++) { const u = W * (.2 + i * .6) + Math.sin(t * .21 + i * 2) * W * .05, v = H * (.4 + i * .12) + Math.sin(t * .3 + i) * 7; c.strokeStyle = 'rgba(230,238,240,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((u + x) / 2, v + 26, u, v); c.stroke(); c.save(); c.translate(u, v); c.rotate((i ? .4 : -.5) + Math.sin(t * .4 + i) * .2); astro(0, H * .06, H * .12, null, 1); c.restore(); } c.restore();
    say2(q < 8 ? (what === 'cargo' ? 'Un ravitailleur approche' : 'Une capsule approche') : q < 21 ? 'Vaisseau amarré' : 'Le vaisseau repart');
  }
  function mars(t) {
    colony(t, 1); const gy = H * .76, id = G.has(ROCKETS.titan) ? 'titan' : 'condor', q = t % 44, k = Math.min(H * .95, W * .8), x = W * .9, up = q < 9 ? 1 - ease(q / 9) : q > 30 ? ease((q - 30) / 9) ** 1.6 : 0, y = gy + H * .02 - up * H * 1.2, on = (q > 2 && q < 9) || (q > 29 && q < 39);
    if (q < 39) { c.fillStyle = 'rgba(20,8,8,.4)'; c.beginPath(); c.ellipse(x + 6, gy + H * .02, k * .07 * (1 - up * .6), 3, 0, 0, 7); c.fill(); if (on) flame(x, y, k * .055, k * .2); rocket(id, 'up', x, y + k * .55 - k * .0, k); if (on && up < .35) smoke(x, gy + H * .03, k * .22 * (1 - up * 2.6), 12, t * .9, .7); if (on) add(() => glow(x, y, k * .5, '255,170,90', .35)); }
    say2(q < 9 ? 'Un vaisseau arrive de la Terre' : q < 30 ? 'Déchargement du vaisseau' : q < 39 ? 'Départ vers la Terre' : '');
  }
  function depot(t) {
    const s = G.s, q = t % 26, a = q < 7 ? 1 - ease(q / 7) : q > 19 ? ease((q - 19) / 6) : 0, x = W * .5, y = H * .52, k = Math.min(W * .62, H * .82); look(); space(); globe('earth', H * .86, Math.max(W * 1.15, H * 1.1)); lens(W * .1, H * .2, .6);
    for (let i = 0; i < Math.min(8, s.orbit.length); i++) { const p = (t * .012 + i / 8) % 1, z = 26 + i % 3 * 8; pic(s.orbit[i].f, p * (W + 80) - 40 - z / 2, H * (.28 + (i * 37 % 50) / 100) - Math.sin(p * 3.14) * 16 - z / 2, z, z); }
    tanks(x, y, k, a, q > 8 && q < 18, sg(q, 8, 18), t); say2('');
  }
  const say2 = m => { if (text !== m) $('live').textContent = text = m; };
  B.draw = real => {
    const s = G.s, dt = step(real), home0 = tab === 'base', storm = s.wx === 'orage', still = calm.matches; U = Math.min(W / 400, H / (home0 ? 400 : 290)); TEX.site = s.site; if (far(dt)) return; const now = hour(), sky0 = backdrop(now.i), sky1 = now.f > 0 ? backdrop(now.j) : null; lampsOn = [];
    let focus = home0 ? [200, WH, 1] : { usine: [104, G0 - 8, 1.25], fuel: [140, G0 - 34, 1.6], tir: [190, G0 - 62, 1.3], orbite: [200, 330, 1] }[tab] || [200, WH, 1], say = '', watch = null;
    const f0 = act.find(f => !f.far && clock < f.t1), up = act.filter(f => clock >= f.t1 && clock < f.t1 + 9), back = act.flatMap(f => [[f, f.b, false], [f, f.v, true]]).filter(([f, r, ship]) => r && clock >= r && clock < r + ((ship ? f.o.ship : f.o.back) ? TAIL : SLOT)).sort((a, b) => b[1] - a[1]), tower = back.some(([, r]) => clock < r + SLOT), f2 = act.find(f => f.far && clock < f.t1), away = act.find(f => clock > f.t1 + GONE - 1 && ((f.b && clock < f.b) || (f.v && clock < f.v)));
    if (back[0]) { const [f, r, ship] = back[0], q = clock - r, ok = ship ? f.o.ship : f.o.back, w = ship ? 'vaisseau' : f.steel ? 'booster' : 'premier étage'; say = q < TOUCH ? (ship ? 'Le vaisseau revient' : f.steel ? 'Le booster revient' : 'Le premier étage revient') : ok ? (q < 9.7 ? `${w[0].toUpperCase() + w.slice(1)} récupéré` : q < 14.4 ? `La grue décharge le ${w}` : `Le ${w} repart vers l’usine en révision`) : `${w[0].toUpperCase() + w.slice(1)} perdu`; if (q > 1.2 && q < 14.4) watch = [q < 9.7 ? X.cat : mid(X.cat, 262, ease((q - 9.7) / 1.5)), G0 - 74 - Math.max(0, 1 - q / 4) * 90, 1.6]; else if (q >= 14.4 && ok) watch = [mid(X.bed, X.hall, ease((q - 14.4) / 6.2)) + 10, G0 - 60, 1.5]; }
    else if (away) say = away.b && clock < away.b ? 'Mission en cours' : 'Le vaisseau est en orbite'; if (up[0]) { const f = up[0], t = clock - f.t1; if (f.boom && t > f.boom) say = 'La fusée a explosé'; else if (t < GONE) { say = t < 2 ? 'Décollage' : 'En route vers l’orbite'; const a = rise(t); if (t < 5) watch = f.far ? [X.far + (a.x - X.pad) * FK, G0 + (a.y - G0) * FK - 30, 1.9] : [a.x, a.y - 50, 1.6]; } }
    let done = 0; if (f0) { const t = clock - f0.t0, l = load(f0); done = f0.sats.filter((_, i) => t > i * .5 + 2.9).length; if (t < l) { watch = t < 1.6 ? [110, BY - 30, 1.7] : [X.pad + 8, hatch(f0.id) + 50, 1.7]; say = SATS[f0.o.list[0][0]].kind ? `Chargement : ${SATS[f0.o.list[0][0]].n}` : `Chargement : ${done} satellite${done > 1 ? 's' : ''} sur ${f0.n}`; } else { watch = [X.pad + 8, G0 - 70, 1.6]; say = `Décollage dans ${Math.max(1, Math.ceil(f0.t1 - clock))}`; } }
    else if (!say) say = pad.id && pad.p < 1 ? (wait || pad.p > 0 ? 'Transfert vers le pas de tir' : '') : storm ? 'Orage sur la base' : s.pad > 0 ? `Pas de tir en révision, ${s.pad} j` : pad.id ? `${ROCKETS[pad.id].n} sur le pas de tir` : 'Le pas de tir attend une fusée';
    if (home0 && s.pref.cam && watch) focus = watch; if (text !== say) $('live').textContent = text = say;
    const kz = real ? 1 - Math.exp(-real * 3.2) : 1; cam.z += (focus[2] - cam.z) * kz; cam.x += (focus[0] - cam.x) * kz; cam.y += (focus[1] - cam.y) * kz; const hx = W / 2 / (U * cam.z), hy = H / 2 / (U * cam.z); cam.x = Math.max(X0 + hx, Math.min(X0 + XW - hx, cam.x)); cam.y = Math.max(hy, Math.min(WH - hy, cam.y));
    const Z = D * U * cam.z, left = cam.x - hx, right = cam.x + hx, high = cam.y - hy; c.setTransform(Z, 0, 0, Z, D * W / 2 - cam.x * Z, D * H / 2 - cam.y * Z); c.globalAlpha = 1; c.drawImage(sky0, X0, 0, XW, WH); if (sky1) { c.globalAlpha = now.f; c.drawImage(sky1, X0, 0, XW, WH); c.globalAlpha = 1; }
    const hot0 = [1, 0, 1, 0], warm = mid(hot0[now.i], hot0[now.j], now.f); for (let i = 0; i < 7; i++) { c.globalAlpha = storm ? .95 : .55 - now.night * .3; const x = X0 - 150 + ((i * 173 + (still ? 0 : time * (2 + i % 3) * (s.wx === 'vent' ? 4 : 1))) % (XW + 150)); const w = storm ? 210 : 150, h = storm ? 70 : 46, y = G0 - 330 + (i * 67 % 230), a = c.globalAlpha; if (warm < 1) { c.globalAlpha = a * (1 - warm); c.drawImage(pale(i % 3), x, y, w, h); } if (warm > 0) { c.globalAlpha = a * warm; c.drawImage(TEX.clouds[i % 3], x, y, w, h); } } c.globalAlpha = 1;
    if (now.i === 1 && !storm && !still) { c.strokeStyle = 'rgba(30,50,60,.75)'; c.lineWidth = .9; c.beginPath(); for (let i = 0; i < 5; i++) { const x = (time * 9 + i * 13) % 560 - 60, y = G0 - 214 + Math.sin(time * .5 + i) * 8 + i % 2 * 9, w = 3 + Math.sin(time * 7 + i * 2) * 1.6; c.moveTo(x - 4, y - w * .5); c.quadraticCurveTo(x - 1.5, y - w, x, y); c.quadraticCurveTo(x + 1.5, y - w, x + 4, y - w * .5); } c.stroke(); }
    if (s.fx) heaven(s.fx.k, high, left, right);
    // au-dessus : la station et les satellites en service
    const arc = p => [mid(left - 30, right + 30, p), (tab === 'orbite' ? high + 118 : Math.max(high + 92, 250)) - Math.sin(p * Math.PI) * 18]; if (s.sta.m.coeur) { const [x, y] = arc(still ? .4 : (time * .006 + .3) % 1); drawStation(x, y, 13, s.sta.m, -.08); }
    const sky = s.orbit.filter(o => !FAR.includes(SATS[o.f].o)).slice(-12); sky.forEach((o, i) => { const [x, y] = arc((i / sky.length + (still ? 0 : time * .005)) % 1), z = 13; pic(o.f, x - z / 2, y - z / 2 + (i % 3 - 1) * 9, z, z); });
    if (s.gp.asc && s.gp.asc.n) { const n = s.gp.asc.n, x = 284, y0 = G0 - 14, z = 34; if (n > 1) { add(() => { c.fillStyle = 'rgba(150,225,255,.14)'; c.fillRect(x - 2.4, high, 4.8, y0 - 20 - high); }); c.strokeStyle = 'rgba(222,238,244,.85)'; c.lineWidth = .9; c.beginPath(); c.moveTo(x, y0 - 18); c.lineTo(x, high); c.stroke(); } if (n > 3) for (let i = 0; i < 3; i++) { const a = still ? i / 3 : (clock * .02 + i / 3) % 1, y = mid(y0 - 24, high - 10, a); pic('nacelle', x - 5, y - 5, 10, 10); add(() => glow(x, y, 6, '255,214,150', .5)); } pic('ancre', x - z / 2, y0 - z * .72, z, z); }
    // deuxième pas de tir, au second plan
    const spares = s.rockets.filter(r => r.u !== s.load.u), far2 = act.filter(f => f.far), id2 = f2 ? f2.id : !far2.some(f => clock < f.t1 + GONE) && !s.padb && spares[1] ? spares[1].id : '';
    if (s.lvl.pas2) { c.save(); c.translate(X.far - X.pad * FK, G0 - G0 * FK - 3); c.scale(FK, FK); const h = K * 1.12; shadow(X.pad + 8, 46); pic('tour', X.tow - K * .145, G0 - h * .982, K * .29, h); c.fillStyle = lg(0, G0 - 8, 0, G0, '#93a2a4', '#2c4046'); c.beginPath(); c.roundRect(X.pad - 25, G0 - 7, 62, 7, 2); c.fill(); if (id2) { if (f2 && f2.t1 - clock < 1) { const q = f2.t1 - clock; smoke(X.pad, G0, 34 * (1 - q), 10, time); flame(X.pad, PY, wide(id2), 24 * (1 - q)); } rocket(id2, 'full', X.pad, PY, K); } for (const f of far2) if (clock >= f.t1 && clock < f.t1 + 9) climb(f, clock - f.t1); c.restore(); }
    // mer, plateforme et tour de capture une fois débloquées
    const steel = !!(s.tech.recup && (s.tech.condor || s.tech.titan)), sea = G0 + 26; if (steel) pic('plateforme', X.cat + 12 - 77, G0 - 96, 154, 154);
    const E = Math.max(400, right + 3); 
    if (s.tech.recup) { c.fillStyle = lg(0, G0 - 1, 0, G0 + 40, '#a9b3b2', '#5d6b6e', '#27363b'); c.beginPath(); c.roundRect(X.coast - 24, G0 - 1, 38, 44, 2); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(X.coast - 24, G0 + 9 + i * 9, 38, .8); c.fillStyle = '#1b2a2f'; for (const y of [8, 20]) { c.beginPath(); c.roundRect(X.coast + 11, G0 + y, 5, 8, 2); c.fill(); } }
    c.fillStyle = now.i === 1 && !now.f ? 'rgba(18,96,112,.5)' : 'rgba(14,74,90,.5)'; c.beginPath(); c.moveTo(X.coast + 6, WH); c.lineTo(X.coast + 2, sea); for (let x = X.coast; x <= E; x += 3) c.lineTo(x, sea + (still ? 0 : Math.sin(x * .16 + time * 1.6) * 1.3 + Math.sin(x * .07 - time) * 1.2)); c.lineTo(E, WH); c.fill();
    c.lineWidth = .8; for (let i = 0; i < 5; i++) { c.strokeStyle = `rgba(190,235,240,${.32 - i * .05})`; c.beginPath(); for (let x = X.coast + 6 + i * 2; x <= E; x += 3) c.lineTo(x, sea + i * 15 + Math.sin(x * .13 + (still ? 0 : time * (1.5 - i * .2)) + i * 2) * 1.6); c.stroke(); }
    if (steel) { c.save(); c.beginPath(); c.rect(X.coast + 14, sea + 2, E, WH - sea); c.clip(); c.globalAlpha = .2; c.translate(still ? 0 : Math.sin(time * 1.3) * .8, sea * 2 + 8); c.scale(1, -1); pic('tourc', X.ctow - K * .18, sea - 26 - K * 1.24 * .5, K * .36, K * 1.24 * .5); c.restore(); }
    { const S = SKY[now.i].sun, x = S[0] > X.coast ? S[0] : X.coast + 60, warm = now.i === 3 ? '210,225,255' : now.i === 1 ? '255,255,240' : '255,205,150'; if (!still) add(() => { for (let i = 0; i < 26; i++) { const y = sea + 4 + i * 3.6, w = 2 + TEX.hash(i, 31) * 7, u = x + Math.sin(i * 2.3 + time * .9) * (6 + i * 1.3), a = .5 + .5 * Math.sin(time * 2.2 + i * 1.9); if (u > X.coast + 16) { c.fillStyle = `rgba(${warm},${.34 * a * (storm ? .2 : 1)})`; c.fillRect(u - w / 2, y, w, 1); } } }); } // reflets
    boat(s, now); if (s.fx && s.fx.k === 'baleines') whales(calm.matches ? 3 : time); if (steel) { const h = K * 1.24; pic('tourc', X.ctow - K * .18, G0 - 6 - h * .982, K * .36, h); if (!tower) { const a = catcher2({ shut: 0, y: G0 - 20 - K * .455, low: 0 }); a(false); a(true); } }
    // usine : le vrai chantier, puis les fusées en révision ou en réserve
    const hz = K / .77, hq = G0 + 2 - hz * .966, line = s.lines.find(l => l.k === 'r'), fly = id => act.some(f => f.id === id && clock < Math.max(f.t1, f.b ? f.b + TAIL - .4 : 0, f.v ? f.v + TAIL - .4 : 0)), fix = s.fix.find(x => !fly(x.id)), spare = spares[0], roll = pad.id && pad.p < 1, day = speed && !B.hold ? Math.min(1, acc / DAY) : 0, prog = line ? Math.min(1, (line.tot - line.left + day) / line.tot) : 0;
    if (s.lvl.usine) { const u = s.lvl.usine, k = hz * (1 + u * .075), x = X.hall - 10 - u * 3; pic('hall', x - k / 2, G0 + 1 - k * .966, k, k); add(() => glow(x - k * .26, G0 - k * .97, 6, '255,70,40', still || Math.sin(time * 2.4) > 0 ? .9 : .1)); } // la halle grandit avec les lignes d'assemblage
    shadow(X.hall, hz * .32); pic('hall', X.hall - hz / 2, hq, hz, hz); const arcs = (h, n) => { if (!still && speed) add(() => { const y = PY + 4 - h; for (let i = 0; i < 9; i++) { const q = (time * 2.2 + i * .37) % 1; c.fillStyle = `rgba(255,${190 + i % 3 * 20},120,${1 - q})`; c.fillRect(X.hall + (i % 2 ? n : -n) + Math.cos(i * 2.1) * q * 9, y + q * q * 14 - q * 5, 1.1, 1.1); } const f = TEX.hash(time * 14 | 0, 4) > .4 ? .9 : .3; glow(X.hall - n, y, 10, '190,225,255', f); glow(X.hall + n, y, 10, '255,220,170', 1.2 - f); }); };
    if (!roll) { if (line) { const h = K * SHAPES[line.id][1] / 166 * prog, y = PY + 4; c.globalAlpha = .16; rocket(line.id, 'full', X.hall, y, K); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(X.hall - 45, y - h, 90, h + 8); c.clip(); rocket(line.id, 'full', X.hall, y, K); c.restore(); arcs(h, wide(line.id)); } else if (fix) { rocket(fix.id, 'full', X.hall, PY + 4, K); arcs(20 + (time * 6 % 90), wide(fix.id)); } else if (spare) rocket(spare.id, 'full', X.hall, PY + 4, K); }
    const px = mid(X.hall, X.pad, ease(pad.p)); if (roll && pad.p < .4) { pic('porteur', px - 24, G0 - 13, 48, 17); rocket(pad.id, 'full', px, PY, K); } for (const [f, r, ship] of back) if (clock - r >= 14.4) homeward(f, clock - r, ship); pic('hallf', X.hall - hz / 2, hq, hz, hz);
    // cuves : le vrai niveau
    for (const [k, x, z0, a, b] of [['k', X.tank - 8, 30, '#ff8a66', '#d5361c'], ['m', X.tank + 13, 28, '#7fe0ee', '#1d8496']]) { if (!G.has(FUEL[k])) continue; for (let i = 1; i <= s.lvl[FUEL[k].cuve]; i++) { const q = 20 + i * 2, u = x + (k === 'k' ? -1 : 1) * (i * 6 - 2) * (i % 2 ? 1 : -.6); pic('cuve' + k, u - q / 2, G0 - 3 - q * .92 - (i > 2 ? 9 : 0), q, q); } shadow(x, 11); const z = z0 + s.lvl[FUEL[k].cuve] * 3, p = Math.min(1, s.fuel[k] / G.val(FUEL[k].cuve)), h = z * .4; pic('cuve' + k, x - z / 2, G0 - z * .92, z, z); c.fillStyle = '#14262c'; c.fillRect(x - 2.6, G0 - z * .3 - h - .6, 5.2, h + 1.2); c.fillStyle = lg(x - 2, 0, x + 2, 0, a, b); c.fillRect(x - 2, G0 - z * .3 - h * p, 4, h * p); }
    const th = K * 1.12, on = f0 || (pad.id && pad.p >= 1); pic('tour', X.tow - K * .145, G0 - th * .982, K * .29, th); c.fillStyle = lg(0, G0 - 8, 0, G0, '#93a2a4', '#2c4046'); c.beginPath(); c.roundRect(X.pad - 25, G0 - 7, 62, 7, 2); c.fill(); if (still || Math.sin(time * 3) > -.2) add(() => { glow(X.tow, G0 - th * .97, 8, '255,70,40', .9); if (steel) glow(X.ctow, G0 - K * 1.21, 8, '255,70,40', .9); });
    const who = f0 ? f0.id : pad.id; pic('poutre', X.pad + (on ? 6 : 18), (who ? hatch(who) : G0 - K * .73) + 15, X.tow - X.pad - (on ? 2 : 14), 6);
    if (s.tech.recup) crane();
    // atelier : les satellites en stock et en fabrication
    pic('salle', 3, BY - 53, 152, 59.4); for (let x = 144; x < X.tow + 6; x += 29.5) pic('tapis', x, BY - 1, 30, 6); const making = s.lines.filter(l => l.k === 's'), stock = Object.keys(s.sats).filter(k => s.sats[k] > 0); if (making.length && speed && !still) add(() => { const f = TEX.hash(time * 9 | 0, 7); glow(52, BY - 15, 7, '180,220,255', f > .5 ? .8 : .15); glow(116, BY - 15, 7, '255,210,150', f < .5 ? .7 : .15); });
    [...making.map(l => [l.id, .3 + .6 * (1 - l.left / l.tot)]), ...stock.map(k => [k, 1])].slice(0, 3).forEach(([k, a], i) => { c.globalAlpha = a; pic(k === 'rover' ? 'roverv' : k, 30 + i * 32, BY - 17, 20, 20); }); c.globalAlpha = 1;
    // pas de tir
    if (on || (roll && pad.p >= .4)) { if (roll) pic('porteur', px - 24, G0 - 13, 48, 17); if (f0 && f0.t1 - clock < 1) { const q = f0.t1 - clock; smoke(X.pad, G0, 34 * (1 - q), 10, time); flame(X.pad, PY, wide(who), 24 * (1 - q)); } rocket(who, 'full', roll ? px : X.pad, PY, K); if (!roll && !still) for (let i = 0; i < 4; i++) { const a = (time * .3 + i / 4) % 1; puff(i, X.pad - 8 - a * 18, G0 - 50 + a * 10, 6 + a * 18, .3 * (1 - a)); } c.globalAlpha = 1; }
    if (f0) { const t = clock - f0.t0, h = hatch(who), w = Math.min(7, wide(who) * .75); if (t < load(f0) + .4) { c.fillStyle = 'rgba(10,28,34,.9)'; c.fillRect(X.pad - w / 2, h, w, 26); c.fillStyle = '#ffb45c'; c.fillRect(X.pad - w / 2 + .8, h + 25 - 24 * done / f0.n, w - 1.6, 24 * done / f0.n); } f0.sats.forEach((k, i) => { const p = (t - i * .5) / 2.9; if (p > 0 && p < 1) crate(k, p, who); }); if (t < load(f0)) add(() => { for (let i = 0; i < 5; i++) glow(mid(X.tank, X.pad, (time * .9 + i / 5) % 1), G0 + (f0.o.R.fuel === 'k' ? 9 : 14), 4, '255,220,180', .7); }); }
    life(s, f0, up, roll, now); if (s.cat) cat(calm.matches ? 12 : clock); if (s.fx && s.fx.k === 'greve') picket(time); for (const f of up) if (!f.far) climb(f, clock - f.t1); for (const [f, r, ship] of back) if (clock - r < 14.4) home(f, clock - r, ship);
    // lumières : projecteurs, vitres, phares et lueur des tirs
    { const n = now.night, dusk = Math.max(n, now.i === 0 ? (1 - now.f) * .5 : now.i === 2 ? .35 + now.f * .65 : now.i === 1 ? now.f * .3 : 0), L = [[X.pad, G0 - 66, 118, '255,244,224', n * .85, 1.15], [X.hall, G0 - 64, 96, '255,226,180', n * .8, 1.2], [X.tank, G0 - 12, 44, '255,232,200', n * .6], [80, BY - 20, 130, '255,240,214', n * .95, .6], [X.quay, G0 - 90, 70, '255,240,214', n * .5, 1.4]], hot = [];
      if (steel) L.push([X.ctow - 14, G0 - 84, 104, '235,244,255', n * .75, 1.3]); if (s.lvl.pas2) L.push([X.far + 6, G0 - 36, 60, '255,244,224', n * .7, 1.2]); for (const [x, y, d] of lampsOn) L.push([x + d * 14, y, 30, '255,240,200', n * .7]);
      for (const f of up) { const t = clock - f.t1; if (t > GONE + 1 || (f.boom && t > f.boom + 1.5)) continue; const a = rise(f.boom ? Math.min(t, f.boom) : t), x = f.far ? X.far + (a.x - X.pad) * FK : a.x, y = f.far ? G0 - 3 + (a.y - G0) * FK : a.y; hot.push([x, y + 8, f.far ? .6 : 1, 1 - sg(t, 4, GONE + 1)]); }
      for (const [f, r, ship] of back) { const q = clock - r; if (q < TOUCH) hot.push([X.cat, mid(-60, G0 - 20, 1 - (1 - q / TOUCH) ** 1.9) + 6, ship ? .55 : .5, sg(q, 2.6, 4)]); } if (f0 && f0.t1 - clock < 1) hot.push([X.pad, G0, 1, 1 - (f0.t1 - clock)]);
      for (const [x, y, k, a] of hot) L.push([x, y, 330 * k, '255,206,150', a], [x, y, 120 * k, '255,240,214', a]); light(now, L, cam.x, cam.y, U * cam.z);
      add(() => { for (const [x, y, k, a] of hot) glow(x, y, 210 * k, '255,150,70', a * (.16 + n * .3)); if (dusk > .02) { for (const [x, y, r, col] of [[X.pad - 26, G0 - 10, 9, '255,250,235'], [X.pad + 40, G0 - 10, 9, '255,250,235'], [X.hall - 40, G0 - 92, 9, '255,220,160'], [X.hall + 40, G0 - 92, 9, '255,220,160'], [X.quay, G0 - 142, 9, '255,240,210'], ...(steel ? [[X.ctow, G0 - 120, 9, '220,236,255'], [X.ctow, G0 - 50, 9, '220,236,255']] : [])]) glow(x, y, r, col, dusk * .85); for (const [x, y, d] of lampsOn) glow(x, y, 8, '255,246,210', dusk * .9);
        if (n > .05 && !storm) for (const [x, d] of [[X.pad - 27, 1], [X.pad + 41, -1]]) { const q = c.createLinearGradient(x, G0 - 8, x + d * 20, G0 - 190); q.addColorStop(0, `rgba(255,248,226,${.2 * n})`); q.addColorStop(1, 'rgba(255,248,226,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 1, G0 - 8); c.lineTo(x + d * 6, G0 - 200); c.lineTo(x + d * 48, G0 - 200); c.lineTo(x + 1, G0 - 8); c.fill(); }
        if (n > .05 && steel) for (let i = 0; i < 16; i++) { const y = sea + 5 + i * 4.4, w = 5 + TEX.hash(i, 33) * 9; c.fillStyle = `rgba(215,232,255,${.28 * n * (1 - i / 17)})`; c.fillRect(X.ctow - w / 2 + Math.sin(i * 1.7 + (still ? 0 : time * 1.6)) * 3, y, w, 1.1); } } }); }
    if (storm) { c.fillStyle = 'rgba(38,50,56,.4)'; c.fillRect(left, high, hx * 2, hy * 2); c.strokeStyle = '#dfeaea'; c.globalAlpha = .4; c.lineWidth = .8; c.beginPath(); for (let i = 0; i < 90; i++) { const x = left + i * 47 % (hx * 2), y = high + (i * 83 + (still ? 0 : time * 420)) % (hy * 2); c.moveTo(x, y); c.lineTo(x - 4, y + 13); } c.stroke(); c.globalAlpha = 1; }
    if (home0 && !s.pref.cam && hy * 2 > 340) {
      label(Math.max(X.hall, left + 48), G0 - hz * .97, line ? 'Montage' : roll ? 'Sortie' : fix ? 'Révision' : spare ? 'En réserve' : 'Usine', line ? `${Math.round(prog * 100)} %` : roll ? '' : fix ? `${Math.max(0, fix.left)} j` : spare ? `${s.rockets.filter(r => r.u !== s.load.u).length}` : 'libre', prog);
      if (!up.length) label(X.pad + 14, G0 - K * 1.17, f0 ? 'Soute' : 'Pas de tir', f0 ? `${done}/${f0.n}` : s.pad > 0 ? `${s.pad} j` : pad.id && !roll ? 'prêt' : 'libre', f0 ? done / f0.n || .001 : 0, '#ffb45c');
      if (s.tech.recup && !tower) label(X.cat + 26, G0 - (steel ? K * 1.36 : 74), away ? 'Retour attendu' : 'Récupération');
    }
    for (const p of pops) { p.t += dt; c.globalAlpha = Math.max(0, 1 - Math.max(0, p.t - 1.6) / .8); c.font = `700 ${15 / Math.sqrt(cam.z)}px "Barlow Condensed","Roboto Condensed",sans-serif-condensed,sans-serif`; c.textAlign = 'center'; c.lineWidth = 2.6; c.strokeStyle = 'rgba(4,24,30,.85)'; c.strokeText(p.m, p.x, p.y - p.t * 9); c.fillStyle = p.bad ? '#ffb09a' : '#9ff0c0'; c.fillText(p.m, p.x, p.y - p.t * 9); } c.globalAlpha = 1; pops = pops.filter(p => p.t < 2.4);
    c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = lg(0, 0, 0, 74, 'rgba(4,22,28,.6)', 'rgba(4,22,28,0)'); c.fillRect(0, 0, W, 74);
  };
  B.busy = () => flying || act.length > 0 || (!!pad.id && pad.p < 1); B.state = () => ({ clock, wait, act, pad, cam, U, K, G0 }); B.skip = x => { clock += x; };
  return B;
})();
/* ---------- mode photo ---------- */
const ALBUM = 'cap-orbite-photos', ALBUM_MAX = 8, album = () => { try { const L = JSON.parse(localStorage.getItem(ALBUM)); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
const SHOOT = {
  open() {
    const s = flight.shots[flight.i]; pho = { t: flight.st, d: s.d, z: 1, r: 0, x: 0, y: 0, f: 0, time: time - flight.st }; rumbleTo(0); $('app').classList.add('shoot'); $('shoot').hidden = false;
    $('shoot').innerHTML = [['t', 'Moment', 0, 1000, pho.t / s.d * 1000], ['z', 'Zoom', 100, 350, 100], ['r', 'Inclinaison', -25, 25, 0]].map(([k, n, a, b, v]) => `<label>${n}<input type="range" data-r="${k}" min="${a}" max="${b}" value="${Math.round(v)}"></label>`).join('') + `<div class="row"><button class="b alt" data-p="filter" id="flt">Filtre : ${FILTERS[0][0]}</button><button class="b hot" data-p="take">Prendre</button><button class="b alt" data-p="close">Fermer</button></div>`;
  },
  filter() { pho.f = (pho.f + 1) % FILTERS.length; cv.style.filter = FILTERS[pho.f][1]; $('flt').textContent = `Filtre : ${FILTERS[pho.f][0]}`; },
  close() { time = pho.time + flight.st; pho = null; cv.style.filter = ''; $('app').classList.remove('shoot'); $('shoot').hidden = true; },
  take() {
    cine(0); const f = FILTERS[pho.f][1], make = w => { const k = w / cv.width, q = document.createElement('canvas'); q.width = Math.round(w); q.height = Math.round(cv.height * k); const g = q.getContext('2d'); g.filter = f; g.drawImage(cv, 0, 0, q.width, q.height); g.filter = 'none'; const u = q.width / 100; g.fillStyle = 'rgba(2,8,11,.5)'; g.fillRect(0, q.height - u * 8, q.width, u * 8); g.fillStyle = '#fff'; g.font = `700 ${u * 4.2}px "Barlow Condensed","Roboto Condensed",sans-serif`; g.textBaseline = 'middle'; g.fillText(G.s.brand.n, u * 3, q.height - u * 3.8); g.textAlign = 'right'; g.fillText(`Jour ${G.s.day}`, q.width - u * 3, q.height - u * 3.8); return q; };
    const src = make(Math.min(cv.width, 640)).toDataURL('image/jpeg', .74); let L = [{ d: G.s.day, src }, ...album()].slice(0, ALBUM_MAX), ok = false; while (L.length && !ok) try { localStorage.setItem(ALBUM, JSON.stringify(L)); ok = true; } catch (e) { L.pop(); }
    let gal = false; try { if (window.CapAndroid && window.CapAndroid.photo) gal = !!window.CapAndroid.photo(make(cv.width).toDataURL('image/jpeg', .92).split(',')[1]); } catch (e) { /* ancienne app */ }
    G.s.st.photo = (G.s.st.photo || 0) + 1; this.flash(); tone(1500, .05); setTimeout(() => tone(900, .06), 60); G.goals(); store(); this.close(); toast(gal ? 'Photo enregistrée dans votre téléphone et dans Base > Musée' : ok ? 'Photo gardée dans Base > Musée' : 'Mémoire pleine : photo non gardée');
  },
  flash() { cv.animate && cv.animate([{ opacity: .1 }, { opacity: 1 }], 350); },
};
$('shoot').addEventListener('input', e => { const k = e.target.dataset.r, v = +e.target.value; if (!pho || !k) return; if (k === 't') pho.t = v / 1000 * pho.d; if (k === 'z') pho.z = v / 100; if (k === 'r') pho.r = v * Math.PI / 180; });
let drag = null; cv.addEventListener('pointerdown', e => { if (pho) drag = [e.clientX, e.clientY]; }); addEventListener('pointermove', e => { if (pho && drag) { pho.x += e.clientX - drag[0]; pho.y += e.clientY - drag[1]; drag = [e.clientX, e.clientY]; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });
let prev = 0, skip = 0, lag = 0, cost = 9;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; time += dt;
  music2(); if (flight) cine(dt);
  else {
    if (owed && !base.hold) back(); if (later.length && $('dlg').hidden) dialog(later.shift());
    if ($('dlg').hidden && speed && !base.hold) { acc += dt * 1000 * speed; while (acc >= DAY) { acc -= DAY; G.tick(); dirty = true; if (G.s.day % 5 === 0) store(); } }
    const nu = !down && !base.hold && $('dlg').hidden && G.s.rockets.find(r => !G.s.seen[r.id]); if (nu) { G.s.seen[nu.id] = 1; play({ make: () => rollShots(nu.id), done() { render(); store(); } }); return requestAnimationFrame(loop); }
    if (dirty && !down) render(); lag += dt; if (skip++ % (base.busy() && cost < 6 ? 1 : 2) === 0) { const t0 = performance.now(); draw(lag); cost += (performance.now() - t0 - cost) * .1; lag = 0; }
  }
  requestAnimationFrame(loop);
}
addEventListener('visibilitychange', () => { if (document.hidden) { sleep(); if (audio) audio.suspend(); } else { wake(); if (audio) audio.resume(); } });
addEventListener('pagehide', sleep);
// --- version et nouveautés ---
const meta = n => document.querySelector(`meta[name=${n}]`).content;
function whatsNew(had) {
  const v = meta('version'); let old = null; try { old = localStorage.getItem('cap-orbite-version'); localStorage.setItem('cap-orbite-version', v); } catch (e) { return; }
  if (had && old !== v) dialog(`<h2>Nouveautés de la version ${esc(v)}</h2><ul>${meta('nouveautes').split('|').map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Jouer', 0, 'big')}`);
}
function start(d) {
  G.say = m => toast(m, true); G.onfly = (o, gain) => base.push(o, gain); let raw = d && d.s; if (!raw) try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
  const had = G.load(raw); if (!had) G.s = G.fresh(); else wake(); if (d && PAGES[d.tab]) tab = d.tab; if (d && d.speed !== undefined) speed = d.speed;
  document.documentElement.style.setProperty('--grain', `url(${TEX.grain.toDataURL()})`); render(); if (!G.s.seen.intro && !calm.matches) intro(); whatsNew(had && !flight); setTimeout(receive, 400); requestAnimationFrame(loop); setTimeout(() => TEX.planet('earth'), 1500);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: G.s, tab, speed }));
if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data : {});
window.capOrbite = { goBack, receive, save: store, base, sleep, wake, updateReady() { toast('Mise à jour téléchargée. Elle s’installera à votre prochain retour dans le jeu.'); }, G, get flight() { return flight; } };
}
