import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { HUB_MOUNTS, hubPath, mountForHost, setServerMount } from "./lib/hubAddress";
import { freshPageResponse } from "./lib/pageFreshness";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntry: ServerEntry | undefined;

// Cache the loaded module, not the pending import: on Workers a promise shared across
// requests never settles if the request that created it is cancelled.
async function getServerEntry(): Promise<ServerEntry> {
  if (serverEntry) return serverEntry;
  const { createStartHandler, defaultStreamHandler } = await import("@tanstack/react-start/server");
  // Script and style files are requested from under the Hub's mount, like the pages themselves.
  const handle = createStartHandler({
    handler: defaultStreamHandler,
    transformAssets: { transform: ({ url }) => hubPath(url), cache: false },
  });
  serverEntry = { fetch: (request, ...rest) => handle(request, ...(rest as unknown as [])) };
  return serverEntry;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
/** Removes every leading mount from the path; returns the mount it was under, if any.
 *  The main site's forwarding usually removes it first, a direct visit does not. */
function unmount(url: URL): string {
  let found = "";
  for (;;) {
    const mount = HUB_MOUNTS.find((m) => url.pathname === m || url.pathname.startsWith(`${m}/`));
    if (!mount) return found;
    found ||= mount;
    url.pathname = url.pathname.slice(mount.length) || "/";
  }
}

/** A redirect the app wrote without the mount goes back under it. */
function mountRedirect(response: Response, mount: string): Response {
  const location = response.headers.get("location");
  if (!mount || response.status < 300 || response.status >= 400 || !location) return response;
  const mounted = hubPath(location);
  if (mounted === location) return response;
  const headers = new Headers(response.headers);
  headers.set("location", mounted);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

type Files = { fetch: (request: Request) => Promise<Response> };
type HostEnv = { ASSETS?: Files } | null | undefined;
/** The hosting's bindings: passed directly, on the request, or kept globally, depending on the runtime. */
const hostEnv = (request: Request, env: unknown): HostEnv =>
  (env as HostEnv) ??
  (request as { runtime?: { cloudflare?: { env?: HostEnv } } }).runtime?.cloudflare?.env ??
  (globalThis as { __env__?: HostEnv }).__env__;

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const url = new URL(request.url);
      const pathMount = unmount(url);
      const mount = pathMount || mountForHost(url.hostname);
      setServerMount(mount);
      let asked = request;
      if (pathMount) {
        asked = new Request(url, request);
        // A file asked for under the mount is the same file as at the root.
        const files = hostEnv(request, env)?.ASSETS;
        if (files && /\.[a-z0-9]+$/i.test(url.pathname) && (request.method === "GET" || request.method === "HEAD")) {
          const file = await files.fetch(asked);
          if (file.status !== 404) return freshPageResponse(file);
        }
      }
      const handler = await getServerEntry();
      const response = await handler.fetch(asked, env, ctx);
      return freshPageResponse(mountRedirect(await normalizeCatastrophicSsrResponse(response), mount));
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
