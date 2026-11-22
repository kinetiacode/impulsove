import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'whatsapp' | 'surface';
export type ButtonSize = 'md' | 'lg';

const base =
  'group inline-flex items-center justify-center gap-2 rounded-full font-display font-bold whitespace-nowrap select-none ' +
  'transition-[transform,background-color,box-shadow,border-color] duration-150 ease-out active:scale-[0.97] ' +
  'disabled:pointer-events-none disabled:opacity-45 border';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary border-primary shadow-[0_8px_28px_-8px_var(--rv-primary)] hover:shadow-[0_10px_36px_-6px_var(--rv-primary)] hover:brightness-110',
  secondary: 'bg-secondary text-on-secondary border-secondary hover:brightness-105',
  whatsapp: 'bg-whatsapp text-[#0D0F12] border-whatsapp hover:brightness-105',
  surface: 'bg-elevated text-fg border-hairline hover:border-outline-strong',
  outline: 'bg-transparent text-fg border-outline-strong hover:border-fg/40 hover:bg-white/[0.03]',
  ghost: 'bg-transparent text-primary border-transparent hover:bg-primary/10',
};

const sizes: Record<ButtonSize, string> = {
  md: 'h-10 px-4 text-[13px]',
  lg: 'h-[54px] px-6 text-sm',
};

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'lg', className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Button({
  variant,
  size,
  icon,
  trailingIcon,
  children,
  className,
  ...rest
}: CommonProps & Omit<ComponentProps<'button'>, 'children' | 'className'>) {
  return (
    <button className={buttonClasses(variant, size, className)} {...rest}>
      {icon}
      {children}
      {trailingIcon ? <span className="transition-transform group-hover:translate-x-0.5">{trailingIcon}</span> : null}
    </button>
  );
}

/** Enlace con apariencia de botón. URLs externas abren en pestaña nueva con rel seguro. */
export function ButtonLink({
  href,
  variant,
  size,
  icon,
  trailingIcon,
  children,
  className,
  ...rest
}: CommonProps & { href: string } & Omit<ComponentProps<'a'>, 'children' | 'className' | 'href'>) {
  const classes = buttonClasses(variant, size, className);
  const inner = (
    <>
      {icon}
      {children}
      {trailingIcon ? <span className="transition-transform group-hover:translate-x-0.5">{trailingIcon}</span> : null}
    </>
  );
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
        {inner}
      </a>
    );
  }
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- rutas internas dinámicas (typedRoutes)
    <Link href={href as any} className={classes} {...rest}>
      {inner}
    </Link>
  );
}
