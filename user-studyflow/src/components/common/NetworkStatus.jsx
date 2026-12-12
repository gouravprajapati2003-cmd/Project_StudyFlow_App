import { useEffect, useState } from 'react'

const NetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [showOnlineMessage, setShowOnlineMessage] = useState(false)

  useEffect(() => {
    let onlineTimer

    const handleOffline = () => {
      clearTimeout(onlineTimer)
      setIsOnline(false)
      setShowOnlineMessage(false)
    }

    const handleOnline = () => {
      setIsOnline(true)
      setShowOnlineMessage(true)

      clearTimeout(onlineTimer)

      onlineTimer = setTimeout(() => {
        setShowOnlineMessage(false)
      }, 3000)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      clearTimeout(onlineTimer)
    }
  }, [])

  if (isOnline && !showOnlineMessage) return null

  const offline = !isOnline

  return (
    <div
      role='status'
      aria-live='polite'
      style={{
        position: 'fixed',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 99999,
        width: 'max-content',
        maxWidth: 'calc(100% - 32px)',
        padding: '11px 18px',
        borderRadius: '12px',
        background: offline ? '#B42318' : '#168F83',
        color: '#FFFFFF',
        fontSize: '14px',
        fontWeight: 600,
        textAlign: 'center',
        boxShadow: '0 4px 16px rgba(0,0,0,0.16)'
      }}
    >
      {offline
        ? 'You are offline. Some features may be unavailable.'
        : 'You are back online!'}
    </div>
  )
}

export default NetworkStatus
