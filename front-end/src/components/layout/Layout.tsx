import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import library from '@/assets/bibliotheque.webp'

export default function Layout({
  children,
  showFooter = true,
}: {
  children: ReactNode
  showFooter?: boolean
}) {
  return (
    <div className="portal">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" className={showFooter ? '' : 'folio gateway'}>
        {!showFooter && (
          <aside className="access-portrait">
            <img src={library} alt="" />
            <div className="university-line">USMBA · Fès</div>
            <h2>
              Votre espace
              <br />
              doctoral
            </h2>
            <Link to="/guide">
              Guide du candidat <ArrowUpRight />
            </Link>
            <Link to="/calendrier">
              Calendrier doctoral <ArrowUpRight />
            </Link>
          </aside>
        )}
        {children}
      </main>
      {showFooter && <Footer />}
    </div>
  )
}
