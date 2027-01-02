import { ArrowRight, ArrowUpRight, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import { date, useAgenda } from './catalogue'
import library from '@/assets/bibliotheque.webp'
import lab from '@/assets/laboratoire.webp'
import diploma from '@/assets/doctorat.webp'
const news = [
  [
    'Appel à communications',
    '15 – 17 avril 2027',
    'Management hospitalier et transformation des systèmes de santé',
    'ENCG Fès',
    'https://www.encg.usmba.ac.ma/storage/evenement_pdfs/4cl7PrkyCL023gzEm56usP8urvaok0samRI36CQk.pdf',
  ],
  [
    'Vie doctorale',
    '26 décembre 2026',
    'Journée d’intégration des doctorants en management des organisations',
    'ENCG Fès',
    'https://www.encg.usmba.ac.ma/storage/evenement_pdfs/eSM0CVUGmwoMT5QLhznJSz6q7edkDXCyzfG9Gpin.pdf',
  ],
  [
    'Conférence',
    '22 – 24 octobre 2026',
    'ICAMAI · Mathématiques appliquées et intelligence artificielle',
    'Faculté des sciences de Fès',
    'https://www.crm.fsdm.usmba.ac.ma/Events',
  ],
]

export function News() {
  return (
    <div className="releases">
      {news.map(([type, when, title, source, url]) => (
        <a href={url} key={title}>
          <time>{when}</time>
          <div>
            <span>
              {type} · {source}
            </span>
            <h3>{title}</h3>
          </div>
          <ArrowUpRight size={22} />
        </a>
      ))}
    </div>
  )
}
export function Campaign() {
  const q = useAgenda()
  const apply = q.data?.find((e) => e.action === 'CANDIDATURES')
  return (
    <section className="apply-band">
      <span>
        <GraduationCap size={29} />
      </span>
      <div>
        <h2>Campagne doctorale</h2>
        {q.isError ? (
          <button onClick={() => q.refetch()}>Réessayer le chargement</button>
        ) : (
          <p>
            {q.isLoading
              ? 'Chargement…'
              : apply
                ? `Candidatures · ${apply.etat} · du ${date(apply.debut)} au ${date(apply.fin)}`
                : 'Dates de candidature non publiées'}
          </p>
        )}
      </div>
      <Link className="ink-link" to="/guide">
        Les 8 étapes <ArrowRight size={16} />
      </Link>
      <Link className="action" to="/candidat/pre-inscription">
        Créer mon compte <ArrowUpRight size={16} />
      </Link>
    </section>
  )
}
const steps = [
  ['Explorer les sujets', 'Repérez les axes qui correspondent à votre projet de recherche.', '/sujets'],
  [
    'Créer un compte',
    'Validez votre adresse en suivant le lien reçu par e-mail.',
    '/candidat/pre-inscription',
    'COMPTES',
  ],
  [
    'Compléter le dossier',
    'Ajoutez vos informations, vos diplômes et les relevés de notes de chaque étape requise.',
    '/login',
  ],
  [
    'Déposer ses candidatures',
    'Depuis votre espace, sélectionnez vos sujets et confirmez vos candidatures avant la clôture.',
    '/login',
    'CANDIDATURES',
  ],
  [
    'Passer les entretiens',
    'Consultez vos notifications pour retrouver le lieu et l’heure de votre convocation.',
    '/login',
    'ENTRETIENS',
  ],
  ['Consulter les résultats', 'Retrouvez les décisions publiées dans votre espace candidat.', '/login'],
  [
    'Confirmer son choix',
    'Si vous êtes admis, validez votre choix définitif dans les délais annoncés.',
    '/login',
    'CHOIX',
  ],
  [
    'Finaliser son inscription',
    'Suivez les consignes de dépôt et d’inscription de votre établissement.',
    '/calendrier',
  ],
]

export function Editorial({ page }: { page: 'guide' | 'pole' | 'news' }) {
  const { data } = useAgenda()
  return (
    <Layout>
      <div className="folio reading">
        <section className="reading-page">
          <div className="reading-sign">
            <img src={{ guide: diploma, pole: library, news: lab }[page]} alt="" />
            <span className="kicker">Études doctorales</span>
            <h1>
              {
                {
                  guide: 'Du projet à l’inscription',
                  pole: 'Pôle des études doctorales',
                  news: 'Actualités scientifiques',
                }[page]
              }
            </h1>

            <Link to="/calendrier">
              Calendrier doctoral <ArrowUpRight />
            </Link>
          </div>
          {page === 'news' ? (
            <News />
          ) : page === 'pole' ? (
            <article className="mission">
              <h2>Université Sidi Mohamed Ben Abdellah</h2>
              <p>
                Le Pôle rassemble les centres d’études doctorales de l’Université Sidi Mohamed Ben
                Abdellah. Retrouvez les formations de chaque centre et les sujets publiés par les
                équipes de recherche.
              </p>
              <Link className="action" to="/ced">
                Explorer les centres <ArrowRight size={17} />
              </Link>
              <a
                className="ink-link"
                href="https://www.usmba.ac.ma/~usmba2/new/pole-des-etudes-doctorales/"
              >
                Présentation officielle <ArrowUpRight size={17} />
              </a>
            </article>
          ) : (
            <ol className="pathway">
              {steps.map(([name, desc, url, key], i) => {
                const period = data?.find((e) => e.action === key)
                const closed = key && key !== 'COMPTES' && period?.etat !== 'Ouverte'
                return (
                  <li key={name}>
                    <Link to={closed ? '/calendrier' : url}>
                      <b>0{i + 1}</b>
                      <div>
                        <h2>{name}</h2>
                        <p>{desc}</p>
                        {key && (
                          <small>
                            {key === 'COMPTES'
                              ? 'Accéder à la pré-inscription'
                              : closed
                                ? (period?.etat || 'Dates non publiées') + ' · Voir le calendrier'
                                : 'Période ouverte'}
                          </small>
                        )}
                      </div>
                      <ArrowUpRight size={20} />
                    </Link>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
        <Campaign />
      </div>
    </Layout>
  )
}
