import { useEffect, type ReactNode } from 'react'
import { RouterBlocker } from './router-blocker'
import {
  RouterProvider, createBrowserHistory, createRootRouteWithContext,
  createRoute, createRouter, useRouterState,
} from '@tanstack/react-router'

export interface RayaLocation {
  path: string
  parts: string[]
  query: Record<string, string>
}

export interface RayaNavigation {
  route: RayaLocation
  go: (path: string) => void
  replace: (path: string) => void
  back: (fallback: string) => void
}

type RouterContext = { render: (navigation: RayaNavigation) => ReactNode }

export function readLocation(input: string): RayaLocation {
  const href = input.replace(/^#/, '')
  const delimiter = href.indexOf('?')
  const path = delimiter < 0 ? href : href.slice(0, delimiter)
  const query = delimiter < 0 ? '' : href.slice(delimiter + 1)
  const parts = path.split('/').filter(Boolean)
  return { path: '/' + parts.join('/'), parts, query: Object.fromEntries(new URLSearchParams(query)) }
}

const rootRoute = createRootRouteWithContext<RouterContext>()({ component: RoutedApp })
const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
const legacyRoute = createRoute({ getParentRoute: () => rootRoute, path: '$' })
const routeTree = rootRoute.addChildren([indexRoute, legacyRoute])

function createRayaRouter() {
  const initialKey = crypto.randomUUID()
  const history = createBrowserHistory({
    parseLocation: () => {
      // Boot flags live in the URL search. Route queries live after the first hash.
      const href = window.location.hash.slice(1) || '/'
      const fragmentStart = href.indexOf('#')
      const route = fragmentStart < 0 ? href : href.slice(0, fragmentStart)
      const queryStart = route.indexOf('?')
      return {
        href,
        pathname: queryStart < 0 ? route : route.slice(0, queryStart),
        search: queryStart < 0 ? '' : route.slice(queryStart),
        hash: fragmentStart < 0 ? '' : href.slice(fragmentStart),
        state: window.history.state ?? { __TSR_index: 0, key: initialKey, __TSR_key: initialKey },
      }
    },
    createHref: href => window.location.pathname + window.location.search + '#' + href,
  })
  return createRouter({ routeTree, history, context: { render: () => null } })
}

let shellRouter: ReturnType<typeof createRayaRouter> | undefined
function getRouter() {
  shellRouter ??= createRayaRouter()
  return shellRouter
}

function RoutedApp() {
  const { render } = rootRoute.useRouteContext()
  const path = useRouterState({ select: state => state.location.pathname + state.location.searchStr })
  const history = getRouter().history
  useEffect(() => {
    // Legacy pages still render real hash links. Route ordinary activation through the same guard.
    const handleLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      const link = event.target instanceof Element ? event.target.closest('a[href^="#/"]') : null
      if (!(link instanceof HTMLAnchorElement) || link.target || link.download) return
      const destination = link.hash.slice(1)
      if (!destination || destination === window.location.hash.slice(1)) return
      event.preventDefault()
      history.push(destination)
    }
    document.addEventListener('click', handleLink)
    return () => document.removeEventListener('click', handleLink)
  }, [history])

  return <>{render({
    route: readLocation(path),
    go: (path: string) => history.push(path),
    replace: (path: string) => history.replace(path),
    back: (fallback: string) => {
      if (history.canGoBack()) history.back()
      else history.replace(fallback)
    },
  })}<RouterBlocker /></>
}

export default function HashRouter({ render }: RouterContext) {
  return <RouterProvider router={getRouter()} context={{ render }} />
}
