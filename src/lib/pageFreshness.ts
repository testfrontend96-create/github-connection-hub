/** Documents and server-function responses must not reuse an older page.
 * Hashed scripts, styles and immutable image files retain their normal caching. */
export function freshPageResponse(response: Response): Response {
  const type = response.headers.get('content-type') ?? ''
  if (!/text\/html|application\/json|application\/x-tss/i.test(type)) return response
  const headers = new Headers(response.headers)
  headers.set('cache-control', 'private, no-store, max-age=0')
  headers.set('cdn-cache-control', 'no-store')
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}