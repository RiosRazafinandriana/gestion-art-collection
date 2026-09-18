import {
  ImageOff,
  LoaderCircle,
  PackageOpen,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CollectionProductGroup } from '../../types/collection'
import ClientPaginationFooter from './ClientPaginationFooter'

interface CollectionResultsProps {
  groups: readonly CollectionProductGroup[]
  totalGroups: number
  totalItems: number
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

function CollectionCard({ group }: { group: CollectionProductGroup }) {
  const [hasImageError, setHasImageError] = useState(false)
  const showImage = group.product.imageUrl !== null && !hasImageError

  return (
    <Link
      className="client-collection-card client-collection-card--link"
      to={`/client/collection/${encodeURIComponent(group.product.id)}`}
      aria-label={`Voir les ${group.quantity} exemplaires de ${group.product.name}`}
    >
      <article>
        <div className="client-collection-card__visual">
          {showImage ? (
            <img
              src={group.product.imageUrl ?? undefined}
              alt=""
              loading="lazy"
              onError={() => setHasImageError(true)}
            />
          ) : (
            <span className="client-collection-card__image-fallback" aria-hidden="true">
              <ImageOff />
            </span>
          )}
        </div>
        <div className="client-collection-card__body">
          <h2>{group.product.name} <span>×{group.quantity}</span></h2>
          <p>
            Dernier ajout le{' '}
            <time dateTime={group.latestAddedAt}>
              {dateFormatter.format(new Date(group.latestAddedAt))}
            </time>
          </p>
        </div>
      </article>
    </Link>
  )
}

function CollectionResults({
  groups,
  totalGroups,
  totalItems,
  currentPage,
  totalPages,
  pageSize,
  isLoading,
  hasError,
  hasSearch,
  onPageChange,
  onPageSizeChange,
  onRetry,
}: CollectionResultsProps) {
  const itemLabel = totalItems > 1 ? 'éléments' : 'élément'
  const groupLabel = totalGroups > 1 ? 'types de produits' : 'type de produit'

  return (
    <section className="client-collection-results" aria-busy={isLoading}>
      <p className="client-collection-summary" aria-live="polite">
        {isLoading
          ? 'Chargement de votre collection…'
          : hasError
            ? 'La collection n’a pas pu être chargée.'
            : `${totalItems} ${itemLabel} dans votre collection · ${totalGroups} ${groupLabel}`}
      </p>

      {isLoading ? (
        <div className="client-collection-state">
          <LoaderCircle className="client-collection-state__spinner" aria-hidden="true" />
          <h2>Chargement en cours</h2>
          <p>Nous récupérons les produits de votre collection.</p>
        </div>
      ) : hasError ? (
        <div className="client-collection-state" role="alert">
          <TriangleAlert aria-hidden="true" />
          <h2>Chargement impossible</h2>
          <p>Votre collection n’a pas pu être récupérée. Veuillez réessayer.</p>
          <button className="admin-button" type="button" onClick={onRetry}>
            Réessayer
          </button>
        </div>
      ) : groups.length > 0 ? (
        <div className="client-collection-grid">
          {groups.map((group) => (
            <CollectionCard key={group.product.id} group={group} />
          ))}
        </div>
      ) : (
        <div className="client-collection-state">
          {hasSearch ? <SearchX aria-hidden="true" /> : <PackageOpen aria-hidden="true" />}
          <h2>{hasSearch ? 'Aucun produit trouvé' : 'Votre collection est vide'}</h2>
          <p>
            {hasSearch
              ? 'Aucun produit ne correspond à votre recherche.'
              : 'Les produits disponibles apparaîtront ici.'}
          </p>
        </div>
      )}

      {!isLoading && !hasError && totalGroups > 0 && (
        <ClientPaginationFooter
          total={totalGroups}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          singularLabel="type de produit"
          pluralLabel="types de produits"
          pageSizeLabel="Produits par page"
          paginationLabel="Pagination de la collection"
          controlId="client-collection-page-size"
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </section>
  )
}

export default CollectionResults
