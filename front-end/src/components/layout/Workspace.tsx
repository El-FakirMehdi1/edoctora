import { useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import {
  ListChecks,
  Menu,
  ArrowUpRight,
  type LucideIcon,
  BookOpen,
  Users,
  CalendarCheck,
  ClipboardCheck,
  FileCheck2,
  Send,
  FileDown,
} from 'lucide-react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Brand, Logout } from './Header'
import RoleSwitcher from './RoleSwitcher'

const roles = {
  professeur: 'Professeur',
  ced: 'Direction CED',
  pole: 'Direction du Pôle',
  labo: 'Direction du laboratoire',
  scolarite: 'Scolarité',
  coordonnateur: 'Coordination',
  candidat: 'Candidat',
}
type Role = keyof typeof roles
const sections: Record<string, [string, LucideIcon]> = {
  sujets: ['Sujets', BookOpen],
  commissions: ['Commissions', CalendarCheck],
  resultats: ['Résultats', ClipboardCheck],
  candidats: ['Candidats', Users],
  'mes-candidats': ['Mes candidats', Users],
  inscrits: ['Inscrits', FileCheck2],
  calendrier: ['Périodes', ListChecks],
  communiquer: ['Publication', Send],
  inscription: ['Inscrits', FileCheck2],
  pv: ['PV global', FileDown],
}
const menus: Partial<Record<Role, string[]>> = {
  professeur: ['sujets', 'mes-candidats', 'commissions', 'resultats', 'inscrits'],
  labo: ['candidats', 'sujets', 'commissions', 'resultats', 'inscrits', 'pv'],
  ced: ['candidats', 'sujets', 'resultats', 'inscrits'],
  pole: ['calendrier', 'sujets', 'candidats', 'resultats', 'communiquer', 'inscription'],
}

function storedName() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    return [user.prenom || user.firstName, user.nom || user.lastName].filter(Boolean).join(' ')
  } catch {
    return ''
  }
}

export default function Workspace({
  role,
  children,
  name,
  active,
  onSelect,
}: {
  role: Role
  children: ReactNode
  name?: string
  active?: string
  onSelect?: (page: string) => void
}) {
  const [open, toggle] = useState(false)
  const items = menus[role]
  const { pathname } = useLocation()
  const current = active || pathname.split('/')[2] || items?.[0]
  const identity = name ?? storedName()
  const label = (key: string) =>
    key === 'sujets' && role === 'professeur' ? 'Mes sujets' : sections[key]?.[0]
  const nav = (
    <nav aria-label={'Navigation · ' + roles[role]} className="work-nav">
      {items?.map((key) => {
        const Icon = sections[key][1]
        const content = (
          <>
            <Icon size={19} />
            {label(key)}
          </>
        )
        return onSelect ? (
          <button
            key={key}
            aria-current={active === key ? 'page' : undefined}
            onClick={() => {
              onSelect(key)
              toggle(false)
            }}
          >
            {content}
          </button>
        ) : (
          <NavLink key={key} to={'/' + role + '-dashboard/' + key} onClick={() => toggle(false)}>
            {content}
          </NavLink>
        )
      })}
    </nav>
  )
  const sectionsByRole: Partial<Record<Role, string>> = {
    ced: 'Consultation du centre',
    pole: 'Pilotage du doctorat',
    labo: 'Gestion du laboratoire',
  }
  const rail = role === 'labo' || role === 'professeur'
  return (
    <div className={'desk desk-' + role + (rail ? ' operations' : '')}>
      <a className="skip-link" href="#travail">
        Aller au contenu
      </a>
      <header className="desk-head">
        <div className="desk-inner">
          {items && (
            <Sheet open={open} onOpenChange={toggle}>
              <SheetTrigger aria-label="Menu de l’espace" className="icon-control rail-trigger">
                <Menu />
              </SheetTrigger>
              <SheetContent side="left">
                <SheetTitle>{roles[role]}</SheetTitle>
                {nav}
              </SheetContent>
            </Sheet>
          )}
          <Brand />
          <div className="account">
            <div className="who">
              {identity && role !== 'candidat' && <strong dir="auto">{identity}</strong>}
              <RoleSwitcher
                activeRole={
                  role === 'professeur' ? role : role === 'labo' ? 'directeur_labo' : undefined
                }
              >
                <span className="role-label">{roles[role]}</span>
              </RoleSwitcher>
            </div>
            <Logout />
          </div>
        </div>
      </header>
      {items && !rail && (
        <div className="desk-tabs">
          <div className="desk-inner">
            {nav}
            <Link to="/">
              Portail public <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      )}
      <div className="work-body desk-inner">
        {rail && (
          <aside className="rail">
            <div className="rail-title">
              <small>Espace de travail</small>
              <h2>{role === 'labo' ? 'Laboratoire' : 'Professeur'}</h2>
            </div>
            {nav}
            <Link to="/">
              Portail public <ArrowUpRight size={16} />
            </Link>
          </aside>
        )}
        <div className="work-area" id="travail">
          {(onSelect ||
            role === 'ced' ||
            (role === 'pole' && ['candidats', 'sujets', 'resultats'].includes(current))) &&
            current && (
              <h1 className="register-heading">
                <small>{sectionsByRole[role]}</small>
                {label(current)}
              </h1>
            )}
          {children}
        </div>
      </div>
    </div>
  )
}
