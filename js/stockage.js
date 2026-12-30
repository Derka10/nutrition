// Données enregistrées uniquement sur l'appareil. Export et import en JSON.
import { ALIMENTS, ALLERGENES } from './data/aliments.js';
import { ACTIVITES, OBJECTIFS, SPORTS } from './domaine/besoins.js';
import { REGIMES } from './domaine/cuisine.js';
import { CRENEAUX, RECETTE, nouvelId } from './domaine/planning.js';

const CLE = 'nutrition.v1';
export const VERSION = 1;
export const etatVide = () => ({ version: VERSION, profil: null, jours: {}, favoris: [] });

/** Date locale AAAA-MM-JJ, sans passer par UTC pour ne pas décaler le jour. */
export function cleDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function ajouterJours(cle, n) {
  const [a, m, j] = cle.split('-').map(Number);
  return cleDate(new Date(a, m - 1, j + n, 12));
}
export const ecartJours = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);

const entre = (x, min, max) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const dans = (x, table) => typeof x === 'string' && Object.hasOwn(table, x);
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Erreurs du profil, par champ. Objet vide si tout est valable. */
export function erreursProfil(p) {
  const e = {};
  if (!entre(p.age, 14, 100)) e.age = 'Âge entre 14 et 100 ans.';
  if (!entre(p.taille, 120, 230)) e.taille = 'Taille entre 120 et 230 cm.';
  if (!entre(p.poids, 35, 250)) e.poids = 'Poids entre 35 et 250 kg.';
  return e;
}

function lireProfil(p) {
  if (!p || typeof p !== 'object' || Object.keys(erreursProfil(p)).length) throw new Error('Profil invalide');
  if (!dans(p.objectif, OBJECTIFS) || !dans(p.activite, ACTIVITES) || !dans(p.regime, REGIMES)) throw new Error('Profil invalide');
  const temps = {};
  for (const c in CRENEAUX) temps[c] = entre(p.temps?.[c], 1, 240) ? p.temps[c] : 30;
  return {
    age: p.age, taille: p.taille, poids: p.poids,
    sexe: ['homme', 'femme'].includes(p.sexe) ? p.sexe : 'nc',
    objectif: p.objectif, activite: p.activite, regime: p.regime,
    allergies: (p.allergies || []).filter((a) => dans(a, ALLERGENES)),
    refuses: (p.refuses || []).filter((a) => dans(a, ALIMENTS)),
    budget: ['eco', 'moyen', 'libre'].includes(p.budget) ? p.budget : 'moyen',
    collation: p.collation !== false, temps,
  };
}

function lireJour(j) {
  const temps = {};
  for (const c in CRENEAUX) if (entre(j.temps?.[c], 1, 240)) temps[c] = j.temps[c];
  return {
    sport: (j.sport || []).filter((s) => dans(s.type, SPORTS) && entre(s.duree, 5, 600) && [0, 1, 2].includes(s.intensite) && HEURE.test(s.heure))
      .map(({ type, duree, intensite, heure }) => ({ type, duree, intensite, heure })),
    temps,
    repas: (j.repas || []).filter((r) => dans(r.creneau, CRENEAUX) && Array.isArray(r.items)).map((r) => ({
      id: nouvelId(), creneau: r.creneau,
      recette: dans(r.recette, RECETTE) ? r.recette : null,
      nom: String(r.nom || 'Repas').slice(0, 80), garde: !!r.garde,
      items: r.items.filter((i) => dans(i.a, ALIMENTS) && entre(i.g, 1, 5000)).map(({ a, g }) => ({ a, g })),
    })),
  };
}

/** Contrôle et nettoie des données venues du stockage ou d'un fichier importé. */
export function lireEtat(brut) {
  if (!brut || typeof brut !== 'object' || brut.version !== VERSION) throw new Error('Ce fichier ne vient pas de cette application.');
  const etat = etatVide();
  if (brut.profil) etat.profil = lireProfil(brut.profil);
  for (const [cle, j] of Object.entries(brut.jours || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(cle) && j) etat.jours[cle] = lireJour(j);
  etat.favoris = (Array.isArray(brut.favoris) ? brut.favoris : []).filter((f) => dans(f, RECETTE));
  return etat;
}

export function charger() {
  const texte = localStorage.getItem(CLE);
  if (!texte) return etatVide();
  try {
    return lireEtat(JSON.parse(texte));
  } catch (e) {
    // On garde une copie des données illisibles au lieu de les écraser.
    localStorage.setItem(`${CLE}.illisible`, texte);
    return etatVide();
  }
}
export const enregistrer = (etat) => localStorage.setItem(CLE, JSON.stringify(etat));
export function effacer() {
  localStorage.removeItem(CLE);
  localStorage.removeItem(`${CLE}.illisible`);
}
