# Nutrition

Application web installable sur iPhone : des plats adaptés aux calories, au temps et au sport du jour.
Le besoin complet est dans [le cahier des charges](Cahier%20des%20charges%20appli%20nutrition%20et%20sport.md).

## Lot 1

- Profil, objectif et besoins estimés, avec le sport du jour.
- 65 recettes, filtres, favoris, « Surprends-moi ».
- Planning sur un ou deux jours, remplacement, quantités modifiables, repas libre.
- Grammes et ustensiles affichés ensemble.
- Export, import et effacement des données. Tout reste sur l'appareil.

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
- `js/app.js` : interface.
- `sw.js` : fonctionnement hors ligne. Ajouter à sa liste tout nouveau fichier.

## Sources et limites

- Valeurs nutritionnelles : Anses, table Ciqual.
- Prix : estimations, non relevés en magasin.
- Besoins : estimations (Mifflin-St Jeor et coefficients MET), pas un avis médical.