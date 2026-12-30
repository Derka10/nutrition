# Cahier des charges appli nutrition et sport

Version 2.0 · 30 déc. 2026

## Cadre du projet

- Application repartie de zéro : l’ancien code ne sert pas de base.
- Usage personnel pour l’instant, sur iPhone.
- Je ne veux pas dépenser pour le moment. Toute dépense est proposée avec son coût, et je décide avant.
- Priorité : recevoir des propositions de plats variées, adaptées à mes calories, à mon temps et à mon sport.
- Développement par lots. Chaque lot est testé et validé avant le suivant.

## 1. Présentation

Une application mobile qui relie nutrition, sport, organisation et courses, comme un assistant personnel.

Elle adapte ses recommandations au profil physique, aux objectifs, aux habitudes alimentaires, à l’activité sportive, aux entraînements passés et programmés, au sommeil, à la récupération, à l’emploi du temps, au budget et aux aliments disponibles à la maison.

### Principes

1. Personnalisation selon le profil de chaque utilisateur.
2. Flexibilité : l’utilisateur mange ce qu’il souhaite.
3. Automatisation des calculs, des listes de courses et des adaptations.
4. Données nutritionnelles issues de sources fiables.
5. Utilisation simple au quotidien.
6. Recommandations qui évoluent avec les progrès et les habitudes.
7. Gratuité : aucune fonctionnalité essentielle derrière un abonnement.

## 2. Profil et objectifs

### 2.1 Profil

Demandé à la première utilisation et modifiable à tout moment : âge, taille, poids, sexe si nécessaire aux estimations, niveau d’activité, sports pratiqués, fréquence, objectifs, préférences alimentaires, allergies et intolérances, budget alimentaire, temps pour cuisiner, habitudes de sommeil et d’hydratation.

### 2.2 Objectifs disponibles

Prise de masse, perte de poids, sèche avec conservation du muscle, recomposition corporelle, maintien, performance sportive, meilleures habitudes alimentaires.

### 2.3 Suivi physique

Poids, tour de taille, mensurations, photos de progression facultatives, performances sportives, sensations et récupération. Des graphiques comparent les évolutions sur plusieurs semaines et mois.

## 3. Nutrition

### 3.1 Besoins

Estimations personnalisées des besoins énergétiques journaliers : calories, protéines, glucides, lipides et hydratation indicative. Elles tiennent compte du profil, des objectifs et de l’activité, et évoluent progressivement selon les résultats observés.

### 3.2 Planning des repas

Planning sur une ou deux journées. L’utilisateur peut générer un programme, modifier ou remplacer un plat, changer une recette, ajouter un repas libre, supprimer un repas et adapter les quantités. Les apports sont recalculés automatiquement. Le programme n’est jamais imposé.

### 3.3 Proposition de plats (priorité)

- Proposer un plat selon des catégories choisies, par exemple un plat rapide.
- Respecter les apports caloriques nécessaires.
- S’accorder à l’emploi du temps.
- Changer de plat selon le sport pratiqué ce jour-là.
- Offrir une grande variété, dans la limite du raisonnable.
- Réutiliser les ingrédients d’un plat à l’autre.

### 3.4 Catalogue de recettes

Chaque recette contient : nom, photo, ingrédients, quantités, instructions, temps de préparation, temps de cuisson, difficulté, portions, calories, protéines, glucides, lipides et coût estimé.

Filtres :

- Temps : 5, 10, 15, 30, 45 ou 60 minutes et plus.
- Difficulté : facile, intermédiaire, avancée.
- Type : petit-déjeuner, déjeuner, dîner, collation.
- Objectif : prise de masse, sèche, maintien, performance.
- Budget : économique, intermédiaire, élevé.
- Cuisine : française, italienne, asiatique, mexicaine, etc.
- Catégorie : express, rapide, classique, élaborée, meal prep, transportable, sans cuisson.
- Préférences et restrictions alimentaires.

La découverte de recettes limite les répétitions non souhaitées et garde les favoris faciles à retrouver. Une fonction « Surprends-moi » est prévue.

### 3.5 Deux modes de mesure

Les deux modes s’affichent en même temps :

- Précis : grammes, kilogrammes, millilitres, litres, unités et portions.
- Pratique : cuillère à soupe, cuillère à café, verre, tasse, bol, poignée, pincée, tranche, unité, portion.

Les équivalences sont propres à chaque ingrédient et les mesures pratiques restent approximatives. Les calculs nutritionnels utilisent les quantités précises. Les courses et les stocks utilisent uniquement des quantités précises.

### 3.6 Repas consommés

- Repas recommandé : choisir la recette, la préparer, confirmer. Ingrédients et apports sont enregistrés automatiquement.
- Repas libre : chercher un aliment, indiquer la quantité. Les apports et les totaux du jour sont calculés.
- Les repas déjà enregistrés sont réutilisables.

### 3.7 Repas personnalisés et favoris

Créer un repas, le nommer, ajouter ingrédients et quantités, le mettre en favori et le réutiliser. Le modifier lors d’une utilisation ne change pas le modèle enregistré.

### 3.8 Analyse par photo

Photographier une assiette donne une estimation des aliments, quantités, calories et macronutriments, corrigeable avant validation. Le résultat est présenté comme une estimation.

### 3.9 Scanner de produits

Le code-barres donne le nom, la marque, les ingrédients, les valeurs nutritionnelles, les allergènes, le poids ou volume et les informations commerciales disponibles. Le produit s’ajoute au journal ou à l’inventaire.

### 3.10 Remplacement d’ingrédients

Si un ingrédient manque, l’application propose des alternatives selon les valeurs nutritionnelles, le prix, les stocks, les préférences, les allergies et le type de recette. Quantités et apports sont recalculés.

## 4. Sport

### 4.1 Activités

- Activité générale : sport, date, horaire, durée, intensité, sensations, commentaires facultatifs (football, course, tennis de table, natation, cyclisme…).
- Activité détaillée : séance décrite exercice par exercice.

### 4.2 Musculation

Par exercice : nom, séries, répétitions, charge, repos, durée, distance si besoin, commentaires, sensations. Les exercices personnalisés sont autorisés. Les séances complètes s’enregistrent comme modèles.

### 4.3 Types de séances

- Ponctuelle : sans répétition.
- Récurrente : répétée chaque semaine (par exemple mardi football, jeudi pectoraux/triceps, samedi dos/biceps), avec jours, horaires, durées, modèles, et dates de début et de fin possibles.
- Historique : toutes les séances réellement faites.

Une séance programmée n’est jamais comptée comme faite sans confirmation ou signalement d’une modification.

### 4.4 Modèles

Plusieurs modèles, associés à des jours différents, avec duplication, modification, désactivation temporaire et remplacement exceptionnel. Une modification ponctuelle ne change pas les semaines suivantes.

### 4.5 Progression

Historique de chaque exercice : dernière charge, dernières répétitions, séries, records, évolution des charges et du volume. La dernière performance s’affiche quand on ajoute l’exercice. Des pistes de progression sont proposées sans modifier les charges.

### 4.6 Analyse

Séances par semaine, durée totale, fréquence par sport, volume de musculation, progression par exercice, répartition des groupes musculaires, évolution de la charge d’entraînement.

## 5. Lien entre sport et nutrition

La nutrition prend en compte le sport, la durée, l’intensité, l’horaire, la fréquence, l’objectif, l’historique, le type de séance, les exercices et les muscles travaillés.

Elle adapte l’énergie, les glucides, les protéines, l’hydratation, les repas avant et après l’effort et les collations. Football, musculation et course ne donnent pas automatiquement les mêmes conseils. Les jours de repos gardent une alimentation adaptée à la récupération.

## 6. Suivi et récupération

- Hydratation : objectif quotidien, quantités bues, historique, rappels personnalisables, adaptation indicative selon l’activité.
- Sommeil : durée, coucher, réveil, qualité ressentie, historique.
- Récupération : fatigue, courbatures, sensations, motivation, qualité de récupération, régularité.
- Bilan hebdomadaire automatique : nutrition, sport, hydratation, sommeil, récupération, évolution physique, régularité, points positifs, axes d’amélioration.

## 7. Compléments alimentaires

Suivi de la whey, créatine, BCAA, électrolytes, oméga-3, multivitamines et produits personnalisés. Pour chacun : marque, nom, composition, dose, quantité consommée, fréquence, horaire, historique, stock.

Les calories et macros sont comptés quand c’est pertinent, jamais de façon artificielle (créatine par exemple). L’application suit les prises et ne prescrit rien.

## 8. Courses et inventaire

### 8.1 Magasins

Lancement en Espagne avec priorité à Mercadona, et possibilité d’ajouter d’autres enseignes. Prix et disponibilités sont marqués « estimés » s’ils ne sont pas confirmés en temps réel.

### 8.2 Budget

Budget par jour, sur deux jours, par semaine et par mois. Filtres : économique, équilibré, sportif riche en protéines, sans limite.

### 8.3 Liste de courses

Générée à partir des repas prévus, avec des quantités précises uniquement :

- regrouper les ingrédients identiques, reconnaître les synonymes, additionner les quantités ;
- déduire les stocks et tenir compte des formats de vente ;
- classer par rayon ;
- ajouter, supprimer et cocher des produits.

### 8.4 Inventaire

Les aliments déjà présents peuvent être saisis au départ. Catégories : viandes et poissons, fruits et légumes, féculents, produits laitiers, épicerie, surgelés, compléments.

On peut ajouter un produit, changer sa quantité, le supprimer, le signaler terminé, noter sa péremption et consulter les stocks.

### 8.5 Déduction des stocks

Planifier un repas ne change pas le stock. Après consommation, l’utilisateur confirme, voit les quantités prévues, les corrige au besoin et valide. Le stock est alors mis à jour et reste corrigeable à la main.

### 8.6 Péremption

Alerte à l’approche de la date limite et recettes pour utiliser les produits concernés.

## 9. Organisation et calendrier

- Planning manuel : cours, travail, entraînements, déplacements, disponibilités, sommeil, temps pour cuisiner.
- Synchronisation avec des calendriers compatibles, avec autorisation et choix des calendriers.
- Le planning sert à anticiper les courses, préparer les repas à l’avance, proposer des repas rapides et des collations, organiser le batch cooking et caler les repas sur l’entraînement.
- Exemple : fin des cours à 19 h et entraînement à 20 h, l’application propose une solution adaptée et anticipe le dîner.

## 10. Assistant IA

Il utilise les données autorisées : profil, objectifs, repas, historique alimentaire, sport, séances, stocks, sommeil, hydratation, récupération, planning.

Exemples de questions :

- Que puis-je manger avant mon entraînement ?
- Je n’ai pas suivi mon programme aujourd’hui, comment adapter la suite ?
- Je n’ai plus de poulet, que puis-je utiliser ?
- Pourquoi mon poids stagne-t-il depuis plusieurs semaines ?
- Que dois-je préparer pour demain ?
- Comment adapter mon alimentation à ma séance de football ?

Il doit expliquer ses conseils, utiliser les données réelles, distinguer estimations et valeurs exactes, ne pas inventer de valeurs nutritionnelles, ne pas poser de diagnostic, ne pas imposer de changement important sans validation, respecter allergies et restrictions et éviter les recommandations dangereuses. Les calculs reposent sur des bases fiables, pas sur une estimation libre de l’IA.

## 11. Notifications

Rappels pour l’hydratation, les repas, leur préparation, les courses, les entraînements, les compléments, le sommeil et les objectifs. Ils suivent le planning, se désactivent un par un et restent peu nombreux.

## 12. Expérience et design

- Interface moderne, minimaliste et élégante, inspirée d’Apple : typographie lisible, espaces généreux, cartes arrondies, belles photos d’aliments, graphiques simples, animations discrètes.
- Mode clair et mode sombre.
- Navigation : Accueil, Objectifs, Nutrition, Sport, Organisation, Courses, Suivi, Assistant IA. L’ordre peut changer si l’usage y gagne.
- Accueil personnalisé : objectif calorique, macros, repas du jour, prochaine séance, hydratation, activité, sommeil, progression, rappels importants.

## 13. Coûts et modèle économique

L’application reste entièrement gratuite pour ses utilisateurs, sans abonnement pour les fonctions essentielles. Changer cela demande une décision explicite.

Pour le développement, je privilégie le gratuit. Les coûts possibles sont étudiés séparément et validés avant toute dépense : hébergement, stockage, bases de données alimentaires, intelligence artificielle, services externes, maintenance.

## 14. Sécurité et confidentialité

Authentification sécurisée, protection des données, gestion des autorisations, suppression du compte, export, sauvegardes, chiffrement adapté, contrôle des accès aux calendriers et services externes. Respect du RGPD. Les données sportives, nutritionnelles et personnelles restent privées.

## 15. Exigences techniques

Architecture modulaire, modules qui partagent les données sans doublons incohérents :

- un repas validé met à jour la nutrition et l’inventaire ;
- une séance faite met à jour l’historique et le suivi ;
- une séance programmée influence l’organisation des repas ;
- une recette modifiée met à jour les courses ;
- une consommation corrigée met à jour les statistiques.

À prévoir : base de données structurée, gestion fiable des unités et des fuseaux horaires, synchronisation cohérente, gestion des erreurs, tests automatisés, contrôles de cohérence.

## 16. Conditions de validation

1. Créer un profil et un objectif.
2. Obtenir les besoins nutritionnels estimés.
3. Générer un planning sur un ou deux jours.
4. Afficher les quantités en g/ml et en ustensiles.
5. Modifier un repas et recalculer les apports.
6. Enregistrer un repas libre.
7. Créer et réutiliser un repas personnalisé.
8. Créer une séance générale.
9. Créer une séance détaillée par exercice.
10. Créer plusieurs modèles récurrents.
11. Modifier une séance sans changer le modèle.
12. Enregistrer les performances réelles.
13. Retrouver les dernières performances d’un exercice.
14. Consulter l’évolution sportive.
15. Adapter la nutrition au sport.
16. Enregistrer les compléments.
17. Générer une liste de courses regroupée.
18. Déduire les stocks.
19. Corriger les quantités consommées avant validation.
20. Mettre à jour l’inventaire après validation.
21. Utiliser le calendrier pour anticiper repas et courses.
22. Consulter les bilans hebdomadaires.
23. Utiliser l’assistant IA avec les données autorisées.
24. Exporter et gérer ses données.

## Objectif final

Une application où alimentation, sport, courses et organisation communiquent entre elles. Elle accompagne chaque jour les objectifs sportifs et nutritionnels en respectant la liberté, les habitudes et les contraintes réelles de l’utilisateur.
