# Trace · Work analysis and operational checks

**[Open Trace in English](https://trace-rayanbraccio.nurturingravioli64.chatgpt.site/?lang=en) · [Ouvrir Trace en français](https://trace-rayanbraccio.nurturingravioli64.chatgpt.site/?lang=fr) · [Rayan Braccio](https://rayanbraccio.com/)**

Ask a work question, check a screenshot or investigate an export. No file is required.

- **Start with a question.** Try “We have 120 tickets pending. We handle 30 per day and receive 20. When will we catch up?” At a steady rate, the backlog falls by 10 per day and clears in 12 working days. Choose **On-device analysis** for supported calculations or **Analyse with AI** for a written response and follow-up questions.
- **Start with a screenshot.** Attach, drop or paste a PNG, JPEG or WebP. Review the extracted text and correct the figures. Use **Create a table** to inspect the proposed columns. For charts, optionally select **Also send the visual to AI**.
- **Start with a spreadsheet.** Check individual records locally or prepare an editable overview for the assistant.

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

## How Trace analyses inputs

- **[On-device analysis](dist/brief.mjs)** recognises specific patterns for changes, ratios, targets, workload and task prioritisation. The [image reader](dist/ocr.mjs) uses Tesseract.js for French and English. It can misread decimals, column boundaries or small labels. Up to four images can be attached at once.
- **[Optional online assistant](api/assistant.mjs)** uses Gemma 4 on Cloudflare Workers AI for open-ended questions, suggested actions, drafts and visual interpretation. Verify its conclusions against the evidence. Rate limits and a shared daily budget apply. Local tools remain available when online requests are unavailable.

- **[Question classification](training/README.md)** uses a bilingual logistic regression trained on 640 synthetic prompts. It suggests one of six checks and can abstain. A separate parser extracts a duration. The model chose the expected check on 53 of 60 supported synthetic prompts, abstained on seven, and rejected ten unrelated prompts. These results measure intent selection on a small authored set. They do not establish real-world detection accuracy.
- **[Isolation Forest](dist/forest.mjs)** trains in memory on the selected numeric columns for each run. Its 48 trees sample up to 128 observations each. The highest 5% of scores, rounded up and including ties, are flagged if they reach 0.60. The score measures relative isolation. It cannot establish the probability or cause of an error.

The [rule engine](dist/engine.mjs) computes operational results using [mapped source records](dist/data.mjs). Spreadsheet checks run independently of the online assistant. The tool has no connection to an employer’s systems.

## Privacy and limitations

Spreadsheet checks, image text recognition and on-device analysis run in your browser. The app saves language and theme preferences. Export work before closing or reloading the tab.

**Online analysis requires confirmation for each request.** Review your question, selected text, calculations and recent conversation before sending them to Cloudflare. You can turn off conversation context. The workbook stays local. A resized copy of one image is sent only if you opt in to visual analysis. The Worker keeps a usage counter and does not store conversation content. Use data you are authorised to process and remove sensitive fields you do not need. Protect downloaded exports, which may contain identifiers.

A session supports up to 12 tables and 100,000 rows. File size is limited to 12 MiB. Check the [import guide](docs/IMPORT.md) for spreadsheet date handling, cached formulas, hidden worksheets and other limits. Review the selected sheets, local status vocabulary, currency units and source timestamps. Calendar time includes weekends. A snapshot can miss intermediate changes.

## Reproduce the checks

From the `trace/` directory, use Node.js 20+, curl and Python 3. Run the first command once to fetch pinned OCR files and verify their SHA-256 hashes. The hosted app already includes them.

```sh
node fetch-ocr.mjs
node --test tests/*.test.mjs
node training/evaluate.mjs
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8080/). Local tools work without a cloud account. The separate [Cloudflare Worker](api/assistant.mjs) accepts only the production origin. To enable online analysis in another deployment, set your own origin and client endpoint and configure the Worker bindings `AI` (Workers AI), `BURST` (rate limit) and `LIMIT` (SQLite Durable Object class `DailyBudget`). Keep credentials out of the browser.

See [OCR credits](dist/vendor/ocr/NOTICE.txt). The [training notes](training/README.md) include instructions for rebuilding the classifier. The fonts are bundled with their [Inter](dist/fonts/inter-license.txt) and [Fraunces](dist/fonts/fraunces-license.txt) licences.

## En français

**Aucun fichier n’est obligatoire.** Décrivez votre situation et ce que vous cherchez à décider. Par exemple, « J’ai 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20. Quand aura-t-on rattrapé le retard ? » À rythme constant, le stock diminue de 10 tickets par jour et se résorbe en 12 jours de travail.

- **Analyse locale** reconnaît certains écarts, proportions, objectifs et charges de travail. Les calculs s’effectuent dans votre navigateur.
- **Analyser avec l’IA** permet de poser une question ouverte, de prioriser des actions ou de rédiger un bilan avec Gemma 4. Vérifiez les conclusions avant de les utiliser.
- **Joindre un fichier** accepte les captures PNG, JPEG et WebP, les classeurs Excel et les tableaux CSV ou TSV. Vous pouvez aussi coller une image. Tesseract lit le texte en français et en anglais sur votre appareil. Corrigez les nombres et les intitulés, puis analysez le texte ou choisissez **Créer un tableau** pour vérifier les colonnes proposées.

### Vérifier des dossiers

Importez vos exports, décrivez le problème, puis confirmez la règle et les colonnes proposées. Chaque alerte renvoie aux données d’origine. Les cas indéterminés et les exclusions sont séparés du calcul du taux. La liste filtrée s’exporte en CSV, le rapport global en HTML ou via l’impression PDF du navigateur.

### Confidentialité et installation

Le classeur reste dans le navigateur. Avant chaque envoi à Cloudflare, vérifiez la question, les extraits, le calcul et les derniers échanges. Vous pouvez désactiver le contexte de la conversation. Pour faire interpréter un graphique, cochez **Joindre aussi le visuel à l’IA**. Une copie redimensionnée d’une seule image sera alors incluse. Masquez les informations sensibles avant tout envoi. Le serveur de Trace conserve un compteur d’utilisation et ne stocke pas les conversations. Des limites de fréquence et un quota quotidien partagé s’appliquent.

Pour une installation locale, exécutez les commandes ci-dessus depuis `trace/`. La commande `node fetch-ocr.mjs` récupère et vérifie les fichiers nécessaires à la lecture des images. Le service d’IA en ligne est déployé séparément et réservé au domaine de production. Pensez à exporter votre travail avant de quitter la page.

