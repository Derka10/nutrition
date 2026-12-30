# Nutrition

Application web installable sur iPhone : des plats adaptés aux calories, au temps et au sport du jour.
Le besoin complet est dans [le cahier des charges](Cahier%20des%20charges%20appli%20nutrition%20et%20sport.md).

## Lot 1

- Profil, objectif et besoins estimés, avec le sport du jour.
- 119 recettes, filtres, favoris, « Surprends-moi ».
- Planning sur un ou deux jours, remplacement, quantités modifiables, repas libre.
- Grammes et ustensiles affichés ensemble.
- Export, import et effacement des données. Tout reste sur l'appareil.

## Lot 2

- Journal : repas mangés, quantités corrigées avant validation, jours passés, sept derniers jours.
- « Mes repas » : modèles réutilisables, favoris, repas récents. Modifier un repas ne change pas son modèle.
- Scanner : codes EAN-13, EAN-8 et UPC-A par caméra, photo ou saisie. Produits retenus sur l'appareil.

## Lot 3

- Séances ponctuelles ou récurrentes. Une séance prévue ne compte jamais comme faite sans confirmation.
- Musculation : séries, répétitions, charge, repos, sensations, exercices personnalisés, dernière performance affichée.
- Modèles hebdomadaires : jours, dates, pause, copie. Une séance modifiée ne change que son jour.
- Progression : semaines, sports, muscles, records et courbes par exercice.
- Les séances règlent les calories, les macros, l'eau, les plats et des conseils selon le sport.

## Lot 4

- Liste de courses tirée des repas prévus : quantités additionnées, stock déduit, paquets entiers, classée par rayon.
- Stock avec dates limites, alertes et plats pour finir les produits. Un repas mangé sort du stock après confirmation.
- Budget, dépenses, prix notés par magasin. Sans prix noté, tout est marqué « ≈ » : estimé.
- `js/data/formats.js` : formats de vente estimés et synonymes français et espagnols.

## Lot 5

- Eau, sommeil, forme (énergie, courbatures, motivation) et mesures du corps, avec historique. Le dernier poids noté recalcule les besoins.
- Compléments : dose, jours, stock, prises. Calories et macros comptées seulement si elles sont recopiées de l'étiquette.
- Bilan du lundi au dimanche : chiffres, points positifs, trois axes au plus. Aucune conclusion sous trois jours notés.
- Remplacement d'un ingrédient d'un repas prévu, quantité équivalente, stock d'abord, allergies respectées.

## Lot 6

- Agenda : événements ponctuels ou hebdomadaires, import de fichiers `.ics`, suivi d'un lien par le serveur. Il règle le temps de cuisine, propose des plats à emporter et dit quoi anticiper.
- Rappels, désactivés au départ, réglables un par un, huit par jour au plus. Ils passent par un [petit serveur gratuit](serveur/LISEZMOI.md) qui ne reçoit que des heures et des textes neutres.
- Assistant et photo d'assiette : l'app prépare la demande, l'utilisateur la partage à son appli d'IA. Aucun service payant. Les macros d'une photo sont recalculées avec Ciqual.
- Restes : un légume vendu en plus grande quantité que prévu oriente les plats suivants, dont la quantité s'ajuste un peu pour le finir.
- Saisons (France et Espagne) : les plats aux produits du mois passent devant, ceux hors saison derrière, sauf si le produit est déjà en stock.
- Tendance du poids : ajustement calorique proposé, jamais appliqué sans accord.

## Lancer

Aucune installation ni compilation, un serveur de fichiers suffit :

```
python -m http.server 8123
```

- Application : http://localhost:8123
- Tests : http://localhost:8123/tests/

## Organisation

- `js/domaine/` : calculs (besoins, quantités, planning), sans affichage.
- `js/data/` : aliments et recettes. `ciqual.js` est généré par `python tools/ciqual.py`.
- `js/stockage.js` : enregistrement et contrôle des données.
- `js/app.js` : interface. `js/sport.js` : onglet Sport. `js/courses.js` : onglet Courses. `js/suivi.js` : santé et bilan. `js/graphiques.js` : graphiques. `js/scanner.js` : caméra et photo.
- `js/agenda.js`, `js/assistant.js`, `js/rappels.js` : écrans du lot 6. `js/serveur.js` : adresse et code du serveur, gardés hors des sauvegardes.
- `serveur/worker.js` : serveur de rappels, à coller dans Cloudflare Workers.
- `sw.js` : fonctionnement hors ligne. **Changer `VERSION` à chaque mise en ligne**, sinon les téléphones gardent l'ancienne version. Ajouter à sa liste tout nouveau fichier.
- En local, le mode hors ligne s'active seulement avec `?sw` dans l'adresse.

## Sources et limites

- Valeurs nutritionnelles : Anses, table Ciqual.
- Produits scannés : [Open Food Facts](https://world.openfoodfacts.org), licence ODbL, remplie par des bénévoles.
- Prix : estimations, non relevés en magasin.
- Besoins : estimations (Mifflin-St Jeor et coefficients MET), pas un avis médical.