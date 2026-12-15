import { forwardRef, useImperativeHandle, useRef } from 'react'
import {
  Ban,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Eye,
  LoaderCircle,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import type { ClientSummary } from '../../types/client'
import AdminSelect, { ADMIN_PAGE_SIZE_OPTIONS } from './AdminSelect'
import AdminSortTooltip, { getNextDateSortLabel } from './AdminSortTooltip'

export type ClientSortDirection = 'ascending' | 'descending'

export interface AllClientsTableHandle {
  focusSummary: () => void
}

type PaginationItem = number | `ellipsis-${number}`

interface AllClientsTableProps {
  clients: readonly ClientSummary[]
  resultCount: number
  currentPage: number
  totalPages: number
  rowsPerPage: number
  sortDirection: ClientSortDirection
  onSort: () => void
  onViewProfile: (client: ClientSummary, trigger: HTMLButtonElement) => void
  onSuspend: (client: ClientSummary, trigger: HTMLButtonElement) => void
  onPageChange: (page: number) => void
  onRowsPerPageChange: (rowsPerPage: number) => void
  isLoading?: boolean
  hasError?: boolean
  suspendingClientId?: string | null
  onRetry?: () => void
}

const clientDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const clientTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
})

function getFullName(client: ClientSummary) {
  return `${client.firstName} ${client.lastName}`
}

function getInitials(client: ClientSummary) {
  return `${client.firstName.charAt(0)}${client.lastName.charAt(0)}`.toLocaleUpperCase('fr-FR')
}

function formatCreatedAt(createdAt: string) {
  const date = new Date(createdAt)
  return `${clientDateFormatter.format(date)} à ${clientTimeFormatter.format(date)}`
}

function SortIcon({ active, direction }: { active: boolean; direction: ClientSortDirection }) {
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

const AllClientsTable = forwardRef<AllClientsTableHandle, AllClientsTableProps>(
  function AllClientsTable({
    clients,
    resultCount,
    currentPage,
    totalPages,
    rowsPerPage,
    sortDirection,
    onSort,
    onViewProfile,
    onSuspend,
    onPageChange,
    onRowsPerPageChange,
    isLoading = false,
    hasError = false,
    suspendingClientId = null,
    onRetry,
  }, forwardedRef) {
    const summaryRef = useRef<HTMLParagraphElement>(null)
    const firstVisibleClient = resultCount === 0 ? 0 : ((currentPage - 1) * rowsPerPage) + 1
    const lastVisibleClient = clients.length === 0
      ? 0
      : Math.min(firstVisibleClient + clients.length - 1, resultCount)
    const paginationItems = getPaginationItems(currentPage, totalPages)
    const clientLabel = resultCount === 1 ? 'client' : 'clients'
    const summary = isLoading
      ? 'Chargement des clients…'
      : hasError
        ? 'Impossible de charger les clients'
        : `${resultCount} ${clientLabel}`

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
        aria-labelledby="all-clients-summary"
        aria-busy={isLoading}
      >
        <p
          ref={summaryRef}
          id="all-clients-summary"
          className="admin-table-summary"
          aria-live="polite"
          tabIndex={-1}
        >
          {summary}
        </p>

        {isLoading ? (
          <div className="admin-empty-state">
            <div className="admin-empty-state__content">
              <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
              <h2>Chargement en cours</h2>
              <p>Nous récupérons les comptes clients.</p>
            </div>
          </div>
        ) : hasError ? (
          <div className="admin-empty-state">
            <div className="admin-empty-state__content">
              <TriangleAlert aria-hidden="true" />
              <h2>Chargement impossible</h2>
              <p>La liste des clients n’a pas pu être récupérée. Veuillez réessayer.</p>
              {onRetry && (
                <button className="admin-button" type="button" onClick={retry}>
                  Réessayer
                </button>
              )}
            </div>
          </div>
        ) : clients.length > 0 ? (
          <div
            className="admin-table-scroll"
            tabIndex={0}
            aria-label="Tableau des clients défilable horizontalement"
          >
            <table className="admin-table admin-table--clients" aria-label="Tous les clients">
              <thead>
                <tr>
                  <th scope="col">Nom</th>
                  <th scope="col">Email</th>
                  <th scope="col" aria-sort={sortDirection}>
                    <AdminSortTooltip
                      label={getNextDateSortLabel(sortDirection)}
                    >
                      {(tooltipId) => (
                        <button
                          className="admin-table__sort admin-table__sort--active"
                          type="button"
                          onClick={onSort}
                          aria-label={`Trier par date d’inscription, ordre ${sortDirection === 'ascending' ? 'croissant' : 'décroissant'}`}
                          aria-describedby={tooltipId}
                        >
                          <span>Date d’inscription</span>
                          <SortIcon active direction={sortDirection} />
                        </button>
                      )}
                    </AdminSortTooltip>
                  </th>
                  <th scope="col">Statut</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => {
                  const fullName = getFullName(client)
                  const isActive = client.status === 'active'

                  return (
                    <tr key={client.id}>
                      <td>
                        <div className="admin-table__user">
                          <span className="admin-table__avatar" aria-hidden="true">
                            {getInitials(client)}
                          </span>
                          <span className="admin-table__name">{fullName}</span>
                        </div>
                      </td>
                      <td><span className="admin-table__email">{client.email}</span></td>
                      <td>
                        <time className="admin-table__date" dateTime={client.createdAt}>
                          {formatCreatedAt(client.createdAt)}
                        </time>
                      </td>
                      <td>
                        <span
                          className={`admin-status-badge admin-status-badge--${isActive ? 'active' : 'suspended'}`}
                        >
                          {isActive ? 'Actif' : 'Suspendu'}
                        </span>
                      </td>
                      <td>
                        <div className="admin-table__actions">
                          <button
                            className="admin-action-button admin-action-button--details"
                            type="button"
                            aria-label={`Voir le profil de ${fullName}`}
                            onClick={(event) => onViewProfile(client, event.currentTarget)}
                          >
                            <Eye aria-hidden="true" />
                            <span>Voir le profil</span>
                          </button>
                          {isActive && (
                            <button
                              className="admin-action-button admin-action-button--suspend"
                              type="button"
                              aria-label={`Suspendre le compte de ${fullName}`}
                              disabled={suspendingClientId !== null}
                              onClick={(event) => onSuspend(client, event.currentTarget)}
                            >
                              {suspendingClientId === client.id ? (
                                <LoaderCircle className="admin-action-button__spinner" aria-hidden="true" />
                              ) : (
                                <Ban aria-hidden="true" />
                              )}
                              <span>{suspendingClientId === client.id ? 'Suspension…' : 'Suspendre'}</span>
                            </button>
                          )}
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
              <h2>Aucun client trouvé</h2>
              <p>Aucun compte client ne correspond aux critères sélectionnés.</p>
            </div>
          </div>
        )}

        {!isLoading && !hasError && resultCount > 0 && (
          <footer className="admin-table-footer">
            <p className="admin-table-footer__count" aria-live="polite">
              Affichage {firstVisibleClient} à {lastVisibleClient} sur {resultCount} {clientLabel}
            </p>

            <nav className="admin-pagination" aria-label="Pagination des clients">
              {currentPage > 1 && (
                <button
                  className="admin-pagination__button"
                  type="button"
                  aria-label="Page précédente"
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
                  onClick={() => changePage(currentPage + 1)}
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              )}
            </nav>

            <div className="admin-page-size">
              <label id="admin-clients-page-size-label" htmlFor="admin-clients-page-size">
                Lignes par page
              </label>
              <AdminSelect
                id="admin-clients-page-size"
                labelId="admin-clients-page-size-label"
                value={String(rowsPerPage)}
                options={ADMIN_PAGE_SIZE_OPTIONS}
                placement="top"
                onChange={(value) => changeRowsPerPage(Number(value))}
              />
            </div>
          </footer>
        )}
      </section>
    )
  },
)

export default AllClientsTable
