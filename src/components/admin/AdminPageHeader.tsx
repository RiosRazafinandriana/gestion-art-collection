interface AdminPageHeaderProps {
  title: string
  subtitle: string
  titleId: string
}

function AdminPageHeader({ title, subtitle, titleId }: AdminPageHeaderProps) {
  return (
    <header className="admin-page-header">
      <div className="admin-page-header__copy">
        <h1 id={titleId} className="admin-page-title">{title}</h1>
        <p className="admin-page-subtitle">{subtitle}</p>
      </div>
    </header>
  )
}

export default AdminPageHeader
