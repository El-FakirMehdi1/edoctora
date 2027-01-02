import { useState, type ReactNode } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  SlidersHorizontal,
  X,
  Clock3,
  ArrowRight,
  ChevronDown,
  BookOpenText,
  Files,
  Users,
  ClipboardCheck,
  ListChecks,
  GraduationCap,
  Expand,
  Shrink,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { etapes } from '@/components/Campagne'
import { date, jour, useAgenda, type Etape } from '@/pages/home/catalogue'
import { kindOf } from './calendarKinds'
import './calendar.css'

export type Slot = {
  key: string
  name: string
  from: string
  to: string
  state?: string
  kind: string
  detail: string
  action?: { label: string; run: () => void; disabled?: boolean }
}
type View = 'Mois' | 'Semaine' | 'Année' | 'Agenda'
const views: View[] = ['Mois', 'Semaine', 'Année', 'Agenda']
const colors: Record<string, string> = {
  Sujets: 'azure',
  Candidatures: 'purple',
  Sélection: 'green',
  Évaluations: 'orange',
  Résultats: 'rose',
  Inscriptions: 'blue',
}
const dayNames = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const parse = (key: string) => new Date(key + 'T12:00:00Z')
const keyOf = (value: Date) => value.toISOString().slice(0, 10)
function shift(key: string, days: number, months = 0) {
  const d = parse(key)
  d.setUTCMonth(d.getUTCMonth() + months)
  d.setUTCDate(d.getUTCDate() + days)
  return keyOf(d)
}
const monday = (key: string) => shift(key, -((parse(key).getUTCDay() + 6) % 7))
const label = (key: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  parse(key).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...opts })
const monthName = (key: string) => label(key, { month: 'long', year: 'numeric' })
const inside = (e: Slot, a: string, b = a) => e.from <= b && e.to >= a
const periodName = (e: Slot) => (e.from === e.to ? label(e.from) : label(e.from) + ' – ' + label(e.to))
function event(e: Etape): Slot {
  return {
    key: e.action + e.debut,
    name: etapes[e.action] || e.action,
    from: jour(e.debut),
    to: jour(e.fin),
    state: e.etat,
    kind: kindOf(e.action),
    detail: 'Du ' + date(e.debut) + ' au ' + date(e.fin),
  }
}
// Allocate one lane for each overlapping range. A week never reserves space for empty lanes.
function segments(items: Slot[], days: string[]) {
  const lanes: string[] = []
  return items
    .filter((e) => inside(e, days[0], days[6]))
    .map((e) => {
      const start = e.from < days[0] ? 0 : days.indexOf(e.from)
      const end = e.to > days[6] ? 6 : days.indexOf(e.to)
      let lane = lanes.findIndex((until) => until < e.from)
      if (lane < 0) lane = lanes.length
      lanes[lane] = e.to
      return { e, start, end, lane }
    })
}
function Entry({ slot: e, dismiss }: { slot: Slot; dismiss?: () => void }) {
  return (
    <article className="cal-entry" data-tone={colors[e.kind]}>
      <div>
        <span>{e.kind}</span>
        <strong>{e.state}</strong>
      </div>
      <h3>{e.name}</h3>
      <p>
        <Clock3 size={15} />
        {e.detail}
      </p>
      {e.action && (
        <button
          type="button"
          className="action mt-4"
          disabled={e.action.disabled}
          onClick={() => {
            dismiss?.()
            e.action?.run()
          }}
        >
          {e.action.label}
        </button>
      )}
    </article>
  )
}
function MonthPicker({ focus, jump }: { focus: string; jump: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(Number(focus.slice(0, 4)))
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        if (value) setYear(Number(focus.slice(0, 4)))
        setOpen(value)
      }}
    >
      <PopoverTrigger className="term-picker" aria-label={'Changer de mois, ' + monthName(focus)}>
        {label(focus, { month: 'long' })} <span>{focus.slice(0, 4)}</span>
        <ChevronDown size={17} />
      </PopoverTrigger>
      <PopoverContent className="term-months" align="start">
        <header>
          <button
            aria-label="Année précédente"
            disabled={year <= 1000}
            onClick={() => setYear(year - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <b aria-live="polite">{year}</b>
          <button aria-label="Année suivante" disabled={year >= 9998} onClick={() => setYear(year + 1)}>
            <ChevronRight size={18} />
          </button>
        </header>
        <div>
          {Array.from({ length: 12 }, (_, i) => {
            const day = year + '-' + String(i + 1).padStart(2, '0') + '-01'
            return (
              <button
                key={day}
                aria-pressed={day.slice(0, 7) === focus.slice(0, 7)}
                onClick={() => {
                  jump(day)
                  setOpen(false)
                }}
              >
                {label(day, { month: 'short' })}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const categoryIcon: Record<string, LucideIcon> = {
  Sujets: BookOpenText,
  Candidatures: Files,
  Sélection: Users,
  Évaluations: ClipboardCheck,
  Résultats: ListChecks,
  Inscriptions: GraduationCap,
}

function TodayCard({ today, select }: { today: string; select: () => void }) {
  return (
    <button className="term-card" onClick={select} aria-label="Voir les périodes d’aujourd’hui">
      <svg
        viewBox="-100 -100 200 200"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth=".75"
      >
        {Array.from({ length: 12 }, (_, n) => (
          <g key={n} transform={'rotate(' + n * 30 + ')'}>
            <path d="M0 0 16 -60 0 -88 -16 -60Z M0 -88 31 -54 0 -32 -31 -54Z M0 -32 8 -58 0 -73 -8 -58Z" />
            <path d="M0 -88 0 -100 M-25 -94 0 -88 25 -94" />
          </g>
        ))}
      </svg>
      <small>Aujourd’hui</small>
      <time dateTime={today}>
        <b>{today.slice(-2)}</b>
        <span>
          {label(today, { weekday: 'long' })}
          <em>{monthName(today)}</em>
        </span>
      </time>
    </button>
  )
}

type Props = {
  events: Slot[]
  link?: boolean
  heading?: string
  initial?: string
  children?: ReactNode
  campus?: boolean
}
export function DoctoralCalendar({
  events,
  link = false,
  heading = 'Calendrier doctoral',
  initial,
  children,
  campus = false,
}: Props) {
  const today = jour(new Date().toISOString())
  const [focus, go] = useState(initial || today)
  const [view, mode] = useState<View>('Mois')
  const [kinds, choose] = useState<string[]>([])
  const [state, setState] = useState('')
  const [popup, show] = useState<{ key?: string; day?: string } | null>(null)
  const all = [...events].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to))
  const rows = all.filter(
    (e) => (!kinds.length || kinds.includes(e.kind)) && (!state || e.state === state),
  )
  const first = focus.slice(0, 7) + '-01',
    last = shift(first, -1, 1),
    year = focus.slice(0, 4)
  const start = view === 'Semaine' ? monday(focus) : monday(first)
  const end = view === 'Semaine' ? shift(start, 6) : shift(monday(last), 6)
  const count = Math.floor((+parse(end) - +parse(start)) / 604800000) + 1
  const current =
    view === 'Semaine'
      ? label(start) + ' – ' + label(end, { day: 'numeric', month: 'short', year: 'numeric' })
      : view === 'Année'
        ? year
        : view === 'Agenda'
          ? 'Toutes les périodes'
          : monthName(focus)
  const move = (amount: number) =>
    go(
      view === 'Semaine'
        ? shift(focus, 7 * amount)
        : shift(first, 0, amount * (view === 'Année' ? 12 : 1)),
    )
  const openDay = (d: string) => show({ day: d })
  const open = (e: Slot) => show({ key: e.key })
  const details = popup
    ? rows.filter((e) => (popup.day ? inside(e, popup.day) : e.key === popup.key))
    : []
  const jump = (d: string) => {
    go(d)
    mode('Mois')
    show(null)
  }
  const filters = [...new Set(all.map((e) => e.kind))]
  const states = [...new Set(all.map((e) => e.state).filter(Boolean))] as string[]
  const filtered = kinds.length + (state ? 1 : 0)
  const active = rows.filter(
    (e) =>
      e.state === 'Ouverte' || (!['Terminée', 'À venir'].includes(e.state || '') && inside(e, today)),
  )
  const around = rows.filter((e) => inside(e, start, end))
  const closest = rows.find((e) => e.to >= today) ?? rows.at(-1)
  const monthEvents =
    view === 'Semaine'
      ? around
      : view === 'Mois'
        ? rows.filter((e) => inside(e, first, last))
        : view === 'Année'
          ? rows.filter((e) => inside(e, year + '-01-01', year + '-12-31'))
          : rows
  const [wide, setWide] = useState(false)
  const reset = () => {
    choose([])
    setState('')
  }
  const startOfDay = () => {
    go(today)
    if (view === 'Agenda') mode('Mois')
  }
  return (
    <section className={'term-planner' + (wide ? ' term-expanded' : '')} aria-label={heading}>
      <header className="term-heading">
        <div>
          {campus ? (
            <h1>
              {heading}
              <span>.</span>
            </h1>
          ) : (
            <h2>{heading}</h2>
          )}
          <p>
            <Clock3 size={15} /> Heure du Maroc
          </p>
        </div>
        <div className="term-tools">
          <div role="group" aria-label="Vue du calendrier" className="term-modes">
            {views.map((v) => (
              <button key={v} aria-pressed={v === view} onClick={() => mode(v)}>
                {v}
              </button>
            ))}
          </div>
          <Popover>
            <PopoverTrigger
              aria-label="Filtrer les périodes"
              className="term-tool"
              title="Filtrer les périodes"
            >
              <SlidersHorizontal size={18} />
              {!!filtered && <b>{filtered}</b>}
            </PopoverTrigger>
            <PopoverContent align="end" className="term-options">
              <h3>Types de période</h3>
              {!filters.length && <p>Aucune période à filtrer.</p>}
              {filters.map((k) => (
                <label key={k} data-tone={colors[k]}>
                  <input
                    type="checkbox"
                    checked={kinds.includes(k)}
                    onChange={() =>
                      choose(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k])
                    }
                  />
                  {k}
                </label>
              ))}
              {!!states.length && (
                <select
                  value={state}
                  aria-label="État des périodes"
                  onChange={(e) => setState(e.target.value)}
                >
                  <option value="">Tous les états</option>
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              )}
              <button onClick={reset}>Effacer les filtres</button>
            </PopoverContent>
          </Popover>
          {campus && (
            <button
              className="term-tool term-zoom"
              title={wide ? 'Réduire' : 'Agrandir'}
              aria-label="Agrandir la grille"
              aria-pressed={wide}
              onClick={() => setWide(!wide)}
            >
              {wide ? <Shrink size={18} /> : <Expand size={18} />}
            </button>
          )}
          {link && (
            <Link to="/calendrier" aria-label="Ouvrir le calendrier complet">
              <ArrowUpRight size={18} />
            </Link>
          )}
          {children}
        </div>
      </header>
      {filtered > 0 && (
        <div className="term-tags">
          {[...kinds, ...(state ? [state] : [])].map((k) => (
            <button
              key={k}
              onClick={() => (k === state ? setState('') : choose(kinds.filter((x) => x !== k)))}
            >
              {k}
              <X size={14} />
            </button>
          ))}
        </div>
      )}
      <div className="term-body">
        <div className="term-sheet">
          <div className="term-nav">
            <h2 aria-live="polite">
              {view === 'Mois' ? <MonthPicker focus={focus} jump={jump} /> : current}
            </h2>
            <div>
              {view !== 'Agenda' && (
                <button aria-label="Période précédente" onClick={() => move(-1)}>
                  <ChevronLeft size={17} />
                </button>
              )}
              <button onClick={startOfDay}>Aujourd’hui</button>
              {view !== 'Agenda' && (
                <button aria-label="Période suivante" onClick={() => move(1)}>
                  <ChevronRight size={17} />
                </button>
              )}
            </div>
          </div>
          {view === 'Agenda' ? (
            <div className="cal-list">
              {rows.map((e) => (
                <button key={e.key} onClick={() => open(e)} data-tone={colors[e.kind]}>
                  <time>{periodName(e)}</time>
                  <b>{e.name}</b>
                  <span>{e.state}</span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
          ) : view === 'Année' ? (
            <div className="cal-year">
              {Array.from({ length: 12 }, (_, i) => {
                const m = year + '-' + String(i + 1).padStart(2, '0') + '-01',
                  end = shift(m, -1, 1)
                const entries = rows.filter((e) => inside(e, m, end))
                return (
                  <button key={m} onClick={() => jump(m)}>
                    <strong>{label(m, { month: 'long' })}</strong>
                    <span>
                      {entries.length
                        ? entries.length + ' période' + (entries.length > 1 ? 's' : '')
                        : '—'}
                    </span>
                    <div className="month-dots" aria-hidden="true">
                      {weekdays.map((name) => (
                        <span key={name}>{name[0]}</span>
                      ))}
                      {Array.from({ length: Number(end.slice(-2)) }, (_, j) => {
                        const key = shift(m, j)
                        const match = entries.find((e) => inside(e, key))
                        return (
                          <i
                            key={key}
                            style={
                              j === 0 ? { gridColumn: ((parse(m).getUTCDay() + 6) % 7) + 1 } : undefined
                            }
                            data-tone={match ? colors[match.kind] || 'blue' : undefined}
                            className={key === today ? 'year-today' : ''}
                          >
                            {j + 1}
                          </i>
                        )
                      })}
                    </div>
                  </button>
                )
              })}
            </div>
          ) : (
            <div key={view + start} className={'cal-grid ' + (view === 'Semaine' ? 'week-view' : '')}>
              <div className="cal-labels">
                {weekdays.map((d, i) => (
                  <span key={d}>
                    <abbr>{d}</abbr>
                    <b>{dayNames[i]}</b>
                  </span>
                ))}
              </div>
              {Array.from({ length: count }, (_, i) => {
                const days = weekdays.map((_, j) => shift(start, 7 * i + j)),
                  ranges = segments(rows, days)
                const limit = view === 'Semaine' ? Infinity : 3
                const extra = ranges.filter((x) => x.lane >= limit)
                const lanes = Math.min(limit, Math.max(0, ...ranges.map((r) => r.lane + 1)))
                return (
                  <div
                    className="cal-week"
                    key={days[0]}
                    style={{
                      gridTemplateRows: [
                        'var(--head)',
                        ...Array(lanes).fill('var(--slot)'),
                        extra.length ? 'auto' : '',
                        'minmax(5px,1fr)',
                      ].join(' '),
                    }}
                  >
                    {days.map((d, j) => {
                      const daily = rows.filter((e) => inside(e, d))
                      return (
                        <div key={d} className="cal-cell" style={{ gridColumn: j + 1 }}>
                          <button
                            className={
                              'cal-day ' + (view === 'Mois' && (d < first || d > last) ? 'outside' : '')
                            }
                            onClick={() => openDay(d)}
                            data-selected={(initial === d && focus === d) || undefined}
                            aria-current={d === today ? 'date' : undefined}
                            aria-label={
                              label(d, { dateStyle: 'full' }) + ' · ' + daily.length + ' événement(s)'
                            }
                          >
                            <span>{Number(d.slice(-2))}</span>
                          </button>
                        </div>
                      )
                    })}
                    {ranges
                      .filter((r) => r.lane < limit)
                      .map(({ e, start, end, lane }) => (
                        <button
                          key={e.key}
                          data-tone={colors[e.kind]}
                          className="cal-event"
                          data-short={start === end}
                          data-start={days[start] === e.from}
                          data-end={days[end] === e.to}
                          title={e.name + ' · ' + periodName(e)}
                          aria-label={e.name + ' · ' + periodName(e)}
                          style={{ gridColumn: start + 1 + ' / ' + (end + 2), gridRow: lane + 2 }}
                          onClick={() => open(e)}
                        >
                          <span>{e.name}</span>
                        </button>
                      ))}
                    {extra.length > 0 && (
                      <button className="cal-extra" onClick={() => show({ key: 'more-' + days[0] })}>
                        + {extra.length} autre{extra.length > 1 ? 's' : ''}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          {!rows.length ? (
            <p className="cal-empty">
              {all.length ? 'Aucune période pour ces filtres.' : 'Aucune période annoncée.'}
            </p>
          ) : (
            view !== 'Agenda' &&
            view !== 'Année' &&
            (!around.length && closest ? (
              <button className="cal-jump" onClick={() => jump(closest.from)}>
                Voir les périodes de {monthName(closest.from)} <ArrowRight size={16} />
              </button>
            ) : (
              <div className="cal-key">
                {[...new Set(around.map((e) => e.kind))].map((k) => (
                  <span data-tone={colors[k]} key={k}>
                    {k}
                  </span>
                ))}
              </div>
            ))
          )}
          {view === 'Semaine' && (
            <div className="cal-weekly">
              {around.map((e) => (
                <Entry key={e.key} slot={e} dismiss={() => show(null)} />
              ))}
            </div>
          )}
        </div>
        {campus && (
          <aside className="term-side">
            <TodayCard today={today} select={() => openDay(today)} />
            <div className="term-dates">
              <h3>
                {view === 'Agenda' ? 'En cours' : 'Dates clés'}
                <span>{view === 'Agenda' ? active.length : monthEvents.length}</span>
              </h3>
              {(view === 'Agenda' ? active : monthEvents).map((e) => {
                const Icon = categoryIcon[e.kind] || CalendarDays
                return (
                  <button key={e.key} onClick={() => open(e)} data-tone={colors[e.kind]}>
                    <span>
                      <Icon size={19} />
                    </span>
                    <b>{e.name}</b>
                    <time>{periodName(e)}</time>
                    <ChevronRight size={16} />
                  </button>
                )
              })}
              {!(view === 'Agenda' ? active : monthEvents).length && (
                <p>
                  {view === 'Agenda' ? 'Aucune période en cours.' : 'Aucune période pour cette vue.'}
                </p>
              )}
              {view !== 'Agenda' && (
                <button className="term-all" onClick={() => mode('Agenda')}>
                  Toutes les périodes <ArrowRight size={16} />
                </button>
              )}
            </div>
            <Link to="/guide">
              <BookOpenText size={19} />
              Guide du candidat <ArrowUpRight size={16} />
            </Link>
          </aside>
        )}
      </div>
      <Dialog
        open={!!popup}
        onOpenChange={(v) => {
          if (!v) show(null)
        }}
      >
        <DialogContent className="cal-dialog">
          <DialogHeader>
            <DialogTitle>
              {popup?.day ? label(popup.day, { dateStyle: 'full' }) : 'Détail du calendrier'}
            </DialogTitle>
            <DialogDescription>Horaires de Casablanca</DialogDescription>
          </DialogHeader>
          {popup?.key?.startsWith('more-') ? (
            rows
              .filter((e) => inside(e, popup.key!.slice(5), shift(popup.key!.slice(5), 6)))
              .map((e) => <Entry key={e.key} slot={e} dismiss={() => show(null)} />)
          ) : details.length ? (
            details.map((e) => <Entry key={e.key} slot={e} dismiss={() => show(null)} />)
          ) : (
            <p>Pas d’événement à cette date.</p>
          )}
          {popup?.day && (
            <button
              className="action"
              onClick={() => {
                go(popup.day!)
                mode('Semaine')
                show(null)
              }}
            >
              Voir la semaine <ArrowRight size={17} />
            </button>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
export default function CalendarFeed({
  link = false,
  campus = false,
  initial,
}: {
  link?: boolean
  campus?: boolean
  initial?: string
}) {
  const q = useAgenda()
  if (q.isLoading)
    return (
      <div className="loading calendar-loading" role="status">
        <CalendarDays />
        Chargement du calendrier…
      </div>
    )
  if (q.isError)
    return (
      <button className="retry" onClick={() => q.refetch()}>
        Calendrier indisponible · Réessayer
      </button>
    )
  return (
    <DoctoralCalendar
      events={(q.data || []).map(event)}
      link={link}
      campus={campus}
      initial={initial}
    />
  )
}
