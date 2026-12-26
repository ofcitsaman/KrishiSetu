import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.js';
import { AuthProvider } from './contexts/AuthContext.js';
import { LanguageProvider } from './contexts/LanguageContext.js';
import { DemoProvider } from './contexts/DemoContext.js';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LanguageProvider>
      <AuthProvider>
        <DemoProvider>
          <App />
        </DemoProvider>
      </AuthProvider>
    </LanguageProvider>
  </React.StrictMode>
);
