import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { needsAnswer, onConsentChange, readChoice, saveChoices } from '../lib/consent'
import { readTrackingScripts } from '../lib/trackingScripts'

export default function CookieConsent() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [advertising, setAdvertising] = useState(false)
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
    {open && createPortal(<div className="cookie-dock">
      <div className={`cookie-dialog${settings ? ' is-settings' : ''}`} role="dialog" aria-labelledby="cookie-title" aria-describedby="cookie-description">
        <div className="cookie-copy">
          <h2 id="cookie-title">{settings ? 'Cookie settings' : 'Your privacy choices'}</h2>
          <p id="cookie-description">Some cookies are needed to make the site work — checkout and keeping it secure — and those always run. Everything else is your choice. Analytics say which pages people actually find useful, and advertising cookies measure whether ads led to a purchase. We don't sell your personal data, and you can change your mind at any time.</p>
          <a href="https://www.biohackers.world/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy policy (opens in a new tab)</a>
        </div>
        {settings && <div className="cookie-options">
          <p className="cookie-necessary"><strong>Necessary</strong> — always on</p>
          <div className="cookie-purpose">
            <label><input type="checkbox" aria-describedby="analytics-details" checked={analytics && !privacySignal} disabled={privacySignal} onChange={e => setAnalytics(e.target.checked)} /> Analytics, provided by Lovable and Google</label>
            <dl className="cookie-provider-list" id="analytics-details">
              <div><dt>Google Tag Manager</dt><dd>Analytics and conversion tracking across multiple platforms, remarketing and ad pixel management, event tracking</dd></div>
              <div><dt>Google Analytics</dt><dd>Traffic sources and campaign performance, content and engagement analysis, funnel and conversion analysis, and audience segmentation</dd></div>
            </dl>
          </div>
          <div className="cookie-purpose">
            <label><input type="checkbox" aria-describedby="advertising-details" checked={advertising && !privacySignal} disabled={privacySignal} onChange={e => setAdvertising(e.target.checked)} /> Advertising, provided by Hyros and Yespo</label>
            <dl className="cookie-provider-list" id="advertising-details">
              <div><dt>Hyros</dt><dd>Server-side, first-party ad attribution platform that links clicks to sales across long, multi-step funnels and sends that revenue picture back to Meta and Google so their algorithms optimize on real conversions. More accurate credit for paid spend where standard browser pixels lose the user.</dd></div>
              <div><dt>Yespo</dt><dd>Customer Data Platform (CDP) to unify first-party customer data into 360° profiles and use it to automate personalized journeys across email, SMS, push, and messaging channels. Turns behavioral data into triggered, personalized campaigns.</dd></div>
            </dl>
          </div>
          <p className="cookie-note">Turning off optional tracking after it starts may reload this page to stop it.</p>
          {privacySignal && <p className="cookie-note">Your browser’s privacy signal applies. Analytics and advertising consent are off.</p>}
        </div>}
        <div className="cookie-controls">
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
      </div>
    </div>, document.body)}
  </>
}
