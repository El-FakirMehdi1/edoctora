import { useMemo } from 'react'
import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { Search, SlidersHorizontal, ChevronRight, ArrowUpRight } from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { research } from '@/components/layout/navigation'
import { useCatalogue, normal, type Catalogue } from './catalogue'

type Entry = {
  id: string
  title: string
  path: string
  centres: string[]
  schools: string[]
  parents: string[]
}
function directory(data: Catalogue) {
  const rows: Entry[] = []
  const add = (path: string, id: number, title: string, parents: (Entry | undefined)[] = []) => {
    const related = parents.filter(Boolean) as Entry[]
    const item = {
      path,
      title: title || 'Sans intitulé',
      id: path + ':' + id,
      centres: path === '/ced' ? [String(id)] : related.flatMap((r) => r.centres),
      schools: path === '/etablissements' ? [title] : related.flatMap((r) => r.schools),
      parents: related.map((r) => r.id),
    }
    rows.push(item)
    return [id, item] as const
  }
  const centres = new Map(data.centres.map((c) => add('/ced', c.id, c.titre)))
  const schools = new Map(
    [...new Set([...data.laboratoires, ...data.formations].map((x) => x.etablissement))]
      .filter(Boolean)
      .sort()
      .map((name, i) => [name, add('/etablissements', i, name!)[1]]),
  )
  const units = (key: 'laboratoires' | 'formations') =>
    new Map(
      data[key].map((u) =>
        add('/' + key, u.id, u.titre, [centres.get(u.cedId!), schools.get(u.etablissement)]),
      ),
    )
  const labs = units('laboratoires'),
    courses = units('formations')
  data.sujets.forEach((s) =>
    add('/sujets', s.id, s.titre, [labs.get(s.laboId!), courses.get(s.formationId!)]),
  )
  return rows.sort((a, b) => a.title.localeCompare(b.title, 'fr'))
}
const nav = [['Tout', '/recherche'], ...research]
const title = (path: string) => nav.find(([, route]) => route === path)?.[0]
export default function Explorer() {
  const { pathname } = useLocation()
  const [params, set] = useSearchParams()
  const q = useCatalogue()
  const rows = useMemo(() => (q.data ? directory(q.data) : []), [q.data])
  const term = params.get('q') || '',
    centre = params.get('ced') || '',
    school = params.get('ecole') || ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (key !== 'fiche') next.delete('page')
    next.delete('fiche')
    if (key === 'ced') next.delete('ecole')
    if (key === 'page') window.scrollTo({ top: 0, behavior: 'instant' })
    if (value) next.set(key, value)
    else next.delete(key)
    set(next, { replace: key === 'q' })
  }
  const filtered = rows.filter(
    (r) =>
      (pathname === '/recherche' || pathname === r.path) &&
      (!centre || r.centres.includes(centre)) &&
      (!school || r.schools.includes(school)) &&
      normal(r.title).includes(normal(term)),
  )
  const current = Math.min(Math.floor(page), Math.ceil(filtered.length / 12) || 1)
  const visible = filtered.slice((current - 1) * 12, current * 12)
  const focus = visible.find((r) => r.id === params.get('fiche')) ?? visible[0]
  const schools = rows.filter(
    (r) =>
      r.path === '/etablissements' &&
      (!centre || rows.some((it) => it.centres.includes(centre) && it.parents.includes(r.id))),
  )
  const detail = focus && (
    <section className="record">
      <span className="kicker">{title(focus.path)}</span>
      <h2 dir="auto">{focus.title}</h2>
      {nav.map(([name, path]) => {
        const related = rows.filter(
          (o) => o.path === path && (focus.parents.includes(o.id) || o.parents.includes(focus.id)),
        )
        return (
          !!related.length && (
            <div key={path}>
              <h3>{name}</h3>
              {related.map((o) => (
                <Link key={o.id} to={o.path + '?q=' + encodeURIComponent(o.title)}>
                  <bdi>{o.title}</bdi>
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          )
        )
      })}
      <Link className="action" to="/guide">
        Parcours du candidat <ArrowUpRight size={16} />
      </Link>
    </section>
  )
  return (
    <Layout>
      <div className="folio directory">
        <header>
          <h1>Catalogue doctoral</h1>
          <label className="finder">
            <Search size={20} />
            <input
              value={term}
              type="search"
              onChange={(e) => update('q', e.target.value)}
              aria-label="Recherche par intitulé"
              placeholder="Sujet, laboratoire, formation…"
            />
          </label>
        </header>
        <nav aria-label="Domaines">
          {nav.map(([name, url]) => (
            <Link
              aria-current={url === pathname ? 'page' : undefined}
              key={url}
              to={url + '?q=' + encodeURIComponent(term)}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="narrow">
          <SlidersHorizontal size={19} />
          {pathname !== '/ced' && pathname !== '/etablissements' && (
            <>
              <select
                aria-label="Centre"
                value={centre}
                onChange={(e) => update('ced', e.target.value)}
              >
                <option value="">Tous les centres</option>
                {q.data?.centres.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titre}
                  </option>
                ))}
              </select>
              <select
                aria-label="Établissement"
                value={school}
                onChange={(e) => update('ecole', e.target.value)}
              >
                <option value="">Tous les établissements</option>
                {schools.map((r) => (
                  <option key={r.id}>{r.title}</option>
                ))}
              </select>
            </>
          )}
          {(term || centre || school) && <button onClick={() => set({})}>Effacer</button>}
          <span role="status">
            {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
          </span>
        </div>
        {q.isError ? (
          <button className="retry" onClick={() => q.refetch()}>
            Catalogue indisponible · Réessayer
          </button>
        ) : q.isLoading ? (
          <p role="status">Chargement du catalogue…</p>
        ) : !focus ? (
          <p>Aucun résultat. Essayez un autre intitulé ou retirez un filtre.</p>
        ) : (
          <div className="catalog-body">
            <div>
              {visible.map((r) => (
                <div key={r.id}>
                  <button
                    className="catalog-row"
                    aria-pressed={focus === r}
                    onClick={() => update('fiche', r.id)}
                  >
                    <span>
                      <small>{title(r.path)}</small>
                      <bdi>{r.title}</bdi>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                  {focus === r && <div className="inline-record">{detail}</div>}
                </div>
              ))}
              {filtered.length > 12 && (
                <div className="count-nav">
                  <button disabled={current === 1} onClick={() => update('page', String(current - 1))}>
                    Précédent
                  </button>
                  {current} / {Math.ceil(filtered.length / 12)}
                  <button
                    disabled={current * 12 >= filtered.length}
                    onClick={() => update('page', String(current + 1))}
                  >
                    Suivant
                  </button>
                </div>
              )}
            </div>
            {detail}
          </div>
        )}
      </div>
    </Layout>
  )
}
