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
  // charges spéciales : elles ne deviennent pas des satellites (voir special())
  capsule:  { n: 'Capsule habitée', t: 7, o: 'leo', cost: 22, days: 12, rev: 0, kind: 'crew', tech: 'equipage', d: 'Trois places. Revient se poser et resservir.' },
  coeur:    { n: 'Module central', t: 10, o: 'leo', cost: 40, days: 18, rev: 0, kind: 'mod', max: 1, tech: 'station', d: 'Le cœur de la station, à lancer en premier.' },
  labom:    { n: 'Module laboratoire', t: 9, o: 'leo', cost: 45, days: 16, rev: 0, kind: 'mod', max: 2, tech: 'station', d: 'Recherche en apesanteur.' },
  hotel:    { n: 'Module hôtel', t: 10, o: 'leo', cost: 60, days: 20, rev: 0, kind: 'mod', max: 3, tech: 'station', d: 'Des touristes avec vue sur la Terre.' },
  solaire:  { n: 'Grands panneaux solaires', t: 6, o: 'leo', cost: 25, days: 10, rev: 0, kind: 'mod', max: 3, tech: 'station', d: '+20 % sur tous les modules de la station.' },
  cargo:    { n: 'Ravitailleur', t: 8, o: 'leo', cost: 10, days: 6, rev: 0, kind: 'cargo', tech: 'station', d: '90 jours de vivres pour la station.' },
  atterr:   { n: 'Atterrisseur lunaire', t: 9, o: 'lune', cost: 70, days: 24, rev: 0, kind: 'walk', tech: 'vaisseau', d: 'Deux astronautes marchent sur la Lune.' },
  colon:    { n: 'Vaisseau de colons', t: 15, o: 'mars', cost: 90, days: 30, rev: 0, kind: 'colon', tech: 'vaisseau', d: 'Six habitants de plus sur Mars.' },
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
  equipage:{ n: 'Vols habités', c: 70, r: ['faucon', 'avio'], d: 'Débloque les astronautes et la capsule habitée.' },
  station: { n: 'Station spatiale', c: 120, r: ['equipage', 'recup'], d: 'Débloque les modules de station et le ravitailleur.' },
  vaisseau:{ n: 'Vols habités lointains', c: 260, r: ['station', 'lune'], d: 'Débloque l’atterrisseur lunaire et le vaisseau de colons.' },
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
  { n: 'Envoyez un équipage en orbite', neu: 1, h: 'Recherchez les vols habités, recrutez dans Orbite > Équipage, puis lancez une capsule.', m: 60, s: 25, g: s => [s.st.sat.capsule || 0, 1] },
  { n: 'Déployez 5 lots internet', h: 'La réutilisation des étages rend la constellation rentable.', m: 60, s: 30, g: s => [active(s, 'internet'), 5] },
  { n: 'Assemblez une station de 3 modules', neu: 1, h: 'Le module central d’abord, puis labo, hôtel ou panneaux.', m: 120, s: 50, g: s => [Object.values(s.sta.m).reduce((a, b) => a + b, 0), 3] },
  { n: 'Posez un module sur la Lune', h: 'Il pèse 8 t : il faut une Faucon lourd.', m: 150, s: 60, g: s => [s.st.sat.lune || 0, 1] },
  { n: 'Faites voler la Condor', h: 'Elle consomme 900 t de méthane.', m: 150, s: 80, g: s => [s.st.fly.condor || 0, 1] },
  { n: 'Installez un habitat sur Mars', h: 'Le but ultime. Seule la Condor peut l’emporter.', m: 500, s: 200, g: s => [s.st.sat.mars || 0, 1] },
  { n: 'Bâtissez une ville : 4 habitats martiens', h: 'Votre entreprise est entrée dans l’histoire. Continuez !', m: 1000, s: 0, g: s => [s.st.sat.mars || 0, 4] },
  { n: 'Récupérez une Condor entière', h: 'Recherchez le retour du vaisseau, puis lancez une Condor vers une orbite terrestre.', m: 400, s: 0, g: s => [s.st.whole || 0, 1] },
  { n: 'Déployez une constellation de 12 satellites', h: 'Lancez 12 satellites du même type pour vous-même.', m: 300, s: 50, g: s => [Math.max(...Object.keys(NAMES).map(f => active(s, f))), 12] },
  { n: 'Marchez sur la Lune', neu: 1, h: 'Recherchez les vols habités lointains et lancez un atterrisseur.', m: 300, s: 60, g: s => [s.st.sat.atterr || 0, 1] },
  { n: 'Faites vivre 40 personnes sur Mars', neu: 1, h: 'Agrandissez la colonie dans Orbite > Mars.', m: 600, s: 0, g: s => [s.col.pop, 40] },
  { n: 'Prenez la première place du classement', neu: 1, h: 'Vos rivaux sont dans Base > Rivaux.', m: 300, s: 0, g: s => [G.rank() === 1 ? 1 : 0, 1] },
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

// --- ateliers : v = pièces par jour, val = valeur d'une pièce, fabriquée pour 40 % de ce prix ---
const PARTS = {
  moteur:  { n: 'Moteurs', one: 'moteur', val: 2.5, v: [0, .4, .9, 1.8], c: [14, 45, 120], d: 'Pour toutes les fusées' },
  coque:   { n: 'Réservoirs et coques', one: 'coque', val: 1.5, v: [0, .5, 1.1, 2.2], c: [10, 32, 85], d: 'Pour toutes les fusées' },
  elec:    { n: 'Électronique', one: 'carte', val: 2, v: [0, .4, .9, 1.8], c: [12, 38, 100], d: 'Pour satellites, modules et capsules' },
  panneau: { n: 'Panneaux solaires', one: 'panneau', val: 1, v: [0, .6, 1.4, 2.8], c: [8, 25, 65], d: 'Pour satellites, modules et capsules' },
};
const NEED = { moineau: 1, faucon: 4, lourd: 10, condor: 16 }, SURPLUS = .8;
// --- astronautes ---
const CREW_NAMES = ['Alix', 'Camille', 'Noa', 'Sacha', 'Charlie', 'Eden', 'Lou', 'Maé', 'Robin', 'Swann', 'Yael', 'Andrea', 'Dominique', 'Kim', 'Morgan', 'Ariel'], CREW_LAST = ['Vasseur', 'Okafor', 'Lindqvist', 'Tanaka', 'Moreau', 'Haddad', 'Silva', 'Novak', 'Keller', 'Diallo', 'Rossi', 'Ahn'];
const ROLES = { pilote: { n: 'Pilotage', d: '+1 point de réussite par niveau' }, science: { n: 'Science', d: 'plus de recherche en mission' }, inge: { n: 'Mécanique', d: 'la station consomme moins' } };
const CREW_MAX = 8, HIRE = 3, SEATS = 3;
// --- colonie martienne : valeur par niveau, prix du niveau suivant ---
const COL = {
  dome:    { n: 'Dômes d’habitation', v: [0, 10, 30, 80], c: [50, 140, 320], u: 'logements en plus' },
  serre:   { n: 'Serres', v: [5, 20, 45, 110], c: [40, 120, 300], u: 'habitants nourris' },
  energie: { n: 'Centrale solaire', v: [5, 20, 45, 110], c: [40, 110, 280], u: 'habitants alimentés' },
  usinem:  { n: 'Usine de carburant martien', v: [0, 10, 20, 35], c: [80, 160, 300], u: '% de revenus en plus' },
};
// --- rivaux ---
const RIVALS = [{ n: 'Comète Rouge', c: '#d5452b', r: .4, moon: 800, mars: 1700 }, { n: 'Astrelle', c: '#2a9fb0', r: .55, moon: 1000, mars: 1500 }, { n: 'Fjord Spatial', c: '#8a6fc0', r: .7, moon: 1300, mars: 2200 }];
const POACH = 3, POACH_EVERY = 20;
// --- événements : le dernier choix est celui pris si l'on ne répond pas ---
const EVENTS = {
  soleil: { n: 'Éruption solaire', d: 'Une tempête de particules arrive sur vos satellites.', ok: s => s.orbit.length > 1, o: [
    { t: 'Les mettre à l’abri', c: 2, f: s => (s.rep = Math.min(100, s.rep + 1), 'Satellites protégés') },
    { t: 'Prendre le risque', f: (s, r) => { if (r > .4) return 'Rien de grave'; for (const o of s.orbit) o.left = Math.max(5, o.left - 25); return 'Vos satellites ont vieilli de 25 jours'; } }] },
  debris: { n: 'Débris en approche', d: 'Un vieux morceau de fusée croise l’orbite d’un satellite.', ok: s => s.orbit.length > 0, o: [
    { t: 'Dévier le satellite', c: 1, f: () => 'Débris évité' },
    { t: 'Laisser passer', f: (s, r) => { if (r > .35) return 'Le débris est passé à côté'; const o = s.orbit[0]; o.left = Math.max(5, Math.round(o.left / 2)); return `${SATS[o.f].n} abîmé, sa durée de vie est divisée par deux`; } }] },
  urgence: { n: 'Commande urgente', d: 'Un client a perdu son satellite et paie très bien pour le remplacer vite.', ok: s => s.offers.length < 5, o: [
    { t: 'Voir son offre', f: () => { G.offer(1.6); return 'Offre ajoutée à la liste des clients'; } }, { t: 'Refuser', f: () => 'Le client ira ailleurs' }] },
  visite: { n: 'Visite d’un ministre', d: 'Le gouvernement veut voir la base. Une belle réception aiderait vos demandes de prêt.', o: [
    { t: 'Grande réception', c: 3, f: s => (s.rep = Math.min(100, s.rep + 10), '+10 points de réputation') }, { t: 'Visite simple', f: s => (s.rep = Math.min(100, s.rep + 3), '+3 points de réputation') }] },
  mecene: { n: 'Une mécène vous écrit', d: 'Elle veut soutenir l’aventure spatiale. À quoi servira son don ?', o: [
    { t: 'À la recherche', f: (s, r, q) => { const n = Math.round(8 * q); s.sci += n; return `+${n} points de recherche`; } }, { t: 'À la caisse', f: (s, r, q) => { const n = Math.round(9 * q); s.money += n; return `+${fmt(n)}`; } }] },
  film: { n: 'Tournage sur la base', d: 'Un studio veut filmer votre pas de tir pendant 4 jours.', o: [
    { t: 'Accepter', f: (s, r, q) => { const n = Math.round(12 * q); s.money += n; s.pad += 4; return `+${fmt(n)}, pas de tir occupé 4 jours`; } }, { t: 'Refuser', f: () => 'Le studio filmera ailleurs' }] },
  ecole: { n: 'Une école demande une visite', d: 'Trente enfants rêvent de voir une fusée de près.', o: [
    { t: 'Leur montrer le labo', f: s => (s.sci += 5, 'Leurs questions donnent des idées : +5 recherche') }, { t: 'Leur montrer la fusée', f: s => (s.rep = Math.min(100, s.rep + 5), '+5 points de réputation') }] },
  fuite: { n: 'Fuite dans une cuve', d: 'Une vanne de kérosène perd du carburant.', ok: s => s.fuel.k > 20, o: [
    { t: 'Réparer tout de suite', c: 1, f: () => 'Vanne réparée' }, { t: 'Réparer demain', f: s => { const n = Math.round(s.fuel.k * .25); s.fuel.k -= n; return `${n} t de kérosène perdues`; } }] },
};
const EVENT_EVERY = 24, EVENT_LIFE = 10;

const G = {
  s: null, rnd: Math.random, say: () => {},
  fresh() {
    return { v: 1, seen: { moineau: 1 }, up: {}, su: {}, cine: 'long', day: 1, money: 60, debt: 0, loans: {}, asks: {}, pat: {}, finds: [], deals: [],
      parts: { moteur: 0, coque: 0, elec: 0, panneau: 0 }, shop: { moteur: 0, coque: 0, elec: 0, panneau: 0 }, auto: {}, crew: [], cand: [], miss: [], tour: 2, sta: { m: {}, sup: 0 }, col: { dome: 0, serre: 0, energie: 0, usinem: 0, pop: 0 }, riv: null, ev: null, pref: { trip: 'tour', hand: false }, brand: { n: 'Cap Orbite', skin: 0, acc: 0, logo: 0 }, gv: 2, sci: 0, rep: 50, fuel: { k: 25, m: 0 }, on: { k: true, m: true },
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
    if (!x || !this.has(x) || s.lines.length >= this.val('usine')) return false;
    const q = this.quote(k, id); if (!this.pay(q.cost)) return false;
    for (const p in q.use) s.parts[p] -= q.use[p];
    s.lines.push({ k, id, left: q.days, tot: q.days }); return true;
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
  offer(k = 1) {
    const s = this.s, ids = Object.keys(SATS).filter(i => i !== 'mars' && !SATS[i].kind && this.has(SATS[i]));
    // les fonctions récentes sont plus demandées
    const f = ids[Math.floor(Math.sqrt(this.rnd()) * ids.length)], x = SATS[f];
    const r = Object.values(ROCKETS).find(r => this.has(r) && r.cap * ORBITS[x.o].k >= x.t);
    if (!r) return;
    const c = x.cost + r.cost + r.t * FUEL[r.fuel].buy;
    s.offers.push({ i: s.id++, f, who: CLIENTS[Math.floor(this.rnd() * CLIENTS.length)],
      pay: Math.round(c * k * (1.35 + s.rep / 250 + this.rnd() * .25)), days: x.days + r.days + 40 + Math.floor(this.rnd() * 30), ttl: 25 });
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
    let team = [];
    for (const [f, n] of list) {
      const x = SATS[f], m = s.sta.m; if (!x.kind) continue;
      if (['crew', 'walk', 'colon'].includes(x.kind)) {
        const free = this.free(), need = x.kind === 'walk' ? 2 : 1;
        if (n > 1) e.push('Un seul vol habité par tir');
        if (free.length < need) e.push(need > 1 ? 'Il faut 2 astronautes disponibles' : 'Il faut un astronaute disponible : voyez Orbite, Équipage');
        if (x.kind === 'crew' && s.pref.trip === 'sta') { const room = SEATS - this.aboard().length; if (!m.coeur) e.push('Pas encore de station à rejoindre'); else if (room < 1) e.push('La station est déjà complète'); team = free.slice(0, Math.max(0, room)); }
        else { if (x.kind === 'crew' && s.tour < 1) e.push('Aucun touriste n’attend pour l’instant'); team = free.slice(0, need); }
      }
      if (x.kind === 'mod' && (m[f] || 0) + n > x.max) e.push(`Station : ${x.max} ${x.n.toLowerCase()} au maximum`);
      if ((x.kind === 'cargo' || (x.kind === 'mod' && f !== 'coeur')) && !m.coeur && !s.load.sats.coeur) e.push('Lancez d’abord le module central de la station');
      if (x.kind === 'colon' && !s.st.sat.mars) e.push('Installez d’abord un habitat sur Mars');
    }
    const value = list.reduce((a, [f, n]) => a + SATS[f].cost * n, 0) + R.cost, ins = Math.round(value * 1.2) / 10;
    if (s.load.ins && s.money < ins) e.push('Pas assez d’argent pour l’assurance');
    const p = Math.max(.05, Math.min(.985, R.rel + this.lv(r.id, 'rel') * UPS.rel.v + (s.tech.avio ? .05 : 0) + (s.tech.moteurs ? .06 : 0) + Math.max(0, ...team.map(a => a.r === 'pilote' ? a.lv * .01 : 0)) + Math.min(.1, (s.st.fly[r.id] || 0) * .012) - (s.wx === 'vent' ? .08 : 0)));
    return { ok: !e.length, e, r, R, cap, mass, orb, list, p, ins, value, team };
  },
  // Tire au sort l'issue ; rien n'est modifié avant land().
  roll() {
    const s = this.s, p = this.plan(); if (!p.ok) return null;
    const ok = this.rnd() < p.p;
    const back = ok && !!p.R.re && !!s.tech.recup && this.rnd() < this.back(p.r.id);
    // le vaisseau rentre des orbites terrestres, et de Mars une fois l'usine de carburant construite ; sur la Lune il reste sur place
    const home = ok && !!p.R.ship && !!s.tech.navire && p.orb !== 'lune' && (p.orb !== 'mars' || s.col.usinem > 0), ship = home && this.rnd() < this.back(p.r.id);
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
        if (SATS[f].kind) { out.push(...this.special(f, o)); continue; }
        if (f === 'mars') s.col.pop += 3;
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
          const part = (!R.ship ? .15 : .1) * (1 - l * .15) * (o.perfect ? .5 : 1) + (all ? 0 : o.back ? .4 : .6);
          if (o.perfect) { s.sci += 3; out.push('Atterrissage parfait : révision à moitié prix, +3 recherche'); }
          if (fl >= 10 + l * 5) out.push(`Fusée retirée du service après ${fl} vols`);
          else { s.fix.push({ id: o.r.id, fl, left: Math.ceil(R.days * ((s.tech.rapide ? .15 : .35) * (1 - l * .15) + (all ? 0 : .3))), pay: Math.round(R.cost * part * 10) / 10, neuf: all ? '' : o.back ? 'vaisseau' : 'booster' }); out.push('Révision lancée à l’usine'); }
        }
      }
    } else {
      s.rep = Math.max(0, s.rep - 6); s.sci += 6; out.push('Fusée et satellites détruits', 'L’enquête rapporte 6 points de recherche');
      // la tour de secours sauve toujours l'équipage et sa capsule
      const saved = o.list.filter(([f]) => SATS[f].kind === 'crew'); for (const [f, n] of saved) { s.sats[f] += n; o.value -= SATS[f].cost * n; }
      if (o.team.length) out.push(saved.length ? 'La tour de secours a sauvé l’équipage et la capsule' : 'La tour de secours a sauvé l’équipage');
      if (s.load.ins) { const a = Math.round(o.value * .8); s.money += a; out.push(`L’assurance verse ${fmt(a)}`); }
      else { const a = Math.round(o.value * .35); s.money += a; out.push(`Le fonds de garantie de l’État verse ${fmt(a)}`); }
    }
    s.load = { u: s.rockets[0] ? s.rockets[0].u : 0, sats: {}, ins: s.load.ins };
    return out;
  },

  // --- économie quotidienne ---
  rev(f) { const l = this.tier(f); return this.base(f) * (l ? 1 + CONST[l - 1][1] : 1); },
  upkeep() { return .05 + Object.values(this.s.lvl).reduce((a, b) => a + b, 0) * .06 + this.s.crew.length * .04; },
  // --- constellations : abonnements quotidiens, usure deux fois plus lente ---
  tier(f) { const k = NAMES[f] ? active(this.s, f) : 0; return CONST.filter(c => k >= c[0]).length; },
  base(f) { return SATS[f].rev * this.boost(f) * (f === 'internet' ? Math.min(2.5, 1 + .06 * active(this.s, 'internet')) : 1); },
  subs(f) { const l = this.tier(f); return l ? this.base(f) * active(this.s, f) * CONST[l - 1][1] : 0; },
  satRev() { return this.s.orbit.reduce((a, o) => a + this.rev(o.f), 0); },
  income() { return this.satRev() + this.royal() + this.val('visite') + this.staRev() + this.colRev(); },
  net() { return this.income() - this.upkeep() - this.interest(); },
  // tendance affichée : ateliers compris (leur argent bouge dans factory())
  trend() { return this.net() + this.partRev(); },
  sciDay() { return this.val('labo') + this.s.orbit.reduce((a, o) => a + this.sciOf(o.f), 0) + this.staSci(); },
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
    this.world(); this.goals();
  },
  goals() {
    const s = this.s, g = GOALS[s.goal]; if (!g) return;
    const [a, b] = g.g(s);
    if (a >= b) { s.goal++; s.money += g.m; s.sci += g.s; this.say(`Objectif atteint : +${fmt(g.m)}${g.s ? ` et +${g.s} recherche` : ''}`); }
  },
  load(o) {
    if (!o || o.v !== 1 || typeof o.money !== 'number' || !Array.isArray(o.orbit) || !o.lvl || !o.st) return false;
    const f = this.fresh();
    this.s = { ...f, ...o, lvl: { ...f.lvl, ...o.lvl }, st: { ...f.st, ...o.st }, fuel: { ...f.fuel, ...o.fuel }, col: { ...f.col, ...o.col }, sta: { ...f.sta, ...o.sta }, parts: { ...f.parts, ...o.parts }, shop: { ...f.shop, ...o.shop }, pref: { ...f.pref, ...o.pref }, brand: { ...f.brand, ...o.brand } };
    // parties d'avant la 1.6 : la liste d'objectifs s'est allongée et la colonie n'existait pas
    if (!o.gv) { const old = GOALS.map((g, i) => g.neu ? -1 : i).filter(i => i >= 0); this.s.goal = o.goal < old.length ? old[o.goal] : GOALS.findIndex((g, i) => g.neu && i > old[old.length - 1]); this.s.gv = 2; if (!o.col) this.s.col.pop = 3 * (this.s.st.sat.mars || 0); }
    // parties d'avant les cinématiques : ne pas présenter des fusées déjà connues
    if (!o.seen) for (const i of ['intro', ...Object.keys(this.s.st.fly), ...this.s.rockets.map(r => r.id)]) this.s.seen[i] = 1;
    return true;
  },
};

Object.assign(G, {
  // --- ateliers et pièces : elles baissent le prix (de moitié au plus) et la durée des chantiers ---
  need(k, id) { if (k === 'r') return { moteur: NEED[id], coque: NEED[id] }; const n = Math.max(1, Math.round(SATS[id].cost / 12)); return { elec: n, panneau: n }; },
  quote(k, id) {
    const x = (k === 'r' ? ROCKETS : SATS)[id], need = this.need(k, id), use = {}; let off = 0, got = 0, all = 0;
    for (const p in need) { use[p] = Math.min(need[p], Math.floor(this.s.parts[p] + 1e-9)); off += use[p] * PARTS[p].val; got += use[p]; all += need[p]; }
    return { need, use, cost: Math.round((x.cost - Math.min(x.cost / 2, off)) * 10) / 10, days: Math.max(1, Math.round(x.days * (1 - .35 * got / all))) };
  },
  room(p) { return 10 + 15 * this.s.shop[p]; },
  shopUp(p) { const s = this.s, c = PARTS[p].c[s.shop[p]]; if (c === undefined || !this.pay(c)) return false; s.shop[p]++; return true; },
  sellParts(p) { const s = this.s, n = Math.floor(s.parts[p]); if (n < 1) return 0; s.parts[p] -= n; const m = n * PARTS[p].val * SURPLUS; s.money += m; return m; },
  partRev() { const s = this.s; return Object.keys(PARTS).reduce((a, p) => { const x = PARTS[p], r = x.v[s.shop[p]]; return a + r * x.val * ((s.parts[p] >= this.room(p) - .01 ? SURPLUS : 0) - .4); }, 0); },
  stock(k, id) { const s = this.s; return (k === 'r' ? s.rockets.filter(r => r.id === id).length + s.fix.filter(r => r.id === id).length : s.sats[id] || 0) + s.lines.filter(l => l.k === k && l.id === id).length; },
  factory() {
    const s = this.s;
    for (const p in PARTS) { const x = PARTS[p], r = x.v[s.shop[p]]; if (!r || !this.pay(r * x.val * .4)) continue; s.parts[p] += r; const over = s.parts[p] - this.room(p); if (over > 0) { s.parts[p] -= over; s.money += over * x.val * SURPLUS; } }
    // fabrication en série : une pièce d'avance, sans jamais vider la caisse
    for (const a in s.auto) { const [k, id] = a.split(':'); if (s.auto[a] && this.stock(k, id) < 1 && s.money > this.quote(k, id).cost * 1.3 + 5) this.make(k, id); }
  },

  // --- équipage ---
  free() { return this.s.crew.filter(a => a.st === 'base' && a.lv > 0).sort((a, b) => b.lv - a.lv); },
  aboard() { return this.s.crew.filter(a => a.st === 'sta'); },
  scout() {
    const s = this.s, pick = a => a[Math.floor(this.rnd() * a.length)], used = [...s.crew, ...s.cand].map(a => a.n);
    while (s.cand.length < 3) { let k = Math.floor(this.rnd() * CREW_NAMES.length), n = ''; const last = pick(CREW_LAST); do n = CREW_NAMES[k++ % CREW_NAMES.length] + ' ' + last; while (used.includes(n)); used.push(n); s.cand.push({ i: s.id++, n, r: pick(Object.keys(ROLES)) }); }
  },
  hire(i) { const s = this.s, x = s.cand.find(c => c.i === i); if (!x || !s.tech.equipage || s.crew.length >= CREW_MAX || !this.pay(HIRE)) return false; s.cand = s.cand.filter(c => c !== x); s.crew.push({ ...x, lv: 0, fl: 0, st: 'train', left: 8 }); this.scout(); return true; },
  trainCost(a) { return 2 + a.lv * 2; },
  train(i) { const s = this.s, a = s.crew.find(a => a.i === i); if (!a || a.st !== 'base' || a.lv > 4 || !this.pay(this.trainCost(a))) return false; a.st = 'train'; a.left = 8 + a.lv * 3; return true; },
  fare(a) { return Math.round((20 + (a ? a.lv : 1) * 3) * (this.on() && this.s.sta.m.hotel ? 1.4 : 1)); },
  go(team, st, left) { for (const a of team) { a.st = st; a.left = left; } },
  // charge spéciale arrivée à destination
  special(f, o) {
    const s = this.s, x = SATS[f], out = [];
    if (x.kind === 'mod') { s.sta.m[f] = (s.sta.m[f] || 0) + 1; if (f === 'coeur') s.sta.sup = 90; out.push(`${x.n} amarré à la station`); }
    if (x.kind === 'cargo') { s.sta.sup = Math.min(270, s.sta.sup + 90); out.push(`Station ravitaillée : ${Math.floor(s.sta.sup)} jours de vivres`); }
    if (x.kind === 'crew') {
      const sta = s.pref.trip === 'sta';
      if (sta) { this.go(o.team, 'sta', 60); s.miss.push({ f, left: 4 }); out.push(`${o.team.map(a => a.n).join(', ')} à bord de la station pour 60 jours`); }
      else { const n = Math.min(2, s.tour), m = this.fare(o.team[0]) * n; s.tour -= n; s.money += m; this.go(o.team, 'vol', 6); s.miss.push({ f, left: 6 }); out.push(`${n} touriste${n > 1 ? 's' : ''} en orbite avec ${o.team[0].n} : +${fmt(m)}`); }
    }
    if (x.kind === 'walk') { const first = s.st.sat.atterr === 1, m = first ? 220 : 120; s.money += m; s.sci += 30; this.go(o.team, 'vol', 12); out.push(`${o.team.map(a => a.n).join(' et ')} marchent sur la Lune`, `Droits télé et échantillons : +${fmt(m)} et +30 recherche`); }
    if (x.kind === 'colon') { s.col.pop += 6; s.money += 110; this.go(o.team, 'vol', 40); out.push(`6 colons de plus sur Mars : ${s.col.pop} habitants`, `Billets vendus : +${fmt(110)}`); }
    return out;
  },

  // --- station : sans vivres elle s'arrête, mais rien n'est perdu ---
  on() { return !!this.s.sta.m.coeur && this.s.sta.sup > 0; },
  staK() { return this.on() ? (1 + .2 * (this.s.sta.m.solaire || 0)) * (1 + .15 * this.aboard().length) : 0; },
  staRev() { return (.4 * (this.s.sta.m.coeur || 0) + 2 * (this.s.sta.m.hotel || 0)) * this.staK(); },
  staSci() { return (1.2 * (this.s.sta.m.labom || 0) + this.aboard().reduce((a, x) => a + (x.r === 'science' ? .15 * x.lv : .05), 0)) * this.staK(); },
  eat() { return 1 - Math.min(.4, this.aboard().reduce((a, x) => a + (x.r === 'inge' ? .06 * x.lv : 0), 0)); },

  // --- colonie ---
  cval(b) { return COL[b].v[this.s.col[b]]; },
  colCap() { return Math.min(5 * (this.s.st.sat.mars || 0) + this.cval('dome'), this.cval('serre'), this.cval('energie')); },
  colRev() { return this.s.col.pop * .18 * (1 + this.cval('usinem') / 100); },
  settle(b) { const s = this.s, c = COL[b].c[s.col[b]]; if (!s.st.sat.mars || c === undefined || !this.pay(c)) return false; s.col[b]++; return true; },

  // --- classement ---
  score() { const s = this.s, t = s.st; return Math.round(t.ok * 5 + t.contracts * 5 + s.orbit.length * 2 + Object.values(s.sta.m).reduce((a, b) => a + b, 0) * 25 + (t.sat.lune ? 60 : 0) + (t.sat.atterr ? 80 : 0) + (t.sat.mars ? 200 : 0) + s.col.pop * 3); },
  rivals() { const s = this.s, r = s.riv; return RIVALS.map((x, i) => { const d = r ? s.day - r.t0 : 0; return { n: x.n, c: x.c, moon: d >= x.moon, mars: d >= x.mars, p: Math.round((r ? r.b[i] : 0) + d * x.r + (d >= x.moon ? 60 : 0) + (d >= x.mars ? 200 : 0)) }; }); },
  rank() { const p = this.score(); return 1 + this.rivals().filter(r => r.p > p).length; },
  poach() { const s = this.s; if (!s.riv || s.day < s.riv.next || s.offers.length >= 5 || !this.pay(POACH)) return false; s.riv.next = s.day + POACH_EVERY; this.offer(1.25); return true; },

  // --- événements ---
  answer(k) {
    const s = this.s, e = s.ev && EVENTS[s.ev.k], o = e && e.o[k]; if (!o || (o.c && !this.pay(this.evCost(o)))) return false;
    s.ev = null; const m = o.f(s, this.rnd(), this.phase()); this.say(`${e.n} : ${m}`); return m;
  },
  evCost(o) { return o.c ? Math.round(o.c * (.4 + this.s.goal * .25) * 10) / 10 : 0; },
  phase() { return 1 + Math.floor(this.s.goal / 2); },

  // --- chaque jour ---
  world() {
    const s = this.s; this.factory();
    if (!s.riv) { const p = s.day > 60 ? this.score() : 0; s.riv = { t0: s.day, b: [p * .6, p * .8, p * 1.05], next: 0, moon: s.st.sat.lune ? 'vous' : '', mars: s.st.sat.mars ? 'vous' : '' }; }
    for (const [k, w, m] of [['moon', 'lune', 120], ['mars', 'mars', 300]]) if (!s.riv[k]) {
      if (s.st.sat[w]) { s.riv[k] = 'vous'; s.money += m; this.say(`Vous arrivez sur ${w === 'lune' ? 'la Lune' : 'Mars'} avant vos rivaux : +${fmt(m)}`); }
      else { const r = this.rivals().find(r => r[k]); if (r) { s.riv[k] = r.n; this.say(`${r.n} se pose sur ${w === 'lune' ? 'la Lune' : 'Mars'} avant vous`); } }
    }
    if (s.tech.equipage) { this.scout(); if (s.day % 8 === 0 && s.tour < 6) s.tour++; }
    for (const a of s.crew) if (a.st !== 'base' && --a.left <= 0) {
      if (a.st === 'train') { a.lv++; this.say(`${a.n} atteint le niveau ${a.lv}`); }
      else { a.fl++; if (a.st === 'sta' && a.lv < 5) a.lv++; this.say(`${a.n} est de retour sur Terre`); }
      a.st = 'base'; a.left = 0;
    }
    for (const m of s.miss) if (--m.left <= 0) { s.sats[m.f] = (s.sats[m.f] || 0) + 1; this.say(`${SATS[m.f].n} récupérée, prête à revoler`); }
    s.miss = s.miss.filter(m => m.left > 0);
    if (this.on()) { const b = s.sta.sup; s.sta.sup = Math.max(0, b - this.eat()); if (b > 20 && s.sta.sup <= 20) this.say('Station : plus que 20 jours de vivres'); if (!s.sta.sup) this.say('Station en sommeil : envoyez un ravitailleur'); }
    if (s.col.pop && s.day % 10 === 0 && s.col.pop < this.colCap()) s.col.pop = Math.min(this.colCap(), s.col.pop + 1 + Math.floor(s.col.pop * .08));
    if (s.ev) { if (--s.ev.left <= 0) this.answer(EVENTS[s.ev.k].o.length - 1); }
    else if (s.day % EVENT_EVERY === 18) { const L = Object.keys(EVENTS).filter(k => k !== s.evl && (!EVENTS[k].ok || EVENTS[k].ok(s))); const k = L[Math.floor(this.rnd() * L.length)]; s.ev = { k, left: EVENT_LIFE }; s.evl = k; this.say(`${EVENTS[k].n} : à vous de choisir`); }
  },
});
function fmt(x) { const a = Math.abs(x); return x.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: a >= 100 ? 0 : a < 1 ? 2 : 1 }) + ' M$'; }
if (typeof module !== 'undefined') module.exports = { PARTS, COL, EVENTS, CONST, UPS, LOANS, G, SATS, ROCKETS, TECHS, BUILD, GOALS, FUEL, ORBITS };
