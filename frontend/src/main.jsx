import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { UnitsProvider } from './UnitsContext.jsx'
import { ThemeProvider } from './ThemeContext.jsx'
import { ToastProvider } from './ToastContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <UnitsProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </UnitsProvider>
    </ThemeProvider>
  </StrictMode>,
)
