import {
  ArrowLeft,
  ImageOff,
  Images,
  LoaderCircle,
  Plus,
  Trash2,
  TriangleAlert,
  ZoomIn,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ALLOWED_COLLECTION_IMAGE_TYPES,
  MAX_COLLECTION_IMAGES_PER_UPLOAD,
  MAX_COLLECTION_IMAGE_SIZE_BYTES,
  addCollectionInstanceImages,
  deleteCollectionInstanceImage,
  getCollectionInstance,
  removeCollectionInstance,
} from '../api/collection.api'
import { ApiError } from '../api/http'
import { useAuth } from '../auth/AuthContext'
import ClientConfirmationDialog from '../components/client/ClientConfirmationDialog'
import ClientLayout from '../components/client/ClientLayout'
import ImagePreviewDialog from '../components/client/ImagePreviewDialog'
import type {
  CollectionInstanceDetail,
  CollectionInstanceImage,
} from '../types/collection'

type DetailLoadStatus = 'loading' | 'ready' | 'error' | 'not-found'

interface ActionFeedback {
  kind: 'error' | 'success'
  message: string
}

interface PreviewImage {
  url: string
  alt: string
  title: string
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function actionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return 'Cet élément ou cette photo n’est plus disponible.'
    }

    if (error.status === 409) {
      return 'Cet élément a été modifié et l’action ne peut plus être effectuée.'
    }

    if (error.status === 413) {
      return 'Au moins une photo dépasse la taille maximale autorisée.'
    }

    if (error.status === 415) {
      return 'Le format de l’une des photos n’est pas pris en charge.'
    }
  }

  return fallback
}

function selectedFilesError(files: readonly File[]): string | null {
  if (files.length > MAX_COLLECTION_IMAGES_PER_UPLOAD) {
    return `Vous pouvez ajouter au maximum ${MAX_COLLECTION_IMAGES_PER_UPLOAD} photos à la fois.`
  }

  if (files.some((file) => !ALLOWED_COLLECTION_IMAGE_TYPES.some((type) => type === file.type))) {
    return 'Seuls les formats JPEG, PNG et WebP sont acceptés.'
  }

  if (files.some((file) => file.size > MAX_COLLECTION_IMAGE_SIZE_BYTES)) {
    return 'Chaque photo doit peser au maximum 10 Mo.'
  }

  return null
}

function sortImages(images: readonly CollectionInstanceImage[]): CollectionInstanceImage[] {
  return [...images].sort((left, right) => {
    const dateComparison = Date.parse(right.createdAt) - Date.parse(left.createdAt)
    return dateComparison || right.id.localeCompare(left.id)
  })
}

function ClientCollectionInstancePage() {
  const { productId, instanceId } = useParams<{
    productId: string
    instanceId: string
  }>()
  const navigate = useNavigate()
  const { accessToken } = useAuth()
  const [status, setStatus] = useState<DetailLoadStatus>('loading')
  const [instance, setInstance] = useState<CollectionInstanceDetail | null>(null)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [productImageFailed, setProductImageFailed] = useState(false)
  const [failedPhotoIds, setFailedPhotoIds] = useState<ReadonlySet<string>>(new Set())
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [imageToDelete, setImageToDelete] = useState<CollectionInstanceImage | null>(null)
  const [isDeletingImage, setIsDeletingImage] = useState(false)
  const [showRemoveDialog, setShowRemoveDialog] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<PreviewImage | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const feedbackRef = useRef<HTMLParagraphElement>(null)
  const photosHeadingRef = useRef<HTMLHeadingElement>(null)
  const imageDeleteTriggerRef = useRef<HTMLButtonElement | null>(null)
  const removeTriggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!accessToken || !instanceId) {
      setInstance(null)
      setStatus('error')
      return
    }

    const controller = new AbortController()
    let active = true

    setStatus('loading')
    setInstance(null)
    setFeedback(null)

    void getCollectionInstance({
      accessToken,
      instanceId,
      signal: controller.signal,
    })
      .then((response) => {
        if (!active || controller.signal.aborted) {
          return
        }

        setInstance(response)
        setProductImageFailed(false)
        setFailedPhotoIds(new Set())
        setStatus('ready')
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted || isAbortError(error)) {
          return
        }

        setStatus(error instanceof ApiError && error.status === 404 ? 'not-found' : 'error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, instanceId, reloadVersion])

  useEffect(() => {
    if (feedback?.kind !== 'error') {
      return
    }

    const focusFrame = window.requestAnimationFrame(() => feedbackRef.current?.focus())
    return () => window.cancelAnimationFrame(focusFrame)
  }, [feedback])

  const backProductId = instance?.product.id ?? productId
  const backPath = backProductId
    ? `/client/collection/${encodeURIComponent(backProductId)}`
    : '/client/collection'
  const displayName = instance
    ? instance.customName ?? instance.product.name
    : 'Détail de l’élément'
  const isMutating = isUploading || isDeletingImage || isRemoving

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''

    if (!accessToken || !instanceId || files.length === 0 || isMutating) {
      return
    }

    const validationError = selectedFilesError(files)

    if (validationError) {
      setFeedback({ kind: 'error', message: validationError })
      return
    }

    setIsUploading(true)
    setFeedback(null)

    try {
      const result = await addCollectionInstanceImages({
        accessToken,
        instanceId,
        files,
      })

      setInstance((currentInstance) => currentInstance && ({
        ...currentInstance,
        images: sortImages([...result.images, ...currentInstance.images]),
      }))
      setFeedback({
        kind: 'success',
        message: result.images.length > 1
          ? `${result.images.length} photos ont été ajoutées.`
          : 'La photo a été ajoutée.',
      })
    } catch (error) {
      setFeedback({
        kind: 'error',
        message: actionErrorMessage(error, 'Les photos n’ont pas pu être ajoutées.'),
      })
    } finally {
      setIsUploading(false)
    }
  }

  const requestImageDeletion = (
    image: CollectionInstanceImage,
    trigger: HTMLButtonElement,
  ) => {
    if (isMutating) {
      return
    }

    setDialogError(null)
    imageDeleteTriggerRef.current = trigger
    setImageToDelete(image)
  }

  const cancelImageDeletion = () => {
    setImageToDelete(null)
    setDialogError(null)
    window.requestAnimationFrame(() => imageDeleteTriggerRef.current?.focus())
  }

  const confirmImageDeletion = async () => {
    if (!accessToken || !instanceId || !imageToDelete || isDeletingImage) {
      return
    }

    setIsDeletingImage(true)
    setDialogError(null)

    try {
      await deleteCollectionInstanceImage({
        accessToken,
        instanceId,
        imageId: imageToDelete.id,
      })

      setInstance((currentInstance) => currentInstance && ({
        ...currentInstance,
        images: currentInstance.images.filter((image) => image.id !== imageToDelete.id),
      }))
      setImageToDelete(null)
      imageDeleteTriggerRef.current = null
      setFeedback({ kind: 'success', message: 'La photo a été supprimée.' })
      window.requestAnimationFrame(() => photosHeadingRef.current?.focus())
    } catch (error) {
      setDialogError(actionErrorMessage(error, 'La photo n’a pas pu être supprimée.'))
    } finally {
      setIsDeletingImage(false)
    }
  }

  const openRemoveDialog = (trigger: HTMLButtonElement) => {
    if (isMutating) {
      return
    }

    setDialogError(null)
    removeTriggerRef.current = trigger
    setShowRemoveDialog(true)
  }

  const cancelRemoval = () => {
    setShowRemoveDialog(false)
    setDialogError(null)
    window.requestAnimationFrame(() => removeTriggerRef.current?.focus())
  }

  const confirmRemoval = async () => {
    if (!accessToken || !instanceId || isRemoving) {
      return
    }

    setIsRemoving(true)
    setDialogError(null)

    try {
      await removeCollectionInstance({ accessToken, instanceId })
      navigate('/client/collection', { replace: true })
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        navigate('/client/collection', { replace: true })
        return
      }

      setDialogError(actionErrorMessage(error, 'L’élément n’a pas pu être retiré de votre collection.'))
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <ClientLayout>
      <div className="admin-page client-instance-page" aria-labelledby="client-instance-title">
        <Link className="client-collection-back" to={backPath}>
          <ArrowLeft aria-hidden="true" />
          <span>Retour aux exemplaires</span>
        </Link>

        {status === 'loading' ? (
          <section className="client-collection-state" aria-busy="true">
            <LoaderCircle className="client-collection-state__spinner" aria-hidden="true" />
            <h1 id="client-instance-title">Chargement en cours</h1>
            <p>Nous récupérons les informations de cet élément.</p>
          </section>
        ) : status === 'not-found' ? (
          <section className="client-collection-state">
            <ImageOff aria-hidden="true" />
            <h1 id="client-instance-title">Élément indisponible</h1>
            <p>Cet élément n’existe pas ou ne fait plus partie de votre collection.</p>
            <Link className="admin-button" to="/client/collection">Retour à ma collection</Link>
          </section>
        ) : status === 'error' || !instance ? (
          <section className="client-collection-state" role="alert">
            <TriangleAlert aria-hidden="true" />
            <h1 id="client-instance-title">Chargement impossible</h1>
            <p>Les informations de cet élément n’ont pas pu être récupérées.</p>
            <button
              className="admin-button"
              type="button"
              onClick={() => setReloadVersion((version) => version + 1)}
            >
              Réessayer
            </button>
          </section>
        ) : (
          <>
            <header className="client-instance-header">
              <h1 id="client-instance-title">{displayName}</h1>
              <p>
                Ajouté le{' '}
                <time dateTime={instance.createdAt}>
                  {dateFormatter.format(new Date(instance.createdAt))}
                </time>
              </p>
            </header>

            {feedback && (
              <p
                ref={feedbackRef}
                className={`client-instance-feedback client-instance-feedback--${feedback.kind}`}
                role={feedback.kind === 'error' ? 'alert' : 'status'}
                tabIndex={feedback.kind === 'error' ? -1 : undefined}
              >
                {feedback.message}
              </p>
            )}

            <div className="client-instance-overview">
              <div className="client-instance-visual">
                {instance.product.imageUrl && !productImageFailed ? (
                  <button
                    className="client-instance-preview-trigger client-instance-preview-trigger--product"
                    type="button"
                    aria-label={`Agrandir l’image de ${displayName}`}
                    onClick={() => setPreviewImage({
                      url: instance.product.imageUrl as string,
                      alt: `Image de ${displayName}`,
                      title: `Aperçu de l’image de ${displayName}`,
                    })}
                  >
                    <img
                      src={instance.product.imageUrl}
                      alt=""
                      onError={() => setProductImageFailed(true)}
                    />
                    <span className="client-instance-preview-trigger__hint" aria-hidden="true">
                      <ZoomIn />
                      <span>Agrandir</span>
                    </span>
                  </button>
                ) : (
                  <span className="client-instance-image-fallback" aria-hidden="true">
                    <ImageOff />
                  </span>
                )}
              </div>

              <section className="client-instance-information" aria-labelledby="client-instance-information-title">
                <h2 id="client-instance-information-title">Informations générales</h2>
                <dl>
                  <div>
                    <dt>Nom de l’élément</dt>
                    <dd>{displayName}</dd>
                  </div>
                  <div>
                    <dt>Date d’ajout</dt>
                    <dd>
                      <time dateTime={instance.createdAt}>
                        {dateFormatter.format(new Date(instance.createdAt))}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>Description</dt>
                    <dd>{instance.product.description?.trim() || 'Aucune description disponible.'}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <section className="client-instance-photos" aria-labelledby="client-instance-photos-title">
              <div className="client-instance-section-header">
                <div>
                  <h2 id="client-instance-photos-title" ref={photosHeadingRef} tabIndex={-1}>
                    Mes photos
                  </h2>
                  <p>Ajoutez vos propres photos pour personnaliser cet élément de votre collection.</p>
                </div>
                <button
                  className="client-instance-button client-instance-button--gold"
                  type="button"
                  disabled={isMutating}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {isUploading ? <LoaderCircle className="client-instance-spinner" aria-hidden="true" /> : <Plus aria-hidden="true" />}
                  <span>{isUploading ? 'Ajout en cours…' : 'Ajouter des photos'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  className="admin-visually-hidden"
                  type="file"
                  accept={ALLOWED_COLLECTION_IMAGE_TYPES.join(',')}
                  multiple
                  disabled={isMutating}
                  onChange={(event) => void handleFileSelection(event)}
                />
              </div>

              {instance.images.length > 0 ? (
                <div className="client-instance-photo-grid">
                  {instance.images.map((image, index) => (
                    <article className="client-instance-photo" key={image.id}>
                      {!failedPhotoIds.has(image.id) ? (
                        <button
                          className="client-instance-preview-trigger client-instance-preview-trigger--photo"
                          type="button"
                          aria-label={`Agrandir la photo personnalisée ${index + 1} de ${displayName}`}
                          onClick={() => setPreviewImage({
                            url: image.url,
                            alt: `Photo personnalisée ${index + 1} de ${displayName}`,
                            title: `Aperçu de la photo personnalisée ${index + 1}`,
                          })}
                        >
                          <img
                            src={image.url}
                            alt=""
                            loading="lazy"
                            onError={() => setFailedPhotoIds((currentIds) => (
                              new Set(currentIds).add(image.id)
                            ))}
                          />
                          <span className="client-instance-preview-trigger__hint" aria-hidden="true">
                            <ZoomIn />
                            <span>Agrandir</span>
                          </span>
                        </button>
                      ) : (
                        <span className="client-instance-image-fallback" aria-hidden="true">
                          <ImageOff />
                        </span>
                      )}
                      <button
                        className="client-instance-photo__delete"
                        type="button"
                        aria-label={`Supprimer la photo ${index + 1}`}
                        title="Supprimer cette photo"
                        disabled={isMutating}
                        onClick={(event) => requestImageDeletion(image, event.currentTarget)}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </article>
                  ))}
                  <button
                    className="client-instance-photo-add"
                    type="button"
                    disabled={isMutating}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Plus aria-hidden="true" />
                    <span>Ajouter des photos</span>
                  </button>
                </div>
              ) : (
                <button
                  className="client-instance-photos-empty"
                  type="button"
                  disabled={isMutating}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Images aria-hidden="true" />
                  <strong>Ajoutez vos premières photos</strong>
                  <span>JPEG, PNG ou WebP · 10 Mo maximum par photo</span>
                </button>
              )}
            </section>

            <section className="client-instance-removal" aria-labelledby="client-instance-removal-title">
              <span className="client-instance-removal__icon" aria-hidden="true">
                <Trash2 />
              </span>
              <div>
                <h2 id="client-instance-removal-title">Retirer de ma collection</h2>
                <p>Cet élément ne sera plus visible dans votre collection. Cette action est irréversible.</p>
              </div>
              <button
                className="client-instance-button client-instance-button--danger"
                type="button"
                disabled={isMutating}
                onClick={(event) => openRemoveDialog(event.currentTarget)}
              >
                Retirer de ma collection
              </button>
            </section>
          </>
        )}
      </div>

      {imageToDelete && (
        <ClientConfirmationDialog
          title="Supprimer cette photo ?"
          description="Cette photo sera définitivement retirée de cet élément."
          confirmLabel="Supprimer la photo"
          progressLabel="Suppression"
          isProcessing={isDeletingImage}
          errorMessage={dialogError}
          onCancel={cancelImageDeletion}
          onConfirm={() => void confirmImageDeletion()}
        />
      )}

      {showRemoveDialog && (
        <ClientConfirmationDialog
          title="Retirer cet élément ?"
          description={<>L’élément <strong>{displayName}</strong> ne sera plus visible dans votre collection.</>}
          confirmLabel="Retirer de ma collection"
          progressLabel="Retrait"
          isProcessing={isRemoving}
          errorMessage={dialogError}
          onCancel={cancelRemoval}
          onConfirm={() => void confirmRemoval()}
        />
      )}

      {previewImage && (
        <ImagePreviewDialog
          imageUrl={previewImage.url}
          imageAlt={previewImage.alt}
          title={previewImage.title}
          onClose={() => setPreviewImage(null)}
        />
      )}
    </ClientLayout>
  )
}

export default ClientCollectionInstancePage
