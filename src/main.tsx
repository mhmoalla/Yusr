import '@fontsource-variable/vazirmatn'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { workOffline } from './offline'
import { leaveInApp } from './outside'
import { startStats } from './stats'
import './styles.css'

leaveInApp()
workOffline()
startStats()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
