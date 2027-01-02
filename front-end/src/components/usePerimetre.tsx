import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '@/api/api'
import { CascadeFilters } from './CascadeFilters'
import { type Choix, correspond, type AcademicSubject } from './perimetre'
import type { Fiche } from './Publication'
import type { Sujet } from '@/models/Sujet'
import type { Role } from './Bilan'

type Entree = { sujet: AcademicSubject; candidatId?: number }
export function usePerimetre(role: Role | 'ced' | 'pole', subjects?: Sujet[], initial: Choix = {}) {
  const [choix, change] = useState<Choix>(initial)
  const query = useQuery({
    enabled: !subjects && (role === 'labo' || role === 'professeur'),
    queryKey: ['perimetre', role, false],
    gcTime: 0,
    queryFn: async () => {
      const base = '/api/flux/' + role
      const { data } = await api.get<Fiche[]>(base + '/catalogue')
      return data.map((sujet): Entree => ({ sujet }))
    },
  })
  // Les listes autorisées par le serveur incluent aussi les sujets des jurys.
  const rows: Entree[] = subjects
    ? subjects.filter(Boolean).map((s) => ({
        sujet: {
          id: s.id,
          titre: s.titre,
          cedId: s.cedId ?? s.formationDoctorale?.ced?.idCED,
          ced: s.cedTitre ?? s.formationDoctorale?.ced?.titre,
          profId: s.professeur?.id,
          professeur: [s.professeur?.prenom, s.professeur?.nom].filter(Boolean).join(' '),
          laboId: s.laboId,
          laboratoire: s.laboratoire,
          formationId: s.formationDoctorale?.id,
          formation: s.formationDoctorale?.titre,
        },
      }))
    : query.data || []
  const sujets = new Set<number>()
  const candidats = new Set<number>()
  for (const r of rows) {
    if (!correspond(r, choix)) continue
    if (r.sujet.id != null) sujets.add(r.sujet.id)
    if (r.candidatId != null) candidats.add(r.candidatId)
  }
  const tous = !Object.values(choix).some(Boolean)
  const filtres = (
    <div className="my-3 flex flex-wrap gap-2">
      {!subjects && query.error ? (
        <p role="alert">Filtres indisponibles</p>
      ) : (
        <CascadeFilters
          professeur={role === 'professeur'}
          rows={rows}
          value={choix}
          change={change}
          start={{ labo: 2, professeur: 3, ced: 1, pole: 0 }[role]}
        />
      )}
    </div>
  )
  return {
    choix,
    filtres,
    tous,
    sujet: (id?: number) => tous || sujets.has(Number(id)),
    candidat: (id: number) => tous || candidats.has(Number(id)),
  }
}
