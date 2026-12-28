import { CascadeFilters } from './CascadeFilters'
import { correspond } from './perimetre'
import { usePagination } from './usePagination'
import {DocumentFlux} from './DocumentFlux'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur, type Ligne } from './Publication'
import DecisionBadge from './DecisionBadge'

export type Role='professeur'|'labo'|'ced'|'pole'
export type BilanData={lignes:Ligne[]}

export function useBilan(role:Role){
  return useQuery({queryKey:['bilan',role],gcTime:0,refetchOnWindowFocus:'always',queryFn:async()=>(await api.get<BilanData>('/api/flux/'+role+'/resultats')).data})
}

export function Stats({rows}:{rows:Ligne[]}){
  const candidatures = new Set(rows.filter(r=>r.id).map(r=>r.candidatId+'/'+r.sujet.id))
  const decisions=new Map<string,number>()
  rows.filter(r=>r.id).forEach(r=>{
    const d=r.decision||'En cours'
    decisions.set(d,(decisions.get(d)||0)+1)
  })
  return <div className="flex flex-wrap gap-2 text-sm">
    <strong>{rows.filter(x=>x.id).length} évaluations · {new Set(rows.filter(r=>r.candidatId).map(r=>r.candidatId)).size} candidats</strong>
    <span>{candidatures.size} candidatures · {new Set(rows.map(r=>r.sujet.id)).size} sujets · {rows.filter(r=>r.publie).length} publiés</span>
    {[...decisions].map(([k,n])=><span className="rounded bg-muted px-2" key={k}>{k} · {n}</span>)}
  </div>
}

const actions = {
  professeur: {libelle:'Transmettre au laboratoire', source:'En saisie', cible:'Transmis'},
  labo: {libelle:'Valider pour le pôle', source:'Transmis', cible:'Validé labo'}
}

export default function Bilan({role}:{role:Role}) {
  const query=useBilan(role)
  const [msg,info]=useState('')
  const [busy,lock]=useState(false)
  const [path,change]=useState({})
  const [q,search]=useState('')
  const [decision,setDecision]=useState('')
  const [statut,setStatut]=useState('')
  const [publication,setPublication]=useState('')
  const rows=query.data?.lignes || []
  const action=role==='professeur'||role==='labo'?actions[role]:null
  const groupes=new Map<string,Ligne[]>()
  const conflits=new Map<string,Set<string>>()
  const cle=(r:Ligne)=>r.commission+'/'+r.sujet.id
  const dossier=(r:Ligne)=>r.candidatId+'/'+r.sujet.id
  for (const r of rows) {
    const key=cle(r)
    if(!groupes.has(key)) groupes.set(key,[])
    groupes.get(key)?.push(r)
    if(!r.decision || r.etat==='Incomplet') continue
    if(!conflits.has(dossier(r))) conflits.set(dossier(r),new Set())
    conflits.get(dossier(r))?.add(r.decision)
  }
  const lignes=rows.filter(r=>correspond(r,path) && (!decision||decision===r.decision)
    && (!statut||statut===r.etat)
    && (!publication || r.publie===(publication==='oui'))
    && [r.sujet.ced,r.sujet.laboratoire,r.sujet.professeur,r.sujet.titre,r.candidat,r.commission,r.decision]
      .join(' ').toLowerCase().includes(q.toLowerCase()))
  const {pageRows,pagination,reset}=usePagination(lignes)
  const conflitsVisibles=lignes.some(r=>(conflits.get(dossier(r))?.size||0)>1)
  if(query.error)return <p role="alert">{erreur(query.error)}</p>
  if(!query.data)return <p>Chargement des évaluations…</p>

  async function envoyer(key:string,total:number) {
    if(!action||!confirm(action.libelle+' ? Les '+total+' évaluations de la commission pour ce sujet seront verrouillées.')) return
    lock(true)
    try {
      await api.post('/api/flux/'+role+'/transmettre/'+key)
      info('Transmission enregistrée.')
      await query.refetch()
    }catch(e){info(erreur(e))}finally{lock(false)}
  }

  return <section aria-label="Résultats" className="min-w-0 space-y-4 p-3">
    <div className="flex flex-wrap items-center gap-2">
      <input type="search" name="recherche" aria-label="Recherche" className="min-w-0 flex-1 rounded-md border p-2" placeholder="Sujet, candidat, commission…" value={q} onChange={e=>{search(e.target.value);reset()}}/>
      <CascadeFilters rows={rows} start={{pole:0,ced:1,labo:2,professeur:3}[role]} value={path}
        change={v=>{change(v);reset();setDecision('');setStatut('');setPublication('')}}/>
      <select className="rounded-md border bg-background p-2" aria-label="Décision" value={decision} onChange={e=>{setDecision(e.target.value);reset()}}>
        <option value="">Toutes les décisions</option>
        {[...new Set(rows.map(r=>r.decision).filter(Boolean))].map(x=><option key={x}>{x}</option>)}
      </select>
      <select className="rounded-md border bg-background p-2" aria-label="État" value={statut} onChange={e=>{setStatut(e.target.value);reset()}}>
        <option value="">Tous les états</option>
        {[...new Set(rows.map(r=>r.etat))].map(x=><option key={x}>{x}</option>)}
      </select>
      {role==='pole'&&<select aria-label="Publication" value={publication}
        className="rounded-md border bg-background p-2" onChange={e=>{setPublication(e.target.value);reset()}}>
        <option value="">Tous les résultats</option>
        <option value="oui">Publiés</option>
        <option value="non">Non publiés</option>
      </select>}
      <Button variant="outline" onClick={()=>query.refetch()}>Actualiser</Button>
    </div>
    <Stats rows={lignes}/>
    {role==="professeur" && rows.length>0 && <p>Ouvrez les détails d’une évaluation pour télécharger le PV ou transmettre toutes les décisions du sujet dans sa commission.</p>}
    {conflitsVisibles && <p role="alert">Des décisions contradictoires nécessitent une vérification avant publication.</p>}
    {role==='pole' && <div className="flex flex-wrap gap-2">
        <DocumentFlux rows={lignes} role={role}>PV du périmètre filtré</DocumentFlux>
        {(['LP','LA'] as const).map(code=>{
          const liste=lignes.filter(r=>r.decision===code)
          return <DocumentFlux key={code} role={role} code={code} rows={liste}>{code} · PDF</DocumentFlux>
        })}
    </div>}
    <p role="status">{msg}</p>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead className="bg-muted"><tr>{['Candidat','Sujet','Professeur','Commission','Dossier / entretien','Décision','État','Détails'].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead>
      <tbody>{pageRows.map(r=>{
        const groupe=groupes.get(cle(r)) || []
        const possible=action && groupe.some(x=>x.etat===action.source) && groupe.every(x=>x.etat===action.source||x.etat===action.cible)
        return <tr className="border-b" key={r.id}>
          <td className="p-2">{r.candidat} · #{r.candidatId}</td>
          <td className="min-w-40 p-2">{r.sujet.titre} · #{r.sujet.id}</td>
          <td>{r.sujet.professeur}</td><td>#{r.commission}</td>
          <td>{r.dossier??'—'} / {r.entretien??'—'}</td>
          <td><DecisionBadge decision={r.decision}/>
            {(conflits.get(dossier(r))?.size||0)>1 && <p role="alert">Décisions contradictoires à vérifier</p>}
          </td>
          <td>{r.etat}</td>
          <td className="p-2"><details><summary className="cursor-pointer text-primary">Consulter</summary>
            <p>{r.sujet.ced} / {r.sujet.laboratoire} / {r.sujet.formation}</p>
            <p>{groupe.length} évaluations pour ce sujet dans la commission #{r.commission}</p>
            {role==='professeur'&&<DocumentFlux rows={groupe} role={role}>PV individuel</DocumentFlux>}
            {action&&!possible&&groupe.some(x=>x.etat==='Incomplet')&&<p>Complétez toutes les évaluations avant de transmettre.</p>}
            {action&&possible&&<Button disabled={busy} onClick={()=>envoyer(cle(r),groupe.length)}>{action.libelle}</Button>}
          </details></td>
        </tr>
      })}</tbody>
    </table></div>
    {!lignes.length&&<p>Aucun résultat correspondant.</p>}
    {pagination}
  </section>
}
