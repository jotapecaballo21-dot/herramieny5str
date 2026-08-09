// ============================================================================
// RONDA 15 (PARTE 1) — AUDITORÍA TÉCNICA AVANZADA DEL SITIO
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE, con el mismo patrón que analisis.js,
// css-advanced.js, resource-scanner.js, etc.: se agrega a window.CDESiteAudit
// y no toca ninguna función pública existente. Corre en el "isolated world"
// del content script (igual que content.js, css-advanced.js, resource-
// scanner.js — ver manifest.json).
//
// Objetivo (ver especificación de Ronda 15): ampliar la información de
// auditoría/documentación del sitio sin cambiar la arquitectura principal:
//   1. css-audit.json      — inventario de selectores, especificidad,
//                             reglas potencialmente redundantes, variables,
//                             media queries, @supports, @layer, keyframes,
//                             pseudo-clases, pseudo-elementos.
//   2. fonts-report.json   — Google Fonts, Adobe Fonts, fuentes locales,
//                             fuentes variables, formatos (woff/woff2/ttf/
//                             otf/eot/svg).
//   3. svg-report.json     — SVG inline/externos, symbols, sprites,
//                             gradients, masks, clipPath, patterns, filters.
//   4. canvas-report.json  — inventario de <canvas> (tamaño, atributos,
//                             contexto cuando se puede inferir SIN forzarlo).
//   5. webgl-report.json   — WebGL / Three.js / Babylon.js / PixiJS.
//   6. resources-report.json — imágenes, videos, audios, subtítulos,
//                             posters, favicons, iconos, preload/prefetch/
//                             modulepreload.
//   7. globals.json        — variables globales relevantes (nombre + tipo,
//                             sin serializar objetos gigantes).
//   8. storage-report.json — estructura de localStorage/sessionStorage/
//                             cookies/IndexedDB/CacheStorage (claves y
//                             tamaños aproximados, nunca valores sensibles).
//
// REUTILIZACIÓN (para no duplicar trabajo ni recorrer el DOM de más — ver
// punto 10 "Rendimiento" de la especificación):
//   - css-audit y fonts-report NO vuelven a recorrer document.styleSheets:
//     reciben como parámetro el resultado ya calculado por
//     window.CDECssAvanzado.recolectarCSSAvanzado() (content.js lo computa
//     una sola vez por exportación) y trabajan sobre `reglas` y `fontFace`.
//   - resources-report reutiliza window.CDEResourceScanner.detectarRecursosDocumento()
//     como base y solo agrega lo que ese módulo no cubre (inventario de
//     <img>, favicon puntual).
//   - Todas las funciones son de una sola pasada (Map/Set para dedupe en
//     O(n), sin recorridos anidados sobre el árbol completo del DOM).
//   - Cada sección corre en su propio try/catch: un error en una auditoría
//     nunca interrumpe a las demás ni al pipeline principal de exportación.
// ============================================================================

(() => {
  if (window.CDESiteAudit) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda15';

  // --------------------------------------------------------------------
  // Utilidades internas
  // --------------------------------------------------------------------

  function safeQueryAll(selector, raiz) {
    try {
      return Array.from((raiz || document).querySelectorAll(selector));
    } catch (e) {
      return [];
    }
  }

  function absoluta(url) {
    try { return new URL(url, location.href).href; } catch (e) { return null; }
  }

  function extensionDeUrl(url) {
    try {
      const limpio = String(url).split('#')[0].split('?')[0];
      const m = limpio.match(/\.([a-z0-9]+)$/i);
      return m ? m[1].toLowerCase() : null;
    } catch (e) { return null; }
  }

  // ======================================================================
  // 1. AUDITORÍA AVANZADA DE CSS — css-audit.json
  // ======================================================================
  // Trabaja sobre `cssAvanzado.reglas` (ya recolectado por css-advanced.js,
  // ver arriba). No vuelve a leer document.styleSheets.

  const REGEX_PSEUDO_ELEMENTOS = /::(before|after|placeholder|selection|marker|first-line|first-letter|backdrop|file-selector-button)\b/gi;
  const REGEX_PSEUDO_CLASES_AUDIT = /:(hover|focus(-visible|-within)?|active|disabled|checked|visited|target|empty|first-child|last-child|nth-child|nth-of-type|not|placeholder-shown|read-only|read-write|required|optional|valid|invalid|in-range|out-of-range|indeterminate|default|only-child|only-of-type|root|is|where|has)\b/gi;

  // Especificidad CSS aproximada (a,b,c) siguiendo el algoritmo estándar:
  //   a = IDs, b = clases/atributos/pseudo-clases, c = tipos/pseudo-elementos.
  // Es una aproximación basada en el texto del selector (no en un parser
  // CSS completo): suficiente para un reporte de auditoría, no para un
  // linter estricto. Selectores combinados por coma se evalúan por parte,
  // reportando la especificidad máxima (la que realmente aplica).
  function especificidadDeParteSelector(parte) {
    let a = 0, b = 0, c = 0;
    const limpio = parte
      .replace(/\[[^\]]*\]/g, (_m) => { b++; return ''; }) // atributos
      .replace(/#[a-zA-Z_-][\w-]*/g, () => { a++; return ''; }) // IDs
      .replace(REGEX_PSEUDO_ELEMENTOS, () => { c++; return ''; }) // pseudo-elementos
      .replace(/::[a-zA-Z-]+/g, () => { c++; return ''; }) // pseudo-elementos no listados arriba
      .replace(/:[a-zA-Z-]+(\([^)]*\))?/g, () => { b++; return ''; }) // pseudo-clases (incluye :not(), :nth-child(), etc.)
      .replace(/\.[a-zA-Z_-][\w-]*/g, () => { b++; return ''; }); // clases
    const tipos = limpio.match(/(^|[\s>+~(])([a-zA-Z][\w-]*)/g) || [];
    c += tipos.filter(t => t.replace(/^[\s>+~(]/, '') !== '').length;
    return [a, b, c];
  }

  function especificidadSelector(selectorText) {
    if (!selectorText) return { valor: [0, 0, 0], partes: [] };
    const partes = selectorText.split(',').map(s => s.trim()).filter(Boolean);
    let max = [0, 0, 0];
    partes.forEach(p => {
      const e = especificidadDeParteSelector(p);
      if (e[0] > max[0] || (e[0] === max[0] && e[1] > max[1]) || (e[0] === max[0] && e[1] === max[1] && e[2] > max[2])) {
        max = e;
      }
    });
    return { valor: max, partes };
  }

  function auditarCss(cssAvanzado) {
    const advertencias = [];
    if (!cssAvanzado || !Array.isArray(cssAvanzado.reglas)) {
      return {
        version: VERSION,
        disponible: false,
        nota: 'window.CDECssAvanzado no estaba cargado o no se recolectó CSS avanzado: css-audit.json no se pudo generar.',
      };
    }

    const reglas = cssAvanzado.reglas;
    const selectoresVistos = new Map(); // "selector|media|supports|layer" -> cantidad
    const pseudoClasesSet = new Set();
    const pseudoElementosSet = new Set();
    const inventarioSelectores = [];

    reglas.forEach((r) => {
      const clave = `${r.selector}||${r.media || ''}||${r.supports || ''}||${r.layer || ''}`;
      selectoresVistos.set(clave, (selectoresVistos.get(clave) || 0) + 1);

      if (REGEX_PSEUDO_CLASES_AUDIT.test(r.selector)) pseudoClasesSet.add(r.selector);
      REGEX_PSEUDO_CLASES_AUDIT.lastIndex = 0;
      if (REGEX_PSEUDO_ELEMENTOS.test(r.selector)) pseudoElementosSet.add(r.selector);
      REGEX_PSEUDO_ELEMENTOS.lastIndex = 0;

      const esp = especificidadSelector(r.selector);
      inventarioSelectores.push({
        selector: r.selector,
        especificidad: esp.valor, // [ids, clases/attrs/pseudo-clases, tipos/pseudo-elementos]
        media: r.media || null,
        supports: r.supports || null,
        layer: r.layer || null,
        declaraciones_aprox: ((r.cssText || '').match(/;/g) || []).length,
      });
    });

    // Reglas potencialmente redundantes: mismo selector, mismo contexto
    // (media/supports/layer) repetido más de una vez. La última definida
    // gana en cascada, por lo que las anteriores son candidatas a
    // eliminarse — se reporta el conteo, no se borra nada.
    const redundantes = [];
    selectoresVistos.forEach((cantidad, clave) => {
      if (cantidad > 1) {
        const [selector, media, supports, layer] = clave.split('||');
        redundantes.push({ selector, media: media || null, supports: supports || null, layer: layer || null, apariciones: cantidad });
      }
    });
    redundantes.sort((a, b) => b.apariciones - a.apariciones);

    return {
      version: VERSION,
      disponible: true,
      resumen: {
        total_reglas: reglas.length,
        selectores_unicos: selectoresVistos.size,
        reglas_potencialmente_redundantes: redundantes.length,
        variables_css_root: cssAvanzado.variablesDocumento ? Object.keys(cssAvanzado.variablesDocumento.root || {}).length : 0,
        media_queries: (cssAvanzado.mediaQueries || []).length,
        supports_blocks: (cssAvanzado.supportsBlocks || []).length,
        layers: (cssAvanzado.layers || []).length,
        keyframes: (cssAvanzado.keyframes || []).length,
        font_face: (cssAvanzado.fontFace || []).length,
        selectores_con_pseudo_clases: pseudoClasesSet.size,
        selectores_con_pseudo_elementos: pseudoElementosSet.size,
      },
      selectores: inventarioSelectores,
      reglas_redundantes_candidatas: redundantes.slice(0, 500),
      variables_css: cssAvanzado.variablesDocumento || { root: {}, locales: [], usadas: [] },
      media_queries: (cssAvanzado.mediaQueries || []).map(mq => ({ query: mq.query, reglas: mq.reglas.length })),
      supports: (cssAvanzado.supportsBlocks || []).map(s => ({ condicion: s.condicion, reglas: s.reglas.length })),
      layers: cssAvanzado.layers || [],
      keyframes: (cssAvanzado.keyframes || []).map(k => k.nombre),
      pseudo_clases_detectadas: Array.from(pseudoClasesSet).slice(0, 300),
      pseudo_elementos_detectados: Array.from(pseudoElementosSet).slice(0, 300),
      nota_especificidad: 'La especificidad es una aproximación calculada sobre el texto del selector (no un parser CSS completo).',
      advertencias,
    };
  }

  // ======================================================================
  // 2. AUDITORÍA DE TIPOGRAFÍAS — fonts-report.json
  // ======================================================================
  // Reutiliza cssAvanzado.fontFace (ya extraído por CDEInfra.extraerFontFacesDocumento
  // dentro de css-advanced.js) y agrega detección de proveedores externos
  // (Google Fonts, Adobe Fonts / Typekit) vía <link>/<script>, y de fuentes
  // variables vía pistas en el `src` y en declaraciones font-variation-settings.

  const REGEX_FORMATOS_FUENTE = /format\(\s*['"]?([a-z0-9-]+)['"]?\s*\)/gi;
  const MAPA_FORMATO_A_EXT = {
    woff2: 'woff2', woff: 'woff', truetype: 'ttf', opentype: 'otf', embedded: 'eot', svg: 'svg',
    'woff2-variations': 'woff2', 'truetype-variations': 'ttf', 'opentype-variations': 'otf',
  };

  function formatosDesdeSrc(src) {
    const formatos = new Set();
    if (!src) return formatos;
    let m;
    REGEX_FORMATOS_FUENTE.lastIndex = 0;
    while ((m = REGEX_FORMATOS_FUENTE.exec(src))) {
      const f = m[1].toLowerCase();
      formatos.add(MAPA_FORMATO_A_EXT[f] || f);
    }
    // Si no hay format() explícito, se infiere por extensión de archivo.
    const urls = src.match(/url\(([^)]+)\)/gi) || [];
    urls.forEach(u => {
      const limpio = u.replace(/^url\(\s*['"]?/i, '').replace(/['"]?\s*\)$/i, '');
      const ext = extensionDeUrl(limpio);
      if (ext && ['woff2', 'woff', 'ttf', 'otf', 'eot', 'svg'].includes(ext)) formatos.add(ext);
    });
    return formatos;
  }

  function esFuenteVariable(src) {
    if (!src) return false;
    return /variations|-vf\.|variablefont/i.test(src);
  }

  function auditarFuentes(cssAvanzado) {
    const advertencias = [];
    const fontFace = (cssAvanzado && Array.isArray(cssAvanzado.fontFace)) ? cssAvanzado.fontFace : null;

    const locales = [];
    const remotas = [];
    const variables = [];
    const formatosVistos = new Set();

    if (fontFace) {
      fontFace.forEach((f) => {
        const src = f.src || '';
        const formatos = formatosDesdeSrc(src);
        formatos.forEach(fm => formatosVistos.add(fm));
        const esLocal = /\blocal\(/i.test(src) && !/\burl\(/i.test(src);
        const item = {
          'font-family': f['font-family'],
          'font-weight': f['font-weight'],
          'font-style': f['font-style'],
          formatos: Array.from(formatos),
          es_local: esLocal,
        };
        if (esLocal) locales.push(item); else remotas.push(item);
        if (esFuenteVariable(src)) variables.push(item);
      });
    } else {
      advertencias.push('window.CDECssAvanzado no estaba cargado: no se pudo leer @font-face desde CSS. Se reporta solo detección por <link>/<script>.');
    }

    // Proveedores externos por <link>/<script> (no requiere @font-face
    // explícito: Google Fonts / Adobe Fonts a menudo inyectan las reglas
    // dinámicamente vía JS, y esta detección los captura igual).
    let googleFonts = false;
    let adobeFonts = false;
    const linksGoogle = [];
    const linksAdobe = [];
    try {
      safeQueryAll('link[href], script[src]').forEach(el => {
        const url = el.getAttribute('href') || el.getAttribute('src') || '';
        if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(url)) { googleFonts = true; linksGoogle.push(url); }
        if (/use\.typekit\.net|typekit\.com|p\.typekit\.net/i.test(url)) { adobeFonts = true; linksAdobe.push(url); }
      });
    } catch (e) { advertencias.push('Error escaneando <link>/<script> de fuentes externas: ' + e.message); }

    return {
      version: VERSION,
      resumen: {
        total_font_face: fontFace ? fontFace.length : 0,
        fuentes_locales: locales.length,
        fuentes_remotas: remotas.length,
        fuentes_variables_detectadas: variables.length,
        formatos_detectados: Array.from(formatosVistos),
        google_fonts: googleFonts,
        adobe_fonts: adobeFonts,
      },
      google_fonts: { detectado: googleFonts, enlaces: linksGoogle },
      adobe_fonts: { detectado: adobeFonts, enlaces: linksAdobe },
      fuentes_locales: locales,
      fuentes_remotas: remotas,
      fuentes_variables: variables,
      advertencias,
    };
  }

  // ======================================================================
  // 3. AUDITORÍA SVG — svg-report.json
  // ======================================================================

  function auditarSvg() {
    const advertencias = [];
    try {
      const svgsInline = safeQueryAll('svg');
      const symbols = safeQueryAll('svg symbol');
      const usos = safeQueryAll('svg use, use');
      const gradients = safeQueryAll('svg linearGradient, svg radialGradient, linearGradient, radialGradient');
      const masks = safeQueryAll('svg mask, mask');
      const clipPaths = safeQueryAll('svg clipPath, clipPath');
      const patterns = safeQueryAll('svg pattern, pattern');
      const filters = safeQueryAll('svg filter, filter');

      // Un SVG con varios <symbol> y sin contenido visual propio suele ser
      // un "sprite sheet" (icon sprite). Heurística simple, no exhaustiva.
      const sprites = svgsInline.filter(svg => svg.querySelectorAll('symbol').length > 1);

      const externos = [];
      safeQueryAll('img[src], object[type="image/svg+xml"], embed[type="image/svg+xml"], link[rel="icon"][href]').forEach(el => {
        const src = el.getAttribute('src') || el.getAttribute('href') || el.getAttribute('data') || '';
        if (extensionDeUrl(src) === 'svg') {
          const abs = absoluta(src);
          if (abs) externos.push({ tag: el && el.tagName ? el.tagName.toLowerCase() : '', url: abs });
        }
      });
      // <object data="..."> además de el atributo `data`.
      safeQueryAll('object[data]').forEach(el => {
        const src = el.getAttribute('data') || '';
        if (extensionDeUrl(src) === 'svg') {
          const abs = absoluta(src);
          if (abs) externos.push({ tag: 'object', url: abs });
        }
      });

      return {
        version: VERSION,
        resumen: {
          svg_inline: svgsInline.length,
          svg_externos: externos.length,
          symbols: symbols.length,
          usos_use: usos.length,
          sprites_detectados: sprites.length,
          gradients: gradients.length,
          masks: masks.length,
          clip_paths: clipPaths.length,
          patterns: patterns.length,
          filters: filters.length,
        },
        svg_inline: svgsInline.slice(0, 300).map(svg => ({
          id: svg.id || null,
          clases: svg.getAttribute('class') || null,
          viewBox: svg.getAttribute('viewBox') || null,
          ancho: svg.getAttribute('width') || null,
          alto: svg.getAttribute('height') || null,
          es_sprite: svg.querySelectorAll('symbol').length > 1,
          simbolos_internos: svg.querySelectorAll('symbol').length,
        })),
        svg_externos: externos.slice(0, 300),
        usos_use: usos.slice(0, 300).map(u => ({
          href: u.getAttribute('href') || u.getAttribute('xlink:href') || null,
        })),
        advertencias,
      };
    } catch (e) {
      return { version: VERSION, error: 'Error en auditoría SVG: ' + e.message, advertencias };
    }
  }

  // ======================================================================
  // 4. AUDITORÍA CANVAS — canvas-report.json
  // ======================================================================
  // IMPORTANTE: nunca se llama a canvas.getContext(...) sobre un <canvas>
  // real de la página. La especificación de HTML fija el tipo de contexto
  // la primera vez que se pide uno: si esta auditoría pidiera "2d" sobre un
  // canvas que la página ya usa como WebGL (o viceversa), lo rompería de
  // forma permanente. Por eso el "contexto" se infiere solo de forma
  // indirecta (atributos, clases, librerías globales detectadas), nunca
  // forzando una llamada a getContext() sobre el elemento real.

  function scriptsQueMencionanId(id) {
    if (!id) return [];
    const encontrados = [];
    try {
      safeQueryAll('script').forEach(s => {
        if (s.src) return; // solo scripts inline, sin descargar nada
        if (s.textContent && s.textContent.includes(id)) {
          encontrados.push(s.id || '(script inline sin id)');
        }
      });
    } catch (e) { /* no crítico */ }
    return encontrados.slice(0, 5);
  }

  function auditarCanvas() {
    const advertencias = [];
    try {
      const canvases = safeQueryAll('canvas');
      const inventario = canvases.map((c, i) => {
        const clase = c.getAttribute('class') || '';
        let contextoInferido = 'no determinado';
        if (/webgl|three|pixi|babylon/i.test(clase) || /webgl|three|pixi|babylon/i.test(c.id || '')) contextoInferido = 'probablemente WebGL (por atributos/clases)';
        else if (/chart|graph|2d/i.test(clase)) contextoInferido = 'probablemente 2D (por atributos/clases)';

        return {
          indice: i,
          id: c.id || null,
          clases: clase || null,
          ancho: c.width,
          alto: c.height,
          ancho_css: c.style.width || null,
          alto_css: c.style.height || null,
          atributos: Array.from(c.attributes || []).reduce((acc, a) => { acc[a.name] = a.value; return acc; }, {}),
          contexto_inferido: contextoInferido,
          scripts_relacionados: scriptsQueMencionanId(c.id),
        };
      });

      return {
        version: VERSION,
        resumen: { total_canvas: canvases.length },
        canvas: inventario,
        nota: 'El "contexto" se infiere de atributos/clases/librerías, nunca llamando a getContext() sobre el canvas real (evita fijar o romper el tipo de contexto que ya esté usando la página).',
        advertencias,
      };
    } catch (e) {
      return { version: VERSION, error: 'Error en auditoría Canvas: ' + e.message, advertencias };
    }
  }

  // ======================================================================
  // 5. AUDITORÍA WEBGL — webgl-report.json
  // ======================================================================
  // La detección de soporte WebGL/WebGL2 usa un <canvas> DESCARTABLE creado
  // fuera del DOM (nunca insertado, nunca es un canvas de la página), por
  // lo que no interfiere con ningún canvas real.

  function soporteWebglDelNavegador() {
    const resultado = { webgl: false, webgl2: false };
    try {
      const c = document.createElement('canvas'); // nunca se inserta en el documento
      resultado.webgl = !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) { /* sin soporte o bloqueado */ }
    try {
      const c2 = document.createElement('canvas');
      resultado.webgl2 = !!c2.getContext('webgl2');
    } catch (e) { /* sin soporte o bloqueado */ }
    return resultado;
  }

  function auditarWebgl() {
    const advertencias = [];
    try {
      const soporte = soporteWebglDelNavegador();
      const threejs = typeof window.THREE !== 'undefined';
      const pixijs = typeof window.PIXI !== 'undefined';
      const babylonjs = typeof window.BABYLON !== 'undefined';
      const canvasesConPistaWebgl = safeQueryAll('canvas').filter(c =>
        /webgl|three|pixi|babylon/i.test((c.getAttribute('class') || '') + ' ' + (c.id || ''))
      ).length;

      return {
        version: VERSION,
        resumen: {
          soporte_webgl_navegador: soporte.webgl,
          soporte_webgl2_navegador: soporte.webgl2,
          threejs_detectado: threejs,
          pixijs_detectado: pixijs,
          babylonjs_detectado: babylonjs,
          canvas_con_pista_webgl: canvasesConPistaWebgl,
        },
        librerias: {
          three_js: threejs ? { detectado: true, revision: (window.THREE && window.THREE.REVISION) || null } : { detectado: false },
          pixi_js: pixijs ? { detectado: true, version: (window.PIXI && window.PIXI.VERSION) || null } : { detectado: false },
          babylon_js: babylonjs ? { detectado: true } : { detectado: false },
        },
        nota: 'El soporte WebGL/WebGL2 se prueba sobre un <canvas> descartable creado fuera del documento, nunca sobre un canvas real de la página.',
        advertencias,
      };
    } catch (e) {
      return { version: VERSION, error: 'Error en auditoría WebGL: ' + e.message, advertencias };
    }
  }

  // ======================================================================
  // 6. AUDITORÍA DE RECURSOS AMPLIADA — resources-report.json
  // ======================================================================
  // Reutiliza CDEResourceScanner (manifest.json, robots/sitemap, preload/
  // prefetch/modulepreload, video/audio+tracks+posters, iconos) y agrega
  // solo lo que ese módulo no cubre: inventario de <img> y favicon puntual.

  function auditarRecursosAmpliado(recursosDocumento) {
    const advertencias = [];
    const base = (recursosDocumento && Array.isArray(recursosDocumento.recursos)) ? recursosDocumento.recursos : [];
    if (recursosDocumento && Array.isArray(recursosDocumento.advertencias)) advertencias.push(...recursosDocumento.advertencias);
    if (!recursosDocumento) advertencias.push('window.CDEResourceScanner no estaba cargado: el reporte de recursos solo incluye imágenes y favicon.');

    const imagenes = [];
    try {
      safeQueryAll('img').forEach(img => {
        const src = img.currentSrc || img.getAttribute('src');
        if (!src) return;
        const abs = absoluta(src);
        if (!abs) return;
        imagenes.push({
          url: abs,
          alt: img.getAttribute('alt') || null,
          loading: img.getAttribute('loading') || null,
          ancho: img.naturalWidth || null,
          alto: img.naturalHeight || null,
        });
      });
    } catch (e) { advertencias.push('Error escaneando <img>: ' + e.message); }

    let favicon = null;
    try {
      const link = document.querySelector('link[rel~="icon"]') || document.querySelector('link[rel="shortcut icon"]');
      favicon = link && link.href ? link.href : absoluta('/favicon.ico');
    } catch (e) { advertencias.push('Error detectando favicon: ' + e.message); }

    const porTipo = {};
    base.forEach(r => { porTipo[r.tipo] = (porTipo[r.tipo] || 0) + 1; });
    porTipo.images = (porTipo.images || 0) + imagenes.length;

    return {
      version: VERSION,
      resumen: {
        total_recursos_documento: base.length,
        total_imagenes: imagenes.length,
        por_tipo: porTipo,
        favicon: favicon,
      },
      recursos_documento: base,
      imagenes: imagenes.slice(0, 500),
      favicon,
      advertencias,
    };
  }

  // ======================================================================
  // 7. VARIABLES GLOBALES — globals.json
  // ======================================================================
  // No serializa objetos: solo nombre + tipo (+ metadatos livianos para
  // funciones/librerías conocidas). El "baseline" de globals nativos se
  // obtiene de un iframe oculto en blanco, para no tener que mantener una
  // lista hardcodeada de propiedades de `window` (que cambia entre
  // versiones de Chrome).

  function obtenerBaselineGlobals() {
    const baseline = new Set();
    let iframe = null;
    try {
      iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.setAttribute('aria-hidden', 'true');
      document.documentElement.appendChild(iframe);
      const win = iframe.contentWindow;
      if (win) Object.keys(win).forEach(k => baseline.add(k));
    } catch (e) {
      /* si falla, baseline queda vacío y se listan más globals de los necesarios (no crítico) */
    } finally {
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }
    return baseline;
  }

  const LIBRERIAS_CONOCIDAS = ['jQuery', '$', 'React', 'ReactDOM', 'Vue', 'angular', 'Zone', 'Alpine', 'htmx', '_', 'axios', 'THREE', 'PIXI', 'BABYLON', 'Chart', 'gsap', 'moment', 'dayjs'];

  function auditarGlobals() {
    const advertencias = [];
    try {
      const baseline = obtenerBaselineGlobals();
      const propias = [];
      let claves;
      try { claves = Object.keys(window); } catch (e) { claves = []; }

      claves.forEach(k => {
        if (baseline.has(k)) return;
        let tipo;
        let valor;
        try { valor = window[k]; tipo = typeof valor; } catch { return; } // getters que tiran (cross-origin, etc.)
        propias.push({ nombre: k, tipo });
      });
      propias.sort((a, b) => a.nombre.localeCompare(b.nombre));

      const librerias = LIBRERIAS_CONOCIDAS.filter(lib => {
        try { return typeof window[lib] !== 'undefined'; } catch (e) { return false; }
      });

      return {
        version: VERSION,
        resumen: {
          total_globals_no_nativas: propias.length,
          librerias_conocidas_detectadas: librerias,
        },
        globals: propias.slice(0, 300),
        librerias_conocidas_detectadas: librerias,
        nota: 'Solo se listan nombre y tipo de cada variable global no nativa; nunca se serializan sus valores.',
        advertencias,
      };
    } catch (e) {
      return { version: VERSION, error: 'Error en auditoría de globals: ' + e.message, advertencias };
    }
  }

  // ======================================================================
  // 8. AUDITORÍA DE ALMACENAMIENTO — storage-report.json
  // ======================================================================
  // Solo estructura (claves + tamaños aproximados), NUNCA valores: podrían
  // contener tokens de sesión u otra información sensible del usuario que
  // visitó el sitio. IndexedDB/CacheStorage son APIs async con feature-
  // detection (no todos los navegadores/contextos las exponen igual), por
  // lo que esta función devuelve una Promise.

  function auditarStorageSincrono() {
    const advertencias = [];
    const resultado = { localStorage: null, sessionStorage: null, cookies: null };

    try {
      const claves = Object.keys(window.localStorage || {});
      resultado.localStorage = {
        disponible: true,
        total_claves: claves.length,
        claves: claves.map(k => {
          let bytes = null;
          try { bytes = (window.localStorage.getItem(k) || '').length; } catch (e) { /* no crítico */ }
          return { clave: k, bytes_aprox: bytes };
        }).slice(0, 500),
      };
    } catch (e) {
      resultado.localStorage = { disponible: false, motivo: e.message };
      advertencias.push('No se pudo leer localStorage: ' + e.message);
    }

    try {
      const claves = Object.keys(window.sessionStorage || {});
      resultado.sessionStorage = {
        disponible: true,
        total_claves: claves.length,
        claves: claves.map(k => {
          let bytes = null;
          try { bytes = (window.sessionStorage.getItem(k) || '').length; } catch (e) { /* no crítico */ }
          return { clave: k, bytes_aprox: bytes };
        }).slice(0, 500),
      };
    } catch (e) {
      resultado.sessionStorage = { disponible: false, motivo: e.message };
      advertencias.push('No se pudo leer sessionStorage: ' + e.message);
    }

    try {
      const nombres = (document.cookie || '')
        .split(';')
        .map(p => p.split('=')[0].trim())
        .filter(Boolean);
      resultado.cookies = {
        disponible: true,
        total_cookies: nombres.length,
        nombres, // solo nombres, nunca valores
        nota: 'Las cookies HttpOnly no son visibles desde JavaScript y no aparecen en este listado.',
      };
    } catch (e) {
      resultado.cookies = { disponible: false, motivo: e.message };
      advertencias.push('No se pudo leer document.cookie: ' + e.message);
    }

    return { resultado, advertencias };
  }

  async function auditarStorageAsincrono() {
    const { resultado, advertencias } = auditarStorageSincrono();

    // IndexedDB: indexedDB.databases() es soportado en Chrome pero no es
    // estándar universal; se usa con feature-detection.
    try {
      if (window.indexedDB && typeof window.indexedDB.databases === 'function') {
        const dbs = await window.indexedDB.databases();
        resultado.indexedDB = { disponible: true, total_bases: dbs.length, bases: dbs.map(d => ({ nombre: d.name, version: d.version })) };
      } else {
        resultado.indexedDB = { disponible: false, motivo: 'indexedDB.databases() no soportada en este contexto.' };
      }
    } catch (e) {
      resultado.indexedDB = { disponible: false, motivo: e.message };
      advertencias.push('No se pudo listar IndexedDB: ' + e.message);
    }

    // CacheStorage: solo disponible en contextos seguros (HTTPS/localhost).
    try {
      if (window.caches && typeof window.caches.keys === 'function') {
        const nombres = await window.caches.keys();
        resultado.cacheStorage = { disponible: true, total_caches: nombres.length, nombres };
      } else {
        resultado.cacheStorage = { disponible: false, motivo: 'CacheStorage no disponible en este contexto (requiere contexto seguro).' };
      }
    } catch (e) {
      resultado.cacheStorage = { disponible: false, motivo: e.message };
      advertencias.push('No se pudo listar CacheStorage: ' + e.message);
    }

    return {
      version: VERSION,
      ...resultado,
      nota: 'Se documentan únicamente claves/nombres y tamaños aproximados; nunca se leen ni exportan valores (pueden contener tokens de sesión u otra información sensible).',
      advertencias,
    };
  }

  // ======================================================================
  // ORQUESTADOR — recolectarTodo()
  // ======================================================================
  // Punto de entrada único, llamado desde content.js. Recibe `cssAvanzado`
  // y `recursosDocumento` ya calculados (evita recorrer el DOM de nuevo) y
  // corre las 8 auditorías, cada una aislada en su propio try/catch para
  // que un fallo puntual no tumbe a las demás ni al pipeline de export.

  async function recolectarTodo(cssAvanzado, recursosDocumento) {
    const inicio = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    const cssAudit = safeEjecutar(() => auditarCss(cssAvanzado), 'css-audit');
    const fontsReport = safeEjecutar(() => auditarFuentes(cssAvanzado), 'fonts-report');
    const svgReport = safeEjecutar(() => auditarSvg(), 'svg-report');
    const canvasReport = safeEjecutar(() => auditarCanvas(), 'canvas-report');
    const webglReport = safeEjecutar(() => auditarWebgl(), 'webgl-report');
    const resourcesReport = safeEjecutar(() => auditarRecursosAmpliado(recursosDocumento), 'resources-report');
    const globalsReport = safeEjecutar(() => auditarGlobals(), 'globals');

    let storageReport;
    try {
      storageReport = await auditarStorageAsincrono();
    } catch (e) {
      storageReport = { version: VERSION, error: 'Error en auditoría de almacenamiento: ' + e.message };
    }

    const fin = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

    return {
      version: VERSION,
      generado: new Date().toISOString(),
      tiempo_analisis_ms: Math.round(fin - inicio),
      cssAudit,
      fontsReport,
      svgReport,
      canvasReport,
      webglReport,
      resourcesReport,
      globalsReport,
      storageReport,
    };
  }

  function safeEjecutar(fn, nombre) {
    try {
      return fn();
    } catch (e) {
      return { version: VERSION, error: `Error en ${nombre}: ${e.message}` };
    }
  }

  // ==========================================================================
  // NAMESPACE PÚBLICO
  // ==========================================================================
  window.CDESiteAudit = {
    version: VERSION,
    recolectarTodo,
    // Auditorías individuales expuestas también por separado (debug / uso
    // independiente desde el panel), sin que recolectarTodo() deje de ser
    // el punto de entrada recomendado.
    auditarCss,
    auditarFuentes,
    auditarSvg,
    auditarCanvas,
    auditarWebgl,
    auditarRecursosAmpliado,
    auditarGlobals,
    auditarStorageAsincrono,
  };
})();
