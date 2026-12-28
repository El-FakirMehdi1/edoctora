import {useState} from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { type Role } from './Bilan'
import { CascadeFilters } from './CascadeFilters'
import { correspond } from './perimetre'
import { usePagination } from './usePagination'
import { type Ligne, erreur } from './Publication'
import { Button } from '@/components/ui/button'

type Entree=Pick<Ligne,'sujet'|'candidat'|'candidatId'>&{inscrit:boolean}

export default function InscritsPole(){
  const role:Role='pole'
  const [path,change]=useState({})
  const [q,search]=useState('')
  const query=useQuery({queryKey:['parcours-flux',role],gcTime:0,queryFn:async()=>(await api.get<Entree[]>('/api/flux/'+role+'/parcours')).data})
  const dossiers=(query.data||[]).filter(r=>r.inscrit)
  const rows=dossiers.filter(r=>correspond(r,path)&&
    [r.sujet.titre,r.sujet.professeur,r.sujet.formation,r.candidat].join(' ').toLowerCase().includes(q.toLowerCase()))
  const {pageRows,pagination,reset}=usePagination(rows)
  if(query.error)return <p>{erreur(query.error)}</p>
  if(!query.data)return <p>Chargement du périmètre…</p>
  const columns=['CED','Laboratoire','Professeur','Formation','Sujet','Candidat','État']
  const cells=(r:Entree)=>[r.sujet.ced,r.sujet.laboratoire,r.sujet.professeur,r.sujet.formation,r.sujet.titre,r.candidat,'Inscrit']
  function csv(){
    const line=(values:(string|undefined)[])=>values.map(v=>'"'+(v||'').replace(/^\s*[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(';')
    const file=new Blob(['\uFEFF'+[columns,...rows.map(cells)].map(line).join('\r\n')],{type:'text/csv;charset=utf-8'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download='inscrits-pole-filtres.csv';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label="Recherche d’une inscription" className="rounded border p-2" placeholder="Candidat, sujet, formation…" value={q} onChange={e=>{search(e.target.value);reset()}}/>
      <CascadeFilters rows={dossiers} value={path} change={v=>{change(v);reset()}}/>
      <Button variant="outline" disabled={!rows.length} onClick={csv}>Exporter la vue CSV</Button>
    </div>
    <p>{rows.length} inscriptions</p>
    <div className="max-h-96 overflow-auto"><table className="w-full text-left text-sm">
      <thead className="sticky top-0 bg-muted"><tr>{columns.map(k=><th className="p-2" key={k}>{k}</th>)}</tr></thead>
      <tbody>{pageRows.map(r=><tr key={r.sujet.id+'/'+r.candidatId} className="border-b">{cells(r).map((c,i)=><td key={i} className="p-2">{c||'—'}</td>)}</tr>)}</tbody>
    </table></div>
    {!rows.length&&<p>Aucun dossier correspondant.</p>}
    {pagination}
  </section>
}
