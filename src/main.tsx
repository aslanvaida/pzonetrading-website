import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Headline face, bundled so it works offline and needs no third-party font request.
import '@fontsource/bai-jamjuree/400.css';
import '@fontsource/bai-jamjuree/500.css';
import '@fontsource/bai-jamjuree/600.css';
import '@fontsource/bai-jamjuree/700.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
