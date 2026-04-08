import { useState, useEffect } from 'react'
import { registerSW } from 'virtual:pwa-register'

const UpdatePrompt = () => {
  const [needRefresh, setNeedRefresh] = useState(false)
  const [offlineReady, setOfflineReady] = useState(false)
  
  useEffect(() => {
    const updateSW = registerSW({
      onNeedRefresh() {
        setNeedRefresh(true)
      },
      onOfflineReady() {
        setOfflineReady(true)
        setTimeout(() => setOfflineReady(false), 3000)
      },
    })
  }, [])

  if (!needRefresh && !offlineReady) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      backgroundColor: '#333',
      color: 'white',
      padding: '12px 24px',
      borderRadius: '8px',
      display: 'flex',
      gap: '16px',
      alignItems: 'center',
      zIndex: 9999,
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
    }}>
      {needRefresh && (
        <>
          <span>🚀 New version available!</span>
          <button 
            onClick={() => window.location.reload()}
            style={{
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            Update Now
          </button>
        </>
      )}
      {offlineReady && (
        <span>✅ App ready to work offline</span>
      )}
    </div>
  )
}

export default UpdatePrompt