# OMNI-APP — Programme complet de développement

Dernière révision : 12 décembre 2026.

Ce document est le cahier des charges vivant d'OMNI-APP. Il reprend l'intégralité des objectifs retenus pour faire évoluer la plateforme. Une case non cochée signifie que la fonctionnalité n'est pas encore considérée comme terminée et vérifiée.

## Engagements non négociables

- **0 € obligatoire** : aucune carte bancaire, aucun abonnement, aucune mise à niveau payante, aucun service payant indispensable. Toute option susceptible d'entraîner des frais est écartée.
- **Zéro régression** : conserver les jeux, les avatars, les prix déjà définis, les Points OMNI, les récompenses, les collections, les sauvegardes et les préférences existantes.
- **Pas de modification économique implicite** : ne jamais changer les prix des avatars/cosmétiques, les gains des jeux ou les récompenses en Points OMNI sans décision explicite.
- **Sécurité d'abord** : protéger les comptes, les sauvegardes, les photos, les données personnelles et les espaces communautaires.
- **Vérification réelle** : distinguer tests statiques, tests automatisés, tests manuels et parcours non testés. Ne jamais présenter une simple compilation comme un test utilisateur.
- **Progression par étapes** : inventorier, développer une partie isolée, tester, relire les changements, puis intégrer. Les fonctionnalités risquées ne sont pas ouvertes avant validation.
- **Accessibilité et confort** : prévoir téléphone, tablette, ordinateur, navigation clavier, lisibilité et réduction des animations.

## État connu du projet au 12 décembre 2026

### Déjà présent dans le site

Les sections principales repérées dans `index.html` sont : Accueil, Pizza Clicker, Cartes rares, Arcade, Cyber-Bot démo, Créatif & Chill, Communauté, Dilemmes, Capsule, Secrets, Anti-Stress, Boutique, Codex OMNI et Roue OMNI.

Les fonctions déjà présentes repérées dans le code comprennent notamment :
- Pizza Clicker, pizzas, puissance de clic, production automatique et boutique.
- Avatars, profil, galerie photo locale et cosmétiques.
- Points OMNI, contrats quotidiens, historique/progression locale et récompenses.
- Cartes cosmiques, boosters et collection.
- Codex, secrets, capsules et dilemmes.
- Roue OMNI et roue cosmétique.
- Arcade avec Snake, Memory, Simon, Pong, 2048, Morpion et Space Dodger (ainsi que leurs commandes et records prévus dans le code).
- Radio générant des boucles originales dans le navigateur, effets sonores, Matrix, Rave et filtre CRT.
- Thèmes visuels, réglages et sauvegardes locales.

### Backend et statut d'exploitation connus

- Dépôt : `raphaelkatan466-creator/OMNI-APP`, branche principale `main`.
- Hébergement statique : GitHub Pages.
- Projet Supabase : `wmpzaxowjddwcwppjlcb`, région `eu-west-3` (Paris), dernier état API observé : `ACTIVE_HEALTHY`.
- Neuf migrations Supabase étaient appliquées au dernier audit.
- Le code du site utilise l'URL Supabase et une clé publishable publique. Aucune clé `service_role` ou clé secrète ne doit être publiée.
- Le client propose l'inscription/connexion e-mail, la récupération de mot de passe, le profil, des notifications, les sauvegardes cloud et la connexion Google conditionnelle.
- La synchronisation cloud est volontaire et conçue pour éviter les remplacements silencieux en cas de conflit.
- Le bucket de photos de profil est privé.
- La communauté dispose d'une base et d'une interface préparées, mais reste verrouillée tant qu'un administrateur OMNI n'a pas été désigné de façon explicite et que les parcours de modération n'ont pas été vérifiés.
- Derniers chiffres de base connus : 1 utilisateur Auth, 1 profil, 0 administrateur actif, 0 message communautaire, 0 sauvegarde cloud et 0 événement actif.
- Les tests automatisés et le déploiement GitHub Pages ont réussi sur le dernier workflow connu. Ils ne remplacent pas des tests manuels complets de connexion, communauté et synchronisation.
- La connexion Google/Supabase reste **en attente** : les identifiants OAuth ont été renseignés par l'utilisateur dans le fournisseur Google, mais la configuration finale des URL et le test réel n'ont pas été validés. Le tableau de bord Supabase a affiché une erreur de vérification JWT lors de la récupération des autorisations. Ne pas recréer le projet ni supprimer les identifiants ; reprendre ce diagnostic séparément.
- La protection Supabase contre les mots de passe compromis est une fonctionnalité payante signalée comme indisponible sur le forfait Free ; ne pas proposer une mise à niveau payante. Rechercher des protections gratuites équivalentes côté application lorsque cela est possible, sans prétendre remplacer cette protection serveur.

## Règles de réalisation pour chaque fonctionnalité

Avant développement :
- [ ] Repérer les fichiers et fonctions touchés.
- [ ] Identifier les données et fonctionnalités existantes à préserver.
- [ ] Définir les états vide, chargement, erreur, succès et hors connexion pertinents.
- [ ] Vérifier que la solution reste gratuite.
- [ ] Prévoir les contrôles d'accès et les données personnelles concernées.

Après développement :
- [ ] Vérifier la syntaxe et les contrôles automatisés.
- [ ] Vérifier les identifiants HTML, les handlers et les liens concernés.
- [ ] Tester les cas normaux, les erreurs, les limites et les retours arrière.
- [ ] Vérifier qu'aucun prix, gain ou solde existant n'a changé sans autorisation.
- [ ] Vérifier téléphone, tablette et ordinateur lorsque l'interface est touchée.
- [ ] Documenter précisément ce qui a été testé et ce qui reste à tester.

---

# Backlog complet

## 1. Accueil et navigation

- [ ] Moderniser le tableau de bord d'accueil sans retirer les raccourcis existants.
- [ ] Afficher un message de bienvenue personnalisé.
- [ ] Afficher profil, avatar et solde de Points OMNI.
- [x] Afficher un journal privé des dernières activités confirmées sur l’accueil (30 entrées maximum, stockage local dédié, effacement à la demande).
- [x] Proposer un accès rapide au dernier mini-jeu lancé (relance explicite ; ne prétend pas restaurer une partie en cours).
- [ ] Ajouter une véritable reprise d’état de partie pour les jeux disposant d’une sauvegarde fiable.
- [ ] Ajouter les nouveautés et annonces.
- [ ] Ajouter les jeux populaires et favoris.
- [ ] Ajouter les défis et événements en cours.
- [ ] Ajouter les récompenses disponibles.
- [x] Ajouter des raccourcis personnalisables sur le tableau de bord, jusqu’à neuf rubriques, enregistrés localement.
- [x] Ajouter une recherche générale locale couvrant les pages, raccourcis et seize mini-jeux, avec navigation clavier et recherche sans service externe.
- [x] Ajouter un historique local des pages visitées, avec raccourcis sur l’accueil et effacement à la demande.
- [ ] Améliorer la navigation mobile et les menus.
- [ ] Uniformiser le comportement du bouton retour et des changements d'onglet.

## 2. Profils et personnalisation

- [ ] Enrichir la page de profil.
- [ ] Ajouter une biographie facultative, courte et modérée.
- [ ] Ajouter une bannière de profil.
- [ ] Ajouter des cadres et fonds de profil.
- [x] Afficher un titre de niveau déjà atteint et jusqu’à trois trophées effectivement débloqués dans une vitrine privée locale.
- [x] Afficher le niveau réel, l’XP décorative, les trophées et les badges de défis déjà obtenus.
- [ ] Ajouter une bannière de profil publique synchronisée séparément, uniquement après revue de confidentialité.
- [x] Afficher les jeux favoris (jusqu’à quatre) et les succès choisis dans la vitrine privée du profil.
- [x] Prévoir un profil privé par défaut pour les nouveaux comptes ; la visibilité publique reste un choix explicite.
- [x] Ajouter un aperçu avant validation du profil, actualisé en direct et respectant le réglage privé.
- [ ] Ajouter des animations de profil avec option de réduction.
- [ ] Ajouter un historique des modifications.
- [ ] Conserver les photos privées par défaut et ne jamais exposer de lien public involontaire.

## 3. Avatars, inventaire et boutique

- [ ] Ajouter de nouveaux styles d'avatars.
- [ ] Ajouter vêtements, accessoires, effets visuels et poses.
- [ ] Ajouter des animations d'avatar.
- [ ] Ajouter des arrière-plans et collections thématiques.
- [ ] Ajouter des aperçus avant achat.
- [ ] Ajouter catégories, recherche et filtres.
- [x] Ajouter une liste de souhaits cosmétique privée, enregistrée localement, avec filtre par favoris dans la catégorie active.
- [x] Ajouter un historique local des achats cosmétiques réussis, avec date, catégorie et suppression de l’historique sans toucher à l’inventaire.
- [ ] Enrichir l'inventaire des objets possédés/non équipés.
- [x] Permettre d’enregistrer jusqu’à huit tenues privées, composées uniquement de cosmétiques déjà débloqués, avec application et annulation si la sauvegarde échoue.
- [ ] Ajouter des objets saisonniers et cosmétiques d'événement.
- [ ] Vérifier les achats avec transaction/annulation en cas d'échec de sauvegarde.
- [ ] **Préserver tous les prix existants et l'économie actuelle** : aucun changement sans validation explicite.

## 4. Jeux et mini-jeux

### Jeux existants à préserver et approfondir

- [ ] Faire un audit fonctionnel de Pizza Clicker.
- [ ] Faire un audit de Snake.
- [ ] Faire un audit de Memory.
- [ ] Faire un audit de Simon.
- [ ] Faire un audit de Pong.
- [ ] Faire un audit de 2048.
- [ ] Faire un audit de Morpion.
- [ ] Faire un audit de Space Dodger.
- [ ] Vérifier l'ensemble des records et sauvegardes.
- [ ] Ajouter niveaux et variantes là où cela améliore réellement le jeu.
- [ ] Ajouter des objectifs de score et tutoriels courts.
- [ ] Ajouter une difficulté réglable lorsque pertinente.
- [ ] Uniformiser les contrôles tactiles et clavier.
- [ ] Ajouter statistiques et reprise de partie lorsque techniquement fiable.

### Nouveaux mini-jeux envisagés

- [x] Memory Galaxy : jeu de mémoire avancé avec plateaux 4×4 et 6×6, animations, statistiques locales et tutoriel.
- [x] Puzzle Logique de type grille lumineuse : tailles 3×3 et 5×5, annulation du dernier coup, records locaux et génération réversible ; aucun Point OMNI.
- [ ] Quiz thématiques.
- [x] Jeu de calcul mental à dix questions, avec additions, soustractions et multiplications, réponses multiples, niveaux progressifs et records locaux.
- [x] Jeu de mots « Mot Mystère » ajouté à l’Arcade (mot de cinq lettres, six essais, gestion des lettres doubles et statistiques locales).
- [ ] Jeu de réflexes.
- [ ] Puzzles.
- [x] Labyrinthe généré procéduralement, avec sortie garantie, commandes tactiles/clavier et statistiques locales.
- [ ] Jeu de plateformes.
- [ ] Jeu de cartes supplémentaire.
- [ ] Jeu de stratégie au tour par tour.
- [x] Démineur Cyber : trois difficultés, premier clic sûr, indices adjacents, révélation en cascade, balises tactiles/clavier et records locaux.
- [ ] Jeu de construction.
- [ ] Gestion de magasin.
- [ ] Gestion de restaurant.
- [ ] Jeu de collection.
- [ ] Aventure avec missions.
- [ ] Parcours à niveaux.
- [ ] Jeu quotidien renouvelé.
- [ ] Mode entraînement et mode sans chronomètre.

### Hub et qualité des jeux

- [ ] Créer une page regroupant tous les jeux.
- [x] Ajouter recherche, catégories et favoris (recherche Arcade, filtres par catégorie et favoris locaux).
- [x] Ajouter une liste d'accès rapide aux quatre derniers jeux lancés.
- [x] Ajouter un tableau Arcade de records et statistiques locales pour les seize jeux, sans inventer de résultats lorsque le jeu ne suit pas encore ces données.
- [x] Ajouter une aide contextuelle (objectif, commandes, astuce) pour chacun des seize mini-jeux Arcade.
- [ ] Ajouter sauvegarde et reprise fiables.
- [ ] Ajouter animations de victoire.
- [ ] Ajouter réglages de son par jeu.
- [ ] Prévoir une option de réduction des animations.
- [ ] Vérifier que les jeux ne se chevauchent pas lorsqu'on change de page.

## 5. Points OMNI et progression

- [x] Créer une page centrale des Points OMNI, reliée au solde du jeu.
- [x] Afficher les gains confirmés par une sauvegarde réussie.
- [x] Afficher les dépenses confirmées par une sauvegarde réussie.
- [x] Associer un motif aux contrats, achats cosmétiques et déblocage de style ; les autres variations sont signalées comme activité OMNI.
- [x] Afficher les gains confirmés de Points OMNI, les trophées et les badges de missions dans une chronologie locale combinée.
- [x] Ajouter des objectifs personnels facultatifs (12 maximum), avec description/échéance optionnelles, filtres et état terminé, conservés sur l’appareil sans points ni récompense automatique.
- [x] Ajouter douze niveaux de profil décoratifs, calculés depuis les trophées et badges locaux (XP non monétaire, sans effet sur la boutique ou les jeux).
- [x] Ajouter une première salle de trophées décoratifs : 16 succès locaux déclenchés par la progression existante (clics, achats/améliorations, cartes, avatar, thème, contrats, Codex, secrets, capsules, galerie, jeux récents et temps de jeu).
- [ ] Ajouter des succès secrets non intrusifs.
- [ ] Ajouter des récompenses de fidélité.
- [ ] Ajouter des récompenses de collection.
- [x] Ajouter des objectifs hebdomadaires et mensuels suivis localement, avec renouvellement automatique, historique de six périodes et badges décoratifs non monétaires.
- [ ] Ajouter des récompenses de participation aux événements.
- [ ] Ajouter des animations de récompenses.
- [x] Ajouter un historique local des récompenses effectivement obtenues, filtrable par source et en lecture seule.
- [ ] Vérifier l'intégrité des transactions et prévenir les doubles attributions.
- [ ] **Ne modifier aucun montant de gain, coût, solde ou règle économique existante sans accord explicite.**

## 6. Missions, défis et événements

- [x] Ajouter un calendrier local des défis hebdomadaires et mensuels, navigable sur six mois, avec activité archivée et dates de renouvellement.
- [ ] Ajouter un calendrier d'événements spéciaux datés et d'annonces officielles.
- [ ] Ajouter événements hebdomadaires et mensuels.
- [ ] Ajouter défis individuels.
- [ ] Ajouter défis communautaires après ouverture sécurisée de la communauté.
- [ ] Ajouter missions spéciales et missions secrètes.
- [ ] Ajouter objectifs de collection.
- [ ] Ajouter récompenses de participation clairement décrites.
- [ ] Ajouter une page d'événements passés.
- [ ] Ajouter compte à rebours et horaires explicites.
- [ ] Ajouter annonces de lancement.
- [ ] Ajouter thèmes temporaires.
- [ ] Ajouter événements en plusieurs étapes.
- [ ] Ajouter récompenses cosmétiques.
- [ ] Ajouter événements anniversaire d'OMNI-APP.
- [ ] Éviter les fausses urgences, mécanismes punitifs et notifications excessives.
- [ ] Garder une progression entièrement gratuite, sans passe payant.

## 7. Cartes, collections et Codex

- [ ] Ajouter de nouvelles collections de cartes.
- [ ] Ajouter catégories et détails de chaque carte.
- [ ] Ajouter illustrations originales.
- [ ] Ajouter des niveaux de rareté clairement expliqués.
- [ ] Ajouter animations de découverte accessibles.
- [ ] Ajouter des collections complètes à obtenir.
- [ ] Ajouter statistiques et progression par collection.
- [ ] Ajouter récompenses de collection complète sans modifier l'économie existante sans accord.
- [ ] Ajouter cartes d'événement.
- [ ] Ajouter historique des découvertes.
- [ ] Ajouter pages secrètes au Codex.
- [ ] Ajouter découvertes liées aux mini-jeux.
- [ ] Ajouter objets à découvrir en explorant le site.

## 8. Amis, communauté et interactions

- [ ] Améliorer la liste d'amis.
- [ ] Ajouter demandes d'amis et invitations contrôlées.
- [ ] Ajouter statut de disponibilité facultatif.
- [ ] Ajouter profils des amis et activités récentes selon leurs réglages de visibilité.
- [ ] Ajouter réactions aux messages et publications.
- [ ] Ajouter salons thématiques modérés.
- [ ] Ajouter annonces officielles.
- [ ] Ajouter publications et commentaires, après validation de la modération.
- [ ] Ajouter mentions sûres et notifications sociales contrôlables.
- [ ] Ajouter groupes de joueurs.
- [ ] Ajouter défis entre amis.
- [ ] Ajouter classements entre amis.
- [ ] Ajouter événements communautaires.
- [ ] Ajouter paramètres de confidentialité.
- [ ] Ajouter signalement de contenu et d'utilisateur.
- [ ] Ajouter blocage d'utilisateur.
- [ ] Ajouter modération, limites anti-spam et protections contre les abus.
- [ ] Ajouter règles visibles et procédure d'appel.
- [ ] Empêcher la publication de données personnelles sensibles.
- [ ] Conserver les salons fermés tant que l'administrateur responsable et la modération ne sont pas validés.
- [ ] Ne pas ajouter de messagerie privée, partage de localisation ou partage de photos sans analyse de sécurité distincte.

## 9. Notifications

- [x] Ajouter un centre de notifications locales avec compteur non lu, historique et filtres.
- [ ] Gérer notifications d'amis et de messages.
- [x] Gérer les notifications des contrats et de la roue réellement terminés ; événements futurs prêts à être reliés.
- [x] Ajouter les notifications de trophées effectivement débloqués ; nouveautés à relier lors de futures publications.
- [x] Ajouter « tout marquer comme lu ».
- [x] Ajouter catégories et filtres.
- [x] Ajouter préférences individuelles locales par catégorie.
- [x] Ajouter historique local borné à 100 entrées.
- [x] Ajouter un mode discret local et des heures silencieuses configurables ; le compteur est masqué mais l’historique reste conservé.
- [ ] Ajouter des réglages de fréquence plus fins par catégorie.
- [x] Éviter les notifications sonores automatiques et signaler uniquement les événements confirmés.

## 10. Classements et compétitions

- [ ] Ajouter classement général.
- [ ] Ajouter classements par jeu.
- [ ] Ajouter classements hebdomadaires et mensuels.
- [ ] Ajouter classements entre amis.
- [ ] Ajouter records personnels.
- [ ] Ajouter statistiques publiques facultatives.
- [ ] Ajouter distinctions pour les résultats.
- [ ] Ajouter classements par catégorie.
- [ ] Ajouter historique des classements.
- [ ] Détecter les scores anormaux.
- [ ] Valider les scores côté serveur avant tout classement officiel.
- [ ] Séparer les données réelles des données de démonstration.
- [ ] Ne pas présenter comme officiel un classement qui repose uniquement sur le stockage local.

## 11. Design, animations et ambiance

- [ ] Améliorer le thème sombre.
- [x] Ajouter un thème clair, un thème sombre et un mode automatique selon les préférences système, avec réglage local.
- [ ] Ajouter thèmes colorés et saisonniers.
- [x] Ajouter des fonds et éléments décoratifs animés légers, avec styles doux, dynamiques et cinématiques.
- [x] Ajouter des transitions cohérentes entre pages et révélations progressives des cartes.
- [x] Ajouter des effets de récompenses, particules, confettis et déblocages.
- [ ] Ajouter animations de chargement.
- [x] Moderniser boutons, icônes, menus et fenêtres avec micro-interactions et retours de focus.
- [x] Ajouter un réglage local de couleur d’accent gratuit (cyan, violet, menthe, ambre ou couleur du thème actuel).
- [ ] Ajouter effets sonores réglables.
- [x] Permettre de réduire ou désactiver les animations par réglage local ou préférence système.
- [ ] Préserver radio originale, Matrix, Rave, CRT et thèmes existants.
- [x] Privilégier les animations transform/opacity, avec réduction automatique du mouvement et effets temporisés.

## 12. Sécurité, comptes et sauvegardes

- [ ] Finaliser le parcours d'inscription.
- [ ] Finaliser le parcours de connexion.
- [ ] Vérifier la déconnexion et l'expiration des sessions.
- [ ] Finaliser la récupération de compte.
- [ ] Vérifier les sessions multi-appareils.
- [ ] Ajouter protections contre les connexions abusives.
- [ ] Fiabiliser sauvegardes locales.
- [ ] Fiabiliser sauvegardes cloud.
- [ ] Tester export et import.
- [ ] Tester restauration.
- [ ] Tester conflits entre appareils.
- [ ] Tester transfert de la galerie privée.
- [ ] Ajouter confirmation avant opérations sensibles.
- [ ] Ajouter historique des changements importants.
- [ ] Ajouter export des données personnelles.
- [ ] Ajouter parcours sûr de suppression de compte et de ses fichiers.
- [ ] Vérifier permissions, RLS et accès de chaque table et bucket.
- [ ] Vérifier que les secrets serveur ne sont jamais envoyés au navigateur.
- [ ] Vérifier qu'aucune donnée personnelle n'apparaît dans les journaux publics.
- [ ] Documenter clairement les données locales, cloud et publiques.

## 13. Administration et modération

- [ ] Améliorer le tableau de bord administrateur.
- [ ] Ajouter liste et recherche des utilisateurs avec accès restreint.
- [ ] Ajouter file de signalements.
- [ ] Ajouter outils de modération des publications.
- [ ] Ajouter gestion des événements et annonces.
- [ ] Ajouter gestion des collections et thèmes.
- [ ] Ajouter gestion des récompenses avec journal et confirmation.
- [ ] Ajouter journaux d'administration.
- [ ] Ajouter historique des sanctions.
- [ ] Ajouter gestion précise des rôles et permissions.
- [ ] Ajouter confirmation pour les actions sensibles.
- [ ] Ajouter outils de détection d'abus.
- [ ] Conserver l'attribution des rôles privilégiés sous contrôle du propriétaire/responsable du projet.
- [ ] Ne jamais promouvoir automatiquement le premier compte en administrateur.

## 14. Performance et compatibilité

- [ ] Optimiser temps de chargement.
- [ ] Optimiser les images et ressources.
- [ ] Réduire les scripts et calculs inutiles.
- [ ] Vérifier téléphones, tablettes et ordinateurs.
- [ ] Améliorer les petits écrans.
- [ ] Vérifier tous les boutons et liens.
- [ ] Éviter pages blanches et états bloqués.
- [ ] Améliorer messages d'erreur et états de chargement.
- [ ] Ajouter états vides utiles.
- [ ] Tester connexions lentes et interruptions réseau.
- [ ] Tester redémarrage navigateur et persistance.
- [ ] Vérifier mises à jour et service worker/PWA.

## 15. Accessibilité et confort

- [x] Ajouter un panneau de confort : taille du texte réglable, contraste renforcé, réduction des animations et masquage des ambiances visuelles.
- [ ] Ajouter focus clavier visible.
- [ ] Vérifier navigation entièrement au clavier.
- [ ] Éviter effets lumineux agressifs.
- [ ] Ajouter libellés accessibles aux icônes.
- [ ] Rendre les erreurs compréhensibles.
- [ ] Uniformiser les traductions.
- [ ] Préparer une autre langue si cela devient utile.
- [ ] Permettre de masquer les éléments décoratifs.
- [ ] Améliorer lisibilité et zones tactiles.

## 16. Univers original OMNI

- [ ] Créer une mascotte officielle.
- [ ] Définir l'identité visuelle et l'histoire de l'univers.
- [ ] Créer des personnages récurrents.
- [x] Ajouter une carte interactive de quinze lieux reliés aux rubriques existantes, avec progression locale et réinitialisation indépendante des sauvegardes de jeu.
- [ ] Ajouter un musée des cartes, avatars et trophées.
- [ ] Ajouter une salle des trophées.
- [ ] Ajouter des aventures avec histoire et missions.
- [ ] Ajouter un laboratoire de découvertes.
- [ ] Ajouter une station événementielle.
- [ ] Ajouter des secrets et easter eggs accessibles.
- [ ] Ajouter des collections temporaires.
- [ ] Ajouter une salle des records.
- [ ] Ajouter un musée des anciennes saisons.
- [ ] Ajouter un journal des nouveautés.
- [ ] Ajouter objets et indices cachés dans différentes pages.

## 17. Qualité technique et maintenance

- [ ] Ajouter tests de logique pour achats et récompenses.
- [ ] Ajouter tests de migration des sauvegardes.
- [ ] Ajouter tests de changement de date et contrats quotidiens.
- [ ] Vérifier les doublons d'identifiants HTML.
- [ ] Vérifier les handlers d'événements.
- [ ] Vérifier les liens et ressources manquants.
- [ ] Vérifier les erreurs console.
- [ ] Vérifier les parcours utilisateurs après chaque gros changement.
- [ ] Garder les migrations SQL versionnées et documentées.
- [ ] Garder les workflows CI actifs.
- [ ] Faire une revue de sécurité avant toute ouverture de fonction sociale.
- [ ] Mettre à jour la documentation après chaque livraison.

---

# Dossier conservé en attente : Google OAuth et Supabase

Ce chantier ne doit pas être oublié ni recommencé depuis zéro.

- [x] Client OAuth Google créé.
- [x] Origine JavaScript autorisée renseignée.
- [x] URI de callback Supabase renseignée dans Google Cloud.
- [x] Client ID obtenu.
- [x] Nouveau Client Secret généré après fermeture de la première fenêtre.
- [x] Identifiants renseignés dans le fournisseur Google de Supabase selon les indications utilisateur.
- [ ] Confirmer que le fournisseur Google est bien enregistré et activé.
- [ ] Résoudre l'erreur JWT du tableau de bord Supabase (« Failed to fetch permissions / JWT failed verification »).
- [ ] Vérifier et enregistrer le Site URL.
- [ ] Ajouter l'URL complète du site OMNI-APP à la liste Redirect URLs.
- [ ] Vérifier l'URL de callback Google et la liste de redirections.
- [ ] Vérifier que le site détecte Google comme activé.
- [ ] Tester une vraie connexion Google avec un compte autorisé.
- [ ] Vérifier le retour sur le bon chemin GitHub Pages.
- [ ] Vérifier création du profil, session, déconnexion et reconnexion.
- [ ] Vérifier synchronisation cloud et conflits après consentement explicite.

**Consignes de reprise :** ne pas supprimer le projet, les migrations, le fournisseur, ni les identifiants existants. Ne jamais demander ou afficher le Client Secret, un mot de passe, un jeton JWT ou une clé privée. La configuration du compte Google Cloud et les rôles privilégiés doivent être gérés par le parent/responsable du projet. Si une demande de carte ou de paiement apparaît, arrêter : le projet doit rester à 0 €.

---

# Ordre de réalisation

## Phase 0 — Journal d'avancement au 12 décembre 2026

**Terminé et vérifié :**
- [x] Ajout de contrôles anti-régression sur les prix et bonus initiaux des 16 améliorations Pizza Clicker.
- [x] Ajout de contrôles anti-régression sur les prix des skins, effets, thèmes, avatars et emplacements de galerie.
- [x] Ajout de contrôles sur le déblocage de la roue, ses récompenses, les poids des cartes et les récompenses/objectifs des contrats quotidiens.
- [x] Ajout de contrôles de validité sur les prix, récompenses et poids (entiers positifs ou nuls lorsque gratuit).
- [x] Ajout de `.github/workflows/validate.yml` : les pull requests vers `main` exécutent la vérification de syntaxe JavaScript et `scripts/check-site.mjs`, sans déployer le site.
- [x] Le workflow « Validate OMNI-APP » a réussi sur la PR n° 5 : syntaxe JavaScript et contrôles statiques/économie terminés avec succès.
- [x] Ajout du module Arcade : recherche textuelle, filtres par catégorie, favoris enregistrés localement, filtre « mes favoris » et raccourcis vers les quatre derniers jeux lancés.
- [x] Le workflow « Validate OMNI-APP » a réussi sur la PR n° 6 : syntaxe du module Arcade, contrôles statiques et tests de normalisation des favoris/jeux récents terminés avec succès.
- [x] Le nouveau module Arcade est relié à `index.html` par ses fichiers CSS et JavaScript dédiés ; aucun prix, gain ou état de progression du jeu n'a été changé.

**Encore à faire :**
- [ ] Étendre la couverture aux comportements réels des jeux, achats, contrats, roue et sauvegardes, au-delà des assertions statiques.
- [ ] Tester export, import, restauration et conflits de sauvegarde.
- [ ] Tester les parcours de compte et de synchronisation cloud sur plusieurs navigateurs/appareils.
- [ ] Tester manuellement sur téléphone, tablette et ordinateur.
- [ ] Documenter les résultats et les limites de chaque test.

La première étape de protection de l'économie n'a modifié aucun prix, gain ou solde. Le module Arcade ajouté ensuite ne touche pas aux sauvegardes de progression ni aux règles économiques ; ses favoris et récents sont des préférences locales séparées.

## Phase 0 — Inventaire, stabilité et protection de l'existant
- [x] Établir une première base de tests anti-régression pour les prix, bonus, cartes et récompenses existants.
- [ ] Étendre cette base à l'ensemble des comportements réels et parcours utilisateur.
- [ ] Vérifier localement les économies, prix, contrats, cartes, roue et sauvegardes.
- [ ] Corriger les régressions et problèmes bloquants avant d'ajouter des modules.
- [ ] Mettre à jour les statuts de documentation.

## Phase 1 — Comptes, sauvegardes et fiabilité
- [ ] Reprendre le dossier Google/Supabase.
- [ ] Tester export/import/restauration.
- [ ] Tester sauvegarde cloud sur plusieurs navigateurs/appareils.
- [ ] Vérifier confidentialité et permissions.

## Phase 2 — Accueil, navigation, profil et boutique
- [ ] Améliorer accueil et navigation.
- [ ] Enrichir profil et inventaire.
- [ ] Améliorer boutique et aperçus sans toucher aux prix existants.

## Phase 3 — Mini-jeux et progression
- [ ] Tester et enrichir les jeux existants.
- [x] Disposer d'un hub Arcade regroupant les neuf mini-jeux présents, avec recherche, catégories, favoris et accès aux derniers jeux lancés.
- [ ] Ajouter les nouveaux mini-jeux par lots.
- [x] Ajouter une première salle de trophées locaux, sans récompense en monnaie virtuelle.
- [ ] Ajouter davantage de succès, statistiques et progression.

## Phase 4 — Collections, Codex, événements et univers
- [ ] Enrichir cartes et Codex.
- [ ] Ajouter calendrier, missions et événements.
- [ ] Construire la mascotte et les premières zones de l'univers OMNI.

## Phase 5 — Communauté et notifications
- [ ] Valider rôle administrateur sous contrôle du propriétaire.
- [ ] Finaliser signalement, blocage et modération.
- [ ] Tester la communauté avant toute ouverture.
- [ ] Déployer les notifications et fonctionnalités sociales progressivement.

## Phase 6 — Classements et administration
- [ ] Créer validation serveur des scores.
- [ ] Déployer classements officiels après protection anti-triche.
- [ ] Finaliser outils d'administration et journaux.

## Phase 7 — Finalisation
- [ ] Campagne complète mobile/tablette/ordinateur.
- [ ] Campagne accessibilité.
- [ ] Audit sécurité et confidentialité.
- [ ] Vérification de toutes les pages et sauvegardes.
- [ ] Publication seulement après réussite des vérifications et documentation des limites.

## Définition de « terminé »

Une fonction n'est terminée que si elle est implémentée, accessible dans l'interface, reliée aux données nécessaires, protégée, testée selon son usage, compatible avec les fonctionnalités existantes, documentée et disponible sans paiement obligatoire. Une idée, une maquette, un bouton désactivé ou une migration non testée ne comptent pas comme une fonctionnalité terminée.


## Journal d'avancement — tableau de bord personnel

Le module assets/js/omni-home-dashboard.js lit les données déjà disponibles sans modifier la progression :
- accueil personnalisé avec pseudonyme et solde réel de Points OMNI ;
- reprise du dernier mini-jeu joué et raccourcis vers les pages principales ;
- raccourcis des jeux favoris et liste des jeux récents ;
- affichage des trophées débloqués, contrats réclamés et pizzas déjà possédées ;
- bloc des nouveautés déjà présentes dans le dépôt ;
- mise en page responsive, commandes clavier/focus visibles et respect de prefers-reduced-motion.

Les données affichées sont en lecture seule. Aucun prix, gain, récompense ou comportement économique n'est modifié. Les tests de normalisation et de lecture des données sont ajoutés à scripts/check-site.mjs ; la validation GitHub Actions doit être exécutée sur la pull request avant intégration.


## Journal d'avancement — intégrité des sauvegardes

La validation des fichiers de sauvegarde OMNI est centralisée dans `validerEnveloppeSauvegardeOMNI`, appelée par le vrai parcours d'import. Des tests isolés couvrent le format/version, les tableaux obligatoires, le pseudo, les nombres négatifs/non numériques, la limite de galerie et l'absence de mutation pendant la validation. Le parcours complet dans un navigateur (sélection de fichier, confirmation, écriture/annulation et restauration après rechargement) reste à tester manuellement ; le format de sauvegarde et les valeurs de progression ne sont pas modifiés.


## Journal d'avancement — aperçu du profil

Le compte OMNI dispose maintenant d’un aperçu en direct du pseudonyme, de la biographie, de l’avatar existant et du réglage de visibilité. Les saisies sont rendues avec `textContent`, la biographie est masquée dans l’aperçu communautaire lorsque le profil est privé, et un rappel invite à ne pas publier de coordonnées ou d’informations personnelles. L’aperçu ne sauvegarde rien à lui seul : le bouton d’enregistrement existant reste nécessaire. Les tests automatisés couvrent l’actualisation, la normalisation, les limites de longueur et le masquage privé ; un parcours navigateur réel reste à vérifier.


## Journal d'avancement — confort, navigation et aides Arcade

- [x] Ajout d'un panneau de confort avec trois tailles de texte, contraste renforcé, réduction des animations et masquage des ambiances visuelles. Les réglages sont conservés dans une clé locale distincte de la sauvegarde du jeu.
- [x] Ajout d'un historique local des six dernières rubriques visitées sur le tableau de bord, avec raccourcis et bouton d'effacement.
- [x] Ajout d'une aide contextuelle pour les seize jeux Arcade : objectif, commandes et astuce.
- [x] Ajout de tests de normalisation, de limites, de confidentialité de stockage et de présence des douze aides ; syntaxe des nouveaux modules incluse dans CI et publication Pages.
- [ ] Vérifier manuellement le panneau, les tailles de texte et les réglages de contraste sur téléphone, tablette et ordinateur.
- [ ] Vérifier manuellement les guides en ouvrant chacun des seize jeux dans un navigateur.


## Journal d'avancement — tenues sauvegardées

- [x] Ajout d'une collection locale de huit tenues maximum : skin, effet, thème et avatar déjà débloqués.
- [x] Ajout du nom facultatif, de la liste des tenues, de l'application en un clic et de la suppression.
- [x] L'application d'une tenue utilise les fonctions d'équipement existantes puis une seule sauvegarde ; en cas d'échec, l'état visuel et les choix précédents sont restaurés.
- [x] Aucun achat, prix, coût, gain, solde, récompense ou contenu débloqué n'est ajouté ou modifié.
- [x] Tests automatisés des objets possédés, doublons, limites, nom, application et retour arrière.
- [ ] Vérifier manuellement sur navigateur l'application des quatre catégories et la persistance après rechargement.


## Journal d'avancement — historique des achats de la boutique

- [x] Ajout d'un historique local privé des achats cosmétiques et extensions réellement débloqués.
- [x] Enregistrement uniquement après succès de l'achat et confirmation que l'objet est passé de non possédé à possédé ; les rééquipements sont exclus.
- [x] Affichage du nom, de la catégorie et de la date, avec limite de quarante entrées et bouton d'effacement de l'historique.
- [x] L'historique est séparé du solde et de la sauvegarde du jeu ; une erreur de stockage de l'historique ne remet pas en cause un achat déjà enregistré.
- [x] Tests automatisés des achats réussis/refusés, rééquipements, catégories invalides, doublons et limite de taille.
- [ ] Vérifier manuellement un achat réel de chaque catégorie et le comportement si le stockage local est plein.


## Journal d’avancement — Points OMNI et moteur d’animations

- [x] Création de la page centrale du solde et des mouvements Points OMNI.
- [x] Historique local privé des gains et dépenses uniquement après retour positif de la sauvegarde du jeu ; montants avant/après, raison, date et filtres.
- [x] Récapitulatif total et mensuel ; historique borné à 100 opérations ; aucune écriture du solde depuis le module historique.
- [x] Ajout de motifs pour les contrats quotidiens, la boutique, le déblocage du style de roue et la roue quotidienne ; les autres cas restent clairement génériques.
- [x] Ajout d’un moteur global d’animations (transitions de pages, révélations de cartes, survol/clic, impulsions du solde, déblocages et particules/confettis de récompense).
- [x] Trois styles d’animation (doux, dynamique, cinématique) dans les réglages d’accessibilité ; la réduction manuelle ou système du mouvement reste prioritaire.
- [x] Tests automatisés des montants dérivés, de la normalisation, du journal et du respect de la réduction du mouvement.
- [ ] Parcours manuel du journal à partir d’un gain et d’une dépense réels, puis vérification des animations dans un navigateur.


## Journal d'avancement — Puzzle Logique Arcade

- [x] Ajout d'un mini-jeu de logique à cases lumineuses.
- [x] Tailles de grille 3×3 et 5×5, bouton d'annulation et record de coups local par difficulté.
- [x] Génération à partir d'une grille résolue via une suite de coups réversibles ; chaque grille produite reste solvable.
- [x] Intégration dans l'Arcade, la recherche générale, les catégories, les favoris/récents et les guides.
- [x] Tests automatisés des inversions, de la taille, de l'état résolu et de la normalisation des records.
- [ ] Vérifier manuellement une partie complète sur ordinateur et téléphone.


## Journal d’avancement — Carte interactive de l’Univers OMNI

- [x] Ajout d'une carte interactive avec quinze destinations menant à des rubriques existantes.
- [x] Historique local des lieux visités, pourcentage d'exploration et réinitialisation sans modifier les sauvegardes de jeu.
- [x] Intégration dans la navigation, la recherche générale et les raccourcis du tableau de bord.
- [x] Design responsive, animations de révélation et respect de la réduction du mouvement.
- [x] Tests automatisés des destinations, du filtrage des identifiants, du calcul de progression et de l'absence d'effet sur la monnaie.
- [ ] Parcours manuel de toutes les zones dans un navigateur.


## Journal d’avancement — Centre de notifications

- [x] Ajout d'une page de notifications avec compteur de non-lues, filtres, lecture individuelle et « tout marquer comme lu ».
- [x] Ajout de préférences locales par catégorie et d'un historique limité à 100 entrées, effaçable sans toucher aux achats ou aux trophées.
- [x] Connexion aux événements confirmés : trophées débloqués, contrats réclamés, nouveaux achats cosmétiques et roue terminée.
- [x] Ajout d'un bouton cloche avec compteur et raccourcis depuis la navigation, la recherche et le tableau de bord.
- [x] Aucun son automatique, aucun envoi réseau et aucune notification de message privé ; les notifications sociales restent bloquées tant que la communauté n'est pas validée.
- [x] Tests automatisés des catégories, doublons, limites, préférences et intégrations.
- [ ] Parcours manuel de notification réelle, lecture et réinitialisation sur navigateur.


Précision technique : le centre de notifications locales utilise un stockage et un identifiant de liste distincts du flux de notifications de compte/Supabase déjà présent. Les deux voies restent séparées jusqu'à la validation complète de la synchronisation cloud.


## Journal d'avancement — statistiques Arcade personnelles

- [x] Ajout d'un tableau de bord des records locaux des treize jeux Arcade.
- [x] Agrégation des scores/temps/records déjà conservés par Simon, Snake, Memory, Réflexe, 2048, Space Dodger, Quiz, Mot Mystère, Labyrinthe, Calcul Mental et Puzzle Logique.
- [x] Affichage des parties et victoires uniquement pour les jeux qui suivent ces valeurs ; les jeux sans historique restent clairement signalés comme non suivis.
- [x] Ajout des taux de victoire uniquement lorsque les données nécessaires existent, avec barre de progression accessible.
- [x] Actualisation manuelle, à l'ouverture de l'Arcade et lors des changements de stockage entre onglets.
- [x] Intégration de cartes statistiques dans le moteur d'animations global.
- [x] Tests automatisés des treize entrées, des valeurs réelles, des formats « record inférieur », des données absentes et des données corrompues.
- [ ] Vérifier manuellement les records après une nouvelle partie de chaque jeu dans le navigateur.


## Journal d'avancement — couverture étendue des animations

- [x] Ajustement des durées par effet : survol, pression, apparition, impulsion, vibration douce, flottement et balayage lumineux.
- [x] Ajout de mouvements d'ambiance légers aux icônes des pages, jeux, boutique, notifications et statistiques.
- [x] Ajout d'une impulsion discrète au compteur de notifications non lues et aux panneaux de progression.
- [x] Ajout d'un effet de focus pour la navigation clavier et d'un retour visuel pour erreurs de formulaire/état.
- [x] Ajout de points d'extension pour animer les événements de trophée et de transaction Points OMNI.
- [x] Ajout de classes utilitaires de chargement shimmer/dots.
- [x] Tests automatisés des durées, styles, événements et préférences de réduction du mouvement.
- [ ] Vérifier manuellement le rendu des animations sur téléphone peu puissant, tablette et ordinateur.


## Journal d'avancement — défis hebdomadaires et mensuels

- [x] Ajout de trois défis hebdomadaires : mini-jeux différents, rubriques visitées et clics Pizza Clicker.
- [x] Ajout de quatre défis mensuels : diversité Arcade, exploration, clics et contrats quotidiens récupérés.
- [x] Détection de l'activité à partir des fonctions de navigation, de lancement de jeux, de sauvegarde de clics et de récupération de contrats déjà réussis.
- [x] Ajout de badges décoratifs locaux, notifications de badge si la préférence correspondante est activée, et animations de déblocage.
- [x] Renouvellement automatique des périodes avec conservation des six dernières semaines et des six derniers mois sur cet appareil.
- [x] Aucune récompense en Points OMNI, aucun coût, aucun passe payant et aucune modification des contrats quotidiens.
- [x] Tests automatisés des périodes, données, limites, historique et objectifs.
- [ ] Vérifier manuellement la progression en jouant une partie, en changeant de page et en réclamant un contrat quotidien.


## Journal d'avancement — apparence claire et couleurs

- [x] Ajout d'un choix d'apparence système/sombre/claire dans le panneau Confort & accessibilité.
- [x] Le mode système suit la préférence de couleur de l'appareil et se met à jour lors d'un changement système.
- [x] Ajout de quatre palettes d'accent gratuites, sans achat ni monnaie virtuelle.
- [x] Mise à jour de la couleur du navigateur (meta theme-color) lorsque l'apparence change.
- [x] Préférences d'apparence et de couleur stockées dans la clé locale d'accessibilité, séparée des sauvegardes de progression.
- [x] Tests automatisés des valeurs autorisées, des valeurs invalides, de l'application de l'apparence et des couleurs.
- [ ] Vérifier manuellement l'ensemble des pages et des mini-jeux en thème clair sur téléphone, tablette et ordinateur.


## Journal d'avancement — niveaux globaux de profil

- [x] Ajout de douze rangs de profil, de l'Étincelle à l'Infini.
- [x] Calcul d'une XP décorative : 100 XP par trophée local et 75 XP par badge de mission périodique.
- [x] Ajout d'une jauge et d'un résumé sur l'accueil et la page Points OMNI.
- [x] Animations et notifications lors d'un passage de niveau.
- [x] Conservation d'un total cumulatif de badges périodiques, même lorsque l'historique visible est limité aux dernières périodes.
- [x] Migration sans perte des badges de période déjà obtenus avant le compteur cumulatif.
- [x] Aucune conversion en Points OMNI, aucun coût, aucun achat et aucun bonus de jeu.
- [x] Tests automatisés des seuils, des valeurs invalides, de la progression et de la migration des badges.
- [ ] Vérifier manuellement les changements de niveau après déblocage de trophées et badges dans le navigateur.


## Journal d'avancement — moteur d'animations étendu

- [x] Ajout de nouvelles familles d'effets : ripple de clic, glissement, flip 3D, rebond, vague lumineuse, rotation courte, traînée lumineuse, succès, niveau gagné et zoom.
- [x] Ajout de décalages progressifs à l'apparition des cartes sur les rubriques, objectifs, notifications, roue, progression et univers.
- [x] Ajout d'une onde au point de contact souris/tactile et d'un retour visuel spécifique aux interactions clavier.
- [x] Ajout de l'intégration des effets aux ouvertures de mini-jeux, aux équipements cosmétiques, aux trophées, aux badges de mission et à des événements de jeu.
- [x] Toutes les nouvelles familles respectent la préférence de réduction du mouvement et `prefers-reduced-motion` du système.
- [ ] Vérifier manuellement les animations sur téléphone, tablette et ordinateur, y compris les appareils à faibles performances.


## Journal d'avancement — animations raccordées aux événements réels

- [x] Mot Mystère : animation flip de chaque essai, confettis seulement en cas de mot trouvé.
- [x] Labyrinthe : glissement du personnage à chaque déplacement valide et célébration à la sortie.
- [x] Puzzle Logique : confettis déclenchés par l'événement de grille résolue, sans doubler l'ancien effet.
- [x] Calcul Mental : feedback visuel sur chaque réponse, effet de fin de partie et confettis uniquement pour un sans-faute.
- [x] Cartes rares : animation déclenchée uniquement après la sauvegarde réussie ; effet renforcé pour les cartes légendaires et mythiques.
- [x] Profil : événement de niveau supérieur déclenché uniquement lorsqu'un nouveau niveau est effectivement atteint.
- [x] Tests statiques ajoutés pour vérifier les événements, les cibles et l'ordre sauvegarde puis révélation.
- [ ] Vérifier manuellement chaque effet sur navigateur, ordinateur et téléphone.


## Journal d'avancement — calendrier des défis

- [x] Ajout d'une vue mensuelle des périodes de défis hebdomadaires et mensuels sur l'accueil.
- [x] Navigation entre le mois courant et les cinq mois précédents ; aucun affichage d'événement futur inventé.
- [x] Marqueurs pour la semaine active, aujourd'hui, les périodes archivées et les badges déjà obtenus.
- [x] Affichage des dates de renouvellement hebdomadaire et mensuel, calculées en heure locale.
- [x] Le calendrier lit uniquement l'historique local des défis : il n'ajoute aucune récompense, aucun Point OMNI et aucun événement fictif.
- [x] Tests automatisés des dates, limites de navigation, marqueurs historiques et renouvellements.
- [ ] Vérifier manuellement le calendrier sur téléphone, tablette et ordinateur.


## Journal d'avancement — mode discret et heures silencieuses

- [x] Ajout d'un mode discret qui masque uniquement le compteur de notifications non lues ; le centre et l'historique restent accessibles.
- [x] Ajout d'une plage silencieuse quotidienne configurable avec début/fin, y compris les plages qui traversent minuit.
- [x] Conservation de chaque notification locale pendant les heures silencieuses ; aucun message n'est supprimé ou envoyé ailleurs.
- [x] Réévaluation du compteur à l'ouverture, au retour sur la page et lors de nouvelles notifications, sans minuterie permanente.
- [x] Préférences enregistrées localement, avec validation et valeurs par défaut pour les horaires.
- [x] Tests automatisés des plages nocturnes, limites horaires, plage inactive et horaires invalides.
- [ ] Vérifier manuellement la bascule et les heures sur téléphone et ordinateur.


## Journal d’avancement — tranche autonome « Arcade & effets vivants » (12 décembre 2026)

- [x] Ajouter un quatorzième mini-jeu, Puzzle Glissant, avec grilles 3×3 et 4×4.
- [x] Générer les grilles depuis une suite de déplacements légaux afin de garantir leur solvabilité.
- [x] Ajouter commandes clavier, commandes tactiles via sélection de tuiles, compteur de coups, parties, victoires et records locaux.
- [x] Relier le jeu au menu Arcade, à la recherche générale, aux favoris/récents, aux guides, aux défis périodiques et au tableau des statistiques.
- [x] Garder le jeu sans achat, sans coût et sans récompense en Points OMNI.
- [x] Étendre les animations d’ambiance, de survol, de navigation et de cartes, tout en respectant les préférences de réduction du mouvement et le mode discret.
- [x] Éviter le déclenchement en double des particules de confettis lors d’une victoire.
- [x] Ajouter des contrôles automatisés de solvabilité, mouvements légaux, statistiques, intégration et animations.
- [x] Réussir la validation GitHub Actions de cette branche (syntaxe JS et tests anti-régression).
- [x] Remplacer le modèle générique de SECURITY.md par une procédure de signalement adaptée au dépôt et rappeler de garder les secrets hors du code.
- [x] Revue CodeQL de la branche (analyses Actions et JavaScript/TypeScript réussies).
- [ ] Fusionner cette tranche de travail dans `main` après validation automatique et revue manuelle.
- [ ] Parcours manuel du nouveau jeu et de ses animations sur ordinateur et téléphone.


## Journal d’avancement — Memory Galaxy

- [x] Ajouter un jeu de mémoire avancé distinct de Memory Matrix.
- [x] Proposer deux plateaux, 4×4 (8 paires) et 6×6 (18 paires).
- [x] Ajouter retours accessibles, commandes tactiles/clavier via boutons natifs et fermeture temporisée des paires non identiques.
- [x] Conserver les parties, victoires et meilleurs nombres de coups localement par taille de plateau.
- [x] Relier le jeu au menu, aux favoris/récents, aux défis, à la recherche, aux trophées, aux guides et au tableau des statistiques.
- [x] Respecter la réduction du mouvement et ne donner aucun Point OMNI.
- [x] Ajouter des tests automatisés du paquet, des paires, du mélange, des statistiques et de l’intégration.
- [ ] Vérifier manuellement une partie complète sur ordinateur et téléphone.


## Journal d’avancement — réorganisation générale des pages OMNI

- [x] Séparer l’accueil, le profil et la progression en trois pages autonomes.
- [x] Regrouper identité locale, compte cloud, galerie et sauvegarde dans Mon profil.
- [x] Regrouper missions quotidiennes, défis périodiques, trophées, niveau et records dans Progression.
- [x] Déplacer les statistiques Arcade hors du menu des jeux.
- [x] Déplacer l’atelier graffiti privé de la Communauté vers Créatif & Chill.
- [x] Regrouper la navigation « Plus » par familles fonctionnelles et conserver la Communauté derrière son accès protégé.
- [x] Relier les nouvelles pages à la recherche, à l’historique de navigation, aux défis d’exploration et à la carte Univers.
- [x] Clarifier les libellés afin de distinguer défis communautaires, progression personnelle, améliorations du Clicker et boutique cosmétique.
- [x] Ajouter des tests d’intégration qui vérifient les 19 pages, l’absence de contenu complet dupliqué, les cibles de navigation et les modules déplacés.
- [ ] Parcours manuel de chaque page sur téléphone, tablette et ordinateur.


## Journal d’avancement — pages indépendantes et rangement sans perte

- [x] Créer 19 sources de pages distinctes dans `pages/`, avec un cadre commun réutilisable dans `templates/site-shell.html`.
- [x] Générer les 19 documents HTML indépendants dans `dist/` pour GitHub Pages ; la page d’accueil source ne contient que l’Accueil.
- [x] Conserver la barre principale demandée : Accueil, Jouer, Arcade, Communauté et Plus.
- [x] Regrouper les autres rubriques dans Plus : Mon espace ; Collections & personnalisation ; Expériences & réflexion ; Créer & souffler ; Carnets & souvenirs ; Explorer & alertes.
- [x] Centraliser l’inventaire des cartes dans le Codex : la page Cartes rares garde les boosters et un raccourci vers le filtre Collections, sans seconde galerie.
- [x] Préserver les données `cardsCollection`, les identifiants de sauvegarde et les fonctions d’achat ; seul l’affichage du doublon est retiré.
- [x] Garder la recherche globale disponible sur chaque page et permettre les liens directs vers les jeux et le filtre Collections du Codex.
- [x] Ajouter des tests de build qui vérifient qu’un seul identifiant `page-...` se trouve dans chaque page publiée.
- [ ] Parcours manuel de toutes les pages sur téléphone, tablette et ordinateur ; vérifier navigation, jeux, sauvegardes et retour navigateur.

Précision sur le menu principal : la destination Jouer correspond à la page Pizza Clicker. Communauté est accessible depuis la barre principale mais son espace social reste protégé tant que les règles et la modération ne sont pas validées.


## Journal d’avancement — menu Plus clarifié et contrôles page par page (13 décembre 2026)

- [x] Séparer les collections et la personnalisation des expériences et dilemmes.
- [x] Réunir Cyber-Bot et Dilemmes dans « Expériences & réflexion ».
- [x] Réunir l’Atelier créatif et Pause & détente dans « Créer & souffler ».
- [x] Garder les groupes Profil, Collections, Expériences, Création, Carnets et Exploration dans un ordre cohérent.
- [x] Vérifier les identifiants HTML uniques dans chaque document autonome réellement généré.
- [x] Vérifier la présence d’éléments essentiels sur les pages Profil, Progression, Cartes, Arcade, Boutique, Codex, Communauté et Notifications.
- [ ] Contrôle visuel manuel du menu Plus sur téléphone, tablette et ordinateur.


## Journal d’avancement — déblocage global des trophées (13 décembre 2026)

- [x] Séparer le calcul et l'enregistrement des trophées de leur panneau visuel dans Progression.
- [x] Détecter un nouveau trophée après une sauvegarde réussie, même depuis les autres pages autonomes.
- [x] Déclencher l'événement de trophée une seule fois, afin que le centre de notifications global puisse l'enregistrer immédiatement.
- [x] Ajouter un test qui simule une autre page sans panneau Progression et vérifie l'enregistrement ainsi que l'absence de doublon.
- [ ] Vérifier manuellement la notification d'un trophée dans plusieurs pages et appareils.


## Journal d’avancement — pages Arcade individuelles et lisibilité globale (13 décembre 2026)

- [x] Transformer Arcade en catalogue de découverte plutôt qu'en page contenant les seize jeux.
- [x] Créer un fragment et une URL autonome pour chacun des seize mini-jeux.
- [x] Conserver les moteurs, guides, records locaux, identifiants de sauvegarde et commandes existants.
- [x] Rendre les scripts du jeu Snake sûrs lorsque son canvas est absent des autres pages autonomes.
- [x] Renforcer globalement la taille et la visibilité des libellés, des titres de menu, des emojis et des images.
- [x] Vérifier automatiquement les 35 pages générées (19 rubriques et 16 jeux) et les alternatives textuelles des images.
- [ ] Vérifier manuellement l'affichage et les interactions sur téléphone, tablette et ordinateur.


## Journal d’avancement — objectifs personnels privés (13 décembre 2026)

- [x] Ajouter une liste de douze objectifs personnels maximum dans la page Progression.
- [x] Permettre un titre, un détail et une échéance facultatifs, puis marquer/réouvrir ou supprimer chaque objectif.
- [x] Ajouter des filtres « À faire », « Terminés » et « Tous », avec compteurs et messages d’état.
- [x] Valider les dates, les identifiants, les doublons et les limites de longueur avant affichage/enregistrement.
- [x] Conserver les objectifs dans un stockage local dédié, sans transmission cloud, sans partage et sans données de compte.
- [x] N’attribuer aucun Point OMNI, aucun objet ni aucune récompense automatique.
- [x] Ajouter des tests automatisés de normalisation, limite, échéance, création, achèvement et suppression.
- [ ] Vérifier manuellement la création et la suppression d’objectifs sur téléphone et ordinateur.


## Journal d’avancement — confidentialité par défaut du profil (13 décembre 2026)

- [x] Définir `omni_profiles.is_public` à `false` par défaut pour les nouveaux profils cloud.
- [x] Conserver sans modification les réglages de visibilité déjà enregistrés pour les comptes existants.
- [x] Décocher par défaut l’option publique et présenter la visibilité comme un choix facultatif dans Mon profil.
- [x] Masquer la biographie dans l’aperçu tant que la visibilité publique n’a pas été explicitement activée.
- [x] Ajouter une migration Supabase et des tests de non-régression sur le défaut privé et la conservation des préférences existantes.
- [ ] Vérifier manuellement la création d’un compte et le basculement privé/public dans un navigateur.

 
## Journal d’avancement — raccourcis d’accueil personnalisables (14 décembre 2026)

- [x] Conserver les neuf raccourcis déjà visibles comme réglage initial.
- [x] Permettre d’ajouter ou de retirer des rubriques OMNI depuis l’accueil, avec une limite de neuf raccourcis.
- [x] Vérifier les identifiants de pages, supprimer les doublons et ignorer les rubriques inconnues.
- [x] Garder les préférences dans un stockage local dédié, sans compte, sans synchronisation cloud et sans impact économique.
- [x] Ajouter des contrôles accessibles, des messages d’état et une mise en page adaptée aux petits écrans.
- [x] Ajouter des tests automatisés pour les valeurs initiales, la validation, les doublons et la limite.
- [ ] Vérifier manuellement l’ajout et le retrait sur téléphone et ordinateur.

## Journal d’avancement — lancement surprise de mini-jeu (14 décembre 2026)

- [x] Ajouter une carte « Surprise OMNI » au tableau de bord.
- [x] Choisir un mini-jeu au hasard uniquement parmi les jeux réellement disponibles dans l’Arcade.
- [x] Gérer proprement le catalogue vide et les valeurs de tirage aux limites.
- [x] Ajouter une annonce accessible et un affichage adapté aux petits écrans.
- [x] Ne créer aucun bonus automatique, aucune transaction et aucune nouvelle donnée personnelle.
- [x] Ajouter des tests automatisés du tirage aléatoire et des limites.
- [ ] Vérifier manuellement le lancement depuis un téléphone et un ordinateur.

## Journal d’avancement — thèmes de l’aperçu de profil (14 décembre 2026)

- [x] Proposer quatre décors visuels pour la fiche d’aperçu du profil.
- [x] Mémoriser le choix dans le navigateur, séparément des données du compte OMNI.
- [x] Restaurer le thème choisi et revenir au thème Cyber par défaut si la préférence est invalide ou inaccessible.
- [x] Garder le réglage privé : aucun décor n’est envoyé au cloud ni rendu public par cette amélioration.
- [x] Ajouter des tests automatisés de normalisation, restauration, changement et conservation locale.
- [ ] Vérifier manuellement le changement de thème sur téléphone et ordinateur.
- [ ] La bannière publique synchronisée, les cadres de profil et l’affichage public des titres restent à concevoir séparément.

## Journal d’avancement — vitrine privée de profil (14 décembre 2026)

- [x] Afficher le niveau réel et les statistiques de progression déjà calculées par OMNI.
- [x] Permettre de choisir uniquement un titre correspondant à un niveau réellement atteint.
- [x] Permettre de présenter jusqu’à trois trophées réellement débloqués, sans inventer ni attribuer de réussite.
- [x] Restaurer les choix depuis deux clés locales indépendantes ; retirer automatiquement les trophées qui ne sont plus valides.
- [x] Rafraîchir la vitrine après un nouveau trophée ou badge de défi et lors des mises à jour entre onglets.
- [x] Ne synchroniser aucun choix vers Supabase et ne rien rendre public.
- [x] Préserver la sauvegarde de jeu, les Points OMNI, les prix et les objets possédés.
- [x] Ajouter des contrôles automatisés sur les niveaux atteints, les identifiants acquis, les doublons et la limite de trois.
- [ ] Vérifier manuellement la sélection et la suppression d’un trophée sur téléphone et ordinateur.


## Journal d’avancement — favoris Arcade dans la vitrine privée et animations du profil (14 décembre 2026)

- [x] Réutiliser la liste existante `omni_arcade_favourites_v1` sans créer de seconde liste ni modifier les favoris enregistrés.
- [x] Afficher jusqu’à quatre jeux favoris réels dans la vitrine privée du profil.
- [x] Permettre de lancer directement chaque mini-jeu favori depuis Mon profil.
- [x] Prévoir un état vide clair et un accès direct à l’Arcade pour gérer les favoris.
- [x] Ajouter des animations d’apparition décalées, un mouvement flottant discret des icônes et des retours au survol.
- [x] Respecter les réglages OMNI et système de réduction du mouvement.
- [x] Ajouter des tests automatisés pour les identifiants, doublons, limites, accès direct, confidentialité et animations.
- [ ] Vérifier manuellement la vitrine et le lancement des favoris sur téléphone, tablette et ordinateur.


## Journal d’avancement — sélection « À LA UNE » de Nexor sur l’accueil (14 décembre 2026)

- [x] Conserver la sélection immédiatement sous le bandeau « Joue. Crée. Explore. ».
- [x] Renforcer l’identité éditoriale « La sélection de Nexor » et le titre « À LA UNE ».
- [x] Créer un panneau premium dédié avec signature, édition, fond technique discret et profondeur visuelle.
- [x] Harmoniser les trois cartes Arcade, Pizza Clicker et Cartes rares sans changer leurs destinations.
- [x] Améliorer la hiérarchie des titres, les contrastes, la hauteur des visuels et l’alignement des boutons.
- [x] Ajouter des effets néon et des transitions au survol tout en respectant les préférences de réduction des mouvements.
- [x] Ajouter des tests de position, d’identité, de nombre de cartes, de responsive et d’accessibilité.
- [ ] Vérifier manuellement le rendu de l’accueil sur ordinateur, tablette et téléphone.


## Journal d’avancement — Démineur Cyber (14 décembre 2026)

- [x] Ajouter un mini-jeu de déduction avec trois difficultés et une grille générée localement.
- [x] Garantir que le premier clic révèle toujours une case sûre.
- [x] Calculer les indices adjacents et révéler automatiquement les zones dégagées.
- [x] Ajouter les balises, le mode tactile dédié, le clic droit et la navigation au clavier.
- [x] Enregistrer parties, victoires et meilleurs parcours par difficulté, uniquement en local.
- [x] Intégrer le jeu aux routes autonomes, au catalogue Arcade, aux favoris, à la recherche, aux guides, aux missions, aux trophées et aux statistiques.
- [x] Ne modifier ni les Points OMNI, ni les prix, ni les sauvegardes des autres jeux.
- [ ] Vérifier manuellement une partie complète sur téléphone et ordinateur.


## Journal d’avancement — aide à la saisie des mots de passe et catalogue à 16 jeux (14 décembre 2026)

- [x] Ajouter un contrôle accessible pour afficher ou masquer le mot de passe d’inscription et de récupération.
- [x] Ajouter un indicateur local de longueur, sans envoyer ni enregistrer le mot de passe ailleurs.
- [x] Expliquer que l’indicateur ne vérifie ni la réutilisation ni les mots de passe compromis.
- [x] Respecter les réglages de réduction du mouvement et les interactions au clavier.
- [x] Aligner la feuille de route avec les 16 mini-jeux et les 35 pages générées.
- [x] Ajouter des tests de régression pour les nouveaux contrôles de saisie et les limites annoncées.
- [ ] Vérifier manuellement les parcours de connexion, inscription et récupération avec les paramètres Auth réellement activés.
