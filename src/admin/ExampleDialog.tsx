import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { I } from './icons'

export default function ExampleDialog({ src, example, title, onClose }: { src: string; example: string; title: string; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const [ready, setReady] = useState(false)
  const [slow, setSlow] = useState(false)
  const [empty, setEmpty] = useState(false)

  useEffect(() => {
    const previous = document.activeElement
    close.current?.focus()
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'hub-example-ready' && event.data.example === example) {
        setReady(true)
        setEmpty(event.data.count === 0)
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('message', receive)
    window.addEventListener('keydown', escape, true)
    const timeout = window.setTimeout(() => setSlow(true), 10000)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('message', receive)
      window.removeEventListener('keydown', escape, true)
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [example, onClose])

  return createPortal(
    <div className="adm adm-example" role="dialog" aria-modal="true" aria-label={title}>
      <div className="adm-example-surface" aria-busy={!ready}>
        <iframe ref={frame} src={src} title={title} onError={() => setSlow(true)} />
        {!ready && <div className="adm-example-loading">
          <span className="adm-example-spinner" aria-hidden="true" />
          <p role="status" aria-live="polite">{slow ? 'This is taking longer than usual…' : 'Loading example and highlights…'}</p>
          {slow && <p className="adm-example-help">If the example cannot load here, open it in a new tab.</p>}
        </div>}
        {ready && empty && <p className="adm-example-empty" role="status">This section is not displayed on the current example page.</p>}
        <a className="adm-pill adm-example-open" href={src} target="_blank" rel="noreferrer">{I.ext} Open example in new tab</a>
      </div>
      <button ref={close} type="button" className="adm-icon-btn adm-example-x" data-tip="Close example" aria-label="Close example" onClick={onClose}>{I.x}</button>
    </div>, document.body,
  )
}