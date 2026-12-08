import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

const SilkRoad = React.lazy(() => import('./silk-road/SilkRoad'))
const isSilkRoad = new URLSearchParams(window.location.search).has('ipek-yolu')
if (isSilkRoad) document.title = 'İpek Yolu Sahneleri'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isSilkRoad ? <React.Suspense fallback={<p role="status" className="bg-[#172320] p-6 text-white">İpek Yolu hazırlanıyor…</p>}><SilkRoad /></React.Suspense> : <App />}
  </React.StrictMode>,
)
