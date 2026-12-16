import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { LocaleProvider, readStoredLocale } from './i18n'
import './styles.css'

// الشكل اللي اختارو المستخدم قبل ما يتفتح التطبيق (باش ما تبانش ومضة)
try {
  if (localStorage.getItem('crino-theme') === 'light') document.documentElement.dataset.theme = 'light'
} catch {
  // بلا تخزين
}

// اللغة والاتجاه (RTL/LTR) من قبل ما يبان التطبيق
const initialLocale = readStoredLocale()
document.documentElement.lang = initialLocale
document.documentElement.dir = initialLocale === 'ar' ? 'rtl' : 'ltr'

ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode>
    <LocaleProvider>
      <App />
    </LocaleProvider>
  </React.StrictMode>
)

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      // نقلبو على نسخة جديدة من service worker فكل مرة كيتحل التطبيق
      .then((registration) => registration.update())
      .catch(() => {})
  })
}
