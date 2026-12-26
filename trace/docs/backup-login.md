# Comptes de sauvegarde de Trace

Les analyses locales et les fichiers chiffrés .trace fonctionnent sans compte. La sauvegarde en ligne reste manuelle. L’accès fourni par ChatGPT conserve son identifiant et son emplacement de stockage. La connexion optionnelle gérée par Supabase donne accès à un espace distinct pour les sauvegardes chiffrées. Elle ne modifie ni l’identité du site ni l’accès aux connecteurs Notion ou Airtable.

## Activer chaque méthode séparément

1. Utilisez un projet Supabase dédié à Trace. Désactivez les comptes anonymes et les fournisseurs inutilisés. Demandez la confirmation de l’adresse ou du numéro. Définissez l’URL du site sur `https://trace.nurturingravioli64.chatgpt.site/`.
2. Dans **Authentication → URL Configuration**, ajoutez précisément `https://trace.nurturingravioli64.chatgpt.site/?account=1&trace_login=google` à la liste des redirections si Google est activé. Aucun joker.
3. Configurez chaque méthode sélectionnée avant de l’activer. Les pages officielles ci-dessous détaillent les paramètres côté fournisseur.

| Méthode | Mise en service |
| --- | --- |
| [E-mail](https://supabase.com/docs/guides/auth/auth-email-passwordless) | Activez le fournisseur e-mail, configurez un [serveur SMTP d’envoi](https://supabase.com/docs/guides/auth/auth-smtp) pour le public et utilisez le code `{{ .Token }}` dans le modèle de connexion par e-mail. Vérifiez la réception pour le premier accès et les suivants. |
| [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) | Créez un client Web dans Google Cloud. Dans Google, indiquez la redirection fournie par Supabase, généralement `https://<ref>.supabase.co/auth/v1/callback`. Renseignez l’identifiant et le secret dans Supabase. Vérifiez le public autorisé. Aucun accès aux messages Gmail ou à Gemini n’est demandé. |
| [SMS](https://supabase.com/docs/guides/auth/phone-login) | Choisissez un fournisseur de SMS et vérifiez ses tarifs, ses pays de destination, ses protections contre les abus et ses limites de dépenses. Laissez cette méthode désactivée sans plafond de facturation et validation du propriétaire. |

Dans les réglages du site, renseignez uniquement les trois valeurs suivantes. Le serveur ne renvoie au navigateur que la configuration publique et les méthodes autorisées.

| Nom | Valeur attendue |
| --- | --- |
| `TRACE_AUTH_URL` | URL HTTPS du projet hébergé par Supabase, au format `https://<ref>.supabase.co` |
| `TRACE_AUTH_PUBLISHABLE_KEY` | Clé publique commençant par `sb_publishable_`. Ne jamais utiliser une clé secrète ou service_role. |
| `TRACE_AUTH_METHODS` | Liste séparée par des virgules. Par exemple `email,google`. Ajoutez `phone` uniquement après avoir configuré les SMS. |

Les options restent visibles dans Connexions et Compte et sauvegardes. Seules les méthodes configurées et présentes dans la liste deviennent cliquables. Désactivez toute méthode indésirable chez Supabase, y compris les inscriptions que vous ne souhaitez pas accepter. Configurez des limites d’envoi et des alertes avant d’ouvrir les inscriptions. Le formulaire ne prend actuellement pas en charge les défis CAPTCHA. Ne journalisez ni l’en-tête `X-Trace-Access` ni les paramètres de retour.

## Vérification de bout en bout

1. Déconnectez le compte ChatGPT et ouvrez [Compte et sauvegardes](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&account=1). Les choix dont la configuration est vide restent visibles et sont signalés comme indisponibles. Vérifiez aussi [Connexions](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=connections).
2. Utilisez un compte de test autorisé et des données fictives. Pour Google, enregistrez d’abord les changements, car la page est rechargée. Le code court e-mail ou SMS se saisit sur le site.
3. Sauvegardez, déconnectez-vous puis restaurez dans un autre navigateur avec le même compte et la même phrase secrète. Vérifiez qu’un autre utilisateur ne voit pas la copie, que la sauvegarde ChatGPT est inchangée et qu’un code expiré est refusé.
4. Supprimez la copie de test depuis le compte concerné. Supprimer la copie ne supprime pas l’identité du fournisseur. Pour une demande de suppression de compte, traitez la sauvegarde et l’identité avant de désactiver le projet.

## Security model

Managed Supabase access is optional and limited to the encrypted backup API. The Sites identity takes precedence. The external account namespace uses the configured issuer and the verified subject, never a user-supplied address or a client-selected storage path. A matching email does not merge a Sites account and a Supabase account. Google uses [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow). The temporary verifier is bound to the initiating tab. The short-lived access token stays in memory for up to one hour. Reloading the tab loses that token. Trace does not retain refresh tokens. The worker checks the token with Supabase Auth on each operation. Access and token lifetimes are controlled by the provider. Keep the existing account and revision headers for every backup operation.

Tests use simulated provider responses. They do not deliver codes or validate a production OAuth client.
