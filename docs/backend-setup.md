# OMNI cloud backend — configuration et sécurité

## Projet connecté

Le projet Supabase OMNI-APP est créé dans la région Europe (Paris). Le dépôt utilise son URL de projet et sa clé publishable dans `assets/js/omni-presence-config.js`. Cette clé est destinée au navigateur ; aucune clé secrète ou `service_role` ne doit être publiée.

Les onze migrations suivantes sont appliquées sur le projet et conservées dans le dépôt dans le même ordre :

1. `20261212150124_omni_platform_v1.sql` — profils, Auth trigger, sauvegardes privées, galerie privée, salons et fonctionnalités sociales.
2. `20261212150336_omni_platform_hardening.sql` — protections de modification, règles de modération et transitions contrôlées.
3. `20261212150442_omni_community_admin_gate.sql` — verrouillage des publications jusqu’à la désignation d’un administrateur.
4. `20261212151303_omni_staff_and_friend_notifications.sql` — droits de lecture réservés au staff et notification d’acceptation d’ami.
5. `20261212151321_omni_message_update_policy_consolidation.sql` — politique RLS unique pour les modifications de messages.
6. `20261212152323_omni_index_and_private_member_rows.sql` — index de clés étrangères et confidentialité des inscriptions aux défis / scores.
7. `20261212152424_omni_restrict_system_rls_event_helper.sql` — retrait de l’exécution API directe du déclencheur système RLS ; l’événement reste actif.
8. `20261212155301_omni_message_url_validation_fix.sql` — correction du filtre serveur pour les URL et adresses e-mail dans les messages publics.
9. `20261212155432_omni_realtime_reactions_notifications.sql` — ajout des réactions et notifications à la publication Realtime, sous réserve des règles RLS par utilisateur.
10. `20261213210439_omni_private_profile_default.sql` — les nouveaux profils sont privés par défaut, sans modifier la visibilité des profils existants.
11. `20261214180113_omni_reactions_follow_message_visibility.sql` — limite la lecture des réactions aux messages non supprimés et accessibles selon leurs propres règles RLS.

La base comporte cinq salons initiaux et trois défis hebdomadaires. Les listes de membres de défis et les scores non vérifiés sont privés par compte ; les index de clés étrangères ont été ajoutés pour les parcours sociaux. Le projet contient actuellement un utilisateur Auth et son profil. Ce profil existant est marqué public ; la migration de confidentialité n’a modifié que la valeur par défaut des nouveaux profils, sans changer les profils déjà enregistrés. Son propriétaire ou un responsable doit confirmer que cette visibilité est intentionnelle. Aucun rôle staff n’est attribué, donc la communauté reste verrouillée. Les sauvegardes cloud et les photos doivent encore être validées en conditions réelles ; aucun score envoyé par le navigateur n’est certifié.

## Réglages Auth à vérifier dans le Dashboard

Le client du site propose Supabase Auth par e-mail et mot de passe et gère le retour après confirmation e-mail. Les réglages Auth du projet n’ont pas pu être vérifiés automatiquement. Avant de proposer l’inscription à d’autres personnes, un parent ou responsable doit vérifier et configurer ces réglages dans Supabase :

1. Auth → URL Configuration → Site URL : `https://raphaelkatan466-creator.github.io/OMNI-APP/`.
2. Ajouter la même URL à la liste des redirections autorisées.
3. Conserver la confirmation d’adresse e-mail activée.
4. Pour rester à 0 € : ne configure aucun fournisseur SMTP payant et ne passe pas sur une offre payante. Le serveur e-mail de test intégré à Supabase Free n’envoie qu’aux adresses membres de l’équipe du projet et son quota est restreint et susceptible d’évoluer. Les inscriptions publiques par e-mail et la récupération de mot de passe ne sont donc pas garanties pour les autres adresses tant qu’un expéditeur adapté n’est pas configuré.

5. Privilégier Google OAuth pour l’inscription publique gratuite. Les fournisseurs OAuth sociaux sont inclus dans Supabase Free. Avec un parent ou responsable :
   - Dans Google Cloud Console, crée un identifiant OAuth pour une application Web.
   - Origine JavaScript autorisée : https://raphaelkatan466-creator.github.io.
   - URI de redirection autorisée : https://wmpzaxowjddwcwppjlcb.supabase.co/auth/v1/callback.
   - Dans Supabase → Authentication → Sign In / Providers → Google, active Google et enregistre le Client ID ainsi que le Client Secret.
   - Dans Supabase → Authentication → URL Configuration, autorise https://raphaelkatan466-creator.github.io/OMNI-APP/.
   - Garde la validation du nonce activée (ne désactive pas la protection).
   - Une fois activé, OMNI détecte automatiquement le fournisseur via /auth/v1/settings et déverrouille le bouton Google. Aucun secret Google ne doit être ajouté au dépôt ou au navigateur.

Ne configure que le flux Google de base ; OMNI n’a pas besoin d’accéder aux fichiers Drive, contacts, calendrier ou autres données Google.

Ne partage jamais le mot de passe de ton compte, un jeton, une clé secrète ou une capture contenant ces éléments.

L'audit Supabase du 14 décembre 2026 signale que la protection contre les mots de passe compromis est désactivée. La documentation Supabase indique que cette option est réservée aux offres Pro et supérieures. L'organisation OMNI-APP est actuellement sur l'offre Free : ne pas activer un abonnement payant sans examiner le tarif et en discuter avec un parent ou responsable. Le formulaire du site impose 10 caractères minimum et propose désormais un indicateur local de longueur ; cet indicateur ne détecte ni les mots de passe compromis ni leur réutilisation. En attendant, choisir un mot de passe long et unique, et ne jamais promettre une vérification des fuites.

L'audit de sécurité du 14 décembre confirme que les 16 tables du schéma public ont RLS activée. L'avertissement informatif « RLS Enabled No Policy » concerne uniquement la table public.omni_staff_roles : l'absence de politique cliente est volontaire afin d'empêcher les utilisateurs de s'attribuer un rôle. Ne pas ajouter de politique générique à cette table. L'avertissement de protection des mots de passe compromis reste lié au forfait ; il n'est pas corrigé par l'indicateur local de l'interface.

L'audit de performance signale actuellement 15 index inutilisés, notamment sur des tables de communauté, de notifications et de scores qui ne contiennent pas encore de données ou restent protégées par le verrou administrateur. Ne pas supprimer ces index automatiquement : les réévaluer après ouverture contrôlée des fonctions correspondantes, avec des mesures réelles.

Le projet ne compte toujours aucun rôle administrateur actif ; la communauté doit donc rester verrouillée. Les réglages du fournisseur Google et le parcours OAuth réel n'ont pas été vérifiés par cet audit et nécessitent un test distinct dans les tableaux de bord Google/Supabase.

## Première désignation de l’administrateur OMNI

La communauté reste volontairement verrouillée tant qu’un rôle `admin` actif n’existe pas dans `public.omni_staff_roles`. Le site appelle `omni_community_ready()` et n’affiche pas le flux tant que la réponse n’est pas vraie.

Après création et confirmation du compte propriétaire, vérifie son UUID dans Auth > Users, puis un responsable doit l’ajouter depuis le SQL Editor :

```sql
insert into public.omni_staff_roles(user_id, role, active)
values ('UUID_DU_COMPTE_PROPRIETAIRE', 'admin', true)
on conflict (user_id)
do update set role = 'admin', active = true;
```

Remplace le texte d’exemple par l’UUID exact depuis le Dashboard. Ne demande jamais à un utilisateur de publier son e-mail ou son UUID dans un salon public. Ne désigne pas automatiquement le premier compte inscrit comme administrateur.

## Ce qui est relié dans le client OMNI

- Inscription, connexion, déconnexion et récupération de mot de passe.
- Profils communautaires pseudonymes ; l’adresse e-mail n’est jamais affichée.
- Sauvegarde cloud de la progression après choix explicite entre progression locale et cloud.
- Restauration cloud après confirmation, en conservant une copie de sécurité locale.
- Transfert des photos du profil vers un bucket privé appartenant au compte ; aucune URL publique n’est créée.
- Salons, messages texte, réponses, réactions, notifications, signalements, blocage, amis, défis et événements, sous réserve du verrou de modération.
- Compteur Realtime fondé sur les sessions de navigateur, pas sur les personnes uniques.

## Règles de sécurité

- Les messages publics sont limités à 500 caractères ; les liens et adresses e-mail évidentes sont bloqués.
- Une limite de publication serveur réduit le spam.
- Aucun message privé, upload d’image dans les discussions ou partage de localisation n’est activé.
- Les scores des jeux soumis depuis le navigateur restent `unverified`. Ils ne donnent pas de Points OMNI et ne sont pas des classements officiels.
- Les fonctions de modération sont réservées aux comptes staff explicitement attribués.
- Les photos de profil sont privées par défaut.

## Connexion Google (OAuth, gratuite sur Supabase Free)

Le site vérifie automatiquement le fournisseur via l'endpoint public Supabase Auth /auth/v1/settings. Le bouton Google reste désactivé si Google n'est pas activé côté Supabase, et se déverrouille dès que le fournisseur est effectivement disponible. Il n'y a pas de commutateur manuel à modifier dans GitHub.

Avec un parent ou responsable :
1. Dans Google Cloud Console, crée un identifiant OAuth pour une application Web.
2. Ajoute comme origine JavaScript autorisée : https://raphaelkatan466-creator.github.io.
3. Ajoute comme URI de redirection autorisée : https://wmpzaxowjddwcwppjlcb.supabase.co/auth/v1/callback.
4. Dans Supabase → Authentication → Sign In / Providers → Google, active le fournisseur, puis colle le Client ID et le Client Secret.
5. Dans Supabase → Authentication → URL Configuration, autorise https://raphaelkatan466-creator.github.io/OMNI-APP/.
6. Laisse la vérification du nonce activée.

Le Client Secret Google doit rester uniquement dans le tableau de bord Supabase. Ne le mets jamais dans GitHub, dans assets/js/omni-presence-config.js, dans le navigateur ou dans une conversation. OMNI ne demande que l'authentification de base et aucun accès aux services Google personnels.

## Contraintes pour rester entièrement gratuit

L'organisation OMNI-APP et son projet sont actuellement sur Supabase Free. La formule comprend des quotas et peut mettre le projet en pause après une semaine avec trop peu d'activité. Le projet peut rester à 0 € si l'on respecte les limites : ne pas ajouter de projets/branches, de compute ou d'options payantes ; ne pas saisir de moyen de paiement ni activer une mise à niveau.

Le serveur e-mail de test Supabase n'est pas un service d'envoi public : seuls les membres de l'équipe projet peuvent recevoir les e-mails, avec un quota horaire limité et susceptible d’évoluer. Cela concerne aussi les confirmations et la récupération de mot de passe par e-mail. Pour les inscriptions publiques sans service SMTP payant, privilégier Google OAuth, inclus dans l'offre Free. Ne pas promettre que l'inscription publique par e-mail fonctionne tant qu'un expéditeur gratuit adapté n'a pas été configuré.



## Vérification et limites connues

- Les migrations sont appliquées et répertoriées dans Supabase.
- Les tables publiques ont RLS activée et les règles de sécurité ont été renforcées.
- Le verrou de communauté répond actuellement `false` tant qu’aucun administrateur n’a été ajouté.
- L’inscription, l’envoi SMTP, la confirmation e-mail, la synchronisation multi-appareils et le flux Realtime doivent encore être validés en conditions réelles avec un compte de test.
- Les récompenses et Points OMNI demeurent gérés localement ; ne pas les présenter comme protégés contre la triche tant qu’un service serveur de validation n’existe pas.
