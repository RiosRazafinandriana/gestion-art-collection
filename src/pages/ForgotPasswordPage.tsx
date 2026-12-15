import { ArrowRight, Mail } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/http'
import { requestPasswordReset } from '../auth/auth.api'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import { portalCopy, type Portal } from '../portal'

function getRequestError(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'Vérifiez le format de l’adresse e-mail.'
  }

  if (error instanceof ApiError && error.status === 429) {
    return 'Trop de demandes ont été effectuées. Veuillez patienter avant de réessayer.'
  }

  if (error instanceof ApiError && error.status >= 500) {
    return 'Le service est momentanément indisponible. Veuillez réessayer plus tard.'
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.'
  }

  return 'La demande a échoué. Veuillez réessayer.'
}

function ForgotPasswordPage({ portal }: { portal: Portal }) {
  const navigate = useNavigate()
  const statusRef = useRef<HTMLParagraphElement>(null)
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

    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await requestPasswordReset(email)
      setIsSubmitted(true)
    } catch (error) {
      setErrorMessage(getRequestError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell isLogin onBack={() => navigate(loginPath)}>
      <div className="login-view auth-recovery-view">
        <Brand />
        <h1>Mot de passe oublié</h1>
        <p className="gold-subtitle">Retrouvez l’accès à votre espace.</p>
        <OrnamentRule />
        <section className="login-card auth-recovery-card">
          <DecorativeFrame crowned />
          <h2>Réinitialiser votre mot de passe</h2>
          {isSubmitted ? (
            <div className="auth-recovery-result">
              <p
                className="form-success"
                role="status"
                tabIndex={-1}
                ref={statusRef}
              >
                Si un compte actif correspond à cette adresse, vous recevrez un
                lien permettant de créer un nouveau mot de passe.
              </p>
              <button
                className="submit-button"
                type="button"
                onClick={() => navigate(loginPath)}
              >
                <span>Retour à la connexion</span>
                <ArrowRight aria-hidden="true" />
              </button>
              <button
                className="auth-recovery-secondary"
                type="button"
                onClick={() => setIsSubmitted(false)}
              >
                Saisir une autre adresse
              </button>
            </div>
          ) : (
            <form onSubmit={submit} aria-busy={isSubmitting}>
              <p className="auth-recovery-intro">
                Indiquez l’adresse e-mail associée à votre compte. Nous vous
                enverrons un lien de réinitialisation s’il est actif.
              </p>
              <label htmlFor={`${portal}-forgot-email`}>Email</label>
              <div className="field">
                <Mail aria-hidden="true" />
                <input
                  id={`${portal}-forgot-email`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder={copy.emailPlaceholder}
                  maxLength={254}
                  aria-invalid={errorMessage ? true : undefined}
                  aria-describedby={
                    errorMessage ? `${portal}-forgot-error` : undefined
                  }
                  onInput={() => setErrorMessage(null)}
                  disabled={isSubmitting}
                  required
                />
              </div>
              {errorMessage && (
                <p
                  id={`${portal}-forgot-error`}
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
                  {isSubmitting ? 'Envoi en cours…' : 'Recevoir le lien'}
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

export default ForgotPasswordPage
