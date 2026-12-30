import { ALIMENTS } from '../js/data/aliments.js';
import { besoins, kcalSport, metabolismeBase } from '../js/domaine/besoins.js';
import { adapter, allergenes, apports, cout, coutComplet, compatible, additionner, mesurePratique, mesurePrecise } from '../js/domaine/cuisine.js';
import { CATALOGUE, RECETTE, candidats, cibles, composer, creneauxDuJour, tempsPour } from '../js/domaine/planning.js';
import { codeValide, lireImage, lireLigne, normaliser } from '../js/domaine/codebarres.js';
import { brancherProduits, chercherProduit, depuisOFF, idProduit, incoherent, lireProduit, valeursManquantes } from '../js/domaine/produits.js';
import { ajouterJours, cleDate, ecartJours, lireEtat } from '../js/stockage.js';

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
