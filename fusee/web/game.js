// Règles du jeu : aucune dépendance à l'affichage (testé par ../test/sim.js).
const ORBITS = {
  leo:  { n: 'orbite basse', k: 1 },
  meo:  { n: 'orbite moyenne', k: .5 },
  geo:  { n: 'orbite géostationnaire', k: .35 },
  lune: { n: 'Lune', k: .25 },
  mars: { n: 'Mars', k: .15 },
  aster: { n: 'ceinture d’astéroïdes', k: .1 },
  venus: { n: 'Vénus', k: .16 },
  jup:  { n: 'Jupiter', k: .06 },
  sat:  { n: 'Saturne', k: .04 },
  titane: { n: 'Titan, lune de Saturne', k: .036 },
};
const DEPOT = 3; // pleins au plus dans le dépôt en orbite
const FAULTS = [ // incidents du compte à rebours : malus si l'on tente quand même
  { n: 'Fuite de carburant', d: 'Une vanne laisse passer du carburant au pied de la fusée.', p: .14 },
  { n: 'Moteur trop chaud', d: 'Un moteur chauffe plus que prévu pendant la mise sous pression.', p: .12 },
  { n: 'Capteur muet', d: 'Un capteur de pression ne répond plus. La panne est peut-être dans le capteur lui-même.', p: .06 },
  { n: 'Vent en altitude', d: 'Un ballon-sonde signale des rafales à 12 km.', p: .09 },
];
const FAR = ['lune', 'mars', 'aster', 'jup', 'sat', 'venus', 'titane'], DEEP = FAR.slice(1); // destinations dont la première arrivée revient au joueur
// --- fusée dessinée par le joueur : t = charge, c = prix ---
const PLANS = {
  size:  [{ n: 'Courte', t: 4, c: 10 }, { n: 'Moyenne', t: 9, c: 19 }, { n: 'Haute', t: 16, c: 32 }, { n: 'Géante', t: 28, c: 54 }],
  eng:   [{ n: 'Éprouvés', t: 1, c: 1, rel: .88, d: 'Kérosène, les plus sûrs' }, { n: 'Puissants', t: 1.35, c: 1.2, rel: .82, d: 'Kérosène, +35 % de charge' }, { n: 'Méthane', t: 1.25, c: 1.05, rel: .85, d: 'Propres et moins chers', tech: 'metha' }],
  side:  [{ n: 'Aucun', t: 1, c: 1, rel: 0 }, { n: 'Deux', t: 1.75, c: 1.55, rel: -.03 }],
  stage: [{ n: 'Deux', far: 1, c: 1, rel: 0 }, { n: 'Trois', far: 1.35, c: 1.15, rel: -.02 }],
};
const DESIGN = { size: 1, eng: 0, side: 0, stage: 0, test: 0 };
const ROCKETS = {
  moineau: { n: 'Moineau', cap: 0.7, cost: 6, days: 8, fuel: 'k', t: 20, rel: .84, d: 'Petite et bon marché, à usage unique.' },
  faucon:  { n: 'Faucon', cap: 12, cost: 30, days: 16, fuel: 'k', t: 120, rel: .87, tech: 'faucon', re: 1, d: 'La polyvalente. Premier étage récupérable.' },
  lourd:   { n: 'Faucon lourd', cap: 40, cost: 75, days: 26, fuel: 'k', t: 340, rel: .87, tech: 'lourd', re: 1, d: 'Trois premiers étages côte à côte.' },
  condor:  { n: 'Condor', cap: 110, cost: 120, days: 36, fuel: 'm', t: 900, rel: .82, tech: 'condor', re: 1, ship: 1, d: 'Géante au méthane. Booster et vaisseau récupérables.' },
  titan:   { n: 'Léviathan', cap: 320, cost: 420, days: 50, fuel: 'm', t: 2200, rel: .8, tech: 'titan', re: 1, ship: 1, d: 'La plus grande fusée jamais construite. Elle ouvre Jupiter et Saturne.' },
  // ses caractéristiques découlent du plan choisi au bureau d'études
  perso:   { tech: 'bureau', re: 1, d: 'Votre propre fusée, dessinée au Labo.', get p() { const d = (G.s && G.s.design) || DESIGN; return { z: PLANS.size[d.size], e: PLANS.eng[d.eng], b: PLANS.side[d.side], g: PLANS.stage[d.stage], test: d.test }; },
    get n() { return (G.s && G.s.design && G.s.design.n) || 'Aigle'; }, get fuel() { return this.p.e.tech ? 'm' : 'k'; }, get far() { return this.p.g.far; },
    get cap() { const p = this.p; return Math.round(p.z.t * p.e.t * p.b.t * 10) / 10; }, get cost() { const p = this.p; return Math.round(p.z.c * p.e.c * p.b.c * p.g.c); },
    get t() { return Math.max(40, Math.round(this.cap * .88) * 10); }, get days() { return Math.round(8 + this.cap * .55); }, get rel() { const p = this.p; return p.e.rel + p.b.rel + p.g.rel + p.test * .02; } },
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
  labom:    { n: 'Module laboratoire', t: 9, o: 'leo', cost: 45, days: 16, rev: 0, kind: 'mod', max: 3, tech: 'station', d: 'Recherche en apesanteur.' },
  hotel:    { n: 'Module hôtel', t: 10, o: 'leo', cost: 60, days: 20, rev: 0, kind: 'mod', max: 3, tech: 'station', d: 'Des touristes avec vue sur la Terre.' },
  solaire:  { n: 'Grands panneaux solaires', t: 6, o: 'leo', cost: 25, days: 10, rev: 0, kind: 'mod', max: 3, tech: 'station', d: '+20 % sur tous les modules de la station.' },
  cargo:    { n: 'Ravitailleur', t: 8, o: 'leo', cost: 10, days: 6, rev: 0, kind: 'cargo', tech: 'station', d: '90 jours de vivres pour la station.' },
  atterr:   { n: 'Atterrisseur lunaire', t: 9, o: 'lune', cost: 70, days: 24, rev: 0, kind: 'walk', tech: 'vaisseau', d: 'Deux astronautes marchent sur la Lune.' },
  colon:    { n: 'Vaisseau de colons', t: 15, o: 'mars', cost: 90, days: 30, rev: 0, kind: 'colon', tech: 'vaisseau', d: 'Six habitants de plus sur Mars.' },
  verger:   { n: 'Module serre', t: 8, o: 'leo', cost: 40, days: 14, rev: 0, kind: 'mod', max: 2, tech: 'station', d: 'Des légumes frais : la station consomme moins de vivres.' },
  quai:     { n: 'Quai d’amarrage', t: 7, o: 'leo', cost: 35, days: 12, rev: 0, kind: 'mod', max: 2, tech: 'station', d: 'Deux places de plus pour vos astronautes.' },
  arche:    { n: 'Section de l’arche', t: 200, o: 'leo', cost: 700, days: 45, rev: 0, kind: 'arche', max: 4, tech: 'etoile', d: 'Quatre sections forment un vaisseau pour une autre étoile. Il faut la Léviathan.' },
  plein:    { n: 'Vaisseau-citerne', t: 60, o: 'leo', cost: 18, days: 7, rev: 0, kind: 'plein', tech: 'ravit', d: 'Remplit votre dépôt en orbite. Un plein donne +40 % de charge vers la Lune, Mars et au-delà.' },
  // au-delà de Mars
  mineur:   { n: 'Foreuse d’astéroïde', t: 10, o: 'aster', cost: 160, days: 30, rev: 0, ore: .7, life: 1200, tech: 'aster', d: 'Rapporte des minerais rares, à vendre au bon moment.' },
  sonde:    { n: 'Sonde Jupiter', t: 14, o: 'jup', cost: 260, days: 40, rev: 6, sci: 5, life: 1800, tech: 'jup', d: 'Survole la planète géante et ses lunes glacées.' },
  anneau:   { n: 'Observatoire des anneaux', t: 12, o: 'sat', cost: 380, days: 50, rev: 12, sci: 8, life: 2400, tech: 'saturne', d: 'Une vue imprenable sur Saturne.' },
  // nouveaux mondes et énergie
  centrale: { n: 'Centrale solaire', t: 16, o: 'geo', cost: 320, days: 30, rev: 10, life: 1800, tech: 'sol2', d: 'Capte le soleil jour et nuit et envoie l’énergie vers la Terre.' },
  cite:     { n: 'Base lunaire habitée', t: 12, o: 'lune', cost: 340, days: 36, rev: 9, sci: 3, life: 2400, tech: 'vie1', d: 'Trois dômes, une serre et vue sur la Terre.' },
  venus:    { n: 'Station des nuages', t: 12, o: 'venus', cost: 300, days: 34, rev: 8, sci: 6, life: 1500, tech: 'vie2', d: 'Un ballon habité, à 50 km au-dessus de Vénus.' },
  titanm:   { n: 'Explorateur de Titan', t: 10, o: 'titane', cost: 480, days: 48, rev: 15, sci: 12, life: 2400, tech: 'vie3', d: 'Vole dans la brume orange et se pose sur des lacs de méthane.' },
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
  ravit:   { n: 'Ravitaillement en orbite', c: 260, r: ['navire'], d: 'Débloque le vaisseau-citerne : +40 % de charge vers la Lune, Mars et au-delà.' },
  mars:    { n: 'Habitat pressurisé', c: 480, r: ['condor', 'lune'], d: 'Débloque l’habitat martien.' },
  equipage:{ n: 'Vols habités', c: 70, r: ['faucon', 'avio'], d: 'Débloque les astronautes et la capsule habitée.' },
  station: { n: 'Station spatiale', c: 120, r: ['equipage', 'recup'], d: 'Débloque les modules de station et le ravitailleur.' },
  vaisseau:{ n: 'Vols habités lointains', c: 260, r: ['station', 'lune'], d: 'Débloque l’atterrisseur lunaire et le vaisseau de colons.' },
  bureau:  { n: 'Bureau d’études', c: 60, r: ['recup'], d: 'Dessinez votre propre fusée et testez-la au banc d’essai.' },
  aster:   { n: 'Forage en apesanteur', c: 420, r: ['mars'], d: 'Débloque la foreuse d’astéroïde. La Condor suffit pour l’emporter.' },
  titan:   { n: 'Fusée Léviathan', c: 600, r: ['navire', 'mars'], d: 'Débloque une fusée de 320 t.' },
  jup:     { n: 'Navigation lointaine', c: 750, r: ['titan'], d: 'Débloque la sonde vers Jupiter.' },
  saturne: { n: 'Pile atomique', c: 1000, r: ['jup'], d: 'Débloque l’observatoire de Saturne.' },
  etoile:  { n: 'Vaisseau-arche', c: 1400, r: ['saturne', 'station'], d: 'Débloque les sections d’un vaisseau pour une autre étoile.' },
  // quatre branches (g) pour les grandes entreprises
  nuc1:    { g: 'nuc', n: 'Moteur nucléaire', c: 900, r: ['titan'], d: '+30 % de charge au-delà de l’orbite basse.' },
  nuc2:    { g: 'nuc', n: 'Réacteur spatial', c: 1600, r: ['nuc1', 'saturne'], d: '+50 % de revenus pour Mars, Vénus, Jupiter, Saturne et Titan.' },
  nuc3:    { g: 'nuc', n: 'Bouclier magnétique', c: 2200, r: ['nuc1'], d: 'Vos prochains satellites vivent 30 % plus longtemps.' },
  nuc4:    { g: 'nuc', n: 'Propulsion à plasma', c: 3400, r: ['nuc2'], d: '+25 % de charge en plus au-delà de l’orbite basse.' },
  nuc5:    { g: 'nuc', n: 'Fusion nucléaire', c: 6000, r: ['nuc4', 'nuc3'], d: 'Vous vendez de l’énergie propre : +80 M$ par jour.' },
  ia1:     { g: 'ia', n: 'Robots soudeurs', c: 300, r: ['lourd'], d: 'Fusées et satellites coûtent 8 % de moins à fabriquer.' },
  ia2:     { g: 'ia', n: 'Diagnostic par IA', c: 800, r: ['ia1', 'condor'], d: 'Deux fois moins de pannes pendant le compte à rebours.' },
  ia3:     { g: 'ia', n: 'Usine autonome', c: 1700, r: ['ia2'], d: 'Tous les chantiers durent 25 % de moins.' },
  ia4:     { g: 'ia', n: 'Équipe de maintenance robotisée', c: 2800, r: ['ia3'], d: '−25 % de frais d’entretien.' },
  ia5:     { g: 'ia', n: 'Science assistée', c: 4200, r: ['ia3', 'saturne'], d: '+25 % de points de recherche par jour.' },
  sol1:    { g: 'sol', n: 'Panneaux pliants', c: 250, r: ['longue', 'science'], d: '+10 % de revenus pour tous vos satellites.' },
  sol2:    { g: 'sol', n: 'Centrale solaire en orbite', c: 1100, r: ['sol1', 'condor'], d: 'Débloque la centrale solaire : 10 M$ par jour chacune.' },
  sol3:    { g: 'sol', n: 'Transport d’énergie sans fil', c: 2400, r: ['sol2'], d: 'Vos centrales solaires rapportent 50 % de plus.' },
  sol4:    { g: 'sol', n: 'Voiles miroirs', c: 4000, r: ['sol3', 'titan'], d: 'Débloque le grand projet « Essaim solaire ».' },
  vie1:    { g: 'vie', n: 'Cultures lunaires', c: 500, r: ['lune', 'station'], d: 'Débloque la base lunaire habitée.' },
  vie2:    { g: 'vie', n: 'Ballon de haute altitude', c: 850, r: ['vie1', 'mars'], d: 'Débloque la station des nuages de Vénus.' },
  vie3:    { g: 'vie', n: 'Moteurs contre le grand froid', c: 1900, r: ['vie2', 'saturne'], d: 'Débloque l’explorateur de Titan.' },
  vie4:    { g: 'vie', n: 'Médecine spatiale', c: 1300, r: ['vie1'], d: '+50 % de revenus pour la station.' },
  vie5:    { g: 'vie', n: 'Recyclage total', c: 2600, r: ['vie4', 'vie2'], d: '+30 % de revenus pour la colonie martienne.' },
  vie6:    { g: 'vie', n: 'Réchauffer Mars', c: 5500, r: ['vie5'], d: '+60 % de revenus en plus pour la colonie martienne.' },
};
// inf : recherche sans fin, ouverte quand toute la branche est acquise
const BRANCHES = {
  nuc: { n: 'Moteurs et énergie nucléaires', inf: 'Moteurs toujours plus puissants', k: 1, u: 'de charge au-delà de l’orbite basse' },
  ia:  { n: 'Robots et intelligence artificielle', inf: 'Ordinateurs toujours plus malins', k: 2, u: 'de recherche par jour' },
  sol: { n: 'Énergie solaire spatiale', inf: 'Panneaux toujours plus efficaces', k: 1, u: 'de revenus des satellites' },
  vie: { n: 'Vivre sur d’autres mondes', inf: 'Villes toujours plus agréables', k: 2, u: 'de revenus de la station et de Mars' },
};
// grands projets : st = [M$, recherche] par étape ; eff = effet d'une étape
const PROJ = {
  oeil:  { n: 'Télescope géant', d: 'Un miroir de 60 m assemblé loin de la Terre.', r: ['science', 'sol1'], days: 30, st: [[3000, 600], [6000, 1200], [11000, 2200], [18000, 3500]], names: ['L’ossature et les premiers miroirs', 'La deuxième couronne', 'La troisième couronne', 'Le pare-soleil'], sci: [8, 12, 18, 30], end: 'Vos observations d’étoiles durent deux fois moins longtemps.' },
  ville: { n: 'Grande ville martienne', d: 'Un quartier sous verre, puis des tours-jardins.', r: ['vie2'], days: 35, st: [[5000, 500], [9000, 900], [15000, 1500], [24000, 2500], [38000, 4000]], names: ['La grande bulle', 'La première tour-jardin', 'La deuxième bulle', 'Les tours jumelles', 'La tour centrale'], rev: [15, 25, 40, 60, 90], end: 'Un million d’arbres poussent sur Mars.' },
  asc:   { n: 'Ascenseur spatial', d: 'Un câble de 36 000 km entre la mer et l’orbite.', r: ['ia3', 'nuc1'], days: 40, st: [[12000, 1000], [20000, 1800], [32000, 2800], [48000, 4000], [70000, 6000]], names: ['La plateforme en mer', 'Le câble', 'Le port orbital', 'Les cabines', 'Le grand anneau'], rev: [10, 30, 70, 120, 200], end: 'Toutes vos fusées emportent 25 % de charge en plus.' },
  ess:   { n: 'Essaim solaire', d: 'Des milliers de miroirs autour du Soleil. Ce projet ne finit jamais.', r: ['sol4'], days: 25, first: [20000, 1500], grow: 1.15, inc: 45 },
};
// v = valeur par niveau, c = prix du niveau suivant
const BUILD = {
  usine: { n: 'Lignes d’assemblage', v: [1, 2, 3, 4], c: [18, 60, 140], u: 'chantiers à la fois' },
  labo:  { n: 'Laboratoire', v: [.15, .4, .9, 1.8, 3.5], c: [12, 35, 90, 200], u: 'recherche par jour' },
  pas:   { n: 'Pas de tir', v: [6, 4, 2, 1], c: [15, 40, 90], u: 'jours entre deux tirs' },
  pas2:  { n: 'Deuxième pas de tir', v: [0, 1], c: [160], u: 'pas de tir en plus', tech: 'lourd' },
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
const UPM = [.5, 1, 1.8], UPS_SCI = { moineau: [6, 12, 22], faucon: [15, 30, 55], lourd: [25, 45, 80], condor: [40, 70, 120], titan: [70, 120, 200], perso: [20, 40, 70] };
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
  { n: 'Posez une foreuse sur un astéroïde', neu: 1, h: 'Recherchez le forage en apesanteur, puis lancez la foreuse avec une Condor.', m: 600, s: 150, g: s => [s.st.sat.mineur || 0, 1] },
  { n: 'Faites voler la Léviathan', neu: 1, h: 'Elle avale 2 200 t de méthane : agrandissez les cuves au maximum.', m: 800, s: 200, g: s => [s.st.fly.titan || 0, 1] },
  { n: 'Atteignez Jupiter', neu: 1, h: 'Recherchez la navigation lointaine et lancez une sonde.', m: 1500, s: 300, g: s => [s.st.sat.sonde || 0, 1] },
  { n: 'Atteignez Saturne', neu: 1, h: 'Le voyage le plus lointain de votre entreprise.', m: 3000, s: 300, g: s => [s.st.sat.anneau || 0, 1] },
  { n: 'Exposez 18 médailles au musée', neu: 1, h: 'Elles sont dans Base > Visites.', m: 2000, s: 0, g: s => [Object.keys(s.ach).length, 18] },
  { n: 'Explorez Mars en rover', neu: 1, h: 'Dans Orbite > Mondes, après votre premier habitat.', m: 400, s: 50, g: s => [s.rov.n, 1] },
  { n: 'Rachetez un rival', neu: 1, h: 'Dans Base > Rivaux, dès que votre score dépasse le sien.', m: 800, s: 0, g: s => [Object.keys(s.own).length, 1] },
  { n: 'Trouvez un monde habitable à 80 %', neu: 1, h: 'Pointez vos télescopes dans Orbite > Étoiles.', m: 2000, s: 200, g: s => [Math.max(0, ...s.exo.L.map(w => w.hab)) >= 80 ? 1 : 0, 1] },
  { n: 'Atteignez une autre étoile', neu: 1, h: 'Assemblez les quatre sections de l’arche, choisissez un monde et partez.', m: 9000, s: 0, g: s => [s.st.arche || 0, 1] },
  { n: 'Entrez en bourse', neu: 1, h: 'Dans Base > Bourse, après 5 tirs réussis et 3 contrats.', m: 300, s: 0, g: s => [s.bourse.on ? 1 : 0, 1] },
  { n: 'Flottez dans les nuages de Vénus', neu: 1, h: 'Recherchez le ballon de haute altitude, dans la branche « Vivre sur d’autres mondes ».', m: 1500, s: 300, g: s => [s.st.sat.venus || 0, 1] },
  { n: 'Explorez Titan', neu: 1, h: 'La lune orange de Saturne. Il faut la Léviathan.', m: 4000, s: 500, g: s => [s.st.sat.titanm || 0, 1] },
  { n: 'Terminez 5 étapes de grands projets', neu: 1, h: 'Dans Labo > Projets.', m: 8000, s: 1000, g: s => [G.steps(), 5] },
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
const NEED = { moineau: 1, faucon: 4, lourd: 10, condor: 16, titan: 40, perso: 6 }, SURPLUS = .8, AUTO_MAX = 9;
// --- pilote automatique : [groupe, nom, effet] ---
const KEEP = [0, 10, 25, 50, 100, 200, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const BOT = {
  sign:   ['Contrats', 'Signer les contrats', 'Prend les mieux payés, un par chantier'],
  jobs:   ['Contrats', 'Fabriquer pour les contrats', 'Le satellite, et la fusée s’il en manque une'],
  fly:    ['Lancements', 'Livrer les contrats', 'Tire dès que tout est prêt et que le ciel est calme'],
  own:    ['Lancements', 'Lancer mes satellites', 'Sauf vos premières arrivées sur la Lune et sur Mars'],
  tour:   ['Lancements', 'Vols touristiques', 'Capsule et fusée comprises, dès que 2 touristes attendent'],
  supply: ['Lancements', 'Ravitailler la station', 'Quand il reste moins de 45 jours de vivres'],
  fuel:   ['Lancements', 'Livraison express', 'Achète le carburant qui manque pour un tir automatique'],
  ins:    ['Lancements', 'Assurer ces tirs', 'Rembourse 80 % en cas d’échec'],
  tech:   ['Recherche', 'Chercher', 'La recherche la moins chère d’abord'],
  inf:    ['Recherche', 'Recherches sans fin', 'La moins chère, dès que toutes les autres sont finies'],
  maj:    ['Recherche', 'Améliorer fusées et satellites', 'Quand il n’y a plus de recherche automatique à faire'],
  idea:   ['Recherche', 'Brevets et inventions', 'Dépose les brevets et accorde les licences'],
  build:  ['Entreprise', 'Agrandir les installations', 'Bâtiments et ateliers, s’il reste autant en caisse'],
  crew:   ['Entreprise', 'Entraîner les astronautes', 'En garde toujours un disponible'],
  col:    ['Entreprise', 'Construire sur Mars', 'Le bâtiment le moins cher d’abord'],
  ore:    ['Entreprise', 'Vendre les minerais', 'Seulement quand le cours est haut'],
  ev:     ['Entreprise', 'Répondre aux événements', 'Choisit la réponse la plus sûre, sans grosse dépense'],
  repay:  ['Entreprise', 'Rembourser les prêts', 'Quand la caisse est confortable'],
};
// --- difficulté : pay = contrats, ok = réussite des tirs, up = entretien, aid = remboursement d'un échec, riv = rivaux, away = jours hors ligne au plus, bot = part des contrats signés par le pilote ---
const MODES = {
  cool:   { n: 'Détente', d: 'Contrats mieux payés, tirs plus sûrs, rivaux tranquilles.', cash: 100, pay: 1.2, ok: .04, up: .8, aid: .5, riv: .7, away: 180, bot: 1 },
  normal: { n: 'Normal', d: 'L’équilibre d’origine.', cash: 60, pay: 1, ok: 0, up: 1, aid: .35, riv: 1, away: 120, bot: 1 },
  expert: { n: 'Expert', d: 'Contrats serrés, rivaux rapides. Le pilote automatique garde 30 % des contrats qu’il signe.', cash: 45, pay: .82, ok: -.04, up: 1.6, aid: .2, riv: 1.35, away: 90, bot: .7 },
};
const dec1 = x => x.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const AWAY_MIN = 4; // jeu fermé : un jour toutes les 4 minutes au plus vite
// --- durée réelle d'un jour du jeu, en secondes ; le mode automatique ne travaille qu'à partir d'une heure ---
const PACES = { 86400: '24 h', 43200: '12 h', 3600: '1 h', 60: '60 s', 5: '5 s' }, AUTO_PACE = 3600, REST = {};
// --- bases de lancement : wx = seuils calme puis vent, far = charge hors orbite basse, vis = visites, back = récupération ---
const SITES = {
  cap:     { n: 'Cap des Dunes', c: 0, d: 'Votre première base, au bord du désert.', wx: [.68, .9], far: 1, vis: 1, back: 0 },
  guyane:  { n: 'Guyane', c: 120, d: 'Près de l’équateur : +15 % de charge au-delà de l’orbite basse. Plus d’orages.', wx: [.62, .8], far: 1.15, vis: 1, back: 0 },
  floride: { n: 'Floride', c: 220, d: 'La foule vient voir les tirs : visites et boutique rapportent 2,5 fois plus.', wx: [.64, .84], far: 1, vis: 2.5, back: 0 },
  mer:     { n: 'Plateforme en mer', c: 380, d: 'Étages plus faciles à récupérer (+6 points), +8 % de charge lointaine. Souvent du vent.', wx: [.58, .92], far: 1.08, vis: .5, back: .06 },
};
// --- missions de sauvetage, avec la capsule ---
const SOS = {
  panne: { n: 'Satellite en panne', d: 'Un client a perdu son satellite de secours. Amarrez une capsule pour le réparer.', m: 45 },
  fuite: { n: 'Équipage en détresse', d: 'Un vaisseau ami dérive sans carburant. Allez chercher ses deux occupants.', m: 80 },
};
const SOS_EVERY = 45, SOS_LIFE = 40;
// --- médailles : [nom, condition affichée, test] ---
const ACHS = {
  premier: ['Premier envol', 'Réussir un tir', s => s.st.ok > 0], dix: ['Rythme de croisière', 'Réussir 10 tirs', s => s.st.ok >= 10], cent: ['Cadence infernale', 'Réussir 100 tirs', s => s.st.ok >= 100],
  boum: ['On apprend en tombant', 'Perdre une fusée', s => s.st.launch > s.st.ok], client: ['Parole tenue', 'Livrer 10 contrats', s => s.st.contracts >= 10], client50: ['Fournisseur officiel', 'Livrer 50 contrats', s => s.st.contracts >= 50],
  retour: ['Retour à l’envoyeur', 'Récupérer 10 étages', s => s.st.recov >= 10], entier: ['Rien ne se perd', 'Récupérer une fusée entière', s => (s.st.whole || 0) > 0], doux: ['Doigts de fée', 'Réussir un atterrissage parfait', s => (s.st.soft || 0) > 0],
  riche: ['Première fortune', 'Avoir 500 M$ en caisse', s => s.money >= 500], riche2: ['Milliardaire', 'Avoir 5 000 M$ en caisse', s => s.money >= 5000], reseau: ['Ciel étoilé', 'Exploiter 20 satellites à la fois', s => s.orbit.length >= 20],
  equipe: ['Équipe au complet', 'Employer 8 astronautes', s => s.crew.length >= CREW_MAX], as: ['As de l’espace', 'Former un astronaute au niveau 5', s => s.crew.some(a => a.lv > 4)], station: ['Maison en orbite', 'Assembler 6 modules de station', s => Object.values(s.sta.m).reduce((a, b) => a + b, 0) >= 6],
  secours: ['Ange gardien', 'Réussir un sauvetage', s => (s.st.sos || 0) > 0], secours5: ['Service d’urgence', 'Réussir 5 sauvetages', s => (s.st.sos || 0) >= 5], lune: ['Poussière grise', 'Se poser sur la Lune', s => (s.st.sat.lune || 0) + (s.st.sat.atterr || 0) > 0], mars: ['Planète rouge', 'Se poser sur Mars', s => (s.st.sat.mars || 0) > 0],
  ville: ['Maire de Mars', 'Loger 100 personnes sur Mars', s => s.col.pop >= 100], mine: ['Chercheur d’or', 'Extraire 100 t de minerais', s => (s.st.ore || 0) >= 100], jup: ['Grand voyage', 'Atteindre Jupiter', s => (s.st.sat.sonde || 0) > 0], sat: ['Seigneur des anneaux', 'Atteindre Saturne', s => (s.st.sat.anneau || 0) > 0],
  perso: ['Ingénieur en chef', 'Faire voler votre propre fusée', s => (s.st.fly.perso || 0) > 0], voyage: ['Quatre horizons', 'Posséder les quatre bases', s => Object.keys(s.sites).length > 3], savant: ['Tout savoir', 'Finir toutes les recherches', s => Object.keys(TECHS).every(t => s.tech[t])],
  cite: ['Première pierre', 'Finir un chantier de la Cité', s => s.city.n > 0], spire: ['Skyline', 'Construire la Spire', s => s.city.n > 9], fete: ['Jour spécial', 'Fêter une vraie date de l’espace', s => !!s.fete],
  carriere: ['Seconde vie', 'Commencer une nouvelle carrière', s => s.leg.n > 0], epreuve: ['Sans filet', 'Réussir le défi d’une nouvelle carrière', s => s.leg.c > 0], semaine: ['Main sûre', 'Obtenir 3 étoiles au défi de la semaine', s => s.week.t > 2],
  campus: ['Grand public', 'Ouvrir les huit bâtiments du site de visite', s => Object.keys(s.camp.g).length > 7], duel: ['Beau joueur', 'Gagner 3 défis contre un rival', s => s.boss.won > 2], pacte: ['Main tendue', 'Signer 3 alliances', s => s.boss.pacts > 2],
  pilote: ['Pilote d’essai', 'Obtenir 3 étoiles dans une mission à piloter', s => Object.values(s.pil).some(p => p.st > 2)], pilotes: ['As des trois mondes', 'Obtenir 3 étoiles sur la Lune, Vénus et Titan', s => Object.values(s.pil).filter(p => p.st > 2).length > 2],
  cloche: ['Coup de cloche', 'Entrer en bourse', s => !!s.bourse.on], nuage: ['Tête dans les nuages', 'Atteindre Vénus', s => (s.st.sat.venus || 0) > 0], brume: ['Brume orange', 'Atteindre Titan', s => (s.st.sat.titanm || 0) > 0], geant: ['Bâtisseur de géants', 'Terminer un grand projet', s => ['oeil', 'ville', 'asc'].some(k => G.built(k))],
  rover: ['Traces dans le sable', 'Conduire le rover sur Mars', s => s.rov.n > 0], grotte: ['Spéléologue', 'Trouver les trois grottes de Mars', s => Object.keys(s.rov.cave).length > 2], archi: ['Architecte', 'Une station de 10 modules', s => Object.values(s.sta.m).reduce((a, b) => a + b, 0) >= 10],
  encheres: ['Adjugé', 'Remporter 3 enchères', s => (s.st.bids || 0) > 2], trust: ['Seul en piste', 'Racheter les trois rivaux', s => Object.keys(s.own).length > 2], conteur: ['Dix histoires', 'Vivre toutes les histoires', s => Object.keys(s.story.done).length >= Object.keys(STORIES).length],
  serie: ['Fidèle au poste', 'Réussir le défi 7 jours de suite', s => (s.st.best || 0) >= 7], photo: ['Œil de photographe', 'Prendre 5 photos', s => (s.st.photo || 0) >= 5], amis: ['Esprit d’équipe', '4 ingénieurs et un moral moyen de 80', s => s.staff.length > 3 && s.crew.length > 1 && s.crew.reduce((a, x) => a + mor(x), 0) / s.crew.length >= 80], etoile: ['Vers l’infini', 'Atteindre une autre étoile', s => (s.st.arche || 0) > 0],
};
// --- astronautes ---
const CREW_NAMES = ['Alix', 'Camille', 'Noa', 'Sacha', 'Charlie', 'Eden', 'Lou', 'Maé', 'Robin', 'Swann', 'Yael', 'Andrea', 'Dominique', 'Kim', 'Morgan', 'Ariel'], CREW_LAST = ['Vasseur', 'Okafor', 'Lindqvist', 'Tanaka', 'Moreau', 'Haddad', 'Silva', 'Novak', 'Keller', 'Diallo', 'Rossi', 'Ahn'];
const ROLES = { pilote: { n: 'Pilotage', d: '+1 point de réussite par niveau' }, science: { n: 'Science', d: 'plus de recherche en mission' }, inge: { n: 'Mécanique', d: 'la station consomme moins' } };
const CREW_MAX = 8, HIRE = 3, SEATS = 3;
// talents : un par personne ; moral de 0 à 100, sous TIRED l'astronaute doit se reposer
const TALENTS = {
  calme: { n: 'Sang-froid', d: '+2 points de réussite en vol' }, star: { n: 'Vedette', d: 'les touristes paient 25 % de plus' }, curieux: { n: 'Curiosité', d: '5 points de recherche en plus par mission' },
  solide: { n: 'Optimisme', d: 'son moral baisse deux fois moins' }, vif: { n: 'Esprit vif', d: 'apprend deux fois plus vite' }, blague: { n: 'Humour', d: 'remonte le moral de toute l’équipe' },
};
const TIRED = 20, mor = a => a.mor === undefined ? 75 : a.mor, talent = a => a.tal || Object.keys(TALENTS)[a.i % 6], GRADES = ['Recrue', 'Équipier', 'Lieutenant', 'Capitaine', 'Commandant', 'Légende'];
// ingénieurs : effet par niveau, un niveau tous les 50 jours de travail
const DOMAINS = {
  propu: { n: 'Propulsion', d: '+1 point de réussite par niveau', v: .01 }, atelier: { n: 'Production', d: 'chantiers 4 % plus courts par niveau', v: .04 },
  logiciel: { n: 'Logiciel', d: 'satellites +3 % de revenus par niveau', v: .03 }, gestion: { n: 'Gestion', d: 'entretien 5 % moins cher par niveau', v: .05 },
};
const STAFF_MAX = 4, STAFF_LV = 50, STAFF_PAY = .1;
// --- station : grille de 5 sur 4, le module central est fixe ; la dernière rangée fait face à la Terre ---
const SW = 5, SH = 4, CORE = 7, MODS = ['solaire', 'labom', 'hotel', 'verger', 'quai'];
// --- rover martien ---
const LANDS = {
  plaine: { n: 'Plaine d’Arcadia', d: 'Terrain facile, beaucoup d’échantillons', need: 0 }, canyon: { n: 'Canyon Marineris', d: 'De fortes pentes et des roches anciennes', need: 2 }, pole: { n: 'Calotte polaire', d: 'De la glace partout, mais ça glisse', need: 4 },
};
const ROV_WAIT = 8, CAVE_HOME = 10;
// --- missions à piloter : u = score pour 1, 2 et 3 étoiles ; chaque étoile ajoute 10 % aux revenus de ce monde, pour toujours ---
const PILOT = {
  cite: { n: 'Rover lunaire', d: 'De grands sauts dans une gravité six fois plus faible', u: [100, 160, 220], m: 'm' },
  venus: { n: 'Vol dans les nuages de Vénus', d: 'Récoltez des poches de gaz entre les orages', u: [8, 13, 18], m: 'récoltes' },
  titanm: { n: 'Descente sur Titan', d: 'Posez l’explorateur entre les balises, malgré le vent', u: [1, 2, 3], m: '' },
}, PILOT_WAIT = 8;
// --- défi du jour : [texte, quantité, compteur, possible ?] ---
const DAILY = {
  tir: ['Réussissez 2 tirs', 2, s => s.st.ok, () => true], contrat: ['Livrez un contrat', 1, s => s.st.contracts, () => true], signe: ['Signez 2 contrats', 2, s => s.st.signed || 0, () => true],
  fabrique: ['Mettez 3 pièces en chantier', 3, s => s.st.made || 0, () => true], photo: ['Prenez une photo pendant une cinématique', 1, s => s.st.photo || 0, () => true], retour: ['Récupérez un étage', 1, s => s.st.recov, s => s.tech.recup && s.st.recov > 0],
  recherche: ['Terminez une recherche', 1, s => Object.keys(s.tech).length, s => Object.keys(s.tech).length < Object.keys(TECHS).length - 6], doigt: ['Posez un étage au doigt', 1, s => s.st.hand || 0, s => s.tech.recup && s.st.recov > 0],
  rover: ['Faites une sortie en rover', 1, s => s.rov.n, s => s.st.sat.mars > 0], tourisme: ['Emmenez des touristes', 1, s => s.st.tour || 0, s => s.tech.equipage && s.st.sat.capsule > 0],
};
// --- mondes lointains ---
const EXO_T = [['Monde océan', 'ocean', 14], ['Monde rocheux', 'roche', 6], ['Super-Terre', 'terre', 18], ['Monde de glace', 'glace', -6], ['Monde forestier', 'foret', 22]], EXO_N = ['Alizé', 'Boréa', 'Céleste', 'Dorade', 'Émeraude', 'Falaise', 'Gypaète', 'Horizon', 'Îlot', 'Jaspe', 'Kaolin', 'Lagune'];
const SCAN = 60, HAB = 70, SAIL = 60;
// --- histoires : une à la fois, sans limite de temps ; role = métier qui aide, p = chance de base ---
// ok et ko : [récit, M$, recherche, réputation], multipliés par l'avancement ; un échec rapporte quand même
const STORIES = {
  orage: { n: 'La nuit de l’orage', d: 'Un orage violent approche du pas de tir. La tour grince, et les équipes attendent vos ordres.', when: s => s.st.launch >= 4, o: [
    { t: 'Envoyer une équipe arrimer la tour', p: .75, role: 'inge', ok: ['La tour tient bon. Vos équipes sont fêtées en ville.', 6, 4, 6], ko: ['La tour a plié, l’assurance rembourse. Vous en savez plus sur le vent.', 1, 6, 0] }, { t: 'Mettre tout le monde à l’abri', p: 1, ok: ['Personne n’est blessé, et la tour n’a que des éraflures.', 2, 2, 8] }] },
  fantome: { n: 'Le satellite fantôme', d: 'Un vieux satellite muet depuis trente ans vient d’émettre un signal. Il passe tout près des vôtres.', when: s => s.orbit.length >= 3, o: [
    { t: 'Écouter son message', p: .8, role: 'science', ok: ['Il transmet trente ans de mesures oubliées. Les chercheurs sont ravis.', 2, 14, 3], ko: ['Le signal s’éteint trop vite, mais son code était instructif.', 1, 7, 0] }, { t: 'Vendre l’histoire à un musée', p: 1, ok: ['Le musée paie bien et vous dédie une salle.', 9, 2, 4] }] },
  comete: { n: 'La comète d’un soir', d: 'Une comète inconnue frôlera la Terre dans quelques heures. Elle ne reviendra pas avant 4 000 ans.', when: s => !!s.tech.science || s.st.ok >= 14, o: [
    { t: 'Tourner tous les satellites vers elle', p: .8, role: 'science', ok: ['Des images uniques. La comète porte désormais le nom de votre entreprise.', 5, 16, 6], ko: ['Les images sont floues, mais très belles.', 4, 8, 2] }, { t: 'Diffuser le passage en direct', p: 1, ok: ['Le monde entier regarde votre chaîne.', 10, 3, 8] }] },
  tempete: { n: 'Tempête solaire', d: 'Une vague de particules fonce sur la station. L’équipage a douze minutes pour réagir.', when: s => !!s.sta.m.coeur, o: [
    { t: 'Tourner la station pour s’abriter', p: .75, role: 'pilote', ok: ['Manœuvre parfaite. L’équipage admire une aurore géante.', 5, 12, 6], ko: ['Quelques écrans grillés, mais tout le monde va bien.', 1, 9, 2] }, { t: 'Couper les machines et attendre', p: 1, ok: ['Une nuit dans le noir, à chanter. Rien n’est abîmé.', 3, 4, 4] }] },
  lune: { n: 'Une lueur sur la Lune', d: 'Votre module lunaire voit une lueur bleue au fond d’un cratère. Personne ne l’explique.', when: s => (s.st.sat.lune || 0) > 0, o: [
    { t: 'Descendre voir', p: .75, role: 'science', ok: ['Une grotte tapissée de glace qui reflète la Terre. De l’eau pour les prochains équipages !', 6, 20, 5], ko: ['La pente est trop raide, mais les photos prouvent qu’il y a de la glace.', 3, 12, 2] }, { t: 'Envoyer un drone', p: 1, ok: ['Le drone rapporte un éclat de glace.', 4, 10, 2] }] },
  panne: { n: 'Panne en route vers Mars', d: 'À mi-chemin de Mars, un vaisseau perd son moteur principal. À bord, on garde son calme.', when: s => (s.st.sat.mars || 0) > 0, o: [
    { t: 'Sortir réparer le moteur', p: .7, role: 'inge', ok: ['Six heures dehors, une clé perdue, et le moteur repart.', 12, 14, 8], ko: ['Le moteur reste muet. Le vaisseau arrive avec dix jours de retard, sain et sauf.', 3, 16, 2] }, { t: 'Utiliser les petits moteurs', p: .85, role: 'pilote', ok: ['Trajectoire calculée à la main : arrivée à deux kilomètres de la cible.', 9, 10, 6], ko: ['L’arrivée est rude, mais tout le monde marche sur Mars.', 3, 10, 1] }] },
  poussiere: { n: 'Le grand vent rouge', d: 'Une tempête de poussière couvre la colonie. Les panneaux solaires ne donnent presque plus rien.', when: s => s.col.pop >= 10, o: [
    { t: 'Nettoyer les panneaux en pleine tempête', p: .7, role: 'inge', ok: ['La lumière revient dans les dômes, sous les applaudissements.', 14, 8, 6], ko: ['Impossible d’y voir à un mètre. La colonie a tenu sur ses batteries.', 4, 10, 1] }, { t: 'Vivre au ralenti deux semaines', p: 1, ok: ['Jeux de cartes et soupe chaude. Le ciel finit par s’ouvrir.', 6, 5, 4] }] },
  bebe: { n: 'Une première sur Mars', d: 'À la clinique du dôme, tout le monde retient son souffle : le premier bébé martien arrive cette nuit.', when: s => s.col.pop >= 40, o: [
    { t: 'Prévenir la Terre entière', p: 1, ok: ['Trois milliards de personnes voient ses premières minutes.', 22, 4, 15] }, { t: 'Garder ce moment privé', p: 1, ok: ['La famille vous écrira chaque année. La colonie vous adore.', 8, 12, 10] }] },
  ocean: { n: 'Sous la glace d’Europe', d: 'La sonde survole un geyser géant sur Europe, une lune de Jupiter. Sous la glace, il y a un océan.', when: s => (s.st.sat.sonde || 0) > 0, o: [
    { t: 'Plonger dans le geyser', p: .7, role: 'pilote', ok: ['Des lueurs bougent dans l’eau noire. Quelque chose vit là-dessous.', 30, 40, 15], ko: ['La sonde remonte couverte de sel. Il y a bien un océan.', 8, 30, 5] }, { t: 'Analyser la vapeur de loin', p: 1, ok: ['De l’eau salée, et des molécules que l’on croyait terrestres.', 12, 26, 6] }] },
  signal: { n: 'Le signal de Saturne', d: 'Un signal régulier vient des anneaux : 2, 3, 5, 7, 11… Ce ne peut pas être un hasard.', when: s => (s.st.sat.anneau || 0) > 0, o: [
    { t: 'Répondre par le nombre suivant', p: .8, role: 'science', ok: ['Treize. Le silence dure une heure, puis une carte du ciel arrive, avec une étoile entourée.', 40, 60, 20], ko: ['Pas de réponse, mais le signal change de rythme. Il vous a entendus.', 15, 45, 8] }, { t: 'Suivre le signal en silence', p: 1, ok: ['Il vient d’un objet noir et lisse, plus vieux que la Terre. Puis il s’éteint.', 25, 40, 12] }] },
};
const STORY_EVERY = 22;
// --- colonie martienne : valeur par niveau, prix du niveau suivant ---
const COL = {
  dome:    { n: 'Dômes d’habitation', v: [0, 10, 30, 80], c: [50, 140, 320], u: 'logements en plus' },
  serre:   { n: 'Serres', v: [5, 20, 45, 110], c: [40, 120, 300], u: 'habitants nourris' },
  energie: { n: 'Centrale solaire', v: [5, 20, 45, 110], c: [40, 110, 280], u: 'habitants alimentés' },
  usinem:  { n: 'Usine de carburant martien', v: [0, 10, 20, 35], c: [80, 160, 300], u: '% de revenus en plus' },
};
// --- rivaux ---
// --- la Cité : une ville en temps réel. [image, nom, minutes réelles, M$, recherche, M$ par jour, habitants, texte] ---
const CITY = [
  ['vqt', 'Quartier des équipes', 10, 60, 10, 1, 800, 'Les premières maisons, pour ceux qui construisent vos fusées.'],
  ['cjardin', 'Grand parc', 30, 120, 25, 2, 400, 'Des arbres et un bassin au milieu de la ville.'],
  ['vgare', 'Gare à sustentation', 60, 260, 50, 3, 1200, 'Un train sans roues relie la ville à la base.'],
  ['vhab', 'Tours jumelles', 120, 500, 100, 5, 4500, 'Deux tours d’habitation aux toits plantés.'],
  ['vfus', 'Centrale à fusion', 240, 1200, 200, 8, 1500, 'Un petit soleil éclaire toute la ville.'],
  ['vuni', 'Université de l’espace', 360, 2500, 400, 11, 5000, 'Ses chercheurs ajoutent 5 points de recherche par jour.'],
  ['vserre', 'Serres verticales', 480, 5000, 800, 15, 2500, 'Six étages de jardins nourrissent les habitants.'],
  ['vaff', 'Quartier d’affaires', 600, 9000, 1500, 20, 9000, 'Trois tours vrillées pour vos partenaires.'],
  ['vnav', 'Astroport', 720, 15000, 2500, 27, 4000, 'Des navettes partent toute la journée.'],
  ['vspire', 'La Spire', 1440, 30000, 5000, 38, 16000, 'L’aiguille qui domine la ville et se voit depuis le pas de tir.'],
];
// --- les vraies dates de l'espace : mois-jour ---
const FETES = {
  '12-31': ['Réveillon', 'La ville tire ses feux pour la dernière nuit de l’année.'], '01-01': ['Nouvel An', 'Bonne année à toute l’équipe !'], '02-20': ['John Glenn', 'En 1962, premier Américain en orbite autour de la Terre.'],
  '04-12': ['Jour de Gagarine', 'En 1961, un humain part dans l’espace pour la première fois.'], '06-16': ['Valentina Terechkova', 'En 1963, première femme dans l’espace.'], '07-20': ['Premiers pas sur la Lune', 'En 1969, deux humains marchent sur la Lune.'],
  '10-04': ['Spoutnik', 'En 1957, le premier satellite fait bip autour de la Terre.'], '11-12': ['Philae', 'En 2014, un petit robot se pose sur une comète.'], '12-21': ['Premier retour', 'En 2015, un premier étage revient se poser debout après un tir en orbite.'], '12-25': ['Noël', 'Un œil géant est parti observer l’univers le 25 décembre 2021.'],
};
// --- nouvelle carrière : un handicap choisi, un bonus gardé pour toujours ---
const TRIALS = {
  '': { n: 'Sans défi', d: 'Seulement le bonus de carrière' }, pret: { n: 'Sans prêt', d: 'Aucune banque ne vous suit' }, vert: { n: 'Tout réutilisable', d: 'Un étage raté à l’atterrissage coûte la moitié du prix de la fusée' },
  mains: { n: 'À la main', d: 'Pas de mode automatique' }, cher: { n: 'Grand train', d: 'L’entretien coûte deux fois plus' },
};
// --- défi de la semaine : la même mission pour tout le monde ---
const WEEK = { cite: 'Rover lunaire', venus: 'Vol dans les nuages de Vénus', titanm: 'Descente sur Titan', boost: 'Atterrissage au doigt' }, WEEK_T = [300, 550, 800];
// patrons rivaux : f = visage, al = ce que leur alliance apporte
const BOSS = [
  { n: 'Roxane Ferrat', f: 1, t: 'Fonce toujours et adore les défis', al: 'vos contrats paient 10 % de plus', like: 'duel' },
  { n: 'Idris Valmont', f: 2, t: 'Malin, il vise vos clients', al: 'vos satellites rapportent 8 % de plus', like: 'raid' },
  { n: 'Solveig Berg', f: 3, t: 'Calme, et fidèle en amitié', al: 'votre recherche avance 15 % plus vite', like: 'ally' },
], ALLY_DAYS = 90, FRIEND = 40, INVITE = 30;
// défis entre patrons : [texte, quantité, jours, compteur, possible ?]
const DUELS = { tir: ['3 tirs réussis', 3, 35, s => s.st.ok, () => true], contrat: ['2 contrats livrés', 2, 50, s => s.st.contracts, s => s.st.contracts > 2], etage: ['3 étages récupérés', 3, 45, s => s.st.recov, s => s.st.recov > 4] };
// --- site de visite : huit terrains sur deux rangées ; v = M$ par jour au niveau 1, like = voisins appréciés ---
const CAMPUS = {
  cjardin: { n: 'Jardin', d: 'Un bassin et de grands arbres', c: 60, v: .6, like: ['chotel', 'cresto'] }, cbout: { n: 'Boutique', d: 'Maquettes, affiches et combinaisons', c: 120, v: 1.2, like: ['cmusee', 'cstat'] },
  cresto: { n: 'Restaurant', d: 'Une salle ronde et sa terrasse', c: 200, v: 1.8, like: ['cjardin', 'ctour'] }, cmusee: { n: 'Grande halle', d: 'Vos fusées exposées derrière le verre', c: 300, v: 2.4, like: ['cbout', 'cdome'] },
  chotel: { n: 'Hôtel', d: 'Une chambre avec vue sur les tirs', c: 450, v: 3.4, like: ['cjardin', 'ctour'] }, cdome: { n: 'Planétarium', d: 'Le ciel de toutes vos planètes', c: 700, v: 4.5, like: ['cmusee', 'cstat'] },
  ctour: { n: 'Belvédère', d: 'Le meilleur endroit pour voir décoller', c: 900, v: 5.5, like: ['chotel', 'cresto'] }, cstat: { n: 'Monument', d: 'Votre première fusée sur une vague d’acier', c: 1200, v: 6, like: ['cbout', 'cdome'] },
}, CAMP_LV = [0, 1, 2.2, 4.6, 9.5, 19], CAMP_K = 3.2;
const RIVALS = [{ n: 'Comète Rouge', c: '#d5452b', r: .4, moon: 800, mars: 1700, jup: 640 }, { n: 'Astrelle', c: '#2a9fb0', r: .55, moon: 1000, mars: 1500, jup: 560 }, { n: 'Fjord Spatial', c: '#8a6fc0', r: .7, moon: 1300, mars: 2200, jup: 780 }];
const JUP_WIN = 1200, POACH = 3, POACH_EVERY = 20;
// --- événements : le dernier choix est celui pris si l'on ne répond pas ---
const EVENTS = {
  soleil: { a: 'telecom', n: 'Éruption solaire', d: 'Une tempête de particules arrive sur vos satellites.', ok: s => s.orbit.length > 1, o: [
    { t: 'Les mettre à l’abri', c: 2, f: s => (s.rep = Math.min(100, s.rep + 1), 'Satellites protégés') },
    { t: 'Prendre le risque', f: (s, r) => { if (r > .4) return 'Rien de grave'; for (const o of s.orbit) o.left = Math.max(5, o.left - 25); return 'Vos satellites ont vieilli de 25 jours'; } }] },
  debris: { a: 'cargo', n: 'Débris en approche', d: 'Un vieux morceau de fusée croise l’orbite d’un satellite.', ok: s => s.orbit.length > 0, o: [
    { t: 'Dévier le satellite', c: 1, f: () => 'Débris évité' },
    { t: 'Laisser passer', f: (s, r) => { if (r > .35) return 'Le débris est passé à côté'; const o = s.orbit[0]; o.left = Math.max(5, Math.round(o.left / 2)); return `${SATS[o.f].n} abîmé, sa durée de vie est divisée par deux`; } }] },
  urgence: { a: 'telecom', n: 'Commande urgente', d: 'Un client a perdu son satellite et paie très bien pour le remplacer vite.', ok: s => s.offers.length < 5, o: [
    { t: 'Voir son offre', f: () => { G.offer(1.6); return 'Offre ajoutée à la liste des clients'; } }, { t: 'Refuser', f: () => 'Le client ira ailleurs' }] },
  visite: { a: 'capsule', n: 'Visite d’un ministre', d: 'Le gouvernement veut voir la base. Une belle réception aiderait vos demandes de prêt.', o: [
    { t: 'Grande réception', c: 3, f: s => (s.rep = Math.min(100, s.rep + 10), '+10 points de réputation') }, { t: 'Visite simple', f: s => (s.rep = Math.min(100, s.rep + 3), '+3 points de réputation') }] },
  mecene: { a: 'tete1', n: 'Une mécène vous écrit', d: 'Elle veut soutenir l’aventure spatiale. À quoi servira son don ?', o: [
    { t: 'À la recherche', f: (s, r, q) => { const n = Math.round(8 * q); s.sci += n; return `+${n} points de recherche`; } }, { t: 'À la caisse', f: (s, r, q) => { const n = Math.round(9 * q); s.money += n; return `+${fmt(n)}`; } }] },
  film: { a: 'tete2', n: 'Tournage sur la base', d: 'Un studio veut filmer votre pas de tir pendant 4 jours.', o: [
    { t: 'Accepter', f: (s, r, q) => { const n = Math.round(12 * q); s.money += n; s.pad += 4; return `+${fmt(n)}, pas de tir occupé 4 jours`; } }, { t: 'Refuser', f: () => 'Le studio filmera ailleurs' }] },
  ecole: { a: 'labom', n: 'Une école demande une visite', d: 'Trente enfants rêvent de voir une fusée de près.', o: [
    { t: 'Leur montrer le labo', f: s => (s.sci += 5, 'Leurs questions donnent des idées : +5 recherche') }, { t: 'Leur montrer la fusée', f: s => (s.rep = Math.min(100, s.rep + 5), '+5 points de réputation') }] },
  fuite: { a: 'moteur', n: 'Fuite dans une cuve', d: 'Une vanne de kérosène perd du carburant.', ok: s => s.fuel.k > 20, o: [
    { t: 'Réparer tout de suite', c: 1, f: () => 'Vanne réparée' }, { t: 'Réparer demain', f: s => { const n = Math.round(s.fuel.k * .25); s.fuel.k -= n; return `${n} t de kérosène perdues`; } }] },
  // C = prix à l'échelle de l'entreprise ; b = même échelle dans les gains ; seq = suite d'un choix passé ; on = effet à l'arrivée ; fx = visible sur la base ; la dernière réponse, prise en cas d'oubli, est toujours sans dépense
  krach: { n: 'Krach boursier', d: 'Les cours plongent dans le monde entier. Ils remonteront peu à peu.', a: 'telecom', on: () => G.shock('*', -.3), ok: s => G.traded(), o: [
    { t: 'Rassurer vos actionnaires', C: .3, f: () => (G.faith(12), 'Vos actionnaires gardent confiance') }, { t: 'Garder son calme', f: () => 'Les prix sont bas : c’est le moment d’acheter dans Base > Bourse' }] },
  bulle: { n: 'Folie des actions spatiales', d: 'Tout le monde veut investir dans l’espace. Les cours s’envolent, sans doute trop haut.', a: 'internet', on: () => G.shock('*', .3), ok: s => G.traded(), o: [
    { t: 'En rajouter', f: () => (G.faith(10), G.later('degonfle', 26), 'La fièvre monte encore. Pour combien de temps ?') }, { t: 'Appeler à la prudence', f: s => (s.rep = Math.min(100, s.rep + 5), '+5 points de réputation. C’est aussi le moment de vendre') }] },
  degonfle: { seq: 1, n: 'La bulle se dégonfle', d: 'Les investisseurs retrouvent la raison et les cours baissent d’un coup.', a: 'internet', on: () => G.shock('*', -.25), o: [
    { t: 'Montrer vos comptes', f: (s, r) => r < .7 ? (G.faith(8), 'Vos comptes sont solides : la confiance revient') : 'Les marchés n’écoutent personne aujourd’hui' }, { t: 'Attendre', f: () => 'Les cours remonteront avec le temps' }] },
  rumeur: { n: 'Une rumeur circule', d: 'Un journal affirme que votre prochaine fusée a un défaut.', a: 'moteur', ok: s => s.bourse.on, o: [
    { t: 'Ouvrir l’atelier à la presse', C: .12, f: () => (G.faith(9), 'Les journalistes repartent convaincus') }, { t: 'Répondre avec humour', f: (s, r) => r < .6 ? (G.faith(6), s.rep = Math.min(100, s.rep + 3), 'Tout le monde a ri, la rumeur est oubliée') : (G.faith(-5), 'La blague est mal passée') }, { t: 'Ne rien dire', f: () => (G.faith(-3), 'Le doute s’installe un peu') }] },
  opa: { n: 'Un fonds veut vos actions', d: 'Un grand fonds cherche à entrer dans votre entreprise. Vous gardez toujours la majorité.', a: 'telecom', ok: s => s.bourse.on && s.bourse.fl > .15, o: [
    { t: 'Faire monter les prix', f: (s, r) => r < .65 ? (G.shock('moi', .22), 'Le fonds achète cher : votre cours s’envole') : 'Le fonds renonce' }, { t: 'L’accueillir au conseil', f: () => (G.faith(8), 'Un actionnaire de poids vous soutient') }] },
  analyste: { n: 'Une analyste visite la base', d: 'Son rapport sera lu par tous les investisseurs.', a: 'labom', ok: s => s.bourse.on, o: [
    { t: 'Tout lui montrer', f: (s, r) => r < .75 ? (G.faith(10), 'Rapport excellent') : (G.faith(-4), 'Elle a trouvé l’atelier en désordre') }, { t: 'Visite guidée', f: () => (G.faith(4), 'Rapport favorable') }] },
  tuyau: { n: 'Un conseil trop beau', d: 'Un inconnu vous propose des informations secrètes sur une entreprise cotée. C’est interdit.', a: 'obs', ok: s => G.traded(), o: [
    { t: 'L’écouter', f: (s, r, q, b) => { if (r < .6) { s.rep = Math.max(0, s.rep - 10); return 'L’affaire est découverte : −10 points de réputation'; } s.money += b; return `Le conseil était bon : +${fmt(b)}`; } }, { t: 'Le signaler', f: s => (s.rep = Math.min(100, s.rep + 5), G.faith(4), '+5 points de réputation') }] },
  aurore: { n: 'Tempête solaire géante', d: 'Des aurores illuminent la base, mais vos satellites souffrent.', a: 'science', fx: 14, ok: s => s.orbit.length > 3, o: [
    { t: 'Mettre les satellites en veille', C: .15, f: () => 'Tous vos satellites sont saufs' }, { t: 'Étudier la tempête', f: (s, r, q) => { const n = Math.round(6 + q * 8); s.sci += n; for (const o of s.orbit) o.left = Math.max(5, o.left - 8); return `+${n} recherche, mais vos satellites vieillissent de 8 jours`; } }, { t: 'Inviter le public', f: (s, r, q, b) => { const n = Math.round(b * .4); s.money += n; for (const o of s.orbit) o.left = Math.max(5, o.left - 8); return `Une nuit magique : +${fmt(n)}. Vos satellites vieillissent de 8 jours`; } }] },
  comete: { n: 'Une comète traverse le ciel', d: 'Elle ne reviendra pas avant mille ans.', a: 'science', fx: 24, o: [
    { t: 'La suivre jour et nuit', C: .15, f: () => (G.later('comete2', 22), 'Vos équipes l’observent. Résultats dans quelques semaines') }, { t: 'Vendre les images', f: (s, r, q, b) => { const n = Math.round(b * .5); s.money += n; return `Les photos font le tour du monde : +${fmt(n)}`; } }] },
  comete2: { seq: 1, n: 'Les secrets de la comète', d: 'Vos mesures montrent de l’eau et des molécules rares.', a: 'science', o: [
    { t: 'Publier les résultats', f: (s, r, q) => { const n = Math.round(12 + q * 14); s.sci += n; s.rep = Math.min(100, s.rep + 4); return `+${n} recherche, +4 points de réputation`; } }, { t: 'Vendre les données', f: (s, r, q, b) => { const n = Math.round(b * .9); s.money += n; return `+${fmt(n)}`; } }] },
  signal: { n: 'Un signal mystérieux', d: 'Une antenne capte un message qui se répète toutes les 73 secondes.', a: 'nav', ok: s => s.st.ok > 5, o: [
    { t: 'Le décoder en secret', C: .2, f: () => (G.later('signal2', 30), 'Vos équipes travaillent jour et nuit') }, { t: 'Prévenir le monde entier', f: s => (s.rep = Math.min(100, s.rep + 6), G.later('signal2', 18), '+6 points de réputation. Tous les observatoires vous aident') }] },
  signal2: { seq: 1, n: 'Le signal est décodé', d: 'Pas de petits hommes verts : une étoile inconnue, réglée comme une horloge.', a: 'nav', o: [
    { t: 'Lui donner votre nom', f: (s, r, q) => { const n = Math.round(10 + q * 10); s.sci += n; s.rep = Math.min(100, s.rep + 5); return `L’étoile « ${s.brand.n} » entre dans les atlas : +${n} recherche, +5 réputation`; } }, { t: 'En faire une horloge', f: (s, r, q, b) => { const n = Math.round(b); s.money += n; return `Une horloge parfaite pour les satellites : +${fmt(n)}`; } }] },
  etoiles: { n: 'Pluie d’étoiles filantes', d: 'Cent étoiles filantes par heure, visibles depuis la plage.', a: 'meteo', fx: 8, o: [
    { t: 'Nuit des sciences', f: (s, r, q) => { const n = Math.round(4 + q * 4); s.sci += n; return `+${n} points de recherche`; } }, { t: 'Soirée sur la plage', f: (s, r, q, b) => { const n = Math.round(b * .3); s.money += n; return `+${fmt(n)}`; } }] },
  menage: { n: 'Grand ménage en orbite', d: 'L’agence internationale cherche une entreprise pour ramasser de vieux débris.', a: 'cargo', ok: s => s.st.ok > 8, o: [
    { t: 'Accepter la mission', f: (s, r, q, b) => { const n = Math.round(b * .8); s.money += n; s.pad += 2; return `+${fmt(n)}, pas de tir occupé 2 jours`; } }, { t: 'Laisser la place', f: () => 'Une autre entreprise s’en charge' }] },
  depannage: { n: 'Un rival en difficulté', d: 'Le satellite d’un concurrent ne répond plus. Vos ingénieurs sauraient le réparer.', a: 'telecom', ok: s => s.st.ok > 5, o: [
    { t: 'L’aider gratuitement', C: .06, f: s => (s.rep = Math.min(100, s.rep + 6), G.later('merci', 28), '+6 points de réputation') }, { t: 'Se faire payer', f: (s, r, q, b) => { const n = Math.round(b * .35); s.money += n; return `+${fmt(n)}`; } }] },
  merci: { seq: 1, n: 'Un rival reconnaissant', d: 'L’entreprise que vous avez dépannée n’a pas oublié.', a: 'telecom', o: [
    { t: 'Accepter son cadeau', f: (s, r, q, b) => { const n = Math.round(b * 1.1); s.money += n; return `+${fmt(n)}`; } }, { t: 'Proposer un labo commun', f: (s, r, q) => { const n = Math.round(12 + q * 12); s.sci += n; return `+${n} points de recherche`; } }] },
  greve: { n: 'Grève à l’atelier', d: 'Les équipes demandent de meilleures conditions de travail.', a: 'moteur', fx: 10, ok: s => s.st.launch > 6, o: [
    { t: 'Améliorer l’atelier', C: .25, f: s => (s.rep = Math.min(100, s.rep + 5), s.fx = null, 'Le travail reprend dans la bonne humeur, +5 réputation') }, { t: 'Négocier', f: (s, r) => r < .6 ? (s.fx = null, 'Accord trouvé dans la nuit') : (s.pad += 3, 'Discussions longues : pas de tir fermé 3 jours') }, { t: 'Attendre', f: s => (s.pad += 2, 'Le pas de tir reste fermé 2 jours') }] },
  espion: { n: 'Un espion au labo', d: 'Quelqu’un a photographié vos plans pendant la nuit.', a: 'coque', ok: s => s.sci > 20, o: [
    { t: 'Mener l’enquête', C: .15, f: () => (G.later('proces', 25), 'L’enquête suit une piste sérieuse') }, { t: 'Changer les serrures', f: s => { const n = Math.min(60, Math.round(s.sci * .02)); s.sci -= n; return `Il a filé avec quelques idées : −${n} recherche`; } }] },
  proces: { seq: 1, n: 'L’espion est démasqué', d: 'Un concurrent avait payé pour vos plans.', a: 'coque', o: [
    { t: 'Aller au tribunal', f: (s, r, q, b) => { if (r < .7) { const n = Math.round(b * 1.6); s.money += n; return `Procès gagné : +${fmt(n)}`; } return 'Procès perdu, faute de preuves'; } }, { t: 'Accord à l’amiable', f: (s, r, q, b) => { const n = Math.round(b * .8); s.money += n; return `+${fmt(n)}`; } }] },
  president: { n: 'Visite présidentielle', d: 'Toute la presse suit. Que montrer ?', a: 'capsule', ok: s => s.st.ok > 10, o: [
    { t: 'La salle de contrôle', f: s => (s.rep = Math.min(100, s.rep + 6), G.later('commande', 20), '+6 points de réputation. Une commande se prépare') }, { t: 'Le laboratoire', f: (s, r, q) => { const n = Math.round(8 + q * 8); s.sci += n; return `Un budget de recherche : +${n} points`; } }] },
  commande: { seq: 1, n: 'La commande de l’État', d: 'Le gouvernement confie un satellite à votre entreprise, très bien payé.', a: 'obs', o: [
    { t: 'Voir l’offre', f: () => { G.offer(1.8); return 'Offre ajoutée dans Mission'; } }, { t: 'La céder à un partenaire', f: (s, r, q, b) => { const n = Math.round(b * .4); s.money += n; return `+${fmt(n)}`; } }] },
  pirates: { n: 'Attaque informatique', d: 'Des pirates tentent d’entrer dans la salle de contrôle.', a: 'internet', o: [
    { t: 'Appeler des experts', C: .12, f: (s, r, q) => { const n = Math.round(3 + q * 3); s.sci += n; return `Attaque repoussée, et +${n} recherche`; } }, { t: 'Débrancher le réseau', f: s => (s.pad += 1, 'Rien n’est perdu, un jour de pause au pas de tir') }] },
  tempete: { n: 'Tempête sur la côte', d: 'Des vagues de six mètres approchent de la plateforme.', a: 'atterr', ok: s => !!s.tech.recup, o: [
    { t: 'Renforcer le quai', C: .1, f: () => 'Tout a tenu bon' }, { t: 'Fermer la base', f: s => (s.pad += 2, 'Pas de tir fermé 2 jours') }] },
  tele: { n: 'Une émission en direct', d: 'Cinq millions de personnes vont regarder. Qui ira ?', a: 'tete0', o: [
    { t: 'Vous', f: (s, r) => { const n = r < .7 ? 7 : -2; s.rep = Math.max(0, Math.min(100, s.rep + n)); return n > 0 ? 'Vous crevez l’écran : +7 réputation' : 'Un trou de mémoire : −2 réputation'; } }, { t: 'L’équipe de l’atelier', f: s => (s.rep = Math.min(100, s.rep + 4), 'Le public les adore : +4 réputation') }] },
  prix: { n: 'Prix de l’innovation', d: 'Votre entreprise reçoit un grand prix, avec un chèque.', a: 'solaire', ok: s => Object.keys(s.tech).length > 3, o: [
    { t: 'L’offrir à une école', f: s => (s.rep = Math.min(100, s.rep + 5), G.later('eleve', 34), '+5 points de réputation') }, { t: 'Garder le chèque', f: (s, r, q, b) => { const n = Math.round(b * .5); s.money += n; return `+${fmt(n)}`; } }] },
  eleve: { seq: 1, n: 'Une élève a eu une idée', d: 'Grâce à votre don, elle a construit un moteur dans son garage. Il marche.', a: 'moteur', o: [
    { t: 'L’embaucher cet été', f: (s, r, q) => { const n = Math.round(16 + q * 14); s.sci += n; return `Une future grande ingénieure : +${n} recherche`; } }, { t: 'Financer ses études', f: s => (s.rep = Math.min(100, s.rep + 8), '+8 points de réputation') }] },
  chat: { n: 'Un chat dans l’atelier', d: 'Il dort dans une coiffe de satellite et refuse d’en sortir.', a: 'quai', ok: s => !s.cat, o: [
    { t: 'L’adopter', f: s => (s.cat = 1, s.rep = Math.min(100, s.rep + 3), 'La base a sa mascotte : vous la verrez se promener') }, { t: 'Lui trouver une famille', f: s => (s.rep = Math.min(100, s.rep + 2), '+2 points de réputation') }] },
  baleines: { n: 'Des baleines près de la barge', d: 'Une mère et son petit nagent dans la zone de retour des étages.', a: 'atterr', fx: 8, ok: s => !!s.tech.recup, o: [
    { t: 'Leur laisser la place', f: s => (s.pad += 2, s.rep = Math.min(100, s.rep + 8), 'Tirs suspendus 2 jours, +8 réputation') }, { t: 'Les guider au large', f: s => (s.rep = Math.min(100, s.rep + 3), '+3 points de réputation') }] },
};
// --- bourse : le cours d'une entreprise se calcule à partir du jour, il ne dépend d'aucun tirage ---
const FIRMS = {
  titane:  { n: 'Titanium Alpin', d: 'Métaux et coques', v: 900, vol: 1, y: .001, a: 'coque', perk: 'chantiers 5 % moins chers' },
  helio:   { n: 'Hélio Énergie', d: 'Panneaux solaires', v: 2400, vol: .9, y: .001, a: 'panneau', perk: '+3 % de revenus des satellites' },
  boreal:  { n: 'Boréal Robotique', d: 'Robots et capteurs', v: 6000, vol: 1.1, y: .0007, a: 'elec', perk: '+10 % de recherche par jour' },
  nautile: { n: 'Nautile Assurances', d: 'Assurance des lancements', v: 14000, vol: .6, y: .0011, a: 'atterr', perk: 'assurance des tirs à moitié prix' },
  quasar:  { n: 'Quasar Télécom', d: 'Réseaux et antennes', v: 30000, vol: .8, y: .0009, a: 'telecom', perk: 'frais d’entretien réduits de 10 %' },
};
const SEAT = 25, HOLD_MAX = 49, FLOAT_MAX = .49, TRADE = .02, DIVS = [{ n: 'Aucun', k: 0, c: 42 }, { n: 'Normal', k: .2, c: 54 }, { n: 'Généreux', k: .45, c: 68 }];
const EVENT_EVERY = 16, EVENT_LIFE = 10;

const G = {
  s: null, rnd: Math.random, say: () => {},
  fresh(mode = 'normal') {
    return { v: 1, mode, design: { ...DESIGN, n: 'Aigle' }, site: 'cap', sites: { cap: 1 }, sos: null, ach: {}, tuto: 0, ore: 0, rov: { n: 0, at: 0, cave: {}, ice: 0, best: {} }, pil: {}, city: { n: 0, end: 0, dur: 0, fast: 0, pop: 0, at: 0 }, fete: '', leg: { n: 0, c: 0, ch: '', ok: 0 }, week: { k: 0, best: 0, t: 0 }, camp: { g: {} }, boss: { rel: [0, 0, 0], ask: null, duel: null, ally: null, next: 0, inv: [0, 0, 0], won: 0, pacts: 0 }, exo: { a: 0, L: [], scan: 0, go: null }, staff: [], staffc: [], own: {}, bid: null, story: { k: '', next: 0, done: {} }, daily: null, seen: { moineau: 1 }, up: {}, su: {}, cine: 'long', day: 1, money: MODES[mode].cash, debt: 0, loans: {}, asks: {}, pat: {}, finds: [], deals: [],
      parts: { moteur: 0, coque: 0, elec: 0, panneau: 0 }, shop: { moteur: 0, coque: 0, elec: 0, panneau: 0 }, auto: {}, bot: { keep: 10, on: {}, log: [] }, pace: 5, frac: 0, crew: [], cand: [], miss: [], tour: 2, sta: { m: {}, sup: 0 }, col: { dome: 0, serre: 0, energie: 0, usinem: 0, pop: 0 }, riv: null, ev: null, evr: [], then: [], fx: null, inf: {}, gp: {}, bourse: { on: 0, fl: 0, px: 0, conf: 60, div: 1, h: [], goal: null, next: 0, hold: {}, sh: [], won: 0 }, pref: { trip: 'tour', hand: false, mus: true, fx: true, voix: true }, brand: { n: 'Cap Orbite', skin: 0, acc: 0, logo: 0 }, gv: 2, sci: 0, rep: 50, fuel: { k: 25, m: 0 }, on: { k: true, m: true },
      padb: 0, depot: 0, lvl: { usine: 0, labo: 0, pas: 0, pas2: 0, raffk: 0, cuvek: 0, raffm: 0, cuvem: 0, visite: 0 }, tech: {}, id: 10,
      lines: [{ k: 's', id: 'meteo', left: 3, tot: 6 }], rockets: [{ u: 1, id: 'moineau', fl: 0 }], fix: [], sats: {}, orbit: [],
      offers: [], jobs: [], goal: 0, wx: 'calme', pad: 0, load: { u: 1, sats: {}, ins: false },
      st: { launch: 0, ok: 0, recov: 0, contracts: 0, fly: {}, sat: {} } };
  },
  has(x) { return !x.tech || !!this.s.tech[x.tech]; },
  val(b) { return BUILD[b].v[this.s.lvl[b]]; },
  mode() { return MODES[this.s.mode] || MODES.normal; },
  spot() { return SITES[this.s.site] || SITES.cap; },
  reach(id, o) { return this.cap(id) * ORBITS[o].k * (o === 'leo' ? 1 : (ROCKETS[id].far || 1) * this.spot().far * (this.tanked(o) ? 1.4 : 1) * (this.s.tech.nuc1 ? 1.3 : 1) * (this.s.tech.nuc4 ? 1.25 : 1) * this.more('nuc')); }, // charge vers une destination
  thirsty(o) { return this.tanked(o.orb) && o.mass > this.reach(o.r.id, o.orb) / 1.4 + 1e-9; }, // la charge demande un plein en orbite
  tanked(o) { return FAR.includes(o) && this.s.depot > 0; }, // un plein attend en orbite
  pay(c) { if (this.s.money < c) return false; this.s.money -= c; return true; },

  // --- production ---
  make(k, id) {
    const s = this.s, x = (k === 'r' ? ROCKETS : SATS)[id];
    if (!x || !this.has(x) || s.lines.length >= this.val('usine')) return false;
    const q = this.quote(k, id); if (!this.pay(q.cost)) return false;
    for (const p in q.use) s.parts[p] -= q.use[p];
    s.lines.push({ k, id, left: q.days, tot: q.days }); s.st.made = (s.st.made || 0) + 1; return true;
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
  borrow() { const s = this.s; if (this.trial('pret') || s.debt + LOAN > LOAN_MAX) return false; s.debt += LOAN; s.money += LOAN; return true; },
  repay() { const s = this.s, a = Math.min(LOAN, s.debt, Math.max(0, s.money)); if (a <= 0) return false; s.debt -= a; s.money -= a; return true; },
  // Filet de sécurité : plus d'argent, plus de crédit.
  rescue() { const s = this.s; if (!this.broke()) return false; s.money = 40; s.debt = 80; s.rep = Math.max(10, s.rep - 10); return true; },
  broke() { return this.s.money < 10 && this.s.debt + LOAN > LOAN_MAX; },

  // --- prêts sur demande ---
  chance(i) { return Math.min(.98, LOANS[i].a + LOANS[i].k * this.s.rep); },
  ask(i) { const s = this.s; if (this.trial('pret') || !this.has(LOANS[i]) || s.loans[i] || s.asks[i]) return false; s.asks[i] = { left: LOANS[i].d }; return true; },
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
  cap(id) { return ROCKETS[id].cap * (1 + this.lv(id, 'cap') * UPS.cap.v) * (this.built('asc') ? 1.25 : 1); },
  back(id) { const s = this.s; return Math.min(.99, (s.tech.rapide ? .92 : .8) + this.spot().back + this.lv(id, 're') * UPS.re.v); },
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
    const s = this.s, ids = Object.keys(SATS).filter(i => !DEEP.includes(SATS[i].o) && !SATS[i].kind && this.has(SATS[i]));
    // les fonctions récentes sont plus demandées
    const f = ids[Math.floor(Math.sqrt(this.rnd()) * ids.length)], x = SATS[f];
    const r = Object.values(ROCKETS).find(r => this.has(r) && r.cap * ORBITS[x.o].k >= x.t);
    if (!r) return;
    const c = x.cost + r.cost + r.t * FUEL[r.fuel].buy;
    s.offers.push({ i: s.id++, f, who: CLIENTS[Math.floor(this.rnd() * CLIENTS.length)],
      pay: Math.round(c * k * (this.pact(0) ? 1.1 : 1) * this.legacy() * this.mode().pay * (1.35 + s.rep / 250 + this.rnd() * .25)), days: x.days + r.days + 40 + Math.floor(this.rnd() * 30), ttl: 25 });
  },
  sign(i) {
    const s = this.s, k = s.offers.findIndex(o => o.i === i); if (k < 0 || s.jobs.length >= 4) return false;
    const o = s.offers.splice(k, 1)[0], adv = Math.round(o.pay * .25);
    s.st.signed = (s.st.signed || 0) + 1; s.money += adv; s.jobs.push({ i: o.i, f: o.f, who: o.who, pay: o.pay - adv, adv, left: o.days }); return true;
  },

  // --- lancement ---
  plan() {
    const s = this.s, r = s.rockets.find(r => r.u === s.load.u), e = [];
    const list = Object.entries(s.load.sats).filter(([f, n]) => n > 0);
    const mass = list.reduce((a, [f, n]) => a + SATS[f].t * n, 0), orb = list.length ? SATS[list[0][0]].o : 'leo';
    if (!r) return { ok: false, e: ['Choisissez une fusée'], mass, orb, list };
    const R = ROCKETS[r.id], cap = this.reach(r.id, orb);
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
        if (x.kind === 'crew' && s.pref.trip === 'sta') { const room = this.seats() - this.aboard().length; if (!m.coeur) e.push('Pas encore de station à rejoindre'); else if (room < 1) e.push('La station est déjà complète'); team = free.slice(0, Math.max(0, room)); }
        else if (x.kind === 'crew' && s.pref.trip === 'sos') { if (!s.sos) e.push('Aucun appel à l’aide en ce moment'); team = free.slice(0, 1); }
        else { if (x.kind === 'crew' && s.tour < 1) e.push('Aucun touriste n’attend pour l’instant'); team = free.slice(0, need); }
      }
      if (x.kind === 'plein' && s.depot + n > DEPOT) e.push(`Dépôt en orbite : ${DEPOT} pleins au maximum`);
      if (x.max && this.placed(f) + n > x.max) e.push(`${x.n} : ${x.max} au maximum`);
      if ((x.kind === 'cargo' || (x.kind === 'mod' && f !== 'coeur')) && !m.coeur && !s.load.sats.coeur) e.push('Lancez d’abord le module central de la station');
      if (x.kind === 'colon' && !s.st.sat.mars) e.push('Installez d’abord un habitat sur Mars');
    }
    const value = list.reduce((a, [f, n]) => a + SATS[f].cost * n, 0) + R.cost, ins = Math.round(value * (this.seat('nautile') ? .6 : 1.2)) / 10;
    if (s.load.ins && s.money < ins) e.push('Pas assez d’argent pour l’assurance');
    const p = Math.max(.05, Math.min(.985, R.rel + this.mode().ok + this.lv(r.id, 'rel') * UPS.rel.v + (s.tech.avio ? .05 : 0) + (s.tech.moteurs ? .06 : 0) + Math.max(0, ...team.map(a => (a.r === 'pilote' ? a.lv * .01 : 0) + (talent(a) === 'calme' ? .02 : 0))) - (this.malus || 0) + this.skill('propu') + Math.min(.1, (s.st.fly[r.id] || 0) * .012) - (s.wx === 'vent' ? .08 : 0)));
    return { ok: !e.length, e, r, R, cap, mass, orb, list, p, ins, value, team };
  },
  // --- incidents du compte à rebours ---
  dice: Math.random,
  fault(q) { return this.off || this.s.st.launch < 4 || this.dice() >= q * (this.s.tech.ia2 ? .5 : 1) ? null : FAULTS[Math.floor(this.dice() * FAULTS.length) % FAULTS.length]; },
  repair(id) { return Math.round((1 + ROCKETS[id].cost * .05) * 10) / 10; },
  // Tire au sort l'issue ; rien n'est modifié avant land().
  roll() {
    const s = this.s, p = this.plan(); if (!p.ok) return null;
    const ok = this.rnd() < p.p;
    const back = ok && !!p.R.re && !!s.tech.recup && this.rnd() < this.back(p.r.id);
    // le vaisseau rentre des orbites terrestres, et de Mars une fois l'usine de carburant construite ; sur la Lune il reste sur place
    const home = ok && !!p.R.ship && !!s.tech.navire && (!FAR.includes(p.orb) || (p.orb === 'mars' && s.col.usinem > 0)), ship = home && this.rnd() < this.back(p.r.id);
    return { ...p, win: ok, back, home, ship };
  },
  land(o) {
    const s = this.s, out = [], R = o.R;
    if (s.load.ins) s.money -= o.ins;
    s.fuel[R.fuel] -= R.t; if (s.lvl.pas2 && !s.padb) s.padb = this.val('pas'); else s.pad = this.val('pas'); s.st.launch++;
    if (o.win && this.thirsty(o)) { s.depot--; out.push('Plein pris au dépôt en orbite'); }
    s.rockets = s.rockets.filter(r => r !== o.r);
    const first = !s.st.fly[o.r.id]; if (first) (s.st.first = s.st.first || {})[o.r.id] = s.day; if (o.win) (s.st.good = s.st.good || {})[o.r.id] = (s.st.good && s.st.good[o.r.id] || 0) + 1;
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
        else { const was = this.tier(f), L = Math.round(SATS[f].life * (s.tech.longue ? 1.5 : 1) * (s.tech.nuc3 ? 1.3 : 1)); s.orbit.push({ f, left: L, tot: L }); out.push(`${SATS[f].n} en service pour vous${SATS[f].rev ? ` : ${fmt(this.rev(f))} par jour` : ''}`); if (this.tier(f) > was) out.push(`Constellation ${NAMES[f]} niveau ${was + 1} : +${fmt(this.subs(f))} d’abonnements par jour`); }
      }
      s.sci += sci; out.push(`+${sci} points de recherche`);
      if (R.re && s.tech.recup) {
        const stage = R.ship ? 'Booster' : 'Premier étage', l = this.lv(o.r.id, 're');
        out.push(o.back ? `${stage} récupéré (vol n° ${o.r.fl + 1})` : `${stage} perdu à l’atterrissage`);
        if (o.home) out.push(o.ship ? 'Vaisseau récupéré' : 'Vaisseau perdu au retour');
        if (o.back) s.st.recov++; else if (this.trial('vert')) { const m = Math.round(R.cost / 2); s.money -= m; out.push(`Défi « Tout réutilisable » : −${fmt(m)}`); }
        if (o.back && o.ship) { s.st.whole = (s.st.whole || 0) + 1; out.push('Fusée entière récupérée'); }
        if (o.back || o.ship) {
          const fl = o.r.fl + 1, all = !R.ship || (o.back && o.ship);
          // Condor : la pièce perdue est refabriquée (booster 60 %, vaisseau 40 % du prix)
          const part = (!R.ship ? .15 : .1) * (1 - l * .15) * (o.perfect ? .5 : 1) + (all ? 0 : o.back ? .4 : .6);
          if (o.perfect) { s.sci += 3; s.st.soft = (s.st.soft || 0) + 1; out.push('Atterrissage parfait : révision à moitié prix, +3 recherche'); }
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
      else { const a = Math.round(o.value * this.mode().aid); s.money += a; out.push(`Le fonds de garantie de l’État verse ${fmt(a)}`); }
    }
    for (const a of o.team) { this.mood(a, o.win ? -12 : -25); this.diary(a, o.win ? (o.list.some(([f]) => SATS[f].kind === 'walk') ? 'Marche sur la Lune' : o.list.some(([f]) => SATS[f].kind === 'colon') ? 'Voyage vers Mars' : s.pref.trip === 'sta' ? 'Séjour dans la station' : o.sos ? 'Sauvetage en orbite' : 'Vol touristique') : 'Sauvé par la tour de secours'); if (o.win && talent(a) === 'curieux') { s.sci += 5; out.push(`${a.n} rapporte 5 points de recherche`); } }
    if (o.hand && o.back) s.st.hand = (s.st.hand || 0) + 1;
    s.load = { u: s.rockets[0] ? s.rockets[0].u : 0, sats: {}, ins: s.load.ins };
    return out;
  },

  // --- économie quotidienne ---
  rev(f) { const l = this.tier(f); return this.base(f) * (l ? 1 + CONST[l - 1][1] : 1); },
  upkeep() { return (.05 + Object.values(this.s.lvl).reduce((a, b) => a + b, 0) * .06 + this.s.crew.length * .04 + this.s.staff.length * STAFF_PAY) * (this.trial('cher') ? 2 : 1) * this.mode().up * (1 - this.skill('gestion')) * (this.seat('quasar') ? .9 : 1) * (this.s.tech.ia4 ? .75 : 1); },
  // --- constellations : abonnements quotidiens, usure deux fois plus lente ---
  tier(f) { const k = NAMES[f] ? active(this.s, f) : 0; return CONST.filter(c => k >= c[0]).length; },
  base(f) { const T = this.s.tech; return SATS[f].rev * (T.sol1 ? 1.1 : 1) * (T.sol3 && f === 'centrale' ? 1.5 : 1) * (T.nuc2 && DEEP.includes(SATS[f].o) ? 1.5 : 1) * this.more('sol') * this.boost(f) * (1 + this.skill('logiciel')) * (1 + .1 * this.stars(f)) * (f === 'internet' ? Math.min(2.5, 1 + .06 * active(this.s, 'internet')) : 1); },
  subs(f) { const l = this.tier(f); return l ? this.base(f) * active(this.s, f) * CONST[l - 1][1] : 0; },
  satRev() { return this.s.orbit.reduce((a, o) => a + this.rev(o.f), 0) * (this.seat('helio') ? 1.03 : 1) * (this.pact(1) ? 1.08 : 1) * this.legacy(); },
  income() { return this.satRev() + this.royal() + this.val('visite') * this.spot().vis + this.staRev() + this.colRev() + this.ownRev() + this.divRev() + this.projRev() + this.campRev() + this.cityRev() + (this.s.tech.nuc5 ? 80 : 0); },
  net() { return this.income() - this.upkeep() - this.interest() - this.payout(); },
  // tendance affichée : ateliers compris (leur argent bouge dans factory())
  trend() { return this.net() + this.partRev(); },
  sciDay() { return (this.s.city.n > 5 ? 5 : 0) + (this.val('labo') + this.s.orbit.reduce((a, o) => a + this.sciOf(o.f), 0) + this.staSci()) * (this.seat('boreal') ? 1.1 : 1) * (this.pact(2) ? 1.15 : 1) * (this.s.tech.ia5 ? 1.25 : 1) * this.more('ia') + this.projSci(); },
  tick() {
    const s = this.s; s.day++;
    const net = this.net(); s.money += this.off ? Math.max(0, net) : net; s.sci += this.sciDay(); if (s.pad > 0) s.pad--; if (s.padb > 0) s.padb--; if (s.lvl.pas2 && s.pad > 0 && !s.padb) { s.padb = s.pad; s.pad = 0; }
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
    if (!this.off) for (const j of s.jobs) if (--j.left <= 0) { s.money -= j.adv; s.rep = Math.max(0, s.rep - 5); this.say(`Contrat manqué : ${j.who} reprend son avance (${fmt(j.adv)})`); }
    s.jobs = s.jobs.filter(j => j.left > 0);
    if (!this.off) for (const o of s.offers) o.ttl--;
    s.offers = s.offers.filter(o => o.ttl > 0);
    if (s.offers.length < 3 && (s.day % 7 === 2 || !s.offers.length)) this.offer();
    if (s.day % 3 === 0) { const r = this.rnd(); const [a, b] = this.spot().wx; s.wx = r < a ? 'calme' : r < b ? 'vent' : 'orage'; }
    this.world(); this.goals();
  },
  goals() {
    this.medals(); this.daily(); const s = this.s, g = GOALS[s.goal]; if (!g) return;
    const [a, b] = g.g(s);
    if (a >= b) { s.goal++; s.money += g.m; s.sci += g.s; this.say(`Objectif atteint : +${fmt(g.m)}${g.s ? ` et +${g.s} recherche` : ''}`); }
  },
  medals(mute) { const s = this.s; for (const i in ACHS) if (!s.ach[i] && ACHS[i][2](s)) { s.ach[i] = s.day; if (!mute) { s.sci += 5; this.say(`Médaille : ${ACHS[i][0]}, +5 recherche`); } } },
  load(o) {
    if (!o || o.v !== 1 || typeof o.money !== 'number' || !Array.isArray(o.orbit) || !o.lvl || !o.st) return false;
    const f = this.fresh(); this.why = undefined;
    this.s = { ...f, ...o, lvl: { ...f.lvl, ...o.lvl }, st: { ...f.st, ...o.st }, fuel: { ...f.fuel, ...o.fuel }, col: { ...f.col, ...o.col }, sta: { ...f.sta, ...o.sta }, bourse: { ...f.bourse, ...o.bourse }, boss: { ...f.boss, ...o.boss }, bot: { ...f.bot, ...o.bot }, parts: { ...f.parts, ...o.parts }, shop: { ...f.shop, ...o.shop }, pref: { ...f.pref, ...o.pref }, brand: { ...f.brand, ...o.brand }, design: { ...f.design, ...o.design }, sites: { ...f.sites, ...o.sites }, rov: { ...f.rov, ...o.rov }, exo: { ...f.exo, ...o.exo }, story: { ...f.story, ...o.story } };
    if (!PACES[o.pace]) { this.s.pace = Object.values(this.s.bot.on).some(Boolean) || Object.values(this.s.auto || {}).some(n => n > 0) ? AUTO_PACE : 5; this.s.frac = 0; } // avant la 3.7 : qui se servait du mode automatique le garde
    if (o.tuto === undefined) this.s.tuto = -1; if (!o.ach) this.medals(true);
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
    return { need, use, cost: Math.round((x.cost - Math.min(x.cost / 2, off)) * (this.seat('titane') ? 9.5 : 10) * (this.s.tech.ia1 ? .92 : 1)) / 10, days: Math.max(1, Math.round(x.days * (this.s.tech.ia3 ? .75 : 1) * (1 - .35 * got / all) * (1 - this.skill('atelier')))) };
  },
  room(p) { return 10 + 15 * this.s.shop[p]; },
  shopUp(p) { const s = this.s, c = PARTS[p].c[s.shop[p]]; if (c === undefined || !this.pay(c)) return false; s.shop[p]++; return true; },
  sellParts(p) { const s = this.s, n = Math.floor(s.parts[p]); if (n < 1) return 0; s.parts[p] -= n; const m = n * PARTS[p].val * SURPLUS; s.money += m; return m; },
  partRev() { const s = this.s; return Object.keys(PARTS).reduce((a, p) => { const x = PARTS[p], r = x.v[s.shop[p]]; return a + r * x.val * ((s.parts[p] >= this.room(p) - .01 ? SURPLUS : 0) - .4); }, 0); },
  stock(k, id) { const s = this.s; return (k === 'r' ? s.rockets.filter(r => r.id === id).length + s.fix.filter(r => r.id === id).length : (s.sats[id] || 0) + s.miss.filter(m => m.f === id).length) + s.lines.filter(l => l.k === k && l.id === id).length; },
  factory() {
    const s = this.s;
    for (const p in PARTS) { const x = PARTS[p], r = x.v[s.shop[p]]; if (!r || !this.pay(r * x.val * .4)) continue; s.parts[p] += r; const over = s.parts[p] - this.room(p); if (over > 0) { s.parts[p] -= over; s.money += over * x.val * SURPLUS; } }
  },
  // --- production automatique : s.auto['r:faucon'] = nombre voulu en réserve, s.auto.jobs = fabriquer pour les contrats ---
  target(k, id) { const s = this.s, n = Math.min(AUTO_MAX, Number(s.auto[k + ':' + id]) || 0), x = k === 's' && SATS[id]; return x && x.max ? Math.min(n, x.max - this.placed(id)) : n; },
  aim(k, id, d) { const s = this.s, a = this.target(k, id), n = d > 0 && !a ? Math.max(1, Math.min(AUTO_MAX, this.stock(k, id) + 1)) : a + d; s.auto[k + ':' + id] = Math.max(0, Math.min(AUTO_MAX, n)); this.series(); },
  wants() { // à fabriquer : contrats et missions automatiques d'abord, puis ce qui manque le plus
    const s = this.s, on = this.rules(), L = [], due = this.due(), fly = this.demands().map(d => d.f);
    if (on.jobs) for (const f in due) { fly.push(f); if (this.stock('s', f) < due[f]) L.push(['s', f, -2]); }
    for (const f of ['cargo', 'capsule']) if (this.calls(f)) { fly.push(f); if (!this.stock('s', f)) L.push(['s', f, -2]); }
    for (const f of new Set(fly)) if (!Object.keys(ROCKETS).some(r => this.lifts(r, f) && this.stock('r', r))) { const r = this.carrier(f); if (r) L.push(['r', r, -1]); }
    for (const a in s.auto) { const [k, id] = a.split(':'), x = (k === 'r' ? ROCKETS : SATS)[id], n = this.target(k, id), c = this.stock(k, id); if (x && this.has(x) && c < n) L.push([k, id, c / n]); }
    return L.sort((a, b) => a[2] - b[2]);
  },
  series() { if (!this.auto()) return; // remplit les chantiers libres sans entamer la réserve d'argent
    for (let go = true; go && this.s.lines.length < this.val('usine');) go = this.wants().some(([k, id]) => this.can(this.quote(k, id).cost) && this.make(k, id) && this.note(`${(k === 'r' ? ROCKETS : SATS)[id].n} mis en chantier`));
  },
  autoState(k, id) {
    const s = this.s, n = this.target(k, id), l = s.lines.find(l => l.k === k && l.id === id), q = this.quote(k, id).cost;
    if (l) return ['ok', `En chantier, prêt dans ${l.left} j`]; if (!n) return ['', 'Arrêtée']; if (!this.auto()) return ['wait', 'Attend la vitesse 1 h, 12 h ou 24 h'];
    if (this.stock(k, id) >= n) return ['ok', 'Réserve complète'];
    if (s.lines.length >= this.val('usine')) return ['wait', 'Attend un chantier libre'];
    return this.can(q) ? ['ok', 'Démarre demain'] : ['wait', `Attend ${fmt(q + s.bot.keep)} en caisse`];
  },

  // --- pilote automatique : s.bot = { keep: réserve d'argent intouchable, on: règles actives, log: journal } ---
  auto() { return this.s.pace >= AUTO_PACE; }, // le mode automatique a-t-il le droit de travailler ?
  rules() { return this.auto() ? this.s.bot.on : REST; },
  dayMin() { return Math.max(AWAY_MIN, this.s.pace / 60); }, // minutes réelles par jour, jeu fermé
  can(c) { return this.s.money - c >= this.s.bot.keep; },
  note(x) { const l = this.s.bot.log; l.unshift({ d: this.s.day, t: x }); l.length = Math.min(l.length, 12); return true; },
  due() { const d = {}; for (const j of this.s.jobs) d[j.f] = (d[j.f] || 0) + 1; return d; },
  lifts(r, f) { const R = ROCKETS[r]; return this.has(R) && this.reach(r, SATS[f].o) >= SATS[f].t && this.val(FUEL[R.fuel].cuve) >= R.t; },
  carrier(f) { return Object.keys(ROCKETS).filter(r => this.lifts(r, f)).sort((a, b) => ROCKETS[a].cost - ROCKETS[b].cost)[0]; },
  calls(f) { // missions régulières demandées par les règles
    const s = this.s, on = this.rules(); if (!this.has(SATS[f])) return false;
    return f === 'plein' ? !!on.own && s.depot < DEPOT : f === 'cargo' ? !!on.supply && !!s.sta.m.coeur && s.sta.sup < 45 : !!on.tour && s.tour >= 2 && this.free().length > 0;
  },
  demands() { // charges prêtes que les règles veulent lancer, par priorité
    const s = this.s, on = this.rules(), due = this.due(), L = [], h = f => s.sats[f] || 0;
    if (on.fly) for (const j of [...s.jobs].sort((a, b) => a.left - b.left)) if (h(j.f) && !L.some(d => d.f === j.f)) L.push({ f: j.f, n: Math.min(h(j.f), due[j.f]), left: j.left });
    for (const f of ['cargo', 'capsule', 'plein']) if (h(f) && this.calls(f)) L.push({ f, n: 1 });
    // les premiers pas sur la Lune et sur Mars restent au joueur ; les satellites promis à un client restent en stock
    if (on.own) for (const f in s.sats) { const n = h(f) - (on.fly ? 0 : due[f] || 0), x = SATS[f]; if (n > 0 && !x.kind && (s.st.sat[f] || !FAR.includes(x.o))) { const d = L.find(d => d.f === f); if (d) d.n = n; else L.push({ f, n }); } }
    return L;
  },
  autoFly() { // au plus un tir par jour ; renvoie ce qui bloque, sinon ''
    const s = this.s, D = this.demands(), mine = s.load, trip = s.pref.trip; if (!D.length) return 'Rien à lancer pour l’instant';
    if (Object.values(mine.sats).some(n => n > 0)) return 'En attente : vous préparez un tir vous-même dans Tir';
    if (s.pad > 0) return `Pas de tir en révision, ${s.pad} j`; if (s.wx === 'orage') return 'Orage, tir reporté'; if (s.wx === 'vent' && !(D[0].left <= 8)) return 'Vent, tir reporté';
    let why = 'Attend une fusée adaptée';
    for (const d of D) for (const r of [...s.rockets].sort((a, b) => ROCKETS[a.id].cap - ROCKETS[b.id].cap)) {
      const R = ROCKETS[r.id], cap = this.reach(r.id, SATS[d.f].o); if (!this.lifts(r.id, d.f)) continue;
      const lack = R.t - s.fuel[R.fuel]; if (lack > 0) { const c = lack * FUEL[R.fuel].buy; if (!this.rules().fuel || !this.can(c) || !this.buyFuel(R.fuel, lack + 1e-6)) { why = `Attend ${Math.ceil(lack)} t de ${R.fuel === 'k' ? 'kérosène' : 'méthane'}`; continue; } this.note(`Livraison express, ${fmt(c)}`); }
      const sats = {}; let room = cap; for (const e of SATS[d.f].kind ? [d] : [d, ...D.filter(e => e !== d && !SATS[e.f].kind && SATS[e.f].o === SATS[d.f].o)]) { const n = Math.min(e.n, Math.floor(room / SATS[e.f].t + 1e-9)); if (n > 0) { sats[e.f] = n; room -= n * SATS[e.f].t; } }
      s.load = { u: r.u, sats, ins: false }; s.pref.trip = 'tour'; if (this.rules().ins && this.can(this.plan().ins)) s.load.ins = true;
      const bad = this.fault(.05); if (bad) s.pad = 2; const o = bad ? null : this.roll(); let out; if (o) { const had = s.money; out = this.land(o); if (this.onfly && !this.off) this.onfly(o, s.money - had); } else why = bad ? `Tir reporté de 2 jours : ${bad.n.toLowerCase()}` : this.plan().e[0]; s.pref.trip = trip; s.load = { u: s.rockets.some(x => x.u === mine.u) ? mine.u : s.rockets[0] ? s.rockets[0].u : 0, sats: {}, ins: mine.ins };
      if (bad) { this.note(why); return why; }
      if (o) { const m = o.win ? `Tir automatique réussi. ${out[0]}` : `Tir automatique raté : ${R.n} perdue`; this.note(m); this.say(m); return ''; }
    }
    return why;
  },
  robot() { // une fois par jour, et à l'activation d'une règle (sans tir)
    const s = this.s, on = this.rules(), buy = (c, k = 1) => this.can(c * k);
    if (on.sign) for (const o of [...s.offers].sort((a, b) => b.pay - a.pay)) {
      if (s.jobs.length >= Math.min(4, this.val('usine'))) break; const r = this.carrier(o.f); if (!r) continue;
      const c = (this.stock('s', o.f) > (this.due()[o.f] || 0) ? 0 : this.quote('s', o.f).cost) + (Object.keys(ROCKETS).some(q => this.lifts(q, o.f) && this.stock('r', q)) ? 0 : this.quote('r', r).cost);
      if (this.can(c - o.pay * .25)) { const m = this.mode().bot; if (m < 1) o.pay = Math.round(o.pay * m); if (this.sign(o.i)) this.note(`Contrat signé avec ${o.who} : ${SATS[o.f].n}`); }
    }
    if (on.repay) { for (const i of Object.keys(s.loans)) if (this.can(LOANS[i].m / 4 * 2) && this.payBack(i)) this.note(`Remboursement : ${LOANS[i].n}`); if (s.debt && this.can(LOAN * 2) && this.repay()) this.note('Remboursement d’emprunt'); }
    const todo = Object.keys(TECHS).filter(t => !s.tech[t] && this.open(t)).sort((a, b) => TECHS[a].c - TECHS[b].c)[0];
    if (on.tech && todo && this.research(todo)) this.note(`Recherche terminée : ${TECHS[todo].n}`);
    if (on.inf && !todo) { const b = Object.keys(BRANCHES).filter(b => this.endless(b)).sort((a, b) => this.infCost(a) - this.infCost(b))[0]; if (b && this.study(b)) this.note(`Recherche sans fin : ${BRANCHES[b].inf}, niveau ${s.inf[b]}`); }
    if (on.maj && !(on.tech && todo)) {
      const L = []; for (const r in ROCKETS) for (const k in UPS) { const c = this.upCost(r, k); if (c && this.has(ROCKETS[r])) L.push([c, () => this.updateRocket(r, k), ROCKETS[r].n]); } for (const f in SATS) if (!SATS[f].kind) { const c = this.satCost(f); if (c && this.has(SATS[f])) L.push([c, () => this.updateSat(f), SATS[f].n]); }
      for (const [c, go, n] of L.sort((a, b) => a[0][0] - b[0][0])) if (s.sci >= c[1] && buy(c[0], 2) && go()) { this.note(`Amélioration : ${n}`); break; }
    }
    if (on.idea) { for (const t in s.tech) if (s.pat[t] === undefined && buy(this.patCost(t)) && this.patent(t)) { this.note(`Brevet déposé : ${TECHS[t].n}`); break; } for (const x of [...s.finds]) if (this.useFind(x.i)) this.note(`Licence accordée : ${x.n}`); }
    if (on.crew) for (const a of s.crew) if (a.st === 'base' && a.lv < 5 && (!a.lv || this.free().length > 1) && buy(this.trainCost(a)) && this.train(a.i)) this.note(`${a.n} part à l’entraînement`);
    if (on.build) { // le moins cher d'abord, en gardant toujours autant que la dépense
      const L = [...Object.keys(BUILD).filter(b => this.has(BUILD[b])).map(b => [BUILD[b].c[s.lvl[b]], () => this.upgrade(b), BUILD[b].n]), ...Object.keys(PARTS).map(p => [PARTS[p].c[s.shop[p]], () => this.shopUp(p), PARTS[p].n])].filter(x => x[0] !== undefined).sort((a, b) => a[0] - b[0]);
      if (L[0] && buy(L[0][0], 2) && L[0][1]()) this.note(`Agrandi : ${L[0][2]}`);
    }
    if (on.col && s.st.sat.mars) { const b = Object.keys(COL).filter(b => COL[b].c[s.col[b]] !== undefined).sort((a, b) => COL[a].c[s.col[a]] - COL[b].c[s.col[b]])[0]; if (b && buy(COL[b].c[s.col[b]], 1.5) && this.settle(b)) this.note(`Mars : ${COL[b].n}`); }
    if (on.ore && s.ore >= 1 && this.orePrice() > 9) { const m = this.sellOre(); if (m) this.note(`Minerais vendus : +${fmt(m)}`); }
    this.series();
  },
  setBot(k) { const b = this.s.bot; if (this.trial('mains')) return; if (k === 'all' || k === 'none') { for (const r in BOT) b.on[r] = k === 'all'; } else b.on[k] = !b.on[k]; if (k !== 'none') this.robot(); },
  keepAt(d) { const b = this.s.bot, i = KEEP.indexOf(b.keep); b.keep = KEEP[Math.max(0, Math.min(KEEP.length - 1, i + d))]; },
  botState(k) { // ce que fait la règle, ou ce qui la retient
    const s = this.s, w = x => ['wait', x], ok = x => ['ok', x], low = c => w(`Attend ${fmt(c + s.bot.keep)} en caisse`); if (!s.bot.on[k]) return ['', '']; if (!this.auto()) return w('Attend la vitesse 1 h, 12 h ou 24 h');
    const fly = () => { const x = this.why; return x === undefined ? ok('Premier contrôle demain') : x ? w(x) : ok('Vient de tirer'); };
    switch (k) {
      case 'sign': return s.jobs.length >= Math.min(4, this.val('usine')) ? ok(`${s.jobs.length} contrat${s.jobs.length > 1 ? 's' : ''} en cours, un par chantier`) : s.offers.length ? w('Offres trop chères à honorer pour l’instant') : ok('Attend une nouvelle offre');
      case 'jobs': { const L = this.wants().filter(x => x[2] < 0); if (!s.jobs.length && !L.length) return ok('Aucun contrat à préparer'); if (!L.length) return ok('Tout est prêt ou en chantier'); if (s.lines.length >= this.val('usine')) return w('Attend un chantier libre'); return low(this.quote(L[0][0], L[0][1]).cost); }
      case 'fly': return s.jobs.length ? fly() : ok('Aucun contrat à livrer');
      case 'own': return this.demands().length ? fly() : ok('Aucun satellite en stock. Réglez la réserve dans Production');
      case 'tour': return !s.tech.equipage ? w('Il faut la recherche « Vols habités »') : !this.free().length ? w('Attend un astronaute disponible') : s.tour < 2 ? ok('Attend 2 touristes') : s.sats.capsule ? fly() : ok('Prépare une capsule');
      case 'supply': return !s.sta.m.coeur ? w('Il faut d’abord une station') : s.sta.sup < 45 ? (s.sats.cargo ? fly() : ok('Prépare un ravitailleur')) : ok(`${Math.floor(s.sta.sup)} jours de vivres`);
      case 'inf': { const b = Object.keys(BRANCHES).filter(b => this.endless(b)).sort((a, b) => this.infCost(a) - this.infCost(b))[0]; return b ? ok(`${BRANCHES[b].inf} : ${Math.floor(s.sci)} sur ${this.infCost(b)}`) : w('Attend qu’une branche de recherche soit terminée'); }
      case 'tech': { const t = Object.keys(TECHS).filter(t => !s.tech[t] && this.open(t)).sort((a, b) => TECHS[a].c - TECHS[b].c)[0]; return t ? ok(`${TECHS[t].n} : ${Math.floor(s.sci)} sur ${TECHS[t].c}`) : ok('Tout est découvert'); }
      case 'ev': return s.ev ? w(`${EVENTS[s.ev.k].n} : réponse demain`) : ok('Attend le prochain événement');
      case 'ore': return s.ore >= 1 ? ok(`${Math.floor(s.ore)} t en stock, cours à ${dec1(this.orePrice())} M$. Vend au-dessus de 9`) : s.st.sat.mineur ? ok('Attend des minerais') : w('Il faut d’abord une foreuse');
      case 'col': return s.st.sat.mars ? ok('Actif') : w('Il faut d’abord un habitat sur Mars');
      case 'crew': return s.crew.length ? ok('Actif') : w('Recrutez d’abord un astronaute');
      case 'repay': return this.owed() > .01 ? ok('Rembourse dès que la caisse le permet') : ok('Aucune dette');
      default: return ok('Actif');
    }
  },

  // --- équipage ---
  free() { return this.s.crew.filter(a => a.st === 'base' && a.lv > 0 && mor(a) >= TIRED).sort((a, b) => b.lv - a.lv); },
  aboard() { return this.s.crew.filter(a => a.st === 'sta'); },
  scout() {
    const s = this.s, pick = a => a[Math.floor(this.rnd() * a.length)], used = [...s.crew, ...s.cand].map(a => a.n);
    while (s.cand.length < 3) { let k = Math.floor(this.rnd() * CREW_NAMES.length), n = ''; const last = pick(CREW_LAST); do n = CREW_NAMES[k++ % CREW_NAMES.length] + ' ' + last; while (used.includes(n)); used.push(n); s.cand.push({ i: s.id++, n, r: pick(Object.keys(ROLES)), tal: pick(Object.keys(TALENTS)), mor: 80 }); }
  },
  hire(i) { const s = this.s, x = s.cand.find(c => c.i === i); if (!x || !s.tech.equipage || s.crew.length >= CREW_MAX || !this.pay(HIRE)) return false; s.cand = s.cand.filter(c => c !== x); s.crew.push({ ...x, lv: 0, fl: 0, st: 'train', left: 8 }); this.scout(); return true; },
  trainCost(a) { return 2 + a.lv * 2; },
  train(i) { const s = this.s, a = s.crew.find(a => a.i === i); if (!a || a.st !== 'base' || a.lv > 4 || !this.pay(this.trainCost(a))) return false; a.st = 'train'; a.left = Math.ceil((8 + a.lv * 3) * (talent(a) === 'vif' ? .5 : 1)); return true; },
  fare(a) { return Math.round((20 + (a ? a.lv : 1) * 3) * (this.on() && this.s.sta.m.hotel ? 1.4 : 1) * (a && talent(a) === 'star' ? 1.25 : 1)); },
  go(team, st, left) { for (const a of team) { a.st = st; a.left = left; } },
  // charge spéciale arrivée à destination
  special(f, o) {
    const s = this.s, x = SATS[f], out = [];
    if (x.kind === 'arche') { s.exo.a++; out.push(s.exo.a > 3 ? 'L’arche est complète : choisissez son étoile dans Orbite > Étoiles' : `Arche : ${s.exo.a} sections sur 4`); }
    if (x.kind === 'mod') { s.sta.m[f] = (s.sta.m[f] || 0) + 1; this.grid(); if (f === 'coeur') s.sta.sup = 90; out.push(`${x.n} amarré à la station`); }
    if (x.kind === 'plein') { s.depot = Math.min(DEPOT, s.depot + 1); out.push(`Dépôt en orbite : ${s.depot} plein${s.depot > 1 ? 's' : ''} sur ${DEPOT}`); }
    if (x.kind === 'cargo') { s.sta.sup = Math.min(270, s.sta.sup + 90); out.push(`Station ravitaillée : ${Math.floor(s.sta.sup)} jours de vivres`); }
    if (x.kind === 'crew') {
      const sta = s.pref.trip === 'sta';
      if (s.pref.trip === 'sos' && s.sos) { // o.dock : 2 parfait, 1 réussi ou automatique, 0 repris par l'ordinateur
        o.sos = 1; const q = s.sos, d = o.dock === undefined ? 1 : o.dock, m = Math.round(q.pay * [.7, 1, 1.5][d]); s.sos = null; s.st.sos = (s.st.sos || 0) + 1; s.money += m; s.sci += 15; s.rep = Math.min(100, s.rep + 4); this.go(o.team, 'vol', 5); s.miss.push({ f, left: 5 });
        out.push(`${SOS[q.k].n} : mission accomplie`, `${['Amarrage terminé par l’ordinateur', 'Amarrage réussi', 'Amarrage parfait'][d]} : +${fmt(m)} et +15 recherche`);
      } else if (sta) { this.go(o.team, 'sta', 60); s.miss.push({ f, left: 4 }); out.push(`${o.team.map(a => a.n).join(', ')} à bord de la station pour 60 jours`); }
      else { s.st.tour = (s.st.tour || 0) + 1; const n = Math.min(2, s.tour), m = this.fare(o.team[0]) * n; s.tour -= n; s.money += m; this.go(o.team, 'vol', 6); s.miss.push({ f, left: 6 }); out.push(`${n} touriste${n > 1 ? 's' : ''} en orbite avec ${o.team[0].n} : +${fmt(m)}`); }
    }
    if (x.kind === 'walk') { const first = s.st.sat.atterr === 1, m = first ? 220 : 120; s.money += m; s.sci += 30; this.go(o.team, 'vol', 12); out.push(`${o.team.map(a => a.n).join(' et ')} marchent sur la Lune`, `Droits télé et échantillons : +${fmt(m)} et +30 recherche`); }
    if (x.kind === 'colon') { s.col.pop += 6; s.money += 110; this.go(o.team, 'vol', 40); out.push(`6 colons de plus sur Mars : ${s.col.pop} habitants`, `Billets vendus : +${fmt(110)}`); }
    return out;
  },

  // --- station : sans vivres elle s'arrête, mais rien n'est perdu ---
  on() { return !!this.s.sta.m.coeur && this.s.sta.sup > 0; },
  staK() { return this.on() ? (1 + .2 * (this.s.sta.m.solaire || 0)) * (1 + .15 * this.aboard().length) : 0; },
  staRev() { return this.s.sta.m.coeur ? (.4 + 2 * this.sum('hotel')) * this.staK() * (this.s.tech.vie4 ? 1.5 : 1) * this.more('vie') : 0; },
  staSci() { return (1.2 * this.sum('labom') + this.aboard().reduce((a, x) => a + (x.r === 'science' ? .15 * x.lv : .05), 0)) * this.staK(); },
  eat() { return 1 - Math.min(.4, this.aboard().reduce((a, x) => a + (x.r === 'inge' ? .06 * x.lv : 0), 0)) - .12 * this.sum('verger'); },
  seats() { return SEATS + 2 * (this.s.sta.m.quai || 0); },

  // --- colonie ---
  cval(b) { return COL[b].v[this.s.col[b]]; },
  colCap() { return Math.min(5 * (this.s.st.sat.mars || 0) + this.cval('dome') + CAVE_HOME * Object.keys(this.s.rov.cave).length, this.cval('serre'), this.cval('energie')); },
  colRev() { return this.s.col.pop * .18 * (1 + this.cval('usinem') / 100 + Math.min(25, this.s.rov.ice) / 100) * (1 + (this.s.tech.vie5 ? .3 : 0) + (this.s.tech.vie6 ? .6 : 0)) * this.more('vie'); },
  settle(b) { const s = this.s, c = COL[b].c[s.col[b]]; if (!s.st.sat.mars || c === undefined || !this.pay(c)) return false; s.col[b]++; return true; },

  // --- classement ---
  score() { const s = this.s, t = s.st; return Math.round(t.ok * 5 + t.contracts * 5 + s.orbit.length * 2 + Object.values(s.sta.m).reduce((a, b) => a + b, 0) * 25 + (t.sat.lune ? 60 : 0) + (t.sat.atterr ? 80 : 0) + (t.sat.mars ? 200 : 0) + (t.sat.mineur ? 150 : 0) + (t.sat.sonde ? 400 : 0) + (t.sat.anneau ? 600 : 0) + (t.arche || 0) * 1000 + s.col.pop * 3 + this.steps() * 60); },
  rivals() { const s = this.s, r = s.riv; return RIVALS.map((x, i) => { const d = (r ? s.day - r.t0 : 0) * this.mode().riv; return { i, own: !!s.own[i], n: x.n, c: x.c, jup: !!r && r.j0 !== undefined && (s.day - r.j0) * this.mode().riv >= x.jup, moon: d >= x.moon, mars: d >= x.mars, p: Math.round((r ? r.b[i] : 0) + d * x.r + (d >= x.moon ? 60 : 0) + (d >= x.mars ? 200 : 0)) }; }); },
  rank() { const p = this.score(); return 1 + this.rivals().filter(r => !r.own && r.p > p).length; },
  poach() { const s = this.s; if (!s.riv || s.day < s.riv.next || s.offers.length >= 5 || !this.pay(POACH)) return false; s.riv.next = s.day + POACH_EVERY; this.offer(1.25); return true; },

  // --- événements ---
  answer(k) {
    const s = this.s, e = s.ev && EVENTS[s.ev.k], o = e && e.o[k]; if (!o || ((o.c || o.C) && !this.pay(this.evCost(o)))) return false;
    s.ev = null; const m = o.f(s, this.rnd(), this.phase(), this.big()); this.say(`${e.n} : ${m}`); return m;
  },
  big() { return Math.round(Math.max(8, this.phase() * 6, Math.min(2500, this.trend() * 4))); }, // une « grosse somme » pour l'entreprise d'aujourd'hui
  later(k, d) { this.s.then.push({ k, day: this.s.day + d }); }, // suite d'un choix, plusieurs semaines après
  happen(k) { const s = this.s, e = EVENTS[k]; s.ev = { k, left: EVENT_LIFE }; s.evl = k; s.evr = [k, ...s.evr].slice(0, 12); if (e.on) e.on(s); if (e.fx && e.a !== 'moteur') s.wx = 'calme'; if (e.fx) s.fx = { k, end: s.day + e.fx }; this.say(`${e.n} : à vous de choisir`); },
  evCost(o) { return o.C ? Math.max(1, Math.round(this.big() * o.C)) : o.c ? Math.round(o.c * (.4 + this.s.goal * .25) * 10) / 10 : 0; },
  phase() { return 1 + Math.floor(this.s.goal / 2); },

  // --- minerais : le cours ondule, rien n'oblige à vendre tout de suite ---
  orePrice(d = this.s.day) { return Math.round(80 * (1 + .3 * Math.sin(d / 11) + .14 * Math.sin(d / 4.3 + 2))) / 10; },
  sellOre() { const s = this.s, n = Math.floor(s.ore); if (n < 1) return 0; const m = Math.round(n * this.orePrice() * 10) / 10; s.ore -= n; s.money += m; return m; },
  // --- bases ---
  move(i) { const s = this.s; if (!SITES[i] || s.site === i) return false; if (!s.sites[i]) { if (!this.pay(SITES[i].c)) return false; s.sites[i] = s.day; } s.site = i; s.pad = Math.max(s.pad, 2); return true; },
  // --- bureau d'études ---
  busy() { return this.stock('r', 'perso') > 0; }, // on ne change pas le plan d'une fusée déjà construite
  plot(k, i) { const s = this.s, x = PLANS[k][i]; if (this.busy() || !x || (x.tech && !s.tech[x.tech]) || s.design[k] === i) return false; s.design[k] = i; s.design.test = 0; return true; },
  benchCost() { return Math.max(2, Math.round(ROCKETS.perso.cost * .15)); },
  bench() { const s = this.s; if (s.design.test > 2 || !s.tech.bureau || !this.pay(this.benchCost())) return null; const ok = this.rnd() < .8; s.sci += ok ? 2 : 5; if (ok) s.design.test++; return { ok }; },

  // --- hors ligne : la base tourne au ralenti ; échéances des contrats gelées, aucune perte sur les comptes courants ---
  away(min) {
    const s = this.s; if (!(min > 0)) return null; const q = s.frac + min / this.dayMin(), d = Math.min(Math.floor(q), this.mode().away); s.frac = q % 1; if (d < 1) return null; // le jour entamé continue
    const a = { m: s.money, ok: s.st.ok, c: s.st.contracts, sci: s.sci, pop: s.col.pop }, say = this.say, L = []; this.off = true; this.say = x => L.push(x);
    try { for (let i = 0; i < d; i++) this.tick(); } finally { this.off = false; this.say = say; }
    return { d, max: d === this.mode().away, m: s.money - a.m, ok: s.st.ok - a.ok, c: s.st.contracts - a.c, sci: s.sci - a.sci, pop: s.col.pop - a.pop, log: L.filter(x => !/^(Tir auto|Satellite prêt|Le labo)/.test(x)).slice(-5) };
  },
  // rappels utiles pendant l'absence : [minutes, titre, texte]
  reminders() {
    const s = this.s, L = [], M = this.dayMin(), at = n => Math.max(1, (n - s.frac) * M); for (const l of s.lines) L.push([at(l.left), 'Usine', `${(l.k === 'r' ? ROCKETS : SATS)[l.id].n} : sortie d’usine`]);
    for (const x of s.fix) if (x.left > 0) L.push([at(x.left), 'Usine', `${ROCKETS[x.id].n} révisée, prête à revoler`]);
    for (const m of s.miss) L.push([at(m.left), 'Retour sur Terre', `${SATS[m.f].n} récupérée avec son équipage`]);
    const j = [...s.jobs].sort((a, b) => a.left - b.left)[0]; if (j && j.left < 25) L.push([180, 'Contrat urgent', `${SATS[j.f].n} pour ${j.who} : il reste ${j.left} jours`]);
    L.push([at(this.mode().away), 'Cap Orbite', 'Votre base a tourné au maximum sans vous. Venez voir les gains.']);
    const out = []; for (const x of L.sort((a, b) => a[0] - b[0])) { const p = out[out.length - 1]; if (p && x[0] - p[0] < 20) { if (p[2].length < 90) p[2] += `. ${x[2]}`; } else out.push(x); }
    return out.slice(0, 5);
  },

  // --- équipe : moral, carrière, ingénieurs ---
  mood(a, d) { a.mor = Math.max(0, Math.min(100, mor(a) + (d < 0 && talent(a) === 'solide' ? d / 2 : d))); },
  diary(a, t) { a.log = [`Jour ${this.s.day} : ${t}`, ...(a.log || [])].slice(0, 5); },
  team() {
    const s = this.s, fun = s.crew.some(a => talent(a) === 'blague' && a.st === 'base') ? 1 : 0;
    for (const a of s.crew) { if (a.st === 'base') { if (mor(a) < 80) this.mood(a, 1.5 + fun); } else if (a.st === 'sta') { if (mor(a) > 30) this.mood(a, -.4); } }
    for (const x of s.staff) if (x.lv < 5) { x.xp += talent(x) === 'vif' ? 2 : 1; if (x.xp >= STAFF_LV * x.lv) { x.xp = 0; x.lv++; this.say(`${x.n} passe au niveau ${x.lv} en ${DOMAINS[x.r].n.toLowerCase()}`); } }
    if (s.st.contracts > 0 && s.staff.length < STAFF_MAX) { const D = Object.keys(DOMAINS).filter(d => !s.staff.some(x => x.r === d)); s.staffc = s.staffc.filter(x => D.includes(x.r)); for (const r of D) if (!s.staffc.some(x => x.r === r)) { const h = Math.floor(this.rnd() * 9973), used = [...s.crew, ...s.cand, ...s.staff, ...s.staffc].map(a => a.n); let k = h, n; do n = `${CREW_NAMES[k % CREW_NAMES.length]} ${CREW_LAST[(k++ + h) % CREW_LAST.length]}`; while (used.includes(n)); s.staffc.push({ i: s.id++, n, r, tal: this.rnd() < .5 ? 'vif' : 'solide', lv: 1, xp: 0 }); } }
  },
  skill(r) { const x = this.s.staff.find(x => x.r === r); return x ? x.lv * DOMAINS[r].v : 0; },
  staffCost() { return 8 + this.s.staff.length * 12; },
  engage(i) { const s = this.s, x = s.staffc.find(c => c.i === i); if (!x || s.staff.length >= STAFF_MAX || !this.pay(this.staffCost())) return false; s.staffc = s.staffc.filter(c => c !== x); s.staff.push(x); return true; },
  partyCost() { return 2 + this.s.crew.length; },
  party() { const s = this.s; if (!s.crew.length || (s.fete || 0) > s.day || !this.pay(this.partyCost())) return false; s.fete = s.day + 15; for (const a of s.crew) this.mood(a, 25); return true; },

  // --- station libre : chaque module a une place, la place change ce qu'il rapporte ---
  placed(f) { return SATS[f].kind === 'arche' ? this.s.exo.a : this.s.sta.m[f] || 0; },
  around(i) { const x = i % SW, y = Math.floor(i / SW); return [x > 0 ? i - 1 : -1, x < SW - 1 ? i + 1 : -1, y > 0 ? i - SW : -1, y < SH - 1 ? i + SW : -1].filter(q => q >= 0); },
  grid() { // remet la grille en accord avec le nombre de modules
    const t = this.s.sta, g = t.g = t.g || {}, c = {}; if (t.m.coeur && g[CORE] !== 'coeur') { delete g[CORE]; g[CORE] = 'coeur'; }
    for (const i in g) { const f = g[i]; if ((c[f] = (c[f] || 0) + 1) > (t.m[f] || 0)) { delete g[i]; c[f]--; } }
    for (const f of MODS) while ((c[f] || 0) < (t.m[f] || 0)) { const i = this.slot(f); if (i < 0) break; g[i] = f; c[f] = (c[f] || 0) + 1; }
    return g;
  },
  slot(f) { // meilleure place libre, contre un module déjà posé
    const g = this.s.sta.g || {}; let best = -1, top = -1e9; if (f === 'coeur') return CORE;
    for (let i = 0; i < SW * SH; i++) if (!g[i] && i !== CORE && (this.around(i).some(q => g[q]) || !Object.keys(g).length)) { g[i] = f; const v = this.worth(g) - Math.abs(i % SW - 2) * .01 - Math.abs(Math.floor(i / SW) - 1) * .01; delete g[i]; if (v > top) { top = v; best = i; } }
    return best;
  },
  worth(g) { let v = 0; for (const i in g) v += this.fit(g, +i) * ({ hotel: 2, labom: 2, verger: .5 }[g[i]] || 0); return v; },
  fit(g, i) { // multiplicateur d'un module à sa place
    const f = g[i], n = k => this.around(i).filter(q => g[q] === k).length;
    if (f === 'labom') return Math.max(.7, 1 + .25 * Math.min(2, n('solaire')) - .15 * n('hotel'));
    if (f === 'hotel') return 1 + (i >= SW * (SH - 1) ? .3 : 0) + .2 * n('verger');
    if (f === 'verger') return n('solaire') ? 1.5 : 1;
    return 1;
  },
  sum(f) { if (!this.s.sta.m[f]) return 0; const g = this.grid(); let v = 0; for (const i in g) if (g[i] === f) v += this.fit(g, +i); return v; },
  linked(g) { const all = Object.keys(g).map(Number), seen = new Set([CORE]), Q = [CORE]; while (Q.length) for (const q of this.around(Q.pop())) if (g[q] && !seen.has(q)) { seen.add(q); Q.push(q); } return seen.size === all.length; },
  shift(a, b) { // déplace ou échange ; tout doit rester relié au module central
    const g = this.grid(); if (a === b || !g[a] || a === CORE || b === CORE || !(b >= 0 && b < SW * SH)) return false;
    const n = { ...g }; n[b] = g[a]; if (g[b]) n[a] = g[b]; else delete n[a]; if (!this.linked(n)) return false; this.s.sta.g = n; return true;
  },

  // --- rover : r = { land, s: échantillons, ice: glace, cave, m: mètres } ---
  rovReady() { return !!this.s.st.sat.mars && this.s.day >= this.s.rov.at; },
  rovOpen(l) { return !!LANDS[l] && this.s.rov.n >= LANDS[l].need; },
  rover(r) {
    const s = this.s, v = s.rov; if (!this.rovReady() || !this.rovOpen(r.land)) return null;
    const n = Math.max(0, Math.min(14, r.s | 0)), ice = Math.max(0, Math.min(10, r.ice | 0)), out = [], old = this.colRev(); v.n++; v.at = s.day + ROV_WAIT; const sci = n * 5, m = n * 4 + ice * 6; s.sci += sci; s.money += m; v.ice += ice;
    out.push(`${n} échantillon${n > 1 ? 's' : ''}${ice ? ` et ${ice} bloc${ice > 1 ? 's' : ''} de glace` : ''} : +${fmt(m)} et +${sci} recherche`);
    if (r.cave && !v.cave[r.land]) { v.cave[r.land] = s.day; s.money += 120; s.sci += 60; out.push(`Grotte découverte : ${CAVE_HOME} logements de plus sur Mars, +${fmt(120)} et +60 recherche`); }
    if (ice && this.colRev() > old) out.push(`L’eau aide la colonie : +${Math.min(25, v.ice)} % de revenus au total`);
    if (r.m > (v.best[r.land] || 0)) { if (v.best[r.land]) out.push(`Nouveau record : ${Math.round(r.m)} m`); v.best[r.land] = Math.round(r.m); }
    for (const l in LANDS) if (LANDS[l].need === v.n) out.push(`Nouveau terrain : ${LANDS[l].n}`); return out;
  },

  // --- missions à piloter ---
  stars(k) { const p = (this.s.pil || {})[k]; return p ? p.st : 0; },
  pilWait(k) { const p = this.s.pil[k]; return p ? Math.max(0, p.at - this.s.day) : 0; },
  pilReady(k) { return !!PILOT[k] && !!this.s.st.sat[k] && !this.pilWait(k); },
  pilot(k, score) { // rien à perdre : un vol raté rapporte seulement moins
    if (!this.pilReady(k)) return null; const s = this.s, P = PILOT[k], v = Math.max(0, Math.round(+score || 0)), n = P.u.filter(u => v >= u).length, p = s.pil[k] = s.pil[k] || { st: 0, best: 0, n: 0, at: 0 }, out = [];
    const sci = 20 + 30 * n, m = Math.round(this.big() * .08 * (n + 1)); p.n++; p.at = s.day + PILOT_WAIT; s.sci += sci; s.money += m; out.push(`+${fmt(m)} et +${sci} recherche`);
    if (n > p.st) { p.st = n; out.push(`${n} étoile${n > 1 ? 's' : ''} : +${n * 10} % de revenus ici, pour toujours`); } if (v > p.best) { if (p.best && P.m) out.push(`Nouveau record : ${v} ${P.m}`); p.best = v; } return { n, out };
  },
  // --- la Cité : tout y suit la vraie heure, jeu ouvert, en pause ou fermé ---
  cityOpen() { return this.s.st.ok > 1 || this.s.city.n > 0; },
  quarter(i) { const k = i - CITY.length; return k < 0 ? CITY[i] : [k % 2 ? 'vaff' : 'vhab', `Nouveau quartier n° ${k + 1}`, 720, Math.round(20000 * (1 + .35 * k)), Math.round(3000 * (1 + .2 * k)), 25, 6000, 'La ville s’étend vers les collines.']; },
  cityCap() { let a = 0; for (let i = 0; i < this.s.city.n; i++) a += this.quarter(i)[6]; return a; },
  cityRev() { const s = this.s, cap = this.cityCap(); if (!cap) return 0; let a = 0; for (let i = 0; i < s.city.n; i++) a += this.quarter(i)[5]; return a * (.4 + .6 * Math.min(1, s.city.pop / cap)); },
  cityLeft(now = Date.now()) { const c = this.s.city; return c.end ? Math.max(0, Math.min(c.dur, c.end - now)) : 0; }, // en millisecondes
  cityDone(now) { const c = this.s.city; return c.end ? 1 - this.cityLeft(now) / c.dur : 0; },
  cityGo(now = Date.now()) { const s = this.s, c = s.city, q = this.quarter(c.n); if (!this.cityOpen() || c.end || s.sci < q[4] || !this.pay(q[3])) return false; s.sci -= q[4]; c.dur = q[2] * 6e4; c.end = now + c.dur; c.fast = 0; return true; },
  cityFast(now = Date.now()) { const c = this.s.city, L = this.cityLeft(now), p = this.cityDone(now); if (!c.end || c.fast || L < 6e4 || !this.pay(Math.round(this.quarter(c.n)[3] * .4))) return false; c.fast = 1; c.dur = L / 2 / (1 - p); c.end = now + L / 2; return true; }, // équipe de nuit : la moitié du temps qui reste
  cityTick(now = Date.now()) { // renvoie le numéro du chantier qui vient de finir
    const c = this.s.city; let out = null; const grow = to => { const dt = Math.max(0, to - (c.at || to)), cap = this.cityCap(); c.pop += (cap - c.pop) * (1 - Math.exp(-dt / 216e5)); c.at = Math.max(to, c.at > now ? 0 : c.at); };
    if (c.end && c.end - now > c.dur) c.end = now + c.dur; // horloge du téléphone reculée
    if (c.end && now >= c.end) { grow(c.end); c.end = 0; c.fast = 0; out = c.n++; } grow(now); return out;
  },
  fete(d = new Date()) { const z = n => String(n).padStart(2, '0'), f = FETES[`${z(d.getMonth() + 1)}-${z(d.getDate())}`]; return f ? { n: f[0], d: f[1], ok: this.s.fete === this.iso(d) } : null; },
  feteGift(d = new Date()) { const f = this.fete(d); if (!f || f.ok) return null; const m = Math.round(this.big() * .3); this.s.fete = this.iso(d); this.s.money += m; this.s.sci += 30; return { ...f, m, sci: 30 }; },

  span(ms) { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h ? `${h}\u00a0h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m}\u00a0min`; },

  // --- nouvelle carrière ---
  trial(k) { const l = this.s.leg; return l.ch === k && !l.ok; },
  legacy() { const l = this.s.leg; return 1 + .25 * l.n + .1 * l.c; },
  canCareer() { const s = this.s; return (s.st.arche || 0) > 0 || s.goal >= GOALS.findIndex(g => g.n === 'Entrez en bourse'); },
  career(ch) { if (!this.canCareer() || !(ch in TRIALS)) return false; const o = this.s, s = this.s = this.fresh(o.mode); s.leg = { n: o.leg.n + 1, c: o.leg.c, ch, ok: 0 }; s.money += 200 * s.leg.n; s.ach = { ...o.ach }; s.brand = { ...o.brand }; s.pref = { ...o.pref, trip: 'tour' }; s.cine = o.cine; s.week = { ...o.week }; s.tuto = -1; return true; },
  proof() { const s = this.s, l = s.leg; if (l.ch && !l.ok && s.st.sat.mars > 0) { l.ok = 1; l.c++; this.say(`Défi « ${TRIALS[l.ch].n} » réussi : +10 % de revenus pour toujours, et la contrainte disparaît`); } },

  // --- défi de la semaine : les semaines commencent le lundi, à l'heure universelle ---
  week(now = Date.now()) { const d = Math.floor(now / 864e5), k = Math.floor((d + 3) / 7), th = new Date((k * 7) * 864e5), y0 = Date.UTC(th.getUTCFullYear(), 0, 1), s = this.s; if (s.week.k !== k) s.week = { k, best: 0, t: 0 }; return { k, no: 1 + Math.floor((+th - y0) / 6048e5), g: Object.keys(WEEK)[k % 4], seed: 1 + k * 7919 % 991, left: 7 - (d + 3) % 7 }; },
  weekRun(v) { const s = this.s, w = (this.week(), s.week), n = Math.max(0, Math.min(1000, Math.round(+v || 0))), t = WEEK_T.filter(x => n >= x).length, out = { v: n, t, up: n > w.best, m: 0, sci: 0 }; if (out.up) w.best = n; if (t > w.t) { out.m = Math.round(this.big() * .3) * (t - w.t); out.sci = 40 * (t - w.t); s.money += out.m; s.sci += out.sci; w.t = t; } return out; },

  // --- site de visite ---
  campOpen() { return this.s.lvl.visite > 0; },
  campAt(k) { const g = this.s.camp.g; const i = Object.keys(g).find(i => g[i].k === k); return i === undefined ? -1 : +i; },
  campLikes(i) { const g = this.s.camp.g, x = g[i]; if (!x) return 0; const c = i % 4, near = [i - 4, i + 4, c > 0 ? i - 1 : -1, c < 3 ? i + 1 : -1]; return near.filter(j => g[j] && CAMPUS[x.k].like.includes(g[j].k)).length; },
  campGain(i) { const x = this.s.camp.g[i]; return x ? CAMPUS[x.k].v * CAMP_LV[x.lv] * (1 + .25 * this.campLikes(i)) : 0; },
  campRev() { return this.campOpen() ? Object.keys(this.s.camp.g).reduce((a, i) => a + this.campGain(+i), 0) * this.spot().vis : 0; },
  campCost(k) { const i = this.campAt(k), lv = i < 0 ? 0 : this.s.camp.g[i].lv; return lv > 4 ? 0 : Math.round(CAMPUS[k].c * CAMP_K ** lv); },
  campBuild(k, i) { const g = this.s.camp.g, at = this.campAt(k), c = this.campCost(k); if (!this.campOpen() || !c || at < 0 && (g[i] || !(i >= 0 && i < 8)) || !this.pay(c)) return false; if (at < 0) g[i] = { k, lv: 1 }; else g[at].lv++; return true; },
  campMove(a, b) { const g = this.s.camp.g; if (a === b || !g[a] || !(b >= 0 && b < 8)) return false; const x = g[b]; g[b] = g[a]; if (x) g[a] = x; else delete g[a]; return true; },

  // --- patrons rivaux : relations, défis, alliances, clients disputés. On n'y perd jamais d'argent sans l'avoir choisi ---
  pact(i) { const a = this.s.boss.ally; return !!a && a.r === i; },
  bond(i, d) { const b = this.s.boss; b.rel[i] = Math.max(-100, Math.min(100, b.rel[i] + d)); },
  prize() { return Math.round(this.big() * .6); },
  patrons() {
    const s = this.s, b = s.boss; if (this.off || !s.riv) return; if (b.ask && (s.own[b.ask.r] || --b.ask.left <= 0)) { if (b.ask.k === 'raid') this.bossNo(); else b.ask = null; } if (b.ally && (s.own[b.ally.r] || --b.ally.left <= 0)) { this.say(`Fin de l’alliance avec ${RIVALS[b.ally.r].n}`); b.ally = null; }
    const u = b.duel; if (u) { const D = DUELS[u.k], p = D[3](s) - u.b, r = Math.floor(D[1] * Math.min(1, (s.day - u.d) / u.end)); u.me = Math.min(D[1], p); u.him = r;
      if (p >= D[1]) { const m = this.prize(); s.money += m; b.won++; this.bond(u.r, 10); b.duel = null; this.say(`Défi gagné contre ${BOSS[u.r].n} : +${fmt(m)}`); } else if (r >= D[1] || s.own[u.r]) { this.bond(u.r, 5); b.duel = null; this.say(`${BOSS[u.r].n} gagne le défi. Vous ne perdez rien`); } }
    if (!b.next) b.next = s.day + 12; if (s.day < b.next || b.ask) return; b.next = s.day + 20 + Math.floor(this.rnd() * 12); const R = [0, 1, 2].filter(i => !s.own[i]); if (!R.length) return; const i = R[Math.floor(this.rnd() * R.length)], want = this.rnd() < .6 ? BOSS[i].like : ['duel', 'raid', 'ally'][Math.floor(this.rnd() * 3)];
    if (want === 'raid' && s.offers.length) { const o = [...s.offers].sort((a, c) => c.pay - a.pay)[0]; o.ttl = Math.max(o.ttl, 10); b.ask = { k: 'raid', r: i, o: o.i, who: o.who, pay: o.pay, left: 8 }; } else if (want === 'ally' && !b.ally && b.rel[i] >= 10) b.ask = { k: 'ally', r: i, left: 12 };
    else if (!b.duel) { const D = Object.keys(DUELS).filter(k => DUELS[k][4](s)); b.ask = { k: 'duel', r: i, g: D[Math.floor(this.rnd() * D.length)], left: 12 }; }
    if (b.ask) this.say(`${BOSS[i].n} vous appelle : voyez Rivaux`);
  },
  raidCost() { const a = this.s.boss.ask; return a && a.k === 'raid' ? Math.max(1, Math.round(a.pay * .08)) : 0; },
  bossYes() {
    const s = this.s, b = s.boss, a = b.ask; if (!a) return ''; const x = BOSS[a.r];
    if (a.k === 'duel') { const D = DUELS[a.g]; b.duel = { r: a.r, k: a.g, b: D[3](s), d: s.day, end: Math.round(D[2] * (.75 + this.rnd() * .4)), me: 0, him: 0 }; b.ask = null; return 'Défi accepté : à vous de jouer'; }
    if (a.k === 'ally') { b.ally = { r: a.r, left: ALLY_DAYS }; b.pacts++; this.bond(a.r, 10); b.ask = null; return `Alliance signée : ${x.al}`; }
    if (!this.pay(this.raidCost())) return ''; b.ask = null; this.bond(a.r, -5); return `${a.who} reste avec vous`;
  },
  bossNo() { // laisser partir un client rapproche ; refuser un défi fâche un peu
    const s = this.s, b = s.boss, a = b.ask; if (!a) return ''; b.ask = null; if (a.k === 'raid') { s.offers = s.offers.filter(o => o.i !== a.o); this.bond(a.r, 8); this.say(`${a.who} signe avec ${RIVALS[a.r].n}`); return 'Vous laissez ce client partir'; } this.bond(a.r, a.k === 'duel' ? -4 : -2); return 'Refus envoyé, sans rancune';
  },
  bossDare() { // répondre par une meilleure offre : une chance sur deux
    const s = this.s, b = s.boss, a = b.ask; if (!a || a.k !== 'raid') return null; b.ask = null; this.bond(a.r, -10); const o = s.offers.find(o => o.i === a.o), ok = this.rnd() < .55; if (ok && o) o.pay = Math.round(o.pay * 1.15); else s.offers = s.offers.filter(x => x !== o); return ok;
  },
  invCost() { return Math.max(5, Math.round(this.big() * .1)); },
  invite(i) { const s = this.s, b = s.boss; if (s.own[i] || b.inv[i] > s.day || !this.pay(this.invCost())) return false; b.inv[i] = s.day + INVITE; this.bond(i, i === 2 ? 20 : 14); return true; },
  unite(i) { const s = this.s, b = s.boss; if (s.own[i] || b.ally || b.rel[i] < FRIEND) return false; b.ally = { r: i, left: ALLY_DAYS }; b.pacts++; return true; },

  // --- à faire maintenant : ce qui attend une décision, du plus pressé au moins pressé ; ce que le mode automatique fait déjà n'y est pas ---
  todo() {
    const s = this.s, on = this.rules(), L = [], add = (go, a, t, d) => L.push({ go, a, t, d }), pl = (n, x) => `${n} ${x}${n > 1 ? 's' : ''}`, ready = Object.values(s.sats).some(n => n > 0);
    if (s.ev) add('base:jeu', EVENTS[s.ev.k].a, EVENTS[s.ev.k].n, `Votre réponse est attendue sous ${s.ev.left} j`);
    if (s.sos) add('base:jeu', 'capsule', SOS[s.sos.k].n, `Appel au secours, il reste ${s.sos.left} j`);
    if (s.boss.ask) add('base:riv:ask', 'visage' + BOSS[s.boss.ask.r].f, `${BOSS[s.boss.ask.r].n} attend votre réponse`, { duel: 'Un défi', ally: 'Une alliance', raid: 'Un client disputé' }[s.boss.ask.k] + `, encore ${s.boss.ask.left}\u00a0j`);
    { const f = this.fete(), q = this.quarter(s.city.n); if (f && !f.ok) add('base:jeu:fete', 'plein', `Aujourd’hui : ${f.n}`, 'Un cadeau vous attend dans Mission'); if (this.cityOpen() && !s.city.end && s.money >= q[3] && s.sci >= q[4]) add('base:cit', q[0], 'La Cité attend un chantier', `${q[1]}, ${this.span(q[2] * 6e4)}`); }
    if (s.money < 0) add('base:fin', 'telecom', 'La caisse est dans le rouge', 'Un prêt ou un brevet peut aider');
    if (s.story.k) add('base:jeu', 'mars', 'Une histoire vous attend', 'Un choix à faire dans Mission');
    if (s.bid) add('base:jeu', s.bid.f, 'Une enchère est ouverte', `${SATS[s.bid.f].n}, encore ${s.bid.left} j`);
    for (const j of s.jobs) if (j.left < 20 && !s.sats[j.f] && !s.lines.some(l => l.id === j.f)) add('usine:ch', j.f, `${SATS[j.f].n} à fabriquer`, `Contrat pour ${j.who}, encore ${j.left} j`);
    if (s.sta.m.coeur && s.sta.sup < 20) add('orbite:sta', 'cargo', 'La station manque de vivres', `Il en reste pour ${Math.max(0, Math.floor(s.sta.sup))} j`);
    if (s.exo.hello || s.exo.ready) add('orbite:exo', 'oeil4', s.exo.hello ? 'Un message est arrivé d’une autre étoile' : 'Les télescopes ont trouvé quelque chose', 'À voir dans Étoiles');
    if (s.rockets.length && ready && s.pad <= 0 && !on.own) add('tir', Object.keys(s.sats).find(k => s.sats[k] > 0), 'Une fusée peut partir', `${pl(Object.values(s.sats).reduce((a, b) => a + b, 0), 'satellite')} en stock`);
    if (!s.lines.length) add('usine:ch', 'cargo', 'L’usine est à l’arrêt', 'Aucun chantier en cours');
    if (s.offers.length && !s.jobs.length && !on.sign) add('base:jeu', s.offers[0].f, `${pl(s.offers.length, 'contrat')} à signer`, 'Une avance est versée tout de suite');
    const T = Object.keys(TECHS).filter(i => !s.tech[i] && this.open(i) && s.sci >= TECHS[i].c).sort((a, b) => TECHS[a].c - TECHS[b].c); if (T.length && !on.tech) add('labo:tech', 'sonde', T.length > 1 ? `${T.length} recherches possibles` : 'Une recherche possible', TECHS[T[0]].n);
    const B = Object.keys(BRANCHES).filter(b => this.endless(b) && s.sci >= this.infCost(b)); if (B.length && !on.inf) add('labo:tech', 'sonde', 'Recherche sans fin', BRANCHES[B[0]].inf);
    const G2 = Object.keys(PROJ).filter(k => { const c = this.projCost(k); return c && this.projOpen(k) && !(s.gp[k] || {}).left && s.money >= c[0] && s.sci >= c[1]; }); if (G2.length) add('labo:gp', { oeil: 'oeil4', ville: 'bulle', asc: 'port', ess: 'essaim' }[G2[0]], G2.length > 1 ? `${G2.length} grands projets peuvent avancer` : PROJ[G2[0]].n, G2.length > 1 ? G2.map(k => PROJ[k].n).join(', ') : 'La prochaine étape peut commencer');
    const V = Object.keys(PILOT).filter(k => this.pilReady(k)); if (V.length) add('orbite:col:pil', V[0], V.length > 1 ? `${V.length} missions à piloter` : PILOT[V[0]].n, V.length > 1 ? 'À vous les commandes : ' + V.map(k => ({ cite: 'Lune', venus: 'Vénus', titanm: 'Titan' }[k])).join(', ') : `Une mission à piloter, ${this.stars(V[0])} étoile${this.stars(V[0]) > 1 ? 's' : ''} sur 3`);
    this.week(); if (!s.week.best && s.st.ok > 1) add('base:jeu:sem', 'capsule', 'Défi de la semaine', WEEK[this.week().g]);
    if (this.rovReady()) add('orbite:col:rov', 'rover', 'Rover martien', 'La batterie est pleine');
    if (s.crew.some(a => a.st === 'base' && !a.lv) && !on.crew) add('orbite:crew', 'capsule', 'Des astronautes à entraîner', s.crew.filter(a => a.st === 'base' && !a.lv).map(a => a.n.split(' ')[0]).join(', '));
    if (s.finds.length && !on.idea) add('base:fin', 'meteo', `${pl(s.finds.length, 'invention')} du labo`, 'À vendre ou à louer');
    if (this.campOpen()) { const k = Object.keys(CAMPUS).filter(k => this.campAt(k) < 0).find(k => s.money >= CAMPUS[k].c * 4); if (k) add('base:mus', k, 'Un terrain libre sur le site de visite', `${CAMPUS[k].n} : ${fmt(CAMPUS[k].c)}`); }
    if (!s.bourse.on && this.canList()) add('base:bou', 'telecom', 'Votre entreprise peut entrer en bourse', 'Vous gardez toujours la majorité');
    return L;
  },
  soon() { // ce qui arrive tout seul
    const s = this.s, L = s.lines.map(l => [Math.ceil(l.left), (l.k === 'r' ? ROCKETS : SATS)[l.id].n, 'sortie d’usine']); for (const k in s.gp) if (s.gp[k].left) L.push([s.gp[k].left, PROJ[k].n, 'fin de l’étape']); for (const k in PILOT) if (this.pilWait(k)) L.push([this.pilWait(k), PILOT[k].n, 'nouveau départ']);
    return L.sort((a, b) => a[0] - b[0]).slice(0, 5);
  },

  // --- rivaux : enchères et rachats ---
  auction() {
    const s = this.s, R = this.rivals().filter(r => !r.own), ids = Object.keys(SATS).filter(i => !SATS[i].kind && !DEEP.includes(SATS[i].o) && this.has(SATS[i]) && this.carrier(i)); if (!R.length || !ids.length || s.bid) return false;
    const f = ids[Math.floor(Math.sqrt(this.rnd()) * ids.length)], q = ROCKETS[this.carrier(f)], c = SATS[f].cost + q.cost + q.t * FUEL[q.fuel].buy;
    s.bid = { f, who: CLIENTS[Math.floor(this.rnd() * CLIENTS.length)], riv: R[Math.floor(this.rnd() * R.length)].i, c: Math.round(c), p: Math.round(c * 2.6 * this.mode().pay), floor: c * (1 + this.rnd() * .8), left: 9, n: 0 }; this.say('Enchère ouverte : voyez Mission'); return true;
  },
  bidNext() { return this.s.bid ? Math.round(this.s.bid.p * .92) : 0; },
  bidOk() { const s = this.s, b = s.bid; return !!b && s.jobs.length < 4 && this.bidNext() >= b.c * 1.15; },
  bidDown() { // le moins cher l'emporte ; renvoie 'won' ou 'over' (le rival a encore baissé)
    const s = this.s, b = s.bid; if (!this.bidOk()) return false; const p = this.bidNext(); b.n++;
    if (p * .96 >= b.floor) { b.p = Math.round(p * .96); return 'over'; }
    const adv = Math.round(p * .25), d = SATS[b.f].days + 90; s.jobs.push({ i: s.id++, f: b.f, who: b.who, pay: p - adv, adv, left: d }); s.money += adv; s.st.bids = (s.st.bids || 0) + 1; s.st.signed = (s.st.signed || 0) + 1; s.bid = null; return 'won';
  },
  bidOut() { const s = this.s, b = s.bid; if (!b) return; if (s.riv) s.riv.b[b.riv] += 12; s.bid = null; this.say(`${RIVALS[b.riv].n} remporte l’enchère`); },
  price(i) { return Math.round((400 + this.rivals()[i].p * 1.5) / 10) * 10; },
  buyRival(i) { const s = this.s, r = this.rivals()[i]; if (!r || r.own || this.score() <= r.p) return false; const c = this.price(i); if (!this.pay(c)) return false; s.own[i] = { d: s.day, rev: Math.round(c * .8) / 100 }; if (s.bid && s.bid.riv === i) s.bid = null; return true; },
  ownRev() { return Object.values(this.s.own).reduce((a, x) => a + x.rev, 0) + 25 * (this.s.st.arche || 0); },

  // --- histoires ---
  luck(o) { const best = o.role ? Math.max(0, ...this.s.crew.filter(a => a.r === o.role).map(a => a.lv)) : 0; return Math.min(1, o.p + best * .05); },
  tell(i) {
    const s = this.s, k = s.story.k, o = k && STORIES[k].o[i]; if (!o) return null; const win = this.rnd() < this.luck(o), [t, m, sci, rep] = win ? o.ok : o.ko, q = this.phase();
    s.story.k = ''; s.story.done[k] = s.day; s.story.next = s.day + STORY_EVERY; s.money += m * q; s.sci += sci * 2; s.rep = Math.min(100, s.rep + rep); return { k, win, t, m: m * q, sci: sci * 2, rep };
  },

  // --- défi du jour (vraie date) ---
  iso(d) { const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }, today() { return this.iso(new Date()); },
  daily() {
    const s = this.s, t = this.today(); let x = s.daily;
    if (!x || x.d !== t) {
      const L = Object.keys(DAILY).filter(k => DAILY[k][3](s) && (!x || k !== x.k)); let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 100003; const k = L[h % L.length], [y, m, d] = t.split('-').map(Number), e = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
      x = s.daily = { d: t, k, from: DAILY[k][2](s), ok: false, last: x ? x.last : '', run: x && x.last === e ? x.run : 0 };
    }
    if (!x.ok && this.dayGot() >= DAILY[x.k][1]) { const [m, q] = this.dayPay(); x.ok = true; x.run++; x.last = x.d; s.st.best = Math.max(s.st.best || 0, x.run); s.money += m; s.sci += q; this.say(`Défi du jour réussi : +${fmt(m)} et +${q} recherche`); }
    return x;
  },
  dayGot() { const x = this.s.daily; return Math.max(0, DAILY[x.k][2](this.s) - x.from); },
  dayPay() { const x = this.s.daily, k = 1 + Math.min(10, x.ok ? x.run - 1 : x.run) * .1; return [Math.round(6 * this.phase() * k), Math.round(8 * k)]; },

  // --- étoiles ---
  scopes() { return active(this.s, 'science'); },
  scan() { const s = this.s, e = s.exo; if (!this.scopes() || e.scan || e.ready || s.sci < SCAN) return false; s.sci -= SCAN; e.scan = Math.max(4, 14 - 2 * this.scopes()); if (this.built('oeil')) e.scan = Math.ceil(e.scan / 2); return true; },
  found() { // l'étoile a été repérée par le joueur
    const s = this.s, e = s.exo; if (!e.ready) return null; e.ready = 0; const n = e.L.length, [ty, k, b] = EXO_T[Math.floor(this.rnd() * EXO_T.length)], hab = Math.round(Math.max(12, Math.min(98, 30 + b + n * 6 + this.scopes() * 2 + this.rnd() * 30)));
    const w = { i: s.id++, n: `${EXO_N[n % EXO_N.length]}${n >= EXO_N.length ? ' ' + (Math.floor(n / EXO_N.length) + 1) : ''}`, ty, k, hab, al: Math.round(4 + this.rnd() * 60) }; e.L.push(w); s.sci += 20; return w;
  },
  sail(i) { const e = this.s.exo, w = e.L.find(w => w.i === i); if (!w || e.a < 4 || e.go || w.home || w.hab < HAB) return false; e.a -= 4; e.go = { w: i, left: SAIL }; return true; },
  sky() {
    const e = this.s.exo; if (e.scan && --e.scan <= 0) { e.scan = 0; e.ready = 1; this.say('Le télescope a une étoile à vous montrer'); }
    if (e.go && --e.go.left <= 0) { const w = e.L.find(w => w.i === e.go.w); e.go = null; w.home = this.s.day; e.hello = w.i; this.s.st.arche = (this.s.st.arche || 0) + 1; this.say(`L’arche est arrivée : ${w.n} est habitée`); }
  },

  // --- chaque jour ---
  world() {
    const s = this.s; this.factory(); this.robot(); if (['fly', 'own', 'tour', 'supply'].some(k => this.rules()[k])) this.why = this.autoFly();
    if (!s.riv) { const p = s.day > 60 ? this.score() : 0; s.riv = { t0: s.day, b: [p * .6, p * .8, p * 1.05], next: 0, moon: s.st.sat.lune ? 'vous' : '', mars: s.st.sat.mars ? 'vous' : '' }; }
    for (const [k, w, m] of [['moon', 'lune', 120], ['mars', 'mars', 300]]) if (!s.riv[k]) {
      if (s.st.sat[w]) { s.riv[k] = 'vous'; s.money += m; this.say(`Vous arrivez sur ${w === 'lune' ? 'la Lune' : 'Mars'} avant vos rivaux : +${fmt(m)}`); }
      else { const r = this.rivals().find(r => !r.own && r[k]); if (r) { s.riv[k] = r.n; this.say(`${r.n} se pose sur ${w === 'lune' ? 'la Lune' : 'Mars'} avant vous`); } }
    }
    if (s.riv.mars && s.riv.j0 === undefined) { s.riv.j0 = s.day; s.riv.jup = s.st.sat.sonde ? 'vous' : ''; if (!s.riv.jup) this.say('Nouvelle course : qui atteindra Jupiter en premier ?'); }
    else if (s.riv.mars && !s.riv.jup) { if (s.st.sat.sonde) { s.riv.jup = 'vous'; s.money += JUP_WIN; this.say(`Vous atteignez Jupiter avant vos rivaux : +${fmt(JUP_WIN)}`); } else { const r = this.rivals().find(r => !r.own && r.jup); if (r) { s.riv.jup = r.n; this.say(`${r.n} atteint Jupiter en premier`); } } }
    this.team(); this.sky(); this.patrons(); this.proof();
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
    const ore = s.orbit.reduce((a, o) => a + (SATS[o.f].ore || 0) * this.boost(o.f), 0); if (ore) { s.ore += ore; s.st.ore = (s.st.ore || 0) + ore; }
    this.works(); this.market(); if (s.fx && s.day >= s.fx.end) s.fx = null;
    if (this.off) return; // hors ligne : ni événement, ni appel à l'aide
    if (s.bid) { if (--s.bid.left <= 0) this.bidOut(); } else if (s.st.contracts >= 2 && s.day % 17 === 9) this.auction();
    if (!s.story.k && s.day >= s.story.next) { const k = Object.keys(STORIES).find(k => !s.story.done[k] && STORIES[k].when(s)); if (k) { s.story.k = k; this.say(`Une histoire commence : ${STORIES[k].n}`); } }
    if (s.sos) { if (--s.sos.left <= 0) { s.sos = null; this.say('Une autre agence a répondu à l’appel à l’aide'); } }
    else if (s.tech.equipage && s.st.sat.capsule && s.day % SOS_EVERY === 31) { const k = this.rnd() < .5 ? 'panne' : 'fuite'; s.sos = { k, left: SOS_LIFE, pay: Math.round((SOS[k].m + this.phase() * 14) * this.mode().pay) }; this.say(`${SOS[k].n} : voyez Mission`); }
    if (s.ev) { if (--s.ev.left <= 0) this.answer(EVENTS[s.ev.k].o.length - 1); }
    else { const q = s.then.findIndex(x => x.day <= s.day); if (q >= 0) this.happen(s.then.splice(q, 1)[0].k);
      else if (s.day % EVENT_EVERY === 10) { const L = Object.keys(EVENTS).filter(k => !EVENTS[k].seq && k !== s.evl && (!EVENTS[k].ok || EVENTS[k].ok(s))), N = L.filter(k => !s.evr.includes(k)), P = N.length ? N : L; this.happen(P[Math.floor(this.rnd() * P.length) % P.length]); } }
    if (s.ev && this.rules().ev) { const o = EVENTS[s.ev.k].o, n = o.length - 1, k = ['soleil', 'debris', 'fuite'].includes(s.ev.k) && s.money >= this.evCost(o[0]) ? 0 : n, e = EVENTS[s.ev.k].n, m = this.answer(k); if (m) this.note(`${e} : ${m}`); }
  },
});
Object.assign(G, {
  // --- bourse ---
  chance3(k, d) { const x = Math.sin(d * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); },
  wave(k, d) { let a = 0; for (const [z, w] of [[46, .3], [13, .16], [4, .07]]) { const q = d / z, i = Math.floor(q), f = q - i, e = f * f * (3 - 2 * f); a += (this.chance3(k * 7 + z, i) * (1 - e) + this.chance3(k * 7 + z, i + 1) * e - .5) * 2 * w; } return a; },
  shocks(k, d) { return this.s.bourse.sh.reduce((a, x) => d >= x.d && (x.k === k || x.k === '*') ? a + x.x * Math.exp(-(d - x.d) / 40) : a, 0); },
  shock(k, x) { const b = this.s.bourse; b.sh = [...b.sh, { k, x, d: this.s.day }].slice(-40); },
  faith(n) { const b = this.s.bourse; b.conf = Math.max(5, Math.min(100, b.conf + n)); },
  listed() { return [...Object.keys(FIRMS), ...RIVALS.map((x, i) => 'r' + i).filter((k, i) => !this.s.own[i])]; },
  firm(k) { if (FIRMS[k]) return FIRMS[k]; const i = +k[1], x = RIVALS[i]; return { n: x.n, d: 'Votre rival', v: this.price(i), vol: 1.1, y: .0012, riv: i }; },
  quoteOf(k, d = this.s.day) { const x = this.firm(k), i = [...k].reduce((a, c) => a * 31 + c.charCodeAt(0) & 65535, 7); return x.v * Math.max(.3, 1 + this.wave(i, d) * x.vol + this.shocks(k, d)); },
  past(k, n = 60) { const d = this.s.day, L = []; for (let i = n; i >= 0; i--) L.push(this.quoteOf(k, d - i)); return L; },
  traded() { const b = this.s.bourse; return !!b.on || Object.keys(b.hold).length > 0; },
  seat(k) { const h = this.s.bourse.hold[k]; return !!h && h.n >= SEAT; },
  room2(k) { const h = this.s.bourse.hold[k]; return (FIRMS[k] ? HOLD_MAX : 51) - (h ? h.n : 0); },
  buyStock(k, n) { const s = this.s, H = s.bourse.hold; if (!this.listed().includes(k)) return false; n = Math.min(n, this.room2(k)); const c = this.quoteOf(k) * n / 100 * (1 + TRADE); if (n <= 0 || !this.pay(c)) return false; const h = H[k] = H[k] || { n: 0, c: 0 }; h.n += n; h.c += c; return c; },
  sellStock(k, n) { const s = this.s, H = s.bourse.hold, h = H[k]; if (!h) return false; n = Math.min(n, h.n); const m = this.quoteOf(k) * n / 100 * (1 - TRADE); s.money += m; h.c *= 1 - n / h.n; h.n -= n; if (h.n < .01) delete H[k]; return m; },
  control(i) { const s = this.s, k = 'r' + i, h = s.bourse.hold[k]; if (!h || h.n < 51 || s.own[i]) return false; const c = this.price(i); s.own[i] = { d: s.day, rev: Math.round(c * .5) / 100 }; delete s.bourse.hold[k]; if (s.bid && s.bid.riv === i) s.bid = null; return true; },
  divRev() { const H = this.s.bourse.hold; let a = 0; for (const k in H) { const x = this.firm(k); a += x.v * H[k].n / 100 * x.y; } return a; },
  payout() { const b = this.s.bourse; return b.on ? Math.max(0, this.income() - this.upkeep()) * b.fl * DIVS[b.div].k : 0; },
  worth() { return 60 + Math.max(0, this.s.money) * .1 + Math.max(0, this.income() - this.upkeep()) * 120 + this.score() * .6; }, // valeur de fond de l'entreprise
  fair() { const b = this.s.bourse; return this.worth() * (.6 + b.conf / 125) * Math.max(.4, 1 + this.wave(977, this.s.day) * .5 + this.shocks('moi', this.s.day)); },
  canList() { return this.s.st.ok >= 5 && this.s.st.contracts >= 3; },
  list() { const s = this.s, b = s.bourse; if (b.on || !this.canList()) return false; b.conf = 60; b.on = s.day; b.px = this.fair(); b.h = [b.px]; b.snap = [s.st.ok, s.st.launch, s.st.contracts]; b.next = s.day + 8; b.fl = 0; return this.issue(.1); },
  issue(n) { const s = this.s, b = s.bourse; n = Math.min(n, FLOAT_MAX - b.fl); if (!b.on || n < .001) return false; const m = b.px * (1 - n * .15) * n * (1 - TRADE); b.fl = Math.round((b.fl + n) * 1000) / 1000; b.px *= 1 - n * .3; s.money += m; return m; },
  recall(n) { const b = this.s.bourse; n = Math.min(n, b.fl); const c = b.px * (1 + n * .125) * n * (1 + TRADE); if (!b.on || n < .001 || !this.pay(c)) return false; b.fl = Math.round((b.fl - n) * 1000) / 1000; b.px *= 1 + n * .25; return c; },
  market() { // chaque jour : confiance, cours et objectif des actionnaires
    const s = this.s, b = s.bourse; b.sh = b.sh.filter(x => s.day - x.d < 260); if (!b.on) return; const now = [s.st.ok, s.st.launch, s.st.contracts], [a, l, c] = now.map((x, i) => x - (b.snap || now)[i]); b.snap = now;
    this.faith(a * 1.2 - (l - a) * 5 + c * .8 + (DIVS[b.div].c - b.conf) * .02); b.px += (this.fair() - b.px) * .16; b.h = [...b.h, Math.round(b.px * 10) / 10].slice(-366);
    if (this.off) return; const g = b.goal; if (g) { const p = this.goalGot(); if (p >= g.n) { s.money += g.m; b.won++; b.goal = null; b.next = s.day + 25; this.faith(12); this.say(`Actionnaires ravis : prime de ${fmt(g.m)}`); } else if (--g.left <= 0) { b.goal = null; b.next = s.day + 25; this.faith(-8); this.say('Objectif des actionnaires manqué : la confiance baisse un peu'); } }
    else if (s.day >= b.next) { const k = ['ok', 'contracts'][s.day % 2], n = (k === 'ok' ? 4 : 2) + s.day % 3; b.goal = { k, n, t0: s.st[k], left: 60, m: Math.round(this.big() * .8) }; this.say('Les actionnaires fixent un nouvel objectif : voyez Base > Bourse'); }
  },
  goalGot() { const s = this.s, g = s.bourse.goal; return g ? s.st[g.k] - g.t0 : 0; },
});
Object.assign(G, {
  // --- recherches sans fin et grands projets ---
  more(b) { return 1 + (this.s.inf[b] || 0) * BRANCHES[b].k / 100; },
  endless(b) { return Object.keys(TECHS).every(t => TECHS[t].g !== b || this.s.tech[t]); },
  infCost(b) { return Math.round(400 * (1 + (this.s.inf[b] || 0) * .5) * Math.pow(1.06, this.s.inf[b] || 0) / 10) * 10; },
  study(b) { const s = this.s, c = this.infCost(b); if (!this.endless(b) || s.sci < c) return false; s.sci -= c; s.inf[b] = (s.inf[b] || 0) + 1; return true; },
  step(k) { const g = this.s.gp[k]; return g ? g.n : 0; }, // étapes terminées
  built(k) { return !!PROJ[k].st && this.step(k) >= PROJ[k].st.length; },
  steps() { return Object.keys(PROJ).reduce((a, k) => a + this.step(k), 0); },
  projOpen(k) { return PROJ[k].r.every(t => this.s.tech[t]) && (k !== 'ville' || !!this.s.st.sat.mars); },
  projCost(k) { const P = PROJ[k], n = this.step(k); if (P.st) return P.st[n] || null; const f = Math.pow(P.grow, n); return [Math.round(P.first[0] * f / 100) * 100, Math.round(P.first[1] * f / 50) * 50]; },
  begin(k) { const s = this.s, c = this.projCost(k), g = s.gp[k] = s.gp[k] || { n: 0, left: 0 }; if (!c || g.left || !this.projOpen(k) || s.sci < c[1] || !this.pay(c[0])) return false; s.sci -= c[1]; g.left = PROJ[k].days; return true; },
  works() { const s = this.s; for (const k in s.gp) { const g = s.gp[k]; if (!g.left || --g.left > 0) continue; g.n++; g.see = 1; this.say(`${PROJ[k].n} : ${this.built(k) ? 'le projet est terminé !' : `étape ${g.n} terminée`}`); } },
  gain(k, n = this.step(k)) { const P = PROJ[k]; let a = 0; if (P.inc) a = P.inc * n; else for (let i = 0; i < n; i++) a += (P.rev || P.sci)[i] || 0; return a; }, // effet acquis par jour
  projRev() { return this.gain('ville') + this.gain('asc') + this.gain('ess'); },
  projSci() { return this.gain('oeil'); },
});
function fmt(x) { const a = Math.abs(x); return x.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: a >= 100 ? 0 : a < 1 ? 2 : 1 }) + ' M$'; }
if (typeof module !== 'undefined') module.exports = { PACES, CITY, FETES, TRIALS, WEEK, CAMPUS, BOSS, DUELS, PILOT, BRANCHES, PROJ, FIRMS, DIVS, FAULTS, DEPOT, STORIES, DAILY, LANDS, DOMAINS, TALENTS, CORE, MODS, SW, SH, mor, FAR, PLANS, MODES, SITES, SOS, ACHS, BOT, KEEP, PARTS, COL, EVENTS, CONST, UPS, LOANS, G, SATS, ROCKETS, TECHS, BUILD, GOALS, FUEL, ORBITS };
