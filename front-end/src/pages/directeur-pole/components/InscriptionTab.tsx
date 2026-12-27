import ParcoursFlux from '@/components/ParcoursFlux'
import api from '@/api/api'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function InscriptionTab() {
  const [msg,set]=useState('')
  async function rapport(){
    set('Préparation du rapport…')
    try{
      const res=await api.get<Blob>('/api/download-pole-registration-report/',{responseType:'blob'})
      const lien=document.createElement('a')
      lien.href=URL.createObjectURL(res.data)
      lien.download='inscrits-pole.csv'
      lien.click()
      setTimeout(()=>URL.revokeObjectURL(lien.href),30000)
      set('')
    }catch{set('Le rapport est indisponible.')}
  }
  return <section className="space-y-4">
    <Button onClick={rapport}>Rapport global des inscrits validés (CSV)</Button>
    <p role="status">{msg}</p>
    <ParcoursFlux role="pole" initial="inscrits"/>
  </section>
}
