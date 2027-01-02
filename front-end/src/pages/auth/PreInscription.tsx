import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MailCheck } from 'lucide-react'
import Access, { CredentialsFields, SubmitAccess } from './Access'
import { toast } from 'sonner'
import { API_BASE_URL, REGISTER_CANDIDAT_ENDPOINT } from '@/config/auth'

const PreInscription = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    password: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}${REGISTER_CANDIDAT_ENDPOINT}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          nom: formData.nom,
          prenom: formData.prenom,
        }),
      })

      if (response.ok) {
        setIsSuccess(true)
        toast.success('Inscription réussie ! Vérifiez votre email pour activer votre compte.')
      } else {
        const data = await response.json()
        toast.error(data.error || "Erreur lors de l'inscription")
      }
    } catch (error) {
      toast.error('Erreur de connexion au serveur')
      console.error('Erreur:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess)
    return (
      <Access>
        <section className="entry-sent" role="status">
          <MailCheck size={44} strokeWidth={1.5} />
          <h1>
            Vérifiez votre boîte mail<span>.</span>
          </h1>
          <p>
            Un lien de vérification a été envoyé à <strong>{formData.email}</strong>. Ouvrez-le pour
            activer votre compte candidat.
          </p>
          <Link className="entry-go" to="/login">
            Aller à la connexion <ArrowRight size={19} />
          </Link>
          <div className="entry-links">
            <Link to="/resend-verification" state={{ email: formData.email }}>
              Renvoyer l’email de vérification
            </Link>
            <Link to="/">Retour à l’accueil</Link>
          </div>
        </section>
      </Access>
    )

  return (
    <Access>
      <h1>
        Compte candidat<span>.</span>
      </h1>
      <p>Inscrivez-vous pour déposer votre candidature au doctorat.</p>
      <form onSubmit={handleSubmit}>
        <div className="entry-names">
          <div>
            <label htmlFor="prenom">Prénom</label>
            <div className="entry-field">
              <input
                name="prenom"
                id="prenom"
                autoComplete="given-name"
                placeholder="Votre prénom"
                required
                value={formData.prenom}
                onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label htmlFor="nom">Nom</label>
            <div className="entry-field">
              <input
                name="nom"
                id="nom"
                autoComplete="family-name"
                placeholder="Votre nom"
                required
                value={formData.nom}
                onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
              />
            </div>
          </div>
        </div>
        <CredentialsFields
          {...formData}
          change={(key, value) => setFormData({ ...formData, [key]: value })}
          register
        />
        <p className="entry-terms">
          En vous inscrivant, vous acceptez nos <Link to="/conditions">conditions d’utilisation</Link>{' '}
          et notre <Link to="/confidentialite">politique de confidentialité</Link>.
        </p>
        <SubmitAccess busy={isLoading}>Créer mon compte</SubmitAccess>
      </form>
      <div className="entry-links">
        <p>
          Déjà inscrit ? <Link to="/login">Se connecter</Link>
        </p>
      </div>
    </Access>
  )
}

export default PreInscription
