import { redirect, type LoaderFunctionArgs, type RouteObject } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { RequireSession } from '@/components/layout/RequireSession';
import { GUIDES } from '@/data/insights';
import { ROLES, PROFESSIONS } from '@/data/professions';
import { RootLayout } from './RootLayout';
import { RouteError } from './RouteError';

/** /article?a=<slug>, the address of guides on the first version of the site. */
function oldArticleLink({ request }: LoaderFunctionArgs) {
  const slug = new URL(request.url).searchParams.get('a');
  return redirect(GUIDES.some((g) => g.slug === slug) ? `/articles/${slug}` : '/insights');
}

/** /experts.html -> /experts. The host does this too; it is here for local use. */
function dropHtmlExtension({ request }: LoaderFunctionArgs) {
  const { pathname, search } = new URL(request.url);
  if (!pathname.endsWith('.html')) return null;
  return redirect(pathname.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '') + search);
}

const legalPage = (policy: 'terms' | 'privacy' | 'refund'): RouteObject => ({
  path: policy,
  lazy: async () => {
    const { LegalPage } = await import('@/pages/legal/LegalPage');
    return { Component: () => <LegalPage key={policy} policy={policy} /> };
  },
});

/** Every address on the site. Each page is its own bundle, loaded when first visited. */
export const routes: RouteObject[] = [
  {
    Component: RootLayout,
    ErrorBoundary: RouteError,
    children: [
      {
        Component: PublicLayout,
        children: [
          { index: true, lazy: () => import('@/pages/home/HomePage') },
          { path: 'experts', lazy: () => import('@/pages/experts/ExpertsPage') },
          ...ROLES.map((role): RouteObject => ({
            path: PROFESSIONS[role].path.slice(1),
            lazy: async () => {
              const { ProfessionPage } = await import('@/pages/profession/ProfessionPage');
              return { Component: () => <ProfessionPage key={role} role={role} /> };
            },
          })),
          { path: 'services', lazy: () => import('@/pages/services/ServicesPage') },
          { path: 'insights', lazy: () => import('@/pages/insights/InsightsPage') },
          { path: 'articles/:slug', lazy: () => import('@/pages/insights/ArticlePage') },
          { path: 'about', lazy: () => import('@/pages/company/AboutPage') },
          { path: 'contact', lazy: () => import('@/pages/company/ContactPage') },
          { path: 'for-professionals', lazy: () => import('@/pages/company/ForProfessionalsPage') },
          legalPage('terms'),
          legalPage('privacy'),
          legalPage('refund'),
          { path: 'article', loader: oldArticleLink },
          { path: '*', loader: dropHtmlExtension, lazy: () => import('@/pages/company/NotFoundPage') },
        ],
      },
      { path: 'login', lazy: () => import('@/pages/auth/LoginPage') },
      { path: 'invoice', lazy: () => import('@/pages/account/InvoicePage') },
      {
        path: 'account',
        element: <RequireSession role="client" />,
        children: [
          {
            lazy: () => import('@/pages/account/AccountLayout'),
            children: [
              { index: true, lazy: () => import('@/pages/account/ConsultationsPage') },
              { path: 'invoices', lazy: () => import('@/pages/account/InvoicesPage') },
              { path: 'profile', lazy: () => import('@/pages/account/ProfilePage') },
            ],
          },
        ],
      },
      {
        path: 'pro-dashboard',
        element: <RequireSession role="pro" />,
        children: [
          {
            lazy: () => import('@/pages/pro/ProLayout'),
            children: [
              { index: true, lazy: () => import('@/pages/pro/AppointmentsPage') },
              { path: 'schedule', lazy: () => import('@/pages/pro/SchedulePage') },
              { path: 'profile', lazy: () => import('@/pages/pro/ProfilePage') },
            ],
          },
        ],
      },
      { path: 'admin/login', lazy: () => import('@/pages/admin/AdminLoginPage') },
      {
        path: 'admin',
        lazy: () => import('@/pages/admin/AdminLayout'),
        children: [
          { index: true, lazy: () => import('@/pages/admin/OverviewPage') },
          { path: 'appointments', lazy: () => import('@/pages/admin/AppointmentsPage') },
          { path: 'professionals/:tab?', lazy: () => import('@/pages/admin/ProfessionalsPage') },
          { path: 'clients', lazy: () => import('@/pages/admin/ClientsPage') },
          { path: 'insights', lazy: () => import('@/pages/admin/InsightsPage') },
          { path: 'insights/:id', lazy: () => import('@/pages/admin/PostEditorPage') },
          { path: 'services', lazy: () => import('@/pages/admin/ServicesPage') },
          { path: 'inbox/:tab?', lazy: () => import('@/pages/admin/InboxPage') },
          { path: 'payments', lazy: () => import('@/pages/admin/PaymentsPage') },
          { path: 'settings', lazy: () => import('@/pages/admin/SettingsPage') },
          { path: 'activity', lazy: () => import('@/pages/admin/ActivityPage') },
        ],
      },
    ],
  },
];
