// ============================================================================
// RONDA 14 (PARTE 1) — MOTOR DE RECONSTRUCCIÓN INTELIGENTE: RECURSOS COMPLETOS
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE. Complementa (no reemplaza) la detección de
// recursos que ya hacen recursosDeNodo()/CDEInfra.detectarRecursoTag() en
// content.js: aquellos recorren el árbol capturado (elemento por elemento);
// este módulo escanea el DOCUMENTO COMPLETO una sola vez, para recursos que
// no dependen de qué nodo se haya seleccionado: manifest.json, robots.txt,
// sitemap.xml, <link rel="preload|prefetch|modulepreload">, y todos los
// <video>/<audio> de la página (no solo los que caen dentro del árbol
// capturado).
//
// No descarga nada — igual que AssetManager, solo detecta y clasifica.
// Corre en el "isolated world" (necesita `document`/`location`).
// ============================================================================

(() => {
  if (window.CDEResourceScanner) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda14';

  function nombreDesdeUrl(url, fallback) {
    try {
      const limpio = String(url).split('#')[0].split('?')[0];
      const partes = limpio.split('/').filter(Boolean);
      return partes[partes.length - 1] || fallback;
    } catch (e) {
      return fallback;
    }
  }

  function absoluta(url) {
    try { return new URL(url, location.href).href; } catch (e) { return null; }
  }

  // as="..." de <link rel="preload"> -> carpeta de assets destino.
  function carpetaPorAs(asAttr) {
    const mapa = {
      image: 'assets/images', font: 'assets/fonts', style: 'assets/misc',
      script: 'assets/misc', video: 'assets/videos', audio: 'assets/audio',
      fetch: 'assets/misc', document: 'assets/misc', worker: 'assets/misc',
    };
    return mapa[asAttr] || 'assets/misc';
  }

  function detectarRecursosDocumento() {
    const recursos = [];
    const advertencias = [];
    const vistos = new Set(); // dedupe por URL absoluta

    function agregar(tipo, url, carpeta, nombreSugerido) {
      const urlAbs = absoluta(url);
      if (!urlAbs) return;
      const clave = tipo + '|' + urlAbs;
      if (vistos.has(clave)) return;
      vistos.add(clave);
      recursos.push({
        tipo, url: urlAbs, carpeta,
        nombre: nombreSugerido || nombreDesdeUrl(urlAbs, 'recurso'),
      });
    }

    // ---- manifest.json (PWA) ----
    try {
      const linkManifest = document.querySelector('link[rel="manifest"]');
      if (linkManifest && linkManifest.href) {
        agregar('manifest', linkManifest.href, 'assets/misc', 'manifest.json');
      }
    } catch (e) { advertencias.push('No se pudo detectar manifest.json: ' + e.message); }

    // ---- robots.txt / sitemap.xml ----
    // No se puede verificar su existencia de forma síncrona (fetch es
    // async); se registran como candidatos en la raíz del sitio, igual que
    // cualquier otro asset. Si no existen, background.js ya maneja el fallo
    // de descarga dejando un .error.txt (ver background.js, acción
    // 'descargar-zip') — el resto del proyecto no se ve afectado.
    try {
      agregar('robots', new URL('/robots.txt', location.origin).href, 'assets/misc', 'robots.txt');
      agregar('sitemap', new URL('/sitemap.xml', location.origin).href, 'assets/misc', 'sitemap.xml');
    } catch (e) { advertencias.push('No se pudo construir robots.txt/sitemap.xml: ' + e.message); }

    // ---- preload / prefetch / modulepreload ----
    try {
      document.querySelectorAll('link[rel="preload"], link[rel="prefetch"], link[rel="modulepreload"]').forEach(link => {
        const href = link.getAttribute('href');
        if (!href) return;
        const asAttr = (link.getAttribute('as') || '').toLowerCase();
        const rel = (link.getAttribute('rel') || '').toLowerCase();
        const tipo = rel === 'modulepreload' ? 'modulepreload' : (rel === 'prefetch' ? 'prefetch' : 'preload');
        agregar(tipo, href, carpetaPorAs(asAttr));
      });
    } catch (e) { advertencias.push('Error escaneando preload/prefetch/modulepreload: ' + e.message); }

    // ---- video / audio de TODO el documento (no solo el árbol capturado) ----
    try {
      document.querySelectorAll('video').forEach(v => {
        const src = v.currentSrc || v.getAttribute('src');
        if (src) agregar('video', src, 'assets/videos');
        if (v.poster) agregar('images', v.poster, 'assets/images');
        v.querySelectorAll('source').forEach(s => { if (s.src) agregar('video', s.src, 'assets/videos'); });
        v.querySelectorAll('track').forEach(t => { if (t.src) agregar('misc', t.src, 'assets/misc'); });
      });
      document.querySelectorAll('audio').forEach(a => {
        const src = a.currentSrc || a.getAttribute('src');
        if (src) agregar('audio', src, 'assets/audio');
        a.querySelectorAll('source').forEach(s => { if (s.src) agregar('audio', s.src, 'assets/audio'); });
      });
    } catch (e) { advertencias.push('Error escaneando video/audio del documento: ' + e.message); }

    // ---- iconos adicionales (más allá del favicon principal ya detectado
    // por content.js): apple-touch-icon, mask-icon, íconos de manifest. ----
    try {
      document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"]').forEach(link => {
        if (link.href) agregar('icons', link.href, 'assets/icons');
      });
    } catch (e) { advertencias.push('Error escaneando íconos adicionales: ' + e.message); }

    return { version: VERSION, recursos, advertencias };
  }

  window.CDEResourceScanner = {
    version: VERSION,
    detectarRecursosDocumento,
  };
})();
