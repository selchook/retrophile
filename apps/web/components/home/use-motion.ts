'use client';

import { useEffect, useState } from 'react';

type Connection = { saveData?: boolean };

/**
 * May the hero move and load its heavier art? Not before the browser has answered (the server
 * renders the still page), and not with reduced motion or data saving on.
 */
export function useMotionAllowed(): boolean {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const { saveData } = (navigator as Navigator & { connection?: Connection }).connection ?? {};
      setAllowed(!reduced.matches && saveData !== true);
    };
    update();
    reduced.addEventListener('change', update);
    return () => reduced.removeEventListener('change', update);
  }, []);
  return allowed;
}

/** True once the page has loaded and the browser had a free moment. */
export function usePageSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => setSettled(true), 300);
    };
    if (document.readyState === 'complete') wait();
    else window.addEventListener('load', wait, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', wait);
    };
  }, []);
  return settled;
}
