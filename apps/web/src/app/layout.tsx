import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, Plus_Jakarta_Sans, Red_Hat_Mono } from 'next/font/google';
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
    default: 'RutaVE by Kinetia — Todas las carreras y run clubs de Venezuela',
    template: '%s | RutaVE',
  },
  description:
    'Calendario neutral de carreras, trail, Hyrox, ciclismo, triatlón, natación y run clubs gratuitos en Venezuela. Filtra por ciudad, agenda y comparte por WhatsApp.',
  applicationName: 'RutaVE',
  authors: [{ name: 'Kinetia', url: 'https://kinetiacode.com' }],
  openGraph: { type: 'website', locale: 'es_VE', siteName: 'RutaVE' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#0D0F12',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-VE"
      data-theme="dark"
      className={`${jakarta.variable} ${instrument.variable} ${redHatMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg text-fg">{children}</body>
    </html>
  );
}
