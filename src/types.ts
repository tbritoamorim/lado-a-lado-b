export type Page = 'home' | 'my-library' | 'his-library' | 'recommendations' | 'our-collection' | 'collections' | 'stats'

export type SpotifyAlbumDetails = {
  albumType: string
  releaseDate: string
  releaseDatePrecision: string
  totalTracks: number
  spotifyUrl: string
  tracks: Array<{ id: string; name: string; trackNumber: number; discNumber: number; durationMs: number; explicit: boolean }>
  trackTotal: number
  images: { url: string }[]
}

export type Album = {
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

export type ActivityEvent = {
  id: string
  userName: string
  action: string
  album: Album
  createdAt: string
  detail?: string
}

export type Recommendation = {
  id: string
  albumId: string
  recommendedBy: string
  recommendedTo: string
  message: string
  status: 'pending' | 'listened' | 'dismissed'
  createdAt: string
}