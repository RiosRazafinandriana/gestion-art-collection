import { ArrowRight, Clock3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Brand from '../Brand'
import DecorativeFrame from '../DecorativeFrame'
import OrnamentRule from '../OrnamentRule'
import PageShell from '../PageShell'
import SecurityNote from '../SecurityNote'

export function AccountPendingScreen() {
  const navigate = useNavigate()

  return (
    <PageShell isLogin onBack={() => navigate('/client')}>
      <div className="login-view pending-view">
        <Brand />
        <h1>Demande reçue</h1>
        <p className="gold-subtitle">Merci pour votre inscription.</p>
        <OrnamentRule />
        <section className="login-card pending-card" aria-labelledby="pending-title">
          <DecorativeFrame crowned />
          <Clock3 className="pending-card__icon" aria-hidden="true" />
          <h2 id="pending-title">Inscription en cours de traitement</h2>
          <p className="pending-card__message">
            Votre profil est en cours de relecture par notre équipe. L’accès complet vous sera ouvert dès sa validation.
          </p>
          <button className="submit-button" type="button" onClick={() => navigate('/client')}>
            <span>Retour à la connexion</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </section>
        <SecurityNote portal="client" />
      </div>
    </PageShell>
  )
}
