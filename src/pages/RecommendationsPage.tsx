
import type { FormEvent } from 'react'
import Artwork from '../components/Artwork'
import { formatActivityDate } from '../lib/format'
import type { Album, Recommendation } from '../types'
import Icon from '../components/Icon'

type Props = {
  albums: Album[]
  recommendations: Recommendation[]
  selectedUser: 'Matheus' | 'Thiago' | null
  otherUserId: string | null
  recommendAlbumId: string
  recommendMessage: string
  recommendBusy: boolean
  recommendError: string
  onRecommendAlbumChange: (value: string) => void
  onRecommendMessageChange: (value: string) => void
  onSendRecommendation: (event: FormEvent<HTMLFormElement>) => void
  onUpdateRecommendationStatus: (item: Recommendation, status: Recommendation['status']) => void
  onSelectAlbum: (album: Album) => void
}

export default function RecommendationsPage({
  albums,
  recommendations,
  selectedUser,
  otherUserId,
  recommendAlbumId,
  recommendMessage,
  recommendBusy,
  recommendError,
  onRecommendAlbumChange,
  onRecommendMessageChange,
  onSendRecommendation,
  onUpdateRecommendationStatus,
  onSelectAlbum,
}: Props) {
  return (
    <section className="subpage recommendations-page">
      <p className="eyebrow">MUSIC, PASSED BACK AND FORTH</p><h1>Recommendations</h1>
      <p className="page-intro">Send a record across the aisle, with a note about why it deserves a listen.</p>
      <form className="recommend-compose" onSubmit={onSendRecommendation}>
        <div className="recommend-compose-heading"><div><p className="eyebrow">PASS IT ALONG</p><h2>Recommend an album</h2></div><Icon name="send" size={22} /></div>
        <label>Choose from the archive<select required value={recommendAlbumId} onChange={(event) => onRecommendAlbumChange(event.target.value)}><option value="">Select an album…</option>{albums.filter((album) => !recommendations.some((item) => item.albumId === album.id && item.recommendedTo === otherUserId)).map((album) => <option key={album.id} value={album.id}>{album.title} — {album.artist}</option>)}</select></label>
        <label>A little message <textarea value={recommendMessage} onChange={(event) => onRecommendMessageChange(event.target.value)} placeholder="What made you think they'd love this one?" rows={3} maxLength={300} /></label>
        {recommendError && <p className="spotify-error" role="alert">{recommendError}</p>}
        <button className="button button-dark" type="submit" disabled={recommendBusy || !otherUserId || !albums.length}>{recommendBusy ? 'Sending…' : 'Send recommendation'} <Icon name="arrow" size={14} /></button>
        {!otherUserId && <p className="recommend-hint">The other person needs to join the shared archive before you can send a recommendation.</p>}
      </form>
      <div className="recommendation-columns">
        <div><div className="section-heading"><div><p className="eyebrow">ON YOUR SIDE</p><h2>Waiting for you</h2></div></div>
          <div className="recommendation-list">{recommendations.filter((item) => item.recommendedTo !== otherUserId).map((item) => { const album = albums.find((entry) => entry.id === item.albumId); if (!album) return null; const sender = selectedUser === 'Matheus' ? 'Thiago' : 'Matheus'; return <article className="recommendation-card" key={item.id}><button className="recommendation-row" type="button" onClick={() => onSelectAlbum(album)}><Artwork album={album} /><span className="recommendation-row-copy"><strong>{album.title}</strong><small>{album.artist}</small><small>From {sender} · {formatActivityDate(item.createdAt)}</small>{item.message && <small className="recommendation-message">“{item.message}”</small>}</span><span className={item.status === 'listened' ? 'tag tag-done' : item.status === 'dismissed' ? 'tag' : 'tag tag-pending'}>{item.status === 'listened' ? 'Listened' : item.status === 'dismissed' ? 'Dismissed' : 'Waiting'}</span></button>{item.status === 'pending' && <div className="recommendation-actions"><button className="button button-dark button-small" type="button" onClick={() => onUpdateRecommendationStatus(item, 'listened')}>Mark listened</button><button className="button button-text button-small" type="button" onClick={() => onUpdateRecommendationStatus(item, 'dismissed')}>Dismiss</button></div>}</article> })}{!recommendations.some((item) => item.recommendedTo !== otherUserId) && <div className="empty-state"><p>Nothing waiting on your side.</p><span>When the other person recommends an album, it'll appear here.</span></div>}</div>
        </div>
        <div><div className="section-heading"><div><p className="eyebrow">ACROSS THE AISLE</p><h2>Sent by you</h2></div></div>
          <div className="recommendation-list">{recommendations.filter((item) => item.recommendedTo === otherUserId).map((item) => { const album = albums.find((entry) => entry.id === item.albumId); if (!album) return null; return <button className="recommendation-row sent-recommendation" type="button" key={item.id} onClick={() => onSelectAlbum(album)}><Artwork album={album} /><span className="recommendation-row-copy"><strong>{album.title}</strong><small>{album.artist}</small><small>Sent {formatActivityDate(item.createdAt)}</small>{item.message && <small className="recommendation-message">“{item.message}”</small>}</span><span className={item.status === 'listened' ? 'tag tag-done' : item.status === 'dismissed' ? 'tag' : 'tag tag-pending'}>{item.status === 'listened' ? 'Listened' : item.status === 'dismissed' ? 'Dismissed' : 'Waiting'}</span></button> })}{!recommendations.some((item) => item.recommendedTo === otherUserId) && <div className="empty-state"><p>You haven't sent anything yet.</p><span>Choose an album above to pass it along.</span></div>}</div>
        </div>
      </div>
    </section>
  )
}
