{
const $ = id => document.getElementById(id), KEY = 'cap-orbite-v1', DAY = 2000;
let tab = 'base', speed = 1, acc = 0, flight = null, down = false, dirty = true, last = {}, wipe = 0, muted = false;

/* ---------- dessins : une seule source SVG, pour les listes et pour la scène ---------- */
const SHAPES = { // demi-largeur, hauteur totale, hauteur du premier étage, couleur
  moineau: [6, 96, 58, '#f7f7f4'], faucon: [7, 140, 88, '#f7f7f4'], lourd: [7, 140, 88, '#f7f7f4'], condor: [13, 160, 92, '#c4d0d2'],
};
function rocketArt(id, part) {
  const [w, H, B, col] = SHAPES[id], c = 40, wide = id === 'lourd' || id === 'condor';
  const y0 = 170 - H, yb = 170 - B, steel = id === 'condor';
  const body = (x, top, bot) => `<rect x="${x - w}" y="${top}" width="${2 * w}" height="${bot - top}" fill="${col}"/><rect x="${x + w * .25}" y="${top}" width="${w * .75}" height="${bot - top}" fill="#0f3b46" opacity=".24"/><rect x="${x - w}" y="${top}" width="1.6" height="${bot - top}" fill="#fff"/>`;
  const eng = x => `<path d="M${x - w * .6} 170l${w * .2}-6h${w * .8}l${w * .2} 6z" fill="#23363b"/>`;
  const fins = x => steel ? `<path d="M${x - w} ${yb + 8}h-6v3h6zM${x + w} ${yb + 8}h6v3h-6z" fill="#33484d"/>` : `<path d="M${x - w} ${yb + 6}h-4v5h4zM${x + w} ${yb + 6}h4v5h-4z" fill="#33484d"/><path d="M${x - w} 164l-4 5 4-14zM${x + w} 164l4 5-4-14z" fill="#33484d"/>`;
  const boost = x => body(x, yb, 165) + eng(x) + (id === 'moineau' ? '' : fins(x)) + `<rect x="${x - w}" y="${yb}" width="${2 * w}" height="5" fill="#23363b"/>`;
  let s = '';
  if (part !== 'up') {
    s += boost(c);
    if (id === 'lourd') for (const x of [c - 16, c + 16]) s += boost(x) + `<path d="M${x - w} ${yb}q1-14 ${w}-17 ${w - 1} 3 ${w} 17z" fill="${col}"/>`;
  }
  if (part !== 'boost') {
    s += body(c, y0 + 22, yb);
    if (steel) s += `<path d="M${c - w} ${y0 + 22}Q${c - w + 2} ${y0 + 4} ${c} ${y0} ${c + w - 2} ${y0 + 4} ${c + w} ${y0 + 22}z" fill="${col}"/><path d="M${c} ${y0}Q${c + w - 2} ${y0 + 4} ${c + w} ${y0 + 22}V${yb}h-${w}z" fill="#23363b" opacity=".75"/><path d="M${c - w} ${yb - 4}l-9 0 9-18zM${c + w} ${yb - 4}l9 0-9-18zM${c - w} ${y0 + 20}l-5 8 5 3zM${c + w} ${y0 + 20}l5 8-5 3z" fill="#33484d"/>`;
    else { const f = w + 2; s += `<path d="M${c - w} ${y0 + 36}l-2-5V${y0 + 14}Q${c - f} ${y0 + 3} ${c} ${y0} ${c + f} ${y0 + 3} ${c + f} ${y0 + 14}v17l-2 5z" fill="#fff"/><path d="M${c + 2} ${y0}Q${c + f} ${y0 + 3} ${c + f} ${y0 + 14}v17l-2 5h-${w - 2}z" fill="#0f3b46" opacity=".22"/>`; }
    s += `<rect x="${c - w}" y="${y0 + 42}" width="${2 * w}" height="4" fill="#e23d22"/>`;
    if (part === 'up') s += `<path d="M${c - 4} ${yb + 5}l2-5h4l2 5z" fill="#23363b"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${part ? (wide ? '10 6 60 166' : '15 6 50 166') : `${c - (H + 8) * .4} ${y0 - 4} ${(H + 8) * .8} ${H + 8}`}" width="${wide ? 180 : 150}" height="498" aria-hidden="true">${s}</svg>`;
}
const pan = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#17607a"/><path d="M${x} ${y + h / 2}h${w}M${x + w / 3} ${y}v${h}M${x + 2 * w / 3} ${y}v${h}" stroke="#8fd0de" stroke-width="1"/>`;
const wings = `<path d="M6 32h52" stroke="#33484d" stroke-width="2"/>` + pan(2, 24, 18, 16) + pan(44, 24, 18, 16);
const cube = `<rect x="23" y="20" width="18" height="24" fill="#e9b872"/><rect x="34" y="20" width="7" height="24" fill="#0c2a31" opacity=".25"/>`;
const dish = (x, y, r) => `<path d="M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0z" fill="#f7f7f4" stroke="#33484d"/><path d="M${x} ${y}v-7" stroke="#33484d" stroke-width="2"/>`;
const SART = {
  meteo: wings + cube + `<circle cx="32" cy="50" r="7" fill="#f7f7f4" stroke="#33484d"/><path d="M28 51a3 3 0 0 1 4-3 3 3 0 0 1 4 3z" fill="#2a9fb0"/>`,
  obs: wings + cube + `<path d="M25 44h14l3 12H22z" fill="#33484d"/><ellipse cx="32" cy="56" rx="10" ry="3" fill="#2a9fb0"/>`,
  nav: wings + cube + `<path d="M26 44v8M32 44v11M38 44v8" stroke="#33484d" stroke-width="3"/><circle cx="32" cy="32" r="5" fill="#fff" stroke="#33484d"/><path d="M32 29v3h2" stroke="#e23d22" fill="none"/>`,
  telecom: wings + cube + dish(32, 12, 11) + dish(32, 52, 6),
  internet: [8, 24, 40].map((y, i) => `<g transform="translate(${i * 5} ${y})"><rect x="6" y="4" width="16" height="7" fill="#f7f7f4" stroke="#33484d"/>${pan(23, 2, 26, 11)}</g>`).join(''),
  science: pan(6, 12, 12, 38) + pan(46, 12, 12, 38) + `<path d="M18 31h28" stroke="#33484d" stroke-width="3"/><path d="M24 8h16v46H24z" fill="#dfe6e6"/><path d="M34 8h6v46h-6z" fill="#0c2a31" opacity=".22"/><path d="M24 8l-4-6 20 6z" fill="#33484d"/><rect x="24" y="40" width="16" height="4" fill="#e23d22"/>`,
  lune: `<path d="M18 44L8 58M46 44l10 14M4 58h9M51 58h9" stroke="#33484d" stroke-width="3"/><path d="M16 32h32l4 13H12z" fill="#e9b872"/><path d="M20 14h24l5 9-5 9H20l-5-9z" fill="#dfe6e6"/><path d="M36 14h8l5 9-5 9h-8z" fill="#0c2a31" opacity=".22"/><circle cx="28" cy="23" r="4" fill="#2a9fb0"/>`,
  mars: `<path d="M2 56h60v6H2z" fill="#b8482d"/><path d="M8 56a24 26 0 0 1 48 0z" fill="#f7f7f4"/><path d="M36 31a24 26 0 0 1 20 25H42z" fill="#0c2a31" opacity=".2"/><path d="M27 56V44a5 5 0 0 1 10 0v12z" fill="#33484d"/><circle cx="18" cy="47" r="3.5" fill="#2a9fb0"/><circle cx="46" cy="47" r="3.5" fill="#2a9fb0"/><path d="M32 30V16l8 3-8 3" fill="#e23d22" stroke="#33484d"/>`,
};
const satArt = f => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128" aria-hidden="true">${SART[f]}</svg>`;
const img = {}, toImg = (k, s) => { img[k] = new Image(); img[k].src = 'data:image/svg+xml,' + encodeURIComponent(s); };
for (const r in ROCKETS) for (const p of ['full', 'boost', 'up']) toImg(r + p, rocketArt(r, p));
for (const f in SATS) toImg(f, satArt(f));

/* ---------- pages ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const t0 = x => Math.floor(x).toLocaleString('fr-FR'), dec = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const btn = (a, v, txt, off, cls = '') => `<button class="b ${cls}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${txt}</button>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></div>`;
const row = (art, h, p, right = '', extra = '') => `<div class="r ${art ? '' : 'w'}">${art || ''}<div><h3>${h}</h3><div class="p">${p}</div>${extra}</div><div>${right}</div></div>`;
function upg(b) {
  const s = G.s, x = BUILD[b], l = s.lvl[b], c = x.c[l], nx = x.v[l + 1];
  return row('', x.n, `${dec(x.v[l])} ${x.u}${nx !== undefined ? `, puis ${dec(nx)}` : ' (niveau maximal)'}`, c === undefined ? '' : btn('upg', b, 'Agrandir<br>' + fmt(c), s.money < c));
}
const PAGES = {
  base() {
    const s = G.s, g = GOALS[s.goal]; let h = '';
    if (g) { const [a, b] = g.g(s); h += `<section class="goal"><div class="p">Objectif ${s.goal + 1} sur ${GOALS.length}</div><h2 style="margin:2px 0 4px">${g.n}</h2><div class="p">${g.h}</div>${b > 1 ? bar(a / b) : ''}<div class="p" style="margin-top:6px">Récompense : ${fmt(g.m)}${g.s ? `, ${g.s} recherche` : ''}</div></section>`; }
    if (s.jobs.length) h += '<h2>Contrats en cours</h2>' + s.jobs.map(j => row(satArt(j.f), SATS[j.f].n, `${esc(j.who)}<br><span class="${j.left < 20 ? 'bad' : ''}">${j.left} jours restants</span>, ${s.sats[j.f] ? 'satellite prêt' : s.lines.some(l => l.id === j.f) ? 'satellite en fabrication' : 'satellite à fabriquer'}`, `<b class="num" style="font-size:20px">${fmt(j.pay)}</b>`)).join('');
    h += '<h2>Offres des clients</h2>' + (s.offers.map(o => row(satArt(o.f), SATS[o.f].n, `${esc(o.who)}<br>${fmt(o.pay)}, dont 25 % à la signature. À lancer sous ${o.days} jours.`, btn('sign', o.i, 'Signer', s.jobs.length >= 4))).join('') || '<p class="p">Une nouvelle offre arrive dans quelques jours.</p>');
    h += `<h2>Finances</h2><div class="kv"><div><b>${dec(G.income())}</b><span>M$ gagnés par jour</span></div><div><b>${dec(G.upkeep() + s.debt * .001)}</b><span>M$ de frais par jour</span></div><div><b>${Math.round(s.rep)} / 100</b><span>réputation</span></div></div>`;
    h += row('', 'Banque', `Dette : ${fmt(s.debt)} sur ${fmt(LOAN_MAX)}. Intérêts de 0,1 % par jour.`, `<div class="row" style="flex-wrap:nowrap">${btn('borrow', '', '+' + LOAN, s.debt + LOAN > LOAN_MAX, 'alt')}${btn('repay', '', 'Rendre', !s.debt || s.money <= 0, 'alt')}</div>`);
    if (G.broke()) h += row('', 'Plan de sauvetage', 'Un investisseur remet 40 M$ en caisse et réduit la dette à 80 M$. Vous perdez 25 points de réputation.', btn('rescue', '', 'Accepter', 0, 'hot'));
    h += `<h2>Partie</h2><div class="row">${btn('mute', '', muted ? 'Activer le son' : 'Couper le son', 0, 'alt')}${btn('save', '', 'Copier ou charger', 0, 'alt')}${btn('wipe', '', wipe ? 'Toucher encore pour effacer' : 'Recommencer', 0, wipe ? 'hot' : 'alt')}</div>`;
    return h;
  },
  usine() {
    const s = G.s, max = G.val('usine'), full = s.lines.length >= max;
    let h = `<h2>Chantiers (${s.lines.length} sur ${max})</h2>`;
    h += s.lines.map(l => row(l.k === 'r' ? rocketArt(l.id) : satArt(l.id), (l.k === 'r' ? ROCKETS : SATS)[l.id].n, `Prêt dans ${l.left} j`, '', bar(1 - l.left / l.tot))).join('');
    h += s.fix.map(x => row(rocketArt(x.id, 'boost'), `Révision ${ROCKETS[x.id].n}`, x.left > 0 ? `Prête dans ${x.left} j, ${fmt(x.pay)} à la sortie` : `Attend ${fmt(x.pay)} pour sortir`)).join('');
    if (!s.lines.length) h += '<p class="p">Rien en fabrication. Lancez une fusée ou un satellite ci-dessous.</p>';
    h += '<h2>Fusées</h2>' + Object.entries(ROCKETS).map(([i, r]) => row(rocketArt(i), `${r.n}${n(s.rockets.filter(x => x.id === i).length)}`,
      G.has(r) ? `${r.d}<br>${dec(r.cap)} t en orbite basse, ${r.days} j, ${r.t} t de ${r.fuel === 'k' ? 'kérosène' : 'méthane'}` : `À rechercher au labo`, G.has(r) ? btn('mk', 'r:' + i, 'Produire<br>' + fmt(r.cost), full || s.money < r.cost) : '')).join('');
    h += '<h2>Satellites, par fonction</h2>' + Object.entries(SATS).map(([i, x]) => row(satArt(i), `${x.n}${n(s.sats[i])}`,
      G.has(x) ? `${x.d}<br>${dec(x.t)} t, ${ORBITS[x.o].n}, ${x.days} j<br>${[x.rev && '+' + fmt(G.rev(i)), x.sci && '+' + dec(x.sci) + ' recherche'].filter(Boolean).join(' et ')} par jour` : 'À rechercher au labo', G.has(x) ? btn('mk', 's:' + i, 'Produire<br>' + fmt(x.cost), full || s.money < x.cost) : '')).join('');
    return h + '<h2>Installations</h2>' + upg('usine');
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
    h += s.rockets.length ? `<div class="pick" data-keep="r">${s.rockets.map(r => `<button data-a="rk" data-v="${r.u}" aria-pressed="${r.u === s.load.u}">${rocketArt(r.id)}${ROCKETS[r.id].n}<br>${r.fl ? r.fl + (r.fl > 1 ? ' vols' : ' vol') : 'neuve'}</button>`).join('')}</div>` : `<p class="p">Aucune fusée prête. Produisez-en une à l’usine.</p>`;
    h += '<h2>Chargement</h2>'; const st = Object.keys(SATS).filter(f => s.sats[f] > 0);
    h += st.map(f => { const n = s.load.sats[f] || 0, j = s.jobs.filter(j => j.f === f).length;
      return row(satArt(f), SATS[f].n, `${dec(SATS[f].t)} t vers ${ORBITS[SATS[f].o].n}<br>${s.sats[f]} en stock${j ? `, ${j} attendu${j > 1 ? 's' : ''} par un client` : ''}`,
        `<div class="step"><button class="b alt" data-a="less" data-v="${f}" aria-label="Retirer ${SATS[f].n}" ${n ? '' : 'disabled'}>−</button><b>${n}</b><button class="b alt" data-a="more" data-v="${f}" aria-label="Ajouter ${SATS[f].n}" ${n < s.sats[f] ? '' : 'disabled'}>+</button></div>`); }).join('') || '<p class="p">Aucun satellite en stock. Choisissez une fonction à l’usine.</p>';
    if (p.r) {
      h += `<div class="kv"><div><b class="${p.mass > p.cap ? 'bad' : ''}">${dec(p.mass)} / ${dec(p.cap)} t</b><span>vers ${ORBITS[p.orb].n}</span></div><div><b>${t0(s.fuel[p.R.fuel])} / ${p.R.t} t</b><span>de ${p.R.fuel === 'k' ? 'kérosène' : 'méthane'}</span></div><div><b>${Math.round(p.p * 100)} %</b><span>de réussite</span></div></div>${bar(p.mass / p.cap)}`;
      h += row('', WEATHER[s.wx].n, s.wx === 'vent' ? 'Le vent retire 8 points de réussite.' : s.wx === 'orage' ? 'La météo change tous les 3 jours.' : 'Bonnes conditions de tir.');
      h += row('', 'Assurance', `${fmt(p.ins)}, rembourse 80 % en cas d’échec.`, `<button class="b alt" data-a="ins" aria-pressed="${s.load.ins}">${s.load.ins ? 'Assuré' : 'Assurer'}</button>`);
    }
    h += `<div style="margin-top:16px">${p.e.map(e => `<p class="bad">${e}</p>`).join('')}<p style="margin-top:8px">${btn('go', '', 'Lancer', !p.ok, 'hot big')}</p></div><h2>Installations</h2>${upg('pas')}`;
    return h;
  },
  orbite() {
    const s = G.s, g = {}; for (const o of s.orbit) (g[o.f] = g[o.f] || []).push(o);
    let h = `<h2>Satellites en service</h2><div class="kv"><div><b>${s.orbit.length}</b><span>actifs</span></div><div><b>${dec(G.income())}</b><span>M$ par jour</span></div><div><b>${s.st.ok} / ${s.st.launch}</b><span>tirs réussis</span></div></div>`;
    h += Object.keys(SATS).filter(f => g[f]).map(f => { const m = Math.min(...g[f].map(o => o.left)); return row(satArt(f), `${SATS[f].n} × ${g[f].length}`, `${SATS[f].rev ? '+' + fmt(G.rev(f) * g[f].length) : '+' + dec(SATS[f].sci * g[f].length) + ' recherche'} par jour<br>${m < 40 ? '<span class="bad">' : '<span>'}prochaine fin de vie dans ${m} j</span>`); }).join('') || '<p class="p">Rien là-haut pour l’instant. Un satellite lancé sans contrat vous appartient et rapporte chaque jour.</p>';
    return h;
  },
  labo() {
    const s = G.s, e = Object.entries(TECHS), li = ([i, x]) => row('', x.n, x.d + (s.tech[i] ? '' : G.open(i) ? '' : `<br>Demande : ${x.r.filter(r => !s.tech[r]).map(r => TECHS[r].n).join(', ')}`), s.tech[i] ? '<b class="good">Acquis</b>' : btn('tech', i, x.c + ' pts', !G.open(i) || s.sci < x.c), !s.tech[i] && G.open(i) ? bar(s.sci / x.c) : '');
    return `<h2>Recherche</h2><div class="kv"><div><b>${t0(s.sci)}</b><span>points</span></div><div><b>+${dec(G.sciDay())}</b><span>par jour</span></div><div><b>${Object.keys(s.tech).length} / ${e.length}</b><span>acquises</span></div></div><p class="p">Chaque lancement rapporte aussi des points, surtout les premières fois.</p>${upg('labo')}`
      + e.filter(([i]) => !s.tech[i] && G.open(i)).map(li).join('') + (e.some(([i]) => !s.tech[i] && !G.open(i)) ? '<h2>Plus tard</h2>' + e.filter(([i]) => !s.tech[i] && !G.open(i)).map(li).join('') : '') + (Object.keys(s.tech).length ? '<h2>Déjà acquis</h2>' + e.filter(([i]) => s.tech[i]).map(li).join('') : '');
  },
};
const TABS = [['base', 'Base', '<path d="M3 21h18M5 21V10l7-6 7 6v11M10 21v-6h4v6"/>'], ['usine', 'Usine', '<path d="M3 21V9l6 4V9l6 4V4h5v17zM8 17h2M14 17h2"/>'], ['fuel', 'Carburant', '<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>'],
  ['tir', 'Tir', '<path d="M12 2c4 4 4 9 3 14H9C8 11 8 6 12 2zM9 12l-4 5 4-1M15 12l4 5-4-1M12 19v3"/>'], ['orbite', 'Orbite', '<circle cx="12" cy="12" r="4"/><path d="M4 17c-3-4 12-16 16-10S8 21 4 17z"/>'], ['labo', 'Labo', '<path d="M9 3h6M10 3v7l-6 10h16l-6-10V3M7 15h10"/>']];

function put(id, h) { if (last[id] !== h) { last[id] = h; $(id).innerHTML = h; return true; } }
function render() {
  dirty = false; const s = G.s, n = G.net();
  put('hud', `<div><div class="num">${fmt(s.money)}</div><small>${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))} par jour</small></div><div><div class="num">Jour ${s.day}</div><small>${t0(s.sci)} recherche, ${WEATHER[s.wx].n.split(',')[0].toLowerCase()}</small></div>`);
  const alert = { labo: Object.keys(TECHS).some(i => !s.tech[i] && G.open(i) && s.sci >= TECHS[i].c), usine: !s.lines.length, tir: s.rockets.length > 0 && Object.values(s.sats).some(x => x > 0), base: s.offers.length > 0 && !s.jobs.length };
  put('nav', TABS.map(([i, l, p]) => `<button data-a="tab" data-v="${i}" ${tab === i ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${l}${alert[i] && tab !== i ? '<i></i>' : ''}</button>`).join(''));
  const f = document.activeElement, k = f && f.dataset && f.dataset.a ? [f.dataset.a, f.dataset.v] : null, sc = document.querySelector('.pick'), sx = sc ? sc.scrollLeft : 0;
  if (put('main', PAGES[tab]())) {
    const p = document.querySelector('.pick'); if (p) p.scrollLeft = sx;
    if (k && !document.contains(f)) { const e = document.querySelector(`#app [data-a="${k[0]}"]${k[1] !== undefined ? `[data-v="${CSS.escape(k[1])}"]` : ''}`); if (e) e.focus({ preventScroll: true }); }
  }
  for (const b of $('speed').children) b.setAttribute('aria-pressed', +b.dataset.v === speed);
}
function toast(m) { const d = document.createElement('div'); d.textContent = m; $('toast').append(d); while ($('toast').children.length > 3) $('toast').firstChild.remove(); setTimeout(() => d.remove(), 3600); }
function dialog(h) { $('dlg').firstElementChild.innerHTML = h; $('dlg').hidden = false; const b = $('dlg').querySelector('button'); if (b) b.focus({ preventScroll: true }); }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(G.s)); } catch (e) { /* stockage indisponible : le code de sauvegarde reste possible */ } };

const ACT = {
  tab(v) { tab = v; $('main').scrollTop = 0; }, speed(v) { speed = +v; },
  upg: v => G.upgrade(v), tech: v => { if (G.research(v)) toast(`${TECHS[v].n} : acquis`); }, mk: v => G.make(...v.split(':')),
  buy: v => G.buyFuel(v, v === 'k' ? 20 : 100), valve(v) { G.s.on[v] = !G.s.on[v]; }, sign: v => { if (G.sign(+v)) toast('Contrat signé, avance reçue'); },
  borrow: () => G.borrow(), repay: () => G.repay(), rescue: () => G.rescue(),
  rk(v) { G.s.load.u = +v; }, more(v) { const l = G.s.load.sats; l[v] = Math.min(G.s.sats[v], (l[v] || 0) + 1); }, less(v) { const l = G.s.load.sats; l[v] = Math.max(0, (l[v] || 0) - 1); },
  ins() { G.s.load.ins = !G.s.load.ins; }, go: launch, mute() { muted = !muted; }, close() { $('dlg').hidden = true; },
  wipe() { if (wipe) { wipe = 0; G.s = G.fresh(); toast('Nouvelle partie'); } else { wipe = 1; setTimeout(() => { wipe = 0; dirty = true; }, 4000); } },
  save() { dialog(`<h2>Sauvegarde</h2><p>La partie est gardée automatiquement sur ce téléphone. Pour la déplacer, copiez ce code, puis collez-le sur l’autre appareil.</p><label for="code">Code de la partie</label><textarea id="code" spellcheck="false"></textarea><p id="codemsg" class="p"></p><div class="row">${btn('copy', '', 'Copier')}${btn('import', '', 'Charger ce code', 0, 'alt')}${btn('close', '', 'Fermer', 0, 'alt')}</div>`); $('code').value = btoa(JSON.stringify(G.s)); },
  copy() { $('code').select(); const m = t => { $('codemsg').textContent = t; }; const no = () => m('Copie refusée. Le code est sélectionné : copiez-le à la main.'); try { navigator.clipboard.writeText($('code').value).then(() => m('Code copié.'), no); } catch (e) { no(); } },
  import() { try { if (!G.load(JSON.parse(atob($('code').value.trim())))) throw 0; PAGES[tab](); $('dlg').hidden = true; toast('Partie chargée'); } catch (e) { $('codemsg').textContent = 'Ce code n’est pas valide. Vérifiez qu’il est complet.'; } },
};
addEventListener('pointerdown', () => { down = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; }, true);
$('app').addEventListener('click', e => {
  if (flight) { if (flight.t > 1) endFlight(); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  ACT[b.dataset.a](b.dataset.v); G.goals(); if (!flight) { render(); store(); }
});

/* ---------- lancement ---------- */
let audio = null, rumble = null;
function sound(on) {
  if (muted && on) return;
  try {
    if (on) {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
      const b = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < d.length; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 3; }
      const n = audio.createBufferSource(), g = audio.createGain(); n.buffer = b; n.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(.5, audio.currentTime + .6); n.connect(g).connect(audio.destination); n.start(); rumble = { n, g };
    } else if (rumble) { rumble.g.gain.linearRampToValueAtTime(0, audio.currentTime + .4); rumble.n.stop(audio.currentTime + .5); rumble = null; }
  } catch (e) { /* le son est facultatif */ }
}
function launch() { const o = G.roll(); if (!o) return; flight = { o, t: 0, boom: 6 + Math.random() * 1.5, id: o.r.id }; $('app').classList.add('fly'); }
function endFlight() {
  const { o } = flight; sound(false); flight = null; $('cap').textContent = ''; $('app').classList.remove('fly');
  const out = G.land(o); G.goals(); render(); store();
  dialog(`<h2>${o.win ? (o.orb === 'mars' ? 'Mars est habitée' : o.orb === 'lune' ? 'Alunissage réussi' : 'Mise en orbite réussie') : 'La fusée a explosé'}</h2><ul>${out.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Continuer', 0, 'big')}`);
}

/* ---------- scène ---------- */
const cv = $('cv'), c = cv.getContext('2d'); let W = 0, H = 0, D = 1, time = 0;
const ro = new ResizeObserver(() => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; draw(); }); ro.observe(cv);
const mix = (a, b, k) => 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * k)).join() + ')';
const stars = Array.from({ length: 90 }, (_, i) => [(i * 73.13) % 1 || (i * .6180339) % 1, (i * .7548776) % 1, .5 + (i % 3) * .5]);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (k, x, y, w, h) => { const i = img[k]; if (i.complete && i.naturalWidth) c.drawImage(i, x, y, w, h); };
function flame(x, y, w, l) {
  const j = .85 + Math.sin(time * 47) * .15;
  for (const [k, col] of [[1, '#ff7a4d'], [.62, '#ffc48a'], [.3, '#fff']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - w * k, y); c.quadraticCurveTo(x - w * k * .8, y + l * k * j * .6, x, y + l * k * j); c.quadraticCurveTo(x + w * k * .8, y + l * k * j * .6, x + w * k, y); c.fill(); }
}
function smoke(x, y, r, n, seed) { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed; c.fillStyle = i % 3 ? '#f1d9cd' : '#d9b3a6'; c.beginPath(); c.arc(x + Math.cos(a) * r * (.3 + (i % 5) / 5), y - Math.abs(Math.sin(a)) * r * .35, r * (.22 + (i % 4) * .06), 0, 7); c.fill(); } }
function draw() {
  if (!W || !G.s) return;
  const s = G.s, fl = flight, t = fl ? fl.t - 3 : -3, up = Math.max(0, t), alt = fl ? up * up * 34 : 0, sp = fl ? Math.min(1, up / 5.5) : 0;
  const gh = fl ? Math.max(90, H * .16) : Math.max(84, H * .33), gy = H - gh + alt;
  c.setTransform(D, 0, 0, D, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H), storm = s.wx === 'orage' && !fl ? .55 : 0, grey = [70, 88, 94];
  const m = (a, b) => mix(a.map((x, i) => x + (grey[i] - x) * storm), b, sp);
  g.addColorStop(0, m([18, 74, 88], [4, 18, 24])); g.addColorStop(.6, m([224, 128, 102], [7, 34, 44])); g.addColorStop(1, m([255, 190, 140], [17, 78, 92]));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [x, y, r] of stars) { c.globalAlpha = Math.max(sp, y < .35 ? .5 * (1 - storm) : 0); c.fillStyle = '#fff'; c.fillRect(x * W, y * H * (fl ? 1 : .7), r, r); } c.globalAlpha = 1;
  const base = H - gh; // hauteur de l'horizon au repos
  if (gy < H + 260) {
    c.fillStyle = '#ffe3bd'; c.beginPath(); c.arc(W * .27, gy - base * .13, Math.min(W, H) * .09, 0, 7); c.fill();
    c.fillStyle = s.wx === 'orage' ? '#54686e' : '#f0a287'; for (const [x, y, w] of [[.12, .5, 70], [.52, .42, 95], [.86, .55, 80]]) { const q = calm.matches ? x : (x + time * (s.wx === 'vent' ? .012 : .002)) % 1.3 - .1; c.beginPath(); c.ellipse(q * W, gy - base * (1 - y) * .9, w, 7, 0, 0, 7); c.ellipse(q * W + 20, gy - base * (1 - y) * .9 - 6, w * .5, 8, 0, 0, 7); c.fill(); }
    c.fillStyle = '#a8604f'; c.beginPath(); c.moveTo(0, gy); for (let i = 0; i <= 8; i++) c.lineTo(W * i / 8, gy - 12 - 14 * Math.abs(Math.sin(i * 1.9))); c.lineTo(W, gy); c.fill();
    c.fillStyle = '#1c6470'; c.fillRect(0, gy - 6, W, 14); c.fillStyle = '#ffd9b0'; c.fillRect(W * .2, gy - 3, W * .14, 1.5); c.fillRect(W * .23, gy + 1, W * .08, 1.5);
    c.fillStyle = '#5b4038'; c.fillRect(0, gy + 6, W, gh + 300); c.fillStyle = '#6f4e42'; c.beginPath(); c.ellipse(W * .72, gy + gh * .55, W * .36, gh * .24, 0, 0, 7); c.fill();
    buildings(s, gy + (fl ? gh * .45 : gh * .24));
  }
  // rampe et fusée
  const k = (fl ? Math.min(H * .34, 300) : H * .52), px = W * (fl ? .72 - .22 * Math.min(1, up / 2.5) : .72), pad = gy + gh * (fl ? .5 : .2), r = fl ? fl.o.r : s.rockets.find(r => r.u === s.load.u);
  if (gy < H + 260) {
    const tx = px + k * .17 + (fl ? up * 26 : 0); c.strokeStyle = '#1d3b42'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx, pad); c.lineTo(tx, pad - k * .95); c.moveTo(tx + 13, pad); c.lineTo(tx + 13, pad - k * .95);
    for (let i = 0; i < 7; i++) { const y = pad - k * .95 * i / 7, z = pad - k * .95 * (i + 1) / 7; c.moveTo(tx, y); c.lineTo(tx + 13, z); c.moveTo(tx, z); c.lineTo(tx + 13, z); } c.stroke();
    if (!fl || t < 0) { c.beginPath(); c.moveTo(tx, pad - k * .55); c.lineTo(px + 6, pad - k * .55); c.stroke(); }
    c.fillStyle = '#ff5a3c'; c.fillRect(tx + 4, pad - k * .95 - 5, 5, 5); c.fillStyle = '#33484d'; c.fillRect(px - k * .17, pad, k * .34 + 26, 8); c.fillStyle = '#1d2f34'; c.fillRect(px - k * .1, pad + 8, k * .2, 7);
  }
  if (fl) return fly(fl, t, k, px, pad, gy);
  if (r) rocket(r.id, 'full', px, pad, k);
  else { c.fillStyle = '#fff'; c.font = '600 15px "Barlow Condensed","Roboto Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('Pas de tir libre', px, pad - 14); }
  // satellites actifs
  const n = Math.min(14, s.orbit.length); for (let i = 0; i < n; i++) { const o = s.orbit[s.orbit.length - 1 - i], a = ((i / n) + (calm.matches ? 0 : time * .008)) % 1; pic(o.f, a * (W + 40) - 30, H * .3 - Math.sin(a * Math.PI) * H * .07 + (i % 2) * 12, 19, 19); }
  if (s.wx === 'orage') { c.strokeStyle = '#d7e4e4'; c.globalAlpha = .4; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 60; i++) { const x = i * 47 % W, y = (i * 83 + (calm.matches ? 0 : time * 420)) % H; c.moveTo(x, y); c.lineTo(x - 4, y + 12); } c.stroke(); c.globalAlpha = 1; }
}
function rocket(id, part, x, y, k) { const w = id === 'lourd' || id === 'condor' ? 60 : 50; pic(id + part, x - k * w / 332, y - k * 164 / 166, k * w / 166, k); }
function buildings(s, y) {
  const u = Math.min(W / 400, 1.5), n = s.lvl.usine + 1;
  for (let i = 0; i < n; i++) { const x = (8 + i * 31) * u, w = 29 * u, h = (34 + (i % 2) * 6) * u; c.fillStyle = '#e8ded6'; c.fillRect(x, y - h, w, h); c.fillStyle = '#b9a49a'; c.fillRect(x + w * .7, y - h, w * .3, h); c.fillStyle = '#e23d22'; c.fillRect(x, y - h, w, 3 * u); c.fillStyle = i < s.lines.length ? '#ffd98a' : '#33484d'; c.fillRect(x + 5 * u, y - h * .6, 14 * u, h * .6); }
  let x = (18 + n * 31) * u;
  for (const [f, col] of [['k', '#e23d22'], ['m', '#2a9fb0']]) { if (!G.has(FUEL[f])) continue;
    const q = s.lvl[FUEL[f].cuve], w = 19 * u, h = (24 + q * 5) * u, p = s.fuel[f] / G.val(FUEL[f].cuve);
    c.fillStyle = '#f7f7f4'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.quadraticCurveTo(x + w / 2, y - h - 9 * u, x + w, y - h); c.lineTo(x + w, y); c.fill(); c.fillStyle = '#c3b3aa'; c.fillRect(x + w * .72, y - h, w * .28, h);
    c.fillStyle = '#33484d'; c.fillRect(x + 4 * u, y - h + 3 * u, 5 * u, h - 6 * u); c.fillStyle = col; const l = (h - 6 * u) * p; c.fillRect(x + 4 * u, y - 3 * u - l, 5 * u, l); x += 25 * u; }
}
function cap(m) { if ($('cap').textContent !== m) $('cap').textContent = m; }
function fly(f, t, k, px, pad, gy) {
  const o = f.o, w = k * (f.id === 'lourd' ? .13 : f.id === 'condor' ? .075 : .04), dead = !o.win && t > f.boom - 1.5, sep = 5.2;
  const ry = t < 0 ? pad : Math.max(H * .62, pad - t * t * 34);
  if (t < 0) { cap(String(Math.ceil(-t))); if (t > -1) { smoke(px, pad + 8, k * .3 * (t + 1), 9, 0); flame(px, pad, w, k * .12); } return rocket(f.id, 'full', px, pad, k); }
  if (gy < H + 260) smoke(px, pad + 10, k * (.3 + t * .35), 16, t * .2);
  if (dead) {
    const e = t - f.boom + 1.5; cap('Perte du véhicule'); c.globalAlpha = Math.max(0, 1 - e / 2.4);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, d = e * (40 + i % 5 * 26); c.fillStyle = ['#ff7a4d', '#ffc48a', '#fff', '#c4d0d2'][i % 4]; c.beginPath(); c.arc(px + Math.cos(a) * d, ry - k * .4 + Math.sin(a) * d + e * e * 14, (7 + i % 4 * 4) * (1 + e * .3), 0, 7); c.fill(); }
    c.globalAlpha = 1; return;
  }
  if (t < sep) { cap(t < 1.6 ? 'Décollage' : ''); flame(px, ry, w, k * (.25 + t * .03)); rocket(f.id, 'full', px, ry, k); return; }
  const a = t - sep;
  cap(a < 1.5 ? 'Séparation des étages' : a < 4.6 ? (o.back ? 'Le premier étage redescend' : '') : ORBITS[o.orb].n[0].toUpperCase() + ORBITS[o.orb].n.slice(1));
  if (a < 4.5) { // étages séparés
    const uy = ry - a * a * 16 - a * 8, by = ry + Math.min(a, 1.5) * 26 + (a > 1.5 ? (a - 1.5) ** 2 * 34 : 0);
    rocket(f.id, 'boost', px - a * 10, by, k); if (o.back && a > 1.3) flame(px - a * 10, by, w * .5, k * .13);
    if (a > .6) flame(px, uy - k * SHAPES[f.id][2] / 166, w * .5, k * .16); rocket(f.id, 'up', px, uy, k);
  } else { // déploiement au-dessus de la planète
    const R = W * 1.1, col = { lune: ['#c9c6be', '#9b988f'], mars: ['#d56a43', '#a8452a'] }[o.orb] || ['#2a9fb0', '#17607a'], q = Math.min(1, (a - 4.5) / 1.2);
    const Y = H * 1.02 + R * .82 - q * H * .12; c.fillStyle = col[1]; c.beginPath(); c.arc(W / 2, Y, R, 0, 7); c.fill(); c.fillStyle = col[0]; c.beginPath(); c.arc(W / 2 - 14, Y + 12, R * .985, 0, 7); c.fill();
    const L = o.list.flatMap(([f, n]) => Array(n).fill(f)).slice(0, 10), z = Math.min(110, W * .8 / Math.min(4, L.length));
    L.forEach((f, i) => { const cols = Math.min(4, L.length), x = W / 2 + (i % cols - (cols - 1) / 2) * z * q, y = H * .4 + Math.floor(i / 4) * z; pic(f, x - z * .42, y - z * .42 + (1 - q) * 60, z * .84, z * .84); });
  }
}
let prev = 0, skip = 0;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; time += dt;
  if (flight) {
    const b = flight.t; flight.t += dt; if (b < 2.2 && flight.t >= 2.2) sound(true); if (b < 9 && flight.t >= 9) sound(false);
    draw(); if (flight.t > (flight.o.win ? 14.5 : flight.boom + 4)) endFlight();
  } else {
    if ($('dlg').hidden && speed) { acc += dt * 1000 * speed; while (acc >= DAY) { acc -= DAY; G.tick(); dirty = true; if (G.s.day % 5 === 0) store(); } }
    if (dirty && !down) render(); if (skip++ % 2 === 0) draw();
  }
  requestAnimationFrame(loop);
}
addEventListener('visibilitychange', () => { if (document.hidden) { store(); if (audio) audio.suspend(); } else if (audio) audio.resume(); });
addEventListener('pagehide', store);
function start(d) {
  G.say = toast; let raw = d && d.s; if (!raw) try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
  if (!G.load(raw)) G.s = G.fresh(); if (d && PAGES[d.tab]) tab = d.tab; if (d && d.speed !== undefined) speed = d.speed;
  render(); requestAnimationFrame(loop);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: G.s, tab, speed }));
if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data : {});
window.capOrbite = { G, get flight() { return flight; } };
}
