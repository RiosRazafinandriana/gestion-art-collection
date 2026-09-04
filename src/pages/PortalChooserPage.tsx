import { Award, Columns3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Brand from '../components/Brand'
import OrnamentRule from '../components/OrnamentRule'
import PageShell from '../components/PageShell'
import PortalCard from '../components/PortalCard'
import SecurityNote from '../components/SecurityNote'

function PortalChooserPage() {
  const navigate = useNavigate()

  return (
    <PageShell>
      <div className="chooser" key="chooser">
        <Brand />
        <h1>Choisissez votre espace</h1>
        <p className="gold-subtitle">Exclusif. Élégant. Intemporel.</p>
        <OrnamentRule />
        <div className="portal-grid">
          <PortalCard
            title={<>Vous êtes client<br />de Médusa</>}
            description="Accédez à vos collections, commandes et accompagnement personnalisé."
            action="Entrer"
            icon={<Columns3 />}
            onClick={() => navigate('/client')}
          />
          <PortalCard
            title={<>Vous êtes représentant<br />de Médusa</>}
            description="Gérez les prospects, clients, ventes et opérations."
            action="Accéder"
            icon={<Award />}
            onClick={() => navigate('/representative')}
          />
        </div>
        <SecurityNote />
      </div>
    </PageShell>
  )
}

export default PortalChooserPage
