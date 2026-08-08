import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import * as Sentry from '@sentry/react'
import './index.css'
import App from './App.jsx'

// Sentry — actif uniquement si VITE_SENTRY_DSN est défini (sinon no-op)
if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0.1,           // 10% des transactions tracées
    replaysSessionSampleRate: 0,     // pas de session replay (économie quota + RGPD)
    replaysOnErrorSampleRate: 0.5,   // 50% replay quand erreur (debug)
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    ],
    // Filtre les erreurs réseau / extensions navigateur qui polluent
    ignoreErrors: [
      "ResizeObserver loop limit exceeded",
      "Non-Error promise rejection captured",
      "Load failed",
      "Network Error",
    ],
  })
}

const FallbackError = () => (
  <div style={{minHeight:'100vh',background:'#0a0a0a',color:'#f0f0f0',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:24,textAlign:'center'}}>
    <div style={{fontSize:48,marginBottom:16}}>🔧</div>
    <div style={{fontSize:20,fontWeight:800,marginBottom:8}}>Oups, un problème est survenu</div>
    <div style={{fontSize:14,color:'#a0a0a0',marginBottom:24,maxWidth:340}}>L'erreur a été signalée automatiquement. Recharge la page pour réessayer.</div>
    <button onClick={() => window.location.reload()} style={{padding:'12px 28px',borderRadius:12,background:'#FF5A1F',border:'none',color:'#fff',fontSize:14,fontWeight:700,cursor:'pointer'}}>Recharger</button>
  </div>
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={FallbackError}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Sentry.ErrorBoundary>
  </StrictMode>,
)
