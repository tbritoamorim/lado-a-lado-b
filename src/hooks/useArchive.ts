
import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { supabase } from '../lib/supabase'
import type { Album, ActivityEvent, Recommendation } from '../types'

type SelectedUser = 'Matheus' | 'Thiago' | null

type AlbumPatch = {
  rating?: number | null
  listened?: boolean
  note?: string | null
}

export default function useArchive(
  selectedUser: SelectedUser,
  setSelectedAlbum: Dispatch<SetStateAction<Album | null>>,
  setToast: Dispatch<SetStateAction<string>>,
) {
  const [albums, setAlbums] = useState<Album[]>([])
  const [activityItems, setActivityItems] = useState<ActivityEvent[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [otherUserId, setOtherUserId] = useState<string | null>(null)
  const [householdId, setHouseholdId] = useState<string | null>(null)
  const [databaseLoading, setDatabaseLoading] = useState(false)
  const [databaseError, setDatabaseError] = useState('')
  const [recommendAlbumId, setRecommendAlbumId] = useState('')
  const [recommendMessage, setRecommendMessage] = useState('')
  const [recommendBusy, setRecommendBusy] = useState(false)
  const [recommendError, setRecommendError] = useState('')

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

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('display_name')
          .eq('id', user.id)
          .single()

        if (profileError) throw profileError

        const displayName = String(
          profile?.display_name || user.user_metadata?.display_name || '',
        ).toLowerCase()

        const currentSide = displayName.includes('matheus')
          ? 'Matheus'
          : displayName.includes('thiago')
            ? 'Thiago'
            : null

        if (!currentSide) {
          throw new Error(
            'Your profile needs a display name of Matheus or Thiago. Update it in Supabase → Table Editor → profiles.',
          )
        }

        let { data: memberships, error: membershipError } = await supabase
          .from('household_members')
          .select('household_id,user_id')
          .eq('user_id', user.id)

        if (membershipError) throw membershipError

        let activeHousehold = memberships?.[0]?.household_id as string | undefined

        if (!activeHousehold) {
          const { data: createdHousehold, error: createError } = await supabase.rpc(
            'ensure_lado_ab_household',
          )
          if (createError) throw createError

          activeHousehold = createdHousehold as string

          const refreshed = await supabase
            .from('household_members')
            .select('household_id,user_id')
            .eq('user_id', user.id)

          if (refreshed.error) throw refreshed.error
          memberships = refreshed.data
        }

        if (!activeHousehold) {
          throw new Error('Could not find or create your shared household.')
        }

        const allMembersResult = await supabase
          .from('household_members')
          .select('household_id,user_id')
          .eq('household_id', activeHousehold)

        if (allMembersResult.error) throw allMembersResult.error

        const memberIds = (allMembersResult.data || []).map((member: any) => member.user_id)
        const otherId = memberIds.find((id: string) => id !== user.id) || null

        const [albumResult, shelfResult, userDataResult, profileResult, recommendationResult] =
          await Promise.all([
            supabase
              .from('albums')
              .select('*')
              .eq('household_id', activeHousehold)
              .order('created_at', { ascending: false }),
            supabase
              .from('album_shelves')
              .select('album_id,user_id,added_at')
              .in('user_id', memberIds.length ? memberIds : [user.id]),
            supabase
              .from('album_user_data')
              .select('album_id,user_id,rating,listened,note,updated_at')
              .in('user_id', memberIds.length ? memberIds : [user.id]),
            supabase
              .from('profiles')
              .select('id,display_name')
              .in('id', memberIds.length ? memberIds : [user.id]),
            supabase
              .from('recommendations')
              .select('id,album_id,recommended_by,recommended_to,message,status,created_at')
              .eq('household_id', activeHousehold)
              .order('created_at', { ascending: false }),
          ])

        if (albumResult.error) throw albumResult.error
        if (shelfResult.error) throw shelfResult.error
        if (userDataResult.error) throw userDataResult.error
        if (profileResult.error) throw profileResult.error
        if (recommendationResult.error) throw recommendationResult.error

        const mapped = (albumResult.data || []).map((row: any): Album => {
          const shelves = (shelfResult.data || []).filter((shelf: any) => shelf.album_id === row.id)
          const mine = shelves.some((shelf: any) => shelf.user_id === user.id)
          const his = shelves.some((shelf: any) => shelf.user_id === otherId)
          const ownData = (userDataResult.data || []).find(
            (entry: any) => entry.album_id === row.id && entry.user_id === user.id,
          )
          const otherData = (userDataResult.data || []).find(
            (entry: any) => entry.album_id === row.id && entry.user_id === otherId,
          )

          return {
            id: row.id,
            title: row.title,
            artist: row.artist,
            year:
              Number(String(row.release_date || '').slice(0, 4)) ||
              new Date(row.created_at).getFullYear(),
            genre: row.album_type || 'Album',
            cover: row.artwork_url || 'cover-strokes',
            coverLabel: row.title.toUpperCase(),
            mine,
            his,
            myRating: ownData?.rating == null ? undefined : Number(ownData.rating),
            hisRating: otherData?.rating == null ? undefined : Number(otherData.rating),
            listenedByMe: Boolean(ownData?.listened),
            listenedByHim: Boolean(otherData?.listened),
            note: ownData?.note || undefined,
            spotifyId: row.spotify_id || undefined,
            addedBy: row.added_by || undefined,
          }
        })

        const albumById = new Map(mapped.map((album) => [album.id, album]))
        const profileNameById = new Map(
          (profileResult.data || []).map((profile: any) => [
            profile.id,
            profile.display_name || 'A member',
          ]),
        )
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
          if (entry.rating !== null && entry.rating !== undefined) {
            actions.push(`rated it ${Number(entry.rating).toFixed(1)} / 5`)
          }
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

          const recipientName =
            profileNameById.get(recommendation.recommended_to) || 'the other side'

          activity.push({
            id: `recommendation-${recommendation.id}`,
            userName: profileNameById.get(recommendation.recommended_by) || 'A member',
            action: `recommended it to ${recipientName}`,
            album,
            createdAt: recommendation.created_at,
            detail: recommendation.message || undefined,
          })
        }

        activity.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )

        if (!cancelled) {
          setHouseholdId(activeHousehold)
          setOtherUserId(otherId)
          setAlbums(mapped)
          setRecommendations(
            (recommendationResult.data || []).map((row: any) => ({
              id: row.id,
              albumId: row.album_id,
              recommendedBy: row.recommended_by,
              recommendedTo: row.recommended_to,
              message: row.message || '',
              status: row.status || 'pending',
              createdAt: row.created_at,
            })),
          )
          setActivityItems(activity.slice(0, 8))
        }
      } catch (error) {
        console.error('Could not load the archive from Supabase:', error)

        if (!cancelled) {
          const detail = error instanceof Error ? error.message : String(error)
          setDatabaseError(
            detail && detail !== 'undefined'
              ? `Could not load the archive from Supabase: ${detail}`
              : 'Could not load the archive from Supabase. Check the browser console for details.',
          )
        }
      } finally {
        if (!cancelled) setDatabaseLoading(false)
      }
    }

    void loadArchive()
    return () => {
      cancelled = true
    }
  }, [selectedUser])

  useEffect(() => {
    if (!supabase || !householdId || !selectedUser) return

    const channel = supabase
      .channel('lado-ab-archive')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'albums', filter: `household_id=eq.${householdId}` },
        () => {
          void supabase
            .from('albums')
            .select('*')
            .eq('household_id', householdId)
            .order('created_at', { ascending: false })
            .then(({ data }) => {
              if (!data) return

              setAlbums((current) =>
                data
                  .map((row: any) => {
                    const previous = current.find((album) => album.id === row.id)
                    return previous
                      ? {
                          ...previous,
                          title: row.title,
                          artist: row.artist,
                          spotifyId: row.spotify_id || undefined,
                          cover: row.artwork_url || previous.cover,
                          year:
                            Number(String(row.release_date || '').slice(0, 4)) ||
                            previous.year,
                        }
                      : previous
                  })
                  .filter(Boolean) as Album[],
              )
            })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [householdId, selectedUser])

  useEffect(() => {
  if (selectedUser) return

  setAlbums([])
  setActivityItems([])
  setRecommendations([])
  setOtherUserId(null)
  setHouseholdId(null)
}, [selectedUser])

  const saveOwnAlbumData = async (album: Album, patch: AlbumPatch) => {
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

      const { error } = await supabase
        .from('album_user_data')
        .upsert(payload, { onConflict: 'album_id,user_id' })

      if (error) throw error

      const updated = {
        ...album,
        myRating: payload.rating ?? undefined,
        listenedByMe: payload.listened,
        note: payload.note ?? undefined,
      }

      setAlbums((current) =>
        current.map((item) => (item.id === album.id ? updated : item)),
      )
      setSelectedAlbum((current) => (current?.id === album.id ? updated : current))
    } catch (error) {
      setDatabaseError(
        error instanceof Error ? error.message : 'Could not save your album details.',
      )
    }
  }

  const sendRecommendation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!supabase || !householdId || !otherUserId || !recommendAlbumId) {
      setRecommendError(
        'Choose an album and make sure both profiles are in the shared archive.',
      )
      return
    }

    setRecommendBusy(true)
    setRecommendError('')

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) throw authError
      if (!authData.user) throw new Error('Please sign in again.')

      const { data, error } = await supabase
        .from('recommendations')
        .insert({
          household_id: householdId,
          album_id: recommendAlbumId,
          recommended_by: authData.user.id,
          recommended_to: otherUserId,
          message: recommendMessage.trim() || null,
        })
        .select('id,album_id,recommended_by,recommended_to,message,status,created_at')
        .single()

      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already recommended this album to the other side.')
        }
        throw error
      }

      const created: Recommendation = {
        id: data.id,
        albumId: data.album_id,
        recommendedBy: data.recommended_by,
        recommendedTo: data.recommended_to,
        message: data.message || '',
        status: data.status || 'pending',
        createdAt: data.created_at,
      }

      setRecommendations((current) => [created, ...current])
      setRecommendAlbumId('')
      setRecommendMessage('')
      setToast('Album recommendation sent')
    } catch (error) {
      setRecommendError(
        error instanceof Error ? error.message : 'Could not send this recommendation.',
      )
    } finally {
      setRecommendBusy(false)
    }
  }

  const updateRecommendationStatus = async (
    recommendation: Recommendation,
    status: 'listened' | 'dismissed' | 'pending',
  ) => {
    if (!supabase) return

    setRecommendError('')

    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError || !authData.user) {
      setRecommendError(authError?.message || 'Please sign in again.')
      return
    }

    const { error } = await supabase
      .from('recommendations')
      .update({ status })
      .eq('id', recommendation.id)
      .eq('recommended_to', authData.user.id)

    if (error) {
      setRecommendError(error.message)
      return
    }

    setRecommendations((current) =>
      current.map((item) =>
        item.id === recommendation.id ? { ...item, status } : item,
      ),
    )
    setToast(status === 'listened' ? 'Marked as listened' : 'Recommendation dismissed')
  }

  return {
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
  }
}
