import { LockKeyhole, ShieldCheck } from 'lucide-react'
import type { Portal } from '../portal'

function SecurityNote({ portal }: { portal?: Portal }) {
  return (
    <div className="security-note">
      {portal ? <ShieldCheck aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}
      <span>
        <strong>{portal ? `Accès sécurisé à votre espace ${portal === 'client' ? 'client' : 'professionnel'}` : 'Un univers privé et sécurisé'}</strong>
        <small>Vos données sont protégées et confidentielles.</small>
      </span>
    </div>
  )
}

export default SecurityNote
