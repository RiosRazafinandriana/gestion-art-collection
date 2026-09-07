import { forwardRef, useImperativeHandle, useRef } from 'react'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  CircleX,
  Eye,
  LoaderCircle,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import type { RegistrationDecisionStatus } from '../../api/users.api'
import type { RegistrationRequest } from '../../types/registration-request'
import AdminSortTooltip, { getNextDateSortLabel } from './AdminSortTooltip'

export type RegistrationRequestSortKey = 'name' | 'requestedAt'
export type SortDirection = 'ascending' | 'descending'

export interface RegistrationRequestSort {
  key: RegistrationRequestSortKey
  direction: SortDirection
}

export interface RegistrationRequestsTableHandle {
  focusSummary: () => void
}

type PaginationItem = number | `ellipsis-${number}`

interface RegistrationRequestsTableProps {
  requests: readonly RegistrationRequest[]
  resultCount: number
  currentPage: number
  totalPages: number
  rowsPerPage: number
  sort?: RegistrationRequestSort
  onSort?: (key: RegistrationRequestSortKey) => void
  onPageChange: (page: number) => void
  onRowsPerPageChange: (rowsPerPage: number) => void
  isLoading?: boolean
  hasError?: boolean
  onRetry?: () => void
  onApprove: (request: RegistrationRequest, trigger: HTMLButtonElement) => void
  onReject: (request: RegistrationRequest, trigger: HTMLButtonElement) => void
  processingRequest?: {
    requestId: string
    status: RegistrationDecisionStatus
  } | null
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

function getPaginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const visiblePages = new Set([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ])

  if (currentPage <= 4) {
    visiblePages.add(2)
    visiblePages.add(3)
    visiblePages.add(4)
    visiblePages.add(5)
  }

  if (currentPage >= totalPages - 3) {
    visiblePages.add(totalPages - 4)
    visiblePages.add(totalPages - 3)
    visiblePages.add(totalPages - 2)
    visiblePages.add(totalPages - 1)
  }

  const pages = Array.from(visiblePages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((firstPage, secondPage) => firstPage - secondPage)

  return pages.flatMap<PaginationItem>((page, index) => {
    const previousPage = pages[index - 1]

    return previousPage !== undefined && page - previousPage > 1
      ? [`ellipsis-${previousPage}`, page]
      : [page]
  })
}

const RegistrationRequestsTable = forwardRef<
  RegistrationRequestsTableHandle,
  RegistrationRequestsTableProps
>(function RegistrationRequestsTable({
  requests,
  resultCount,
  currentPage,
  totalPages,
  rowsPerPage,
  sort,
  onSort,
  onPageChange,
  onRowsPerPageChange,
  isLoading = false,
  hasError = false,
  onRetry,
  onApprove,
  onReject,
  processingRequest = null,
}: RegistrationRequestsTableProps, forwardedRef) {
  const summaryRef = useRef<HTMLParagraphElement>(null)
  const firstVisibleRequest = resultCount === 0 ? 0 : ((currentPage - 1) * rowsPerPage) + 1
  const lastVisibleRequest = requests.length === 0
    ? 0
    : Math.min(firstVisibleRequest + requests.length - 1, resultCount)
  const paginationItems = getPaginationItems(currentPage, totalPages)
  const requestLabel = resultCount === 1 ? 'demande' : 'demandes'
  const sortingEnabled = sort !== undefined && onSort !== undefined
  const summary = isLoading
    ? 'Chargement des demandes…'
    : hasError
      ? 'Impossible de charger les demandes'
      : `${resultCount} ${requestLabel}`

  const focusSummary = () => {
    window.requestAnimationFrame(() => summaryRef.current?.focus())
  }

  useImperativeHandle(forwardedRef, () => ({ focusSummary }))

  const changePage = (page: number) => {
    onPageChange(page)
    focusSummary()
  }

  const changeRowsPerPage = (nextRowsPerPage: number) => {
    onRowsPerPageChange(nextRowsPerPage)
    focusSummary()
  }

  const retry = () => {
    onRetry?.()
    focusSummary()
  }

  return (
    <section
      className="admin-table-card"
      aria-labelledby="registration-requests-summary"
      aria-busy={isLoading || processingRequest !== null}
    >
      <p
        ref={summaryRef}
        id="registration-requests-summary"
        className="admin-table-summary"
        aria-live="polite"
        tabIndex={-1}
      >
        {summary}
      </p>

      {isLoading ? (
        <div className="admin-empty-state">
          <div className="admin-empty-state__content">
            <LoaderCircle aria-hidden="true" />
            <h2>Chargement en cours</h2>
            <p>Nous récupérons les demandes d’inscription en attente.</p>
          </div>
        </div>
      ) : hasError ? (
        <div className="admin-empty-state">
          <div className="admin-empty-state__content">
            <TriangleAlert aria-hidden="true" />
            <h2>Chargement impossible</h2>
            <p>La liste des demandes n’a pas pu être récupérée. Veuillez réessayer.</p>
            {onRetry && (
              <button className="admin-button" type="button" onClick={retry}>
                Réessayer
              </button>
            )}
          </div>
        </div>
      ) : requests.length > 0 ? (
        <div className="admin-table-scroll" tabIndex={0} aria-label="Tableau défilable horizontalement">
          <table className="admin-table" aria-label="Demandes d’inscription">
            <thead>
              <tr>
                <th
                  scope="col"
                  aria-sort={sortingEnabled ? (sort.key === 'name' ? sort.direction : 'none') : undefined}
                >
                  {sortingEnabled ? (
                    <button
                      className={`admin-table__sort ${sort.key === 'name' ? 'admin-table__sort--active' : ''}`}
                      type="button"
                      disabled={processingRequest !== null}
                      onClick={() => onSort('name')}
                      aria-label={`Trier par nom${sort.key === 'name' ? `, ordre ${sort.direction === 'ascending' ? 'croissant' : 'décroissant'}` : ''}`}
                    >
                      <span>Nom</span>
                      <SortIcon active={sort.key === 'name'} direction={sort.direction} />
                    </button>
                  ) : (
                    <span>Nom</span>
                  )}
                </th>
                <th scope="col">Email</th>
                <th
                  scope="col"
                  aria-sort={sortingEnabled ? (sort.key === 'requestedAt' ? sort.direction : 'none') : undefined}
                >
                  {sortingEnabled ? (
                    <AdminSortTooltip
                      label={getNextDateSortLabel(
                        sort.key === 'requestedAt' ? sort.direction : undefined,
                      )}
                    >
                      {(tooltipId) => (
                        <button
                          className={`admin-table__sort ${sort.key === 'requestedAt' ? 'admin-table__sort--active' : ''}`}
                          type="button"
                          disabled={processingRequest !== null}
                          onClick={() => onSort('requestedAt')}
                          aria-label={`Trier par date de demande${sort.key === 'requestedAt' ? `, ordre ${sort.direction === 'ascending' ? 'croissant' : 'décroissant'}` : ''}`}
                          aria-describedby={tooltipId}
                        >
                          <span>Date de demande</span>
                          <SortIcon active={sort.key === 'requestedAt'} direction={sort.direction} />
                        </button>
                      )}
                    </AdminSortTooltip>
                  ) : (
                    <span>Date de demande</span>
                  )}
                </th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => {
                const fullName = getFullName(request)
                const isApproving = processingRequest?.requestId === request.id
                  && processingRequest.status === 'active'
                const isRejecting = processingRequest?.requestId === request.id
                  && processingRequest.status === 'rejected'
                const actionsDisabled = processingRequest !== null

                return (
                  <tr key={request.id} aria-busy={isApproving || isRejecting || undefined}>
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
                          disabled={actionsDisabled}
                          aria-label={isApproving
                            ? `Validation de la demande de ${fullName} en cours`
                            : `Valider la demande de ${fullName}`}
                          aria-busy={isApproving || undefined}
                          onClick={(event) => onApprove(request, event.currentTarget)}
                        >
                          {isApproving
                            ? <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
                            : <Check aria-hidden="true" />}
                          <span>{isApproving ? 'Validation…' : 'Valider'}</span>
                        </button>
                        <button
                          className="admin-action-button admin-action-button--reject"
                          type="button"
                          disabled={actionsDisabled}
                          aria-label={isRejecting
                            ? `Refus de la demande de ${fullName} en cours`
                            : `Refuser la demande de ${fullName}`}
                          aria-busy={isRejecting || undefined}
                          onClick={(event) => onReject(request, event.currentTarget)}
                        >
                          {isRejecting
                            ? <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
                            : <CircleX aria-hidden="true" />}
                          <span>{isRejecting ? 'Refus…' : 'Refuser'}</span>
                        </button>
                        <button
                          className="admin-action-button admin-action-button--details"
                          type="button"
                          disabled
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
        <div className="admin-empty-state">
          <div className="admin-empty-state__content">
            <SearchX aria-hidden="true" />
            <h2>Aucune demande en attente</h2>
            <p>Les nouvelles demandes d’inscription apparaîtront ici.</p>
          </div>
        </div>
      )}

      {!isLoading && !hasError && resultCount > 0 && (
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
                disabled={processingRequest !== null}
                onClick={() => changePage(currentPage - 1)}
              >
                <ChevronLeft aria-hidden="true" />
              </button>
            )}
            {paginationItems.map((item) => typeof item === 'number' ? (
              <button
                key={item}
                className={`admin-pagination__button ${item === currentPage ? 'admin-pagination__button--active' : ''}`}
                type="button"
                aria-current={item === currentPage ? 'page' : undefined}
                aria-label={`Page ${item}`}
                disabled={processingRequest !== null}
                onClick={() => changePage(item)}
              >
                {item}
              </button>
            ) : (
              <span key={item} className="admin-pagination__ellipsis" aria-hidden="true">…</span>
            ))}
            {currentPage < totalPages && (
              <button
                className="admin-pagination__button"
                type="button"
                aria-label="Page suivante"
                disabled={processingRequest !== null}
                onClick={() => changePage(currentPage + 1)}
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
                disabled={processingRequest !== null}
                onChange={(event) => changeRowsPerPage(Number(event.target.value))}
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
              </select>
              <ChevronDown aria-hidden="true" />
            </div>
          </div>
        </footer>
      )}
    </section>
  )
})

export default RegistrationRequestsTable
