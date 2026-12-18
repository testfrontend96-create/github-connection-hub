export const FEATURE_CHOOSER_PARAM = 'feature'

export function featureChooserFromParams(params: URLSearchParams) {
  const value = params.get(FEATURE_CHOOSER_PARAM)
  return value && ['lead', 'blog', 'podcast', 'social'].includes(value) ? value : null
}

export function featureChooserParams(params: URLSearchParams, chooser: string | null) {
  const next = new URLSearchParams(params)
  if (chooser) next.set(FEATURE_CHOOSER_PARAM, chooser)
  else next.delete(FEATURE_CHOOSER_PARAM)
  return next
}