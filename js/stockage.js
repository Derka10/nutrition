// Données enregistrées uniquement sur l'appareil. Export et import en JSON.
import { ALIMENTS, ALLERGENES } from './data/aliments.js';
import { CHAMPS, EXERCICES, GROUPES, MODES } from './data/exercices.js';
import { ACTIVITES, OBJECTIFS, SPORTS } from './domaine/besoins.js';
import { REGIMES } from './domaine/cuisine.js';
import { ajouterJours, cleDate, dateValide, ecartJours } from './domaine/dates.js';
import { brancherProduits, idProduit, lireProduit } from './domaine/produits.js';
import { CRENEAUX, RECETTE, nouvelId } from './domaine/planning.js';

const CLE = 'nutrition.v1';
// Les lots 2 et 3 ajoutent des champs sans changer les anciens : même version, les données d'avant restent lisibles.
export const VERSION = 1;
export const etatVide = () => ({ version: VERSION, profil: null, jours: {}, favoris: [], modeles: [], produits: {}, seances: [], exercices: {}, brouillon: null });

export { ajouterJours, cleDate, ecartJours };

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
    refuses: (p.refuses || []).filter((a) => dans(a, ALIMENTS) && !ALIMENTS[a].produit),
    budget: ['eco', 'moyen', 'libre'].includes(p.budget) ? p.budget : 'moyen',
    collation: p.collation !== false, temps,
  };
}

function lireItems(items, connu) {
  return (Array.isArray(items) ? items : []).filter((i) => i && connu(i.a) && entre(i.g, 1, 5000)).map(({ a, g }) => ({ a, g }));
}

function lireCible(c) {
  return c && ['kcal', 'prot', 'gluc', 'lip'].every((k) => entre(c[k], 0, 20000)) ? { kcal: c.kcal, prot: c.prot, gluc: c.gluc, lip: c.lip } : null;
}

const texte = (x, max) => (typeof x === 'string' ? x : '').slice(0, max);
const lireId = (x) => (typeof x === 'string' && /^[\w-]{1,40}$/.test(x) ? x : null);
const lireRessenti = (x) => ([1, 2, 3, 4, 5].includes(x) ? x : null);
const base = (s) => s && typeof s === 'object' && dans(s.type, SPORTS) && entre(s.duree, 5, 600) && [0, 1, 2].includes(s.intensite) && HEURE.test(s.heure);

/** Une valeur de série valable, ou null. */
export function valeurSerie(champ, x) {
  const c = CHAMPS[champ];
  return entre(x, c.min, c.max) ? (c.entier ? Math.round(x) : Math.round(x * 100) / 100) : null;
}
function lireExos(exos, exo) {
  return (Array.isArray(exos) ? exos : []).slice(0, 40).filter((e) => e && exo(e.ex)).map((e) => ({
    ex: e.ex, repos: entre(e.repos, 0, 1800) ? Math.round(e.repos) : null, ressenti: lireRessenti(e.ressenti), note: texte(e.note, 300),
    series: (Array.isArray(e.series) ? e.series : []).slice(0, 50).filter(Boolean).map((s) => Object.fromEntries(MODES[exo(e.ex).mode].champs.map((c) => [c, valeurSerie(c, s[c])]))),
  }));
}
/** Séance. Celles des lots 1 et 2 n'ont pas de statut : elles étaient prévues, à confirmer. */
function lireSeance(s, exo) {
  if (!base(s)) return null;
  return {
    id: lireId(s.id) || nouvelId(), occ: lireId(s.occ), nom: texte(s.nom, 60), type: s.type, heure: s.heure, duree: s.duree, intensite: s.intensite,
    statut: ['faite', 'manquee', 'annulee'].includes(s.statut) ? s.statut : 'prevue',
    ressenti: lireRessenti(s.ressenti), note: texte(s.note, 500), exos: lireExos(s.exos, exo),
  };
}
function lireModeleSeance(m, exo) {
  if (!base(m) || !texte(m.nom, 60).trim()) return null;
  const debut = dateValide(m.debut) ? m.debut : cleDate();
  return {
    id: lireId(m.id) || nouvelId(), nom: texte(m.nom, 60).trim(), type: m.type, heure: m.heure, duree: m.duree, intensite: m.intensite,
    jours: [1, 2, 3, 4, 5, 6, 7].filter((d) => Array.isArray(m.jours) && m.jours.includes(d)),
    debut, fin: dateValide(m.fin) && m.fin >= debut ? m.fin : null, actif: m.actif !== false, exos: lireExos(m.exos, exo),
  };
}
function lireBrouillon(b, exo) {
  const s = b && dateValide(b.cle) && lireSeance(b, exo);
  if (!s) return null;
  // Séance récurrente pas encore écrite : son identifiant « v: » dit d'où elle vient.
  if (s.occ && b.id === `v:${s.occ}`) s.id = b.id;
  return { ...s, quoi: 'seance', cle: b.cle, origine: dateValide(b.origine) ? b.origine : b.cle, neuve: !!b.neuve };
}

function lireJour(j, connu, exo) {
  const temps = {};
  for (const c in CRENEAUX) if (entre(j.temps?.[c], 1, 240)) temps[c] = j.temps[c];
  const cible = lireCible(j.cible);
  return {
    ...(cible && { cible }),
    sport: (Array.isArray(j.sport) ? j.sport : []).map((s) => lireSeance(s, exo)).filter(Boolean),
    temps,
    repas: (j.repas || []).filter((r) => dans(r.creneau, CRENEAUX) && Array.isArray(r.items)).map((r) => ({
      id: nouvelId(), creneau: r.creneau,
      recette: dans(r.recette, RECETTE) ? r.recette : null,
      nom: String(r.nom || 'Repas').slice(0, 80), garde: !!r.garde, mange: !!r.mange,
      items: lireItems(r.items, connu),
    })),
  };
}

/** Contrôle et nettoie des données venues du stockage ou d'un fichier importé. */
export function lireEtat(brut) {
  if (!brut || typeof brut !== 'object' || brut.version !== VERSION) throw new Error('Ce fichier ne vient pas de cette application.');
  const etat = etatVide();
  if (brut.profil) etat.profil = lireProfil(brut.profil);
  for (const p of Object.values(brut.produits || {})) {
    const lu = lireProduit(p);
    if (lu) etat.produits[lu.code] = lu;
  }
  const ids = new Set(Object.keys(etat.produits).map(idProduit));
  const connu = (a) => ids.has(a) || (dans(a, ALIMENTS) && !ALIMENTS[a].produit);
  for (const [id, x] of Object.entries(brut.exercices || {})) {
    if (/^x-[\w-]{1,40}$/.test(id) && x && texte(x.nom, 60).trim() && dans(x.groupe, GROUPES) && dans(x.mode, MODES)) etat.exercices[id] = { id, nom: texte(x.nom, 60).trim(), groupe: x.groupe, mode: x.mode };
  }
  const exo = (id) => (dans(id, EXERCICES) ? EXERCICES[id] : dans(id, etat.exercices) ? etat.exercices[id] : null);
  for (const [cle, j] of Object.entries(brut.jours || {})) if (/^\d{4}-\d{2}-\d{2}$/.test(cle) && j) etat.jours[cle] = lireJour(j, connu, exo);
  etat.seances = (Array.isArray(brut.seances) ? brut.seances : []).map((m) => lireModeleSeance(m, exo)).filter(Boolean);
  etat.brouillon = lireBrouillon(brut.brouillon, exo);
  etat.modeles = (Array.isArray(brut.modeles) ? brut.modeles : []).filter((m) => m && typeof m === 'object')
    .map((m) => ({ id: nouvelId(), nom: String(m.nom || 'Mon repas').slice(0, 80), favori: !!m.favori, items: lireItems(m.items, connu) }))
    .filter((m) => m.items.length);
  etat.favoris = (Array.isArray(brut.favoris) ? brut.favoris : []).filter((f) => dans(f, RECETTE));
  return etat;
}

export function charger() {
  const texte = localStorage.getItem(CLE);
  if (!texte) return etatVide();
  try {
    const etat = lireEtat(JSON.parse(texte));
    brancherProduits(etat.produits);
    return etat;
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
