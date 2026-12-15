import { Package } from 'lucide-react'
import { formatAriary } from '../../formatters'
import type { AdminOrderSummary, OrderStatus } from '../../types/order'
import AdminDetailsDialog from './AdminDetailsDialog'

interface OrderDetailsDialogProps {
  order: AdminOrderSummary
  onClose: () => void
}

const orderDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: 'À valider',
  in_progress: 'En cours',
  active: 'Terminée',
  cancelled: 'Annulée',
}

function OrderDetailsDialog({ order, onClose }: OrderDetailsDialogProps) {
  const fullName = `${order.client.firstName} ${order.client.lastName}`

  return (
    <AdminDetailsDialog
      eyebrow="Détail de la commande"
      title={`Commande de ${fullName}`}
      description="Consultez le produit, le client et les informations de suivi de cette commande."
      icon={<Package />}
      status={(
        <span className={`admin-order-status admin-order-status--${order.status}`}>
          <span className="admin-order-status__dot" aria-hidden="true" />
          {orderStatusLabels[order.status]}
        </span>
      )}
      onClose={onClose}
    >
      <section className="admin-details-section" aria-labelledby="order-product-title">
        <h3 id="order-product-title">Produit</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Nom du produit</dt>
            <dd>{order.product.name}</dd>
          </div>
          <div className="admin-details-field">
            <dt>Prix</dt>
            <dd>{formatAriary(order.product.price)}</dd>
          </div>
        </dl>
      </section>

      <section className="admin-details-section" aria-labelledby="order-client-title">
        <h3 id="order-client-title">Client</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Nom complet</dt>
            <dd>{fullName}</dd>
          </div>
          <div className="admin-details-field">
            <dt>Adresse e-mail</dt>
            <dd>{order.client.email}</dd>
          </div>
        </dl>
      </section>

      <section className="admin-details-section" aria-labelledby="order-tracking-title">
        <h3 id="order-tracking-title">Suivi</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field admin-details-field--wide">
            <dt>Date de commande</dt>
            <dd>
              <time dateTime={order.createdAt}>
                {orderDateFormatter.format(new Date(order.createdAt))}
              </time>
            </dd>
          </div>
        </dl>
      </section>
    </AdminDetailsDialog>
  )
}

export default OrderDetailsDialog
