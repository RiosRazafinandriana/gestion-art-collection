import type { KeyboardEvent } from 'react'
import type { OrderStatusCounts } from '../../types/order'

export type ClientOrdersTab = 'current' | 'completed' | 'cancelled'

interface ClientOrderTabsProps {
  activeTab: ClientOrdersTab
  counts?: OrderStatusCounts
  disabled?: boolean
  onTabChange: (tab: ClientOrdersTab) => void
}

const tabs: readonly { value: ClientOrdersTab; label: string }[] = [
  { value: 'current', label: 'En cours' },
  { value: 'completed', label: 'Terminées' },
  { value: 'cancelled', label: 'Annulées' },
]

function getTabId(tab: ClientOrdersTab): string {
  return `client-orders-${tab}-tab`
}

function getTabCount(
  tab: ClientOrdersTab,
  counts: OrderStatusCounts | undefined,
): number | undefined {
  if (!counts) {
    return undefined
  }

  if (tab === 'current') {
    return counts.pending + counts.in_progress
  }

  return tab === 'completed' ? counts.active : counts.cancelled
}

function ClientOrderTabs({
  activeTab,
  counts,
  disabled = false,
  onTabChange,
}: ClientOrderTabsProps) {
  const selectTab = (tab: ClientOrdersTab) => {
    if (disabled) {
      return
    }

    onTabChange(tab)
    window.requestAnimationFrame(() => document.getElementById(getTabId(tab))?.focus())
  }

  const handleKeyDown = (event: KeyboardEvent, tab: ClientOrdersTab) => {
    if (disabled || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return
    }

    event.preventDefault()
    const currentIndex = tabs.findIndex((item) => item.value === tab)
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? tabs.length - 1
        : event.key === 'ArrowRight'
          ? (currentIndex + 1) % tabs.length
          : (currentIndex - 1 + tabs.length) % tabs.length

    selectTab(tabs[nextIndex].value)
  }

  return (
    <div
      className="admin-tabs client-order-tabs"
      role="tablist"
      aria-label="Statuts de mes commandes"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value
        const count = getTabCount(tab.value, counts)

        return (
          <button
            key={tab.value}
            id={getTabId(tab.value)}
            className={`admin-tab ${isActive ? 'admin-tab--active' : ''}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls="client-orders-panel"
            aria-disabled={disabled || undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={() => selectTab(tab.value)}
            onKeyDown={(event) => handleKeyDown(event, tab.value)}
          >
            <span>{tab.label}</span>
            {count !== undefined && (
              <span
                className={`admin-tab__badge client-order-tab__badge client-order-tab__badge--${tab.value}`}
                aria-label={`${count} ${count === 1 ? 'commande' : 'commandes'}`}
              >
                {count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default ClientOrderTabs
