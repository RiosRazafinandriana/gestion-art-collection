import { ImageOff, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
} from 'react'

interface ImagePreviewDialogProps {
  imageUrl: string
  imageAlt: string
  title: string
  onClose: () => void
}

function ImagePreviewDialog({
  imageUrl,
  imageAlt,
  title,
  onClose,
}: ImagePreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const [hasImageError, setHasImageError] = useState(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    returnFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null

    if (!dialog.open) {
      dialog.showModal()
    }

    const previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus())

    return () => {
      window.cancelAnimationFrame(focusFrame)
      document.body.style.overflow = previousBodyOverflow

      if (dialog.open) {
        dialog.close()
      }

      const returnFocusElement = returnFocusRef.current
      window.requestAnimationFrame(() => {
        if (returnFocusElement?.isConnected) {
          returnFocusElement.focus()
        }
      })
    }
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
      className="client-image-preview"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      onPointerCancel={() => { pointerDownOnBackdropRef.current = false }}
      onClick={handleBackdropClick}
    >
      <div className="client-image-preview__surface">
        <h2 id={titleId} className="admin-visually-hidden">{title}</h2>
        <button
          ref={closeButtonRef}
          className="client-image-preview__close"
          type="button"
          aria-label="Fermer l’aperçu de l’image"
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>

        {hasImageError ? (
          <div className="client-image-preview__error" role="alert">
            <ImageOff aria-hidden="true" />
            <p>L’image ne peut pas être affichée.</p>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={imageAlt}
            onError={() => setHasImageError(true)}
          />
        )}
      </div>
    </dialog>
  )
}

export default ImagePreviewDialog
