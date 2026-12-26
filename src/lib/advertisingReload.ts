/** All optional providers share one reload when consent is withdrawn or Admin opens. */
export function reloadAdvertisingPage() {
  if (document.documentElement.hasAttribute('data-advertising-reload')) return
  document.documentElement.setAttribute('data-advertising-reload', '')
  window.location.reload()
}