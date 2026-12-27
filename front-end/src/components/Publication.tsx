import { AcademicTree, correspond } from './AcademicTree'
import { useState } from 'react'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { useQuery, useQueryClient } from '@tanstack/react-query'

export type Fiche = {
  id:number; titre:string; description:string; profId:number; professeur:string
  laboId:number; laboratoire:string; cedId:number; ced:string; formationId:number
  formation:string; dateDepot:string|null; publie:boolean; eligible:boolean
}
export type Ligne = { id:number; sujet:Fiche; candidat?:string; candidatId?:number; publie:boolean; eligible:boolean; datePublication?:string; decision?:string; dossier?:number; entretien?:number; etat?:string; commission?:number }
export function erreur(e:unknown){
  const r=(e as {response?:{data?:{message?:string};status:number}})?.response
  return r?.data?.message || (r?.status===403?'Accès refusé.':'Opération impossible. Vérifiez les droits et le calendrier.')
}

export function Tableau({rows, refresh, liste, extra}: {rows:Ligne[]; refresh:()=>void; liste?:string; extra?:(rows:Ligne[],selection:Ligne[])=>React.ReactNode}){
  const [path,change]=useState<string[]>([])
  const [q,search]=useState('')
  const [filters,filter]=useState<Record<string,string>>({})
  const [ids,select]=useState<number[]>([])
  const [preview,show]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,msg]=useState('')
  const fields=['ced','laboratoire','professeur','formation','titre'] as const
  const visible=rows.filter(r=>correspond(r,path)&&fields.every(k=>!filters[k]||filters[k]===String(r.sujet[k]))
    && (!filters.status||filters.status===(r.publie?'Publié':r.eligible?'Éligible':'Incomplet'))
    && [r.candidat,r.candidatId,r.sujet.titre,r.sujet.professeur].join(' ').toLowerCase().includes(q.toLowerCase()))
  const allowed=visible.filter(r=>r.eligible&&!r.publie)
  const checked=new Set(ids)
  const selected=allowed.filter(r=>checked.has(r.id))
  const publish=async()=>{
    if(busy||!selected.length)return
    if(!window.confirm('Confirmer la publication de '+selected.length+' élément(s) ?'))return
    setBusy(true)
    try{
      const body=selected.map(r=>r.id)
      const res=liste?await api.post('/api/flux/publication/'+liste,body):await api.patch('/api/publier-sujets/',body)
      const bilan=res.data as {nombrePublies:number; ignores:number}
      msg(bilan.nombrePublies+' publication(s) effectuée(s), '+bilan.ignores+' déjà publiée(s).')
      select([]);show(false);refresh()
    }catch(e){msg(erreur(e))}finally{setBusy(false)}
  }
  return <section className="space-y-4 p-3">
    {!preview && <AcademicTree rows={rows} path={path} change={change}/>}
    {!preview && <div className="flex flex-wrap gap-2">
      <input className="rounded-md border p-2" placeholder="Titre, professeur, candidat…" value={q} onChange={e=>search(e.target.value)}/>
      {[...fields,'status' as const].map((k,i)=><select key={k} className="max-w-full rounded-md border bg-background p-2" value={filters[k]||''} onChange={e=>filter({...filters,[k]:e.target.value})}>
        <option value="">{['Tous les CED','Laboratoires','Professeurs','Formations','Sujets','Statuts'][i]}</option>
        {[...new Set(k==='status'?['Publié','Éligible','Incomplet']:rows.map(r=>r.sujet[k]).filter(Boolean))].sort().map(x=><option key={x}>{x}</option>)}
      </select>)}
      <Button variant="ghost" onClick={()=>{change([]);filter({});search('');select([])}}>Réinitialiser</Button>
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      {preview?<><Button variant="outline" onClick={()=>show(false)}>Retour</Button>
      <Button disabled={busy||!selected.length} onClick={publish}>Publier {liste||'les sujets sélectionnés'} ({selected.length})</Button></>:<>
      <Button variant="outline" onClick={()=>select(allowed.map(r=>r.id))}>Sélectionner les {allowed.length} éligibles</Button>
      <Button variant="ghost" onClick={()=>select([])}>Désélectionner</Button>
      <Button disabled={!selected.length} onClick={()=>show(true)}>Aperçu avant publication ({selected.length})</Button></>}
    </div>
    <p role="status">{message}</p>
    {extra?.(preview?selected:visible,selected)}
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead className="bg-muted"><tr>{['Choix',...(liste?['Candidat','Dossier / entretien','Décision']:[]),'Sujet','Professeur','Laboratoire','CED','Formation','Dépôt','Statut'].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead>
      <tbody>{(preview?selected:visible).map(({sujet:s,...r})=><tr className="border-b" key={r.id}>
        <td className="p-3"><input type="checkbox" aria-label={'Sélectionner '+s.titre+' '+r.id} checked={r.publie?false:checked.has(r.id)} disabled={preview||!r.eligible||r.publie} onChange={e=>select(e.target.checked?[...ids,r.id]:ids.filter(x=>x!==r.id))}/></td>
        {liste&&<><td>{r.candidat} · {r.candidatId}</td><td>{r.dossier??'-'} / {r.entretien??'-'}</td><td>{r.decision}</td></>}
        <td className="min-w-48 p-3"><details><summary className="cursor-pointer text-primary">{s.titre} · #{s.id}</summary>{s.description||'Description indisponible'}</details></td>
        {[s.professeur,s.laboratoire,s.ced,s.formation,s.dateDepot?.slice(0,16).replace('T',' ')].map((x,i)=><td className="p-2" key={i}>{x||'—'}</td>)}
        <td><span className="rounded bg-muted px-2 py-1">{r.publie?'Publié':r.eligible?'Éligible':r.etat||'Incomplet'}</span> {r.datePublication&&new Date(r.datePublication).toLocaleString('fr-FR',{timeZone:'Africa/Casablanca'})}</td>
      </tr>)}</tbody>
    </table></div>
    {!visible.length&&<p>Aucun élément correspondant.</p>}
  </section>
}

export default function Publication(){
  const client=useQueryClient()
  const query=useQuery({queryKey:['publication-sujets'],gcTime:0,queryFn:async()=>(await api.get<Fiche[]>('/api/publication/sujets')).data})
  if(query.isLoading)return <p>Chargement des sujets…</p>
  if(query.error)return <p role="alert">{erreur(query.error)}</p>
  return <Tableau rows={(query.data||[]).map(s=>({...s,sujet:s}))} refresh={()=>client.invalidateQueries({queryKey:['publication-sujets']})}/>
}
