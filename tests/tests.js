import { ALIMENTS, ALLERGENES } from '../js/data/aliments.js';
import { besoins, kcalSport, metabolismeBase } from '../js/domaine/besoins.js';
import { adapter, allergenes, apports, cout, coutComplet, compatible, additionner, mesurePratique, mesurePrecise } from '../js/domaine/cuisine.js';
import { CATALOGUE, RECETTE, candidats, cibles, composer, creneauxDuJour, tempsPour } from '../js/domaine/planning.js';
import { codeValide, lireImage, lireLigne, normaliser } from '../js/domaine/codebarres.js';
import { brancherProduits, chercherProduit, depuisOFF, idProduit, incoherent, lireProduit, valeursManquantes } from '../js/domaine/produits.js';
import { ajouterJours, cleDate, ecartJours, etatVide, lireEtat, valeurSerie } from '../js/stockage.js';
import { jourSemaine, lundi } from '../js/domaine/dates.js';
import { aConfirmer, comptees, conseils, depuisModele, ecrireSeance, retirerSeance, seancesDuJour } from '../js/domaine/sport.js';
import { historique, piste, records, recordsBattus, repartition, semaines, unRM } from '../js/domaine/progression.js';
import { plafond } from '../js/graphiques.js';
import { FORMATS, SYNONYMES } from '../js/data/formats.js';
import { aFinir, ajouterStock, auPlacard, budgetPour, chercherAliments, contexteStock, deduire, depensesParSemaine, deviner, disponible, formatDe, lireQuantite, listeCourses, manquants, ranger, restesPrevus, restituer, retirerLigne, suiviBudget } from '../js/domaine/courses.js';
import { GARDE } from '../js/data/formats.js';
import { apresUsage, finir, utiliser } from '../js/domaine/restes.js';
import { SAISONS, deSaison, noteSaison, saison } from '../js/domaine/saisons.js';
import { brancherPrix } from '../js/domaine/planning.js';
import { brancher } from '../js/stockage.js';
import { annulerPrise, apportsPrises, bilanSemaine, boire, conseilForme, dosesRestantes, dureeNuit, ecartCouchers, mesures, noterCorps, objectifEau, prendre, prevus } from '../js/domaine/suivi.js';
import { TOUS_REMPLACABLES, remplacements } from '../js/domaine/remplacements.js';
import { anticiper, evenements, lireICS, tempsLibres } from '../js/domaine/agenda.js';
import { MAX_PAR_JOUR, RAPPELS, planRappels, rappelsVides } from '../js/domaine/rappels.js';
import { pente, proposition } from '../js/domaine/tendance.js';
import { DONNEES, demande, demandePhoto, lireEstimation } from '../js/domaine/assistant.js';
import { adresseValide } from '../js/serveur.js';

const lignes = [];
let rates = 0;
function test(nom, f) {
  try { const info = f(); lignes.push(`ok  ${nom}${info ? ` (${info})` : ''}`); } catch (e) { rates++; lignes.push(`KO  ${nom} : ${e.message}`); }
}
async function testA(nom, f) {
  try { const info = await f(); lignes.push(`ok  ${nom}${info ? ` (${info})` : ''}`); } catch (e) { rates++; lignes.push(`KO  ${nom} : ${e.message}`); }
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

// ---------- Lot 2 ----------
const LARGEURS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'];
const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
/** Dessine un code en modules (1 = noir), marges comprises. */
function modules(code) {
  const c = [...code].map(Number), huit = c.length === 8, bits = Array(11).fill(0);
  const ajouter = (w, noir) => { for (const x of w) { for (let i = 0; i < +x; i++) bits.push(noir ? 1 : 0); noir = !noir; } };
  ajouter('111', true);
  const gauche = huit ? c.slice(0, 4) : c.slice(1, 7), droite = huit ? c.slice(4) : c.slice(7);
  gauche.forEach((d, i) => ajouter(!huit && PAR[c[0]][i] === 'G' ? [...LARGEURS[d]].reverse() : LARGEURS[d], false));
  ajouter('11111', false);
  droite.forEach((d) => ajouter(LARGEURS[d], true));
  ajouter('111', true);
  return [...bits, ...Array(11).fill(0)];
}
/** Ligne de pixels réaliste : échelle, flou, bruit, éclairage inégal, marge irrégulière. */
function photographier(code, alea, { echelle = 3.3, flou = 0.6, bruit = 12 } = {}) {
  const m = modules(code), n = Math.round(m.length * echelle) + 160, r = [];
  for (let x = 0; x < n; x++) {
    let s = 0;
    for (let k = -4; k <= 4; k++) { const v = m[Math.floor((x - 80) / echelle + k * flou / 4)] ?? 0; s += v ? 45 : 215; }
    r.push(s / 9 * (0.75 + 0.25 * x / n) + (alea() - 0.5) * 2 * bruit);
  }
  return Float32Array.from(r);
}
const cle = (s) => { const t = [...s].reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0); return s + (10 - t % 10) % 10; };
const codeAuHasard = (alea, n) => cle(Array.from({ length: n - 1 }, () => Math.floor(alea() * 10)).join(''));

test('Code-barres : clé de contrôle', () => {
  vrai(codeValide('3017620422003') && codeValide('96385074') && codeValide('036000291452'));
  vrai(!codeValide('3017620422004') && !codeValide('123') && !codeValide(''));
  egal(normaliser('036000291452'), '0036000291452');
});
test('Code-barres : lecture avec flou, bruit et tailles variées', () => {
  const alea = hasard(11);
  let lus = 0, faux = 0, total = 0;
  for (let i = 0; i < 240; i++) {
    const code = codeAuHasard(alea, i % 4 ? 13 : 8);
    const ligne = photographier(code, alea, { echelle: 2.4 + alea() * 5, flou: alea() * 0.7, bruit: 4 + alea() * 10 });
    if (i % 2) ligne.reverse();
    const lu = lireLigne(ligne);
    total++;
    if (lu === code) lus++; else if (lu) faux++;
  }
  vrai(lus / total >= 0.9, `${lus} sur ${total}`);
  vrai(faux <= 2, `${faux} lectures fausses`);
  return `${lus} lus sur ${total} en une seule ligne, ${faux} faux`;
});
test('Code-barres : aucune invention sur une image sans code', () => {
  const alea = hasard(5);
  for (let i = 0; i < 25; i++) {
    const width = 500, height = 60, data = new Uint8ClampedArray(width * height * 4);
    // Motifs verticaux irréguliers, le cas le plus trompeur (texte, rayures).
    let v = 200, reste = 0; const col = [];
    for (let x = 0; x < width; x++) { if (reste-- <= 0) { v = v > 120 ? 40 : 210; reste = 2 + alea() * 12; } col.push(v); }
    for (let k = 0; k < width * height; k++) { const g = col[k % width] + (alea() - 0.5) * 30; data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = g; data[k * 4 + 3] = 255; }
    egal(lireImage({ data, width, height }), null);
  }
});
test('Code-barres : image inclinée', () => {
  const m = modules('3017620422003'), t = document.createElement('canvas'), c = t.getContext('2d');
  t.width = 700; t.height = 320;
  for (const [angle, vertical] of [[0, false], [6, false], [-10, false], [90, true]]) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#ddd'; c.fillRect(0, 0, 700, 320);
    c.translate(350, 160); c.rotate(angle * Math.PI / 180); c.fillStyle = '#222';
    const e = vertical ? 2.4 : 4;
    m.forEach((b, i) => { if (b) c.fillRect((i - m.length / 2) * e, -70, e, 140); });
    egal(lireImage(c.getImageData(0, 0, 700, 320), { lignes: 30, vertical }), '3017620422003');
  }
});

const REPONSE = { product_name: 'Yaourt', product_name_fr: 'Yaourt nature', brands: 'Marque', quantity: '4 x 125 g', serving_quantity: '125', ingredients_text: 'milk', allergens_tags: ['en:milk', 'en:lupin'], traces_tags: ['en:nuts'], nutriments: { energy_100g: 251, proteins_100g: 4, carbohydrates_100g: 5, fat_100g: 2.5 } };
test('Produit : lecture d’Open Food Facts', () => {
  const p = depuisOFF('3017620422003', REPONSE);
  egal([p.nom, p.kcal, p.portion, p.all, p.traces, p.ml], ['Yaourt nature', 60, 125, ['lait'], ['coque'], false]);
  egal(valeursManquantes(p), []); vrai(!incoherent(p));
  vrai(depuisOFF('3017620422003', { ...REPONSE, quantity: '33 cl' }).ml);
});
test('Produit : une valeur absente ou absurde n’est jamais inventée', () => {
  egal(valeursManquantes(depuisOFF('3017620422003', { product_name: 'X' })), ['kcal', 'prot', 'gluc', 'lip']);
  egal(depuisOFF('3017620422003', { ...REPONSE, nutriments: { ...REPONSE.nutriments, proteins_100g: 400 } }).prot, null);
  vrai(!depuisOFF('3017620422003', { product_name: 'X' }).allConnus);
  egal(lireProduit({ code: '3017620422003', nom: 'X', kcal: 100 }), null);
  vrai(incoherent({ kcal: 60, prot: 20, gluc: 60, lip: 10, fib: 0 }));
});
test('Produit : calculs, allergènes et prix inconnu', () => {
  const p = lireProduit(depuisOFF('3017620422003', REPONSE)), id = idProduit(p.code);
  brancherProduits({ [p.code]: p });
  proche(apports([{ a: id, g: 250 }]).kcal, 150, 0.01);
  egal(allergenes([{ a: id, g: 1 }]), ['lait']);
  vrai(!compatible([{ a: id, g: 1 }], profil({ allergies: ['lait'] })));
  proche(cout([{ a: id, g: 100 }, { a: 'riz', g: 1000 }]), 1.5, 0.001);
  vrai(!coutComplet([{ a: id, g: 100 }]) && coutComplet([{ a: 'riz', g: 1 }]));
  egal(mesurePratique(id, 125), '≈ 1 portion');
  brancherProduits({}); vrai(!ALIMENTS[id]);
});
await testA('Produit : inconnu, panne et réponse normale', async () => {
  const rep = (status, corps) => async () => ({ status, ok: status < 400, json: async () => corps });
  egal(await chercherProduit('3017620422003', rep(404)), null);
  egal(await chercherProduit('3017620422003', rep(200, { status: 0 })), null);
  egal((await chercherProduit('3017620422003', rep(200, { status: 1, product: REPONSE }))).nom, 'Yaourt nature');
  let erreur = false; try { await chercherProduit('3017620422003', rep(503)); } catch { erreur = true; } vrai(erreur);
});
test('Journal : un repas mangé n’est jamais remplacé', () => {
  const mange = { id: 'm', creneau: 'dej', recette: 'chili', nom: 'Chili', items: RECETTE.chili.items, garde: false, mange: true };
  for (let g = 1; g <= 5; g++) {
    const { repas } = composer(profil(), [jour({ repas: [mange] })], {}, hasard(g));
    vrai(repas[0].some((r) => r.id === 'm' && r.mange)); egal(repas[0].filter((r) => r.creneau === 'dej').length, 1);
    vrai(repas[0].filter((r) => r.id !== 'm').every((r) => !r.mange));
  }
});
test('Sauvegarde : les données du lot 1 restent lisibles', () => {
  const l = lireEtat({ version: 1, profil: profil(), jours: { '2026-12-30': { sport: [foot], temps: {}, repas: [{ id: 'a', creneau: 'dej', recette: 'chili', nom: 'Chili', items: [{ a: 'riz', g: 60 }], garde: true }] } }, favoris: ['chili'] });
  egal([l.modeles, l.produits, l.favoris], [[], {}, ['chili']]);
  egal(l.jours['2026-12-30'].repas[0].mange, false); egal(l.jours['2026-12-30'].repas[0].garde, true);
});
test('Sauvegarde : journal, mes repas et produits', () => {
  const p = lireProduit({ ...depuisOFF('3017620422003', REPONSE), favori: true }), id = idProduit(p.code);
  const e = { version: 1, profil: profil(), favoris: [], produits: { [p.code]: p, faux: { code: '1', nom: '<b>' } },
    modeles: [{ id: 'z', nom: 'Bol', favori: true, items: [{ a: id, g: 125 }, { a: 'p:999', g: 5 }] }, { nom: 'Vide', items: [] }, null],
    jours: { '2026-12-29': { cible: { kcal: 2400, prot: 115, gluc: 300, lip: 75 }, repas: [{ creneau: 'dej', nom: 'Bol', items: [{ a: id, g: 125 }], mange: true }] } } };
  const l = lireEtat(JSON.parse(JSON.stringify(e)));
  egal(Object.keys(l.produits), [p.code]); vrai(l.produits[p.code].favori);
  egal(l.modeles.map((m) => [m.nom, m.favori, m.items]), [['Bol', true, [{ a: id, g: 125 }]]]);
  egal([l.jours['2026-12-29'].cible.kcal, l.jours['2026-12-29'].repas[0].mange, l.jours['2026-12-29'].repas[0].items.length], [2400, true, 1]);
  egal(lireEtat(JSON.parse(JSON.stringify(l))).modeles[0].items, l.modeles[0].items);
});
// ---------- Sport ----------
// 2026-12-29 est un mardi.
const modele = (o = {}) => ({ id: 'm1', nom: 'Foot', type: 'football', heure: '19:00', duree: 90, intensite: 2, jours: [2], debut: '2026-12-01', fin: null, actif: true, exos: [], ...o });
const avec = (o = {}) => ({ ...etatVide(), profil: profil(), ...o });
const muscu = (series, o = {}) => ({ id: `s${Math.random().toString(36).slice(2)}`, occ: null, nom: '', type: 'musculation', heure: '18:00', duree: 60, intensite: 1, statut: 'faite', ressenti: null, note: '', exos: [{ ex: 'devCouche', repos: 90, ressenti: null, note: '', series }], ...o });
const serie = (reps, kg, n = 1) => Array.from({ length: n }, () => ({ reps, kg }));
const relire = (e) => lireEtat(JSON.parse(JSON.stringify(e)));

test('Dates : jours de la semaine', () => {
  egal([jourSemaine('2026-12-29'), jourSemaine('2027-01-03'), lundi('2027-01-03'), lundi('2026-12-28')], [2, 7, '2026-12-28', '2026-12-28']);
});
test('Récurrence : bons jours, début, fin et pause', () => {
  const e = avec({ seances: [modele({ debut: '2026-12-15', fin: '2027-01-05' })] });
  const vus = Array.from({ length: 60 }, (_, i) => ajouterJours('2026-12-01', i)).filter((c) => seancesDuJour(e, c).length);
  egal(vus, ['2026-12-15', '2026-12-22', '2026-12-29', '2027-01-05']);
  e.seances[0].actif = false;
  egal(seancesDuJour(e, '2026-12-29'), []);
  egal(e.jours, {});
});
test('Récurrence : modifier ou annuler un jour ne touche pas les autres', () => {
  const e = avec({ seances: [modele()] }), avant = JSON.stringify(e.seances);
  const s = seancesDuJour(e, '2026-12-29')[0];
  ecrireSeance(e, '2026-12-29', { ...s, duree: 45 });
  egal(seancesDuJour(e, '2026-12-29').map((x) => x.duree), [45]);
  egal(seancesDuJour(e, '2027-01-05').map((x) => x.duree), [90]);
  retirerSeance(e, '2026-12-29', seancesDuJour(e, '2026-12-29')[0]);
  egal([seancesDuJour(e, '2026-12-29').length, seancesDuJour(relire(e), '2026-12-29').length, seancesDuJour(e, '2027-01-05').length], [0, 0, 1]);
  egal(JSON.stringify(e.seances), avant);
});
test('Récurrence : déplacer une séance ne la double pas', () => {
  const e = avec({ seances: [modele({ jours: [2, 4] })] }), s = seancesDuJour(e, '2026-12-29')[0];
  ecrireSeance(e, '2026-12-31', s, '2026-12-29');
  egal(['2026-12-29', '2026-12-31', '2027-01-05'].map((c) => seancesDuJour(relire(e), c).length), [0, 2, 1]);
  const deplacee = e.jours['2026-12-31'].sport[0];
  ecrireSeance(e, '2027-01-01', deplacee, '2026-12-31');
  egal(['2026-12-31', '2027-01-01'].map((c) => seancesDuJour(e, c).length), [1, 1]);
});
test('Séances : une séance prévue n’est jamais comptée comme faite', () => {
  const e = avec({ seances: [modele()] });
  egal([comptees(e, '2026-12-22', '2026-12-29').length, comptees(e, '2026-12-29', '2026-12-29').length], [0, 1]);
  egal(semaines(e, '2026-12-29').reduce((t, x) => t + x.seances, 0), 0);
  egal([aConfirmer(e, '2026-12-29', 10 * 60).length, aConfirmer(e, '2026-12-29', 21 * 60).length], [2, 3]);
  ecrireSeance(e, '2026-12-22', { ...seancesDuJour(e, '2026-12-22')[0], statut: 'faite' });
  ecrireSeance(e, '2026-12-15', { ...seancesDuJour(e, '2026-12-15')[0], statut: 'manquee' });
  egal([comptees(e, '2026-12-22', '2026-12-29').length, comptees(e, '2026-12-15', '2026-12-29').length, aConfirmer(e, '2026-12-29', 0).length], [1, 0, 0]);
});
test('Séances : le modèle reste intact quand on change les séries du jour', () => {
  const m = modele({ exos: [{ ex: 'squat', repos: null, ressenti: null, note: '', series: serie(10, 60, 3) }] }), s = depuisModele(m, m.id);
  s.exos[0].series[0].kg = 80;
  egal(m.exos[0].series[0].kg, 60);
});
test('Progression : records, volume et 1RM estimé', () => {
  const e = avec();
  ecrireSeance(e, '2026-12-01', muscu(serie(10, 60, 3)));
  ecrireSeance(e, '2026-12-08', muscu([...serie(8, 65, 2), { reps: null, kg: null }]));
  ecrireSeance(e, '2026-12-15', muscu(serie(5, 100), { statut: 'prevue' }));
  const h = historique(e, 'devCouche');
  egal(h.map((x) => [x.m.kg, x.m.volume]), [[60, 1800], [65, 1040]]);
  egal(records(h, 'charge').map((r) => [r.k, Math.round(r.valeur), r.cle]), [['kg', 65, '2026-12-08'], ['rm', 82, '2026-12-08'], ['volume', 1800, '2026-12-01']]);
  egal([unRM({ reps: 1, kg: 100 }), unRM({ reps: 20, kg: 50 }), unRM({ reps: 5, kg: null })], [100, null, null]);
  const bat = ecrireSeance(e, '2026-12-22', muscu(serie(3, 70))), non = ecrireSeance(e, '2026-12-23', muscu(serie(12, 70)));
  egal([recordsBattus(e, bat).length, recordsBattus(e, non).length], [0, 0]);
  egal(recordsBattus(e, ecrireSeance(e, '2026-12-24', muscu(serie(3, 72.5)))), ['devCouche']);
});
test('Progression : pistes prudentes, sans rien modifier', () => {
  const x = { mode: 'charge', groupe: 'pecs' }, h = (series, ressenti = null) => ({ series, ressenti, m: { kg: Math.max(...series.map((s) => s.kg)) } });
  vrai(piste([h(serie(12, 60, 3))], x).includes('62,5 kg'));
  vrai(piste([h(serie(8, 60, 3))], x).includes('répétition de plus'));
  vrai(piste([h(serie(12, 8, 3))], x).includes('répétition de plus'), 'saut trop grand sur une petite charge');
  vrai(piste([h(serie(12, 60, 3), 1)], x).includes('refais'));
  vrai(piste([h(serie(8, 70)), h(serie(8, 65)), h(serie(8, 60))], x).includes('baisse'));
  egal(piste([], x), null);
});
test('Progression : semaines et répartitions', () => {
  const e = avec();
  ecrireSeance(e, '2026-12-28', muscu(serie(10, 50, 4)));
  ecrireSeance(e, '2026-12-27', { ...depuisModele(modele()), statut: 'faite' });
  ecrireSeance(e, '2026-10-01', muscu(serie(10, 50, 4)));
  const s = semaines(e, '2026-12-30');
  egal([s.length, s[7], s[6].seances, s[6].charge], [8, { cle: '2026-12-28', seances: 1, minutes: 60, volume: 2000, charge: 120 }, 1, 270]);
  egal(repartition(e, '2026-12-30'), { sports: [['football', { n: 1, minutes: 90 }], ['musculation', { n: 1, minutes: 60 }]], groupes: [['pecs', 4]] });
});
test('Graphiques : graduations rondes et suffisantes', () => {
  for (const x of [0, 1, 3, 7, 42, 95, 180, 1234, 26500]) vrai(plafond(x) >= x && plafond(x) <= Math.max(2, x * 2), `${x} : ${plafond(x)}`);
});
test('Sport et repas : football, musculation et course diffèrent', () => {
  const p = profil(), s = (type, o = {}) => ({ type, duree: 90, intensite: 1, heure: '18:00', ...o });
  const [f, m, c] = ['football', 'musculation', 'course'].map((t) => besoins(p, [s(t)]));
  vrai(f.gluc > m.gluc && c.gluc > f.gluc && f.kcal > m.kcal);
  const h = profil({ objectif: 'habitudes' });
  vrai(besoins(h, [s('musculation')]).prot > besoins(h).prot);
  const textes = ['football', 'musculation', 'course'].map((t) => conseils(p, [s(t)]).join());
  egal(new Set(textes).size, 3);
  vrai(conseils(p, [s('musculation', { groupes: ['quadris'] })]).join().includes('quadriceps'));
  egal([conseils(p, [], [s('football')]).length, conseils(p, [], []).length], [1, 0]);
  const diner = (sp) => { const j = jour({ sport: [sp] }); return candidats(p, 'diner', { cible: cibles(p, j).diner, jour: j }).slice(0, 8); };
  const moy = (l, k) => l.reduce((t, x) => t + x.n[k] / x.n.kcal, 0) / l.length;
  vrai(moy(diner(s('course')), 'gluc') > moy(diner(s('musculation')), 'gluc'), 'dîner après course pas plus riche en glucides');
});
test('Sauvegarde : les séances des lots 1 et 2 sont reprises, à confirmer', () => {
  const l = lireEtat({ version: 1, profil: profil(), jours: { '2026-12-29': { sport: [foot, { type: 'curling', duree: 5 }], temps: {}, repas: [] } } });
  const s = l.jours['2026-12-29'].sport;
  egal(s.map((x) => [x.type, x.duree, x.heure, x.statut, x.exos.length]), [['football', 90, '20:00', 'prevue', 0]]);
  egal([l.seances, l.exercices, l.brouillon], [[], {}, null]);
});
test('Sauvegarde : séances, modèles, exercices créés et brouillon', () => {
  const e = avec({ seances: [modele({ exos: [{ ex: 'x-1', repos: 60, ressenti: null, note: 'lent', series: serie(8, 20, 2) }] })], exercices: { 'x-1': { id: 'x-1', nom: 'Tirage maison', groupe: 'dos', mode: 'charge' }, __proto__x: { nom: 'non' } } });
  const s = ecrireSeance(e, '2026-12-29', { ...seancesDuJour(e, '2026-12-29')[0], statut: 'faite', ressenti: 4, note: 'ok' });
  e.brouillon = { ...seancesDuJour(e, '2027-01-05')[0], quoi: 'seance', cle: '2027-01-05', origine: '2027-01-05', neuve: false };
  const l = relire(e);
  egal(Object.keys(l.exercices), ['x-1']);
  egal(l.seances, e.seances);
  egal(l.jours['2026-12-29'].sport[0], s);
  egal([l.brouillon.id, l.brouillon.occ, l.brouillon.exos.length], ['v:m1', 'm1', 1]);
  egal(relire(l), l);
  const sale = relire({ ...e, seances: [modele({ jours: [2, 9, 'x'], fin: '2020-01-01', exos: [{ ex: 'inconnu', series: [] }] }), { nom: 'x' }] });
  egal([sale.seances.length, sale.seances[0].jours, sale.seances[0].fin, sale.seances[0].exos], [1, [2], null, []]);
  egal([valeurSerie('reps', 9.6), valeurSerie('kg', -1), valeurSerie('kg', 22.5), valeurSerie('kg', NaN)], [10, null, 22.5, null]);
});
// ---------- Courses ----------
const AUJ = '2026-12-30', DEMAIN = '2026-12-31';
const repas = (items, o = {}) => ({ id: `r${Math.random().toString(36).slice(2)}`, creneau: 'dej', recette: null, nom: 'Plat', garde: true, mange: false, items: Object.entries(items).map(([a, g]) => ({ a, g })), ...o });
const maison = (auj, demain = [], stock = []) => { const e = avec({ jours: { [AUJ]: jour({ repas: auj }), [DEMAIN]: jour({ repas: demain }) } }); for (const [a, g, peremption = null] of stock) ajouterStock(e, { a, g, peremption, entree: AUJ }); return e; };
const lig = (e, a) => listeCourses(e, AUJ).lignes.find((l) => l.a === a);

test('Courses : formats et synonymes portent sur de vrais aliments', () => {
  for (const a of [...Object.keys(FORMATS), ...Object.keys(SYNONYMES)]) vrai(ALIMENTS[a], a);
  for (const a of Object.values(ALIMENTS)) vrai(FORMATS[a.id] || a.u.unite, `${a.id} sans format ni pièce`);
});
test('Courses : quantités additionnées, stock déduit, paquets entiers', () => {
  const e = maison([repas({ riz: 80, poulet: 150 }), repas({ poulet: 150 }, { mange: true })], [repas({ riz: 90, poulet: 400 })], [['riz', 100]]);
  egal([lig(e, 'riz').besoin, lig(e, 'riz').manque, lig(e, 'riz').n, lig(e, 'riz').achat], [170, 70, 1, 1000]);
  egal([lig(e, 'poulet').besoin, lig(e, 'poulet').n], [550, 2]);
  e.courses.periode = 1;
  egal([lig(e, 'riz'), lig(e, 'poulet').n], [undefined, 1]);
  egal(maison([repas({ poulet: 520 })]).stock.length + lig(maison([repas({ poulet: 520 })]), 'poulet').n, 1);
});
test('Courses : changer un plat met la liste à jour', () => {
  const e = maison([repas({ saumon: 125 })]);
  vrai(lig(e, 'saumon'));
  e.jours[AUJ].repas = [repas({ tofu: 150 })];
  egal([lig(e, 'saumon'), lig(e, 'tofu').n], [undefined, 1]);
});
test('Courses : un produit périmé ne couvre pas un besoin', () => {
  egal(lig(maison([repas({ poulet: 150 })], [], [['poulet', 500, '2026-12-29']]), 'poulet').manque, 150);
  egal(lig(maison([repas({ poulet: 150 })], [], [['poulet', 500, AUJ]]), 'poulet'), undefined);
});
test('Courses : placard à part, hors total', () => {
  const l = listeCourses(maison([repas({ riz: 80, curry: 2, huileOlive: 10 })]), AUJ);
  egal(l.lignes.filter((x) => x.placard).map((x) => x.a).sort(), ['curry', 'huileOlive']);
  proche(l.total, 1.5, 0.001);
  vrai(!auPlacard('ail'));
});
test('Courses : ajouts, retraits et coches', () => {
  const e = maison([repas({ riz: 80, tomate: 240 })]);
  e.courses.manuels.push({ id: 'a', a: 'riz', g: 1000 }, { id: 'b', a: null, nom: 'Papier', coche: true });
  egal([lig(e, 'riz').n, lig(e, 'tomate').n, listeCourses(e, AUJ).libres.length], [2, 2, 1]);
  retirerLigne(e, 'riz', AUJ);
  egal(lig(e, 'riz'), undefined);
  e.jours['2027-01-01'] = jour({ repas: [repas({ riz: 80 })] });
  vrai(listeCourses(e, '2027-01-01').lignes.some((l) => l.a === 'riz'), 'un nouveau repas doit revenir');
  // Coché puis repas supprimé : l'article acheté reste visible jusqu'au rangement.
  e.courses.choix.tomate = { n: 3, coche: true };
  e.jours[AUJ].repas = [];
  egal([lig(e, 'tomate').n, lig(e, 'tomate').achat], [3, 360]);
  ranger(e, AUJ, { tomate: '2027-01-04' });
  egal([e.stock.map(({ a, g, peremption }) => [a, g, peremption]), e.courses.choix, e.courses.manuels], [[['tomate', 360, '2027-01-04']], {}, []]);
});
test('Stock : planifier ne retire rien, manger retire, annuler rend', () => {
  const e = maison([repas({ poulet: 150, riz: 80 })], [], [['poulet', 200, '2027-01-05'], ['poulet', 100, '2026-12-31'], ['poulet', 50, '2026-12-01']]);
  const avant = JSON.stringify([...disponible(e, AUJ)]);
  listeCourses(e, AUJ);
  egal(JSON.stringify([...disponible(e, AUJ)]), avant);
  const pris = deduire(e, e.jours[AUJ].repas[0].items, AUJ);
  egal(pris.map((p) => [p.g, p.peremption]), [[100, '2026-12-31'], [50, '2027-01-05']]);
  egal(disponible(e, AUJ).get('poulet'), 150);
  restituer(e, pris);
  egal([JSON.stringify([...disponible(e, AUJ)]), e.stock.length], [avant, 3]);
  egal([deduire(e, [{ a: 'riz', g: 50 }], AUJ), deduire(e, [{ a: 'poulet', g: 9999 }], AUJ).reduce((t, p) => t + p.g, 0), e.stock], [[], 350, []]);
});
test('Péremption : alertes dans l’ordre', () => {
  const e = maison([], [], [['tomate', 100, '2027-01-02'], ['poulet', 100, '2026-12-29'], ['riz', 100, '2027-06-01'], ['pates', 100]]);
  egal(aFinir(e, AUJ).map((l) => [l.a, l.reste]), [['poulet', -1], ['tomate', 3]]);
  egal([...contexteStock(e, AUJ).urgents], ['tomate']);
});
test('Péremption : les produits à finir font monter leurs plats', () => {
  const p = profil(), j = jour(), cible = cibles(p, j).diner, stock = { dispo: new Map([['courgette', 600]]), urgents: new Set(['courgette']) };
  const part = (l) => l.slice(0, 8).filter((c) => c.items.some((i) => i.a === 'courgette')).length;
  const sans = part(candidats(p, 'diner', { cible, jour: j })), avecS = part(candidats(p, 'diner', { cible, jour: j, stock }));
  vrai(avecS > sans, `${avecS} contre ${sans}`);
  egal(manquants([{ a: 'courgette', g: 200 }, { a: 'riz', g: 80 }, { a: 'curry', g: 2 }], stock.dispo).map((i) => i.a), ['riz']);
  return `${sans} puis ${avecS} plats sur 8`;
});
test('Produit scanné : « compte comme » couvre le besoin', () => {
  const lait = lireProduit({ code: '3017620422003', nom: 'Leche semidesnatada', kcal: 46, prot: 3, gluc: 5, lip: 1.6, ml: true, quantite: '1 L', comme: 'lait' }), id = idProduit(lait.code);
  const e = maison([repas({ lait: 300 })]);
  e.produits[lait.code] = lait; brancher(e);
  egal([ALIMENTS[id].rayon, formatDe(e, id).g], ['Produits laitiers', 1000]);
  ajouterStock(e, { a: id, g: 1000, entree: AUJ });
  egal(lig(e, 'lait'), undefined);
  egal([deduire(e, [{ a: 'lait', g: 300 }], AUJ)[0].a, disponible(e, AUJ).get('lait')], [id, 700]);
  egal(lireProduit({ ...lait, comme: 'inconnu', rayon: 'x' }).comme, null);
  brancherProduits({});
});
test('Recherche : français, espagnol et pluriel', () => {
  for (const [q, a] of [['huevos', 'oeuf'], ['Œufs', 'oeuf'], ['arroz', 'riz'], ['tomates', 'tomate'], ['pollo', 'poulet'], ['creme fraiche', 'creme'], ['courgettes', 'courgette']]) vrai(chercherAliments(q).some((x) => x.id === a), q);
  egal([deviner('Arroz redondo Hacendado'), deviner('Pechuga de pollo'), deviner('Beurre de cacahuète'), deviner('Lessive liquide')], ['riz', 'poulet', 'cacahuete', null]);
  egal(['400 g', '1,5 L', '6 x 125 g', '33 cl', 'x'].map(lireQuantite), [400, 1500, 750, 330, null]);
});
test('Prix : celui noté remplace l’estimation, par magasin', () => {
  const e = maison([repas({ riz: 80 })]), prixRecette = CATALOGUE.map((r) => r.prix);
  egal([lig(e, 'riz').confirme, lig(e, 'riz').prix], [false, 1.5]);
  e.prix.mercadona = { riz: { g: 500, prix: 1, le: AUJ } }; brancher(e);
  egal([lig(e, 'riz').confirme, lig(e, 'riz').prix, ALIMENTS.riz.prix], [true, 1, 2]);
  e.jours[AUJ].repas.push(repas({ banane: 200 })); e.prix.mercadona.banane = { g: 1000, prix: 2, le: AUJ };
  egal([lig(e, 'banane').n, lig(e, 'banane').achat, lig(e, 'banane').prix], [2, 220, 0.44]);
  e.magasins.push({ id: 'm-2', nom: 'Lidl' }); e.magasin = 'm-2'; brancher(e);
  egal([lig(e, 'riz').confirme, ALIMENTS.riz.prix], [false, 1.5]);
  brancherPrix(); egal(CATALOGUE.map((r) => r.prix), prixRecette);
});
test('Budget : périodes et suivi', () => {
  const b = { montant: 70, periode: 'semaine' };
  egal([budgetPour(b, 'jour'), budgetPour(b, 'deux'), Math.round(budgetPour(b, 'mois')), budgetPour(null, 'jour')], [10, 20, 304, null]);
  const e = avec({ depenses: [['2026-12-28', 20], ['2026-12-30', 5.5], ['2026-12-27', 10], ['2026-11-30', 99]].map(([le, montant]) => ({ le, montant })) });
  egal(suiviBudget(e, AUJ), { semaine: 25.5, mois: 35.5 });
  egal(depensesParSemaine(e, AUJ).slice(-2).map((x) => x.v), [10, 25.5]);
});
test('Budget : un petit budget donne des journées moins chères', () => {
  const p = profil(), moy = (o) => { const h = hasard(7); let t = 0; for (let i = 0; i < 12; i++) t += cout(composer(p, [jour()], o, h).repas[0].flatMap((r) => r.items)); return t / 12; };
  const libre = moy({}), serre = moy({ budgetJour: 4 });
  vrai(serre < libre, `${serre} contre ${libre}`);
  const top = (budget) => candidats(profil({ budget }), 'dej', { cible: cibles(p, jour()).dej, jour: jour() }).slice(0, 8).reduce((t, c) => t + c.recette.n.prot / c.recette.prix, 0);
  vrai(top('proteine') > top('libre'), 'protéines par euro');
  return `${serre.toFixed(2)} € contre ${libre.toFixed(2)} €`;
});
test('Sauvegarde : stock, courses, prix et budget', () => {
  const e = maison([repas({ riz: 80 }, { mange: true, pris: [{ a: 'riz', g: 80, peremption: null, entree: AUJ }] })], [], [['poulet', 200, '2027-01-05']]);
  Object.assign(e, { budget: { montant: 60, periode: 'semaine' }, depenses: [{ id: 'd1', le: AUJ, montant: 12.34, magasin: 'Mercadona', estime: true }], magasins: [...e.magasins, { id: 'm-2', nom: 'Lidl' }], magasin: 'm-2', prix: { 'm-2': { riz: { g: 1000, prix: 1.3, le: AUJ } } } });
  e.courses = { periode: 1, choix: { riz: { n: 2, coche: true } }, manuels: [{ id: 'x', a: null, nom: 'Papier', coche: false }], retires: { lait: DEMAIN } };
  const l = relire(e);
  for (const k of ['stock', 'courses', 'budget', 'depenses', 'magasins', 'magasin', 'prix']) egal(l[k], e[k]);
  egal(l.jours[AUJ].repas[0].pris, e.jours[AUJ].repas[0].pris);
  const sale = relire({ ...e, stock: [{ a: 'inconnu', g: 5 }, { a: 'riz', g: -1 }], depenses: [{ le: 'x', montant: 1 }], budget: { montant: 'a' }, magasin: 'zz', courses: { manuels: [{ a: 'inconnu', g: 1 }], choix: { inconnu: {} } } });
  egal([sale.stock, sale.depenses, sale.budget, sale.magasin, sale.courses], [[], [], null, 'mercadona', etatVide().courses]);
  const ancien = lireEtat({ version: 1, profil: profil(), jours: {} });
  egal([ancien.stock, ancien.magasin, ancien.budget], [[], 'mercadona', null]);
});
// ---------- Suivi et bilan ----------
const LUN = '2026-12-21'; // semaine complète avant AUJ
const whey = (o = {}) => ({ id: 'w', type: 'whey', nom: 'Whey', marque: '', compo: '', dose: 30, unite: 'g', jours: [1, 3, 5], heure: '18:00', kcal: 120, prot: 24, gluc: 3, lip: 1.5, stock: 100, actif: true, debut: LUN, ...o });
const repere = (e) => () => besoins(e.profil);

test('Eau : repère, sport ajouté, objectif choisi', () => {
  const e = avec({ profil: profil() });
  egal(objectifEau(e, []), 2200);
  vrai(objectifEau(e, [foot]) - objectifEau(e, []) >= 800);
  e.reglages.eau = 3000;
  egal([objectifEau(e, []), objectifEau(e, [foot])], [3000, 3900]);
  boire(e, AUJ, 250, 3000); boire(e, AUJ, 500, 3000);
  egal(e.suivi[AUJ], { eau: 750, but: 3000 });
  boire(e, AUJ, -9999, 3000);
  egal(e.suivi[AUJ], {});
});
test('Sommeil : minuit et régularité', () => {
  egal([dureeNuit({ coucher: '23:30', lever: '07:00' }), dureeNuit({ coucher: '01:00', lever: '08:15' })], [450, 435]);
  egal(ecartCouchers([{ coucher: '23:50' }, { coucher: '00:10' }]), 10);
  egal(ecartCouchers([]), null);
});
test('Corps : le poids le plus récent sert aux besoins', () => {
  const e = avec({ profil: profil() });
  noterCorps(e, AUJ, { poids: 74 });
  noterCorps(e, '2026-12-01', { poids: 70, ventre: 82 });
  egal([e.profil.poids, mesures(e, 'poids').map((x) => x.v)], [74, [70, 74]]);
  noterCorps(e, AUJ, {});
  egal([e.profil.poids, e.suivi[AUJ].corps], [70, undefined]);
});
test('Compléments : jours, stock et apports figés', () => {
  const c = whey(), e = avec({ profil: profil(), complements: [c] });
  egal([prevus(e, LUN).length, prevus(e, '2026-12-22').length, prevus(e, '2026-12-14').length], [1, 0, 0]);
  const p = prendre(e, LUN, c, '18:00');
  egal([c.stock, dosesRestantes(c), apportsPrises(e, LUN).prot], [70, 2, 24]);
  c.prot = 10;
  egal(apportsPrises(e, LUN).prot, 24);
  prendre(e, LUN, c, '19:00'); prendre(e, LUN, c, '20:00'); const q = prendre(e, LUN, c, '21:00');
  egal([c.stock, q.pris], [0, 10]);
  annulerPrise(e, LUN, q.id); annulerPrise(e, LUN, p.id);
  egal([c.stock, e.suivi[LUN].prises.length], [40, 2]);
});
test('Compléments : créatine sans calories, whey comptée dans les repas', () => {
  const e = avec({ profil: profil() });
  prendre(e, AUJ, whey({ type: 'creatine', kcal: null, prot: null, gluc: null, lip: null, stock: null }), '08:00');
  egal(apportsPrises(e, AUJ).kcal, 0);
  prendre(e, AUJ, whey(), '18:00');
  const somme = (j) => Object.values(cibles(profil(), j)).reduce((t, c) => t + c.kcal, 0);
  proche(somme(jour()) - somme(jour({ extra: apportsPrises(e, AUJ) })), 120, 2);
});
/** Semaine complète, réglable. */
function semaineNotee({ g = 790, eau = 2300, nuit = ['23:00', '07:15'], forme = 4, poids = [72, 72], p = {}, jours = 7 } = {}) {
  const e = avec({ profil: profil(p) });
  noterCorps(e, ajouterJours(LUN, -3), { poids: poids[0] });
  for (let i = 0; i < jours; i++) {
    const cle = ajouterJours(LUN, i);
    if (g) e.jours[cle] = jour({ repas: [repas({ riz: g * 0.6, poulet: g * 0.45, huileOlive: g * 0.06 }, { mange: true })] });
    e.suivi[cle] = { eau, but: 2200, nuit: { coucher: nuit[i % 2 && nuit[2] ? 2 : 0], lever: nuit[1], qualite: 4 }, forme: { energie: forme, courbatures: forme, motivation: forme, note: '' } };
  }
  noterCorps(e, ajouterJours(LUN, 3), { poids: poids[1] });
  return e;
}
const faire = (e) => bilanSemaine(e, LUN, AUJ, repere(e));
test('Bilan : une bonne semaine', () => {
  const b = faire(semaineNotee());
  egal([b.axes, b.manque, b.nutrition.n, b.sommeil.duree, b.corps.delta], [[], [], 7, 495, 0]);
  vrai(b.plus.length >= 6, b.plus.join(' | '));
  return `${b.plus.length} points positifs`;
});
test('Bilan : une semaine difficile, trois axes au plus', () => {
  const b = faire(semaineNotee({ g: 300, eau: 1000, nuit: ['23:00', '05:00', '02:00'], forme: 2, poids: [72, 71.4] }));
  egal([b.plus, b.axes.length], [[], 3]);
  vrai(b.axes[0].includes('très en dessous') && b.axes[1].includes('récupères mal'), b.axes.join(' | '));
});
test('Bilan : rien n’est conclu sur deux jours', () => {
  const b = faire(semaineNotee({ jours: 2, eau: 500, forme: 1 }));
  egal(b.manque, ['repas', 'eau', 'sommeil', 'forme']);
  egal(b.axes, []);
  const vide = avec({ profil: profil() }), v = bilanSemaine(vide, LUN, AUJ, repere(vide));
  egal([v.plus, v.axes, v.nutrition.kcal, v.corps.poids], [[], [], null, null]);
});
test('Bilan : la journée en cours ne compte pas pour les repas', () => {
  const e = avec({ profil: profil(), jours: { [AUJ]: jour({ repas: [repas({ riz: 50 }, { mange: true })] }) } });
  e.suivi[AUJ] = { eau: 250, but: 2200 };
  const b = bilanSemaine(e, lundi(AUJ), AUJ, repere(e));
  egal([b.nutrition.n, b.eau.n, b.enCours, b.finis], [0, 0, true, 2]);
});
test('Bilan : le poids se lit selon l’objectif', () => {
  const dit = (p, poids, mot) => { const b = faire(semaineNotee({ p, poids })); return [...b.plus, ...b.axes].some((t) => t.includes(mot)); };
  vrai(dit({ objectif: 'perte' }, [72, 71.7], 'baisse à un rythme'));
  vrai(dit({ objectif: 'perte' }, [72, 70.5], 'baisse vite'));
  vrai(dit({ objectif: 'masse' }, [72, 72.3], 'monte à un rythme'));
  // Mineur ou maigre : une perte n'est jamais félicitée.
  vrai(!dit({ objectif: 'perte', age: 16 }, [72, 71.7], 'baisse à un rythme'));
  vrai(!dit({ objectif: 'perte', taille: 200 }, [72, 71.7], 'baisse à un rythme'));
});
test('Bilan : séances faites, à confirmer, charge en hausse', () => {
  const e = semaineNotee(), s = (statut, o = {}) => ({ id: `s${Math.random().toString(36).slice(2)}`, occ: null, nom: '', type: 'course', heure: '18:00', duree: 60, intensite: 1, statut, ressenti: null, note: '', exos: [], ...o });
  e.jours[ajouterJours(LUN, -2)] = jour({ sport: [s('faite', { duree: 30 })] });
  e.jours[LUN].sport = [s('faite')]; e.jours[ajouterJours(LUN, 2)].sport = [s('faite')]; e.jours[ajouterJours(LUN, 4)].sport = [s('prevue')];
  const b = faire(e);
  egal([b.sport.faites, b.sport.total, b.sport.aConfirmer, b.sport.minutes, b.sport.avant.faites], [2, 3, 1, 120, 1]);
  vrai(b.axes.some((t) => t.includes('charge')) && b.axes.some((t) => t.includes('à confirmer')), b.axes.join(' | '));
});
test('Forme : un conseil seulement si elle est basse', () => {
  const e = avec({ profil: profil() });
  egal(conseilForme(e, AUJ, AUJ), '');
  e.suivi[AUJ] = { forme: { energie: 2, courbatures: 2, motivation: null } };
  vrai(!conseilForme(e, AUJ, AUJ).includes('séance'));
  e.jours[AUJ] = jour({ sport: [{ ...foot, id: 'a', occ: null, statut: 'prevue', exos: [] }] });
  vrai(conseilForme(e, AUJ, AUJ).includes('séance'));
});
test('Remplacement : aliments connus, quantités et apports proches', () => {
  for (const a of TOUS_REMPLACABLES) vrai(ALIMENTS[a], a);
  const items = [{ a: 'poulet', g: 150 }, { a: 'riz', g: 80 }];
  const l = remplacements(items, 0, profil());
  egal(l[0].a, 'dinde');
  for (const x of l) vrai(Math.abs(x.prot) <= 12 && x.g >= 70 && x.g <= 300, `${x.a} ${x.g} g, ${x.prot}`);
  let pire = 0;
  for (const c of CATALOGUE) c.items.forEach((_, i) => { for (const x of remplacements(c.items, i, profil())) { vrai(x.g > 0 && Number.isFinite(x.kcal), `${c.id} ${x.a}`); pire = Math.max(pire, Math.abs(x.kcal)); } });
  vrai(pire <= 200, `${pire} kcal`);
});
test('Remplacement : stock d’abord, profil respecté', () => {
  const items = [{ a: 'poulet', g: 150 }, { a: 'riz', g: 80 }];
  egal(remplacements(items, 0, profil(), new Map([['cabillaud', 400]]))[0].a, 'cabillaud');
  egal(remplacements(items, 0, profil(), new Map([['cabillaud', 20]]))[0].enStock, false);
  egal(remplacements(items, 0, profil({ regime: 'vegan', allergies: ['soja'] })).length, 0);
  vrai(remplacements([{ a: 'pates', g: 80 }], 0, profil({ allergies: ['gluten'] }), new Map(), 9).every((x) => !ALIMENTS[x.a].all.includes('gluten')));
  vrai(!remplacements([{ a: 'riz', g: 80 }, { a: 'quinoa', g: 40 }], 0, profil()).some((x) => x.a === 'quinoa'), 'déjà dans le plat');
});
test('Sauvegarde : suivi, compléments et réglages', () => {
  const e = semaineNotee(), c = whey();
  e.complements = [c]; prendre(e, LUN, c, '18:00');
  e.reglages = { eau: 2500, verre: 330, nuit: 510 };
  const l = relire(e);
  for (const k of ['suivi', 'complements', 'reglages']) egal(l[k], e[k]);
  const sale = relire({ ...e, suivi: { x: { eau: 5 }, [AUJ]: { eau: 'a', nuit: { coucher: '25:00', lever: '07:00' }, corps: { poids: 5 }, forme: { energie: 9 }, prises: [{ q: 1 }] } }, complements: [{ id: 'a', type: 'zz', nom: 'a', dose: 1 }], reglages: { eau: 1, verre: -3 } });
  egal([sale.suivi, sale.complements, sale.reglages], [{}, [], { eau: null, verre: 250, nuit: 480 }]);
  const ancien = lireEtat({ version: 1, profil: profil(), jours: {} });
  egal([ancien.suivi, ancien.complements, ancien.reglages.nuit], [{}, [], 480]);
});
// ---------- Lot 6 ----------
const AG = (o = {}) => ({ id: 'e1', titre: 'Cours', type: 'cours', date: null, jours: [], du: '2026-01-01', au: null, sauf: [], debut: '09:00', fin: '17:00', source: null, ...o });
const etat6 = (o = {}) => ({ ...etatVide(), profil: profil(), ...o });
const J6 = '2027-03-02'; // mardi

test('Agenda : hebdomadaire, dates, exception, calendrier éteint', () => {
  const e = etat6({ agenda: [AG({ jours: [2], du: J6, au: '2027-03-16', sauf: ['2027-03-09'] }), AG({ id: 'e2', date: J6, source: 's' })], agendas: [{ id: 's', actif: false }] });
  egal(['2027-02-23', J6, '2027-03-03', '2027-03-09', '2027-03-16', '2027-03-23'].map((c) => evenements(e, c).length), [0, 1, 0, 0, 1, 0]);
});
test('Agenda : temps de cuisine et repas à emporter', () => {
  egal(tempsLibres(etat6(), J6, J6), {});
  const e = etat6({ agenda: [AG({ date: J6, debut: '08:30', fin: '18:45' })] }), l = tempsLibres(e, J6, J6);
  vrai(l.dej.emporter && !l.diner.emporter, JSON.stringify(l));
  egal(l.pdj.temps, 110);
  const pause = etat6({ agenda: [AG({ date: J6, debut: '08:00', fin: '12:00' }), AG({ id: 'b', date: J6, debut: '13:00', fin: '17:00' })] });
  vrai(tempsLibres(pause, J6, J6).dej.emporter, 'pause courte entre deux cours');
  const matin = etat6({ agenda: [AG({ date: J6, debut: '08:00', fin: '12:00' })] });
  egal(tempsLibres(matin, J6, J6).dej, { temps: 130, emporter: false });
  const j = jour({ libre: { dej: { temps: 12, emporter: false } } });
  egal([tempsPour(profil(), j, 'dej'), tempsPour(profil(), { ...j, temps: { dej: 45 } }, 'dej')], [12, 45]);
});
test('Agenda : le déjeuner proposé se transporte', () => {
  const j = jour({ libre: { dej: { temps: 5, emporter: true } } }), c = cibles(profil(), j).dej, l = candidats(profil(), 'dej', { cible: c, jour: j });
  vrai(c.emporter && l.slice(0, 5).every((x) => x.recette.cats.includes('transportable')), l.slice(0, 5).map((x) => x.recette.id).join());
  vrai(!cibles(profil(), { ...j, temps: { dej: 30 } }).dej.emporter, 'un choix du jour passe avant');
});
test('Agenda : cours jusqu’à 19 h puis séance à 20 h', () => {
  const e = etat6({ agenda: [AG({ date: J6, debut: '14:00', fin: '19:00' })], jours: { [J6]: jour({ sport: [{ id: 's', occ: null, nom: '', statut: 'prevue', exos: [], ...foot }] }) } });
  const c = anticiper(e, J6, J6).join(' ');
  vrai(c.includes('19 h') && c.includes('football à 20 h') && c.includes('collation'), c);
  egal(anticiper(etat6(), J6, J6), []);
});
const ICS = (...l) => ['BEGIN:VCALENDAR', ...l.flatMap((x) => ['BEGIN:VEVENT', ...x, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
const local = (iso) => { const d = new Date(iso); return [cleDate(d), `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`]; };
test('Calendrier : fuseaux, texte plié, alarme, journée entière', () => {
  const r = lireICS(ICS(
    ['UID:a', 'SUMMARY:Cours\\, amphi', '  B', 'DTSTART;TZID=Europe/Paris:20270302T090000', 'DTEND;TZID=Europe/Paris:20270302T103000', 'BEGIN:VALARM', 'SUMMARY:non', 'END:VALARM'],
    ['UID:b', 'SUMMARY:Z', 'DTSTART:20270303T080000Z', 'DURATION:PT1H30M'],
    ['UID:c', 'SUMMARY:Férié', 'DTSTART;VALUE=DATE:20270304'], ['UID:d', 'SUMMARY:Annulé', 'STATUS:CANCELLED', 'DTSTART:20270303T080000Z', 'DTEND:20270303T090000Z']), J6);
  egal(r.evenements.map((e) => [e.titre, e.date, e.debut]), [['Cours, amphi B', ...local('2027-03-02T08:00:00Z')], ['Z', ...local('2027-03-03T08:00:00Z')]]);
  egal(r.journees, 1);
  jette(() => lireICS('<html>', J6));
});
test('Calendrier : répétitions, exclusions et changement d’heure', () => {
  const r = lireICS(ICS(
    ['UID:a', 'SUMMARY:TD', 'DTSTART;TZID=Europe/Paris:20270105T100000', 'DTEND;TZID=Europe/Paris:20270105T120000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH;UNTIL=20270401T235959Z', 'EXDATE;TZID=Europe/Paris:20270304T100000'],
    ['UID:a', 'SUMMARY:TD déplacé', 'RECURRENCE-ID;TZID=Europe/Paris:20270309T100000', 'DTSTART;TZID=Europe/Paris:20270310T140000', 'DTEND;TZID=Europe/Paris:20270310T160000'],
    ['UID:q', 'SUMMARY:Quinzaine', 'DTSTART:20270302T170000', 'DTEND:20270302T180000', 'RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=3'],
    ['UID:m', 'SUMMARY:Rare', 'DTSTART:20270302T190000', 'DTEND:20270302T200000', 'RRULE:FREQ=MONTHLY;BYDAY=1TU']), J6);
  const de = (t) => r.evenements.filter((e) => e.titre === t);
  // Du 2 mars au 1er avril : 9 mardis et jeudis, plus le 1er avril, moins l'exclu et le déplacé.
  egal(de('TD').length, 8);
  vrai(!de('TD').some((e) => ['2027-03-04', '2027-03-09'].includes(e.date)));
  egal([de('TD').at(-1).date, de('TD').at(-1).debut], local('2027-04-01T08:00:00Z'));
  egal(de('TD déplacé').length, 1);
  egal(de('Quinzaine').map((e) => e.date), ['2027-03-02', '2027-03-16', '2027-03-30']);
  egal([de('Rare').length, r.partiels], [1, 1]);
});

const A7H = new Date(2027, 2, 2, 7, 0);
test('Rappels : aucun au départ, maximum par jour, textes neutres', () => {
  egal(planRappels(etat6(), A7H), []);
  const c = { ...whey(), nom: 'Produit secret', heure: '18:00', debut: '2027-01-01', jours: [1, 2, 3, 4, 5, 6, 7] };
  const e = etat6({ complements: [c], jours: { [J6]: jour({ sport: [{ id: 's', occ: null, nom: 'Privé', statut: 'prevue', exos: [], ...foot }], repas: [{ id: 'r', creneau: 'dej', nom: 'Plat privé', recette: null, items: [{ a: 'riz', g: 80 }] }] }) } });
  e.rappels.types = Object.keys(RAPPELS);
  const p = planRappels(e, A7H), parJour = {};
  for (const r of p) { const k = cleDate(new Date(r.at)); parJour[k] = (parJour[k] || 0) + 1; }
  vrai(Object.values(parJour).every((n) => n <= MAX_PAR_JOUR), JSON.stringify(parJour));
  vrai(!/secret|privé/i.test(JSON.stringify(p)), 'donnée personnelle dans un rappel');
  egal(local(new Date(p.find((r) => r.type === 'sport').at)), [J6, '19:00']);
  vrai(p.every((r, i) => r.at > A7H.getTime() && (!i || p[i - 1].at <= r.at)));
});
test('Rappels : suivent l’agenda et s’effacent quand c’est fait', () => {
  const e = etat6({ agenda: [AG({ date: J6, debut: '10:00', fin: '12:00' })] });
  e.rappels.types = ['eau'];
  egal(planRappels(e, A7H, 1).map((r) => local(new Date(r.at))[1]), ['12:05', '15:00', '18:00']);
  e.suivi[J6] = { eau: 2500, but: 2400 };
  egal(planRappels(e, A7H, 1), []);
  e.rappels.types = ['repas']; e.jours[J6] = jour({ repas: [{ id: 'r', creneau: 'dej', nom: 'x', recette: null, mange: true, items: [] }] });
  vrai(!planRappels(e, A7H, 1).some((r) => r.t === 'Déjeuner'));
});

function etatPoids(kg, part = 1) {
  const e = etat6();
  for (let i = 0; i < 28; i++) {
    const c = ajouterJours(J6, -i);
    if (i % 4 === 0) e.suivi[c] = { corps: { poids: 72 - kg * i / 7 } };
    if (i) { const k = besoins(e.profil).kcal * part / 2, g = k / ALIMENTS.riz.kcal * 100; e.jours[c] = jour({ repas: ['dej', 'diner'].map((x) => ({ id: x, creneau: x, nom: x, recette: null, mange: true, items: [{ a: 'riz', g }] })) }); }
  }
  return e;
}
test('Tendance : propose seulement quand les repas suivent l’objectif', () => {
  egal(proposition(etat6(), J6).etat, 'attente');
  proche(pente(etatPoids(0.3), J6).parSemaine, 0.3, 0.001);
  egal(proposition(etatPoids(0), J6).etat, 'ok');
  const monte = proposition(etatPoids(0.4), J6), baisse = proposition(etatPoids(-0.4), J6);
  egal([monte.etat, baisse.etat], ['proposer', 'proposer']);
  vrai(monte.apres < monte.avant && baisse.apres > baisse.avant);
  vrai(Math.abs(monte.ajust) <= 150);
  egal(proposition(etatPoids(-0.4, 0.7), J6).etat, 'ecart-repas');
  const e = etatPoids(0.4); e.profil.ajust = monte.ajust; e.profil.ajustLe = ajouterJours(J6, -3);
  vrai(proposition(e, J6).recent);
});
test('Tendance : jamais de baisse chez un mineur ou en maigreur', () => {
  for (const p of [profil({ age: 16 }), profil({ poids: 55 })]) {
    egal(besoins({ ...p, ajust: -300 }).kcal, besoins(p).kcal);
    vrai(besoins({ ...p, ajust: 300 }).kcal > besoins(p).kcal);
  }
  const e = etatPoids(0.4); e.profil.age = 16;
  vrai(proposition(e, J6).etat !== 'proposer');
});

test('Assistant : données choisies seulement, allergies toujours', () => {
  const e = etat6({ profil: profil({ allergies: ['arachides'].filter((a) => ALLERGENES[a]).concat(Object.keys(ALLERGENES)[0]) }), agenda: [AG({ date: J6, titre: 'Médecin' })], suivi: { [J6]: { corps: { poids: 71.3 } } } });
  const t = demande(e, 'Test ?', ['agenda'], J6);
  vrai(t.includes(ALLERGENES[Object.keys(ALLERGENES)[0]].toLowerCase()) && t.includes('occupé de 09:00') && t.endsWith('Test ?'));
  vrai(!t.includes('Médecin') && !t.includes('71.3') && !t.includes('178 cm'), 'donnée non choisie');
  for (const k of Object.keys(DONNEES)) vrai(!/undefined|NaN|\[object/.test(demande(e, 'q', [k], J6)), k);
});
test('Photo : réponse relue, valeurs recalculées par l’app', () => {
  const nom = ALIMENTS.riz.nom, r = lireEstimation(`Voici :\n\`\`\`json\n{"nom":"Bol","aliments":[{"nom":"${nom}","grammes":80,"kcal":9999},{"nom":"${nom.toUpperCase()}","grammes":"20"},{"nom":"Zorglub","grammes":50},{"nom":"x","grammes":-4}],"doutes":"sauce"}\n\`\`\``);
  egal([r.nom, r.items, r.inconnus, r.doutes], ['Bol', [{ a: 'riz', g: 100 }], [{ nom: 'Zorglub', g: 50 }], 'sauce']);
  egal(lireEstimation('{“nom”: “A”, “aliments”: []}').items, []);
  egal([lireEstimation('désolé'), lireEstimation('{"a":1}'), lireEstimation('{cassé}')], [null, null, null]);
  vrai(demandePhoto().includes(nom));
});
test('Sauvegarde : agenda, rappels et ajustement', () => {
  const src = { id: 's', nom: 'Fac', type: 'cours', actif: true, le: cleDate() };
  const e = etat6({ agendas: [src], agenda: [AG({ jours: [2], sauf: ['2027-03-09'] }), AG({ id: 'e2', date: ajouterJours(cleDate(), 3), du: ajouterJours(cleDate(), 3), source: 's' })] });
  e.rappels = { types: ['sport', 'eau'], heures: { ...e.rappels.heures, dej: '13:15' } }; e.profil.ajust = -150; e.profil.ajustLe = J6;
  const l = lireEtat(JSON.parse(JSON.stringify(e)));
  for (const k of ['agenda', 'agendas', 'rappels', 'profil']) egal(l[k], e[k]);
  const sale = lireEtat({ version: 1, profil: { ...profil(), ajust: 9000 }, jours: {}, agenda: [AG({ jours: [2], fin: '08:00' }), AG({ jours: [] }), AG({ date: J6, source: 'inconnue' }), null], rappels: { types: ['zz'], heures: { dej: '99:00' } } });
  egal([sale.agenda, sale.rappels, sale.profil.ajust], [[], rappelsVides(), undefined]);
});

// ---------- Serveur de rappels ----------
const deB = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const enB = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const source = await (await fetch('../serveur/worker.js')).text();
const W = await import(URL.createObjectURL(new Blob([`${source}\nexport { chiffrer, passer };`], { type: 'text/javascript' })));
await testA('Serveur : chiffrement identique à l’exemple de la norme (RFC 8291)', async () => {
  const pub = deB('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'), EC = { name: 'ECDH', namedCurve: 'P-256' };
  const jwk = { kty: 'EC', crv: 'P-256', x: enB(pub.slice(1, 33)), y: enB(pub.slice(33)), ext: true };
  const paire = { publicKey: await crypto.subtle.importKey('raw', pub, EC, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, EC, true, ['deriveBits']) };
  const r = await W.chiffrer('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { paire, sel: deB('DGv6ra1nlYgDCS1FRnbzlw') });
  egal(enB(r), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
function fauxServeur() {
  const m = new Map(), envois = [], CODE = 'un-code-de-test-assez-long';
  const env = { CODE, RAPPELS: { get: async (k) => JSON.parse(m.get(k) ?? 'null'), put: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); } } };
  const appel = (methode, chemin, corps, code = CODE) => W.default.fetch(new Request(`https://x.workers.dev${chemin}`, { method: methode, headers: { Authorization: `Bearer ${code}` }, ...(corps && { body: JSON.stringify(corps) }) }), env);
  const avec = async (statut, f) => { const vrai = globalThis.fetch; globalThis.fetch = async (u, o) => { envois.push({ u, o }); return new Response(null, { status: statut }); }; try { return await f(); } finally { globalThis.fetch = vrai; } };
  return { m, env, envois, appel, avec };
}
const ABO = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };
await testA('Serveur : code exigé, adresses contrôlées', async () => {
  const s = fauxServeur();
  egal([(await s.appel('GET', '/cle', null, 'faux')).status, (await s.appel('GET', '/cle')).status, (await s.appel('GET', '/zz')).status], [401, 200, 404]);
  s.env.CODE = 'court'; egal((await s.appel('GET', '/cle', null, 'court')).status, 401); s.env.CODE = 'un-code-de-test-assez-long';
  egal((await s.appel('PUT', '/plan', { abonnement: { ...ABO, endpoint: 'https://exemple.com/x' }, rappels: [] })).status, 400);
  egal((await s.appel('POST', '/agenda', { url: 'http://exemple.com/a.ics' })).status, 400);
  egal([(await (await s.appel('GET', '/cle')).json()).cle.length, (await (await s.appel('GET', '/cle')).json()).cle], [87, JSON.parse(s.m.get('vapid')).pub]);
});
await testA('Serveur : chaque rappel part une fois, signé, et s’arrête si le téléphone se désabonne', async () => {
  const s = fauxServeur(), t0 = Date.UTC(2027, 2, 2, 12), min = 6e4;
  egal((await s.appel('PUT', '/plan', { abonnement: ABO, rappels: [{ at: t0 - 60 * min, t: 'vieux', c: '' }, { at: t0 + min, t: 'a', c: 'b' }, { at: t0 + 60 * min, t: 'c', c: 'd' }] })).status, 200);
  const n = [];
  await s.avec(201, async () => { for (const d of [0, 5, 10, 60, 65]) n.push(await W.passer(s.env, t0 + d * min)); });
  egal(n, [0, 1, 0, 1, 0]);
  const { u, o } = s.envois[0], [, jwt, k] = o.headers.Authorization.match(/^vapid t=(.+), k=(.+)$/), [h, c, sig] = jwt.split('.'), infos = JSON.parse(new TextDecoder().decode(deB(c)));
  egal([u, infos.aud, infos.exp <= (t0 + 5 * min) / 1000 + 86400], [ABO.endpoint, 'https://web.push.apple.com', true]);
  const cle = await crypto.subtle.importKey('raw', deB(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  vrai(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, deB(sig), new TextEncoder().encode(`${h}.${c}`)), 'signature');
  await s.appel('PUT', '/plan', { abonnement: ABO, rappels: [{ at: t0 + 90 * min, t: 'e', c: 'f' }] });
  await s.avec(410, () => W.passer(s.env, t0 + 91 * min));
  vrai(!s.m.has('plan'), 'plan gardé');
});
test('Serveur : adresse limitée à workers.dev', () => {
  egal(['https://a.b.workers.dev', 'http://a.workers.dev', 'https://a.workers.dev.evil.com', 'https://evil.com/.workers.dev', 'https://a.workers.dev/x'].map(adresseValide), [true, false, false, false, false]);
});
// ---------- Restes ----------
const FMT = (a) => formatDe(etatVide(), a)?.g;
test('Restes : durées de garde sur de vrais aliments frais', () => { for (const a of Object.keys(GARDE)) vrai(ALIMENTS[a]?.rayon === 'Fruits et légumes' && FMT(a), a); });
test('Restes : paquet entier, quantité vraiment prise, repas suivants déduits', () => {
  const e = maison([repas({ brocoli: 150, riz: 80 })]);
  egal([...restesPrevus(e, AUJ)], [['brocoli', 250]]);
  egal(lig(e, 'brocoli').restera, 250);
  e.courses.choix.brocoli = { g: 900, coche: true };
  egal([lig(e, 'brocoli').achat, restesPrevus(e, AUJ).get('brocoli')], [900, 750]);
  egal(relire(e).courses.choix.brocoli, { g: 900, coche: true });
  ranger(e, AUJ);
  egal([e.stock[0].g, restesPrevus(e, AUJ).get('brocoli')], [900, 750]);
  e.jours[DEMAIN] = jour({ repas: [repas({ brocoli: 740 })] });
  egal(restesPrevus(e, AUJ).size, 0);
  egal(restesPrevus(e, AUJ, (c) => c === DEMAIN).get('brocoli'), 750);
});
test('Restes : repas mangé, stock ancien ou périmé', () => {
  const hier = '2026-12-29', e = maison([]);
  e.jours[hier] = jour({ repas: [repas({ salade: 60 }, { mange: true })] });
  egal(restesPrevus(e, AUJ).get('salade'), 140);
  e.stock = [{ id: 's', a: 'champignon', g: 200, peremption: null, entree: hier }];
  egal([...restesPrevus(e, AUJ)], [['champignon', 200]]); // stock tenu : il fait foi
  e.stock[0].entree = '2026-12-10'; egal(restesPrevus(e, AUJ).size, 0);
  e.stock[0].peremption = hier; egal(restesPrevus(e, AUJ).size, 0);
});
test('Restes : la quantité s’ajuste, un rachat ne compte pas', () => {
  const g = (r) => ({ restes: new Map(Object.entries(r)), format: FMT });
  const f = finir([{ a: 'brocoli', g: 200 }, { a: 'riz', g: 80 }], g({ brocoli: 250 }));
  egal([f.items, f.utilises], [[{ a: 'brocoli', g: 250 }, { a: 'riz', g: 80 }], ['brocoli']]);
  vrai(f.bonus > 10);
  egal(finir([{ a: 'champignon', g: 150 }], g({ champignon: 50 })).bonus, 0);
  egal([apresUsage(250, 200, 400), apresUsage(100, 200, 400), apresUsage(0, 410, 400)], [50, 300, 0]);
});
test('Restes : composer finit bien plus souvent les légumes', () => {
  const reste = (avec) => {
    const h = hasard(11); let t = 0;
    for (let i = 0; i < 25; i++) {
      const gaspi = { restes: new Map([['brocoli', 250], ['champignon', 150]]), format: FMT };
      const { repas: l } = composer(profil(), [jour()], avec ? { gaspi } : {}, h), fin = new Map(gaspi.restes);
      egal(gaspi.restes.get('brocoli'), 250);
      utiliser({ restes: fin, format: FMT }, l[0].flatMap((r) => r.items));
      t += fin.get('brocoli') + fin.get('champignon');
      if (avec) { const k = additionner(l[0].map((r) => apports(r.items))).kcal; proche(k / besoins(profil()).kcal, 1, 0.08); }
    }
    return t / 25;
  };
  const sans = reste(false), avec = reste(true);
  vrai(avec < sans * 0.7, `${Math.round(avec)} g contre ${Math.round(sans)} g`);
  return `${Math.round(sans)} g sans, ${Math.round(avec)} g avec`;
});
test('Restes : sur deux jours, moins de légumes perdus et plats toujours variés', () => {
  const total = (avec) => {
    const h = hasard(5); let t = 0;
    for (let i = 0; i < 25; i++) {
      const { repas: l } = composer(profil(), [jour(), jour()], avec ? { gaspi: { restes: new Map(), format: FMT } } : {}, h), fin = new Map();
      egal(new Set(l.flat().map((r) => r.recette)).size, l.flat().length);
      const b = new Map(); for (const i of l.flat().flatMap((r) => r.items)) b.set(i.a, (b.get(i.a) || 0) + i.g);
      utiliser({ restes: fin, format: FMT }, [...b].map(([a, g]) => ({ a, g })));
      t += [...fin.values()].reduce((x, y) => x + y, 0);
    }
    return t / 25;
  };
  const sans = total(false), avec = total(true);
  vrai(avec < sans, `${Math.round(avec)} g contre ${Math.round(sans)} g`);
  return `${Math.round(sans)} g sans, ${Math.round(avec)} g avec`;
});

// ---------- Saisons ----------
test('Saisons : mois et aliments valides, une recette de saison chaque mois', () => {
  for (const [a, m] of Object.entries(SAISONS)) vrai(ALIMENTS[a]?.rayon === 'Fruits et légumes' && m.length && m.every((x) => x >= 1 && x <= 12), a);
  egal([SAISONS.courge, SAISONS.asperge], [[9, 10, 11, 12, 1, 2], [3, 4, 5, 6]]);
  const nb = [];
  for (let m = 1; m <= 12; m++) {
    const l = CATALOGUE.filter((r) => deSaison(r.items, m)), rapides = l.filter((r) => r.types.includes('diner') && r.temps <= 30).length;
    vrai(rapides >= 8 && l.filter((r) => r.types.includes('collation')).length >= 2, `mois ${m} : ${rapides} plats rapides`);
    nb.push(rapides);
  }
  return `plats rapides par mois : ${nb.join(', ')}`;
});
test('Saisons : chaque légume frais a au moins deux plats de 30 minutes ou moins', () => {
  for (const a of ['aubergine', 'champignon', 'chouFleur', 'poireau', 'courge', 'asperge', 'brocoli', 'courgette', 'epinard', 'fenouil', 'betterave', 'endive', 'radis', 'poivron', 'concombre', 'carotte'])
    vrai(CATALOGUE.filter((r) => r.types.includes('diner') && r.temps <= 30 && r.items.some((i) => i.a === a)).length >= 2, a);
});
test('Saisons : plats composés suivent le mois, sans perdre l’équilibre', () => {
  const part = (mois, suivi) => {
    const h = hasard(21 + mois); let hors = 0, n = 0;
    for (let i = 0; i < 20; i++) {
      const { repas: l, manques } = composer(profil(), [jour(suivi ? { mois } : {})], {}, h);
      egal(manques, []);
      proche(additionner(l[0].map((r) => apports(r.items))).kcal / besoins(profil()).kcal, 1, 0.08);
      for (const r of l[0]) { n++; if (saison(r.items, mois).hors.length) hors++; }
    }
    return hors / n;
  };
  const sortie = [];
  for (const m of [1, 4, 7, 10]) { const sans = part(m, false), avec = part(m, true); vrai(avec < sans * 0.6, `mois ${m} : ${avec} contre ${sans}`); sortie.push(`${m} : ${Math.round(sans * 100)} → ${Math.round(avec * 100)} %`); }
  return `hors saison, ${sortie.join(', ')}`;
});
test('Saisons : finir un légume passe avant la saison', () => {
  const h = hasard(5); let n = 0;
  for (let i = 0; i < 40; i++) if (composer(profil(), [jour({ mois: 1 })], { gaspi: { restes: new Map([['courgette', 400]]), format: () => 1000 } }, h).repas[0].some((r) => r.items.some((x) => x.a === 'courgette'))) n++;
  vrai(n >= 28, `${n} fois sur 40`);
  return `courgette en janvier : ${n} fois sur 40`;
});
test('Saisons : un produit hors saison déjà en stock n’est pas écarté', () => {
  egal(noteSaison({ de: [], hors: ['tomate'] }), -16);
  egal(Math.abs(noteSaison({ de: [], hors: ['tomate'] }, (a) => a === 'tomate')), 0);
  egal(saison([{ a: 'tomate', g: 30 }], 1), { de: [], hors: [] });
});

await testA('Hors ligne : tous les fichiers du code sont dans la liste', async () => {
  const sw = await (await fetch('../sw.js')).text(), vus = new Set();
  const suivre = async (chemin) => {
    if (vus.has(chemin)) return;
    vus.add(chemin);
    const base = new URL(`../${chemin}`, location.href), t = await (await fetch(base)).text();
    for (const [, i] of t.matchAll(/from '(\.[^']+)'/g)) await suivre(new URL(i, base).href.replace(new URL('../', location.href).href, ''));
  };
  await suivre('js/app.js');
  egal([...vus].filter((f) => !sw.includes(`'${f}'`)), []);
  return `${vus.size} modules`;
});

document.getElementById('bilan').textContent = `${lignes.length - rates} réussis, ${rates} ratés`;
document.getElementById('bilan').className = rates ? 'ko' : '';
document.getElementById('liste').textContent = lignes.join('\n');
