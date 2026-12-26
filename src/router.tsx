import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { hubBase } from "./lib/hubAddress";
import { trackNavigationType } from "./lib/hubRouter";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  // In the browser the Hub may sit under the main site's /hub mount; the router
  // then reads and writes addresses below it. The server is always asked for
  // unprefixed paths (the forwarding strips the mount), so it runs at the root
  // and the mount is added to the links it writes (see lib/hubRouter.tsx).
  const basepath = typeof window === "undefined" ? "" : hubBase();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...(basepath ? { basepath } : {}),
    // The Hub restores positions itself: every page opens at the top and Blog returns to the saved visit.
    scrollRestoration: false,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  if (typeof window !== "undefined") trackNavigationType(router);

  return router;
};
