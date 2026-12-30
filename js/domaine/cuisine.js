// Calculs sur les ingrédients et les recettes. Tout part des quantités précises en grammes.
import { ALIMENTS } from '../data/aliments.js';

export const ZERO = () => ({ kcal: 0, prot: 0, gluc: 0, lip: 0, fib: 0 });

export function additionner(liste) {
  const t = ZERO();
  for (const n of liste) for (const k in t) t[k] += n[k];
  return t;
}

export function apports(items) {
  return additionner(items.map(({ a, g }) => {
    const x = ALIMENTS[a];
    return { kcal: x.kcal * g / 100, prot: x.prot * g / 100, gluc: x.gluc * g / 100, lip: x.lip * g / 100, fib: x.fib * g / 100 };
  }));
}

/** Aliment générique d'un produit scanné (« compte comme »), sinon l'aliment lui-même. */
export const famille = (a) => ALIMENTS[a]?.produit?.comme || a;

/** Coût des quantités utilisées, à partir de prix estimés. */
export const cout = (items) => items.reduce((t, { a, g }) => t + (ALIMENTS[a].prix ?? 0) * g / 1000, 0);
/** Faux si un produit scanné, dont le prix est inconnu, fait partie du repas. */
export const coutComplet = (items) => items.every(({ a }) => ALIMENTS[a].prix !== null);
export const niveauBudget = (euros) => (euros < 1.8 ? 'eco' : euros < 3 ? 'moyen' : 'eleve');

export const allergenes = (items) => [...new Set(items.flatMap(({ a }) => ALIMENTS[a].all))];

export const REGIMES = {
  omnivore: { nom: 'Omnivore', exclus: [] },
  sansPorc: { nom: 'Sans porc', exclus: ['porc'] },
  pescetarien: { nom: 'Pescétarien', exclus: ['viande', 'porc'] },
  vegetarien: { nom: 'Végétarien', exclus: ['viande', 'porc', 'poisson', 'presure'] },
  vegan: { nom: 'Végane', exclus: ['viande', 'porc', 'poisson', 'presure', 'animal'] },
};

/** Vrai si tous les ingrédients respectent allergies, régime et aliments refusés. */
export function compatible(items, profil) {
  const exclus = REGIMES[profil.regime].exclus;
  return items.every(({ a }) => {
    const x = ALIMENTS[a];
    return !x.all.some((al) => profil.allergies.includes(al)) && !exclus.includes(x.type) && !profil.refuses.includes(a);
  });
}

export function arrondir(a, g) {
  const { pas } = ALIMENTS[a];
  return Math.max(pas, Math.round(g / pas) * pas);
}

/** Adapte les quantités. Les assaisonnements bougent deux fois moins. */
export function adapter(items, facteur) {
  if (facteur === 1) return items.map((i) => ({ ...i }));
  return items.map(({ a, g }) => ({ a, g: arrondir(a, g * (ALIMENTS[a].fixe ? 1 + (facteur - 1) / 2 : facteur)) }));
}

const FMT = (n, d = 0) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });

export function mesurePrecise(a, g) {
  const ml = ALIMENTS[a].ml;
  if (g >= 1000) return `${FMT(g / 1000, 2)} ${ml ? 'l' : 'kg'}`;
  return `${FMT(g)} ${ml ? 'ml' : 'g'}`;
}

const USTENSILES = {
  unite: ['unité', 'unités'], tranche: ['tranche', 'tranches'], portion: ['portion', 'portions'],
  bol: ['bol', 'bols'], tasse: ['tasse', 'tasses'], verre: ['verre', 'verres'], poignee: ['poignée', 'poignées'],
  cs: ['c. à soupe', 'c. à soupe'], cc: ['c. à café', 'c. à café'],
};
const FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

/** Mesure pratique approchée, au quart près. Chaîne vide si aucune équivalence n'est assez juste. */
export function mesurePratique(a, g) {
  const x = ALIMENTS[a];
  let mieux = null;
  for (const [nom, poids] of Object.entries(x.u)) {
    // Une petite pièce (œuf, fraise) se compte à la moitié près, une grosse au quart.
    const pas = nom === 'unite' && poids < 100 ? 2 : 4;
    const n = Math.round(g / poids * pas) / pas;
    if (n < 0.25) continue;
    const ecart = Math.abs(n * poids - g) / g;
    // On préfère peu d'unités : 1 verre plutôt que 13 cuillères.
    const note = ecart * 3 + (n > 6 ? (n - 6) * 0.15 : 0) + (n % 1 ? 0.1 : 0);
    if (ecart <= 0.25 && (!mieux || note < mieux.note)) mieux = { n, nom, note };
  }
  if (!mieux) {
    if (x.pas === 1 && g <= 2) return '1 pincée';
    return '';
  }
  const { n, nom } = mieux;
  const entier = Math.floor(n), reste = FRACTIONS[n - entier] || '';
  const mots = nom === 'unite' && x.nomUnite ? [x.nomUnite, `${x.nomUnite}s`] : USTENSILES[nom];
  return `≈ ${entier || ''}${entier && reste ? ' ' : ''}${reste} ${mots[n >= 2 ? 1 : 0]}`;
}
