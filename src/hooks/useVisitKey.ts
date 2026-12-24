import { useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/**
 * Changes when the visitor navigates to the page (again), but not when the page updates its own URL.
 * Used as a React key, so a menu link to the same page starts it afresh.
 */
export function useVisitKey(): string {
  const { key } = useLocation();
  const type = useNavigationType();
  const [visit, setVisit] = useState(key);
  if (type !== 'REPLACE' && key !== visit) setVisit(key);
  return visit;
}
