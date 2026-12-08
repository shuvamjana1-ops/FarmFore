import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { I18nProvider } from './hooks/useI18n.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <I18nProvider>
      <ToastProvider>
        <App />
        <ToastContainer />
      </ToastProvider>
    </I18nProvider>
  </ErrorBoundary>
);
