import { Outlet } from 'react-router-dom'
import Workspace from '@/components/layout/Workspace'
import api from '@/api/api'
import { useState, useEffect } from 'react'
interface LoggedProfesseur {
  nom: string
  prenom: string
  email: string
  grade?: string
}

export default function ProfesseurLayout() {
  const [loggedProfesseur, setLoggedProfesseur] = useState<LoggedProfesseur | null>(null)

  useEffect(() => {
    let active = true
    api
      .get<LoggedProfesseur>('/api/get-user-info/professeur')
      .then(({ data }) => {
        if (active) setLoggedProfesseur(data)
      })
      .catch(() => {
        if (active) setLoggedProfesseur({ nom: '', prenom: '', email: '' })
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <Workspace
      role="professeur"
      name={[loggedProfesseur?.prenom, loggedProfesseur?.nom].filter(Boolean).join(' ')}
    >
      <Outlet />
    </Workspace>
  )
}
