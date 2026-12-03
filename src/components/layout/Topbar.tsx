
import Icon from '../Icon'
import matheusAvatar from '../../assets/avatars/matheus.jpg'
import thiagoAvatar from '../../assets/avatars/thiago.jpg'

type Props = {
  today: string
  pageTitle: string
  selectedUser: 'Matheus' | 'Thiago' | null
  darkMode: boolean
  onToggleMobileNav: () => void
  onSwitchUser: () => void
  onToggleTheme: () => void
  onAddAlbum: () => void
}

export default function Topbar({
  today,
  pageTitle,
  selectedUser,
  darkMode,
  onToggleMobileNav,
  onSwitchUser,
  onToggleTheme,
  onAddAlbum,
}: Props) {
  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onToggleMobileNav} aria-label="Toggle navigation">
        <Icon name="menu" />
      </button>
      <div className="breadcrumbs">
        <span>THE ARCHIVE</span>
        <span className="breadcrumb-slash">/</span>
        <strong>{pageTitle.toUpperCase()}</strong>
      </div>
      <div className="topbar-actions">
        <span className="today-label">{today}</span>
        <button className="profile-switch" onClick={onSwitchUser} type="button" title="Switch profile">
          <span className="profile-avatar profile-avatar-mini profile-avatar-photo">
            {selectedUser === 'Matheus'
              ? <img src={matheusAvatar} alt="" />
              : <img src={thiagoAvatar} alt="" />}
          </span>
          <span>{selectedUser}</span>
        </button>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          type="button"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <Icon name={darkMode ? 'sun' : 'moon'} size={18} />
        </button>
        <button className="button button-outline top-add" onClick={onAddAlbum}>
          <Icon name="plus" size={16} /> Add album
        </button>
      </div>
    </header>
  )
}
