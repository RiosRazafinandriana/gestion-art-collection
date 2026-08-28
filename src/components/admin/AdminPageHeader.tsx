import { CalendarDays, ChevronDown } from 'lucide-react'

export type RequestPeriod = '7' | '30' | 'all'

interface AdminPageHeaderProps {
  period?: RequestPeriod
  onPeriodChange?: (period: RequestPeriod) => void
}

function AdminPageHeader({ period, onPeriodChange }: AdminPageHeaderProps) {
  return (
    <header className="admin-page-header">
      <div className="admin-page-header__copy">
        <h1 id="admin-clients-title" className="admin-page-title">Clients</h1>
        <p className="admin-page-subtitle">
          Gérez les comptes clients et traitez les demandes d’inscription.
        </p>
      </div>

      {period !== undefined && onPeriodChange !== undefined && (
        <div className="admin-period-control">
          <CalendarDays aria-hidden="true" />
          <label className="admin-visually-hidden" htmlFor="admin-request-period">
            Période des demandes
          </label>
          <select
            id="admin-request-period"
            value={period}
            onChange={(event) => onPeriodChange(event.target.value as RequestPeriod)}
          >
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="all">Toute la période</option>
          </select>
          <ChevronDown aria-hidden="true" />
        </div>
      )}
    </header>
  )
}

export default AdminPageHeader
