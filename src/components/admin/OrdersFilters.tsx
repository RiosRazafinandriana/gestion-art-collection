import { RotateCcw, Search } from 'lucide-react'
import AdminSelect from './AdminSelect'
import type { OrdersTab } from './OrderTabs'

interface OrdersFiltersProps {
  query: string
  status: OrdersTab
  isStatusFixed: boolean
  onQueryChange: (query: string) => void
  onStatusChange: (status: OrdersTab) => void
  onReset: () => void
}

const orderStatusOptions = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'pending', label: 'À valider', tone: 'gold' },
  { value: 'in_progress', label: 'En cours', tone: 'blue' },
  { value: 'active', label: 'Terminée', tone: 'green' },
  { value: 'cancelled', label: 'Annulée', tone: 'red' },
] as const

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
          <label id="admin-order-status-label" className="admin-filter-label" htmlFor="admin-order-status">
            Statut
          </label>
          <AdminSelect
            id="admin-order-status"
            labelId="admin-order-status-label"
            value={status}
            options={orderStatusOptions}
            onChange={onStatusChange}
          />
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
