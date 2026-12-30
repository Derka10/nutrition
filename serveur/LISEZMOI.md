# Le petit serveur de rappels

Il envoie les notifications même quand l'app est fermée, et relit les calendriers suivis par lien.
Il tient dans l'offre gratuite de Cloudflare Workers. N'ajoute pas de carte bancaire : elle n'est pas nécessaire.

Tout se fait dans un navigateur, de préférence sur ordinateur. Les noms des boutons peuvent changer un peu.

## 1. Créer le compte

Va sur <https://dash.cloudflare.com/sign-up> et crée un compte gratuit.

## 2. Créer l'espace de stockage

1. Dans le menu, ouvre **Storage & databases**, puis **Workers KV**.
2. Crée un espace nommé `rappels`.

## 3. Créer le serveur

1. Ouvre **Workers & Pages**, puis **Create**, et choisis le modèle **Hello World**.
2. Nomme-le `rappels` et déploie-le.
3. Touche **Edit code**, efface tout et colle le contenu de [worker.js](worker.js).
4. Déploie de nouveau.

## 4. Le relier

Dans les réglages du serveur :

1. **Bindings** : ajoute un **KV namespace**. Nom de la variable : `RAPPELS`. Espace : `rappels`.
2. **Variables and Secrets** : ajoute une variable de type **Secret** nommée `CODE`. Sa valeur est ton code personnel : au moins 16 caractères, au hasard, que tu n'utilises nulle part ailleurs. Garde-le dans ton gestionnaire de mots de passe.
3. **Triggers**, puis **Cron Triggers** : ajoute `*/5 * * * *`.

Déploie si on te le demande.

## 5. L'activer sur l'iPhone

1. Ouvre l'app depuis son icône, puis **Profil**, **Rappels**, **Régler**.
2. Tape l'adresse du serveur, du type `https://rappels.ton-nom.workers.dev`, et ton code.
3. Touche **Activer les notifications** et accepte.
4. Touche **Envoyer un essai**, puis choisis tes rappels.

## Ce que le serveur sait

- L'adresse de notification de ton téléphone, et les rappels des sept prochains jours : une heure et un texte neutre.
- Jamais ton profil, tes repas, ton poids, ni le nom de tes compléments.
- Un calendrier suivi par lien passe par lui à chaque lecture, sans être gardé.

Ne mets jamais ton code dans ce dépôt : il est public.

## Si ça ne marche pas

- « Le code ne correspond pas » : compare avec le secret `CODE`, qui doit faire 16 caractères au moins.
- « Le serveur ne répond pas » : vérifie l'adresse, sans rien après `.workers.dev`.
- L'essai arrive mais pas les rappels : vérifie le déclencheur `*/5 * * * *`.
