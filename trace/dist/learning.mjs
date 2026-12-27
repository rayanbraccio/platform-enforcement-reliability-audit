import {calc} from './context.mjs'
import {guideInfo} from './guides.mjs'

// The help centre reads its own catalogue only. It never searches the workspace.
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const promptFor=(t,n)=>t(
 `Nous avons 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit ${n}. Combien de jours faut-il ?`,
 `We have 120 tickets pending, we handle 30 and receive ${n} per day. How many days will it take?`)
export function learningTopics(t){
 const sections=[]
 const group=(fr,en)=>sections.push({name:t(fr,en),items:[]})
 const topic=(film,tags,fr,en,link)=>{const [title,...steps]=t(fr,en),section=sections.at(-1)
  section.items.push({title,steps,film,link,index:clean([section.name,title,...steps,tags].join(' '))})
 }
 group('Débuter','Start here')
 topic('home','exemple prompt question sans fichier no file chat start',
  ['Que puis-je demander sans fichier ?','Sur l’accueil, écrivez votre situation, quelques chiffres et le résultat attendu.',`Essayez « ${promptFor(t,20)} »`,'Ouvrez « IA auto », choisissez « En local », puis « Analyser ». Le stock baisse de 10 tickets par jour. À ce rythme, il faut 12 jours.'],
  ['What can I ask without a file?','On the home page, describe the situation, give a few numbers and say what you need.',`Try “${promptFor(t,20)}”`,'Open Auto AI, choose On device, then select Analyse. The queue shrinks by 10 tickets a day. At that rate it takes 12 days.'])
 topic('setup','excel xlsx csv tsv copier coller spreadsheet tableau import',
  ['Comment importer mon premier tableau ?','Donnez un nom à chaque colonne sur la première ligne. Gardez une ligne par dossier.','Sur l’accueil, choisissez « Joindre » pour ouvrir un fichier Excel ou CSV. Vous pouvez aussi copier les cellules avec les titres, choisir « Coller un tableau » puis « Ajouter le tableau ».','Pour poser une question, choisissez « Analyser les chiffres avec l’IA ». Pour repérer des retards précis, choisissez « Délais dépassés » dans « Contrôle à effectuer ».'],
  ['How do I import a spreadsheet?','Put the column names in the first row. Keep one row per case.','On the home page, choose Attach to open an Excel or CSV file. Or copy cells including their headings, choose Paste a table and then Add table.','To ask a question, choose Analyse figures with AI. To find specific late cases, select Missed deadlines under Check to run.'])
 topic('','ia modèle intelligence artificielle mode aide contre-analyse décision épreuve objections critic challenge decision review model auto',
  ['Quel mode d’analyse choisir ?',
   'Gardez « IA auto » et cliquez sur « Analyser ». Trace choisit Gemma 4 pour une synthèse simple ou une image que vous décidez d’envoyer, et GPT-OSS 120B pour les calculs, les arbitrages, les textes longs ou les questions de suivi.',
   'Pour changer de mode, ouvrez « IA auto » à côté d’« Analyser ». Choisissez « En local » pour un calcul simple sur votre appareil ou « Contre-analyse » pour demander à GPT-OSS 120B ce qui pourrait remettre votre décision en cause.',
   'Pour vérifier une réponse, choisissez « Double lecture ». Après votre accord, Gemma 4 analyse le texte, puis GPT-OSS 120B vérifie sa réponse à partir des mêmes données. Relisez les deux avis avant de décider.'],
  ['Which analysis mode should I use?',
   'Keep Auto AI and select Analyse. Trace picks Gemma 4 for a simple summary or an image you choose to send, and GPT-OSS 120B for calculations, trade-offs, long texts or follow-up questions.',
   'To switch modes, select Auto AI next to Analyse. Choose On device for a simple calculation on your device or Decision review to ask GPT-OSS 120B what might change your decision.',
   'To check an answer, choose Double read. Once you approve, Gemma 4 analyses the text and GPT-OSS 120B checks its reply against the same data. Read both assessments before deciding.'])
 topic('','ocr screenshot capture image jpg png photo',
  ['Comment lire une capture d’écran ?','Recadrez la zone utile et masquez les informations privées. Choisissez « Joindre ». Vous pouvez ajouter jusqu’à 4 images de 12 Mo chacune.','Attendez la lecture du texte et corrigez les erreurs, surtout dans les chiffres.','Pour un graphique, cochez « Joindre aussi le visuel à l’IA » en mode « IA auto ». En « Double lecture », confirmez l’envoi à Gemma 4, comparez les chiffres, puis corrigez le texte avant de le transmettre à GPT-OSS 120B.'],
  ['How can I read a screenshot?','Crop the image and hide private details. Choose Attach. You can add up to 4 images of 12 MB each.','Wait for the text to appear and correct any mistakes, especially in numbers.','For a chart, choose Auto AI and select Also send the visual to AI. In Double read, approve the image for Gemma 4, compare the figures and edit the transcript before sending it to GPT-OSS 120B.'])
 topic('','objectif cible KPI simulation taux',
  ['Puis-je tester un objectif sans tableau ?','Dans « Simulations », ouvrez « Tester un objectif ». Indiquez 100 dossiers au total, dont 76 favorables et 8 inconnus.','Fixez l’objectif à 80 % et choisissez « Simuler ».','Entre 76 et 84 dossiers pourraient être favorables. Pour atteindre 80 %, il faut au moins 4 résultats favorables parmi les 8 encore inconnus.'],
  ['Can I check a target without a table?','In Simulations, choose Check a target. Enter 100 total cases, including 76 confirmed positive and 8 unknown.','Set the target to 80% and select Run simulation.','Between 76 and 84 cases could be positive. To reach 80%, at least 4 of the 8 unknown cases need to be positive.'])
 topic('simulation','capacité disponible planifier charge par personne jour staffing simulation',
  ['Combien de dossiers restera-t-il vendredi ?','Dans « Simulations », choisissez « Planifier une charge ». Saisissez le nombre de dossiers en attente et les arrivées par jour.','Renseignez l’effectif, les jours travaillés et la capacité par personne et par jour. Choisissez « Simuler ».','Comparez le volume restant à votre objectif. Modifiez l’effectif pour essayer une autre organisation.'],
  ['How many cases will still be open on Friday?','In Simulations, choose the workload planning card. Enter the open cases and daily arrivals.','Enter the team size, working days and cases per person per day. Select Simulate.','Compare the remaining cases with your target. Change the team size to try another plan.'])
 topic('','suivi de charge rythme quotidien stock journal charge daily throughput workload',
  ['Comment savoir si le plan tient après une journée ?','Dans Tous les outils, ouvrez Suivi de charge et choisissez Essayer un exemple. Le plan prévoit de traiter 44 tickets par jour.','Le premier jour, 26 tickets arrivent et 35 sont traités. Il en reste 111. Cliquez sur « Tester 48 / jour » pour voir comment finir à temps si les arrivées reviennent à 20 par jour.','Dans « Comparer les délais », déplacez le curseur pour mesurer l’effet d’un report. Ajoutez ensuite les chiffres réels du deuxième jour. Enregistrez sur cet appareil pour reprendre le suivi. L’avis de l’IA reste facultatif.'],
  ['Are we on track after the first day?','In All tools, open Workload tracking and choose Try an example. The plan is to close 44 tickets a day.','On day one, 26 tickets came in and 35 were closed. That leaves 111. Select Try 48 / day to see how to finish on time if daily arrivals return to 20.','In Compare timelines, move the slider to test a delay. Enter actual counts for the second day. Save on this device to resume later. AI review is optional.'])
 topic('','guide ia bot processus assistant personnalise aide optimise guidance',
  ['Comment trouver le bon outil avec le guide IA ?','Cliquez sur « Guide IA » en bas à droite. Essayez « Je veux optimiser un processus », puis choisissez « Ouvrir l’outil ».','Le guide suit les étapes visibles de la tâche. Rouvrez-le pour voir la suite et confirmez vous-même la résolution. Fermer l’onglet met fin au guidage.','« Me guider » fonctionne localement. « Demander à l’IA » envoie la question saisie dans le guide et l’étape à Cloudflare. N’y inscrivez aucune information confidentielle.'],
  ['How do I find the right tool with the AI guide?','Choose AI guide in the bottom right. Try “I want to optimise a process”, then Open tool.','Reopen the guide as you go to see progress. You decide when your goal is achieved. The guide resets when the tab closes.','Guide me works locally. Ask AI sends the typed question and guide step to Cloudflare. Keep confidential information out of your question.'])
 topic('','pdf lecture extrait scan texte ocr page',
  ['Comment lire un PDF scanné ?','Choisissez « Joindre » et sélectionnez un PDF de 12 Mo maximum. Précisez la première et la dernière page, jusqu’à 8 pages consécutives par extrait.','Choisissez « Extraire le texte ». Si le résultat est incomplet, cochez « Lire chaque page comme une image » puis relancez l’extraction.','Relisez les chiffres et retirez les passages confidentiels. Choisissez « Joindre cet extrait » pour ajouter le texte à votre question.'],
  ['How do I read a scanned PDF?','Choose Attach and select one PDF up to 12 MB. Set the first and last pages, up to 8 consecutive pages per excerpt.','Choose Extract text. If parts are missing, select Read every page as an image and extract the text again.','Check the numbers and remove private passages. Choose Attach excerpt to add the text to your question.'])
 group('Tableaux','Tables')
 topic('','impact suivi progrès mesurer groupes taux avant après répartition constante progression case mix track progress groups rates tracking changes',
  ['Comment mesurer les progrès de mon équipe ?',
   'Dans « Mesurer les progrès », choisissez « Réussites » ou « Erreurs ». Saisissez des nombres de cas par groupe. Pour Excel, utilisez les en-têtes Groupe, Cas avant, Total avant, Cas après, Total après. Vous pouvez aussi rouvrir le bilan Excel de Trace. Trace relit les groupes et les nombres, puis recalcule les taux.',
   'Dans l’exemple, le taux passe de 80 % à 82,5 %. Avec la même proportion de dossiers simples qu’avant, il tombe à 72 %. Le bilan ne prouve pas la cause du changement.',
   '« Garder ce relevé » enregistre vos chiffres sur cet appareil. Avec « Nouveau relevé », les chiffres de la dernière période passent dans « Avant ». La contre-analyse IA est facultative. Vérifiez les chiffres et les groupes renommés avant tout envoi.'],
  ['How do I track progress for my team?',
   'In Track progress, choose Successes or Errors. Enter case counts for each group. Excel files require column headers. Use Group, Count before, Total before, Count after, Total after. You can also open a Trace Excel review to recalculate the rates from its group labels and counts.',
   'In the example, the rate rises from 80% to 82.5%. With the original proportion of simple cases, it falls to 72%. This comparison cannot prove what caused the change.',
   'Save snapshot stores your figures on this device. New snapshot uses the latest counts and totals as the baseline. The AI review is optional. Check the figures and relabelled groups before sending.'],
  {action:'impact',label:t('Mesurer les progrès','Track progress')})
 topic('','suivi comparer deux exports avant apres resolution objectif incertains snapshots target missing',
  ['Comment comparer deux suivis ?','Dans « Outils », choisissez « Comparer deux suivis ». Importez ou collez le premier tableau, puis le plus récent. Chacun doit contenir un identifiant et un statut par dossier.','Vérifiez les colonnes et le sens des statuts. Choisissez « Comparer les dossiers », puis ajustez l’objectif en pourcentage.','Si le taux va de 78 à 83 %, un objectif de 80 % reste incertain. « Voir les dossiers à vérifier » isole les cas qui peuvent changer la conclusion.'],
  ['How do I compare two snapshots?','In Tools, choose Compare snapshots. Upload or paste the earlier table, then the later one. Both need an ID and a status for each case.','Check the columns and status meanings. Choose Compare cases, then adjust the percentage target.','A range of 78% to 83% leaves an 80% target unconfirmed. Select Show uncertain cases to isolate the records that could change the outcome.'])
 topic('','tableau de bord dashboard regrouper indicateur somme moyenne catégorie average sum',
  ['Comment créer un tableau de bord ?','Dans « Outils », choisissez « Tableau de bord ». Importez un fichier ou collez vos cellules avec les en-têtes.','Dans « Regrouper par », choisissez par exemple l’équipe. Vous voyez le nombre de lignes par équipe.','Pour calculer une moyenne, sélectionnez une colonne de chiffres dans « Indicateur », puis « Moyenne » dans « Calcul ».'],
  ['How do I create a dashboard?','In Tools, choose Dashboard. Import a file or paste cells including column headers.','Under Group by, choose a column such as Team. The chart shows the number of rows for each team.','To see an average, select a numeric column under Metric, then choose Mean under Calculation.'])
 topic('','qualité cellule vide doublon vérification locale ligne répétée qualité quality missing blank duplicate',
  ['Que signifie la vérification locale ?','En important un tableau depuis l’accueil, vous voyez si des cellules sont vides, des lignes identiques ou des titres ambigus.','C5 désigne la colonne C, ligne 5. Vérifiez la source avant de corriger une valeur. Une ligne répétée peut être légitime.','Pour les grands tableaux, Trace précise combien de lignes ont été vérifiées si le contrôle est partiel.'],
  ['What does the local check mean?','Import a table from the home page to check for empty cells, identical rows and ambiguous headers.','C5 means column C, row 5. Check the source before changing any value. A repeated row can be valid.','For large tables, Trace shows how many rows were checked if the scan was partial.'])
 topic('setup','retards sla limite seuil retard delay deadline controle',
  ['Comment repérer les dossiers en retard ?','Après l’import, choisissez « Délais dépassés » sous « Contrôle à effectuer ». Entrez 24 dans « Seuil en heures ».','Dans « Associer les colonnes », choisissez la référence du dossier pour « Identifiant » et le nombre d’heures pour « Durée en heures ».','Choisissez « Lancer l’analyse ». Une durée de 32 h dépasse le seuil. Une durée de 24 h reste dans le délai.'],
  ['How do I find late cases?','After importing a table, select Missed deadlines under Check to run. Enter 24 in Threshold in hours.','Under Map columns, match ID to the case reference and Duration in hours to the number of hours.','Choose Run analysis. A duration of 32 hours exceeds the limit. A duration of 24 hours is still on time.'])
 topic('','erreur error manquant missing no match identifiants association colonnes',
  ['Pourquoi certaines lignes manquent-elles ?','Vérifiez que la table principale contient bien les dossiers à étudier. Une référence vide empêche de reconnaître un dossier.','Si vous ajoutez une autre table, associez les colonnes qui portent la même référence. « A02 » et « A2 » sont deux références différentes.','Plusieurs lignes portant le même identifiant peuvent former un seul dossier. Utilisez le contrôle « Doublons » pour repérer les répétitions.'],
  ['Why are rows missing?','Check that the primary table contains the cases you want to review. A blank reference prevents a match.','If you add another table, match columns containing the same reference. “A02” and “A2” are different IDs.','Several rows with the same ID can form one case. Use the Duplicates check to find repeated rows.'])
 topic('results','flag filtre alerte inconnu resultat anomalie',
  ['Que signifie « Indéterminés » ?','Il manque une information fiable pour conclure. Ouvrez la ligne et consultez « Lignes sources ». Vérifiez les dates, les unités et les champs vides.','Les dossiers « À examiner » ont déclenché une alerte. Vérifiez le motif avant de retenir ou d’écarter chaque dossier.','Le taux d’alerte porte uniquement sur les dossiers évaluables. Les dossiers indéterminés et hors périmètre en sont exclus.'],
  ['What does Inconclusive mean?','Trace needs more reliable information to decide. Open the row and check Source records. Look for wrong dates, units and missing values.','Flagged cases have triggered an alert. Check the reason before keeping or dismissing each case.','The flag rate only covers cases that could be evaluated. Inconclusive and out-of-scope cases are excluded.'])
 topic('results','télécharger exporter export xlsx docx pptx pdf excel word powerpoint download',
  ['Comment télécharger un PDF ou un fichier Excel ?','Dans les résultats, choisissez « Tous les dossiers » ou filtrez le tableau, par exemple sur « À examiner ».','Cliquez sur « Exporter ». Vérifiez le titre et le plan d’action. Les indicateurs restent globaux, même après un filtre.','Choisissez PDF pour la synthèse, Excel pour toutes les lignes filtrées, Word pour réécrire le texte ou PowerPoint pour le présenter.'],
  ['How do I download a PDF or Excel file?','In the results, select All cases or apply a filter such as Flagged.','Choose Export. Check the title and action plan. The summary metrics still cover all cases, even with a filter.','Select PDF for a summary, Excel for all filtered rows, Word to edit the text or PowerPoint to present it.'])
 topic('','xls xlsx csv tsv excel taille limite erreur import failed error size',
  ['Mon tableau ne s’ouvre pas. Que faire ?','Vérifiez le format. Trace lit les fichiers .xlsx, .csv et .tsv. Si vous avez un ancien fichier .xls, ouvrez-le dans votre tableur et enregistrez une copie en .xlsx.','Pour un classeur volumineux, exportez uniquement la feuille utile en CSV. Visez moins de 12 Mo et 128 colonnes au maximum.','Une session accepte jusqu’à 12 tableaux et 100 000 lignes en tout. Pour un petit extrait, utilisez « Coller un tableau » avec les titres de colonnes.'],
  ['My spreadsheet will not open. What should I do?','Check the format. Trace reads .xlsx, .csv and .tsv files. If you have an older .xls file, open it in a spreadsheet app and save a copy as .xlsx.','For a large workbook, export only the sheet you need as CSV. Aim for under 12 MB and no more than 128 columns.','A session accepts up to 12 tables and 100,000 rows in total. For a small extract, use Paste a table and include column headings.'])
 group('Connexions','Connections')
 topic('connections','jeton token accès connexion export importer Notion',
  ['Comment lire une page Notion sans jeton ?','Dans Notion, exportez la page en Markdown et CSV. Décompressez l’archive.','Dans « Connexions », choisissez « Lire depuis Notion », puis « Ouvrir un export Notion sans jeton ». Sélectionnez un fichier .md, .txt ou .csv.','Pour un accès direct par jeton, autorisez la lecture de la page dans Notion. Un filtre de vue ne limite pas la lecture de la base.'],
  ['How do I read a Notion page without a token?','In Notion, export the page as Markdown and CSV. Unzip the archive.','In Connections, choose Read from Notion, then Open a Notion export without a token. Select a .md, .txt or .csv file.','For direct access with a token, grant read access to that page in Notion. A view filter does not restrict database reads.'])
 topic('','oauth API token clé jeton lien url Airtable',
  ['Comment ouvrir une table Airtable ?','Dans « Connexions », sélectionnez « Lire depuis Airtable ». Si un jeton est demandé, suivez le lien « Gérer les accès sur Airtable ».','Limitez le jeton à la base voulue et au droit de lecture data.records:read. Saisissez-le uniquement dans « Jeton de lecture ».','Ajoutez le lien de la table et choisissez « Afficher l’aperçu ». La lecture peut inclure les lignes cachées par un filtre. Pour limiter les données, importez un fichier CSV préparé à part.'],
  ['How do I open an Airtable table?','In Connections, select Read from Airtable. If a token is required, follow Manage access in Airtable.','Restrict it to the relevant base with data.records:read permission only. Enter it only in Read token.','Add the table link and choose Show preview. Reads can include rows hidden by a filter. To limit the data, import a separate CSV containing only the rows you need.'])
 topic('','google sheets lien refusé accès denied permission privé',
  ['Pourquoi mon lien Google Sheets est-il refusé ?','« Coller un lien publié » attend le lien CSV d’une feuille déjà publiée. Il contient « /d/e/ » puis « /pub ». Un simple lien de partage ne convient pas.','Pour une feuille privée, gardez-la privée. Téléchargez-la au format Excel ou CSV puis choisissez « Importer un fichier privé » dans « Connexions ».'],
  ['Why is my Google Sheets link rejected?','Paste a published link needs the CSV link of an already published sheet. It includes “/d/e/” and “/pub”. A standard sharing link will not work.','Keep private sheets private. Download the data as Excel or CSV and choose Import a private file in Connections.'])
 topic('','trello board json cartes',
  ['Comment retrouver mes cartes Trello ?','Exportez le tableau Trello au format JSON.','Dans « Connexions », sur la carte Trello, choisissez « Choisir un fichier JSON ». Ouvrez le fichier .json puis affichez l’aperçu.','Cet export est une copie locale. Pour voir les changements récents, importez un nouvel export.'],
  ['How do I review Trello cards?','Export the Trello board as JSON.','In Connections, select Choose JSON file on the Trello card. Open the .json file and show the preview.','This is a local copy. Import a fresh export to see new changes.'])
 group('Équipe','Team')
 topic('projects','projet agenda relevé comparer suivi history snapshot',
  ['Comment suivre les mêmes dossiers chaque semaine ?','Choisissez « Nouveau projet », donnez-lui un nom puis sélectionnez « Créer le projet ».','Choisissez « Ajouter un relevé ». Vérifiez la date, la référence de chaque dossier et les statuts qui signifient ouvert ou clos. Enregistrez le relevé.','La semaine suivante, ajoutez un second relevé avec les mêmes références. Un dossier absent du nouveau tableau ne prouve pas sa résolution.'],
  ['How do I track the same cases each week?','Select New project, enter a name and choose Create project.','Select Add snapshot. Review the date, case IDs and which statuses mean open or closed. Save the snapshot.','Next week, add a second snapshot with the same IDs. A case missing from the new table does not prove it was resolved.'])
 topic('','collaboration invitation lien inviter partage share',
  ['Que verront mes collègues si je partage un projet ?','Dans le projet, ouvrez « Partager ». Relisez le nom, l’objectif, la synthèse, les actions et les commentaires. Les relevés détaillés restent privés.','Choisissez « Activer le partage » puis copiez le lien « Lecture seule » pour une simple consultation. Donnez le lien de modification uniquement aux personnes qui doivent intervenir.','Toute personne disposant du lien peut l’utiliser. Le partage expire après 30 jours sans modification.'],
  ['What will colleagues see in a shared project?','Open Share in the project. Review the name, goal, brief, tasks and comments. Detailed snapshots stay private.','Choose Enable sharing and copy the View only link for readers. Give the editor link only to people who need to make changes.','Anyone with the link can use it. Sharing expires after 30 days without changes.'])
 topic('documents','compte rendu document word brouillon notes meeting minutes',
  ['Comment transformer mes notes en compte rendu ?','Dans « Documents », choisissez « Compte rendu de réunion ». Collez vos notes dans « Notes ou transcription ».','Séparez les décisions des actions, une par ligne. Choisissez « Ajouter au document », puis vérifiez les rubriques et les responsables.','Cliquez sur « Enregistrer » pour garder un brouillon dans ce navigateur et sur « Word » pour obtenir un fichier modifiable.'],
  ['How do I turn notes into meeting minutes?','In Documents, choose Meeting minutes. Paste your notes in Notes or transcript.','Keep decisions and actions on separate lines. Choose Add to document and check the sections and owners.','Select Save to keep a draft in this browser and Word for an editable file.'])
 topic('routines','planifier agenda automatisations calendrier rappel notification reminder',
  ['Comment programmer un rappel ?','Dans « Automatisations », choisissez « Régler le suivi » sur un projet existant.','Choisissez la fréquence, la date de départ, l’heure et le fuseau horaire. Vérifiez le prochain rappel puis enregistrez.','Pour l’ajouter à votre agenda, choisissez « Ajouter au calendrier ». Téléchargez le fichier .ics puis importez-le dans votre agenda.'],
  ['How do I schedule a reminder?','In Automations, choose Edit review on an existing project.','Set the frequency, first date, time and time zone. Check the next reminder and save.','To put it in your calendar, choose Add to calendar. Download the .ics file and import it into your calendar.'])
 group('Données et IA','Data and AI')
 topic('','historique history retrouver chat données export json sauvegarde copie restore',
  ['Où retrouver mes conversations ?','Laissez « Enregistrer sur cet appareil » coché. Ouvrez « Historique » dans le même profil de navigateur et cherchez un mot de la conversation.','Avant de changer d’appareil ou de vider le navigateur, utilisez « Sauvegarder tout ». Gardez le fichier JSON en lieu sûr. Dans le nouvel historique, choisissez « Restaurer ».','Les fichiers et les transcriptions brutes ne sont pas inclus. Les réponses peuvent reprendre des données privées. Conservez les originaux séparément.'],
  ['Where are my conversations?','Leave Keep this chat on this device checked. Open History in the same browser profile and search for a word from the conversation.','Before switching devices or clearing browser data, choose Back up all. Keep the JSON file safe. On the new device, choose Restore in History.','Files and raw transcripts are excluded. Replies may contain private details. Keep original files separately.'])
 topic('','connexion compte inscription login Google ChatGPT Gemini Claude SMS e-mail téléphone',
  ['Comment me connecter à Trace ?','Vous pouvez travailler sans compte. Pour sauvegarder en ligne, ouvrez « Connexions » et choisissez une méthode active dans « Accès aux sauvegardes ».','La mention « Non activé » signifie que cette méthode directe est indisponible. Avec ChatGPT, choisissez une des options proposées pour votre compte.','Pour Gmail ou Gemini, utilisez votre compte Google. Claude ne sert pas à vous identifier dans Trace. Pour restaurer une sauvegarde, reprenez le même compte et le même mode de connexion.'],
  ['How do I sign in to Trace?','You can work without an account. For online backups, open Connections and choose an active sign-in method under backup access.','Not enabled means that direct sign-in method is unavailable. With ChatGPT, choose a method offered for your account.','For Gmail or Gemini, use your Google account. Claude is not a Trace sign-in provider. Use the same account and sign-in method to restore a backup.'])
 topic('','sauvegarde restaurer connexion compte téléphone Google Gmail Gemini ChatGPT e-mail email mot de passe login password backups SMS',
  ['Comment changer d’appareil sans perdre mon travail ?','Ouvrez « Compte et sauvegardes » avec l’icône du profil. Dans « Fichier chiffré », choisissez « Télécharger ». Gardez la phrase secrète séparément.','Transférez le fichier .trace sur l’autre appareil. Choisissez « Restaurer un fichier », saisissez la phrase et vérifiez le contenu avant de confirmer.','Pour le stockage en ligne, sauvegardez manuellement et reconnectez-vous avec le même compte. Une sauvegarde via ChatGPT est distincte d’une sauvegarde via Google en direct, même avec la même adresse. Gardez les fichiers originaux.'],
  ['How do I move my work to another device?','Open Account and backups using the profile icon. Choose Download under Encrypted file. Keep the passphrase separately.','Move the .trace file to your other device. Choose Restore file, enter the passphrase and review the contents before confirming.','For online storage, back up manually and use the same account on both devices. Your ChatGPT and direct Google backups are separate even if you use the same email. Keep your original files.'])
 topic('','confidentialité sécurité vie privée local en ligne anonymiser cloudflare privacy',
  ['Quelles données quittent mon appareil ?','Pour les calculs simples, utilisez « En local ». Les contrôles de tableaux importés et la lecture du texte des images se font aussi sur cet appareil.','En mode IA, « Analyser » affiche un aperçu avant l’envoi à Cloudflare. Vérifiez le texte, les chiffres, les échanges récents et toute image jointe. Retirez les éléments sensibles, même si le masquage est activé.','Les sources en ligne, le partage et les sauvegardes de compte nécessitent aussi des échanges avec un serveur. Consultez « Confidentialité » pour les détails.'],
  ['What leaves my device?','Choose On device for simple calculations. Imported table checks and text extraction from images also run locally.','In AI mode, Analyse shows a preview before sending data to Cloudflare. Check the text, numbers, recent messages and any image. Remove sensitive details even when masking is enabled.','Online sources, sharing and account backups also use a server. See Privacy for details.'])
 topic('','erreur quota indisponible bug IA connection offline error AI',
  ['L’IA ne répond pas. Que faire ?','Si Trace indique trop de demandes, attendez une minute. Si le quota quotidien est atteint, revenez le lendemain.','En attendant, utilisez « En local » pour les calculs simples ou choisissez un contrôle dans votre tableau. Le mode local ne traite pas toutes les questions.','Comparez toujours les chiffres d’une réponse aux données de départ avant de prendre une décision.'],
  ['AI is unavailable. What can I do?','If Trace reports too many requests, wait a minute. If you have reached the daily limit, try again the next day.','In the meantime, choose On device for simple calculations or run a table check. Local mode supports a limited set of questions.','Always verify the numbers in a reply against your source before making a decision.'])
 group('Lexique','Glossary')
 topic('','glossaire identifiant colonne id dossier référence',
  ['Dossier et identifiant','Un dossier est l’élément que vous suivez, par exemple une commande. Son identifiant est la référence qui permet de le retrouver, par exemple A02. Plusieurs lignes peuvent concerner la même commande.'],
  ['Case and ID','A case is the item you track, such as an order. Its ID is the reference that identifies it, such as A02. Several rows can refer to the same order.'])
 topic('','glossaire source snapshot relevé',
  ['Source et relevé','La source fournit les données, par exemple une feuille de calcul. Un relevé en conserve une copie datée dans le projet pour comparer deux périodes.'],
  ['Source and snapshot','A source supplies the data, such as a spreadsheet. A snapshot saves a dated copy in a project so you can compare two periods.'])
 topic('','glossaire seuil alerte limite sla',
  ['Seuil et alerte','Le seuil est la limite choisie, par exemple 24 heures. Une alerte signale un dossier à vérifier. Elle ne confirme pas à elle seule une erreur.'],
  ['Threshold and flag','A threshold is the limit you choose, such as 24 hours. A flag points to a case worth checking. It does not prove an error.'])
 topic('','glossaire jeton token API access clé',
  ['Jeton de lecture','C’est une clé privée qui autorise la lecture de certaines données. Utilisez-la uniquement dans le champ prévu. Ne la collez jamais dans une conversation. Vous pouvez la révoquer dans l’application d’origine.'],
  ['Read token','A private key that grants access to read specific data. Use it only in the dedicated field. Never paste it into a chat. You can revoke it in the source app.'])
 return sections
}

export function searchLearning(sections,query,category=0){
 const words=clean(query).split(' ').filter(Boolean)
 if(!words.length)return sections[category].items
 return sections.flatMap(section=>section.items).filter(item=>words.every(word=>item.index.includes(word)))
}

// The example uses just the numbers on the card. It does not touch the user's
// draft, files, browser history or account, even when the daily count changes.
export function workloadExample(t,received){
 const question=promptFor(t,received)
 const report=calc(question,t('fr','en')).b
 return {question,summary:report.summary,reason:report.facts[0]}
}

const perPage=5
export function openLearning({t,esc,ic}){
 const main=document.querySelector('#main')
 const icon=key=>ic?ic(key):''
 const topics=learningTopics(t),symbols=['lamp','table','plugs','team','shield','notes']
 const first=topics[0].items[0]
 let selected=0,current=0,items=[]
 const move=(key,label)=>`<button type="button" class="learn${key}" aria-label="${label}" title="${label}" aria-controls="learnAnswer">${icon('arrow')}</button>`
 const action=(key,symbol,title)=>`<button type="button" data-act="${key}">${icon(symbol)}${esc(title)}</button>`
 main.innerHTML=`<div class="hub learnHub">
  <div class="learnHead">
   <h1>${t('Aide et exemples','Help and examples')}</h1>
   <div class="learnSearch">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" aria-label="${t('Rechercher dans toute l’aide','Search all help topics')}" placeholder="${t('Rechercher…','Search help…')}" aria-controls="learnResults"></div>
  </div>
  <div class="learnFilters" role="group" aria-label="${t('Rubriques','Topics')}">
   ${topics.map(({name},i)=>`<button type="button" data-section="${i}" aria-pressed="${i===0}" aria-controls="learnResults">${icon(symbols[i])}${esc(name)}</button>`).join('')}
  </div>
  <div id="learnResults">
   <div class="learnTopics">
    <div class="learnCaption"><h2>Questions</h2><span class="learnStatus" role="status" aria-atomic="true"></span></div>
    <div class="learnList" role="group" aria-label="${t('Choisir une question','Choose a question')}"></div>
    <div class="learnTools">${action('practice','table',t('Explorer le cas pratique','Explore the case study'))}${action('reels','scenes',t('Voir les tutoriels','View tutorials'))}</div>
   </div>
   <section class="learnSheet" aria-labelledby="learnTitle">
    <div class="learnTop">
     <strong class="learnLabel"></strong>
     <div class="learnMove">
      ${move('Prev',t('Question précédente','Previous question'))}
      <span></span>
      ${move('Next',t('Question suivante','Next question'))}
     </div>
    </div>
    <div id="learnAnswer"></div>
   </section>
   <div class="learnEmpty" role="status" hidden>
   ${icon('search')}<p>${t('Aucune fiche trouvée. Essayez un mot comme « Excel » ou « capture ».','No matching guide. Try a word such as “Excel” or “screenshot”.')}</p>
   <button type="button">${t('Effacer la recherche','Clear search')}</button>
   </div>
  </div>
 </div>`
 const find=q=>main.querySelector(q)
 const search=find('.learnSearch input'),filters=main.querySelectorAll('[data-section]')
 const count=find('.learnStatus'),index=find('.learnList'),sheet=find('.learnSheet')
 const label=find('.learnLabel'),paging=find('.learnMove'),position=find('.learnMove span')
 const answer=find('#learnAnswer'),empty=find('.learnEmpty')
 const example=(item)=>`<p>${esc(item.steps[0])}</p>
  <div class="learnDemo">
   <div class="learnChange">
    <strong>${t('Tickets reçus par jour','New tickets per day')}</strong>
    <div role="group" aria-label="${t('Changer le nombre de tickets reçus par jour','Change the number of tickets received per day')}">
     ${[10,20,25,30].map(n=>`<button type="button" data-received="${n}" aria-pressed="${n===20}">${n}</button>`).join('')}
    </div>
   </div>
   <div class="learnQuote"></div>
   <div class="learnOutcome" role="status" aria-atomic="true"></div>
  </div>
  <p>${t('Copiez la question sur l’accueil. À côté d’« Analyser », ouvrez « IA auto » et choisissez « En local ». Lancez le calcul avec « Analyser ».','Copy the question to the home page. Open Auto AI next to Analyse and choose On device. Select Analyse to run the calculation.')}</p>`
 function runExample(n){
  const {question,summary,reason}=workloadExample(t,n)
  for(const button of answer.querySelectorAll('[data-received]'))button.setAttribute('aria-pressed',String(+button.dataset.received===n))
  find('.learnQuote').textContent=t('« '+question+' »','“'+question+'”')
  find('.learnOutcome').innerHTML=`<b>${esc(summary)}</b><span>${esc(reason)}</span>`
 }
 function paint(){
  const item=items[current]
  const category=topics.findIndex(s=>s.items.includes(item))
  const {title,steps,film}=item
  const list=item===first?example(item):steps.length===1?`<p>${esc(steps[0])}</p>`:`<ol>${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>`
  const info=film&&guideInfo(film,t)
  const watch=item.link?'<div class="learnWatch">'+action(item.link.action,item.link.action,item.link.label)+'</div>':info?'<div class="learnWatch">'+action('film:'+film,'play9',info.title)+'</div>':''
  sheet.dataset.tone=category
  label.innerHTML=icon(symbols[category])+esc(topics[category].name)
  paging.hidden=items.length===1
  position.textContent=(current+1)+' / '+items.length
  answer.innerHTML=`<h2 id="learnTitle" tabindex="-1" aria-live="polite">${esc(title)}</h2>${list}${watch}`
  if(item===first)runExample(20)
  const start=Math.floor(current/perPage)*perPage
  const end=Math.min(items.length,start+perPage)
  index.innerHTML=items.slice(start,end).map((other,i)=>`<button type="button" data-help-item="${start+i}" aria-controls="learnAnswer"${other===item?' aria-current="true"':''}><span>${esc(other.title)}</span>${icon('arrow')}</button>`).join('')
  count.textContent=items.length>perPage?(start+1)+'–'+end+t(' sur ',' of ')+items.length:String(items.length)
 }
 function update(){
  const query=clean(search.value)
  items=searchLearning(topics,query,selected)
  current=0
  filters.forEach((f,i)=>f.setAttribute('aria-pressed',String(!query&&selected===i)))
  sheet.hidden=!items.length
  empty.hidden=!!items.length
  if(!items.length){
   count.textContent=t('Aucun résultat','No results')
   index.innerHTML=answer.innerHTML=''
   return
  }
  paint()
 }
 function moveTo(i,read){
  if(!items.length)return
  current=(i+items.length)%items.length
  paint()
  // An index entry may sit below the answer on a phone. Focus the new heading
  // there so that readers never have to hunt for what changed above the fold.
  if(read){
   const heading=find('#learnTitle')
   heading.focus({preventScroll:true})
   if(sheet.getBoundingClientRect().top<0)sheet.scrollIntoView({block:'start'})
  }
 }
 find('.learnPrev').onclick=()=>moveTo(current-1,false)
 find('.learnNext').onclick=()=>moveTo(current+1,false)
 index.onclick=e=>{
  const button=e.target.closest('button[data-help-item]')
  if(button)moveTo(+button.dataset.helpItem,true)
 }
 answer.onclick=e=>{
  const button=e.target.closest('button[data-received]')
  if(button)runExample(+button.dataset.received)
 }
 filters.forEach((f,i)=>f.addEventListener('click',()=>{selected=i;search.value='';update()}))
 search.addEventListener('input',update)
 find('.learnEmpty button').onclick=()=>{search.value='';update();search.focus()}
 update()
}
