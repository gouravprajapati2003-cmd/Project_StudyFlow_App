// Import Sentry before other application modules
import './instrument'

import React from 'react'
import ReactDOM from 'react-dom/client'
import * as Sentry from '@sentry/react'

import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

import './styles/global.css'

import App from './App'
import { ThemeProvider } from './context/ThemeContext'

const container = document.getElementById('root')

const root = ReactDOM.createRoot(container, {
  onUncaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
    console.warn('Uncaught React error:', error, errorInfo.componentStack)
  }),

  onCaughtError: Sentry.reactErrorHandler(),

  onRecoverableError: Sentry.reactErrorHandler()
})

root.render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
)
