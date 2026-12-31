import { useState } from 'react'
import { Button } from '@/components/ui/button'

import { niveaux, type Choix, type Branche } from './perimetre'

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
