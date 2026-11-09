import React from 'react';
import ReactDOM from 'react-dom/client';
import '@/core/utils/i18n';
import '@/index.css';
import { App } from '@/app/App';

const container = document.getElementById('root');
if (!container) throw new Error('BuzMag root container is missing');

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
