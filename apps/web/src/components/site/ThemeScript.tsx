/**
 * Fija el tema ANTES del primer pintado (evita el destello oscuro→claro):
 * elección guardada → si no hay, el tema del sistema → si falla, oscuro (por defecto de la marca).
 * Debe ir inline en <head>; la clave coincide con THEME_STORAGE_KEY de ThemeToggle.
 */
const SCRIPT = `(function(){try{var t=localStorage.getItem('rv-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
