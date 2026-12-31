import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AudienceApp } from './AudienceApp'
import './styles/base.css'
import './styles/app.css'
import './styles/templates.css'
import './styles/song-themes.css'
import './styles/external.css'
import './styles/layout-editor.css'
import './styles/daylily.css'
import './styles/main-redesign.css'
import './styles/ceremony.css'
import './styles/monitor.css'
import './styles/motion.css'
import './styles/ferrari.css'

const isAudienceView =
  new URLSearchParams(window.location.search).get('view') === 'audience'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAudienceView ? <AudienceApp /> : <App />}
  </StrictMode>,
)
