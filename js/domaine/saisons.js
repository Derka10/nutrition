// Saisons des fruits et légumes frais, en France et en Espagne. Repères courants : la récolte varie selon la région et l'année.
import { ALIMENTS } from '../data/aliments.js';
import { famille } from './cuisine.js';

/** Mois de `de` à `a`, en passant par décembre si besoin. */
const M = (de, a) => Array.from({ length: (a - de + 12) % 12 + 1 }, (_, i) => (de + i - 1) % 12 + 1);

// Ce qui se trouve bien toute l'année (carotte, oignon, salade, champignon, banane…) n'est pas listé.
export const SAISONS = {
  tomate: M(5, 10), tomateCerise: M(5, 10), poivron: M(6, 10), courgette: M(5, 10), aubergine: M(6, 10), concombre: M(4, 9),
  asperge: M(3, 6), radis: M(3, 9), brocoli: M(10, 4), chouFleur: M(10, 4), poireau: M(9, 4), courge: M(9, 2), betterave: M(9, 3),
  endive: M(10, 4), fenouil: M(10, 5), epinard: M(9, 5), avocat: M(10, 5),
  pomme: M(8, 4), poire: M(8, 3), orange: M(11, 5), clementine: M(11, 2), kiwi: M(11, 4), kaki: M(10, 12), fraise: M(3, 6), cerise: M(5, 7),
  abricot: M(5, 7), melon: M(6, 9), pasteque: M(6, 9), myrtille: M(6, 9), figue: M(8, 10), raisin: M(8, 11), mangue: M(8, 11),
};
export const NOMS_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const moisDe = (cle) => +cle.slice(5, 7);

/** Ingrédients frais du plat : { de: de saison, hors: hors saison }. Une petite garniture hors saison ne compte pas. */
export function saison(items, mois) {
  const de = new Set(), hors = new Set();
  for (const { a, g } of items) {
    const f = famille(a);
    if (!SAISONS[f]) continue;
    if (SAISONS[f].includes(mois)) de.add(f); else if (g >= 50) hors.add(f);
  }
  return { de: [...de], hors: [...hors] };
}
export const deSaison = (items, mois) => { const s = saison(items, mois); return s.de.length > 0 && !s.hors.length; };
export const SAISON_MAX = 16;
/** Points ajoutés au plat. Ce qui est déjà acheté (`aFinir`) n'est pas pénalisé : mieux vaut le manger. */
export function noteSaison({ de, hors }, aFinir = () => false) {
  return Math.min(de.length, 2) * SAISON_MAX / 2 - Math.min(hors.filter((a) => !aFinir(a)).length, 2) * 16;
}
/** Fruits et légumes du mois. */
export const produitsDuMois = (mois) => Object.keys(SAISONS).filter((a) => SAISONS[a].includes(mois)).map((a) => ALIMENTS[a].nom);
