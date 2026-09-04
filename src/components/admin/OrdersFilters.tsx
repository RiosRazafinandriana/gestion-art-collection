import { ChevronDown, RotateCcw, Search } from 'lucide-react'
import type { OrdersTab } from './OrderTabs'

interface OrdersFiltersProps {
  query: string
  status: OrdersTab
  isStatusFixed: boolean
  onQueryChange: (query: string) => void
  onStatusChange: (status: OrdersTab) => void
  onReset: () => void
}

function OrdersFilters({
  query,
  status,
  isStatusFixed,
  onQueryChange,
  onStatusChange,
  onReset,
}: OrdersFiltersProps) {
  return (
    <form
      className={`admin-filters admin-order-filters ${isStatusFixed ? 'admin-order-filters--fixed-status' : ''}`}
      aria-label="Filtrer les commandes"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="admin-filter-field">
        <label className="admin-visually-hidden" htmlFor="admin-order-search">
          Rechercher une commande par nom ou adresse e-mail du client
        </label>
        <div className="admin-input-control">
          <Search aria-hidden="true" />
          <input
            id="admin-order-search"
            type="search"
            value={query}
            maxLength={160}
            placeholder="Rechercher un nom ou un email..."
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>

      {!isStatusFixed && (
        <div className="admin-filter-field">
          <label className="admin-filter-label" htmlFor="admin-order-status">Statut</label>
          <div className="admin-select-control">
            <select
              id="admin-order-status"
              value={status}
              onChange={(event) => onStatusChange(event.target.value as OrdersTab)}
            >
              <option value="all">Tous les statuts</option>
              <option value="pending">À valider</option>
              <option value="in_progress">En cours</option>
              <option value="active">Terminée</option>
              <option value="inactive">Annulée</option>
            </select>
            <ChevronDown aria-hidden="true" />
          </div>
        </div>
      )}

      <button className="admin-button admin-button--reset" type="button" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>
    </form>
  )
}

export default OrdersFilters
