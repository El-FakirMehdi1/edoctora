import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function usePagination<T>(rows: T[], taille = 15, context: unknown = null) {
  const [page, setPage] = useState(1)
  const key = JSON.stringify([rows.length, context])
  const [last, setLast] = useState(key)
  if (last !== key) {
    setLast(key)
    setPage(1)
  }
  const pages = Math.max(1, Math.ceil(rows.length / taille))
  const actuelle = Math.min(page, pages)
  const pagination = pages > 1 && (
    <nav aria-label="Pagination" className="pages">
      <Button variant="outline" disabled={actuelle === 1} onClick={() => setPage(actuelle - 1)}>
        Précédent
      </Button>
      <span aria-live="polite">
        {(actuelle - 1) * taille + 1}–{Math.min(rows.length, actuelle * taille)} sur {rows.length}
      </span>
      {Array.from({ length: pages }, (_, i) => i + 1)
        .filter((i) => i === 1 || i === pages || Math.abs(i - actuelle) < 2)
        .map((i) => (
          <button
            type="button"
            key={i}
            aria-label={'Page ' + i}
            aria-current={i === actuelle ? 'page' : undefined}
            onClick={() => setPage(i)}
          >
            {i}
          </button>
        ))}
      <Button variant="outline" disabled={actuelle === pages} onClick={() => setPage(actuelle + 1)}>
        Suivant
      </Button>
    </nav>
  )
  return {
    pageRows: rows.slice((actuelle - 1) * taille, actuelle * taille),
    pagination,
    reset: () => setPage(1),
  }
}
