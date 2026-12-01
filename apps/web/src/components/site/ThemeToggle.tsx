'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

export const THEME_STORAGE_KEY = 'rv-theme';

type Theme = 'light' | 'dark';

/** El tema vive en `<html data-theme>` (lo fija ThemeScript antes del primer render). */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const getSnapshot = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
const getServerSnapshot = (): Theme => 'dark';

/** Alterna claro/oscuro y recuerda la elección en el dispositivo (sin cuenta, sin servidor). */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  function toggle() {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Modo privado / almacenamiento bloqueado: el cambio sigue valiendo para esta visita.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={next === 'light' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={next === 'light' ? 'Modo claro' : 'Modo oscuro'}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-strong text-fg transition-colors hover:border-fg/40 hover:bg-fg/[0.05] ${className ?? ''}`}
    >
      {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </button>
  );
}
