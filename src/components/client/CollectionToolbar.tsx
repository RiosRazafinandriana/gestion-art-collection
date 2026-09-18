import { Search } from 'lucide-react'
import BusinessSelect from '../business/BusinessSelect'
import type { CollectionSortOrder } from '../../api/collection.api'

interface CollectionToolbarProps {
  query: string
  sortOrder: CollectionSortOrder
  onQueryChange: (query: string) => void
  onSortOrderChange: (sortOrder: CollectionSortOrder) => void
  formLabel?: string
  searchLabel?: string
  searchPlaceholder?: string
  sortLabel?: string
}

const sortOptions = [
  { value: 'desc', label: 'Ajoutés récemment' },
  { value: 'asc', label: 'Ajoutés anciennement' },
] as const

function CollectionToolbar({
  query,
  sortOrder,
  onQueryChange,
  onSortOrderChange,
  formLabel = 'Filtrer la collection',
  searchLabel = 'Rechercher un produit dans ma collection',
  searchPlaceholder = 'Rechercher un produit dans ma collection…',
  sortLabel = 'Trier les produits',
}: CollectionToolbarProps) {
  return (
    <form
      className="client-collection-toolbar"
      aria-label={formLabel}
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="admin-filter-field">
        <label className="admin-visually-hidden" htmlFor="client-collection-search">
          {searchLabel}
        </label>
        <div className="admin-input-control">
          <Search aria-hidden="true" />
          <input
            id="client-collection-search"
            type="search"
            value={query}
            maxLength={160}
            placeholder={searchPlaceholder}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>

      <div className="admin-filter-field">
        <span id="client-collection-sort-label" className="admin-visually-hidden">
          {sortLabel}
        </span>
        <BusinessSelect
          id="client-collection-sort"
          labelId="client-collection-sort-label"
          value={sortOrder}
          options={sortOptions}
          onChange={onSortOrderChange}
        />
      </div>
    </form>
  )
}

export default CollectionToolbar
