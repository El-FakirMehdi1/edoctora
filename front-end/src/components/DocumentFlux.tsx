import {useState} from 'react'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { erreur, type Ligne } from './Publication'
import type {Role} from './Bilan'

export function DocumentFlux({rows,role,code='PV',children}:{rows:Ligne[];role:Role;code?:string;children:React.ReactNode}){
  const [message,set]=useState('')
  const ids=rows.filter(x=>x.id).map(x=>x.id)
  async function pdf(){
    set('Préparation…')
    try{
      const res=await api.post<Blob>('/api/flux/'+role+'/document/'+code,ids,{responseType:'blob'})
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

