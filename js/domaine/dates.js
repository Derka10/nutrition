// Dates locales au format AAAA-MM-JJ.

/** Date locale, sans passer par UTC pour ne pas décaler le jour. */
export function cleDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const enDate = (cle, n = 0) => { const [a, m, j] = cle.split('-').map(Number); return new Date(a, m - 1, j + n, 12); };
export const ajouterJours = (cle, n) => cleDate(enDate(cle, n));
export const ecartJours = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);
/** 1 = lundi … 7 = dimanche. */
export const jourSemaine = (cle) => enDate(cle).getDay() || 7;
export const lundi = (cle) => ajouterJours(cle, 1 - jourSemaine(cle));
/** Vrai seulement pour une date qui existe (pas de 31 février). */
export const dateValide = (cle) => typeof cle === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cle) && ajouterJours(cle, 0) === cle;
