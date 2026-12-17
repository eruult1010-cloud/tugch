import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import './styles/fonts.css';
import './styles/index.css';
import { RouterProvider } from './lib/router';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user" honours the OS "reduce motion" setting for every animation */}
    <MotionConfig reducedMotion="user">
      <RouterProvider>
        <App />
      </RouterProvider>
    </MotionConfig>
  </StrictMode>,
);
