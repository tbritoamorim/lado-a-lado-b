
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function useAuth(onSignedOut?: () => void) {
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

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false)
      return
    }

    const recoveryLink =
      window.location.hash.includes('type=recovery') ||
      new URLSearchParams(window.location.search).get('type') === 'recovery' ||
      new URLSearchParams(window.location.search).get('reset-password') === '1'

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
      const name = String(
        user?.user_metadata?.display_name || user?.email?.split('@')[0] || '',
      ).toLowerCase()

      setSelectedUser(
        user
          ? name.includes('matheus')
            ? 'Matheus'
            : name.includes('thiago')
              ? 'Thiago'
              : null
          : null,
      )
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
      const name = String(
        user?.user_metadata?.display_name || user?.email?.split('@')[0] || '',
      ).toLowerCase()

      setSelectedUser(
        user
          ? name.includes('matheus')
            ? 'Matheus'
            : name.includes('thiago')
              ? 'Thiago'
              : null
          : null,
      )

      if (!user) onSignedOut?.()
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [onSignedOut])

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
      setAuthError(
        error instanceof Error ? error.message : 'Could not send the password reset email.',
      )
    } finally {
      setAuthBusy(false)
    }
  }

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return

    setAuthBusy(true)
    setAuthError('')
    setAuthMessage('')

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
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: { data: { display_name: authDisplayName } },
        })
        if (error) throw error

        if (!data.session) {
          setAuthMessage('Account created. Check your email to confirm it, then sign in.')
        } else {
          setAuthMessage('Account created. You are signed in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        })
        if (error) throw error
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Authentication failed.')
    } finally {
      setAuthBusy(false)
    }
  }

  return {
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
  }
}
