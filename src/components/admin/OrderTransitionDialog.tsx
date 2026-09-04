import { useEffect, useId, useRef } from 'react'
import type { MouseEvent, PointerEvent, SyntheticEvent } from 'react'
import { Check, LoaderCircle, TriangleAlert, X } from 'lucide-react'
import type { AdminOrderDecisionStatus } from '../../api/orders.api'
import type { AdminOrderSummary } from '../../types/order'

type ConfirmedOrderStatus = Extract<AdminOrderDecisionStatus, 'active' | 'inactive'>

interface OrderTransitionDialogProps {
  order: AdminOrderSummary
  targetStatus: ConfirmedOrderStatus
  isProcessing: boolean
  onCancel: () => void
  onConfirm: () => void
}

const orderDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function OrderTransitionDialog({
  order,
  targetStatus,
  isProcessing,
  onCancel,
  onConfirm,
}: OrderTransitionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()
  const fullName = `${order.client.firstName} ${order.client.lastName}`
  const isCompletion = targetStatus === 'active'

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
    const focusFrame = window.requestAnimationFrame(() => cancelButtonRef.current?.focus())
    return () => window.cancelAnimationFrame(focusFrame)
  }, [])

  const requestClose = () => {
    if (!isProcessing) {
      onCancel()
    }
  }

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    requestClose()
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
      requestClose()
    }
  }

  const actionName = isCompletion ? 'finalisation' : 'annulation'

  return (
    <dialog
      ref={dialogRef}
      className={`admin-decision-dialog admin-decision-dialog--${isCompletion ? 'success' : 'danger'}`}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      onPointerCancel={() => { pointerDownOnBackdropRef.current = false }}
      onClick={handleBackdropClick}
    >
      <div className="admin-decision-dialog__surface">
        <button
          className="admin-decision-dialog__close"
          type="button"
          aria-label="Fermer la confirmation"
          disabled={isProcessing}
          onClick={requestClose}
        >
          <X aria-hidden="true" />
        </button>

        <span className="admin-decision-dialog__icon" aria-hidden="true">
          {isCompletion ? <Check /> : <TriangleAlert />}
        </span>
        <p className="admin-decision-dialog__eyebrow">Confirmation requise</p>
        <h2 id={titleId} className="admin-decision-dialog__title">
          {isCompletion ? 'Terminer cette commande ?' : 'Annuler cette commande ?'}
        </h2>
        <p id={descriptionId} className="admin-decision-dialog__description">
          Vous êtes sur le point de {isCompletion ? 'terminer' : 'annuler'} la commande de{' '}
          <strong>{fullName}</strong>, passée le{' '}
          <strong>{orderDateFormatter.format(new Date(order.createdAt))}</strong>.
          {isCompletion
            ? ' Elle sera définitivement marquée comme terminée.'
            : ' Cette action terminera définitivement son traitement.'}
        </p>
        <p className="admin-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {isProcessing ? `${isCompletion ? 'Finalisation' : 'Annulation'} de la commande en cours.` : ''}
        </p>

        <div className="admin-decision-dialog__actions" aria-busy={isProcessing}>
          <button
            ref={cancelButtonRef}
            className="admin-decision-dialog__button admin-decision-dialog__button--secondary"
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
          >
            Retour
          </button>
          <button
            className={`admin-decision-dialog__button admin-decision-dialog__button--${isCompletion ? 'primary' : 'danger'}`}
            type="button"
            aria-disabled={isProcessing}
            onClick={() => {
              if (!isProcessing) {
                onConfirm()
              }
            }}
          >
            {isProcessing && (
              <LoaderCircle className="admin-decision-dialog__spinner" aria-hidden="true" />
            )}
            <span>{isProcessing ? `${isCompletion ? 'Finalisation' : 'Annulation'} en cours…` : `Confirmer la ${actionName}`}</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default OrderTransitionDialog
