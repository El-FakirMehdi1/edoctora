import {useState} from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { type Role } from './Bilan'
import { AcademicTree, correspond } from './AcademicTree'
import { type Ligne, erreur } from './Publication'
import { Button } from '@/components/ui/button'

type Entree=Pick<Ligne,'sujet'|'candidat'|'candidatId'>&{confirme:boolean;inscrit:boolean}

export default function ParcoursFlux({role,initial=""}:{role:Role;initial?:string}){
  const [path,change]=useState<string[]>([])
  const [q,search]=useState('')
  const [mode,set]=useState(initial)
  const query=useQuery({queryKey:['parcours-flux',role],gcTime:0,queryFn:async()=>(await api.get<Entree[]>('/api/flux/'+role+'/parcours')).data})
  if(query.error)return <p>{erreur(query.error)}</p>
  if(!query.data)return <p>Chargement du périmètre…</p>
  const rows=query.data.filter(r=>correspond(r,path)&&(!mode||(mode==='inscrits'?r.inscrit:mode==='confirmes'?r.confirme:r.candidatId))&&
    [r.sujet.titre,r.sujet.professeur,r.sujet.formation,r.candidat].join(' ').toLowerCase().includes(q.toLowerCase()))
  const columns=['CED','Laboratoire','Professeur','Formation','Sujet','Candidat','État']
  const cells=(r:Entree)=>[r.sujet.ced,r.sujet.laboratoire,r.sujet.professeur,r.sujet.formation,r.sujet.titre,r.candidat,r.inscrit?'Inscrit':r.confirme?'Confirmée':r.candidatId?'Brouillon':'Aucune candidature']
  function csv(){
    const line=(values:(string|undefined)[])=>values.map(v=>'"'+(v||'').replace(/^\s*[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(';')
    const file=new Blob(['\uFEFF'+[columns,...rows.map(cells)].map(line).join('\r\n')],{type:'text/csv;charset=utf-8'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download='doctorat-'+(mode||'parcours')+'.csv';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  return <details open={initial!==""||undefined} className="mb-4 space-y-3 rounded-lg border bg-card p-4">
    <summary className="cursor-pointer font-semibold">Sujets, candidatures et inscriptions par branche</summary>
    <AcademicTree rows={query.data} path={path} change={change} start={role==='labo'?2:role==='ced'?1:0}/>
    <div className="flex flex-wrap items-center gap-3">
      <input className="rounded border p-2" placeholder="Candidat, sujet, formation…" value={q} onChange={e=>search(e.target.value)}/>
      <select className="rounded border bg-background p-2" value={mode} onChange={e=>set(e.target.value)}>
        <option value="">Catalogue complet</option><option value="tous">Candidatures</option>
        <option value="confirmes">Confirmées</option><option value="inscrits">Inscrits définitifs</option>
      </select>
      <Button variant="outline" disabled={!rows.length} onClick={csv}>Exporter la vue CSV</Button>
    </div>
    <p>{new Set(rows.map(r=>r.sujet.id)).size} sujets · {rows.filter(r=>r.candidatId).length} candidatures · {rows.filter(r=>r.inscrit).length} inscriptions</p>
    <div className="max-h-96 overflow-auto"><table className="w-full text-left text-sm">
      <thead className="sticky top-0 bg-muted"><tr>{columns.map(k=><th className="p-2" key={k}>{k}</th>)}</tr></thead>
      <tbody>{rows.map(r=><tr key={r.sujet.id+'/'+r.candidatId} className="border-b">{cells(r).map((c,i)=><td key={i} className="p-2">{c||'—'}</td>)}</tr>)}</tbody>
    </table></div>
    {!rows.length&&<p>Aucun dossier correspondant.</p>}
  </details>
}
