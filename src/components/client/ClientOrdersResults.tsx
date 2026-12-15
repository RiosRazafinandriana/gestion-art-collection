import {
  CircleX,
  Eye,
  ImageOff,
  LoaderCircle,
  PackageOpen,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { formatAriary } from '../../formatters'
import type { ClientOrderSummary, OrderStatus } from '../../types/order'
import ClientPaginationFooter from './ClientPaginationFooter'

interface ClientOrdersResultsProps {
  orders: readonly ClientOrderSummary[]
  total: number
  currentPage: number
  totalPages: number
  pageSize: number
  isLoading: boolean
  hasError: boolean
  hasSearch: boolean
  cancellingOrderId?: string
  isCancellationPending: boolean
  onCancel: (order: ClientOrderSummary, trigger: HTMLButtonElement) => void
  onViewDetails: (order: ClientOrderSummary, trigger: HTMLButtonElement) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  onRetry: () => void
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

function ClientOrderCard({
  order,
  cancellingOrderId,
  isCancellationPending,
  onCancel,
  onViewDetails,
}: {
  order: ClientOrderSummary
  cancellingOrderId?: string
  isCancellationPending: boolean
  onCancel: (order: ClientOrderSummary, trigger: HTMLButtonElement) => void
  onViewDetails: (order: ClientOrderSummary, trigger: HTMLButtonElement) => void
}) {
  const [hasImageError, setHasImageError] = useState(false)
  const showImage = order.product.imageUrl !== null && !hasImageError
  const canCancel = order.status === 'pending' || order.status === 'in_progress'
  const isCancelling = cancellingOrderId === order.id

  return (
    <article className="client-order-card">
      <div className="client-order-card__visual">
        {showImage ? (
          <img
            src={order.product.imageUrl ?? undefined}
            alt=""
            loading="lazy"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <span className="client-order-card__image-fallback" aria-hidden="true">
            <ImageOff />
          </span>
        )}
      </div>

      <div className="client-order-card__content">
        <h2>{order.product.name}</h2>
        <p className="client-order-card__price">{formatAriary(order.product.price)}</p>
        <p className="client-order-card__date">
          Commandée le{' '}
          <time dateTime={order.createdAt}>
            {orderDateFormatter.format(new Date(order.createdAt))}
          </time>
        </p>
      </div>

      <span className={`admin-order-status admin-order-status--${order.status}`}>
        <span className="admin-order-status__dot" aria-hidden="true" />
        {orderStatusLabels[order.status]}
      </span>

      <div className="client-order-card__actions">
        <button
          className="admin-action-button admin-action-button--details client-order-card__details"
          type="button"
          disabled={isCancellationPending}
          onClick={(event) => onViewDetails(order, event.currentTarget)}
        >
          <Eye aria-hidden="true" />
          <span>Voir les détails</span>
        </button>
        {canCancel && (
          <button
            className="admin-action-button admin-action-button--reject client-order-card__cancel"
            type="button"
            disabled={isCancellationPending}
            onClick={(event) => onCancel(order, event.currentTarget)}
          >
            {isCancelling ? (
              <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
            ) : (
              <CircleX aria-hidden="true" />
            )}
            <span>{isCancelling ? 'Annulation…' : 'Annuler la commande'}</span>
          </button>
        )}
      </div>
    </article>
  )
}

function ClientOrdersResults({
  orders,
  total,
  currentPage,
  totalPages,
  pageSize,
  isLoading,
  hasError,
  hasSearch,
  cancellingOrderId,
  isCancellationPending,
  onCancel,
  onViewDetails,
  onPageChange,
  onPageSizeChange,
  onRetry,
}: ClientOrdersResultsProps) {
  const orderLabel = total === 1 ? 'commande' : 'commandes'

  return (
    <section className="client-orders-results" aria-busy={isLoading}>
      <p className="client-orders-summary" aria-live="polite">
        {isLoading
          ? 'Chargement de vos commandes…'
          : hasError
            ? 'Vos commandes n’ont pas pu être chargées.'
            : `${total} ${orderLabel}`}
      </p>

      {isLoading ? (
        <div className="client-collection-state">
          <LoaderCircle className="client-collection-state__spinner" aria-hidden="true" />
          <h2>Chargement en cours</h2>
          <p>Nous récupérons vos commandes.</p>
        </div>
      ) : hasError ? (
        <div className="client-collection-state" role="alert">
          <TriangleAlert aria-hidden="true" />
          <h2>Chargement impossible</h2>
          <p>Vos commandes n’ont pas pu être récupérées. Veuillez réessayer.</p>
          <button className="admin-button" type="button" onClick={onRetry}>
            Réessayer
          </button>
        </div>
      ) : orders.length > 0 ? (
        <div className="client-orders-list">
          {orders.map((order) => (
            <ClientOrderCard
              key={order.id}
              order={order}
              cancellingOrderId={cancellingOrderId}
              isCancellationPending={isCancellationPending}
              onCancel={onCancel}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      ) : (
        <div className="client-collection-state">
          {hasSearch ? <SearchX aria-hidden="true" /> : <PackageOpen aria-hidden="true" />}
          <h2>{hasSearch ? 'Aucune commande trouvée' : 'Aucune commande'}</h2>
          <p>
            {hasSearch
              ? 'Aucun produit ne correspond à votre recherche.'
              : 'Les commandes correspondant à ce statut apparaîtront ici.'}
          </p>
        </div>
      )}

      {!isLoading && !hasError && total > 0 && (
        <ClientPaginationFooter
          total={total}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          singularLabel="commande"
          pluralLabel="commandes"
          pageSizeLabel="Commandes par page"
          paginationLabel="Pagination des commandes"
          controlId="client-orders-page-size"
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </section>
  )
}

export default ClientOrdersResults
