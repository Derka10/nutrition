// Recettes pour une portion de base. Quantités en grammes (ml pour les liquides).
// Les apports, le coût et les allergènes sont calculés depuis aliments.js.
import { ALIMENTS } from './aliments.js';

const RECETTES = [];
function R(id, nom, emoji, types, cuisine, cats, prep, cuisson, diff, ingredients, etapes) {
  const items = ingredients.split(' ').map((x) => {
    const [a, g] = x.split(':');
    if (!ALIMENTS[a] || !(+g > 0)) throw new Error(`Recette ${id} : ingrédient invalide « ${x} »`);
    return { a, g: +g };
  });
  RECETTES.push({ id, nom, emoji, types: types.split(' '), cuisine, cats: cats.split(' '), prep, cuisson, temps: prep + cuisson, diff, items, etapes });
}
const PLAT = 'dej diner';

// Petits-déjeuners
R('porridge-banane', 'Porridge banane et cacahuète', '🥣', 'pdj', 'Internationale', 'rapide', 3, 6, 1,
  'avoine:60 lait:250 banane:110 cacahuete:15 cannelle:1',
  ['Verse les flocons et le lait dans une casserole.', 'Chauffe à feu doux 5 à 6 minutes en remuant, jusqu’à ce que ce soit crémeux.', 'Ajoute la banane en rondelles, le beurre de cacahuète et la cannelle.']);
R('bol-fromage-blanc', 'Bol fromage blanc, muesli et fruits', '🫐', 'pdj collation', 'Française', 'express sans-cuisson', 4, 0, 1,
  'fromageBlanc:250 muesli:50 myrtille:60 miel:10',
  ['Verse le fromage blanc dans un bol.', 'Ajoute le muesli, les myrtilles et le miel.']);
R('overnight-oats', 'Avoine de la veille aux fraises', '🍓', 'pdj', 'Internationale', 'express sans-cuisson meal-prep transportable', 5, 0, 1,
  'avoine:60 lait:120 petitSuisse:120 fraise:100 chia:10 miel:10',
  ['Mélange les flocons, le lait, le fromage frais et les graines de chia dans un bocal.', 'Laisse au réfrigérateur toute la nuit, à préparer la veille.', 'Ajoute les fraises et le miel au moment de manger.']);
R('oeufs-tartines', 'Œufs brouillés et tartines', '🍳', 'pdj', 'Française', 'rapide', 3, 6, 1,
  'oeuf:150 pain:80 beurre:5 tomateCerise:80',
  ['Bats les œufs avec un peu de sel et de poivre.', 'Fais fondre le beurre, verse les œufs et remue à feu doux.', 'Sers avec le pain grillé et les tomates.']);
R('tartine-avocat-oeuf', 'Tartines avocat et œufs', '🥑', 'pdj', 'Internationale', 'rapide', 6, 7, 1,
  'pain:80 avocat:70 oeuf:100 citron:5',
  ['Cuis les œufs 7 minutes dans l’eau bouillante, puis passe-les sous l’eau froide.', 'Écrase l’avocat avec le citron, du sel et du poivre.', 'Tartine le pain grillé et ajoute les œufs coupés.']);
R('pancakes-banane', 'Pancakes banane et avoine', '🥞', 'pdj', 'Américaine', 'classique', 7, 10, 2,
  'avoine:60 banane:110 oeuf:100 lait:50 huileOlive:4 miel:10',
  ['Mixe l’avoine, la banane, les œufs et le lait.', 'Laisse reposer 3 minutes.', 'Cuis des petites louches dans une poêle huilée, 2 minutes par face.', 'Sers avec le miel.']);
R('tostada-tomate', 'Tostadas tomate et jambon cru', '🍅', 'pdj', 'Espagnole', 'express', 5, 3, 1,
  'baguette:90 tomate:120 jambonCru:45 huileOlive:8',
  ['Fais griller le pain.', 'Râpe la tomate, sale-la légèrement et étale-la.', 'Ajoute l’huile d’olive et le jambon.']);
R('tartines-cacahuete-banane', 'Tartines cacahuète et banane', '🍌', 'pdj collation', 'Américaine', 'express transportable', 4, 0, 1,
  'pain:80 cacahuete:20 banane:110',
  ['Tartine le pain de beurre de cacahuète.', 'Ajoute la banane en rondelles.']);
R('bol-soja-avoine', 'Avoine au soja, pomme et noix', '🍎', 'pdj', 'Internationale', 'rapide', 5, 6, 1,
  'avoine:65 laitSoja:300 pomme:100 noix:15 cannelle:1',
  ['Chauffe l’avoine et la boisson au soja 5 à 6 minutes en remuant.', 'Ajoute la pomme en dés, les noix et la cannelle.']);
R('omelette-jambon', 'Omelette jambon et fromage', '🧀', 'pdj diner', 'Française', 'rapide', 4, 6, 1,
  'oeuf:150 jambon:40 emmental:20 pain:40 beurre:4',
  ['Bats les œufs.', 'Verse-les dans la poêle avec le beurre fondu.', 'Ajoute le jambon et le fromage, plie et sers avec le pain.']);
R('tofu-brouille', 'Tofu brouillé et pain complet', '🌿', 'pdj diner', 'Internationale', 'rapide', 5, 8, 1,
  'tofu:150 pain:80 tomate:100 epinard:30 huileOlive:6 cumin:1',
  ['Émiette le tofu à la fourchette.', 'Fais-le dorer 5 minutes avec l’huile et le cumin.', 'Ajoute la tomate en dés et les épinards, puis cuis 3 minutes. Sers avec le pain.']);

// Collations
R('banane-amandes', 'Banane et amandes', '🍌', 'collation', 'Internationale', 'express sans-cuisson transportable', 1, 0, 1,
  'banane:110 amande:20', ['À manger tel quel, facile à emporter.']);
R('petit-suisse-miel', 'Fromage frais, miel et kiwi', '🥝', 'collation', 'Française', 'express sans-cuisson', 3, 0, 1,
  'petitSuisse:200 miel:12 kiwi:75', ['Mélange le fromage frais et le miel.', 'Ajoute le kiwi en morceaux.']);
R('galettes-cacahuete', 'Galettes de riz, cacahuète et miel', '🍘', 'collation', 'Internationale', 'express sans-cuisson transportable', 2, 0, 1,
  'galetteRiz:24 cacahuete:15 miel:8', ['Tartine les galettes de beurre de cacahuète.', 'Ajoute un filet de miel.']);
R('compote-dattes', 'Compote et dattes', '🌴', 'collation', 'Internationale', 'express sans-cuisson transportable', 1, 0, 1,
  'compote:200 datte:24', ['À manger tel quel. Peu de gras et de fibres dures, pratique avant un effort.']);
R('smoothie-proteine', 'Smoothie fraise et banane', '🥤', 'collation pdj', 'Internationale', 'express sans-cuisson transportable', 5, 0, 1,
  'lait:200 petitSuisse:150 banane:110 fraise:80', ['Mixe tous les ingrédients jusqu’à ce que ce soit lisse.', 'Bois-le tout de suite ou garde-le au frais jusqu’au soir.']);
R('mini-sandwich-jambon', 'Petit sandwich jambon et fromage frais', '🥪', 'collation', 'Française', 'express sans-cuisson transportable', 4, 0, 1,
  'baguette:60 jambon:40 petitSuisse:30', ['Tartine le pain de fromage frais.', 'Ajoute le jambon et referme.']);
R('houmous-carottes', 'Houmous, carottes et pita', '🥕', 'collation', 'Orientale', 'express sans-cuisson transportable', 5, 0, 1,
  'houmous:40 carotte:100 pita:35', ['Coupe les carottes en bâtonnets.', 'Trempe les carottes et la pita dans le houmous.']);
R('yaourt-chocolat', 'Yaourt grec, chocolat et poire', '🍐', 'collation', 'Française', 'express sans-cuisson', 3, 0, 1,
  'yaourtGrec:125 chocolat:10 poire:100', ['Coupe la poire et le chocolat en morceaux.', 'Mélange-les au yaourt.']);
R('energy-balls', 'Boules avoine, dattes et cacao', '🍫', 'collation', 'Internationale', 'rapide sans-cuisson meal-prep transportable', 12, 0, 1,
  'avoine:25 datte:32 cacahuete:10 cacao:4', ['Mixe tous les ingrédients avec un peu d’eau.', 'Forme des boules et laisse-les une heure au frais.', 'Elles se gardent quelques jours au réfrigérateur.']);
R('pomme-noix', 'Pomme et noix', '🍏', 'collation', 'Internationale', 'express sans-cuisson transportable', 1, 0, 1,
  'pomme:150 noix:20', ['À manger tel quel, facile à emporter.']);

// Plats express et rapides
R('wrap-poulet', 'Wrap poulet et crudités', '🌯', PLAT, 'Mexicaine', 'rapide transportable', 7, 8, 1,
  'tortilla:120 poulet:140 salade:40 tomate:80 fromageBlanc:40 paprika:2 huileOlive:5',
  ['Coupe le poulet en lanières et enrobe-le de paprika.', 'Fais-le dorer 7 à 8 minutes dans l’huile, jusqu’à ce qu’il soit cuit à cœur.', 'Garnis les tortillas de fromage blanc, crudités et poulet, puis roule.']);
R('salade-thon-haricots', 'Salade thon et haricots blancs', '🥗', PLAT, 'Méditerranéenne', 'express sans-cuisson transportable meal-prep', 9, 0, 1,
  'thon:110 haricotsBlancs:200 tomateCerise:120 oignon:30 huileOlive:12 citron:10 baguette:50',
  ['Rince et égoutte les haricots.', 'Mélange avec le thon, les tomates et l’oignon émincé.', 'Assaisonne d’huile et de citron, sers avec le pain.']);
R('pates-thon-tomate', 'Pâtes thon et tomate', '🍝', PLAT, 'Italienne', 'rapide', 3, 11, 1,
  'pates:90 thon:110 tomateCoulis:150 ail:4 huileOlive:6 olive:15',
  ['Cuis les pâtes dans l’eau salée.', 'Fais revenir l’ail dans l’huile, ajoute le coulis et les olives, laisse mijoter 5 minutes.', 'Ajoute le thon, puis les pâtes égouttées.']);
R('sandwich-dinde', 'Sandwich dinde, avocat et crudités', '🥪', PLAT, 'Américaine', 'rapide transportable', 6, 7, 1,
  'baguette:120 dinde:120 avocat:50 tomate:60 salade:30 moutarde:5 huileOlive:4',
  ['Cuis la dinde 3 minutes par face dans l’huile, jusqu’à ce qu’elle soit cuite à cœur.', 'Écrase l’avocat avec la moutarde et tartine le pain.', 'Ajoute la dinde tranchée et les crudités.']);
R('semoule-poulet-citron', 'Semoule, poulet au citron et courgette', '🍋', PLAT, 'Orientale', 'rapide', 6, 12, 1,
  'semoule:80 poulet:150 courgette:200 huileOlive:9 citron:15 cumin:2',
  ['Coupe le poulet et la courgette en dés.', 'Fais-les dorer 10 à 12 minutes avec l’huile et le cumin.', 'Verse le même volume d’eau bouillante sur la semoule, couvre 5 minutes, égraine.', 'Mélange avec le citron.']);
R('omelette-pdt', 'Tortilla de pommes de terre', '🥔', PLAT, 'Espagnole', 'classique transportable', 10, 22, 2,
  'pdt:300 oeuf:150 oignon:60 huileOlive:12 salade:40',
  ['Coupe les pommes de terre et l’oignon en fines tranches.', 'Cuis-les 15 minutes à feu moyen dans l’huile, à couvert.', 'Mélange avec les œufs battus et remets dans la poêle, 3 minutes par face.', 'Sers avec la salade.']);
R('riz-crevettes', 'Riz sauté aux crevettes', '🍤', PLAT, 'Asiatique', 'rapide', 7, 16, 1,
  'riz:85 crevettes:150 oeuf:50 petitsPois:70 carotte:60 sojaSauce:15 huileOlive:9',
  ['Cuis le riz et égoutte-le.', 'Fais revenir la carotte en petits dés et les petits pois 5 minutes dans l’huile.', 'Pousse les légumes, brouille l’œuf, puis ajoute riz, crevettes et sauce soja. Mélange 2 minutes.']);
R('nouilles-boeuf', 'Nouilles sautées au bœuf', '🍜', PLAT, 'Asiatique', 'rapide', 8, 9, 2,
  'nouilles:85 boeufFilet:130 poivron:120 brocoli:100 sojaSauce:15 gingembre:4 huileOlive:8 sesame:3',
  ['Cuis les nouilles selon le paquet.', 'Saisis le bœuf en lanières 2 minutes à feu vif, puis réserve.', 'Saute les légumes 5 minutes avec le gingembre.', 'Remets le bœuf, ajoute nouilles, sauce soja et sésame.']);
R('tacos-boeuf', 'Tacos bœuf et haricots rouges', '🌮', PLAT, 'Mexicaine', 'rapide', 6, 12, 1,
  'tortilla:120 boeufHache:125 haricotsRouges:80 tomate:80 salade:30 cumin:2 paprika:2 huileOlive:4',
  ['Fais revenir le bœuf avec l’huile et les épices, jusqu’à ce qu’il soit bien cuit.', 'Ajoute les haricots et la moitié de la tomate, laisse mijoter 5 minutes.', 'Garnis les tortillas chaudes avec la salade et le reste de tomate.']);
R('gnocchi-epinards', 'Gnocchis aux épinards et poulet', '🥬', PLAT, 'Italienne', 'rapide', 4, 13, 1,
  'gnocchi:220 poulet:120 epinardSurgele:150 creme:30 parmesan:10 ail:4 huileOlive:4',
  ['Dore le poulet en dés dans l’huile avec l’ail, jusqu’à ce qu’il soit cuit à cœur.', 'Ajoute les épinards et la crème, laisse réduire.', 'Cuis les gnocchis 2 minutes dans l’eau, égoutte, mélange et ajoute le parmesan.']);
R('bowl-saumon-fume', 'Bowl riz, saumon fumé et avocat', '🍣', PLAT, 'Asiatique', 'rapide', 8, 12, 1,
  'riz:80 saumonFume:100 avocat:60 concombre:120 carotte:60 sojaSauce:10 sesame:4',
  ['Cuis le riz et laisse-le tiédir.', 'Coupe l’avocat, le concombre et la carotte.', 'Dispose le tout avec le saumon, puis ajoute sauce soja et sésame.']);
R('salade-pois-chiches-feta', 'Salade pois chiches et feta', '🥙', PLAT, 'Grecque', 'rapide sans-cuisson transportable meal-prep', 10, 0, 1,
  'poisChiches:220 feta:60 concombre:120 tomateCerise:120 oignon:30 olive:20 huileOlive:8 citron:10 pita:70',
  ['Rince et égoutte les pois chiches.', 'Coupe les légumes et la feta.', 'Mélange tout avec l’huile et le citron, sers avec la pita.']);
R('croque-jambon', 'Croque jambon fromage et salade', '🧇', PLAT, 'Française', 'rapide', 5, 8, 1,
  'pain:120 jambon:80 emmental:40 salade:60 moutarde:5 huileOlive:4',
  ['Tartine le pain de moutarde et garnis de jambon et de fromage.', 'Fais dorer 4 minutes par face à la poêle.', 'Sers avec la salade assaisonnée d’huile.']);
R('pates-pesto-poulet', 'Pâtes au pesto et poulet', '🌱', PLAT, 'Italienne', 'rapide', 4, 12, 1,
  'pates:85 poulet:140 pesto:25 tomateCerise:120 epinard:30',
  ['Cuis les pâtes dans l’eau salée.', 'Dore le poulet en dés dans une poêle antiadhésive, jusqu’à ce qu’il soit cuit à cœur.', 'Mélange le tout avec le pesto, les tomates et les épinards.']);
R('sardines-pdt', 'Sardines, pommes de terre et salade', '🐟', PLAT, 'Méditerranéenne', 'rapide', 6, 18, 1,
  'sardines:110 pdt:300 salade:60 tomate:100 oignon:20 huileOlive:4 moutarde:5',
  ['Cuis les pommes de terre en morceaux 15 à 18 minutes à l’eau.', 'Mélange l’huile et la moutarde pour la sauce.', 'Sers avec les sardines, la salade, la tomate et l’oignon.']);
R('tofu-saute-riz', 'Riz, tofu croustillant et brocoli', '🥦', PLAT, 'Asiatique', 'rapide', 8, 18, 1,
  'riz:80 tofu:180 brocoli:180 sojaSauce:15 gingembre:4 huileOlive:9 sesame:4',
  ['Cuis le riz.', 'Presse le tofu, coupe-le en dés et fais-le dorer 8 minutes dans l’huile.', 'Ajoute le brocoli et un fond d’eau, couvre 5 minutes.', 'Termine avec la sauce soja, le gingembre et le sésame.']);
R('quesadilla-haricots', 'Quesadillas haricots et fromage', '🫓', PLAT, 'Mexicaine', 'rapide', 6, 8, 1,
  'tortilla:120 haricotsRouges:120 emmental:50 poivron:80 mais:40 cumin:1 huileOlive:3',
  ['Écrase la moitié des haricots avec le cumin.', 'Garnis les tortillas de haricots, poivron en petits dés, maïs et fromage, puis plie.', 'Fais dorer 3 à 4 minutes par face.']);
R('oeufs-tomate-pain', 'Shakshuka et pain', '🍳', PLAT, 'Orientale', 'rapide', 6, 18, 1,
  'oeuf:150 tomatePelee:300 poivron:120 oignon:60 huileOlive:8 cumin:2 paprika:2 pain:80',
  ['Fais revenir l’oignon et le poivron 6 minutes dans l’huile.', 'Ajoute les épices et les tomates, laisse mijoter 8 minutes.', 'Creuse des puits, casse les œufs dedans et couvre 4 à 5 minutes. Sers avec le pain.']);

// Plats classiques, élaborés et à préparer d'avance
R('poulet-riz-brocoli', 'Poulet paprika, riz et brocoli', '🍗', PLAT, 'Internationale', 'classique meal-prep transportable', 7, 18, 1,
  'poulet:160 riz:85 brocoli:180 huileOlive:10 paprika:2 ail:4',
  ['Cuis le riz.', 'Enrobe le poulet de paprika, d’ail et d’huile, puis cuis-le 12 à 15 minutes à la poêle, jusqu’à cœur.', 'Cuis le brocoli 6 minutes à la vapeur.']);
R('saumon-patate-douce', 'Saumon, patate douce et haricots verts', '🐠', PLAT, 'Internationale', 'classique', 8, 28, 1,
  'saumon:130 patateDouce:280 haricotVert:180 huileOlive:4 citron:10',
  ['Préchauffe le four à 200 °C.', 'Enfourne la patate douce en cubes 15 minutes avec l’huile.', 'Ajoute le saumon et poursuis 12 minutes.', 'Cuis les haricots à l’eau et ajoute le citron.']);
R('bolognaise', 'Pâtes à la bolognaise', '🍝', PLAT, 'Italienne', 'classique meal-prep', 10, 30, 1,
  'pates:85 boeufHache:130 tomatePelee:200 oignon:50 carotte:60 ail:4 huileOlive:6 parmesan:8 herbes:1',
  ['Fais revenir l’oignon, la carotte et l’ail dans l’huile.', 'Ajoute le bœuf et fais-le dorer.', 'Verse les tomates et les herbes, laisse mijoter 25 minutes.', 'Sers sur les pâtes avec le parmesan.']);
R('chili', 'Chili au bœuf et riz', '🌶️', PLAT, 'Mexicaine', 'classique meal-prep transportable', 10, 32, 1,
  'boeufHache:125 haricotsRouges:130 riz:60 tomatePelee:200 poivron:80 oignon:50 cumin:2 paprika:2 huileOlive:6',
  ['Fais revenir l’oignon et le poivron dans l’huile.', 'Ajoute le bœuf et les épices, fais dorer.', 'Ajoute tomates et haricots, laisse mijoter 25 minutes.', 'Sers avec le riz cuit à part.']);
R('curry-poulet-coco', 'Curry de poulet au lait de coco', '🍛', PLAT, 'Indienne', 'classique meal-prep transportable', 10, 25, 1,
  'poulet:150 basmati:80 laitCoco:80 tomatePelee:100 oignon:60 epinard:40 curry:4 gingembre:4 huileOlive:4',
  ['Fais revenir l’oignon et le gingembre dans l’huile.', 'Ajoute le poulet en dés et le curry, dore 5 minutes.', 'Ajoute tomates et lait de coco, laisse mijoter 15 minutes.', 'Ajoute les épinards à la fin et sers avec le riz.']);
R('dahl-corail', 'Dahl de lentilles corail et riz', '🫘', PLAT, 'Indienne', 'classique meal-prep transportable', 8, 22, 1,
  'lentilleCorail:85 basmati:50 laitCoco:60 tomatePelee:150 oignon:60 epinard:40 curry:4 ail:4 huileOlive:4',
  ['Fais revenir l’oignon, l’ail et le curry dans l’huile.', 'Ajoute les lentilles rincées, les tomates, le lait de coco et un grand verre d’eau.', 'Laisse mijoter 20 minutes en remuant.', 'Ajoute les épinards et sers avec le riz.']);
R('cabillaud-pdt', 'Cabillaud au four, pommes de terre et poireaux', '🐟', PLAT, 'Française', 'classique', 10, 30, 1,
  'cabillaud:180 pdt:300 poireau:180 creme:30 huileOlive:8 citron:10',
  ['Préchauffe le four à 200 °C.', 'Cuis les pommes de terre 20 minutes à l’eau.', 'Fais fondre les poireaux 12 minutes dans l’huile, ajoute la crème.', 'Enfourne le poisson 12 minutes avec le citron et sers.']);
R('merlu-riz-tomate', 'Merlu à la tomate et riz', '🍅', PLAT, 'Espagnole', 'classique', 6, 20, 1,
  'merlu:180 riz:80 tomatePelee:200 poivron:100 oignon:50 olive:15 huileOlive:9 persil:4',
  ['Fais revenir l’oignon et le poivron 6 minutes dans l’huile.', 'Ajoute les tomates et les olives, laisse mijoter 8 minutes.', 'Dépose le merlu dans la sauce et couvre 6 minutes.', 'Sers avec le riz et le persil.']);
R('paella-express', 'Riz façon paella, poulet et crevettes', '🥘', PLAT, 'Espagnole', 'elaboree', 15, 30, 2,
  'riz:85 poulet:90 crevettes:80 poivron:100 petitsPois:50 tomatePelee:100 oignon:40 paprika:3 huileOlive:10 citron:10',
  ['Dore le poulet en dés dans l’huile, puis réserve.', 'Fais revenir l’oignon, le poivron et le paprika.', 'Ajoute le riz, les tomates, le poulet et deux fois et demie le volume de riz en eau.', 'Cuis 18 minutes sans remuer. Ajoute les petits pois et les crevettes 5 minutes avant la fin.']);
R('porc-moutarde', 'Filet mignon à la moutarde et haricots verts', '🍖', PLAT, 'Française', 'classique', 8, 25, 2,
  'porc:160 pdt:280 haricotVert:180 creme:30 moutarde:10 huileOlive:6',
  ['Cuis les pommes de terre 18 minutes à l’eau.', 'Coupe le porc en médaillons et cuis-les 4 à 5 minutes par face dans l’huile, jusqu’à cœur.', 'Ajoute la crème et la moutarde.', 'Sers avec les haricots verts cuits à l’eau.']);
R('lentilles-oeufs', 'Lentilles, œufs mollets et légumes', '🥚', PLAT, 'Française', 'rapide transportable meal-prep', 10, 12, 1,
  'lentilles:280 oeuf:100 carotte:80 tomate:100 oignon:30 huileOlive:12 moutarde:5 pain:40',
  ['Cuis les œufs 6 minutes dans l’eau bouillante.', 'Réchauffe les lentilles avec la carotte en petits dés.', 'Assaisonne d’huile et de moutarde, ajoute tomate et oignon.', 'Dépose les œufs et sers avec le pain.']);
R('boulettes-dinde', 'Boulettes de dinde, semoule et aubergine', '🍆', PLAT, 'Orientale', 'elaboree meal-prep', 20, 30, 2,
  'dinde:150 semoule:70 aubergine:200 tomatePelee:150 oignon:40 huileOlive:12 cumin:2 persil:4',
  ['Hache la dinde avec la moitié de l’oignon, le cumin et le persil, puis forme des boulettes.', 'Dore-les dans la moitié de l’huile.', 'Fais revenir l’aubergine en dés avec le reste d’huile et d’oignon.', 'Ajoute les tomates et les boulettes, mijote 15 minutes. Sers avec la semoule.']);
R('boulgour-legumes-chevre', 'Boulgour, légumes rôtis et chèvre', '🧀', PLAT, 'Méditerranéenne', 'classique transportable meal-prep', 10, 28, 1,
  'boulgour:75 courgette:150 poivron:120 poisChiches:100 chevre:50 huileOlive:9 herbes:1',
  ['Préchauffe le four à 200 °C.', 'Enfourne les légumes en dés et les pois chiches 25 minutes avec l’huile et les herbes.', 'Cuis le boulgour selon le paquet.', 'Mélange et ajoute le chèvre.']);
R('quinoa-poulet-mangue', 'Quinoa, poulet et mangue', '🥭', PLAT, 'Internationale', 'classique transportable meal-prep', 10, 18, 1,
  'quinoa:75 poulet:150 mangue:100 concombre:100 avocat:50 citron:15 huileOlive:5 coriandre:4',
  ['Rince le quinoa et cuis-le 15 minutes à l’eau.', 'Cuis le poulet 12 minutes à la poêle dans l’huile, jusqu’à cœur.', 'Mélange avec la mangue, le concombre, l’avocat, le citron et la coriandre.']);
R('steak-pdt-salade', 'Bœuf poêlé, pommes de terre rôties', '🥩', PLAT, 'Française', 'classique', 8, 32, 1,
  'boeufFilet:150 pdt:350 champignon:100 salade:50 huileOlive:14 herbes:1',
  ['Préchauffe le four à 210 °C.', 'Enfourne les pommes de terre en quartiers 30 minutes avec les herbes et les deux tiers de l’huile.', 'Fais sauter les champignons dans le reste de l’huile.', 'Saisis le bœuf 2 à 3 minutes par face et sers avec la salade.']);
R('patates-farcies', 'Patate douce farcie aux haricots et feta', '🍠', PLAT, 'Mexicaine', 'classique', 8, 40, 1,
  'patateDouce:350 haricotsRouges:150 feta:50 mais:40 fromageBlanc:60 cumin:1',
  ['Préchauffe le four à 200 °C et enfourne la patate douce 40 minutes.', 'Réchauffe les haricots et le maïs avec le cumin.', 'Ouvre la patate, garnis-la et ajoute la feta et le fromage blanc.']);
R('gratin-chou-fleur', 'Gratin de chou-fleur, jambon et pommes de terre', '🥘', PLAT, 'Française', 'elaboree', 15, 40, 2,
  'chouFleur:250 pdt:220 jambon:100 emmental:35 creme:40 lait:50',
  ['Préchauffe le four à 200 °C.', 'Cuis le chou-fleur et les pommes de terre 15 minutes à l’eau.', 'Dispose-les dans un plat avec le jambon, la crème et le lait.', 'Couvre de fromage et enfourne 25 minutes.']);
R('salade-pates-mozza', 'Salade de pâtes, mozzarella et jambon', '🥗', PLAT, 'Italienne', 'rapide transportable meal-prep', 8, 11, 1,
  'patesCompletes:85 mozzarella:60 jambon:80 tomateCerise:120 basilic:5 huileOlive:6',
  ['Cuis les pâtes, puis refroidis-les sous l’eau.', 'Mélange avec la mozzarella, le jambon et les tomates.', 'Assaisonne d’huile et de basilic.']);
R('buddha-tofu', 'Bowl quinoa, tofu et patate douce', '🥗', PLAT, 'Internationale', 'classique transportable meal-prep', 10, 28, 1,
  'quinoa:60 tofu:150 patateDouce:180 epinard:50 avocat:40 citron:10 huileOlive:5 sesame:4',
  ['Préchauffe le four à 200 °C et enfourne la patate douce et le tofu en dés 25 minutes avec l’huile.', 'Cuis le quinoa 15 minutes.', 'Assemble avec les épinards, l’avocat, le citron et le sésame.']);
R('pates-lentilles-vegan', 'Pâtes à la bolognaise de lentilles', '🍝', PLAT, 'Italienne', 'classique meal-prep', 8, 25, 1,
  'pates:80 lentilleCorail:50 tomatePelee:250 carotte:60 oignon:50 ail:4 huileOlive:10 herbes:1',
  ['Fais revenir l’oignon, la carotte et l’ail dans l’huile.', 'Ajoute les lentilles, les tomates, les herbes et un verre d’eau.', 'Laisse mijoter 20 minutes et sers sur les pâtes.']);

R('tartines-miel-banane', 'Tartines miel et banane', '🍯', 'collation pdj', 'Française', 'express sans-cuisson transportable', 3, 0, 1,
  'baguette:70 miel:15 banane:110',
  ['Étale le miel sur le pain.', 'Ajoute la banane en rondelles. Peu de gras, pratique avant un effort.']);
R('semoule-pois-chiches', 'Semoule aux pois chiches et légumes', '🥘', PLAT, 'Orientale', 'rapide meal-prep transportable', 6, 12, 1,
  'semoule:75 poisChiches:180 courgette:150 tomatePelee:150 oignon:40 huileOlive:9 cumin:2',
  ['Fais revenir l’oignon et la courgette en dés 5 minutes dans l’huile avec le cumin.', 'Ajoute les tomates et les pois chiches, laisse mijoter 7 minutes.', 'Verse le même volume d’eau bouillante sur la semoule, couvre 5 minutes, égraine et sers.']);
R('wrap-tofu-houmous', 'Wrap tofu, houmous et crudités', '🌯', PLAT, 'Méditerranéenne', 'rapide transportable', 7, 8, 1,
  'tortilla:120 tofu:140 houmous:30 carotte:60 salade:40 paprika:2 huileOlive:3',
  ['Coupe le tofu en bâtonnets et dore-les 8 minutes avec l’huile et le paprika.', 'Tartine les tortillas de houmous.', 'Ajoute la carotte râpée, la salade et le tofu, puis roule.']);
R('pates-tofu-tomate', 'Pâtes tomate, tofu et olives', '🍝', PLAT, 'Italienne', 'rapide', 5, 12, 1,
  'pates:85 tofu:130 tomateCoulis:180 olive:20 ail:4 huileOlive:5 basilic:5',
  ['Cuis les pâtes dans l’eau salée.', 'Émiette le tofu et dore-le avec l’ail dans l’huile.', 'Ajoute le coulis et les olives, laisse mijoter 5 minutes.', 'Mélange avec les pâtes et le basilic.']);
R('bowl-boeuf-haricots', 'Bowl riz, bœuf et haricots rouges', '🍚', PLAT, 'Mexicaine', 'rapide meal-prep transportable', 5, 13, 1,
  'riz:75 boeufHache:125 haricotsRouges:100 mais:40 tomate:100 cumin:2 paprika:2 huileOlive:5',
  ['Cuis le riz.', 'Pendant ce temps, fais revenir le bœuf avec l’huile et les épices, jusqu’à ce qu’il soit bien cuit.', 'Ajoute les haricots et le maïs, chauffe 4 minutes.', 'Sers sur le riz avec la tomate fraîche en dés.']);
R('riz-thon-avocat', 'Riz, thon, avocat et maïs', '🥑', PLAT, 'Méditerranéenne', 'rapide transportable meal-prep', 5, 12, 1,
  'riz:85 thon:120 avocat:60 mais:50 tomateCerise:100 citron:10 huileOlive:4',
  ['Cuis le riz et passe-le rapidement sous l’eau froide.', 'Coupe l’avocat et les tomates.', 'Mélange avec le thon, le maïs, l’huile et le citron.']);

// Recettes de saison, et légumes qui n'avaient qu'une recette longue
R('riz-boeuf-aubergine', 'Riz, bœuf haché et aubergine', '🍆', PLAT, 'Asiatique', 'rapide meal-prep transportable', 8, 18, 1,
  'riz:80 boeufHache:120 aubergine:250 sojaSauce:15 ail:4 huileOlive:10',
  ['Cuis le riz.', 'Fais dorer l’aubergine en petits dés 10 minutes dans l’huile.', 'Ajoute le bœuf et l’ail, cuis jusqu’à ce que la viande soit bien cuite.', 'Verse la sauce soja, mélange et sers sur le riz.']);
R('pates-aubergine-mozza', 'Pâtes aubergine, tomate et mozzarella', '🍝', PLAT, 'Italienne', 'rapide', 7, 20, 1,
  'pates:85 aubergine:220 tomateCoulis:150 mozzarella:60 ail:4 huileOlive:10 basilic:5',
  ['Fais dorer l’aubergine en petits dés 12 minutes dans l’huile.', 'Ajoute l’ail et le coulis, laisse mijoter 6 minutes.', 'Cuis les pâtes et mélange-les à la sauce.', 'Ajoute la mozzarella en morceaux et le basilic.']);
R('curry-aubergine-pois-chiches', 'Curry d’aubergine et pois chiches', '🍛', PLAT, 'Indienne', 'rapide meal-prep transportable', 8, 20, 1,
  'aubergine:220 poisChiches:180 basmati:60 laitCoco:60 tomatePelee:120 curry:4 ail:4 huileOlive:7',
  ['Cuis le riz.', 'Fais dorer l’aubergine en dés 10 minutes dans l’huile avec l’ail et le curry.', 'Ajoute les tomates, le lait de coco et les pois chiches, laisse mijoter 10 minutes.', 'Sers avec le riz.']);
R('omelette-champignons', 'Omelette aux champignons et fromage', '🍄', PLAT, 'Française', 'rapide', 6, 10, 1,
  'oeuf:150 champignon:200 emmental:25 pain:80 salade:40 huileOlive:6',
  ['Fais sauter les champignons émincés 6 minutes dans l’huile.', 'Verse les œufs battus et le fromage, cuis 3 à 4 minutes.', 'Plie et sers avec la salade et le pain.']);
R('riz-poulet-champignons', 'Riz crémeux, poulet et champignons', '🍚', PLAT, 'Française', 'rapide meal-prep transportable', 7, 20, 1,
  'riz:80 poulet:140 champignon:200 creme:30 oignon:40 parmesan:8 huileOlive:6',
  ['Cuis le riz.', 'Fais dorer le poulet en dés et l’oignon dans l’huile, jusqu’à ce que le poulet soit cuit à cœur.', 'Ajoute les champignons émincés, cuis 6 minutes.', 'Mélange avec la crème, le parmesan et le riz.']);
R('pates-champignons-epinards', 'Pâtes champignons et épinards', '🍄', PLAT, 'Italienne', 'rapide', 6, 12, 1,
  'pates:90 champignon:200 epinard:60 creme:30 parmesan:20 ail:4 huileOlive:8',
  ['Cuis les pâtes dans l’eau salée.', 'Fais sauter les champignons et l’ail 7 minutes dans l’huile.', 'Ajoute les épinards et la crème, laisse tomber 1 minute.', 'Mélange avec les pâtes et le parmesan.']);
R('dinde-champignons-semoule', 'Dinde aux champignons et semoule', '🍗', PLAT, 'Française', 'rapide meal-prep transportable', 7, 13, 1,
  'semoule:75 dinde:150 champignon:200 creme:30 moutarde:6 oignon:40 huileOlive:7',
  ['Fais dorer la dinde en lanières et l’oignon dans l’huile, jusqu’à ce que la dinde soit cuite à cœur.', 'Ajoute les champignons émincés, cuis 6 minutes.', 'Ajoute la crème et la moutarde.', 'Verse le même volume d’eau bouillante sur la semoule, couvre 5 minutes, égraine et sers.']);
R('nouilles-tofu-champignons', 'Nouilles, tofu et champignons', '🍜', PLAT, 'Asiatique', 'rapide', 8, 12, 1,
  'nouilles:85 tofu:130 champignon:180 carotte:60 sojaSauce:15 gingembre:4 huileOlive:7',
  ['Cuis les nouilles selon le paquet.', 'Fais dorer le tofu en dés 6 minutes dans l’huile.', 'Ajoute la carotte en fines lamelles, les champignons et le gingembre, saute 6 minutes.', 'Mélange avec les nouilles et la sauce soja.']);
R('curry-chou-fleur', 'Curry de chou-fleur et pois chiches', '🍛', PLAT, 'Indienne', 'rapide meal-prep transportable', 8, 20, 1,
  'chouFleur:250 poisChiches:150 basmati:65 laitCoco:70 curry:4 oignon:40 huileOlive:6',
  ['Cuis le riz.', 'Fais revenir l’oignon et le curry dans l’huile.', 'Ajoute le chou-fleur en petits bouquets, le lait de coco et un petit verre d’eau, couvre 12 minutes.', 'Ajoute les pois chiches 5 minutes et sers avec le riz.']);
R('pates-chou-fleur', 'Pâtes au chou-fleur, ail et parmesan', '🍝', PLAT, 'Italienne', 'rapide', 6, 18, 1,
  'pates:90 chouFleur:250 ail:4 parmesan:25 huileOlive:12 persil:4',
  ['Cuis le chou-fleur en petits bouquets 6 minutes dans l’eau salée, puis ajoute les pâtes.', 'Égoutte en gardant un peu d’eau.', 'Fais dorer l’ail dans l’huile, ajoute les pâtes et le chou-fleur, et saute 3 minutes avec l’eau gardée.', 'Ajoute le parmesan et le persil.']);
R('poulet-chou-fleur-boulgour', 'Poulet, chou-fleur au cumin et boulgour', '🥘', PLAT, 'Orientale', 'rapide meal-prep transportable', 8, 20, 1,
  'boulgour:75 poulet:150 chouFleur:250 cumin:2 citron:10 huileOlive:11 fromageBlanc:50',
  ['Cuis le boulgour selon le paquet.', 'Fais dorer le chou-fleur en petits bouquets 8 minutes dans l’huile avec le cumin.', 'Ajoute le poulet en dés et cuis 10 minutes, jusqu’à cœur.', 'Mélange le fromage blanc et le citron, et sers en sauce.']);
R('riz-saute-chou-fleur', 'Riz sauté au chou-fleur et aux œufs', '🍳', PLAT, 'Asiatique', 'rapide', 8, 20, 1,
  'riz:75 chouFleur:220 oeuf:100 petitsPois:60 sojaSauce:15 huileOlive:9',
  ['Cuis le riz et égoutte-le.', 'Coupe le chou-fleur très petit et fais-le sauter 8 minutes dans l’huile avec les petits pois.', 'Pousse les légumes et brouille les œufs.', 'Ajoute le riz et la sauce soja, mélange 2 minutes.']);
R('pates-saumon-poireau', 'Pâtes saumon et poireaux', '🐟', PLAT, 'Française', 'rapide', 7, 16, 1,
  'pates:80 saumon:110 poireau:200 creme:30 citron:5 huileOlive:4',
  ['Fais fondre le poireau en fines rondelles 10 minutes dans l’huile.', 'Ajoute le saumon en dés, cuis 4 minutes.', 'Cuis les pâtes et égoutte-les.', 'Mélange avec la crème et le citron.']);
R('omelette-poireau-chevre', 'Omelette poireaux et chèvre', '🧀', PLAT, 'Française', 'rapide', 6, 16, 1,
  'oeuf:150 poireau:200 chevre:40 pain:80 huileOlive:6',
  ['Fais fondre le poireau en fines rondelles 11 minutes dans l’huile.', 'Verse les œufs battus et le chèvre émietté.', 'Cuis 4 à 5 minutes et sers avec le pain.']);
R('lentilles-poireau-jambon', 'Lentilles aux poireaux et jambon', '🍲', PLAT, 'Française', 'rapide meal-prep transportable', 7, 16, 1,
  'lentilles:300 poireau:200 jambon:80 moutarde:6 huileOlive:9 pain:40',
  ['Fais fondre le poireau en fines rondelles 11 minutes dans l’huile.', 'Ajoute les lentilles rincées et la moutarde, chauffe 4 minutes.', 'Ajoute le jambon en lanières et sers avec le pain.']);
R('poulet-poireau-coco', 'Poulet, poireaux et lait de coco', '🥥', PLAT, 'Asiatique', 'rapide meal-prep transportable', 7, 18, 1,
  'riz:75 poulet:140 poireau:200 curry:3 laitCoco:50 huileOlive:4',
  ['Cuis le riz.', 'Fais dorer le poulet en dés dans l’huile avec le curry.', 'Ajoute le poireau en fines rondelles et le lait de coco, couvre 10 minutes, jusqu’à ce que le poulet soit cuit à cœur.', 'Sers avec le riz.']);
R('soupe-poireau-pdt', 'Soupe poireaux et pommes de terre, œufs mollets', '🍲', PLAT, 'Française', 'rapide', 8, 20, 1,
  'poireau:200 pdt:300 oeuf:100 creme:20 pain:60 emmental:15',
  ['Cuis le poireau et les pommes de terre en petits dés 18 minutes, couverts d’eau salée.', 'Cuis les œufs 6 minutes dans l’eau bouillante.', 'Mixe la soupe avec la crème.', 'Sers avec les œufs, le fromage et le pain.']);
R('pates-courge-chevre', 'Pâtes à la courge, chèvre et noix', '🎃', PLAT, 'Italienne', 'rapide', 8, 18, 1,
  'pates:80 courge:250 chevre:40 noix:10 ail:4 huileOlive:6',
  ['Fais dorer la courge en petits dés 15 minutes dans l’huile avec l’ail et un fond d’eau.', 'Cuis les pâtes dans l’eau salée.', 'Écrase la moitié de la courge et mélange le tout.', 'Ajoute le chèvre et les noix.']);
R('dahl-courge', 'Lentilles corail et courge au curry', '🎃', PLAT, 'Indienne', 'rapide meal-prep transportable', 8, 22, 1,
  'lentilleCorail:70 courge:250 basmati:50 laitCoco:50 curry:4 oignon:50 huileOlive:4',
  ['Fais revenir l’oignon et le curry dans l’huile.', 'Ajoute les lentilles rincées, la courge en petits dés, le lait de coco et un grand verre d’eau.', 'Laisse mijoter 18 minutes en remuant.', 'Sers avec le riz cuit à part.']);
R('veloute-courge', 'Velouté de courge, pois chiches et tartines de chèvre', '🥣', PLAT, 'Française', 'rapide', 8, 20, 1,
  'courge:350 poisChiches:120 creme:20 pain:80 chevre:30 cumin:1 huileOlive:4',
  ['Cuis la courge en petits dés 15 minutes dans un peu d’eau salée.', 'Mixe avec la crème et la moitié des pois chiches.', 'Fais dorer le reste des pois chiches dans l’huile avec le cumin.', 'Sers avec le pain grillé et le chèvre.']);
R('quinoa-poulet-courge', 'Quinoa, poulet, courge et feta', '🎃', PLAT, 'Méditerranéenne', 'rapide meal-prep transportable', 8, 20, 1,
  'quinoa:70 poulet:150 courge:250 feta:30 huileOlive:9',
  ['Rince le quinoa et cuis-le 15 minutes.', 'Fais dorer la courge en petits dés 10 minutes dans l’huile.', 'Ajoute le poulet en dés et cuis 10 minutes, jusqu’à cœur.', 'Mélange le tout avec la feta.']);
R('gnocchi-courge', 'Gnocchis, courge et jambon cru', '🥔', PLAT, 'Italienne', 'rapide', 8, 17, 1,
  'gnocchi:230 courge:200 jambonCru:30 parmesan:12 huileOlive:9',
  ['Fais dorer la courge en petits dés 14 minutes dans l’huile avec un fond d’eau.', 'Cuis les gnocchis 2 minutes dans l’eau et égoutte-les.', 'Mélange avec la courge, puis ajoute le jambon et le parmesan.']);
R('pates-brocoli-dinde', 'Pâtes brocoli et dinde', '🥦', PLAT, 'Italienne', 'rapide meal-prep transportable', 6, 14, 1,
  'pates:85 dinde:130 brocoli:200 ail:4 parmesan:10 huileOlive:9',
  ['Cuis les pâtes et ajoute le brocoli en petits bouquets 5 minutes avant la fin.', 'Fais dorer la dinde en dés avec l’ail dans l’huile, jusqu’à ce qu’elle soit cuite à cœur.', 'Mélange le tout et ajoute le parmesan.']);
R('salade-endives', 'Salade d’endives, pomme, noix et jambon', '🥗', PLAT, 'Française', 'express sans-cuisson transportable', 10, 0, 1,
  'endive:200 pomme:120 noix:20 emmental:40 jambon:80 moutarde:6 huileOlive:7 pain:80',
  ['Émince les endives et coupe la pomme en dés.', 'Ajoute le jambon, le fromage et les noix.', 'Assaisonne avec l’huile et la moutarde, sers avec le pain.']);
R('salade-betterave-lentilles', 'Salade lentilles, betterave et feta', '🥗', PLAT, 'Française', 'express sans-cuisson transportable meal-prep', 8, 0, 1,
  'lentilles:250 betterave:150 feta:50 noix:12 oignon:20 huileOlive:9 citron:10 pain:40',
  ['Rince et égoutte les lentilles.', 'Ajoute la betterave en dés, l’oignon émincé, la feta et les noix.', 'Assaisonne d’huile et de citron, sers avec le pain.']);
R('betterave-sardines', 'Pommes de terre, betterave et sardines', '🐟', PLAT, 'Française', 'rapide transportable', 8, 18, 1,
  'betterave:150 sardines:110 pdt:280 fromageBlanc:60 moutarde:5 oignon:20 huileOlive:4',
  ['Cuis les pommes de terre en morceaux 15 à 18 minutes à l’eau.', 'Mélange le fromage blanc, la moutarde et l’huile.', 'Ajoute la betterave en dés, l’oignon et les sardines, puis la sauce.']);
R('saumon-fenouil-orange', 'Saumon, fenouil et orange', '🍊', PLAT, 'Méditerranéenne', 'rapide', 8, 16, 1,
  'saumon:130 fenouil:250 orange:100 boulgour:70 huileOlive:4 citron:5',
  ['Cuis le boulgour selon le paquet.', 'Fais dorer le fenouil en fines lamelles 9 minutes dans l’huile.', 'Ajoute le saumon et cuis 3 à 4 minutes par face.', 'Sers avec l’orange en morceaux et le citron.']);
R('cabillaud-fenouil', 'Cabillaud, fenouil et sauce tomate', '🐟', PLAT, 'Méditerranéenne', 'rapide', 7, 20, 1,
  'cabillaud:180 fenouil:200 tomatePelee:150 semoule:75 huileOlive:12 ail:4',
  ['Fais revenir le fenouil en fines lamelles et l’ail 8 minutes dans l’huile.', 'Ajoute les tomates, laisse mijoter 5 minutes.', 'Dépose le cabillaud dans la sauce et couvre 7 minutes.', 'Prépare la semoule avec le même volume d’eau bouillante et sers.']);
R('porc-endives-lentilles', 'Porc, endives poêlées et lentilles', '🍖', PLAT, 'Française', 'rapide', 8, 20, 1,
  'porc:150 endive:250 lentilles:250 moutarde:8 miel:5 huileOlive:9',
  ['Fais dorer les endives coupées en deux 12 minutes dans la moitié de l’huile, avec le miel et un fond d’eau.', 'Cuis le porc en médaillons 4 à 5 minutes par face dans le reste d’huile, jusqu’à cœur.', 'Réchauffe les lentilles avec la moutarde et sers.']);
R('pois-chiches-epinards', 'Pois chiches aux épinards et œuf', '🥬', PLAT, 'Espagnole', 'rapide', 5, 12, 1,
  'poisChiches:250 epinard:150 tomateCoulis:100 ail:4 cumin:2 oeuf:50 pain:60 huileOlive:9',
  ['Fais dorer l’ail et le cumin dans l’huile.', 'Ajoute les épinards, puis le coulis et les pois chiches, et laisse mijoter 6 minutes.', 'Casse l’œuf dedans, couvre 4 minutes et sers avec le pain.']);
R('pates-asperges-jambon', 'Pâtes aux asperges et jambon cru', '🌿', PLAT, 'Italienne', 'rapide', 6, 12, 1,
  'pates:85 asperge:200 jambonCru:40 parmesan:12 huileOlive:9 citron:5',
  ['Cuis les pâtes dans l’eau salée.', 'Fais sauter les asperges en tronçons 7 minutes dans l’huile.', 'Mélange avec les pâtes et le citron.', 'Ajoute le jambon et le parmesan.']);
R('oeufs-asperges-pdt', 'Asperges, œufs et pommes de terre', '🥚', PLAT, 'Française', 'rapide', 8, 20, 1,
  'oeuf:150 asperge:250 pdt:280 huileOlive:9 parmesan:10',
  ['Cuis les pommes de terre en petits morceaux 15 minutes à l’eau.', 'Fais dorer les asperges 8 minutes dans la moitié de l’huile, puis réserve.', 'Cuis les œufs au plat dans le reste d’huile.', 'Sers ensemble avec le parmesan.']);
R('riz-poulet-asperges', 'Riz, poulet, asperges et petits pois', '🌱', PLAT, 'Italienne', 'rapide meal-prep transportable', 7, 20, 1,
  'riz:80 poulet:140 asperge:180 petitsPois:70 parmesan:10 huileOlive:9',
  ['Cuis le riz.', 'Fais dorer le poulet en dés dans l’huile, jusqu’à cœur.', 'Ajoute les asperges en tronçons et les petits pois avec un fond d’eau, couvre 7 minutes.', 'Mélange avec le riz et le parmesan.']);
R('saumon-asperges-quinoa', 'Saumon, asperges et quinoa', '🐠', PLAT, 'Internationale', 'rapide', 6, 18, 1,
  'quinoa:65 saumon:120 asperge:200 citron:10 huileOlive:3',
  ['Rince le quinoa et cuis-le 15 minutes.', 'Fais dorer les asperges 7 minutes dans l’huile.', 'Ajoute le saumon et cuis 3 à 4 minutes par face.', 'Sers avec le citron.']);
R('salade-pdt-radis-thon', 'Salade pommes de terre, radis et thon', '🥗', PLAT, 'Française', 'rapide transportable meal-prep', 8, 18, 1,
  'pdt:300 radis:100 thon:112 oeuf:50 salade:40 huileOlive:10 moutarde:6',
  ['Cuis les pommes de terre en morceaux 15 à 18 minutes à l’eau, avec l’œuf pendant 9 minutes.', 'Mélange l’huile et la moutarde.', 'Ajoute les radis en rondelles, la salade, le thon et l’œuf coupé.']);
R('pita-feta-radis', 'Pita feta, radis et concombre', '🫓', PLAT, 'Grecque', 'express sans-cuisson transportable', 10, 0, 1,
  'pita:140 feta:50 radis:80 concombre:100 poisChiches:80 fromageBlanc:50 huileOlive:3',
  ['Écrase les pois chiches avec le fromage blanc et l’huile.', 'Tartine les pitas ouvertes.', 'Garnis de feta, de radis et de concombre en rondelles.']);
R('gaspacho-oeufs', 'Gaspacho, œufs et jambon cru', '🍅', PLAT, 'Espagnole', 'rapide', 12, 9, 1,
  'tomate:350 concombre:100 poivron:80 baguette:100 oeuf:100 jambonCru:30 huileOlive:12 ail:2',
  ['Mixe la tomate, le concombre, le poivron, l’ail, l’huile et un petit morceau de pain.', 'Garde au frais pendant que les œufs cuisent 9 minutes à l’eau.', 'Sers le gaspacho avec les œufs et le jambon en morceaux, et le reste du pain.']);
R('melon-jambon-mozza', 'Melon, jambon cru et mozzarella', '🍈', PLAT, 'Italienne', 'express sans-cuisson', 8, 0, 1,
  'melon:250 jambonCru:50 mozzarella:70 salade:50 baguette:90 huileOlive:4',
  ['Coupe le melon et la mozzarella en morceaux.', 'Dispose-les sur la salade avec le jambon.', 'Ajoute l’huile et sers avec le pain.']);
R('pasteque-feta-quinoa', 'Quinoa, pastèque et feta', '🍉', PLAT, 'Grecque', 'rapide', 8, 15, 1,
  'pasteque:250 feta:70 concombre:100 quinoa:65 huileOlive:4 basilic:4',
  ['Rince le quinoa, cuis-le 15 minutes et passe-le sous l’eau froide.', 'Coupe la pastèque, le concombre et la feta en dés.', 'Mélange avec l’huile et le basilic, et sers frais.']);
R('poulet-ratatouille', 'Poulet, ratatouille rapide et riz', '🍆', PLAT, 'Méditerranéenne', 'rapide meal-prep transportable', 10, 20, 1,
  'riz:75 poulet:150 courgette:150 aubergine:120 tomate:120 ail:4 huileOlive:10 herbes:1',
  ['Cuis le riz.', 'Fais dorer l’aubergine et la courgette en petits dés 8 minutes dans l’huile.', 'Ajoute le poulet en dés, puis la tomate, l’ail et les herbes.', 'Laisse cuire 12 minutes, jusqu’à ce que le poulet soit cuit à cœur.']);
R('pates-courgette-crevettes', 'Pâtes courgette et crevettes', '🍤', PLAT, 'Italienne', 'rapide', 6, 12, 1,
  'pates:85 crevettes:140 courgette:200 ail:4 citron:10 huileOlive:12',
  ['Cuis les pâtes dans l’eau salée.', 'Fais sauter la courgette en demi-rondelles 8 minutes dans l’huile avec l’ail.', 'Ajoute les crevettes 2 minutes.', 'Mélange avec les pâtes et le citron.']);
R('courgette-oeufs-feta', 'Poêlée de courgette, œufs et feta', '🍳', PLAT, 'Grecque', 'rapide', 5, 13, 1,
  'oeuf:150 courgette:250 feta:40 pita:70 huileOlive:6',
  ['Fais dorer la courgette en rondelles 8 minutes dans l’huile.', 'Casse les œufs dessus, ajoute la feta et couvre 4 à 5 minutes.', 'Sers avec la pita.']);
R('porridge-pomme', 'Porridge pomme et cannelle', '🍎', 'pdj', 'Internationale', 'rapide', 4, 6, 1,
  'avoine:60 lait:250 pomme:120 noix:10 cannelle:1',
  ['Chauffe l’avoine, le lait et la pomme en petits dés 6 minutes en remuant.', 'Ajoute les noix et la cannelle.']);
R('porridge-poire-chocolat', 'Porridge poire et chocolat', '🍐', 'pdj', 'Internationale', 'rapide', 4, 6, 1,
  'avoine:60 laitSoja:250 poire:120 chocolat:10',
  ['Chauffe l’avoine et la boisson au soja 6 minutes en remuant.', 'Ajoute la poire en dés et le chocolat en morceaux.']);
R('tartines-chevre-poire', 'Tartines chèvre, poire et miel', '🍯', 'pdj', 'Française', 'express', 4, 3, 1,
  'pain:80 chevre:30 poire:100 miel:8',
  ['Fais griller le pain.', 'Tartine le chèvre, ajoute la poire en lamelles et le miel.']);
R('fromage-abricots', 'Fromage frais, abricots et avoine', '🍑', 'pdj collation', 'Française', 'express sans-cuisson', 4, 0, 1,
  'petitSuisse:200 abricot:135 avoine:30 miel:10',
  ['Verse le fromage frais dans un bol.', 'Ajoute les abricots en morceaux, l’avoine et le miel.']);
R('bol-raisin-muesli', 'Fromage blanc, raisin et muesli', '🍇', 'pdj collation', 'Française', 'express sans-cuisson', 3, 0, 1,
  'fromageBlanc:200 raisin:120 muesli:40',
  ['Verse le fromage blanc dans un bol.', 'Ajoute le raisin coupé en deux et le muesli.']);
R('yaourt-clementine', 'Yaourt grec, clémentines et amandes', '🍊', 'collation', 'Internationale', 'express sans-cuisson', 3, 0, 1,
  'yaourtGrec:125 clementine:140 amande:12',
  ['Épluche les clémentines.', 'Mélange-les au yaourt avec les amandes.']);
R('yaourt-figues', 'Yaourt grec, figues et noix', '🌰', 'collation', 'Grecque', 'express sans-cuisson', 3, 0, 1,
  'yaourtGrec:125 figue:90 noix:12',
  ['Coupe les figues en quartiers.', 'Ajoute-les au yaourt avec les noix.']);
R('fromage-cerises', 'Fromage frais, cerises et amandes', '🍒', 'collation', 'Française', 'express sans-cuisson', 4, 0, 1,
  'petitSuisse:200 cerise:120 amande:15',
  ['Dénoyaute les cerises.', 'Mélange-les au fromage frais avec les amandes.']);
R('yaourt-kaki', 'Yaourt grec, kaki et noix', '🧡', 'collation', 'Internationale', 'express sans-cuisson', 3, 0, 1,
  'yaourtGrec:125 kaki:150 noix:10',
  ['Coupe le kaki en dés.', 'Ajoute-le au yaourt avec les noix.']);
R('melon-jambon', 'Melon et jambon cru', '🍈', 'collation', 'Espagnole', 'express sans-cuisson', 4, 0, 1,
  'melon:200 jambonCru:30 baguette:40',
  ['Coupe le melon en tranches.', 'Sers avec le jambon et le pain.']);
R('orange-dattes', 'Orange, dattes et amandes', '🍊', 'collation', 'Orientale', 'express sans-cuisson transportable', 3, 0, 1,
  'orange:200 datte:24 amande:10',
  ['Épluche l’orange.', 'Mange-la avec les dattes et les amandes.']);
R('pasteque-amandes', 'Pastèque et amandes', '🍉', 'collation', 'Internationale', 'express sans-cuisson', 2, 0, 1,
  'pasteque:300 amande:15',
  ['Coupe la pastèque en morceaux.', 'Sers bien frais avec les amandes.']);
export { RECETTES };
