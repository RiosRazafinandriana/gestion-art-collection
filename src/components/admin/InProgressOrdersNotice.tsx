import { RefreshCw } from 'lucide-react'

interface InProgressOrdersNoticeProps {
  inProgressCount: number
}

function InProgressOrdersNotice({ inProgressCount }: InProgressOrdersNoticeProps) {
  const label = inProgressCount === 1 ? 'commande' : 'commandes'

  return (
    <section
      className="admin-order-notice admin-order-notice--in-progress"
      aria-labelledby="in-progress-orders-notice-title"
    >
      <span className="admin-order-notice__icon" aria-hidden="true">
        <RefreshCw />
      </span>
      <div className="admin-order-notice__copy">
        <h2 id="in-progress-orders-notice-title" className="admin-order-notice__title">
          {inProgressCount} {label} en cours de traitement
        </h2>
        <p className="admin-order-notice__text">
          Terminez les commandes traitées ou annulez celles qui ne peuvent pas aboutir.
        </p>
      </div>
    </section>
  )
}

export default InProgressOrdersNotice
