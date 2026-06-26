import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { DatasetProvider } from './data/useDataset';
import { CompareProvider } from './data/compare';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DatasetProvider>
      <CompareProvider>
        <RouterProvider router={router} />
      </CompareProvider>
    </DatasetProvider>
  </StrictMode>,
);
