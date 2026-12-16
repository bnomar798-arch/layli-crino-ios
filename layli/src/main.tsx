import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// التقاط حدث التثبيت مبكراً قبل ما يركب أي مكوّن (وإلا يضيع على Android)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ;(window as unknown as { __layliBip?: unknown }).__layliBip = e
})
window.addEventListener('appinstalled', () => {
  ;(window as unknown as { __layliBip?: unknown }).__layliBip = null
})

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
