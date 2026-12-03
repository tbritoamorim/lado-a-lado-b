
import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { supabase } from '../lib/supabase'
import type { ActivityEvent, Album } from '../types'
import {
  base64Url,
  createCodeChallenge,
  exchangeSpotifyCode,
  readSpotifyConnection,
  refreshSpotifyToken,
  saveSpotifyConnection,
  spotifyStorageKey,
} from '../lib/spotify/auth'
import {
  fetchSpotifyAlbumDetails,
  fetchSpotifyProfile,
  findSpotifyAlbumId,
  searchSpotifyAlbums as fetchSpotifyAlbumSearch,
} from '../lib/spotify/api'

type SelectedUser = 'Matheus' | 'Thiago' | null

type SpotifyAccount = {
  displayName: string
  id: string
}

export default function useSpotify(
  selectedUser: SelectedUser,
  setSelectedUser: Dispatch<SetStateAction<SelectedUser>>,
  selectedAlbum: Album | null,
  setSelectedAlbum: Dispatch<SetStateAction<Album | null>>,
  albums: Album[],
  setAlbums: Dispatch<SetStateAction<Album[]>>,
  setActivityItems: Dispatch<SetStateAction<ActivityEvent[]>>,
  showAdd: boolean,
  householdId: string | null,
  passwordRecoveryMode: boolean,
  setToast: Dispatch<SetStateAction<string>>,
) {
  const [spotifyAccount, setSpotifyAccount] = useState<SpotifyAccount | null>(null)
  const [spotifyResults, setSpotifyResults] = useState<any[]>([])
  const [spotifyQuery, setSpotifyQuery] = useState('')
  const [spotifyLoading, setSpotifyLoading] = useState(false)
  const [spotifyError, setSpotifyError] = useState('')
  const [spotifyDetailsLoading, setSpotifyDetailsLoading] = useState(false)
  const [spotifyDetailsError, setSpotifyDetailsError] = useState('')

  const spotifyClientId = '715afe287ac54a53823b9c29084e8f4a'
  const spotifyRedirectUri = `${window.location.origin}/callback`
  const spotifyScopes = 'user-read-private'

  const getSpotifyConnection = async () => {
    if (!selectedUser) throw new Error('Choose a profile first.')

    let connection = readSpotifyConnection(selectedUser)
    if (!connection?.accessToken) {
      throw new Error('Connect this profile to Spotify first.')
    }

    if (connection.expiresAt < Date.now() + 60000) {
      connection = await refreshSpotifyToken(connection, spotifyClientId)
      saveSpotifyConnection(selectedUser, connection)
      setSpotifyAccount({
        displayName: connection.displayName,
        id: connection.id,
      })
    }

    return connection
  }

  useEffect(() => {
    if (!selectedUser) {
      setSpotifyAccount(null)
      return
    }

    const connection = readSpotifyConnection(selectedUser)
    setSpotifyAccount(
      connection?.accessToken
        ? { displayName: connection.displayName, id: connection.id }
        : null,
    )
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
        let spotifyId = selectedAlbum.spotifyId

        if (!spotifyId) {
          spotifyId = await findSpotifyAlbumId(
            selectedAlbum.title,
            selectedAlbum.artist,
            connection.accessToken,
          )
        }

        const details = await fetchSpotifyAlbumDetails(
          spotifyId,
          connection.accessToken,
        )

        if (!cancelled) {
          setSelectedAlbum((current) =>
            current?.id === selectedAlbum.id
              ? {
                  ...current,
                  spotifyId,
                  spotifyDetails: details,
                  year: Number(details.releaseDate.slice(0, 4)) || current.year,
                  cover: details.images?.[0]?.url || current.cover,
                }
              : current,
          )

          setAlbums((current) =>
            current.map((album) =>
              album.id === selectedAlbum.id
                ? {
                    ...album,
                    spotifyId,
                    spotifyDetails: details,
                    year: Number(details.releaseDate.slice(0, 4)) || album.year,
                    cover: details.images?.[0]?.url || album.cover,
                  }
                : album,
            ),
          )
        }
      } catch (error) {
        if (!cancelled) {
          setSpotifyDetailsError(
            error instanceof Error
              ? error.message
              : 'Could not load Spotify album details.',
          )
        }
      } finally {
        if (!cancelled) setSpotifyDetailsLoading(false)
      }
    }

    void loadSpotifyAlbumDetails()

    return () => {
      cancelled = true
    }
  }, [
    selectedAlbum?.id,
    selectedAlbum?.spotifyId,
    selectedAlbum?.spotifyDetails,
    selectedUser,
  ])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')

    if (
      window.location.pathname !== '/callback' ||
      (!code && !params.get('error'))
    ) {
      return
    }

    if (
      window.sessionStorage.getItem('lado-ab-spotify-callback-processing') === 'yes'
    ) {
      return
    }

    window.sessionStorage.setItem('lado-ab-spotify-callback-processing', 'yes')

    const finishAuthorization = async () => {
      const savedState = window.sessionStorage.getItem('lado-ab-spotify-state')
      const returnedState = params.get('state')
      const user = window.sessionStorage.getItem('lado-ab-spotify-user')
      const verifier = window.sessionStorage.getItem('lado-ab-spotify-verifier')

      window.history.replaceState({}, document.title, '/')

      if (params.get('error')) {
        setToast('Spotify authorization was cancelled.')
        window.sessionStorage.removeItem('lado-ab-spotify-callback-processing')
        return
      }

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
        const data = await exchangeSpotifyCode(
          code,
          spotifyRedirectUri,
          verifier,
          spotifyClientId,
        )
        const profile = await fetchSpotifyProfile(data.access_token)
        const connection = {
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          expiresAt: Date.now() + data.expires_in * 1000,
          id: profile.id,
          displayName: profile.display_name || profile.id,
        }

        saveSpotifyConnection(user, connection)
        window.localStorage.setItem('lado-ab-user', user)
        setSelectedUser(user)
        setSpotifyAccount({
          displayName: connection.displayName,
          id: connection.id,
        })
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

    const params = new URLSearchParams({
      client_id: spotifyClientId,
      response_type: 'code',
      redirect_uri: spotifyRedirectUri,
      scope: spotifyScopes,
      state,
      code_challenge_method: 'S256',
      code_challenge: challenge,
    })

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
      const results = await fetchSpotifyAlbumSearch(
        spotifyQuery,
        connection.accessToken,
      )
      setSpotifyResults(results)
    } catch (error) {
      setSpotifyError(
        error instanceof Error ? error.message : 'Spotify search failed.',
      )
      setSpotifyResults([])
    } finally {
      setSpotifyLoading(false)
    }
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

    const timeout = window.setTimeout(() => {
      void searchSpotifyAlbums()
    }, 350)

    return () => window.clearTimeout(timeout)
  }, [spotifyQuery, spotifyAccount, showAdd])

  const importSpotifyAlbum = async (item: any) => {
    setSpotifyError('')

    if (!selectedUser && !passwordRecoveryMode) {
      setSpotifyError('Your profile is not ready. Please refresh the page and try again.')
      return
    }

    if (!supabase) {
      setSpotifyError('The database is not configured. Check the Supabase environment settings.')
      return
    }

    if (!householdId) {
      setSpotifyError('The shared archive is not ready yet. Wait for it to finish loading, then try again.')
      return
    }

    if (albums.some((album) => album.spotifyId === item.id)) {
      setSpotifyError('This album is already in the archive.')
      return
    }

    setSpotifyLoading(true)

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!authData.user) throw new Error('Please sign in again.')

      const { data: inserted, error: insertError } = await supabase
        .from('albums')
        .insert({
          household_id: householdId,
          spotify_id: item.id,
          title: item.name,
          artist: item.artists?.map((artist: any) => artist.name).join(', ') || 'Unknown artist',
          release_date: item.release_date || null,
          album_type: item.album_type || 'album',
          total_tracks: item.total_tracks || null,
          artwork_url: item.images?.[0]?.url || null,
          spotify_url: item.external_urls?.spotify || null,
          added_by: authData.user.id,
        })
        .select('*')
        .single()

      if (insertError) throw insertError

      const { error: shelfError } = await supabase
        .from('album_shelves')
        .insert({
          album_id: inserted.id,
          user_id: authData.user.id,
        })

      if (shelfError) throw shelfError

      const album: Album = {
        id: inserted.id,
        title: inserted.title,
        artist: inserted.artist,
        year: Number(String(inserted.release_date || '').slice(0, 4)) || new Date().getFullYear(),
        genre: inserted.album_type || 'Album',
        cover: inserted.artwork_url || 'cover-strokes',
        coverLabel: inserted.title.toUpperCase(),
        mine: true,
        his: false,
        listenedByMe: false,
        listenedByHim: false,
        spotifyId: inserted.spotify_id,
        addedBy: authData.user.id,
      }

      setAlbums((current) => [album, ...current])
      setActivityItems((current) => [
        {
          id: `shelf-${inserted.id}-${authData.user.id}`,
          userName: selectedUser || 'You',
          action: 'added',
          album,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ].slice(0, 8))

      setSpotifyError('')
      setToast(`“${item.name}” added to your library`)
    } catch (error) {
      setSpotifyError(
        error instanceof Error
          ? error.message
          : 'Could not save this album to Supabase.',
      )
    } finally {
      setSpotifyLoading(false)
    }
  }

  return {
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
  }
}
