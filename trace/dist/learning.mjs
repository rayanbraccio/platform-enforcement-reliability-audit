import {guideInfo} from './guides.mjs'

// The help centre reads its own catalogue only. It never searches the workspace.
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
export function learningTopics(t){
 const sections=[]
 const group=(fr,en)=>sections.push({name:t(fr,en),items:[]})
 const topic=(film,tags,fr,en)=>{const [title,...steps]=t(fr,en),section=sections.at(-1)
  section.items.push({title,steps,film,index:clean([section.name,title,...steps,tags].join(' '))})
 }
 group('Débuter','Start here')
 topic('','exemple prompt question sans fichier no file chat start',
  ['Que puis-je demander sans fichier ?','Sur l’accueil, écrivez votre situation, quelques chiffres et le résultat attendu.','Essayez « Nous avons 120 tickets en attente. L’équipe en traite 30 par jour et en reçoit 20. Combien de jours faut-il ? »','Choisissez « En local ». Vérifiez le calcul. Le stock baisse de 10 tickets par jour. À ce rythme, il faut 12 jours.'],
  ['What can I ask without a file?','On the home page, describe the situation, give a few numbers and say what you need.','Try “We have 120 tickets pending, we handle 30 and receive 20 per day. How many days will it take?”','Choose On device. Check the calculation. The queue shrinks by 10 tickets a day. At that rate it takes 12 days.'])
 topic('home','excel xlsx csv tsv copier coller spreadsheet tableau import',
  ['Comment importer mon premier tableau ?','Donnez un nom à chaque colonne sur la première ligne. Gardez une ligne par dossier.','Sur l’accueil, choisissez « Joindre » pour ouvrir un fichier Excel ou CSV. Vous pouvez aussi copier les cellules avec les titres, choisir « Coller un tableau » puis « Ajouter le tableau ».','Pour poser une question, choisissez « Analyser les chiffres avec l’IA ». Pour repérer des retards précis, choisissez « Délais dépassés » dans « Contrôle à effectuer ».'],
  ['How do I import a spreadsheet?','Put the column names in the first row. Keep one row per case.','On the home page, choose Attach to open an Excel or CSV file. Or copy cells including their headings, choose Paste a table and then Add table.','To ask a question, choose Analyse figures with AI. To find specific late cases, select Missed deadlines under Check to run.'])
 topic('','ocr screenshot capture image jpg png photo',
  ['Comment lire une capture d’écran ?','Recadrez la zone utile et masquez les informations privées. Choisissez « Joindre ». Vous pouvez ajouter jusqu’à 4 images de 12 Mo chacune.','Attendez la lecture du texte et corrigez les erreurs, surtout dans les chiffres.','Pour faire examiner un graphique, cochez « Joindre aussi le visuel à l’IA ». Vérifiez l’image dans l’aperçu avant de confirmer l’envoi.'],
  ['How can I read a screenshot?','Crop the image and hide private details. Choose Attach. You can add up to 4 images of 12 MB each.','Wait for the text to appear and correct any mistakes, especially in numbers.','For a chart, select Also send the visual to AI. Verify the image in the preview before sending it.'])
 topic('simulation','objectif cible KPI simulation taux',
  ['Puis-je tester un objectif sans tableau ?','Dans « Intelligence », ouvrez « Tester un objectif ». Indiquez 100 dossiers au total, dont 76 favorables et 8 inconnus.','Fixez l’objectif à 80 % et choisissez « Simuler ».','Entre 76 et 84 dossiers pourraient être favorables. Pour atteindre 80 %, il faut au moins 4 résultats favorables parmi les 8 encore inconnus.'],
  ['Can I check a target without a table?','In Intelligence, choose Check a target. Enter 100 total cases, including 76 confirmed positive and 8 unknown.','Set the target to 80% and select Run simulation.','Between 76 and 84 cases could be positive. To reach 80%, at least 4 of the 8 unknown cases need to be positive.'])
 topic('','pdf lecture extrait scan texte ocr page',
  ['Comment lire un PDF scanné ?','Choisissez « Joindre » et sélectionnez un PDF de 12 Mo maximum. Précisez la première et la dernière page, jusqu’à 8 pages consécutives par extrait.','Choisissez « Extraire le texte ». Si le résultat est incomplet, cochez « Lire chaque page comme une image » puis relancez l’extraction.','Relisez les chiffres et retirez les passages confidentiels. Choisissez « Joindre cet extrait » pour ajouter le texte à votre question.'],
  ['How do I read a scanned PDF?','Choose Attach and select one PDF up to 12 MB. Set the first and last pages, up to 8 consecutive pages per excerpt.','Choose Extract text. If parts are missing, select Read every page as an image and extract the text again.','Check the numbers and remove private passages. Choose Attach excerpt to add the text to your question.'])
 group('Tableaux','Tables')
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
 topic('','jeton token accès connexion export importer Notion',
  ['Comment lire une page Notion sans jeton ?','Dans Notion, exportez la page en Markdown et CSV. Décompressez l’archive.','Dans « Connexions », choisissez « Lire depuis Notion », puis « Ouvrir un export Notion sans jeton ». Sélectionnez un fichier .md, .txt ou .csv.','Pour un accès direct par jeton, autorisez la lecture de la page dans Notion. Un filtre de vue ne limite pas la lecture de la base.'],
  ['How do I read a Notion page without a token?','In Notion, export the page as Markdown and CSV. Unzip the archive.','In Connections, choose Read from Notion, then Open a Notion export without a token. Select a .md, .txt or .csv file.','For direct access with a token, grant read access to that page in Notion. A view filter does not restrict database reads.'])
 topic('','oauth API token clé jeton lien url Airtable',
  ['Comment ouvrir une table Airtable ?','Dans « Connexions », sélectionnez « Lire depuis Airtable ». Si un jeton est demandé, suivez le lien « Gérer les accès sur Airtable ».','Limitez le jeton à la base voulue et au droit de lecture data.records:read. Saisissez-le uniquement dans « Jeton de lecture ».','Ajoutez le lien de la table et choisissez « Afficher l’aperçu ». La lecture peut inclure les lignes cachées par un filtre. Pour limiter les données, importez un fichier CSV préparé à part.'],
  ['How do I open an Airtable table?','In Connections, select Read from Airtable. If a token is required, follow Manage access in Airtable.','Restrict it to the relevant base with data.records:read permission only. Enter it only in Read token.','Add the table link and choose Show preview. Reads can include rows hidden by a filter. To limit the data, import a separate CSV containing only the rows you need.'])
 topic('connections','google sheets lien refusé accès denied permission privé',
  ['Pourquoi mon lien Google Sheets est-il refusé ?','« Coller un lien publié » attend le lien CSV d’une feuille déjà publiée. Il contient « /d/e/ » puis « /pub ». Un simple lien de partage ne convient pas.','Pour une feuille privée, gardez-la privée. Téléchargez-la au format Excel ou CSV puis choisissez « Importer un fichier privé » dans « Connexions ».'],
  ['Why is my Google Sheets link rejected?','Paste a published link needs the CSV link of an already published sheet. It includes “/d/e/” and “/pub”. A standard sharing link will not work.','Keep private sheets private. Download the data as Excel or CSV and choose Import a private file in Connections.'])
 topic('','trello board json cartes',
  ['Comment retrouver mes cartes Trello ?','Exportez le tableau Trello au format JSON.','Dans « Connexions », sur la carte Trello, choisissez « Choisir un fichier JSON ». Ouvrez le fichier .json puis affichez l’aperçu.','Cet export est une copie locale. Pour voir les changements récents, importez un nouvel export.'],
  ['How do I review Trello cards?','Export the Trello board as JSON.','In Connections, select Choose JSON file on the Trello card. Open the .json file and show the preview.','This is a local copy. Import a fresh export to see new changes.'])
 group('Équipe','Team')
 topic('projects','projet agenda relevé comparer suivi history snapshot',
  ['Comment suivre les mêmes dossiers chaque semaine ?','Choisissez « Nouveau projet », donnez-lui un nom puis sélectionnez « Créer le projet ».','Choisissez « Ajouter un relevé ». Vérifiez la date, la référence de chaque dossier et les statuts qui signifient ouvert ou clos. Enregistrez le relevé.','La semaine suivante, ajoutez un second relevé avec les mêmes références. Un dossier absent du nouveau tableau ne prouve pas sa résolution.'],
  ['How do I track the same cases each week?','Select New project, enter a name and choose Create project.','Select Add snapshot. Review the date, case IDs and which statuses mean open or closed. Save the snapshot.','Next week, add a second snapshot with the same IDs. A case missing from the new table does not prove it was resolved.'])
 topic('projects','collaboration invitation lien inviter partage share',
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
 topic('','sauvegarde restaurer connexion compte téléphone Google Gmail ChatGPT e-mail mot de passe login password backups SMS',
  ['Comment changer d’appareil sans perdre mon travail ?','Ouvrez « Compte et sauvegardes » avec l’icône du profil. Dans « Fichier chiffré », choisissez « Télécharger ». Gardez la phrase secrète séparément.','Transférez le fichier .trace sur l’autre appareil. Choisissez « Restaurer un fichier », saisissez la phrase et vérifiez le contenu avant de confirmer.','Pour utiliser le stockage en ligne, choisissez le même compte sur les deux appareils. La sauvegarde est manuelle. Les pièces jointes restent sur l’appareil d’origine.'],
  ['How do I move my work to another device?','Open Account and backups using the profile icon. Choose Download under Encrypted file. Keep the passphrase separately.','Move the .trace file to your other device. Choose Restore file, enter the passphrase and review the contents before confirming.','For online storage, use the same account on both devices. Backups are manual. Original attachments stay on the first device.'])
 topic('','confidentialité sécurité vie privée local en ligne anonymiser cloudflare privacy',
  ['Quelles données quittent mon appareil ?','Pour les calculs simples, utilisez « En local ». Les contrôles de tableaux importés et la lecture du texte des images se font aussi sur cet appareil.','« Analyser avec l’IA » affiche un aperçu avant l’envoi à Cloudflare. Vérifiez le texte, les chiffres, les échanges récents et toute image jointe. Retirez les éléments sensibles, même si le masquage est activé.','Les sources en ligne, le partage et les sauvegardes de compte nécessitent aussi des échanges avec un serveur. Consultez « Confidentialité » pour les détails.'],
  ['What leaves my device?','Choose On device for simple calculations. Imported table checks and text extraction from images also run locally.','Analyse with AI shows a preview before sending data to Cloudflare. Check the text, numbers, recent messages and any image. Remove sensitive details even when masking is enabled.','Online sources, sharing and account backups also use a server. See Privacy for details.'])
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

export function openLearning({t,modal,esc,ic}){
 const topics=learningTopics(t),icon=key=>ic?ic(key):''
 let selected=0
 const answer=({title,steps,film})=>{
  const list=steps.length===1?`<p>${esc(steps[0])}</p>`:`<ol>${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>`
  const info=film&&guideInfo(film,t)
  const watch=info?`<button type="button" class="learnWatch" data-act="film:${film}">${icon('play9')}<span>${esc(info.title)} · ${info.duration} s</span></button>`:''
  return `<details><summary>${esc(title)}</summary><div class="learnAnswer">${list}${watch}</div></details>`
 }
 modal(t('Aide et exemples','Help and examples'),`<div class="learnHub">
  <div class="learnStart">
   <button type="button" data-act="practice"><span>${icon('table')}</span><span><b>${t('Essayer sur 3 dossiers','Try it with 3 cases')}</b><small>${t('Exercice guidé sans fichier','Guided exercise, no file needed')}</small></span>${icon('arrow')}</button>
   <button type="button" data-act="reels"><span>${icon('scenes')}</span><span><b>${t('Voir les tutoriels','Watch tutorials')}</b><small>${t('24 secondes par sujet','24 seconds per topic')}</small></span>${icon('arrow')}</button>
  </div>
  <div class="learnSearch">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" aria-label="${t('Rechercher dans toute l’aide','Search all help topics')}" placeholder="${t('Rechercher…','Search help…')}" aria-controls="learnResults"></div>
  <div class="learnFilters" role="group" aria-label="${t('Rubriques','Topics')}">${topics.map(({name},i)=>`<button type="button" data-section="${i}" aria-pressed="${i===0}">${esc(name)}</button>`).join('')}</div>
  <div class="learnStatus" role="status" aria-atomic="true"></div>
  <div id="learnResults"></div></div>`,true)
 const hub=document.querySelector('#dialog .learnHub')
 const search=hub.querySelector('input'),filters=hub.querySelectorAll('[data-section]'),count=hub.querySelector('.learnStatus'),results=hub.querySelector('#learnResults')
 function update(){
  const query=clean(search.value),items=searchLearning(topics,query,selected)
  filters.forEach((f,i)=>f.setAttribute('aria-pressed',String(!query&&selected===i)))
  count.textContent=!query?'':items.length===0?t('Aucun résultat. Essayez « tableau » ou choisissez une rubrique.','No results. Try “table” or choose a topic.'):items.length===1?t('1 résultat','1 result'):items.length+t(' résultats',' results')
  results.innerHTML=items.map(answer).join('')
  if(query&&items.length===1)results.querySelector('details').open=true
 }
 filters.forEach((f,i)=>f.addEventListener('click',()=>{selected=i;search.value='';update()}))
 search.addEventListener('input',update)
 update()
}
