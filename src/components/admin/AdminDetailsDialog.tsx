import { useEffect, useId, useRef } from 'react'
import type {
  MouseEvent,
  PointerEvent,
  ReactNode,
  SyntheticEvent,
} from 'react'
import { X } from 'lucide-react'

interface AdminDetailsDialogProps {
  eyebrow: string
  title: string
  description: string
  icon: ReactNode
  status: ReactNode
  children: ReactNode
  onClose: () => void
}

function AdminDetailsDialog({
  eyebrow,
  title,
  description,
  icon,
  status,
  children,
  onClose,
}: AdminDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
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
      className="admin-details-dialog"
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
          className="admin-details-dialog__close"
          type="button"
          aria-label="Fermer la fenêtre de détails"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>

        <header className="admin-details-dialog__header">
          <span className="admin-details-dialog__icon" aria-hidden="true">
            {icon}
          </span>
          <div className="admin-details-dialog__heading">
            <p className="admin-details-dialog__eyebrow">{eyebrow}</p>
            <div className="admin-details-dialog__title-row">
              <h2 id={titleId} className="admin-details-dialog__title">{title}</h2>
              {status}
            </div>
            <p id={descriptionId} className="admin-details-dialog__description">
              {description}
            </p>
          </div>
        </header>

        <div className="admin-details-dialog__body">
          {children}
        </div>

        <footer className="admin-details-dialog__footer">
          <button
            ref={closeButtonRef}
            className="admin-details-dialog__button"
            type="button"
            onClick={onClose}
          >
            Fermer
          </button>
        </footer>
      </div>
    </dialog>
  )
}

export default AdminDetailsDialog
