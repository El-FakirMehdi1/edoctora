import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Clock3,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import AcademicIcon from '@/components/AcademicIcon'
import { News, Campaign } from './Editorial'
import { type Etape, jour, date, useCatalogue, useAgenda } from './catalogue'
import { etapes } from '@/components/Campagne'
import lab from '@/assets/laboratoire.webp'
import library from '@/assets/bibliotheque.webp'
import graduation from '@/assets/doctorat.webp'

const links = [
  ['sujets', 'Sujets de thèse', '/sujets'],
  ['laboratoires', 'Laboratoires', '/laboratoires'],
  ['formations', 'Formations doctorales', '/formations'],
  ['centres', 'Centres doctoraux', '/ced'],
] as const
const stories = [
  {
    image: lab,
    title: (
      <>
        Le doctorat
        <br />à l’USMBA
      </>
    ),
    text: 'Explorez les sujets de thèse, trouvez votre laboratoire et préparez votre candidature à Fès.',
    cta: 'Explorer les sujets',
    to: '/sujets',
  },
  {
    image: library,
    title: (
      <>
        Les formations
        <br />
        doctorales
      </>
    ),
    text: 'Trouvez une formation, découvrez son centre doctoral et consultez les sujets qui lui sont rattachés.',
    cta: 'Voir les formations',
    to: '/formations',
  },
  {
    image: graduation,
    title: (
      <>
        Votre parcours
        <br />
        doctoral
      </>
    ),
    text: 'De la création de votre compte au choix définitif, retrouvez les étapes et les pièces à préparer.',
    cta: 'Guide du candidat',
    to: '/guide',
  },
]
function Cover() {
  const [slide, select] = useState(0)
  const story = stories[slide]
  const change = (delta: number) => select((i) => (i + delta + stories.length) % stories.length)
  return (
    <section className="cover" aria-label="Études doctorales" aria-roledescription="carrousel">
      <img key={story.image} className="cover-photo" src={story.image} alt="" fetchPriority="high" />
      <div className="folio cover-frame">
        <div className="cover-message">
          <div className="university-line">Université Sidi Mohamed Ben Abdellah</div>
          <div aria-live="polite" aria-atomic="true">
            <div key={slide} className="cover-copy">
              <h1>{story.title}</h1>
              <p>{story.text}</p>
            </div>
          </div>
          <div className="cover-actions">
            <Link className="action" to={story.to}>
              {story.cta}
              <ArrowRight size={19} />
            </Link>
            <Link className="outline-link" to="/calendrier">
              <CalendarDays size={19} />
              Calendrier doctoral
            </Link>
          </div>
        </div>
        <div className="story-nav">
          <div className="story-pages">
            {stories.map((s, i) => (
              <button
                key={s.to}
                aria-label={'Afficher la diapositive ' + (i + 1)}
                aria-pressed={i === slide}
                onClick={() => select(i)}
              />
            ))}
          </div>
          <button
            className="circle-arrow"
            aria-label="Diapositive précédente"
            onClick={() => change(-1)}
          >
            <ChevronLeft size={22} />
          </button>
          <button className="circle-arrow" aria-label="Diapositive suivante" onClick={() => change(1)}>
            <ChevronRight size={22} />
          </button>
        </div>
      </div>
    </section>
  )
}
function Deadlines() {
  const q = useAgenda()
  const due = (e: Etape) => (e.etat === 'Ouverte' ? e.fin : e.debut)
  const periods = (q.data ?? [])
    .filter((e) => e.etat !== 'Terminée')
    .sort((a, b) => Date.parse(due(a)) - Date.parse(due(b)))
    .slice(0, 3)
  return (
    <aside className="home-dates">
      <div className="headline">
        <h2>Dates clés</h2>
        <CalendarDays size={25} />
      </div>
      {q.isError ? (
        <button className="retry" onClick={() => q.refetch()}>
          Réessayer le chargement
        </button>
      ) : q.isLoading ? (
        <p role="status">Chargement…</p>
      ) : periods.length ? (
        periods.map((e) => {
          const current = e.etat === 'Ouverte'
          const when = due(e)
          return (
            <Link
              className="deadline"
              key={e.action + e.debut}
              to={'/calendrier?date=' + encodeURIComponent(jour(when))}
            >
              <time dateTime={when}>
                {date(when, { day: '2-digit' })}
                <small>{date(when, { month: 'short' })}</small>
              </time>
              <div>
                <h3>{etapes[e.action] || e.action}</h3>
                <span>
                  <Clock3 size={14} />
                  {current ? 'Clôture' : 'Ouverture'} le {date(when, { dateStyle: 'medium' })}
                </span>
              </div>
              <ChevronRight size={18} />
            </Link>
          )
        })
      ) : (
        <p>Aucune nouvelle période annoncée.</p>
      )}
      <Link className="ink-link" to="/calendrier">
        Tout le calendrier <ArrowRight size={17} />
      </Link>
    </aside>
  )
}
export default function Index() {
  const { data } = useCatalogue()
  const go = useNavigate()
  return (
    <Layout>
      <Cover />
      <nav className="academic-directory" aria-label="Catalogue doctoral">
        <div className="folio">
          {links.map(([key, label, url]) => (
            <Link to={url} key={key}>
              <AcademicIcon type={key} />
              <span>
                <strong>{data?.[key].length ?? '—'}</strong>
                {label}
              </span>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      </nav>
      <div className="folio university-body">
        <div className="gazette">
          <section>
            <div className="headline">
              <h2>Actualités scientifiques</h2>
              <Link to="/actualites" className="ink-link">
                Tout voir <ArrowRight size={16} />
              </Link>
            </div>
            <News />
          </section>
          <Deadlines />
        </div>
        <section className="catalog-invite">
          <h2>Catalogue doctoral</h2>
          <form
            role="search"
            className="finder"
            onSubmit={(e) => {
              e.preventDefault()
              go(
                '/recherche?q=' +
                  encodeURIComponent(String(new FormData(e.currentTarget).get('q') || '').trim()),
              )
            }}
          >
            <Search size={20} />
            <input
              aria-label="Rechercher dans le catalogue doctoral"
              type="search"
              name="q"
              placeholder="Sujet, formation, laboratoire…"
            />
            <button aria-label="Rechercher">
              <ArrowRight size={20} />
            </button>
          </form>
        </section>
        <Campaign />
      </div>
    </Layout>
  )
}
