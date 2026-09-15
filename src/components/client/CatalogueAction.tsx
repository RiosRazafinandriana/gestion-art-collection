import { ExternalLink, Plus } from 'lucide-react'
import { catalogueUrl } from '../../config/catalogue'

function CatalogueAction() {
  return (
    <div className="client-catalogue-action">
      {catalogueUrl ? (
        <a
          className="client-catalogue-action__link"
          href={catalogueUrl}
          aria-label="Ajouter un élément depuis le catalogue Médusa"
        >
          <Plus aria-hidden="true" />
          <span>Ajouter un élément</span>
          <ExternalLink aria-hidden="true" />
        </a>
      ) : (
        <button
          className="client-catalogue-action__link"
          type="button"
          disabled
          title="Le catalogue Médusa est momentanément indisponible"
        >
          <Plus aria-hidden="true" />
          <span>Ajouter un élément</span>
          <ExternalLink aria-hidden="true" />
        </button>
      )}
      <small>Vous serez redirigé vers le catalogue Médusa</small>
    </div>
  )
}

export default CatalogueAction
