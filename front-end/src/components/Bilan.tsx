import { AcademicTree, correspond } from './AcademicTree'
import {DocumentFlux} from './DocumentFlux'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur, type Ligne } from './Publication'
import DecisionBadge from './DecisionBadge'

export type Role='professeur'|'labo'|'ced'|'pole'
export type BilanData={lignes:Ligne[];laboratoires:{id:number;nom:string;ced:string}[]}

export function useBilan(role:Role){
  return useQuery({queryKey:['bilan',role],gcTime:0,queryFn:async()=>(await api.get<BilanData>('/api/flux/'+role+'/resultats')).data})
}

export function Stats({rows}:{rows:Ligne[]}){
  const decisions=new Map<string,number>()
  rows.forEach(r=>{const d=r.decision||'En attente';decisions.set(d,(decisions.get(d)||0)+1)})
  return <div className="flex flex-wrap gap-2 text-sm">
    <strong>{rows.filter(x=>x.id).length} évaluations · {new Set(rows.filter(r=>r.candidatId).map(r=>r.candidatId)).size} candidats</strong>
    {[...decisions].map(([k,n])=><span className="rounded bg-muted px-2" key={k}>{k} · {n}</span>)}
  </div>
}

const etape={professeur:'Transmettre au laboratoire',labo:'Valider pour le CED',ced:'Transmettre au pôle',pole:''}
const cible={professeur:'En saisie',labo:'Transmis',ced:'Validé labo',pole:'Validé CED'}

export default function Bilan({role}:{role:Role}){
  const query=useBilan(role)
  const [msg,info]=useState('')
  const [busy,lock]=useState(false)
  const [path,change]=useState<string[]>([])
  const [q,search]=useState('')
  const [formation,set]=useState('')
  const data=query.data
  if(query.error)return <p role="alert">{erreur(query.error)}</p>
  if(!data)return <p>Chargement des évaluations…</p>
  const lignes=data.lignes.filter(r=>correspond(r,path)&&(!formation||String(r.sujet.formationId)===formation)&&
    [r.sujet.ced,r.sujet.laboratoire,r.sujet.professeur,r.sujet.titre,r.candidat,r.decision].join(' ').toLowerCase().includes(q.toLowerCase()))
  const groupes=new Map<string,Ligne[]>()
  for(const r of lignes){
    const cle=r.commission+'/'+r.sujet.id
    if(!groupes.has(cle))groupes.set(cle,[])
    groupes.get(cle)?.push(r)
  }
  async function envoyer(cle:string,total:number){
    if(!confirm(etape[role]+' ? Les '+total+' évaluations de cette commission pour ce sujet seront verrouillées.'))return
    lock(true)
    try{await api.post('/api/flux/'+role+'/transmettre/'+cle)
      info('Transmission enregistrée.');await query.refetch()
    }catch(e){info(erreur(e))}finally{lock(false)}
  }
  return <section className="my-4 space-y-4 rounded-xl border bg-background p-4">
    <h2 className="text-xl font-semibold">Consolidation des évaluations</h2>
    <AcademicTree rows={data.lignes} path={path} change={change} start={role==='labo'?2:role==='ced'?1:0}/>
    <DocumentFlux rows={lignes} role={role}>PV consolidé · évaluations visibles</DocumentFlux>
    <div className="flex flex-wrap gap-3">
      <input className="rounded-md border p-2" placeholder="Sujet, candidat, laboratoire…" value={q} onChange={e=>search(e.target.value)}/>
      <select className="max-w-full rounded border bg-background p-2" value={formation} onChange={e=>set(e.target.value)}>
        <option value="">Toutes les formations</option>
        {[...new Map(data.lignes.map(r=>[r.sujet.formationId,r.sujet.formation])).entries()].map(([id,t])=><option key={id} value={id}>{t}</option>)}
      </select>
      <Button variant="outline" onClick={()=>query.refetch()}>Actualiser</Button>
    </div>
    <p role="status">{msg}</p>
    <Stats rows={lignes}/>
    {data.laboratoires.map(l=>{
      const rows=lignes.filter(r=>r.sujet.laboId===l.id)
      return <p key={l.id}>{l.ced} / {l.nom} · {!rows.length?'Aucun résultat affiché':rows.some(r=>['Sans évaluation','Incomplet','En saisie','Transmis'].includes(r.etat||''))?'Consolidation incomplète':'Validé par le laboratoire'}</p>
    })}
    {!groupes.size&&<p>Aucune commission correspondante.</p>}
    {[...groupes].map(([cle,rows])=>{
      const s=rows[0].sujet
      const total=data.lignes.filter(r=>r.commission+'/'+r.sujet.id===cle)
      const possible=total.length===rows.length && total.some(r=>r.etat===cible[role]) && total.every(r=>r.etat===cible[role]||r.etat===cible[role==='professeur'?'labo':'ced'])
      return <article key={cle} className="rounded-lg border p-4">
        <p className="text-xs text-muted-foreground">{s.ced} / {s.laboratoire} / {s.professeur} · Commission {rows[0].commission}</p>
        <h3 className="py-2 font-medium">{s.titre}</h3>
        <Stats rows={rows}/>
        <DocumentFlux rows={rows} role={role}>PV de la sélection</DocumentFlux>
        <div className="my-3 overflow-auto"><table className="w-full text-left text-sm">
          <thead><tr>{['Candidat','Dossier','Entretien','Décision','État'].map(x=><th key={x} className="p-2">{x}</th>)}</tr></thead>
          <tbody>{rows.map(r=><tr className="border-t" key={r.id}><td className="p-2">{r.candidat||'—'}</td><td>{r.dossier??'—'}</td><td>{r.entretien??'—'}</td><td><DecisionBadge decision={r.decision||null}/></td><td>{r.etat}</td></tr>)}</tbody>
        </table></div>
        {role!=='pole'&&<Button disabled={busy||!possible} onClick={()=>envoyer(cle,total.length)}>{etape[role]}</Button>}
      </article>
    })}
  </section>
}
