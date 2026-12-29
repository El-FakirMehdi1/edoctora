import CommuniquerPage from '@/pages/directeur-pole/pages/CommuniquerPage'
import { DocumentFlux } from './DocumentFlux'
import {useState} from 'react'
import { Button } from '@/components/ui/button'
import { Tableau, erreur, type Ligne } from './Publication'
import Bilan,{Stats,useBilan} from './Bilan'

const noms={LP:'Liste principale (LP)',LA:"Liste d’attente (LA)",AUTRES:'Autres décisions'}
export default function Listes(){
  const [mode,set]=useState('PV')
  const q=useBilan('pole')
  const rows=q.data?.lignes.filter(r=>r.id&&(mode==='AUTRES'?['REJECT','NOT_ADMIS','ABSENT'].includes(r.decision||''):r.decision===mode))||[]
  return <section className="space-y-4">
    <nav className="flex flex-wrap gap-2">
      {Object.entries({PV:'Tous les résultats',...noms,FORMATION:'Publication par formation'}).map(([id,t])=>
        <Button key={id} variant={id===mode?'default':'outline'} onClick={()=>set(id)}>{t}</Button>)}
    </nav>
    {mode==='FORMATION'?<CommuniquerPage/>:mode==='PV'?<Bilan role="pole"/>:q.error?<p>{erreur(q.error)}</p>:q.isLoading?<p>Chargement…</p>:<>
      <p className="text-sm">Décisions validées par les laboratoires. Affichage sans classement.</p>
      <Tableau key={mode} rows={rows} historique={q.data?.lignes} liste={mode} refresh={()=>q.refetch()} extra={(visible,selection)=><>
        <Stats rows={visible}/>
        <div className="flex flex-wrap gap-2">
          <DocumentFlux role="pole" code={mode} rows={selection}>PDF provisoire · sélection</DocumentFlux>
          <DocumentFlux role="pole" code={mode} rows={visible.filter(r=>r.publie)}>PDF officiel · publiés filtrés</DocumentFlux>
        </div></>}/>
    </>}
  </section>
}
