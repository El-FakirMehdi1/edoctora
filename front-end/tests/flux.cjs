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
  page.on('pageerror',e=>erreurs.push(e.message))
  const sujets=Array.from({length:108},(_,idx)=>{
    const cedId=1+Math.floor(idx/36),laboId=1+Math.floor(idx/18),profId=1+Math.floor(idx/9)
    return {id:idx+1,titre:'Sujet '+(idx+1),cedId,ced:'Centre '+cedId,laboId,laboratoire:'Laboratoire '+laboId,profId,professeur:'Professeur '+profId,formationId:cedId,formation:'Doctorat '+cedId,publie:false,eligible:idx!==0}
  })
  const resultats=sujets.map((sujet,i)=>({sujet,id:i+1,commission:i+1,candidatId:i+1,candidat:'Étudiant '+i,etat:'Validé labo',decision:['LP','LA','ABSENT','NOT_ADMIS'][i%4],eligible:true,publie:false}))
  let ids=[]
  let calendrier
  const publication=[]
  await page.route('**/api/**',route=>{
    const req=route.request(),url=req.url()
    if(req.method()==='PATCH')ids=req.postDataJSON()
    if(req.method()==='POST'&&url.includes('/flux/publication/'))publication.push([url.split('/').at(-1),req.postDataJSON()])
    if(req.method()==='POST'&&url.includes('/calendrier'))calendrier=req.postDataJSON()
    let json={results:[],count:0}
    if (url.includes('/labo-candidats-joined/') || url.includes('/periodes')) json=[]
    if (url.includes('/publication/sujets')) json=sujets
    if (url.includes('/resultats')) {
      // Les périmètres sont fournis par l'API. Le contrôle des droits se teste en Spring.
      const lignes=resultats.filter(({sujet})=>{
        if(url.includes('/ced/')) return sujet.cedId===2
        if(url.includes('/labo/')) return sujet.laboId===3
        if(url.includes('/professeur/')) return sujet.profId===5
          return true
        })
        json={lignes:lignes.map(x=>({...x,etat:url.includes('/labo/')?'Transmis':x.etat}))}
      }
      if(req.method()==='PATCH') json={nombrePublies:ids.length,ignores:0}
      if(req.method()==='POST'&&url.includes('/flux/publication/'))json={nombrePublies:req.postDataJSON().length,ignores:0}
      return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS','Access-Control-Allow-Headers':'*'}})
    })
    await page.addInitScript(()=>{
      const payload={sub:'fixture',user_id:1,roles:[location.pathname.split('/')[1]==='ced-dashboard'?'directeur_ced':location.pathname.split('/')[1]==='professeur-dashboard'?'professeur':location.pathname.split('/')[1]==='labo-dashboard'?'directeur_labo':'directeur_pole'],exp:Math.floor(Date.now()/1000)+1000}
      localStorage.setItem('access_token','e30.'+btoa(JSON.stringify(payload))+'.e30')
      localStorage.setItem('accessToken','e30.'+btoa(JSON.stringify(payload))+'.e30')
      localStorage.setItem('user',JSON.stringify({nom:'Test',prenom:'Pole',role:payload.roles[0]}))
    })
    const go=path=>page.goto('http://127.0.0.1:3171/pole-dashboard/'+path)
    const click=name=>page.getByRole('button',{name}).first().click()
    const select=(name,v)=>page.getByRole('combobox',{name,exact:true}).selectOption(String(v))
    const count=()=>page.locator('tbody tr').count()
    try{
    await go('sujets')
    await page.getByRole('button',{name:'Filtres'}).first().waitFor()
    assert.equal(await page.locator('select[name=cedId]').count(),0)
    assert.equal(await page.locator('table').count(),1)
    const pageSize=await count()
    assert.equal(pageSize,15)
    assert.ok(await page.locator('tbody input').first().isDisabled())
    await click('Suivant')
    assert.match(await page.locator('tbody').innerText(),/Sujet 16/)
    await click('Filtres')
    await select('CED',2)
    assert.equal(await page.locator('select[name=laboId] option').count(),3)
    await select('Laboratoire',3)
    assert.equal(await page.locator('select[name=profId] option').count(),3)
    await select('Sujet',38)
    assert.equal(await count(),1)
    await select('Laboratoire',4)
    assert.equal(await page.locator('select[name=id]').inputValue(),'')
    await select('Professeur',7)
    assert.equal(await count(),9)
    await click('Réinitialiser')
    assert.equal(await count(),pageSize)
    await page.getByRole('searchbox',{name:'Recherche'}).fill('Sujet 108')
    assert.equal(await count(),1)
    await page.getByRole('searchbox',{name:'Recherche'}).fill('')
    if(!await page.locator("select[name=cedId]").count()) await click("Filtres")
    await select('CED',3)
    await click(/Sélectionner les 36/)
    await click(/Aperçu/)
    assert.equal(await count(),36)
    assert.equal(await page.locator('tbody input:checked').count(),36)
    page.once('dialog',d=>d.accept())
    await click(/Publier les sujets/)
    await page.getByText(/36 publication\(s\)/).first().waitFor()
    assert.deepEqual(ids,sujets.slice(72).map(s=>s.id))
    console.log('OK filtres 3 CED, pagination, preview, publication 36')
    await go('communiquer')
    await page.locator('table').first().waitFor()
    assert.equal(await page.locator('table').count(),1)
    await click(/principale/i)
    await page.locator('input[type=checkbox]').first().waitFor()
    assert.equal(await page.locator('table').count(),1)
    await click(/attente/i)
    assert.match(await page.locator('tbody').innerText(),/LA/)
    assert.doesNotMatch(await page.locator('tbody').innerText(),/\bLP\b/)
    await click(/^Filtres/)
    await select('CED',2)
    await select('Laboratoire',4)
    await click(/Sélectionner les /)
    await click(/Aperçu/)
    page.once('dialog',d=>d.accept())
    await click(/^Publier LA/)
    await page.getByRole('button',{name:/Aperçu avant publication \(0\)/}).first().waitFor()
    assert.deepEqual(publication,[['LA',resultats.filter(r=>r.decision==='LA'&&r.sujet.laboId===4).map(x=>x.id)]])
    await click(/Autres décisions/)
    assert.match(await page.locator('tbody').innerText(),/Absent/)
    console.log('OK consolidation et listes')
    await go('calendrier')
    await page.getByText('Calendrier doctoral',{exact:true}).first().waitFor()
    assert.equal(await page.locator('details').count(),6)
    await page.locator('summary').nth(1).click()
    assert.equal(await page.locator('select').count(),0)
    await click('Planifier')
    assert.equal(await page.locator('input[type=datetime-local]').count(),2)
    await page.locator('input[type=datetime-local]').first().fill('2027-01-09T10:00')
    await page.locator('input[type=datetime-local]').last().fill('2027-01-22T20:00')
    await click(/Enregistrer le brouillon/)
    await page.getByRole('status').filter({hasText:/Brouillon enregistré/}).first().waitFor()
    assert.equal(calendrier.action,'CANDIDATURES')
    assert.equal(calendrier.dateFin,'2027-01-22')
    console.log('OK calendrier et saisie')
    for(const [role,path,level] of [['ced','/ced-dashboard/resultats','laboId'],['professeur','/professeur-dashboard/resultats','id'],['labo','/labo-dashboard','profId']]){
     await page.goto('http://127.0.0.1:3171'+path)
     if(role==='labo')await click('Résultats')
     await page.locator('table tbody tr').first().waitFor()
     await page.getByRole('button',{name:'Filtres',exact:true}).first().waitFor()
     await click('Filtres')
     const controls=await page.locator('select[name]').evaluateAll(nodes=>nodes.map(s=>s.name))
     assert.equal(controls[0],level)
     assert.equal(await page.locator('table').count(),1)
     if(role==='ced') {
       assert.equal(await page.getByRole('button',{name:/Valider|Transmettre|Publier|PV/}).count(),0)
       assert.equal(await page.locator('select[name=laboId] option').count(),3)
     }
     if(role==='professeur')assert.ok(await page.getByText(/PV individuel/).count())
     if(role==='labo')assert.ok(await page.getByText(/Valider pour le pôle/).count())
     console.log('OK',role,controls)
    }
    assert.deepEqual(erreurs,[])
  }catch(e){console.log('page',page.url(),(await page.locator('body').innerText()).slice(0,330));throw e}
  }finally{await browser.close();await server.httpServer.close()}
})().catch(e=>{console.error(e.message);process.exit(1)})