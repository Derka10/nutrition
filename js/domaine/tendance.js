// Ajuste l'objectif calorique à la tendance réelle du poids. L'app propose, l'utilisateur décide.
import { ACTIVITES, ajustement, besoins, metabolismeBase } from './besoins.js';
import { additionner, apports } from './cuisine.js';
import { ajouterJours, ecartJours } from './dates.js';
import { comptees } from './sport.js';
import { apportsPrises, mesures } from './suivi.js';

const FENETRE = 28, KCAL_PAR_KG = 7700;
export const AJUST_MAX = 400;

/** Pente du poids en kg par semaine sur quatre semaines, ou null si les pesées ne suffisent pas. */
export function pente(etat, auj) {
  const l = mesures(etat, 'poids').filter((p) => p.cle > ajouterJours(auj, -FENETRE) && p.cle <= auj);
  if (l.length < 4 || ecartJours(l[0].cle, l.at(-1).cle) < 14) return null;
  const x = l.map((p) => ecartJours(l[0].cle, p.cle)), mx = x.reduce((a, b) => a + b, 0) / x.length, my = l.reduce((t, p) => t + p.v, 0) / l.length;
  const parJour = x.reduce((t, xi, i) => t + (xi - mx) * (l[i].v - my), 0) / x.reduce((t, xi) => t + (xi - mx) ** 2, 0);
  return { parSemaine: parJour * 7, n: l.length, jours: ecartJours(l[0].cle, l.at(-1).cle) };
}

/**
 * { etat: 'attente' | 'ok' | 'ecart-repas' | 'proposer', ... }.
 * Ne propose rien tant que les repas notés ne suivent pas l'objectif : c'est alors le suivi qu'il faut revoir, pas l'objectif.
 */
export function proposition(etat, auj) {
  const p = etat.profil, t = pente(etat, auj);
  if (!t) return { etat: 'attente' };
  const attendu = metabolismeBase(p) * ACTIVITES[p.activite].facteur * ajustement(p).valeur * 7 / KCAL_PAR_KG, ecart = t.parSemaine - attendu;
  const base = { ...t, attendu, ecart };
  if (p.ajustLe && ecartJours(p.ajustLe, auj) < 14) return { etat: 'ok', ...base, recent: true };
  if (Math.abs(ecart) < 0.15) return { etat: 'ok', ...base };
  const notes = [];
  for (let i = 1; i <= FENETRE; i++) {
    const cle = ajouterJours(auj, -i), l = (etat.jours[cle]?.repas || []).filter((r) => r.mange);
    if (l.length < 2) continue;
    const but = etat.jours[cle].cible?.kcal || besoins(p, comptees(etat, cle, auj)).kcal;
    notes.push(additionner([...l.map((r) => apports(r.items)), apportsPrises(etat, cle)]).kcal / but);
  }
  if (notes.length < 10) return { etat: 'attente', ...base, repas: notes.length };
  const suivi = notes.reduce((a, b) => a + b, 0) / notes.length;
  if (Math.abs(suivi - 1) > 0.1) return { etat: 'ecart-repas', ...base, suivi };
  // La moitié de l'écart, par pas de 50 : on corrige doucement puis on observe.
  const brut = -ecart * KCAL_PAR_KG / 7 / 2, pas = Math.sign(brut) * Math.min(150, Math.max(50, Math.round(Math.abs(brut) / 50) * 50));
  const ajust = Math.max(-AJUST_MAX, Math.min(AJUST_MAX, (p.ajust || 0) + pas));
  const avant = besoins(p).kcal, apres = besoins({ ...p, ajust }).kcal;
  return avant === apres ? { etat: 'ok', ...base, limite: true } : { etat: 'proposer', ...base, ajust, avant, apres };
}
