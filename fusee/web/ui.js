{
const $ = id => document.getElementById(id), KEY = 'cap-orbite-v1', DAY = 2000;
let tab = 'base', speed = 1, acc = 0, flight = null, down = false, dirty = true, last = {}, muted = false, sub = 'tech', bsub = 'jeu';

/* ---------- dessins : une seule source SVG, pour les listes et pour la scène ---------- */
const SHAPES = { // demi-largeur, hauteur totale, hauteur du premier étage, couleur
  moineau: [6, 96, 58, '#f7f7f4'], faucon: [7, 140, 88, '#f7f7f4'], lourd: [7, 140, 88, '#f7f7f4'], condor: [13, 160, 92, '#c4d0d2'],
};
function rocketArt(id, part) {
  const [w, H, B, col] = SHAPES[id], c = 40, wide = id === 'lourd' || id === 'condor';
  const y0 = 170 - H, yb = 170 - B, steel = id === 'condor';
  const defs = `<defs>
    <linearGradient id="gw"><stop offset="0" stop-color="#c9cfce"/><stop offset=".16" stop-color="#fff"/><stop offset=".42" stop-color="#f1f0ea"/><stop offset=".78" stop-color="#a9b4b5"/><stop offset=".93" stop-color="#6d7f83"/><stop offset="1" stop-color="#93a3a5"/></linearGradient>
    <linearGradient id="gs"><stop offset="0" stop-color="#8c9a9d"/><stop offset=".13" stop-color="#f4f8f8"/><stop offset=".24" stop-color="#b9c6c8"/><stop offset=".4" stop-color="#dfe7e8"/><stop offset=".7" stop-color="#7c8d91"/><stop offset=".9" stop-color="#46585d"/><stop offset="1" stop-color="#8b7468"/></linearGradient>
    <linearGradient id="gk"><stop offset="0" stop-color="#1a2a2e"/><stop offset=".2" stop-color="#5d7075"/><stop offset=".5" stop-color="#2a3b40"/><stop offset="1" stop-color="#0c181b"/></linearGradient>
    <linearGradient id="gr"><stop offset="0" stop-color="#b52b14"/><stop offset=".2" stop-color="#ff7a5c"/><stop offset=".6" stop-color="#d5361c"/><stop offset="1" stop-color="#7d1c0c"/></linearGradient>
    <linearGradient id="gb" x2="0" y2="1"><stop offset="0" stop-color="#2b1d18" stop-opacity="0"/><stop offset="1" stop-color="#2b1d18" stop-opacity=".62"/></linearGradient></defs>`;
  const skin = steel ? 'url(#gs)' : 'url(#gw)';
  const body = (x, top, bot) => { let q = `<rect x="${x - w}" y="${top}" width="${2 * w}" height="${bot - top}" fill="${skin}"/>`;
    for (let y = top + 6, i = 0; y < bot - 3; y += steel ? 6.5 : 11, i++) q += `<path d="M${x - w} ${y}h${2 * w}" stroke="#0f3b46" stroke-opacity="${steel ? .4 : .24}" stroke-width=".45"/><path d="M${x - w} ${y + .5}h${2 * w}" stroke="#fff" stroke-opacity=".5" stroke-width=".35"/><path d="M${x + (i % 2 ? -.35 : .25) * w} ${y}v${Math.min(steel ? 6.5 : 11, bot - y)}" stroke="#0f3b46" stroke-opacity=".2" stroke-width=".4"/><path d="M${x - w + 1} ${y + 1.3}h${2 * w - 2}" stroke="#0f3b46" stroke-opacity=".35" stroke-width=".5" stroke-dasharray=".5 1.5"/>`;
    return q; };
  const eng = x => { const k = id === 'moineau' ? [0] : steel ? [-.72, -.36, 0, .36, .72] : [-.55, 0, .55]; return `<rect x="${x - w}" y="162" width="${2 * w}" height="4" fill="url(#gk)"/>` + k.map(i => { const r = k.length > 1 ? w * (steel ? .19 : .28) : w * .5; return `<path d="M${x + i * w - r * .5} 165.5h${r}l${r * .5} 4.5h-${r * 2}z" fill="url(#gk)"/>`; }).join(''); };
  const fins = x => steel ? `<path d="M${x - w} ${yb + 8}h-6v3h6zM${x + w} ${yb + 8}h6v3h-6z" fill="#33484d"/>` : `<path d="M${x - w} ${yb + 6}h-4v5h4zM${x + w} ${yb + 6}h4v5h-4z" fill="#33484d"/><path d="M${x - w} 164l-4 5 4-14zM${x + w} 164l4 5-4-14z" fill="#33484d"/>`;
  const boost = x => body(x, yb, 165) + eng(x) + (id === 'moineau' ? '' : fins(x)) + `<rect x="${x - w}" y="${yb}" width="${2 * w}" height="5" fill="url(#gk)"/><rect x="${x - w}" y="${yb + (165 - yb) * .55}" width="${2 * w}" height="${(165 - yb) * .45}" fill="url(#gb)"/>` + (id === 'moineau' ? '' : `<path d="M${x - w * .45} ${yb + 14}v${(165 - yb) * .5}" stroke="#23363b" stroke-opacity=".5" stroke-width=".9"/>`);
  // bouclier thermique : tuiles en quinconce
  const tiles = () => { let q = ''; for (let y = y0 + 20, i = 0; y < yb - 2; y += 3.4, i++) q += `<path d="M${c} ${y}h${w}" stroke="#7f9398" stroke-opacity=".5" stroke-width=".4"/><path d="M${c + (i % 2) * 1.8 + 1.5} ${y}v3.4m3.6-3.4v3.4m3.6-3.4v3.4" stroke="#7f9398" stroke-opacity=".5" stroke-width=".4"/>`; return q; };
  let s = defs;
  if (part !== 'up') {
    s += boost(c);
    if (id === 'lourd') for (const x of [c - 16, c + 16]) s += boost(x) + `<path d="M${x - w} ${yb}q1-14 ${w}-17 ${w - 1} 3 ${w} 17z" fill="${skin}"/>`;
  }
  if (part !== 'boost') {
    s += body(c, y0 + 22, yb);
    if (steel) s += `<path d="M${c - w} ${y0 + 22}Q${c - w + 2} ${y0 + 4} ${c} ${y0} ${c + w - 2} ${y0 + 4} ${c + w} ${y0 + 22}z" fill="${skin}"/><path d="M${c} ${y0}Q${c + w - 2} ${y0 + 4} ${c + w} ${y0 + 22}V${yb}h-${w}z" fill="url(#gk)" opacity=".88"/>` + tiles() + `<path d="M${c - w} ${yb - 4}l-9 0 9-18zM${c + w} ${yb - 4}l9 0-9-18zM${c - w} ${y0 + 20}l-5 8 5 3zM${c + w} ${y0 + 20}l5 8-5 3z" fill="#33484d"/>`;
    else { const f = w + 2; s += `<path d="M${c - w} ${y0 + 36}l-2-5V${y0 + 14}Q${c - f} ${y0 + 3} ${c} ${y0} ${c + f} ${y0 + 3} ${c + f} ${y0 + 14}v17l-2 5z" fill="url(#gw)"/><path d="M${c + .5} ${y0 + 1}V${y0 + 36}M${c - f} ${y0 + 14}h${2 * f}M${c - f} ${y0 + 31}h${2 * f}" stroke="#0f3b46" stroke-opacity=".3" stroke-width=".5" fill="none"/><circle cx="${c - w * .4}" cy="${y0 + 22}" r="2.2" fill="#e23d22"/><path d="M${c - w * .4 - 3} ${y0 + 23.5}q3-4 6-2.4" stroke="#0f3b46" stroke-width=".7" fill="none"/>`; }
    s += `<rect x="${c - w}" y="${y0 + 42}" width="${2 * w}" height="4" fill="url(#gr)"/>`;
    if (part === 'up') s += `<path d="M${c - 4} ${yb + 5}l2-5h4l2 5z" fill="#23363b"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${part ? (wide ? '10 6 60 166' : '15 6 50 166') : `${c - (H + 8) * .4} ${y0 - 4} ${(H + 8) * .8} ${H + 8}`}" width="${wide ? 180 : 150}" height="498" aria-hidden="true">${s}</svg>`;
}
const pan = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sp)" stroke="#c9d6d6" stroke-width=".9"/><path d="${[1, 2, 3, 4, 5].map(i => `M${x + w * i / 6} ${y}v${h}`).join('')}${[1, 2, 3].map(i => `M${x} ${y + h * i / 4}h${w}`).join('')}" stroke="#7fc4d6" stroke-opacity=".75" stroke-width=".5"/><path d="M${x} ${y + h}L${x + w * .55} ${y}h${w * .22}L${x + w * .22} ${y + h}z" fill="#fff" opacity=".2"/>`;
const wings = `<path d="M6 32h52" stroke="#33484d" stroke-width="2"/>` + pan(2, 24, 18, 16) + pan(44, 24, 18, 16);
const foil = (x, y, w, h) => { let q = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#sf)"/>`; for (let i = 0; i < 26; i++) { const a = TEX.hash(i, 1) * (w - 4), b = TEX.hash(i, 2) * (h - 4); q += `<path d="M${(x + a).toFixed(1)} ${(y + b).toFixed(1)}l${(1 + TEX.hash(i, 3) * 3).toFixed(1)} ${(TEX.hash(i, 4) * 2).toFixed(1)}-1.4 2z" fill="${i % 2 ? '#fff0b8' : '#7a4312'}" opacity=".45"/>`; } return q; };
const cube = foil(23, 20, 18, 24) + `<path d="M23 20h18v24H23z" fill="none" stroke="#6b3d14" stroke-width=".7"/>`;
const dish = (x, y, r) => `<path d="M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0z" fill="url(#sw)" stroke="#33484d"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .22}" fill="#cfd8d8" stroke="#33484d" stroke-width=".7"/><path d="M${x} ${y}v-7" stroke="#33484d" stroke-width="2"/>`;
const SART = {
  meteo: wings + cube + `<circle cx="32" cy="50" r="7" fill="#f7f7f4" stroke="#33484d"/><path d="M28 51a3 3 0 0 1 4-3 3 3 0 0 1 4 3z" fill="#2a9fb0"/>`,
  obs: wings + cube + `<path d="M25 44h14l3 12H22z" fill="#33484d"/><ellipse cx="32" cy="56" rx="10" ry="3" fill="#2a9fb0"/>`,
  nav: wings + cube + `<path d="M26 44v8M32 44v11M38 44v8" stroke="#33484d" stroke-width="3"/><circle cx="32" cy="32" r="5" fill="#fff" stroke="#33484d"/><path d="M32 29v3h2" stroke="#e23d22" fill="none"/>`,
  telecom: wings + cube + dish(32, 12, 11) + dish(32, 52, 6),
  internet: [8, 24, 40].map((y, i) => `<g transform="translate(${i * 5} ${y})"><rect x="6" y="4" width="16" height="7" fill="#f7f7f4" stroke="#33484d"/>${pan(23, 2, 26, 11)}</g>`).join(''),
  science: pan(6, 12, 12, 38) + pan(46, 12, 12, 38) + `<path d="M18 31h28" stroke="#33484d" stroke-width="3"/><path d="M24 8h16v46H24z" fill="url(#sw)"/><path d="M34 8h6v46h-6z" fill="#0c2a31" opacity=".22"/><path d="M24 8l-4-6 20 6z" fill="#33484d"/><rect x="24" y="40" width="16" height="4" fill="#e23d22"/>`,
  lune: `<path d="M18 44L8 58M46 44l10 14M4 58h9M51 58h9" stroke="#33484d" stroke-width="3"/><path d="M16 32h32l4 13H12z" fill="url(#sf)"/><path d="M22 32l-2 13M30 32v13M39 32l2 13M14 39h36" stroke="#6b3d14" stroke-width=".7"/><path d="M20 14h24l5 9-5 9H20l-5-9z" fill="url(#sw)"/><path d="M36 14h8l5 9-5 9h-8z" fill="#0c2a31" opacity=".22"/><circle cx="28" cy="23" r="4" fill="#2a9fb0"/>`,
  mars: `<path d="M2 56h60v6H2z" fill="#b8482d"/><path d="M8 56a24 26 0 0 1 48 0z" fill="url(#sw)"/><path d="M12 43h40M18 35h28M20 56q2-18 12-26M44 56q-2-18-12-26" stroke="#33484d" stroke-opacity=".35" stroke-width=".7" fill="none"/><path d="M36 31a24 26 0 0 1 20 25H42z" fill="#0c2a31" opacity=".2"/><path d="M27 56V44a5 5 0 0 1 10 0v12z" fill="#33484d"/><circle cx="18" cy="47" r="3.5" fill="#2a9fb0"/><circle cx="46" cy="47" r="3.5" fill="#2a9fb0"/><path d="M32 30V16l8 3-8 3" fill="#e23d22" stroke="#33484d"/>`,
};
const satArt = f => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128" aria-hidden="true"><defs><linearGradient id="sf" x2="1" y2="1"><stop offset="0" stop-color="#ffe49a"/><stop offset=".35" stop-color="#e0a03c"/><stop offset=".6" stop-color="#f6cf78"/><stop offset="1" stop-color="#8d4f16"/></linearGradient><linearGradient id="sp" x2="1" y2="1"><stop offset="0" stop-color="#2d86a8"/><stop offset=".5" stop-color="#123f66"/><stop offset="1" stop-color="#0b2742"/></linearGradient><linearGradient id="sw"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#e8ecea"/><stop offset="1" stop-color="#83969a"/></linearGradient></defs>${SART[f]}</svg>`;
const img = {}, toImg = (k, s) => { img[k] = new Image(); img[k].src = 'data:image/svg+xml,' + encodeURIComponent(s); };
for (const r in ROCKETS) for (const p of ['full', 'boost', 'up']) toImg(r + p, rocketArt(r, p));
for (const f in SATS) toImg(f, satArt(f));

/* ---------- pages ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const t0 = x => Math.floor(x).toLocaleString('fr-FR'), dec = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const btn = (a, v, txt, off, cls = '') => `<button class="b ${cls}" data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${txt}</button>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p * 100)).toFixed(1)}%"></i></div>`;
const dots = l => `<span class="dots" aria-label="niveau ${l} sur 3">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const row = (art, h, p, right = '', extra = '') => `<div class="r ${art ? '' : 'w'}">${art || ''}<div><h3>${h}</h3><div class="p">${p}</div>${extra}</div><div>${right}</div></div>`;
function upg(b) {
  const s = G.s, x = BUILD[b], l = s.lvl[b], c = x.c[l], nx = x.v[l + 1];
  return row('', x.n, `${dec(x.v[l])} ${x.u}${nx !== undefined ? `, puis ${dec(nx)}` : ' (niveau maximal)'}`, c === undefined ? '' : btn('upg', b, 'Agrandir<br>' + fmt(c), s.money < c));
}
const PAGES = {
  base() {
    const todo = G.s.finds.length, seg = [['jeu', 'Mission'], ['fin', 'Argent'], ['opt', 'Options']].map(([i, n]) => `<button class="b ${bsub === i ? '' : 'alt'}" data-a="bsub" data-v="${i}" aria-pressed="${bsub === i}">${n}${i === 'fin' && todo ? ` (${todo})` : ''}</button>`).join('');
    return `<div class="seg">${seg}</div>` + (bsub === 'fin' ? PAGES.argent() : bsub === 'opt' ? PAGES.options() : PAGES.mission());
  },
  options() {
    const old = before();
    return '<h2>Partie</h2>' + row('', 'Nouvelle partie', `Repartir de zéro au jour 1. Vous en êtes au jour ${G.s.day}.`, btn('ask0', '', 'Recommencer', 0, 'hot'))
      + (old ? row('', 'Partie précédente', `Jour ${old.day}, ${fmt(old.money)} en caisse. Elle prendra la place de la partie en cours, que vous pourrez reprendre de la même façon.`, btn('swap', '', 'Reprendre', 0, 'alt')) : '')
      + row('', 'Sauvegarde', 'Un code pour garder votre partie ou la passer sur un autre téléphone.', btn('save', '', 'Copier ou charger', 0, 'alt'))
      + '<h2>Réglages</h2>' + row('', 'Cinématiques', G.s.cine === 'court' ? 'Courtes' : 'Longues', btn('cine', '', 'Changer', 0, 'alt')) + row('', 'Son', muted ? 'Coupé' : 'Activé', btn('mute', '', muted ? 'Activer' : 'Couper', 0, 'alt')) + row('', 'Intro', 'La cinématique d’ouverture', btn('intro', '', 'Revoir', 0, 'alt'))
      + `<p class="p" style="margin-top:12px">Cap Orbite ${meta('version')}</p>`;
  },
  argent() {
    const s = G.s, line = (n, v) => v ? `<span>${n} : ${v > 0 ? '+' : '−'}${fmt(Math.abs(v))}</span><br>` : '';
    let h = `<h2>Chaque jour</h2><div class="kv"><div><b>${dec(G.income())}</b><span>M$ gagnés</span></div><div><b>${dec(G.upkeep() + G.interest())}</b><span>M$ de frais</span></div><div><b>${Math.round(s.rep)} / 100</b><span>réputation</span></div></div>`;
    h += `<p class="p">${line('Satellites et constellations', G.satRev())}${line('Brevets et licences', G.royal())}${line('Visites et boutique', G.val('visite'))}${line('Entretien', -G.upkeep())}${line('Intérêts', -G.interest())}</p>`;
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
    if (g) { const [a, b] = g.g(s); h += `<section class="goal"><div class="p">Objectif ${s.goal + 1} sur ${GOALS.length}</div><h2 style="margin:2px 0 4px">${g.n}</h2><div class="p">${g.h}</div>${b > 1 ? bar(a / b) : ''}<div class="p" style="margin-top:6px">Récompense : ${fmt(g.m)}${g.s ? `, ${g.s} recherche` : ''}</div></section>`; }
    if (s.jobs.length) h += '<h2>Contrats en cours</h2>' + s.jobs.map(j => row(satArt(j.f), SATS[j.f].n, `${esc(j.who)}<br><span class="${j.left < 20 ? 'bad' : ''}">${j.left} jours restants</span>, ${s.sats[j.f] ? 'satellite prêt' : s.lines.some(l => l.id === j.f) ? 'satellite en fabrication' : 'satellite à fabriquer'}`, `<b class="num" style="font-size:20px">${fmt(j.pay)}</b>`)).join('');
    h += '<h2>Offres des clients</h2>' + (s.offers.map(o => row(satArt(o.f), SATS[o.f].n, `${esc(o.who)}<br>${fmt(o.pay)}, dont 25 % à la signature. À lancer sous ${o.days} jours.`, btn('sign', o.i, 'Signer', s.jobs.length >= 4))).join('') || '<p class="p">Une nouvelle offre arrive dans quelques jours.</p>');
    if (G.broke()) h += row('', 'Plus d’argent ?', 'Un plan de sauvetage vous attend.', btn('bsub', 'fin', 'Voir', 0, 'hot'));
    return h;
  },
  usine() {
    const s = G.s, max = G.val('usine'), full = s.lines.length >= max;
    let h = `<h2>Chantiers (${s.lines.length} sur ${max})</h2>`;
    h += s.lines.map(l => row(l.k === 'r' ? rocketArt(l.id) : satArt(l.id), (l.k === 'r' ? ROCKETS : SATS)[l.id].n, `Prêt dans ${l.left} j`, '', bar(1 - l.left / l.tot))).join('');
    h += s.fix.map(x => row(rocketArt(x.id, x.neuf === 'vaisseau' ? 'boost' : x.neuf === 'booster' ? 'up' : ROCKETS[x.id].ship ? undefined : 'boost'), `Révision ${ROCKETS[x.id].n}`, (x.neuf ? `Avec ${x.neuf} neuf. ` : '') + (x.left > 0 ? `Prête dans ${x.left} j, ${fmt(x.pay)} à la sortie` : `Attend ${fmt(x.pay)} pour sortir`))).join('');
    if (!s.lines.length) h += '<p class="p">Rien en fabrication. Lancez une fusée ou un satellite ci-dessous.</p>';
    h += '<h2>Fusées</h2>' + Object.entries(ROCKETS).map(([i, r]) => row(rocketArt(i), `${G.has(r) ? G.ver(i) : r.n}${n(s.rockets.filter(x => x.id === i).length)}`,
      G.has(r) ? `${r.d}<br>${dec(G.cap(i))} t en orbite basse, ${r.days} j, ${r.t} t de ${r.fuel === 'k' ? 'kérosène' : 'méthane'}` : `À rechercher au labo`, G.has(r) ? btn('mk', 'r:' + i, 'Produire<br>' + fmt(r.cost), full || s.money < r.cost) : '')).join('');
    h += '<h2>Satellites, par fonction</h2>' + Object.entries(SATS).map(([i, x]) => row(satArt(i), `${x.n}${n(s.sats[i])}`,
      G.has(x) ? `${x.d}<br>${dec(x.t)} t, ${ORBITS[x.o].n}, ${x.days} j<br>${[x.rev && '+' + fmt(G.rev(i)), x.sci && '+' + dec(G.sciOf(i)) + ' recherche'].filter(Boolean).join(' et ')} par jour` : 'À rechercher au labo', G.has(x) ? btn('mk', 's:' + i, 'Produire<br>' + fmt(x.cost), full || s.money < x.cost) : '')).join('');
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
    h += s.rockets.length ? `<div class="pick" data-keep="r">${s.rockets.map(r => `<button data-a="rk" data-v="${r.u}" aria-pressed="${r.u === s.load.u}">${rocketArt(r.id)}${G.ver(r.id)}<br>${r.fl ? r.fl + (r.fl > 1 ? ' vols' : ' vol') : 'neuve'}</button>`).join('')}</div>` : `<p class="p">Aucune fusée prête. Produisez-en une à l’usine.</p>`;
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
    let h = `<h2>Satellites en service</h2><div class="kv"><div><b>${s.orbit.length}</b><span>actifs</span></div><div><b>${dec(G.satRev())}</b><span>M$ par jour</span></div><div><b>${s.st.ok} / ${s.st.launch}</b><span>tirs réussis</span></div></div>`;
    h += Object.keys(SATS).filter(f => g[f]).map(f => { const m = Math.min(...g[f].map(o => o.left)); return row(satArt(f), `${SATS[f].n} × ${g[f].length}`, `${SATS[f].rev ? '+' + fmt(G.rev(f) * g[f].length) : '+' + dec(G.sciOf(f) * g[f].length) + ' recherche'} par jour<br>${m < 40 ? '<span class="bad">' : '<span>'}prochaine fin de vie dans ${m} j</span>`); }).join('') || '<p class="p">Rien là-haut pour l’instant. Un satellite lancé sans contrat vous appartient et rapporte chaque jour.</p>';
    h += '<h2>Constellations</h2><p class="p">Dès 3 satellites du même type, les clients s’abonnent : vous touchez un bonus chaque jour et ces satellites s’usent deux fois moins vite.</p>';
    h += Object.keys(NAMES).map(f => { if (!G.has(SATS[f])) return row(satArt(f), `Constellation ${NAMES[f]}`, `${SATS[f].n}, à rechercher au labo`); const k = (g[f] || []).length, l = G.tier(f), nx = CONST[l];
      return row(satArt(f), `Constellation ${NAMES[f]}${dots(l)}`, `${l ? `Abonnements : +${fmt(G.subs(f))} par jour<br>` : ''}${nx ? `${k} sur ${nx[0]} satellites ${SATS[f].n}, puis +${nx[1] * 100} %` : `${k} satellites, bonus maximum de +${CONST[2][1] * 100} %`}`, '', nx ? bar(k / nx[0]) : ''); }).join('');
    return h;
  },
  labo() {
    const seg = [['tech', 'Recherche'], ['maj', 'Mises à jour']].map(([i, n]) => `<button class="b ${sub === i ? '' : 'alt'}" data-a="sub" data-v="${i}" aria-pressed="${sub === i}">${n}</button>`).join('');
    return `<div class="seg">${seg}</div>` + (sub === 'maj' ? PAGES.maj() : PAGES.tech());
  },
  maj() {
    const s = G.s, price = c => `${fmt(c[0])}<br>${c[1]} pts`, no = c => s.money < c[0] || s.sci < c[1];
    let h = `<div class="kv"><div><b>${t0(s.sci)}</b><span>points de recherche</span></div><div><b>${fmt(s.money)}</b><span>en caisse</span></div></div><p class="p">Une mise à jour profite aussitôt à toutes les fusées du modèle, et aux satellites déjà en orbite.</p>`;
    for (const [i, r] of Object.entries(ROCKETS)) { if (!G.has(r)) continue;
      h += `<h2>${G.ver(i)}</h2>` + row(rocketArt(i), `${dec(G.cap(i))} t en orbite basse`, r.re ? (s.tech.recup ? `${Math.round(G.back(i) * 100)} % de récupération${r.ship ? ', booster et vaisseau' : ''}` : 'Récupération à rechercher') : 'Usage unique');
      for (const [k, x] of Object.entries(UPS)) { if (k === 're' && !(r.re && s.tech.recup)) continue; const l = G.lv(i, k), c = G.upCost(i, k); h += row('', x.n + dots(l), c ? 'Prochain niveau : ' + x.t(l + 1) : x.t(l) + ' (maximum)', c ? btn('upr', i + ':' + k, price(c), no(c)) : '<b class="good">Complet</b>'); } }
    return h + '<h2>Logiciel des satellites</h2>' + Object.entries(SATS).filter(([, x]) => G.has(x)).map(([f, x]) => { const l = s.su[f] || 0, c = G.satCost(f); return row(satArt(f), x.n + dots(l), `${l ? `+${l * 12} % acquis` : 'Version d’origine'}${c ? `, puis +${(l + 1) * 12} % de rendement` : ''}`, c ? btn('ups', f, price(c), no(c)) : '<b class="good">Complet</b>'); }).join('');
  },
  tech() {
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
const OLD = 'cap-orbite-avant';
const keep = () => { try { localStorage.setItem(OLD, JSON.stringify(G.s)); } catch (e) { /* stockage indisponible */ } };
const before = () => { try { const o = JSON.parse(localStorage.getItem(OLD)); return o && o.v === 1 && typeof o.money === 'number' ? o : null; } catch (e) { return null; } };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(G.s)); } catch (e) { /* stockage indisponible : le code de sauvegarde reste possible */ } };

const ACT = {
  tab(v) { tab = v; $('main').scrollTop = 0; }, speed(v) { speed = +v; },
  upg: v => G.upgrade(v), tech: v => { if (G.research(v)) toast(`${TECHS[v].n} : acquis`); }, mk: v => G.make(...v.split(':')),
  sub(v) { sub = v; $('main').scrollTop = 0; }, upr: v => { const [i, k] = v.split(':'); if (G.updateRocket(i, k)) toast(`${G.ver(i)} : mise à jour installée`); }, ups: v => { if (G.updateSat(v)) toast(`${SATS[v].n} : mise à jour envoyée en orbite`); },
  buy: v => G.buyFuel(v, v === 'k' ? 20 : 100), valve(v) { G.s.on[v] = !G.s.on[v]; }, sign: v => { if (G.sign(+v)) toast('Contrat signé, avance reçue'); },
  bsub(v) { bsub = v; $('main').scrollTop = 0; }, ask: v => { if (G.ask(v)) toast(`Demande envoyée : réponse dans ${LOANS[v].d} jours`); }, back: v => G.payBack(v), pat: v => { if (G.patent(v)) toast('Dossier déposé'); }, sell: v => { if (G.sellFind(+v)) toast('Invention vendue'); }, use: v => { if (G.useFind(+v)) toast('Invention louée'); },
  borrow: () => G.borrow(), repay: () => G.repay(), rescue: () => G.rescue(),
  rk(v) { G.s.load.u = +v; }, more(v) { const l = G.s.load.sats; l[v] = Math.min(G.s.sats[v], (l[v] || 0) + 1); }, less(v) { const l = G.s.load.sats; l[v] = Math.max(0, (l[v] || 0) - 1); },
  ins() { G.s.load.ins = !G.s.load.ins; }, go: launch, intro, cine() { G.s.cine = G.s.cine === 'court' ? 'long' : 'court'; }, mute() { muted = !muted; }, close() { $('dlg').hidden = true; },
  ask0() { dialog(`<h2>Recommencer à zéro ?</h2><p>Vos fusées, satellites et recherches repartent du début. La partie du jour ${G.s.day} reste gardée dans Options tant que vous n’en recommencez pas une autre.</p><div class="row">${btn('close', '', 'Continuer ma partie', 0, 'alt')}${btn('wipe', '', 'Recommencer', 0, 'hot')}</div>`); },
  wipe() { keep(); $('dlg').hidden = true; G.s = G.fresh(); bsub = 'jeu'; tab = 'base'; $('main').scrollTop = 0; store(); toast('Nouvelle partie'); intro(); },
  swap() { const o = before(); if (!o) return; keep(); if (G.load(o)) { bsub = 'jeu'; $('main').scrollTop = 0; store(); toast(`Retour au jour ${G.s.day}`); } },
  save() { dialog(`<h2>Sauvegarde</h2><p>La partie est gardée automatiquement sur ce téléphone. Pour la déplacer, copiez ce code, puis collez-le sur l’autre appareil.</p><label for="code">Code de la partie</label><textarea id="code" spellcheck="false"></textarea><p id="codemsg" class="p"></p><div class="row">${btn('copy', '', 'Copier')}${btn('import', '', 'Charger ce code', 0, 'alt')}${btn('close', '', 'Fermer', 0, 'alt')}</div>`); $('code').value = btoa(JSON.stringify(G.s)); },
  copy() { $('code').select(); const m = t => { $('codemsg').textContent = t; }; const no = () => m('Copie refusée. Le code est sélectionné : copiez-le à la main.'); try { navigator.clipboard.writeText($('code').value).then(() => m('Code copié.'), no); } catch (e) { no(); } },
  import() { try { if (!G.load(JSON.parse(atob($('code').value.trim())))) throw 0; PAGES[tab](); $('dlg').hidden = true; toast('Partie chargée'); } catch (e) { $('codemsg').textContent = 'Ce code n’est pas valide. Vérifiez qu’il est complet.'; } },
};
addEventListener('pointerdown', () => { down = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { down = false; }, true);
$('app').addEventListener('click', e => {
  if (flight) { if (e.target.closest('#skip')) endCine(); else if (flight.st > .5) nextShot(); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  ACT[b.dataset.a](b.dataset.v); G.goals(); if (!flight) { render(); store(); }
});

/* ---------- lancement ---------- */
let audio = null, rumble = null, score = null;
function ctx() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); return audio; }
function hiss(sec) { const a = ctx(), b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 3; } const n = a.createBufferSource(); n.buffer = b; return n; }
function rumbleTo(v) { // grondement des moteurs, 0 = silence
  if (muted) v = 0; if (!v && !rumble) return;
  try {
    if (!rumble) { const n = hiss(2), g = audio.createGain(); n.loop = true; g.gain.value = 0; n.connect(g).connect(audio.destination); n.start(); rumble = { n, g, v: 0 }; }
    if (rumble.v !== v) { rumble.v = v; rumble.g.gain.setTargetAtTime(v, audio.currentTime, .15); }
  } catch (e) { /* le son est facultatif */ }
}
function tone(f, d) { if (muted) return; try { const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(a.destination); o.start(); o.stop(t + d); } catch (e) { /* facultatif */ } }
function bang(v) { if (muted) return; try { const n = hiss(2), g = audio.createGain(), t = audio.currentTime; n.playbackRate.value = v > .5 ? .7 : 1.6; g.gain.setValueAtTime(v * 1.6, t); g.gain.exponentialRampToValueAtTime(.001, t + (v > .5 ? 2.2 : .35)); n.connect(g).connect(audio.destination); n.start(); n.stop(t + 2.4); } catch (e) { /* facultatif */ } }
function music(sec) { // nappe d'accords, durée en secondes, 0 = fondu de sortie
  try {
    if (score) { score.gain.cancelScheduledValues(audio.currentTime); score.gain.setTargetAtTime(0, audio.currentTime, .25); const o = score; setTimeout(() => o.disconnect(), 1500); score = null; }
    if (!sec || muted) return; const a = ctx(), out = a.createGain(), lp = a.createBiquadFilter(), t = a.currentTime; lp.type = 'lowpass'; lp.frequency.setValueAtTime(260, t); lp.frequency.linearRampToValueAtTime(1300, t + sec); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.085, t + 2); lp.connect(out).connect(a.destination); score = out;
    const C = [[110, 164.8, 220, 261.6], [87.3, 174.6, 220, 261.6], [130.8, 196, 261.6, 329.6], [98, 196, 246.9, 293.7]], L = 4;
    for (let i = 0; i * L < sec + 1; i++) for (const f of C[i % 4]) for (const u of [-3, 3]) { const o = a.createOscillator(), g = a.createGain(), s = t + i * L; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = u; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.3, s + 1); g.gain.setValueAtTime(.3, s + L - .4); g.gain.linearRampToValueAtTime(0, s + L + .6); o.connect(g).connect(lp); o.start(s); o.stop(s + L + .7); }
  } catch (e) { /* facultatif */ }
}

/* ---------- scène ---------- */
const cv = $('cv'), c = cv.getContext('2d'); let W = 0, H = 0, D = 1, time = 0;
const ro = new ResizeObserver(() => { D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; draw(); }); ro.observe(cv);
const mix = (a, b, k) => 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * k)).join() + ')';
const stars = Array.from({ length: 150 }, (_, i) => [TEX.hash(i, 1), TEX.hash(i, 2), .5 + TEX.hash(i, 3) ** 4 * 1.8, i % 9 ? '#fff' : '#ffd2b0']);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pic = (k, x, y, w, h) => { const i = img[k]; if (i.complete && i.naturalWidth) c.drawImage(i, x, y, w, h); };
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
  camera();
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
    const key = [W, H, !!fl, D].join(); if (key !== landKey) { landKey = key; land = TEX.land(W, gh, D, home, off); }
    c.drawImage(land.c, 0, gy - land.T, W, land.H); if (alt) { c.fillStyle = '#35231f'; c.fillRect(0, gy + gh + 38, W, H); }
    buildings(s, gy + (fl ? gh * .45 : gh * .24));
    // projecteurs
    c.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { const x = home + d * k * .42, y = pad + 6; c.fillStyle = lg(x, y, home, pad - k * .8, 'rgba(255,232,196,.3)', 'rgba(255,232,196,0)'); c.beginPath(); c.moveTo(x, y); c.lineTo(home - k * .16, pad - k * .85); c.lineTo(home + k * .2, pad - k * .85); c.fill(); glow(x, y, 11, '255,240,210', .9); } c.globalCompositeOperation = 'source-over';
    tower(home + k * .17, pad, k, home, !fl || t < 0);
  }
  if (fl) fly(fl, t, k, px, pad, gy);
  else {
    const n = Math.min(14, s.orbit.length); for (let i = 0; i < n; i++) { const o = s.orbit[s.orbit.length - 1 - i], a = ((i / n) + (calm.matches ? 0 : time * .008)) % 1; pic(o.f, a * (W + 40) - 30, H * .3 - Math.sin(a * Math.PI) * H * .07 + (i % 2) * 12, 20, 20); }
    if (r) { rocket(r.id, 'full', px, pad, k); vapour(px, pad, k); }
    else { c.fillStyle = '#fff'; c.font = '600 15px "Barlow Condensed","Roboto Condensed",sans-serif'; c.textAlign = 'center'; c.fillText('Pas de tir libre', px - 14, pad - 14); }
    if (storm) { c.strokeStyle = '#dfeaea'; c.globalAlpha = .4; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 90; i++) { const x = i * 47 % W, y = (i * 83 + (calm.matches ? 0 : time * 420)) % H; c.moveTo(x, y); c.lineTo(x - 4, y + 13); } c.stroke(); c.globalAlpha = 1; }
  }
  if (!flight) { c.fillStyle = grain; c.globalAlpha = .55; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
function tower(x, pad, k, home, arm) {
  const h = k * .97, w = Math.max(13, k * .075), n = 9;
  c.lineWidth = 1.2; c.strokeStyle = '#172c32'; c.beginPath(); for (let i = 0; i < n; i++) { const y = pad - h * i / n, z = pad - h * (i + 1) / n; c.moveTo(x, y); c.lineTo(x + w, z); c.moveTo(x + w, y); c.lineTo(x, z); c.moveTo(x, z); c.lineTo(x + w, z); } c.stroke();
  c.fillStyle = '#172c32'; c.fillRect(x + w - 2, pad - h, 3, h); c.fillStyle = lg(x - 2, 0, x + 2, 0, '#ffc6a0', '#4c6066'); c.fillRect(x - 1.5, pad - h, 3, h);
  c.fillStyle = '#2b4248'; for (const q of [.3, .55, .8]) c.fillRect(x - 3, pad - h * q, w + 7, 2.5);
  if (arm) { for (const q of [.5, .74]) { c.fillStyle = lg(0, pad - k * q, 0, pad - k * q + 5, '#8b9b9e', '#22363b'); c.fillRect(home + k * .035, pad - k * q, x - home - k * .035, 4); } }
  c.fillStyle = '#e8482c'; c.fillRect(x + w * .3, pad - h - 9, 2, 9); if (calm.matches || Math.sin(time * 3) > -.2) { c.globalCompositeOperation = 'lighter'; glow(x + w * .3 + 1, pad - h - 9, 12, '255,70,40', .95); c.globalCompositeOperation = 'source-over'; }
  c.fillStyle = lg(0, pad, 0, pad + 8, '#8a989a', '#24373c'); c.fillRect(home - k * .17, pad, k * .34 + w + 8, 7); c.strokeStyle = 'rgba(10,24,28,.6)'; c.lineWidth = 1; c.beginPath(); for (let q = home - k * .17 + 6; q < x + w + 6; q += 8) { c.moveTo(q, pad + 1); c.lineTo(q, pad + 7); } c.stroke();
  c.fillStyle = '#152428'; c.fillRect(home - k * .13, pad + 7, 5, 8); c.fillRect(home + k * .13, pad + 7, 5, 8);
}
function rocket(id, part, x, y, k) { const w = id === 'lourd' || id === 'condor' ? 60 : 50; pic(id + part, x - k * w / 332, y - k * 164 / 166, k * w / 166, k); }
function buildings(s, y) {
  const u = Math.min(W / 400, 1.5), n = s.lvl.usine + 1; c.fillStyle = 'rgba(28,16,16,.45)'; c.beginPath(); c.ellipse((20 + n * 16) * u, y + 2, (22 + n * 18) * u, 5 * u, 0, 0, 7); c.fill();
  for (let i = 0; i < n; i++) {
    const x = (8 + i * 31) * u, w = 29 * u, h = (34 + (i % 2) * 6) * u, on = i < s.lines.length;
    c.fillStyle = lg(x, 0, x + w, 0, '#f6e3d2', '#d9c0b0', '#8e7870'); c.fillRect(x, y - h, w, h); c.fillStyle = lg(0, y - h, 0, y, 'rgba(60,34,32,0)', 'rgba(60,34,32,.5)'); c.fillRect(x, y - h, w, h);
    c.fillStyle = 'rgba(70,44,40,.28)'; for (let q = 2; q < w; q += 2.6 * u) c.fillRect(x + q, y - h, .7, h);
    c.fillStyle = lg(0, y - h - 5 * u, 0, y - h + 2, '#f4694b', '#9c2a17'); c.beginPath(); c.moveTo(x - 1, y - h + 1); c.quadraticCurveTo(x + w / 2, y - h - 9 * u, x + w + 1, y - h + 1); c.fill();
    c.fillStyle = on ? lg(0, y - h * .6, 0, y, '#fff2c4', '#ffb75e') : lg(0, y - h * .6, 0, y, '#33484d', '#18272b'); c.fillRect(x + 6 * u, y - h * .58, 16 * u, h * .58); c.fillStyle = 'rgba(20,16,18,.4)'; for (let q = 0; q < 5; q++) c.fillRect(x + 6 * u, y - h * .58 + q * h * .115, 16 * u, .8); c.fillRect(x + 13.6 * u, y - h * .58, .9, h * .58);
    c.fillStyle = '#ffe3a0'; for (let q = 0; q < 3; q++) c.fillRect(x + (6 + q * 6) * u, y - h * .8, 3.6 * u, 2.6 * u);
    if (on) { c.globalCompositeOperation = 'lighter'; glow(x + 14 * u, y - 3, 24 * u, '255,180,90', .6); c.globalCompositeOperation = 'source-over'; }
  }
  let x = (20 + n * 31) * u;
  for (const [f, a, b] of [['k', '#ff8a66', '#d5361c'], ['m', '#7fe0ee', '#1d8496']]) { if (!G.has(FUEL[f])) continue;
    const q = s.lvl[FUEL[f].cuve], w = 20 * u, h = (24 + q * 5) * u, p = s.fuel[f] / G.val(FUEL[f].cuve), l = (h - 6 * u) * p;
    c.fillStyle = lg(x, 0, x + w, 0, '#b9b2aa', '#fffaf2', '#d9d0c8', '#7d706a'); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.quadraticCurveTo(x + w / 2, y - h - 9 * u, x + w, y - h); c.lineTo(x + w, y); c.fill();
    c.strokeStyle = 'rgba(60,44,42,.35)'; c.lineWidth = .7; c.beginPath(); for (let z = 0; z < h; z += 6 * u) { c.moveTo(x, y - z); c.lineTo(x + w, y - z); } c.stroke(); // échelle
    c.strokeStyle = '#54433f'; c.beginPath(); c.moveTo(x + w * .76, y); c.lineTo(x + w * .76, y - h); c.moveTo(x + w * .9, y); c.lineTo(x + w * .9, y - h); for (let z = 2; z < h; z += 3) { c.moveTo(x + w * .76, y - z); c.lineTo(x + w * .9, y - z); } c.stroke();
    c.fillStyle = '#1f2f34'; c.fillRect(x + 4 * u, y - h + 3 * u, 5.5 * u, h - 6 * u); c.fillStyle = lg(x + 4 * u, 0, x + 9.5 * u, 0, a, b); c.fillRect(x + 4 * u, y - 3 * u - l, 5.5 * u, l); x += 26 * u; }
}
/* ---------- cinématiques : une liste de plans { d: durée, f: dessin(t, p), cap, tele, snd, fade } ---------- */
let view = { z: 1, x: 0, y: 0 }, shake = 0;
const ease = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }, mid = (a, b, p) => a + (b - a) * p;
function camera() {
  const z = view.z, hx = W / 2 / z, hy = H / 2 / z, x = Math.max(hx, Math.min(W - hx, view.x)), y = Math.max(hy, Math.min(H - hy, view.y)), q = calm.matches ? 0 : shake;
  c.setTransform(D * z, 0, 0, D * z, D * (W / 2 - x * z + Math.sin(time * 61) * q), D * (H / 2 - y * z + Math.cos(time * 53) * q));
}
const look = (z = 1, x = W / 2, y = H / 2, q = 0) => { view = { z, x, y }; shake = q; camera(); };
function cap(m) { if ($('cap').textContent !== m) { $('cap').textContent = m; $('cap').className = /^\d$/.test(m) ? 'count' : ''; } }
const add = f => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
function vapour(px, pad, k) { if (calm.matches) return; for (let i = 0; i < 6; i++) { const a = (time * .28 + i / 6) % 1, z = k * (.05 + a * .2); c.globalAlpha = .5 * (1 - a) * Math.min(1, a * 6); c.drawImage(TEX.puffs[i % 4], px - k * .03 - a * k * .26 - z / 2, pad - k * (i % 2 ? .34 : .12) + a * k * .06 - z / 2, z, z); } c.globalAlpha = 1; }
function blast(x, y, e, k) {
  if (e < 0) return; c.globalAlpha = Math.max(0, 1 - e / 3);
  add(() => { glow(x, y, k * (.4 + e * .9), '255,150,70', Math.max(0, 1 - e * .7)); glow(x, y, k * .5, '255,255,230', Math.max(0, 1 - e * 1.4)); });
  for (let i = 0; i < 30; i++) { const a = i * 2.4, d = e * (30 + i % 5 * 24), z = (34 + i % 4 * 22) * (.6 + e * .7); c.drawImage(TEX.puffs[i % 4], x + Math.cos(a) * d - z / 2, y + Math.sin(a) * d + e * e * 8 - z / 2, z, z); }
  for (let i = 0; i < 34; i++) { const a = i * 1.7, d = e * (90 + i % 6 * 34), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d + e * e * 34; c.fillStyle = i % 3 ? '#ffb060' : '#8a9a9d'; c.save(); c.translate(u, v); c.rotate(a + e * 5); c.fillRect(-3, -1.5, 4 + i % 4 * 2, 3); c.restore(); }
  c.globalAlpha = 1; if (e < .22) { c.fillStyle = `rgba(255,246,226,${.85 * (1 - e / .22)})`; c.fillRect(-W, -H, W * 3, H * 3); }
}
const WIDE = { moineau: .04, faucon: .04, lourd: .13, condor: .075 };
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
  const k = Math.min(H * 2.3, W * 5), wide = f.id === 'condor' ? .75 : 1; c.save(); c.translate(W * .2, H * .72); c.rotate(.09); flame(0, 0, k * .045 * wide, H * .42); rocket(f.id, 'boost', 0, 0, k * wide); c.restore();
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
  cap(t < touch - .4 ? f.id === 'lourd' ? 'Le corps central vise la barge' : 'Retour du premier étage' : good ? 'Étage posé' : t > touch ? 'Étage perdu' : '');
}
// --- retours sur terre ---
function dusk(hz, t) {
  c.fillStyle = lg(0, 0, 0, hz, '#123f52', '#7d6674', '#e88f6c', '#ffd49a'); c.fillRect(-W, -H, W * 3, H * 3); add(() => glow(W * .24, hz - 14, W * .6, '255,170,96', .42)); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(W * .24, hz - 14, W * .055, 0, 7); c.fill();
  [[-.1, .2, 1], [.45, .1, 0], [.5, .36, 2]].forEach(([u, v, i]) => c.drawImage(TEX.clouds[i], W * u + t * 3, H * v, W * .8, W * .27));
}
const shore = (hz, x, dy) => { const l = TEX.lz(W, H - hz, D, x, dy); c.drawImage(l.c, 0, hz - l.T, W, l.H); };
function booster(id, x, y, k, tilt, legs, fl) { // premier étage, pieds dépliables
  c.save(); c.translate(x, y - legs * k * .035); c.rotate(tilt); if (fl) flame(0, 0, k * (id === 'condor' ? .05 : .026), k * fl);
  if (id !== 'condor') { const w = k * 7 / 166; c.lineCap = 'round'; for (const e of [-1, 1]) { c.strokeStyle = e < 0 ? '#53686d' : '#1c2c30'; c.lineWidth = k * .011; c.beginPath(); c.moveTo(e * w, -k * .1 * (1 - legs * .5)); c.lineTo(e * (w + legs * k * .085), mid(-k * .02, k * .035, legs)); c.moveTo(e * w, -k * .02); c.lineTo(e * (w + legs * k * .085), mid(-k * .02, k * .035, legs)); c.stroke(); } }
  rocket(id === 'lourd' ? 'faucon' : id, 'boost', 0, 0, k); c.restore();
}
function landZone(f, t, p, good) { // Faucon : atterrissage sur la terre ferme, à deux pour la Faucon lourd
  const hz = H * .6, deck = H * .8, touch = 4, k = Math.min(H * .5, 440), two = f.id === 'lourd', X = two ? [.35, .67] : [.5];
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
function ship(x, y, k, rot, fl) { // vaisseau Condor, positionné par son centre
  c.save(); c.translate(x, y); c.rotate(rot); if (fl) flame(0, k * .205, k * .04, k * fl); rocket('condor', 'up', 0, k * .759, k); c.restore();
}
function catcher(x, base, h) { // tour de capture
  const w = Math.max(26, W * .085), n = 10; c.lineWidth = 2.2; c.strokeStyle = '#172c32'; c.beginPath();
  for (let i = 0; i < n; i++) { const y = base - h * i / n, z = base - h * (i + 1) / n; c.moveTo(x, y); c.lineTo(x + w, z); c.moveTo(x + w, y); c.lineTo(x, z); c.moveTo(x, z); c.lineTo(x + w, z); } c.stroke();
  c.fillStyle = lg(x - 3, 0, x + 3, 0, '#ffc6a0', '#4c6066'); c.fillRect(x - 3, base - h, 6, h); c.fillStyle = lg(x + w - 3, 0, x + w + 4, 0, '#33484d', '#12242a'); c.fillRect(x + w - 3, base - h, 7, h); c.fillStyle = '#2b4248'; c.fillRect(x - 7, base - h - 6, w + 16, 8);
  add(() => glow(x + w / 2, base - h - 12, 18, '255,70,40', .9)); return w;
}
function arm(x, y, tip, off, front) { // un bras : poutre treillis entre la tour et le véhicule
  const y2 = y + off, q = front ? 9 : 7; c.fillStyle = lg(0, y - q, 0, y + q, front ? '#a9b8ba' : '#50666c', front ? '#3a4f55' : '#1d3238'); c.beginPath(); c.moveTo(x + 14, y - q); c.lineTo(tip, y2 - q * .6); c.lineTo(tip, y2 + q * .6); c.lineTo(x + 14, y + q); c.fill();
  c.strokeStyle = 'rgba(12,26,31,.6)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 9; i++) { const u = mid(x, tip, i / 9), v = mid(y, y2, i / 9); c.moveTo(u, v - q * .8); c.lineTo(u - 6, v + q * .8); } c.stroke(); if (front) { c.fillStyle = '#e23d22'; c.fillRect(tip, y2 - q * .6, 7, q * 1.2); }
}
function capture(part, t, p, good) { // la tour attrape le booster ou le vaisseau
  const hz = H * .62, deck = H * .82, B = part === 'boost', touch = B ? 4.2 : 5, k = Math.min(H * .62, W * 1.35), x = W * .43, tx = W * .68, ay = deck - k * .56, a = Math.max(0, 1 - t / touch), on = t < touch, dead = !on && !good, shut = good ? ease((t - touch + 1) / 1) : ease((t - touch + 1) / 1) * .5;
  look(mid(1, 1.2, ease(p)), W * .52, H * .58, t > touch - 1.8 && t < touch + .3 ? 3.5 : dead ? Math.max(0, 14 - (t - touch) * 8) : 0); dusk(hz, t); shore(hz, W * .6, deck - hz - 9);
  catcher(tx, deck + 4, k * .86); arm(tx, ay, x - k * .1, -k * .07 * (1 - shut), false);
  const near = ease((t - touch + 1.8) / 1.6); if (near > 0) smoke(x, deck + 12, W * .36 * near, 18, t * .8, on ? .7 : Math.max(0, .7 - (t - touch) * .4));
  if (dead) blast(x, ay + k * .15, t - touch, k * .9);
  else if (B) booster('condor', x - a * a * W * .5, ay + k * 84 / 166 - a * a * H * 1.15, k, -.2 * a * Math.min(1, a * 3) + (good ? 0 : ease((t - 3) / 1.2) * .3), 0, on && t > .7 ? mid(.2, .26, near) : 0);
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
  const k = Math.min(H * 1.25, W * 2.6), [w, h, B] = SHAPES[f.id], S = img[f.id + 'up'], iw = S.naturalWidth || 150, x = W / 2, y = H * .8 + k * B / 166 * .78, open = ease((t - 1) / 2.6), u = k / 498, fy = (170 - h + 36 - 6) * 3, top = y - k * 164 / 166;
  look(mid(1.25, 1, ease(p)), W / 2, H * .45, t > 1 && t < 1.35 ? 4 : 0); space(); globe('earth', H * .82, Math.max(W * 1.3, H * .85)); lens(W * .9, H * .18, .8);
  const ship = f.o.list[0][0], z = k * 2 * (w + 3) / 166 * 1.25; if (!S.complete) return;
  c.drawImage(S, 0, fy, iw, 498 - fy, x - iw * u / 2, top + fy * u, iw * u, (498 - fy) * u);
  if (open > .02) pic(ship, x - z / 2, top + fy * u - z * .92, z, z);
  for (const e of [-1, 1]) { c.save(); c.translate(x + e * open * W * .42, top + fy * u - open * k * .03 + open * open * k * .1); c.rotate(e * open * .85); const sx = e < 0 ? 0 : iw / 2; c.drawImage(S, sx, 0, iw / 2, fy, e < 0 ? -iw * u / 2 : 0, -fy * u, iw * u / 2, fy * u); c.restore(); }
  add(() => glow(x, top + fy * u, k * .12, '255,214,150', t > 1 ? Math.max(0, .9 - (t - 1) * 1.4) : 0));
}
function deploy(f, t, p) { // satellites au-dessus de la planète
  const o = f.o, kind = o.orb === 'lune' || o.orb === 'mars' ? o.orb : 'earth', q = ease(t / 2), far = { leo: .7, meo: .78, geo: .86 }[o.orb] || .7;
  look(mid(1.12, 1, ease(p)), W / 2, H * .5); space(); lens(W * mid(.02, .2, p), H * .2, .8); globe(kind, H * (1 - (1 - far) * q), Math.max(W * .95, H * .62) * (o.orb === 'geo' ? .7 : 1));
  const L = o.list.flatMap(([f, n]) => Array(n).fill(f)).slice(0, 10), cols = Math.min(4, L.length), z = Math.min(150, W * .85 / cols);
  L.forEach((s, i) => { const x = W / 2 + (i % cols - (cols - 1) / 2) * z * ease((t - i * .12) / 2), y = H * .42 + Math.floor(i / 4) * z * .9 + (1 - q) * H * .3; c.save(); c.translate(x, y); c.rotate(Math.sin(t * .5 + i) * .12 + (1 - q) * .8); const r = z * .9 * mid(.35, 1, q); pic(s, -r / 2, -r / 2, r, r); c.restore(); const g = (t * .5 + i * .3) % 1; if (g < .12) add(() => glow(x - r * .3, y - r * .05, 26, '255,255,255', .9)); });
}
function ground(kind, t, p) { // arrivée sur la Lune ou sur Mars
  const mars = kind === 'mars', gy = H * .76, touch = 3.8, a = Math.max(0, 1 - t / touch), z = Math.min(H * .24, W * .5), x = W * .52 + a * a * W * .2, y = gy - a * a * H * .85;
  look(mid(1, 1.25, ease(p)), W * .5, H * .66, t > 2 && t < touch ? 2.5 : 0);
  if (mars) { c.fillStyle = lg(0, 0, 0, gy, '#3b2430', '#a65b44', '#efb084'); c.fillRect(-W, -H, W * 3, H * 3); add(() => { glow(W * .24, gy - H * .16, W * .5, '150,200,230', .5); glow(W * .24, gy - H * .16, W * .07, '255,255,250', 1); }); for (let i = 0; i < 3; i++) { c.globalAlpha = .35; c.drawImage(TEX.clouds[i], W * (i * .35 - .2) + t * 5, H * (.18 + i * .1), W * .8, W * .2); } c.globalAlpha = 1; }
  else { c.fillStyle = '#020507'; c.fillRect(-W, -H, W * 3, H * 3); for (const [u, v, r, col] of stars) { c.fillStyle = col; c.fillRect(u * W, v * gy, r, r); } const R = W * .17; add(() => glow(W * .25, gy - H * .085, R * 1.7, '110,200,230', .35)); c.drawImage(TEX.planet('earth'), W * .25 - R, gy - H * .085 - R * .917, R * 2, R * 2 * 330 / 720); }
  c.drawImage(TEX.surface(kind, W, H, D), 0, gy - H * .16, W, H * .5);
  const old = Math.min(5, G.s.st.sat[kind] || 0); for (let i = 0; i < old; i++) { const q = z * (.36 + i % 2 * .1), u = [.84, .14, .3, .7, .95][i] * W, v = gy - H * .015 + i % 2 * H * .012; if (mars) add(() => glow(u, v - q * .3, q * .8, '255,190,110', .5)); pic(kind, u - q / 2, v - q, q, q); }
  c.fillStyle = 'rgba(14,8,8,.42)'; c.beginPath(); c.ellipse(W * .52 + z * .12, gy + 2, z * .5 * (1.1 - a * .8), z * .06, 0, 0, 7); c.fill();
  const near = ease((t - 2) / 1.6), on = t < touch; if (on) flame(x, y - z * .06, z * .07, z * mid(.35, .5, near));
  pic(kind, x - z / 2, y - z * (mars ? .97 : .92), z, z);
  if (near) { smoke(W * .52, gy + 8, W * .42 * near, 20, t * .7, on ? .75 : Math.max(0, .75 - (t - touch) * .4)); if (mars) { c.globalAlpha = .2 * near; c.fillStyle = '#d9784f'; c.fillRect(-W, gy - H * .05, W * 3, H * .3); c.globalAlpha = 1; } }
  if (!on && mars) { const b = ease((t - touch) / 1.2); add(() => glow(x, y - z * .35, z * .8, '255,196,110', .6 * b)); }
  cap(t < touch ? (mars ? 'Descente vers Mars' : 'Descente vers la Lune') : mars ? (old ? `Habitat n° ${G.s.st.sat.mars + 1} sur Mars` : 'Premier habitat sur Mars') : old ? `Module n° ${G.s.st.sat.lune + 1} sur la Lune` : 'Contact avec la Lune');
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

// --- montages ---
const sceneAt = t => scene({ ...flight, t });
function launchShots(f) {
  const o = f.o, short = G.s.cine === 'court', L = [], pad = () => [W * .72, H - Math.max(90, H * .16) * .5], k = () => Math.min(H * .34, 300);
  if (!short) L.push({ d: 3.4, fade: 1, cap: `${ROCKETS[f.id].n}, pleins terminés`, tele: [0, 0, 0, 0], f(t, p) { const [x, y] = pad(); look(2.6, x + 10, mid(y - 20, y - k() * .85, ease(p))); sceneAt(0); } });
  L.push({ d: 3, snd: t => t > 1.9 ? .45 : 0, tele: [0, 0, 0, 0], beep: [0, 1, 2], f(t, p) { const [x, y] = pad(); cap(String(Math.max(1, Math.ceil(3 - t)))); look(short ? 1.4 : mid(2.9, 2.3, p), x, y - 30, t > 2 ? (t - 2) * 5 : 0); sceneAt(t); } });
  if (!o.win) { L.push({ d: f.boom + 3, snd: t => t < f.boom ? .7 : 0, boom: f.boom, tele: [0, 11, 0, 1900], f(t) { cap(t < 1.6 ? 'Décollage' : t > f.boom + .5 ? 'Perte du véhicule' : ''); look(t < 1 ? mid(1.5, 1, ease(t)) : 1, W * .6, H * .6, t < f.boom ? Math.max(1.2, 6 - t * 2) : Math.max(0, 15 - (t - f.boom) * 9)); sceneAt(3 + t); } }); return L; }
  L.push({ d: short ? 3.2 : 4.6, snd: .7, tele: [0, 14, 0, 2300], f(t) { cap(t < 1.8 ? 'Décollage' : ''); look(mid(1.5, 1, ease(t / 1.6)), W * .6, H * .65, Math.max(1, 7 - t * 2)); sceneAt(3 + t); } });
  if (!short) L.push({ d: 4, snd: .5, cap: 'Caméra embarquée', tele: [14, 62, 2300, 7600], f: (t, p) => onboard(f, t, p) });
  L.push({ d: short ? 2.4 : 3.6, snd: t => t < .7 ? .4 : .12, clank: .7, cap: 'Séparation des étages', tele: [66, 98, 7900, 9200], f: (t, p) => split(f, t, p) });
  // mode court : on entre dans le plan juste avant le contact
  const back = (d, touch, ok, f) => { const z = short ? touch - 2 : 0; L.push({ d: d - z, fade: 1, snd: t => t + z > .8 && t + z < touch ? .55 : 0, clank: ok ? touch - z : 0, boom: ok ? 0 : touch - z, f: (t, p) => f(t + z, (t + z) / d) }); };
  if (o.R.re && G.s.tech.recup) {
    if (f.id === 'condor') back(6.6, 4.2, o.back, (t, p) => capture('boost', t, p, o.back));
    else { back(6.4, 4, o.back, (t, p) => landZone(f, t, p, o.back)); if (f.id === 'lourd' && o.back && !short) back(6.2, 4, true, (t, p) => barge(f, t, p, 6.2, true)); }
  }
  if (!short && f.id !== 'condor') L.push({ d: 4, fade: 1, clank: 1, cap: 'Ouverture de la coiffe', tele: [140, 190, 16000, 24000], f: (t, p) => fairing(f, t, p) });
  const orb = ORBITS[o.orb].n; L.push({ d: short ? 3 : 4.6, fade: 1, cap: o.orb === 'lune' ? 'En vue de la Lune' : o.orb === 'mars' ? 'En vue de Mars' : orb[0].toUpperCase() + orb.slice(1), tele: { leo: [550, 550, 27300, 27300], meo: [20200, 20200, 13900, 13900], geo: [35786, 35786, 11100, 11100] }[o.orb], f: (t, p) => deploy(f, t, p) });
  if (o.home) { if (!short) L.push({ d: 4.4, fade: 1, snd: .35, cap: 'Rentrée du vaisseau', tele: [95, 58, 26500, 13000], f: reentry }); back(7.6, 5, o.ship, (t, p) => capture('up', t, p, o.ship)); }
  if (o.orb === 'lune' || o.orb === 'mars') L.push({ d: 6.6, fade: 1, snd: t => t < 3.8 ? .3 : 0, clank: 3.8, f: (t, p) => ground(o.orb, t, p) });
  return L;
}
const introShots = () => [
  { d: 4.6, fade: 1, cap: 'Cap Orbite', f(t, p) { look(mid(1.3, 1, ease(p)), W / 2, H * .6); space(); lens(W * mid(.1, .3, p), H * .3, ease(t / 2)); globe('earth', H * .66, Math.max(W, H * .62)); const x = mid(-.1, 1.05, p) * W; c.save(); c.translate(x, H * .5 - Math.sin(p * 3) * 30); c.rotate(-.25); pic('telecom', -34, -34, 68, 68); c.restore(); } },
  { d: 4.4, fade: 1, cap: 'Un atelier, une cuve, une seule fusée', f(t, p) { look(mid(1.9, 1.5, ease(p)), mid(W * .1, W * .62, ease(p)), H * .7); scene(null); } },
  { d: 4.2, cap: 'Votre premier pas de tir', f(t, p) { look(mid(2.4, 1, ease(p)), W * .72, mid(H * .72, H * .5, ease(p))); scene(null); } }];
const rollShots = id => [{ d: 6, fade: 1, snd: t => t > .6 && t < 2.6 ? .12 : 0, clank: .6, f(t, p) { cap(t > 2 ? `Nouvelle fusée : ${ROCKETS[id].n}` : ''); hangar(id, t, p); } }];

function play(f) { flight = { ...f, t: 0, i: 0, st: 0 }; flight.shots = f.make(flight); $('app').classList.add('fly'); $('toast').replaceChildren(); music(flight.shots.reduce((a, s) => a + s.d, 0)); cap(''); }
function nextShot() { flight.i++; flight.st = 0; cap(''); rumbleTo(0); if (flight.i >= flight.shots.length) endCine(); }
function endCine() { const f = flight; if (!f) return; rumbleTo(0); music(0); flight = null; look(); cap(''); $('tele').textContent = ''; $('app').classList.remove('fly'); f.done(); }
function cine(dt) {
  if (!W) return; const f = flight, s = f.shots[f.i], b = f.st, t = f.st += dt, hit = x => x && b < x && t >= x, p = Math.min(1, t / s.d); f.t += dt;
  if (s.cap) cap(s.cap); if (s.beep) for (const x of s.beep) if (b <= x && t > x) tone(x === 2 ? 1040 : 780, .16);
  if (hit(s.boom)) bang(1); if (hit(s.clank)) bang(.25); rumbleTo(typeof s.snd === 'function' ? s.snd(t) : s.snd || 0);
  const q = s.tele, v0 = q && mid(q[2], q[3], p); $('tele').textContent = q ? `Altitude ${t0(mid(q[0], q[1], p))} km\nVitesse ${t0(Math.round(v0 / 10) * 10)} km/h` : '';
  s.f(t, p); c.setTransform(D, 0, 0, D, 0, 0); // vignette, grain et cadre
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .72); v.addColorStop(0, 'rgba(2,10,14,0)'); v.addColorStop(1, 'rgba(2,10,14,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.fillStyle = grain; c.globalAlpha = .55; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  const nx = f.shots[f.i + 1], k = Math.max(s.fade ? 1 - t / .45 : 0, nx && nx.fade ? 1 - (s.d - t) / .3 : 0); if (k > 0) { c.fillStyle = `rgba(2,8,11,${Math.min(1, k)})`; c.fillRect(0, 0, W, H); }
  const bar = H * .075 * ease(f.t / .7); c.fillStyle = '#02080b'; c.fillRect(0, 0, W, bar); c.fillRect(0, H - bar, W, bar);
  if (t >= s.d) nextShot();
}
function launch() { const o = G.roll(); if (!o) return; if (o.win && (o.orb === 'lune' || o.orb === 'mars')) TEX.planet(o.orb); play({ o, id: o.r.id, boom: 2.4 + Math.random() * 1.6, make: launchShots, done: () => landed(o) }); }
function landed(o) {
  const out = G.land(o); G.goals(); render(); store();
  dialog(`<h2>${o.win ? (o.orb === 'mars' ? 'Mars est habitée' : o.orb === 'lune' ? 'Alunissage réussi' : 'Mise en orbite réussie') : 'La fusée a explosé'}</h2><ul>${out.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Continuer', 0, 'big')}`);
}
function intro() { play({ make: introShots, done() { G.s.seen.intro = 1; render(); store(); } }); }
function draw() { if (W && G.s && !flight) { look(); scene(null); } }
let prev = 0, skip = 0;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000 || 0); prev = now; time += dt;
  if (flight) cine(dt);
  else {
    if ($('dlg').hidden && speed) { acc += dt * 1000 * speed; while (acc >= DAY) { acc -= DAY; G.tick(); dirty = true; if (G.s.day % 5 === 0) store(); } }
    const nu = !down && $('dlg').hidden && G.s.rockets.find(r => !G.s.seen[r.id]); if (nu) { G.s.seen[nu.id] = 1; play({ make: () => rollShots(nu.id), done() { render(); store(); } }); return requestAnimationFrame(loop); }
    if (dirty && !down) render(); if (skip++ % 2 === 0) draw();
  }
  requestAnimationFrame(loop);
}
addEventListener('visibilitychange', () => { if (document.hidden) { store(); if (audio) audio.suspend(); } else if (audio) audio.resume(); });
addEventListener('pagehide', store);
// --- version et nouveautés ---
const meta = n => document.querySelector(`meta[name=${n}]`).content;
function whatsNew(had) {
  const v = meta('version'); let old = null; try { old = localStorage.getItem('cap-orbite-version'); localStorage.setItem('cap-orbite-version', v); } catch (e) { return; }
  if (had && old !== v) dialog(`<h2>Nouveautés de la version ${esc(v)}</h2><ul>${meta('nouveautes').split('|').map(x => `<li>${esc(x)}</li>`).join('')}</ul>${btn('close', '', 'Jouer', 0, 'big')}`);
}
function start(d) {
  G.say = toast; let raw = d && d.s; if (!raw) try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
  const had = G.load(raw); if (!had) G.s = G.fresh(); if (d && PAGES[d.tab]) tab = d.tab; if (d && d.speed !== undefined) speed = d.speed;
  document.documentElement.style.setProperty('--grain', `url(${TEX.grain.toDataURL()})`); render(); if (!G.s.seen.intro && !calm.matches) intro(); whatsNew(had && !flight); requestAnimationFrame(loop); setTimeout(() => TEX.planet('earth'), 1500);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ s: G.s, tab, speed }));
if (hot && hot.ready) hot.ready(start); else start(hot ? hot.data : {});
window.capOrbite = { save: store, updateReady() { toast('Mise à jour téléchargée. Elle s’installera à votre prochain retour dans le jeu.'); }, G, get flight() { return flight; } };
}
