import { useState } from 'react'
import { Button } from '@/components/ui/button'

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
