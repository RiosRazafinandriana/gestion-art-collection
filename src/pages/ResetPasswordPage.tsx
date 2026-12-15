import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/http'
import { resetPassword } from '../auth/auth.api'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import type { Portal } from '../portal'
import { hasValidPasswordByteLength } from '../validation/password'

const RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

interface ResetContext {
  token: string | null
  portal: Portal | null
}

function readResetContext(search: string): ResetContext {
  const params = new URLSearchParams(search)
  const portal = params.get('portal')

  return {
    token: params.get('token'),
    portal: portal === 'client' || portal === 'representative' ? portal : null,
  }
}

function getResetError(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) {
    return 'Trop de tentatives ont été effectuées. Veuillez patienter avant de réessayer.'
  }

  if (error instanceof ApiError && error.status >= 500) {
    return 'Le service est momentanément indisponible. Veuillez réessayer plus tard.'
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.'
  }

  return 'La modification du mot de passe a échoué. Veuillez réessayer.'
}

function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [resetContext] = useState(() => readResetContext(location.search))
  const invalidLinkRef = useRef<HTMLParagraphElement>(null)
  const [isLinkInvalid, setIsLinkInvalid] = useState(
    () => !resetContext.token || !RESET_TOKEN_PATTERN.test(resetContext.token),
  )
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmationError, setConfirmationError] = useState<string | null>(
    null,
  )
  const [formError, setFormError] = useState<string | null>(null)

  const loginPath = resetContext.portal ? `/${resetContext.portal}` : null
  const forgotPasswordPath = resetContext.portal
    ? `/${resetContext.portal}/forgot-password`
    : '/'

  useEffect(() => {
    if (location.search) {
      navigate(location.pathname, { replace: true })
    }
  }, [location.pathname, location.search, navigate])

  useEffect(() => {
    if (isLinkInvalid) {
      invalidLinkRef.current?.focus()
    }
  }, [isLinkInvalid])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting || !resetContext.token) {
      return
    }

    setPasswordError(null)
    setConfirmationError(null)
    setFormError(null)

    if (!hasValidPasswordByteLength(newPassword)) {
      setPasswordError('Le mot de passe doit contenir entre 8 et 72 octets.')
      return
    }

    if (newPassword !== confirmation) {
      setConfirmationError('Les mots de passe ne correspondent pas.')
      return
    }

    setIsSubmitting(true)

    try {
      await resetPassword({
        token: resetContext.token,
        new_password: newPassword,
      })

      if (loginPath) {
        navigate(loginPath, {
          replace: true,
          state: { passwordChanged: true },
        })
      } else {
        navigate('/', { replace: true })
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setIsLinkInvalid(true)
      } else {
        setFormError(getResetError(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell
      isLogin
      onBack={() => navigate(loginPath ?? '/', { replace: true })}
    >
      <div className="login-view auth-recovery-view">
        <Brand />
        <h1>Nouveau mot de passe</h1>
        <p className="gold-subtitle">Sécurisez à nouveau votre accès.</p>
        <OrnamentRule />
        <section className="login-card auth-recovery-card">
          <DecorativeFrame crowned />
          <h2>Choisissez votre nouveau mot de passe</h2>
          {isLinkInvalid ? (
            <div className="auth-recovery-result">
              <p
                className="form-error"
                role="alert"
                tabIndex={-1}
                ref={invalidLinkRef}
              >
                Ce lien est invalide ou a expiré. Demandez un nouveau lien de
                réinitialisation.
              </p>
              <button
                className="submit-button"
                type="button"
                onClick={() => navigate(forgotPasswordPath, { replace: true })}
              >
                <span>Demander un nouveau lien</span>
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          ) : (
            <form onSubmit={submit} aria-busy={isSubmitting}>
              <label htmlFor="reset-new-password">Nouveau mot de passe</label>
              <div className="field">
                <LockKeyhole aria-hidden="true" />
                <input
                  id="reset-new-password"
                  name="new_password"
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Votre nouveau mot de passe"
                  value={newPassword}
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={
                    passwordError ? 'reset-password-error' : undefined
                  }
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    setPasswordError(null)
                    setFormError(null)
                  }}
                  disabled={isSubmitting}
                  required
                />
                <button
                  className="eye-button"
                  type="button"
                  onClick={() => setShowNewPassword((value) => !value)}
                  aria-label={
                    showNewPassword
                      ? 'Masquer le nouveau mot de passe'
                      : 'Afficher le nouveau mot de passe'
                  }
                  disabled={isSubmitting}
                >
                  {showNewPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {passwordError && (
                <p
                  id="reset-password-error"
                  className="field-error"
                  role="alert"
                >
                  {passwordError}
                </p>
              )}

              <label htmlFor="reset-password-confirmation">Confirmation</label>
              <div className="field">
                <LockKeyhole aria-hidden="true" />
                <input
                  id="reset-password-confirmation"
                  name="password_confirmation"
                  type={showConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Confirmez le mot de passe"
                  value={confirmation}
                  aria-invalid={confirmationError ? true : undefined}
                  aria-describedby={
                    confirmationError
                      ? 'reset-password-confirmation-error'
                      : undefined
                  }
                  onChange={(event) => {
                    setConfirmation(event.target.value)
                    setConfirmationError(null)
                    setFormError(null)
                  }}
                  disabled={isSubmitting}
                  required
                />
                <button
                  className="eye-button"
                  type="button"
                  onClick={() => setShowConfirmation((value) => !value)}
                  aria-label={
                    showConfirmation
                      ? 'Masquer la confirmation du mot de passe'
                      : 'Afficher la confirmation du mot de passe'
                  }
                  disabled={isSubmitting}
                >
                  {showConfirmation ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {confirmationError && (
                <p
                  id="reset-password-confirmation-error"
                  className="field-error"
                  role="alert"
                >
                  {confirmationError}
                </p>
              )}

              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <button
                className="submit-button"
                type="submit"
                disabled={isSubmitting}
              >
                <span>
                  {isSubmitting
                    ? 'Modification en cours…'
                    : 'Modifier le mot de passe'}
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            </form>
          )}
        </section>
        <SecurityNote portal={resetContext.portal ?? undefined} />
      </div>
    </PageShell>
  )
}

export default ResetPasswordPage
