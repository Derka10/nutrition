// Moteur de propositions : choisit des plats selon calories, temps, sport et variété.
import { ALIMENTS } from '../data/aliments.js';
import { RECETTES } from '../data/recettes.js';
import { GROS_GROUPES } from '../data/exercices.js';
import { SPORTS, besoins } from './besoins.js';
import { additionner, adapter, allergenes, apports, compatible, cout, niveauBudget } from './cuisine.js';
import { finir, utiliser } from './restes.js';
import { SAISON_MAX, noteSaison, saison } from './saisons.js';

export const CRENEAUX = {
  pdj: { nom: 'Petit-déjeuner', part: 0.25 },
  dej: { nom: 'Déjeuner', part: 0.35 },
  collation: { nom: 'Collation', part: 0.10 },
  diner: { nom: 'Dîner', part: 0.30 },
};
export const ORDRE = ['pdj', 'dej', 'collation', 'diner'];

export const RECETTE = Object.fromEntries(RECETTES.map((r) => {
  const n = apports(r.items), prix = cout(r.items);
  return [r.id, { ...r, n, prix, budget: niveauBudget(prix), allergenes: allergenes(r.items), objectifs: objectifsDe(r, n) }];
}));
export const CATALOGUE = Object.values(RECETTE);

const ESTIMES = Object.fromEntries(Object.values(ALIMENTS).map((a) => [a.id, a.prix]));
/** Applique les prix notés en magasin ({ aliment: { g, prix } }) ; les autres restent estimés. */
export function brancherPrix(prix = {}) {
  for (const a of Object.values(ALIMENTS)) a.prix = prix[a.id] ? prix[a.id].prix / prix[a.id].g * 1000 : ESTIMES[a.id] ?? null;
  for (const r of CATALOGUE) { r.prix = cout(r.items); r.budget = niveauBudget(r.prix); }
}

/** Objectifs auxquels la recette convient, déduits de sa composition. */
function objectifsDe(r, n) {
  const o = [], partProt = n.prot * 4 / n.kcal, partGluc = n.gluc * 4 / n.kcal;
  const poids = r.items.reduce((t, i) => t + i.g, 0);
  if (partProt >= 0.24 && n.kcal / poids <= 1.35) o.push('seche');
  if (n.kcal / poids >= 1.3 || partGluc >= 0.5) o.push('masse');
  if (partGluc >= 0.48) o.push('performance');
  if (partProt >= 0.15) o.push('maintien');
  return o;
}

const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const finSeance = (s) => minutes(s.heure) + s.duree;

/** Créneaux du jour. Une séance d'au moins 45 minutes ajoute une collation. */
export function creneauxDuJour(profil, jour) {
  const effort = jour.sport.some((s) => s.duree >= 45);
  return ORDRE.filter((c) => c !== 'collation' || profil.collation || effort);
}

/** Repas placé juste après la séance. */
export function repasApres(s) {
  const fin = finSeance(s);
  return fin < 10 * 60 ? 'pdj' : fin < 15 * 60 ? 'dej' : 'diner';
}
export const collationAvant = (s) => minutes(s.heure) >= 15 * 60;

/** Repas à préparer d'avance : l'agenda ne laisse pas le temps de cuisiner. */
export const aEmporter = (jour, creneau) => jour.temps[creneau] === undefined && !!jour.libre?.[creneau]?.emporter;
/** Temps de cuisine disponible, réduit par l'agenda (`jour.libre`) ou quand une séance finit tard. */
export function tempsPour(profil, jour, creneau) {
  const libre = jour.libre?.[creneau];
  if (aEmporter(jour, creneau)) return profil.temps[creneau]; // cuisiné la veille
  // Un temps choisi pour ce jour passe avant ce que dit l'agenda.
  let t = jour.temps[creneau] ?? Math.min(profil.temps[creneau], libre?.temps ?? Infinity);
  if (creneau === 'diner' && jour.sport.some((s) => finSeance(s) >= 20 * 60 + 30)) t = Math.min(t, 20);
  return t;
}

/** Calories et protéines visées par créneau, en tenant compte des repas déjà fixés. */
export function cibles(profil, jour, fixes = []) {
  const b = besoins(profil, jour.sport);
  const creneaux = creneauxDuJour(profil, jour);
  const poids = Object.fromEntries(creneaux.map((c) => [c, CRENEAUX[c].part * b.base]));
  for (const s of jour.sport) {
    const e = b.sport / jour.sport.length, apres = repasApres(s);
    // Un tiers autour de l'effort, 40 % au repas suivant, le reste sur la journée.
    const autour = creneaux.includes('collation') ? 0.33 : 0;
    if (autour) poids.collation += e * autour;
    poids[apres] += e * 0.4;
    for (const c of creneaux) poids[c] += e * (0.6 - autour) / creneaux.length;
  }
  const pris = additionner([...fixes.map((r) => apports(r.items)), ...(jour.extra ? [jour.extra] : [])]);
  const libres = creneaux.filter((c) => !fixes.some((r) => r.creneau === c));
  const total = libres.reduce((t, c) => t + poids[c], 0) || 1;
  const reste = Math.max(b.kcal - pris.kcal, 0), resteProt = Math.max(b.prot - pris.prot, 0);
  return Object.fromEntries(libres.map((c) => [c, {
    kcal: Math.max(reste * poids[c] / total, c === 'collation' ? 100 : 250),
    prot: resteProt * poids[c] / total,
    temps: tempsPour(profil, jour, c), emporter: aEmporter(jour, c),
  }]));
}

const FACTEUR_MIN = 0.6, FACTEUR_MAX = 1.9;

/** Ajuste une recette aux calories visées ; null si elle s'en éloigne trop. */
export function ajusterRecette(recette, kcal) {
  const brut = kcal / recette.n.kcal;
  const facteur = Math.min(FACTEUR_MAX, Math.max(FACTEUR_MIN, brut));
  if (Math.abs(facteur - brut) / brut > 0.2) return null;
  const items = adapter(recette.items, facteur);
  return { items, n: apports(items), facteur };
}

const PERISSABLE = (a) => ['Fruits et légumes', 'Viandes et poissons', 'Produits laitiers'].includes(ALIMENTS[a].rayon) && !ALIMENTS[a].fixe;
export const ingredientsCommuns = (x, y) => {
  const b = new Set(y.map((i) => i.a));
  return x.map((i) => i.a).filter((a) => b.has(a) && PERISSABLE(a));
};

/** Contexte sportif d'un créneau : 'avant', 'apres' ou null. */
export function contexteSport(jour, creneau) {
  for (const s of jour.sport) {
    if (s.duree < 30) continue;
    if (creneau === 'collation') return collationAvant(s) ? 'avant' : 'apres';
    if (creneau === repasApres(s)) return 'apres';
  }
  return null;
}

/** Poids des glucides et des protéines dans le repas d'après, selon l'effort fourni. */
function besoinApres(jour, creneau) {
  const s = jour.sport.filter((x) => x.duree >= 30 && (repasApres(x) === creneau || creneau === 'collation')).sort((a, b) => b.duree - a.duree)[0];
  const f = SPORTS[s.type].famille;
  if (f === 'force') return { gluc: s.groupes?.some((g) => GROS_GROUPES.includes(g)) ? 25 : 12, prot: 0.35 };
  return f === 'endurance' ? { gluc: 40, prot: 0.2 } : { gluc: 10, prot: 0.15 };
}

/**
 * Candidats classés pour un créneau.
 * ctx : { cible, jour, recents: Map id -> jours écoulés, favoris: [], filtre: fn, evites: Set,
 *         stock: { dispo: Map aliment -> grammes, urgents: Set } ou null, gaspi: voir restes.js, mois: 1 à 12 pour suivre les saisons }
 */
export function candidats(profil, creneau, ctx) {
  const { cible, jour, recents = new Map(), favoris = [], filtre, evites = new Set(), stock = null, gaspi = null, mois = null } = ctx;
  const sport = contexteSport(jour, creneau);
  const apres = sport === 'apres' ? besoinApres(jour, creneau) : null;
  const res = [];
  for (const r of CATALOGUE) {
    if (!r.types.includes(creneau) || evites.has(r.id) || r.temps > cible.temps) continue;
    if (!compatible(r.items, profil) || (filtre && !filtre(r))) continue;
    const aj = ajusterRecette(r, cible.kcal);
    if (!aj) continue;
    const { n } = aj;
    let note = 100;
    note -= Math.abs(n.kcal - cible.kcal) / cible.kcal * 80;
    if (cible.prot > 0) note -= Math.max(0, 1 - n.prot / cible.prot) * (sport === 'avant' ? 5 : 30);
    // Une recette doublée n'est plus vraiment la même assiette.
    note -= Math.max(0, aj.facteur - 1.4) * 40;
    const partGluc = n.gluc * 4 / n.kcal, partLip = n.lip * 9 / n.kcal;
    if (sport === 'avant') note += (partGluc - 0.5) * 70 - Math.max(0, partLip - 0.3) * 50;
    if (apres) note += (partGluc - 0.45) * apres.gluc + Math.min(n.prot, 40) * apres.prot;
    if (recents.has(r.id)) note -= 40 / recents.get(r.id);
    if (favoris.includes(r.id)) note += 8;
    if (cible.emporter) note += r.cats.includes('transportable') ? 35 : r.cats.includes('meal-prep') ? 10 : 0;
    if (profil.budget === 'eco') note -= r.prix * 5;
    else if (profil.budget === 'moyen') note -= Math.max(0, r.prix - 3) * 5;
    else if (profil.budget === 'proteine') note += Math.min(r.n.prot / Math.max(r.prix, 0.5), 25) * 0.8;
    let urgents = [];
    if (stock) {
      const frais = r.items.filter((i) => !ALIMENTS[i.a].fixe);
      note += frais.filter((i) => stock.dispo.has(i.a)).length / frais.length * 10;
      urgents = frais.map((i) => i.a).filter((a) => stock.urgents.has(a));
      note += Math.min(urgents.length, 2) * 14;
    }
    const s = mois ? saison(aj.items, mois) : null;
    const pointsSaison = s ? noteSaison(s, (a) => stock?.dispo.has(a)) : 0;
    note += pointsSaison;
    const c = { recette: r, items: aj.items, n, note, sport, urgents, ...(s && { saison: s.de, pointsSaison }) };
    res.push(gaspi ? avecRestes(c, gaspi) : c);
  }
  return res.sort((a, b) => b.note - a.note);
}

/** Le même plat, mieux noté et légèrement ajusté s'il finit des légumes déjà achetés. Il compte alors comme de saison : éviter la perte passe avant. */
function avecRestes(c, gaspi) {
  const { items, utilises, bonus } = finir(c.items, gaspi);
  return utilises.length ? { ...c, items, n: apports(items), note: c.note + bonus + (c.saison ? SAISON_MAX - c.pointsSaison : 0), restes: utilises } : c;
}

/** Tirage pondéré : les mieux notés sortent plus souvent, sans être systématiques. */
function tirer(liste, alea) {
  const max = liste[0].note;
  const poids = liste.map((c) => Math.exp((c.note - max) / 20));
  let x = alea() * poids.reduce((a, b) => a + b, 0);
  for (let i = 0; i < liste.length; i++) if ((x -= poids[i]) <= 0) return liste[i];
  return liste[0];
}

let compteur = 0;
export const nouvelId = () => `${Date.now().toString(36)}-${(compteur++).toString(36)}`;
export const repasDepuis = (creneau, c) => ({ id: nouvelId(), creneau, recette: c.recette.id, nom: c.recette.nom, items: c.items.map((i) => ({ ...i })), garde: false, mange: false });

/**
 * Compose les repas de plusieurs jours en une fois, pour partager les ingrédients
 * et éviter les répétitions. Garde les repas libres et ceux gardés ou déjà mangés.
 * Renvoie { repas: [[...], ...], manques: [{ jour, creneau }] }.
 */
export function composer(profil, jours, options = {}, alea = Math.random) {
  const recents = options.recents || new Map();
  const plans = jours.map((jour) => {
    const fixes = jour.repas.filter((r) => r.garde || r.mange || !r.recette);
    const cible = cibles(profil, jour, fixes);
    const listes = Object.entries(cible).map(([c, ci]) => ({
      creneau: c, cible: ci, choix: candidats(profil, c, { cible: ci, jour, recents, favoris: options.favoris, stock: options.stock, mois: jour.mois }),
    }));
    return { fixes, extra: jour.extra ? [jour.extra] : [], besoin: besoins(profil, jour.sport), listes };
  });
  const manques = plans.flatMap((p, jour) => p.listes.filter((l) => !l.choix.length).map((l) => ({ jour, creneau: l.creneau })));

  let mieux = null;
  // Peu d'essais, exprès : chercher la combinaison parfaite ramènerait toujours les mêmes plats.
  for (let essai = 0; essai < 50; essai++) {
    let note = alea() * 30;
    const vus = new Set(plans.flatMap((p) => p.fixes.map((r) => r.recette).filter(Boolean)));
    const cuisines = new Map(), pris = plans.flatMap((p) => p.fixes);
    const restes = options.gaspi && new Map(options.gaspi.restes);
    const essaiJours = plans.map((p) => {
      const jour = [], gaspi = restes && { restes, format: options.gaspi.format, duJour: new Set() };
      for (const l of p.listes) {
        const libres = l.choix.filter((c) => !vus.has(c.recette.id));
        const pool = libres.length ? libres : l.choix;
        if (!pool.length) continue;
        const c = tirer(gaspi ? pool.map((x) => avecRestes(x, gaspi)) : pool, alea);
        if (gaspi) utiliser(gaspi, c.items);
        if (!libres.length) note -= 40;
        vus.add(c.recette.id);
        note += c.note;
        if (l.creneau === 'dej' || l.creneau === 'diner') {
          const deja = cuisines.get(c.recette.cuisine) || 0;
          note -= deja * 8;
          cuisines.set(c.recette.cuisine, deja + 1);
        }
        const communs = new Set(pris.flatMap((r) => ingredientsCommuns(c.items, r.items)));
        note += Math.min(communs.size, 3) * 4;
        pris.push(c);
        jour.push({ creneau: l.creneau, c });
      }
      const t = additionner([...p.extra, ...p.fixes.map((r) => apports(r.items)), ...jour.map((x) => x.c.n)]);
      note -= Math.abs(t.kcal - p.besoin.kcal) / p.besoin.kcal * 250;
      note -= Math.max(0, 1 - t.prot / p.besoin.prot) * 200;
      note -= Math.max(0, t.prot / p.besoin.prot - 1.3) * 120;
      note -= Math.max(0, 0.9 - t.gluc / p.besoin.gluc) * 120;
      note -= Math.max(0, t.lip / p.besoin.lip - 1.2) * 60;
      if (options.budgetJour) note -= Math.max(0, cout([...p.fixes, ...jour.map((x) => x.c)].flatMap((r) => r.items)) - options.budgetJour) * 25;
      return jour;
    });
    if (!mieux || note > mieux.note) mieux = { note, essaiJours };
  }
  const repas = plans.map((p, i) => trier([...p.fixes, ...mieux.essaiJours[i].map(({ creneau, c }) => repasDepuis(creneau, c))]));
  return { repas, manques };
}

export const trier = (repas) => [...repas].sort((a, b) => ORDRE.indexOf(a.creneau) - ORDRE.indexOf(b.creneau));

/** Raisons courtes affichées avec une proposition. */
export function raisons(c, cible, autres = []) {
  const r = [`${c.recette.temps} min`];
  if (cible?.emporter && c.recette.cats.includes('transportable')) r.push('À emporter');
  if (c.sport === 'avant') r.push('Énergie avant la séance');
  if (c.sport === 'apres') r.push('Récupération après la séance');
  if (cible && Math.abs(c.n.kcal - cible.kcal) / cible.kcal <= 0.08) r.push('Calories au plus juste');
  if (c.urgents?.length) r.push(`À finir vite : ${c.urgents.slice(0, 2).map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ')}`);
  const s = (c.saison || []).filter((a) => !c.restes?.includes(a));
  if (s.length) r.push(`De saison : ${s.slice(0, 2).map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ')}`);
  if (c.restes?.length) r.push(`Finit un reste : ${c.restes.slice(0, 2).map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ')}`);
  const communs = [...new Set(autres.flatMap((x) => ingredientsCommuns(c.items, x.items)))].filter((a) => !c.restes?.includes(a));
  if (communs.length) r.push(`Réutilise : ${communs.slice(0, 2).map((a) => ALIMENTS[a].nom.toLowerCase()).join(', ')}`);
  return r;
}
