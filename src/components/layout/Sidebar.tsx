
import Icon from '../Icon'
import { navItems } from '../../constants'
import type { Page, Recommendation } from '../../types'

type Props = {
  page: Page
  navigate: (page: Page) => void
  recommendations: Recommendation[]
  otherUserId: string | null
  mobileNavOpen: boolean
}

export default function Sidebar({
  page,
  navigate,
  recommendations,
  otherUserId,
  mobileNavOpen,
}: Props) {
  return (
    <aside className={mobileNavOpen ? 'sidebar sidebar-open' : 'sidebar'}>
      <button className="brand-lockup" onClick={() => navigate('home')} type="button">
        <span className="brand-mark"><span>A</span><i>/</i><span>B</span></span>
        <span className="brand-name">Lado A <span>/</span> Lado B</span>
        <span className="brand-caption">A SHARED MUSIC ARCHIVE</span>
      </button>
      <div className="sidebar-rule" />
      <p className="nav-label">YOUR ARCHIVE</p>
      <nav className="main-nav" aria-label="Main navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={page === item.id ? 'nav-item active' : 'nav-item'}
            onClick={() => navigate(item.id)}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
            {item.id === 'recommendations' && (
              <span className="nav-count">
                {recommendations.filter(
                  (item) => item.recommendedTo !== otherUserId && item.status === 'pending',
                ).length}
              </span>
            )}
          </button>
        ))}
      </nav>
      <p className="nav-label secondary-nav-label">MORE TO EXPLORE</p>
      <nav className="main-nav" aria-label="More navigation">
        <button
          className={page === 'collections' ? 'nav-item active' : 'nav-item'}
          onClick={() => navigate('collections')}
        >
          <Icon name="grid" size={18} />
          <span>Collections</span>
        </button>
        <button
          className={page === 'stats' ? 'nav-item active' : 'nav-item'}
          onClick={() => navigate('stats')}
        >
          <Icon name="chart" size={18} />
          <span>Statistics</span>
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="side-note">
          <span className="side-note-mark">✳</span>
          <p>Good records are<br /><em>better when shared.</em></p>
        </div>
        <span className="sidebar-foot">EST. IN GOOD TASTE · 2026</span>
      </div>
    </aside>
  )
}
