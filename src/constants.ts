import type { Page } from './types'

export const catalogLyrics = [
  { text: "Just 'cause you feel it doesn't mean it's there.", song: "Weird Fishes/Arpeggi", artist: "Radiohead" },
  { text: "When the sun hits.", song: "When the Sun Hits", artist: "Slowdive" },
  { text: "I wanna be forgotten.", song: "You Only Live Once", artist: "The Strokes" },
]

export const navItems: { id: Page; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'my-library', label: 'My library', icon: 'library' },
  { id: 'his-library', label: 'His library', icon: 'user' },
  { id: 'recommendations', label: 'Recommendations', icon: 'send' },
  { id: 'our-collection', label: 'Our collection', icon: 'disc' },
]