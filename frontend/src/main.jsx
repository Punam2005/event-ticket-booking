import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { createDefaultServices } from './api/services';
import { AuthProvider } from './context/AuthContext';
import { ServicesProvider } from './context/ServicesContext';
import { ToastProvider } from './context/ToastContext';
import { session } from './lib/session';
import './index.css';

// An expired token anywhere sends the user back to log in.
const services = createDefaultServices({
  onUnauthorized: () => {
    if (session.getToken()) {
      session.clear();
      window.location.assign('/login');
    }
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ServicesProvider services={services}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ServicesProvider>
  </StrictMode>,
);
