import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

interface PageShellProps {
  children: ReactNode
  isLogin?: boolean
  onBack?: () => void
}

function PageShell({ children, isLogin = false, onBack }: PageShellProps) {
  return (
    <main className="page-shell">
      <div className="background-shade" />
      {onBack && (
        <button className="page-back" type="button" onClick={onBack}>
          <span className="page-back__circle"><ArrowLeft /></span>
          <span><strong>Retour</strong><small>Page précédente</small></span>
        </button>
      )}
      {/* <button className="locale" type="button" aria-label="Choisir la langue"><span>FR</span><span aria-hidden="true">⌄</span></button> */}

      <section className={`stage ${isLogin ? 'stage--login' : ''}`}>
        {children}
      </section>
    </main>
  )
}

export default PageShell
