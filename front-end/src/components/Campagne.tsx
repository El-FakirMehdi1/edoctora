import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur } from './Publication'

export const etapes: Record<string,string> = {
  PROPOSITION:'Proposition des sujets', SUJETS:'Publication des sujets', CANDIDATURES:'Candidatures et confirmation',
  MODIFICATION:'Modification des choix', CONVOCATIONS:'Convocations', ENTRETIENS:'Entretiens',
  NOTES:'Évaluations', LP:'Publication principale et autres décisions', LA:'Publication attente',
  CHOIX:'Choix final', DEPOT:'Dépôt des dossiers', INSCRIPTION:'Inscription administrative'
}
export type Periode={id?:number;action:string;dateDebut:string;dateFin:string;heureDebut:string;heureFin:string;etat:string;diffuse:boolean;pour:string}
const vide:Periode={action:'PROPOSITION',dateDebut:'',dateFin:'',heureDebut:'',heureFin:'',etat:'',diffuse:false,pour:'Tous'}
export function usePeriodes(){
  return useQuery({queryKey:['fenetres'],queryFn:async()=>(await api.get<Periode[]>('/api/campagne')).data,refetchInterval:30000})
}
export default function Campagne(){
  const [draft,set]=useState(vide)
  const [msg,info]=useState('')
  const [busy,lock]=useState(false)
  const q=useQuery({queryKey:['brouillons'],gcTime:0,refetchInterval:30000,queryFn:async()=>(await api.get<Periode[]>('/api/pole/periodes')).data})
  async function save(diffuser=false){
    if(diffuser&&!window.confirm('Diffuser toutes les périodes enregistrées et appliquer les restrictions ?'))return
    lock(true)
    try{
      const path='/api/professeur/calendrier'
      if(diffuser)await api.post('/api/pole/periodes/diffuser')
      else if(draft.id)await api.put(path+'/'+draft.id,draft)
      else await api.post(path,draft)
      info(diffuser?'Calendrier diffusé':'Brouillon enregistré. Diffusez pour ouvrir cette étape.')
      set(vide);await q.refetch()
    }catch(e){info(erreur(e))}finally{lock(false)}
  }
  return <section className="space-y-4 p-4">
    <h2 className="text-xl font-semibold">Campagne doctorale · Casablanca</h2>
    <p>Fin exclusive. La modification doit rester dans les candidatures. Toute période modifiée reste fermée avant diffusion.</p>
    <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();save()}}>
      <select className="rounded border bg-background p-2" value={draft.action} onChange={e=>set({...draft,action:e.target.value})}>
        {Object.entries(etapes).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      {(['Debut','Fin'] as const).map(k=><label key={k}>{k==='Debut'?'Début':'Fin'}
        <input className="block rounded border p-2" required type="datetime-local" value={draft['date'+k]&&draft['heure'+k]?draft['date'+k]+'T'+draft['heure'+k]:''} onChange={e=>{
          const [date,heure]=e.target.value.split('T')
          set({...draft,['date'+k]:date,['heure'+k]:heure})
        }}/>
      </label>)}
      <Button disabled={busy}>{draft.id?'Enregistrer':'Créer'}</Button>
      <Button type="button" variant="outline" onClick={()=>set(vide)}>Annuler</Button>
    </form>
    <p role="status">{q.error?erreur(q.error):q.isLoading?'Chargement…':msg}</p>
    <Button disabled={busy||!q.data?.length} onClick={()=>save(true)}>Diffuser le calendrier enregistré</Button>
    {q.data?.map(x=><article className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3" key={x.id}>
      <strong>{etapes[x.action]||x.action}</strong>
      <span>{x.dateDebut} {x.heureDebut} → {x.dateFin} {x.heureFin}</span>
      <span className="rounded bg-muted px-3">{x.diffuse?'Diffusée':'Brouillon'} · {x.etat}</span>
      <Button variant="outline" onClick={()=>set({...x,action:etapes[x.action]?x.action:'CANDIDATURES',heureDebut:x.heureDebut||'',heureFin:x.heureFin||''})}>Modifier</Button>
    </article>)}
  </section>
}
