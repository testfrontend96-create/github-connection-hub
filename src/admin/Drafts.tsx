import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../integrations/supabase/client'
import { stageChange, type DraftChange } from './draftState'
import { forgetSavedContent } from '../lib/remote'

const DraftContext = createContext({ changes: [] as DraftChange[], stage: (_c: DraftChange, _published?: DraftChange) => {}, revision: 0, saveBar: null as ReactNode })
export const useDrafts = () => useContext(DraftContext)
export function DraftProvider({ children }: { children: ReactNode }) {
  const [changes, setChanges] = useState<DraftChange[]>([])
  const [revision, setRevision] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 10400)
    return () => window.clearTimeout(timer)
  }, [saved])
  useEffect(() => {
    if (!changes.length) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changes.length])
  const publish = async () => {
    setBusy(true); setError('')
    const { error } = await supabase.rpc('publish_admin_changes', { changes })
    setBusy(false)
    if (error) { setError(error.message); return }
    // The editor's next look at the site must show what was just published.
    forgetSavedContent()
    setChanges([]); setRevision(x => x + 1)
    setSaved(true)
    window.dispatchEvent(new Event('hub-admin-saved'))
  }
  const saveBar = changes.length || busy || error || saved ? createPortal(<div className={`adm adm-savebar${saved && !changes.length && !busy && !error ? ' adm-savebar--saved' : ''}`} role="region" aria-label="Publish changes">
      {(changes.length > 0 || busy || !!error) && <div><button type="button" className="adm-pill" disabled={!changes.length || busy} onClick={() => { setChanges([]); setError(''); setSaved(false); setRevision(x => x + 1) }}>Discard changes</button>
      <button type="button" className="adm-btn" disabled={!changes.length || busy} onClick={publish}>Publish changes</button></div>}
      <span key={revision} className={!busy && !changes.length && !error ? 'adm-save-status--saved' : undefined} role="status">{busy ? 'Saving changes…' : changes.length ? `${changes.length} unpublished change${changes.length === 1 ? '' : 's'}` : 'Changes saved'}</span>
      {error && <span className="adm-err" role="alert">{error}</span>}
    </div>, document.body) : null
  return <DraftContext.Provider value={{ changes, stage: (c, published) => { setSaved(false); setError(''); setChanges(prev => stageChange(prev, c, published)) }, revision, saveBar }}>
    <fieldset className="adm-workspace" disabled={busy}>{children}</fieldset>
  </DraftContext.Provider>
}