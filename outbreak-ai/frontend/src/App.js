import React, { useState } from 'react';
import './index.css';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';

// Leaflet CSS and JS loaded via CDN
const leafletLoaded = (() => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(link);

  return new Promise(resolve => {
    if (window.L) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = resolve;
    document.head.appendChild(script);
  });
})();

export default function App() {
  const [page, setPage] = useState('landing');
  const [leafletReady, setLeafletReady] = useState(!!window.L);

  React.useEffect(() => {
    leafletLoaded.then(() => setLeafletReady(true));
  }, []);

  if (page === 'landing') return <Landing onEnter={() => setPage('dashboard')} />;
  if (!leafletReady) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'DM Sans' }}>
      <div style={{ color: '#9b9690', fontSize: 14 }}>Loading map libraries…</div>
    </div>
  );
  return <Dashboard onBack={() => setPage('landing')} />;
}
