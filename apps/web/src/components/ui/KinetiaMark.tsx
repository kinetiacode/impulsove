/**
 * Isotipo de Kinetia: una K cuya pata superior es una flecha (impulso) y la inferior es
 * violeta, sobre un icono azul marino. Mismo dibujo que el de kinetiacode.com.
 * Decorativo por defecto (el texto "Kinetia" lo acompaña); pasa `title` si va solo.
 */
export function KinetiaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="64" height="64" rx="16" fill="#0f1530" />
      <g transform="translate(-0.5 0)" fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <line x1="20" y1="32" x2="45" y2="49" stroke="#8b5cf6" />
        <line x1="20" y1="32" x2="45" y2="15" stroke="#3b82f6" />
        <polyline points="35,15 45,15 45,25" stroke="#3b82f6" />
        <line x1="20" y1="15" x2="20" y2="49" stroke="#ffffff" />
      </g>
    </svg>
  );
}
