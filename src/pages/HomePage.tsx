
import Icon from '../components/Icon'
import Artwork from '../components/Artwork'
import { formatActivityDate } from '../lib/format'
import type { Album, ActivityEvent, Recommendation, Page } from '../types'

type Props = {
  today: string
  albums: Album[]
  recommendations: Recommendation[]
  otherUserId: string | null
  activityItems: ActivityEvent[]
  featuredLyric: { text: string; song: string; artist: string }
  navigate: (page: Page) => void
  onAddAlbum: () => void
  onPickRandomAlbum: () => void
  onSelectAlbum: (album: Album) => void
}

export default function HomePage({
  today,
  albums,
  recommendations,
  otherUserId,
  activityItems,
  featuredLyric,
  navigate,
  onAddAlbum,
  onPickRandomAlbum,
  onSelectAlbum,
}: Props) {
  return (
    <>
      <section className="home-intro">
        <div><p className="eyebrow">{today.toUpperCase()} · A NOTE FROM THE ARCHIVE</p><h1>Good music<br /><em>travels between us.</em></h1><p className="home-lede">A living collection of albums we find, pass along, and come back to.</p></div>
        <div className="intro-actions"><button className="button button-dark" onClick={onAddAlbum}><Icon name="plus" size={16} /> Add an album</button><button className="button button-text" onClick={onPickRandomAlbum}><Icon name="shuffle" size={16} /> Surprise me</button></div>
        <span className="intro-stamp">SIDE A<br /><b>✳</b><br />SIDE B</span>
      </section>

      <section className="overview-strip">
        <div><span className="metric-number">{albums.length.toString().padStart(2, '0')}</span><span className="metric-label">ALBUMS IN THE ARCHIVE</span></div>
        <div><span className="metric-number">{albums.filter((album) => album.mine && album.his).length.toString().padStart(2, '0')}</span><span className="metric-label">ON BOTH SHELVES</span></div>
        <div><span className="metric-number">{albums.filter((album) => album.recommendedBy).length.toString().padStart(2, '0')}</span><span className="metric-label">RECOMMENDATIONS</span></div>
        <div><span className="metric-number">{albums.filter((album) => album.listenedByMe && album.listenedByHim).length.toString().padStart(2, '0')}</span><span className="metric-label">LISTENED TOGETHER</span></div>
      </section>

      <div className="home-columns">
        <section className="home-section waiting-section">
          <div className="section-heading"><div><p className="eyebrow">THE NEXT LISTEN</p><h2>Waiting for you</h2></div><button className="text-link" onClick={() => navigate('recommendations')}>All recommendations <Icon name="arrow" size={14} /></button></div>
          <div className="recommendation-feature">{(() => { const next = recommendations.find((item) => item.recommendedTo !== otherUserId && item.status === 'pending'); const album = next ? albums.find((entry) => entry.id === next.albumId) : undefined; return next && album ? <><Artwork album={album} large /><div className="recommendation-copy"><span className="status-label"><i /> FROM THE OTHER SIDE</span><h3>{album.title}</h3><p className="muted">{album.artist}</p>{next.message && <p className="recommendation-message">“{next.message}”</p>}<button className="button button-dark button-small" onClick={() => navigate('recommendations')}>See recommendation <Icon name="arrow" size={14} /></button></div></> : <div className="empty-state"><p>No recommendations waiting.</p><span>Send a record to the other side.</span></div> })()}</div>
          <div className="section-heading activity-heading"><div><p className="eyebrow">LITTLE BY LITTLE</p><h2>Recent activity</h2></div><span className="quiet-label">A SHARED TIMELINE</span></div>
          <div className="activity-list">{activityItems.length ? activityItems.map((item) => <button className="activity-item" type="button" key={item.id} onClick={() => onSelectAlbum(item.album)}><Artwork album={item.album} /><div><p><strong>{item.userName}</strong> {item.action} <strong>{item.album.title}</strong></p><span>{item.album.artist} · {formatActivityDate(item.createdAt)}</span>{item.detail && <span className="activity-detail">“{item.detail}”</span>}</div><i className="activity-dot" /></button>) : <div className="empty-state"><p>Your archive starts here.</p><span>Import an album or update a record to see activity here.</span></div>}</div>
        </section>

        <aside className="home-aside">
          <section className="aside-section">
            <div className="section-heading"><div><p className="eyebrow">FRESH ON THE SHELF</p><h2>Recently added</h2></div><button className="icon-link" onClick={() => navigate('my-library')} aria-label="Open library"><Icon name="arrow" /></button></div>
            {albums.slice(0, 3).map((album) => <button className="recent-album" key={album.id} onClick={() => onSelectAlbum(album)}><Artwork album={album} /><span className="recent-copy"><strong>{album.title}</strong><small>{album.artist}</small><small className="recent-added">{album.mine ? 'IN YOUR LIBRARY' : 'SHARED ARCHIVE'}</small></span><Icon name="arrow" size={15} /></button>)}{!albums.length && <p className="muted">No albums yet. Add your first record.</p>}
          </section>
          <section className="random-card">
            <span className="random-ornament">✳</span><p className="eyebrow">NEED A PLACE TO START?</p><h2>Let the records<br /><em>decide.</em></h2><p>Pick something neither of you has heard yet.</p><button className="button button-light" onClick={onPickRandomAlbum}><Icon name="shuffle" size={16} /> Find a random album</button>
          </section>
          <section className="aside-note"><span>“</span><p>{featuredLyric.text}</p><small>— {featuredLyric.song.toUpperCase()} · {featuredLyric.artist.toUpperCase()}</small></section>
        </aside>
      </div>
    </>
  )
}
