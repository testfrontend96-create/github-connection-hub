import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { readTrackingScripts, saveTrackingScript, TRACKING_SCRIPTS } from '../lib/trackingScripts'

type TrackingOptionProps = {
  label: string
  description: string
  checked: boolean
  disabled: boolean
  locked?: boolean
  muted?: boolean
  onChange?: (enabled: boolean) => void
}

function TrackingOption({ label, description, checked, disabled, locked = false, muted = false, onChange }: TrackingOptionProps) {
  return <div className={`adm-tracking-option${checked ? '' : ' is-off'}${muted ? ' is-muted' : ''}`}>
    <label className={`adm-switch adm-tracking-switch${locked ? ' adm-tracking-switch--locked' : ''}`}>
      <input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={event => onChange?.(event.target.checked)} />
      <span aria-hidden="true" />
      <strong>{label}</strong>
    </label>
    <small className="adm-hint">{description}</small>
  </div>
}

export function TrackingControls() {
  const queryClient = useQueryClient()
  const queryKey = ['tracking-scripts']
  const settings = useQuery({ queryKey, queryFn: readTrackingScripts })
  const save = useMutation({
    mutationFn: saveTrackingScript,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
  return <section className="adm-card adm-tracking" aria-label="Tracking Scripts">
    <div className="adm-card-head"><div><p>Website-wide controls. Turning a script on or off requires your confirmation. Visitor privacy choices still apply.</p></div></div>
    <div className="adm-tracking-list">
      <TrackingOption label="Hub Analytics" description="Anonymous page views and time on page. Additional visit details require permission. Always on." checked disabled locked muted />
      <TrackingOption label="Lovable Analytics" description="Published-site visitor analytics. Managed in Project settings, not in this panel." checked disabled locked muted />
      {settings.data && TRACKING_SCRIPTS.map(([provider, label, description]) => {
        const row = settings.data.find(item => item.provider === provider)
        return <TrackingOption key={provider} label={label} description={description} checked={row?.enabled ?? false} disabled={!row || save.isPending || settings.isFetching} onChange={enabled => {
          if (!window.confirm(`Turn ${enabled ? 'on' : 'off'} ${label} website-wide? ${enabled ? 'Visitor privacy choices, regional permission requirements and browser opt-outs will still apply.' : 'This stops the Hub-installed script but does not delete its existing data or control copies on the main website or inside GTM.'}`)) return
          save.mutate({ provider, enabled })
        }} />
      })}
    </div>
    {settings.isPending && <p className="adm-hint">Loading tracking settings…</p>}
    {settings.isError && <p className="adm-err" role="alert">{settings.error.message} <button type="button" className="adm-pill" onClick={() => { void settings.refetch() }}>Retry tracking settings</button></p>}
    {save.isPending && <p className="adm-hint" role="status">Saving tracking setting…</p>}
    {save.isSuccess && !save.isPending && <p className="adm-hint" role="status">Tracking setting saved.</p>}
    {save.isError && <p className="adm-err" role="alert">{save.error.message}</p>}
    <p className="adm-hint adm-tracking-note">New page loads use the saved setting; open pages check within one minute or when the visitor returns to the tab. Turning off a script does not delete its existing data or control copies installed on the main website or inside GTM.</p>
  </section>
}
