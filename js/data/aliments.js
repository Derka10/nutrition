// Aliments utilisés par les recettes et les repas libres.
// Les valeurs nutritionnelles viennent de ciqual.js (généré par tools/ciqual.py)
// à partir du code CIQUAL ; elles ne sont jamais saisies ici.
//
// prix   : estimation en €/kg (ou €/l), non relevée en magasin.
// u      : équivalences pratiques en grammes, propres à l'ingrédient, approximatives.
// pas    : arrondi des quantités en grammes (par défaut 5).
// fixe   : assaisonnement, compté mais peu ou pas ajusté.
// ml     : liquide, affiché en millilitres.
// all    : allergènes. type : viande, porc, poisson, animal (œufs, lait, miel), presure.
import { CIQUAL } from './ciqual.js';

const A = (nom, code, prix, rayon, o = {}) => ({ nom, code, prix, rayon, pas: 5, all: [], type: null, u: {}, ...o });
const LEG = 'Fruits et légumes', FEC = 'Féculents', VP = 'Viandes et poissons', LAI = 'Produits laitiers', EPI = 'Épicerie', SUR = 'Surgelés';

const TABLE = {
  // Féculents
  riz: A('Riz blanc (cru)', '9100', 1.5, FEC, { u: { cs: 13, verre: 170 } }),
  basmati: A('Riz basmati (cru)', '9119', 2.4, FEC, { u: { cs: 13, verre: 170 } }),
  pates: A('Pâtes (crues)', '9810', 1.5, FEC, { all: ['gluten'], u: { poignee: 45 } }),
  patesCompletes: A('Pâtes complètes (crues)', '9870', 2, FEC, { all: ['gluten'], u: { poignee: 45 } }),
  nouilles: A('Nouilles aux œufs (crues)', '9863', 4.5, FEC, { all: ['gluten', 'oeuf'], type: 'animal', u: { poignee: 40 } }),
  semoule: A('Semoule de blé (crue)', '9610', 2, FEC, { all: ['gluten'], u: { cs: 12, verre: 160 } }),
  boulgour: A('Boulgour (cru)', '9690', 3, FEC, { all: ['gluten'], u: { cs: 13, verre: 170 } }),
  quinoa: A('Quinoa (cru)', '9340', 6, FEC, { u: { cs: 13, verre: 170 } }),
  gnocchi: A('Gnocchis de pomme de terre', '26264', 3, FEC, { all: ['gluten', 'oeuf'], type: 'animal', u: { poignee: 60 } }),
  pdt: A('Pomme de terre', '4008', 1.4, FEC, { u: { unite: 130 }, pas: 10 }),
  patateDouce: A('Patate douce', '4101', 2.2, FEC, { u: { unite: 200 }, pas: 10 }),
  avoine: A("Flocons d'avoine", '32140', 2, FEC, { all: ['gluten'], u: { cs: 8, tasse: 90 } }),
  muesli: A('Muesli sans sucres ajoutés', '32113', 5, FEC, { all: ['gluten', 'coque'], u: { cs: 9, poignee: 35 } }),
  pain: A('Pain complet', '7110', 3.5, FEC, { all: ['gluten'], u: { tranche: 40 }, pas: 20 }),
  baguette: A('Pain blanc', '7001', 3, FEC, { all: ['gluten'], u: { tranche: 25 }, pas: 5 }),
  tortilla: A('Tortilla de blé', '7815', 4.5, FEC, { all: ['gluten'], u: { unite: 60 }, pas: 60 }),
  pita: A('Pain pita', '7180', 4.5, FEC, { all: ['gluten'], u: { unite: 70 }, pas: 35 }),
  galetteRiz: A('Galettes de riz complet', '7352', 7, FEC, { u: { unite: 8 }, pas: 8 }),
  // Légumineuses
  lentilleCorail: A('Lentilles corail (sèches)', '20535', 4, EPI, { u: { cs: 13, verre: 170 } }),
  lentilles: A('Lentilles (en conserve, égouttées)', '20510', 3, EPI, { u: { cs: 20, bol: 200 }, pas: 10 }),
  poisChiches: A('Pois chiches (en conserve, égouttés)', '20532', 2.5, EPI, { u: { cs: 20, bol: 200 }, pas: 10 }),
  haricotsRouges: A('Haricots rouges (en conserve, égouttés)', '20524', 2.5, EPI, { u: { cs: 20, bol: 200 }, pas: 10 }),
  haricotsBlancs: A('Haricots blancs (en conserve, égouttés)', '20511', 2.5, EPI, { u: { cs: 20, bol: 200 }, pas: 10 }),
  // Viandes et poissons
  poulet: A('Filet de poulet', '36017', 7.5, VP, { type: 'viande', u: { unite: 150 } }),
  dinde: A('Escalope de dinde', '36304', 8, VP, { type: 'viande', u: { unite: 130 } }),
  boeufHache: A('Bœuf haché 5 % MG', '6250', 11, VP, { type: 'viande', u: { unite: 125 } }),
  boeufFilet: A('Bœuf maigre à poêler', '6116', 18, VP, { type: 'viande', u: { unite: 130 } }),
  porc: A('Filet mignon de porc', '28204', 8.5, VP, { type: 'porc', u: { portion: 130 } }),
  jambon: A('Jambon blanc', '28906', 10, VP, { type: 'porc', u: { tranche: 40 }, pas: 20 }),
  jambonCru: A('Jambon cru', '28800', 18, VP, { type: 'porc', u: { tranche: 15 } }),
  saumon: A('Pavé de saumon', '26036', 17, VP, { all: ['poisson'], type: 'poisson', u: { unite: 125 } }),
  saumonFume: A('Saumon fumé', '26037', 28, VP, { all: ['poisson'], type: 'poisson', u: { tranche: 30 } }),
  cabillaud: A('Cabillaud', '26043', 13, VP, { all: ['poisson'], type: 'poisson', u: { unite: 140 } }),
  merlu: A('Merlu', '26044', 10, VP, { all: ['poisson'], type: 'poisson', u: { unite: 140 } }),
  thon: A('Thon au naturel (égoutté)', '26039', 13, EPI, { all: ['poisson'], type: 'poisson', u: { portion: 56 } }),
  sardines: A("Sardines à l'huile d'olive (égouttées)", '26040', 11, EPI, { all: ['poisson'], type: 'poisson', u: { unite: 25 } }),
  crevettes: A('Crevettes cuites', '10007', 15, VP, { all: ['crustaces'], type: 'poisson', u: { poignee: 60 } }),
  oeuf: A('Œuf', '22000', 4, LAI, { all: ['oeuf'], type: 'animal', u: { unite: 50 }, pas: 50 }),
  blancOeuf: A("Blanc d'œuf", '22001', 4, LAI, { all: ['oeuf'], type: 'animal', u: { unite: 30 }, pas: 30 }),
  tofu: A('Tofu nature', '20904', 8, LAI, { all: ['soja'], u: { portion: 100 } }),
  // Produits laitiers
  fromageBlanc: A('Fromage blanc 3 % MG', '19646', 2.5, LAI, { all: ['lait'], type: 'animal', u: { cs: 25, bol: 250 }, pas: 10 }),
  petitSuisse: A('Fromage frais 0 % (type petit suisse)', '19663', 4, LAI, { all: ['lait'], type: 'animal', u: { cs: 25, bol: 250 }, pas: 10 }),
  yaourtGrec: A('Yaourt à la grecque', '19860', 2.5, LAI, { all: ['lait'], type: 'animal', u: { cs: 25, unite: 125 }, pas: 10 }),
  lait: A('Lait demi-écrémé', '19041', 1, LAI, { all: ['lait'], type: 'animal', ml: true, u: { cs: 15, verre: 200 }, pas: 10 }),
  laitSoja: A('Boisson au soja nature', '18900', 1.2, EPI, { all: ['soja'], ml: true, u: { cs: 15, verre: 200 }, pas: 10 }),
  mozzarella: A('Mozzarella', '19590', 8, LAI, { all: ['lait'], type: 'animal', u: { unite: 125 } }),
  feta: A('Feta', '12066', 11, LAI, { all: ['lait'], type: 'animal', u: { cs: 15 } }),
  parmesan: A('Parmesan', '12120', 18, LAI, { all: ['lait'], type: 'presure', u: { cs: 6 } }),
  emmental: A('Emmental râpé', '12118', 8, LAI, { all: ['lait'], type: 'animal', u: { cs: 8, poignee: 25 } }),
  chevre: A('Fromage de chèvre', '12812', 11, LAI, { all: ['lait'], type: 'animal', u: { tranche: 20 } }),
  creme: A('Crème légère', '19436', 4, LAI, { all: ['lait'], type: 'animal', u: { cs: 15 } }),
  beurre: A('Beurre', '16400', 9, LAI, { all: ['lait'], type: 'animal', u: { cc: 5 }, pas: 1 }),
  // Légumes
  tomate: A('Tomate', '20276', 2.2, LEG, { u: { unite: 120 }, pas: 10 }),
  tomateCerise: A('Tomates cerises', '20172', 4, LEG, { u: { unite: 12, poignee: 80 }, pas: 10 }),
  oignon: A('Oignon', '20034', 1.6, LEG, { u: { unite: 100 }, pas: 10 }),
  ail: A('Ail', '11000', 7, LEG, { u: { unite: 4 }, pas: 1, fixe: true, nomUnite: 'gousse' }),
  poivron: A('Poivron', '20041', 2.6, LEG, { u: { unite: 160 }, pas: 10 }),
  courgette: A('Courgette', '20020', 2, LEG, { u: { unite: 200 }, pas: 10 }),
  aubergine: A('Aubergine', '20053', 2.2, LEG, { u: { unite: 250 }, pas: 10 }),
  carotte: A('Carotte', '20009', 1.2, LEG, { u: { unite: 90 }, pas: 10 }),
  brocoli: A('Brocoli', '20057', 2.8, LEG, { u: { bol: 150 }, pas: 10 }),
  chouFleur: A('Chou-fleur', '20016', 2.4, LEG, { u: { bol: 150 }, pas: 10 }),
  poireau: A('Poireau', '20039', 2.5, LEG, { u: { unite: 150 }, pas: 10 }),
  champignon: A('Champignons de Paris', '20056', 5, LEG, { u: { unite: 15, poignee: 70 }, pas: 10 }),
  concombre: A('Concombre', '20019', 1.8, LEG, { u: { unite: 300 }, pas: 10 }),
  salade: A('Salade verte', '20031', 4, LEG, { u: { poignee: 30 }, pas: 10 }),
  epinard: A("Jeunes pousses d'épinard", '20270', 8, LEG, { u: { poignee: 30 }, pas: 10 }),
  courge: A('Courge butternut', '20138', 1.8, LEG, { u: { bol: 150 }, pas: 10 }),
  asperge: A('Asperge verte', '20279', 7, LEG, { u: { unite: 20 }, pas: 10 }),
  betterave: A('Betterave cuite', '20003', 2.5, LEG, { u: { unite: 100 }, pas: 10 }),
  endive: A('Endive', '20026', 3, LEG, { u: { unite: 130 }, pas: 10 }),
  fenouil: A('Fenouil', '20028', 2.8, LEG, { u: { unite: 250 }, pas: 10 }),
  radis: A('Radis', '20045', 4, LEG, { u: { unite: 10, poignee: 80 }, pas: 10 }),
  epinardSurgele: A('Épinards surgelés', '20083', 2, SUR, { u: { bol: 150 }, pas: 10 }),
  haricotVert: A('Haricots verts surgelés', '20070', 2, SUR, { u: { bol: 140 }, pas: 10 }),
  petitsPois: A('Petits pois surgelés', '20084', 2, SUR, { u: { cs: 15, bol: 150 }, pas: 10 }),
  mais: A('Maïs doux (égoutté)', '20066', 4, EPI, { u: { cs: 15 } }),
  avocat: A('Avocat', '13004', 6.5, LEG, { u: { unite: 140, cs: 25 }, pas: 10 }),
  gingembre: A('Gingembre frais', '11074', 6, LEG, { u: { cc: 4 }, pas: 1, fixe: true }),
  basilic: A('Basilic frais', '11033', 30, LEG, { u: { poignee: 10 }, pas: 1, fixe: true }),
  persil: A('Persil frais', '11014', 20, LEG, { u: { cs: 4 }, pas: 1, fixe: true }),
  coriandre: A('Coriandre fraîche', '11094', 25, LEG, { u: { cs: 4 }, pas: 1, fixe: true }),
  // Fruits
  banane: A('Banane', '13005', 1.7, LEG, { u: { unite: 110 }, pas: 10 }),
  pomme: A('Pomme', '13039', 2.2, LEG, { u: { unite: 150 }, pas: 10 }),
  poire: A('Poire', '13037', 2.4, LEG, { u: { unite: 160 }, pas: 10 }),
  orange: A('Orange', '13034', 1.6, LEG, { u: { unite: 150 }, pas: 10 }),
  kiwi: A('Kiwi', '13021', 3.5, LEG, { u: { unite: 75 }, pas: 5 }),
  fraise: A('Fraises', '13014', 5, LEG, { u: { unite: 15, poignee: 80 }, pas: 10 }),
  myrtille: A('Myrtilles', '13028', 12, LEG, { u: { cs: 12, poignee: 60 } }),
  mangue: A('Mangue', '13025', 4, LEG, { u: { unite: 250 }, pas: 10 }),
  clementine: A('Clémentine', '13024', 2, LEG, { u: { unite: 70 }, pas: 10 }),
  abricot: A('Abricot', '13000', 3.5, LEG, { u: { unite: 45 }, pas: 5 }),
  melon: A('Melon', '13026', 2, LEG, { u: { unite: 800, bol: 150 }, pas: 10 }),
  pasteque: A('Pastèque', '13036', 1, LEG, { u: { bol: 150 }, pas: 10 }),
  raisin: A('Raisin', '13045', 3, LEG, { u: { poignee: 80 }, pas: 10 }),
  cerise: A('Cerises', '13008', 6, LEG, { u: { unite: 7, poignee: 70 }, pas: 10 }),
  figue: A('Figue fraîche', '13012', 5, LEG, { u: { unite: 45 }, pas: 5 }),
  kaki: A('Kaki', '13066', 2.5, LEG, { u: { unite: 170 }, pas: 10 }),
  citron: A('Jus de citron', '2007', 3, LEG, { ml: true, u: { cs: 15, cc: 5 }, pas: 5, fixe: true }),
  compote: A('Compote sans sucres ajoutés', '13187', 2.5, EPI, { u: { unite: 100 }, pas: 10 }),
  raisinSec: A('Raisins secs', '13046', 6, EPI, { all: ['sulfites'], u: { cs: 10, poignee: 30 } }),
  datte: A('Dattes', '13011', 8, EPI, { u: { unite: 8 }, pas: 8 }),
  // Épicerie
  tomateCoulis: A('Coulis de tomate', '20260', 2, EPI, { u: { cs: 15, verre: 200 }, pas: 10 }),
  tomatePelee: A('Tomates pelées (avec leur jus)', '20137', 1.8, EPI, { u: { cs: 15, bol: 250 }, pas: 10 }),
  huileOlive: A("Huile d'olive", '17270', 6, EPI, { u: { cs: 10, cc: 4 }, pas: 1 }),
  laitCoco: A('Lait de coco', '18041', 5, EPI, { u: { cs: 15 }, ml: true }),
  sojaSauce: A('Sauce soja', '11104', 7, EPI, { all: ['soja', 'gluten'], ml: true, u: { cs: 15, cc: 5 }, fixe: true }),
  moutarde: A('Moutarde', '11013', 4, EPI, { all: ['moutarde', 'sulfites'], u: { cc: 5 }, fixe: true }),
  miel: A('Miel', '31008', 9, EPI, { type: 'animal', u: { cs: 20, cc: 7 }, pas: 1 }),
  cacahuete: A('Beurre de cacahuète', '15202', 8, EPI, { all: ['arachide'], u: { cs: 16, cc: 6 }, pas: 1 }),
  amande: A('Amandes', '15041', 13, EPI, { all: ['coque'], u: { unite: 1.2, poignee: 25 } }),
  noix: A('Cerneaux de noix', '15005', 13, EPI, { all: ['coque'], u: { poignee: 25 } }),
  cajou: A('Noix de cajou', '15054', 15, EPI, { all: ['coque'], u: { poignee: 25 } }),
  chocolat: A('Chocolat noir 70 %', '31074', 12, EPI, { all: ['lait', 'soja'], type: 'animal', u: { portion: 10 } }),
  cacao: A('Cacao sans sucres ajoutés', '18100', 14, EPI, { u: { cs: 6, cc: 2 }, pas: 1, fixe: true }),
  chia: A('Graines de chia', '15047', 12, EPI, { u: { cs: 12, cc: 4 }, pas: 1 }),
  sesame: A('Graines de sésame', '15010', 10, EPI, { all: ['sesame'], u: { cc: 3 }, pas: 1, fixe: true }),
  houmous: A('Houmous', '25621', 7, LAI, { all: ['sesame'], u: { cs: 20 } }),
  pesto: A('Pesto', '11179', 10, EPI, { all: ['lait', 'coque'], type: 'presure', u: { cs: 15, cc: 5 } }),
  olive: A('Olives noires', '13032', 6, EPI, { u: { unite: 4 } }),
  curry: A('Curry en poudre', '11005', 20, EPI, { all: ['moutarde', 'celeri'], u: { cc: 2 }, pas: 1, fixe: true }),
  paprika: A('Paprika', '11049', 20, EPI, { u: { cc: 2 }, pas: 1, fixe: true }),
  cumin: A('Cumin', '11042', 20, EPI, { u: { cc: 2 }, pas: 1, fixe: true }),
  herbes: A('Herbes de Provence', '11060', 25, EPI, { u: { cc: 1 }, pas: 1, fixe: true }),
  cannelle: A('Cannelle', '11025', 25, EPI, { u: { cc: 2 }, pas: 1, fixe: true }),
};

export const ALIMENTS = Object.fromEntries(Object.entries(TABLE).map(([id, a]) => {
  const v = CIQUAL[a.code];
  if (!v) throw new Error(`Valeurs CIQUAL absentes pour ${id} (${a.code})`);
  return [id, { id, ...a, ciqual: v[0], kcal: v[1], prot: v[2], gluc: v[3], lip: v[4], fib: v[5] }];
}));

export const ALLERGENES = {
  gluten: 'Gluten', lait: 'Lait', oeuf: 'Œufs', poisson: 'Poisson', crustaces: 'Crustacés',
  arachide: 'Arachides', coque: 'Fruits à coque', soja: 'Soja', sesame: 'Sésame',
  moutarde: 'Moutarde', celeri: 'Céleri', sulfites: 'Sulfites',
};
