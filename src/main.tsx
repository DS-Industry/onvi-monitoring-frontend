import React from 'react';
import ReactDOM from 'react-dom/client';
import { unstableSetRender } from 'antd';
import App from './App.tsx';
import './index.css';
import './config/i18n/index.ts';
import './config/dayjs';
import './styles/components.css';

// antd v5 renders static message/notification/Modal.confirm through the legacy
// ReactDOM.render, which React 19 removed; without this they silently show nothing.
unstableSetRender((node, container) => {
  const root = ReactDOM.createRoot(container);
  root.render(node);
  return async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    root.unmount();
  };
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/firebase-messaging-sw.js')
    .catch(err => {
      console.error('Service Worker registration failed:', err);
    });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
