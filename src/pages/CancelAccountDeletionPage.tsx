import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { cancelAccountDeletion } from '../api/account-deletion.api'
import { ApiError } from '../api/http'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import { portalCopy, type Portal } from '../portal'

function getInitialEmail(state: unknown): string {
  if (!state || typeof state !== 'object') {
    return ''
  }

  const email = (state as { email?: unknown }).email
  return typeof email === 'string' ? email : ''
}

function getCancellationError(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'Vérifiez le format de l’adresse e-mail et du mot de passe.'
  }

  if (error instanceof ApiError && error.status === 401) {
    return 'Les informations saisies ne permettent pas d’annuler cette suppression.'
  }

  if (error instanceof ApiError && error.status === 409) {
    return 'La suppression a déjà commencé et ne peut plus être annulée.'
  }

  if (error instanceof ApiError && error.status === 429) {
    return 'Trop de tentatives ont été effectuées. Veuillez patienter avant de réessayer.'
  }

  if (error instanceof ApiError && error.status >= 500) {
    return 'Le service est momentanément indisponible. Veuillez réessayer plus tard.'
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.'
  }

  return 'L’annulation a échoué. Veuillez réessayer.'
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function CancelAccountDeletionPage({ portal }: { portal: Portal }) {
  const navigate = useNavigate()
  const location = useLocation()
  const statusRef = useRef<HTMLParagraphElement>(null)
  const [email, setEmail] = useState(() => getInitialEmail(location.state))
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const copy = portalCopy[portal]
  const loginPath = `/${portal}`

  useEffect(() => {
    if (isSubmitted) {
      statusRef.current?.focus()
    }
  }, [isSubmitted])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const normalizedEmail = email.trim().toLowerCase()

    if (
      !isValidEmail(normalizedEmail) ||
      normalizedEmail.length > 254 ||
      !password ||
      password.length > 128
    ) {
      setErrorMessage(
        'Vérifiez le format de l’adresse e-mail et du mot de passe.',
      )
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await cancelAccountDeletion({ email: normalizedEmail, password })
      setPassword('')
      setIsSubmitted(true)
    } catch (error) {
      setErrorMessage(getCancellationError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell isLogin onBack={() => navigate(loginPath)}>
      <div className="login-view auth-recovery-view">
        <Brand />
        <h1>Restaurer mon compte</h1>
        <p className="gold-subtitle">Annulez la suppression programmée.</p>
        <OrnamentRule />
        <section className="login-card auth-recovery-card">
          <DecorativeFrame crowned />
          <h2>Confirmez votre identité</h2>
          {isSubmitted ? (
            <div className="auth-recovery-result">
              <p
                className="form-success"
                role="status"
                tabIndex={-1}
                ref={statusRef}
              >
                Votre compte a été réactivé. Vous pouvez maintenant vous
                reconnecter.
              </p>
              <button
                className="submit-button"
                type="button"
                onClick={() => navigate(loginPath, { replace: true })}
              >
                <span>Retour à la connexion</span>
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => void submit(event)}
              aria-busy={isSubmitting}
              noValidate
            >
              <p className="auth-recovery-intro">
                Saisissez les identifiants du compte avant la fin du délai de
                rétractation.
              </p>
              <label htmlFor={`${portal}-cancel-deletion-email`}>Email</label>
              <div className="field">
                <Mail aria-hidden="true" />
                <input
                  id={`${portal}-cancel-deletion-email`}
                  type="email"
                  autoComplete="email"
                  placeholder={copy.emailPlaceholder}
                  maxLength={254}
                  value={email}
                  aria-invalid={errorMessage ? true : undefined}
                  aria-describedby={
                    errorMessage ? `${portal}-cancel-deletion-error` : undefined
                  }
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setErrorMessage(null)
                  }}
                />
              </div>

              <label htmlFor={`${portal}-cancel-deletion-password`}>
                Mot de passe
              </label>
              <div className="field">
                <LockKeyhole aria-hidden="true" />
                <input
                  id={`${portal}-cancel-deletion-password`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Votre mot de passe"
                  maxLength={128}
                  value={password}
                  aria-invalid={errorMessage ? true : undefined}
                  aria-describedby={
                    errorMessage ? `${portal}-cancel-deletion-error` : undefined
                  }
                  disabled={isSubmitting}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrorMessage(null)
                  }}
                />
                <button
                  className="eye-button"
                  type="button"
                  aria-label={
                    showPassword
                      ? 'Masquer le mot de passe'
                      : 'Afficher le mot de passe'
                  }
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>

              {errorMessage && (
                <p
                  id={`${portal}-cancel-deletion-error`}
                  className="form-error"
                  role="alert"
                >
                  {errorMessage}
                </p>
              )}

              <button
                className="submit-button"
                type="submit"
                disabled={isSubmitting}
              >
                <span>
                  {isSubmitting
                    ? 'Réactivation en cours…'
                    : 'Réactiver mon compte'}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            </form>
          )}
        </section>
        <SecurityNote portal={portal} />
      </div>
    </PageShell>
  )
}

export default CancelAccountDeletionPage
