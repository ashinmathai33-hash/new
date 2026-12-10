import { useCallback, useEffect, useRef, useState } from 'react';
import { AppRoutePath, getRouteMeta, parseHashToRoute, resolveLegacyTabToRoute } from './routes';
import { registerAndroidBackHandler } from '../services/native/capacitorBridge';

const scrollPositions = new Map<string, number>();

export function useAppRoute() {
  const [route, setRoute] = useState<AppRoutePath>(() =>
    typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : '/today'
  );
  const historyStackRef = useRef<AppRoutePath[]>([]);
  const isBackRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/today');
    }

    const onHashChange = () => {
      const next = parseHashToRoute(window.location.hash);
      setRoute(next);
      if (isBackRef.current) {
        isBackRef.current = false;
        const savedY = scrollPositions.get(next) || 0;
        requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'auto' }));
      } else {
        requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: AppRoutePath | string, subTab?: string) => {
    const target = to.startsWith('/') ? parseHashToRoute(`#${to}`) : resolveLegacyTabToRoute(to, subTab);
    if (typeof window === 'undefined') {
      setRoute(target);
      return;
    }
    scrollPositions.set(route, window.scrollY || 0);
    if (target === route) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    historyStackRef.current.push(route);
    isBackRef.current = false;
    window.location.hash = `#${target}`;
  }, [route]);

  const back = useCallback(() => {
    const meta = getRouteMeta(route);
    if (typeof window !== 'undefined' && historyStackRef.current.length > 0) {
      historyStackRef.current.pop();
      isBackRef.current = true;
      window.history.back();
      return;
    }
    const fallback = meta.parent || '/today';
    isBackRef.current = true;
    if (typeof window !== 'undefined') {
      window.location.hash = `#${fallback}`;
    } else {
      setRoute(fallback);
    }
  }, [route]);

  useEffect(() => {
    let cleanup: () => void = () => {};
    registerAndroidBackHandler(
      () => back(),
      () => route !== '/today' || historyStackRef.current.length > 0
    ).then(fn => {
      cleanup = fn;
    });
    return () => cleanup();
  }, [back, route]);

  return {
    route,
    meta: getRouteMeta(route),
    navigate,
    back
  };
}
