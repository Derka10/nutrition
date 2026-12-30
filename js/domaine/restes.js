// Anti-gaspillage : un légume acheté en trop oriente les plats suivants.
// `gaspi` : { restes: Map aliment -> grammes en trop, format: (aliment) => grammes vendus ensemble, duJour: Set }
import { ALIMENTS } from '../data/aliments.js';
import { GARDE } from '../data/formats.js';
import { famille } from './cuisine.js';

/** En dessous, le reste ne vaut pas un plat. */
export const RESTE_MIN = 40;
const presse = (a) => (GARDE[a] <= 5 ? 1 : GARDE[a] <= 8 ? 0.8 : 0.4);

/** Ce qui reste après avoir utilisé `g`, en rachetant des formats entiers s'il en manque. */
export function apresUsage(avant, g, format) {
  if (g <= avant) return avant - g;
  const manque = g - avant;
  // Même tolérance de 5 % que la liste de courses.
  return format ? Math.max(0, Math.max(1, Math.ceil(manque / format - 0.05)) * format - manque) : 0;
}

/**
 * Adapte un plat aux restes : la quantité d'un légume bouge un peu si cela permet de le finir.
 * Renvoie { items, utilises, bonus }. Un plat qui oblige à racheter autant ne gagne rien.
 */
export function finir(items, { restes, format, duJour }) {
  const gains = [], res = items.map((i) => {
    const a = famille(i.a), reste = restes.get(a) || 0;
    if (!GARDE[a] || reste < RESTE_MIN) return i;
    const { kcal, pas = 5 } = ALIMENTS[i.a];
    // Peu caloriques seulement : l'équilibre du repas ne change presque pas.
    const g = kcal < 60 && reste >= i.g * 0.7 ? Math.max(pas, Math.floor(Math.min(reste, Math.max(i.g, Math.min(i.g * 1.4, 300))) / pas) * pas) : i.g;
    const gain = (reste - apresUsage(reste, g, format(a))) / Math.min(reste, 150);
    if (gain < 0.25) return i;
    gains.push({ a, v: 45 * presse(a) * Math.min(gain, 1) * (duJour?.has(a) ? 0.5 : 1) });
    return g === i.g ? i : { ...i, g };
  });
  gains.sort((x, y) => y.v - x.v);
  return { items: res, utilises: gains.map((x) => x.a), bonus: gains.slice(0, 2).reduce((t, x) => t + x.v, 0) };
}

/** Met les restes à jour après un plat choisi. */
export function utiliser({ restes, format, duJour }, items) {
  for (const i of items) {
    const a = famille(i.a);
    if (!GARDE[a]) continue;
    const avant = restes.get(a) || 0;
    if (i.g > avant) duJour?.add(a);
    restes.set(a, apresUsage(avant, i.g, format(a)));
  }
}
