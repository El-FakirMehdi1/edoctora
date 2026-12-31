// Exécuter depuis front-end, sur le build local. Toutes les réponses HTTP métier sont simulées.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
  const server=await (await import('vite')).preview({preview:{host:'127.0.0.1',port:3171,strictPort:true}})

  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome',headless:true})
  try {
  const page=await browser.newPage({locale:'fr-FR'})
  page.setDefaultTimeout(4500)
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin==='http://127.0.0.1:3171')return route.continue()
    return route.fulfill({body:''})
  })
  const erreurs=[]
  page.on('pageerror',e=>erreurs.push(page.url().split('3171/').pop()+' '+e.message))
  const sujets=Array.from({length:108},(_,idx)=>{
    const cedId=1+Math.floor(idx/36),laboId=1+Math.floor(idx/18),profId=1+Math.floor(idx/9)
    return {id:idx+1,titre:'Sujet '+(idx+1),cedId,ced:'Centre '+cedId,laboId,laboratoire:'Laboratoire '+laboId,profId,professeur:'Professeur '+profId,formationId:cedId,formation:'Doctorat '+cedId,publie:false,eligible:idx!==0}
  })
  const resultats=sujets.map((sujet, i) => ({
    sujet, id:i+1, commission:i+1, candidatId:i+1, candidat:'Test '+i, etat:'Validé labo',
    decision:['LP','LA','ABSENT','NOT_ADMIS'][i%4], eligible:true, publier:false
  }))
  let calendrier
  let diffusions=0
  const publication=[]
  await page.route('**/api/**',route=>{
    const req=route.request(),url=req.url()
    if(req.method()==='POST'&&url.includes('/flux/publication/'))publication.push([url.split('/').at(-1),req.postDataJSON()])
    if(['POST','PUT'].includes(req.method()) && url.includes('/calendrier')){
      calendrier={...req.postDataJSON(),id:1,diffuse:false,etat:'À venir'}
    }
    if(req.method()==='POST'&&url.includes('/periodes/diffuser')){
      diffusions++
      calendrier.diffuse=true
    }
    let json={results:[],count:0}
    if (/\/professeur\/(sujets|formations-doctorales|professeurs)\/?$/.test(url)) json=[]
    if (url.includes('/labo-candidats-joined/')) json=[]
    if (url.includes('/periodes')) json=calendrier?[calendrier]:[]
    if (['POST','PUT'].includes(req.method()) && url.includes('/calendrier')) json=calendrier
    if (req.method()==='PATCH' && url.includes('/publier-sujets/2/?publier=true')) {
      return route.fulfill({status:409,json:{code:'SUJETS_FERMEE',message:'Publication des sujets : horaire de test.'},
        headers:{'Access-Control-Allow-Origin':'*'}})
    }
    if (url.includes('/get-all-sujets/')) json={count:108,results:sujets.map(s=>({
      id:s.id,titre:s.titre,professeur:{nom:'Test',prenom:'Prof'},formationDoctorale:{titre:s.formation},publier:false
    }))}
    if (url.includes('/get-all-resultats/')) json={results:[]}
    if (url.includes('/pole/pv-global')) json={commissions:[{commissionId:10,nombreEvaluations:0}],lignes:[],ceds:[],laboratoires:[],incoherences:[],compteurs:{}}
    if (url.includes('/pole/rapports-commissions')) json=[]
    if (/get-ced-(candidats|inscriptions|resultats)/.test(url)) json={results:[{
      id:1,candidatureId:91,nom:'El Idrissi',prenom:'Sara',sujet:'Eau durable',decision:'LP',
      cne:'TEST',telCandidat:'0100',email:'test@example.invalid',valider:true,publier:false
    }]}
    if (url.includes('/resultats') && url.includes('/flux/')) {
      // Les périmètres sont fournis par l'API. Le contrôle des droits se teste en Spring.
      const lignes=resultats.filter(({sujet})=>{
        if(url.includes('/ced/')) return sujet.cedId===2
        if(url.includes('/labo/')) return sujet.laboId===3
        if(url.includes('/professeur/')) return sujet.profId===5
          return true
        })
        json={lignes:lignes.map(x=>({...x,etat:url.includes('/labo/')?'Transmis':x.etat}))}
      }
      if(req.method()==='POST'&&url.includes('/flux/publication/'))json={nombrePublies:req.postDataJSON().length,ignores:0}
      return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,OPTIONS','Access-Control-Allow-Headers':'*'}})
    })
    await page.addInitScript(()=>{
      const payload={sub:'fixture',user_id:1,roles:[location.pathname.startsWith('/candidat-dashboard')?'candidat':location.pathname.split('/')[1]==='ced-dashboard'?'directeur_ced':location.pathname.split('/')[1]==='professeur-dashboard'?'professeur':location.pathname.split('/')[1]==='labo-dashboard'?'directeur_labo':'directeur_pole'],exp:Math.floor(Date.now()/1000)+1000}
      localStorage.setItem('access_token','e30.'+btoa(JSON.stringify(payload))+'.e30')
      localStorage.setItem('accessToken','e30.'+btoa(JSON.stringify(payload))+'.e30')
      localStorage.setItem('user',JSON.stringify({nom:'Test',prenom:'Pole',role:payload.roles[0]}))
    })
    const go=path=>page.goto('http://127.0.0.1:3171/pole-dashboard/'+path)
    const click=name=>page.getByRole('button',{name}).first().click()
    const count=()=>page.locator('tbody tr').count()
    try{
    await go('sujets')
    await page.getByText('Sujet 2',{exact:true}).first().waitFor()
    assert.equal(await page.locator('table').count(),1)
    page.once('dialog',dialog=>dialog.accept())
    await page.locator('tr').filter({has:page.getByText('Sujet 2',{exact:true})}).first()
        .getByRole('button',{name:'Publier',exact:true}).click()
    await page.getByText('Publication des sujets : horaire de test.',{exact:true}).first().waitFor()
    assert.equal(await page.getByText(/poss.de d.j. des candidatures/).count(),0)
    await page.getByPlaceholder(/Filtrer par titre|Filtrer par sujet/i).first().fill('Sujet 100')
    assert.equal(await count(),1)
    await go('resultats')
    await click(/PV global/)
    const rapports=page.waitForResponse(r=>r.url().includes('/pole/rapports-commissions'))
    await click(/Rapports des commissions/)
    await rapports
    await page.getByRole('heading',{name:'Rapports des commissions'}).waitFor()
    await click(/Retour au PV global/)
    await page.route('**/api/pole/publication/**', route => {
      const url = new URL(route.request().url())
      const json = url.pathname.endsWith('/formations')
        ? [{id:12, titre:'Informatique', cedId:3, cedTitre:'Sciences'}]
        : {nombreEvaluations:2, nombreValides:2, nombreNonValides:0, publicationAutorisee:true,
          listePrincipale:[{id:71,candidatId:3,nom:'Test',prenom:'LP',sujet:'Sujet LP',decision:'LP',valider:true,publier:false},
            {id:72,candidatId:4,nom:'Test',prenom:'Ancien',sujet:'Sujet publie',decision:'LP',valider:true,publier:true}],
          listeAttente:[]}
      return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}})
    })
    await page.route('**/api/professeur/calendrier',route=>route.fulfill({json:[
      {id:1,action:'ENTRETIENS',dateDebut:'2026-11-01',dateFin:'2026-11-30'}
    ],headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}}))
    await go('communiquer')
    await page.locator('#publication-ced').selectOption('3')
    await page.locator('#publication-formation').selectOption('12')
    assert.equal(await page.locator('#publication-debut').inputValue(),'2026-11-01')
    assert.equal(await page.locator('#publication-fin').inputValue(),'2026-11-30')
    await click(/Consulter les listes/)
    page.once('dialog',d=>d.accept())
    const publicationLP = page.waitForResponse(r=>r.url().endsWith('/flux/publication/LP') && r.request().method()==='POST')
    await page.getByRole('button',{name:'Publier LP',exact:true}).click()
    await publicationLP
    assert.deepEqual(publication.at(-1),['LP',[71]])
    await page.unroute('**/api/professeur/calendrier')
    console.log('OK calendrier, formation et publication LP sans doublon')
    await go('calendrier')
    await click(/Ajouter une p.riode/)
    await page.locator('#calendrier-action').click()
    await page.getByRole('option',{name:'Choix des sujets'}).click()
    await page.locator('#calendrier-date-debut').fill('2027-01-09')
    await page.locator('#calendrier-date-fin').fill('2027-01-22')
    await page.locator('input[type=time]').first().fill('10:00')
    await page.locator('input[type=time]').last().fill('20:00')
    await click(/^Ajouter$/)
    await page.getByText('Brouillon',{exact:true}).first().waitFor()
    assert.equal(calendrier.action,'CANDIDATURES')
    assert.equal(calendrier.heureDebut,'10:00')
    page.once('dialog',dialog=>dialog.accept())
    await click(/Diffuser le calendrier/)
    await page.getByText('Brouillon',{exact:true}).first().waitFor({state:'hidden'})
    assert.equal(diffusions,1)
    await click(/Modifier/)
    assert.equal(await page.locator('input[type=time]').first().inputValue(),'10:00')
    await page.locator('#calendrier-date-fin').fill('2027-01-23')
    await click(/^Enregistrer$/)
    await page.getByText('Brouillon',{exact:true}).first().waitFor()
    assert.equal(calendrier.dateFin,'2027-01-23')
    console.log('OK calendrier du Pôle : ajout, diffusion, modification et horaires')
    for(const section of ['candidats','resultats','inscrits']){
      await page.goto('http://127.0.0.1:3171/ced-dashboard/'+section)
      const ligne=page.locator('tbody tr').first()
      await ligne.filter({hasText:'Eau durable'}).waitFor()
      assert.match(await ligne.innerText(),/El Idrissi/)
      assert.match(await ligne.innerText(),/Eau durable/)
      if(section==='resultats')assert.match(await ligne.innerText(),/Accepté/)
      assert.equal(await page.getByRole('button',{name:/Valider|Transmettre|Publier|PV/}).count(),0)
    }
    console.log('OK consultations du CED et statut LP')
    for(const [role,path,level] of [['professeur','/professeur-dashboard/resultats','id'],['labo','/labo-dashboard','profId']]){
     await page.goto('http://127.0.0.1:3171'+path)
     if(role==='labo')await click('Résultats')
     await page.locator('table tbody tr').first().waitFor()
     await page.getByRole('button',{name:'Filtres',exact:true}).first().waitFor()
     await click('Filtres')
     const controls=await page.locator('select[name]').evaluateAll(nodes=>nodes.map(s=>s.name))
     assert.equal(controls[0],level)
     assert.equal(await page.locator('table').count(),1)
     if(role==='professeur')assert.ok(await page.getByText(/PV individuel/).count())
     if(role==='labo')assert.ok(await page.getByText(/Valider pour le pôle/).count())
     console.log('OK',role,controls)
    }
    // Une même session multi-rôles doit permettre un aller-retour sans modifier les droits.
    await page.addInitScript(()=>{
      if (!location.pathname.startsWith('/professeur-dashboard') && !location.pathname.startsWith('/labo-dashboard')) return
      const claims={sub:'fixture',user_id:1,roles:['professeur','directeur_labo'],exp:Math.floor(Date.now()/1000)+1000}
      const token='e30.'+btoa(JSON.stringify(claims))+'.e30'
      localStorage.setItem('accessToken',token)
      localStorage.setItem('access_token',token)
    })
    await page.goto('http://127.0.0.1:3171/professeur-dashboard/resultats')
    const changer=page.getByRole('button',{name:/Changer de r.le/}).first()
    await changer.click()
    await page.getByRole('menuitem',{name:/Directeur Labo/i}).click()
    await page.waitForURL(/labo-dashboard/)
    await changer.click()
    await page.getByRole('menuitem',{name:/Professeur/i}).click()
    await page.waitForURL(/professeur-dashboard/)
    console.log('OK changement Professeur / Labo et retour')

    // Interface candidat : utiliser les routes normales avec une API simulée en mémoire.
    const demandes=[]
    let diplomes=[]
    const catalogue=sujets.slice(0,4).map(s=>({
      ...s, publie:true, professeur:{id:s.profId,nom:'Test',prenom:'Prof'},
      formationDoctorale:{id:1,titre:'Informatique',ced:{titre:'Centre 1'}}
    }))
    let phase='CANDIDATURES'
    let decisions=[]
    const choix=[]
    const allerCandidat=path=>page.goto('http://127.0.0.1:3171/candidat-dashboard/'+path)
    await page.route('**/api/**',route=>{
      const req=route.request(), url=new URL(req.url()).pathname.replace(/\/$/,'')
      const reponse=json=>route.fulfill({json,headers:{
        'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,DELETE,OPTIONS',
        'Access-Control-Allow-Headers':'*'
      }})
      if(req.method()==='OPTIONS')return reponse({})
      if(url.endsWith('/campagne')) return reponse(phase?[{action:phase,etat:'Ouverte',dateDebut:'2027-01-01',dateFin:'2027-01-31'}]:[])
      if(url.endsWith('/parcours'))return reponse({results:diplomes,count:diplomes.length})
      if(url.endsWith('/info'))return reponse({nom:'Test',prenom:'Étudiant',email:'test@example.invalid',cne:'TEST',cin:'TEST'})
      if(url.endsWith('/suivi'))return reponse({
        total:demandes.length,confirmes:demandes.filter(x=>x.confirmed).length,
        inscription:choix.length?'En attente de dépôt':'Aucun choix final',
        convocations:[],resultats:[],etat:null,commentaire:''
      })
      if(url.endsWith('/get-base-config'))return reponse({maxSujetPostuler:3})
      if(url.endsWith('/get-published-subjects'))return reponse({results:catalogue,count:catalogue.length})
      if(url.endsWith('/notifications'))return reponse({results:decisions,count:decisions.length})
      if(url.endsWith('/postules')&&req.method()==='POST'){
        const sujet=catalogue.find(s=>s.id===req.postDataJSON().sujet)
        const postulation={id:500+sujet.id,sujet,confirmed:false,selected:false}
        demandes.push(postulation)
        return reponse(postulation)
      }
      if(url.includes('/postules/')&&req.method()==='DELETE'){
        const i=demandes.findIndex(x=>x.id===Number(url.split('/').at(-1)))
        if(i<0)throw Error('Identifiant de retrait inconnu')
        demandes.splice(i,1)
        return reponse({})
      }
      if(url.endsWith('/postules/confirm')){
        const ids=req.postDataJSON().postulationIds
        for(const p of demandes)if(ids.includes(p.id))p.confirmed=true
      }
      if(url.endsWith('/postules/final-choice')){
        const id=req.postDataJSON().postulationId
        choix.push(id)
        const p=demandes.find(x=>x.id===id)
        if(p)p.selected=true
        return reponse({})
      }
      if(url.includes('/postules'))return reponse({results:demandes,count:demandes.length})
      return reponse({results:[],count:0})
    })
    await allerCandidat('postuler')
    await page.getByText('Accès refusé',{exact:true}).waitFor()
    assert.equal(await page.getByRole('checkbox').count(),0)
    diplomes=['BAC','INGENIEUR'].map((type,id)=>({id:id+1,type,annexes:[{id:id+1}]}))
    await page.reload()
    const cases=page.getByRole('checkbox')
    await cases.first().waitFor()
    assert.equal(await cases.count(),4)
    for(const i of [0,1,2]){
      await cases.nth(i).click()
      await page.locator('tbody [aria-checked=true]').nth(i).waitFor()
    }
    assert.ok(await cases.nth(3).isDisabled())
    assert.equal(demandes.length,3)
    await allerCandidat('sujets-choisis')
    await click('Confirmer mes choix')
    await click('Confirmer les candidatures')
    await page.getByText('Tous confirmés',{exact:true}).first().waitFor()
    assert.ok(demandes.every(x=>x.confirmed))
    await allerCandidat('postuler')
    await page.locator('tbody [aria-checked=true]').nth(2).waitFor()
    await cases.nth(1).click()
    await page.locator('tbody [aria-checked=false]').nth(1).waitFor()
    await cases.nth(3).click()
    await page.locator('tbody [aria-checked=true]').nth(2).waitFor()
    assert.deepEqual(demandes.map(p=>p.sujet.id),[1,3,4])
    await allerCandidat('sujets-choisis')
    await click('Confirmer mes choix')
    await click('Confirmer les candidatures')
    await page.getByText('Tous confirmés',{exact:true}).first().waitFor()
    phase=''
    await allerCandidat('postuler')
    await cases.first().waitFor()
    assert.ok(await cases.evaluateAll(xs=>xs.every(x=>x.disabled)))
    decisions=demandes.map((p,i)=>({id:p.id,type:['RESULTAT_LA','RESULTAT_LP','RESULTAT_ABSENT'][i],sujet:p.sujet}))
    phase='CHOIX'
    await allerCandidat('notifications')
    await page.getByText('Absent',{exact:true}).first().waitFor()
    await page.getByText(/Liste d.attente \(LA\)/).first().waitFor()
    const admission=page.getByRole('button',{name:'Confirmer ce sujet'})
    assert.equal(await admission.count(),1)
    await admission.click()
    await page.getByText('Choix final confirmé').first().waitFor()
    assert.deepEqual(choix,[503])
    await page.reload()
    await page.getByText('Choix final confirmé').first().waitFor()
    assert.equal(await admission.count(),0)
    console.log('OK candidat : 3 choix, remplacement, clôture, LA, LP et choix unique')
    assert.deepEqual(erreurs,[])
  } catch (e) {
    console.error(page.url(),(await page.locator('body').innerText()).slice(-300))
    throw e
  }
  } finally {
    await browser.close()
    await server.httpServer.close()
  }
})().catch(e=>{console.error(e.message);process.exit(1)})
