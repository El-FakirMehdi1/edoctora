import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur } from './Publication'

export const etapes: Record<string,string> = {
  PROPOSITION:'Proposition des sujets', SUJETS:'Publication des sujets', CANDIDATURES:'Candidatures, modifications et confirmation',
  CONVOCATIONS:'Convocations', ENTRETIENS:'Entretiens',
  NOTES:'Évaluations', LP:'Publication LP et autres décisions', LA:'Publication LA',
  CHOIX:'Choix final', DEPOT:'Dépôt des dossiers', INSCRIPTION:'Inscription administrative'
}
export const groupes=[
  ['Proposition et publication des sujets',['PROPOSITION','SUJETS']],
  ['Candidatures',['CANDIDATURES']],
  ['Sélection des candidats',['CONVOCATIONS','ENTRETIENS','NOTES']],
  ['Publication des résultats',['LP','LA']],
  ['Inscription définitive',['CHOIX','DEPOT','INSCRIPTION']],
] as const

export type Periode={id?:number;action:string;dateDebut:string;dateFin:string;heureDebut:string;heureFin:string;etat:string;diffuse:boolean;pour:string}
const vide:Periode={action:'PROPOSITION',dateDebut:'',dateFin:'',heureDebut:'',heureFin:'',etat:'',diffuse:false,pour:'Tous'}
export function usePeriodes(){
  return useQuery({queryKey:['fenetres'],queryFn:async()=>(await api.get<Periode[]>('/api/campagne')).data,refetchInterval:30000})
}
export default function Campagne(){
  const [draft,set]=useState({...vide,action:""})
  const [msg,info]=useState('')
  const [busy,lock]=useState(false)
  const q=useQuery({queryKey:['brouillons'],gcTime:0,refetchInterval:30000,queryFn:async()=>(await api.get<Periode[]>('/api/pole/periodes')).data})
  async function save(diffuser=false){
    if (diffuser && draft.action) {
      info("Enregistrez le brouillon ou annulez sa modification avant diffusion.")
      return
    }
    if (diffuser && !window.confirm('Diffuser toutes les périodes enregistrées et appliquer les restrictions ?'))return
    lock(true)
    try{
      const path='/api/professeur/calendrier'
      if(diffuser)await api.post('/api/pole/periodes/diffuser')
      else if(draft.id)await api.put(path+'/'+draft.id,draft)
      else await api.post(path,draft)
      info(diffuser?'Calendrier diffusé':'Brouillon enregistré. Diffusez pour ouvrir cette étape.')
      set({...vide,action:""});await q.refetch()
    }catch(e){info(erreur(e))}finally{lock(false)}
  }
  const periodes=q.data || []
  const depart=(draft.action==='PROPOSITION'?draft.dateDebut:'') || periodes.find(x=>x.action==='PROPOSITION')?.dateDebut
  const annee=depart?Number(depart.slice(0,4)):null
  return <section className="space-y-4 p-4">
    <header>
      <h2 className="text-xl font-semibold">Calendrier doctoral</h2>
      <p>Université Sidi Mohamed Ben Abdellah — Fès</p>
      {annee&&<p>Année universitaire indicative · {annee} / {annee+1}</p>}
    </header>
    <p className="text-sm">Heure locale de Fès (Maroc). Les saisies cessent à la clôture. Diffusez à nouveau les périodes modifiées pour les ouvrir.</p>
    {!annee&&<p>Année universitaire à déterminer à partir du début de la proposition.</p>}
    <p role="status">{q.error?erreur(q.error):q.isLoading?'Chargement…':msg}</p>
    {groupes.map(([titre,codes],i)=><details key={titre} className="border-b pb-3">
      <summary className="cursor-pointer py-2 font-semibold">{i+1}. {titre}</summary>
      {i===1&&<p>Les candidats peuvent modifier et confirmer leurs choix jusqu’à la clôture.</p>}
      {codes.map(action=>{
        const periode=periodes.find(x=>x.action===action)
        return <div key={action} className="space-y-3 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <strong className="mr-auto">{etapes[action]}</strong>
            {periode?<><span>{periode.dateDebut} à {periode.heureDebut} → {periode.dateFin} à {periode.heureFin}</span>
              <span>{periode.diffuse?'Diffusée':'Brouillon'} · {periode.etat}</span></>:<span>À planifier</span>}
            <Button disabled={busy||!q.data||Boolean(draft.action)} variant="outline" onClick={()=>set(periode?{...periode,heureDebut:periode.heureDebut||"",heureFin:periode.heureFin||""}:{...vide,action})}>
              {periode?'Modifier':'Planifier'}
            </Button>
          </div>
          {draft.action===action&&<form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();save()}}>
            {(['Debut','Fin'] as const).map(k=><label key={k}>{k==='Debut'?'Ouverture':'Clôture'}
              <input className="block rounded border bg-background p-2" required name={k} type="datetime-local" step="1"
                value={draft['date'+k]&&draft['heure'+k]?draft['date'+k]+'T'+draft['heure'+k]:''}
                onChange={e=>{
                  const [date,heure]=e.target.value.split('T')
                  set({...draft,['date'+k]:date,['heure'+k]:heure})
                }}/>
            </label>)}
            <Button disabled={busy}>Enregistrer le brouillon</Button>
            <Button type="button" variant="ghost" onClick={()=>set({...vide,action:''})}>Annuler</Button>
          </form>}
        </div>
      })}
    </details>)}
    <details>
      <summary className="cursor-pointer py-2">Aperçu avant diffusion</summary>
      {periodes.filter(x=>etapes[x.action]).sort((a,b)=>a.dateDebut.localeCompare(b.dateDebut)).map(x=>
        <p key={x.id}>{etapes[x.action]} · {x.dateDebut} {x.heureDebut} → {x.dateFin} {x.heureFin}</p>)}
    </details>
    <Button disabled={busy||!!draft.action||!periodes.some(x=>etapes[x.action]&&!x.diffuse)} onClick={()=>save(true)}>Diffuser le calendrier enregistré</Button>
  </section>
}
