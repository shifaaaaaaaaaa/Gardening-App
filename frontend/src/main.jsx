import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import SharedGardenView from './SharedGardenView.jsx'
import { UnitsProvider } from './UnitsContext.jsx'
import { ThemeProvider } from './ThemeContext.jsx'
import { ToastProvider } from './ToastContext.jsx'

// Feature 42 — a ?share=<gardenId> link renders the standalone read-only public
// page instead of the full app (no router dependency needed for one route).
const shareId = new URLSearchParams(window.location.search).get('share')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <UnitsProvider>
        <ToastProvider>
          {shareId ? <SharedGardenView gardenId={shareId} /> : <App />}
        </ToastProvider>
      </UnitsProvider>
    </ThemeProvider>
  </StrictMode>,
)
