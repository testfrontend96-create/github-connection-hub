import { useMemo, useState } from 'react'
import { Link, useSearchParams } from '@/lib/hubRouter'
import { HubSectionNav, PageHead } from '../components/chrome'
import { PersonPhoto, Mention, OpenBiohackerCard } from '../components/ui'
import { IconArrow } from '../components/icons'
import { UpdateList } from '../components/UpdateList'
import { MobileSearchButton, SearchField } from '../components/controls'
import { hackers, E, personSortKey, clip } from '../lib/data'
import { biohackerEntryName, isOpenBiohacker, sortBiohackerEntries } from '../lib/biohackerEntry'

const fold = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Biohackers() {
  const famous = useMemo(() => hackers.filter((b) => !b['speaker']), [])
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const setQ = (value: string) => setParams(previous => {
    const next = new URLSearchParams(previous)
    if (value) next.set('q', value)
    else next.delete('q')
    return next
  }, { replace: true, preventScrollReset: true })
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [sort, setSort] = useState<'az' | 'za'>('az')
  const [submissionOpen, setSubmissionOpen] = useState(false)

  const needle = fold(q.trim())
  const list = sortBiohackerEntries(famous
    .filter((b) => !needle || fold(biohackerEntryName(b)).includes(needle)), sort, personSortKey)

  return (
    <>
      <PageHead compact accent="#5757D7" title="Top Biohackers" lede="The best-known names in biohacking and longevity."
        searchAction={<MobileSearchButton open={mobileSearchOpen} onToggle={() => setMobileSearchOpen(!mobileSearchOpen)} controls="biohackers-mobile-search" />}>
        <HubSectionNav activeHref="/biohackers" />
      </PageHead>
      <section className="section dir" data-noun="biohackers"><div className="wrap dir-wrap">
        <div className="dir-bar">
          <div id="biohackers-mobile-search" className={`biohackers-search mobile-search-panel${mobileSearchOpen ? ' is-open' : ''}`}>
            <SearchField key={String(mobileSearchOpen)} autoFocus={mobileSearchOpen} label="Search" placeholder="Search" value={q} onChange={setQ} onClear={() => setQ('')} />
          </div>
          <div className="dir-controls">
            <div className="seg" role="group" aria-label="Sort by name">
              <button type="button" aria-pressed={sort === 'az'} onClick={() => setSort('az')}>A–Z</button>
              <button type="button" aria-pressed={sort === 'za'} onClick={() => setSort('za')}>Z–A</button>
            </div>
          </div>
        </div>
        <p className="dir-count"><span className="dir-count-context">Showing </span>{list.length} {list.length === 1 ? 'biohacker' : 'biohackers'}{q && <span className="dir-count-context">{` matching “${q}”`}</span>}</p>
        <div className="pgrid">
          {list.map((b) => {
            if (isOpenBiohacker(b)) return <OpenBiohackerCard key={b['slug']} onSubmitProfile={() => setSubmissionOpen(true)} />
            const focus = (b['focus'] || []).filter((x: string) => x in E)
            return (
              <article key={b['slug']} className="pcard">
                <Link className="pcard-link" to={`/biohackers/${b['slug']}`}>
                  <span className="pcard-media">
                    <PersonPhoto b={b} cls="pcard-photo" />
                    <span className="pcard-more">
                      <span className="pcard-summary">{clip(b['known'] || b['summary'], 190)}</span>
                      {focus.length > 0 && <span className="pcard-focus">{focus.map((x: string) => <span key={x}>{E[x]?.['name']}</span>)}</span>}
                      <span className="pcard-cta">View full profile<IconArrow /></span>
                    </span>
                  </span>
                  <span className="pcard-body"><h3 className="pcard-name">{b['name']}</h3><span className="pcard-title">{b['title']}</span></span>
                </Link>
              </article>
            )
          })}
        </div>
        <p className="dir-note">Profiles are compiled from public sources; each profile page lists its sources and photo credit.</p>
        {submissionOpen && <UpdateList open onOpen={() => setSubmissionOpen(true)} />}
      </div></section>
    </>
  )
}
