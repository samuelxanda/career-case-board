import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.tsx';
import { ListSkeleton } from './components/ui/Skeleton';

const root = createRoot(document.getElementById('root')!);

root.render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-dvh bg-cork-dark p-4"><ListSkeleton rows={4} /></div>}>
        <App />
      </Suspense>
    </BrowserRouter>
  </StrictMode>
);
