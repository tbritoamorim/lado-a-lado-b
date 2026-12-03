
import type { Album } from '../types'

type Props = {
  albums: Album[]
}

export default function StatsPage({ albums }: Props) {
  return (
    <section className="subpage">
      <p className="eyebrow">THE NUMBERS BEHIND THE NOISE</p>
      <h1>By the numbers</h1>
      <p className="page-intro">A few patterns from the music we've been sharing.</p>
      <div className="stats-grid">
        <div className="stat-card"><span>ALBUMS CATALOGED</span><strong>{albums.length}</strong><small>Across both libraries</small></div>
        <div className="stat-card"><span>SHARED ALBUMS</span><strong>{albums.filter((album) => album.mine && album.his).length}</strong><small>On both shelves</small></div>
        <div className="stat-card"><span>AVERAGE YOUR RATING</span><strong>4.6</strong><small>Out of 5 stars</small></div>
        <div className="stat-card"><span>AVERAGE HIS RATING</span><strong>4.4</strong><small>Out of 5 stars</small></div>
      </div>
      <div className="genre-panel">
        <div className="section-heading"><div><p className="eyebrow">A SHARED SOUND</p><h2>Genres in the archive</h2></div></div>
        {[
          ['Indie rock', 82],
          ['Art rock', 66],
          ['Dream pop', 52],
          ['Shoegaze', 38],
          ['Post-punk', 29],
        ].map(([genre, value]) => (
          <div className="genre-row" key={genre as string}>
            <span>{genre}</span>
            <div className="genre-track"><i style={{ width: `${value}%` }} /></div>
            <small>{value}%</small>
          </div>
        ))}
      </div>
    </section>
  )
}
