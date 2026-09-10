import { RotateCcw, Search } from 'lucide-react'
import type { ManagedClientStatus } from '../../types/client'
import AdminSelect from './AdminSelect'

export type ClientStatusFilter = 'all' | ManagedClientStatus

interface AllClientsFiltersProps {
  query: string
  status: ClientStatusFilter
  onQueryChange: (query: string) => void
  onStatusChange: (status: ClientStatusFilter) => void
  onReset: () => void
}

const clientStatusOptions = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'active', label: 'Actif', tone: 'green' },
  { value: 'suspended', label: 'Suspendu', tone: 'red' },
] as const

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
        <label id="admin-client-status-label" className="admin-filter-label" htmlFor="admin-client-status">
          Statut
        </label>
        <AdminSelect
          id="admin-client-status"
          labelId="admin-client-status-label"
          value={status}
          options={clientStatusOptions}
          onChange={onStatusChange}
        />
      </div>

      <button className="admin-button admin-button--reset" type="button" onClick={onReset}>
        <RotateCcw aria-hidden="true" />
        <span>Réinitialiser</span>
      </button>
    </form>
  )
}

export default AllClientsFilters
