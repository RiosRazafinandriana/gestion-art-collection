import { FormEvent, ReactNode, useState } from 'react'
import { ArrowLeft, ArrowRight, Award, Columns3, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'

type Portal = 'client' | 'representative'

const portalCopy = {
  client: { label: 'Espace Client', welcome: 'Bienvenue dans l’univers de Médusa.', prompt: 'Connectez-vous à votre espace client', emailPlaceholder: 'votre@email.com', account: true },
  representative: { label: 'Espace Représentant', welcome: 'Bienvenue dans votre espace professionnel.', prompt: 'Connectez-vous à votre espace représentant', emailPlaceholder: 'votre@email-professionnel.com', account: false },
}

function Brand() {
  return <div className="brand-lockup"><img src="/medusa-logo.png" alt="Médusa" /></div>
}

function OrnamentRule() {
  return <div className="ornament-rule" aria-hidden="true"><span /></div>
}

function DecorativeFrame({ crowned = false }: { crowned?: boolean }) {
  return (
    <svg className={`decorative-frame ${crowned ? 'decorative-frame--crowned' : ''}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="frame-line frame-line--outer" d="M3 0.7H97L99.3 3V97L97 99.3H3L.7 97V3Z" />
      <path className="frame-line frame-line--inner" d="M4.3 2.1H95.7L97.9 4.2V95.8L95.7 97.9H4.3L2.1 95.8V4.2Z" />
      <path className="frame-ornament" d="M3 8V3H8M3 3l5 5M8 1.8 4.2 5.6M92 3h5v5M97 3l-5 5M92 1.8l3.8 3.8M3 92v5h5M3 97l5-5M8 98.2l-3.8-3.8M92 97h5v-5M97 97l-5-5M92 98.2l3.8-3.8" />
      <path className="frame-filigree" d="M1.5 14h2.8l1.8-1.8 1.8 1.8h3M98.5 14h-2.8l-1.8-1.8-1.8 1.8h-3M1.5 86h2.8l1.8 1.8 1.8-1.8h3M98.5 86h-2.8l-1.8 1.8-1.8-1.8h-3" />
      {crowned && <path className="frame-crown" d="M48.7 1.1 50 .05l1.3 1.05L50 2.2Z" />}
    </svg>
  )
}

function SecurityNote({ portal }: { portal?: Portal }) {
  return (
    <div className="security-note">
      {portal ? <ShieldCheck aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
      <span>
        <strong>{portal ? `Accès sécurisé à votre espace ${portal === 'client' ? 'client' : 'professionnel'}` : 'Un univers privé et sécurisé'}</strong>
        <small>Vos données sont protégées et confidentielles.</small>
      </span>
    </div>
  )
}

function App() {
  const [portal, setPortal] = useState<Portal | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const openPortal = (next: Portal) => { setPortal(next); setShowPassword(false); setSubmitted(false) }
  const goBack = () => { setPortal(null); setSubmitted(false) }
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); setSubmitted(true) }

  return (
    <main className="page-shell">
      <div className="background-shade" />
      {portal && (
        <button className="page-back" type="button" onClick={goBack}>
          <span className="page-back__circle"><ArrowLeft /></span>
          <span><strong>Retour</strong><small>Page précédente</small></span>
        </button>
      )}
      <button className="locale" type="button" aria-label="Choisir la langue"><span>FR</span><span aria-hidden="true">⌄</span></button>

      <section className={`stage ${portal ? 'stage--login' : ''}`}>
        {!portal ? (
          <div className="chooser" key="chooser">
            <Brand />
            <h1>Choisissez votre espace</h1>
            <p className="gold-subtitle">Exclusif. Élégant. Intemporel.</p>
            <OrnamentRule />
            <div className="portal-grid">
              <PortalCard title={<>Vous êtes client<br />de Médusa</>} description="Accédez à vos collections, commandes et accompagnement personnalisé." action="Entrer" icon={<Columns3 />} onClick={() => openPortal('client')} />
              <PortalCard title={<>Vous êtes représentant<br />de Médusa</>} description="Gérez les prospects, clients, ventes et opérations." action="Accéder" icon={<Award />} onClick={() => openPortal('representative')} />
            </div>
            <SecurityNote />
          </div>
        ) : (
          <Login portal={portal} showPassword={showPassword} submitted={submitted} onToggle={() => setShowPassword((value) => !value)} onSubmit={submit} />
        )}
      </section>
    </main>
  )
}

function PortalCard({ title, description, action, icon, onClick }: { title: ReactNode; description: string; action: string; icon: ReactNode; onClick: () => void }) {
  return (
    <article className="portal-card"><DecorativeFrame /><div className="portal-card__inner">
      <div className="portal-card__icon">{icon}</div><h2>{title}</h2><p>{description}</p>
      <button type="button" onClick={onClick}><span>{action}</span><ArrowRight /></button>
    </div></article>
  )
}

function Login({ portal, showPassword, submitted, onToggle, onSubmit }: { portal: Portal; showPassword: boolean; submitted: boolean; onToggle: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const copy = portalCopy[portal]
  return (
    <div className="login-view" key={portal}>
      <Brand /><h1>{copy.label}</h1><p className="gold-subtitle">{copy.welcome}</p><OrnamentRule />
      <section className="login-card">
        <DecorativeFrame crowned />
        <h2>{copy.prompt}</h2>
        <form onSubmit={onSubmit}>
          <label htmlFor={`${portal}-email`}>Email</label>
          <div className="field"><Mail aria-hidden="true" /><input id={`${portal}-email`} name="email" type="email" autoComplete="email" placeholder={copy.emailPlaceholder} required /></div>
          <label htmlFor={`${portal}-password`}>Mot de passe</label>
          <div className="field"><LockKeyhole aria-hidden="true" /><input id={`${portal}-password`} name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Votre mot de passe" minLength={6} required /><button className="eye-button" type="button" onClick={onToggle} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{showPassword ? <EyeOff /> : <Eye />}</button></div>
          <button className="forgot" type="button">Mot de passe oublié ?</button>
          <button className="submit-button" type="submit"><span>Se connecter</span><ArrowRight /></button>
          {submitted && <p className="demo-message" role="status">La connexion sera reliée à l’API Rails lors de l’étape backend.</p>}
          {copy.account && <div className="create-account"><OrnamentRule /><p>Vous n’avez pas encore de compte ?</p><button type="button">Créer un compte <ArrowRight /></button></div>}
        </form>
      </section>
      <SecurityNote portal={portal} />
    </div>
  )
}

export default App
