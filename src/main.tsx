import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { routes } from '@/app/routes';
import { startMotion } from '@/lib/motion';
import '@/styles/site.css';
import '@/styles/engine.css';
import '@/styles/app.css';
import '@/styles/admin.css';
import '@/styles/pages/about.css';
import '@/styles/pages/admin-login.css';
import '@/styles/pages/article.css';
import '@/styles/pages/contact.css';
import '@/styles/pages/experts.css';
import '@/styles/pages/for-professionals.css';
import '@/styles/pages/home.css';
import '@/styles/pages/insights.css';
import '@/styles/pages/invoice.css';
import '@/styles/pages/legal.css';
import '@/styles/pages/login.css';
import '@/styles/pages/not-found.css';
import '@/styles/pages/pro-dashboard.css';
import '@/styles/pages/profession.css';
import '@/styles/pages/services.css';

const router = createBrowserRouter(routes);

function start() {
  const root = document.getElementById('root');
  if (!root) throw new Error('index.html has no #root element');
  /* The page's own class, written in at build time, is now set by usePage. */
  document.body.className = '';
  flushSync(() =>
    createRoot(root).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    ),
  );
  startMotion(document.body);
  document.documentElement.dataset.ready = '';
}

/*
 * The prerendered page stays on screen until the code for this address has loaded. Started from a
 * promise, not inside the callback: the router is still busy there and would lose a redirect.
 */
const loaded = new Promise<void>((resolve) => {
  if (router.state.initialized) resolve();
  else router.subscribe((state) => state.initialized && resolve());
});
void loaded.then(start);
