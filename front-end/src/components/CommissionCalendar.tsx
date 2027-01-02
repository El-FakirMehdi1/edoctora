import { DoctoralCalendar } from '@/components/DoctoralCalendar'
import type { Commission } from '@/models/Commission'

export function ViewSwitch({
  calendar,
  change,
}: {
  calendar: boolean
  change: (calendar: boolean) => void
}) {
  return (
    <div className="view-switch" role="group" aria-label="Affichage des commissions">
      <button aria-pressed={!calendar} onClick={() => change(false)}>
        Liste
      </button>
      <button aria-pressed={calendar} onClick={() => change(true)}>
        Calendrier
      </button>
    </div>
  )
}

export function CommissionCalendar({
  rows,
  open,
  toList,
}: {
  rows: Commission[]
  open?: (c: Commission) => void
  toList: () => void
}) {
  const dated = rows.filter((c) => c.dateCommission)
  return (
    <>
      {!rows.length && <p role="status">Aucune commission pour cette sélection.</p>}
      {dated.length < rows.length && (
        <p className="jury-notice">
          {rows.length - dated.length} sans date · <button onClick={toList}>Voir la liste</button>
        </p>
      )}
      {!!dated.length && (
        <DoctoralCalendar
          heading="Séances de commission"
          initial={dated[0].dateCommission}
          events={dated.map((c) => ({
            key: String(c.id),
            name: (c.heure?.slice(0, 5) || 'Heure à préciser') + ' · Commission #' + c.id,
            kind: 'Sélection',
            from: c.dateCommission,
            to: c.dateCommission,
            state: c.valider ? 'Validée' : 'Non validée',
            detail: [
              c.dateCommission.split('-').reverse().join('/'),
              c.heure?.slice(0, 5),
              c.lieu,
              c.participants.map((p) => [p.prenom, p.nom].filter(Boolean).join(' ')).join(', '),
              c.sujets.map((s) => s.titre).join(', '),
            ]
              .filter(Boolean)
              .join(' · '),
            action: open
              ? { label: 'Ouvrir la commission', run: () => open(c) }
              : { label: 'Gérer dans la liste', run: toList },
          }))}
        />
      )}
    </>
  )
}
