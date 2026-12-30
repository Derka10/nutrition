// Stock, péremption, liste de courses et budget. Uniquement des quantités précises.
import { ALIMENTS } from '../data/aliments.js';
import { FORMATS, GARDE, SYNONYMES } from '../data/formats.js';
import { famille } from './cuisine.js';
import { ajouterJours, ecartJours, lundi } from './dates.js';
import { nouvelId } from './planning.js';
import { RESTE_MIN, apresUsage } from './restes.js';

export const sansAccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase();

// ---------- Recherche et synonymes ----------
const cles = (a) => sansAccent(`${ALIMENTS[a].nom} ${SYNONYMES[a] || ''}`);
/** Aliments dont le nom ou un synonyme contient tous les mots. */
export function chercherAliments(q, max = 8) {
  const mots = sansAccent(q.trim()).split(/\s+/).filter(Boolean);
  if (!mots.length) return [];
  const debut = (a) => (sansAccent(a.nom).startsWith(mots[0]) ? 0 : 1);
  // Au pluriel comme au singulier.
  return Object.values(ALIMENTS).filter((a) => mots.every((m) => cles(a.id).includes(m) || (m.length > 3 && /[sx]$/.test(m) && cles(a.id).includes(m.slice(0, -1)))))
    .sort((a, b) => !!b.produit?.favori - !!a.produit?.favori || debut(a) - debut(b) || a.nom.length - b.nom.length).slice(0, max);
}

const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'en', 'au', 'aux', 'et', 'sans', 'a', 'type', 'mg']);
const jetons = (s) => sansAccent(s).split(/[^a-z]+/).filter((m) => m.length > 1 && !VIDES.has(m)).map((m) => (m.length > 3 ? m.replace(/e?s$/, '') : m));
/** Aliment générique probable d'un produit scanné, ou null. Seulement une suggestion, à valider. */
export function deviner(nom) {
  const mots = new Set(jetons(nom));
  let mieux = null;
  for (const a of Object.values(ALIMENTS)) {
    if (a.produit) continue;
    const base = jetons(a.nom.replace(/\(.*?\)/g, '')), syn = jetons(SYNONYMES[a.id] || '');
    const note = base.every((m) => mots.has(m)) ? base.length + 0.5 : syn.filter((m) => mots.has(m)).length;
    if (note >= 1 && (!mieux || note > mieux.note)) mieux = { id: a.id, note };
  }
  return mieux?.id ?? null;
}

// ---------- Formats de vente ----------
/** « 6 x 125 g », « 1,5 L », « 33 cl » → grammes ou millilitres, sinon null. */
export function lireQuantite(texte) {
  const m = /(?:(\d+)\s*[x×*]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i.exec(texte || '');
  if (!m) return null;
  const g = (m[1] ? +m[1] : 1) * +m[2].replace(',', '.') * { kg: 1000, g: 1, ml: 1, cl: 10, l: 1000 }[m[3].toLowerCase()];
  return g >= 1 && g <= 50000 ? Math.round(g) : null;
}
const prixDe = (etat, a) => etat.prix[etat.magasin]?.[a];
/** Vendu à la pièce ou au poids : son prix se note au kilo et ne change pas la quantité à prendre. */
export const auPoids = (a) => !FORMATS[a] && !ALIMENTS[a].produit;
/** Format d'achat : celui que tu as noté, sinon le format courant, sinon la pièce. */
export function formatDe(etat, a) {
  const x = ALIMENTS[a], note = prixDe(etat, a);
  if (note && !auPoids(a)) return { g: note.g, nom: FORMATS[a]?.nom || 'paquet' };
  if (FORMATS[a]) return FORMATS[a];
  if (x.produit) { const g = lireQuantite(x.produit.quantite); return g ? { g, nom: 'paquet' } : null; }
  return x.u.unite ? { g: x.u.unite, nom: 'pièce' } : null;
}
/** Épices, sauces et huile : souvent déjà au placard, à vérifier plutôt qu'à racheter. */
export const auPlacard = (a) => (ALIMENTS[a].fixe && ALIMENTS[a].rayon === 'Épicerie') || a === 'huileOlive';

// ---------- Stock ----------
export const perime = (lot, auj) => !!lot.peremption && lot.peremption < auj;
const total = (l) => l.reduce((t, x) => t + x.g, 0);

/** Grammes utilisables par aliment. Un produit dont la date est passée ne compte pas. */
export function disponible(etat, auj) {
  const m = new Map();
  for (const l of etat.stock) if (!perime(l, auj)) m.set(famille(l.a), (m.get(famille(l.a)) || 0) + l.g);
  return m;
}
export function ajouterStock(etat, { a, g, peremption = null, entree }) {
  const l = etat.stock.find((x) => x.a === a && x.peremption === peremption);
  if (l) l.g += g; else etat.stock.push({ id: nouvelId(), a, g, peremption, entree });
}
/** Retire du stock ce qui vient d'être mangé, dates les plus proches d'abord. Renvoie ce qui a été pris. */
export function deduire(etat, items, auj) {
  const pris = [];
  for (const { a, g } of items) {
    let reste = g;
    const lots = etat.stock.filter((l) => famille(l.a) === famille(a))
      .sort((x, y) => perime(x, auj) - perime(y, auj) || (y.a === a) - (x.a === a) || (x.peremption || '9').localeCompare(y.peremption || '9'));
    for (const l of lots) {
      if (reste <= 0) break;
      const q = Math.min(l.g, reste);
      l.g -= q; reste -= q;
      pris.push({ a: l.a, g: q, peremption: l.peremption, entree: l.entree });
    }
  }
  etat.stock = etat.stock.filter((l) => l.g > 0);
  return pris;
}
export function restituer(etat, pris) { for (const p of pris || []) ajouterStock(etat, p); }

/** Produits à finir : date passée ou dans `jours` jours, du plus urgent au moins urgent. */
export const aFinir = (etat, auj, jours = 3) => etat.stock.filter((l) => l.peremption && l.peremption <= ajouterJours(auj, jours))
  .map((l) => ({ ...l, reste: ecartJours(auj, l.peremption) })).sort((x, y) => x.reste - y.reste);

/** Ce que le choix des plats doit savoir du stock. */
export const contexteStock = (etat, auj) => (etat.stock.length
  ? { dispo: disponible(etat, auj), urgents: new Set(aFinir(etat, auj).filter((l) => l.reste >= 0).map((l) => famille(l.a))) } : null);
/** Ingrédients qu'il faudrait acheter pour ce plat, hors placard. */
export const manquants = (items, dispo) => items.filter((i) => !auPlacard(i.a) && (dispo.get(famille(i.a)) || 0) < i.g * 0.8);

// ---------- Liste de courses ----------
/**
 * Liste recalculée à chaque affichage depuis les repas prévus : changer un plat la met à jour.
 * Ne sont enregistrés que les choix : coches, quantités, ajouts et retraits.
 */
export function listeCourses(etat, auj) {
  const c = etat.courses, besoin = new Map(), dispo = disponible(etat, auj);
  for (let i = 0; i < c.periode; i++) {
    const cle = ajouterJours(auj, i);
    for (const r of etat.jours[cle]?.repas || []) {
      if (r.mange) continue;
      for (const { a, g } of r.items) {
        const f = famille(a);
        if (c.retires[f] >= cle) continue;
        const b = besoin.get(f) || { g: 0, repas: new Set() };
        b.g += g; b.repas.add(r.nom); besoin.set(f, b);
      }
    }
  }
  const voulus = new Map();
  for (const m of c.manuels) if (m.a) voulus.set(famille(m.a), (voulus.get(famille(m.a)) || 0) + m.g);
  const lignes = [];
  for (const a of new Set([...besoin.keys(), ...voulus.keys(), ...Object.keys(c.choix).filter((k) => c.choix[k].coche)])) {
    const b = besoin.get(a), choix = c.choix[a] || {}, stock = dispo.get(a) || 0, voulu = voulus.get(a) || 0;
    const manque = Math.max(0, (b?.g || 0) - stock), aAcheter = manque + voulu;
    if (!aAcheter && !choix.coche) continue;
    const x = ALIMENTS[a], format = formatDe(etat, a);
    // 5 % de tolérance : on n'achète pas un second paquet pour quelques grammes.
    const conseil = format ? Math.max(1, Math.ceil(aAcheter / format.g - 0.05)) : 1;
    // `choix.g` : quantité vraiment prise, quand le magasin n'en vend pas moins.
    const n = choix.n ?? conseil, achat = choix.g ?? (format ? n * format.g : Math.max(x.pas, Math.ceil(aAcheter / x.pas) * x.pas) * n);
    const note = prixDe(etat, a), prix = note ? note.prix * achat / note.g : x.prix === null ? null : x.prix * achat / 1000;
    lignes.push({ a, besoin: b?.g || 0, stock, manque, voulu, repas: [...(b?.repas || [])], format, n, achat, pris: choix.g ?? null, restera: GARDE[a] ? Math.max(0, stock + achat - (b?.g || 0)) : 0, prix, confirme: !!note, coche: !!choix.coche, placard: auPlacard(a) && !voulu && !choix.coche, rayon: x.rayon });
  }
  lignes.sort((p, q) => ALIMENTS[p.a].nom.localeCompare(ALIMENTS[q.a].nom, 'fr'));
  const comptees = lignes.filter((l) => !l.placard);
  return { lignes, libres: c.manuels.filter((m) => !m.a), total: comptees.reduce((t, l) => t + (l.prix || 0), 0), sansPrix: comptees.filter((l) => l.prix === null).length };
}

/**
 * Légumes et fruits frais qui resteront une fois les repas prévus cuisinés : Map aliment -> grammes, le plus fragile d'abord.
 * `remplace(jour, repas)` : vrai pour un repas qu'on s'apprête à changer, qui ne réserve donc rien.
 */
export function restesPrevus(etat, auj, remplace = () => false) {
  const c = etat.courses, tenu = etat.stock.length > 0, dispo = new Map(), besoin = new Map(), voulus = new Map();
  const plus = (m, a, g) => m.set(a, (m.get(a) || 0) + g);
  for (const l of etat.stock) {
    const a = famille(l.a);
    // Sans date, un légume rangé il y a trop longtemps n'est sans doute plus là, ou plus bon.
    if (GARDE[a] && !perime(l, auj) && (l.peremption || ecartJours(l.entree, auj) <= GARDE[a] * 1.5)) plus(dispo, a, l.g);
  }
  for (let i = tenu ? 0 : -1; i <= 3; i++) {
    const cle = ajouterJours(auj, i);
    for (const r of etat.jours[cle]?.repas || []) {
      // Stock tenu : un repas mangé en est déjà sorti. Sinon, on suppose le paquet entamé.
      if (remplace(cle, r) || (r.mange ? tenu : i < 0)) continue;
      for (const { a, g } of r.items) if (GARDE[famille(a)] && !(c.retires[famille(a)] >= cle)) plus(besoin, famille(a), g);
    }
  }
  for (const m of c.manuels) if (m.a && GARDE[famille(m.a)]) plus(voulus, famille(m.a), m.g);
  const res = [];
  for (const a of new Set([...dispo.keys(), ...besoin.keys(), ...voulus.keys()])) {
    const b = besoin.get(a) || 0, s = dispo.get(a) || 0, v = voulus.get(a) || 0, x = c.choix[a] || {}, f = formatDe(etat, a)?.g;
    const achete = b > s || v || x.coche, pris = achete ? x.g ?? (x.n && f ? x.n * f : null) : null;
    const reste = pris !== null ? s + pris - b : v ? apresUsage(s, b + v, f) + v : apresUsage(s, b, f);
    if (reste >= RESTE_MIN) res.push([a, Math.round(reste)]);
  }
  return new Map(res.sort((x, y) => GARDE[x[0]] - GARDE[y[0]]));
}

/** Enlève une ligne : les repas déjà prévus n'y reviendront pas, les suivants oui. */
export function retirerLigne(etat, a, auj) {
  const c = etat.courses;
  c.retires[a] = ajouterJours(auj, c.periode - 1);
  c.manuels = c.manuels.filter((m) => !m.a || famille(m.a) !== a);
  delete c.choix[a];
}

/** Range ce qui est coché : le stock augmente et les coches disparaissent. `dates` : péremption par aliment. */
export function ranger(etat, auj, dates = {}) {
  const c = etat.courses, l = listeCourses(etat, auj).lignes.filter((x) => x.coche);
  for (const x of l) {
    ajouterStock(etat, { a: x.a, g: x.achat, peremption: dates[x.a] || null, entree: auj });
  }
  c.choix = {};
  const faits = new Set(l.map((x) => x.a));
  c.manuels = c.manuels.filter((m) => (m.a ? !faits.has(famille(m.a)) : !m.coche));
  return l;
}

// ---------- Budget ----------
export const PERIODES = { jour: ['Par jour', 1], deux: ['Sur deux jours', 2], semaine: ['Par semaine', 7], mois: ['Par mois', 365.25 / 12] };
export const budgetPour = (budget, periode) => (budget ? budget.montant / PERIODES[budget.periode][1] * PERIODES[periode][1] : null);
export const depense = (etat, de, a) => etat.depenses.filter((d) => d.le >= de && d.le <= a).reduce((t, d) => t + d.montant, 0);
export const suiviBudget = (etat, auj) => ({ semaine: depense(etat, lundi(auj), auj), mois: depense(etat, `${auj.slice(0, 7)}-01`, auj) });
export function depensesParSemaine(etat, auj, nb = 8) {
  return Array.from({ length: nb }, (_, i) => { const cle = ajouterJours(lundi(auj), (i - nb + 1) * 7); return { cle, v: depense(etat, cle, ajouterJours(cle, 6)) }; });
}
export { total as totalStock };
