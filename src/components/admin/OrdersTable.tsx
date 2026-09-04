import { forwardRef, useImperativeHandle, useRef } from 'react'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  LoaderCircle,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import type { AdminOrderSummary, OrderStatus } from '../../types/order'

export type OrderSortDirection = 'ascending' | 'descending'

export interface OrdersTableHandle {
  focusSummary: () => void
}

type PaginationItem = number | `ellipsis-${number}`

interface OrdersTableProps {
  orders: readonly AdminOrderSummary[]
  resultCount: number
  currentPage: number
  totalPages: number
  rowsPerPage: number
  sortDirection: OrderSortDirection
  onSort: () => void
  onPageChange: (page: number) => void
  onRowsPerPageChange: (rowsPerPage: number) => void
  isLoading?: boolean
  hasError?: boolean
  onRetry?: () => void
}

const orderDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const orderTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
})

const orderStatusLabels: Record<OrderStatus, string> = {
  pending: 'À valider',
  in_progress: 'En cours',
  active: 'Terminée',
  inactive: 'Annulée',
}

function getFullName(order: AdminOrderSummary): string {
  return `${order.client.firstName} ${order.client.lastName}`
}

function formatCreatedAt(createdAt: string): string {
  const date = new Date(createdAt)
  return `${orderDateFormatter.format(date)} à ${orderTimeFormatter.format(date)}`
}

function SortIcon({ direction }: { direction: OrderSortDirection }) {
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

const OrdersTable = forwardRef<OrdersTableHandle, OrdersTableProps>(function OrdersTable({
  orders,
  resultCount,
  currentPage,
  totalPages,
  rowsPerPage,
  sortDirection,
  onSort,
  onPageChange,
  onRowsPerPageChange,
  isLoading = false,
  hasError = false,
  onRetry,
}, forwardedRef) {
  const summaryRef = useRef<HTMLParagraphElement>(null)
  const firstVisibleOrder = resultCount === 0 ? 0 : ((currentPage - 1) * rowsPerPage) + 1
  const lastVisibleOrder = orders.length === 0
    ? 0
    : Math.min(firstVisibleOrder + orders.length - 1, resultCount)
  const paginationItems = getPaginationItems(currentPage, totalPages)
  const orderLabel = resultCount === 1 ? 'commande' : 'commandes'
  const summary = isLoading
    ? 'Chargement des commandes…'
    : hasError
      ? 'Impossible de charger les commandes'
      : `${resultCount} ${orderLabel}`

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
      aria-labelledby="all-orders-summary"
      aria-busy={isLoading}
    >
      <p
        ref={summaryRef}
        id="all-orders-summary"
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
            <p>Nous récupérons les commandes des clients.</p>
          </div>
        </div>
      ) : hasError ? (
        <div className="admin-empty-state">
          <div className="admin-empty-state__content">
            <TriangleAlert aria-hidden="true" />
            <h2>Chargement impossible</h2>
            <p>La liste des commandes n’a pas pu être récupérée. Veuillez réessayer.</p>
            {onRetry && (
              <button className="admin-button" type="button" onClick={retry}>
                Réessayer
              </button>
            )}
          </div>
        </div>
      ) : orders.length > 0 ? (
        <div
          className="admin-table-scroll"
          tabIndex={0}
          aria-label="Tableau des commandes défilable horizontalement"
        >
          <table className="admin-table admin-table--orders" aria-label="Toutes les commandes">
            <thead>
              <tr>
                <th scope="col">Client</th>
                <th scope="col" aria-sort={sortDirection}>
                  <button
                    className="admin-table__sort admin-table__sort--active"
                    type="button"
                    onClick={onSort}
                    aria-label={`Trier par date de commande, ordre ${sortDirection === 'ascending' ? 'croissant' : 'décroissant'}`}
                  >
                    <span>Date de commande</span>
                    <SortIcon direction={sortDirection} />
                  </button>
                </th>
                <th scope="col">Statut</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const fullName = getFullName(order)

                return (
                  <tr key={order.id}>
                    <td>
                      <span className="admin-order-client">
                        <span className="admin-table__name">{fullName}</span>
                        <span className="admin-table__email">{order.client.email}</span>
                      </span>
                    </td>
                    <td>
                      <time className="admin-table__date" dateTime={order.createdAt}>
                        {formatCreatedAt(order.createdAt)}
                      </time>
                    </td>
                    <td>
                      <span className={`admin-order-status admin-order-status--${order.status}`}>
                        <span className="admin-order-status__dot" aria-hidden="true" />
                        {orderStatusLabels[order.status]}
                      </span>
                    </td>
                    <td>
                      <div className="admin-table__actions">
                        <button
                          className="admin-action-button admin-action-button--details"
                          type="button"
                          disabled
                          aria-label={`Voir la commande de ${fullName}`}
                          title="Le détail de la commande sera disponible prochainement"
                        >
                          <Eye aria-hidden="true" />
                          <span>Voir la commande</span>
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
            <h2>Aucune commande trouvée</h2>
            <p>Aucune commande ne correspond aux critères sélectionnés.</p>
          </div>
        </div>
      )}

      {!isLoading && !hasError && resultCount > 0 && (
        <footer className="admin-table-footer">
          <p className="admin-table-footer__count" aria-live="polite">
            Affichage {firstVisibleOrder} à {lastVisibleOrder} sur {resultCount} {orderLabel}
          </p>

          <nav className="admin-pagination" aria-label="Pagination des commandes">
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
            <label htmlFor="admin-orders-page-size">Lignes par page</label>
            <div className="admin-select-control">
              <select
                id="admin-orders-page-size"
                value={rowsPerPage}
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

export default OrdersTable
