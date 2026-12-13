# Brancher le compteur de présence OMNI

Le compteur n'affiche aucun nombre tant qu'un vrai service de présence n'est pas configuré.

## 1. Créer le projet de présence

Crée un projet Supabase pour OMNI, puis ouvre son panneau de connexion / Connect. Il faut uniquement :
- l'URL du projet ;
- la clé **publishable** destinée au navigateur.

Ne copie jamais une clé **secret**, une clé service_role, un mot de passe de base de données ou un jeton d'administration dans le site.

## 2. Renseigner la configuration

Dans le fichier assets/js/omni-presence-config.js, renseigne :
- supabaseUrl avec l'URL HTTPS du projet ;
- supabasePublishableKey avec la clé publishable.

Le service Realtime doit être activé et les canaux publics autorisés pour ce canal de présence global.

## 3. Ce que le compteur mesure réellement

OMNI compte les **sessions de navigateur connectées** au canal en direct. L'identifiant envoyé est aléatoire et reste dans le stockage local du navigateur ; aucun nom, avatar, adresse ou message n'est transmis par le compteur.

Ce n'est pas un décompte parfait de personnes physiques : une même personne utilisant plusieurs appareils ou profils de navigateur peut compter plusieurs fois. Plusieurs onglets du même profil partagent le même identifiant de présence. L'interface doit donc conserver le libellé « sessions de navigateur », et non prétendre connaître l'identité de chaque personne.

Tant que le projet n'est pas renseigné, l'interface affiche — et explique que le compteur n'est pas connecté. Elle ne doit jamais afficher un zéro ou un total inventé.
