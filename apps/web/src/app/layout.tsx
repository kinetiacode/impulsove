import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, Plus_Jakarta_Sans, Red_Hat_Mono } from 'next/font/google';
import { ThemeScript } from '@/components/site/ThemeScript';
import { siteUrl } from '@/lib/env';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  display: 'swap',
});

const instrument = Instrument_Sans({
  variable: '--font-instrument',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  variable: '--font-redhat-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'Impulso VE by Kinetia — Todos los eventos deportivos de Venezuela',
    template: '%s | Impulso VE',
  },
  description:
    'Calendario neutral de eventos deportivos en Venezuela: running, trail, funcional, ciclismo, triatlón, natación, run clubs gratuitos y más. Filtra por ciudad, agenda y comparte por WhatsApp.',
  applicationName: 'Impulso VE',
  authors: [{ name: 'Kinetia', url: 'https://kinetiacode.com' }],
  openGraph: { type: 'website', locale: 'es_VE', siteName: 'Impulso VE' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0D0F12' },
    { media: '(prefers-color-scheme: light)', color: '#F6F5F3' },
  ],
  colorScheme: 'dark light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-VE"
      data-theme="dark"
      // ThemeScript cambia data-theme antes de hidratar (elección guardada o tema del sistema).
      suppressHydrationWarning
      className={`${jakarta.variable} ${instrument.variable} ${redHatMono.variable} h-full antialiased`}
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full bg-bg text-fg">{children}</body>
    </html>
  );
}
