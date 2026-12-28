import { useState } from 'react'
import { createPortal } from 'react-dom'
import { browserOptOut, canTrack, saveChoices } from '../lib/consent'

export default function CookieConsent() {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [advertising, setAdvertising] = useState(false)
  const [privacySignal, setPrivacySignal] = useState(false)
  function choose(granted: boolean) {
    saveChoices({ analytics: granted ? 'granted' : 'denied', advertising: granted ? 'granted' : 'denied' })
    setOpen(false)
  }
  async function showSettings() {
    const [analyticsAllowed, advertisingAllowed] = await Promise.all([canTrack('analytics'), canTrack('advertising')])
    setPrivacySignal(browserOptOut())
    setAnalytics(analyticsAllowed)
    setAdvertising(advertisingAllowed)
    setSettings(true)
    setOpen(true)
  }
  return <>
    <button className="cookie-settings-link" onClick={showSettings}>Cookie settings</button>
    {open && createPortal(<div className="cookie-dock">
      <div className={`cookie-dialog${settings ? ' is-settings' : ''}`} role="dialog" aria-labelledby="cookie-title">
        <div className="cookie-copy">
          <h2 id="cookie-title">{settings ? 'Cookie settings' : 'Your privacy choices'}</h2>
          <p>Some cookies are needed to make the site work — checkout and keeping it secure — and those always run. Everything else is your choice. Analytics say which pages people actually find useful, and advertising cookies measure whether ads led to a purchase. We don't sell your personal data, and you can change your mind at any time.</p>
          <a href="https://www.biohackers.world/privacy-policy" target="_blank" rel="noopener noreferrer">Privacy policy (opens in a new tab)</a>
        </div>
        {settings && <div className="cookie-options">
          <p><strong>Necessary</strong> — always on</p>
          <label><input type="checkbox" checked={analytics && !privacySignal} disabled={privacySignal} onChange={e => setAnalytics(e.target.checked)} /> Analytics, provided by Lovable and Google</label>
          <label><input type="checkbox" checked={advertising && !privacySignal} disabled={privacySignal} onChange={e => setAdvertising(e.target.checked)} /> Advertising, provided by Hyros and Yespo</label>
          <p>Turning off optional tracking after it starts may reload this page to stop it.</p>
          {privacySignal && <p>Your browser’s privacy signal applies. Analytics and advertising consent are off.</p>}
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
