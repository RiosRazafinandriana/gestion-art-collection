import {
  ImageOff,
  LoaderCircle,
  PackageOpen,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CollectionInstance } from '../../types/collection'
import ClientPaginationFooter from './ClientPaginationFooter'

interface CollectionInstancesResultsProps {
  instances: readonly CollectionInstance[]
  total: number
  currentPage: number
  totalPages: number
  pageSize: number
  isLoading: boolean
  hasError: boolean
  hasSearch: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  onRetry: () => void
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function CollectionInstanceCard({ instance }: { instance: CollectionInstance }) {
  const [failedImageUrls, setFailedImageUrls] = useState<ReadonlySet<string>>(new Set())
  const customImageUrl = instance.images[0]?.url ?? null
  const candidateImageUrls = [customImageUrl, instance.product.imageUrl]
    .filter((url): url is string => url !== null)
    .filter((url, index, urls) => urls.indexOf(url) === index)
  const imageUrl = candidateImageUrls.find((url) => !failedImageUrls.has(url))
  const displayName = instance.customName ?? instance.product.name

  return (
    <Link
      className="client-collection-card client-collection-card--link client-collection-card--instance"
      to={`/client/collection/${encodeURIComponent(instance.product.id)}/${encodeURIComponent(instance.id)}`}
      aria-label={`Consulter ${displayName}`}
    >
      <article>
        <div className="client-collection-card__visual">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              onError={() => setFailedImageUrls((currentUrls) => (
                new Set(currentUrls).add(imageUrl)
              ))}
            />
          ) : (
            <span className="client-collection-card__image-fallback" aria-hidden="true">
              <ImageOff />
            </span>
          )}
        </div>
        <div className="client-collection-card__body">
          <h2>{displayName}</h2>
          <p>
            Ajouté le{' '}
            <time dateTime={instance.createdAt}>
              {dateFormatter.format(new Date(instance.createdAt))}
            </time>
          </p>
        </div>
      </article>
    </Link>
  )
}

function CollectionInstancesResults({
  instances,
  total,
  currentPage,
  totalPages,
  pageSize,
  isLoading,
  hasError,
  hasSearch,
  onPageChange,
  onPageSizeChange,
  onRetry,
}: CollectionInstancesResultsProps) {
  const instanceLabel = total > 1 ? 'exemplaires' : 'exemplaire'

  return (
    <section className="client-collection-results" aria-busy={isLoading}>
      <p className="client-collection-summary" aria-live="polite">
        {isLoading
          ? 'Chargement des exemplaires…'
          : hasError
            ? 'Les exemplaires n’ont pas pu être chargés.'
            : `${total} ${instanceLabel} dans ce groupe`}
      </p>

      {isLoading ? (
        <div className="client-collection-state">
          <LoaderCircle className="client-collection-state__spinner" aria-hidden="true" />
          <h2>Chargement en cours</h2>
          <p>Nous récupérons les exemplaires de ce produit.</p>
        </div>
      ) : hasError ? (
        <div className="client-collection-state" role="alert">
          <TriangleAlert aria-hidden="true" />
          <h2>Chargement impossible</h2>
          <p>Les exemplaires de ce produit n’ont pas pu être récupérés.</p>
          <button className="admin-button" type="button" onClick={onRetry}>
            Réessayer
          </button>
        </div>
      ) : instances.length > 0 ? (
        <div className="client-collection-grid">
          {instances.map((instance) => (
            <CollectionInstanceCard key={instance.id} instance={instance} />
          ))}
        </div>
      ) : (
        <div className="client-collection-state">
          {hasSearch ? <SearchX aria-hidden="true" /> : <PackageOpen aria-hidden="true" />}
          <h2>{hasSearch ? 'Aucun nom personnalisé trouvé' : 'Aucun exemplaire disponible'}</h2>
          <p>
            {hasSearch
              ? 'Aucun nom personnalisé ne correspond à votre recherche.'
              : 'Ce groupe ne contient aucun exemplaire actif.'}
          </p>
        </div>
      )}

      {!isLoading && !hasError && total > 0 && (
        <ClientPaginationFooter
          total={total}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          singularLabel="exemplaire"
          pluralLabel="exemplaires"
          pageSizeLabel="Exemplaires par page"
          paginationLabel="Pagination des exemplaires"
          controlId="client-collection-instances-page-size"
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </section>
  )
}

export default CollectionInstancesResults
