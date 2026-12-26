// Trace's tutorials are time-based SVG films. A single clock controls the cursor,
// charts, field values and captions, so scrubbing works even before first play.
// All example data is fictional. No source, project or network access.
const titles={
 home:['Analyser un tableau','Analyse a table'],
 projects:['Partager un suivi','Share a project'],
 simulation:['Tester un objectif','Check a target'],
 documents:['Créer un document Word','Create a Word document'],
 routines:['Planifier un rappel','Schedule a reminder'],
 connections:['Relier Google Sheets','Connect Google Sheets'],
 setup:['Contrôler les délais','Check deadlines'],
 results:['Vérifier et exporter','Review and export']
}
const chapter=6, duration=chapter*4
const topic=key=>Object.hasOwn(titles,key)?key:'home'
export const guideInfo=(key,t)=>({title:t(...titles[topic(key)]),duration})
const ink='#1c203c',muted='#545b76',line='#dce0f2',low='#f5f6fd',accent='#4846e8',sky='#ebebff',mint='#d8f8ec',green='#006c58',peach='#ffebdc',orange='#a03c18',white='#fff'
const clamp=x=>Math.max(0,Math.min(x,1))
const clean=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const box=(x,y,w,h,fill=low,r=10,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`
const text=(x,y,s,size=21,fill=ink,bold=0,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold?700:400}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="central">${clean(s)}</text>`
const center=(x,y,s,size=20,color=ink,bold=1)=>text(x,y,s,size,color,bold,'middle')
const path=(d,c,w=2.5)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const pop=(start,svg,end=7)=>`<g data-in="${start}" data-out="${end}">${svg}</g>`
const type=(time,x,y,value,seconds=1.1,size=21,c=ink)=>`<g data-type="${time}" data-seconds="${seconds}">${text(x,y,value,size,c)}</g>`
const grow=(start,x,svg)=>`<g data-grow="${start}" data-x="${x}">${svg}</g>`
const tick=(x,y,c=green)=>dot(x,y,13,c)+path(`M${x-6} ${y}l4 4 8-9`,white,2.7)
const heading=(s,y=77)=>text(79,y,s,25,ink,1)
const label=(s,y=77)=>text(79,y,s,19,muted,1)
const button=(x,y,w,s,primary=true,size=19)=>box(x,y,w,46,primary?accent:sky,12)+center(x+w/2,y+23,s,size,primary?white:accent)
const pick=(x,y,w,s)=>box(x,y,w,46,white,10,line)+text(x+15,y+23,s)+path(`M${x+w-34} ${y+20}l6 6 6-6`,muted)
const field=(x,y,w,l,v,at,d)=>text(x,y,l,17,muted,1)+box(x,y+17,w,45,white,9,line)+(at==null?text(x+15,y+40,v):type(at,x+15,y+40,v,d))
const tag=(x,y,w,s,bg=mint,c=green,size=18)=>box(x,y,w,36,bg,18)+center(x+w/2,y+18,s,size,c)
const file=(x,y,c=green)=>`<g transform="translate(${x},${y})">${path('M2 1H22L34 13V42H2ZM22 1V13H34M10 22H26M10 30H22',c,3)}</g>`
const status=(time,msg)=>pop(time,box(78,215,484,54,mint,11)+tick(106,242)+text(131,242,msg,20,green,1))
const arrowDown=(x,y)=>path(`M${x} ${y-10}v14m-7-6 7 7 7-7m-17 12h20`,white)
const current=(n,t)=>t(['Lun','Mar','Mer','Jeu','Ven'],['Mon','Tue','Wed','Thu','Fri'])[n]
function film(t){
 const sub=t('Suivi qualité','Quality review'),send=t('Analyser avec l’IA','Analyse with AI'),save=t('Enregistrer','Save')
 const ask=t('Quels délais faut-il revoir ?','Which delays need attention?')
 const doc=t('Compte rendu de réunion','Meeting minutes')
 const id=t('Identifiant','ID'),hours=t('Durée en heures','Duration in hours'),flag=t('À examiner','Flagged')
 const deadline=t('Délais dépassés','Missed deadlines')
 const source=t('Dossiers.csv','Cases.csv')
 const deadlineTable=(at=0)=>[18,32,12].map((n,i)=>{
  const y=114+46*i
  return pop(at+.13*i,box(78,y,484,40,n>24?peach:low,8)+text(96,y+20,'A0'+(i+1),19,ink,1)+
    grow(at+.35+.1*i,191,box(191,y+15,n*8,10,n>24?'#ed763c':'#16a68a',5))+
    text(525,y+20,n+' h',20,n>24?orange:green,1,'end'))
 }).join('')
 const scene=(label,caption,art,keys)=>({label,caption,art,keys})
 return {
 home:()=>[
  scene(t('Importer','Import'),t('Depuis l’accueil, cliquez sur « Joindre » puis choisissez un fichier Excel ou CSV.','On the home page, select Attach and choose an Excel or CSV file.'),
    heading(t('Assistant IA','AI assistant'))+box(78,107,484,154,white,15,line)+text(101,143,t('Posez une question…','Ask a question…'),21,muted)+
    button(96,198,115,t('Joindre','Attach'),false)+button(327,198,217,send)+
    pop(2,box(78,107,484,153,'#f1f3fdec',15)+box(147,98,360,107,white,14,line)+file(174,130)+text(232,142,source,22,ink,1)+text(232,171,'CSV',17,muted)+pop(3.9,tick(468,151))),
    [[1.8,161,219],[3.8,297,144],[5.3,364,182,0]]),
  scene(t('Préparer','Prepare'),t('Dans « Données », choisissez « Analyser les chiffres avec l’IA » pour joindre un résumé du tableau.','In Data, choose Analyse figures with AI to attach a summary of the table.'),
    heading(t('Données','Data'))+box(78,103,484,82,low)+file(100,122)+text(157,144,source,23,ink,1)+tick(527,144)+
    button(78,209,409,t('Analyser les chiffres avec l’IA','Analyse figures with AI'),false,21)+
    pop(3.9,box(78,201,484,66,mint)+tick(108,235)+text(134,235,t('Chiffres du tableau','Table figures'),21,green,1)),
    [[1,240,143,0],[3.65,334,227],[5,486,246,0]]),
  scene(t('Question','Question'),t('Relisez les chiffres joints. Posez une question précise, puis cliquez sur « Analyser avec l’IA ».','Check the attached figures. Ask a specific question, then select Analyse with AI.'),
    heading(t('Votre question','Your question'))+box(78,108,484,49,white,10,line)+type(1.05,96,132,ask,1.8)+
    tag(78,169,246,t('Chiffres du tableau','Table figures'))+button(327,220,235,send),
    [[.86,99,132],[1.45,482,152,0],[3.46,264,185,0],[4.99,465,239]]),
  scene(t('Confirmer','Confirm'),t('Vérifiez le texte qui sera transmis. Retirez les données sensibles avant de confirmer l’envoi.','Review what will be sent. Remove sensitive details before confirming.'),
    heading(t('Envoyer à l’IA ?','Send to AI?'))+box(78,106,484,98,low)+text(98,136,ask,21,ink,1)+
    text(98,174,t('Texte joint','Attached text'),19,muted)+text(300,174,'18 h   ·   32 h   ·   12 h',19,ink)+
    button(78,221,142,t('Modifier','Edit'),false)+button(296,221,266,t('Envoyer et analyser','Send and analyse'))+
    status(4.84,t('Demande envoyée','Request sent')),
    [[1.65,170,165,0],[2.9,456,175,0],[4.56,476,236],[5.7,546,260,0]])],
 setup:()=>[
  scene(t('Contrôle','Check'),t('Après l’import, ouvrez « Contrôle à effectuer » et choisissez « Délais dépassés ».','After importing a table, open Check to run and choose Missed deadlines.'),
    heading(t('Contrôle à effectuer','Check to run'))+pick(78,108,484,t('Choisir un contrôle','Select a check'))+
    pop(1.65,box(78,157,484,111,white,12,line)+box(86,166,468,43,sky)+text(101,187,deadline,21,accent,1)+
    text(101,232,t('Doublons','Duplicates'),20,muted)+pop(3.8,tick(530,187))),
    [[1.42,536,124],[3.6,290,184],[5,477,210,0]]),
  scene(t('Seuil','Threshold'),t('Fixez le seuil à 24 heures. Seules les durées strictement supérieures déclenchent une alerte.','Set the threshold to 24 hours. Only durations longer than 24 hours trigger an alert.'),
    heading(deadline)+field(78,130,236,t('Seuil en heures','Threshold in hours'),'24',1.25,.65)+
    pop(2.33,tag(350,150,212,'24 h  ✓'))+pop(3.22,tag(350,216,212,'32 h  ·  '+flag,peach,orange)),
    [[1,106,164],[2.2,212,176,0],[4.4,465,244,0]]),
  scene(t('Colonnes','Columns'),t('Associez chaque dossier à son identifiant et vérifiez que les durées sont bien exprimées en heures.','Map the case ID and make sure the duration column contains hours.'),
    heading(t('Associer les colonnes','Map columns'))+text(79,142,id,19,ink,1)+text(79,214,hours,19,ink,1)+pick(322,119,240,'ID')+
    pick(322,191,240,t('Heures','Hours'))+pop(1.56,tick(297,142))+pop(3.84,tick(297,214)),
    [[1.3,536,139],[3.6,536,209],[5,431,247,0]]),
  scene(t('Résultat','Result'),t('Lancez l’analyse. Parmi ces trois dossiers, seul A02 dépasse le seuil avec une durée de 32 heures.','Run the analysis. Only A02 exceeds the threshold, with a duration of 32 hours.'),
    pop(0,heading(deadline)+pick(78,112,484,'24 h')+button(310,213,252,t('Lancer l’analyse','Run analysis')),1.98)+
    pop(1.92,heading(deadline)+tag(351,60,211,flag+'  ·  1',peach,orange)+deadlineTable(2.03)+pop(3.45,path('M383 114V246',ink,2))),
    [[1.72,465,230],[3.35,503,185,0],[4.85,363,188,0]])],
 results:()=>[
  scene(t('Filtrer','Filter'),t('Dans les résultats, sélectionnez « À examiner » pour isoler les dossiers qui ont déclenché une alerte.','Select Flagged to isolate cases that triggered an alert.'),
    heading(deadline)+pop(.15,box(78,113,225,129,low)+text(98,144,t('Dossiers distincts','Unique cases'),19,muted)+text(98,196,'3',44,ink,1))+
    pop(.33,box(318,113,244,129,peach)+text(338,144,flag,19,orange)+text(338,196,'1',44,orange,1)+pop(3.15,tick(530,148,orange))),
    [[1.68,134,193,0],[2.94,415,182],[4.5,516,213,0]]),
  scene(t('Vérifier','Verify'),t('Ouvrez une ligne pour retrouver la source et vérifier la durée du dossier. Refermez ensuite le détail.','Open a row to check its source and duration, then close the details.'),
    heading(t('Dossiers','Cases'))+box(78,109,484,55,peach)+text(98,136,'A02',22,ink,1)+text(218,136,'32 h',22,orange,1)+text(400,136,flag,19,orange,1)+
    pop(1.99,box(78,175,484,95,low)+text(98,202,source+t(' · ligne 3',' · row 3'),19,ink,1)+text(98,239,hours,19,muted)+text(393,239,'32',22,ink,1)+text(519,201,'×',26),5.41),
    [[1.76,128,134],[3.6,429,244,0],[5.12,525,199]]),
  scene(t('Exporter','Export'),t('Cliquez sur « Exporter ». Le filtre porte sur le tableau. Les indicateurs restent globaux.','Choose Export. The table follows your filter while metrics still cover all cases.'),
    heading(deadline)+button(400,55,162,t('Exporter','Export'))+deadlineTable(.4)+pop(2.73,box(65,49,510,232,white)+heading(t('Exporter','Export'))+
    field(78,125,484,t('Titre du document','Document title'),deadline)+tag(78,218,321,t('1 ligne sur 3 sélectionnée','1 of 3 rows selected'))),
    [[2.52,492,70],[4.62,284,228,0]]),
  scene(t('Format','Format'),t('Ouvrez le plan d’action pour le relire, puis choisissez Excel pour obtenir toutes les lignes filtrées.','Review the action plan, then choose Excel to download every filtered row.'),
    heading(t('Plan d’action','Action plan'))+box(78,107,484,60,low)+text(96,137,t('Vérifier les lignes sources','Review source rows'),20)+tick(526,137)+
    ['PDF','Excel','Word','PowerPoint'].map((name,i)=>pop(.3+.1*i,button(78+i*122,198,116,name,i===1,17))).join('')+
    pop(4.28,box(78,192,484,70,mint)+file(98,206)+text(149,227,deadline+'.xlsx',20,green,1)+tick(527,226)),
    [[1.77,290,140,0],[4.04,254,214],[5.38,465,250,0]])],

 projects:()=>[
  scene(t('Créer','Create'),t('Dans « Projets », créez un projet. Donnez-lui un nom qui aidera votre équipe à le retrouver.','In Projects, create a new project. Give it a name your team will recognise.'),
    heading(t('Nouveau projet','New project'))+field(78,128,484,t('Nom du projet','Project name'),sub,1.08,1.4)+
    button(330,214,232,t('Créer le projet','Create project'))+status(4.5,sub),
    [[.85,99,164],[1.6,383,183,0],[4.3,462,232],[5.75,520,250,0]]),
  scene(t('Suivi','Track'),t('Ajoutez un relevé daté. Associez l’identifiant et le statut, puis confirmez le sens des statuts.','Add a dated snapshot. Map the ID and status, then confirm which statuses are open or closed.'),
    pop(0,heading(t('Suivi périodique','Periodic review'))+button(78,126,269,t('Ajouter un relevé','Add snapshot'),false),1.27)+
    pop(1.23,heading(t('Ajouter un relevé','Add snapshot'))+tag(355,60,205,source)+
    text(79,142,id,18,muted,1)+pick(227,118,123,'ID')+text(379,142,'A01',20)+text(79,199,t('Statut','Status'),18,muted,1)+
    pick(227,175,123,t('État','State'))+pop(3.47,tag(366,180,185,t('Ouvert','Open'),peach,orange))+
    button(268,233,294,t('Enregistrer le relevé','Save snapshot'))),
    [[1,224,145],[2.5,319,139],[3.3,319,197],[5.38,441,247]]),
  scene(t('Partager','Share'),t('Cliquez sur « Partager ». Relisez le contenu avant d’activer le partage. Les relevés détaillés restent privés.','Select Share and review the content before enabling sharing. Detailed snapshots stay private.'),
    heading(sub)+button(395,55,167,t('Partager','Share'))+
    pop(1.59,box(78,119,484,88,low)+text(100,145,t('Contenu partagé','Shared content'),21,ink,1)+
    text(100,181,t('Objectif, synthèse, actions et commentaires','Goal, brief, tasks and comments'),18,muted)+
    button(298,224,264,t('Activer le partage','Enable sharing'))),
    [[1.38,484,73],[2.67,174,174,0],[3.49,402,173,0],[5.25,441,241]]),
  scene(t('Accès','Access'),t('Copiez le lien de lecture ou de modification et envoyez-le vous-même. Toute personne ayant le lien peut l’utiliser.','Copy the view or edit link and send it yourself. Anyone with the link can use it.'),
    heading(t('Liens de partage','Sharing links'))+[t('Lecture seule','View only'),t('Modification','Editor')].map((s,i)=>
    pop(.11+i*.17,box(78,112+i*80,484,70,low)+text(98,147+i*80,s,20,ink,1)+
    button(350,124+i*80,197,t('Copier le lien','Copy link'),!i))).join('')+
    pop(3.7,box(350,124,197,46,mint)+tick(379,147)+text(405,147,t('Lien copié','Link copied'),18,green,1)),
    [[1.4,258,221,0],[2.46,249,139,0],[3.56,451,144],[4.62,542,177,0]])],
 simulation:()=>[
  scene(t('Choisir','Choose'),t('Dans « Intelligence », ouvrez « Tester un objectif ». Vous pouvez commencer sans fichier.','In Intelligence, choose Check a target. You can start without a file.'),
    heading(t('Simulations','Simulations'))+[t('Changer un délai','Change a deadline'),t('Comparer un indicateur','Compare a KPI'),t('Tester un objectif','Check a target'),t('Planifier une charge','Plan workload')].map((s,i)=>{
     const x=78+(i%2)*248,y=112+(i>1?79:0)
     return pop(i*.09,box(x,y,236,67,low)+center(x+118,y+33,s,18,muted)+(i===2?pop(2.84,box(x,y,236,67,sky,10,accent)+center(x+118,y+33,s,18,accent)):''))
    }).join(''),
    [[1.25,435,147,0],[2.6,190,216],[4.46,307,252,0]]),
  scene(t('Effectifs','Counts'),t('Sur 100 dossiers, 76 sont favorables et 8 restent inconnus. Le total inclut les inconnus.','Of 100 cases, 76 are positive and 8 are unknown. Include the unknown cases in the total.'),
    heading(t('Tester un objectif','Check a target'))+field(78,127,231,t('Population totale','Total population'),'100',.92,.48)+
    field(329,127,233,t('Cas favorables','Confirmed positive'),'76',2.45,.42)+field(78,209,231,t('Résultats inconnus','Unknown results'),'8',3.95,.32),
    [[.79,105,159],[2.27,348,159],[3.8,100,240],[5,371,248,0]]),
  scene(t('Cible','Target'),t('Fixez un objectif de 80 % et cliquez sur « Simuler ». Trace calcule les deux résultats extrêmes.','Set a target of 80% and select Run simulation. Trace calculates the best and worst outcomes.'),
    heading(t('Tester un objectif','Check a target'))+field(78,129,484,t('Objectif minimum (%)','Minimum target (%)'),'80',1.22,.75)+
    button(346,218,216,t('Simuler','Run simulation'))+pop(4.23,box(78,231,236,13,sky,6)+grow(4.27,78,box(78,231,236,13,accent,6))),
    [[1.08,102,168],[2.57,312,169,0],[4.07,449,235],[5.62,522,266,0]]),
  scene(t('Lecture','Interpret'),t('Le taux peut varier de 76 à 84 %. Pour atteindre 80 %, au moins 4 des 8 inconnus doivent être favorables.','The rate could be 76–84%. To reach 80%, at least 4 of the 8 unknowns must be positive.'),
    heading(t('Objectif encore indéterminé','Target still uncertain'))+
    box(115,161,410,19,low,9)+grow(.6,177,box(177,161,286,19,'#9b95ff',9))+
    pop(1.03,dot(177,170,11,accent)+center(177,133,'76 %',22,accent))+
    pop(1.4,dot(463,170,11,accent)+center(463,133,'84 %',22,accent))+
    pop(2.23,path('M320 140V204',orange,3)+tag(259,203,122,'80 %',peach,orange,21))+
    pop(3.36,Array.from({length:8},(_,i)=>pop(3.39+i*.1,dot(208+i*32,264,9,i<4?green:'#d1d6e8'))).join('')),
    [[1.63,198,174,0],[2.42,448,174,0],[3.1,354,218,0],[5.2,331,265,0]])],
 documents:()=>[
  scene(t('Modèle','Template'),t('Dans « Documents », sélectionnez le modèle « Compte rendu de réunion ».','In Documents, choose the Meeting minutes template.'),
    heading('Documents')+pop(.1,box(78,109,484,71,sky)+file(98,123,accent)+text(156,144,doc,21,accent,1))+
    pop(.28,box(78,193,484,71,low)+file(98,207,muted)+text(156,228,t('Fiche de décision','Decision record'),21,muted,1))+
    pop(3.15,tick(530,144,accent)),[[1.5,333,222,0],[2.94,323,139],[4.6,458,173,0]]),
  scene(t('Notes','Notes'),t('Collez vos notes. Pour séparer les décisions des actions, utilisez les libellés montrés dans l’exemple.','Paste your notes. Use the labels shown here to separate decisions from tasks.'),
    heading(t('Notes ou transcription','Notes or transcript'))+box(78,107,484,102,white,10,line)+
    type(.87,95,137,t('Décision : Valider le lot.','Decision: Approve the batch.'),1.37)+
    type(2.37,95,179,t('Action : Prévenir le client.','Action: Notify the client.'),1.43)+
    button(260,222,302,t('Ajouter au document','Add to document')),
    [[.68,105,132],[1.67,504,187,0],[4.99,441,240]]),
  scene(t('Relire','Review'),t('Après l’ajout au document, relisez les rubriques et les actions. Complétez le nom du responsable.','After adding the notes, review the sections and tasks. Fill in the name of the task owner.'),
    heading(t('Décisions','Decisions'))+pop(.46,text(79,120,t('Valider le lot.','Approve the batch.'),22))+
    path('M78 156H562',line,1.6)+pop(1.2,text(79,190,t('Action 1','Task 1'),18,muted,1)+text(79,229,t('Prévenir le client.','Notify the client.'),21,ink,1))+
    field(344,190,218,t('Responsable','Owner'),'Camille',3.14,.86),
    [[1.89,293,222,0],[3.03,363,224],[4.42,475,241,0]]),
  scene(t('Word','Word'),t('Enregistrez le brouillon dans ce navigateur, puis cliquez sur « Word » pour télécharger le fichier modifiable.','Save the draft in this browser, then click Word to download an editable file.'),
    heading(doc)+button(78,116,249,save,false)+button(342,116,220,'Word')+arrowDown(379,139)+
    pop(1.42,tick(110,139))+pop(3.98,box(78,190,484,78,mint)+file(98,207)+text(157,228,doc+'.docx',19,green,1)),
    [[1.21,201,133],[3.75,479,133],[5.24,502,251,0]])],
 routines:()=>[
  scene(t('Projet','Project'),t('Ouvrez « Automatisations » et cliquez sur « Régler le suivi » dans un projet existant.','Open Automations and select Edit review on an existing project.'),
    heading(t('Contrôles récurrents','Recurring reviews'))+box(78,113,484,149,low)+text(99,151,sub,23,ink,1)+
    button(99,194,228,t('Ouvrir le projet','Open project'),false)+button(340,194,203,t('Régler le suivi','Edit review'))+
    pop(3.8,tick(508,149)),
    [[1.23,255,140,0],[3.55,437,213],[5,486,236,0]]),
  scene(t('Fréquence','Frequency'),t('Choisissez « Chaque semaine » puis la date du premier contrôle. Le jour choisi sera repris chaque semaine.','Choose Weekly, then pick the first review date. The same weekday will repeat each week.'),
    label(t('Fréquence','Frequency'))+pick(78,100,484,t('Chaque semaine','Weekly'))+
    pop(1.5,label(t('Prochain contrôle','Next review'),179)+Array.from({length:5},(_,i)=>{
      const x=85+95*i,cell=box(x,201,80,68,low)+center(x+40,219,current(i,t),16,muted)+center(x+40,249,4+i,22)
      return cell+(i===0?pop(3.62,box(x,201,80,68,accent)+center(x+40,219,current(i,t),16,white)+center(x+40,249,4,22,white)):'')
    }).join('')),[[1.3,536,123],[2.33,415,225,0],[3.48,119,247],[4.79,240,255,0]]),
  scene(t('Horaire','Time'),t('Indiquez l’heure et le fuseau de référence. Vérifiez le prochain rappel affiché avant d’enregistrer.','Enter the time and time zone. Check the next reminder before saving.'),
    field(78,81,181,t('Heure du rappel','Reminder time'),'09:00',.9,.86)+
    text(278,81,t('Fuseau horaire','Time zone'),17,muted,1)+pick(278,98,284,'Europe/Paris')+
    pop(2.55,tag(78,164,472,t('Prochain rappel · lundi 4, 09 h 00','Next reminder · Monday 4, 09:00')))+
    button(334,225,228,save)+status(5,t('Suivi enregistré','Review saved')),
    [[.76,118,115],[2.33,536,121],[3.53,331,182,0],[4.82,442,247],[5.87,527,248,0]]),
  scene(t('Calendrier','Calendar'),t('Ouvrez « Ajouter au calendrier ». Téléchargez le fichier .ics, puis importez-le dans votre agenda.','Choose Add to calendar. Download the .ics file and import it into your calendar.'),
    heading(sub)+button(78,111,284,t('Ajouter au calendrier','Add to calendar'),false)+
    pop(1.59,box(78,174,484,96,low)+text(100,199,t('Préparer dans Google Agenda','Open in Google Calendar'),19,muted)+
    button(94,217,341,t('Télécharger le fichier .ics','Download .ics file'))+pop(4.25,file(482,197)+tick(525,244))),
    [[1.4,226,123],[2.57,311,201,0],[4.05,287,234],[5.6,466,244,0]])],
 connections:()=>[
  scene(t('Source','Source'),t('Utilisez une feuille Google déjà publique. Pour des données privées, importez un fichier Excel ou CSV.','Use a Google sheet that is already public. For private data, import an Excel or CSV file instead.'),
    heading(t('Connexions','Connections'))+box(78,109,484,158,low)+file(103,134)+text(165,157,'Google Sheets',25,ink,1)+
    button(98,199,314,t('Coller un lien publié','Paste a published link'))+tag(369,136,172,t('Lecture seule','Read only')),
    [[1.5,263,143,0],[3.23,445,150,0],[5.06,274,218]]),
  scene(t('Lien','Link'),t('Collez le lien de publication CSV qui contient « /d/e/ » puis « /pub ». Affichez l’aperçu.','Paste a published CSV link containing “/d/e/” and “/pub”, then show the preview.'),
    heading('Google Sheets')+field(78,125,484,t('Lien de la source','Source URL'),'…/spreadsheets/d/e/…/pub?output=csv',1.17,2.1)+
    button(293,217,269,t('Afficher l’aperçu','Show preview')),
    [[.92,96,159],[1.84,533,195,0],[4.84,434,233]]),
  scene(t('Mémoriser','Save'),t('Vérifiez les lignes, dépliez l’option de mémorisation puis enregistrez la source sur cet appareil.','Check the rows, expand the option to remember the source and save it on this device.'),
    heading(t('Aperçu','Preview'))+tag(295,59,267,t('3 lignes · 2 colonnes','3 rows · 2 columns'))+
    pop(0,box(78,111,484,100,low)+text(102,136,'ID',19,muted,1)+text(317,136,t('Statut','Status'),19,muted,1)+
    path('M95 158H545',line,1.5)+text(102,184,'A01')+text(317,184,t('Ouvert','Open'),20,green)+
    button(78,222,484,t('Mémoriser cette source sur l’appareil','Remember this source on this device'),false),2.84)+
    pop(2.77,field(78,125,484,t('Nom de la source','Source name'),sub,2.9,.95)+button(142,213,420,t('Mémoriser sur cet appareil','Save on this device'))),
    [[1.15,360,182,0],[2.58,312,241],[4.88,403,228]]),
  scene(t('Suivi','Track'),t('Cliquez sur « Créer un suivi ». Vérifiez la date, les colonnes et le sens des statuts avant d’enregistrer.','Select Start tracking. Check the date, columns and status meanings before saving.'),
    pop(0,heading(sub)+button(78,127,231,t('Créer un suivi','Start tracking'))+button(321,127,241,t('Lier à un projet','Link to project'),false),1.8)+
    pop(1.72,heading(t('Ajouter un relevé','Add snapshot'))+text(78,127,id,18,muted,1)+text(331,127,t('Statut','Status'),18,muted,1)+
    pick(78,149,229,'ID')+pick(331,149,231,t('Statut','Status'))+button(273,222,289,t('Enregistrer le relevé','Save snapshot'))),
    [[1.55,214,143],[2.68,238,167,0],[3.6,496,168,0],[5.37,449,237]])]
 }
}

export function guideScenes(key,t){
 return film(t)[topic(key)]()
}
const icons={
 play:'<path d="M7 4L20 12 7 20Z" fill="currentColor"/>',
 pause:'<path d="M8 5V19M16 5V19" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
 replay:path('M5 10A8 8 0 1 1 5 15M5 4v6h6','currentColor',2),
 grid:path('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','currentColor',1.8)
}
const icon=k=>`<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">${icons[k]}</svg>`
const clock=s=>'0:'+String(Math.floor(s)).padStart(2,'0')
const ease=t=>1-(1-clamp(t))**3
const fade=t=>.5-.5*Math.cos(Math.PI*clamp(t))
function prepare(root,scene){
 const layer=root.querySelector('.tf-scene')
 layer.innerHTML=scene.art
 const cursor=root.querySelector('.tf-mouse')
 const pulse=root.querySelector('.tf-pulse')
 const keys=[[0,561,279,0],...scene.keys]
 const reveal=[...layer.querySelectorAll('[data-in]')].map(el=>[el,+el.dataset.in,+el.dataset.out])
 const typed=[...layer.querySelectorAll('[data-type]')].map(el=>[el.firstElementChild,el.textContent,+el.dataset.type,+el.dataset.seconds])
 const charts=[...layer.querySelectorAll('[data-grow]')].map(el=>[el,+el.dataset.grow,+el.dataset.x])
 return (s,still)=>{
  layer.setAttribute('transform','translate(0 '+(still?0:8*(1-ease(s/.34)))+')')
  for(const [el,start,end] of reveal){
   const f=ease((s-start)/.3)*clamp((end-s)/.14)
   el.setAttribute('opacity',f)
   el.setAttribute('transform','translate(0 '+(still?0:10*(1-f))+')')
  }
  for(const [el,str,start,dt] of typed){
   const pos=clamp((s-start)/dt)
   const value=str.slice(0,Math.floor(pos*str.length))+(pos>0&&pos<1?'│':'')
   if(el.textContent!==value)el.textContent=value
  }
  for(const [el,start,x] of charts){
   const f=ease((s-start)/.76)
   el.setAttribute('transform',`translate(${x} 0) scale(${f} 1) translate(${-x} 0)`)
  }
  const i=keys.findLastIndex(([at])=>at<=s)
  const [a,x,y,tap=1]=keys[i]
  const [b,u,v]=keys[i+1]||[chapter,x,y]
  const f=fade(1-(b-s)/Math.max(.05,Math.min(1.02,(b-a)*.8)))
  const down=tap&&s-a<.25?Math.sin((s-a)*Math.PI*4):0
  cursor.setAttribute('transform',`translate(${x+f*(u-x)} ${y+f*(v-y)}) scale(${1-.18*down})`)
  cursor.setAttribute('opacity',still?0:clamp(s/.3)*clamp((chapter-s)/.32))
  pulse.setAttribute('transform',`translate(${x} ${y}) scale(${.15+1.6*ease((s-a)/.68)})`)
  pulse.setAttribute('opacity',tap&&!still ? .82*clamp(1-(s-a)/.68) : 0)
 }
}
function theatre(){
 return `<svg class="tf-film" viewBox="0 0 640 338" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <g opacity=".54">
  ${Array.from({length:7},(_,i)=>path(`M-10 ${136-i*13}Q80 ${-14-i*12} 201 ${63-i*8}T432 -60`,'var(--tf-swirl)',2)).join('')}
  ${Array.from({length:7},(_,i)=>path(`M244 389Q278 ${305-i*18} 439 ${312-i*12}T686 ${170-i*21}`,'var(--tf-swirl)',2)).join('')}
  </g>
  <g opacity=".45">${Array.from({length:20},(_,i)=>dot(588+i%5*11,8+Math.floor(i/5)*11,2,'var(--tf-swirl)')+dot(11+i%5*11,297+Math.floor(i/5)*11,2,'var(--tf-swirl)')).join('')}</g>
  ${box(53,42,534,267,'var(--tf-under)',24)}
  ${box(47,32,546,268,white,24)}
  <g class="tf-scene"></g>
  <g class="tf-pulse" fill="none" stroke="${accent}" stroke-width="2.4"><circle r="19"/></g>
  <g class="tf-mouse"><path d="M0 0L7 36L15 25L24 40L31 36L22 21L36 20Z" fill="${ink}" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/></g>
 </svg>`
}
let release
export function openGuide(key,ctx){
 release?.()
 const {modal,t}=ctx, name=topic(key), steps=guideScenes(name,t)
 const labels={play:t('Lire','Play'),pause:t('Pause','Pause'),replay:t('Revoir','Replay')}
 const title=guideInfo(name,t).title
 const mq=window.matchMedia('(prefers-reduced-motion: reduce)')
 const nav=steps.map(({label},i)=>`<button type="button" class="tf-step" data-chapter="${i}" aria-label="${clean(label)} · ${clock(i*chapter)}">${clean(label)}</button>`).join('')
 const transcript=steps.map(({label,caption},i)=>`<li><button type="button" data-chapter="${i}">${clock(i*chapter)} · ${clean(label)}</button>${clean(caption)}</li>`).join('')
 modal(title,`<div class="tf-player" data-topic="${name}">
   <div class="tf-screen">
    <button class="tf-stage" type="button" tabindex="-1">${theatre()}</button>
    <div class="tf-controls">
     <button class="tf-play" type="button"></button>
     <output aria-live="off">0:00</output>
     <input class="tf-scrub" type="range" min="0" max="${duration}" step="0.1" value="0" aria-label="${t('Position dans le tutoriel','Tutorial position')}">
     <span>${clock(duration)}</span>
     <button class="tf-again" type="button" aria-label="${t('Reprendre au début','Play from the start')}">${icon('replay')}</button>
    </div>
   </div>
   <div class="tf-nav" role="group" aria-label="${t('Chapitres','Chapters')}">${nav}</div>
   <div class="tf-subtitles"><p class="tf-caption" aria-live="polite" aria-atomic="true"></p>
    ${steps.map(({caption})=>`<p class="tf-caption" aria-hidden="true">${clean(caption)}</p>`).join('')}
   </div>
   <div class="tf-more">
    <button class="tf-read" type="button" aria-expanded="false" aria-controls="tf-script">${t('Version texte','Transcript')}</button>
    <button type="button" data-act="reels">${icon('grid')}${t('Tous les tutoriels','All tutorials')}</button>
   </div>
   <ol id="tf-script" hidden>${transcript}</ol>
  </div>`,true)
 const dialog=document.getElementById('dialog')
 const player=dialog.querySelector('.tf-player')
 const el=q=>player.querySelector(q)
 const play=el('.tf-play'),stage=el('.tf-stage'),scrub=el('.tf-scrub'),stamp=el('output')
 const caption=el('.tf-caption[aria-live]'),tabs=[...player.querySelectorAll('.tf-step')]
 const read=el('.tf-read'),script=el('#tf-script')
 const events=new AbortController()
 const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:events.signal})
 // Still frames preserve the action label instead of showing the confirmation only.
 const stills={
  home:[1.6,3.3,4,4], projects:[3.8,5.3,5,3.3],
  setup:[5.3,5,5,5], results:[5,4.7,5.3,3.5],
  connections:[4,4,4.3,5], documents:[5,4.8,5,3.4],
  simulation:[5,5,3.5,5.6], routines:[5,5,4,3.7]
 }
 let playing=false,time=0,last=0,frame=0,index=-1,paint
 function draw(){
  const i=Math.min(steps.length-1,Math.floor(time/chapter))
  if(i!==index){
   index=i
   tabs.forEach((tab,k)=>k===i?tab.setAttribute('aria-current','step'):tab.removeAttribute('aria-current'))
   caption.textContent=steps[i].caption
   paint=prepare(player,steps[i])
  }
  // With reduced motion, show the outcome of each action without cursor travel.
  paint(mq.matches?stills[name][i]:Math.max(playing?0:.64,time-chapter*i),mq.matches)
  if(stamp.textContent!==clock(time))stamp.textContent=clock(time)
  scrub.value=time
  scrub.style.setProperty('--tf-percent',(100*time/duration)+'%')
  scrub.setAttribute('aria-valuetext',clock(time)+' / '+clock(duration)+' · '+steps[i].label)
 }
 function update(){
  const action=playing?'pause':time>=duration?'replay':'play'
  play.innerHTML=icon(action)
  play.title=labels[action]
  play.setAttribute('aria-label',labels[action])
  stage.setAttribute('aria-label',labels[action]+' · '+title)
 }
 function stop(){
  playing=false
  cancelAnimationFrame(frame)
  update()
 }
 const cleanup=()=>{
  events.abort()
  cancelAnimationFrame(frame)
  playing=false
  if(release===cleanup)release=null
 }
 release=cleanup
 function tick(now){
  if(!dialog.open||!player.isConnected)return cleanup()
  if(!playing)return
  time=Math.min(duration,time+Math.max(0,now-last)/1000)
  last=now
  draw()
  if(time>=duration)return stop()
  frame=requestAnimationFrame(tick)
 }
 function start(){
  if(playing)return
  if(time>=duration)time=0
  playing=true
  last=performance.now()
  draw()
  update()
  frame=requestAnimationFrame(tick)
 }
 function toggle(){playing?stop():start()}
 on(stage,'click',toggle)
 on(play,'click',toggle)
 on(el('.tf-again'),'click',()=>{stop();time=0;start()})
 on(scrub,'input',()=>{
  time=Number(scrub.value)
  stop()
  draw()
 })
 on(player,'click',e=>{
  const jump=e.target.closest('[data-chapter]')
  if(!jump)return
  time=Number(jump.dataset.chapter)*chapter
  last=performance.now()
  draw();update()
  if(script.contains(jump)){
   play.focus({preventScroll:true})
   dialog.scrollTop=0
  }
 })
 on(read,'click',()=>{
  script.hidden=!script.hidden
  read.setAttribute('aria-expanded',String(!script.hidden))
  if(!script.hidden){stop();script.scrollIntoView({block:'nearest'})}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)stop()})
 on(mq,'change',()=>{stop();draw()})
 on(dialog,'close',()=>{if(!dialog.open||!player.isConnected)cleanup()})
 if(mq.matches){draw();update()}else start()
}
