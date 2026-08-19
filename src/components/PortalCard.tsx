import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import DecorativeFrame from './DecorativeFrame'

interface PortalCardProps {
  title: ReactNode
  description: string
  action: string
  icon: ReactNode
  onClick: () => void
}

function PortalCard({ title, description, action, icon, onClick }: PortalCardProps) {
  return (
    <article className="portal-card"><DecorativeFrame /><div className="portal-card__inner">
      <div className="portal-card__icon">{icon}</div><h2>{title}</h2><p>{description}</p>
      <button type="button" onClick={onClick}><span>{action}</span><ArrowRight /></button>
    </div></article>
  )
}

export default PortalCard
