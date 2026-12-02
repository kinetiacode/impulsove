'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Container } from '@/components/ui';
import { ThemeToggle } from './ThemeToggle';

const LINKS = [
  { href: '/#como-funciona', label: 'Cómo funciona' },
  { href: '/#proximos', label: 'Próximos eventos' },
  { href: '/#publicar', label: 'Publica tu evento' },
] as const;

/** Menú del encabezado para teléfono y tablet (el de escritorio aparece desde 1024 px). */
export function MobileNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-movil"
        aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-strong text-fg transition-colors hover:bg-fg/[0.05]"
      >
        {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
      </button>
      {open ? (
        <nav id="menu-movil" aria-label="Principal" className="absolute inset-x-0 top-full border-b border-outline bg-bg shadow-2xl">
          <Container className="py-2">
            <ul>
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center font-display text-base font-semibold transition-colors hover:text-primary"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="flex min-h-12 items-center justify-between border-t border-outline/60 sm:hidden">
                <span className="font-display text-base font-semibold">Tema</span>
                <ThemeToggle />
              </li>
            </ul>
          </Container>
        </nav>
      ) : null}
    </div>
  );
}
