import { useEffect, useLayoutEffect } from 'react';
import { PAGES, type PageConfig, type PageKey } from '@/config/pages';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Put classes on <body> while mounted. Page stylesheets are scoped to them (src/styles/pages). */
export function useBodyClass(className: string) {
  useIsoLayoutEffect(() => {
    const names = className.split(' ').filter(Boolean);
    document.body.classList.add(...names);
    return () => document.body.classList.remove(...names);
  }, [className]);
}

interface PageMeta {
  title: string;
  description?: string;
  noindex?: boolean;
}

function setMeta(name: string, content: string | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Document title and description. The same values are written into the HTML at build time (src/config/pages.ts). */
export function usePageMeta({ title, description, noindex }: PageMeta) {
  useEffect(() => {
    document.title = title;
    setMeta('description', description);
    setMeta('robots', noindex ? 'noindex' : undefined);
  }, [title, description, noindex]);
}

/** Everything a page needs outside its own markup: title, description and stylesheet scope. */
export function usePage(key: PageKey, title?: string) {
  const page: PageConfig = PAGES[key];
  useBodyClass(page.bodyClass);
  usePageMeta({ ...page, title: title ?? page.title });
}
