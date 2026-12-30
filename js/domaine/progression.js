// Analyse des séances faites. Seules les séances confirmées comptent.
import { ajouterJours, lundi } from './dates.js';
import { exercice } from './sport.js';

export function seancesFaites(etat) {
  return Object.keys(etat.jours).sort().flatMap((cle) => etat.jours[cle].sport.filter((s) => s.statut === 'faite')
    .sort((a, b) => a.heure.localeCompare(b.heure)).map((s) => ({ cle, s })));
}

/** Charge maximale estimée sur une répétition (formule d'Epley). Peu fiable au-delà de 12 répétitions. */
export const unRM = ({ reps, kg }) => (!kg || !reps || reps > 12 ? null : reps === 1 ? kg : kg * (1 + reps / 30));
export const volume = (series) => series.reduce((t, s) => t + (s.reps || 0) * (s.kg || 0), 0);
const max = (l) => { const v = l.filter((x) => typeof x === 'number'); return v.length ? Math.max(...v) : null; };
const somme = (l) => l.reduce((t, x) => t + (x || 0), 0);

/** Mesures suivies par type d'exercice ; la première est la principale. */
export const MESURES = {
  charge: { kg: ['Charge max', 'kg'], rm: ['1RM estimé', 'kg'], volume: ['Volume', 'kg'] },
  corps: { reps: ['Répétitions max', 'rép.'], total: ['Total', 'rép.'] },
  temps: { sec: ['Durée max', 's'] },
  distance: { km: ['Distance', 'km'], min: ['Durée', 'min'] },
};
export function mesurer(series, mode) {
  if (mode === 'charge') return { kg: max(series.map((s) => s.kg)), rm: max(series.map(unRM)), volume: volume(series) || null };
  if (mode === 'corps') return { reps: max(series.map((s) => s.reps)), total: somme(series.map((s) => s.reps)) || null };
  if (mode === 'temps') return { sec: max(series.map((s) => s.sec)) };
  return { km: somme(series.map((s) => s.km)) || null, min: somme(series.map((s) => s.min)) || null };
}

/** Passages d'un exercice, du plus ancien au plus récent. `sauf` : séance à ignorer. */
export function historique(etat, ex, sauf = null) {
  const { mode } = exercice(etat, ex), res = [];
  for (const { cle, s } of seancesFaites(etat)) {
    const exos = s.exos.filter((e) => e.ex === ex && e.series.length);
    if (s.id === sauf || !exos.length) continue;
    const series = exos.flatMap((e) => e.series);
    res.push({ cle, series, ressenti: exos[0].ressenti ?? s.ressenti, note: exos.map((e) => e.note).filter(Boolean).join(' · '), m: mesurer(series, mode) });
  }
  return res;
}

/** Meilleures valeurs et date du premier jour où elles ont été atteintes. */
export function records(hist, mode) {
  return Object.keys(MESURES[mode]).map((k) => {
    let r = null;
    for (const h of hist) if (h.m[k] !== null && (!r || h.m[k] > r.valeur)) r = { k, valeur: h.m[k], cle: h.cle };
    return r;
  }).filter(Boolean);
}

/** Records principaux battus par une séance, face à toutes les autres séances faites. */
export function recordsBattus(etat, seance) {
  return [...new Set(seance.exos.map((e) => e.ex))].filter((ex) => {
    const { mode } = exercice(etat, ex), k = Object.keys(MESURES[mode])[0];
    const avant = records(historique(etat, ex, seance.id), mode).find((r) => r.k === k);
    const ici = mesurer(seance.exos.filter((e) => e.ex === ex).flatMap((e) => e.series), mode)[k];
    return avant && ici > avant.valeur;
  });
}

const kilos = (x) => `${x.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} kg`;
/** Piste pour la prochaine fois. C'est une idée affichée : aucune charge n'est jamais changée. */
export function piste(hist, { mode, groupe }) {
  const d = hist.at(-1);
  if (!d) return null;
  if (d.ressenti !== null && d.ressenti <= 2) return 'La dernière fois était dure : refais la même chose avant d’augmenter.';
  const k = Object.keys(MESURES[mode])[0], [a, b, c] = hist.slice(-3).map((h) => h.m[k]);
  if (c && a > b && b > c) return 'Tes deux dernières séances sont en baisse. Allège ou accorde-toi plus de repos.';
  if (mode === 'charge') {
    if (!d.m.kg) return null;
    const reps = Math.min(...d.series.filter((s) => s.kg === d.m.kg).map((s) => s.reps || 0));
    if (reps < 1) return null;
    const pas = ['quadris', 'ischios', 'fessiers', 'dos'].includes(groupe) ? 5 : 2.5;
    // Pas plus de 10 % d'un coup : sur une petite charge, mieux vaut gagner des répétitions.
    if (reps >= 12 && pas <= d.m.kg * 0.1) return `Piste : ${kilos(d.m.kg + pas)} avec 8 à 10 répétitions.`;
    return `Piste : une répétition de plus par série à ${kilos(d.m.kg)}.`;
  }
  if (mode === 'corps') return d.m.reps ? `Piste : ${d.m.reps + 1} répétitions sur ta première série.` : null;
  if (mode === 'temps') return d.m.sec ? `Piste : tenir ${d.m.sec + 5} secondes.` : null;
  return d.m.km ? 'Piste : la même distance un peu plus vite, ou quelques minutes de plus.' : null;
}

/** Totaux par semaine, du lundi au dimanche, la dernière étant en cours. */
export function semaines(etat, aujourdhui, nb = 8) {
  const debut = lundi(aujourdhui);
  const res = Array.from({ length: nb }, (_, i) => ({ cle: ajouterJours(debut, (i - nb + 1) * 7), seances: 0, minutes: 0, volume: 0, charge: 0 }));
  const parCle = new Map(res.map((x) => [x.cle, x]));
  for (const { cle, s } of seancesFaites(etat)) {
    const x = parCle.get(lundi(cle));
    if (!x || cle > aujourdhui) continue;
    x.seances++;
    x.minutes += s.duree;
    x.charge += s.duree * (s.intensite + 1);
    x.volume += somme(s.exos.map((e) => volume(e.series)));
  }
  return res;
}

/** Répartition sur les `nb` derniers jours : temps par sport et séries par muscle. */
export function repartition(etat, aujourdhui, nb = 28) {
  const depuis = ajouterJours(aujourdhui, 1 - nb), sports = {}, groupes = {};
  for (const { cle, s } of seancesFaites(etat)) {
    if (cle < depuis || cle > aujourdhui) continue;
    (sports[s.type] ||= { n: 0, minutes: 0 }).n++;
    sports[s.type].minutes += s.duree;
    for (const e of s.exos) { const g = exercice(etat, e.ex).groupe; groupes[g] = (groupes[g] || 0) + e.series.length; }
  }
  return {
    sports: Object.entries(sports).sort((a, b) => b[1].n - a[1].n || b[1].minutes - a[1].minutes),
    groupes: Object.entries(groupes).sort((a, b) => b[1] - a[1]),
  };
}
