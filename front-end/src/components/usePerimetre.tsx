import {useState} from 'react'
import {useQuery} from '@tanstack/react-query'
import api from '@/api/api'
import { CascadeFilters } from './CascadeFilters'
import { correspond } from './perimetre'
import type { Fiche } from './Publication'
import type { Role } from './Bilan'

type Entree = {sujet:Fiche; candidatId?:number}
export function usePerimetre(role:Role, candidatsCed=false) {
  const [choix, change] = useState({})
  const query=useQuery({
    queryKey:['perimetre',role,candidatsCed], gcTime:0,
    queryFn:async()=>{
      const base='/api/flux/'+role
      if(candidatsCed) return (await api.get<Entree[]>(base+'/parcours')).data.filter(r=>r.candidatId!=null)
      const {data}=await api.get<Fiche[]>(base+'/catalogue')
      return data.map((sujet):Entree=>({sujet}))
    }
  })
  const rows=query.data || []
  const sujets=new Set<number>()
  const candidats=new Set<number>()
  for(const r of rows) {
    if(!correspond(r,choix)) continue
    sujets.add(r.sujet.id)
    if(r.candidatId != null) candidats.add(r.candidatId)
  }
  const tous=!Object.values(choix).some(Boolean)
  const filtres=<div className="my-3 flex flex-wrap gap-2">
    {query.error ? <p role="alert">Filtres indisponibles</p> :
      <CascadeFilters rows={rows} value={choix} change={change} start={{pole:0,ced:1,labo:2,professeur:3}[role]}/>}
  </div>
  return {
    filtres,
    tous,
    sujet:(id?:number)=>tous||sujets.has(Number(id)),
    candidat:(id:number)=>tous||candidats.has(Number(id)),
  }
}
