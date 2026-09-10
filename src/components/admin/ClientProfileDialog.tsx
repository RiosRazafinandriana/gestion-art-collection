import { UserRound } from 'lucide-react'
import type { ClientSummary } from '../../types/client'
import AdminDetailsDialog from './AdminDetailsDialog'

interface ClientProfileDialogProps {
  client: ClientSummary
  onClose: () => void
}

const clientDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function ClientProfileDialog({ client, onClose }: ClientProfileDialogProps) {
  const fullName = `${client.firstName} ${client.lastName}`
  const isActive = client.status === 'active'

  return (
    <AdminDetailsDialog
      eyebrow="Profil client"
      title={fullName}
      description="Consultez les informations d’identité et le suivi du compte client."
      icon={<UserRound />}
      status={(
        <span className={`admin-status-badge admin-status-badge--${isActive ? 'active' : 'suspended'}`}>
          {isActive ? 'Actif' : 'Suspendu'}
        </span>
      )}
      onClose={onClose}
    >
      <section className="admin-details-section" aria-labelledby="client-identity-title">
        <h3 id="client-identity-title">Identité</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Prénom</dt>
            <dd>{client.firstName}</dd>
          </div>
          <div className="admin-details-field">
            <dt>Nom</dt>
            <dd>{client.lastName}</dd>
          </div>
          <div className="admin-details-field admin-details-field--wide">
            <dt>Adresse e-mail</dt>
            <dd>{client.email}</dd>
          </div>
        </dl>
      </section>

      <section className="admin-details-section" aria-labelledby="client-account-title">
        <h3 id="client-account-title">Compte</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Date d’inscription</dt>
            <dd>
              <time dateTime={client.createdAt}>
                {clientDateFormatter.format(new Date(client.createdAt))}
              </time>
            </dd>
          </div>
          <div className="admin-details-field">
            <dt>Date de validation</dt>
            <dd>
              {client.validatedAt ? (
                <time dateTime={client.validatedAt}>
                  {clientDateFormatter.format(new Date(client.validatedAt))}
                </time>
              ) : 'Non renseignée'}
            </dd>
          </div>
          <div className="admin-details-field admin-details-field--wide">
            <dt>Référence du client</dt>
            <dd className="admin-details-field__reference">{client.id}</dd>
          </div>
        </dl>
      </section>
    </AdminDetailsDialog>
  )
}

export default ClientProfileDialog
