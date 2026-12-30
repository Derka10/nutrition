// Séances : récurrences, exceptions, séances comptées, conseils alimentaires.
import { EXERCICES, GROS_GROUPES, GROUPES } from '../data/exercices.js';
import { SPORTS, kcalSport } from './besoins.js';
import { ajouterJours, jourSemaine } from './dates.js';
import { nouvelId } from './planning.js';

export const RESSENTIS = { 1: 'Très dur', 2: 'Dur', 3: 'Correct', 4: 'Bien', 5: 'Excellent' };
export const JOURS = { 1: 'Lun', 2: 'Mar', 3: 'Mer', 4: 'Jeu', 5: 'Ven', 6: 'Sam', 7: 'Dim' };

export const exercice = (etat, id) => (Object.hasOwn(EXERCICES, id) ? EXERCICES[id] : etat.exercices[id]);
export const copierExos = (exos) => exos.map((e) => ({ ...e, series: e.series.map((s) => ({ ...s })) }));
export const groupesDe = (etat, s) => [...new Set(s.exos.map((e) => exercice(etat, e.ex)?.groupe).filter(Boolean))];

/** Le modèle tombe-t-il ce jour-là ? */
export const aLieu = (m, cle) => m.actif && m.jours.includes(jourSemaine(cle)) && cle >= m.debut && (!m.fin || cle <= m.fin);

/** Séance neuve tirée d'un modèle. `occ` : elle tient la place du modèle ce jour-là. */
export function depuisModele(m, occ = null) {
  return { id: nouvelId(), occ, nom: m.nom, type: m.type, heure: m.heure, duree: m.duree, intensite: m.intensite, statut: 'prevue', ressenti: null, note: '', exos: copierExos(m.exos) };
}

/**
 * Séances d'un jour : celles enregistrées, plus celles des modèles récurrents.
 * Une séance récurrente n'est écrite que si on la confirme, la modifie ou l'annule :
 * changer ce jour-là ne touche donc ni le modèle ni les autres semaines.
 */
export function seancesDuJour(etat, cle) {
  const ecrites = etat.jours[cle]?.sport || [];
  const prises = new Set(ecrites.map((s) => s.occ).filter(Boolean));
  const recurrentes = etat.seances.filter((m) => !prises.has(m.id) && aLieu(m, cle)).map((m) => ({ ...depuisModele(m, m.id), id: `v:${m.id}` }));
  return [...ecrites.filter((s) => s.statut !== 'annulee'), ...recurrentes].sort((a, b) => a.heure.localeCompare(b.heure));
}

/** Séances qui comptent dans les besoins : les faites, et les prévues tant que le jour n'est pas passé. */
export function comptees(etat, cle, aujourdhui) {
  return seancesDuJour(etat, cle).filter((s) => s.statut === 'faite' || (s.statut === 'prevue' && cle >= aujourdhui)).map((s) => ({ ...s, groupes: groupesDe(etat, s) }));
}

const jourEcrit = (etat, cle) => (etat.jours[cle] ||= { sport: [], temps: {}, repas: [] });

/** Écrit une séance. `origine` : jour d'où elle vient si on l'a déplacée. */
export function ecrireSeance(etat, cle, seance, origine = cle) {
  const s = { ...seance, exos: copierExos(seance.exos) };
  if (s.id.startsWith('v:')) s.id = nouvelId();
  if (origine !== cle) {
    retirerSeance(etat, origine, seance);
    s.occ = null;
  }
  const j = jourEcrit(etat, cle);
  j.sport = [...j.sport.filter((x) => x.id !== s.id && !(s.occ && x.occ === s.occ)), s];
  return s;
}

/** Retire une séance. Pour une récurrente, note l'absence ce jour-là seulement. */
export function retirerSeance(etat, cle, s) {
  const j = jourEcrit(etat, cle);
  j.sport = j.sport.filter((x) => x.id !== s.id && !(s.occ && x.occ === s.occ));
  if (s.occ) j.sport.push({ ...s, id: nouvelId(), statut: 'annulee', exos: [] });
}

const minutes = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
/** Séances prévues dont l'heure est passée, sur deux semaines. */
export function aConfirmer(etat, aujourdhui, minuteActuelle) {
  const res = [];
  for (let i = 0; i <= 14; i++) {
    const cle = ajouterJours(aujourdhui, -i);
    for (const s of seancesDuJour(etat, cle)) if (s.statut === 'prevue' && (i || minutes(s.heure) + s.duree <= minuteActuelle)) res.push({ cle, s });
  }
  return res;
}

// ---------- Conseils ----------
export const grosseSeance = (s) => s.groupes?.some((g) => GROS_GROUPES.includes(g)) || false;

const a5 = (x) => Math.round(x / 5) * 5;
/** Repères alimentaires généraux pour les séances du jour. Rien ici n'est un avis médical. */
export function conseils(profil, seances, veille = []) {
  if (!seances.length) {
    return veille.some((s) => kcalSport(s, profil.poids) >= 250)
      ? ['Repos après ta séance d’hier : garde tes protéines à chaque repas et des féculents, la récupération continue.'] : [];
  }
  const ref = Math.min(profil.poids, 27 * (profil.taille / 100) ** 2), prot = a5(ref * 0.3);
  const s = [...seances].sort((a, b) => kcalSport(b, profil.poids) - kcalSport(a, profil.poids))[0];
  const f = SPORTS[s.type].famille, c = [];
  if (f === 'endurance' && s.duree >= 60 && s.intensite >= 1) {
    c.push(`Avant : environ ${a5(ref)} g de glucides, 2 à 3 heures plus tôt${s.type === 'course' ? ', sans plat gras ni très riche en fibres, souvent mal digérés en courant' : ''}.`);
    if (s.duree >= 90) c.push('Pendant : de l’eau par petites gorgées, et 30 à 60 g de glucides par heure si l’effort dure plus d’une heure et demie.');
    c.push(`Après : des féculents et environ ${prot} g de protéines au repas suivant.`);
  } else if (f === 'force') {
    c.push('Avant : une collation légère suffit si ton dernier repas remonte à plus de 3 heures.');
    const gros = (s.groupes || []).filter((g) => GROS_GROUPES.includes(g)).map((g) => GROUPES[g].toLowerCase());
    c.push(`Après : environ ${prot} g de protéines au repas suivant${gros.length ? `, avec une bonne part de féculents car tu travailles de gros muscles (${gros.join(', ')})` : ''}.`);
  } else c.push('Effort modéré : tes repas habituels suffisent, pense surtout à boire.');
  return c;
}
