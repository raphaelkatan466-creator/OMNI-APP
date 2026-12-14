# Architecture technique d’OMNI-APP

## Organisation du dépôt

- `pages/` contient les fragments HTML des rubriques.
- `pages/games/` contient les fragments HTML des mini-jeux.
- `templates/site-shell.html` définit le cadre partagé : navigation, en-tête, métadonnées et chargement des modules.
- `assets/css/` contient les feuilles de style globales et les styles des modules.
- `assets/js/` contient le moteur partagé et les modules JavaScript.
- `assets/images/` contient les images statiques utilisées par le site.
- `scripts/` contient le générateur, les contrôles de régression et les outils de validation.
- `supabase/migrations/` contient l’historique SQL du backend.
- `docs/` rassemble les guides techniques et la feuille de route.

## Construire le site

Le site publié est généré par `scripts/build-pages.mjs`. Le script assemble le modèle commun avec chaque fragment HTML, copie les ressources statiques, puis écrit les pages autonomes dans `dist/`.

Commandes principales :

```sh
npm run check:syntax
npm run check
npm run build
```

Le build actuel produit 19 pages de rubriques et 16 pages de mini-jeux, soit 35 pages HTML autonomes. Pour prévisualiser le résultat, lance un serveur statique depuis `dist/` :

```sh
python -m http.server 4173 --directory dist
```

Puis ouvre `http://localhost:4173`.

## Règles de maintenance

1. Modifier le contenu dans `pages/` ou `pages/games/`, et non dans les fichiers générés de `dist/`.
2. Garder les styles et scripts partagés dans `assets/`; charger les nouveaux modules depuis le modèle commun.
3. Toute nouvelle page doit être enregistrée dans les métadonnées du générateur et couverte par les tests.
4. Ne jamais modifier les clés de sauvegarde locales, l’économie virtuelle ou les routes sans vérifier les régressions.
5. Les valeurs Supabase publiables peuvent être chargées côté navigateur ; les secrets et clés `service_role` ne doivent jamais être publiés.
6. La progression locale reste prioritaire et la synchronisation cloud doit continuer à demander un choix explicite.

## Documents associés

- [Configuration backend](backend-setup.md)
- [Compteur de présence](presence-setup.md)
- [Règles de la communauté](community-rules.md)
- [Feuille de route](roadmap.md)
- [Politique de sécurité](../SECURITY.md)
