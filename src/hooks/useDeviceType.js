import { useEffect, useState } from 'react';

export function useDeviceType() {
  const [info, setInfo] = useState(() => getDeviceSnapshot());

  useEffect(() => {
    const onResize = () => setInfo(getDeviceSnapshot());
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');

    window.addEventListener('resize', onResize, { passive: true });
    reducedQuery.addEventListener?.('change', onResize);
    coarseQuery.addEventListener?.('change', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      reducedQuery.removeEventListener?.('change', onResize);
      coarseQuery.removeEventListener?.('change', onResize);
    };
  }, []);

  return info;
}

function getDeviceSnapshot() {
  if (typeof window === 'undefined') {
    return {
      isMobileViewport: false,
      isCoarsePointer: false,
      isIOS: false,
      prefersReducedMotion: false,
      viewportWidth: 1280,
    };
  }
  const width = window.innerWidth;
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  return {
    isMobileViewport: width <= 768,
    isCoarsePointer,
    isIOS,
    prefersReducedMotion,
    viewportWidth: width,
  };
}
