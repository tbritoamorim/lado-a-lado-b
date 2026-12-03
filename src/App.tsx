import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import './App.css'
import { supabase, supabaseConfigured } from './lib/supabase'
import matheusAvatar from './assets/avatars/matheus.jpg'
import thiagoAvatar from './assets/avatars/thiago.jpg'

type Page = 'home' | 'my-library' | 'his-library' | 'recommendations' | 'our-collection' | 'collections' | 'stats'
type SpotifyAlbumDetails = {
  albumType: string
  releaseDate: string
  releaseDatePrecision: string
  totalTracks: number
  spotifyUrl: string
  tracks: Array<{ id: string; name: string; trackNumber: number; discNumber: number; durationMs: number; explicit: boolean }>
  trackTotal: number
}

type Album = {
  id: string
  title: string
  artist: string
  year: number
  genre: string
  cover: string
  coverLabel: string
  myRating?: number
  hisRating?: number
  mine: boolean
  his: boolean
  listenedByMe: boolean
  listenedByHim: boolean
  recommendedBy?: 'me' | 'him'
  note?: string
  spotifyId?: string
  spotifyDetails?: SpotifyAlbumDetails
  addedBy?: string
}

type ActivityEvent = {
  id: string
  userName: string
  action: string
  album: Album
  createdAt: string
  detail?: string
}

type Recommendation = {
  id: string
  albumId: string
  recommendedBy: string
  recommendedTo: string
  message: string
  status: 'pending' | 'listened' | 'dismissed'
  createdAt: string
}

const formatActivityDate = (value: string) => {
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return ''
  const seconds = Math.round((timestamp - Date.now()) / 1000)
  const ranges: Array<[Intl.RelativeTimeFormatUnit, number]> = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  for (const [unit, size] of ranges) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}


const catalogLyrics = [
  { text: "Just 'cause you feel it doesn't mean it's there.", song: "Weird Fishes/Arpeggi", artist: "Radiohead" },
  { text: "When the sun hits.", song: "When the Sun Hits", artist: "Slowdive" },
  { text: "I wanna be forgotten.", song: "You Only Live Once", artist: "The Strokes" },
]

const navItems: { id: Page; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'my-library', label: 'My library', icon: 'library' },
  { id: 'his-library', label: 'His library', icon: 'user' },
  { id: 'recommendations', label: 'Recommendations', icon: 'send' },
  { id: 'our-collection', label: 'Our collection', icon: 'disc' },
]

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const shapes: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    library: <><path d="M4 4.5h15a1 1 0 0 1 1 1V20H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z" /><path d="M7 8h9M7 12h9M7 16h5" /></>,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.2 3.1-5 7-5s6.3 1.8 7 5" /></>,
    send: <><path d="m21 3-7.5 18-3.8-7.7L2 9.5 21 3Z" /><path d="M9.7 13.3 21 3" /></>,
    disc: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.2" /><path d="M12 3v2M21 12h-2M12 21v-2M3 12h2" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    shuffle: <><path d="m16 3 5 5-5 5M4 7h3c5 0 5 10 10 10h4M16 16l5 5-5-5" /><path d="M4 17h3c1.5 0 2.5-1 3.4-2.5M14 7.5c.9-1.5 1.9-2.5 3-2.5h4" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-7" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    moon: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...common}>{shapes[name] ?? shapes.disc}</svg>
}

function Artwork({ album, large = false }: { album: Album; large?: boolean }) {
  return (
    <div className={`artwork ${album.cover.startsWith('http') ? 'spotify-artwork' : album.cover} ${large ? 'artwork-large' : ''}`} aria-label={`${album.title} artwork`}>
      {album.cover.startsWith('http') ? <img src={album.cover} alt={`${album.title} cover`} /> : <><span className="artwork-grain" /><span className="artwork-label">{album.coverLabel}</span><span className="artwork-caption">{album.artist}</span></>}
    </div>
  )
}

function Rating({ value }: { value?: number }) {
  if (value === undefined) return <span className="rating-empty">Not rated</span>
  return <span className="rating"><span className="rating-star">★</span> {value.toFixed(1).replace('.0', '')}</span>
}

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

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span className={'skeleton-block ' + className} aria-hidden="true" />
}

function ArchiveSkeleton({ page }: { page: Page }) {
  if (page === 'home') return <div className="archive-skeleton" aria-label="Loading home">
    <section className="skeleton-hero"><div><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-title" /><SkeletonBlock className="skeleton-copy" /><SkeletonBlock className="skeleton-copy short" /></div><SkeletonBlock className="skeleton-stamp" /></section>
    <div className="skeleton-metrics">{[1,2,3,4].map((n) => <div key={n}><SkeletonBlock className="skeleton-number" /><SkeletonBlock className="skeleton-label" /></div>)}</div>
    <div className="skeleton-home-columns"><div><SkeletonBlock className="skeleton-heading" /><SkeletonBlock className="skeleton-feature" /><SkeletonBlock className="skeleton-heading activity" />{[1,2,3].map((n) => <div className="skeleton-activity" key={n}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}</div><aside><SkeletonBlock className="skeleton-heading" />{[1,2,3].map((n) => <div className="skeleton-activity" key={n}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}<SkeletonBlock className="skeleton-feature side" /></aside></div>
  </div>
  if (page === 'my-library' || page === 'his-library' || page === 'our-collection') return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><div className="skeleton-toolbar"><SkeletonBlock className="skeleton-search" /><SkeletonBlock className="skeleton-filter" /></div><div className="skeleton-album-grid">{Array.from({length:8},(_,n)=><div key={n}><SkeletonBlock className="skeleton-cover" /><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div>)}</div></div>
  if (page === 'recommendations') return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><SkeletonBlock className="skeleton-form" /><div className="skeleton-two-columns">{[1,2].map((n)=><div key={n}><SkeletonBlock className="skeleton-heading" />{[1,2].map((m)=><div className="skeleton-activity" key={m}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}</div>)}</div></div>
  return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><div className="skeleton-metrics">{[1,2,3,4].map((n)=><div key={n}><SkeletonBlock className="skeleton-number" /><SkeletonBlock className="skeleton-label" /></div>)}</div><SkeletonBlock className="skeleton-feature" /></div>
}

function App() {
  const [selectedUser, setSelectedUser] = useState<'Matheus' | 'Thiago' | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authBusy, setAuthBusy] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authDisplayName, setAuthDisplayName] = useState<'Matheus' | 'Thiago'>('Matheus')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false)
  const [page, setPage] = useState<Page>('home')
  const [albums, setAlbums] = useState<Album[]>([])
  const [activityItems, setActivityItems] = useState<ActivityEvent[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [otherUserId, setOtherUserId] = useState<string | null>(null)
  const [recommendAlbumId, setRecommendAlbumId] = useState('')
  const [recommendMessage, setRecommendMessage] = useState('')
  const [recommendBusy, setRecommendBusy] = useState(false)
  const [recommendError, setRecommendError] = useState('')
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [databaseLoading, setDatabaseLoading] = useState(false)
  const [databaseError, setDatabaseError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All albums')
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null)
  const [randomAlbum, setRandomAlbum] = useState<Album | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [toast, setToast] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => {
    try { return window.localStorage.getItem('lado-ab-theme') === 'dark' } catch { return false }
  })
  const [featuredLyric] = useState(() => catalogLyrics[Math.floor(Math.random() * catalogLyrics.length)])
  const [spotifyAccount, setSpotifyAccount] = useState<{ displayName: string; id: string } | null>(null)
  const [spotifyResults, setSpotifyResults] = useState<any[]>([])
  const [spotifyQuery, setSpotifyQuery] = useState('')
  const [spotifyLoading, setSpotifyLoading] = useState(false)
  const [spotifyError, setSpotifyError] = useState('')
  const [spotifyDetailsLoading, setSpotifyDetailsLoading] = useState(false)
  const [spotifyDetailsError, setSpotifyDetailsError] = useState('')

  useEffect(() => {
    if (!supabase) { setAuthLoading(false); return }
    const recoveryLink = window.location.hash.includes('type=recovery') || new URLSearchParams(window.location.search).get('type') === 'recovery' || new URLSearchParams(window.location.search).get('reset-password') === '1'
    if (recoveryLink) {
      setPasswordRecoveryMode(true)
      setAuthMode('login')
      setAuthMessage('Choose a new password for your account.')
    }
    let active = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setAuthError(error.message)
      const user = data.session?.user
      const name = String(user?.user_metadata?.display_name || user?.email?.split('@')[0] || '').toLowerCase()
      setSelectedUser(user ? (name.includes('matheus') ? 'Matheus' : name.includes('thiago') ? 'Thiago' : null) : null)
      setAuthLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true)
        setAuthMode('login')
        setAuthError('')
        setAuthMessage('Choose a new password for your account.')
      }
      const user = session?.user
      const name = String(user?.user_metadata?.display_name || user?.email?.split('@')[0] || '').toLowerCase()
      setSelectedUser(user ? (name.includes('matheus') ? 'Matheus' : name.includes('thiago') ? 'Thiago' : null) : null)
      if (!user) { setAlbums([]); setHouseholdId(null) }
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  const requestPasswordReset = async () => {
    if (!supabase) return
    if (!authEmail.trim()) {
      setAuthError('Enter your account email address first.')
      return
    }
    setAuthBusy(true)
    setAuthError('')
    setAuthMessage('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
        redirectTo: `${window.location.origin}/?reset-password=1`,
      })
      if (error) throw error
      setAuthMessage('Password reset link sent. Check your inbox (and spam folder).')
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not send the password reset email.')
    } finally {
      setAuthBusy(false)
    }
  }

  const submitAuth = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setAuthBusy(true); setAuthError(''); setAuthMessage('')
    try {
      if (passwordRecoveryMode) {
        const { error } = await supabase.auth.updateUser({ password: authPassword })
        if (error) throw error
        setPasswordRecoveryMode(false)
        window.history.replaceState({}, document.title, window.location.pathname)
        setAuthPassword('')
        setAuthMessage('Password updated. You can now sign in with your new password.')
        await supabase.auth.signOut()
      } else if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { display_name: authDisplayName } } })
        if (error) throw error
        if (!data.session) setAuthMessage('Account created. Check your email to confirm it, then sign in.')
        else setAuthMessage('Account created. You are signed in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword })
        if (error) throw error
      }
    } catch (error) { setAuthError(error instanceof Error ? error.message : 'Authentication failed.') }
    finally { setAuthBusy(false) }
  }


  useEffect(() => {
    if (!supabase || !selectedUser) return
    let cancelled = false
    const loadArchive = async () => {
      setDatabaseLoading(true)
      setDatabaseError('')
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        const user = authData.user
        if (!user) throw new Error('Your session has expired. Please sign in again.')
        const { data: profile, error: profileError } = await supabase.from('profiles').select('display_name').eq('id', user.id).single()
        if (profileError) throw profileError
        const displayName = String(profile?.display_name || user.user_metadata?.display_name || '').toLowerCase()
        const currentSide = displayName.includes('matheus') ? 'Matheus' : displayName.includes('thiago') ? 'Thiago' : null
        if (!currentSide) throw new Error('Your profile needs a display name of Matheus or Thiago. Update it in Supabase → Table Editor → profiles.')
        if (currentSide !== selectedUser) setSelectedUser(currentSide)
        let { data: memberships, error: membershipError } = await supabase.from('household_members').select('household_id,user_id').eq('user_id', user.id)
        if (membershipError) throw membershipError
        let activeHousehold = memberships?.[0]?.household_id as string | undefined
        if (!activeHousehold) {
          const { data: createdHousehold, error: createError } = await supabase.rpc('ensure_lado_ab_household')
          if (createError) throw createError
          activeHousehold = createdHousehold as string
          const refreshed = await supabase.from('household_members').select('household_id,user_id').eq('user_id', user.id)
          if (refreshed.error) throw refreshed.error
          memberships = refreshed.data
        }
        if (!activeHousehold) throw new Error('Could not find or create your shared household.')
        const allMembersResult = await supabase.from('household_members').select('household_id,user_id').eq('household_id', activeHousehold)
        if (allMembersResult.error) throw allMembersResult.error
        const memberIds = (allMembersResult.data || []).map((m: any) => m.user_id)
        const otherId = memberIds.find((id: string) => id !== user.id) || null
        const [albumResult, shelfResult, userDataResult, profileResult, recommendationResult] = await Promise.all([
          supabase.from('albums').select('*').eq('household_id', activeHousehold).order('created_at', { ascending: false }),
          supabase.from('album_shelves').select('album_id,user_id,added_at').in('user_id', memberIds.length ? memberIds : [user.id]),
          supabase.from('album_user_data').select('album_id,user_id,rating,listened,note,updated_at').in('user_id', memberIds.length ? memberIds : [user.id]),
          supabase.from('profiles').select('id,display_name').in('id', memberIds.length ? memberIds : [user.id]),
          supabase.from('recommendations').select('id,album_id,recommended_by,recommended_to,message,status,created_at').eq('household_id', activeHousehold).order('created_at', { ascending: false }),
        ])
        if (albumResult.error) throw albumResult.error
        if (shelfResult.error) throw shelfResult.error
        if (userDataResult.error) throw userDataResult.error
        if (profileResult.error) throw profileResult.error
        if (recommendationResult.error) throw recommendationResult.error
        const mapped = (albumResult.data || []).map((row: any): Album => {
          const shelves = (shelfResult.data || []).filter((s: any) => s.album_id === row.id)
          const mine = shelves.some((s: any) => s.user_id === user.id)
          const his = shelves.some((s: any) => s.user_id === otherId)
          const ownData = (userDataResult.data || []).find((d: any) => d.album_id === row.id && d.user_id === user.id)
          const otherData = (userDataResult.data || []).find((d: any) => d.album_id === row.id && d.user_id === otherId)
          return {
            id: row.id, title: row.title, artist: row.artist,
            year: Number(String(row.release_date || '').slice(0, 4)) || new Date(row.created_at).getFullYear(),
            genre: row.album_type || 'Album', cover: row.artwork_url || 'cover-strokes',
            coverLabel: row.title.toUpperCase(), mine, his,
            myRating: ownData?.rating == null ? undefined : Number(ownData.rating),
            hisRating: otherData?.rating == null ? undefined : Number(otherData.rating),
            listenedByMe: Boolean(ownData?.listened), listenedByHim: Boolean(otherData?.listened),
            note: ownData?.note || undefined, spotifyId: row.spotify_id || undefined,
            addedBy: row.added_by || undefined,
          }
        })
        const albumById = new Map(mapped.map((album) => [album.id, album]))
        const profileNameById = new Map((profileResult.data || []).map((profile: any) => [profile.id, profile.display_name || 'A member']))
        const activity: ActivityEvent[] = []

        for (const shelf of shelfResult.data || []) {
          const album = albumById.get(shelf.album_id)
          if (!album) continue
          activity.push({
            id: `shelf-${shelf.album_id}-${shelf.user_id}`,
            userName: profileNameById.get(shelf.user_id) || 'A member',
            action: 'added to their shelf',
            album,
            createdAt: shelf.added_at,
          })
        }

        for (const entry of userDataResult.data || []) {
          const album = albumById.get(entry.album_id)
          if (!album) continue
          const actions: string[] = []
          if (entry.rating !== null && entry.rating !== undefined) actions.push(`rated it ${Number(entry.rating).toFixed(1)} / 5`)
          if (entry.listened) actions.push('marked it as listened')
          if (entry.note) actions.push('left a note')
          if (!actions.length) continue
          activity.push({
            id: `details-${entry.album_id}-${entry.user_id}`,
            userName: profileNameById.get(entry.user_id) || 'A member',
            action: actions.join(' · '),
            album,
            createdAt: entry.updated_at,
          })
        }

        for (const recommendation of recommendationResult.data || []) {
          const album = albumById.get(recommendation.album_id)
          if (!album) continue
          const recipientName = profileNameById.get(recommendation.recommended_to) || 'the other side'
          activity.push({
            id: `recommendation-${recommendation.id}`,
            userName: profileNameById.get(recommendation.recommended_by) || 'A member',
            action: `recommended it to ${recipientName}`,
            album,
            createdAt: recommendation.created_at,
            detail: recommendation.message || undefined,
          })
        }

        activity.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

        if (!cancelled) {
          setHouseholdId(activeHousehold)
          setOtherUserId(otherId)
          setAlbums(mapped)
          setRecommendations((recommendationResult.data || []).map((row: any) => ({ id: row.id, albumId: row.album_id, recommendedBy: row.recommended_by, recommendedTo: row.recommended_to, message: row.message || '', status: row.status || 'pending', createdAt: row.created_at })))
          setActivityItems(activity.slice(0, 8))
        }
      } catch (error) {
        console.error('Could not load the archive from Supabase:', error)
        if (!cancelled) {
          const detail = error instanceof Error ? error.message : String(error)
          setDatabaseError(detail && detail !== 'undefined' ? `Could not load the archive from Supabase: ${detail}` : 'Could not load the archive from Supabase. Check the browser console for details.')
        }
      } finally {
        if (!cancelled) setDatabaseLoading(false)
      }
    }
    void loadArchive()
    return () => { cancelled = true }
  }, [selectedUser])

  useEffect(() => {
    if (!supabase || !householdId || !selectedUser) return
    const channel = supabase.channel('lado-ab-archive')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'albums', filter: `household_id=eq.${householdId}` }, () => {
        void supabase.from('albums').select('*').eq('household_id', householdId).order('created_at', { ascending: false }).then(({ data }) => {
          if (!data) return
          setAlbums((current) => data.map((row: any) => {
            const previous = current.find((album) => album.id === row.id)
            return previous ? { ...previous, title: row.title, artist: row.artist, spotifyId: row.spotify_id || undefined, cover: row.artwork_url || previous.cover, year: Number(String(row.release_date || '').slice(0, 4)) || previous.year } : previous
          }).filter(Boolean) as Album[])
        })
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [householdId, selectedUser])

  const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
  const spotifyClientId = '715afe287ac54a53823b9c29084e8f4a'
  const spotifyRedirectUri = `${window.location.origin}/callback`
  const spotifyStorageKey = (user: 'Matheus' | 'Thiago') => `lado-ab-spotify-${user}`
  const spotifyScopes = 'user-read-private'
  const pageTitle = navItems.find((item) => item.id === page)?.label ?? (page === 'collections' ? 'Collections' : 'Statistics')
  const base64Url = (bytes: Uint8Array) => {
    let binary = ''
    bytes.forEach((byte) => { binary += String.fromCharCode(byte) })
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }

  const createCodeChallenge = async (verifier: string) => {
    const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
    return base64Url(new Uint8Array(digest))
  }

  const readSpotifyConnection = (user: 'Matheus' | 'Thiago') => {
    try { return JSON.parse(window.localStorage.getItem(spotifyStorageKey(user)) || 'null') } catch { return null }
  }

  const saveSpotifyConnection = (user: 'Matheus' | 'Thiago', value: any) => {
    try { window.localStorage.setItem(spotifyStorageKey(user), JSON.stringify(value)) } catch { /* storage may be unavailable */ }
  }

  const refreshSpotifyToken = async (connection: any) => {
    if (!connection?.refreshToken) throw new Error('Reconnect Spotify to continue.')
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: connection.refreshToken, client_id: spotifyClientId }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error_description || 'Spotify session expired. Please reconnect.')
    return { ...connection, accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000, refreshToken: data.refresh_token || connection.refreshToken }
  }

  const getSpotifyConnection = async () => {
    if (!selectedUser) throw new Error('Choose a profile first.')
    let connection = readSpotifyConnection(selectedUser)
    if (!connection?.accessToken) throw new Error('Connect this profile to Spotify first.')
    if (connection.expiresAt < Date.now() + 60000) {
      connection = await refreshSpotifyToken(connection)
      saveSpotifyConnection(selectedUser, connection)
      setSpotifyAccount({ displayName: connection.displayName, id: connection.id })
    }
    return connection
  }

  useEffect(() => {
    if (!selectedUser) return
    const connection = readSpotifyConnection(selectedUser)
    setSpotifyAccount(connection?.accessToken ? { displayName: connection.displayName, id: connection.id } : null)
  }, [selectedUser])

  useEffect(() => {
    let cancelled = false
    const loadSpotifyAlbumDetails = async () => {
      if (!selectedAlbum) {
        setSpotifyDetailsLoading(false)
        setSpotifyDetailsError('')
        return
      }
      if (selectedAlbum.spotifyDetails) return
      setSpotifyDetailsLoading(true)
      setSpotifyDetailsError('')
      try {
        const connection = await getSpotifyConnection()
        const headers = { Authorization: `Bearer ${connection.accessToken}` }
        let spotifyId = selectedAlbum.spotifyId
        if (!spotifyId) {
          const query = `album:"${selectedAlbum.title}" artist:"${selectedAlbum.artist.split(',')[0]}"`
          const searchResponse = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&q=${encodeURIComponent(query)}`, { headers })
          const searchData = await searchResponse.json()
          if (!searchResponse.ok) throw new Error(searchData.error?.message || 'Could not find this album on Spotify.')
          const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^\\p{L}\\p{N}]/gu, '')
          const expectedTitle = normalize(selectedAlbum.title)
          const expectedArtist = normalize(selectedAlbum.artist.split(',')[0])
          const match = (searchData.albums?.items || []).find((item: any) =>
            normalize(item.name) === expectedTitle &&
            (item.artists || []).some((artist: any) => normalize(artist.name) === expectedArtist)
          )
          if (!match) throw new Error('Could not find an exact Spotify match for this album.')
          spotifyId = match.id
        }
        const [albumResponse, tracksResponse] = await Promise.all([
          fetch(`https://api.spotify.com/v1/albums/${spotifyId}`, { headers }),
          fetch(`https://api.spotify.com/v1/albums/${spotifyId}/tracks?limit=50`, { headers }),
        ])
        const [albumData, tracksData] = await Promise.all([albumResponse.json(), tracksResponse.json()])
        if (!albumResponse.ok) throw new Error(albumData.error?.message || 'Could not load album details from Spotify.')
        if (!tracksResponse.ok) throw new Error(tracksData.error?.message || 'Could not load the album tracklist.')
        const details: SpotifyAlbumDetails = {
          albumType: albumData.album_type || 'album',
          releaseDate: albumData.release_date || '',
          releaseDatePrecision: albumData.release_date_precision || 'year',
          totalTracks: albumData.total_tracks ?? tracksData.total ?? 0,
          spotifyUrl: albumData.external_urls?.spotify || `https://open.spotify.com/album/${spotifyId}`,
          tracks: (tracksData.items || []).map((track: any) => ({
            id: track.id,
            name: track.name,
            trackNumber: track.track_number,
            discNumber: track.disc_number,
            durationMs: track.duration_ms,
            explicit: Boolean(track.explicit),
          })),
          trackTotal: tracksData.total ?? albumData.total_tracks ?? 0,
        }
        if (!cancelled) {
          setSelectedAlbum((current) => current?.id === selectedAlbum.id ? { ...current, spotifyId, spotifyDetails: details, year: Number(details.releaseDate.slice(0, 4)) || current.year, cover: albumData.images?.[0]?.url || current.cover } : current)
          setAlbums((current) => current.map((album) => album.id === selectedAlbum.id ? { ...album, spotifyId, spotifyDetails: details, year: Number(details.releaseDate.slice(0, 4)) || album.year, cover: albumData.images?.[0]?.url || album.cover } : album))
        }
      } catch (error) {
        if (!cancelled) setSpotifyDetailsError(error instanceof Error ? error.message : 'Could not load Spotify album details.')
      } finally {
        if (!cancelled) setSpotifyDetailsLoading(false)
      }
    }
    void loadSpotifyAlbumDetails()
    return () => { cancelled = true }
  }, [selectedAlbum?.id, selectedAlbum?.spotifyId, selectedAlbum?.spotifyDetails, selectedUser])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    if (window.location.pathname !== '/callback' || (!code && !params.get('error'))) return
    if (window.sessionStorage.getItem('lado-ab-spotify-callback-processing') === 'yes') return
    window.sessionStorage.setItem('lado-ab-spotify-callback-processing', 'yes')
    const finishAuthorization = async () => {
      const savedState = window.sessionStorage.getItem('lado-ab-spotify-state')
      const returnedState = params.get('state')
      const user = window.sessionStorage.getItem('lado-ab-spotify-user')
      const verifier = window.sessionStorage.getItem('lado-ab-spotify-verifier')
      window.history.replaceState({}, document.title, '/')
      if (params.get('error')) { setToast('Spotify authorization was cancelled.'); window.sessionStorage.removeItem('lado-ab-spotify-callback-processing'); return }
      if (!code) {
        setToast('Spotify did not return an authorization code. Please try connecting again.')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
        return
      }
      if (!savedState || !verifier || !user) {
        setToast('Spotify returned to a different site address. Open the archive using the same address and try connecting again.')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
        return
      }
      if (returnedState !== savedState) {
        setToast('Spotify sign-in verification did not match. Please start the connection again in this tab.')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
        return
      }
      if (user !== 'Matheus' && user !== 'Thiago') {
        setToast('Could not identify which archive profile to connect. Please select your profile and try again.')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
        return
      }
      try {
        const response = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ client_id: spotifyClientId, grant_type: 'authorization_code', code, redirect_uri: spotifyRedirectUri, code_verifier: verifier }),
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error_description || 'Spotify sign-in failed.')
        const profileResponse = await fetch('https://api.spotify.com/v1/me', { headers: { Authorization: `Bearer ${data.access_token}` } })
        const profile = await profileResponse.json()
        if (!profileResponse.ok) throw new Error(profile.error?.message || 'Could not read the Spotify profile.')
        const connection = { accessToken: data.access_token, refreshToken: data.refresh_token, expiresAt: Date.now() + data.expires_in * 1000, id: profile.id, displayName: profile.display_name || profile.id }
        saveSpotifyConnection(user, connection)
        window.localStorage.setItem('lado-ab-user', user)
        setSelectedUser(user)
        setSpotifyAccount({ displayName: connection.displayName, id: connection.id })
        setToast(`Spotify connected for ${user}`)
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Spotify sign-in failed.')
      } finally {
        window.sessionStorage.removeItem('lado-ab-spotify-state')
        window.sessionStorage.removeItem('lado-ab-spotify-user')
        window.sessionStorage.removeItem('lado-ab-spotify-verifier')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
      }
    }
    void finishAuthorization()
  }, [])

  const connectSpotify = async () => {
    if (!selectedUser) return
    setSpotifyError('')
    const verifier = base64Url(window.crypto.getRandomValues(new Uint8Array(64)))
    const challenge = await createCodeChallenge(verifier)
    const state = base64Url(window.crypto.getRandomValues(new Uint8Array(24)))
    window.sessionStorage.setItem('lado-ab-spotify-verifier', verifier)
    window.sessionStorage.setItem('lado-ab-spotify-state', state)
    window.sessionStorage.setItem('lado-ab-spotify-user', selectedUser)
    const params = new URLSearchParams({ client_id: spotifyClientId, response_type: 'code', redirect_uri: spotifyRedirectUri, scope: spotifyScopes, state, code_challenge_method: 'S256', code_challenge: challenge })
    window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`)
  }

  const disconnectSpotify = () => {
    if (!selectedUser) return
    window.localStorage.removeItem(spotifyStorageKey(selectedUser))
    setSpotifyAccount(null)
    setSpotifyResults([])
    setToast(`Spotify disconnected for ${selectedUser}`)
  }

  const searchSpotifyAlbums = async () => {
    if (!spotifyQuery.trim()) return
    setSpotifyLoading(true)
    setSpotifyError('')
    try {
      const connection = await getSpotifyConnection()
      const response = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&q=${encodeURIComponent(spotifyQuery.trim())}`, { headers: { Authorization: `Bearer ${connection.accessToken}` } })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error?.message || 'Spotify search failed.')
      setSpotifyResults(data.albums?.items || [])
    } catch (error) {
      setSpotifyError(error instanceof Error ? error.message : 'Spotify search failed.')
      setSpotifyResults([])
    } finally { setSpotifyLoading(false) }
  }

  useEffect(() => {
    const query = spotifyQuery.trim()
    if (!showAdd || !spotifyAccount) return
    if (query.length < 2) {
      setSpotifyResults([])
      setSpotifyError('')
      setSpotifyLoading(false)
      return
    }
    const timeout = window.setTimeout(() => { void searchSpotifyAlbums() }, 350)
    return () => window.clearTimeout(timeout)
  }, [spotifyQuery, spotifyAccount, showAdd])

  const importSpotifyAlbum = async (item: any) => {
    setSpotifyError('')
    if (!selectedUser && !passwordRecoveryMode) { setSpotifyError('Your profile is not ready. Please refresh the page and try again.'); return }
    if (!supabase) { setSpotifyError('The database is not configured. Check the Supabase environment settings.'); return }
    if (!householdId) { setSpotifyError('The shared archive is not ready yet. Wait for it to finish loading, then try again.'); return }
    if (albums.some((album) => album.spotifyId === item.id)) { setSpotifyError('This album is already in the archive.'); return }
    setSpotifyLoading(true)
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!authData.user) throw new Error('Please sign in again.')
      const { data: inserted, error: insertError } = await supabase.from('albums').insert({
        household_id: householdId, spotify_id: item.id, title: item.name,
        artist: item.artists?.map((artist: any) => artist.name).join(', ') || 'Unknown artist',
        release_date: item.release_date || null, album_type: item.album_type || 'album',
        total_tracks: item.total_tracks || null, artwork_url: item.images?.[0]?.url || null,
        spotify_url: item.external_urls?.spotify || null, added_by: authData.user.id,
      }).select('*').single()
      if (insertError) throw insertError
      const { error: shelfError } = await supabase.from('album_shelves').insert({ album_id: inserted.id, user_id: authData.user.id })
      if (shelfError) throw shelfError
      const album: Album = {
        id: inserted.id, title: inserted.title, artist: inserted.artist,
        year: Number(String(inserted.release_date || '').slice(0, 4)) || new Date().getFullYear(),
        genre: inserted.album_type || 'Album', cover: inserted.artwork_url || 'cover-strokes',
        coverLabel: inserted.title.toUpperCase(), mine: true, his: false,
        listenedByMe: false, listenedByHim: false, spotifyId: inserted.spotify_id, addedBy: authData.user.id,
      }
      setAlbums((current) => [album, ...current])
      setActivityItems((current) => [{
        id: `shelf-${inserted.id}-${authData.user.id}`,
        userName: selectedUser || 'You',
        action: 'added',
        album,
        createdAt: new Date().toISOString(),
      }, ...current].slice(0, 8))
      setSpotifyError('')
      setToast(`“${item.name}” added to your library`)
    } catch (error) {
      setSpotifyError(error instanceof Error ? error.message : 'Could not save this album to Supabase.')
    } finally { setSpotifyLoading(false) }
  }


  const saveOwnAlbumData = async (album: Album, patch: { rating?: number | null; listened?: boolean; note?: string | null }) => {
    if (!supabase) return
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!authData.user) throw new Error('Please sign in again.')
      const payload = {
        album_id: album.id,
        user_id: authData.user.id,
        rating: patch.rating !== undefined ? patch.rating : album.myRating ?? null,
        listened: patch.listened !== undefined ? patch.listened : album.listenedByMe,
        note: patch.note !== undefined ? patch.note : album.note ?? null,
      }
      const { error } = await supabase.from('album_user_data').upsert(payload, { onConflict: 'album_id,user_id' })
      if (error) throw error
      const updated = { ...album, myRating: payload.rating ?? undefined, listenedByMe: payload.listened, note: payload.note ?? undefined }
      setAlbums((current) => current.map((item) => item.id === album.id ? updated : item))
      setSelectedAlbum((current) => current?.id === album.id ? updated : current)
    } catch (error) {
      setDatabaseError(error instanceof Error ? error.message : 'Could not save your album details.')
    }
  }

  const sendRecommendation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase || !householdId || !otherUserId || !recommendAlbumId) {
      setRecommendError('Choose an album and make sure both profiles are in the shared archive.')
      return
    }
    setRecommendBusy(true)
    setRecommendError('')
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!authData.user) throw new Error('Please sign in again.')
      const { data, error } = await supabase.from('recommendations').insert({
        household_id: householdId,
        album_id: recommendAlbumId,
        recommended_by: authData.user.id,
        recommended_to: otherUserId,
        message: recommendMessage.trim() || null,
      }).select('id,album_id,recommended_by,recommended_to,message,status,created_at').single()
      if (error) {
        if (error.code === '23505') throw new Error('You have already recommended this album to the other side.')
        throw error
      }
      const created: Recommendation = { id: data.id, albumId: data.album_id, recommendedBy: data.recommended_by, recommendedTo: data.recommended_to, message: data.message || '', status: data.status || 'pending', createdAt: data.created_at }
      setRecommendations((current) => [created, ...current])
      setRecommendAlbumId('')
      setRecommendMessage('')
      setToast('Album recommendation sent')
    } catch (error) {
      setRecommendError(error instanceof Error ? error.message : 'Could not send this recommendation.')
    } finally {
      setRecommendBusy(false)
    }
  }

  const updateRecommendationStatus = async (recommendation: Recommendation, status: 'listened' | 'dismissed') => {
    if (!supabase) return
    setRecommendError('')
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError || !authData.user) { setRecommendError(authError?.message || 'Please sign in again.'); return }
    const { error } = await supabase.from('recommendations').update({ status }).eq('id', recommendation.id).eq('recommended_to', authData.user.id)
    if (error) { setRecommendError(error.message); return }
    setRecommendations((current) => current.map((item) => item.id === recommendation.id ? { ...item, status } : item))
    setToast(status === 'listened' ? 'Marked as listened' : 'Recommendation dismissed')
  }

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

  const toggleTheme = () => {
    setDarkMode((current) => {
      const next = !current
      try { window.localStorage.setItem('lado-ab-theme', next ? 'dark' : 'light') } catch { /* storage may be unavailable */ }
      return next
    })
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
      <aside className={mobileNavOpen ? 'sidebar sidebar-open' : 'sidebar'}>
        <button className="brand-lockup" onClick={() => navigate('home')} type="button">
          <span className="brand-mark"><span>A</span><i>/</i><span>B</span></span>
          <span className="brand-name">Lado A <span>/</span> Lado B</span>
          <span className="brand-caption">A SHARED MUSIC ARCHIVE</span>
        </button>
        <div className="sidebar-rule" />
        <p className="nav-label">YOUR ARCHIVE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => <button key={item.id} className={page === item.id ? 'nav-item active' : 'nav-item'} onClick={() => navigate(item.id)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.id === 'recommendations' && <span className="nav-count">{recommendations.filter((item) => item.recommendedTo !== otherUserId && item.status === 'pending').length}</span>}</button>)}
        </nav>
        <p className="nav-label secondary-nav-label">MORE TO EXPLORE</p>
        <nav className="main-nav" aria-label="More navigation">
          <button className={page === 'collections' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('collections')}><Icon name="grid" size={18} /><span>Collections</span></button>
          <button className={page === 'stats' ? 'nav-item active' : 'nav-item'} onClick={() => navigate('stats')}><Icon name="chart" size={18} /><span>Statistics</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="side-note"><span className="side-note-mark">✳</span><p>Good records are<br /><em>better when shared.</em></p></div>
          <span className="sidebar-foot">EST. IN GOOD TASTE · 2026</span>
        </div>
      </aside>

      <main className="main-area">
        {databaseError && <div className="database-error" role="alert">{databaseError}</div>}
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileNavOpen((open) => !open)} aria-label="Toggle navigation"><Icon name="menu" /></button>
          <div className="breadcrumbs"><span>THE ARCHIVE</span><span className="breadcrumb-slash">/</span><strong>{pageTitle.toUpperCase()}</strong></div>
          <div className="topbar-actions"><span className="today-label">{today}</span><button className="profile-switch" onClick={switchUser} type="button" title="Switch profile"><span className="profile-avatar profile-avatar-mini profile-avatar-photo">{selectedUser === 'Matheus' ? <img src={matheusAvatar} alt="" /> : <img src={thiagoAvatar} alt="" />}</span><span>{selectedUser}</span></button><button className="theme-toggle" onClick={toggleTheme} type="button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={darkMode ? 'sun' : 'moon'} size={18} /></button><button className="button button-outline top-add" onClick={() => setShowAdd(true)}><Icon name="plus" size={16} /> Add album</button></div>
        </header>

        <div className="page-content">
          {databaseLoading ? <ArchiveSkeleton page={page} /> : <>
          {page === 'home' && (
            <>
              <section className="home-intro">
                <div><p className="eyebrow">{today.toUpperCase()} · A NOTE FROM THE ARCHIVE</p><h1>Good music<br /><em>travels between us.</em></h1><p className="home-lede">A living collection of albums we find, pass along, and come back to.</p></div>
                <div className="intro-actions"><button className="button button-dark" onClick={() => setShowAdd(true)}><Icon name="plus" size={16} /> Add an album</button><button className="button button-text" onClick={pickRandomAlbum}><Icon name="shuffle" size={16} /> Surprise me</button></div>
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
                  <div className="activity-list">{activityItems.length ? activityItems.map((item) => <button className="activity-item" type="button" key={item.id} onClick={() => setSelectedAlbum(item.album)}><Artwork album={item.album} /><div><p><strong>{item.userName}</strong> {item.action} <strong>{item.album.title}</strong></p><span>{item.album.artist} · {formatActivityDate(item.createdAt)}</span>{item.detail && <span className="activity-detail">“{item.detail}”</span>}</div><i className="activity-dot" /></button>) : <div className="empty-state"><p>Your archive starts here.</p><span>Import an album or update a record to see activity here.</span></div>}</div>
                </section>

                <aside className="home-aside">
                  <section className="aside-section">
                    <div className="section-heading"><div><p className="eyebrow">FRESH ON THE SHELF</p><h2>Recently added</h2></div><button className="icon-link" onClick={() => navigate('my-library')} aria-label="Open library"><Icon name="arrow" /></button></div>
                    {albums.slice(0, 3).map((album) => <button className="recent-album" key={album.id} onClick={() => setSelectedAlbum(album)}><Artwork album={album} /><span className="recent-copy"><strong>{album.title}</strong><small>{album.artist}</small><small className="recent-added">{album.mine ? 'IN YOUR LIBRARY' : 'SHARED ARCHIVE'}</small></span><Icon name="arrow" size={15} /></button>)}{!albums.length && <p className="muted">No albums yet. Add your first record.</p>}
                  </section>
                  <section className="random-card">
                    <span className="random-ornament">✳</span><p className="eyebrow">NEED A PLACE TO START?</p><h2>Let the records<br /><em>decide.</em></h2><p>Pick something neither of you has heard yet.</p><button className="button button-light" onClick={pickRandomAlbum}><Icon name="shuffle" size={16} /> Find a random album</button>
                  </section>
                  <section className="aside-note"><span>“</span><p>{featuredLyric.text}</p><small>— {featuredLyric.song.toUpperCase()} · {featuredLyric.artist.toUpperCase()}</small></section>
                </aside>
              </div>
            </>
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
        <footer className="page-footer"><span>LADO A / LADO B</span><span>MADE OF MUSIC & MEMORY</span><span>VOL. 01 — 2026</span></footer>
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
