import { RotateCcw, Search } from 'lucide-react'
import type { OrdersSortOrder } from '../../api/orders.api'
import BusinessSelect from '../business/BusinessSelect'

interface ClientOrdersToolbarProps {
  query: string
  sortOrder: OrdersSortOrder
  disabled?: boolean
  onQueryChange: (query: string) => void
  onSortOrderChange: (sortOrder: OrdersSortOrder) => void
  onReset: () => void
}

const sortOptions = [
  { value: 'desc', label: 'Plus récentes' },
  { value: 'asc', label: 'Plus anciennes' },
] as const

function ClientOrdersToolbar({
  query,
  sortOrder,
  disabled = false,
  onQueryChange,
  onSortOrderChange,
  onReset,
}: ClientOrdersToolbarProps) {
  return (
    <form
      className="client-orders-toolbar"
      aria-label="Filtrer mes commandes"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="admin-filter-field">
        <label className="admin-visually-hidden" htmlFor="client-orders-search">
          Rechercher une commande par nom de produit
        </label>
        <div className="admin-input-control">
          <Search aria-hidden="true" />
          <input
            id="client-orders-search"
            type="search"
            value={query}
            maxLength={160}
            placeholder="Rechercher un produit…"
            disabled={disabled}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>

      <div className="admin-filter-field">
        <span id="client-orders-sort-label" className="admin-visually-hidden">
          Trier les commandes
        </span>
        <BusinessSelect
          id="client-orders-sort"
          labelId="client-orders-sort-label"
          value={sortOrder}
          options={sortOptions}
          disabled={disabled}
          onChange={onSortOrderChange}
        />
      </div>

      <button
        className="admin-button admin-button--reset"
        type="button"
        disabled={disabled}
        onClick={onReset}
      >
        <RotateCcw aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>
    </form>
  )
}

export default ClientOrdersToolbar
