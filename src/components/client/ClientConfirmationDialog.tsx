import { LoaderCircle, TriangleAlert, X } from 'lucide-react'
import { useEffect, useId, useRef, type MouseEvent, type PointerEvent, type ReactNode, type SyntheticEvent } from 'react'

interface ClientConfirmationDialogProps {
  title: string
  description: ReactNode
  confirmLabel: string
  progressLabel: string
  isProcessing: boolean
  errorMessage?: string | null
  onCancel: () => void
  onConfirm: () => void
}

function ClientConfirmationDialog({
  title,
  description,
  confirmLabel,
  progressLabel,
  isProcessing,
  errorMessage,
  onCancel,
  onConfirm,
}: ClientConfirmationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()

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

  useEffect(() => {
    if (!errorMessage) {
      return
    }

    const focusFrame = window.requestAnimationFrame(() => errorRef.current?.focus())
    return () => window.cancelAnimationFrame(focusFrame)
  }, [errorMessage])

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

  return (
    <dialog
      ref={dialogRef}
      className="admin-decision-dialog admin-decision-dialog--danger"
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
          <TriangleAlert />
        </span>
        <p className="admin-decision-dialog__eyebrow">Confirmation requise</p>
        <h2 id={titleId} className="admin-decision-dialog__title">{title}</h2>
        <p id={descriptionId} className="admin-decision-dialog__description">
          {description}
        </p>

        {errorMessage && (
          <p
            ref={errorRef}
            className="admin-decision-feedback admin-decision-feedback--error client-instance-dialog__error"
            role="alert"
            tabIndex={-1}
          >
            {errorMessage}
          </p>
        )}

        <p className="admin-visually-hidden" role="status" aria-live="polite">
          {isProcessing ? `${progressLabel} en cours.` : ''}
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
            className="admin-decision-dialog__button admin-decision-dialog__button--danger"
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
            <span>{isProcessing ? `${progressLabel}…` : confirmLabel}</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default ClientConfirmationDialog
