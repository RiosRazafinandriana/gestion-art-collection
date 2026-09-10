import { ClipboardList } from 'lucide-react'
import type { RegistrationRequest } from '../../types/registration-request'
import AdminDetailsDialog from './AdminDetailsDialog'

interface RegistrationRequestDetailsDialogProps {
  request: RegistrationRequest
  onClose: () => void
}

const requestDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function RegistrationRequestDetailsDialog({
  request,
  onClose,
}: RegistrationRequestDetailsDialogProps) {
  const fullName = `${request.firstName} ${request.lastName}`

  return (
    <AdminDetailsDialog
      eyebrow="Demande d’inscription"
      title={`Demande de ${fullName}`}
      description="Ce compte reste inaccessible tant que sa demande d’inscription n’a pas été validée."
      icon={<ClipboardList />}
      status={(
        <span className="admin-order-status admin-order-status--pending">
          <span className="admin-order-status__dot" aria-hidden="true" />
          En attente
        </span>
      )}
      onClose={onClose}
    >
      <section className="admin-details-section" aria-labelledby="request-identity-title">
        <h3 id="request-identity-title">Identité</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Prénom</dt>
            <dd>{request.firstName}</dd>
          </div>
          <div className="admin-details-field">
            <dt>Nom</dt>
            <dd>{request.lastName}</dd>
          </div>
          <div className="admin-details-field admin-details-field--wide">
            <dt>Adresse e-mail</dt>
            <dd>{request.email}</dd>
          </div>
        </dl>
      </section>

      <section className="admin-details-section" aria-labelledby="request-tracking-title">
        <h3 id="request-tracking-title">Suivi de la demande</h3>
        <dl className="admin-details-grid">
          <div className="admin-details-field">
            <dt>Date de réception</dt>
            <dd>
              <time dateTime={request.requestedAt}>
                {requestDateFormatter.format(new Date(request.requestedAt))}
              </time>
            </dd>
          </div>
          <div className="admin-details-field">
            <dt>Référence de la demande</dt>
            <dd className="admin-details-field__reference">{request.id}</dd>
          </div>
        </dl>
      </section>
    </AdminDetailsDialog>
  )
}

export default RegistrationRequestDetailsDialog
