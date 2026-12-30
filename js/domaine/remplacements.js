// Remplacer un ingrédient manquant par un proche, avec une quantité équivalente.
import { ALIMENTS } from '../data/aliments.js';
import { apports, arrondir, compatible, famille } from './cuisine.js';

// [ce qui doit rester égal, aliments au même rôle en cuisine]. `g` : même poids.
const GROUPES = [
  ['prot', 'poulet dinde porc boeufFilet boeufHache cabillaud merlu saumon crevettes tofu'],
  ['prot', 'jambon jambonCru saumonFume thon sardines'],
  ['prot', 'thon sardines crevettes saumon poulet poisChiches'],
  ['gluc', 'riz basmati quinoa boulgour semoule pates patesCompletes nouilles'],
  ['gluc', 'gnocchi pdt patateDouce pates'],
  ['gluc', 'pain baguette pita tortilla galetteRiz'],
  ['gluc', 'avoine muesli'],
  ['g', 'lentilles poisChiches haricotsRouges haricotsBlancs'],
  ['g', 'fromageBlanc petitSuisse yaourtGrec'],
  ['g', 'lait laitSoja'],
  ['kcal', 'mozzarella feta chevre emmental parmesan'],
  ['g', 'creme laitCoco yaourtGrec'],
  ['lip', 'beurre huileOlive'],
  ['g', 'courgette aubergine poivron champignon tomate fenouil'],
  ['g', 'brocoli chouFleur haricotVert carotte poireau petitsPois courge asperge'],
  ['g', 'salade epinard concombre tomateCerise tomate endive radis betterave'],
  ['g', 'epinardSurgele epinard brocoli'],
  ['g', 'tomatePelee tomateCoulis tomate'],
  ['g', 'mais petitsPois'],
  ['gluc', 'banane pomme poire orange kiwi fraise myrtille mangue compote clementine abricot melon pasteque raisin cerise figue kaki'],
  ['gluc', 'raisinSec datte'],
  ['kcal', 'amande noix cajou cacahuete'],
  ['g', 'basilic persil coriandre'],
  ['g', 'curry paprika cumin'],
].map(([mesure, l]) => ({ mesure, l: l.split(' ') }));

/**
 * Alternatives pour l'ingrédient `i` d'un plat, les plus proches d'abord.
 * Ce qui est en stock en quantité suffisante passe devant. Allergies, régime et refus sont respectés.
 */
export function remplacements(items, i, profil, dispo = new Map(), max = 5) {
  const { a, g } = items[i], base = famille(a), avant = apports([items[i]]), presents = new Set(items.map((x) => famille(x.a)));
  const vus = new Map();
  for (const { mesure, l } of GROUPES) {
    if (!l.includes(base)) continue;
    for (const b of l) {
      if (presents.has(b) || vus.has(b) || !compatible([{ a: b, g: 1 }], profil)) continue;
      const juste = mesure === 'g' || !ALIMENTS[b][mesure] ? g : g * ALIMENTS[a][mesure] / ALIMENTS[b][mesure];
      // Entre la moitié et le double : au-delà, le plat ne ressemblerait plus à rien.
      const q = arrondir(b, Math.min(g * 2, Math.max(g / 2, juste))), n = apports([{ a: b, g: q }]);
      if (Math.abs(n.kcal - avant.kcal) > 200) continue; // ce ne serait plus un équivalent
      const enStock = (dispo.get(b) || 0) >= q * 0.95;
      const ecart = Math.abs(n.kcal - avant.kcal) / Math.max(avant.kcal, 40) + Math.abs(n.prot - avant.prot) / Math.max(avant.prot, 8) * 0.5;
      const prix = ((ALIMENTS[b].prix || 0) * q - (ALIMENTS[a].prix ?? ALIMENTS[b].prix) * g) / 1000;
      vus.set(b, { a: b, g: q, n, kcal: n.kcal - avant.kcal, prot: n.prot - avant.prot, prix, enStock, note: (enStock ? 10 : 0) - ecart - Math.max(0, prix) * 0.3 - (ALIMENTS[b].type === ALIMENTS[a].type ? 0 : 0.2) });
    }
  }
  return [...vus.values()].sort((x, y) => y.note - x.note).slice(0, max);
}
export const TOUS_REMPLACABLES = [...new Set(GROUPES.flatMap((x) => x.l))];
