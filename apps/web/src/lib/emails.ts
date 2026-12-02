import { SPORT_LIST } from '@impulsove/shared';

/**
 * Correo de bienvenida de la lista de espera. HTML con tablas y estilos en línea (lo único que
 * funciona igual en Gmail, Outlook y Apple Mail), sin imágenes externas: la marca se dibuja con texto.
 */

const C = {
  bg: '#0D0F12',
  card: '#171A1F',
  elevated: '#20242B',
  line: '#2A2F38',
  text: '#F4F5F7',
  muted: '#9AA3B2',
  primary: '#FF5A1F',
  lime: '#C8F135',
} as const;

const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'SFMono-Regular', Menlo, Consolas, monospace";

export type DeviceLabel = 'iPhone' | 'Android';

export interface WelcomeEmail {
  subject: string;
  html: string;
  text: string;
}

function chips(): string {
  return SPORT_LIST.filter((s) => s.slug !== 'run-clubs' && s.slug !== 'otros')
    .map(
      (s) =>
        `<span style="display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border-radius:999px;border:1px solid ${C.line};background:${C.elevated};font:700 12px ${FONT};color:${C.text};"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${s.color};margin-right:7px;"></span>${s.name.split(' / ')[0]}</span>`,
    )
    .join('');
}

function benefit(title: string, body: string): string {
  return `<tr><td style="padding:0 0 16px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr>
      <td width="8" style="background:${C.primary};border-radius:4px;">&nbsp;</td>
      <td style="padding:2px 0 2px 14px;">
        <div style="font:700 15px ${FONT};color:${C.text};">${title}</div>
        <div style="padding-top:3px;font:400 14px/1.5 ${FONT};color:${C.muted};">${body}</div>
      </td>
    </tr></table>
  </td></tr>`;
}

export function welcomeEmail(device: DeviceLabel, siteUrl: string): WelcomeEmail {
  const base = siteUrl.replace(/\/+$/, '');
  const subject = 'Estás en la lista de Impulso VE 🏃';
  const preheader = `Te avisaremos apenas esté disponible para ${device}.`;

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.bg};">${preheader}</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="${C.bg}" style="background:${C.bg};"><tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;">

    <tr><td style="padding:0 4px 20px 4px;">
      <span style="font:800 26px ${FONT};letter-spacing:-0.5px;color:${C.text};">impulso</span>
      <span style="display:inline-block;margin-left:6px;padding:3px 8px;border-radius:7px;background:${C.primary};font:800 12px ${FONT};color:${C.bg};vertical-align:4px;">VE</span>
      <span style="margin-left:8px;font:400 11px ${MONO};color:${C.muted};vertical-align:4px;">by Kinetia</span>
    </td></tr>

    <tr><td bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:20px;border-top:3px solid ${C.primary};padding:32px 28px;">
      <div style="font:400 12px ${MONO};letter-spacing:1.5px;text-transform:uppercase;color:${C.primary};">Lista de espera</div>
      <h1 style="margin:10px 0 14px 0;font:800 30px/1.15 ${FONT};letter-spacing:-0.8px;color:${C.text};">¡Ya estás dentro!</h1>
      <p style="margin:0 0 24px 0;font:400 16px/1.6 ${FONT};color:${C.muted};">Gracias por unirte. Te avisaremos <strong style="color:${C.text};">apenas Impulso VE esté disponible para ${device}</strong>: todos los eventos deportivos de Venezuela, en una sola app.</p>

      <div style="padding:0 0 4px 0;">${chips()}</div>
      <div style="font:400 12px ${FONT};color:${C.muted};padding:0 0 26px 0;">…y más deportes, de todos los organizadores.</div>

      <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
        ${benefit('Un calendario neutral', 'Todos los organizadores, ordenados por fecha. Sin depender del algoritmo.')}
        ${benefit('Alertas de tu ciudad', 'Te avisamos cuando abren inscripciones de los deportes que te importan.')}
        ${benefit('Listo para WhatsApp', 'Comparte cada evento con tu grupo en un toque.')}
      </table>

      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr>
        <td bgcolor="${C.primary}" style="background:${C.primary};border-radius:999px;">
          <a href="${base}" style="display:inline-block;padding:14px 26px;font:800 15px ${FONT};color:${C.bg};text-decoration:none;">Ver próximos eventos &rarr;</a>
        </td>
      </tr></table>

      <p style="margin:26px 0 0 0;font:400 13px/1.6 ${FONT};color:${C.muted};">Mientras tanto, <strong style="color:${C.lime};">comparte las fichas de eventos</strong> con tu grupo de WhatsApp.</p>
    </td></tr>

    <tr><td style="padding:22px 8px 0 8px;" align="center">
      <p style="margin:0 0 6px 0;font:400 12px/1.6 ${FONT};color:${C.muted};">Recibes este correo porque te registraste en la lista de espera de Impulso VE.<br>Solo te escribiremos para el lanzamiento. Sin spam.</p>
      <p style="margin:0;font:400 12px ${FONT};color:${C.muted};"><a href="${base}/privacidad" style="color:${C.muted};text-decoration:underline;">Privacidad</a> &nbsp;·&nbsp; Diseñado y desarrollado por <a href="https://kinetiacode.com" style="color:${C.muted};text-decoration:underline;">Kinetia</a></p>
    </td></tr>

  </table>
</td></tr></table>
</body></html>`;

  const text = `¡Ya estás dentro!

Gracias por unirte. Te avisaremos apenas Impulso VE esté disponible para ${device}: todos los eventos deportivos de Venezuela, en una sola app.

- Un calendario neutral: todos los organizadores, ordenados por fecha.
- Alertas de tu ciudad: te avisamos cuando abren inscripciones.
- Listo para WhatsApp: comparte cada evento con tu grupo.

Mientras tanto, mira los próximos eventos: ${base}

— Impulso VE by Kinetia
Privacidad: ${base}/privacidad`;

  return { subject, html, text };
}
