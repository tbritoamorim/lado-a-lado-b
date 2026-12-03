import type { Page } from '../../types'

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span className={'skeleton-block ' + className} aria-hidden="true" />
}

function ArchiveSkeleton({ page }: { page: Page }) {
  if (page === 'home') return <div className="archive-skeleton" aria-label="Loading home">
    <section className="skeleton-hero"><div><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-title" /><SkeletonBlock className="skeleton-copy" /><SkeletonBlock className="skeleton-copy short" /></div><SkeletonBlock className="skeleton-stamp" /></section>
    <div className="skeleton-metrics">{[1,2,3,4].map((n) => <div key={n}><SkeletonBlock className="skeleton-number" /><SkeletonBlock className="skeleton-label" /></div>)}</div>
    <div className="skeleton-home-columns"><div><SkeletonBlock className="skeleton-heading" /><SkeletonBlock className="skeleton-feature" /><SkeletonBlock className="skeleton-heading activity" />{[1,2,3].map((n) => <div className="skeleton-activity" key={n}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}</div><aside><SkeletonBlock className="skeleton-heading" />{[1,2,3].map((n) => <div className="skeleton-activity" key={n}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}<SkeletonBlock className="skeleton-feature side" /></aside></div>
  </div>
  if (page === 'my-library' || page === 'his-library' || page === 'our-collection') return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><div className="skeleton-toolbar"><SkeletonBlock className="skeleton-search" /><SkeletonBlock className="skeleton-filter" /></div><div className="skeleton-album-grid">{Array.from({length:8},(_,n)=><div key={n}><SkeletonBlock className="skeleton-cover" /><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div>)}</div></div>
  if (page === 'recommendations') return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><SkeletonBlock className="skeleton-form" /><div className="skeleton-two-columns">{[1,2].map((n)=><div key={n}><SkeletonBlock className="skeleton-heading" />{[1,2].map((m)=><div className="skeleton-activity" key={m}><SkeletonBlock className="skeleton-thumb" /><div><SkeletonBlock className="skeleton-line" /><SkeletonBlock className="skeleton-line short" /></div></div>)}</div>)}</div></div>
  return <div className="archive-skeleton"><SkeletonBlock className="skeleton-eyebrow" /><SkeletonBlock className="skeleton-page-title" /><SkeletonBlock className="skeleton-copy" /><div className="skeleton-metrics">{[1,2,3,4].map((n)=><div key={n}><SkeletonBlock className="skeleton-number" /><SkeletonBlock className="skeleton-label" /></div>)}</div><SkeletonBlock className="skeleton-feature" /></div>
}

export default ArchiveSkeleton