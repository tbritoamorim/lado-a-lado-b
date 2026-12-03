export type SpotifyConnection = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  id: string
  displayName: string
}

export const spotifyStorageKey = (user: 'Matheus' | 'Thiago') => `lado-ab-spotify-${user}`

export const base64Url = (bytes: Uint8Array) => {
  let binary = ''
  bytes.forEach((byte) => { binary += String.fromCharCode(byte) })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export const createCodeChallenge = async (verifier: string) => {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64Url(new Uint8Array(digest))
}

export const readSpotifyConnection = (user: 'Matheus' | 'Thiago') => {
  try { return JSON.parse(window.localStorage.getItem(spotifyStorageKey(user)) || 'null') } catch { return null }
}

export const saveSpotifyConnection = (user: 'Matheus' | 'Thiago', value: any) => {
  try { window.localStorage.setItem(spotifyStorageKey(user), JSON.stringify(value)) } catch { /* storage may be unavailable */ }
}

export const refreshSpotifyToken = async (connection: any, clientId: string) => {
  if (!connection?.refreshToken) throw new Error('Reconnect Spotify to continue.')
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: connection.refreshToken, client_id: clientId }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error_description || 'Spotify session expired. Please reconnect.')
  return { ...connection, accessToken: data.access_token, expiresAt: Date.now() + data.expires_in * 1000, refreshToken: data.refresh_token || connection.refreshToken }
}

export const exchangeSpotifyCode = async (code: string, redirectUri: string, verifier: string, clientId: string) => {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error_description || 'Spotify sign-in failed.')
  return data
} 