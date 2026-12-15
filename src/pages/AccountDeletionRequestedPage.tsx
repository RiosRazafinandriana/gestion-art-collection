import { ArrowRight, CalendarClock, RotateCcw } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import DecorativeFrame from '../components/DecorativeFrame'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import SecurityNote from '../components/SecurityNote'
import type { Portal } from '../portal'

interface AccountDeletionNavigationState {
  scheduledFor?: unknown
  email?: unknown
}

function readNavigationState(value: unknown): {
  scheduledFor: string | null
  email: string | null
} {
  if (!value || typeof value !== 'object') {
    return { scheduledFor: null, email: null }
  }

  const { scheduledFor, email } = value as AccountDeletionNavigationState

  return {
    scheduledFor:
      typeof scheduledFor === 'string' &&
      !Number.isNaN(Date.parse(scheduledFor))
        ? scheduledFor
        : null,
    email: typeof email === 'string' ? email : null,
  }
}

function formatScheduledDate(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
}

function AccountDeletionRequestedPage({ portal }: { portal: Portal }) {
  const navigate = useNavigate()
  const location = useLocation()
  const context = readNavigationState(location.state)
  const loginPath = `/${portal}`
  const cancellationPath = `/${portal}/cancel-account-deletion`

  return (
    <PageShell isLogin onBack={() => navigate(loginPath, { replace: true })}>
      <div className="login-view auth-recovery-view">
        <Brand />
        <h1>Demande enregistrée</h1>
        <p className="gold-subtitle">Votre compte est désormais verrouillé.</p>
        <OrnamentRule />
        <section
          className="login-card pending-card account-deletion-result"
          aria-labelledby="account-deletion-requested-title"
        >
          <DecorativeFrame crowned />
          <CalendarClock className="pending-card__icon" aria-hidden="true" />
          <h2 id="account-deletion-requested-title">Suppression programmée</h2>
          <p className="pending-card__message">
            Vos sessions ont été fermées et votre compte n’est plus accessible.
            {context.scheduledFor && (
              <>
                {' '}
                La suppression ou l’anonymisation définitive est prévue le{' '}
                <strong>{formatScheduledDate(context.scheduledFor)}</strong>.
              </>
            )}
          </p>
          <button
            className="submit-button"
            type="button"
            onClick={() =>
              navigate(cancellationPath, {
                state: context.email ? { email: context.email } : null,
              })
            }
          >
            <span>Annuler la suppression</span>
            <RotateCcw aria-hidden="true" />
          </button>
          <button
            className="auth-recovery-secondary"
            type="button"
            onClick={() => navigate(loginPath, { replace: true })}
          >
            Retour à la connexion <ArrowRight aria-hidden="true" />
          </button>
        </section>
        <SecurityNote portal={portal} />
      </div>
    </PageShell>
  )
}

export default AccountDeletionRequestedPage
