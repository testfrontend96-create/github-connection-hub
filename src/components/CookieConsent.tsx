import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { needsAnswer, onConsentChange, readChoice, saveChoices } from '../lib/consent'
import { readTrackingScripts } from '../lib/trackingScripts'

export default function CookieConsent() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [advertising, setAdvertising] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)
  const trackers = useQuery({ queryKey: ['tracking-scripts'], queryFn: readTrackingScripts, refetchInterval: 60_000 })
  const trackingEnabled = trackers.data?.some(row => row.enabled === true) ?? false
  const privacySignal = typeof navigator !== 'undefined' && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  useEffect(() => {
    if (settings) return
    let live = true
    const check = () => {
      if (!trackingEnabled) { setOpen(false); return }
      void needsAnswer(['analytics', 'advertising']).then(required => {
        if (live) setOpen(required)
      })
    }
    check()
    const stop = onConsentChange(check)
    return () => { live = false; stop() }
  }, [trackingEnabled, settings])
  useEffect(() => {
    if (!open) return
    const root = document.getElementById('root')
    const focus = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    root?.setAttribute('inert', '')
    document.body.style.overflow = 'hidden'
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => {
      root?.removeAttribute('inert')
      document.body.style.overflow = overflow
      focus?.focus()
    }
  }, [open])
  function choose(granted: boolean) {
    saveChoices({ analytics: granted ? 'granted' : 'denied', advertising: granted ? 'granted' : 'denied' })
    setOpen(false)
  }
  function showSettings() {
    setAnalytics(readChoice('analytics') === 'granted')
    setAdvertising(readChoice('advertising') === 'granted')
    setSettings(true)
    setOpen(true)
  }
  return <>
    <button className="cookie-settings-link" onClick={showSettings}>Cookie settings</button>
    {open && createPortal(<div className="cookie-backdrop">
      <div ref={dialog} className="cookie-dialog" role="dialog" aria-modal="true" aria-labelledby="cookie-title" onKeyDown={e => {
        if (e.key === 'Escape') e.preventDefault()
        if (e.key !== 'Tab') return
        const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a,input:not(:disabled)') ?? [])
        const first = controls[0], last = controls[controls.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }}>
        <h2 id="cookie-title">{settings ? 'Cookie settings' : 'Your privacy choices'}</h2>
        <p>We count Hub page views and time on page anonymously before you choose, without visitor identifiers or browsing histories. Our hosting analytics also records non-identifying visits, timing, performance and errors. If you accept analytics, we measure traffic sources and actions and use Google Analytics cookies for page visits. If you accept advertising, we connect website activity and submitted contact details with marketing sources. This helps us improve the site and measure our advertising.</p>
        <a href="https://www.biohackers.world/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy policy (opens in a new tab)</a>
        {settings && <div className="cookie-options">
          <p><strong>Necessary</strong> — always on</p>
          <label><input type="checkbox" checked={analytics && !privacySignal} disabled={privacySignal} onChange={e => setAnalytics(e.target.checked)} /> Analytics, provided by Lovable and Google</label>
          <label><input type="checkbox" checked={advertising && !privacySignal} disabled={privacySignal} onChange={e => setAdvertising(e.target.checked)} /> Advertising, provided by Hyros and Yespo</label>
          <p>Turning off optional tracking after it starts may reload this page to stop it.</p>
          {privacySignal && <p>Your browser’s privacy signal applies. Analytics and advertising consent are off.</p>}
        </div>}
        <div className="cookie-actions">
          {settings ? <button onClick={() => {
            saveChoices({ analytics: analytics ? 'granted' : 'denied', advertising: advertising ? 'granted' : 'denied' })
            setSettings(false)
            setOpen(false)
          }}>Save choices</button> : <>
            <button onClick={() => choose(false)}>Reject all</button>
            <button onClick={() => choose(true)}>Accept all</button>
          </>}
        </div>
        {!settings && <button className="cookie-settings-link" onClick={showSettings}>Cookie settings</button>}
      </div>
    </div>, document.body)}
  </>
}
