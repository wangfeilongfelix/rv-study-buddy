import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Register offline-first Service Worker for iPad RV road trip
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
