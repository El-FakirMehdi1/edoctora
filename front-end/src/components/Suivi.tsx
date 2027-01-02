import {useState} from 'react'
import api from '@/api/api'
import { useQuery } from '@tanstack/react-query'
import { etapes, usePeriodes } from './Campagne'
import { getCandidatInfo, getCandidatParcours } from '@/api/candidatService'
import { useLocation } from 'react-router-dom'

type Etat = {total:number;confirmes:number;commentaire:string;inscription:string;etat:number|null
  convocations:{sujet:string;jour:string;heure:string;lieu:string}[]
  resultats:{sujet:string;decision:string;reference:number}[]}

export default function Suivi(){
  const {pathname}=useLocation()
  const calendrier=usePeriodes()
  const [msg,info]=useState('')
  const suivi=useQuery({queryKey:['mon-dossier',pathname],gcTime:0,refetchInterval:30000,queryFn:async()=>{
    const [etat,info,diplomes]=await Promise.all([api.get<Etat>('/api/candidat/suivi'),getCandidatInfo(),getCandidatParcours()])
    const manques=[!info.cne&&'CNE',!info.cin&&'CIN',!info.pathCv&&'CV',!info.pathPhoto&&'photo',
      !diplomes.results?.length&&'diplômes',diplomes.results?.some(d=>['DIPLOME','RELEVE'].some(type=>!d.annexes?.some(a=>a.typeAnnexe===type)))&&'justificatifs'].filter(Boolean)
    return {...etat.data,manques}
  }})
  if(suivi.error)return <p role="alert">Suivi indisponible</p>
  const data=suivi.data
  if(!data)return <p>Chargement du dossier…</p>
  return <section className="mb-5 space-y-3 rounded-xl border bg-card p-4 text-sm">
    <div className="flex flex-wrap justify-between gap-3">
      <strong>Mes candidatures · {data.total}/3 · {data.confirmes} confirmée(s)</strong>
      <span>Inscription · {data.inscription}</span>
    </div>
    {data.manques.length>0&&<p>À compléter : {data.manques.join(', ')}</p>}
    {data.commentaire&&<p>Scolarité · {data.commentaire}</p>}
    {data.inscription==='En attente de dépôt'&&<p>Présentez votre dossier à la scolarité pendant la période de dépôt. Demandez les modèles officiels au guichet.</p>}
    {data.inscription==='En attente de dépôt' && calendrier.data?.some(p=>p.action==='DEPOT' && p.etat==='Ouverte') &&
      <button className="rounded border p-2 font-medium" onClick={async()=>{
        if(!confirm('Avez-vous remis le dossier à la scolarité ?'))return
        try{await api.post('/api/candidat/depot');await suivi.refetch();info('Dépôt déclaré. La scolarité vérifiera vos pièces.')}
        catch{info('Déclaration impossible. Vérifiez votre choix et la période de dépôt.')}
      }}>Déclarer la remise du dossier</button>}
    <p role="status">{msg}</p>
    {data.convocations.map(n=><p key={[n.sujet,n.jour,n.heure,n.lieu].join('|')}>Entretien · {n.sujet} · {n.jour} à {n.heure} · {n.lieu}</p>)}
    {data.resultats.map(r=><p className="font-medium" key={r.reference}>Réf. {r.reference} · {r.sujet} · {({LP:'Liste principale (LP)',LA:"Liste d’attente (LA)",NOT_ADMIS:'Non admis',ABSENT:'Absent',REJECT:'Refusé'} as Record<string,string>)[r.decision]||r.decision}</p>)}
    <details><summary className="cursor-pointer text-primary">Mes échéances (heure du Maroc)</summary>
      {calendrier.error?'Calendrier indisponible':calendrier.isLoading?'Chargement…':!calendrier.data?.length?'Aucune période diffusée':null}
      {calendrier.data?.filter(x=>x.action!=='MODIFICATION' && x.etat!=='Terminée').sort((a,b)=>a.dateDebut.localeCompare(b.dateDebut)).map(x=>
        <p key={x.id}>{etapes[x.action]||x.action} · {x.etat} · {x.dateDebut} {x.heureDebut} → {x.dateFin} {x.heureFin}</p>)}
    </details>
  </section>
}
