import { ChevronDown, RotateCcw, Search } from 'lucide-react'
import type { ManagedClientStatus } from '../../types/client'

export type ClientStatusFilter = 'all' | ManagedClientStatus

interface AllClientsFiltersProps {
  query: string
  status: ClientStatusFilter
  onQueryChange: (query: string) => void
  onStatusChange: (status: ClientStatusFilter) => void
  onReset: () => void
}

function AllClientsFilters({
  query,
  status,
  onQueryChange,
  onStatusChange,
  onReset,
}: AllClientsFiltersProps) {
  return (
    <form
      className="admin-filters"
      aria-label="Filtrer les clients"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="admin-filter-field">
        <label className="admin-visually-hidden" htmlFor="admin-client-search">
          Rechercher un client par nom ou adresse e-mail
        </label>
        <div className="admin-input-control">
          <Search aria-hidden="true" />
          <input
            id="admin-client-search"
            type="search"
            value={query}
            maxLength={160}
            placeholder="Rechercher un nom ou un email..."
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>

      <div className="admin-filter-field">
        <label className="admin-filter-label" htmlFor="admin-client-status">Statut</label>
        <div className="admin-select-control">
          <select
            id="admin-client-status"
            value={status}
            onChange={(event) => onStatusChange(event.target.value as ClientStatusFilter)}
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="suspended">Suspendu</option>
          </select>
          <ChevronDown aria-hidden="true" />
        </div>
      </div>

      <button className="admin-button admin-button--reset" type="button" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>
    </form>
  )
}

export default AllClientsFilters
