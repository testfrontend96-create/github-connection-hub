import { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconClose, IconSearch } from './icons'

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} />
}

// One "see more" call-to-action used by every section on a page.
export function MoreLink({ to, href, children }: { to?: string; href?: string; children: ReactNode }) {
  const body = <>{children}<span aria-hidden="true" className="section-cta-arrow">→</span></>
  return href
    ? <a className="section-cta" href={href} rel="noopener">{body}</a>
    : <Link className="section-cta" to={to || '#'}>{body}</Link>
}

export function SearchField({ value, onChange, label, placeholder, onClear, autoFocus = false }: {
  value: string; onChange: (value: string) => void; label: string; placeholder: string; onClear?: () => void; autoFocus?: boolean
}) {
  return <label className="dir-search content-search">
    <IconSearch />
    <input type="search" aria-label={label} placeholder={placeholder} value={value} autoFocus={autoFocus} onChange={event => onChange(event.target.value)} />
    {value && <button className="dir-clear" type="button" aria-label="Clear search" onClick={() => (onClear ? onClear() : onChange(''))}><IconClose /></button>}
  </label>
}

export function MobileSearchButton({ open, onToggle, controls }: {
  open: boolean; onToggle: () => void; controls: string
}) {
  return <button className="mobile-search-trigger" type="button" aria-label={open ? 'Close search' : 'Search'}
    aria-expanded={open} aria-controls={controls} onClick={onToggle}>
    {open ? <IconClose /> : <IconSearch />}
  </button>
}
