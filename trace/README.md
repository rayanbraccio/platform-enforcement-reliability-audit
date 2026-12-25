# Trace · Work analysis and operational checks

**[Open Trace in English](https://trace.nurturingravioli64.chatgpt.site/?lang=en) · [Ouvrir Trace en français](https://trace.nurturingravioli64.chatgpt.site/?lang=fr)**

Ask a work question, check a screenshot or investigate an export in English or French. No file, account or API key is required on the hosted site.

## Choose an analysis

| Mode | Best for | Processing |
| --- | --- | --- |
| On-device analysis | Supported calculations, deadlines and workload | Your browser |
| Analyse with AI | Open questions, summaries, actions and visual interpretation | Gemma 4 on Cloudflare Workers AI |
| In-depth analysis | A closer review of text, figures or corrected transcripts | GPT-OSS 120B on the same Cloudflare account, text only, higher quota usage |

**Try a calculation without a file.** Choose **On device** and paste either example.

- “Team A had 2 errors out of 10. Team B had 3 errors out of 90. What is the overall error rate?” For distinct groups using the same definition, the [combined rate](dist/brief.mjs) is 5 errors in 100 cases, or **5%**.
- “Our team of 5 must process 800 cases by Friday. We receive 100 new requests per day. 4 working days, including new requests.” The [required pace](dist/capacity.mjs) is **60 cases per person per day**. This assumes all five people are available each day. Specify working days and whether new arrivals count.

**Read a screenshot.** Attach, drop or paste up to four PNG, JPEG or WebP images. [Tesseract.js](dist/ocr.mjs) reads French and English locally. Correct any errors, especially numbers and column boundaries. Select **Create a table** to inspect the proposed columns. For a chart, choose **Also send the visual to AI** to include one resized image with Gemma 4. In-depth mode accepts the transcript alone.

**Investigate an export.** Import an XLSX, CSV or TSV file or paste a table with headers. Choose the primary table and match related tables by ID. Ask “Which accounts are still blocked 48 hours after a successful appeal?” Confirm the rule, deadline and column mappings. Inspect the source rows, then export the filtered CSV or save the full report as HTML or PDF.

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

The [rule engine](dist/engine.mjs) runs locally. A [bilingual classifier](training/README.md) suggests one of six checks or abstains. [Isolation Forest](dist/forest.mjs) ranks unusual combinations of values. Verify flagged records against the source before acting. A session supports up to 12 tables and 100,000 rows, with a 12 MiB limit per file. See the [import guide](docs/IMPORT.md).

## History and privacy

- **Saved on this device.** By default, Trace saves questions, calculations and replies in this browser’s IndexedDB. Uncheck **Keep this chat on this device** before starting a temporary conversation. The archive excludes original files, raw OCR transcripts and drafts. Saved answers may still include sensitive details.
- **History** lets you search, reopen, rename or delete conversations. Export one conversation as TXT or choose **Back up all** to save a JSON archive. **Restore** skips existing IDs. Browser data is not synced between devices. Back up before clearing browser data or moving to a different address.
- **Online analysis** asks for confirmation before every request. Review the question, excerpts, calculations and optional recent context. You can turn off context, which includes parts of up to two previous online exchanges. Workbooks stay local. The Worker maintains a usage counter and does not store conversations. Both models share request limits and a daily budget. Protect backups and redact sensitive content before sending.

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

**Aucun fichier n’est obligatoire.** Décrivez la situation, puis choisissez le traitement adapté.

- **En local** effectue certains calculs dans le navigateur. Essayez « Équipe A, 2 erreurs sur 10. Équipe B, 3 erreurs sur 90. Quel est le taux global ? » Si les groupes sont distincts et les critères identiques, le taux pondéré est de **5 %**, soit 5 erreurs sur 100 dossiers.
- Pour **planifier la charge**, indiquez le nombre de jours travaillés et précisez si les nouvelles demandes sont incluses. Avec 800 dossiers et 100 arrivées par jour pendant 4 jours ouvrés, 5 personnes doivent traiter en moyenne **60 dossiers chacune par jour**, nouvelles demandes incluses.
- **Analyser avec l’IA** utilise Gemma 4 pour les questions ouvertes, les bilans et les images. **Analyse approfondie** utilise GPT-OSS 120B pour le texte et les transcriptions. Les deux modèles passent par le même compte Cloudflare et partagent le quota quotidien. L’analyse approfondie en consomme davantage.

### Captures et tableaux

Joignez ou collez une capture PNG, JPEG ou WebP. Vérifiez le texte reconnu sur votre appareil, puis choisissez **Créer un tableau** pour contrôler les colonnes. Pour interpréter un graphique, cochez **Joindre aussi le visuel à l’IA**. Gemma 4 recevra une copie redimensionnée d’une seule image après confirmation.

Importez un classeur XLSX ou un tableau CSV ou TSV. Demandez « Quels comptes sont encore bloqués 48 heures après un recours accepté ? » Vérifiez les colonnes et ouvrez chaque alerte pour retrouver les lignes sources. Exportez la sélection en CSV ou le rapport complet en HTML ou en PDF.

### Historique et confidentialité

Par défaut, ce navigateur conserve les questions, les calculs et les réponses. Décochez **Enregistrer sur cet appareil** pour une conversation temporaire. Les pièces jointes, les transcriptions brutes et les brouillons sont exclus de la sauvegarde. Les réponses peuvent reprendre des informations sensibles.

Dans **Historique**, recherchez, reprenez, renommez ou supprimez un échange. Exportez une conversation en TXT ou choisissez **Sauvegarder tout** pour conserver une copie JSON avant de changer d’appareil ou d’adresse du site. **Restaurer** ignore les conversations déjà présentes. Effacer les données du navigateur supprime l’historique local.

Avant chaque envoi à Cloudflare, vérifiez les extraits et désactivez au besoin le contexte des deux derniers échanges en ligne. Le classeur reste local. Masquez les informations sensibles et protégez vos sauvegardes. Pour une installation locale, suivez les commandes ci-dessus depuis `trace/`. Le service d’IA en ligne est déployé séparément.
