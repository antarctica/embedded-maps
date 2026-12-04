import './styles/index.css';
// Supports weights 100-900
import '@fontsource-variable/work-sans/index.css';

import { NuqsAdapter } from 'nuqs/adapters/react';
import * as React from 'react';
import { createRoot } from 'react-dom/client';

import { setupTailwindVariants } from '@/lib/helpers/tailwind-utils';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

setupTailwindVariants();

// The map and the ArcGIS SDK load in a separate chunk.
const { App } = await import('@/components/App/App');

createRoot(container).render(
  <React.StrictMode>
    <NuqsAdapter>
      <App />
    </NuqsAdapter>
  </React.StrictMode>,
);
