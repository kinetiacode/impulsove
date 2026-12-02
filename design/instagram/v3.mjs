// Carrusel y reel del pitch. Uso: node design/instagram/v3.mjs [ruta/a/ffmpeg]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const fontUrl = (f) => pathToFileURL(fileURLToPath(new URL(`../../apps/web/src/assets/fonts/${f}`, import.meta.url))).href;

const mark = (s) => `<svg width="${s}" height="${s}" viewBox="-.5 1 64 64" fill="none" stroke-linecap="round"><path d="M30 22 23 29" stroke="#C8F135" stroke-opacity=".65" stroke-width="3"/><path d="M27 15 21 21" stroke="#C8F135" stroke-opacity=".38" stroke-width="3"/><path d="M26 35V51" stroke="#FF5A1F" stroke-width="9"/><circle cx="37" cy="17" r="6.5" fill="#C8F135"/></svg>`;

// Icono de la app en 3D: capas desplazadas que forman el canto.
const block = (size, style) => {
  const r = size * 0.24;
  const layers = Array.from({ length: 46 }, (_, i) => 46 - i)
    .map((i) => `<div class="abs" style="inset:0;border-radius:${r}px;background:${i > 22 ? '#8f2c08' : '#d9480f'};transform:translate(${i * 1.05}px,${i * 1.15}px)"></div>`).join('');
  return `<div class="abs block" style="width:${size}px;height:${size}px;${style}"><div class="abs" style="inset:0;border-radius:${r}px;transform:translate(40px,60px);box-shadow:0 30px 80px #000c"></div>${layers}
<div class="abs" style="inset:0;border-radius:${r}px;background:linear-gradient(150deg,#2a2f38,#0b0d10 70%);border:3px solid #ffffff3a;display:grid;place-items:center;overflow:hidden">
<div class="abs" style="left:-20%;right:-20%;top:-55%;height:100%;border-radius:50%;background:linear-gradient(#ffffff2e,#ffffff05)"></div>${mark(size * 0.86)}</div></div>`;
};

const icon = (type, bg) => `<span style="width:46px;height:46px;border-radius:50%;background:${bg};display:grid;place-items:center;flex:none"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0D0F12" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${
  { x: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 13 4 4L19 7"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>' }[type]}</svg></span>`;
const chip = (type, bg, label, style) => `<div class="abs chip" style="${style}">${icon(type, bg)}${label}</div>`;
const card = (badge, color, title, meta, style) => `<div class="card" style="${style}"><i style="background:${color};box-shadow:0 0 50px ${color}88">${badge}</i><div>${title}<small>${meta}</small></div></div>`;

const css = `
@font-face{font-family:J;src:url(${fontUrl('PlusJakartaSans_800ExtraBold.ttf')})}
@font-face{font-family:M;src:url(${fontUrl('RedHatMono_500Medium.ttf')})}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:J;color:#fff;
 background:radial-gradient(circle at 85% 20%,#ff5a1fa6,transparent 46%),radial-gradient(circle at 0% 72%,#c8f13530,transparent 40%),radial-gradient(circle at 60% 90%,#ff5a1f45,transparent 45%),linear-gradient(165deg,#1d120f,#0b0c0f 65%)}
body:before{content:'';position:absolute;inset:0;background-image:linear-gradient(#ffffff0d 2px,transparent 2px),linear-gradient(90deg,#ffffff0d 2px,transparent 2px);background-size:90px 90px;-webkit-mask-image:radial-gradient(circle at 50% 40%,#000,transparent 75%)}
.abs{position:absolute}
.logo{left:0;right:0;top:66px;display:flex;justify-content:center;align-items:center;gap:18px;font-size:34px}
.logo i{width:66px;height:66px;border-radius:18px;background:#171A1F;border:2px solid #ffffff22;display:grid;place-items:center}
h1{position:absolute;left:80px;top:196px;font-weight:400;font-size:92px;line-height:1.1;letter-spacing:-4px;z-index:5;text-shadow:0 10px 40px #0008}
h1 b{font-weight:400;color:#FF6A33}
.sub{position:absolute;left:82px;font-size:36px;line-height:1.4;color:#c3c8d0;z-index:5}
.chip{display:flex;align-items:center;gap:16px;padding:18px 32px 18px 20px;border-radius:99px;font-size:31px;background:linear-gradient(120deg,#3a3f4af2,#1c1f26f2);border:2px solid #ffffff2e;box-shadow:0 26px 50px #000a;z-index:6;white-space:nowrap}
.card{position:absolute;display:flex;align-items:center;gap:28px;padding:28px;border-radius:36px;background:linear-gradient(120deg,#2d313af5,#17191ff5);border:2px solid #ffffff26;box-shadow:0 34px 60px #000b;font-size:36px;line-height:1.25}
.card small{display:block;font:21px M;color:#aab0ba;margin-top:8px}
.card i{flex:none;width:104px;height:104px;border-radius:30px;display:grid;place-items:center;font-style:normal;font-size:38px;color:#0D0F12}
.phone{position:absolute;border-radius:80px;background:#050607;padding:14px;border:3px solid #555b66;box-shadow:0 60px 110px #000d,0 0 110px #ff5a1f55}
.screen{height:100%;border-radius:66px;overflow:hidden;position:relative;background:#101216}
.island{width:150px;height:40px;border-radius:99px;background:#000;margin:16px auto}
.story{margin:0 24px 20px;border-radius:30px;padding:24px;border:2px solid #ffffff1c;position:relative;overflow:hidden}
.mono{font:20px M;letter-spacing:2px}
.shade{position:absolute;left:0;right:0;bottom:0;height:210px;z-index:5;background:linear-gradient(transparent,#0b0c0f 72%)}
.foot{position:absolute;left:80px;right:80px;bottom:52px;display:flex;justify-content:space-between;align-items:center;z-index:8;font:26px M;color:#b4bac3}
.dots{display:flex;gap:16px}.dots i{width:14px;height:14px;border-radius:99px;background:#ffffff40}.dots i.on{width:52px;background:linear-gradient(90deg,#FF5A1F,#C8F135)}
.arrow{width:70px;height:70px;border-radius:50%;border:2px solid #ffffff44;background:#ffffff14;display:grid;place-items:center;color:#fff;font:36px J}
`;
const head = `<div class="abs logo"><i>${mark(54)}</i>impulso</div>`;
const foot = (n) => `<div class="shade"></div><div class="foot"><span>@tuimpulsoapp</span><div class="dots">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div><span class="arrow">→</span></div>`;

const story = (colors, tag, title, meta, extra = '') => `<div class="story" style="background:linear-gradient(135deg,${colors});${extra}">
<svg class="abs" style="right:-30px;top:-10px;opacity:.25" width="300" height="220" fill="none" stroke="#fff" stroke-width="3"><path d="M0 160C80 40 160 220 300 50M0 190C90 80 170 250 300 90M0 130C70 0 150 180 300 10"/></svg>
<div class="mono">${tag}</div><div style="font-size:46px;letter-spacing:-2px;margin:34px 0 8px">${title}</div><div class="mono" style="color:#ffffffcc">${meta}</div></div>`;

const slides = [
  `${head}
<h1>¿Cuántos eventos<br>te <b>perdiste</b><br>este año?</h1>
<div class="sub" style="top:588px">Carreras, torneos,<br>clases y rutas<br>que nadie te avisó.</div>
<div class="phone" style="right:46px;top:560px;width:470px;height:940px;transform:rotate(7deg)"><div class="screen"><div class="island"></div>
<div style="display:flex;gap:18px;padding:4px 26px 24px">${[1, 2, 3, 4].map(() => '<i style="width:78px;height:78px;border-radius:50%;background:#262a32;border:5px solid #FF5A1F"></i>').join('')}</div>
${story('#ff5a1f,#7a2305', 'CARRERA 10K', 'Fue ayer', 'PUBLICADO HACE 6 DÍAS', 'filter:saturate(.8)')}
${story('#2f9e5a,#0f3a22', 'RUTA DE MONTAÑA', 'Ya pasó', 'NO TE APARECIÓ', 'opacity:.7')}
${story('#6b7280,#262a32', 'TORNEO DE PÁDEL', 'Cerrado', 'TE ENTERASTE TARDE', 'opacity:.45')}</div></div>
<div class="abs chip" style="right:40px;top:520px;width:112px;height:112px;padding:0;justify-content:center;background:#FF4D4F;font-size:42px;box-shadow:0 0 60px #ff4d4faa;z-index:7">99+</div>
${chip('x', '#FF6B6D', 'Inscripciones cerradas', 'left:64px;top:830px;transform:rotate(-6deg)')}
${chip('x', '#FFB020', 'Te enteraste tarde', 'left:150px;top:975px;transform:rotate(4deg)')}
${chip('x', '#A3ABB6', '¿Cuándo fue eso?', 'left:80px;top:1118px;transform:rotate(-3deg)')}
${foot(1)}`,

  `${head}
<h1>Y no fue por<br>falta de ganas.<br><b>Nadie te avisó.</b></h1>
${card('10K', '#FF5A1F', 'Carrera en tu ciudad', 'TE ENTERASTE AL DÍA SIGUIENTE', 'left:70px;right:150px;top:640px;transform:rotate(-4deg)')}
${card('P', '#FFB020', 'Torneo de pádel', 'INSCRIPCIONES CERRADAS', 'left:150px;right:60px;top:820px;transform:rotate(3deg)')}
${card('Y', '#C8F135', 'Yoga en la plaza', 'NUNCA VISTE EL POST', 'left:90px;right:130px;top:1010px;transform:rotate(-2deg)')}
${chip('x', '#FF6B6D', '3 eventos perdidos', 'right:70px;top:565px;transform:rotate(6deg)')}
${foot(2)}`,

  `${head}
<h1>Hoy dependes<br>del <b>algoritmo</b><br>de Instagram.</h1>
<div class="sub" style="top:540px">Del post que te salió…<br>o del que nunca viste.</div>
${card('✓', '#FF5A1F', 'El post que te salió', 'HACE 3 DÍAS', 'left:80px;right:230px;top:760px;transform:rotate(-5deg)')}
${card('?', '#8b93a1', 'El que nunca viste', 'YA PASÓ', 'left:220px;right:80px;top:930px;transform:rotate(4deg);filter:blur(3px);opacity:.6')}
${card('?', '#8b93a1', 'Y este tampoco', 'YA PASÓ', 'left:120px;right:200px;top:1085px;transform:rotate(-2deg);filter:blur(7px);opacity:.4')}
${chip('x', '#A3ABB6', 'Y eso se acabó', 'right:60px;top:690px;transform:rotate(5deg)')}
${foot(3)}`,

  `${head}
<h1>Todo el deporte<br>de Venezuela<br><b>en un calendario.</b></h1>
${block(400, 'left:320px;top:700px;transform:rotate(-8deg)')}
${chip('ok', '#C8F135', 'Maratones', 'left:60px;top:640px;transform:rotate(-8deg)')}
${chip('ok', '#FFB020', 'Pádel', 'right:90px;top:620px;transform:rotate(7deg)')}
${chip('ok', '#FF6A33', 'Ciclismo', 'right:40px;top:910px;transform:rotate(-5deg)')}
${chip('ok', '#2DD4BF', 'Natación', 'left:50px;top:900px;transform:rotate(5deg)')}
${chip('ok', '#FF7A90', 'Yoga', 'left:140px;top:1150px;transform:rotate(-4deg)')}
${chip('ok', '#3DBE6A', 'Trail', 'right:150px;top:1160px;transform:rotate(5deg)')}
${foot(4)}`,

  `${head}
<h1>Ordenado<br><b>a tu manera.</b></h1>
<div class="sub" style="top:430px">Sin perseguir flyers.</div>
${card('01', '#FF5A1F', 'Por fecha', 'LO PRÓXIMO PRIMERO', 'left:80px;right:140px;top:540px;transform:rotate(-2deg)')}
${card('02', '#FF7A3F', 'Por ciudad', 'LO QUE TE QUEDA CERCA', 'left:140px;right:80px;top:712px;transform:rotate(2deg)')}
${card('03', '#FFB020', 'Por deporte', 'SOLO LO QUE TE MUEVE', 'left:80px;right:140px;top:884px;transform:rotate(-2deg)')}
${card('04', '#C8F135', 'Con alertas', 'CUANDO ABREN INSCRIPCIONES', 'left:140px;right:80px;top:1056px;transform:rotate(2deg)')}
${foot(5)}`,

  `${head}
<h1>Con impulso,<br><b>el deporte<br>te encuentra.</b></h1>
<div class="sub" style="top:560px">Muy pronto.<br>Lista de espera<br>en la bio.</div>
${block(300, 'left:96px;top:820px;transform:rotate(-9deg);z-index:4')}
<div class="phone" style="right:52px;top:660px;width:480px;height:960px;transform:rotate(-5deg)"><div class="screen"><div class="island"></div>
<div style="font-size:38px;padding:6px 30px 22px">Próximos</div>
${story('#ff5a1f,#8a2a06', 'RUNNING · SÁB', '10K Nocturna', 'CARACAS · 5K / 10K')}
${story('#2f9e5a,#10442a', 'TRAIL · DOM', 'Reto de montaña', 'MÉRIDA · 12K / 21K')}
${story('#7d9a16,#2b3606', 'RUN CLUB · MAR', 'Entreno en grupo', 'VALENCIA · GRATIS')}</div></div>
${chip('bell', '#FFB020', 'Abrieron inscripciones', 'right:30px;top:600px;transform:rotate(4deg)')}
${chip('ok', '#C8F135', 'Agendado', 'left:150px;top:742px;transform:rotate(-6deg)')}
${chip('ok', '#25D366', 'Enviado por WhatsApp', 'left:250px;top:1160px;transform:rotate(3deg)')}
${foot(6)}`,
];

// ---- Resto del perfil: node design/instagram/v3.mjs resto ----
const simpleFoot = (n, total) => `<div class="shade"></div><div class="foot"><span>@tuimpulsoapp</span>${total
  ? `<div class="dots">${Array.from({ length: total }, (_, i) => `<i class="${i + 1 === n ? 'on' : ''}"></i>`).join('')}</div><span class="arrow">→</span>`
  : '<span>impulso.kinetiacode.com</span>'}</div>`;
const title = (html) => `${head}<h1>${html}</h1>`;
const sub = (top, html) => `<div class="sub" style="top:${top}px">${html}</div>`;
const rows = (list, top = 640) => list.map(([badge, color, name, meta], i) =>
  card(badge, color, name, meta, `left:${i % 2 ? 140 : 80}px;right:${i % 2 ? 80 : 140}px;top:${top + i * 172}px;transform:rotate(${i % 2 ? 2 : -2}deg)`)).join('');

const extras = {
  'como-funciona/01': `${title('Cómo funciona<br><b>impulso.</b>')}${sub(430, 'Tres pasos y a moverte.')}
${block(420, 'left:300px;top:650px;transform:rotate(-8deg)')}
${chip('ok', '#C8F135', 'Filtra', 'left:80px;top:620px;transform:rotate(-7deg)')}
${chip('bell', '#FFB020', 'Agenda', 'right:70px;top:880px;transform:rotate(6deg)')}
${chip('ok', '#25D366', 'Comparte', 'left:110px;top:1110px;transform:rotate(-4deg)')}${simpleFoot(1, 4)}`,
  'como-funciona/02': `${title('Filtra<br><b>lo tuyo.</b>')}${sub(430, 'Sin crear cuenta.')}
${rows([['1', '#FF5A1F', 'Tu ciudad', 'LO QUE TE QUEDA CERCA'], ['2', '#FFB020', 'Tu deporte', 'RUNNING, TRAIL, CICLISMO Y MÁS'], ['3', '#C8F135', 'Gratis', 'EVENTOS SIN COSTO']])}${simpleFoot(2, 4)}`,
  'como-funciona/03': `${title('Agéndalo<br><b>y compártelo.</b>')}${sub(430, 'Que nadie del grupo<br>se quede por fuera.')}
${card('10K', '#FF5A1F', '10K Nocturna', 'EVENTO DE EJEMPLO · SÁB · CARACAS', 'left:90px;right:90px;top:680px;transform:rotate(-3deg)')}
${chip('ok', '#C8F135', 'Guardado en tu calendario', 'left:90px;top:900px;transform:rotate(3deg)')}
${chip('bell', '#FFB020', 'Cuenta regresiva activa', 'right:90px;top:1015px;transform:rotate(-4deg)')}
${chip('ok', '#25D366', 'Enviado por WhatsApp', 'left:160px;top:1135px;transform:rotate(2deg)')}${simpleFoot(3, 4)}`,
  'como-funciona/04': `${title('Inscríbete<br>en el sitio<br><b>oficial.</b>')}${sub(540, 'Te llevamos directo<br>al organizador.')}
${block(360, 'left:600px;top:740px;transform:rotate(8deg)')}
${chip('ok', '#C8F135', 'Enlace oficial', 'left:80px;top:850px;transform:rotate(-6deg)')}
${chip('ok', '#FFB020', 'Última verificación visible', 'left:80px;top:1110px;transform:rotate(3deg)')}${simpleFoot(4, 4)}`,
  'organizadores': `${title('¿Organizas<br>eventos?<br><b style="color:#FFB020">Publícalos gratis.</b>')}
${rows([['↗', '#FFB020', 'Enlazamos a tu inscripción', 'TU PLATAFORMA, TUS CUPOS'], ['+', '#FFB020', 'Llega a más deportistas', 'POR FECHA, CIUDAD Y DEPORTE'], ['✓', '#FFB020', 'Mide el interés', 'CLICS, GUARDADOS Y COMPARTIDOS']], 640)}${simpleFoot()}`,
};

// Portadas de destacadas: esfera brillante centrada (Instagram recorta un círculo).
const line = (d) => `<svg width="230" height="230" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const covers = {
  'agenda': line('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/>'),
  'gratis': line('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>'),
  'run-clubs': line('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.2.7 3.5 2.6 3.5 5.5"/>'),
  'organizadores': line('<path d="M4 10v4l11 5V5zM15 9a3 3 0 0 1 0 6M7 15v4a2 2 0 0 0 4 0v-2"/>'),
  'la-app': mark(330),
};
const cover = (glyph) => `<style>body{height:1920px}</style><div class="abs" style="left:240px;top:660px;width:600px;height:600px;border-radius:50%;border:3px solid #ff7a3f40;box-shadow:0 0 160px #ff5a1f66"></div>
<div class="abs" style="left:290px;top:710px;width:500px;height:500px;border-radius:50%;background:linear-gradient(145deg,#ff8a4f,#d9440c 55%,#8f2704);box-shadow:0 50px 90px #000b,inset 0 -18px 40px #0005;display:grid;place-items:center;overflow:hidden">
<div class="abs" style="left:40px;right:40px;top:14px;height:210px;border-radius:50%;background:linear-gradient(#ffffff55,#ffffff00)"></div>
<div style="position:relative;width:340px;height:340px;border-radius:50%;background:${glyph.includes('#FF5A1F') ? '#101216' : 'transparent'};display:grid;place-items:center">${glyph}</div></div>`;

// ---- Reel de datos: node design/instagram/v3.mjs datos <ffmpeg> ----
const big = (text, style) => `<div class="abs block" style="left:0;right:0;text-align:center;line-height:1;letter-spacing:-12px;color:#C8F135;text-shadow:0 0 110px #c8f13566;${style}">${text}</div>`;
const source = (text) => `<div class="abs sub" style="left:80px;right:80px;top:1270px;font:22px M;color:#8d949e">${text}</div>`;
const LEE = 'FUENTE: LEE ET AL., JACC, 2014 · 55.137 ADULTOS<br>ESTUDIO OBSERVACIONAL';
const dataScenes = [
  `${head}<h1>¿Y si bastaran<br><b>5 minutos</b><br>para empezar?</h1>
${big("5'", 'top:640px;font-size:520px')}`,
  `${head}<h1>1 de cada 3<br>adultos <b>no se<br>mueve</b> lo suficiente.</h1>
${big('31%', 'top:660px;font-size:380px')}
${chip('x', '#FF6B6D', 'En todo el mundo', 'left:320px;top:1110px;transform:rotate(-4deg)')}
${source('FUENTE: ORGANIZACIÓN MUNDIAL DE LA SALUD')}`,
  `${head}<h1>Correr de<br><b>5 a 10 minutos</b><br>al día ya cuenta.</h1>
${big('5–10', 'top:650px;font-size:330px')}
${chip('ok', '#C8F135', 'Aunque sea suave', 'left:110px;top:1040px;transform:rotate(-6deg)')}
${chip('ok', '#FFB020', 'Aunque vayas lento', 'right:100px;top:1140px;transform:rotate(5deg)')}
${source(LEE)}`,
  `${head}<h1>Quienes corrían<br>tenían <b>menos riesgo</b><br>de morir.</h1>
${card('−30', '#FF5A1F', 'Por cualquier causa', '30 % MENOS RIESGO', 'left:80px;right:140px;top:690px;transform:rotate(-3deg)')}
${card('−45', '#C8F135', 'Por causas del corazón', '45 % MENOS RIESGO', 'left:140px;right:80px;top:890px;transform:rotate(3deg)')}
${chip('x', '#A3ABB6', 'Comparado con no correr', 'left:290px;top:1120px;transform:rotate(-3deg)')}
${source(LEE)}`,
  `${head}<h1>Y vivían,<br>en promedio,<br><b>3 años más.</b></h1>
${big('+3', 'top:660px;font-size:500px')}
${source(LEE)}`,
  `${head}<h1>No tienes que<br>ser atleta.<br><b>Solo empezar.</b></h1>
${block(380, 'left:330px;top:660px;transform:rotate(-9deg)')}
${chip('ok', '#25D366', 'Envíaselo a quien dice «mañana»', 'left:180px;top:1130px;transform:rotate(-3deg)')}`,
];

// Entrada escalonada de cada capa (t en segundos). Usa translate/scale para no pisar las rotaciones.
const motion = `window.render=(t,total)=>{
 const clamp=(v)=>Math.min(1,Math.max(0,v));
 const ease=(a)=>1-Math.pow(1-clamp((t-a)/.6),3);
 const pop=(a)=>{const p=clamp((t-a)/.5)-1;return 1+2.7*p*p*p+1.7*p*p};
 const set=(sel,start,step,fn)=>document.querySelectorAll(sel).forEach((el,i)=>{el.dataset.o??=getComputedStyle(el).opacity;fn(el,start+i*step,i)});
 const rise=(dy)=>(el,a)=>{el.style.translate='0 '+(1-ease(a))*dy+'px';el.style.opacity=el.dataset.o*ease(a)};
 set('h1',0,0,rise(90));set('.sub',.35,0,rise(60));set('.phone',.3,0,rise(500));set('.card',.55,.4,rise(180));
 set('.block',.35,0,(el,a)=>{el.style.scale=pop(a);el.style.translate='0 '+Math.sin(t*2)*14+'px';el.style.opacity=ease(a)});
 set('.chip',1,.28,(el,a,i)=>{el.style.scale=pop(a);el.style.translate='0 '+Math.sin(t*2.2+i*2)*9+'px';el.style.opacity=el.dataset.o*clamp((t-a)/.2)});
 document.querySelector('#stage').style.opacity=1-clamp((t-total+.25)/.25);
};`;
const page = (body, reel) => `<!doctype html><meta charset="utf-8"><style>${css}
${reel ? 'body{height:1920px}#stage{position:absolute;left:0;top:250px;width:1080px;height:1350px}.foot,.shade{display:none}' : ''}</style>
<body><div id="stage">${body}</div><script>${motion}</script>`;

const OUT = join(homedir(), 'Downloads', 'impulso-contenido', '01-carrusel-pitch');
mkdirSync(OUT, { recursive: true });
mkdirSync(join(OUT, '..', '05-reels-animados'), { recursive: true });
const work = mkdtempSync(join(tmpdir(), 'impulso-'));
const profile = join(work, 'profile');

// Chrome sin ventana, controlado por su protocolo de depuración para capturar fotograma a fotograma.
const chrome = spawn(CHROME, ['--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const portFile = join(profile, 'DevToolsActivePort');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
await sleep(200);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await once(ws, 'open');
let id = 0;
const pending = new Map();
ws.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  pending.get(msg.id)?.(msg);
});
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, (m) => (pending.delete(n), m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id: n, method, params }));
});
const evaluate = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true });
const shot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');

async function open(name, body, height, reel) {
  const html = join(work, `${name}.html`);
  writeFileSync(html, page(body, reel));
  await send('Emulation.setDeviceMetricsOverride', { width: 1080, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(html).href });
  for (let i = 0; i < 100; i++) {
    const r = await evaluate(`location.href.endsWith('/${name}.html') && typeof window.render === 'function'`);
    if (r.result.value === true) break;
    await sleep(50);
  }
  await evaluate('document.fonts.ready.then(()=>1)');
}

if (process.argv[2] === 'resto') {
  const dir = join(homedir(), 'Downloads', 'impulso-contenido');
  const save = async (name, body, height) => {
    const slug = name.replace('/', '-');
    await open(slug, body, height, false);
    await sleep(300);
    const file = join(dir, name.startsWith('como-funciona/') ? `02-carrusel-${name}.png` : name.startsWith('destacadas/') ? `04-portadas-${name.replace('destacadas', 'destacados')}.png` : `03-posts-sueltos/${name}.png`);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, await shot());
    console.log(name);
  };
  for (const [name, body] of Object.entries(extras)) await save(name, body, 1350);
  for (const [name, glyph] of Object.entries(covers)) await save(`destacadas/${name}`, cover(glyph), 1920);
  ws.close();
  chrome.kill();
  process.exit(0);
}

const isData = process.argv[2] === 'datos';
const scenes = isData ? dataScenes : slides;
for (const [i, body] of (isData ? [] : slides).entries()) {
  await open(`post-${i}`, body, 1350, false);
  await sleep(300);
  writeFileSync(join(OUT, `carrusel-0${i + 1}.png`), await shot());
}

const FPS = 30, SECONDS = isData ? [3, 4, 4, 5, 3.5, 4.5] : [4, 4, 4, 4, 4, 5];
const ffmpeg = spawn(process.argv[isData ? 3 : 2] ?? 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, '..', '05-reels-animados', isData ? 'reel-1-cinco-minutos.mp4' : 'reel-1-pitch.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
for (const [i, body] of scenes.entries()) {
  await open(`reel-${i}`, body, 1920, true);
  // La última escena no se desvanece.
  const end = i === scenes.length - 1 ? 999 : SECONDS[i];
  for (let f = 0; f < SECONDS[i] * FPS; f++) {
    await evaluate(`render(${f / FPS},${end})`);
    if (!ffmpeg.stdin.write(await shot())) await once(ffmpeg.stdin, 'drain');
  }
  console.log(`escena ${i + 1}`);
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
ws.close();
chrome.kill();
if (code !== 0) throw new Error(`ffmpeg terminó con código ${code}`);
