import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Mail,
} from 'lucide-react'
import { Brand } from '@/components/layout/Header'
import poster from '@/assets/promotion.webp'
import './access.css'

export default function Access({ children }: { children: ReactNode }) {
  return (
    <div className="access-page">
      <div className="entry-pane">
        <header>
          <Brand />
          <Link to="/">
            <ArrowLeft size={16} /> Accueil
          </Link>
        </header>
        <main id="contenu">{children}</main>
        <footer>
          <Link to="/guide">
            Guide du candidat <ArrowUpRight size={15} />
          </Link>
          <Link to="/calendrier">
            Calendrier doctoral <ArrowUpRight size={15} />
          </Link>
        </footer>
      </div>
      <div className="entry-art" aria-hidden="true">
        <img src={poster} alt="" fetchPriority="high" />
      </div>
    </div>
  )
}

type Credentials = {
  email: string
  password: string
  change: (key: 'email' | 'password', value: string) => void
  register?: boolean
}

export function CredentialsFields({ email, password, change, register = false }: Credentials) {
  const [visible, reveal] = useState(false)
  return (
    <>
      <div>
        <label htmlFor="email">Adresse email</label>
        <div className="entry-field">
          <Mail size={19} />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete={register ? 'email' : 'username'}
            placeholder="vous@exemple.ma"
            value={email}
            onChange={(e) => change('email', e.target.value)}
            required
          />
        </div>
      </div>
      <div>
        <div className="entry-pair">
          <label htmlFor="password">Mot de passe</label>
          {!register && <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>}
        </div>
        <div className="entry-field">
          <KeyRound size={19} />
          <input
            id="password"
            name="password"
            type={visible ? 'text' : 'password'}
            placeholder={register ? '8 caractères minimum' : '••••••••'}
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? 8 : undefined}
            maxLength={register ? 72 : undefined}
            value={password}
            onChange={(e) => change('password', e.target.value)}
            required
          />
          <button
            type="button"
            aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onClick={() => reveal(!visible)}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      </div>
    </>
  )
}

export function SubmitAccess({
  busy,
  disabled,
  children,
}: {
  busy: boolean
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button className="entry-go" type="submit" disabled={busy || disabled} aria-busy={busy}>
      {busy ? (
        <>
          <LoaderCircle className="animate-spin" size={18} /> Un instant…
        </>
      ) : (
        <>
          {children}
          <ArrowRight size={19} />
        </>
      )}
    </button>
  )
}
