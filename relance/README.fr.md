# Relance · Quand faut-il relancer ?

**[Ouvrir l’outil](https://relance-rayanbraccio.nurturingravioli64.chatgpt.site/)** · [Lire l’étude](https://relance-rayanbraccio.nurturingravioli64.chatgpt.site/#study) · [English](README.md)

Un recruteur a promis de répondre vendredi. Vous avez aussi prévu de rappeler un réparateur vendredi. À qui écrire vendredi matin ?

Le réparateur figure sur votre liste du jour. Le recruteur a encore toute la journée pour répondre. Si votre interlocuteur annonce un report, la nouvelle date prend le relais et la précédente reste dans l’historique.

## Du suivi des dossiers aux démarches du quotidien

Chez TikTok for Business, je suivais les dossiers en attente et je signalais les risques de retard aux équipes. J’ai repris cette logique pour les candidatures, les remboursements et les demandes au service client. Ce projet indépendant repose sur des exemples fictifs, sans données internes de TikTok.

## Essayer la démo

1. Ouvrez **Maison Atlas** et consultez les deux échéances dans l’historique.
2. Cliquez sur **Nouvelle date** et indiquez une date future. Le remboursement passe dans **En attente**.
3. Revenez dans **À relancer** et choisissez **Studio Forma**. Le brouillon est modifiable en français et en anglais. Vous décidez de son envoi.
4. Cliquez sur **Nouveau suivi** pour créer votre propre liste. Vous pouvez coller un extrait du message reçu, puis vérifier les champs proposés.

La démo se réinitialise au rechargement. Les champs confirmés et l’historique personnel restent sur ce navigateur. Les autres personnes qui utilisent le même profil peuvent les consulter. Effacer les données du site supprime les dossiers. Le texte collé et les modifications des brouillons sont temporaires. Relance ne synchronise pas les appareils et n’envoie ni e-mail ni notification. L’export vers l’agenda crée un événement ponctuel.

## Vérification des décisions

Le 18 mars 2027 est la date fictive de référence. Six dossiers nécessitent une relance, quatre peuvent attendre et deux sont clos. Toutes les règles excluent les dossiers clos.

| Règle | Décisions justes | Oublis | Trop tôt |
| --- | ---: | ---: | ---: |
| Tout relancer le jour même | 10/12 | 0 | 2 |
| Tout relancer le lendemain | 10/12 | 2 | 0 |
| Conserver la première date malgré les reports | 10/12 | 0 | 2 |
| **Relance** | **12/12** | **0** | **0** |

Dans le dossier A5, la facture prévue pour le 15 mars est reportée au 20. Une liste qui conserve la première date propose une relance prématurée le 18.

Ces douze scénarios ont été construits pour vérifier les règles avec des champs saisis manuellement. Aucun gain de temps ni résultat d’utilisation réelle n’a été mesuré. Le [protocole proposé](study/protocol.md) compare la méthode habituelle de chaque participant à Relance, temps de saisie compris.

- [Messages A](study/A.csv) et [messages B](study/B.csv)
- [Champs vérifiés](study/scenarios.csv) et [corrigé](study/answers.csv)
- [Règles](dist/core.js), [préremplissage](dist/parse.js) et [script de comparaison](study/benchmark.js)

Les jours calendaires incluent les week-ends. Les dates numériques suivent le format jour/mois ou ISO. Une date isolée peut correspondre à la commande. Vérifiez systématiquement les suggestions. Les brouillons conservent les champs saisis dans leur langue d’origine.

Pour reproduire les contrôles avec Node.js 20 ou plus récent, lancer depuis ce dossier les deux commandes suivantes.

```sh
node --test tests/*.test.js
node study/benchmark.js
```

[Rayan Braccio](https://rayanbraccio.com/) · [Étude 01 · Fidélisation](https://github.com/rayanbraccio/customer-retention-revenue-assurance-audit) · [Étude 02 · Modération](https://github.com/rayanbraccio/platform-enforcement-reliability-audit)
