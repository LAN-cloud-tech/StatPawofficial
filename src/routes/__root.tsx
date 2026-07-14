import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import appCss from '~/styles/app.css?url'
import { ThemeProvider } from '~/lib/theme'
import { DisclaimerPopup } from '~/components/DisclaimerPopup'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' },
      { title: 'StatPaw — Pet Health & Activity Tracker' },
      { name: 'description', content: 'Track feeding, walking, health, and care for all your pets. Free for cats and dogs. Premium unlocks all animals.' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { name: 'apple-mobile-web-app-title', content: 'StatPaw' },
      { name: 'format-detection', content: 'telephone=no' },
      { name: 'theme-color', content: '#3B82F6' },
      { name: 'application-name', content: 'StatPaw' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-touch-fullscreen', content: 'yes' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico' },
      { rel: 'icon', href: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { rel: 'icon', href: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'apple-touch-icon', href: '/icon-192.png', sizes: '192x192' },
      { rel: 'manifest', href: '/manifest.json' },
    ],
  }),
  notFoundComponent: () => <div className="flex min-h-screen items-center justify-center"><p className="text-lg">Route not found</p></div>,
  component: () => <RootDocument><Outlet /></RootDocument>,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <head><HeadContent /></head>
      <body className="antialiased">
        <ThemeProvider>
          {children}
          <DisclaimerPopup />
        </ThemeProvider>
        <Scripts />
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{})})}`,
          }}
        />
      </body>
    </html>
  )
}