import { useMemo, useState } from 'react'
import type { Fiche } from './Publication'

type Branche={sujet:Fiche;candidatId?:number;candidat?:string}
type Noeud={cle:string;nom:string;total:number;enfants:Map<string,Noeud>}
function parcours({sujet:s,candidatId,candidat}:Branche){
  return [[s.cedId,s.ced],[s.laboId,s.laboratoire],[s.profId,s.professeur],[s.id,s.titre],
    ...(candidatId?[[candidatId,candidat]]:[])] as [number,string][]
}
export function correspond(row:Branche,choix:string[]){
  const ids=parcours(row)
  return choix.every((x,i)=>!x||x===String(ids[i]?.[0]))
}

export function AcademicTree({rows,path,change,start=0}:{rows:Branche[];path:string[];change:(p:string[])=>void;start?:number}){
  const [q,set]=useState('')
  const [expanded,toggle]=useState<string[]>([])
  const labels=['CED','Laboratoire','Professeur','Sujet','Candidat']
  const racine=useMemo(()=>{
    const root:Noeud={cle:'',nom:'Pôle doctoral',total:0,enfants:new Map()}
    for(const row of rows){
      const niveaux=parcours(row)
      const match=niveaux.findIndex(([,nom])=>nom?.toLowerCase().includes(q.trim().toLowerCase()))
      if(q&&match<0)continue
      let node=root
      node.total++
      niveaux.forEach(([id,nom],i)=>{
        const k=String(id)
        if(!node.enfants.has(k))node.enfants.set(k,{cle:node.cle+'/'+k,nom:nom||labels[i]+' non renseigné',total:0,enfants:new Map()})
        const enfant=node.enfants.get(k)
        if(enfant){node=enfant;node.total++}
      })
    }
    return root
  },[rows,q])
  function branches(parent:Noeud,niveau:number):React.ReactNode{
    return [...parent.enfants.values()].map(n=>{
      const ids=n.cle.slice(1).split('/')
      const ouverte=!!q||expanded.includes(n.cle)
      return <li key={n.cle} className="border-l pl-2">
        <div className="flex items-start gap-1">
          {!!n.enfants.size&&<button aria-expanded={ouverte} aria-label={'Déplier '+n.nom} className="w-6 shrink-0" onClick={()=>toggle(ouverte?expanded.filter(x=>x!==n.cle):[...expanded,n.cle])}>{ouverte?'−':'+'}</button>}
          <button className="break-words text-left hover:underline aria-pressed:font-semibold aria-pressed:text-primary" aria-pressed={ids.join('/')===path.join('/')}
            onClick={()=>change(ids)}>{labels[niveau]} · {n.nom} ({n.total})</button>
        </div>
        {ouverte&&<ul>{branches(n,niveau+1)}</ul>}
      </li>
    })
  }
  const fil:string[]=[]
  let parent=racine
  for(const id of path){
    const child=parent.enfants.get(id)
    fil.push(child?.nom||'#'+id)
    if(child)parent=child
  }
  return <details className="rounded-lg border p-3 text-sm" open={path.length>0||undefined}>
    <summary className="cursor-pointer font-medium text-primary">Explorer · {['Pôle doctoral','CED','Laboratoire'][start]} / {fil.slice(start).join(' / ')||'Tout'} · {rows.filter(r=>correspond(r,path)).length}</summary>
    <div className="my-2 flex flex-wrap gap-2"><input className="rounded border p-2" placeholder="Rechercher dans l’arbre…" value={q} onChange={e=>set(e.target.value)}/>
    <button onClick={()=>{set('');change([]);toggle([])}}>Réinitialiser</button>
    {fil.slice(start).map((nom,i)=><button key={i} onClick={()=>change(path.slice(0,i+start+1))}>/ {nom}</button>)}</div>
    <ul className="max-h-72 space-y-1 overflow-auto">{start===2?[...racine.enfants.values()].map(c=><li key={c.cle}><ul>{branches(c,1)}</ul></li>):branches(racine,0)}</ul>
    {!racine.total&&<p>Aucune branche</p>}
  </details>
}
