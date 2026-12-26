import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AudienceApp } from './AudienceApp'
import './styles/base.css'
import './styles/app.css'
import './styles/templates.css'
import './styles/song-themes.css'
import './styles/external.css'

const isAudienceView =
  new URLSearchParams(window.location.search).get('view') === 'audience'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAudienceView ? <AudienceApp /> : <App />}
  </StrictMode>,
)
