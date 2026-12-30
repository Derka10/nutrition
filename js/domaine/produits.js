// Produits emballés : lecture d'Open Food Facts, contrôle et branchement aux calculs.
import { ALIMENTS, ALLERGENES } from '../data/aliments.js';
import { RAYONS } from '../data/formats.js';
import { codeValide } from './codebarres.js';

const ALLERGENES_OFF = {
  'en:gluten': 'gluten', 'en:milk': 'lait', 'en:eggs': 'oeuf', 'en:fish': 'poisson', 'en:crustaceans': 'crustaces',
  'en:peanuts': 'arachide', 'en:nuts': 'coque', 'en:soybeans': 'soja', 'en:sesame-seeds': 'sesame',
  'en:mustard': 'moutarde', 'en:celery': 'celeri', 'en:sulphur-dioxide-and-sulphites': 'sulfites',
};
const VALEURS = ['kcal', 'prot', 'gluc', 'lip'];
export const idProduit = (code) => `p:${code}`;

const texte = (x, max) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const valeur = (x, max) => { const n = typeof x === 'string' && x.trim() ? Number(x) : x; return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
const connus = (tags) => [...new Set((Array.isArray(tags) ? tags : []).map((t) => ALLERGENES_OFF[t]).filter(Boolean))];

/** Fiche produit depuis la réponse d'Open Food Facts. Une valeur absente reste null, jamais inventée. */
export function depuisOFF(code, p) {
  const n = p.nutriments || {};
  const kj = valeur(n['energy-kj_100g'] ?? n.energy_100g, 4000);
  const quantite = texte(p.quantity, 40), portion = valeur(p.serving_quantity, 2000);
  return {
    code, nom: texte(p.product_name_fr || p.product_name, 80), marque: texte(p.brands, 60), quantite,
    ml: p.product_quantity_unit === 'ml' || /\d\s*(ml|cl|l)\b/i.test(quantite),
    portion: portion >= 1 ? Math.round(portion) : null,
    kcal: valeur(n['energy-kcal_100g'], 950) ?? (kj === null ? null : Math.round(kj / 4.184)),
    prot: valeur(n.proteins_100g, 100), gluc: valeur(n.carbohydrates_100g, 100), lip: valeur(n.fat_100g, 100), fib: valeur(n.fiber_100g, 100) ?? 0,
    ingredients: texte(p.ingredients_text_fr || p.ingredients_text, 1500),
    all: connus(p.allergens_tags), traces: connus(p.traces_tags),
    // Sans liste d'ingrédients, l'absence d'allergène ne veut rien dire.
    allConnus: !!(p.ingredients_text_fr || p.ingredients_text) || connus(p.allergens_tags).length > 0,
    source: 'off', favori: false,
  };
}
export const produitVide = (code) => ({ code, nom: '', marque: '', quantite: '', ml: false, portion: null, kcal: null, prot: null, gluc: null, lip: null, fib: 0, ingredients: '', all: [], traces: [], allConnus: false, source: 'saisie', favori: false });

export const valeursManquantes = (p) => VALEURS.filter((k) => p[k] === null);

/** Vrai si calories et macros ne collent pas (erreur de saisie probable dans la base). */
export function incoherent(p) {
  if (valeursManquantes(p).length) return false;
  if (p.prot + p.gluc + p.lip > 105) return true;
  const c = p.prot * 4 + p.gluc * 4 + p.lip * 9;
  // Alcool, fibres et polyols créent de petits écarts normaux.
  return Math.abs(c + p.fib * 2 - p.kcal) > Math.max(40, p.kcal * 0.25);
}

/** Contrôle une fiche venue du stockage ou d'un import ; null si elle est inutilisable. */
export function lireProduit(p) {
  if (!p || typeof p !== 'object' || !codeValide(String(p.code))) return null;
  const v = { kcal: valeur(p.kcal, 950), prot: valeur(p.prot, 100), gluc: valeur(p.gluc, 100), lip: valeur(p.lip, 100) };
  const nom = texte(p.nom, 80);
  if (!nom || Object.values(v).includes(null)) return null;
  const liste = (l) => (Array.isArray(l) ? l : []).filter((a) => typeof a === 'string' && Object.hasOwn(ALLERGENES, a));
  const portion = valeur(p.portion, 2000);
  return {
    code: String(p.code), nom, marque: texte(p.marque, 60), quantite: texte(p.quantite, 40), ml: !!p.ml, portion: portion >= 1 ? Math.round(portion) : null,
    ...v, fib: valeur(p.fib, 100) ?? 0, ingredients: texte(p.ingredients, 1500), all: liste(p.all), traces: liste(p.traces),
    allConnus: !!p.allConnus, source: p.source === 'off' ? 'off' : 'saisie', favori: !!p.favori,
    comme: typeof p.comme === 'string' && Object.hasOwn(ALIMENTS, p.comme) && !ALIMENTS[p.comme].produit ? p.comme : null,
    rayon: typeof p.rayon === 'string' && Object.hasOwn(RAYONS, p.rayon) ? p.rayon : 'Épicerie',
  };
}

/** Rend les produits utilisables partout où l'on calcule avec des aliments. */
export function brancherProduits(produits) {
  for (const id of Object.keys(ALIMENTS)) if (ALIMENTS[id].produit) delete ALIMENTS[id];
  for (const p of Object.values(produits)) {
    ALIMENTS[idProduit(p.code)] = {
      id: idProduit(p.code), produit: p, nom: p.marque ? `${p.nom} (${p.marque.split(',')[0]})` : p.nom,
      prix: null, rayon: p.comme ? ALIMENTS[p.comme].rayon : p.rayon || 'Épicerie', pas: 1, all: p.all, type: p.comme ? ALIMENTS[p.comme].type : null, u: p.portion ? { portion: p.portion } : {}, ml: p.ml,
      kcal: p.kcal, prot: p.prot, gluc: p.gluc, lip: p.lip, fib: p.fib,
    };
  }
}

const CHAMPS = 'product_name,product_name_fr,brands,quantity,product_quantity_unit,serving_quantity,ingredients_text,ingredients_text_fr,allergens_tags,traces_tags,nutriments';

/** Cherche un produit. Renvoie la fiche, ou null s'il est inconnu. Lève une erreur sans réseau. */
export async function chercherProduit(code, requete = fetch) {
  const arret = new AbortController(), minuterie = setTimeout(() => arret.abort(), 10000);
  try {
    const r = await requete(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${CHAMPS}`, { signal: arret.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`Réponse ${r.status}`);
    const j = await r.json();
    return j.status === 1 && j.product ? depuisOFF(code, j.product) : null;
  } finally { clearTimeout(minuterie); }
}
