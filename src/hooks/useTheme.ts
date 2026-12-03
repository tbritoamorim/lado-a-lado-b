
import { useState } from 'react'

export default function useTheme() {
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return window.localStorage.getItem('lado-ab-theme') === 'dark'
    } catch {
      return false
    }
  })

  const toggleTheme = () => {
    setDarkMode((current) => {
      const next = !current
      try {
        window.localStorage.setItem('lado-ab-theme', next ? 'dark' : 'light')
      } catch {
        // storage may be unavailable
      }
      return next
    })
  }

  return { darkMode, toggleTheme }
}
