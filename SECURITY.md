# Politique de sécurité OMNI-APP

## Versions prises en charge

Les corrections de sécurité concernent la dernière version publiée depuis la branche `main`.

| Version | Prise en charge |
| --- | --- |
| Dernière version publiée depuis `main` | ✅ |
| Anciennes versions et copies non maintenues | ❌ |

## Signaler une vulnérabilité

Merci de ne pas publier de détails exploitables, de données personnelles, de mots de passe, de jetons ou de clés dans une discussion ou une issue publique.

1. Si le dépôt propose le signalement privé des vulnérabilités GitHub (« Report a vulnerability »), utilise ce canal.
2. Si ce canal n'est pas disponible, demande à un parent ou à un responsable du projet d'organiser un contact privé avec le mainteneur avant de partager des détails techniques.
3. Ne teste jamais une hypothèse de sécurité sur le compte ou les données d'une autre personne. Utilise uniquement un environnement et des comptes de test autorisés.

Ne transmets jamais un mot de passe, une clé `service_role`, un secret OAuth, un jeton JWT ou une clé privée. Les secrets ne doivent jamais être ajoutés au dépôt.

## Périmètre et limites

OMNI-APP est une application web statique avec des services Supabase. Une correction du code client ne remplace pas une règle de sécurité côté serveur. Les fonctions communautaires restent fermées tant que les rôles, les permissions et la modération n'ont pas été vérifiés.

Les signalements sont examinés au mieux des possibilités du mainteneur ; aucun délai de réponse ni correctif immédiat ne peut être garanti.
