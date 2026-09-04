interface ClientTabsProps {
  pendingCount?: number
}

function ClientTabs({ pendingCount }: ClientTabsProps) {
  return (
    <div className="admin-tabs" role="tablist" aria-label="Sections clients">
      <button
        className="admin-tab"
        type="button"
        role="tab"
        aria-selected="false"
        aria-disabled="true"
        title="Cet onglet sera disponible prochainement"
      >
        Tous les clients
      </button>
      <button
        id="registration-requests-tab"
        className="admin-tab admin-tab--active"
        type="button"
        role="tab"
        aria-selected="true"
        aria-disabled="true"
        aria-controls="registration-requests-panel"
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
