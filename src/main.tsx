import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/common/ErrorBoundary'

const rootElement = document.getElementById('root');

if (rootElement) {
  try {
    createRoot(rootElement).render(
      <StrictMode>
        <ErrorBoundary fallbackTitle="Level Up Life OS could not load properly">
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
    (window as unknown as { __REACT_MOUNTED__?: boolean }).__REACT_MOUNTED__ = true;
    try {
      sessionStorage.removeItem('levelup_chunk_reloaded');
    } catch {
      // Ignore private mode restriction
    }
  } catch (err) {
    console.error('Fatal initialization error:', err);
  }
}
