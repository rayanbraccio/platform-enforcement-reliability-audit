// Fixed destinations and copy only. Neither typed text nor a model supplies a data-act.
const routes = [
  ['process','sim-tab:capacity',
    ['Planifier une charge','Choisissez l’étape qui ralentit le travail. Trace estime ce qui restera à traiter avec votre équipe.',
      'Saisissez « Dossiers en attente » et « Arrivées par jour ».',
      'Renseignez « Personnes » et « Jours travaillés ».',
      'Indiquez « Capacité par personne et par jour », puis cliquez sur « Simuler ».'],
    ['Plan workload','Pick the slowest step in your process. Trace estimates how much work your team would have left.',
      'Enter Backlog and Daily arrivals.',
      'Fill in People and Workdays.',
      'Enter Daily capacity per person, then choose Run simulation.']],
  ['pace','pace',
    ['Suivi de charge','Comparez chaque journée au plan initial et vérifiez le rythme nécessaire pour finir à temps.',
      'Indiquez le stock, les jours, les arrivées et le rythme habituel. Cliquez sur « Calculer le plan ».',
      'En fin de journée, renseignez « Reçus » et « Traités », puis cliquez sur « Ajouter le relevé ».',
      'Comparez le stock au plan initial. Vérifiez le nouveau minimum quotidien ou le bilan final.'],
    ['Workload tracking','Compare each day with the original plan and check the pace needed to finish on time.',
      'Enter open cases, workdays, expected arrivals and usual daily output. Choose Calculate plan.',
      'At the end of the day, enter Received and Completed counts, then choose Add daily counts.',
      'Compare open cases with the original plan. Check the updated daily minimum or the final review.']],
  ['errors','checks',
    ['Contrôler un fichier','Repérez les erreurs possibles et vérifiez les lignes concernées avant de les corriger à la source.',
      'Choisissez un contrôle, par exemple « Doublons » ou « Délais dépassés ».',
      'Ajoutez votre tableau et vérifiez « Associer les colonnes ».',
      'Cliquez sur « Lancer l’analyse » et examinez les dossiers signalés.'],
    ['Check a file','Find potential errors and check the flagged records before correcting the source.',
      'Choose a check, such as Duplicates or Missed deadlines.',
      'Add your table and review the fields under Map columns.',
      'Choose Run analysis and inspect the flagged cases.']],
  ['policy','sim-tab:policy',
    ['Changer un délai','Voyez quels dossiers déclencheraient une alerte si vous changiez le délai.',
      'Saisissez un identifiant et une durée par ligne, séparés par une tabulation.',
      'Choisissez l’unité, puis renseignez « Délai actuel (h) » et « Délai proposé (h) ».',
      'Validez les seuils et les unités, puis cliquez sur « Simuler ».'],
    ['Change a deadline','See which cases would trigger an alert under a different time limit.',
      'Enter one ID and duration per line, separated by a tab.',
      'Choose the duration unit. Enter Current limit and Proposed limit in hours.',
      'Approve the limits and units, then choose Run simulation.']],
  ['target','sim-tab:target',
    ['Tester un objectif','Vérifiez si les résultats inconnus peuvent encore changer la conclusion.',
      'Dans « Population totale », comptez aussi les résultats inconnus.',
      'Renseignez « Cas favorables » et « Résultats inconnus ».',
      'Indiquez « Objectif minimum (%) », puis cliquez sur « Simuler ».'],
    ['Check a target','See whether missing results could change the conclusion.',
      'Include unknown results in Total population.',
      'Fill in Confirmed positive and Unknown results.',
      'Enter Minimum target (%) and choose Run simulation.']],
  ['impact','impact',
    ['Mesurer les progrès','Comparez deux périodes à répartition constante. Le résultat ne prouve pas la cause du changement.',
      'Choisissez « Réussites » ou « Erreurs ». Nommez chaque groupe.',
      'Pour chaque période, entrez le nombre de cas concernés et le total. Cliquez sur « Voir le bilan ».',
      'Comparez les taux par groupe. Pour réutiliser les derniers chiffres, choisissez « Garder ce relevé ».'],
    ['Track progress','Compare two periods with the same group weights. The results cannot prove what caused a change.',
      'Choose Successes or Errors and name each group.',
      'For each period, enter the count and total for each group. Choose Show results.',
      'Review the group rates. Choose Save snapshot to reuse the latest figures next time.']],
  ['mix','sim-tab:mix',
    ['Comparer un indicateur','Vérifiez si le taux a vraiment progressé ou si la proportion de dossiers faciles a changé.',
      'Nommez au moins deux groupes distincts, identiques sur les deux périodes.',
      'Pour chaque groupe, indiquez « Succès 1 » et « Total 1 », puis les chiffres de la période 2.',
      'Cliquez sur « Simuler » et comparez les taux à répartition constante.'],
    ['Compare a KPI','Check whether performance improved or the share of easier cases changed.',
      'Name at least two distinct groups shared by both periods.',
      'For each group, enter Successes 1 and Total 1, then the counts for period 2.',
      'Choose Run simulation and compare rates with the group weights held constant.']],
  ['compare','compare-files',
    ['Comparer deux suivis','Retrouvez les dossiers résolus, absents ou rouverts entre deux relevés.',
      'Ajoutez le relevé le plus ancien, puis le plus récent.',
      'Vérifiez « Identifiant » et « Statut » dans « Avant » et « Après ».',
      'Cliquez sur « Comparer les dossiers » et vérifiez les changements.'],
    ['Compare snapshots','See which cases were resolved, went missing or reopened between two snapshots.',
      'Add the older snapshot first and the newer one second.',
      'Check Case ID and Status for both Before and After.',
      'Choose Compare cases and review the changes.']],
  ['dashboard','dashboard',
    ['Tableau de bord','Comparez les volumes ou les moyennes par équipe, produit ou catégorie.',
      'Ajoutez un tableau avec les titres des colonnes.',
      'Dans « Regrouper par », choisissez une catégorie, par exemple l’équipe.',
      'Sous « Indicateur », comptez les lignes ou choisissez une colonne numérique.'],
    ['Dashboard','Compare counts or averages by team, product or category.',
      'Add a table with column headers.',
      'Under Group by, select a category such as team.',
      'Under Metric, select Row count or a numeric column.']],
  ['documents','documents',
    ['Créer un document','Transformez vos notes en rapport, procédure ou compte rendu modifiable.',
      'Choisissez un modèle dans « Documents ».',
      'Collez vos notes dans « Notes ou transcription » et cliquez sur « Ajouter au document ».',
      'Relisez le document, puis choisissez « Enregistrer » ou « Word ».'],
    ['Create a document','Turn notes into an editable report, procedure or meeting minutes.',
      'Pick a template in Documents.',
      'Paste your text into Notes or transcript and select Add to document.',
      'Review the document, then choose Save or Word.']],
  ['projects','projects',
    ['Mes projets','Gardez les relevés et les actions au même endroit pour suivre le travail en équipe.',
      'Ouvrez un projet ou choisissez « Nouveau projet ».',
      'Pour suivre vos dossiers, choisissez « Ajouter un relevé ».',
      'Pour collaborer, ouvrez « Partager » et vérifiez le contenu proposé.'],
    ['My projects','Keep snapshots and tasks together so your team can track progress.',
      'Open a project or choose New project.',
      'Select Add snapshot to track cases over time.',
      'To collaborate, open Share and review the proposed content.']],
  ['connections','connections',
    ['Connexions','Consultez les options de lecture pour Notion, Airtable, Google Sheets et Trello.',
      'Sous « Importer mes données », choisissez votre source.',
      'Suivez les indications de la source choisie.',
      'Vérifiez l’aperçu et les colonnes avant de confirmer l’import.'],
    ['Connections','See how to read data from Notion, Airtable, Google Sheets and Trello.',
      'Choose a source under Import my data.',
      'Follow the instructions for that source.',
      'Review the preview and columns before confirming the import.']],
  ['routines','routines',
    ['Contrôles récurrents','Programmez un rappel pour revoir un projet à intervalles réguliers.',
      'Si la liste est vide, créez un projet puis revenez ici.',
      'Sur le projet, choisissez « Régler le suivi » puis « Fréquence ».',
      'Vérifiez la date, l’heure et le fuseau, puis cliquez sur « Enregistrer ».'],
    ['Recurring reviews','Schedule reminders to check a project at regular intervals.',
      'If the list is empty, create a project and return here.',
      'Choose Edit review on your project and set Frequency.',
      'Check the date, time and time zone, then choose Save.']],
  ['menu','menu',
    ['Tous les outils','Trouvez un outil en fonction du résultat recherché.',
      'Dans « Rechercher un outil », entrez un mot comme « Excel ».',
      'Lisez la description des outils proposés.',
      'Sélectionnez celui qui correspond à votre besoin.'],
    ['All tools','Find a tool based on the outcome you want.',
      'Under Search tools, enter a word such as “Excel”.',
      'Read the descriptions of the matching tools.',
      'Select the one that fits your task.']],
  ['learn','learn',
    ['Aide et exemples','Retrouvez les explications pas à pas sur l’import, l’historique ou les exports.',
      'Dans « Rechercher… », entrez votre sujet, par exemple « PDF ».',
      'Choisissez la question la plus proche de votre situation.',
      'Suivez les étapes ou choisissez « Voir les tutoriels ».'],
    ['Help and examples','Get step-by-step help with importing, history or exporting.',
      'Use Search help to find your topic, such as “PDF”.',
      'Choose the question closest to yours.',
      'Follow the steps or select View tutorials.']]
]

export function options(lang='fr'){
  const en=/^en\b/i.test(lang)
  return routes.map(([id,action,french,english])=>{
    const [title,hint,...steps]=en?english:french
    return {id,title,action,steps,hint}
  })
}

const ids=new Set(routes.map(([id])=>id))
const normalize=s=>typeof s==='string' && s.length<=1500
  ? s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9%]+/g,' ').trim() : ''

// A user can ask in either language, regardless of the interface language.
// Look for the task, not references to file formats or words such as “team”.
function classify(s,prior='',split=true){
  if(!s||/\b(?:supprim\w*|effac\w*|detruire|envoi\w*|envoyer|publier|delete|wipe|erase|send|publish|drop table|ignore (?:all |toutes )?(?:previous|les instructions)|data act)\b/.test(s))return ''
  // Two distinct alternatives need clarification. Do not select the first noun.
  if(split && / (?:ou|or) /.test(s)){
    const choices=s.split(/ (?:ou|or) /)
    if(new Set(choices.map(c=>classify(c,prior,false)).filter(Boolean)).size>1)return ''
  }
  const has=re=>re.test(s)
  if(has(/\b(?:ne veux pas|pas de|not|don t|instead of|plutot que|au lieu de)\b/))return ''
  if(has(/^(?:et |and )?(?:ensuite|apres|comment faire|etape suivante|next|what next|how do i do that|show me|go on|continue)$/))return prior
  if(has(/\b(?:tutoriels?|tutos?|tutorials?|documentation|mode d emploi|aide et exemples|help and examples|pour commencer|par ou commencer|how to get started|historique|chat history|conversation history|exporter|telecharger|export|download|import impossible|importer (?:mes |un )?fichier|import (?:a )?file)\b/)||
     has(/^(?:aide|aide moi|help|help me|comment ca marche|how does (?:it|trace) work|comment fonctionne trace)$/))return 'learn'
  if(has(/\b(?:tous les outils|liste des outils|catalogue|boite a outils|all tools|tool list|toolbox|what can trace do|que peut faire trace)\b/)||s==='menu')return 'menu'

  const found=new Set()
  const add=(id,yes)=>{if(yes)found.add(id)}
  const dataSource=has(/\b(?:notion|airtable|google sheets?|trello|connexions|connections|connecteurs?|connectors?)\b/)
  const pace=has(/\b(?:suivi|suivre)(?: quotidien| journalier| chaque jour| au quotidien)? (?:de |de la |de ma |de notre |ma |la |notre |sa |les |des |mes |nos )?(?:charge|dossiers en attente|tickets en attente|file d attente)\b/)||
    has(/\b(?:workload tracking|(?:track|tracking|monitor) (?:my |our |the )?(?:team s |team )?(?:daily )?(?:workload|backlog|pending tickets|open cases))\b/)
  const scheduled=has(/\b(?:rappels?|reminders?|automatisations?|automatiser|automate|automations?|programm\w* (?:un |le )?controle|schedule (?:a )?(?:review|check)|recurr\w* (?:checks?|reviews?)|controles? recurrents?|weekly review)\b/) ||
    (has(/\b(?:chaque (?:semaine|mois)|every (?:week|month))\b/)||!pace&&has(/\b(?:chaque jour|every day)\b/))&&
      has(/\b(?:revoir|verifier|control\w*|suivre|suivi|review|check|monitor)\b/)
  const document=has(/\b(?:documents?|rapports?|synthese|comptes? rendus?|proces verbal|procedure[s]?|sop|meeting (?:notes|minutes)|reports?|briefing|rediger|draft|transcription|transcript|word)\b/)&&!has(/\bpar rapport\b/)
  const graph=has(/\b(?:tableau[x]? de bord|dashboards?|graphiques?|charts?|histogram\w*|diagrammes?|moyennes?|averages?|somme|calculer des sommes|group by|regrouper par|ventiler par|repartition par|volume par|count by|totals? by)\b/)
  const snapshot=has(/\b(?:compar\w*|difference\w*|rapproch\w*|reconcil\w*|changes?|evolu\w*|ecarts?|entre|between)\b/) &&
    has(/\b(?:fichiers?|releves?|suivis?|tableaux|versions?|listes?|exports?|snapshots?|files?|sheets?|spreadsheets?|tables?|csv|excel|xlsx)\b/)
  const metric=has(/\b(?:kpis?|indicateurs?|taux|rates?|performance|qualite|repartition|case mix|group mix)\b/)
  // Track progress over time or review an intervention. One-off KPI comparisons
  // and explicit questions about Simpson's paradox still use the mix simulation.
  const fixedMix=has(/\b(?:simpson|repartition constante|mix de dossiers|case mix|group mix|fixed mix)\b/)
  const tracking=has(/\b(?:mesurer|suivre|evaluer|verifier|voir|suivi de|suivi des|track|tracking|monitor|measure|measuring|check|review) (?:les |des |la |nos |mes |notre |ma |our |my |the |team )?(?:progres|progression|progress|improvements?)\b/)||
    has(/\b(?:avons nous|a t on|on a|nous avons|ai je|mon equipe a t elle) (?:vraiment |reellement |bien )?progresse\b|\b(?:have we|has our team|did we|are we) (?:really |actually )?improv(?:ed?|ing)\b/)||
    has(/\b(?:impact|effet|efficacite|effect|effectiveness)\b/)&&has(/\b(?:actions?|interventions?|changements?|change|measures?|mesures?|initiatives?)\b/)&&!has(/\b(?:delais?|seuils?|sla|deadlines?|thresholds?)\b/)||
    has(/\b(?:est ce qu on|est ce que nous|on) (?:vraiment |reellement )?progresse(?: vraiment| reellement)?\b/)||
    /^(?:progres|progress|impact|(?:mesurer|evaluer|suivre) (?:l|notre|mon) impact)$/.test(s)
  const compareMetric=fixedMix ||
    metric&&has(/\b(?:compar\w*|progresse\w*|evolu\w*|chang\w*|progress\w*|progression|degrad\w*|improv\w*|declin\w*|deux periodes|two periods|avant apres|before and after)\b/)
  const target=has(/\b(?:objectifs?|cibles?|targets?|goals?|resultats? (?:manquants?|inconnus?)|donnees? manquantes?|missing (?:outcomes?|results?|data)|unknown (?:outcomes?|results?))\b/)||
    has(/\d+ *%/)&&has(/\b(?:attein\w*|tenir|respect\w*|reuss\w*|atteignable|meet|reach|hit|achiev\w*)\b/)
  const deadline=has(/\b(?:delais?|seuils?|sla|time limits?|thresholds?|deadlines?|delays?|turnaround time)\b/)
  const changing=has(/\b(?:chang\w*|modifier|raccourcir|reduire|impact|propos\w*|plus court|shorter|shorten|reduce|tighten|new limit)\b/)
  const inspect=!changing&&has(/\b(?:identifier|reperer|trouver|detect\w*|lister|retrouver|voir|find|spot|identify|flag|list|missed|depasses?)\b/)
  const errors=has(/\b(?:erreurs?|doublons?|anomalies?|valeurs? atypiques?|incoherences?|remboursements?|recours|tickets? rouverts?|dossiers? rouverts?|qualite des donnees|controler un fichier|errors?|mistakes?|duplicates?|outliers?|refunds?|appeals?|reopened tickets?|data quality|check a file)\b/)
  const delayCases=has(/\b(?:retards?|en retard|overdue|late (?:tickets?|cases?)|missed deadlines?)\b/)
  const workload=has(/\b(?:charge de travail|planifier (?:une |la )?charge|surcharge|effectifs?|capacite|dossiers? en attente|tickets? en attente|file d attente|combien de personnes|besoin de renfort|goulots?|workloads?|staffing|capacity|headcount|backlogs?|queue|bottlenecks?|how many people|pending (?:tickets?|cases?)|tickets? pending)\b/)
  const process=has(/\b(?:processus|process|processes|flux de travail|workflows?|organisation du travail|productivite|productivity)\b/)
  const project=has(/\b(?:projets?|projects?|collabor\w*|partager|shared? (?:a |my |the )?(?:project|work|tasks?)|share with|teamwork|travailler en equipe|travailler a plusieurs|work together|inviter|invite|suivi en equipe)\b/)

  // A concrete deliverable takes precedence over its subject matter.
  add('routines',scheduled)
  add('documents',document&&!has(/\b(?:en retard|late|overdue)\b/))
  add('dashboard',graph)
  add('connections',dataSource&&!snapshot&&!graph)
  add('compare',snapshot)
  if(found.size)return found.size===1?[...found][0]:''
  if(pace)return 'pace'
  if(tracking&&!project&&!fixedMix)return 'impact'
  add('mix',compareMetric)
  add('target',target)
  add('errors',errors||delayCases&&(prior!=='process'||inspect)||deadline&&inspect&&!workload)
  add('policy',deadline&&!inspect&&!workload||delayCases&&prior==='process'&&!inspect&&!errors)
  if(found.size)return found.size===1?[...found][0]:''
  if(workload||process)return 'process'
  if(project)return 'projects'

  if(prior==='process'){
    if(has(/\b(?:rapidite|plus vite|time limit|temps de traitement|waiting time|lead time)\b/))return 'policy'
    if(has(/\b(?:qualite|quality|fiabilite|accuracy)\b/))return 'errors'
    if(has(/\b(?:on est|nous sommes|we have|we are) \d+$/))return 'process'
    if(has(/\b(?:personnes?|agents?|jours?|people|staff|days?)\b/)&&has(/\d/))return 'process'
  }
  return ''
}

export function routeFor(text,lang='fr',prior=''){
  const previous=ids.has(prior)?prior:classify(normalize(prior))
  const id=classify(normalize(text),previous)
  return ids.has(id)?id:''
}
