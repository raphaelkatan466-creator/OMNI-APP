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
- Discussions publiques GitHub pour les échanges partagés.
- Intégration de présence préparée, mais pas active avant configuration Supabase.
- Roue 2.0 avec six segments gagnants et un déblocage cosmétique/récompenses optionnel en monnaie virtuelle.

## Améliorations prioritaires

### 1. Comptes et sauvegarde multi-appareils
**Avancée :** l’export/import local versionné est maintenant disponible dans le profil, avec copie de sécurité et annulation du dernier import. Il ne s’agit pas d’une sauvegarde cloud. Aujourd'hui, une grande partie de la progression reste dans le stockage local du navigateur. Ajouter un vrai compte et une synchronisation sécurisée permettrait de retrouver le profil, les Points OMNI, les achats, les records et l'album sur plusieurs appareils. Il faudrait prévoir export/import, restauration, conflits de sauvegarde et protection contre la triche.

### 2. Communauté intégrée à OMNI
Les conversations partagées utilisent pour l'instant GitHub Discussions en externe. Une vraie communauté intégrée demanderait une base de données, l'authentification, des pseudonymes, des salons, réponses, réactions, notifications, signalements, blocage et outils de modération. La messagerie privée ne devrait pas être ouverte sans règles de sécurité et de modération solides.

### 3. Présence en direct réellement active
Renseigner le projet Supabase et la clé publishable dans omni-presence-config.js, vérifier les règles Realtime et tester plusieurs navigateurs. Le compteur doit continuer à annoncer des sessions de navigateur, pas des personnes uniques garanties.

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

1. Configurer et tester la présence Realtime.
2. Choisir l'architecture des comptes/sauvegardes multi-appareils.
3. Développer une communauté intégrée, avec modération dès le départ.
4. Mettre en place classements/défis coopératifs avec validation serveur.
5. Ajouter des niveaux, événements et collections supplémentaires.
6. Faire une campagne de tests multi-appareils et d'accessibilité.

## Limites à ne pas masquer

Les données locales ne sont pas automatiquement partagées entre appareils. Les Discussions GitHub sont publiques et externes à OMNI. Un compteur de sessions navigateur ne garantit pas un nombre exact de personnes physiques. Les achats et récompenses stockés uniquement côté navigateur ne résistent pas à une modification locale ou à une réinitialisation.
