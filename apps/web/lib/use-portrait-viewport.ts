'use client';

import { useSyncExternalStore } from 'react';

// Whether the viewport is upright (taller than wide), following every rotation. The phone
// landscape mode (slice 5.69) shows its rotate hint while this is true. The server render says
// "not upright", so nothing covers the stage before hydration.

const QUERY = '(orientation: portrait)';

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function snapshot(): boolean {
  return window.matchMedia?.(QUERY).matches ?? false;
}

export function usePortraitViewport(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
