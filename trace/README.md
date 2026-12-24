# Trace · Operations investigations

**[Open Trace in English](https://trace-rayanbraccio.nurturingravioli64.chatgpt.site/?lang=en) · [Ouvrir Trace en français](https://trace-rayanbraccio.nurturingravioli64.chatgpt.site/?lang=fr) · [Rayan Braccio](https://rayanbraccio.com/)**

An appeal was approved on Monday. The account is still blocked on Thursday. How many other people are in the same position, and which records explain each alert?

Trace brings a decision log and a status export together in the browser. Reviewers choose a check, confirm the column mappings, inspect the source records behind each result and export a review list. Anyone can use the live tool without installing software, creating an account or supplying an API key.

## Run your first investigation

1. Import an Excel workbook, a CSV or TSV file, or paste a table with headers. Select the primary table that defines the case population. Use the same ID across related tables and store IDs as text.
2. Ask “Which accounts are still blocked 48 hours after a successful appeal?” or “Quels comptes sont encore bloqués 48 heures après un recours accepté ?”
3. Check the suggested rule, the deadline, the UTC reference time and the fields. For this question, use an identifier, a decision, a decision timestamp or elapsed hours, and an account status. A timestamped event history helps distinguish a new suspension.
4. Open a flagged case and inspect its source rows. Change the deadline to see its impact on the count. Mark each reviewed case, export the filtered CSV or save the overall report before closing the tab.

## Checks and interpretation

| Check | What to verify |
| --- | --- |
| Unresolved appeals | Favourable decisions still awaiting restored access after the deadline |
| Incomplete refunds | Gaps between expected and settled amounts, or overdue payment statuses |
| Reopened tickets | Explicit reopenings or an open event after a documented closure |
| Missed deadlines | Cases over the selected number of calendar hours |
| Duplicates | Identical rows sharing an ID in the primary source |
| Outliers | Unusual combinations across one to eight numeric measures |
| Custom rules | Up to five conditions on the same ID, including absence from a secondary table |

The flag rate is the number of flagged cases divided by all conclusive in-scope cases. Exclusions and missing evidence have their own counts. Always review the source records before acting. Group filters affect the case list and CSV. The report covers the whole investigation.

## Two models, different roles

- **[Question classification](training/README.md)** uses a bilingual logistic regression trained on 640 synthetic prompts. It suggests one of six checks and can abstain. A separate parser extracts a duration. The model chose the expected check on 53 of 60 supported synthetic prompts, abstained on seven, and rejected ten unrelated prompts. These results measure intent selection on a small authored set. They do not establish real-world detection accuracy.
- **[Isolation Forest](dist/forest.mjs)** trains in memory on the selected numeric columns for each run. Its 48 trees sample up to 128 observations each. The highest 5% of scores, rounded up and including ties, are flagged if they reach 0.60. The score measures relative isolation. It cannot establish the probability or cause of an error.

The [rule engine](dist/engine.mjs) computes operational results using [mapped source records](dist/data.mjs). No generative model invents explanations or fills in missing evidence. The tool has no connection to an employer’s systems.

## Privacy and limitations

Files and questions are processed in the active tab. Only language and theme preferences are persisted by the app. Use data you are authorised to process and remove sensitive fields you do not need. Protect downloaded exports, which may contain identifiers.

A session supports up to 12 tables and 100,000 rows. File size is limited to 12 MiB. Check the [import guide](docs/IMPORT.md) for spreadsheet date handling, cached formulas, hidden worksheets and other limits. Review the selected sheets, local status vocabulary, currency units and source timestamps. Calendar time includes weekends. A snapshot can miss intermediate changes.

## Reproduce the checks

The static application has no build step or runtime dependency on cloud AI. Serve this directory with a recent Python 3 installation and run the checks with Node.js 20 or later.

```sh
node --test tests/*.test.mjs
node training/evaluate.mjs
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8080/). The [training notes](training/README.md) include instructions for rebuilding the classifier. The fonts are bundled with their [Inter](dist/fonts/inter-license.txt) and [Fraunces](dist/fonts/fraunces-license.txt) licences.

## En français

Trace aide une équipe opérationnelle à passer d’un incident signalé à une liste de dossiers à vérifier. Importez vos exports, décrivez le problème, puis confirmez la règle et les colonnes proposées. Chaque alerte renvoie aux données d’origine. Les cas indéterminés et les exclusions sont séparés du calcul du taux. La liste filtrée s’exporte en CSV, le rapport global en HTML ou via l’impression PDF du navigateur.

Les deux modèles fonctionnent sur votre appareil. La page conserve uniquement vos préférences de langue et de thème. Pensez à exporter votre travail avant de quitter la page.
