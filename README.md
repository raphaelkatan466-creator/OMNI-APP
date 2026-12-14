# OMNI-APP

OMNI-APP est une application web en français qui réunit des mini-jeux, une arcade, des outils créatifs, des collections et des fonctionnalités de profil. Le site est statique et se construit avec Node.js, sans dépendance npm externe.

## Démarrer

Prérequis : Node.js 22 ou version ultérieure.

```sh
npm run check:syntax
npm run check
npm run build
```

Le build publie 19 rubriques et 16 pages de mini-jeux, soit 35 pages HTML autonomes. Le site généré se trouve dans `dist/`. Pour le prévisualiser localement :

```sh
python -m http.server 4173 --directory dist
```

Ouvre ensuite `http://localhost:4173`.

## Structure

| Dossier | Contenu |
| --- | --- |
| `assets/css/` | Styles globaux et styles des modules |
| `assets/js/` | Moteur JavaScript et fonctionnalités |
| `assets/images/` | Icônes et images statiques |
| `pages/` | Fragments HTML des rubriques |
| `pages/games/` | Fragments HTML des 16 mini-jeux |
| `templates/` | Cadre HTML partagé |
| `scripts/` | Build et contrôles automatisés |
| `docs/` | Architecture, configuration, règles et feuille de route |
| `supabase/migrations/` | Migrations SQL versionnées |

Les pages finales sont générées depuis `pages/` et `templates/site-shell.html`. Il faut donc modifier les sources, pas les fichiers créés dans `dist/`.

## Qualité et publication

- `npm run check:syntax` vérifie automatiquement la syntaxe de tous les scripts du dossier `assets/js/` et des outils `scripts/`.
- `npm run check` lance les contrôles de structure, de régression, d’accessibilité visuelle et de génération.
- `npm run build` génère les pages statiques dans `dist/`.
- GitHub Actions valide les changements et publie le contenu construit sur GitHub Pages.

## Données et sécurité

La progression et les préférences locales sont conservées dans le navigateur. Les fonctionnalités cloud sont gérées par Supabase et doivent rester soumises à un choix explicite de synchronisation. Seules les clés publiques prévues pour le navigateur peuvent figurer dans les fichiers servis au client. Ne jamais committer de mot de passe, jeton privé ou clé `service_role`.

## Documentation

- [Architecture du projet](docs/architecture.md)
- [Configuration du backend](docs/backend-setup.md)
- [Compteur de présence](docs/presence-setup.md)
- [Règles de la communauté](docs/community-rules.md)
- [Feuille de route](docs/roadmap.md)
- [Politique de confidentialité du site](privacy.html)
- [Politique de sécurité](SECURITY.md)
