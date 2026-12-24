const media = (query: string) => typeof window !== 'undefined' && window.matchMedia(query).matches;

export const REDUCED_MOTION = media('(prefers-reduced-motion: reduce)');
export const FINE_POINTER = media('(hover: hover) and (pointer: fine)');
export const isSmallScreen = () => window.innerWidth < 760;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const isBody = (...classes: string[]) => classes.some((c) => document.body.classList.contains(c));
