
import type { FormEvent } from 'react'
import Icon from '../components/Icon'

type Props = {
  darkMode: boolean
  passwordRecoveryMode: boolean
  authMode: 'login' | 'signup'
  authDisplayName: 'Matheus' | 'Thiago'
  authEmail: string
  authPassword: string
  authError: string
  authMessage: string
  authBusy: boolean
  onSetAuthMode: (mode: 'login' | 'signup') => void
  onSetAuthDisplayName: (name: 'Matheus' | 'Thiago') => void
  onSetAuthEmail: (email: string) => void
  onSetAuthPassword: (password: string) => void
  onSetAuthError: (error: string) => void
  onSetAuthMessage: (message: string) => void
  onSubmitAuth: (event: FormEvent<HTMLFormElement>) => void
  onRequestPasswordReset: () => void
  onToggleTheme: () => void
}

export default function AuthPage({
  darkMode,
  passwordRecoveryMode,
  authMode,
  authDisplayName,
  authEmail,
  authPassword,
  authError,
  authMessage,
  authBusy,
  onSetAuthMode,
  onSetAuthDisplayName,
  onSetAuthEmail,
  onSetAuthPassword,
  onSetAuthError,
  onSetAuthMessage,
  onSubmitAuth,
  onRequestPasswordReset,
  onToggleTheme,
}: Props) {
  return (
    <div className={darkMode ? 'app-shell dark-mode profile-screen' : 'app-shell profile-screen'}>
      <div className="auth-card">
        <div className="profile-brand"><span className="brand-mark"><span>A</span><i>/</i><span>B</span></span><span className="brand-name">Lado A <span>/</span> Lado B</span><span className="brand-caption">A SHARED MUSIC ARCHIVE</span></div>
        <p className="eyebrow">TWO SIDES, ONE COLLECTION</p>
        <h1>{passwordRecoveryMode ? <>Reset your<br /><em>password.</em></> : authMode === 'login' ? <>Welcome<br /><em>back.</em></> : <>Join the<br /><em>archive.</em></>}</h1>
        <p className="profile-intro">{passwordRecoveryMode ? 'Choose a new password for your account.' : authMode === 'login' ? 'Sign in to your side of the archive.' : 'Create your personal account to join the shared archive.'}</p>
        <form className="auth-form" onSubmit={onSubmitAuth}>
          {authMode === 'signup' && <label>Which side is yours?<select value={authDisplayName} onChange={(event) => onSetAuthDisplayName(event.target.value as 'Matheus' | 'Thiago')}><option value="Matheus">Matheus · Side A</option><option value="Thiago">Thiago · Side B</option></select></label>}
          {!passwordRecoveryMode && <label>Email address<input type="email" autoComplete="email" required value={authEmail} onChange={(event) => onSetAuthEmail(event.target.value)} placeholder="you@example.com" /></label>}
          <label>{passwordRecoveryMode ? 'New password' : 'Password'}<input type="password" autoComplete={passwordRecoveryMode || authMode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required value={authPassword} onChange={(event) => onSetAuthPassword(event.target.value)} placeholder="At least 6 characters" /></label>
          {authError && <p className="spotify-error" role="alert">{authError}</p>}
          {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
          <button className="button button-dark auth-submit" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : passwordRecoveryMode ? 'Save new password' : authMode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        {!passwordRecoveryMode && authMode === 'login' && <button className="button button-text auth-mode-toggle" type="button" onClick={onRequestPasswordReset} disabled={authBusy}>Forgot password?</button>}
        {!passwordRecoveryMode && <button className="button button-text auth-mode-toggle" type="button" onClick={() => { onSetAuthMode(authMode === 'login' ? 'signup' : 'login'); onSetAuthError(''); onSetAuthMessage('') }}>{authMode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}</button>}
      </div>
      <button className="profile-theme-toggle theme-toggle" onClick={onToggleTheme} type="button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}><Icon name={darkMode ? 'sun' : 'moon'} size={18} /></button>
    </div>
  )
}
