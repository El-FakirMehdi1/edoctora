import {useState} from 'react'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur, type Ligne } from './Publication'
import type {Role} from './Bilan'

export function DocumentFlux({rows,role,code='PV',children}:{rows:Ligne[];role:Role;code?:string;children:React.ReactNode}){
  const [message,set]=useState('')
  const ids=rows.filter(x=>x.id).map(x=>x.id)
  async function pdf(){
    set('Préparation du PDF…')
    try{
      const first=rows[0]
      if(code!=='PV'&&rows.some(r=>r.publie)&&rows.some(r=>!r.publie)){
        set("Séparez les résultats publiés et provisoires avec le filtre Publication.")
        return
      }
      const res=role==='professeur'
        ? await api.get<Blob>('/api/commissions/'+first.commission+'/sujets/'+first.sujet.id+'/pv/',{responseType:'blob'})
        : await api.post<Blob>('/api/flux/'+role+'/document/'+code,ids,{responseType:'blob'})
      if (res.status===204 || !res.data.size) {
        set('Aucun résultat à exporter.')
        return
      }
      const url=URL.createObjectURL(res.data)
      const a=document.createElement('a')
      a.href=url;a.download=code+'-'+role+'.pdf';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      set('')
    }catch(e){set(erreur(e))}
  }
  return <div><Button variant="outline" disabled={!ids.length} onClick={pdf}>{children} ({ids.length})</Button>
    <p role="status">{message}</p></div>
}

