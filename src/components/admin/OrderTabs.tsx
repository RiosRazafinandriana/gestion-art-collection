import type { KeyboardEvent } from 'react'
import type { OrderStatus, OrderStatusCounts } from '../../types/order'

export type OrdersTab = 'all' | OrderStatus

interface OrderTabsProps {
  activeTab: OrdersTab
  counts?: OrderStatusCounts
  onTabChange: (tab: OrdersTab) => void
}

const tabs: readonly { value: OrdersTab; label: string }[] = [
  { value: 'all', label: 'Toutes les commandes' },
  { value: 'pending', label: 'À valider' },
  { value: 'in_progress', label: 'En cours' },
  { value: 'active', label: 'Terminées' },
  { value: 'cancelled', label: 'Annulées' },
]

function getTabId(tab: OrdersTab): string {
  return `orders-${tab.replace('_', '-')}-tab`
}

function OrderTabs({ activeTab, counts, onTabChange }: OrderTabsProps) {
  const selectTab = (tab: OrdersTab) => {
    onTabChange(tab)
    window.requestAnimationFrame(() => document.getElementById(getTabId(tab))?.focus())
  }

  const handleKeyDown = (event: KeyboardEvent, tab: OrdersTab) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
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
    <div className="admin-tabs admin-order-tabs" role="tablist" aria-label="Statuts des commandes">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value
        const count = tab.value === 'all' ? undefined : counts?.[tab.value]

        return (
          <button
            key={tab.value}
            id={getTabId(tab.value)}
            className={`admin-tab ${isActive ? 'admin-tab--active' : ''}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls="all-orders-panel"
            tabIndex={isActive ? 0 : -1}
            onClick={() => onTabChange(tab.value)}
            onKeyDown={(event) => handleKeyDown(event, tab.value)}
          >
            <span>{tab.label}</span>
            {count !== undefined && (
              <span
                className={`admin-tab__badge admin-order-tab__badge admin-order-tab__badge--${tab.value}`}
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

export default OrderTabs
