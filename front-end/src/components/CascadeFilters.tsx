import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Fiche } from './Publication'

const niveaux = [
  ['cedId','ced','CED'],
  ['laboId','laboratoire','Laboratoire'],
  ['profId','professeur','Professeur'],
  ['id','titre','Sujet'],
  ['formationId','formation','Formation doctorale'],
] as const
type Choix = Partial<Record<typeof niveaux[number][0], string>>
export type AcademicSubject = Partial<Pick<Fiche,'id'|'titre'|'ced'|'cedId'|'profId'|'professeur'|'laboId'|'laboratoire'|'formationId'|'formation'>>
type Branche = { sujet: AcademicSubject }

export function correspond({sujet}: Branche, choix: Choix) {
  return niveaux.every(([id]) => !choix[id] || String(sujet[id]) === choix[id])
}

export function CascadeFilters({rows, value, change, start=0}: {
  rows: Branche[]
  value: Choix
  change: (value: Choix) => void
  start?: number
}) {
  const [open, toggle] = useState(false)
  const actif = Object.values(value).some(Boolean)
  return <>
    <Button type="button" variant="outline" aria-expanded={open} onClick={()=>toggle(!open)}>
      Filtres{actif ? ' actifs' : ''}
    </Button>
    {open && <div className="flex w-full flex-wrap items-end gap-3 border-y bg-muted/30 py-3">
      {niveaux.slice(start).map(([id,label,titre], i) => {
        const parents = niveaux.slice(start,start+i)
        const options = new Map<number,string>()
        for (const {sujet} of rows) {
          if (sujet[id] != null && parents.every(([k])=>!value[k] || String(sujet[k])===value[k])) {
            options.set(Number(sujet[id]), sujet[label] || 'Sans intitulé')
          }
        }
        if (id==='formationId' && options.size<2 && !value[id]) return null
        return <label key={id} className="grid min-w-0 max-w-full flex-1 basis-40 gap-1 text-sm font-medium">
          {titre}
          <select name={id} aria-label={titre} className="min-w-0 rounded-md border bg-background p-2" value={value[id] || ''} onChange={e=>{
            const next:Choix = {}
            for (const [k] of parents) next[k]=value[k]
            next[id]=e.target.value
            change(next)
          }}>
            <option value="">Tous</option>
            {[...options].sort((a,b)=>a[1].localeCompare(b[1],'fr')).map(([key,name])=>
              <option key={key} value={key}>{name} · #{key}</option>)}
          </select>
        </label>
      })}
      <Button type="button" variant="ghost" onClick={()=>change({})}>Réinitialiser</Button>
    </div>}
  </>
}

export function usePagination<T>(rows:T[], taille=15) {
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(rows.length)
  if (total !== rows.length) {
    setTotal(rows.length)
    setPage(1)
  }
  const pages = Math.max(1,Math.ceil(rows.length/taille))
  const actuelle = Math.min(page,pages)
  const pagination = pages>1 && <nav aria-label="Pagination" className="flex items-center justify-end gap-3 text-sm">
    <Button variant="outline" disabled={actuelle===1} onClick={()=>setPage(actuelle-1)}>Précédent</Button>
    <span aria-live="polite">{actuelle} / {pages}</span>
    <Button variant="outline" disabled={actuelle===pages} onClick={()=>setPage(actuelle+1)}>Suivant</Button>
  </nav>
  return {pageRows:rows.slice((actuelle-1)*taille,actuelle*taille),pagination,reset:()=>setPage(1)}
}
