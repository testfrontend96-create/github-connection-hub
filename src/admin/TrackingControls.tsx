import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { canChangeTracking } from './role'
import { readTrackingScripts, saveTrackingContainer, saveTrackingScript, TRACKING_CONTAINERS, TRACKING_SCRIPTS } from '../lib/trackingScripts'

type TrackingOptionProps = {
  label: string
  description: string
  checked: boolean
  disabled: boolean
  locked?: boolean
  muted?: boolean
  container?: { label: string; value: string; placeholder: string }
  savingContainer?: boolean
  onChange?: (enabled: boolean) => void
  onSaveContainer?: (container: string) => void
}

function TrackingOption({ label, description, checked, disabled, locked = false, muted = false, container, savingContainer = false, onChange, onSaveContainer }: TrackingOptionProps) {
  const [draft, setDraft] = useState(container?.value ?? '')
  useEffect(() => { setDraft(container?.value ?? '') }, [container?.value])
  return <div className={`adm-tracking-option${checked ? '' : ' is-off'}${muted ? ' is-muted' : ''}`}>
    <label className={`adm-switch adm-tracking-switch${locked ? ' adm-tracking-switch--locked' : ''}`}>
      <input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={event => onChange?.(event.target.checked)} />
      <span aria-hidden="true" />
      <strong>{label}</strong>
    </label>
    <small className="adm-hint">{description}</small>
    {container && <div className="adm-tracking-container">
      <span className="adm-label">{container.label}</span>
      <div className="adm-tracking-container-row">
        <input className="adm-field adm-field--sm adm-mono" type="text" aria-label={`${label} ${container.label}`} value={draft} placeholder={container.placeholder} disabled={disabled} autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={event => setDraft(event.target.value)} />
        <button type="button" className="adm-pill" aria-label={`Save ${label} ${container.label}`} disabled={disabled || savingContainer || !draft.trim() || draft.trim() === container.value} onClick={() => onSaveContainer?.(draft.trim())}>{savingContainer ? 'Saving…' : 'Save'}</button>
      </div>
    </div>}
  </div>
}

export function TrackingControls() {
  const queryClient = useQueryClient()
  const queryKey = ['tracking-scripts']
  const settings = useQuery({ queryKey, queryFn: readTrackingScripts })
  const saved = () => queryClient.invalidateQueries({ queryKey })
  const save = useMutation({ mutationFn: saveTrackingScript, onSuccess: saved })
  const containerSave = useMutation({ mutationFn: saveTrackingContainer, onSuccess: saved })
  const readOnly = !canChangeTracking()
  return <section className="adm-card adm-tracking" aria-label="Tracking Scripts">
    <div className="adm-card-head"><div><p>{readOnly ? 'Website-wide controls, shown for reference. Only an Admin can change these settings.' : 'Website-wide controls. Turning a script on or off requires your confirmation. Visitor privacy choices still apply.'}</p></div></div>
    <div className="adm-tracking-list">
      <TrackingOption label="Hub Analytics" description="Anonymous page views and time on page. Additional visit details require permission. Always on." checked disabled locked muted />
      <TrackingOption label="Lovable Analytics" description="Published-site visitor analytics. Managed in Project settings, not in this panel." checked disabled locked muted />
      {settings.data && TRACKING_SCRIPTS.map(([provider, label, description]) => {
        const row = settings.data.find(item => item.provider === provider)
        const container = TRACKING_CONTAINERS[provider]
        return <TrackingOption key={provider} label={label} description={description} checked={row?.enabled ?? false} disabled={readOnly || !row || save.isPending || containerSave.isPending || settings.isFetching} container={{ ...container, value: row?.container ?? '' }} savingContainer={containerSave.isPending && containerSave.variables?.provider === provider} onChange={enabled => {
          if (readOnly) return
          if (!window.confirm(`Turn ${enabled ? 'on' : 'off'} ${label} website-wide? ${enabled ? 'Visitor privacy choices, regional permission requirements and browser opt-outs will still apply.' : 'This stops the Hub-installed script but does not delete its existing data or control copies on the main website or inside GTM.'}`)) return
          save.mutate({ provider, enabled })
        }} onSaveContainer={value => !readOnly && containerSave.mutate({ provider, container: value })} />
      })}
    </div>
    {settings.isPending && <p className="adm-hint">Loading tracking settings…</p>}
    {settings.isError && <p className="adm-err" role="alert">{settings.error.message} <button type="button" className="adm-pill" onClick={() => { void settings.refetch() }}>Retry tracking settings</button></p>}
    {save.isPending && <p className="adm-hint" role="status">Saving tracking setting…</p>}
    {save.isSuccess && !save.isPending && <p className="adm-hint" role="status">Tracking setting saved.</p>}
    {save.isError && <p className="adm-err" role="alert">{save.error.message}</p>}
    {containerSave.isPending && <p className="adm-hint" role="status">Saving container…</p>}
    {containerSave.isSuccess && !containerSave.isPending && <p className="adm-hint" role="status">Container saved.</p>}
    {containerSave.isError && <p className="adm-err" role="alert">{containerSave.error.message}</p>}
    <p className="adm-hint adm-tracking-note">New page loads use the saved setting; open pages check within one minute or when the visitor returns to the tab. Turning off a script does not delete its existing data or control copies installed on the main website or inside GTM.</p>
  </section>
}
