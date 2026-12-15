import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import { registerClient } from '../auth/auth.api'
import { hasValidPasswordByteLength } from '../validation/password'

type ApiErrorShape = {
  status?: unknown
  statusCode?: unknown
}

function getErrorStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') {
    return null
  }

  const { status, statusCode } = error as ApiErrorShape

  if (typeof status === 'number') {
    return status
  }

  return typeof statusCode === 'number' ? statusCode : null
}

function RegisterPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordConfirmationError, setPasswordConfirmationError] = useState<
    string | null
  >(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    const formData = new FormData(event.currentTarget)
    const firstName = String(formData.get('first_name') ?? '').trim()
    const lastName = String(formData.get('last_name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')
    const passwordConfirmation = String(
      formData.get('password_confirmation') ?? '',
    )

    setFormError(null)
    setEmailError(null)
    setPasswordError(null)
    setPasswordConfirmationError(null)

    if (!firstName || !lastName) {
      setFormError('Le prénom et le nom sont obligatoires.')
      return
    }

    if (!hasValidPasswordByteLength(password)) {
      setPasswordError('Le mot de passe doit contenir entre 8 et 72 octets.')
      return
    }

    if (password !== passwordConfirmation) {
      setPasswordConfirmationError('Les mots de passe ne correspondent pas.')
      return
    }

    setIsSubmitting(true)

    try {
      await registerClient({
        first_name: firstName,
        last_name: lastName,
        email,
        password,
      })
      navigate('/pending', { replace: true })
    } catch (error) {
      const status = getErrorStatus(error)

      if (status === 409) {
        setEmailError('Un compte existe déjà avec cette adresse e-mail.')
      } else if (status === 400) {
        setFormError(
          'Certaines informations sont invalides. Vérifiez les champs du formulaire.',
        )
      } else if (status !== null && status >= 500) {
        setFormError(
          'Le service est momentanément indisponible. Veuillez réessayer plus tard.',
        )
      } else if (error instanceof TypeError) {
        setFormError(
          'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.',
        )
      } else {
        setFormError('La création du compte a échoué. Veuillez réessayer.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell isLogin onBack={() => navigate('/client')}>
      <div className="login-view register-view">
        <Brand />
        <h1>Créer un compte</h1>
        <p className="gold-subtitle">Rejoignez l’univers de Médusa.</p>
        <OrnamentRule />
        <section className="login-card register-card">
          <DecorativeFrame crowned />
          <h2>Créez votre espace client</h2>
          <form onSubmit={submit} aria-busy={isSubmitting}>
            <div className="register-fields">
              <div className="register-field-group">
                <label htmlFor="register-first-name">Prénom</label>
                <div className="field">
                  <UserRound aria-hidden="true" />
                  <input
                    id="register-first-name"
                    name="first_name"
                    type="text"
                    autoComplete="given-name"
                    placeholder="Votre prénom"
                    maxLength={255}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>
              <div className="register-field-group">
                <label htmlFor="register-last-name">Nom</label>
                <div className="field">
                  <UserRound aria-hidden="true" />
                  <input
                    id="register-last-name"
                    name="last_name"
                    type="text"
                    autoComplete="family-name"
                    placeholder="Votre nom"
                    maxLength={255}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>
              <div className="register-field-group register-field-group--wide">
                <label htmlFor="register-email">Email</label>
                <div className="field">
                  <Mail aria-hidden="true" />
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="votre@email.com"
                    maxLength={254}
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={
                      emailError ? 'register-email-error' : undefined
                    }
                    onInput={() => setEmailError(null)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
                {emailError && (
                  <p
                    id="register-email-error"
                    className="field-error"
                    role="alert"
                  >
                    {emailError}
                  </p>
                )}
              </div>
              <div className="register-field-group">
                <label htmlFor="register-password">Mot de passe</label>
                <div className="field">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Votre mot de passe"
                    aria-invalid={passwordError ? true : undefined}
                    aria-describedby={
                      passwordError ? 'register-password-error' : undefined
                    }
                    onInput={() => setPasswordError(null)}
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
                {passwordError && (
                  <p
                    id="register-password-error"
                    className="field-error"
                    role="alert"
                  >
                    {passwordError}
                  </p>
                )}
              </div>
              <div className="register-field-group">
                <label htmlFor="register-password-confirmation">
                  Confirmation
                </label>
                <div className="field">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="register-password-confirmation"
                    name="password_confirmation"
                    type={showPasswordConfirmation ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Confirmez le mot de passe"
                    aria-invalid={passwordConfirmationError ? true : undefined}
                    aria-describedby={
                      passwordConfirmationError
                        ? 'register-password-confirmation-error'
                        : undefined
                    }
                    onInput={() => setPasswordConfirmationError(null)}
                    disabled={isSubmitting}
                    required
                  />
                  <button
                    className="eye-button"
                    type="button"
                    onClick={() =>
                      setShowPasswordConfirmation((value) => !value)
                    }
                    aria-label={
                      showPasswordConfirmation
                        ? 'Masquer la confirmation du mot de passe'
                        : 'Afficher la confirmation du mot de passe'
                    }
                    disabled={isSubmitting}
                  >
                    {showPasswordConfirmation ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {passwordConfirmationError && (
                  <p
                    id="register-password-confirmation-error"
                    className="field-error"
                    role="alert"
                  >
                    {passwordConfirmationError}
                  </p>
                )}
              </div>
            </div>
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
                {isSubmitting ? 'Création en cours…' : 'Créer mon compte'}
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
          </form>
        </section>
        <SecurityNote portal="client" />
      </div>
    </PageShell>
  )
}

export default RegisterPage
