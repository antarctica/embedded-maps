import './styles/index.css';
// Supports weights 100-900
import '@fontsource-variable/work-sans/index.css';

import { createRouter, RouterProvider } from '@tanstack/react-router';
import * as React from 'react';
import ReactDOM from 'react-dom/client';

import { setupTailwindVariants } from '@/lib/helpers/tailwind-utils';

// Import the generated route tree
import { routeTree } from './routeTree.gen';

// Create a new router instance
const router = createRouter({ routeTree, basepath: import.meta.env.VITE_BASE_PATH });

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('No root element found');
if (!rootElement.innerHTML) {
  setupTailwindVariants();
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>,
  );
}
