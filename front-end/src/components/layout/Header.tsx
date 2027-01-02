import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronDown, LogOut, Menu, UserRound, Search } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { authApi } from '@/api/authService'
import { clearSession } from '@/utils/session'
import { getUserRolesFromToken, isTokenExpired } from '@/utils/authUtils'
import RoleSwitcher, { type DashboardRole } from './RoleSwitcher'
import logo from '@/assets/embleme.webp'

import { research } from './navigation'
const guides = [
  ['Pôle Doctorat', '/description'],
  ['Guide du candidat', '/guide'],
]
const pages = [
  ['Calendrier', '/calendrier'],
  ['Actualités', '/actualites'],
]
const spaces: Record<string, string> = {
  directeur_labo: 'labo',
  directeur_ced: 'ced',
  directeur_pole: 'pole',
  candidat: 'candidat',
  professeur: 'professeur',
  scolarite: 'scolarite',
  coordonnateur: 'coordonnateur',
}

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img alt="USMBA" src={logo} width="42" height="52" />
      <span>
        <b>e</b>Doctorat<small>USMBA Fès</small>
      </span>
    </Link>
  )
}

export function Logout() {
  const navigate = useNavigate()
  async function leave() {
    if (!window.confirm('Voulez-vous quitter votre espace ?')) return
    try {
      await authApi.logout()
    } catch {
      clearSession()
    }
    navigate('/')
  }
  return (
    <button
      type="button"
      title="Déconnexion"
      aria-label="Déconnexion"
      className="icon-control"
      onClick={leave}
    >
      <LogOut size={19} />
    </button>
  )
}

function NavGroup({ label, items }: { label: string; items: string[][] }) {
  const { pathname } = useLocation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={items.some(([, path]) => path === pathname) ? 'active' : ''}>
        {label}
        <ChevronDown size={14} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={12} className="min-w-52 p-2">
        {items.map(([name, url]) => (
          <DropdownMenuItem key={url} asChild className="p-3">
            <Link to={url}>{name}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default function Header({ activeRole }: { activeRole?: DashboardRole }) {
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState(() => localStorage.getItem('accessToken'))
  useEffect(() => {
    const update = () => setToken(localStorage.getItem('accessToken'))
    window.addEventListener('storage', update)
    return () => window.removeEventListener('storage', update)
  }, [])
  const role = !isTokenExpired(token) && getUserRolesFromToken(token).find((key) => spaces[key])
  const links = ([name, url]: string[]) => (
    <NavLink key={url} to={url} onClick={() => setOpen(false)}>
      {name}
    </NavLink>
  )
  return (
    <header className="mast">
      <div className="folio">
        <Brand />
        <nav aria-label="Portail">
          <NavLink to="/">Accueil</NavLink>
          <NavGroup label="Le doctorat" items={guides} />
          <NavGroup label="Recherche" items={[['Catalogue complet', '/recherche'], ...research]} />
          {pages.map(links)}
        </nav>
        <div className="mast-tools">
          <Link to="/recherche" aria-label="Rechercher dans le catalogue" className="search-shortcut">
            <Search size={20} />
          </Link>
          {role ? (
            <>
              <RoleSwitcher activeRole={activeRole}>
                <Link className="action" to={'/' + spaces[role] + '-dashboard'}>
                  Mon espace
                </Link>
              </RoleSwitcher>
              <Logout />
            </>
          ) : (
            <>
              <Link to="/login" className="login-link">
                <UserRound size={17} />
                Connexion
              </Link>
              <Link className="action apply" to="/guide">
                Candidater <ArrowUpRight size={17} />
              </Link>
            </>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger aria-label="Menu" className="mobile-nav icon-control">
              <Menu />
            </SheetTrigger>
            <SheetContent className="overflow-auto">
              <SheetTitle>
                <Brand />
              </SheetTitle>
              <nav className="mobile-links">
                {[
                  ['Accueil', '/'],
                  ...guides,
                  ['Catalogue complet', '/recherche'],
                  ...research,
                  ...pages,
                  ['Créer mon compte', '/candidat/pre-inscription'],
                ].map(links)}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
