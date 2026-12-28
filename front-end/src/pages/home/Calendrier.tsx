import Layout from '@/components/layout/Layout'
import { etapes, groupes } from '@/components/Campagne'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'

type Etape={action:string;debut:string;fin:string;etat:string}
const date=(val:string)=>new Date(val).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short',timeZone:'Africa/Casablanca'})
export default function Calendrier(){
  const q=useQuery({queryKey:['calendrier-diffuse'],queryFn:async()=>(await api.get<Etape[]>('/api/public/campagne')).data,refetchInterval:30000})
  return <Layout><section className="container mx-auto max-w-4xl space-y-5 px-4 py-28">
    <h1 className="font-serif text-3xl font-bold">Calendrier doctoral</h1>
    <p>Université Sidi Mohamed Ben Abdellah — Fès</p>
    <p>Heure du Maroc. À la clôture, les saisies sont fermées.</p>
    {q.error?<p role="alert">Calendrier indisponible</p>:q.isLoading?<p>Chargement…</p>:!q.data?.length?<p>Aucune période publiée.</p>:null}
    {groupes.map(([titre,codes])=>{
      const lignes=q.data?.filter(p=>codes.some(k=>k===p.action))
      if(!lignes?.length)return null
      return <details key={titre}>
        <summary className="cursor-pointer py-3 font-semibold">{titre}</summary>
        {lignes.map(p=><article key={p.action} className="flex flex-wrap justify-between gap-3 rounded-xl border bg-card p-5">
          <strong>{etapes[p.action]}</strong>
          <span>{date(p.debut)} → {date(p.fin)}</span>
          <span className="rounded bg-muted px-2">{p.etat}</span>
        </article>)}
      </details>
    })}
  </section></Layout>
}
