import { useId, type ReactNode } from 'react'

type SortDirection = 'ascending' | 'descending'

interface AdminSortTooltipProps {
  label: string
  children: (tooltipId: string) => ReactNode
}

export function getNextDateSortLabel(
  currentDirection?: SortDirection,
): string {
  return currentDirection === 'descending'
    ? 'Trier du plus ancien au plus récent'
    : 'Trier du plus récent au plus ancien'
}

function AdminSortTooltip({ label, children }: AdminSortTooltipProps) {
  const tooltipId = useId()

  return (
    <span className="admin-sort-tooltip">
      {children(tooltipId)}
      <span
        id={tooltipId}
        className="admin-sort-tooltip__content"
        role="tooltip"
      >
        {label}
      </span>
    </span>
  )
}

export default AdminSortTooltip
