
import Icon from '../components/Icon'
import AlbumCard from '../components/AlbumCard'
import type { Album, Page } from '../types'

type Props = {
  page: Page
  pageTitle: string
  visibleAlbums: Album[]
  search: string
  filter: string
  onSearchChange: (value: string) => void
  onFilterChange: (value: string) => void
  onAddAlbum: () => void
  onSelectAlbum: (album: Album) => void
}

export default function LibraryPage({
  page,
  pageTitle,
  visibleAlbums,
  search,
  filter,
  onSearchChange,
  onFilterChange,
  onAddAlbum,
  onSelectAlbum,
}: Props) {
  return (
    <>
      <div className="page-heading-row">
        <div><p className="eyebrow">THE RECORD SHELF</p><h1>{pageTitle}</h1><p className="page-intro">{page === 'our-collection' ? 'The records that have found a home on both sides.' : 'A growing collection of records worth keeping.'}</p></div>
        <button className="button button-dark" onClick={onAddAlbum}><Icon name="plus" size={16} /> Add an album</button>
      </div>
      <div className="library-toolbar">
        <label className="search-box"><Icon name="search" size={17} /><input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search albums, artists, genres..." /></label>
        <div className="filter-pills">{['All albums', 'Listened', 'Unlistened', 'Rated'].map((item) => <button key={item} className={filter === item ? 'filter-pill active' : 'filter-pill'} onClick={() => onFilterChange(item)}>{item}</button>)}</div>
      </div>
      <div className="results-line"><span>{visibleAlbums.length} RECORDS</span><span>Recently added <span aria-hidden="true">⌄</span></span></div>
      {visibleAlbums.length ? <div className="album-grid">{visibleAlbums.map((album) => <AlbumCard key={album.id} album={album} onSelect={onSelectAlbum} />)}</div> : <div className="empty-state"><p>No records found.</p><span>Try another search or filter.</span></div>}
    </>
  )
}
