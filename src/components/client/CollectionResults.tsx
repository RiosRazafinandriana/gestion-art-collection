import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  LoaderCircle,
  PackageOpen,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import type { CollectionProductGroup } from '../../types/collection'
import BusinessSelect from '../business/BusinessSelect'

type PaginationItem = number | `ellipsis-${number}`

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

const pageSizeOptions = [
  { value: '8', label: '8' },
  { value: '12', label: '12' },
  { value: '24', label: '24' },
] as const

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function getPaginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])

  if (currentPage <= 4) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  }

  if (currentPage >= totalPages - 3) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
    pages.add(totalPages - 3)
  }

  const sortedPages = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right)
  const items: PaginationItem[] = []

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1]

    if (previousPage !== undefined && page - previousPage > 1) {
      items.push(`ellipsis-${previousPage}`)
    }

    items.push(page)
  })

  return items
}

function CollectionCard({ group }: { group: CollectionProductGroup }) {
  const [hasImageError, setHasImageError] = useState(false)
  const showImage = group.product.imageUrl !== null && !hasImageError

  return (
    <article className="client-collection-card">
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
  const paginationItems = getPaginationItems(currentPage, totalPages)
  const firstVisibleGroup = totalGroups === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const lastVisibleGroup = Math.min(currentPage * pageSize, totalGroups)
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
        <footer className="client-collection-footer">
          <p>
            Affichage {firstVisibleGroup} à {lastVisibleGroup} sur {totalGroups} {groupLabel}
          </p>

          <nav className="admin-pagination" aria-label="Pagination de la collection">
            <button
              className="admin-pagination__button"
              type="button"
              aria-label="Page précédente"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            {paginationItems.map((item) => typeof item === 'number' ? (
              <button
                key={item}
                className={`admin-pagination__button ${item === currentPage ? 'admin-pagination__button--active' : ''}`}
                type="button"
                aria-current={item === currentPage ? 'page' : undefined}
                aria-label={`Page ${item}`}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            ) : (
              <span key={item} className="admin-pagination__ellipsis" aria-hidden="true">…</span>
            ))}
            <button
              className="admin-pagination__button"
              type="button"
              aria-label="Page suivante"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </nav>

          <div className="admin-page-size">
            <span id="client-collection-page-size-label">Produits par page</span>
            <BusinessSelect
              id="client-collection-page-size"
              labelId="client-collection-page-size-label"
              value={String(pageSize) as '8' | '12' | '24'}
              options={pageSizeOptions}
              placement="top"
              onChange={(value) => onPageSizeChange(Number(value))}
            />
          </div>
        </footer>
      )}
    </section>
  )
}

export default CollectionResults
