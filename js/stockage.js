// Données enregistrées uniquement sur l'appareil. Export et import en JSON.
import { ALIMENTS, ALLERGENES } from './data/aliments.js';
import { CHAMPS, EXERCICES, GROUPES, MODES } from './data/exercices.js';
import { TYPES_AGENDA } from './domaine/agenda.js';
import { ACTIVITES, OBJECTIFS, SPORTS } from './domaine/besoins.js';
import { REGIMES } from './domaine/cuisine.js';
import { PERIODES } from './domaine/courses.js';
import { ajouterJours, cleDate, dateValide, ecartJours } from './domaine/dates.js';
import { RAPPELS, rappelsVides } from './domaine/rappels.js';
import { AJUST_MAX } from './domaine/tendance.js';
import { brancherProduits, idProduit, lireProduit } from './domaine/produits.js';
import { COMPLEMENTS, FORME, MACROS, MESURES_CORPS, UNITES, reglagesVides } from './domaine/suivi.js';
import { CRENEAUX, RECETTE, brancherPrix, nouvelId } from './domaine/planning.js';

const CLE = 'nutrition.v1';
// Les lots 2 à 6 ajoutent des champs sans changer les anciens : même version, les données d'avant restent lisibles.
export const VERSION = 1;
export const etatVide = () => ({
  version: VERSION, profil: null, jours: {}, favoris: [], modeles: [], produits: {}, seances: [], exercices: {}, brouillon: null,
  stock: [], courses: { periode: 2, choix: {}, manuels: [], retires: {} },
  magasins: [{ id: 'mercadona', nom: 'Mercadona' }], magasin: 'mercadona', prix: {}, budget: null, depenses: [],
  suivi: {}, complements: [], reglages: reglagesVides(),
  agenda: [], agendas: [], rappels: rappelsVides(),
});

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
    budget: ['eco', 'moyen', 'proteine', 'libre'].includes(p.budget) ? p.budget : 'moyen',
    collation: p.collation !== false, temps,
    ...(entre(p.ajust, -AJUST_MAX, AJUST_MAX) && p.ajust && { ajust: Math.round(p.ajust) }), ...(dateValide(p.ajustLe) && { ajustLe: p.ajustLe }),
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

// ---------- Courses ----------
const arrondi = (x) => Math.round(x * 100) / 100;
function lireLot(l, connu) {
  if (!l || !connu(l.a) || !entre(l.g, 0.1, 100000)) return null;
  return { id: lireId(l.id) || nouvelId(), a: l.a, g: arrondi(l.g), peremption: dateValide(l.peremption) ? l.peremption : null, entree: dateValide(l.entree) ? l.entree : cleDate() };
}
function lireCourses(c, connu) {
  const res = etatVide().courses;
  if (!c || typeof c !== 'object') return res;
  if ([1, 2].includes(c.periode)) res.periode = c.periode;
  for (const [a, x] of Object.entries(c.choix || {})) if (connu(a) && x) res.choix[a] = { ...(entre(x.n, 1, 99) && { n: Math.round(x.n) }), ...(entre(x.g, 1, 100000) && { g: Math.round(x.g) }), coche: !!x.coche };
  for (const [a, d] of Object.entries(c.retires || {})) if (connu(a) && dateValide(d)) res.retires[a] = d;
  res.manuels = (Array.isArray(c.manuels) ? c.manuels : []).filter((m) => m && (m.a ? connu(m.a) && entre(m.g, 1, 100000) : texte(m.nom, 60).trim()))
    .map((m) => (m.a ? { id: lireId(m.id) || nouvelId(), a: m.a, g: m.g } : { id: lireId(m.id) || nouvelId(), a: null, nom: texte(m.nom, 60).trim(), coche: !!m.coche }));
  return res;
}
function lireArgent(brut, etat, connu) {
  for (const m of Array.isArray(brut.magasins) ? brut.magasins : []) {
    if (m && lireId(m.id) && texte(m.nom, 40).trim() && !etat.magasins.some((x) => x.id === m.id)) etat.magasins.push({ id: m.id, nom: texte(m.nom, 40).trim() });
  }
  if (etat.magasins.some((m) => m.id === brut.magasin)) etat.magasin = brut.magasin;
  for (const { id } of etat.magasins) {
    if (!brut.prix || !Object.hasOwn(brut.prix, id)) continue;
    etat.prix[id] = {};
    for (const [a, p] of Object.entries(brut.prix[id] || {})) if (connu(a) && p && entre(p.g, 1, 100000) && entre(p.prix, 0.01, 10000)) etat.prix[id][a] = { g: p.g, prix: arrondi(p.prix), le: dateValide(p.le) ? p.le : cleDate() };
  }
  if (brut.budget && entre(brut.budget.montant, 1, 100000) && dans(brut.budget.periode, PERIODES)) etat.budget = { montant: arrondi(brut.budget.montant), periode: brut.budget.periode };
  etat.depenses = (Array.isArray(brut.depenses) ? brut.depenses : []).filter((d) => d && dateValide(d.le) && entre(d.montant, 0.01, 100000))
    .map((d) => ({ id: lireId(d.id) || nouvelId(), le: d.le, montant: arrondi(d.montant), magasin: texte(d.magasin, 40), estime: !!d.estime }));
}

// ---------- Suivi ----------
function lireComplement(c) {
  if (!c || !lireId(c.id) || !dans(c.type, COMPLEMENTS) || !texte(c.nom, 60).trim() || !entre(c.dose, 0.01, 1000)) return null;
  return {
    id: c.id, type: c.type, nom: texte(c.nom, 60).trim(), marque: texte(c.marque, 60), compo: texte(c.compo, 500), dose: c.dose,
    unite: UNITES.includes(c.unite) ? c.unite : 'dose', jours: [1, 2, 3, 4, 5, 6, 7].filter((d) => Array.isArray(c.jours) && c.jours.includes(d)),
    heure: HEURE.test(c.heure) ? c.heure : '', ...Object.fromEntries(MACROS.map((k) => [k, entre(c[k], 0, 2000) ? c[k] : null])),
    stock: entre(c.stock, 0, 100000) ? c.stock : null, actif: c.actif !== false, debut: dateValide(c.debut) ? c.debut : cleDate(),
  };
}
function lireSuivi(s) {
  const res = {};
  if (entre(s.eau, 1, 15000)) { res.eau = s.eau; res.but = entre(s.but, 300, 15000) ? s.but : 2000; }
  if (s.nuit && HEURE.test(s.nuit.coucher) && HEURE.test(s.nuit.lever) && s.nuit.coucher !== s.nuit.lever) res.nuit = { coucher: s.nuit.coucher, lever: s.nuit.lever, qualite: lireRessenti(s.nuit.qualite) };
  if (s.forme && Object.keys(FORME).some((k) => lireRessenti(s.forme[k]))) res.forme = { ...Object.fromEntries(Object.keys(FORME).map((k) => [k, lireRessenti(s.forme[k])])), note: texte(s.forme.note, 300) };
  const corps = Object.entries(MESURES_CORPS).filter(([k, [, , min, max]]) => entre(s.corps?.[k], min, max)).map(([k]) => [k, s.corps[k]]);
  if (corps.length) res.corps = Object.fromEntries(corps);
  const prises = (Array.isArray(s.prises) ? s.prises : []).filter((p) => p && texte(p.nom, 60).trim() && entre(p.q, 0.01, 100000)).map((p) => ({
    id: lireId(p.id) || nouvelId(), c: lireId(p.c), nom: texte(p.nom, 60), q: p.q, unite: UNITES.includes(p.unite) ? p.unite : 'dose',
    heure: HEURE.test(p.heure) ? p.heure : '12:00', pris: entre(p.pris, 0, 100000) ? p.pris : 0, ...Object.fromEntries(MACROS.map((k) => [k, entre(p[k], 0, 20000) ? p[k] : null])),
  }));
  if (prises.length) res.prises = prises;
  return res;
}

// ---------- Agenda et rappels ----------
function lireEvenement(e, sources) {
  if (!e || !texte(e.titre, 80).trim() || !HEURE.test(e.debut) || !HEURE.test(e.fin) || e.fin <= e.debut || (e.source && !sources.has(e.source))) return null;
  const jours = [1, 2, 3, 4, 5, 6, 7].filter((d) => Array.isArray(e.jours) && e.jours.includes(d)), date = dateValide(e.date) ? e.date : null;
  if (!date && !jours.length) return null;
  const du = date || (dateValide(e.du) ? e.du : cleDate());
  return {
    id: lireId(e.id) || nouvelId(), titre: texte(e.titre, 80).trim(), type: dans(e.type, TYPES_AGENDA) ? e.type : 'autre', date, jours: date ? [] : jours, du,
    au: !date && dateValide(e.au) && e.au >= du ? e.au : null, sauf: (Array.isArray(e.sauf) ? e.sauf : []).filter(dateValide), debut: e.debut, fin: e.fin, source: e.source || null,
  };
}
function lireRappels(r) {
  const res = rappelsVides();
  if (!r || typeof r !== 'object') return res;
  res.types = Object.keys(RAPPELS).filter((k) => Array.isArray(r.types) && r.types.includes(k));
  for (const k in res.heures) if (HEURE.test(r.heures?.[k])) res.heures[k] = r.heures[k];
  return res;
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
      ...(r.mange && Array.isArray(r.pris) && { pris: r.pris.map((l) => lireLot(l, connu)).filter(Boolean).map(({ id, ...l }) => l) }),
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
  etat.stock = (Array.isArray(brut.stock) ? brut.stock : []).map((l) => lireLot(l, connu)).filter(Boolean);
  etat.courses = lireCourses(brut.courses, connu);
  lireArgent(brut, etat, connu);
  for (const [cle, s] of Object.entries(brut.suivi || {})) {
    const lu = dateValide(cle) && s ? lireSuivi(s) : {};
    if (Object.keys(lu).length) etat.suivi[cle] = lu;
  }
  etat.complements = (Array.isArray(brut.complements) ? brut.complements : []).map(lireComplement).filter(Boolean);
  const r = brut.reglages || {};
  etat.reglages = { eau: entre(r.eau, 500, 5000) ? r.eau : null, verre: entre(r.verre, 50, 2000) ? r.verre : 250, nuit: entre(r.nuit, 300, 720) ? r.nuit : 480 };
  etat.agendas = (Array.isArray(brut.agendas) ? brut.agendas : []).filter((a) => a && lireId(a.id) && texte(a.nom, 60).trim())
    .map((a) => ({ id: a.id, nom: texte(a.nom, 60).trim(), type: dans(a.type, TYPES_AGENDA) ? a.type : 'autre', actif: a.actif !== false, le: dateValide(a.le) ? a.le : cleDate() }));
  const sources = new Set(etat.agendas.map((a) => a.id));
  // Les événements importés déjà passés ne servent plus : ils prendraient de la place pour rien.
  etat.agenda = (Array.isArray(brut.agenda) ? brut.agenda : []).map((e) => lireEvenement(e, sources)).filter((e) => e && !(e.source && e.date < ajouterJours(cleDate(), -7)));
  etat.rappels = lireRappels(brut.rappels);
  etat.modeles = (Array.isArray(brut.modeles) ? brut.modeles : []).filter((m) => m && typeof m === 'object')
    .map((m) => ({ id: nouvelId(), nom: String(m.nom || 'Mon repas').slice(0, 80), favori: !!m.favori, items: lireItems(m.items, connu) }))
    .filter((m) => m.items.length);
  etat.favoris = (Array.isArray(brut.favoris) ? brut.favoris : []).filter((f) => dans(f, RECETTE));
  return etat;
}

/** Rend les produits scannés et les prix notés visibles de tous les calculs. */
export function brancher(etat) {
  brancherProduits(etat.produits);
  brancherPrix(etat.prix[etat.magasin]);
}

export function charger() {
  const texte = localStorage.getItem(CLE);
  if (!texte) return etatVide();
  try {
    const etat = lireEtat(JSON.parse(texte));
    brancher(etat);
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
