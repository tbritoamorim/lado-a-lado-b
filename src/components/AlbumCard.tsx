import type { Album } from '../types'
import Artwork from './Artwork'
import Rating from './Rating'

function AlbumCard({ album, onSelect }: { album: Album; onSelect: (album: Album) => void }) {
  return (
    <button className="album-card" onClick={() => onSelect(album)} type="button">
      <Artwork album={album} />
      <span className="album-card-title">{album.title}</span>
      <span className="album-card-artist">{album.artist}</span>
      <span className="album-card-meta"><Rating value={album.myRating} /><span>{album.year}</span></span>
    </button>
  )
}

export default AlbumCard