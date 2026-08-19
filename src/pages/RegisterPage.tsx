import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'

function RegisterPage() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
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
          <form onSubmit={submit}>
            <div className="register-fields">
              <div className="register-field-group">
                <label htmlFor="register-last-name">Nom</label>
                <div className="field">
                  <UserRound aria-hidden="true" />
                  <input id="register-last-name" name="last_name" type="text" autoComplete="family-name" placeholder="Votre nom" maxLength={255} required />
                </div>
              </div>
              <div className="register-field-group">
                <label htmlFor="register-first-name">Prénom (facultatif)</label>
                <div className="field">
                  <UserRound aria-hidden="true" />
                  <input id="register-first-name" name="first_name" type="text" autoComplete="given-name" placeholder="Votre prénom" maxLength={255} />
                </div>
              </div>
              <div className="register-field-group register-field-group--wide">
                <label htmlFor="register-email">Email</label>
                <div className="field">
                  <Mail aria-hidden="true" />
                  <input id="register-email" name="email" type="email" autoComplete="email" placeholder="votre@email.com" maxLength={254} required />
                </div>
              </div>
              <div className="register-field-group">
                <label htmlFor="register-password">Mot de passe</label>
                <div className="field">
                  <LockKeyhole aria-hidden="true" />
                  <input id="register-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Votre mot de passe" minLength={8} maxLength={72} required />
                  <button className="eye-button" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
              <div className="register-field-group">
                <label htmlFor="register-password-confirmation">Confirmation</label>
                <div className="field">
                  <LockKeyhole aria-hidden="true" />
                  <input id="register-password-confirmation" name="password_confirmation" type={showPasswordConfirmation ? 'text' : 'password'} autoComplete="new-password" placeholder="Confirmez le mot de passe" minLength={8} maxLength={72} required />
                  <button className="eye-button" type="button" onClick={() => setShowPasswordConfirmation((value) => !value)} aria-label={showPasswordConfirmation ? 'Masquer la confirmation du mot de passe' : 'Afficher la confirmation du mot de passe'}>
                    {showPasswordConfirmation ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
            </div>
            <button className="submit-button" type="submit">
              <span>Créer mon compte</span><ArrowRight />
            </button>
            {submitted && <p className="demo-message" role="status">
              La création de compte sera reliée à l’API lors de l’étape backend.
            </p>}
          </form>
        </section>
        <SecurityNote portal="client" />
      </div>
    </PageShell>
  )
}

export default RegisterPage
