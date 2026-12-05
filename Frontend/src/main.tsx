import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App.tsx';
import './index.css';
import './i18n'; // Initialize i18n
import { ThemeProvider } from './context/ThemeContext.tsx';
import 'react-toastify/dist/ReactToastify.css';
import { initPwaInstallCapture } from './lib/pwaInstall';

import ErrorBoundary from './components/common/ErrorBoundary';

// Capture `beforeinstallprompt` before React mounts — the browser fires it early.
initPwaInstallCapture();

// Create a client
const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);