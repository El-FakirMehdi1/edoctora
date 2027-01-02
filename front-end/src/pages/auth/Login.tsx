import { clearSession } from '@/utils/session'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Access, { CredentialsFields, SubmitAccess } from './Access'
import { toast } from 'sonner'
import {
  API_BASE_URL,
  GOOGLE_CLIENT_ID,
  UNIFIED_LOGIN_ENDPOINT,
  GOOGLE_OAUTH_ENDPOINT,
} from '@/config/auth'
import { getUserRoleFromToken, isTokenExpired } from '@/utils/authUtils'

import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'

const Login = () => {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  // Check if user is already logged in and redirect to appropriate dashboard
  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token && !isTokenExpired(token)) {
      const userRole = getUserRoleFromToken(token)
      if (userRole) {
        redirectToDashboard(userRole)
      }
    }
  }, [navigate])

  // Fonction pour rediriger selon le rôle
  const redirectToDashboard = (userRole: string) => {
    const role = userRole
      .trim()
      .replace(/^ROLE_/i, '')
      .toLowerCase()

    if (role === 'coordonnateur') {
      navigate('/coordonnateur-dashboard')
    } else if (role.includes('directeur_ced') || role === 'ced') {
      navigate('/ced-dashboard')
    } else if (role.includes('directeur_labo') || role === 'labo') {
      navigate('/labo-dashboard')
    } else if (role.includes('directeur_pole') || role === 'pole') {
      navigate('/pole-dashboard')
    } else if (role === 'scolarite') {
      navigate('/scolarite-dashboard')
    } else if (role === 'professeur') {
      navigate('/professeur-dashboard')
    } else if (role === 'candidat') {
      navigate('/candidat-dashboard')
    } else {
      navigate('/')
    }
  }

  const ouvrirSession = (data: {
    access?: string
    refresh?: string
    nom?: string
    prenom?: string
    email?: string
    groups?: string[]
  }) => {
    if (!data.access || !data.refresh || isTokenExpired(data.access))
      throw new Error('Session invalide')
    const destination = getUserRoleFromToken(data.access)
    if (!destination) throw new Error('Aucun groupe autorise')
    clearSession()
    localStorage.setItem('accessToken', data.access)
    localStorage.setItem('refreshToken', data.refresh)
    localStorage.setItem(
      'user',
      JSON.stringify({
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        role: destination,
        groups: data.groups,
      }),
    )
    redirectToDashboard(destination)
  }

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    if (!credentialResponse.credential) {
      toast.error('Jeton Google absent')
      return
    }
    setIsGoogleLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL}${GOOGLE_OAUTH_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ token: credentialResponse.credential }),
      })

      if (res.ok) {
        const data = await res.json()
        ouvrirSession(data)
      } else {
        const errorData = await res.json().catch(() => ({}))
        console.error('OAuth error:', errorData)

        if (errorData.error && errorData.error.includes('Candidat')) {
          toast.error("Les candidats doivent utiliser l'authentification par email/mot de passe", {
            description: 'Google OAuth est réservé aux professeurs et directeurs',
            duration: 5000,
          })
        } else {
          toast.error('Erreur lors de la connexion Google', {
            description: "Assurez-vous d'utiliser un compte professeur autorisé",
          })
        }
      }
    } catch (error) {
      console.error('Google OAuth error:', error)
      toast.error('Erreur de connexion au serveur')
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const handleGoogleError = () => {
    toast.error('Échec de la connexion Google')
    setIsGoogleLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}${UNIFIED_LOGIN_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        ouvrirSession(data)
      } else {
        const errorData = await response.json().catch(() => ({}))

        if (errorData.error === 'EMAIL_NOT_VERIFIED') {
          navigate('/resend-verification', { state: { email: formData.email, pending: true } })
          return
        }
        toast.error(errorData.error || 'Identifiants incorrects')
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error('Erreur de connexion au serveur')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Access>
      <h1>
        Bienvenue<span>.</span>
      </h1>
      <p>Connectez-vous à votre espace doctoral.</p>
      <form onSubmit={handleSubmit}>
        <CredentialsFields
          {...formData}
          change={(key, value) => setFormData({ ...formData, [key]: value })}
        />
        <SubmitAccess busy={isLoading} disabled={isGoogleLoading}>
          Se connecter
        </SubmitAccess>
      </form>
      {GOOGLE_CLIENT_ID && (
        <GoogleAccess
          busy={isGoogleLoading}
          onSuccess={handleGoogleSuccess}
          onError={handleGoogleError}
        />
      )}
      <div className="entry-links">
        <p>
          Nouveau candidat ? <Link to="/candidat/pre-inscription">Créer un compte</Link>
        </p>
        <Link to="/resend-verification" state={{ email: formData.email }}>
          Renvoyer l’email de vérification
        </Link>
      </div>
    </Access>
  )
}

function GoogleAccess({
  busy,
  onSuccess,
  onError,
}: {
  busy: boolean
  onSuccess: (response: { credential?: string }) => void
  onError: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.min(400, Math.floor(entry.contentRect.width))),
    )
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="entry-google" ref={box}>
      <p>Professeurs et directeurs</p>
      {busy ? (
        <span role="status">Connexion en cours…</span>
      ) : failed ? (
        <span role="alert">
          Google indisponible. <button onClick={() => setFailed(false)}>Réessayer</button>
        </span>
      ) : (
        width > 0 && (
          <GoogleOAuthProvider
            clientId={GOOGLE_CLIENT_ID}
            locale="fr"
            onScriptLoadError={() => setFailed(true)}
          >
            <GoogleLogin
              onSuccess={onSuccess}
              onError={onError}
              width={width}
              size="large"
              shape="pill"
              text="continue_with"
              logo_alignment="center"
              theme="outline"
            />
          </GoogleOAuthProvider>
        )
      )}
    </div>
  )
}

export default Login
