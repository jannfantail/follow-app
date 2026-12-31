// Joue des parties entières avec un joueur automatique : vérifie les invariants et l'équilibrage.
// Usage : node fusee/test/sim.js
const assert = require('assert');
const { STORIES, DAILY, LANDS, DOMAINS, TALENTS, CORE, MODS, SW, SH, mor, FAR, PLANS, MODES, SITES, SOS, ACHS, BOT, KEEP, PARTS, COL, EVENTS, LOANS, G, SATS, ROCKETS, TECHS, BUILD, GOALS, FUEL, ORBITS } = require('../web/game.js');
{ const born = G.fresh; G.fresh = m => ({ ...born.call(G, m), pace: 3600 }); } // un jour d'une heure : le mode automatique a le droit de travailler
G.dice = () => 1; // pas d'incident au hasard dans les essais
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MARS = GOALS.findIndex(g => g.n.includes('habitat sur Mars')), NET = GOALS.findIndex(g => g.n.includes('lots internet'));
const ORDER = ['obs', 'faucon', 'avio', 'recup', 'equipage', 'station', 'nav', 'telecom', 'internet', 'science', 'moteurs', 'lourd', 'rapide', 'longue', 'lune', 'metha', 'condor', 'mars'];
function play(seed, max) {
  G.rnd = rng(seed); G.s = G.fresh(); const when = [];
  for (let d = 0; d < max && G.s.goal <= MARS; d++) {
    const s = G.s, best = s.tech.condor && s.st.sat.lune ? 'condor' : s.tech.lourd && s.tech.lune && !s.st.sat.lune ? 'lourd' : s.tech.faucon ? 'faucon' : 'moineau';
    const R = ROCKETS[best];
    const t = ORDER.find(i => !s.tech[i] && G.open(i)); if (t) G.research(t);
    const crewed = s.tech.equipage && best !== 'moineau' && !s.st.sat.capsule, build = s.tech.station && s.goal > NET && !(s.sta.m.coeur && s.sta.m.solaire && s.sta.m.hotel);
    for (const o of [...s.offers]) if (s.jobs.length < 1 && !(s.money > 90 && (crewed || build)) && !['lune'].includes(o.f)) G.sign(o.i);
    const res = s.debt ? 5 : 8;
    const want = [FUEL[R.fuel].cuve, FUEL[R.fuel].raff];
    if (G.val(want[0]) < R.t && s.money > BUILD[want[0]].c[s.lvl[want[0]]]) G.upgrade(want[0]);
    if (R.t / G.val(want[1]) > 14 && s.money > res + BUILD[want[1]].c[s.lvl[want[1]]]) G.upgrade(want[1]);
    for (const b of ['usine', 'labo', 'pas']) { const c = BUILD[b].c[s.lvl[b]]; if (c && s.money > c * 2 + 10) G.upgrade(b); }
    const nr = s.rockets.filter(r => r.id === best).length + s.fix.filter(r => r.id === best).length + s.lines.filter(l => l.k === 'r' && l.id === best).length;
    if (nr < 1) G.make('r', best);
    let f = s.jobs.map(j => j.f).find(f => !(s.sats[f] > 0) && !s.lines.some(l => l.id === f));
    if (!f) {
      const goalSat = s.tech.lune && !s.st.sat.lune ? 'lune' : s.tech.mars && s.tech.condor ? 'mars' : null;
      const pool = goalSat ? [goalSat] : ['telecom', 'nav', 'internet', 'science', 'obs', 'meteo'].filter(i => G.has(SATS[i]) && ROCKETS[best].cap * ORBITS[SATS[i].o].k >= SATS[i].t);
      f = pool.sort((a, b) => s.orbit.filter(o => o.f === a).length - s.orbit.filter(o => o.f === b).length)[0];
      if (s.goal === NET && s.tech.internet) f = 'internet';
    }
    // vols habités puis station quand l'objectif le demande
    if (s.tech.equipage && best !== 'moineau') { if (s.crew.length < 2 && s.cand.length && s.money > 15) G.hire(s.cand[0].i);
      if (!s.jobs.length && !s.st.sat.capsule && !s.miss.length) f = 'capsule'; else if (!s.jobs.length && s.tech.station && s.goal > NET) f = ['coeur', 'solaire', 'hotel'].find(m => !s.sta.m[m]) || (s.sta.sup < 25 ? 'cargo' : f); }
    if (s.ev) G.answer(s.ev.k === 'urgence' || (EVENTS[s.ev.k].o[0].c && s.money < 30) ? 1 : 0);
    if (s.st.sat.mars) for (const b in COL) G.settle(b);
    if ((s.sats[f] || 0) + s.lines.filter(l => l.id === f).length < 1) G.make('s', f);
    if (s.money < 8) { G.borrow() || (G.rescue() && saved++); } else if (s.debt && s.money > 120) G.repay();
    for (const r of [...s.rockets].sort((a, b) => ROCKETS[b.id].cap - ROCKETS[a.id].cap)) {
      let done = false;
      for (const f of Object.keys(s.sats).filter(f => s.sats[f] > 0 && !(f === 'capsule' && s.st.sat.capsule && s.day % 30))) {
        s.load.u = r.u; s.load.sats = { [f]: SATS[f].kind ? 1 : Math.min(s.sats[f], Math.max(1, Math.floor(ROCKETS[r.id].cap * ORBITS[SATS[f].o].k / SATS[f].t))) }; s.load.ins = s.goal > 2 && s.money > 40;
        if (s.wx === 'vent') continue;
        const o = G.roll(); if (o) { G.land(o); done = true; break; }
      }
      if (done) break;
    }
    const g = s.goal; G.tick(); if (G.s.goal > g) when.push(s.day);
    for (const f in FUEL) assert(s.fuel[f] >= -1e-6 && s.fuel[f] <= G.val(FUEL[f].cuve) + 1e-6, 'carburant hors bornes');
    for (const n of Object.values(s.sats)) assert(n >= 0, 'stock négatif');
    assert(Number.isFinite(s.money) && Number.isFinite(s.sci)); assert(s.lines.length <= G.val('usine'));
  }
  return when;
}
// Mises à jour et récupération de la Condor
{ G.rnd = () => 0; G.s = G.fresh(); const s = G.s, R = ROCKETS.condor; for (const t in TECHS) s.tech[t] = 1;
  const fly = (sat, seq) => { let n = 0; G.rnd = () => seq[n++]; s.lvl.cuvem = 3; s.fuel.m = 900; s.pad = 0; s.wx = 'calme'; s.fix = []; s.rockets = [{ u: 1, id: 'condor', fl: 0 }]; s.sats = { [sat]: 1 }; s.load = { u: 1, sats: { [sat]: 1 }, ins: false }; const o = G.roll(); G.land(o); return s.fix[0]; };
  assert.strictEqual(fly('internet', [0, 0, 0]).pay, 12); assert.strictEqual(fly('internet', [0, 0, 1]).neuf, 'vaisseau'); assert.strictEqual(fly('internet', [0, 0, 1]).pay, 60);
  assert.strictEqual(fly('internet', [0, 1, 0]).neuf, 'booster'); assert.strictEqual(fly('internet', [0, 1, 1]), undefined); assert.strictEqual(fly('mars', [0, 0, 0]).neuf, 'vaisseau'); assert.strictEqual(s.st.whole, 1);
  s.money = 1e4; s.sci = 1e4; for (let i = 0; i < 3; i++) for (const k of ['cap', 'rel', 're']) assert(G.updateRocket('condor', k)); assert(!G.updateRocket('condor', 'cap')); assert(!G.updateRocket('moineau', 're'));
  assert(Math.abs(G.cap('condor') - R.cap * 1.3) < 1e-9); const v = G.rev('telecom'); assert(G.updateSat('telecom')); assert(G.rev('telecom') > v); assert.strictEqual(G.ver('condor'), 'Condor v1.9'); }
// Prêts, brevets, inventions, visites
{ G.rnd = () => 0; const s = G.s = G.fresh(); s.money = 100; const day = n => { for (let i = 0; i < n; i++) G.tick(); };
  assert(!G.ask('europe')); assert(G.ask('agence')); assert(!G.ask('agence')); const m = s.money; day(8); assert.strictEqual(s.loans.agence, 80); assert(s.money > m + 70); assert(!G.ask('agence'));
  assert(Math.abs(G.interest() - .016) < 1e-9); for (let i = 0; i < 4; i++) assert(G.payBack('agence')); assert.strictEqual(s.loans.agence, undefined); assert(!G.payBack('agence'));
  G.rnd = () => .999; assert(G.ask('mistral')); day(2); assert.strictEqual(s.asks.mistral.no, 1); assert(!G.ask('mistral')); day(15); assert(G.ask('mistral'));
  assert(!G.patent('obs')); s.tech.obs = 1; assert(G.patent('obs')); assert(!G.patent('obs')); const r = G.royal(); day(10); assert(G.royal() > r); s.finds = []; s.deals = [];
  const a = G.find(), b = G.find(); const c = s.money; assert(G.sellFind(a.i) && !G.sellFind(a.i)); assert.strictEqual(s.money, c + a.sell); assert(G.useFind(b.i)); assert.strictEqual(s.deals.length, 1); s.deals[0].left = 1; day(1); assert.strictEqual(s.deals.length, 0);
  const n = G.net(); s.money = 99; assert(G.upgrade('visite')); assert(G.net() > n);
  const old = JSON.parse(JSON.stringify(s)); for (const k of ['loans', 'asks', 'pat', 'finds', 'deals']) delete old[k]; delete old.lvl.visite; assert(G.load(old)); G.tick(); assert(Number.isFinite(G.s.money)); assert.strictEqual(G.owed(), G.s.debt); }
// Constellations
{ G.rnd = () => .5; const s = G.s = G.fresh(), add = n => { for (let i = 0; i < n; i++) s.orbit.push({ f: 'meteo', left: 100, tot: 360 }); };
  add(2); assert.strictEqual(G.tier('meteo'), 0); assert(Math.abs(G.satRev() - .32) < 1e-9); add(1); assert.strictEqual(G.tier('meteo'), 1); assert(Math.abs(G.satRev() - .48 * 1.4) < 1e-9); assert(Math.abs(G.subs('meteo') - .48 * .4) < 1e-9);
  for (let i = 0; i < 10; i++) G.tick(); assert.strictEqual(s.orbit[0].left, 95); add(9); assert.strictEqual(G.tier('meteo'), 3); s.orbit = Array(5).fill(0).map(() => ({ f: 'science', left: 9, tot: 9 })); assert.strictEqual(G.tier('science'), 0); }
// Vols habités, station, colonie, rivaux, événements
{ G.rnd = () => .3; let s = G.s = G.fresh(); for (const t in TECHS) s.tech[t] = 1; s.money = 5000; for (const b in s.lvl) s.lvl[b] = 2; s.lvl.cuvem = 3; G.world();
  const day = n => { for (let i = 0; i < n; i++) { s.ev = null; G.tick(); } };
  const fly = (id, sats, ok = 1) => { s.fuel = { k: 450, m: 950 }; s.pad = 0; s.wx = 'calme'; s.rockets = [{ u: 1, id, fl: 0 }]; s.sats = { ...s.sats, ...sats }; s.load = { u: 1, sats, ins: false }; const e = G.plan().e; if (e.length) return e; G.rnd = () => ok ? 0 : .999; const o = G.roll(); G.land(o); G.rnd = () => .3; return o; };
  assert(Array.isArray(fly('faucon', { capsule: 1 })), 'pas de vol sans astronaute'); assert(G.hire(s.cand[0].i) && G.hire(s.cand[0].i) && G.hire(s.cand[0].i)); day(8); assert.strictEqual(G.free().length, 3); assert.strictEqual(new Set(s.crew.map(a => a.n)).size, 3);
  let m = s.money; const t0 = s.tour; fly('faucon', { capsule: 1 }); assert(s.money > m + 40); assert.strictEqual(s.tour, t0 - 2); assert.strictEqual(s.sats.capsule, 0); day(6); assert.strictEqual(s.sats.capsule, 1); assert.strictEqual(G.free().length, 3);
  const c0 = s.crew.length; fly('faucon', { capsule: 1 }, 0); assert.strictEqual(s.sats.capsule, 1, 'capsule sauvée'); assert.strictEqual(s.crew.length, c0); assert.strictEqual(G.free().length, 3);
  assert(Array.isArray(fly('faucon', { labom: 1 }))); fly('faucon', { coeur: 1 }); assert(G.on()); assert(Array.isArray(fly('faucon', { coeur: 1 }))); fly('faucon', { hotel: 1 }); const r = G.staRev(); fly('faucon', { solaire: 1 }); assert(G.staRev() > r);
  s.pref.trip = 'sta'; fly('faucon', { capsule: 1 }); assert.strictEqual(G.aboard().length, 3); day(60); assert.strictEqual(G.aboard().length, 0); s.sta.sup = 1; day(1); assert(!G.on() && G.staRev() === 0); fly('faucon', { cargo: 1 }); assert(G.on() && s.sta.m.hotel === 1);
  day(5); m = s.money; fly('lourd', { atterr: 1 }); assert(s.money > m + 200); assert(Array.isArray(fly('condor', { colon: 1 }))); fly('condor', { mars: 1 }); assert.strictEqual(s.col.pop, 3); day(12); { const b = s.col.pop; fly('condor', { colon: 1 }); assert.strictEqual(s.col.pop, b + 6); }
  for (let i = 0; i < 3; i++) for (const b in COL) assert(G.settle(b)); assert(!G.settle('dome')); day(400); assert.strictEqual(s.col.pop, G.colCap()); assert(G.colRev() > 10);
  assert(G.rank() >= 1 && G.rank() <= 4); assert.strictEqual(s.riv.mars, 'vous'); s.offers = []; assert(G.poach()); assert(!G.poach());
  for (const k in EVENTS) for (let i = 0; i < EVENTS[k].o.length; i++) for (const q of [0, .99]) { s.ev = { k, left: 5 }; G.rnd = () => q; assert(G.answer(i)); assert(Number.isFinite(s.money) && s.ev === null && s.fuel.k >= 0); }
  // migration d'une partie 1.5
  for (const [a, n] of [[0, 'Placez'], [6, 'Déployez 5'], [9, 'Installez un habitat'], [12, 'Déployez une constellation'], [13, 'Marchez']]) { const o = JSON.parse(JSON.stringify(G.fresh())); for (const k of ['gv', 'crew', 'cand', 'miss', 'tour', 'sta', 'col', 'riv', 'ev', 'pref', 'brand']) delete o[k]; o.goal = a; o.st.sat.mars = 2; assert(G.load(o)); assert(GOALS[G.s.goal].n.startsWith(n), a + ' ' + GOALS[G.s.goal].n); assert.strictEqual(G.s.col.pop, 6); G.tick(); } }
// Ateliers et série
{ G.rnd = () => .5; const s = G.s = G.fresh(); s.money = 1000; s.tech.faucon = 1; s.lvl.usine = 3; s.lines = []; assert.strictEqual(G.quote('r', 'faucon').cost, 30); assert.strictEqual(G.quote('r', 'faucon').days, 16);
  assert(G.shopUp('moteur')); s.parts.moteur = 4.5; s.parts.coque = 9; const q = G.quote('r', 'faucon'); assert.strictEqual(q.cost, 15); assert.strictEqual(q.days, 10); const m = s.money; assert(G.make('r', 'faucon')); assert.strictEqual(s.money, m - 15); assert.strictEqual(s.parts.moteur, .5); assert.strictEqual(s.parts.coque, 5);
  for (let i = 0; i < 90; i++) { s.ev = null; G.tick(); } assert.strictEqual(s.parts.moteur, G.room('moteur')); assert(G.partRev() > 0); assert(G.sellParts('moteur') > 40); assert.strictEqual(s.parts.moteur, 0); assert.strictEqual(G.sellParts('elec'), 0);
  s.lines = []; s.sats = {}; s.auto = { 's:meteo': true }; G.series(); assert.strictEqual(s.lines.length, 1); s.money = 2; s.lines = []; G.series(); assert.strictEqual(s.lines.length, 0); assert.strictEqual(G.autoState('s', 'meteo')[0], 'wait');
  // le premier + démarre tout de suite, même avec du stock ; la réserve est tenue puis remplacée
  s.money = 1000; s.auto = {}; s.rockets = [{ u: 9, id: 'moineau', fl: 0 }]; s.sats = {}; G.aim('r', 'moineau', 1); assert.strictEqual(G.target('r', 'moineau'), 2); assert.strictEqual(s.lines.length, 1); G.aim('s', 'meteo', 1); G.aim('s', 'meteo', 1); assert.strictEqual(s.lines.length, 3);
  const days = n => { for (let i = 0; i < n; i++) { s.ev = null; G.tick(); } }; days(30); assert.strictEqual(s.rockets.length, 2); assert.strictEqual(s.sats.meteo, 2); assert.strictEqual(s.lines.length, 0); s.rockets.pop(); s.sats.meteo = 0; G.tick(); assert.strictEqual(s.lines.length, 3);
  s.lines = []; s.auto = {}; s.sats = {}; s.jobs = [{ i: 1, f: 'meteo', who: 'x', pay: 5, adv: 1, left: 90 }, { i: 2, f: 'meteo', who: 'y', pay: 5, adv: 1, left: 90 }]; s.bot.on.jobs = true; s.rockets = [{ u: 9, id: 'moineau', fl: 0 }]; G.series(); assert.strictEqual(s.lines.length, 2); for (let i = 0; i < 12; i++) G.aim('r', 'moineau', 1); assert.strictEqual(G.target('r', 'moineau'), 9); for (let i = 0; i < 12; i++) G.aim('r', 'moineau', -1); assert.strictEqual(G.target('r', 'moineau'), 0);
  const o = JSON.parse(JSON.stringify(s)); delete o.parts; delete o.shop; delete o.auto; assert(G.load(o)); G.tick(); assert(Number.isFinite(G.s.money)); }
// Pilote automatique : chaque règle, la réserve, la main laissée au joueur, puis des parties entières sans rien toucher
{ G.rnd = () => .5; let s = G.s = G.fresh(); G.setBot('sign'); assert.strictEqual(s.jobs.length, 0); G.offer(); G.robot(); assert.strictEqual(s.jobs.length, 1); G.setBot('jobs'); G.setBot('fly'); G.setBot('fuel'); const m = s.st.contracts;
  for (let i = 0; i < 60; i++) { s.ev = null; G.tick(); } assert(s.st.contracts > m, 'contrat livré tout seul'); assert(s.bot.log.length > 2 && s.bot.log.length <= 12);
  s = G.s = G.fresh(); s.money = 1000; s.wx = 'calme'; s.sats = { meteo: 2 }; s.jobs = [{ i: 1, f: 'meteo', who: 'x', pay: 9, adv: 1, left: 50 }]; s.bot.on.own = true; assert.strictEqual(G.demands()[0].n, 1); s.load.sats = { meteo: 1 }; assert(G.autoFly().includes('vous-même')); assert.strictEqual(s.st.launch, 0); s.load.sats = {}; s.bot.on.fly = true; assert.strictEqual(G.autoFly(), ''); assert.strictEqual(s.st.launch, 1); assert.strictEqual(s.st.contracts, 1);
  s.sats = { lune: 1 }; assert.strictEqual(G.demands().length, 0, 'première Lune au joueur'); s.st.sat.lune = 1; assert.strictEqual(G.demands().length, 1);
  s = G.s = G.fresh(); s.money = 30; s.bot.keep = 25; G.setBot('all'); G.aim('r', 'moineau', 1); assert(s.money >= 25); for (const k in BOT) assert(Array.isArray(G.botState(k)) && G.botState(k)[1]); G.setBot('none'); assert(!Object.values(s.bot.on).some(Boolean)); for (let i = 0; i < 20; i++) G.keepAt(1); assert.strictEqual(s.bot.keep, 100000); for (let i = 0; i < 20; i++) G.keepAt(-1); assert.strictEqual(s.bot.keep, 0);
  const o = JSON.parse(JSON.stringify(s)); delete o.bot; assert(G.load(o)); G.tick(); assert.strictEqual(G.s.bot.keep, 10);
  for (let seed = 1; seed <= 6; seed++) { G.rnd = rng(seed); s = G.s = G.fresh(); G.setBot('all'); s.auto = { 's:meteo': 1, 's:obs': 1, 's:nav': 1 }; let low = 99; for (let d = 0; d < 1500; d++) { G.tick(); for (const k in BOT) G.botState(k); low = Math.min(low, s.money); assert(Number.isFinite(s.money) && Object.values(s.sats).every(n => n >= 0) && s.lines.length <= G.val('usine')); }
    console.log(`tout automatique ${seed} : caisse ${Math.round(s.money)} (min ${Math.round(low)}), ${s.st.ok}/${s.st.launch} tirs, ${s.st.contracts} contrats, ${Object.keys(s.tech).length} recherches, ${G.net().toFixed(1)} par jour`); assert(s.money > 0 && low > -15 && s.st.contracts > 5, 'le pilote automatique ne ruine pas la partie'); } }
// Au-delà de Mars, bases, fusée sur mesure, sauvetages, médailles, hors ligne, difficulté
{ G.rnd = () => .3; let s = G.s = G.fresh(); assert.strictEqual(s.tuto, 0); for (const t in TECHS) s.tech[t] = 1; s.money = 1e5; for (const b in s.lvl) s.lvl[b] = BUILD[b].v.length - 1; G.world();
  const fly = (id, sats, ok = 1) => { s.fuel = { k: 2500, m: 3000 }; s.pad = 0; s.wx = 'calme'; s.rockets = [{ u: 1, id, fl: 0 }]; s.sats = { ...s.sats, ...sats }; s.load = { u: 1, sats, ins: false }; const e = G.plan().e; if (e.length) return e; G.rnd = () => ok ? 0 : .999; const o = G.roll(); G.land(o); G.goals(); G.rnd = () => .3; return o; };
  const o1 = fly('condor', { mineur: 1 }); assert(o1.win && !o1.home); assert(Array.isArray(fly('condor', { sonde: 1 })), 'Jupiter demande la Léviathan'); assert(fly('titan', { sonde: 1 }).win); assert(fly('titan', { anneau: 1 }).win); assert(s.ach.jup && s.ach.sat);
  for (let i = 0; i < 20; i++) { s.ev = null; G.tick(); } assert(s.ore > 13); const m = s.money, p = G.orePrice(); assert(p > 4 && p < 12.5); assert(Math.abs(G.sellOre() - (s.money - m)) < 1e-6); assert.strictEqual(G.sellOre(), 0); for (let d = 0; d < 400; d++) assert(G.orePrice(d) > 0);
  for (let i = 0; i < 60; i++) { G.offer(); } assert(s.offers.every(o => !['mars', 'aster', 'jup', 'sat'].includes(SATS[o.f].o)));
  // bases
  const r0 = G.reach('faucon', 'geo'), l0 = G.reach('faucon', 'leo'); assert(G.move('guyane')); assert(!G.move('guyane')); assert(G.reach('faucon', 'geo') > r0 * 1.14); assert.strictEqual(G.reach('faucon', 'leo'), l0); const v = G.net(); assert(G.move('floride') && G.net() > v); assert(G.move('mer')); const m2 = s.money; assert(G.move('cap')); assert.strictEqual(s.money, m2); assert(G.move('guyane')); assert.strictEqual(s.money, m2); G.medals(); assert(s.ach.voyage); G.move('cap');
  // fusée sur mesure : tous les plans sont valables
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) for (let d = 0; d < 2; d++) { s.design = { size: a, eng: b, side: c, stage: d, test: 0, n: 'Aigle' }; const R = ROCKETS.perso; assert(R.cap >= 4 && R.cost >= 10 && R.t > 0 && R.t <= G.val(FUEL[R.fuel].cuve) && R.rel > .7 && R.days > 0, JSON.stringify(s.design)); }
  s.rockets = []; s.lines = []; s.design = { size: 1, eng: 0, side: 0, stage: 0, test: 0, n: 'Aigle' }; const c0 = ROCKETS.perso.cap; assert(G.plot('side', 1)); assert(ROCKETS.perso.cap > c0); assert(G.bench().ok); assert.strictEqual(s.design.test, 1); G.rnd = () => .99; assert(!G.bench().ok); assert.strictEqual(s.design.test, 1); G.rnd = () => .3; G.bench(); G.bench(); assert.strictEqual(G.bench(), null); assert(G.make('r', 'perso')); assert(!G.plot('size', 2)); s.lines = []; assert(fly('perso', { nav: 1 }).win); assert(s.ach.perso); s.fix = []; s.rockets = [];
  // sauvetage : jamais perdant, meilleur si l'on pilote bien
  s.crew = [{ i: 900, n: 'A B', r: 'pilote', lv: 3, fl: 0, st: 'base', left: 0 }]; s.pref.trip = 'sos'; s.sos = null; assert(Array.isArray(fly('faucon', { capsule: 1 }))); const got = [0, 1, 2, undefined].map(d => { s.crew[0].st = 'base'; s.miss = []; s.sos = { k: 'panne', left: 9, pay: 100 }; s.fuel = { k: 2500, m: 3000 }; s.pad = 0; s.wx = 'calme'; s.rockets = [{ u: 1, id: 'faucon', fl: 0 }]; s.sats.capsule = 1; s.load = { u: 1, sats: { capsule: 1 }, ins: false }; G.rnd = () => 0; const o = G.roll(); if (d !== undefined) o.dock = d; const b = s.money; G.land(o); return Math.round(s.money - b); }); assert.deepStrictEqual(got, [70, 100, 150, 100]); assert.strictEqual(s.sos, null); s.pref.trip = 'tour'; G.rnd = () => .3;
  s.jobs = []; for (let i = 0; i < 90; i++) { s.ev = null; G.tick(); if (s.sos) break; } assert(s.sos && s.sos.pay > 0); const lf = s.sos.left;
  // hors ligne
  G.setBot('none'); s.auto = {}; s.jobs = [{ i: 1, f: 'nav', who: 'x', pay: 9, adv: 1, left: 7 }]; s.pace = 5; const day = s.day; assert.strictEqual(G.away(3), null); assert.strictEqual(G.away(-50), null); assert.strictEqual(G.away(NaN), null); let q = G.away(38); assert.strictEqual(q.d, 10, '3 + 38 minutes'); assert.strictEqual(s.day, day + 10); s.pace = 3600; assert.strictEqual(s.jobs[0].left, 7); assert.strictEqual(s.sos.left, lf); q = G.away(1e9); assert.strictEqual(q.d, 120); assert(q.max && !G.off);
  s = G.s = G.fresh(); s.money = 5; s.fuel.k = 60; s.lvl.labo = 3; assert(G.net() < 0); G.away(480); assert(s.money >= 5 - 1e-9, 'aucune perte hors ligne'); assert(G.reminders().length > 0);
  // difficulté
  const pay = Object.keys(MODES).map(k => { G.s = G.fresh(k); G.rnd = () => .5; G.offer(); return [G.s.money, G.s.offers[0].pay, G.upkeep()]; }); assert(pay[0][1] > pay[1][1] && pay[1][1] > pay[2][1] && pay[2][2] > pay[1][2] && pay[1][0] === 60);
  G.s = G.fresh('expert'); G.offer(); const w = G.s.offers[0].pay; G.setBot('sign'); assert(G.s.jobs[0].pay + G.s.jobs[0].adv < w);
  // partie 1.7
  const o = JSON.parse(JSON.stringify(G.fresh())); o.st.ok = 12; for (const k of ['mode', 'design', 'site', 'sites', 'sos', 'ach', 'tuto', 'ore']) delete o[k]; const sc = o.sci; assert(G.load(o)); assert.strictEqual(G.s.tuto, -1); assert(G.s.ach.dix && G.s.sci === sc && G.s.mode === 'normal'); G.tick(); }
// 1.9 : station libre, rover, enchères, rachats, histoires, équipe, défi du jour, étoiles
{ G.rnd = () => .4; let s = G.s = G.fresh(); for (const x in TECHS) s.tech[x] = 1; s.money = 1e5; for (const b in s.lvl) s.lvl[b] = BUILD[b].v.length - 1; G.world();
  const fly = (id, sats) => { s.fuel = { k: 2500, m: 3000 }; s.pad = 0; s.wx = 'calme'; s.rockets = [{ u: 1, id, fl: 0 }]; s.sats = { ...s.sats, ...sats }; s.load = { u: 1, sats, ins: false }; const e = G.plan().e; if (e.length) return e; const q = G.rnd; G.rnd = () => 0; const o = G.roll(); G.land(o); G.rnd = q; return o; };
  assert(Array.isArray(fly('faucon', { labom: 1 }))); s.sats = {}; for (const f of ['coeur', ...MODS]) for (let i = 0; i < SATS[f].max; i++) assert(fly('faucon', { [f]: 1 }).win, f);
  let g = G.grid(); assert.strictEqual(Object.keys(g).length, 14); assert(G.linked(g)); assert.strictEqual(g[CORE], 'coeur'); assert(Array.isArray(fly('faucon', { quai: 1 }))); assert.strictEqual(G.seats(), 7);
  assert(G.sum('labom') >= 3 && G.sum('hotel') >= 3 && G.sum('verger') >= 2, 'la disposition automatique ne fait jamais perdre'); assert(G.eat() > .3); assert(!G.shift(CORE, 0) && !G.shift(0, CORE));
  let moved = 0; for (let a = 0; a < SW * SH; a++) for (let b = 0; b < SW * SH; b++) { if (G.shift(a, b)) moved++; g = G.grid(); assert(G.linked(g) && Object.keys(g).length === 14 && Number.isFinite(G.staRev() + G.staSci())); } assert(moved > 20);
  delete s.sta.g; s.sta.m = { coeur: 1, hotel: 1 }; assert(G.staRev() > 0); assert.strictEqual(Object.keys(s.sta.g).length, 2);
  // rover
  assert.strictEqual(G.rover({ land: 'plaine', s: 5, ice: 0, m: 10 }), null); s.st.sat.mars = 1; s.col.pop = 10; assert.strictEqual(G.rover({ land: 'pole', s: 5, ice: 0, m: 10 }), null); let m = s.money; assert(G.rover({ land: 'plaine', s: 99, ice: 3, m: 900, cave: 1 })); assert.strictEqual(s.money - m, 14 * 4 + 18 + 120); assert(!G.rovReady()); const c0 = G.colCap(); s.day += 8; m = s.money; G.rover({ land: 'plaine', s: 0, ice: 0, m: 5, cave: 1 }); assert.strictEqual(s.money, m); assert.strictEqual(G.colCap(), c0); assert(G.rovOpen('canyon') && !G.rovOpen('pole'));
  // enchères : jamais sous le prix de revient
  let w = 0, lost = 0; const R = rng(3); G.rnd = R; s.bid = null; for (let i = 0; i < 300; i++) { s.jobs = []; s.bid = null; assert(G.auction()); const b = s.bid; let x = 'over', k = 0; while (x === 'over' && k++ < 40) x = G.bidDown(); if (x === 'won') { w++; const j = s.jobs[0]; assert(j.pay + j.adv >= b.c * 1.14); } else { lost++; G.bidOut(); assert(!s.bid); } } assert(w > 150 && lost > 20, `${w} gagnées, ${lost} perdues`); s.jobs = []; s.bid = null; G.rnd = () => .4;
  // rachat
  s.st.ok = 500; s.money = 1e5; for (let i = 0; i < 3; i++) { assert(G.buyRival(i)); assert(!G.buyRival(i)); } assert(G.ownRev() > 9); assert.strictEqual(G.rank(), 1); assert(!G.auction()); s.own = {};
  // course vers Jupiter : ne démarre qu'après Mars et se gagne
  s.st.sat.sonde = 0; s.riv.mars = 'vous'; delete s.riv.j0; delete s.riv.jup; G.world(); assert.strictEqual(s.riv.jup, ''); s.day += 500; G.world(); assert.strictEqual(s.riv.jup, ''); m = s.money; s.st.sat.sonde = 1; G.world(); assert.strictEqual(s.riv.jup, 'vous'); assert(s.money - m > 1100); s.riv.jup = ''; s.riv.j0 = s.day - 2000; s.st.sat.sonde = 0; G.world(); assert(s.riv.jup && s.riv.jup !== 'vous');
  // histoires : aucune n'est punitive
  for (const k in STORIES) { const S = STORIES[k]; assert(typeof S.when(s) === 'boolean' && typeof S.when(G.fresh()) === 'boolean', k); assert(!S.when(G.fresh())); S.o.forEach((o, i) => { assert(o.p === 1 || o.ko, k); for (const x of [0, .9999]) { G.rnd = () => x; s.story.k = k; const a = s.money, q = G.tell(i); assert(q && s.money > a && q.sci > 0); assert.strictEqual(G.tell(i), null); } }); } G.rnd = () => .4; G.medals(); assert(s.ach.conteur); s.story = { k: '', next: 0, done: {} }; G.world(); assert.strictEqual(s.story.k, 'orage');
  // équipe
  s.crew = [{ i: 1, n: 'A', r: 'pilote', lv: 3, fl: 0, st: 'base', left: 0 }]; assert.strictEqual(mor(s.crew[0]), 75); G.mood(s.crew[0], -70); assert.strictEqual(G.free().length, 0); for (let i = 0; i < 12; i++) G.team(); assert.strictEqual(G.free().length, 1); assert(G.party() && !G.party());
  s.staff = []; s.staffc = []; s.st.contracts = 1; G.team(); assert.strictEqual(s.staffc.length, 4); const d0 = G.quote('s', 'mars').days, r0 = G.satRev(); while (s.staffc.length) assert(G.engage(s.staffc[0].i)); for (let i = 0; i < 700; i++) G.team(); assert(s.staff.length === 4 && s.staff.every(x => x.lv === 5)); assert(G.quote('s', 'mars').days < d0); assert(Math.abs(G.skill('atelier') - .2) < 1e-9); assert(r0 === 0 || G.satRev() > r0);
  // défi du jour
  let D = '2027-02-28'; G.today = () => D; s.daily = null; G.daily(); const k1 = s.daily.k; const win = () => { s.daily.from -= DAILY[s.daily.k][1]; const a = s.money; G.daily(); assert(s.daily.ok && s.money > a); const b = s.money; G.daily(); assert.strictEqual(s.money, b); }; win(); assert.strictEqual(s.daily.run, 1); D = '2027-03-01'; G.daily(); assert(s.daily.k !== k1 && !s.daily.ok); win(); assert.strictEqual(s.daily.run, 2); D = '2027-03-04'; G.daily(); assert.strictEqual(s.daily.run, 0); for (const k in DAILY) { assert(Number.isFinite(DAILY[k][2](G.fresh()))); DAILY[k][3](G.fresh()); }
  { const o = G.s; G.s = G.fresh(); for (let i = 1; i < 29; i++) { D = `2027-05-${String(i).padStart(2, '0')}`; G.daily(); assert(DAILY[G.s.daily.k][3](G.s)); } G.s = s = o; }
  // étoiles
  s.orbit = []; assert(!G.scan()); s.orbit = [{ f: 'science', left: 999, tot: 999 }]; s.sci = 1e4; assert(G.scan() && !G.scan()); for (let i = 0; i < 12; i++) G.sky(); assert.strictEqual(s.exo.ready, 1); assert(G.found()); assert.strictEqual(G.found(), null); let tries = 1; G.rnd = rng(9); while (!s.exo.L.some(x => x.hab >= 80)) { tries++; assert(tries < 14, 'un monde habitable se trouve vite'); G.scan(); for (let i = 0; i < 14; i++) G.sky(); G.found(); }
  G.rnd = () => .4; assert(Array.isArray(fly('condor', { arche: 1 }))); s.sats.arche = 0; for (let i = 0; i < 4; i++) assert(fly('titan', { arche: 1 }).win); assert(Array.isArray(fly('titan', { arche: 1 }))); const W = s.exo.L.find(x => x.hab >= 80), bad = s.exo.L.find(x => x.hab < 70); if (bad) assert(!G.sail(bad.i)); assert(G.sail(W.i) && !G.sail(W.i)); for (let i = 0; i < 60; i++) G.sky(); assert.strictEqual(s.st.arche, 1); assert.strictEqual(s.exo.hello, W.i); assert.strictEqual(s.exo.a, 0); G.medals(); assert(s.ach.etoile);
  // partie 1.8
  const o = JSON.parse(JSON.stringify(G.fresh())); o.sta.m = { coeur: 1, labom: 2, hotel: 3, solaire: 3 }; o.sta.sup = 90; o.crew = [{ i: 7, n: 'B', r: 'science', lv: 2, fl: 1, st: 'sta', left: 9 }]; o.riv = { t0: 1, b: [1, 1, 1], next: 0, moon: 'vous', mars: 'vous' }; o.day = 5000; o.st.sat = { mars: 2, sonde: 1 }; for (const k of ['rov', 'exo', 'staff', 'staffc', 'own', 'bid', 'story', 'daily']) delete o[k]; o.pref = { trip: 'tour', hand: false }; assert(G.load(o)); assert(G.s.pref.mus === true); G.tick(); assert.strictEqual(Object.keys(G.grid()).length, 9); assert.strictEqual(G.s.riv.jup, 'vous'); for (let i = 0; i < 300; i++) G.tick(); assert(Number.isFinite(G.s.money + G.s.sci)); }
for (const mode of ['cool', 'expert']) for (let seed = 1; seed <= 3; seed++) { G.rnd = rng(seed); const s = G.s = G.fresh(mode); G.setBot('all'); s.auto = { 's:meteo': 1, 's:obs': 1 }; for (let d = 0; d < 900; d++) { G.tick(); assert(Number.isFinite(s.money)); } console.log(`${mode} ${seed}, tout automatique, 900 j : caisse ${Math.round(s.money)}, ${s.st.contracts} contrats, ${s.st.ok}/${s.st.launch} tirs`); assert(s.money > 0); }
let won = 0, saved = 0;
for (let i = 1; i <= 20; i++) { const w = play(i, 6000); if (G.s.st.sat.mars) won++; console.log('partie', i, 'jours des objectifs :', w.join(' '), '| argent', Math.round(G.s.money)); }
assert(won >= 18, `seulement ${won}/20 parties arrivent sur Mars`);
const c = JSON.parse(JSON.stringify(G.s)); assert(G.load(c)); assert(!G.load({ v: 2 })); assert(!G.load(null));
// 3.0 : deuxième pas de tir, dépôt en orbite, incidents du compte à rebours
{ G.rnd = () => .3; const s = G.s = G.fresh(); for (const x in TECHS) s.tech[x] = 1; s.money = 1e5; s.lvl.pas2 = 1; s.lvl.cuvek = 4; s.lvl.cuvem = 3; s.fuel = { k: 5000, m: 9000 }; s.st.launch = 9; s.pref.trip = 'tour';
  const go = (id, sats) => { const u = s.id++; s.rockets.push({ u, id, fl: 0 }); for (const f in sats) s.sats[f] = (s.sats[f] || 0) + sats[f]; s.load = { u, sats, ins: false }; s.wx = 'calme'; const o = G.roll(); assert(o, G.plan().e.join()); return G.land(o); };
  go('faucon', { meteo: 1 }); assert(s.pad === 0 && s.padb > 0); go('faucon', { meteo: 1 }); assert(s.pad > 0 && s.padb > 0); assert(G.plan().e.some(x => /révision/.test(x)));
  for (let i = 0; i < 3; i++) { s.pad = 0; go('condor', { plein: 1 }); } assert.strictEqual(s.depot, 3); s.pad = 0; go('condor', { mars: 1 }); assert.strictEqual(s.depot, 3); // charge légère : le plein est gardé
  const q = ['lune', 'mars', 'mineur'].map(f => [f, Math.floor(G.reach('condor', SATS[f].o) / SATS[f].t)]).find(([f, n]) => n * SATS[f].t > G.reach('condor', SATS[f].o) / 1.4 + .01); assert(q); s.pad = 0; go('condor', { [q[0]]: q[1] }); assert.strictEqual(s.depot, 2); assert(G.reach('condor', 'leo') === G.cap('condor'));
  G.dice = () => 0; assert(G.fault(.1)); s.st.launch = 2; assert(!G.fault(.1)); s.st.launch = 9; s.jobs = []; s.sats = { meteo: 1 }; s.load.sats = {}; s.rockets = [{ u: 9001, id: 'faucon', fl: 0 }]; s.bot.on = { own: true }; s.pad = 0; s.wx = 'calme'; const n = s.st.launch, msg = G.autoFly(); assert(/reporté/.test(msg), String(msg)); assert( s.st.launch === n && s.rockets.length === 1 && s.sats.meteo === 1 && s.pad === 2); G.dice = () => 1; }
{ // recherches, mondes et grands projets
  const { BRANCHES, PROJ } = require('../web/game.js'); G.rnd = rng(3); const s = G.s = G.fresh(); s.money = 1e7; s.sci = 1e6; assert.strictEqual(Object.keys(TECHS).filter(t => TECHS[t].g).length, 20);
  for (const b in BRANCHES) { assert(!G.endless(b)); assert(!G.study(b)); } let n = 0; for (let k = 0; k < 60; k++) for (const t in TECHS) if (!s.tech[t] && G.open(t) && G.research(t)) n++; assert.strictEqual(n, Object.keys(TECHS).length, 'tout est atteignable');
  for (const b in BRANCHES) { const a = G.infCost(b); assert(G.study(b)); assert(G.infCost(b) > a); } assert(G.more('ia') === 1.02);
  s.lvl.cuvem = 3; for (const f of ['centrale', 'cite', 'venus', 'titanm']) { const id = G.carrier(f); assert(id, f); G.s.fuel = { k: 5000, m: 9000 }; s.pad = 0; s.padb = 0; s.wx = 'calme'; s.rockets = [{ u: 5, id, fl: 0 }]; s.sats[f] = 1; s.load = { u: 5, sats: { [f]: 1 }, ins: false }; s.pref.trip = 'tour'; const p = G.plan(); assert(p.ok, f + p.e); G.rnd = () => .01; const o = G.roll(); assert(o.win); G.land(o); assert.strictEqual(s.st.sat[f], 1); assert(G.rev(f) > 0); }
  assert(!G.projOpen('ville')); s.st.sat.mars = 1; for (const k in PROJ) { const r0 = G.income(), c0 = G.sciDay(); assert(G.projOpen(k), k); assert(G.begin(k)); assert(!G.begin(k), 'une étape à la fois'); s.gp[k].left = 1; G.works(); assert.strictEqual(G.step(k), 1); assert(G.income() > r0 || G.sciDay() > c0); }
  const cap = G.cap('titan'); for (const k of ['oeil', 'ville', 'asc']) { while (G.projCost(k)) { assert(G.begin(k)); s.gp[k].left = 1; G.works(); } assert(G.built(k)); } assert(G.cap('titan') > cap * 1.2); for (let i = 0; i < 30; i++) { s.money = 1e9; s.sci = 1e8; assert(G.begin('ess')); s.gp.ess.left = 1; G.works(); } assert(Number.isFinite(G.projCost('ess')[0]) && G.income() > 1500);
  s.money = 0; assert(!G.begin('ess')); const o = JSON.stringify(s); assert(G.load(JSON.parse(o))); assert.strictEqual(G.step('ess'), 31);
}
{ // bourse, événements et suites
  const { FIRMS } = require('../web/game.js');
  let s = G.s = G.fresh(); G.rnd = rng(5); assert(!G.list(), 'trop tôt'); s.st.ok = 12; s.st.launch = 12; s.st.contracts = 6; s.money = 5000;
  let m = s.money; assert(G.list() > 0); assert(s.money > m && s.bourse.fl === .1); while (G.issue(.1)); assert(s.bourse.fl <= .49 && s.bourse.fl > .48);
  // vendre puis racheter ses propres actions ne crée pas d'argent
  for (const n of [.05, .1, .2, .4]) { s.bourse.fl = 0; const a = s.money; G.issue(n); G.recall(n); assert(s.money < a, 'aller-retour perdant'); }
  s.bourse.fl = .2; s.bourse.conf = 80; for (let i = 0; i < 40; i++) { s.ev = null; G.tick(); } const hi = s.bourse.px; for (let i = 0; i < 8; i++) { s.st.launch++; G.market(); } assert(s.bourse.conf < 60); assert(s.bourse.h.length <= 91 && s.bourse.h.every(Number.isFinite)); assert(hi > 0);
  // actions des autres : jamais plus que la mise, plafond, dividendes, avantage, prise de contrôle
  for (const k in FIRMS) for (let d = 0; d < 4000; d += 7) { const q = G.quoteOf(k, d); assert(q > 0 && Number.isFinite(q)); }
  s.money = 1e6; m = s.money; const up = G.upkeep(); assert(G.buyStock('quasar', 10)); assert(G.sellStock('quasar', 10) && s.money < m); assert(!s.bourse.hold.quasar); for (let i = 0; i < 9; i++) G.buyStock('quasar', 10); assert.strictEqual(s.bourse.hold.quasar.n, 49); assert(!G.buyStock('quasar', 1)); assert(G.upkeep() < up); assert(G.divRev() > 0);
  for (let i = 0; i < 6; i++) G.buyStock('r0', 10); assert(!s.own[0]); assert(G.control(0)); assert(s.own[0].rev > 0 && !s.bourse.hold.r0 && !G.listed().includes('r0'));
  s.money = 1e6; G.buyStock('r1', 10); assert(G.buyRival(1) || G.score() <= G.rivals()[1].p); s.money = 0; assert(!G.buyStock('titane', 5));
  // une suite arrive bien plusieurs semaines après
  s.then = []; s.ev = null; s.money = 5000; G.happen('comete'); G.answer(0); assert.strictEqual(s.then.length, 1); let seen = 0; for (let i = 0; i < 40; i++) { if (s.ev && s.ev.k !== 'comete2') s.ev = null; if (s.ev) seen = 1; G.tick(); } assert(seen, 'suite'); assert(Object.keys(EVENTS).length >= 34);
  // la réponse par défaut ne coûte rien ; hors ligne, on ne perd pas d'argent
  for (const k in EVENTS) { const o = EVENTS[k].o[EVENTS[k].o.length - 1]; assert(!o.c && !o.C, k); }
  s.ev = null; s.bourse.fl = .4; s.bourse.div = 2; m = s.money; G.away(9999); assert(s.money >= m); assert(!Object.keys(s.bourse.hold).some(k => k === 'titane'));
  const old = JSON.parse(JSON.stringify(s)); delete old.bourse; delete old.then; delete old.evr; assert(G.load(JSON.parse(JSON.stringify(old)))); G.s.ev = null; for (let i = 0; i < 50; i++) G.tick(); assert(G.s.bourse.hold && Number.isFinite(G.s.money));
}
{ // à faire, missions à piloter
  const { PILOT } = require('../web/game.js'), art = require('fs').readFileSync(__dirname + '/../web/tex.js', 'utf8'); G.rnd = rng(9); let s = G.s = G.fresh(), n = 0; for (const x of G.todo()) assert(x.t && x.d && /^[a-z]+(:[a-z]+){0,2}$/.test(x.go), JSON.stringify(x));
  for (const k in PILOT) { assert.strictEqual(G.pilot(k, 999), null); s.st.sat[k] = 1; const r0 = G.base(k), m = s.money; let q = G.pilot(k, 0); assert(q.n === 0 && s.money > m); assert.strictEqual(G.pilot(k, 999), null, 'il faut attendre'); s.day += 8; q = G.pilot(k, 999); assert(q.n === 3 && Math.abs(G.base(k) / r0 - 1.3) < 1e-9); s.day += 8; G.pilot(k, 0); assert.strictEqual(G.stars(k), 3); }
  s.tech = Object.fromEntries(Object.keys(TECHS).map(t => [t, 1])); s.money = 1e7; s.sci = 1e6; s.day += 9; s.st.sat.mars = 1; s.st.ok = 20; s.st.launch = 20; s.st.contracts = 9; s.sta.m.coeur = 1; s.sta.sup = 3; s.rockets = [{ u: 1, id: 'titan', fl: 0 }]; s.sats = { meteo: 2 }; s.pad = 0; s.jobs = []; s.lines = []; G.happen('comete');
  const L = G.todo(); assert(L.length > 6, String(L.length)); assert.strictEqual(L[0].go, 'base:jeu'); s.bot.on = { own: true, inf: true }; n = G.todo().length; assert.strictEqual(n, L.length - 2, 'le mode automatique retire ses tâches'); assert(G.soon().length <= 5);
  const old = JSON.parse(JSON.stringify(s)); delete old.pil; assert(G.load(old)); assert(G.stars('venus') === 0); G.tick(); G.todo();
}
{ // durée d'un jour : 24 h, 12 h, 1 h, 60 s, 5 s ; automatique seulement à partir d'une heure
  const { PACES } = require('../web/game.js'); assert.deepStrictEqual(Object.keys(PACES).map(Number).sort((a, b) => a - b), [5, 60, 3600, 43200, 86400]);
  for (const p of [5, 60, 3600, 43200, 86400]) { const s = G.s = G.fresh(); s.pace = p; s.money = 5000; s.lvl.usine = 1; s.lines = []; s.sats = {}; s.offers = []; G.setBot('all'); s.auto = { 's:meteo': 2 }; G.offer(); for (let i = 0; i < 3; i++) G.tick(); const did = s.bot.log.length > 0, ok = p >= 3600; assert.strictEqual(G.auto(), ok); assert.strictEqual(did, ok, `automatique à ${p}`); assert.strictEqual(s.jobs.length > 0, ok); assert(Object.values(s.bot.on).every(Boolean), 'réglages gardés'); assert.strictEqual(/Attend la vitesse/.test(G.botState('sign')[1]), !ok);
    s.frac = 0; const d = s.day, P = Math.max(4, p / 60); assert.strictEqual(G.away(P * .6), null); assert.strictEqual(G.away(P * .6).d, 1); assert(Math.abs(s.frac - .2) < 1e-9); assert.strictEqual(s.day, d + 1); assert.strictEqual(G.away(P * 9999).d, 120); }
  const o = JSON.parse(JSON.stringify(G.s)); delete o.pace; delete o.frac; assert(G.load(o)); assert.strictEqual(G.s.pace, 3600); o.bot.on = {}; o.auto = {}; assert(G.load(o)); assert.strictEqual(G.s.pace, 5); assert.strictEqual(G.s.frac, 0);
}
{ // la Cité, en temps réel, et les vraies dates
  const { CITY, FETES } = require('../web/game.js'), H = 36e5; const s = G.s = G.fresh(); let now = 1e12; assert(!G.cityGo(now)); s.st.ok = 3; assert(!G.cityGo(now), 'pas assez d’argent'); s.money = 1e6; s.sci = 1e5;
  assert(G.cityGo(now)); assert(!G.cityGo(now)); assert.strictEqual(G.cityLeft(now), 6e5); G.tick(); G.tick(); assert.strictEqual(G.cityTick(now + 5e5), null, 'les jours du jeu ne comptent pas'); assert.strictEqual(G.cityTick(now + 6e5), 0); assert.strictEqual(s.city.n, 1); assert.strictEqual(G.cityTick(now + 7e5), null);
  now += 7e5; const r0 = G.cityRev(); G.cityTick(now + 48 * H); assert(s.city.pop > 790 && s.city.pop <= 800 && G.cityRev() > r0 && G.cityRev() <= 1); now += 48 * H;
  assert(G.cityGo(now)); const m0 = s.money, L = G.cityLeft(now + 6e5), p = G.cityDone(now + 6e5); assert(G.cityFast(now + 6e5)); assert(!G.cityFast(now + 6e5)); assert(s.money < m0 && Math.abs(G.cityLeft(now + 6e5) - L / 2) < 1 && Math.abs(G.cityDone(now + 6e5) - p) < 1e-6);
  G.cityTick(now - 900 * H); assert(G.cityLeft(now - 900 * H) <= s.city.dur && s.city.end - (now - 900 * H) <= s.city.dur, 'horloge reculée'); now += H; assert.strictEqual(G.cityTick(now), 1);
  for (let i = 2; i < 14; i++) { assert(G.cityGo(now), 'chantier ' + i); now += 25 * H; assert.strictEqual(G.cityTick(now), i); } assert.strictEqual(s.city.n, 14); assert(s.city.pop <= G.cityCap() + 1e-6 && G.cityRev() < 240); assert(G.quarter(14)[3] > G.quarter(13)[3]); G.cityTick(now - 99 * H); G.cityTick(now); assert(s.city.pop <= G.cityCap() + 1e-6);
  const cp = JSON.parse(JSON.stringify(s)); delete cp.city; delete cp.fete; assert(G.load(cp)); assert.strictEqual(G.s.city.n, 0, 'anciennes parties'); assert(CITY.every(q => q.length === 8) && Object.keys(FETES).every(k => /^\d\d-\d\d$/.test(k)));
  const d = new Date(2027, 3, 12, 9), a = G.s.money; assert(G.feteGift(d).m > 0 && G.s.money > a); assert.strictEqual(G.feteGift(d), null); assert(G.feteGift(new Date(2028, 3, 12))); assert.strictEqual(G.fete(new Date(2027, 3, 13)), null); assert.strictEqual(G.span(54e5), '1\u00a0h 30');
}
{ // nouvelle carrière et défi de la semaine
  const { TRIALS, WEEK } = require('../web/game.js'); G.rnd = rng(12); let s = G.s = G.fresh(); assert(!G.career('')); s.goal = GOALS.length; s.ach = { premier: 1 }; s.brand.n = 'Test'; const pay = () => { G.rnd = rng(4); G.s.offers = []; G.offer(); return G.s.offers[0].pay; }, p0 = (G.s = G.fresh(), pay()); G.s = s;
  assert(!G.career('nimporte')); let n = 0; for (const ch in TRIALS) { G.s.goal = GOALS.length; assert(G.career(ch)); n++; s = G.s; assert(s.day === 1 && s.leg.n === n && s.ach.premier && s.brand.n === 'Test' && s.money > 200 * n); assert(pay() >= p0 * (1 + .25 * n) - 2); if (ch === 'pret') assert(!G.borrow() && !G.ask('agence')); if (ch === 'mains') { G.setBot('all'); assert(!Object.values(s.bot.on).some(Boolean)); } const c = s.leg.c; s.st.sat.mars = 1; G.proof(); G.proof(); assert.strictEqual(s.leg.c, c + (ch ? 1 : 0)); if (ch === 'pret') assert(G.borrow()); }
  { s = G.s = G.fresh(); for (const x in TECHS) s.tech[x] = 1; s.leg.ch = 'vert'; s.lvl.cuvek = 3; s.fuel.k = 900; s.money = 900; s.rockets = [{ u: 1, id: 'faucon', fl: 0 }]; s.sats = { meteo: 1 }; s.load = { u: 1, sats: { meteo: 1 }, ins: false }; s.wx = 'calme'; s.pad = 0; G.rnd = () => 0; const o = G.roll(); assert(o && o.win); o.back = false; const m0 = s.money, out = G.land(o); assert(s.money < m0 && JSON.stringify(out || '').includes('réutilisable') || s.money < m0); }
  const mon = Date.UTC(2026, 11, 28), W = G.week(mon); assert.strictEqual(W.no, 53); assert.strictEqual(W.left, 7); assert.strictEqual(G.week(mon + 6.9 * 864e5).k, W.k); assert.strictEqual(G.week(mon + 7 * 864e5).no, 1); assert.strictEqual(G.week(Date.UTC(2027, 5, 16)).no, 24); assert(WEEK[W.g]);
  const m = G.s.money; assert(G.weekRun(1000).m > 0); assert(G.s.money > m); assert.strictEqual(G.weekRun(1000).m, 0, 'récompense unique'); assert.strictEqual(G.weekRun(5).up, false); assert.strictEqual(G.s.week.best, 1000);
}
{ // site de visite et patrons rivaux
  const { CAMPUS, BOSS, DUELS } = require('../web/game.js'); G.rnd = rng(11); const s = G.s = G.fresh(); s.money = 1e7; assert(!G.campBuild('cjardin', 0)); s.lvl.visite = 1; assert.strictEqual(G.campRev(), 0); assert(G.campBuild('cjardin', 0)); assert(!G.campBuild('cbout', 0), 'terrain pris'); assert(!G.campBuild('cbout', 8)); assert(G.campBuild('chotel', 5)); const a = G.campRev(); assert(G.campMove(5, 1)); assert(G.campRev() > a * 1.2, 'bons voisins'); assert(G.campMove(1, 0)); assert.strictEqual(G.campAt('cjardin'), 1);
  let i = 2; for (const k in CAMPUS) { if (G.campAt(k) < 0) assert(G.campBuild(k, i++), k); for (const q of CAMPUS[k].like) assert(CAMPUS[q].like.includes(k), k + ' ' + q); while (G.campCost(k)) { const r = G.campRev(); assert(G.campBuild(k, 0)); assert(G.campRev() > r); } assert(!G.campBuild(k, 0)); } assert.strictEqual(Object.keys(s.camp.g).length, 8);
  s.st.contracts = 9; s.st.recov = 9; s.st.ok = 20; s.st.launch = 20; s.day = 100; const seen = {}; for (let d = 0; d < 3000; d++) { s.ev = null; s.sos = null; s.story.k = ''; const m0 = s.money, b = s.boss; G.day0 = 0; if (b.ask) { const k = b.ask.k; seen[k] = (seen[k] || 0) + 1; const m = s.money; if (k === 'raid' && seen[k] % 3 === 0) G.bossDare(); else if (seen[k] % 3 === 1) G.bossNo(); else { G.bossYes(); assert(k === 'raid' || s.money === m); } } if (d % 40 === 0) G.invite(d / 40 % 3); if (d % 9 === 0) { s.st.ok++; s.st.contracts++; } G.unite(d % 3); G.tick(); assert(b.rel.every(r => r >= -100 && r <= 100) && Number.isFinite(s.money)); }
  assert(seen.duel > 5 && seen.raid > 5 && seen.ally > 0, JSON.stringify(seen)); assert(s.boss.won > 0 && s.boss.pacts > 3); s.boss.ally = null; const r1 = G.satRev(); s.boss.ally = { r: 1, left: 9 }; assert(!r1 || G.satRev() > r1); for (const k in DUELS) assert(DUELS[k][3](s) >= 0); assert.strictEqual(BOSS.length, 3);
  const old = JSON.parse(JSON.stringify(s)); delete old.boss; delete old.camp; assert(G.load(old)); for (let d = 0; d < 60; d++) G.tick(); G.todo(); s.boss = G.s.boss;
}
console.log(`Sauvetages : ${saved}`); console.log(`OK : ${won}/20 parties arrivent sur Mars`);
