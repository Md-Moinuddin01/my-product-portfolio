import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Restore SPA deep link after static host 404 fallback (e.g., GitHub Pages / S3)
const savedRedirect = sessionStorage.getItem('promisetrace_spa_redirect');
if (savedRedirect) {
  sessionStorage.removeItem('promisetrace_spa_redirect');
  if (savedRedirect !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(null, '', savedRedirect);
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
