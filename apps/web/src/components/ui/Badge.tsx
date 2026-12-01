import { getSport, hexToRgba } from '@impulsove/shared';
import { Flame } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface BadgeProps {
  children: ReactNode;
  color: string;
  appearance?: 'tint' | 'solid' | 'glass';
  textColor?: string;
  icon?: ReactNode;
  mono?: boolean;
  className?: string;
}

export function Badge({ children, color, appearance = 'tint', textColor, icon, mono, className }: BadgeProps) {
  const style: CSSProperties =
    appearance === 'solid'
      ? { backgroundColor: color, borderColor: color, color: textColor ?? '#0D0F12' }
      : appearance === 'glass'
        ? { backgroundColor: 'rgba(13,15,18,0.62)', borderColor: 'rgba(255,255,255,0.12)', color: textColor ?? '#F5F6F7' }
        : { backgroundColor: hexToRgba(color, 0.14), borderColor: hexToRgba(color, 0.28), color: textColor ?? color };
  return (
    <span
      style={style}
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-md border px-2 leading-none backdrop-blur-sm',
        mono ? 'font-mono text-xs font-medium tabular' : 'font-display text-[11px] font-bold tracking-[0.06em] uppercase',
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function SportBadge({ slug, appearance = 'tint' }: { slug: string; appearance?: BadgeProps['appearance'] }) {
  const s = getSport(slug);
  return (
    <Badge color={s.color} appearance={appearance} textColor={appearance === 'solid' ? s.onColor : undefined}>
      {s.badge}
    </Badge>
  );
}

export function FreeBadge() {
  return (
    <Badge color="#C8F135" appearance="solid">
      GRATIS
    </Badge>
  );
}

export function FeaturedBadge() {
  return (
    <Badge color="#FFB020" appearance="solid" icon={<Flame size={12} strokeWidth={2.5} aria-hidden />}>
      DESTACADO
    </Badge>
  );
}

export function CountdownBadge({ label, appearance = 'tint' }: { label: string; appearance?: BadgeProps['appearance'] }) {
  const urgent = label === 'Hoy' || label === 'Mañana';
  return (
    <Badge mono color={urgent ? '#FFB020' : '#FF5A1F'} appearance={appearance} textColor={appearance === 'glass' ? (urgent ? '#FFB020' : '#FF8559') : undefined}>
      {label}
    </Badge>
  );
}
