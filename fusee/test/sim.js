// Joue des parties entières avec un joueur automatique : vérifie les invariants et l'équilibrage.
// Usage : node fusee/test/sim.js
const assert = require('assert');
const { LOANS, G, SATS, ROCKETS, TECHS, BUILD, GOALS, FUEL, ORBITS } = require('../web/game.js');
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ORDER = ['obs', 'faucon', 'avio', 'recup', 'nav', 'telecom', 'internet', 'science', 'moteurs', 'lourd', 'rapide', 'longue', 'lune', 'metha', 'condor', 'mars'];
function play(seed, max) {
  G.rnd = rng(seed); G.s = G.fresh(); const when = [];
  for (let d = 0; d < max && G.s.goal < 10; d++) {
    const s = G.s, best = s.tech.condor && s.st.sat.lune ? 'condor' : s.tech.lourd && s.tech.lune && !s.st.sat.lune ? 'lourd' : s.tech.faucon ? 'faucon' : 'moineau';
    const R = ROCKETS[best];
    const t = ORDER.find(i => !s.tech[i] && G.open(i)); if (t) G.research(t);
    for (const o of [...s.offers]) if (s.jobs.length < 1 && !['lune'].includes(o.f)) G.sign(o.i);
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
      if (s.goal === 6 && s.tech.internet) f = 'internet';
    }
    if ((s.sats[f] || 0) + s.lines.filter(l => l.id === f).length < 1) G.make('s', f);
    if (s.money < 8) { G.borrow() || (G.rescue() && saved++); } else if (s.debt && s.money > 120) G.repay();
    for (const r of [...s.rockets].sort((a, b) => ROCKETS[b.id].cap - ROCKETS[a.id].cap)) {
      let done = false;
      for (const f of Object.keys(s.sats).filter(f => s.sats[f] > 0)) {
        s.load.u = r.u; s.load.sats = { [f]: Math.min(s.sats[f], Math.max(1, Math.floor(ROCKETS[r.id].cap * ORBITS[SATS[f].o].k / SATS[f].t))) }; s.load.ins = s.goal > 2 && s.money > 40;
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
let won = 0, saved = 0;
for (let i = 1; i <= 20; i++) { const w = play(i, 6000); if (w.length >= 10) won++; console.log('partie', i, 'jours des objectifs :', w.join(' '), '| argent', Math.round(G.s.money)); }
assert(won >= 18, `seulement ${won}/20 parties arrivent sur Mars`);
const c = JSON.parse(JSON.stringify(G.s)); assert(G.load(c)); assert(!G.load({ v: 2 })); assert(!G.load(null));
console.log(`Sauvetages : ${saved}`); console.log(`OK : ${won}/20 parties arrivent sur Mars`);
