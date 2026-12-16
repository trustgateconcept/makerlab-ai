import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AppProvider } from './lib/store'
import { ErrorBoundary } from './components/ErrorBoundary'

// GitHub Pages SPA fallback: public/404.html redirects unknown paths to
// /?r=<original-path>; restore the real URL before the router mounts.
const redirect = new URLSearchParams(location.search).get('r')
if (redirect && redirect.startsWith('/')) {
  history.replaceState(null, '', redirect)
}

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename={basename}>
        <AppProvider>
          <App />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
