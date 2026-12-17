import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/manrope/wght.css';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { CrashScreen } from './components/CrashScreen';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
    <Analytics />
  </StrictMode>,
);
