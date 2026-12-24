# Which requests need a follow-up today?

This is a proposed usability test. All messages are fictional. There are no participant results yet. The question is whether Relance reduces missed follow-ups without increasing premature messages or taking longer, including data entry.

## Prepare two inboxes

Each set contains six cases. The CSVs use 18 March 2027 as a reference day. For a live session, run these commands from this folder with Python 3.8+ on the participant’s local day. Share only one generated inbox at a time. If the device shows a different date, add `--day YYYY-MM-DD` using the device’s date.

```sh
python3 study.py packet A > inbox-a.csv
python3 study.py packet B > inbox-b.csv
```

Ask participants to work in a blank app profile with sample data hidden, and use only the fictional messages in both rounds. Give them one minute to explore Relance with an unrelated practice case. Clear that case before timing. Use the same device throughout. Cycle through these assignments to balance practice and differences between sets.

| Participant order | First round | Second round |
|---|---|---|
| 1 | Usual method A | Relance B |
| 2 | Relance B | Usual method A |
| 3 | Usual method B | Relance A |
| 4 | Relance A | Usual method B |

## Read aloud in French

> Quels dossiers faut-il relancer aujourd’hui ? Organisez les six dossiers avec la méthode indiquée pour ce tour. Enregistrez aussi les changements de date et les clôtures. Donnez ensuite la liste des identifiants à relancer. N’envoyez aucun message.
>
> Une date promise laisse à votre interlocuteur toute la journée pour répondre. Vous pouvez relancer dès le lendemain, même le week-end. Une nouvelle promesse remplace la précédente. Si vous avez choisi vous-même une date de relance, agissez dès ce jour. Un dossier clos ne demande aucune relance. En dehors des informations fournies, vous n’avez reçu aucune autre réponse.

## Measure and compare

Time each round from revealing the inbox to receiving the final list. Include reading, entry, corrections and updates. Record an anonymous participant code, method, set, order, seconds, selected IDs and any help needed. Keep interrupted rounds marked as incomplete. Withhold feedback and the answer key until both rounds end.

Score each list using the printed IDs separated by spaces. Omit IDs for an empty list. This synthetic check deliberately includes three mistakes.

```sh
python3 study.py score A A1 A2 A3 A4
# {'correct_followups': 2, 'missed': 1, 'early': 1, 'already_closed': 1}
```

Each set has three due cases, two still waiting and one closed. Report each error type separately. Compare the paired counts and times per participant, then report the median paired differences (Relance minus usual method) and the number of completed pairs. A faster round with more mistakes is a trade-off. Ask which step cost the most effort. This short exercise measures sorting and data entry. It cannot show whether people keep using the tool or receive more replies.
