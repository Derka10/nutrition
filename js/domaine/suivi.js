// Eau, sommeil, forme, mesures, compléments et bilan de la semaine.
// Rien ici n'est un diagnostic : ce sont des constats sur ce qui a été noté.
import { ajustement, besoins } from './besoins.js';
import { ZERO, additionner, apports } from './cuisine.js';
import { ajouterJours, jourSemaine } from './dates.js';
import { nouvelId } from './planning.js';
import { comptees, seancesDuJour } from './sport.js';

/** Toutes les échelles vont de 1 (défavorable) à 5 (favorable), pour pouvoir les comparer. */
export const FORME = {
  energie: ['Énergie', ['Très basse', 'Basse', 'Correcte', 'Bonne', 'Très bonne']],
  courbatures: ['Courbatures', ['Très fortes', 'Fortes', 'Moyennes', 'Légères', 'Aucune']],
  motivation: ['Motivation', ['Nulle', 'Faible', 'Correcte', 'Bonne', 'Très forte']],
};
export const QUALITES = ['Très mauvaise', 'Mauvaise', 'Correcte', 'Bonne', 'Très bonne'];
export const MESURES_CORPS = {
  poids: ['Poids', 'kg', 35, 250], ventre: ['Tour de taille', 'cm', 40, 200], poitrine: ['Poitrine', 'cm', 50, 200],
  hanches: ['Hanches', 'cm', 50, 200], bras: ['Bras', 'cm', 15, 70], cuisse: ['Cuisse', 'cm', 25, 110],
};
/** `muet` : pas d'énergie à compter, les champs de macros ne sont pas proposés. */
export const COMPLEMENTS = {
  whey: { nom: 'Whey', emoji: '🥛', unite: 'g', all: ['lait'] },
  creatine: { nom: 'Créatine', emoji: '⚪', unite: 'g', muet: true, all: [] },
  bcaa: { nom: 'BCAA', emoji: '🧪', unite: 'g', all: [] },
  electrolytes: { nom: 'Électrolytes', emoji: '💧', unite: 'dose', all: [] },
  omega3: { nom: 'Oméga-3', emoji: '🐟', unite: 'gélule', all: ['poisson'] },
  multivitamines: { nom: 'Multivitamines', emoji: '💊', unite: 'comprimé', muet: true, all: [] },
  autre: { nom: 'Autre', emoji: '🧴', unite: 'dose', all: [] },
};
export const UNITES = ['g', 'ml', 'gélule', 'comprimé', 'dose'];
export const MACROS = ['kcal', 'prot', 'gluc', 'lip'];

export const reglagesVides = () => ({ eau: null, verre: 250, nuit: 480 });
export const suiviDu = (etat, cle) => etat.suivi[cle] || {};
export const suiviEcrit = (etat, cle) => (etat.suivi[cle] ||= {});
const moy = (l) => (l.length ? l.reduce((t, x) => t + x, 0) / l.length : null);

// ---------- Eau ----------
/** Repère du jour en ml. Un objectif choisi remplace la base ; le sport s'ajoute dans les deux cas. */
export function objectifEau(etat, seances) {
  const { eau } = besoins(etat.profil, seances), sueur = eau - besoins(etat.profil).eau;
  return Math.round((etat.reglages.eau ? etat.reglages.eau + sueur * 1000 : eau * 1000) / 50) * 50;
}
export function boire(etat, cle, ml, objectif) {
  const s = suiviEcrit(etat, cle);
  s.eau = Math.min(15000, Math.max(0, (s.eau || 0) + ml));
  s.but = objectif;
  if (!s.eau) { delete s.eau; delete s.but; }
}

// ---------- Sommeil ----------
const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
/** Durée d'une nuit en minutes, passage de minuit compris. */
export const dureeNuit = ({ coucher, lever }) => (minutes(lever) - minutes(coucher) + 1440) % 1440;
export const texteDuree = (m) => `${Math.floor(Math.round(m) / 60)} h ${String(Math.round(m) % 60).padStart(2, '0')}`;
/** Écart habituel entre les couchers, en minutes. Compté depuis midi, pour que 23 h 50 et 0 h 10 soient proches. */
export function ecartCouchers(nuits) {
  const l = nuits.map((n) => (minutes(n.coucher) + 720) % 1440), m = moy(l);
  return l.length ? Math.sqrt(moy(l.map((x) => (x - m) ** 2))) : null;
}

// ---------- Forme ----------
export const noteForme = (f) => (f ? moy(Object.keys(FORME).map((k) => f[k]).filter(Boolean)) : null);
export const motForme = (n) => (n >= 3.7 ? 'Bonne récupération' : n >= 2.5 ? 'Récupération moyenne' : 'Récupération faible');
/** Piste si la récupération est basse un jour de séance soutenue. Rien n'est changé dans le programme. */
export function conseilForme(etat, cle, auj) {
  const s = suiviDu(etat, cle), n = noteForme(s.forme), court = s.nuit && dureeNuit(s.nuit) < 360;
  if (!(n !== null && n < 2.5) && !court) return '';
  const dure = comptees(etat, cle, auj).some((x) => x.statut === 'prevue' && x.intensite >= 1);
  const cause = n !== null && n < 2.5 ? 'Tu récupères mal aujourd’hui' : 'Ta nuit a été courte';
  return dure ? `${cause}. En cas de fatigue, alléger ou décaler ta séance est une option.` : `${cause}. Une soirée calme et un coucher plus tôt peuvent aider.`;
}

// ---------- Corps ----------
/** Mesures d'un type, de la plus ancienne à la plus récente. */
export const mesures = (etat, k) => Object.keys(etat.suivi).sort().filter((c) => etat.suivi[c].corps?.[k]).map((cle) => ({ cle, v: etat.suivi[cle].corps[k] }));
/** Note des mesures. Le poids le plus récent devient celui du profil, donc des calculs. */
export function noterCorps(etat, cle, valeurs) {
  const s = suiviEcrit(etat, cle), corps = Object.fromEntries(Object.entries(valeurs).filter(([, v]) => v));
  if (Object.keys(corps).length) s.corps = corps; else delete s.corps;
  const dernier = mesures(etat, 'poids').at(-1);
  if (dernier && etat.profil) etat.profil.poids = dernier.v;
}

// ---------- Compléments ----------
export const actifs = (etat) => etat.complements.filter((c) => c.actif);
/** Compléments prévus ce jour-là, selon les jours choisis. */
export const prevus = (etat, cle) => actifs(etat).filter((c) => cle >= c.debut && c.jours.includes(jourSemaine(cle)));
export const prisesDe = (etat, cle, id) => (suiviDu(etat, cle).prises || []).filter((p) => p.c === id);
/** Enregistre une prise avec ses apports du moment : corriger la fiche plus tard ne réécrit pas le passé. */
export function prendre(etat, cle, c, heure, n = 1) {
  const q = Math.round(c.dose * n * 100) / 100, pris = c.stock === null ? 0 : Math.min(c.stock, q);
  if (c.stock !== null) c.stock = Math.round((c.stock - pris) * 100) / 100;
  const p = { id: nouvelId(), c: c.id, nom: c.nom, q, unite: c.unite, heure, pris, ...Object.fromEntries(MACROS.map((k) => [k, c[k] === null ? null : Math.round(c[k] * n * 10) / 10])) };
  (suiviEcrit(etat, cle).prises ||= []).push(p);
  return p;
}
export function annulerPrise(etat, cle, id) {
  const s = suiviDu(etat, cle), p = s.prises?.find((x) => x.id === id);
  if (!p) return;
  s.prises = s.prises.filter((x) => x !== p);
  if (!s.prises.length) delete s.prises;
  const c = etat.complements.find((x) => x.id === p.c);
  if (c && c.stock !== null) c.stock = Math.round((c.stock + p.pris) * 100) / 100;
}
export const apportsPrises = (etat, cle) => additionner((suiviDu(etat, cle).prises || []).map((p) => ({ ...ZERO(), ...Object.fromEntries(MACROS.map((k) => [k, p[k] || 0])) })));
export const dosesRestantes = (c) => (c.stock === null ? null : Math.floor(c.stock / c.dose + 1e-9));

// ---------- Bilan de la semaine ----------
const n0 = (x) => Math.round(x).toLocaleString('fr-FR');
const MINI = 3; // en dessous de trois jours notés, on ne conclut rien
/**
 * Bilan du lundi au dimanche. `objectif(cle)` donne le repère du jour.
 * La journée en cours est incomplète : elle ne compte pas pour les repas et l'eau.
 */
export function bilanSemaine(etat, debut, auj, objectif) {
  const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(debut, i)).filter((c) => c <= auj), finis = jours.filter((c) => c < auj);
  const manges = finis.map((cle) => ({ cle, repas: (etat.jours[cle]?.repas || []).filter((r) => r.mange) })).filter((x) => x.repas.length)
    .map(({ cle, repas }) => ({ t: additionner([...repas.map((r) => apports(r.items)), apportsPrises(etat, cle)]), o: objectif(cle) }));
  const eau = finis.map((c) => suiviDu(etat, c)).filter((s) => s.eau);
  const nuits = jours.map((c) => suiviDu(etat, c).nuit).filter(Boolean);
  const formes = jours.map((c) => noteForme(suiviDu(etat, c).forme)).filter((x) => x !== null);
  const sport = (de, liste) => {
    const l = liste.flatMap((c) => seancesDuJour(etat, c).map((s) => ({ c, s }))).filter(({ c, s }) => s.statut === 'faite' || c < auj);
    const f = l.filter(({ s }) => s.statut === 'faite');
    return { faites: f.length, total: l.length, aConfirmer: l.filter(({ s }) => s.statut === 'prevue').length, minutes: f.reduce((t, { s }) => t + s.duree, 0), charge: f.reduce((t, { s }) => t + s.duree * (s.intensite + 1), 0) };
  };
  const avant = Array.from({ length: 7 }, (_, i) => ajouterJours(debut, i - 7)), s = sport(debut, jours), sAvant = sport(avant[0], avant);
  const poids = mesures(etat, 'poids'), ici = poids.filter((p) => p.cle >= debut && p.cle <= jours.at(-1)), ref = poids.filter((p) => p.cle < debut && p.cle >= ajouterJours(debut, -7));
  const ventre = mesures(etat, 'ventre'), vIci = ventre.filter((p) => p.cle >= debut && p.cle <= jours.at(-1)).at(-1), vRef = ventre.filter((p) => p.cle < debut).at(-1);
  const prises = finis.reduce((t, c) => { for (const x of prevus(etat, c)) { t.prevues++; if (prisesDe(etat, c, x.id).length) t.prises++; } return t; }, { prevues: 0, prises: 0 });

  const res = {
    debut, fin: ajouterJours(debut, 6), enCours: ajouterJours(debut, 6) >= auj, finis: finis.length,
    nutrition: { n: manges.length, kcal: moy(manges.map((x) => x.t.kcal)), but: moy(manges.map((x) => x.o.kcal)), prot: moy(manges.map((x) => x.t.prot)), butProt: moy(manges.map((x) => x.o.prot)) },
    eau: { n: eau.length, ml: moy(eau.map((x) => x.eau)), atteints: eau.filter((x) => x.eau >= x.but).length, part: moy(eau.map((x) => x.eau / x.but)) },
    sommeil: { n: nuits.length, duree: moy(nuits.map(dureeNuit)), qualite: moy(nuits.map((x) => x.qualite).filter(Boolean)), ecart: ecartCouchers(nuits) },
    forme: { n: formes.length, note: moy(formes) },
    sport: { ...s, avant: sAvant }, prises,
    corps: { poids: ici.length ? moy(ici.map((p) => p.v)) : null, delta: ici.length && ref.length ? moy(ici.map((p) => p.v)) - moy(ref.map((p) => p.v)) : null, ventre: vIci?.v ?? null, deltaVentre: vIci && vRef ? vIci.v - vRef.v : null },
    plus: [], axes: [], manque: [],
  };
  conclure(res, etat);
  return res;
}

/** Points positifs et axes, seulement quand il y a assez de jours notés. */
function conclure(b, etat) {
  const { nutrition: n, eau, sommeil: d, forme: f, sport: s, corps } = b, { profil } = etat, axes = [];
  const axe = (poids, t) => axes.push([poids, t]);
  if (n.n >= MINI) {
    const r = n.kcal / n.but;
    if (r < 0.7) axe(9, 'Tes repas notés sont très en dessous de ton repère. Si tu as tout noté, mange davantage, et parles-en à un professionnel de santé si ça dure.');
    else if (Math.abs(r - 1) <= 0.1) b.plus.push('Calories proches de ton repère.');
    else axe(5, `En moyenne ${n0(Math.abs(n.kcal - n.but))} kcal ${r > 1 ? 'au-dessus' : 'en dessous'} de ton repère par jour. Recompose tes journées pour t’en rapprocher.`);
    if (n.prot >= n.butProt * 0.9) b.plus.push('Protéines au rendez-vous.');
    else if (n.prot < n.butProt * 0.8) axe(4, `Il manque environ ${n0(n.butProt - n.prot)} g de protéines par jour.`);
  } else b.manque.push('repas');
  if (eau.n >= MINI) {
    if (eau.part >= 0.95) b.plus.push('Bonne hydratation.');
    else if (eau.part < 0.8) axe(3, 'Tu bois moins que ton repère. Un verre à chaque repas aide déjà.');
  } else b.manque.push('eau');
  if (d.n >= MINI) {
    const but = etat.reglages.nuit;
    if (d.duree >= but - 30) b.plus.push(`Nuits assez longues : ${texteDuree(d.duree)} en moyenne.`);
    else if (d.duree < but - 60) axe(7, `Tu dors ${texteDuree(d.duree)} en moyenne, pour un objectif de ${texteDuree(but)}.`);
    if (d.ecart <= 30) b.plus.push('Heures de coucher régulières.');
    else if (d.ecart > 60) axe(3, 'Tes heures de coucher varient beaucoup d’un jour à l’autre.');
  } else b.manque.push('sommeil');
  if (f.n >= MINI) {
    if (f.note >= 3.7) b.plus.push('Tu récupères bien.');
    else if (f.note < 2.5) axe(8, 'Tu récupères mal cette semaine. Prévois des jours plus légers, et consulte si la fatigue persiste.');
  } else b.manque.push('forme');
  if (s.faites && s.faites === s.total) b.plus.push(`${s.faites > 1 ? `Tes ${s.faites} séances prévues sont faites` : 'Ta séance prévue est faite'}.`);
  if (s.aConfirmer) axe(2, `${s.aConfirmer} séance${s.aConfirmer > 1 ? 's' : ''} à confirmer pour un bilan juste.`);
  if (s.avant.charge > 0 && s.faites > 1 && s.charge > s.avant.charge * 1.5) axe(6, 'Ta charge d’entraînement a nettement augmenté par rapport à la semaine d’avant. Surveille ta récupération.');
  if (corps.delta !== null) {
    // Sans déficit permis (mineur, maigreur), une perte n'est jamais présentée comme un progrès.
    const part = corps.delta / corps.poids * 100, protege = !!ajustement(profil).motif, vise = protege ? 'maintien' : profil.objectif;
    if (part < -1) axe(8, 'Ton poids baisse vite. Un écart d’une semaine peut venir de l’eau ; si ça continue, mange davantage.');
    else if (['perte', 'seche'].includes(vise) && part <= -0.2) b.plus.push('Ton poids baisse à un rythme raisonnable.');
    else if (vise === 'masse' && part >= 0.1 && part <= 0.6) b.plus.push('Ton poids monte à un rythme raisonnable.');
    else if (vise === 'masse' && part > 1) axe(3, 'Ton poids monte vite. Un écart d’une semaine peut venir de l’eau.');
    else if (['maintien', 'performance', 'habitudes'].includes(vise) && Math.abs(part) <= 0.5) b.plus.push('Poids stable.');
  }
  b.axes = axes.sort((x, y) => y[0] - x[0]).slice(0, 3).map(([, t]) => t);
}
