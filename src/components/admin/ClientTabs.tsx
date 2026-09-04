import type { KeyboardEvent } from 'react'

export type ClientsTab = 'all-clients' | 'registration-requests'

interface ClientTabsProps {
  activeTab: ClientsTab
  pendingCount?: number
  onTabChange: (tab: ClientsTab) => void
}

function ClientTabs({ activeTab, pendingCount, onTabChange }: ClientTabsProps) {
  const selectTab = (tab: ClientsTab) => {
    onTabChange(tab)
    window.requestAnimationFrame(() => document.getElementById(`${tab}-tab`)?.focus())
  }

  const handleKeyDown = (event: KeyboardEvent, tab: ClientsTab) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return
    }

    event.preventDefault()
    const nextTab = event.key === 'Home'
      ? 'all-clients'
      : event.key === 'End'
        ? 'registration-requests'
        : tab === 'all-clients'
          ? 'registration-requests'
          : 'all-clients'

    selectTab(nextTab)
  }

  return (
    <div className="admin-tabs" role="tablist" aria-label="Sections clients">
      <button
        id="all-clients-tab"
        className={`admin-tab ${activeTab === 'all-clients' ? 'admin-tab--active' : ''}`}
        type="button"
        role="tab"
        aria-selected={activeTab === 'all-clients'}
        aria-controls="all-clients-panel"
        tabIndex={activeTab === 'all-clients' ? 0 : -1}
        onClick={() => onTabChange('all-clients')}
        onKeyDown={(event) => handleKeyDown(event, 'all-clients')}
      >
        Tous les clients
      </button>
      <button
        id="registration-requests-tab"
        className={`admin-tab ${activeTab === 'registration-requests' ? 'admin-tab--active' : ''}`}
        type="button"
        role="tab"
        aria-selected={activeTab === 'registration-requests'}
        aria-controls="registration-requests-panel"
        tabIndex={activeTab === 'registration-requests' ? 0 : -1}
        onClick={() => onTabChange('registration-requests')}
        onKeyDown={(event) => handleKeyDown(event, 'registration-requests')}
      >
        <span>Demandes d’inscription</span>
        {pendingCount !== undefined && (
          <span
            className="admin-tab__badge"
            aria-label={`${pendingCount} ${pendingCount === 1 ? 'demande en attente' : 'demandes en attente'}`}
          >
            {pendingCount}
          </span>
        )}
      </button>
    </div>
  )
}

export default ClientTabs
