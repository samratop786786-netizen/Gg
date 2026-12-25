import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Force clear any stale service workers or browser caches so changes like UPI ID reflect immediately
if (typeof window !== 'undefined') {
  const CURRENT_APP_BUILD = 'wz_build_ffccsho_ptaxis_v6';
  const storedBuild = localStorage.getItem('wz_app_build');
  if (storedBuild !== CURRENT_APP_BUILD) {
    localStorage.setItem('wz_app_build', CURRENT_APP_BUILD);
    if ('caches' in window) {
      caches.keys().then((keys) => {
        keys.forEach((key) => caches.delete(key));
      }).catch(() => {});
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      }).catch(() => {});
    }
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.update().catch(() => {}));
    }).catch(() => {});

    // Automatically reload app when service worker updates to newer version
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      window.location.reload();
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
