// Brings content fetched in the background onto the open page without a reload.
import { useSyncExternalStore } from 'react'
import { listsAreSlim, rebuildContent } from './data'
import { hubPath } from './hubAddress'
import { contentIsSlim, onContentChange, onContentReplaced } from './remote'

let version = 0
let waiting = false
const listeners = new Set<() => void>()

// Never redraw under someone who is typing, or inside the editor.
const busy = () => {
  if (typeof document === 'undefined') return false
  if (window.location.pathname.startsWith(hubPath('/admin'))) return true
  const el = document.activeElement as HTMLElement | null
  return !!el && (el.matches('input, textarea, select') || el.isContentEditable)
}

function apply() {
  waiting = false
  rebuildContent()
  version += 1
  listeners.forEach((listener) => listener())
}

onContentChange(() => { if (busy()) waiting = true; else apply() })
// A page starts from the light copy. Once the full content is here the lists are
// refilled in place, without redrawing, so search covers whole descriptions again.
onContentReplaced(() => { if (listsAreSlim() && !contentIsSlim() && !waiting && !busy()) rebuildContent() })

/** Shows content that arrived while the visitor was busy; call on each page switch. */
export const applyWaitingContent = () => { if (waiting && !busy()) apply() }

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
/** Changes each time new content has been merged; key page content on it. */
export const useContentVersion = () => useSyncExternalStore(subscribe, () => version, () => 0)
