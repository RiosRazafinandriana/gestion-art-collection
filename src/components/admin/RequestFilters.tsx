import { CalendarDays, ChevronDown, RotateCcw, Search } from 'lucide-react'

export interface RequestDateOption {
  value: string
  label: string
}

interface RequestFiltersProps {
  query: string
  dateFilter: string
  dateOptions: readonly RequestDateOption[]
  onQueryChange: (query: string) => void
  onDateFilterChange: (date: string) => void
  onReset: () => void
}

function RequestFilters({
  query,
  dateFilter,
  dateOptions,
  onQueryChange,
  onDateFilterChange,
  onReset,
}: RequestFiltersProps) {
  return (
    <form className="admin-filters" aria-label="Filtrer les demandes" onSubmit={(event) => event.preventDefault()}>
      <div className="admin-filter-field">
        <label className="admin-visually-hidden" htmlFor="admin-request-search">
          Rechercher une demande par nom ou adresse e-mail
        </label>
        <div className="admin-input-control">
          <Search aria-hidden="true" />
          <input
            id="admin-request-search"
            type="search"
            value={query}
            placeholder="Rechercher un nom ou un email..."
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
      </div>

      <div className="admin-filter-field">
        <label className="admin-filter-label" htmlFor="admin-request-date">Date de demande</label>
        <div className="admin-select-control">
          <CalendarDays aria-hidden="true" />
          <select
            id="admin-request-date"
            value={dateFilter}
            onChange={(event) => onDateFilterChange(event.target.value)}
          >
            <option value="all">Toutes les dates</option>
            {dateOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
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

export default RequestFilters
