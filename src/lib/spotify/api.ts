import type { SpotifyAlbumDetails } from '../../types'

export const fetchSpotifyProfile = async (accessToken: string) => {
  const response = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const profile = await response.json()
  if (!response.ok) throw new Error(profile.error?.message || 'Could not read the Spotify profile.')
  return profile
}

export const searchSpotifyAlbums = async (query: string, accessToken: string) => {
  const response = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&q=${encodeURIComponent(query.trim())}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error?.message || 'Spotify search failed.')
  return data.albums?.items || []
}

export const fetchSpotifyAlbumDetails = async (
  spotifyId: string,
  accessToken: string,
): Promise<SpotifyAlbumDetails> => {
  const headers = { Authorization: `Bearer ${accessToken}` }
  const [albumResponse, tracksResponse] = await Promise.all([
    fetch(`https://api.spotify.com/v1/albums/${spotifyId}`, { headers }),
    fetch(`https://api.spotify.com/v1/albums/${spotifyId}/tracks?limit=50`, { headers }),
  ])
  const [albumData, tracksData] = await Promise.all([albumResponse.json(), tracksResponse.json()])
  if (!albumResponse.ok) throw new Error(albumData.error?.message || 'Could not load album details from Spotify.')
  if (!tracksResponse.ok) throw new Error(tracksData.error?.message || 'Could not load the album tracklist.')

  return {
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
    images: albumData.images || [],
  }
}

export const findSpotifyAlbumId = async (title: string, artist: string, accessToken: string) => {
  const query = `album:"${title}" artist:"${artist.split(',')[0]}"`
  const response = await fetch(`https://api.spotify.com/v1/search?type=album&limit=10&q=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error?.message || 'Could not find this album on Spotify.')

  const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^\\p{L}\\p{N}]/gu, '')
  const expectedTitle = normalize(title)
  const expectedArtist = normalize(artist.split(',')[0])
  const match = (data.albums?.items || []).find((item: any) =>
    normalize(item.name) === expectedTitle &&
    (item.artists || []).some((entry: any) => normalize(entry.name) === expectedArtist)
  )

  if (!match) throw new Error('Could not find an exact Spotify match for this album.')
  return match.id as string
}