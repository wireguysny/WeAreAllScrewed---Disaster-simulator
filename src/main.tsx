import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Clean up any stale dev-mode service worker registrations so dev reloads stay error-free
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      for (const reg of regs) {
        if (reg.active?.scriptURL.includes('dev-sw')) {
          void reg.unregister();
        }
      }
    })
    .catch(() => {
      // ignore SW access errors in sandboxed iframes
    });
}

createRoot(document.getElementById('root')!).render(<App />);
