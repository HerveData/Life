import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { App } from './App'
import { AuthProvider } from './components/AuthProvider'
import './index.css'
import './composants.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user" : respecte le réglage « Réduire les animations » de l'iPhone */}
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  </StrictMode>,
)
