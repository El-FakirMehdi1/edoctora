import { StatusStrip } from '@/components/StatusStrip'
import { RefreshCw, Users } from 'lucide-react'
import { usePagination } from '@/components/usePagination'
import Workspace from '@/components/layout/Workspace'
import { useEffect, useState } from 'react'
import api from '@/api/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableRow, TableBody, TableCell, TableHead, TableHeader } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

interface Inscrit {
  id: number
  formation: string
  cne: string
  nom: string
  prenom: string
  sujet: string
  responsable: string
  depot: string | null
  valider: boolean
}

export default function Coordonnateur() {
  const [state, setState] = useState('')
  const [recherche, setRecherche] = useState('')
  const [formation, setFormation] = useState('')
  const [inscrits, setInscrits] = useState<Inscrit[]>()
  const [erreur, setErreur] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let actif = true
    setInscrits(undefined)
    setErreur(false)
    api
      .get<Inscrit[]>('/api/coordonnateur/inscrits/')
      .then((r) => {
        if (actif) setInscrits(r.data)
      })
      .catch(() => {
        if (actif) setErreur(true)
      })
    return () => {
      actif = false
    }
  }, [revision])
  const formations = [...new Set(inscrits?.map((i) => i.formation))]
  const results = inscrits?.filter(
    (i) =>
      (!formation || formation === i.formation) &&
      [i.cne, i.nom, i.prenom, i.sujet, i.responsable, i.formation]
        .join(' ')
        .toLowerCase()
        .includes(recherche.trim().toLowerCase()),
  )
  const visibles = results?.filter((i) => !state || i.valider === (state === 'ok'))
  const { pageRows, pagination } = usePagination(visibles || [], 15, [recherche, formation, state])
  return (
    <Workspace role="coordonnateur">
      <main className="cohort">
        <header>
          <div>
            <span className="kicker">Coordination de formation doctorale</span>
            <h1>Registre des inscrits</h1>
          </div>
          <Button
            variant="outline"
            disabled={!erreur && !inscrits}
            onClick={() => setRevision((n) => n + 1)}
          >
            <RefreshCw size={16} />
            Actualiser
          </Button>
        </header>
        <Card>
          <CardHeader className="gap-3">
            <CardTitle>{formations.length === 1 ? formations[0] : 'Mes formations'}</CardTitle>
            <div className="row-tools">
              <Input
                aria-label="Rechercher une inscription"
                className="max-w-md"
                value={recherche}
                placeholder="CNE, candidat, sujet ou responsable"
                onChange={(e) => setRecherche(e.target.value)}
              />
              {formations.length > 1 && (
                <select
                  className="rounded border p-2"
                  aria-label="Formation"
                  onChange={(e) => setFormation(e.target.value)}
                >
                  <option value="">Toutes mes formations</option>
                  {formations.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              )}
              {results && (
                <StatusStrip
                  label="État"
                  value={state}
                  change={setState}
                  items={[
                    ['', 'Toutes', results.length],
                    ['ok', 'Validées', results.filter((i) => i.valider).length],
                    ['waiting', 'En attente', results.filter((i) => !i.valider).length],
                  ]}
                />
              )}
            </div>
          </CardHeader>
          <CardContent>
            {pagination}
            {erreur ? (
              <p role="alert">Accès refusé ou inscriptions indisponibles.</p>
            ) : !visibles ? (
              <p>Chargement...</p>
            ) : !visibles.length ? (
              <p className="empty-register">
                <Users size={32} />
                Aucune inscription ne correspond à cette sélection.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    {['CNE', 'Candidat', 'Sujet', 'Responsable', 'Formation', 'Dépôt', 'État'].map(
                      (t) => (
                        <TableHead key={t}>{t}</TableHead>
                      ),
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((i) => (
                    <TableRow key={i.id}>
                      <TableCell data-field="CNE">{i.cne}</TableCell>
                      <TableCell data-field="Candidat">
                        {i.prenom} {i.nom}
                      </TableCell>
                      <TableCell data-field="Sujet">{i.sujet}</TableCell>
                      <TableCell data-field="Responsable">{i.responsable}</TableCell>
                      <TableCell data-field="Formation">{i.formation}</TableCell>
                      <TableCell data-field="Dépôt">{i.depot || '-'}</TableCell>
                      <TableCell data-field="État">
                        <Badge variant="secondary">{i.valider ? 'Validée' : 'En attente'}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </Workspace>
  )
}
