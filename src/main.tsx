import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ApplicationRoot } from '@composition/ApplicationRoot';

import '@presentation/styles/global.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Application initialization failed: root element not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <ApplicationRoot />
  </StrictMode>,
);
