import { Link } from 'react-router-dom'
import { Brand } from './Header'
import { research } from './navigation'
export default function Footer() {
  return (
    <footer className="imprint">
      <div className="folio">
        <div className="imprint-top">
          <Brand />
          <a href="https://www.usmba.ac.ma/">Site officiel de l’USMBA ↗</a>
        </div>
        <div className="imprint-body">
          <div>
            <h2>Contact</h2>
            <p>
              Université Sidi Mohamed Ben Abdellah
              <br />
              Route d’Imouzzer, BP 2626, Fès, Maroc
            </p>
            <a href="mailto:president@usmba.ac.ma">president@usmba.ac.ma</a>
          </div>
          <section>
            <h2>Recherche</h2>
            {research.map(([title, url]) => (
              <Link key={url} to={url}>
                {title}
              </Link>
            ))}
          </section>
          <section>
            <h2>Études doctorales</h2>
            <Link to="/description">Le Pôle Doctorat</Link>
            <Link to="/guide">Guide du candidat</Link>
            <Link to="/calendrier">Calendrier</Link>
            <Link to="/actualites">Actualités</Link>
            <Link to="/candidat/pre-inscription">Créer un compte</Link>
          </section>
        </div>
      </div>
    </footer>
  )
}
