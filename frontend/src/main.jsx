import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SharedGardenView from './SharedGardenView.jsx'
import { UnitsProvider } from './UnitsContext.jsx'
import { ThemeProvider } from './ThemeContext.jsx'
import { ToastProvider } from './ToastContext.jsx'
import { AuthProvider } from './AuthContext.jsx'
import AuthGate from './AuthGate.jsx'
import AppErrorBoundary from './AppErrorBoundary.jsx'
import CollaborationInviteView from './CollaborationInviteView.jsx'
import { installAuthenticatedFetch } from './api.js'

// Feature 42 — a ?share=<randomToken> link renders the standalone read-only public
// page instead of the full app (no router dependency needed for one route).
const shareToken = new URLSearchParams(window.location.search).get('share')
const inviteToken = new URLSearchParams(window.location.search).get('invite')
installAuthenticatedFetch()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      <ThemeProvider>
        <UnitsProvider>
          <ToastProvider>
            {shareToken ? (
              <SharedGardenView shareToken={shareToken} />
            ) : (
              <AuthProvider>
                <AuthGate>
                  {inviteToken ? <CollaborationInviteView inviteToken={inviteToken} /> : <App />}
                </AuthGate>
              </AuthProvider>
            )}
          </ToastProvider>
        </UnitsProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  </StrictMode>,
)
