import type { Album } from '../types'

function Artwork({ album, large = false }: { album: Album; large?: boolean }) {
  return (
    <div className={`artwork ${album.cover.startsWith('http') ? 'spotify-artwork' : album.cover} ${large ? 'artwork-large' : ''}`} aria-label={`${album.title} artwork`}>
      {album.cover.startsWith('http') ? <img src={album.cover} alt={`${album.title} cover`} /> : <><span className="artwork-grain" /><span className="artwork-label">{album.coverLabel}</span><span className="artwork-caption">{album.artist}</span></>}
    </div>
  )
}

export default Artwork