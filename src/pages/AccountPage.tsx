import {
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { requestAccountDeletion } from '../api/account-deletion.api'
import { ApiError } from '../api/http'
import {
  changeCurrentUserPassword,
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '../api/profile.api'
import { useAuth } from '../auth/AuthContext'
import type { AuthRole } from '../auth/auth.types'
import AccountDeletionDialog from '../components/account/AccountDeletionDialog'
import AdminLayout from '../components/admin/AdminLayout'
import AdminPageHeader from '../components/admin/AdminPageHeader'
import ClientLayout from '../components/client/ClientLayout'
import type { UpdateProfileRequest, UserProfile } from '../types/profile'
import { hasValidPasswordByteLength } from '../validation/password'

type LoadStatus = 'loading' | 'ready' | 'error'
type Feedback = { kind: 'error' | 'success'; message: string } | null

interface ProfileFields {
  firstName: string
  lastName: string
  email: string
}

interface ProfileErrors {
  firstName?: string
  lastName?: string
  email?: string
}

interface PasswordErrors {
  currentPassword?: string
  newPassword?: string
  confirmation?: string
}

const emptyProfileFields: ProfileFields = {
  firstName: '',
  lastName: '',
  email: '',
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function profileFieldsFrom(profile: UserProfile): ProfileFields {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
  }
}

function getProfileLoadError(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return 'Votre session a expiré. Veuillez vous reconnecter.'
  }

  if (error instanceof ApiError && error.status >= 500) {
    return 'Le service est momentanément indisponible.'
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le service. Vérifiez votre connexion.'
  }

  return 'Impossible de charger les informations de votre compte.'
}

function getAccountDeletionError(error: unknown, role: AuthRole): string {
  if (error instanceof ApiError && error.status === 400) {
    return 'Vérifiez le format du mot de passe.'
  }

  if (error instanceof ApiError && error.status === 401) {
    return 'Le mot de passe est incorrect ou votre session a expiré.'
  }

  if (error instanceof ApiError && error.status === 409) {
    return role === 'admin'
      ? 'Le dernier administrateur actif ne peut pas supprimer son compte.'
      : 'L’état du compte a changé. Rechargez la page avant de réessayer.'
  }

  if (error instanceof ApiError && error.status >= 500) {
    return 'Le service est momentanément indisponible. Veuillez réessayer plus tard.'
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le service. Vérifiez votre connexion puis réessayez.'
  }

  return 'La demande de suppression a échoué. Veuillez réessayer.'
}

function AccountPage({ role }: { role: AuthRole }) {
  const navigate = useNavigate()
  const { accessToken, clearLocalSession, signOut } = useAuth()
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileFields, setProfileFields] = useState(emptyProfileFields)
  const [profileErrors, setProfileErrors] = useState<ProfileErrors>({})
  const [profileFeedback, setProfileFeedback] = useState<Feedback>(null)
  const [isProfileSubmitting, setIsProfileSubmitting] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({})
  const [passwordFeedback, setPasswordFeedback] = useState<Feedback>(null)
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] =
    useState(false)
  const [isDeletionDialogOpen, setIsDeletionDialogOpen] = useState(false)
  const [isDeletionSubmitting, setIsDeletionSubmitting] = useState(false)
  const [deletionError, setDeletionError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) {
      setLoadStatus('error')
      setLoadError('Votre session est indisponible. Veuillez vous reconnecter.')
      return
    }

    const controller = new AbortController()
    let active = true

    setLoadStatus('loading')
    setLoadError(null)

    void getCurrentUserProfile({ accessToken, signal: controller.signal })
      .then((loadedProfile) => {
        if (!active || controller.signal.aborted) {
          return
        }

        if (loadedProfile.role !== role) {
          throw new Error('Unexpected profile role')
        }

        setProfile(loadedProfile)
        setProfileFields(profileFieldsFrom(loadedProfile))
        setProfileErrors({})
        setProfileFeedback(null)
        setLoadStatus('ready')
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted || isAbortError(error)) {
          return
        }

        setLoadStatus('error')
        setLoadError(getProfileLoadError(error))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, reloadVersion, role])

  const normalizedProfileFields = useMemo<ProfileFields>(
    () => ({
      firstName: profileFields.firstName.trim(),
      lastName: profileFields.lastName.trim(),
      email: profileFields.email.trim().toLowerCase(),
    }),
    [profileFields],
  )

  const hasProfileChanges = Boolean(
    profile &&
    (normalizedProfileFields.firstName !== profile.firstName ||
      normalizedProfileFields.lastName !== profile.lastName ||
      normalizedProfileFields.email !== profile.email),
  )

  const updateProfileField = (field: keyof ProfileFields, value: string) => {
    setProfileFields((current) => ({ ...current, [field]: value }))
    setProfileErrors((current) => ({ ...current, [field]: undefined }))
    setProfileFeedback(null)
  }

  const resetProfileForm = () => {
    if (!profile) {
      return
    }

    setProfileFields(profileFieldsFrom(profile))
    setProfileErrors({})
    setProfileFeedback(null)
  }

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken || !profile || isProfileSubmitting) {
      return
    }

    const errors: ProfileErrors = {}

    if (!normalizedProfileFields.firstName) {
      errors.firstName = 'Le prénom est obligatoire.'
    } else if (normalizedProfileFields.firstName.length > 255) {
      errors.firstName = 'Le prénom ne peut pas dépasser 255 caractères.'
    }

    if (!normalizedProfileFields.lastName) {
      errors.lastName = 'Le nom est obligatoire.'
    } else if (normalizedProfileFields.lastName.length > 255) {
      errors.lastName = 'Le nom ne peut pas dépasser 255 caractères.'
    }

    if (
      !normalizedProfileFields.email ||
      !isValidEmail(normalizedProfileFields.email)
    ) {
      errors.email = 'Saisissez une adresse e-mail valide.'
    } else if (normalizedProfileFields.email.length > 254) {
      errors.email = 'L’adresse e-mail ne peut pas dépasser 254 caractères.'
    }

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors)
      setProfileFeedback(null)
      return
    }

    const changes: UpdateProfileRequest = {}

    if (normalizedProfileFields.firstName !== profile.firstName) {
      changes.first_name = normalizedProfileFields.firstName
    }

    if (normalizedProfileFields.lastName !== profile.lastName) {
      changes.last_name = normalizedProfileFields.lastName
    }

    if (normalizedProfileFields.email !== profile.email) {
      changes.email = normalizedProfileFields.email
    }

    if (Object.keys(changes).length === 0) {
      return
    }

    setProfileErrors({})
    setProfileFeedback(null)
    setIsProfileSubmitting(true)

    try {
      const updatedProfile = await updateCurrentUserProfile({
        accessToken,
        changes,
      })

      if (updatedProfile.role !== role) {
        throw new Error('Unexpected profile role')
      }

      setProfile(updatedProfile)
      setProfileFields(profileFieldsFrom(updatedProfile))
      setProfileFeedback({
        kind: 'success',
        message: 'Vos informations personnelles ont été mises à jour.',
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setProfileErrors({ email: 'Cette adresse e-mail est déjà utilisée.' })
      } else if (error instanceof ApiError && error.status === 400) {
        setProfileFeedback({
          kind: 'error',
          message:
            'Certaines informations sont invalides. Vérifiez le formulaire.',
        })
      } else if (error instanceof ApiError && error.status === 401) {
        setProfileFeedback({
          kind: 'error',
          message: 'Votre session a expiré. Veuillez vous reconnecter.',
        })
      } else if (error instanceof TypeError) {
        setProfileFeedback({
          kind: 'error',
          message:
            'Impossible de joindre le service. Vérifiez votre connexion.',
        })
      } else {
        setProfileFeedback({
          kind: 'error',
          message: 'La mise à jour a échoué. Veuillez réessayer.',
        })
      }
    } finally {
      setIsProfileSubmitting(false)
    }
  }

  const submitPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!accessToken || isPasswordSubmitting) {
      return
    }

    const errors: PasswordErrors = {}

    if (!currentPassword) {
      errors.currentPassword = 'Le mot de passe actuel est obligatoire.'
    } else if (!hasValidPasswordByteLength(currentPassword)) {
      errors.currentPassword =
        'Le mot de passe doit contenir entre 8 et 72 octets.'
    }

    if (!hasValidPasswordByteLength(newPassword)) {
      errors.newPassword =
        'Le nouveau mot de passe doit contenir entre 8 et 72 octets.'
    } else if (newPassword === currentPassword) {
      errors.newPassword =
        'Le nouveau mot de passe doit être différent de l’ancien.'
    }

    if (passwordConfirmation !== newPassword) {
      errors.confirmation = 'Les mots de passe ne correspondent pas.'
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors)
      setPasswordFeedback(null)
      return
    }

    setPasswordErrors({})
    setPasswordFeedback(null)
    setIsPasswordSubmitting(true)

    try {
      await changeCurrentUserPassword({
        accessToken,
        request: {
          current_password: currentPassword,
          new_password: newPassword,
        },
      })

      try {
        await signOut()
      } catch {
        // The password endpoint already revoked every server-side session.
      }

      navigate(role === 'admin' ? '/representative' : '/client', {
        replace: true,
        state: { passwordChanged: true },
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setPasswordErrors({
          currentPassword: 'Le mot de passe actuel est incorrect.',
        })
      } else if (error instanceof ApiError && error.status === 400) {
        setPasswordFeedback({
          kind: 'error',
          message:
            'Le nouveau mot de passe ne respecte pas les règles de sécurité.',
        })
      } else if (error instanceof TypeError) {
        setPasswordFeedback({
          kind: 'error',
          message:
            'Impossible de joindre le service. Vérifiez votre connexion.',
        })
      } else {
        setPasswordFeedback({
          kind: 'error',
          message:
            'Le changement du mot de passe a échoué. Veuillez réessayer.',
        })
      }

      setIsPasswordSubmitting(false)
    }
  }

  const clearPasswordError = (field: keyof PasswordErrors) => {
    setPasswordErrors((current) => ({ ...current, [field]: undefined }))
    setPasswordFeedback(null)
  }

  const closeDeletionDialog = () => {
    if (isDeletionSubmitting) {
      return
    }

    setIsDeletionDialogOpen(false)
    setDeletionError(null)
  }

  const submitAccountDeletion = async (password: string) => {
    if (!accessToken || !profile || isDeletionSubmitting) {
      return
    }

    setDeletionError(null)
    setIsDeletionSubmitting(true)

    try {
      const schedule = await requestAccountDeletion({
        accessToken,
        currentPassword: password,
      })
      const portal = role === 'admin' ? 'representative' : 'client'

      clearLocalSession()
      navigate(`/${portal}/account-deletion-requested`, {
        replace: true,
        state: {
          scheduledFor: schedule.scheduledFor,
          email: profile.email,
        },
      })
    } catch (error) {
      setDeletionError(getAccountDeletionError(error, role))
    } finally {
      setIsDeletionSubmitting(false)
    }
  }

  const content = (
    <div
      className="admin-page account-page"
      aria-labelledby="account-page-title"
    >
      <AdminPageHeader
        title="Mon compte"
        subtitle="Consultez et mettez à jour vos informations personnelles."
        titleId="account-page-title"
      />

      {loadStatus === 'loading' && (
        <section className="account-load-state" aria-live="polite">
          <LoaderCircle className="account-spinner" aria-hidden="true" />
          <p>Chargement de vos informations…</p>
        </section>
      )}

      {loadStatus === 'error' && (
        <section
          className="account-load-state account-load-state--error"
          role="alert"
        >
          <ShieldCheck aria-hidden="true" />
          <p>{loadError}</p>
          <button
            className="admin-button"
            type="button"
            onClick={() => setReloadVersion((version) => version + 1)}
          >
            <RefreshCw aria-hidden="true" />
            Réessayer
          </button>
        </section>
      )}

      {loadStatus === 'ready' && profile && (
        <div className="account-grid">
          <section
            className="account-card"
            aria-labelledby="personal-information-title"
          >
            <div className="account-card__header">
              <span className="account-card__icon" aria-hidden="true">
                <UserRound />
              </span>
              <div>
                <h2 id="personal-information-title">
                  Informations personnelles
                </h2>
                <p>Ces informations permettent d’identifier votre compte.</p>
              </div>
            </div>

            <form
              className="account-form"
              onSubmit={(event) => void submitProfile(event)}
              noValidate
            >
              <div className="account-form-grid">
                <div className="account-field">
                  <label htmlFor="account-first-name">Prénom</label>
                  <div className="account-input">
                    <UserRound aria-hidden="true" />
                    <input
                      id="account-first-name"
                      type="text"
                      autoComplete="given-name"
                      value={profileFields.firstName}
                      maxLength={255}
                      disabled={isProfileSubmitting}
                      aria-invalid={profileErrors.firstName ? true : undefined}
                      aria-describedby={
                        profileErrors.firstName
                          ? 'account-first-name-error'
                          : undefined
                      }
                      onChange={(event) =>
                        updateProfileField('firstName', event.target.value)
                      }
                    />
                  </div>
                  {profileErrors.firstName && (
                    <p
                      id="account-first-name-error"
                      className="account-field-error"
                      role="alert"
                    >
                      {profileErrors.firstName}
                    </p>
                  )}
                </div>

                <div className="account-field">
                  <label htmlFor="account-last-name">Nom</label>
                  <div className="account-input">
                    <UserRound aria-hidden="true" />
                    <input
                      id="account-last-name"
                      type="text"
                      autoComplete="family-name"
                      value={profileFields.lastName}
                      maxLength={255}
                      disabled={isProfileSubmitting}
                      aria-invalid={profileErrors.lastName ? true : undefined}
                      aria-describedby={
                        profileErrors.lastName
                          ? 'account-last-name-error'
                          : undefined
                      }
                      onChange={(event) =>
                        updateProfileField('lastName', event.target.value)
                      }
                    />
                  </div>
                  {profileErrors.lastName && (
                    <p
                      id="account-last-name-error"
                      className="account-field-error"
                      role="alert"
                    >
                      {profileErrors.lastName}
                    </p>
                  )}
                </div>

                <div className="account-field account-field--wide">
                  <label htmlFor="account-email">Adresse e-mail</label>
                  <div className="account-input">
                    <Mail aria-hidden="true" />
                    <input
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      value={profileFields.email}
                      maxLength={254}
                      disabled={isProfileSubmitting}
                      aria-invalid={profileErrors.email ? true : undefined}
                      aria-describedby={
                        profileErrors.email ? 'account-email-error' : undefined
                      }
                      onChange={(event) =>
                        updateProfileField('email', event.target.value)
                      }
                    />
                  </div>
                  {profileErrors.email && (
                    <p
                      id="account-email-error"
                      className="account-field-error"
                      role="alert"
                    >
                      {profileErrors.email}
                    </p>
                  )}
                </div>
              </div>

              {profileFeedback && (
                <p
                  className={`account-feedback account-feedback--${profileFeedback.kind}`}
                  role={profileFeedback.kind === 'error' ? 'alert' : 'status'}
                >
                  {profileFeedback.message}
                </p>
              )}

              <div className="account-actions">
                <button
                  className="account-button account-button--secondary"
                  type="button"
                  disabled={!hasProfileChanges || isProfileSubmitting}
                  onClick={resetProfileForm}
                >
                  <RotateCcw aria-hidden="true" />
                  Annuler
                </button>
                <button
                  className="account-button account-button--primary"
                  type="submit"
                  disabled={!hasProfileChanges || isProfileSubmitting}
                >
                  {isProfileSubmitting ? (
                    <LoaderCircle
                      className="account-spinner"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  {isProfileSubmitting ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </section>

          <section
            className="account-card"
            aria-labelledby="account-security-title"
          >
            <div className="account-card__header">
              <span className="account-card__icon" aria-hidden="true">
                <ShieldCheck />
              </span>
              <div>
                <h2 id="account-security-title">Sécurité</h2>
                <p>
                  Choisissez un nouveau mot de passe pour protéger votre compte.
                </p>
              </div>
            </div>

            <form
              className="account-form"
              onSubmit={(event) => void submitPassword(event)}
              noValidate
            >
              <div className="account-field">
                <label htmlFor="account-current-password">
                  Mot de passe actuel
                </label>
                <div className="account-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="account-current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    disabled={isPasswordSubmitting}
                    aria-invalid={
                      passwordErrors.currentPassword ? true : undefined
                    }
                    aria-describedby={
                      passwordErrors.currentPassword
                        ? 'account-current-password-error'
                        : undefined
                    }
                    onChange={(event) => {
                      setCurrentPassword(event.target.value)
                      clearPasswordError('currentPassword')
                    }}
                  />
                  <button
                    className="account-password-toggle"
                    type="button"
                    aria-label={
                      showCurrentPassword
                        ? 'Masquer le mot de passe actuel'
                        : 'Afficher le mot de passe actuel'
                    }
                    disabled={isPasswordSubmitting}
                    onClick={() =>
                      setShowCurrentPassword((visible) => !visible)
                    }
                  >
                    {showCurrentPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {passwordErrors.currentPassword && (
                  <p
                    id="account-current-password-error"
                    className="account-field-error"
                    role="alert"
                  >
                    {passwordErrors.currentPassword}
                  </p>
                )}
              </div>

              <div className="account-field">
                <label htmlFor="account-new-password">
                  Nouveau mot de passe
                </label>
                <div className="account-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="account-new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    disabled={isPasswordSubmitting}
                    aria-invalid={passwordErrors.newPassword ? true : undefined}
                    aria-describedby={
                      passwordErrors.newPassword
                        ? 'account-new-password-error'
                        : undefined
                    }
                    onChange={(event) => {
                      setNewPassword(event.target.value)
                      clearPasswordError('newPassword')
                    }}
                  />
                  <button
                    className="account-password-toggle"
                    type="button"
                    aria-label={
                      showNewPassword
                        ? 'Masquer le nouveau mot de passe'
                        : 'Afficher le nouveau mot de passe'
                    }
                    disabled={isPasswordSubmitting}
                    onClick={() => setShowNewPassword((visible) => !visible)}
                  >
                    {showNewPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {passwordErrors.newPassword && (
                  <p
                    id="account-new-password-error"
                    className="account-field-error"
                    role="alert"
                  >
                    {passwordErrors.newPassword}
                  </p>
                )}
              </div>

              <div className="account-field">
                <label htmlFor="account-password-confirmation">
                  Confirmer le nouveau mot de passe
                </label>
                <div className="account-input">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="account-password-confirmation"
                    type={showPasswordConfirmation ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    disabled={isPasswordSubmitting}
                    aria-invalid={
                      passwordErrors.confirmation ? true : undefined
                    }
                    aria-describedby={
                      passwordErrors.confirmation
                        ? 'account-password-confirmation-error'
                        : undefined
                    }
                    onChange={(event) => {
                      setPasswordConfirmation(event.target.value)
                      clearPasswordError('confirmation')
                    }}
                  />
                  <button
                    className="account-password-toggle"
                    type="button"
                    aria-label={
                      showPasswordConfirmation
                        ? 'Masquer la confirmation'
                        : 'Afficher la confirmation'
                    }
                    disabled={isPasswordSubmitting}
                    onClick={() =>
                      setShowPasswordConfirmation((visible) => !visible)
                    }
                  >
                    {showPasswordConfirmation ? <EyeOff /> : <Eye />}
                  </button>
                </div>
                {passwordErrors.confirmation && (
                  <p
                    id="account-password-confirmation-error"
                    className="account-field-error"
                    role="alert"
                  >
                    {passwordErrors.confirmation}
                  </p>
                )}
              </div>

              <p className="account-security-note">
                Toutes vos sessions seront fermées après cette modification.
              </p>

              {passwordFeedback && (
                <p
                  className={`account-feedback account-feedback--${passwordFeedback.kind}`}
                  role="alert"
                >
                  {passwordFeedback.message}
                </p>
              )}

              <div className="account-actions account-actions--single">
                <button
                  className="account-button account-button--primary"
                  type="submit"
                  disabled={isPasswordSubmitting}
                >
                  {isPasswordSubmitting ? (
                    <LoaderCircle
                      className="account-spinner"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldCheck aria-hidden="true" />
                  )}
                  {isPasswordSubmitting
                    ? 'Modification…'
                    : 'Changer le mot de passe'}
                </button>
              </div>
            </form>
          </section>

          <section
            className="account-card account-card--danger"
            aria-labelledby="account-deletion-title"
          >
            <div className="account-card__header">
              <span
                className="account-card__icon account-card__icon--danger"
                aria-hidden="true"
              >
                <Trash2 />
              </span>
              <div>
                <h2 id="account-deletion-title">Zone sensible</h2>
                <p>
                  La suppression verrouille immédiatement votre compte. Vos
                  données personnelles seront ensuite supprimées ou anonymisées
                  à la fin du délai de rétractation.
                </p>
              </div>
            </div>
            <div className="account-danger-content">
              <p>
                Vos photos et personnalisations seront supprimées. Les éléments
                nécessaires au suivi des commandes seront conservés sans vos
                informations personnelles.
              </p>
              <button
                className="account-button account-button--danger"
                type="button"
                onClick={() => {
                  setDeletionError(null)
                  setIsDeletionDialogOpen(true)
                }}
              >
                <Trash2 aria-hidden="true" />
                Supprimer mon compte
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )

  const page =
    role === 'admin' ? (
      <AdminLayout>{content}</AdminLayout>
    ) : (
      <ClientLayout>{content}</ClientLayout>
    )

  return (
    <>
      {page}
      {isDeletionDialogOpen && (
        <AccountDeletionDialog
          isProcessing={isDeletionSubmitting}
          errorMessage={deletionError}
          onCancel={closeDeletionDialog}
          onClearError={() => setDeletionError(null)}
          onConfirm={(password) => void submitAccountDeletion(password)}
        />
      )}
    </>
  )
}

export default AccountPage
