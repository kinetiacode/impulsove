'use client';

import { useSyncExternalStore } from 'react';

/**
 * Reloj compartido que hace tick cada segundo, solo en el cliente.
 * En el servidor / prerender devuelve `null` (Cache Components no permite leer la hora ahí),
 * y todos los contadores de la página comparten un único setInterval.
 */
let current = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => current || null;
const getServerSnapshot = () => null;

export function useNow(): Date | null {
  const ms = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return ms ? new Date(ms) : null;
}
