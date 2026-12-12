# Feuille de route OMNI-APP

Dernière révision : décembre 2026.

Ce document distingue les fonctions déjà présentes des évolutions qui demanderaient encore du développement ou une configuration externe.

## Déjà présents dans le projet

- Accueil, profil, inventaire/Codex, secrets, capsules et réglages visuels.
- Pizza Clicker, boutique de cosmétiques et Points OMNI.
- Arcade avec plusieurs mini-jeux, records locaux, cartes à collectionner et dilemmes.
- Six thèmes visuels, radio générée localement, effets Matrix, Rave et CRT.
- Galerie de photos personnelle enregistrée dans le navigateur.
- Trois contrats quotidiens locaux avec récompenses en Points OMNI.
- Base Supabase OMNI créée et cinq migrations appliquées (profils, sauvegardes privées, communauté, amis, défis, modération).
- Client OMNI relié à Supabase : inscription/connexion, récupération de mot de passe, profils pseudonymes, notifications et choix explicite de synchronisation cloud.
- Galerie photo privée transférable dans le bucket du compte ; les photos ne sont pas exposées publiquement.
- Communauté intégrée dans l’interface, mais verrouillée côté serveur tant qu’un administrateur OMNI n’est pas désigné.
- Compteur Realtime configuré pour compter des sessions de navigateur, à valider après déploiement.
- Roue 2.0 avec six segments gagnants et un déblocage cosmétique/récompenses optionnel en monnaie virtuelle.

## Améliorations prioritaires

### 1. Comptes et sauvegarde multi-appareils
**Avancée :** le projet Supabase est créé, les migrations sont appliquées et le client du site propose l’inscription, la connexion, la récupération de mot de passe et la sauvegarde cloud après un choix explicite. La synchronisation automatique est activable par l’utilisateur, les conflits ne sont pas écrasés silencieusement et les photos sont transférées dans un bucket privé. Restent à valider : réglages Auth/SMTP, premier compte confirmé et tests réels de synchronisation entre appareils. Ajouter un vrai compte et une synchronisation sécurisée permettrait de retrouver le profil, les Points OMNI, les achats, les records et l'album sur plusieurs appareils. Il faudrait prévoir export/import, restauration, conflits de sauvegarde et protection contre la triche.

### 2. Communauté intégrée à OMNI
**Avancée :** l’interface et la base sont préparées pour les salons, réponses, réactions, notifications, signalements, blocage, amis, défis et outils de modération. Les publications restent désactivées côté serveur tant qu’un administrateur actif n’a pas été explicitement désigné et que le parcours de modération n’a pas été vérifié. Aucun message privé n’est prévu dans cette première version.

### 3. Présence en direct réellement active
**Avancée :** l’URL et la clé publishable sont configurées, et omni_messages est dans la publication Realtime. Le module compte des sessions de navigateur. Reste à vérifier le compteur en direct après déploiement dans plusieurs navigateurs ; il ne représente pas des personnes uniques garanties.

### 4. Classements et défis communautaires
Ajouter des classements globaux uniquement après mise en place d'un serveur fiable, avec validation des scores, périodes claires, protection anti-triche et options de pseudonyme. Imaginer des défis hebdomadaires coopératifs et des records par mini-jeu.

### 5. Plus de profondeur dans les jeux
Ajouter des niveaux et variantes à Snake, Memory, Simon, Pong, 2048 et Space Dodger ; des objectifs de score, tutoriels rapides, difficulté réglable, contrôles mobiles uniformes et statistiques locales/exportables.

### 6. Progression et collections
Donner plus d'objectifs au Codex, ajouter des séries de collections et récompenses clairement décrites, mieux relier les découvertes aux mini-jeux et prévoir des événements saisonniers sans séries punitives ni fausses urgences.

### 7. Profil et identité
Ajouter des badges de profil non sensibles, des statistiques partageables choisies par le joueur et des contrôles de visibilité. Garder les photos privées par défaut et expliquer précisément ce qui est local ou public.

### 8. Qualité, accessibilité et performance
Tester réellement sur petits téléphones, tablettes et ordinateurs ; améliorer navigation clavier, contrastes, tailles de boutons tactiles, réduction des animations, vitesse de chargement, gestion des erreurs de sauvegarde et compatibilité des navigateurs.

### 9. Confidentialité et modération
Ajouter une page confidentialité/conditions, expliquer les données locales et les services tiers, proposer un signalement clair et faire relire les règles de la communauté. Ne pas publier de coordonnées, de photos privées ou de données personnelles dans les espaces publics.

### 10. Fiabilité technique
Ajouter des tests de logique pour achats, récompenses, migrations de sauvegarde, changement de date et progression quotidienne ; vérifier les liens morts, les identifiants HTML, les erreurs console et les parcours utilisateur après chaque grosse modification.

## Ordre conseillé

1. Finaliser les réglages Auth/SMTP, confirmer le compte propriétaire et effectuer les tests d’inscription/récupération.
2. Vérifier l’export/import et la synchronisation cloud sur deux appareils, galerie privée comprise.
3. Désigner explicitement l’administrateur OMNI, puis tester le flux communautaire et la modération avant ouverture.
4. Vérifier la présence Realtime sur plusieurs sessions de navigateur.
5. Ajouter des niveaux, événements et collections supplémentaires.
6. Mettre en place les classements officiels uniquement après validation serveur des scores, puis faire une campagne mobile/accessibilité.

## Limites à ne pas masquer

Les données locales ne sont pas automatiquement partagées entre appareils. Les Discussions GitHub sont publiques et externes à OMNI. Un compteur de sessions navigateur ne garantit pas un nombre exact de personnes physiques. Les achats et récompenses stockés uniquement côté navigateur ne résistent pas à une modification locale ou à une réinitialisation.
