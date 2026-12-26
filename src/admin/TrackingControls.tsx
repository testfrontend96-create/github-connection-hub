import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { readTrackingScripts, saveTrackingScript, TRACKING_SCRIPTS } from '../lib/trackingScripts'

export function TrackingControls() {
  const queryClient = useQueryClient()
  const queryKey = ['tracking-scripts']
  const settings = useQuery({ queryKey, queryFn: readTrackingScripts })
  const save = useMutation({
    mutationFn: saveTrackingScript,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })
  return <div className="adm-an-block" role="region" aria-label="Additional tracking scripts">
    <h3>Additional tracking scripts</h3>
    <p className="adm-hint">Website-wide controls, saved immediately. Turning a script on still requires the visitor’s permission. New page loads use the saved setting; open pages check within one minute or when the visitor returns to the tab.</p>
    <p className="adm-hint">Hub Analytics and Lovable’s separate visitor analytics are unchanged. Turning off a script does not delete its existing data or control copies installed on the main website or inside GTM.</p>
    {settings.isPending && <p className="adm-hint">Loading tracking settings…</p>}
    {settings.isError && <p className="adm-err" role="alert">{settings.error.message} <button type="button" className="adm-pill" onClick={() => { void settings.refetch() }}>Retry tracking settings</button></p>}
    {settings.data && <div style={{ display: 'grid', gap: 12 }}>
      {TRACKING_SCRIPTS.map(([provider, label, description]) => {
        const row = settings.data.find(item => item.provider === provider)
        return <label key={provider} className="adm-switch adm-tracking-switch">
          <input type="checkbox" role="switch" aria-label={label} checked={row?.enabled ?? false} disabled={!row || save.isPending || settings.isFetching} onChange={event => save.mutate({ provider, enabled: event.target.checked })} />
          <span aria-hidden="true" /><div>{label}: {row?.enabled ? 'On' : 'Off'}<small className="adm-hint">{description}</small></div>
        </label>
      })}
    </div>}
    {save.isPending && <p className="adm-hint" role="status">Saving tracking setting…</p>}
    {save.isSuccess && !save.isPending && <p className="adm-hint" role="status">Tracking setting saved.</p>}
    {save.isError && <p className="adm-err" role="alert">{save.error.message}</p>}
  </div>
}