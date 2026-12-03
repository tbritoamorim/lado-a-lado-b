import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import './styles/layout.css'
import './styles/covers.css'
import './styles/buttons.css'
import './styles/navigation.css';
import './styles/topbar.css';
import './styles/components/controls.css';
import './styles/components/spotify.css';
import './styles/components/spotify-album.css';
import './styles/components/activity.css';
import './styles/components/recommend-compose.css';
import './styles/components/skeleton.css';
import './styles/components/modal.css';
import './styles/components/toast.css';
import './styles/components/shared.css';
import "./styles/pages/home.css";
import "./styles/pages/library.css";
import "./styles/pages/recommendations.css";
import "./styles/pages/collections.css";    
import "./styles/pages/stats.css";      
import './styles/pages/auth.css';    
import './styles/pages/profile.css';
import './styles/theme.css';


import { supabase, supabaseConfigured } from './lib/supabase'
import HomePage from './pages/HomePage'
import LibraryPage from './pages/LibraryPage'
import RecommendationsPage from './pages/RecommendationsPage'
import CollectionsPage from './pages/CollectionsPage'
import StatsPage from './pages/StatsPage'
import AuthPage from './pages/AuthPage'
import Icon from './components/Icon'
import Artwork from './components/Artwork'
import Rating from './components/Rating'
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

  const switchUser = async () => {
    if (supabase) await supabase.auth.signOut()
    setSelectedUser(null); setAlbums([]); setRecommendations([]); setOtherUserId(null); setHouseholdId(null); setSelectedAlbum(null); setRandomAlbum(null); setShowAdd(false)
  }

  if (authLoading) return <div className={darkMode ? 'app-shell dark-mode profile-screen' : 'app-shell profile-screen'}><p className="profile-intro">Opening the archive…</p></div>

  if (!supabaseConfigured || !supabase) return <div className="app-shell profile-screen"><div className="auth-card"><p className="eyebrow">SETUP REQUIRED</p><h1>Connect the<br /><em>archive.</em></h1><p className="profile-intro">Add your Supabase project URL and publishable key to .env.local, then restart Vite.</p></div></div>

  if (!selectedUser && !passwordRecoveryMode) {
    return (
      <AuthPage
        darkMode={darkMode}
        passwordRecoveryMode={passwordRecoveryMode}
        authMode={authMode}
        authDisplayName={authDisplayName}
        authEmail={authEmail}
        authPassword={authPassword}
        authError={authError}
        authMessage={authMessage}
        authBusy={authBusy}
        onSetAuthMode={setAuthMode}
        onSetAuthDisplayName={setAuthDisplayName}
        onSetAuthEmail={setAuthEmail}
        onSetAuthPassword={setAuthPassword}
        onSetAuthError={setAuthError}
        onSetAuthMessage={setAuthMessage}
        onSubmitAuth={submitAuth}
        onRequestPasswordReset={() => void requestPasswordReset()}
        onToggleTheme={toggleTheme}
      />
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
            {(page === 'my-library' || page === 'his-library' || page === 'our-collection') && (
              <LibraryPage
                page={page}
                pageTitle={pageTitle}
                visibleAlbums={visibleAlbums}
                search={search}
                filter={filter}
                onSearchChange={setSearch}
                onFilterChange={setFilter}
                onAddAlbum={() => setShowAdd(true)}
                onSelectAlbum={setSelectedAlbum}
              />
            )}

          {page === 'recommendations' && (
            <RecommendationsPage
              albums={albums}
              recommendations={recommendations}
              selectedUser={selectedUser}
              otherUserId={otherUserId}
              recommendAlbumId={recommendAlbumId}
              recommendMessage={recommendMessage}
              recommendBusy={recommendBusy}
              recommendError={recommendError}
              onRecommendAlbumChange={setRecommendAlbumId}
              onRecommendMessageChange={setRecommendMessage}
              onSendRecommendation={sendRecommendation}
              onUpdateRecommendationStatus={(item, status) => {
                void updateRecommendationStatus(item, status)
              }}
              onSelectAlbum={setSelectedAlbum}
            />
          )}

          {page === 'collections' && (
            <CollectionsPage navigate={navigate} />
          )}

          {page === 'stats' && (
            <StatsPage albums={albums} />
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
