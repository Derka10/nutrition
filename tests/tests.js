import { ALIMENTS } from '../js/data/aliments.js';
import { besoins, kcalSport, metabolismeBase } from '../js/domaine/besoins.js';
import { adapter, apports, compatible, additionner, mesurePratique, mesurePrecise } from '../js/domaine/cuisine.js';
import { CATALOGUE, RECETTE, candidats, cibles, composer, creneauxDuJour, tempsPour } from '../js/domaine/planning.js';
import { ajouterJours, cleDate, ecartJours, lireEtat } from '../js/stockage.js';

const lignes = [];
let rates = 0;
function test(nom, f) {
  try { const info = f(); lignes.push(`ok  ${nom}${info ? ` (${info})` : ''}`); } catch (e) { rates++; lignes.push(`KO  ${nom} : ${e.message}`); }
}
const vrai = (x, m = 'attendu vrai') => { if (!x) throw new Error(m); };
const egal = (a, b) => vrai(JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} au lieu de ${JSON.stringify(b)}`);
const proche = (a, b, tol) => vrai(Math.abs(a - b) <= tol, `${a} trop loin de ${b}`);
const jette = (f) => { let ok = false; try { f(); } catch { ok = true; } vrai(ok, 'aucune erreur levée'); };
function hasard(graine) { return () => { graine = (graine * 1664525 + 1013904223) % 4294967296; return graine / 4294967296; }; }

const profil = (o = {}) => ({ age: 25, taille: 178, poids: 72, sexe: 'homme', objectif: 'maintien', activite: 'modere', regime: 'omnivore', allergies: [], refuses: [], budget: 'moyen', collation: true, temps: { pdj: 10, dej: 30, collation: 5, diner: 30 }, ...o });
const jour = (o = {}) => ({ sport: [], temps: {}, repas: [], ...o });
const foot = { type: 'football', intensite: 1, duree: 90, heure: '20:00' };

test('Données : macros cohérentes avec les calories', () => {
  for (const a of Object.values(ALIMENTS)) {
    const c = a.prot * 4 + a.gluc * 4 + a.lip * 9 + a.fib * 2;
    vrai(Math.abs(c - a.kcal) <= Math.max(16, a.kcal * 0.12), `${a.id} : ${Math.round(c)} calculées, ${a.kcal} annoncées`);
  }
  return `${Object.keys(ALIMENTS).length} aliments`;
});
test('Données : identifiants de recettes uniques et calories plausibles', () => {
  egal(new Set(CATALOGUE.map((r) => r.id)).size, CATALOGUE.length);
  for (const r of CATALOGUE) {
    const [min, max] = r.types.includes('dej') ? [430, 850] : [120, 620];
    vrai(r.n.kcal >= min && r.n.kcal <= max, `${r.id} : ${Math.round(r.n.kcal)} kcal`);
    if (r.cats.includes('express')) vrai(r.temps <= 10, `${r.id} express en ${r.temps} min`);
    if (r.cats.includes('rapide')) vrai(r.temps <= 30, `${r.id} rapide en ${r.temps} min`);
  }
  return `${CATALOGUE.length} recettes`;
});
test('Besoins : formule de Mifflin-St Jeor', () => proche(metabolismeBase(profil()), 1712.5, 0.01));
test('Besoins : les macros redonnent les calories', () => { const b = besoins(profil(), [foot]); proche(b.prot * 4 + b.gluc * 4 + b.lip * 9, b.kcal, 6); });
test('Besoins : le sport augmente les calories du jour', () => {
  const r = besoins(profil()), s = besoins(profil(), [foot]);
  proche(s.kcal - r.kcal, kcalSport(foot, 72), 10);
  vrai(s.gluc > r.gluc && s.eau > r.eau);
  return `${r.kcal} au repos, ${s.kcal} avec football`;
});
test('Besoins : ni mineur ni personne maigre en déficit', () => {
  egal(besoins(profil({ age: 16, objectif: 'seche' })).base, besoins(profil({ age: 16 })).base);
  egal(besoins(profil({ poids: 55, objectif: 'perte' })).base, besoins(profil({ poids: 55 })).base);
  vrai(besoins(profil({ objectif: 'perte' })).kcal < besoins(profil()).kcal);
});
test('Besoins : jamais sous le métabolisme de base', () => {
  for (const sexe of ['homme', 'femme', 'nc']) for (const poids of [48, 60, 80, 120]) {
    const p = profil({ sexe, poids, taille: 160, age: 60, activite: 'assis', objectif: 'seche' });
    vrai(besoins(p).base >= Math.floor(metabolismeBase(p)));
  }
});
test('Quantités : adapter puis recalculer', () => {
  const items = [{ a: 'riz', g: 80 }, { a: 'oeuf', g: 100 }];
  egal(adapter(items, 1.5), [{ a: 'riz', g: 120 }, { a: 'oeuf', g: 150 }]);
  proche(apports([{ a: 'riz', g: 200 }]).kcal, 700, 0.01);
  egal(items[0].g, 80);
});
test('Mesures : grammes et ustensiles propres à l’ingrédient', () => {
  egal(mesurePratique('huileOlive', 10), '≈ 1 c. à soupe');
  egal(mesurePratique('oeuf', 150), '≈ 3 unités');
  egal(mesurePratique('ail', 4), '≈ 1 gousse');
  egal(mesurePrecise('lait', 1250), '1,25 l');
  egal(mesurePrecise('riz', 80), '80 g');
});
test('Mesures : chaque ingrédient de recette a une mesure pratique', () => {
  const sans = new Set();
  for (const r of CATALOGUE) for (const i of r.items) if (!mesurePratique(i.a, i.g)) sans.add(`${i.a} ${i.g}`);
  egal([...sans], []);
});
test('Restrictions : jamais d’allergène ni d’aliment exclu', () => {
  for (const o of [{ allergies: ['lait'] }, { allergies: ['gluten'] }, { allergies: ['arachide', 'coque'] }, { regime: 'vegetarien' }, { regime: 'vegan' }, { regime: 'sansPorc' }, { refuses: ['poulet', 'riz'] }]) {
    const p = profil(o);
    const { repas } = composer(p, [jour(), jour({ sport: [foot] })], {}, hasard(3));
    for (const r of repas.flat()) vrai(compatible(r.items, p), `${r.nom} pour ${JSON.stringify(o)}`);
  }
  vrai(!compatible(RECETTE['pates-pesto-poulet'].items, profil({ allergies: ['coque'] })));
  vrai(!compatible(RECETTE.bolognaise.items, profil({ regime: 'vegetarien' })));
});
test('Restrictions : tous les repas sont pourvus dans les cas courants', () => {
  for (const o of [{}, { regime: 'vegetarien' }, { regime: 'vegan' }, { regime: 'pescetarien' }, { allergies: ['lait'] }, { allergies: ['gluten'] }, { allergies: ['oeuf'] }, { objectif: 'masse', poids: 85 }, { objectif: 'perte', sexe: 'femme', poids: 62, taille: 165 }]) {
    const { manques } = composer(profil(o), [jour(), jour({ sport: [foot] })], {}, hasard(5));
    vrai(!manques.length, `${JSON.stringify(o)} : ${JSON.stringify(manques)}`);
  }
});
test('Planning : calories à 8 % près et protéines suffisantes', () => {
  let pire = 0, prot = 9, exces = 0;
  for (const o of [{}, { objectif: 'masse' }, { objectif: 'seche' }, { sexe: 'femme', poids: 60, taille: 166, objectif: 'perte' }, { poids: 90, taille: 188, activite: 'debout' }]) for (const sport of [[], [foot]]) for (let g = 1; g <= 6; g++) {
    const p = profil(o), b = besoins(p, sport);
    const n = additionner(composer(p, [jour({ sport })], {}, hasard(g)).repas[0].map((r) => apports(r.items)));
    pire = Math.max(pire, Math.abs(n.kcal - b.kcal) / b.kcal);
    prot = Math.min(prot, n.prot / b.prot);
    exces += n.prot / b.prot / 60;
  }
  vrai(pire <= 0.08, `écart de ${Math.round(pire * 100)} %`);
  vrai(prot >= 0.85, `protéines à ${Math.round(prot * 100)} %`);
  vrai(exces <= 1.4, `protéines en moyenne à ${Math.round(exces * 100)} %`);
  return `protéines en moyenne ${Math.round(exces * 100)} %, pire écart ${(pire * 100).toFixed(1)} %, protéines au moins ${Math.round(prot * 100)} %`;
});
test('Planning : aucun plat en double sur deux jours', () => {
  for (let g = 1; g <= 10; g++) { const ids = composer(profil(), [jour(), jour()], {}, hasard(g)).repas.flat().map((r) => r.recette); egal(new Set(ids).size, ids.length); }
});
test('Planning : variété sur deux semaines', () => {
  let min = 99, max = 0;
  for (let g = 1; g <= 4; g++) {
    const alea = hasard(g * 7919), jours = [];
    for (let d = 0; d < 14; d++) {
      const recents = new Map();
      jours.forEach((ids, i) => { if (d - i <= 7) ids.forEach((id) => recents.set(id, d - i)); });
      const { repas } = composer(profil(), [jour({ sport: d % 3 === 1 ? [foot] : [] })], { recents }, alea);
      jours.push(repas[0].filter((r) => ['dej', 'diner'].includes(r.creneau)).map((r) => r.recette));
    }
    const compte = {};
    for (const id of jours.flat()) compte[id] = (compte[id] || 0) + 1;
    min = Math.min(min, Object.keys(compte).length);
    max = Math.max(max, ...Object.values(compte));
  }
  vrai(min >= 16 && max <= 5, `${min} plats différents, un plat servi ${max} fois`);
  return `au moins ${min} plats différents sur 28 repas, un même plat ${max} fois au plus`;
});
test('Planning : temps respecté, dîner court après une séance tardive', () => {
  const p = profil({ temps: { pdj: 10, dej: 15, collation: 5, diner: 60 } });
  egal(tempsPour(p, jour({ sport: [foot] }), 'diner'), 20);
  for (const r of composer(p, [jour({ sport: [foot] })], {}, hasard(9)).repas[0]) vrai(RECETTE[r.recette].temps <= tempsPour(p, jour({ sport: [foot] }), r.creneau), r.nom);
});
test('Planning : le sport change les plats en tête', () => {
  const p = profil(), tete = (j) => candidats(p, 'collation', { cible: cibles(p, j).collation, jour: j });
  const part = (l) => l.slice(0, 3).reduce((t, c) => t + c.n.gluc * 4 / c.n.kcal, 0);
  vrai(part(tete(jour({ sport: [foot] }))) > part(tete(jour())));
  vrai(creneauxDuJour(profil({ collation: false }), jour({ sport: [foot] })).includes('collation'));
  vrai(!creneauxDuJour(profil({ collation: false }), jour()).includes('collation'));
});
test('Planning : un repas libre reste et les autres s’adaptent', () => {
  const libre = { id: 'x', creneau: 'dej', recette: null, nom: 'Resto', items: [{ a: 'pates', g: 250 }], garde: true };
  const p = profil(), { repas } = composer(p, [jour({ repas: [libre] })], {}, hasard(4));
  vrai(repas[0].some((r) => r.id === 'x'));
  egal(repas[0].filter((r) => r.creneau === 'dej').length, 1);
  vrai(cibles(p, jour(), [libre]).diner.kcal < cibles(p, jour()).diner.kcal);
});
test('Dates : changement de mois, d’année et d’heure', () => {
  egal(ajouterJours('2026-12-31', 1), '2027-01-01');
  egal(ajouterJours('2027-03-27', 2), '2027-03-29');
  egal(ecartJours('2027-03-27', '2027-03-29'), 2);
  egal(cleDate(new Date(2026, 0, 5, 0, 5)), '2026-01-05');
});
test('Sauvegarde : aller-retour et fichier douteux', () => {
  const e = { version: 1, profil: profil(), jours: { '2026-12-30': jour({ sport: [foot], repas: [{ id: 'a', creneau: 'dej', recette: 'chili', nom: 'Chili', items: [{ a: 'riz', g: 60 }], garde: false }] }) }, favoris: ['chili', 'inconnue'] };
  const l = lireEtat(JSON.parse(JSON.stringify(e)));
  egal(l.profil.poids, 72); egal(l.favoris, ['chili']); egal(l.jours['2026-12-30'].repas[0].items, [{ a: 'riz', g: 60 }]);
  jette(() => lireEtat({})); jette(() => lireEtat({ ...e, profil: { ...e.profil, poids: 'lourd' } }));
  const sale = lireEtat({ ...e, jours: { '2026-12-30': { sport: [{ ...foot, heure: '<b>' }], repas: [{ creneau: 'dej', items: [{ a: 'constructor', g: 1 }, { a: 'riz', g: -4 }] }] } } });
  egal(sale.jours['2026-12-30'].sport, []); egal(sale.jours['2026-12-30'].repas[0].items, []);
});

document.getElementById('bilan').textContent = `${lignes.length - rates} réussis, ${rates} ratés`;
document.getElementById('bilan').className = rates ? 'ko' : '';
document.getElementById('liste').textContent = lignes.join('\n');
