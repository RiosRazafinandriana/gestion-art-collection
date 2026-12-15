import {
  CircleX,
  ImageOff,
  LoaderCircle,
  Package,
  RotateCcw,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type {
  MouseEvent,
  PointerEvent,
  SyntheticEvent,
} from 'react'
import { formatAriary } from '../../formatters'
import type {
  ClientOrderDetail,
  ClientOrderSummary,
  OrderStatus,
} from '../../types/order'

interface ClientOrderDetailsDialogProps {
  order: ClientOrderSummary
  detail: ClientOrderDetail | null
  isLoading: boolean
  errorMessage?: string | null
  onRetry: () => void
  onClose: () => void
  onCancelOrder: (order: ClientOrderDetail) => void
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

function ClientOrderDetailsDialog({
  order,
  detail,
  isLoading,
  errorMessage,
  onRetry,
  onClose,
  onCancelOrder,
}: ClientOrderDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const [hasImageError, setHasImageError] = useState(false)
  const titleId = useId()
  const descriptionId = useId()
  const displayedStatus = detail?.status ?? order.status
  const canCancel = detail?.status === 'pending' || detail?.status === 'in_progress'
  const showImage = detail?.product.imageUrl !== null
    && detail?.product.imageUrl !== undefined
    && !hasImageError

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (!dialog.open) {
      dialog.showModal()
    }

    const previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousBodyOverflow

      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  useEffect(() => {
    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(focusFrame)
  }, [])

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    onClose()
  }

  const isOutsideDialog = (
    dialog: HTMLDialogElement,
    clientX: number,
    clientY: number,
  ): boolean => {
    const bounds = dialog.getBoundingClientRect()

    return (
      clientX < bounds.left
      || clientX > bounds.right
      || clientY < bounds.top
      || clientY > bounds.bottom
    )
  }

  const handleBackdropPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pointerDownOnBackdropRef.current = event.target === event.currentTarget
      && isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    const startedOnBackdrop = pointerDownOnBackdropRef.current
    pointerDownOnBackdropRef.current = false

    if (
      startedOnBackdrop
      && event.target === event.currentTarget
      && isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
    ) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-details-dialog client-order-details-dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      onPointerCancel={() => { pointerDownOnBackdropRef.current = false }}
      onClick={handleBackdropClick}
    >
      <div className="admin-details-dialog__surface">
        <button
          ref={closeButtonRef}
          className="admin-details-dialog__close"
          type="button"
          aria-label="Fermer le détail de la commande"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>

        <header className="admin-details-dialog__header">
          <span className="admin-details-dialog__icon" aria-hidden="true">
            <Package />
          </span>
          <div className="admin-details-dialog__heading">
            <p className="admin-details-dialog__eyebrow">Détail de la commande</p>
            <div className="admin-details-dialog__title-row">
              <h2 id={titleId} className="admin-details-dialog__title">
                {detail?.product.name ?? order.product.name}
              </h2>
              <span className={`admin-order-status admin-order-status--${displayedStatus}`}>
                <span className="admin-order-status__dot" aria-hidden="true" />
                {orderStatusLabels[displayedStatus]}
              </span>
            </div>
            <p id={descriptionId} className="admin-details-dialog__description">
              Consultez les informations du produit et le suivi de cette commande.
            </p>
          </div>
        </header>

        <div className="admin-details-dialog__body">
          {isLoading ? (
            <div className="client-order-details-dialog__state" aria-busy="true">
              <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
              <p>Chargement des détails…</p>
            </div>
          ) : errorMessage || !detail ? (
            <div className="client-order-details-dialog__state" role="alert">
              <TriangleAlert aria-hidden="true" />
              <p>{errorMessage ?? 'Le détail de cette commande est indisponible.'}</p>
              <button className="admin-button" type="button" onClick={onRetry}>
                <RotateCcw aria-hidden="true" />
                Réessayer
              </button>
            </div>
          ) : (
            <>
              <section
                className="admin-details-section client-order-details-dialog__product"
                aria-labelledby="client-order-detail-product-title"
              >
                <div className="client-order-details-dialog__visual">
                  {showImage ? (
                    <img
                      src={detail.product.imageUrl ?? undefined}
                      alt=""
                      onError={() => setHasImageError(true)}
                    />
                  ) : (
                    <span aria-hidden="true"><ImageOff /></span>
                  )}
                </div>
                <div>
                  <h3 id="client-order-detail-product-title">Produit</h3>
                  <dl className="admin-details-grid">
                    <div className="admin-details-field">
                      <dt>Nom</dt>
                      <dd>{detail.product.name}</dd>
                    </div>
                    <div className="admin-details-field">
                      <dt>Prix</dt>
                      <dd>{formatAriary(detail.product.price)}</dd>
                    </div>
                    <div className="admin-details-field admin-details-field--wide">
                      <dt>Description</dt>
                      <dd>{detail.product.description?.trim() || 'Aucune description disponible.'}</dd>
                    </div>
                  </dl>
                </div>
              </section>

              <section className="admin-details-section" aria-labelledby="client-order-detail-tracking-title">
                <h3 id="client-order-detail-tracking-title">Suivi</h3>
                <dl className="admin-details-grid">
                  <div className="admin-details-field">
                    <dt>Date de commande</dt>
                    <dd>
                      <time dateTime={detail.createdAt}>
                        {orderDateFormatter.format(new Date(detail.createdAt))}
                      </time>
                    </dd>
                  </div>
                  <div className="admin-details-field">
                    <dt>Dernière mise à jour</dt>
                    <dd>
                      {detail.updatedAt ? (
                        <time dateTime={detail.updatedAt}>
                          {orderDateFormatter.format(new Date(detail.updatedAt))}
                        </time>
                      ) : 'Aucune mise à jour'}
                    </dd>
                  </div>
                </dl>
              </section>
            </>
          )}
        </div>

        <footer className="admin-details-dialog__footer client-order-details-dialog__footer">
          <button
            className="admin-details-dialog__button"
            type="button"
            onClick={onClose}
          >
            Fermer
          </button>
          {canCancel && detail && (
            <button
              className="admin-details-dialog__button client-order-details-dialog__cancel"
              type="button"
              onClick={() => onCancelOrder(detail)}
            >
              <CircleX aria-hidden="true" />
              Annuler la commande
            </button>
          )}
        </footer>
      </div>
    </dialog>
  )
}

export default ClientOrderDetailsDialog
