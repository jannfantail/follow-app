// Règles du jeu : aucune dépendance à l'affichage (testé par ../test/sim.js).
const ORBITS = {
  leo:  { n: 'orbite basse', k: 1 },
  meo:  { n: 'orbite moyenne', k: .5 },
  geo:  { n: 'orbite géostationnaire', k: .35 },
  lune: { n: 'Lune', k: .25 },
  mars: { n: 'Mars', k: .15 },
};
const ROCKETS = {
  moineau: { n: 'Moineau', cap: 0.7, cost: 6, days: 8, fuel: 'k', t: 20, rel: .84, d: 'Petite et bon marché, à usage unique.' },
  faucon:  { n: 'Faucon', cap: 12, cost: 30, days: 16, fuel: 'k', t: 120, rel: .87, tech: 'faucon', re: 1, d: 'La polyvalente. Premier étage récupérable.' },
  lourd:   { n: 'Faucon lourd', cap: 40, cost: 75, days: 26, fuel: 'k', t: 340, rel: .87, tech: 'lourd', re: 1, d: 'Trois premiers étages côte à côte.' },
  condor:  { n: 'Condor', cap: 110, cost: 120, days: 36, fuel: 'm', t: 900, rel: .82, tech: 'condor', re: 1, ship: 1, d: 'Géante au méthane. Booster et vaisseau récupérables.' },
};
const SATS = {
  meteo:    { n: 'Météo', t: .5, o: 'leo', cost: 3, days: 6, rev: .16, life: 360, d: 'Vend des prévisions.' },
  obs:      { n: 'Observation', t: .6, o: 'leo', cost: 5, days: 8, rev: .28, life: 360, tech: 'obs', d: 'Photographie la Terre.' },
  nav:      { n: 'Navigation', t: 2.5, o: 'meo', cost: 14, days: 10, rev: .65, life: 600, tech: 'nav', d: 'Guide voitures et bateaux.' },
  telecom:  { n: 'Télécom', t: 4, o: 'geo', cost: 28, days: 14, rev: 1.5, life: 600, tech: 'telecom', d: 'Télévision et téléphone.' },
  internet: { n: 'Internet', t: 10, o: 'leo', cost: 18, days: 10, rev: .5, life: 420, tech: 'internet', d: 'Lot de 20 satellites. Chaque lot actif renforce les autres.' },
  science:  { n: 'Télescope', t: 5, o: 'leo', cost: 35, days: 18, rev: 0, sci: .8, life: 700, tech: 'science', d: 'Rapporte de la recherche, pas d’argent.' },
  lune:     { n: 'Module lunaire', t: 8, o: 'lune', cost: 90, days: 28, rev: 2.5, sci: 1, life: 900, tech: 'lune', d: 'Station scientifique sur la Lune.' },
  mars:     { n: 'Habitat martien', t: 14, o: 'mars', cost: 220, days: 45, rev: 6, sci: 3, life: 2000, tech: 'mars', d: 'Le premier foyer sur Mars.' },
};
const TECHS = {
  obs:     { n: 'Imagerie fine', c: 10, d: 'Débloque les satellites d’observation.' },
  avio:    { n: 'Avionique fiable', c: 14, d: '+5 points de réussite au lancement.' },
  faucon:  { n: 'Fusée Faucon', c: 25, d: 'Débloque une fusée de 12 t.' },
  nav:     { n: 'Horloges atomiques', c: 40, r: ['faucon'], d: 'Débloque les satellites de navigation.' },
  telecom: { n: 'Relais géostationnaire', c: 50, r: ['faucon'], d: 'Débloque les satellites télécom.' },
  longue:  { n: 'Panneaux solaires durables', c: 60, d: 'Vos prochains satellites vivent 50 % plus longtemps.' },
  recup:   { n: 'Récupération des étages', c: 65, r: ['faucon'], d: '80 % des premiers étages reviennent se poser sur terre.' },
  moteurs: { n: 'Moteurs éprouvés', c: 65, r: ['avio'], d: '+6 points de réussite au lancement.' },
  science: { n: 'Optique spatiale', c: 50, r: ['obs', 'faucon'], d: 'Débloque le télescope.' },
  internet:{ n: 'Constellation', c: 95, r: ['recup'], d: 'Débloque les lots de satellites internet.' },
  lourd:   { n: 'Faucon lourd', c: 140, r: ['recup'], d: 'Débloque une fusée de 40 t.' },
  rapide:  { n: 'Remise en état rapide', c: 150, r: ['recup'], d: '92 % de récupération, révision deux fois plus courte.' },
  metha:   { n: 'Filière méthane', c: 180, r: ['moteurs', 'recup'], d: 'Débloque la production de méthane.' },
  lune:    { n: 'Alunissage', c: 230, r: ['lourd', 'science'], d: 'Débloque le module lunaire.' },
  condor:  { n: 'Fusée Condor', c: 300, r: ['metha', 'rapide'], d: 'Débloque une fusée géante de 110 t.' },
  navire:  { n: 'Retour du vaisseau', c: 160, r: ['condor'], d: 'Le vaisseau Condor rentre d’orbite et la tour l’attrape. La fusée entière revole.' },
  mars:    { n: 'Habitat pressurisé', c: 480, r: ['condor', 'lune'], d: 'Débloque l’habitat martien.' },
};
// v = valeur par niveau, c = prix du niveau suivant
const BUILD = {
  usine: { n: 'Lignes d’assemblage', v: [1, 2, 3, 4], c: [18, 60, 140], u: 'chantiers à la fois' },
  labo:  { n: 'Laboratoire', v: [.15, .4, .9, 1.8, 3.5], c: [12, 35, 90, 200], u: 'recherche par jour' },
  pas:   { n: 'Pas de tir', v: [6, 4, 2, 1], c: [15, 40, 90], u: 'jours entre deux tirs' },
  raffk: { n: 'Raffinerie de kérosène', v: [2, 7, 16, 32, 60], c: [8, 22, 55, 120], u: 't par jour' },
  cuvek: { n: 'Cuves de kérosène', v: [60, 180, 450, 1000, 2500], c: [6, 18, 45, 100], u: 't stockées' },
  raffm: { n: 'Usine de méthane', v: [8, 20, 40, 80], c: [30, 70, 140], u: 't par jour', tech: 'metha' },
  cuvem: { n: 'Cuves de méthane', v: [200, 500, 1200, 3000], c: [20, 50, 110], u: 't stockées', tech: 'metha' },
  visite: { n: 'Visites et boutique', v: [0, .4, 1, 2.2, 4.5], c: [5, 20, 60, 150], u: 'M$ par jour' },
};
// Mises à jour : trois niveaux par piste, valables pour toutes les fusées du modèle
const UPS = {
  cap: { n: 'Moteurs', d: 'charge utile', v: .1, t: l => `+${l * 10} % de charge utile` },
  rel: { n: 'Fiabilité', d: 'réussite', v: .025, t: l => `+${(l * 2.5).toLocaleString('fr-FR')} points de réussite` },
  re:  { n: 'Réutilisation', d: 'récupération', v: .04, t: l => `+${l * 4} points de récupération, révision −${l * 15} %, ${10 + l * 5} vols par fusée` },
};
const UPM = [.5, 1, 1.8], UPS_SCI = { moineau: [6, 12, 22], faucon: [15, 30, 55], lourd: [25, 45, 80], condor: [40, 70, 120] };
const FUEL = {
  k: { n: 'Kérosène et oxygène', raff: 'raffk', cuve: 'cuvek', make: .04, buy: .12 },
  m: { n: 'Méthane et oxygène', raff: 'raffm', cuve: 'cuvem', make: .03, buy: .1, tech: 'metha' },
};
const WEATHER = {
  calme: { n: 'Ciel calme', p: 0 }, vent: { n: 'Vent fort', p: .08 }, orage: { n: 'Orage, tir interdit', p: 1 },
};
const active = (s, f) => s.orbit.filter(o => !f || o.f === f).length;
const GOALS = [
  { n: 'Placez un satellite en orbite', h: 'Attendez que l’atelier livre le satellite météo, puis ouvrez Tir.', m: 12, s: 8, g: s => [s.st.ok, 1] },
  { n: 'Honorez un contrat', h: 'Signez une offre dans Base, fabriquez le satellite demandé et lancez-le.', m: 10, s: 5, g: s => [s.st.contracts, 1] },
  { n: 'Exploitez 3 satellites à la fois', h: 'Vos satellites hors contrat rapportent chaque jour.', m: 15, s: 10, g: s => [active(s), 3] },
  { n: 'Lancez une Faucon', h: 'Recherchez-la au labo. Il faut 120 t de kérosène : agrandissez les cuves.', m: 35, s: 12, g: s => [s.st.fly.faucon || 0, 1] },
  { n: 'Récupérez un premier étage', h: 'Recherchez la récupération, puis lancez une Faucon.', m: 25, s: 15, g: s => [s.st.recov, 1] },
  { n: 'Variez : 4 fonctions en service', h: 'Météo, observation, navigation, télécom, internet, télescope.', m: 40, s: 20, g: s => [new Set(s.orbit.map(o => o.f)).size, 4] },
  { n: 'Déployez 5 lots internet', h: 'La réutilisation des étages rend la constellation rentable.', m: 60, s: 30, g: s => [active(s, 'internet'), 5] },
  { n: 'Posez un module sur la Lune', h: 'Il pèse 8 t : il faut une Faucon lourd.', m: 150, s: 60, g: s => [s.st.sat.lune || 0, 1] },
  { n: 'Faites voler la Condor', h: 'Elle consomme 900 t de méthane.', m: 150, s: 80, g: s => [s.st.fly.condor || 0, 1] },
  { n: 'Installez un habitat sur Mars', h: 'Le but ultime. Seule la Condor peut l’emporter.', m: 500, s: 200, g: s => [s.st.sat.mars || 0, 1] },
  { n: 'Bâtissez une ville : 4 habitats martiens', h: 'Votre entreprise est entrée dans l’histoire. Continuez !', m: 1000, s: 0, g: s => [s.st.sat.mars || 0, 4] },
  { n: 'Récupérez une Condor entière', h: 'Recherchez le retour du vaisseau, puis lancez une Condor vers une orbite terrestre.', m: 400, s: 0, g: s => [s.st.whole || 0, 1] },
  { n: 'Déployez une constellation de 12 satellites', h: 'Lancez 12 satellites du même type pour vous-même.', m: 300, s: 50, g: s => [Math.max(...Object.keys(NAMES).map(f => active(s, f))), 12] },
];
const CLIENTS = ['Institut Alizé', 'Coopérative Hélion', 'Agence Boréale', 'Groupe Mistral', 'Réseau Pélican', 'Université du Cap', 'Ports du Ponant', 'Studio Zénith'];
const LOAN = 40, LOAN_MAX = 160;
// Prêts sur demande : r = intérêt par jour, d = jours d'attente, a = chance de base, k = poids de la réputation
const LOANS = {
  agence: { n: 'Agence spatiale nationale', pub: 1, m: 80, r: .0002, d: 8, a: .45, k: .007 },
  europe: { n: 'Fonds européen pour l’espace', pub: 1, m: 250, r: .0002, d: 14, a: .3, k: .007, tech: 'recup' },
  mistral: { n: 'Investisseurs Mistral', m: 100, r: .0007, d: 2, a: .9, k: .001 },
  zenith: { n: 'Fonds privé Zénith', m: 400, r: .0007, d: 4, a: .85, k: .0015, tech: 'metha' },
};
const RETRY = 15;
// Constellations : [satellites actifs du même type, bonus de revenus]. Lune, Mars et télescopes n'en forment pas.
const CONST = [[3, .4], [6, .8], [12, 1.5]], NAMES = { meteo: 'Nuage', obs: 'Regard', nav: 'Boussole', telecom: 'Écho', internet: 'Toile' };
// Inventions trouvées par le laboratoire, à vendre ou à exploiter
const FINDS = ['Mousse isolante', 'Batterie longue durée', 'Vanne cryogénique', 'Alliage léger', 'Capteur de choc', 'Peinture réfléchissante', 'Filtre à eau', 'Colle résistante au froid', 'Textile ignifugé', 'Antenne pliable'];
const FIND_EVERY = 30, FIND_LIFE = 300;

const G = {
  s: null, rnd: Math.random, say: () => {},
  fresh() {
    return { v: 1, seen: { moineau: 1 }, up: {}, su: {}, cine: 'long', day: 1, money: 60, debt: 0, loans: {}, asks: {}, pat: {}, finds: [], deals: [], sci: 0, rep: 50, fuel: { k: 25, m: 0 }, on: { k: true, m: true },
      lvl: { usine: 0, labo: 0, pas: 0, raffk: 0, cuvek: 0, raffm: 0, cuvem: 0, visite: 0 }, tech: {}, id: 10,
      lines: [{ k: 's', id: 'meteo', left: 3, tot: 6 }], rockets: [{ u: 1, id: 'moineau', fl: 0 }], fix: [], sats: {}, orbit: [],
      offers: [], jobs: [], goal: 0, wx: 'calme', pad: 0, load: { u: 1, sats: {}, ins: false },
      st: { launch: 0, ok: 0, recov: 0, contracts: 0, fly: {}, sat: {} } };
  },
  has(x) { return !x.tech || !!this.s.tech[x.tech]; },
  val(b) { return BUILD[b].v[this.s.lvl[b]]; },
  pay(c) { if (this.s.money < c) return false; this.s.money -= c; return true; },

  // --- production ---
  make(k, id) {
    const s = this.s, x = (k === 'r' ? ROCKETS : SATS)[id];
    if (!this.has(x) || s.lines.length >= this.val('usine') || !this.pay(x.cost)) return false;
    s.lines.push({ k, id, left: x.days, tot: x.days }); return true;
  },
  upgrade(b) {
    const s = this.s, x = BUILD[b], c = x.c[s.lvl[b]];
    if (c === undefined || !this.has(x) || !this.pay(c)) return false;
    s.lvl[b]++; return true;
  },
  research(id) {
    const s = this.s, x = TECHS[id];
    if (s.tech[id] || !this.open(id) || s.sci < x.c) return false;
    s.sci -= x.c; s.tech[id] = 1; return true;
  },
  open(id) { return (TECHS[id].r || []).every(r => this.s.tech[r]); },
  buyFuel(f, t) {
    const s = this.s, room = this.val(FUEL[f].cuve) - s.fuel[f]; t = Math.min(t, room);
    if (t <= 0 || !this.has(FUEL[f]) || !this.pay(t * FUEL[f].buy)) return false;
    s.fuel[f] += t; return true;
  },
  borrow() { const s = this.s; if (s.debt + LOAN > LOAN_MAX) return false; s.debt += LOAN; s.money += LOAN; return true; },
  repay() { const s = this.s, a = Math.min(LOAN, s.debt, Math.max(0, s.money)); if (a <= 0) return false; s.debt -= a; s.money -= a; return true; },
  // Filet de sécurité : plus d'argent, plus de crédit.
  rescue() { const s = this.s; if (!this.broke()) return false; s.money = 40; s.debt = 80; s.rep = Math.max(10, s.rep - 10); return true; },
  broke() { return this.s.money < 10 && this.s.debt + LOAN > LOAN_MAX; },

  // --- prêts sur demande ---
  chance(i) { return Math.min(.98, LOANS[i].a + LOANS[i].k * this.s.rep); },
  ask(i) { const s = this.s; if (!this.has(LOANS[i]) || s.loans[i] || s.asks[i]) return false; s.asks[i] = { left: LOANS[i].d }; return true; },
  payBack(i) { const s = this.s, a = Math.min(LOANS[i].m / 4, s.loans[i] || 0, Math.max(0, s.money)); if (a <= 0) return false; s.money -= a; s.loans[i] -= a; if (s.loans[i] < .01) delete s.loans[i]; return true; },
  owed() { return this.s.debt + Object.values(this.s.loans).reduce((a, b) => a + b, 0); },
  interest() { return this.s.debt * .001 + Object.entries(this.s.loans).reduce((a, [i, m]) => a + m * LOANS[i].r, 0); },

  // --- brevets : un par technologie acquise, plus les inventions du labo ---
  patCost(t) { return Math.max(2, Math.round(TECHS[t].c * .08)); },
  patRev(t) { return .08 + TECHS[t].c * .0035; },
  patent(t) { const s = this.s; if (!s.tech[t] || s.pat[t] !== undefined || !this.pay(this.patCost(t))) return false; s.pat[t] = 10; return true; },
  find() { const s = this.s, l = s.lvl.labo, v = Math.round((10 + this.rnd() * 6) * [1, 1.6, 2.8, 5, 9][l]); s.finds.push({ i: s.id++, n: FINDS[Math.floor(this.rnd() * FINDS.length)], sell: v, rev: Math.round(v * 2 / FIND_LIFE * 100) / 100 }); return s.finds[s.finds.length - 1]; },
  sellFind(i) { const s = this.s, x = s.finds.find(x => x.i === i); if (!x) return false; s.finds = s.finds.filter(y => y !== x); s.money += x.sell; return true; },
  useFind(i) { const s = this.s, x = s.finds.find(x => x.i === i); if (!x) return false; s.finds = s.finds.filter(y => y !== x); s.deals.push({ n: x.n, rev: x.rev, left: FIND_LIFE }); return true; },
  royal() { const s = this.s; return Object.keys(s.pat).reduce((a, t) => a + (s.pat[t] === 0 ? this.patRev(t) : 0), 0) + s.deals.reduce((a, x) => a + x.rev, 0); },

  // --- mises à jour ---
  lv(id, k) { return (this.s.up[id] || {})[k] || 0; },
  ver(id) { return ROCKETS[id].n + ' v1.' + ['cap', 'rel', 're'].reduce((a, k) => a + this.lv(id, k), 0); },
  cap(id) { return ROCKETS[id].cap * (1 + this.lv(id, 'cap') * UPS.cap.v); },
  back(id) { const s = this.s; return Math.min(.99, (s.tech.rapide ? .92 : .8) + this.lv(id, 're') * UPS.re.v); },
  upCost(id, k) { const l = this.lv(id, k); return l > 2 ? null : [Math.round(ROCKETS[id].cost * UPM[l]), UPS_SCI[id][l]]; },
  updateRocket(id, k) {
    const s = this.s, c = this.upCost(id, k);
    if (!c || !this.has(ROCKETS[id]) || (k === 're' && !(ROCKETS[id].re && s.tech.recup)) || s.sci < c[1] || !this.pay(c[0])) return false;
    s.sci -= c[1]; (s.up[id] = s.up[id] || {})[k] = this.lv(id, k) + 1; return true;
  },
  satCost(f) { const l = this.s.su[f] || 0; return l > 2 ? null : [Math.round(SATS[f].cost * [.8, 1.6, 3][l]), [8, 16, 30][l]]; },
  updateSat(f) { const s = this.s, c = this.satCost(f); if (!c || !this.has(SATS[f]) || s.sci < c[1] || !this.pay(c[0])) return false; s.sci -= c[1]; s.su[f] = (s.su[f] || 0) + 1; return true; },
  boost(f) { return 1 + (this.s.su[f] || 0) * .12; },
  sciOf(f) { return (SATS[f].sci || 0) * this.boost(f); },

  // --- contrats ---
  offer() {
    const s = this.s, ids = Object.keys(SATS).filter(i => i !== 'mars' && this.has(SATS[i]));
    // les fonctions récentes sont plus demandées
    const f = ids[Math.floor(Math.sqrt(this.rnd()) * ids.length)], x = SATS[f];
    const r = Object.values(ROCKETS).find(r => this.has(r) && r.cap * ORBITS[x.o].k >= x.t);
    if (!r) return;
    const c = x.cost + r.cost + r.t * FUEL[r.fuel].buy;
    s.offers.push({ i: s.id++, f, who: CLIENTS[Math.floor(this.rnd() * CLIENTS.length)],
      pay: Math.round(c * (1.35 + s.rep / 250 + this.rnd() * .25)), days: x.days + r.days + 40 + Math.floor(this.rnd() * 30), ttl: 25 });
  },
  sign(i) {
    const s = this.s, k = s.offers.findIndex(o => o.i === i); if (k < 0 || s.jobs.length >= 4) return false;
    const o = s.offers.splice(k, 1)[0], adv = Math.round(o.pay * .25);
    s.money += adv; s.jobs.push({ i: o.i, f: o.f, who: o.who, pay: o.pay - adv, adv, left: o.days }); return true;
  },

  // --- lancement ---
  plan() {
    const s = this.s, r = s.rockets.find(r => r.u === s.load.u), e = [];
    const list = Object.entries(s.load.sats).filter(([f, n]) => n > 0);
    const mass = list.reduce((a, [f, n]) => a + SATS[f].t * n, 0), orb = list.length ? SATS[list[0][0]].o : 'leo';
    if (!r) return { ok: false, e: ['Choisissez une fusée'], mass, orb, list };
    const R = ROCKETS[r.id], cap = this.cap(r.id) * ORBITS[orb].k;
    if (!list.length) e.push('Chargez au moins un satellite');
    if (list.some(([f]) => SATS[f].o !== orb)) e.push('Tous les satellites doivent viser la même destination');
    if (mass > cap + 1e-9) e.push('Charge trop lourde pour cette destination');
    if (s.fuel[R.fuel] < R.t) e.push(`Il manque ${Math.ceil(R.t - s.fuel[R.fuel])} t de ${R.fuel === 'k' ? 'kérosène' : 'méthane'}`);
    if (s.pad > 0) e.push(`Pas de tir en révision : ${s.pad} j`);
    if (s.wx === 'orage') e.push('Orage sur la base : attendez');
    const value = list.reduce((a, [f, n]) => a + SATS[f].cost * n, 0) + R.cost, ins = Math.round(value * 1.2) / 10;
    if (s.load.ins && s.money < ins) e.push('Pas assez d’argent pour l’assurance');
    const p = Math.max(.05, Math.min(.985, R.rel + this.lv(r.id, 'rel') * UPS.rel.v + (s.tech.avio ? .05 : 0) + (s.tech.moteurs ? .06 : 0) + Math.min(.1, (s.st.fly[r.id] || 0) * .012) - (s.wx === 'vent' ? .08 : 0)));
    return { ok: !e.length, e, r, R, cap, mass, orb, list, p, ins, value };
  },
  // Tire au sort l'issue ; rien n'est modifié avant land().
  roll() {
    const s = this.s, p = this.plan(); if (!p.ok) return null;
    const ok = this.rnd() < p.p;
    const back = ok && !!p.R.re && !!s.tech.recup && this.rnd() < this.back(p.r.id);
    // le vaisseau rentre des orbites terrestres ; sur la Lune et Mars il reste sur place
    const home = ok && !!p.R.ship && !!s.tech.navire && p.orb !== 'lune' && p.orb !== 'mars', ship = home && this.rnd() < this.back(p.r.id);
    return { ...p, win: ok, back, home, ship };
  },
  land(o) {
    const s = this.s, out = [], R = o.R;
    if (s.load.ins) s.money -= o.ins;
    s.fuel[R.fuel] -= R.t; s.pad = this.val('pas'); s.st.launch++;
    s.rockets = s.rockets.filter(r => r !== o.r);
    const first = !s.st.fly[o.r.id];
    s.st.fly[o.r.id] = (s.st.fly[o.r.id] || 0) + 1;
    for (const [f, n] of o.list) s.sats[f] -= n;
    if (o.win) {
      let sci = 4 + (first ? 8 : 0); s.st.ok++; s.rep = Math.min(100, s.rep + 2);
      for (const [f, n] of o.list) for (let i = 0; i < n; i++) {
        if (!s.st.sat[f]) sci += 6;
        s.st.sat[f] = (s.st.sat[f] || 0) + 1;
        const j = s.jobs.filter(j => j.f === f).sort((a, b) => a.left - b.left)[0];
        if (j) { s.jobs.splice(s.jobs.indexOf(j), 1); s.money += j.pay; s.st.contracts++; s.rep = Math.min(100, s.rep + 3); out.push(`${SATS[f].n} livré à ${j.who} : +${fmt(j.pay)}`); }
        else { const was = this.tier(f), L = Math.round(SATS[f].life * (s.tech.longue ? 1.5 : 1)); s.orbit.push({ f, left: L, tot: L }); out.push(`${SATS[f].n} en service pour vous${SATS[f].rev ? ` : ${fmt(this.rev(f))} par jour` : ''}`); if (this.tier(f) > was) out.push(`Constellation ${NAMES[f]} niveau ${was + 1} : +${fmt(this.subs(f))} d’abonnements par jour`); }
      }
      s.sci += sci; out.push(`+${sci} points de recherche`);
      if (R.re && s.tech.recup) {
        const stage = R.ship ? 'Booster' : 'Premier étage', l = this.lv(o.r.id, 're');
        out.push(o.back ? `${stage} récupéré (vol n° ${o.r.fl + 1})` : `${stage} perdu à l’atterrissage`);
        if (o.home) out.push(o.ship ? 'Vaisseau récupéré' : 'Vaisseau perdu au retour');
        if (o.back) s.st.recov++;
        if (o.back && o.ship) { s.st.whole = (s.st.whole || 0) + 1; out.push('Fusée entière récupérée'); }
        if (o.back || o.ship) {
          const fl = o.r.fl + 1, all = !R.ship || (o.back && o.ship);
          // Condor : la pièce perdue est refabriquée (booster 60 %, vaisseau 40 % du prix)
          const part = (!R.ship ? .15 : .1) * (1 - l * .15) + (all ? 0 : o.back ? .4 : .6);
          if (fl >= 10 + l * 5) out.push(`Fusée retirée du service après ${fl} vols`);
          else { s.fix.push({ id: o.r.id, fl, left: Math.ceil(R.days * ((s.tech.rapide ? .15 : .35) * (1 - l * .15) + (all ? 0 : .3))), pay: Math.round(R.cost * part * 10) / 10, neuf: all ? '' : o.back ? 'vaisseau' : 'booster' }); out.push('Révision lancée à l’usine'); }
        }
      }
    } else {
      s.rep = Math.max(0, s.rep - 6); s.sci += 6; out.push('Fusée et satellites détruits', 'L’enquête rapporte 6 points de recherche');
      if (s.load.ins) { const a = Math.round(o.value * .8); s.money += a; out.push(`L’assurance verse ${fmt(a)}`); }
      else { const a = Math.round(o.value * .35); s.money += a; out.push(`Le fonds de garantie de l’État verse ${fmt(a)}`); }
    }
    s.load = { u: s.rockets[0] ? s.rockets[0].u : 0, sats: {}, ins: s.load.ins };
    return out;
  },

  // --- économie quotidienne ---
  rev(f) { const l = this.tier(f); return this.base(f) * (l ? 1 + CONST[l - 1][1] : 1); },
  upkeep() { return .05 + Object.values(this.s.lvl).reduce((a, b) => a + b, 0) * .06; },
  // --- constellations : abonnements quotidiens, usure deux fois plus lente ---
  tier(f) { const k = NAMES[f] ? active(this.s, f) : 0; return CONST.filter(c => k >= c[0]).length; },
  base(f) { return SATS[f].rev * this.boost(f) * (f === 'internet' ? Math.min(2.5, 1 + .06 * active(this.s, 'internet')) : 1); },
  subs(f) { const l = this.tier(f); return l ? this.base(f) * active(this.s, f) * CONST[l - 1][1] : 0; },
  satRev() { return this.s.orbit.reduce((a, o) => a + this.rev(o.f), 0); },
  income() { return this.satRev() + this.royal() + this.val('visite'); },
  net() { return this.income() - this.upkeep() - this.interest(); },
  sciDay() { return this.val('labo') + this.s.orbit.reduce((a, o) => a + this.sciOf(o.f), 0); },
  tick() {
    const s = this.s; s.day++;
    s.money += this.net(); s.sci += this.sciDay(); if (s.pad > 0) s.pad--;
    for (const f in FUEL) if (s.on[f] && this.has(FUEL[f])) {
      const q = Math.min(this.val(FUEL[f].raff), this.val(FUEL[f].cuve) - s.fuel[f], Math.max(0, s.money) / FUEL[f].make);
      if (q > 0) { s.fuel[f] += q; s.money -= q * FUEL[f].make; }
    }
    for (const i in s.asks) {
      const x = s.asks[i]; if (--x.left > 0) continue;
      if (x.no) delete s.asks[i];
      else if (this.rnd() < this.chance(i)) { delete s.asks[i]; s.loans[i] = LOANS[i].m; s.money += LOANS[i].m; this.say(`Prêt accordé : ${LOANS[i].n}, +${fmt(LOANS[i].m)}`); }
      else { s.asks[i] = { no: 1, left: RETRY }; this.say(`Prêt refusé : ${LOANS[i].n}`); }
    }
    for (const t in s.pat) if (s.pat[t] > 0 && --s.pat[t] === 0) this.say(`Brevet accordé : ${TECHS[t].n}`);
    for (const x of s.deals) x.left--;
    s.deals = s.deals.filter(x => x.left > 0);
    if (s.day % FIND_EVERY === 12 && s.finds.length < 3) this.say(`Le labo a trouvé : ${this.find().n}`);
    for (const l of s.lines) if (--l.left <= 0) {
      if (l.k === 'r') { const u = s.id++; s.rockets.push({ u, id: l.id, fl: 0 }); if (!s.rockets.some(r => r.u === s.load.u)) s.load.u = u; this.say(`${ROCKETS[l.id].n} sortie d’usine`); }
      else { s.sats[l.id] = (s.sats[l.id] || 0) + 1; this.say(`Satellite prêt : ${SATS[l.id].n}`); }
    }
    s.lines = s.lines.filter(l => l.left > 0);
    for (const x of s.fix) {
      if (x.left > 0) x.left--;
      // la révision est réglée à la fin ; faute d'argent, l'étage attend
      if (x.left <= 0 && this.pay(x.pay)) { const u = s.id++; s.rockets.push({ u, id: x.id, fl: x.fl }); x.done = 1; if (!s.rockets.some(r => r.u === s.load.u)) s.load.u = u; this.say(`${ROCKETS[x.id].n} révisée, prête à revoler`); }
    }
    s.fix = s.fix.filter(x => !x.done);
    const slow = s.day % 2 ? Object.keys(NAMES).filter(f => this.tier(f)) : [];
    for (const o of s.orbit) if (!slow.includes(o.f) && --o.left <= 0) this.say(`Fin de vie : ${SATS[o.f].n}`);
    s.orbit = s.orbit.filter(o => o.left > 0);
    for (const j of s.jobs) if (--j.left <= 0) { s.money -= j.adv; s.rep = Math.max(0, s.rep - 5); this.say(`Contrat manqué : ${j.who} reprend son avance (${fmt(j.adv)})`); }
    s.jobs = s.jobs.filter(j => j.left > 0);
    for (const o of s.offers) o.ttl--;
    s.offers = s.offers.filter(o => o.ttl > 0);
    if (s.offers.length < 3 && (s.day % 7 === 2 || !s.offers.length)) this.offer();
    if (s.day % 3 === 0) { const r = this.rnd(); s.wx = r < .68 ? 'calme' : r < .9 ? 'vent' : 'orage'; }
    this.goals();
  },
  goals() {
    const s = this.s, g = GOALS[s.goal]; if (!g) return;
    const [a, b] = g.g(s);
    if (a >= b) { s.goal++; s.money += g.m; s.sci += g.s; this.say(`Objectif atteint : +${fmt(g.m)}${g.s ? ` et +${g.s} recherche` : ''}`); }
  },
  load(o) {
    if (!o || o.v !== 1 || typeof o.money !== 'number' || !Array.isArray(o.orbit) || !o.lvl || !o.st) return false;
    const f = this.fresh();
    this.s = { ...f, ...o, lvl: { ...f.lvl, ...o.lvl }, st: { ...f.st, ...o.st }, fuel: { ...f.fuel, ...o.fuel } };
    // parties d'avant les cinématiques : ne pas présenter des fusées déjà connues
    if (!o.seen) for (const i of ['intro', ...Object.keys(this.s.st.fly), ...this.s.rockets.map(r => r.id)]) this.s.seen[i] = 1;
    return true;
  },
};
function fmt(x) { const a = Math.abs(x); return x.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: a >= 100 ? 0 : a < 1 ? 2 : 1 }) + ' M$'; }
if (typeof module !== 'undefined') module.exports = { CONST, UPS, LOANS, G, SATS, ROCKETS, TECHS, BUILD, GOALS, FUEL, ORBITS };
