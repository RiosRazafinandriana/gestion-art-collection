import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import { portalCopy, type Portal } from '../portal'

function LoginPage({ portal }: { portal: Portal }) {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const copy = portalCopy[portal]

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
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
          <form onSubmit={submit}>
            <label htmlFor={`${portal}-email`}>Email</label>
            <div className="field">
              <Mail aria-hidden="true" />
              <input id={`${portal}-email`} name="email" type="email" autoComplete="email" placeholder={copy.emailPlaceholder} required />
            </div>
            <label htmlFor={`${portal}-password`}>Mot de passe</label>
            <div className="field">
              <LockKeyhole aria-hidden="true" />
              <input id={`${portal}-password`} name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Votre mot de passe" minLength={6} required />
              <button className="eye-button" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <button className="forgot" type="button">
              Mot de passe oublié ?
            </button>
            <button className="submit-button" type="submit">
              <span>Se connecter</span><ArrowRight />
            </button>
            {submitted && <p className="demo-message" role="status">
              La connexion sera reliée à l’API Rails lors de l’étape backend.
            </p>}
            {copy.account && <div className="create-account">
              <OrnamentRule />
              <p>Vous n’avez pas encore de compte ?</p>
              <button type="button" onClick={() => navigate('/client/register')}>Créer un compte <ArrowRight />
              </button>
            </div>}
          </form>
        </section>
        <SecurityNote portal={portal} />
      </div>
    </PageShell>
  )
}

export default LoginPage
