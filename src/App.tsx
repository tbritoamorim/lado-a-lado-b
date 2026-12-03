import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import { supabase, supabaseConfigured } from './lib/supabase'
import HomePage from './pages/HomePage'
import Icon from './components/Icon'
import Artwork from './components/Artwork'
import Rating from './components/Rating'
import AlbumCard from './components/AlbumCard'
import ArchiveSkeleton from './components/skeletons/ArchiveSkeleton'
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import PageFooter from './components/layout/PageFooter'
import { catalogLyrics, navItems } from './constants'
import { formatActivityDate } from './lib/format'
import type { Page, SpotifyAlbumDetails, Album, ActivityEvent, Recommendation } from './types'
import useAuth from './hooks/useAuth'
import useTheme from './hooks/useTheme'
import useArchive from './hooks/useArchive'
import useSpotify from './hooks/useSpotify'

function App() {
  const [page, setPage] = useState<Page>('home')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All albums')
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null)
  const [randomAlbum, setRandomAlbum] = useState<Album | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [toast, setToast] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { darkMode, toggleTheme } = useTheme()
  const [featuredLyric] = useState(() => catalogLyrics[Math.floor(Math.random() * catalogLyrics.length)])

  const {
    selectedUser,
    setSelectedUser,
    authLoading,
    authBusy,
    authMode,
    setAuthMode,
    authEmail,
    setAuthEmail,
    authDisplayName,
    setAuthDisplayName,
    authPassword,
    setAuthPassword,
    authError,
    setAuthError,
    authMessage,
    setAuthMessage,
    passwordRecoveryMode,
    setPasswordRecoveryMode,
    requestPasswordReset,
    submitAuth,
  } = useAuth()

  const {
    albums,
    setAlbums,
    activityItems,
    setActivityItems,
    recommendations,
    setRecommendations,
    otherUserId,
    setOtherUserId,
    householdId,
    setHouseholdId,
    databaseLoading,
    databaseError,
    setDatabaseError,
    recommendAlbumId,
    setRecommendAlbumId,
    recommendMessage,
    setRecommendMessage,
    recommendBusy,
    recommendError,
    setRecommendError,
    saveOwnAlbumData,
    sendRecommendation,
    updateRecommendationStatus,
  } = useArchive(selectedUser, setSelectedAlbum, setToast)

  const {
    spotifyAccount,
    spotifyResults,
    spotifyQuery,
    setSpotifyQuery,
    spotifyLoading,
    spotifyError,
    spotifyDetailsLoading,
    spotifyDetailsError,
    connectSpotify,
    disconnectSpotify,
    importSpotifyAlbum,
  } = useSpotify(
    selectedUser,
    setSelectedUser,
    selectedAlbum,
    setSelectedAlbum,
    albums,
    setAlbums,
    setActivityItems,
    showAdd,
    householdId,
    passwordRecoveryMode,
    setToast,
  )

  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const pageTitle = navItems.find((item) => item.id === page)?.label ?? (page === 'collections' ? 'Collections' : 'Statistics')

  const visibleAlbums = useMemo(() => {
    let result = albums
    if (page === 'my-library') result = result.filter((album) => album.mine)
    if (page === 'his-library') result = result.filter((album) => album.his)
    if (page === 'our-collection') result = result.filter((album) => album.mine && album.his)
    if (filter === 'Listened') result = result.filter((album) => page === 'his-library' ? album.listenedByHim : album.listenedByMe)
    if (filter === 'Unlistened') result = result.filter((album) => page === 'his-library' ? !album.listenedByHim : !album.listenedByMe)
    if (filter === 'Rated') result = result.filter((album) => page === 'his-library' ? album.hisRating !== undefined : album.myRating !== undefined)
    if (search.trim()) {
      const query = search.toLowerCase()
      result = result.filter((album) => `${album.title} ${album.artist} ${album.genre}`.toLowerCase().includes(query))
    }
    return result
  }, [albums, filter, page, search])

  const navigate = (next: Page) => {
    setPage(next)
    setSearch('')
    setFilter('All albums')
    setSelectedAlbum(null)
    setMobileNavOpen(false)
  }

  const pickRandomAlbum = () => {
    if (!albums.length) { setToast('Add your first album to get started.'); return }
    const unheardByBoth = albums.filter((album) => !album.listenedByMe && !album.listenedByHim)
    const unheardByMe = albums.filter((album) => !album.listenedByMe)
    const choices = unheardByBoth.length ? unheardByBoth : unheardByMe.length ? unheardByMe : albums
    setRandomAlbum(choices[Math.floor(Math.random() * choices.length)])
  }

  const renderLibrary = () => (
    <>
      <div className="page-heading-row">
        <div><p className="eyebrow">THE RECORD SHELF</p><h1>{pageTitle}</h1><p className="page-intro">{page === 'our-collection' ? 'The records that have found a home on both sides.' : 'A growing collection of records worth keeping.'}</p></div>
        <button className="button button-dark" onClick={() => setShowAdd(true)}><Icon name="plus" size={16} /> Add an album</button>
      </div>
      <div className="library-toolbar">
        <label className="search-box"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search albums, artists, genres..." /></label>
        <div className="filter-pills">{['All albums', 'Listened', 'Unlistened', 'Rated'].map((item) => <button key={item} className={filter === item ? 'filter-pill active' : 'filter-pill'} onClick={() => setFilter(item)}>{item}</button>)}</div>
      </div>
      <div className="results-line"><span>{visibleAlbums.length} RECORDS</span><span>Recently added <span aria-hidden="true">⌄</span></span></div>
      {visibleAlbums.length ? <div className="album-grid">{visibleAlbums.map((album) => <AlbumCard key={album.id} album={album} onSelect={setSelectedAlbum} />)}</div> : <div className="empty-state"><p>No records found.</p><span>Try another search or filter.</span></div>}
    </>
  )

  const switchUser = async () => {
    if (supabase) await supabase.auth.signOut()
    setSelectedUser(null); setAlbums([]); setRecommendations([]); setOtherUserId(null); setHouseholdId(null); setSelectedAlbum(null); setRandomAlbum(null); setShowAdd(false)
  }

  if (authLoading) return <div className={darkMode ? 'app-shell dark-mode profile-screen' : 'app-shell profile-screen'}><p className="profile-intro">Opening the archive…</p></div>

  if (!supabaseConfigured || !supabase) return <div className="app-shell profile-screen"><div className="auth-card"><p className="eyebrow">SETUP REQUIRED</p><h1>Connect the<br /><em>archive.</em></h1><p className="profile-intro">Add your Supabase project URL and publishable key to .env.local, then restart Vite.</p></div></div>

  if (!selectedUser && !passwordRecoveryMode) {
    return (
      <div className={darkMode ? 'app-shell dark-mode profile-screen' : 'app-shell profile-screen'}>
        <div className="auth-card">
          <div className="profile-brand"><span className="brand-mark"><span>A</span><i>/</i><span>B</span></span><span className="brand-name">Lado A <span>/</span> Lado B</span><span className="brand-caption">A SHARED MUSIC ARCHIVE</span></div>
          <p className="eyebrow">TWO SIDES, ONE COLLECTION</p>
          <h1>{passwordRecoveryMode ? <>Reset your<br /><em>password.</em></> : authMode === 'login' ? <>Welcome<br /><em>back.</em></> : <>Join the<br /><em>archive.</em></>}</h1>
          <p className="profile-intro">{passwordRecoveryMode ? 'Choose a new password for your account.' : authMode === 'login' ? 'Sign in to your side of the archive.' : 'Create your personal account to join the shared archive.'}</p>
          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === 'signup' && <label>Which side is yours?<select value={authDisplayName} onChange={(event) => setAuthDisplayName(event.target.value as 'Matheus' | 'Thiago')}><option value="Matheus">Matheus · Side A</option><option value="Thiago">Thiago · Side B</option></select></label>}
            {!passwordRecoveryMode && <label>Email address<input type="email" autoComplete="email" required value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="you@example.com" /></label>}
            <label>{passwordRecoveryMode ? 'New password' : 'Password'}<input type="password" autoComplete={passwordRecoveryMode || authMode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="At least 6 characters" /></label>
            {authError && <p className="spotify-error" role="alert">{authError}</p>}
            {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
            <button className="button button-dark auth-submit" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : passwordRecoveryMode ? 'Save new password' : authMode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
          {!passwordRecoveryMode && authMode === 'login' && <button className="button button-text auth-mode-toggle" type="button" onClick={() => void requestPasswordReset()} disabled={authBusy}>Forgot password?</button>}
          {!passwordRecoveryMode && <button className="button button-text auth-mode-toggle" type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); setAuthMessage('') }}>{authMode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>}
        </div>
        <button className="profile-theme-toggle theme-toggle" onClick={toggleTheme} type="button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={darkMode ? 'sun' : 'moon'} size={18} /></button>
      </div>
    )
  }

  return (
    <div className={darkMode ? 'app-shell dark-mode' : 'app-shell'}>
      <Sidebar
        page={page}
        navigate={navigate}
        recommendations={recommendations}
        otherUserId={otherUserId}
        mobileNavOpen={mobileNavOpen}
      />

      <main className="main-area">
        {databaseError && <div className="database-error" role="alert">{databaseError}</div>}
        <Topbar
          today={today}
          pageTitle={pageTitle}
          selectedUser={selectedUser}
          darkMode={darkMode}
          onToggleMobileNav={() => setMobileNavOpen((open) => !open)}
          onSwitchUser={switchUser}
          onToggleTheme={toggleTheme}
          onAddAlbum={() => setShowAdd(true)}
        />

        <div className="page-content">
          {databaseLoading ? <ArchiveSkeleton page={page} /> : <>
          {page === 'home' && (
            <HomePage
              today={today}
              albums={albums}
              recommendations={recommendations}
              otherUserId={otherUserId}
              activityItems={activityItems}
              featuredLyric={featuredLyric}
              navigate={navigate}
              onAddAlbum={() => setShowAdd(true)}
              onPickRandomAlbum={pickRandomAlbum}
              onSelectAlbum={setSelectedAlbum}
            />
          )}

          {(page === 'my-library' || page === 'his-library' || page === 'our-collection') && renderLibrary()}

          {page === 'recommendations' && (
            <section className="subpage recommendations-page">
            <p className="eyebrow">MUSIC, PASSED BACK AND FORTH</p><h1>Recommendations</h1>
            <p className="page-intro">Send a record across the aisle, with a note about why it deserves a listen.</p>
            <form className="recommend-compose" onSubmit={sendRecommendation}>
              <div className="recommend-compose-heading"><div><p className="eyebrow">PASS IT ALONG</p><h2>Recommend an album</h2></div><Icon name="send" size={22} /></div>
              <label>Choose from the archive<select required value={recommendAlbumId} onChange={(event) => setRecommendAlbumId(event.target.value)}><option value="">Select an album…</option>{albums.filter((album) => !recommendations.some((item) => item.albumId === album.id && item.recommendedTo === otherUserId)).map((album) => <option key={album.id} value={album.id}>{album.title} — {album.artist}</option>)}</select></label>
              <label>A little message <textarea value={recommendMessage} onChange={(event) => setRecommendMessage(event.target.value)} placeholder="What made you think they'd love this one?" rows={3} maxLength={300} /></label>
              {recommendError && <p className="spotify-error" role="alert">{recommendError}</p>}
              <button className="button button-dark" type="submit" disabled={recommendBusy || !otherUserId || !albums.length}>{recommendBusy ? 'Sending…' : 'Send recommendation'} <Icon name="arrow" size={14} /></button>
              {!otherUserId && <p className="recommend-hint">The other person needs to join the shared archive before you can send a recommendation.</p>}
            </form>
            <div className="recommendation-columns">
              <div><div className="section-heading"><div><p className="eyebrow">ON YOUR SIDE</p><h2>Waiting for you</h2></div></div>
                <div className="recommendation-list">{recommendations.filter((item) => item.recommendedTo !== otherUserId).map((item) => { const album = albums.find((entry) => entry.id === item.albumId); if (!album) return null; const sender = selectedUser === 'Matheus' ? 'Thiago' : 'Matheus'; return <article className="recommendation-card" key={item.id}><button className="recommendation-row" type="button" onClick={() => setSelectedAlbum(album)}><Artwork album={album} /><span className="recommendation-row-copy"><strong>{album.title}</strong><small>{album.artist}</small><small>From {sender} · {formatActivityDate(item.createdAt)}</small>{item.message && <small className="recommendation-message">“{item.message}”</small>}</span><span className={item.status === 'listened' ? 'tag tag-done' : item.status === 'dismissed' ? 'tag' : 'tag tag-pending'}>{item.status === 'listened' ? 'Listened' : item.status === 'dismissed' ? 'Dismissed' : 'Waiting'}</span></button>{item.status === 'pending' && <div className="recommendation-actions"><button className="button button-dark button-small" type="button" onClick={() => void updateRecommendationStatus(item, 'listened')}>Mark listened</button><button className="button button-text button-small" type="button" onClick={() => void updateRecommendationStatus(item, 'dismissed')}>Dismiss</button></div>}</article> })}{!recommendations.some((item) => item.recommendedTo !== otherUserId) && <div className="empty-state"><p>Nothing waiting on your side.</p><span>When the other person recommends an album, it'll appear here.</span></div>}</div>
              </div>
              <div><div className="section-heading"><div><p className="eyebrow">ACROSS THE AISLE</p><h2>Sent by you</h2></div></div>
                <div className="recommendation-list">{recommendations.filter((item) => item.recommendedTo === otherUserId).map((item) => { const album = albums.find((entry) => entry.id === item.albumId); if (!album) return null; return <button className="recommendation-row sent-recommendation" type="button" key={item.id} onClick={() => setSelectedAlbum(album)}><Artwork album={album} /><span className="recommendation-row-copy"><strong>{album.title}</strong><small>{album.artist}</small><small>Sent {formatActivityDate(item.createdAt)}</small>{item.message && <small className="recommendation-message">“{item.message}”</small>}</span><span className={item.status === 'listened' ? 'tag tag-done' : item.status === 'dismissed' ? 'tag' : 'tag tag-pending'}>{item.status === 'listened' ? 'Listened' : item.status === 'dismissed' ? 'Dismissed' : 'Waiting'}</span></button> })}{!recommendations.some((item) => item.recommendedTo === otherUserId) && <div className="empty-state"><p>You haven't sent anything yet.</p><span>Choose an album above to pass it along.</span></div>}</div>
              </div>
            </div>
          </section>
          )}

          {page === 'collections' && (
            <section className="subpage"><p className="eyebrow">A RECORD FOR EVERY MOOD</p><h1>Collections</h1><p className="page-intro">Little shelves within the bigger one. Gather albums around a feeling, a memory, or a passing obsession.</p><div className="collection-grid"><button className="collection-card collection-one" onClick={() => navigate('our-collection')}><span>01 / SHARED</span><h2>On repeat,<br /><em>together.</em></h2><small>Albums we've both spent time with</small></button><button className="collection-card collection-two" onClick={() => navigate('my-library')}><span>02 / YOUR SIDE</span><h2>Personal<br /><em>favorites.</em></h2><small>The records that stay with you</small></button><button className="collection-card collection-three" onClick={() => navigate('recommendations')}><span>03 / TO EXPLORE</span><h2>For a rainy<br /><em>afternoon.</em></h2><small>Things waiting to be discovered</small></button></div></section>
          )}

          {page === 'stats' && (
            <section className="subpage"><p className="eyebrow">THE NUMBERS BEHIND THE NOISE</p><h1>By the numbers</h1><p className="page-intro">A few patterns from the music we've been sharing.</p><div className="stats-grid"><div className="stat-card"><span>ALBUMS CATALOGED</span><strong>{albums.length}</strong><small>Across both libraries</small></div><div className="stat-card"><span>SHARED ALBUMS</span><strong>{albums.filter((album) => album.mine && album.his).length}</strong><small>On both shelves</small></div><div className="stat-card"><span>AVERAGE YOUR RATING</span><strong>4.6</strong><small>Out of 5 stars</small></div><div className="stat-card"><span>AVERAGE HIS RATING</span><strong>4.4</strong><small>Out of 5 stars</small></div></div><div className="genre-panel"><div className="section-heading"><div><p className="eyebrow">A SHARED SOUND</p><h2>Genres in the archive</h2></div></div>{[['Indie rock',82],['Art rock',66],['Dream pop',52],['Shoegaze',38],['Post-punk',29]].map(([genre, value]) => <div className="genre-row" key={genre as string}><span>{genre}</span><div className="genre-track"><i style={{ width: `${value}%` }} /></div><small>{value}%</small></div>)}</div></section>
          )}
          </>}
        </div>
        <PageFooter />
      </main>

      {(selectedAlbum || randomAlbum || showAdd) && (
        <div className="modal-backdrop" onClick={() => { setSelectedAlbum(null); setRandomAlbum(null); setShowAdd(false) }}>
          <section className="modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => { setSelectedAlbum(null); setRandomAlbum(null); setShowAdd(false) }} aria-label="Close"><Icon name="close" /></button>
            {selectedAlbum && <><Artwork album={selectedAlbum} large /><p className="eyebrow modal-eyebrow">FROM THE ARCHIVE · {selectedAlbum.year}</p><h2>{selectedAlbum.title}</h2><p className="muted">{selectedAlbum.artist}</p>{selectedAlbum.spotifyDetails ? <><div className="spotify-album-facts"><span>{selectedAlbum.spotifyDetails.albumType}</span><span>{selectedAlbum.spotifyDetails.releaseDate || selectedAlbum.year}</span><span>{selectedAlbum.spotifyDetails.totalTracks} tracks</span></div><a className="spotify-open-link" href={selectedAlbum.spotifyDetails.spotifyUrl} target="_blank" rel="noreferrer"><span className="spotify-mark">●</span> Open in Spotify ↗</a><section className="spotify-track-section"><div className="spotify-track-heading"><h3>Tracklist</h3><span>{selectedAlbum.spotifyDetails.trackTotal} tracks</span></div><ol className="spotify-track-list">{selectedAlbum.spotifyDetails.tracks.map((track) => <li key={track.id}><span className="spotify-track-number">{track.trackNumber}</span><span className="spotify-track-name">{track.name}{track.explicit && <small className="spotify-explicit">E</small>}</span><time>{Math.floor(track.durationMs / 60000)}:{String(Math.floor((track.durationMs % 60000) / 1000)).padStart(2, '0')}</time></li>)}</ol>{selectedAlbum.spotifyDetails.trackTotal > selectedAlbum.spotifyDetails.tracks.length && <p className="spotify-track-more">Showing {selectedAlbum.spotifyDetails.tracks.length} of {selectedAlbum.spotifyDetails.trackTotal} tracks.</p>}</section><p className="spotify-attribution">Album information and artwork from Spotify.</p></> : spotifyDetailsLoading ? <p className="spotify-details-status">Loading album details from Spotify…</p> : spotifyDetailsError ? <p className="spotify-error" role="alert">{spotifyDetailsError}</p> : selectedAlbum.spotifyId ? <p className="spotify-details-status">Spotify details are not available right now.</p> : <p className="muted">{selectedAlbum.genre}</p>}<div className="modal-ratings"><div><small>YOUR RATING</small><select aria-label="Your rating" value={selectedAlbum.myRating ?? ''} onChange={(event) => void saveOwnAlbumData(selectedAlbum, { rating: event.target.value === '' ? null : Number(event.target.value) })}><option value="">Not rated</option>{[0.5,1,1.5,2,2.5,3,3.5,4,4.5,5].map((rating) => <option key={rating} value={rating}>{rating.toFixed(1)} / 5</option>)}</select></div><div><small>HIS RATING</small><Rating value={selectedAlbum.hisRating} /></div></div><label className="modal-listened"><input type="checkbox" checked={selectedAlbum.listenedByMe} onChange={(event) => void saveOwnAlbumData(selectedAlbum, { listened: event.target.checked })} /> I have listened to this album</label><p className="modal-note">{selectedAlbum.note ?? 'No notes yet. A good place to remember what this album means to you.'}</p><button className="button button-dark modal-action" onClick={() => setSelectedAlbum(null)}>Back to the archive</button></>}
            {randomAlbum && <><p className="eyebrow modal-eyebrow">THE RECORDS HAVE DECIDED</p><Artwork album={randomAlbum} large /><h2>{randomAlbum.title}</h2><p className="muted">{randomAlbum.artist} · {randomAlbum.year}</p><p className="modal-note">A little nudge toward something new. Give this one a spin.</p><button className="button button-dark modal-action" onClick={() => { setSelectedAlbum(randomAlbum); setRandomAlbum(null) }}>Take a closer look <Icon name="arrow" size={15} /></button><button className="button button-text modal-action" onClick={pickRandomAlbum}>Try another record <Icon name="shuffle" size={15} /></button></>}
            {showAdd && <><p className="eyebrow modal-eyebrow">GROW THE ARCHIVE</p><h2>Add an album</h2><p className="muted">Search Spotify and add a record to your side of the archive.</p><div className="spotify-connect-row">{spotifyAccount ? <><span className="spotify-connected"><i /> Connected as <strong>{spotifyAccount.displayName}</strong></span><button className="button button-text" onClick={disconnectSpotify}>Disconnect</button></> : <button className="button button-dark" onClick={() => void connectSpotify()}><span className="spotify-mark">●</span> Connect {selectedUser}'s Spotify</button>}</div>{spotifyAccount && <><form className="spotify-search" onSubmit={(event) => event.preventDefault()}><input type="search" value={spotifyQuery} onChange={(event) => setSpotifyQuery(event.target.value)} placeholder="Start typing an album or artist..." aria-label="Search Spotify albums" /></form>{spotifyQuery.trim().length < 2 && <p className="spotify-details-status">Type at least 2 characters to search.</p>}{spotifyLoading && <p className="spotify-details-status">Searching Spotify…</p>}{spotifyResults.length > 0 && <div className="spotify-results">{spotifyResults.map((item) => <div className="add-option spotify-result" key={item.id}><span className="spotify-cover">{item.images?.[0]?.url && <img src={item.images[0].url} alt="" />}</span><span><strong>{item.name}</strong><small>{item.artists?.map((artist: any) => artist.name).join(', ')} · {(item.release_date || '').slice(0, 4)}</small></span><button type="button" onClick={() => void importSpotifyAlbum(item)} disabled={spotifyLoading} aria-label={`Add ${item.name}`} title={spotifyLoading ? 'Adding album…' : 'Add to your library'}><Icon name={spotifyLoading ? 'loader' : 'plus'} /></button></div>)}</div>}</>}{spotifyError && <p className="spotify-error" role="alert">{spotifyError}</p>}</>}
          </section>
        </div>
      )}
      {toast && <div className="toast"><Icon name="check" size={16} />{toast}</div>}
    </div>
  )
}

export default App
