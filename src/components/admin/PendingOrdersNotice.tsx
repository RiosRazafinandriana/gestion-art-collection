import { Info } from 'lucide-react'

interface PendingOrdersNoticeProps {
  pendingCount: number
}

function PendingOrdersNotice({ pendingCount }: PendingOrdersNoticeProps) {
  const label = pendingCount === 1 ? 'commande' : 'commandes'

  return (
    <section className="admin-order-notice" aria-labelledby="pending-orders-notice-title">
      <span className="admin-order-notice__icon" aria-hidden="true">
        <Info />
      </span>
      <div className="admin-order-notice__copy">
        <h2 id="pending-orders-notice-title" className="admin-order-notice__title">
          {pendingCount} {label} en attente de validation
        </h2>
        <p className="admin-order-notice__text">
          Vérifiez les informations des commandes et validez-les pour démarrer leur traitement.
        </p>
      </div>
    </section>
  )
}

export default PendingOrdersNotice
