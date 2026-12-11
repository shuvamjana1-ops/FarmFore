import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { I18nProvider } from './hooks/useI18n.tsx';
import { initAmplify } from './services/amplifyConfig.ts';
import './index.css';

// Configure AWS Amplify Gen 2 Auth & Data when amplify_outputs.json or public Amplify env vars are present
initAmplify();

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
