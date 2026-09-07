import { useEffect, useId, useRef } from 'react'
import type { MouseEvent, PointerEvent, SyntheticEvent } from 'react'
import { Check, LoaderCircle, TriangleAlert, X } from 'lucide-react'
import type { RegistrationDecisionStatus } from '../../api/users.api'

export type AdminDecisionDialogProps =
  | {
      kind: 'confirm-rejection' | 'confirm-approval'
      fullName: string
      isProcessing: boolean
      onCancel: () => void
      onConfirm: () => void
    }
  | {
      kind: 'success'
      fullName: string
      status: RegistrationDecisionStatus
      onClose: () => void
    }

function AdminDecisionDialog(props: AdminDecisionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()
  const isConfirmation = props.kind !== 'success'
  const isProcessing = isConfirmation && props.isProcessing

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
      if (props.kind !== 'success') {
        cancelButtonRef.current?.focus()
      } else {
        closeButtonRef.current?.focus()
      }
    })

    return () => window.cancelAnimationFrame(focusFrame)
  }, [props.kind])

  const requestClose = () => {
    if (isProcessing) {
      return
    }

    if (props.kind !== 'success') {
      props.onCancel()
    } else {
      props.onClose()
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
  ) => {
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

  if (isConfirmation) {
    const isApproval = props.kind === 'confirm-approval'

    return (
      <dialog
        ref={dialogRef}
        className={`admin-decision-dialog admin-decision-dialog--${isApproval ? 'success' : 'danger'}`}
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
            {isApproval ? <Check /> : <TriangleAlert />}
          </span>
          <p className="admin-decision-dialog__eyebrow">Confirmation requise</p>
          <h2 id={titleId} className="admin-decision-dialog__title">
            {isApproval ? 'Valider cette demande d’inscription ?' : 'Refuser cette demande ?'}
          </h2>
          <p id={descriptionId} className="admin-decision-dialog__description">
            Vous êtes sur le point de {isApproval ? 'valider' : 'refuser'} la demande d’inscription de{' '}
            <strong>{props.fullName}</strong>.{' '}
            {isApproval ? 'Son compte deviendra actif.' : 'Cette demande sera retirée de la liste.'}
          </p>
          <p className="admin-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
            {isProcessing ? `${isApproval ? 'Validation' : 'Refus'} de la demande en cours.` : ''}
          </p>

          <div className="admin-decision-dialog__actions" aria-busy={isProcessing}>
            <button
              ref={cancelButtonRef}
              className="admin-decision-dialog__button admin-decision-dialog__button--secondary"
              type="button"
              disabled={isProcessing}
              onClick={props.onCancel}
            >
              Retour
            </button>
            <button
              className={`admin-decision-dialog__button admin-decision-dialog__button--${isApproval ? 'primary' : 'danger'}`}
              type="button"
              aria-disabled={isProcessing}
              onClick={() => {
                if (!isProcessing) {
                  props.onConfirm()
                }
              }}
            >
              {isProcessing && (
                <LoaderCircle className="admin-decision-dialog__spinner" aria-hidden="true" />
              )}
              <span>{isProcessing
                ? `${isApproval ? 'Validation' : 'Refus'} en cours…`
                : isApproval ? 'Confirmer la validation' : 'Confirmer le refus'}</span>
            </button>
          </div>
        </div>
      </dialog>
    )
  }

  const isApproval = props.status === 'active'

  return (
    <dialog
      ref={dialogRef}
      className="admin-decision-dialog admin-decision-dialog--success"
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
          aria-label="Fermer le message"
          onClick={props.onClose}
        >
          <X aria-hidden="true" />
        </button>

        <span className="admin-decision-dialog__icon" aria-hidden="true">
          <Check />
        </span>
        <p className="admin-decision-dialog__eyebrow">Action terminée</p>
        <h2 id={titleId} className="admin-decision-dialog__title">
          Demande {isApproval ? 'validée' : 'refusée'}
        </h2>
        <p id={descriptionId} className="admin-decision-dialog__description">
          La demande d’inscription de <strong>{props.fullName}</strong> a bien été{' '}
          {isApproval ? 'validée' : 'refusée'}.
        </p>

        <div className="admin-decision-dialog__actions admin-decision-dialog__actions--centered">
          <button
            ref={closeButtonRef}
            className="admin-decision-dialog__button admin-decision-dialog__button--primary"
            type="button"
            onClick={props.onClose}
          >
            Fermer
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default AdminDecisionDialog
