# OMNI-APP — Organisation technique

## Où modifier quoi ?

- \`pages/\` contient le HTML d'une seule rubrique par fichier. C'est l'endroit où modifier le contenu d'une page.
- \`templates/site-shell.html\` contient le cadre partagé : en-tête, navigation du bas, menu « Plus », liens CSS et scripts communs. Ne pas recopier ce cadre dans chaque page.
- \`scripts/build-pages.mjs\` assemble le cadre avec chaque fragment et génère les vraies pages HTML indépendantes dans \`dist/\`.
- \`index.html\` est l'Accueil, seule page présente à la racine.
- \`style.css\` contient les styles historiques communs ; les fichiers \`omni-*.css\` et \`omni-*.js\` isolent les modules ajoutés au fil du temps.
- \`script.js\` conserve le moteur historique partagé : état local, sauvegardes, règles de jeu, économie, navigation et fonctions communes.
- \`OMNI-ROADMAP.md\` est la feuille de route fonctionnelle complète : les fonctions non terminées restent notées pour pouvoir les retrouver.

## Pages et rangement de la navigation

La barre principale conserve cinq destinations : Accueil, Jouer, Arcade, Communauté et Plus.

Le menu Plus rassemble les pages secondaires par famille :
- Mon espace : profil, progression et Points OMNI.
- Collections & boutique : cartes, Codex, boutique, roue et Cyber-Bot.
- Créer & souffler : atelier créatif, pause/détente et dilemmes.
- Carnets & souvenirs : capsule temporelle et carnet personnel.
- Explorer & informations : Univers OMNI et notifications.

Les modules restent accessibles sans surcharger la barre principale. Aucun module existant n'est supprimé par ce regroupement.

## Ajouter ou modifier une page

1. Modifier le fragment correspondant dans \`pages/<id>.html\`.
2. Garder l'identifiant racine \`page-<id>\` : les modules existants s'appuient dessus.
3. Déclarer la route et les métadonnées dans \`OMNI_PAGE_META\` de \`scripts/build-pages.mjs\` si une nouvelle page est ajoutée.
4. Ajouter son bouton dans le menu partagé du modèle.
5. Mettre à jour la navigation et les tests de \`scripts/check-site.mjs\`.

## Vérifier et construire

Avec Node.js 22 :

\`\`\`bash
node scripts/check-site.mjs
node scripts/build-pages.mjs
\`\`\`

Le contrôle vérifie les identifiants, les fonctions appelées par les boutons, les modules et l'économie existante. Il construit ensuite \`dist/\` et vérifie que chaque fichier HTML publié ne contient qu'une seule rubrique \`page-...\`.

GitHub Pages doit publier le contenu de \`dist/\`, jamais les fragments \`pages/\` directement.

## Règles à ne pas casser

- Rester à 0 € : pas de fonctions payantes ou abonnements obligatoires.
- Garder les anciennes données du navigateur et les identifiants de sauvegarde.
- Ne pas modifier le prix des cosmétiques, les gains de jeux ou les récompenses en Points OMNI sans décision explicite.
- Laisser la communauté protégée tant que rôles, signalements et modération ne sont pas validés.
- Distinguer tests automatisés et essais manuels réels.


## Regroupements fonctionnels pour éviter les doublons

- **Cartes rares** sert à ouvrir les boosters et choisir une nouvelle carte.
- **Codex OMNI** devient l’inventaire central : cartes obtenues, cartes encore à découvrir, objets et secrets. Le raccourci des boosters ouvre directement le filtre Collections du Codex.
- **Progression** reste dédié aux missions, badges, trophées, niveaux et records. Le Codex ne remplace donc pas la progression.
- **Plus** regroupe les pages secondaires par familles ; les fonctionnalités restent accessibles mais ne prennent plus toutes de place dans la barre du bas.
- Les fragments de pages sont dans `pages/`, le cadre partagé dans `templates/site-shell.html`, et `scripts/build-pages.mjs` produit les URL HTML autonomes.


## Pages individuelles des mini-jeux

- La page Arcade est un catalogue : elle sert à rechercher, filtrer, enregistrer les favoris et ouvrir les jeux.
- Chaque jeu possède son propre fragment dans `pages/games/` et sa propre adresse HTML générée (par exemple `snake.html` ou `memory-galaxy.html`).
- Les règles, scores et sauvegardes restent dans les moteurs JavaScript existants ; le déplacement de l'écran ne change ni les clés de stockage ni l'économie.
- Les pages individuelles gardent le cadre partagé et un bouton de retour vers Arcade.
- `omni-visual-polish.css` harmonise les tailles de texte, les polices emoji, l'affichage des images, le focus et la navigation sur toutes les pages.
