import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import { useAuth } from '../auth/AuthContext'
import { portalCopy, portalRole, type Portal } from '../portal'

function LoginPage({ portal }: { portal: Portal }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useAuth()
  const [passwordChangedNotice] = useState(
    () =>
      typeof location.state === 'object' &&
      location.state !== null &&
      'passwordChanged' in location.state &&
      location.state.passwordChanged === true,
  )
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const copy = portalCopy[portal]

  useEffect(() => {
    if (!passwordChangedNotice) {
      return
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, navigate, passwordChangedNotice])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      const user = await signIn(email, password, portalRole[portal])
      navigate(
        user.role === 'admin' ? '/admin/dashboard' : '/client/collection',
        {
          replace: true,
        },
      )
    } catch (error) {
      const status =
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof error.status === 'number'
          ? error.status
          : null

      if (status === 401) {
        setErrorMessage('Identifiants incorrects ou compte non activé.')
      } else if (status === 400) {
        setErrorMessage(
          'Vérifiez le format de l’adresse e-mail et du mot de passe.',
        )
      } else if (status !== null && status >= 500) {
        setErrorMessage(
          'Le service est momentanément indisponible. Veuillez réessayer plus tard.',
        )
      } else if (error instanceof TypeError) {
        setErrorMessage(
          'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.',
        )
      } else {
        setErrorMessage('La connexion a échoué. Veuillez réessayer.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell isLogin onBack={() => navigate('/')}>
      <div className="login-view" key={portal}>
        <Brand />
        <h1>{copy.label}</h1>
        <p className="gold-subtitle">{copy.welcome}</p>
        <OrnamentRule />
        <section className="login-card">
          <DecorativeFrame crowned />
          <h2>{copy.prompt}</h2>
          {passwordChangedNotice && (
            <p className="form-success" role="status">
              Votre mot de passe a été modifié. Vous pouvez maintenant vous
              reconnecter.
            </p>
          )}
          <form onSubmit={submit} aria-busy={isSubmitting}>
            <label htmlFor={`${portal}-email`}>Email</label>
            <div className="field">
              <Mail aria-hidden="true" />
              <input
                id={`${portal}-email`}
                name="email"
                type="email"
                autoComplete="email"
                placeholder={copy.emailPlaceholder}
                maxLength={254}
                aria-describedby={
                  errorMessage ? `${portal}-login-error` : undefined
                }
                aria-invalid={errorMessage ? true : undefined}
                onInput={() => setErrorMessage(null)}
                disabled={isSubmitting}
                required
              />
            </div>
            <label htmlFor={`${portal}-password`}>Mot de passe</label>
            <div className="field">
              <LockKeyhole aria-hidden="true" />
              <input
                id={`${portal}-password`}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Votre mot de passe"
                maxLength={128}
                aria-describedby={
                  errorMessage ? `${portal}-login-error` : undefined
                }
                aria-invalid={errorMessage ? true : undefined}
                onInput={() => setErrorMessage(null)}
                disabled={isSubmitting}
                required
              />
              <button
                className="eye-button"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword
                    ? 'Masquer le mot de passe'
                    : 'Afficher le mot de passe'
                }
                disabled={isSubmitting}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <div className="login-help-links">
              <button
                className="forgot"
                type="button"
                onClick={() => navigate(`/${portal}/forgot-password`)}
              >
                Mot de passe oublié ?
              </button>
              <button
                className="forgot"
                type="button"
                onClick={() => navigate(`/${portal}/cancel-account-deletion`)}
              >
                Annuler une suppression programmée
              </button>
            </div>
            <button
              className="submit-button"
              type="submit"
              disabled={isSubmitting}
            >
              <span>
                {isSubmitting ? 'Connexion en cours…' : 'Se connecter'}
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
            {errorMessage && (
              <p
                id={`${portal}-login-error`}
                className="form-error"
                role="alert"
              >
                {errorMessage}
              </p>
            )}
            {copy.account && (
              <div className="create-account">
                <OrnamentRule />
                <p>Vous n’avez pas encore de compte ?</p>
                <button
                  type="button"
                  onClick={() => navigate('/client/register')}
                >
                  Créer un compte <ArrowRight />
                </button>
              </div>
            )}
          </form>
        </section>
        <SecurityNote portal={portal} />
      </div>
    </PageShell>
  )
}

export default LoginPage
