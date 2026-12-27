# Trace · From operational data to an action plan

**[Open Trace in English](https://trace.nurturingravioli64.chatgpt.site/?lang=en) · [Ouvrir Trace en français](https://trace.nurturingravioli64.chatgpt.site/?lang=fr)**

Trace helps teams check their figures, test a decision and share an action plan. Bring a question, a screenshot or a table. The on-device tools work without an account.

## Trace 16.1 · Review a decision

[Try the workload example](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=pace&example=1) · [Start your own plan](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=pace)

**When does waiting become expensive?** A team starts with 120 tickets. It gets 26 more and closes 35 on day one, leaving 111. If daily intake returns to 20, the team needs capacity for 48 a day over the four remaining days. Choose **Try 48 / day**, then **Compare timelines**. Spend one more day at 30 and the minimum rises to 54 per day. Switching to 48 after that delay leaves 17 open. Move the slider again and check the new result.

The tracker recalculates from confirmed daily counts. The original commitment stays visible. Future intake is constant in the base case and extra working days assume continuing intake. The last observed intake is a separate sensitivity check. Saving on this device keeps the plan and the selected wait. The report and optional team check-in use the same delay. The AI preview shows aggregates only. Changing the delay clears a pending or previous suggestion. Trace calculates the action locally. The model supplies only a question to ask the team.

**Check an image in two stages.** Select **Double read** and **Also send the visual to AI**. Approve a resized screenshot for Gemma 4. Compare the on-device reading and Gemma’s transcription. Check the original even when the digits agree. Edit the text to keep, then analyse on device or preview the text for GPT-OSS 120B. The second model never receives the image. Each request requires a separate confirmation.

**Keep the calculation.** For a recognised text calculation you can keep the local result in the chat before transmission or when online inference fails. A local guard can reject numerical AI comments for recognised workload, group and missing-status calculations. It cannot verify every statement.

**Find an action.** Open **Explore** with the magnifying glass, Ctrl+K or ⌘K. Search for a task or connection such as “staffing”, “Excel” or “Notion”. Use the up and down keys to select a result, Enter to open it and Escape to close the search. On a phone, the bottom bar gives direct access to Home, Progress, Tools and the AI guide.

**Try it without a file.** On Home, choose **Review quality**, open **Auto AI**, select **On device**, then **Analyse**. You can also paste your own figures using this pattern.

```text
Is quality improving?
Simple cases: 38/40 then 135/150
Complex cases: 42/60 then 30/50
```

Use 2–20 disjoint groups, one per line. Give each group a name, the count and total before, then the count and total after. State whether you count successes or errors. For a general quality question, Trace assumes the numerator counts compliant cases. Check this assumption before using the result.

**Test the mix.** In this example, moving the slider shifts the share of simple cases from 40% to 75%. Their success rate stays at 90% and the rate for complex cases stays at 60%. The displayed overall result changes from 72% to 82.5%. The slider appears for two comparable groups with changing shares. Moving it sends nothing to either model and leaves the original report unchanged.

**Get a second opinion.** In a new analysis, open **Auto AI**, select **Double read** and choose **Analyse**. Review the text and calculation, then choose **Run both reads**. Gemma 4 writes a first answer. GPT-OSS 120B receives the same inputs, that answer and a review instruction. It checks unsupported claims and proposes a next step. Trace shows the second assessment above the first, or explains why only the first is available. The models can agree and still be wrong.

### Track progress

[See the quality review](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=impact&example=1) · [Compare your own figures](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=impact)

Did quality improve, or did the work get easier? In this example, overall success rose from 80% to 82.5% even though both groups performed worse. At the original mix the second period scores 72%. Changes within the groups account for −8 percentage points. Changes in group shares account for +10.5 points.

1. Open **Compare my results** and choose successes or errors. Enter counts for disjoint groups and keep the definition of a case consistent. Type, paste or import a table with **Group, Count before, Total before, Count after, Total after**. Excel needs a single worksheet with headers. CSV and TSV also accept data in this order without headers.
2. Review the observed rates and the second period recalculated with first-period weights. Trace identifies the largest adverse contribution, estimates the number of cases needed to regain that group’s previous rate and checks how many classifications could change the conclusion. These are arithmetic checks. They do not prove causation or statistical significance. If any group has no observations for one period, Trace withholds the adjusted comparison.
3. You can export the result, add it to a project, or review the figures before requesting a second opinion from GPT-OSS 120B. The optional AI review sends the question and grouped figures with labels replaced by G1, G2, etc. Group names, tracker name, action and raw file stay out of that request. An unusual count can still be sensitive.
4. Save the snapshot on this device to reuse the latest period as a baseline. To continue, choose **New snapshot** and enter **Group, Count after, Total after**. Local snapshots belong to this browser. Export before clearing site data. To work on another device, import a compatible Trace Excel review into a fresh comparison. The app reads the group names, metric direction and counts, then recomputes the rates. Actions and AI replies are not imported.

**Simulations** can also read a deadline in a sentence. Try the four-case example and change the maximum number of alerts to find the shortest acceptable response time for those cases.

### Get started

[Check a resolution target](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=decision) · [Search help](https://trace.nurturingravioli64.chatgpt.site/?lang=en&guide=help) · [Watch the eight tutorials](https://trace.nurturingravioli64.chatgpt.site/?lang=en&guide=all)

Choose **Plan workload** under the question box, open **Auto AI**, select **On device**, then **Analyse**. With 120 pending tickets, 20 new tickets and 30 handled each day, 70 would remain after five days. Increase the pace to 45 in the answer and check the new daily buffer. The forecast assumes steady daily flows. **Use these figures** prepares a new question. It does not change the original report.

The **AI guide** at the bottom right can help you choose from 15 paths. Try “I want to optimise a process”, then **Open tool**. You can refine the task to focus on errors or deadlines. The guide recognises when a supported screen, input or result is present. It only marks a problem solved when you say so. The tab remembers the tool and step. **Guide me** works locally. **Ask AI** sends the typed guide question and step instructions to Gemma 4 via Cloudflare, excluding other field values, files and chat history.

**Decision review** asks GPT-OSS 120B to test assumptions, raise an objection and say what evidence would change a recommendation. For recognised workload deadlines, Trace computes the last feasible and first infeasible pace. The AI selects a risk to investigate and can supply a qualitative question. If the risk selection is unusable, Trace labels the fallback advice. Review the content before sending. Download an answer directly as PDF, Excel, Word or PowerPoint, or open **Export answer** to customise the report.

For your own analysis, start with a question or attach a source. Leave **Auto AI** on. Trace shows the selected model and the reason below the question. Tap **Auto AI** to see alternatives directly in the page. Check the preview before sending, or select a specific [analysis mode](#choose-an-analysis). Find the full catalogue in [All tools](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=toolbox).

**Can we confirm 80% of cases were resolved?** The example starts with 100 open cases. A later report shows 78 resolutions among 95 records. Five cases are missing. The confirmed rate is 78%, and the upper bound is 83%. Try marking two of the missing cases as resolved and watch the verdict change. These assumptions stay separate from your work.

For your own data, open **Tools**, choose **Compare snapshots** and paste or import the two tables, oldest first. Check how the statuses are mapped. Set a target and open the uncertain cases to see which IDs need follow-up. The report includes the target and the verdict. The dashboard also accepts pasted tables. Import from the home page to check for blank cells, repeated rows and ambiguous headers. The local check shows its coverage when a large table is only partially inspected.

In the comparison, set a target. Trace shows how many cases would need to be confirmed as resolved or still open to settle the question. Moving the slider changes only the simulation. The observed result, AI summary and exports keep the actual counts.

Eight short videos use real screen captures of the French app. Follow along in either language, jump to any step, or read the steps without playing the video. The task pages keep the navigation in view. The optional dark theme uses black backgrounds. Search the bilingual help centre for terms like screenshot, Excel, Airtable or backup.

The [backup settings](https://trace.nurturingravioli64.chatgpt.site/?lang=en&account=1) include encrypted file transfer without an account. [Optional managed sign-in](docs/backup-login.md) for Google, email and text messages requires provider configuration. [Connections](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=connections) shows which methods are ready. Product icons are embedded locally, with source links in their modules. They identify compatible products and remain the property of their respective owners.

## Check the outcome

Open a project under **Projects** and choose **Add snapshot** twice, starting with the oldest. Under **Review outcomes**, every uniquely identified case open on day one stays in scope. With 12 resolutions, four open cases and two missing out of 18, the defensible range is 66.67–77.78%. A 75% target remains uncertain. A completed task does not prove a resolution time. Click an ID to see the source rows across all snapshots. Follow-up drafts for open and uncertain cases remain separate. Trace never sends them.

- In **Simulations**, test a new deadline, compare weighted indicators at a constant mix, check a target with missing outcomes or estimate staffing needs.
- **Documents** provides 14 editable templates with local drafts, Word files and Markdown for Notion. From a report, Word includes up to 50 rows and five columns. Keep Excel for the complete selection. Converting a report into an editable narrative omits the original data table.
- **Automations** offers a review time and time zone, daily or weekly reminders, threshold checks and calendar export. Confirm a Google Calendar event or import the ICS file. Calendar events are independent copies. A supported browser can also receive generic push notifications with Trace closed after you explicitly enable them for a project.
- **Account and backups** offers an encrypted file or an optional 10 MiB encrypted cloud snapshot for a signed-in visitor. Save and restore explicitly. Keep the passphrase safe. Restoring creates independent project copies and excludes sharing credentials.

## [Connections](https://trace.nurturingravioli64.chatgpt.site/?lang=en&view=connections)

| Source | What you need | Imported content |
| --- | --- | --- |
| [Notion](https://developers.notion.com/guides/authorization/overview) | A read-only internal integration with access to the page or database | Editable text excerpt or records from one data source |
| [Airtable](https://support.airtable.com/docs/creating-personal-access-tokens) | A token scoped to one base and `data.records:read` | All records of one table |
| Google Sheets | An already published CSV link containing `/d/e/` and `/pub` | Public worksheet |
| Trello | A board JSON export | Local conversion of cards, lists and due dates |

Open the selected source and review it before adding it. Notion also accepts an unzipped Markdown, text or CSV export without a token. You can append an excerpt to a project’s private procedure or attach it to the assistant. Notion and Airtable imports read the underlying source, including rows hidden by a filtered view. The limit is 1,000 records. The [read-only gateway](api/connect.mjs) forwards the token to its fixed provider for this request only. One-time tokens are discarded by default. Choose **Remember this source on this device** in the preview to save the reference and an encrypted manual token in this browser. Anyone using the same browser profile can reuse that access. Source credentials are excluded from backups. Removing a source stops future imports and keeps past snapshots. Grant the minimum permissions and revoke access at the provider. Never put tokens in the assistant or a URL. For private spreadsheets, import a local export. No changes are written back and sending content to an AI model is separate.

### From a source to a recurring review

1. Save a Google Sheets, Airtable or Notion table in its preview. Choose **Start tracking** to create a project with an initial snapshot. Review the date, ID, status column and status meanings. You can instead link one existing project with a baseline to a saved source.
2. Select manual, daily or every seven days and confirm automatic reads. Automatic checks run while the page is visible. A new snapshot is due after one or seven calendar days. Column, ID and status anomalies pause imports for review. No writes go back to the source.
3. In **Automations**, set a review time and time zone. To enable a background read, opt in to a browser reminder on that device and separately select source refresh. Delivery of the push wakes the service worker and checks whether a snapshot is due. A blocked push, suspended browser, revoked grant or offline device can delay a check until Trace reopens. Reauthorise background reads after changing the source link.
4. **Disable** stops a reminder. **Unlink** stops a project import. For a full access removal, remove the source and revoke the token or grant at its provider.

[OAuth setup](docs/oauth.md) is optional. Notion and Airtable login buttons require registered application clients and server secrets. Neither a visitor’s ChatGPT connectors nor the source repository provide these credentials.

## Run a recurring review with a team

In **Explore**, choose **New project** to start with a goal or a task, even without a file. To track cases over time, attach a table, open your project, and add dated snapshots in order. Map the stable case ID, status and optional deadline. Check the meaning of each status before saving. Trace keeps the mapped fields and source references in your browser. Open a report to inspect the rows behind a result. **Use in project brief** lets you review the text and choose suggested actions.

**Share** previews the project name, goal, brief, tasks and comments. Enabling sharing synchronises these fields and their future edits. Files, private reports, detailed snapshots and chat history stay outside the shared space. Check the brief and tasks for sensitive material first.

- Anyone holding the read-only link can read and export the shared report. The edit link also permits changes to the brief, tasks and comments. Names are self-reported. Assigning an owner does not send an invitation.
- Trace encrypts the shared content in the browser before storage. The link fragment carries the key and access token. Keep the entire link private. The active project checks for updates about every 12 seconds. Refresh if an edit conflicts with another change.
- Only the original browser can turn off all links under **Manage links**. The shared copy expires after 30 days without changes. Revocation and expiry leave previously saved copies and exports intact. Use individual links to revoke one guest at a time. Anyone who receives a copy of that link can use it. Chat-only JSON backups exclude projects. Export important work before clearing browser data.

## Follow a case across two snapshots

Choose **Compare snapshots** and import two spreadsheets, or a single workbook with two sheets. Assign Before and After, map the stable ID and status in each snapshot, then confirm what each status means. Optionally compare measures in the same unit, such as handling hours.

| Previous entry | Current entry | Trace result |
| --- | --- | --- |
| Closed | Open | Reopened |
| Open | Closed | Resolved |
| Open | Open | Still open |
| Present | Missing | Missing, requires a scope check |
| Missing | Open or closed | New open or new closed |
| Duplicate, blank ID or unclear transition | Any | Check data |

IDs retain leading zeroes when stored as text. Matching is case-sensitive and trims outer whitespace. A missing case never proves resolution. Source references use worksheet row numbers or CSV records, including the header. Each quoted multiline CSV record counts once. **Export and plan** lets the reviewer assign owners, due dates and statuses. The **Dashboard** groups any table by a chosen column and calculates counts, sums or means. Missing values are excluded from numeric aggregates and counted separately. Filtering report previews leaves the overall comparison intact.

## Create and share work

- **Create an Excel file** builds a budget, project schedule, recruitment tracker, KPI tracker, action plan or custom workbook. Try “Create a budget spreadsheet with 40 rows”. Templates open locally. Choose the chat option for a broader analysis.
- **Export** downloads a PDF report, a Word document, an editable XLSX workbook or a PPTX presentation from a reply, a conversation, a dashboard, a comparison or an investigation. Each carries a clickable Trace credit. Office files have native tables, and presentations include editable charts where appropriate.
- The PDF preserves the text of the conversation. PowerPoint uses excerpts of up to 12 recent exchanges. PDF and slides preview long tables and action lists. Open Excel for all selected records. In an investigation, metrics describe the entire check and the detail sheet respects current filters.
- **Attach** accepts PDFs up to 12 MiB. Select up to eight consecutive pages per excerpt. PDF.js extracts text locally and Tesseract reads scanned pages. Check the editable extract before attaching, especially table layout, numbers and reading order. Scans may require manual correction. The 14,000 character limit applies per excerpt. The AI request also has a total byte limit.

## Choose an analysis

| Mode | Best for | Processing |
| --- | --- | --- |
| Auto AI | A new chat with automatic model selection | Gemma 4 for included images or simple prompts. GPT-OSS 120B for detected calculations, constraints, longer texts or included conversation history |
| Double read | A second assessment of the first reply | Gemma 4 then GPT-OSS 120B. With an image, review the transcript before the second request |
| On device | Supported calculations, deadlines, group comparisons and workload | Your browser |
| Decision review | Challenge assumptions and find evidence that would change the decision | GPT-OSS 120B, text only |

**Try a calculation without a file.** Paste either example, open **Auto AI**, choose **On device** and select **Analyse**.

- “Team A had 2 errors out of 10. Team B had 3 errors out of 90. What is the overall error rate?” For distinct groups using the same definition, the [combined rate](dist/brief.mjs) is 5 errors in 100 cases, or **5%**.
- “Our team of 5 must process 800 cases by Friday. We receive 100 new requests per day. 4 working days, including new requests.” The [required pace](dist/capacity.mjs) is **60 cases per person per day**. This assumes all five people are available each day. Specify working days and whether new arrivals count.

**Read a screenshot.** Attach, drop or paste up to four PNG, JPEG or WebP images. [Tesseract.js](dist/ocr.mjs) reads French and English locally. Correct any errors, especially numbers and column boundaries. Select **Create a table** to inspect the proposed columns. For a chart, choose **Also send the visual to AI** to include one resized image with Gemma 4. Auto AI routes included images to Gemma 4. Decision review accepts text only. Double read can first transcribe a screenshot. Check the transcript before sending it.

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

The flag rate is the number of flagged cases divided by all conclusive in-scope cases. Exclusions and missing evidence have their own counts. Always review the source records before acting. Group filters affect the case list, CSV and workbook detail. Summary metrics cover the whole investigation.

The [rule engine](dist/engine.mjs) runs locally. A [bilingual classifier](training/README.md) suggests one of six checks or abstains. [Isolation Forest](dist/forest.mjs) ranks unusual combinations of values. Verify flagged records against the source before acting. A session supports up to 12 tables and 100,000 rows, with a 12 MiB limit per file. See the [import guide](docs/IMPORT.md).

## History and privacy

- **Saved on this device.** By default, Trace saves questions, calculations and replies in this browser’s IndexedDB. Uncheck **Keep this chat on this device** before starting a temporary conversation. The archive excludes original files, raw OCR transcripts and drafts. Saved answers may still include sensitive details.
- **History** lets you search, reopen, rename or delete conversations. Export one conversation as PDF, Word, XLSX, PPTX or TXT or choose **Back up all** to save a JSON archive. **Restore** skips existing IDs. Chat history stays in the current browser. Back up before clearing browser data or moving to a different address.
- **Online chat** asks for confirmation before sending. With text alone, one confirmation authorises both Double read requests. With a visual, confirm each step separately. Review the question, excerpts, calculations and optional recent context. You can turn off context, which includes parts of up to two previous online exchanges. The local group calculation uses G1, G2 and so on. Group names in the original question or excerpts can still be sent. Workbooks stay local. The AI Worker maintains a usage counter and does not store conversations. Both models share request limits and a daily budget. Masking is partial. Protect backups and check for sensitive content before sending.

## Reproduce the checks

The [screenshot workflow tests](tests/image-review.test.mjs) use synthetic inference adapters. The [delay tests](tests/pace-options.test.mjs) compare the closed-form calculation to daily simulation for 9,408 plans. The [20 bilingual synthetic cases](tests/analyst-eval.mjs) cover local arithmetic and clarification behaviour. Additional tests cover [grouped comparisons](tests/cohort-proof.test.mjs), [model selection](tests/second-read.test.mjs) and [second-read fallbacks](tests/reading.test.mjs). These checks do not measure language model quality, live performance or competitors.

From the `trace/` directory, use Node.js 20+, curl and Python 3. Run the four fetch commands once to retrieve verified dependencies. The hosted app already includes them. Use a virtual environment for the font and document validation tools.

```sh
python3 -m pip install fonttools==4.61.1 openpyxl pymupdf
node fetch-ocr.mjs
node fetch-pdfjs.mjs
node fetch-pdf.mjs
node fetch-pptx.mjs
node --test tests/*.test.mjs
node tests/analyst-eval.mjs --details
node tests/report-pdf.mjs /tmp/trace-pdf
python3 tests/check-pdf.py /tmp/trace-pdf
python3 tests/check_excel.py
node training/evaluate.mjs
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

Open [the local app](http://127.0.0.1:8080/). Local tools work without a cloud account. The separate [Cloudflare Worker](api/assistant.mjs) accepts only the production origin. To enable online analysis in another deployment, set your own origin and client endpoint and configure the Worker bindings `AI` (Workers AI), `BURST` (rate limit) and `LIMIT` (SQLite Durable Object class `DailyBudget`). Keep credentials out of the browser.

To host collaboration, deploy [the team Worker](api/team.mjs) separately. Bind `ROOMS` to the SQLite Durable Object class `TeamRoom` with an initial migration tag `v1` and `new_sqlite_classes = ["TeamRoom"]`. Production also uses a `BURST` rate limit of 120 requests per minute per IP. Set the exact HTTPS origin in the Worker and update `HOME`, `API` and the invitation origin in [the client](dist/team-transport.mjs) and [project view](dist/projects.mjs). Each shared document can hold up to 256 KiB before encryption.

Deploy [the read-only gateway](api/connect.mjs) with the `BURST` rate-limit binding, then configure the production origin and the client endpoint in [source-store.mjs](dist/source-store.mjs). No shared provider secrets are needed. The hosted [backup API](api/vault.mjs) requires a gateway that strips incoming identity headers and supplies a trusted user ID and email, and a private R2 binding named `BUCKET`. Never trust these headers from a direct public request. A standalone static copy supports encrypted file backups only.

The [notification Worker](api/reminders.mjs) and [time-zone helper](dist/calendar.mjs) deploy together as ES modules. Bind `ALARMS` to the SQLite Durable Object class `ReviewAlarm`, add a migration to create that class and set a per-IP `BURST` limiter. Configure your own production origin, endpoint and calendar links before hosting. The Worker stores an opaque browser subscription, its VAPID key and anonymous schedules. No names, case data or provider tokens go to this alarm service. The browser handles payload-free messages through [service-worker.mjs](dist/service-worker.mjs). No trace of an active subscription travels in a project backup. The registration expires after 90 days unless renewed.

See [OCR credits](dist/vendor/ocr/NOTICE.txt). The [training notes](training/README.md) include instructions for rebuilding the classifier. The fonts are bundled with their [Inter](dist/fonts/inter-license.txt) and [Fraunces](dist/fonts/fraunces-license.txt) licences.

## En français

### Trace 16.1 · Préparer une décision

[Essayer le suivi de charge](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=pace&example=1) · [Créer un plan](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=pace)

**Combien coûte une journée d’attente ?** Sur 120 tickets au départ, avec 26 arrivées et 35 clôtures le premier jour, il reste 111 tickets. Si les arrivées reviennent à 20 par jour, il faut en traiter 48 par jour pendant les quatre jours restants. Choisissez **Tester 48 / jour**, puis **Comparer les délais**. Une journée de plus à 30 impose ensuite une cadence de 54 par jour. Passer à 48 après cette attente laisserait 17 tickets ouverts.

Le suivi recalcule les projections après chaque relevé et conserve le plan initial. Les jours de retard supposent que les arrivées se poursuivent au même rythme. Trace teste séparément une répétition du dernier volume reçu. Le curseur détermine le report repris dans la sauvegarde locale, le bilan et la demande facultative de point d’équipe. Vérifiez les chiffres agrégés avant l’envoi. Modifier le report efface l’avis précédent. Trace calcule l’action sur l’appareil. Le modèle propose uniquement une question à poser à l’équipe.

**Vérifier une capture en deux temps.** Choisissez **Double lecture**, cochez **Joindre aussi le visuel à l’IA**, puis autorisez la lecture de la capture réduite par Gemma 4. Comparez les chiffres avec la lecture locale. Relisez les unités et les libellés, même si les chiffres concordent. Corrigez le texte et analysez-le sur cet appareil ou vérifiez l’aperçu avant un second envoi à GPT-OSS 120B. Ce dernier reçoit uniquement du texte.

**Conserver le calcul.** Pour un calcul reconnu dans le texte, gardez le résultat local avant tout envoi ou en cas d’indisponibilité de l’IA. Trace peut écarter un commentaire chiffré sur une charge, une comparaison par groupe ou des statuts manquants. Cette protection ne garantit pas la justesse de chaque phrase.

Trace aide les équipes à vérifier leurs chiffres, à tester une décision et à partager un plan d’action. Les outils locaux fonctionnent sans compte.

**Trouver une action.** Ouvrez **Explorer** avec la loupe, Ctrl+K ou ⌘K. Recherchez une tâche ou une connexion, par exemple « effectif », « Excel » ou « Notion ». Au clavier, utilisez les flèches haut et bas pour choisir, Entrée pour ouvrir et Échap pour fermer. Sur téléphone, la barre du bas donne accès à Accueil, Progrès, Outils et Guide IA.

**Essayer sans fichier.** Sur l’accueil, choisissez **Mesurer la qualité**, ouvrez **IA auto**, puis choisissez **En local** et **Analyser**. Vous pouvez aussi coller vos propres chiffres sur ce modèle.

```text
La qualité progresse-t-elle ?
Dossiers simples : 38/40 puis 135/150
Dossiers complexes : 42/60 puis 30/50
```

Prévoyez 2 à 20 groupes distincts, un par ligne. Pour chaque groupe, indiquez son nom et le nombre de cas sur le total avant, puis après. Précisez si vous comptez les réussites ou les erreurs. Pour une question générale sur la qualité, Trace suppose que le premier nombre indique les dossiers conformes. Vérifiez cette hypothèse.

**Testez la répartition.** Dans cet exemple, déplacez le curseur pour faire passer la part des dossiers simples de 40 % à 75 %. Les taux de réussite restent à 90 % pour les dossiers simples et à 60 % pour les complexes. Le taux simulé passe de 72 % à 82,5 %. Le curseur apparaît pour deux groupes comparables dont les proportions ont changé. Il fonctionne sur l’appareil, sans envoi à l’IA, et le bilan initial reste intact.

**Demander un second avis.** Dans une nouvelle analyse, ouvrez **IA auto**, choisissez **Double lecture**, puis **Analyser**. Vérifiez le texte et le calcul, puis cliquez sur **Lancer les deux lectures**. Gemma 4 rédige une première réponse. GPT-OSS 120B reçoit les mêmes éléments, cette réponse et une consigne de vérification. Il examine les affirmations sans preuve et propose une prochaine action. Trace affiche le second avis au-dessus du premier ou explique pourquoi il ne peut afficher que le premier. Même si les modèles s’accordent, ils peuvent se tromper.

### Mesurer les progrès

[Explorer le bilan qualité](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=impact&example=1) · [Utiliser vos chiffres](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=impact)

La qualité a-t-elle progressé ou a-t-on traité davantage de dossiers simples ? Dans l’exemple, le taux de réussite global passe de 80 % à 82,5 % alors qu’il recule dans les deux groupes. Avec la répartition initiale, il serait de 72 %. Le recul au sein des groupes représente −8 points et la variation de leur poids représente +10,5 points.

1. Ouvrez **Comparer mes résultats** puis choisissez les réussites ou les erreurs. Chaque dossier doit appartenir à un seul groupe et les critères doivent rester stables. Saisissez, collez ou importez les colonnes **Groupe, Cas avant, Total avant, Cas après, Total après**. Pour Excel, prévoyez une seule feuille avec ces titres. Le CSV et le TSV acceptent aussi les données sans titres dans cet ordre.
2. Vérifiez les taux observés et le taux ajusté à la répartition initiale. Trace identifie le groupe qui pèse le plus sur la dégradation, calcule combien de dossiers permettraient de retrouver son taux initial et vérifie combien de reclassements pourraient changer la conclusion. Cette comparaison ne prouve ni causalité ni significativité statistique. Si un groupe manque sur l’une des périodes, le calcul ajusté est suspendu.
3. Exportez le bilan, ajoutez-le à un projet ou examinez les chiffres avant de demander une contre-analyse à GPT-OSS 120B. Seuls la question et les chiffres regroupés sous des codes G1, G2, etc. sont envoyés pour cette analyse facultative. Les noms des groupes, le nom du suivi, l’action et le fichier initial restent exclus. Un effectif rare peut rester sensible.
4. Enregistrez le relevé sur cet appareil. Au prochain bilan, choisissez **Nouveau relevé** et indiquez **Groupe, Cas après, Total après**. Le résultat précédent sert de référence. Les relevés restent dans ce navigateur. Exportez-les avant d’effacer les données du site. Pour reprendre sur un autre appareil, importez un bilan Excel compatible de Trace dans une nouvelle comparaison. Trace reconnaît l’indicateur, reprend les noms des groupes et les chiffres, puis recalcule les taux. Les actions et les réponses IA ne sont pas importées.

Dans **Simulations**, collez une phrase contenant un délai. Essayez l’exemple à quatre dossiers puis faites varier le maximum d’alertes pour trouver le délai le plus court compatible avec ce plafond.

### Première utilisation

[Vérifier un objectif de résolution](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=decision) · [Aide et exemples](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&guide=help) · [Huit tutoriels vidéo](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&guide=all)

Sur l’accueil, choisissez **Planifier la charge**, ouvrez **IA auto**, puis choisissez **En local** et **Analyser**. Sur 120 tickets en attente, avec 20 arrivées et 30 traitements par jour, il en resterait 70 après cinq jours. Passez à 45 traitements par jour sous la réponse pour tester la marge. Le calcul suppose des rythmes constants. **Reprendre ces chiffres** prépare une nouvelle question sans modifier le résultat initial.

Le **Guide IA**, en bas à droite, accompagne 15 parcours. Essayez « Je veux optimiser un processus », puis choisissez **Ouvrir l’outil**. Vous pouvez aussi préciser que vous voulez réduire les erreurs ou revoir les délais. Le guide repère les étapes visibles dans Trace. Vous seul confirmez que le problème est résolu. L’onglet retient l’outil et le numéro d’étape. **Me guider** fonctionne en local. **Demander à l’IA** transmet la question du guide et l’étape à Gemma 4 sur Cloudflare, sans les autres champs, les fichiers ni l’historique.

**Contre-analyse** demande à GPT-OSS 120B d’identifier les hypothèses, une objection et la preuve qui pourrait faire changer la décision. Quand Trace reconnaît les volumes et le délai, le calcul local distingue le seuil acceptable de la première cadence insuffisante. L’IA choisit un risque à examiner et peut proposer une question qualitative. Si ce choix est inutilisable, Trace signale le recours au conseil local. Vérifiez le contenu avant envoi. Sous la réponse, téléchargez directement le PDF, le classeur Excel, le document Word ou la présentation PowerPoint. **Exporter la réponse** donne accès aux réglages avancés.

Pour votre propre analyse, posez une question ou joignez un fichier. Gardez **IA auto**. Trace affiche le modèle proposé et sa spécialité sous la question. Touchez ce bouton pour afficher les autres options directement dans la page. Vérifiez l’aperçu avant l’envoi ou choisissez vous-même le [mode d’analyse](#choisir-le-mode-danalyse). Retrouvez les autres fonctions dans [Tous les outils](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=toolbox).

**Peut-on confirmer que 80 % des dossiers ont été résolus ?** Sur 100 dossiers ouverts au départ, 95 figurent dans le dernier relevé et 78 sont résolus. Il en manque cinq. Le taux de résolution est donc compris entre 78 % et 83 %. Dans l’exemple fictif, marquez deux des dossiers absents comme résolus pour voir le verdict changer. Vos propres données restent séparées.

Pour vos fichiers, ouvrez **Outils** et choisissez **Comparer deux suivis**. Collez ou importez les deux tableaux du plus ancien au plus récent, puis vérifiez le sens des statuts. Modifiez l’objectif et affichez les dossiers à vérifier. L’objectif et le verdict sont repris dans le rapport. Le tableau de bord accepte aussi les données collées. Depuis l’accueil, l’import signale les cellules vides, les lignes répétées et les titres ambigus. Pour les gros tableaux, le nombre de lignes vérifiées est indiqué si le contrôle est partiel.

La comparaison précise combien de dossiers doivent être confirmés résolus ou encore ouverts pour trancher. Le curseur modifie uniquement le scénario. Les exports et la synthèse IA conservent les chiffres observés.

Les fiches d’aide expliquent chaque geste. Les huit vidéos utilisent des captures de la vraie interface en français. Cliquez sur une étape pour revoir le passage ou suivez les consignes écrites sans lancer la vidéo. Les écrans de travail gardent le menu à portée de main. Le thème sombre utilise un fond noir.

Ouvrez [Compte et sauvegardes](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&account=1) pour transférer un fichier chiffré sans compte. Les accès supplémentaires aux sauvegardes par Google, e-mail et SMS nécessitent une [configuration côté fournisseur](docs/backup-login.md). La page [Connexions](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=connections) distingue les méthodes disponibles de celles à activer.

[Confidentialité](https://trace.nurturingravioli64.chatgpt.site/privacy.html) · [Conditions d’utilisation](https://trace.nurturingravioli64.chatgpt.site/terms.html)

### Vérifier le résultat d’une action

Dans **Projets**, ajoutez deux relevés datés puis choisissez **Contrôler les résultats**. Trace conserve les identifiants uniques ouverts au départ, même après plusieurs absences. Cliquez sur un dossier pour retrouver ses lignes sources. Si 12 dossiers sur 18 sont résolus, quatre restent ouverts et deux sont absents, le taux de résolution se situe entre 66,67 % et 77,78 %. Impossible de confirmer un objectif de 75 %. Deux brouillons séparent les relances des demandes de vérification. Aucun message ne part automatiquement.

- Dans **Simulations**, testez un changement de délai, comparez un indicateur à répartition constante, vérifiez un objectif ou estimez une charge de travail.
- **Documents** propose 14 modèles modifiables et des brouillons locaux. L’export Word d’un bilan présente jusqu’à 50 lignes et cinq colonnes. Excel conserve la sélection complète. La transformation en document modifiable reprend le texte sans le tableau source. Markdown facilite la reprise dans Notion.
- **Automatisations** permet de choisir une heure et un fuseau horaire. Ajoutez le rendez-vous à Google Agenda ou importez le fichier ICS dans un calendrier compatible. Ces copies restent indépendantes de Trace.
- **Compte et sauvegardes** permet d’enregistrer un fichier chiffré ou une copie chiffrée de 10 Mo maximum sur le compte connecté. Conservez votre phrase secrète. La restauration crée des copies indépendantes des projets sans transférer les droits de partage.

### [Connexions](https://trace.nurturingravioli64.chatgpt.site/?lang=fr&view=connections)

Ouvrez une page ou une base Notion avec une intégration interne en lecture seule autorisée sur la source. Sans jeton, vous pouvez ouvrir un export Notion décompressé en Markdown, texte ou CSV. Ajoutez un extrait à la procédure privée du projet ou joignez-le au chat. Pour Airtable, limitez le jeton à la base et au droit `data.records:read`. La limite est de 1 000 enregistrements et les filtres de la vue ne restreignent pas la lecture. Le service de connexion de Trace sur Cloudflare transmet le jeton au fournisseur pour cette lecture. Le jeton reste temporaire par défaut. Si vous mémorisez une source, son jeton manuel est chiffré dans ce navigateur et exclu des sauvegardes. Une personne qui utilise le même profil peut réutiliser cet accès. Révoquez les accès chez le fournisseur. Gardez les jetons hors du chat et des URL.

Pour Google Sheets, utilisez un lien de publication CSV existant. Gardez les feuilles privées hors du Web public et importez un export local. Les tableaux Trello s’importent en JSON sur votre appareil. Vérifiez l’aperçu avant de joindre les données. L’envoi à l’IA reste une étape séparée.

### Programmer un suivi

1. Dans l’aperçu d’une table, choisissez **Mémoriser cette source sur l’appareil** puis **Créer un suivi**. Vérifiez la date, les colonnes et le sens des statuts. Vous pouvez aussi lier un projet qui possède un premier relevé.
2. Choisissez une actualisation manuelle, quotidienne ou tous les sept jours. Autorisez les lectures automatiques. Trace suspend les ajouts si les données changent de structure ou présentent des ambiguïtés.
3. Dans **Automatisations**, réglez le suivi puis activez un rappel par navigateur sur le projet. Si vous souhaitez une lecture à la réception du rappel, cochez l’option correspondante. Le navigateur doit pouvoir recevoir les notifications. En cas d’indisponibilité, Trace réessaie à la prochaine ouverture. L’abonnement expire après 90 jours sans renouvellement.
4. **Désactiver** coupe le rappel. **Détacher** arrête le suivi. Retirer la source conserve les relevés existants. Révoquez également les accès chez le fournisseur.

Les boutons de connexion OAuth dépendent de l’enregistrement de Trace auprès de chaque fournisseur. Les [instructions de configuration](docs/oauth.md) indiquent les adresses de retour et les secrets à renseigner sur le serveur.

### Choisir le mode d’analyse

- Le mode **IA auto** sélectionne Gemma 4 pour une image explicitement incluse ou une demande simple. Il privilégie GPT-OSS 120B pour les calculs et contraintes détectés, les textes longs ou les échanges précédents inclus.
- **Double lecture** sollicite Gemma 4, puis GPT-OSS 120B pour vérifier sa réponse. Avec une capture, corrigez la transcription avant la seconde requête. Chaque modèle consomme une part du quota partagé.
- **En local** effectue certains calculs dans le navigateur. Essayez « Équipe A, 2 erreurs sur 10. Équipe B, 3 erreurs sur 90. Quel est le taux global ? » Si les groupes sont distincts et les critères identiques, le taux pondéré est de **5 %**, soit 5 erreurs sur 100 dossiers.
- Pour **planifier la charge**, indiquez le nombre de jours travaillés et précisez si les nouvelles demandes sont incluses. Avec 800 dossiers et 100 arrivées par jour pendant 4 jours ouvrés, 5 personnes doivent traiter en moyenne **60 dossiers chacune par jour**, nouvelles demandes incluses.
- **Contre-analyse** demande à GPT-OSS 120B de tester les hypothèses d’une décision. Les deux modèles partagent un quota quotidien sur Cloudflare. GPT-OSS 120B en consomme davantage par requête.

### Organiser le suivi en équipe

Dans **Explorer**, choisissez **Nouveau projet** et ajoutez une première action, avec ou sans fichier. Pour suivre des dossiers dans le temps, joignez un tableau puis choisissez **Ajouter un relevé**. Commencez par le plus ancien. Vérifiez la date, les colonnes d’identifiant et de statut, l’échéance éventuelle et le sens des statuts. Le détail reste dans ce navigateur. Dans un bilan, **Utiliser dans la synthèse** permet de relire le texte et de sélectionner les actions à reprendre.

**Partager** affiche les éléments à vérifier avant d’activer la synchronisation du nom, de l’objectif, de la synthèse, des actions et des commentaires. Les fichiers, les relevés détaillés, les bilans privés et l’historique des conversations restent hors du partage. Vérifiez les informations reprises dans le texte et les actions.

- Toute personne ayant le lien **Lecture seule** peut consulter et exporter le bilan partagé. Le lien **Modification** permet aussi de modifier la synthèse, de gérer les actions et de commenter. Les noms sont déclaratifs. Attribuer une tâche ne déclenche aucun envoi.
- Le navigateur chiffre le contenu partagé avant l’envoi. Gardez les liens privés, ils contiennent la clé et le droit d’accès. Trace recherche les modifications toutes les 12 secondes environ lorsque le projet est actif. En cas de conflit, actualisez le projet avant de reprendre votre modification.
- Le navigateur qui a créé le partage conserve les droits de gestion. **Gérer les liens** permet de désactiver tous les liens ou un lien individuel. La copie en ligne expire après 30 jours sans modification. Les copies déjà enregistrées et les exports restent disponibles. La sauvegarde JSON des conversations exclut les projets. Exportez vos bilans importants avant d’effacer les données du navigateur.

### Suivre un dossier d’une semaine à l’autre

Dans **Comparer deux suivis**, importez deux fichiers ou un classeur à deux onglets. Choisissez le relevé précédent et le relevé actuel, puis confirmez les colonnes d’identifiant et de statut. Vérifiez les valeurs qui signifient « ouvert » et « clos ». Vous pouvez aussi comparer deux mesures exprimées dans la même unité.

Trace sépare les réouvertures, les résolutions et les dossiers encore ouverts. Un identifiant disparu ne prouve aucune résolution. Les doublons sont signalés et les numéros de ligne permettent de remonter aux sources. **Exporter et planifier** ouvre la liste des actions à compléter avec un responsable, une échéance et un état.

Dans **Tableau de bord**, choisissez une catégorie et un calcul. Le comptage, la somme et la moyenne sont calculés dans le navigateur. Les filtres de consultation laissent le bilan global intact.

### Documents et exports

**Créer un Excel** propose six modèles modifiables. Vous pouvez aussi saisir « Crée un fichier Excel de suivi budgétaire de 40 lignes ». Les classeurs et rapports sont produits sur cet appareil.

Une réponse, une conversation, un contrôle, un tableau de bord ou une comparaison peuvent être exportés en PDF, Word, Excel ou PowerPoint. Chaque format porte un lien cliquable vers Trace. PDF et PowerPoint présentent un aperçu des tableaux. Excel conserve la sélection complète. Les diapositives peuvent abréger les 12 derniers échanges.

Joignez un PDF de 12 Mo maximum. Sélectionnez de 1 à 8 pages par extrait. Relisez les chiffres et les textes détectés, en particulier sur les scans et les tableaux complexes. Chaque extrait accepte jusqu’à 14 000 caractères, dans la limite de taille totale de la demande à l’IA.

### Captures et tableaux

Joignez ou collez une capture PNG, JPEG ou WebP. Vérifiez le texte reconnu sur votre appareil, puis choisissez **Créer un tableau** pour contrôler les colonnes. Pour interpréter un graphique, cochez **Joindre aussi le visuel à l’IA**. En mode **IA auto**, Gemma 4 recevra une copie redimensionnée d’une seule image après confirmation. La double lecture permet une transcription par Gemma 4 avant analyse du texte validé. La contre-analyse et le mode local exploitent le texte de la capture.

Importez un classeur XLSX ou un tableau CSV ou TSV. Demandez « Quels comptes sont encore bloqués 48 heures après un recours accepté ? » Vérifiez les colonnes et ouvrez chaque alerte pour retrouver les lignes sources. Exportez la sélection en CSV ou le rapport complet en HTML ou en PDF.

### Historique et confidentialité

Par défaut, ce navigateur conserve les questions, les calculs et les réponses. Décochez **Enregistrer sur cet appareil** pour une conversation temporaire. Les pièces jointes, les transcriptions brutes et les brouillons sont exclus de la sauvegarde. Les réponses peuvent reprendre des informations sensibles.

Dans **Historique**, recherchez, reprenez, renommez ou supprimez un échange. Exportez une conversation en PDF, Word, Excel, PowerPoint ou TXT ou choisissez **Sauvegarder tout** pour conserver une copie JSON avant de changer d’appareil ou d’adresse du site. **Restaurer** ignore les conversations déjà présentes. Effacer les données du navigateur supprime l’historique local.

Avec du texte seul, une confirmation autorise les deux envois de la double lecture. Avec un visuel, chaque envoi demande une confirmation distincte. Dans les données envoyées pour la comparaison, le calcul local numérote les groupes G1, G2, etc. Les noms figurant dans la question ou les extraits peuvent toutefois être transmis. Relisez ces éléments et désactivez au besoin le contexte des deux derniers échanges en ligne. Le classeur reste local. Le masquage automatique est partiel. Retirez les informations sensibles et protégez vos sauvegardes. Pour une installation locale, suivez les commandes ci-dessus depuis `trace/`. Le service d’IA en ligne est déployé séparément.
