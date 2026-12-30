// Formats de vente courants, en grammes (ou ml). Estimations, non relevées en magasin.
// Un aliment absent d'ici se vend à la pièce (poids dans `u.unite`) ou au poids.
// Les conserves sont en poids égoutté, comme dans les recettes.
export const RAYONS = {
  'Fruits et légumes': '🥕', 'Viandes et poissons': '🍗', 'Produits laitiers': '🧀', 'Féculents': '🍞', 'Épicerie': '🫙', 'Surgelés': '❄️',
};

const F = (nom, table) => Object.entries(table).map(([a, g]) => [a, { g, nom }]);
export const FORMATS = Object.fromEntries([
  ...F('paquet', {
    riz: 1000, basmati: 1000, pates: 500, patesCompletes: 500, nouilles: 250, semoule: 500, boulgour: 500, quinoa: 500, gnocchi: 500,
    avoine: 500, muesli: 500, pain: 460, tortilla: 480, pita: 420, galetteRiz: 128, lentilleCorail: 500, tofu: 400, emmental: 200,
    epinardSurgele: 450, haricotVert: 450, petitsPois: 450, raisinSec: 250, datte: 250, amande: 200, noix: 200, cajou: 200, chia: 250, sesame: 100, cacao: 250,
  }),
  ...F('barquette', {
    poulet: 500, dinde: 400, boeufHache: 400, boeufFilet: 300, porc: 450, jambon: 200, jambonCru: 100, saumon: 250, saumonFume: 100, cabillaud: 300, merlu: 300, crevettes: 200,
    tomateCerise: 250, champignon: 250, fraise: 500, myrtille: 125, raisin: 500, cerise: 500, parmesan: 200, feta: 200, houmous: 240,
  }),
  ...F('sachet', { salade: 200, epinard: 200 }),
  ...F('botte', { asperge: 400, radis: 200 }),
  ...F('paquet', { betterave: 500 }),
  ...F('quart', { pasteque: 1000 }),
  ...F('bouquet', { basilic: 25, persil: 50, coriandre: 40 }),
  ...F('bocal', { lentilles: 400, poisChiches: 400, haricotsRouges: 400, haricotsBlancs: 400, tomateCoulis: 400, tomatePelee: 400, pesto: 190, olive: 150, moutarde: 200, miel: 500, cacahuete: 350 }),
  ...F('boîte', { thon: 168, sardines: 90, mais: 140, laitCoco: 400 }),
  ...F('boîte de 12', { oeuf: 600 }),
  ...F('bouteille', { blancOeuf: 500, huileOlive: 1000, sojaSauce: 150 }),
  ...F('brique', { lait: 1000, laitSoja: 1000, creme: 200 }),
  ...F('pot', { fromageBlanc: 500, petitSuisse: 500, compote: 400, curry: 40, paprika: 75, cumin: 50, herbes: 30, cannelle: 45 }),
  ...F('lot de 4', { yaourtGrec: 500 }),
  ...F('plaquette', { beurre: 250 }),
  ...F('tablette', { chocolat: 100 }),
  ...F('pièce', { baguette: 250, mozzarella: 125, chevre: 180, ail: 50, brocoli: 400, chouFleur: 900, courge: 900, citron: 45, gingembre: 100 }),
]);

/**
 * Légumes et fruits frais qui s'abîment, avec leur durée de garde habituelle au frais, en jours.
 * Ordre de grandeur pour choisir quoi cuisiner d'abord, pas une date limite.
 */
export const GARDE = {
  salade: 3, epinard: 3, fraise: 3, champignon: 4, avocat: 4, brocoli: 5, banane: 5, myrtille: 5, mangue: 5,
  tomate: 6, tomateCerise: 6, concombre: 6, courgette: 6, aubergine: 6, chouFleur: 7, poire: 7, poivron: 8, poireau: 8, carotte: 14,
  figue: 3, pasteque: 3, asperge: 4, radis: 4, melon: 4, cerise: 4, courge: 5, betterave: 5, abricot: 5, kaki: 5, raisin: 6, endive: 7, fenouil: 7, clementine: 10,
};

/** Autres noms, dont l'espagnol des étiquettes. Sert à la recherche et à reconnaître un produit. */
export const SYNONYMES = {
  riz: 'arroz redondo', basmati: 'arroz basmati', pates: 'pasta spaghetti macarrones penne', patesCompletes: 'pasta integral', nouilles: 'fideos noodles', semoule: 'couscous cuscus',
  boulgour: 'bulgur', gnocchi: 'noquis', pdt: 'patate patata', patateDouce: 'boniato batata', avoine: 'copos avena oats', pain: 'pan integral', baguette: 'pan barra',
  tortilla: 'wrap galette', pita: 'pan pita', galetteRiz: 'tortitas arroz', lentilleCorail: 'lenteja roja', lentilles: 'lentejas', poisChiches: 'garbanzos', haricotsRouges: 'alubias rojas',
  haricotsBlancs: 'alubias blancas', poulet: 'pollo pechuga blanc de poulet', dinde: 'pavo', boeufHache: 'ternera picada steak haché viande hachée', boeufFilet: 'ternera steak', porc: 'cerdo solomillo',
  jambon: 'jamon cocido', jambonCru: 'jamon serrano', saumon: 'salmon', saumonFume: 'salmon ahumado', cabillaud: 'bacalao morue', merlu: 'merluza colin', thon: 'atun', sardines: 'sardinas',
  crevettes: 'gambas', oeuf: 'huevos', blancOeuf: 'claras', fromageBlanc: 'queso batido', petitSuisse: 'queso fresco skyr', yaourtGrec: 'yogur griego', lait: 'leche semidesnatada',
  laitSoja: 'bebida soja', parmesan: 'parmesano', emmental: 'gruyere queso rallado fromage râpé', chevre: 'queso cabra', creme: 'nata crème fraîche', beurre: 'mantequilla', tomateCerise: 'tomate cherry',
  oignon: 'cebolla', ail: 'ajo', poivron: 'pimiento', courgette: 'calabacin', aubergine: 'berenjena', carotte: 'zanahoria', brocoli: 'brocoli', chouFleur: 'coliflor', poireau: 'puerro',
  champignon: 'champiñones', concombre: 'pepino', salade: 'lechuga laitue', epinard: 'espinacas', epinardSurgele: 'espinacas congeladas', haricotVert: 'judias verdes', petitsPois: 'guisantes',
  mais: 'maiz', avocat: 'aguacate', gingembre: 'jengibre', basilic: 'albahaca', persil: 'perejil', coriandre: 'cilantro', banane: 'platano', pomme: 'manzana', poire: 'pera', orange: 'naranja',
  fraise: 'fresas', myrtille: 'arandanos', citron: 'limon', compote: 'compota', raisinSec: 'pasas', datte: 'datiles', tomateCoulis: 'tomate triturado passata', tomatePelee: 'tomate pelado',
  courge: 'calabaza cacahuete potiron potimarron doubeurre', asperge: 'esparragos trigueros', betterave: 'remolacha', endive: 'endibia chicon', fenouil: 'hinojo', radis: 'rabanos rabanitos',
  clementine: 'mandarina mandarine', abricot: 'albaricoque', melon: 'melon', pasteque: 'sandia', raisin: 'uva', cerise: 'cereza', figue: 'higo', kaki: 'caqui persimon',
  huileOlive: 'aceite oliva', laitCoco: 'leche coco', sojaSauce: 'salsa soja', moutarde: 'mostaza', cacahuete: 'crema cacahuete beurre de cacahuètes', amande: 'almendras', noix: 'nueces',
  cajou: 'anacardos', cacao: 'cacao polvo', sesame: 'sesamo', houmous: 'hummus', olive: 'aceitunas', cumin: 'comino', herbes: 'hierbas provenzales', cannelle: 'canela',
};
