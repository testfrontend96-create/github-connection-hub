import { useRef } from 'react'
import { I } from './icons'

/** Admin search with one consistent, keyboard-accessible clear control. */
export function AdminSearch({ value, onChange, small = false }: {
  value: string
  onChange: (value: string) => void
  small?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <span className={'adm-search adm-search-wrap' + (small ? ' adm-search--sm' : '')}>
      <input ref={input} className={'adm-field' + (small ? ' adm-field--sm' : '')} type="search" aria-label="Search" placeholder="Search" value={value} onChange={event => onChange(event.target.value)} />
      {value && <button type="button" className="adm-search-clear" aria-label="Clear search" onClick={() => { onChange(''); input.current?.focus() }}>{I.x}</button>}
    </span>
  )
}
