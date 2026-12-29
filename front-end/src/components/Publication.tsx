import { changerPublicationSujet } from '@/api/directeurPoleService'
import { CascadeFilters } from './CascadeFilters'
import { correspond } from './perimetre'
import { usePagination } from './usePagination'
import DecisionBadge from './DecisionBadge'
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

export function Tableau({rows, refresh, liste, extra, historique=rows}: {rows:Ligne[]; historique?:Ligne[]; refresh:()=>void; liste?:string; extra?:(rows:Ligne[],selection:Ligne[])=>React.ReactNode}){
  const [path,change]=useState({})
  const [q,search]=useState('')
  const [ids,select]=useState<number[]>([])
  const [preview,show]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,msg]=useState('')
  const [statut,setStatut]=useState("")
  const visible=rows.filter(r=>correspond(r,path)
    && (!statut || (r.publie?"publie":r.eligible?"eligible":"incomplet")===statut)
    && [r.candidat,r.candidatId,r.sujet.titre,r.sujet.professeur,r.sujet.laboratoire,r.sujet.ced,r.sujet.formation].join(' ').toLowerCase().includes(q.toLowerCase()))
  const dossiers=new Map<string,Set<string>>()
  for (const r of historique) {
    if(!r.decision) continue
    const k=r.candidatId+'/'+r.sujet.id
    if(!dossiers.has(k)) dossiers.set(k,new Set())
    dossiers.get(k)?.add(r.decision)
  }
  const conflit=(r:Ligne)=>(dossiers.get(r.candidatId+'/'+r.sujet.id)?.size||0)>1
  const allowed=visible.filter(r=>r.eligible&&!r.publie&&!conflit(r))
  const checked=new Set(ids)
  const selected=allowed.filter(r=>checked.has(r.id))
  const {pageRows,pagination,reset}=usePagination(visible)
  async function retirer(sujet:Fiche) {
    if (busy || !window.confirm('Retirer le sujet "'+sujet.titre+'" ?')) return
    setBusy(true)
    msg('')
    try {
      const reponse = await changerPublicationSujet(sujet.id, false)
      msg(reponse.message)
      refresh()
    } catch (e) {
      const statut = (e as {response?:{status?:number}})?.response?.status
      msg(statut === 409 ? 'Retrait impossible. Vérifiez la période et les candidatures du sujet.' : erreur(e))
    } finally {
      setBusy(false)
    }
  }
  const publish=async()=>{
    if (busy || !selected.length) return
    if(!window.confirm('Confirmer la publication de '+selected.length+' élément(s) ?'))return
    setBusy(true)
    try{
      const body=selected.map(r=>r.id)
      const res=liste?await api.post('/api/flux/publication/'+liste,body):await api.patch('/api/publier-sujets/',body)
      const bilan=res.data as {nombrePublies:number; ignores:number}
      msg(bilan.nombrePublies+' publication(s) effectuée(s), '+bilan.ignores+' déjà publiée(s).')
      select([])
      show(false)
      refresh()
    }catch(e){msg(erreur(e))}finally{setBusy(false)}
  }
  return <section className="space-y-4 p-3">
    {!preview && <div className="flex flex-wrap gap-2">
      <input type="search" name="recherche" aria-label="Recherche" className="min-w-0 flex-1 rounded-md border p-2" placeholder="Titre, professeur, candidat…" value={q} onChange={e=>{search(e.target.value);reset();select([])}}/>
      <CascadeFilters rows={rows} value={path} change={v=>{change(v);reset();select([]);setStatut('')}}/>
      <select aria-label="Statut de publication" className="rounded-md border bg-background p-2" value={statut}
        onChange={e=>{setStatut(e.target.value);reset();select([])}}>
        <option value="">Tous les statuts</option>
        <option value="publie">Publié</option>
        <option value="eligible">Éligible</option>
        <option value="incomplet">Inéligible</option>
      </select>
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      {preview?<><Button variant="outline" onClick={()=>show(false)}>Retour</Button>
      <Button disabled={busy||!selected.length} onClick={publish}>Publier {liste||'les sujets sélectionnés'} ({selected.length})</Button></>:<>
      <Button variant="outline" onClick={()=>select(allowed.map(r=>r.id))}>Sélectionner les {allowed.length} éligibles (toutes les pages filtrées)</Button>
      <Button variant="ghost" onClick={()=>select([])}>Désélectionner</Button>
      <Button disabled={!selected.length} onClick={()=>show(true)}>Aperçu avant publication ({selected.length})</Button></>}
    </div>
    {visible.some(conflit)&&<p role="alert">Les dossiers aux décisions contradictoires nécessitent une vérification.</p>}
    <p role="status">{message || (visible.length+" résultat(s) · "+selected.length+" sélectionné(s)")}</p>
    {extra?.(preview?selected:visible,selected)}
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead className="bg-muted"><tr>{['Choix',...(liste?['Candidat','Dossier / entretien','Décision','Commission']:[]),'Sujet','Professeur','Laboratoire','CED','Formation','Dépôt','Statut'].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead>
      <tbody>{(preview?selected:pageRows).map(({sujet:s,...r})=><tr className="border-b" key={r.id}>
        <td className="p-3"><input type="checkbox" aria-label={'Sélectionner '+s.titre+' '+r.id} checked={r.publie?false:checked.has(r.id)} disabled={preview||!r.eligible||r.publie||conflit({...r,sujet:s})} onChange={e=>select(e.target.checked?[...ids,r.id]:ids.filter(x=>x!==r.id))}/></td>
        {liste&&<><td>{r.candidat} · {r.candidatId}</td><td>{r.dossier??'-'} / {r.entretien??'-'}</td><td><DecisionBadge decision={r.decision}/></td><td>#{r.commission}</td></>}
        <td className="min-w-48 p-3"><details><summary className="cursor-pointer text-primary">{s.titre} · #{s.id}</summary>{s.description||'Description indisponible'}</details></td>
        {[s.professeur,s.laboratoire,s.ced,s.formation,s.dateDepot?.slice(0,16).replace('T',' ')].map((x,i)=><td className="p-2" key={i}>{x||'—'}</td>)}
        <td className="min-w-36"><span className="rounded bg-muted px-2 py-1">{r.publie?'Publié':conflit({...r,sujet:s})?'Décisions en conflit':r.eligible?'Éligible':r.etat||(!s.titre?.trim()?'Titre manquant':!s.formationId?'Formation manquante':!s.cedId?'CED manquant':'Vérifier le professeur et la formation du CED')}</span> {r.datePublication&&new Date(r.datePublication).toLocaleString('fr-FR',{timeZone:'Africa/Casablanca'})}
          {!liste && !preview && r.publie && <Button variant="outline" disabled={busy} onClick={()=>retirer(s)}>Dépublier</Button>}
        </td>
      </tr>)}</tbody>
    </table></div>
    {!preview && pagination}
    {!visible.length&&<p>Aucun élément correspondant.</p>}
  </section>
}

export default function Publication(){
  const client=useQueryClient()
  const query=useQuery({queryKey:['publication-sujets'],gcTime:0,queryFn:async()=>(await api.get<Fiche[]>('/api/publication/sujets')).data})
  if(query.isLoading)return <p>Chargement des sujets…</p>
  if(query.error)return <p role="alert">{erreur(query.error)}</p>
  const sujets = query.data || []
  const publies = sujets.filter(s => s.publie).length
  return <Tableau extra={() => <p>{sujets.length} sujets / {publies} publiés / {sujets.length-publies} non publiés</p>} rows={sujets.map(s=>({...s,sujet:s}))} refresh={()=>client.invalidateQueries({queryKey:['publication-sujets']})}/>
}
