import { Info } from 'lucide-react'

interface PendingRequestsNoticeProps {
  pendingCount: number
}

function PendingRequestsNotice({ pendingCount }: PendingRequestsNoticeProps) {
  return (
    <section className="admin-notice" aria-labelledby="pending-requests-notice-title">
      <span className="admin-notice__icon" aria-hidden="true">
        <Info />
      </span>
      <div className="admin-notice__copy">
        <h2 id="pending-requests-notice-title" className="admin-notice__title">
          {pendingCount} {pendingCount === 1 ? 'demande en attente' : 'demandes en attente'} de traitement
        </h2>
        <p className="admin-notice__text">
          Examinez les informations fournies par les nouveaux utilisateurs et validez ou rejetez leur inscription.
        </p>
      </div>
    </section>
  )
}

export default PendingRequestsNotice
