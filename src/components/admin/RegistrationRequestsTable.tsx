import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  CircleX,
  Eye,
  SearchX,
} from 'lucide-react'
import type { RegistrationRequest } from '../../mocks/admin-client-requests'

export type RegistrationRequestSortKey = 'name' | 'requestedAt'
export type SortDirection = 'ascending' | 'descending'

export interface RegistrationRequestSort {
  key: RegistrationRequestSortKey
  direction: SortDirection
}

interface RegistrationRequestsTableProps {
  requests: readonly RegistrationRequest[]
  resultCount: number
  currentPage: number
  totalPages: number
  rowsPerPage: number
  sort: RegistrationRequestSort
  onSort: (key: RegistrationRequestSortKey) => void
  onPageChange: (page: number) => void
  onRowsPerPageChange: (rowsPerPage: number) => void
}

const requestDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const requestTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
})

function getFullName(request: RegistrationRequest) {
  return `${request.firstName} ${request.lastName}`
}

function getInitials(request: RegistrationRequest) {
  return `${request.firstName.charAt(0)}${request.lastName.charAt(0)}`.toLocaleUpperCase('fr-FR')
}

function formatRequestedAt(requestedAt: string) {
  const date = new Date(requestedAt)
  return `${requestDateFormatter.format(date)} à ${requestTimeFormatter.format(date)}`
}

function SortIcon({ active, direction }: { active: boolean; direction: SortDirection }) {
  if (!active) {
    return <ChevronsUpDown aria-hidden="true" />
  }

  return direction === 'ascending'
    ? <ChevronUp aria-hidden="true" />
    : <ChevronDown aria-hidden="true" />
}

function RegistrationRequestsTable({
  requests,
  resultCount,
  currentPage,
  totalPages,
  rowsPerPage,
  sort,
  onSort,
  onPageChange,
  onRowsPerPageChange,
}: RegistrationRequestsTableProps) {
  const firstVisibleRequest = resultCount === 0 ? 0 : ((currentPage - 1) * rowsPerPage) + 1
  const lastVisibleRequest = Math.min(currentPage * rowsPerPage, resultCount)
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)
  const requestLabel = resultCount === 1 ? 'demande' : 'demandes'

  return (
    <section className="admin-table-card" aria-labelledby="registration-requests-summary">
      <p id="registration-requests-summary" className="admin-table-summary" aria-live="polite">
        {resultCount} {requestLabel}
      </p>

      {requests.length > 0 ? (
        <div className="admin-table-scroll" tabIndex={0} aria-label="Tableau défilable horizontalement">
          <table className="admin-table" aria-label="Demandes d’inscription">
            <thead>
              <tr>
                <th scope="col" aria-sort={sort.key === 'name' ? sort.direction : 'none'}>
                  <button
                    className={`admin-table__sort ${sort.key === 'name' ? 'admin-table__sort--active' : ''}`}
                    type="button"
                    onClick={() => onSort('name')}
                    aria-label={`Trier par nom${sort.key === 'name' ? `, ordre ${sort.direction === 'ascending' ? 'croissant' : 'décroissant'}` : ''}`}
                  >
                    <span>Nom</span>
                    <SortIcon active={sort.key === 'name'} direction={sort.direction} />
                  </button>
                </th>
                <th scope="col">Email</th>
                <th scope="col" aria-sort={sort.key === 'requestedAt' ? sort.direction : 'none'}>
                  <button
                    className={`admin-table__sort ${sort.key === 'requestedAt' ? 'admin-table__sort--active' : ''}`}
                    type="button"
                    onClick={() => onSort('requestedAt')}
                    aria-label={`Trier par date de demande${sort.key === 'requestedAt' ? `, ordre ${sort.direction === 'ascending' ? 'croissant' : 'décroissant'}` : ''}`}
                  >
                    <span>Date de demande</span>
                    <SortIcon active={sort.key === 'requestedAt'} direction={sort.direction} />
                  </button>
                </th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => {
                const fullName = getFullName(request)

                return (
                  <tr key={request.id}>
                    <td>
                      <div className="admin-table__user">
                        <span className="admin-table__avatar" aria-hidden="true">{getInitials(request)}</span>
                        <span className="admin-table__name">{fullName}</span>
                      </div>
                    </td>
                    <td><span className="admin-table__email">{request.email}</span></td>
                    <td>
                      <time className="admin-table__date" dateTime={request.requestedAt}>
                        {formatRequestedAt(request.requestedAt)}
                      </time>
                    </td>
                    <td>
                      <div className="admin-table__actions">
                        <button
                          className="admin-action-button admin-action-button--approve"
                          type="button"
                          aria-disabled="true"
                          aria-label={`Valider la demande de ${fullName}`}
                          title="Cette action sera disponible avec l’API"
                        >
                          <Check aria-hidden="true" />
                          <span>Valider</span>
                        </button>
                        <button
                          className="admin-action-button admin-action-button--reject"
                          type="button"
                          aria-disabled="true"
                          aria-label={`Refuser la demande de ${fullName}`}
                          title="Cette action sera disponible avec l’API"
                        >
                          <CircleX aria-hidden="true" />
                          <span>Refuser</span>
                        </button>
                        <button
                          className="admin-action-button admin-action-button--details"
                          type="button"
                          aria-disabled="true"
                          aria-label={`Voir les détails de la demande de ${fullName}`}
                          title="Cette action sera disponible prochainement"
                        >
                          <Eye aria-hidden="true" />
                          <span>Voir les détails</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-empty-state" role="status">
          <div className="admin-empty-state__content">
            <SearchX aria-hidden="true" />
            <h2>Aucune demande trouvée</h2>
            <p>Modifiez votre recherche ou réinitialisez les filtres pour afficher les demandes.</p>
          </div>
        </div>
      )}

      <footer className="admin-table-footer">
        <p className="admin-table-footer__count" aria-live="polite">
          Affichage {firstVisibleRequest} à {lastVisibleRequest} sur {resultCount} {requestLabel}
        </p>

        <nav className="admin-pagination" aria-label="Pagination des demandes">
          {currentPage > 1 && (
            <button
              className="admin-pagination__button"
              type="button"
              aria-label="Page précédente"
              onClick={() => onPageChange(currentPage - 1)}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
          )}
          {pageNumbers.map((pageNumber) => (
            <button
              key={pageNumber}
              className={`admin-pagination__button ${pageNumber === currentPage ? 'admin-pagination__button--active' : ''}`}
              type="button"
              aria-current={pageNumber === currentPage ? 'page' : undefined}
              aria-label={`Page ${pageNumber}`}
              onClick={() => onPageChange(pageNumber)}
            >
              {pageNumber}
            </button>
          ))}
          {currentPage < totalPages && (
            <button
              className="admin-pagination__button"
              type="button"
              aria-label="Page suivante"
              onClick={() => onPageChange(currentPage + 1)}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          )}
        </nav>

        <div className="admin-page-size">
          <label htmlFor="admin-page-size">Lignes par page</label>
          <div className="admin-select-control">
            <select
              id="admin-page-size"
              value={rowsPerPage}
              onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
            >
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20">20</option>
            </select>
            <ChevronDown aria-hidden="true" />
          </div>
        </div>
      </footer>
    </section>
  )
}

export default RegistrationRequestsTable
