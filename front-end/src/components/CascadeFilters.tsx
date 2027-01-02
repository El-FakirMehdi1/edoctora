import { useState } from 'react'
import { SlidersHorizontal, X, Check, Search } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { niveaux, correspond, type Choix, type Branche } from './perimetre'
import { normal } from '@/pages/home/catalogue'

export function CascadeFilters({
  rows,
  value,
  change,
  start = 0,
  professeur = false,
}: {
  rows: Branche[]
  value: Choix
  change: (v: Choix) => void
  start?: number
  professeur?: boolean
}) {
  const [open, toggle] = useState(false)
  const [tab, setTab] = useState<keyof Choix>()
  const [query, setQuery] = useState('')
  const steps = professeur ? [niveaux[0], niveaux[1], niveaux[4], niveaux[3]] : niveaux.slice(start)
  const active = steps.filter(([id]) => value[id])
  if (professeur && new Set(rows.map((r) => r.sujet.id)).size < 2 && !active.length) return null
  const fields = steps.map((step, i) => {
    const [id, label] = step,
      parents = steps.slice(0, i)
    const options = new Map<number, string>()
    for (const { sujet } of rows) {
      if (sujet[id] != null && parents.every(([k]) => !value[k] || String(sujet[k]) === value[k])) {
        options.set(Number(sujet[id]), sujet[label] || 'Sans intitulé')
      }
    }
    return { step, parents, options }
  })

  const shown = fields.filter(
    ({ step: [id], options }) =>
      value[id] ||
      (options.size > 0 && (!(professeur || id === 'formationId') || options.size > 1 || id === 'id')),
  )
  const field = shown.find((f) => f.step[0] === tab) ?? shown[0]
  if (!field) return null
  const [id, , title] = field.step
  const matches = [...field.options]
    .filter(([key, name]) => normal(name + ' ' + key).includes(normal(query)))
    .sort((a, b) => a[1].localeCompare(b[1], 'fr'))
  const select = (v: string) => {
    const next: Choix = {}
    for (const [parent] of field.parents) next[parent] = value[parent]
    next[id] = v
    change(next)
    setQuery('')
  }
  return (
    <div className="filter-bar">
      <Dialog
        open={open}
        onOpenChange={(v) => {
          toggle(v)
          setQuery('')
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" type="button">
            <SlidersHorizontal size={17} />
            Filtres{active.length ? ' · ' + active.length : ''}
          </Button>
        </DialogTrigger>
        <DialogContent className="facets">
          <DialogTitle>Affiner la sélection</DialogTitle>
          <DialogDescription>Les choix proposés dépendent des critères précédents.</DialogDescription>
          <div className="facets-body">
            <div role="group" aria-label="Critères">
              {shown.map(({ step: [key, , name], options }) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={key === id}
                  onClick={() => {
                    setTab(key)
                    setQuery('')
                  }}
                >
                  {name}
                  <span>{value[key] ? <Check size={16} /> : options.size}</span>
                </button>
              ))}
            </div>
            <div>
              <label>
                <Search size={16} />
                <input
                  aria-label={'Rechercher · ' + title}
                  type="search"
                  placeholder={'Rechercher · ' + title}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <div className="options" key={id} role="group" aria-label={title}>
                <button type="button" aria-pressed={!value[id]} onClick={() => select('')}>
                  Tous
                </button>
                {matches.map(([key, name]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={value[id] === String(key)}
                    onClick={() => select(String(key))}
                  >
                    <bdi>{name}</bdi>
                    <small>#{key}</small>
                  </button>
                ))}
                {!matches.length && <p role="status">Aucun résultat</p>}
              </div>
            </div>
          </div>
          <div className="facets-end">
            <Button
              variant="ghost"
              onClick={() => {
                change({})
                setQuery('')
              }}
            >
              Réinitialiser
            </Button>
            <span aria-live="polite">
              {rows.filter((r) => correspond(r, value)).length} sur {rows.length}
            </span>
            <Button onClick={() => toggle(false)}>Terminer</Button>
          </div>
        </DialogContent>
      </Dialog>
      {fields.map(({ step: [id, , label], options }) => {
        if (!value[id]) return null
        const name = options.get(Number(value[id])) || '#' + value[id]
        return (
          <button
            key={id}
            type="button"
            className="filter-pill"
            aria-label={'Retirer ' + label + ' ' + name}
            title={name}
            onClick={() => change({ ...value, [id]: '' })}
          >
            <span>
              {label} · {name}
            </span>
            <X size={15} />
          </button>
        )
      })}
      {!!active.length && (
        <button className="text-primary px-2 py-2 text-sm" onClick={() => change({})}>
          Tout effacer
        </button>
      )}
    </div>
  )
}
