import { ChevronLeft, ChevronRight } from 'lucide-react'
import BusinessSelect from '../business/BusinessSelect'

type PaginationItem = number | `ellipsis-${number}`

interface ClientPaginationFooterProps {
  total: number
  currentPage: number
  totalPages: number
  pageSize: number
  singularLabel: string
  pluralLabel: string
  pageSizeLabel: string
  paginationLabel: string
  controlId: string
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

const pageSizeOptions = [
  { value: '8', label: '8' },
  { value: '12', label: '12' },
  { value: '24', label: '24' },
] as const

function getPaginationItems(currentPage: number, totalPages: number): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1])

  if (currentPage <= 4) {
    pages.add(2)
    pages.add(3)
    pages.add(4)
  }

  if (currentPage >= totalPages - 3) {
    pages.add(totalPages - 1)
    pages.add(totalPages - 2)
    pages.add(totalPages - 3)
  }

  const sortedPages = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right)
  const items: PaginationItem[] = []

  sortedPages.forEach((page, index) => {
    const previousPage = sortedPages[index - 1]

    if (previousPage !== undefined && page - previousPage > 1) {
      items.push(`ellipsis-${previousPage}`)
    }

    items.push(page)
  })

  return items
}

function ClientPaginationFooter({
  total,
  currentPage,
  totalPages,
  pageSize,
  singularLabel,
  pluralLabel,
  pageSizeLabel,
  paginationLabel,
  controlId,
  onPageChange,
  onPageSizeChange,
}: ClientPaginationFooterProps) {
  const paginationItems = getPaginationItems(currentPage, totalPages)
  const firstVisibleItem = (currentPage - 1) * pageSize + 1
  const lastVisibleItem = Math.min(currentPage * pageSize, total)
  const itemLabel = total > 1 ? pluralLabel : singularLabel
  const labelId = `${controlId}-label`

  return (
    <footer className="client-collection-footer">
      <p>
        Affichage {firstVisibleItem} à {lastVisibleItem} sur {total} {itemLabel}
      </p>

      <nav className="admin-pagination" aria-label={paginationLabel}>
        <button
          className="admin-pagination__button"
          type="button"
          aria-label="Page précédente"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        {paginationItems.map((item) => typeof item === 'number' ? (
          <button
            key={item}
            className={`admin-pagination__button ${item === currentPage ? 'admin-pagination__button--active' : ''}`}
            type="button"
            aria-current={item === currentPage ? 'page' : undefined}
            aria-label={`Page ${item}`}
            onClick={() => onPageChange(item)}
          >
            {item}
          </button>
        ) : (
          <span key={item} className="admin-pagination__ellipsis" aria-hidden="true">…</span>
        ))}
        <button
          className="admin-pagination__button"
          type="button"
          aria-label="Page suivante"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </nav>

      <div className="admin-page-size">
        <span id={labelId}>{pageSizeLabel}</span>
        <BusinessSelect
          id={controlId}
          labelId={labelId}
          value={String(pageSize) as '8' | '12' | '24'}
          options={pageSizeOptions}
          placement="top"
          onChange={(value) => onPageSizeChange(Number(value))}
        />
      </div>
    </footer>
  )
}

export default ClientPaginationFooter
