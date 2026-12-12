import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ToastProvider } from './components/Toast';
import { GameProvider } from './state/GameContext';
import { AuthProvider } from './state/AuthContext';
import '@fontsource/ibm-plex-sans-thai/700.css';
import './index.css';
import './art.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element not found');

createRoot(container).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <GameProvider>
          <App />
        </GameProvider>
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
);
