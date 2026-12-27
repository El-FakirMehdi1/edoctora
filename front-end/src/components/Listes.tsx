import {useState} from 'react'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { Tableau, erreur, type Ligne } from './Publication'
import Bilan,{Stats,useBilan,type Role} from './Bilan'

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

const noms={LP:'Liste principale',LA:"Liste d’attente",AUTRES:'Autres décisions'}
export default function Listes(){
  const [mode,set]=useState('PV')
  const q=useBilan('pole')
  const rows=q.data?.lignes.filter(r=>r.id&&(mode==='AUTRES'?['REJECT','NOT_ADMIS','ABSENT'].includes(r.decision||''):r.decision===mode))||[]
  return <section className="space-y-4">
    <nav className="flex flex-wrap gap-2">
      {Object.entries({PV:'Résultats consolidés',...noms}).map(([id,t])=>
        <Button key={id} variant={id===mode?'default':'outline'} onClick={()=>set(id)}>{t}</Button>)}
    </nav>
    {mode==='PV'?<Bilan role="pole"/>:q.error?<p>{erreur(q.error)}</p>:q.isLoading?<p>Chargement…</p>:<>
      <p className="text-sm">Seuls les résultats validés par le CED sont publiables. L’ordre affiché ne constitue pas un classement.</p>
      <Tableau key={mode} rows={rows} liste={mode} refresh={()=>q.refetch()} extra={(visible,selection)=><>
        <Stats rows={visible}/>
        <div className="flex flex-wrap gap-2">
          <DocumentFlux role="pole" code={mode} rows={selection}>PDF provisoire · sélection</DocumentFlux>
          <DocumentFlux role="pole" code={mode} rows={visible.filter(r=>r.publie)}>PDF officiel · publiés filtrés</DocumentFlux>
        </div></>}/>
    </>}
  </section>
}
