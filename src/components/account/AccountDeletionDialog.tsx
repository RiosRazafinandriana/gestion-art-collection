import {
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type PointerEvent,
  type SyntheticEvent,
} from 'react'
import { hasValidPasswordByteLength } from '../../validation/password'

interface AccountDeletionDialogProps {
  isProcessing: boolean
  errorMessage: string | null
  onCancel: () => void
  onClearError: () => void
  onConfirm: (currentPassword: string) => void
}

function AccountDeletionDialog({
  isProcessing,
  errorMessage,
  onCancel,
  onClearError,
  onConfirm,
}: AccountDeletionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const pointerDownOnBackdropRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()
  const [currentPassword, setCurrentPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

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
    const focusFrame = window.requestAnimationFrame(() =>
      cancelButtonRef.current?.focus(),
    )
    return () => window.cancelAnimationFrame(focusFrame)
  }, [])

  useEffect(() => {
    if (!errorMessage) {
      return
    }

    const focusFrame = window.requestAnimationFrame(() =>
      errorRef.current?.focus(),
    )
    return () => window.cancelAnimationFrame(focusFrame)
  }, [errorMessage])

  const requestClose = () => {
    if (!isProcessing) {
      onCancel()
    }
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isProcessing) {
      return
    }

    if (!hasValidPasswordByteLength(currentPassword)) {
      setPasswordError('Le mot de passe doit contenir entre 8 et 72 octets.')
      return
    }

    setPasswordError(null)
    onConfirm(currentPassword)
  }

  const isOutsideDialog = (
    dialog: HTMLDialogElement,
    clientX: number,
    clientY: number,
  ): boolean => {
    const bounds = dialog.getBoundingClientRect()

    return (
      clientX < bounds.left ||
      clientX > bounds.right ||
      clientY < bounds.top ||
      clientY > bounds.bottom
    )
  }

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault()
    requestClose()
  }

  const handleBackdropPointerDown = (
    event: PointerEvent<HTMLDialogElement>,
  ) => {
    pointerDownOnBackdropRef.current =
      event.target === event.currentTarget &&
      isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
  }

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    const startedOnBackdrop = pointerDownOnBackdropRef.current
    pointerDownOnBackdropRef.current = false

    if (
      startedOnBackdrop &&
      event.target === event.currentTarget &&
      isOutsideDialog(event.currentTarget, event.clientX, event.clientY)
    ) {
      requestClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="admin-decision-dialog admin-decision-dialog--danger account-deletion-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onPointerDown={handleBackdropPointerDown}
      onPointerCancel={() => {
        pointerDownOnBackdropRef.current = false
      }}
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
        <p className="admin-decision-dialog__eyebrow">Action sensible</p>
        <h2 id={titleId} className="admin-decision-dialog__title">
          Programmer la suppression du compte ?
        </h2>
        <p id={descriptionId} className="admin-decision-dialog__description">
          Votre compte sera immédiatement inaccessible. Vous pourrez encore
          annuler la demande pendant le délai de rétractation.
        </p>

        <form className="account-deletion-dialog__form" onSubmit={submit}>
          <label htmlFor="account-deletion-password">
            Confirmez avec votre mot de passe actuel
          </label>
          <div className="account-input">
            <LockKeyhole aria-hidden="true" />
            <input
              id="account-deletion-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              disabled={isProcessing}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={
                passwordError ? 'account-deletion-password-error' : undefined
              }
              onChange={(event) => {
                setCurrentPassword(event.target.value)
                setPasswordError(null)
                onClearError()
              }}
            />
            <button
              className="account-password-toggle"
              type="button"
              aria-label={
                showPassword
                  ? 'Masquer le mot de passe actuel'
                  : 'Afficher le mot de passe actuel'
              }
              disabled={isProcessing}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {passwordError && (
            <p
              id="account-deletion-password-error"
              className="account-field-error"
              role="alert"
            >
              {passwordError}
            </p>
          )}

          {errorMessage && (
            <p
              ref={errorRef}
              className="admin-decision-feedback admin-decision-feedback--error account-deletion-dialog__error"
              role="alert"
              tabIndex={-1}
            >
              {errorMessage}
            </p>
          )}

          <p className="admin-visually-hidden" role="status" aria-live="polite">
            {isProcessing ? 'Programmation de la suppression en cours.' : ''}
          </p>

          <div
            className="admin-decision-dialog__actions"
            aria-busy={isProcessing}
          >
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
              type="submit"
              disabled={isProcessing}
            >
              {isProcessing && (
                <LoaderCircle
                  className="admin-decision-dialog__spinner"
                  aria-hidden="true"
                />
              )}
              <span>
                {isProcessing ? 'Programmation…' : 'Supprimer mon compte'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}

export default AccountDeletionDialog
