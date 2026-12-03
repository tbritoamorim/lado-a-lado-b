
import type { Page } from '../types'

type Props = {
  navigate: (page: Page) => void
}

export default function CollectionsPage({ navigate }: Props) {
  return (
    <section className="subpage">
      <p className="eyebrow">A RECORD FOR EVERY MOOD</p>
      <h1>Collections</h1>
      <p className="page-intro">Little shelves within the bigger one. Gather albums around a feeling, a memory, or a passing obsession.</p>
      <div className="collection-grid">
        <button className="collection-card collection-one" onClick={() => navigate('our-collection')}>
          <span>01 / SHARED</span>
          <h2>On repeat,<br /><em>together.</em></h2>
          <small>Albums we've both spent time with</small>
        </button>
        <button className="collection-card collection-two" onClick={() => navigate('my-library')}>
          <span>02 / YOUR SIDE</span>
          <h2>Personal<br /><em>favorites.</em></h2>
          <small>The records that stay with you</small>
        </button>
        <button className="collection-card collection-three" onClick={() => navigate('recommendations')}>
          <span>03 / TO EXPLORE</span>
          <h2>For a rainy<br /><em>afternoon.</em></h2>
          <small>Things waiting to be discovered</small>
        </button>
      </div>
    </section>
  )
}
