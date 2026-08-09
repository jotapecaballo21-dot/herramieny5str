// ============================================================================
// RONDA 15 — MÓDULO DE RECONSTRUCCIÓN (window.CDEReconstruction)
// ============================================================================
// Este archivo es ADITIVO e INDEPENDIENTE, siguiendo exactamente el mismo
// patrón que ya usan analisis.js (window.CDEAnalysis), asset-manager.js
// (window.CDEAssetManager) y extraction-context.js (window.CDEInfra):
//   - No modifica ninguna función existente de ningún otro archivo.
//   - No reemplaza ni recalcula lo que otros módulos ya hacen: cuando puede
//     reutilizar un resultado ya calculado (framework/librerías vía
//     window.CDEAnalysis, carpetas/categorías vía window.CDEAssetManager),
//     lo reutiliza en vez de duplicarlo. Cuando el dato no fue calculado
//     todavía por nadie más (orden de carga, CSS crítico/diferido,
//     dependencias entre scripts, sprites, animaciones, observers, custom
//     elements...), lo detecta por su cuenta leyendo el DOM/CSSOM en vivo,
//     igual que ya hace analisis.js con hojasAccesibles()/muestraElementos().
//   - Es 100% síncrono (no descarga nada, no usa fetch ni chrome.*), para
//     poder integrarse en el pipeline síncrono de ProjectExporter
//     (project-exporter.js) sin convertirlo en asíncrono.
//
// RESPONSABILIDAD:
//   Detectar automáticamente todo lo necesario para reconstruir el proyecto
//   como código fuente real (no solo como "foto" estática):
//     - Orden de carga real de <script>/<link>/<style> tal como aparecen
//       en el documento.
//     - Dependencias: scripts externos, librerías reconocidas por nombre de
//       archivo, imports de módulos ES en scripts inline type="module".
//     - CSS crítico (bloqueante) vs CSS diferido (preload/media=print swap).
//     - Fuentes y variables CSS a nivel documento.
//     - Sprites CSS (mismo background-image con distintos background-position).
//     - SVG (inline, <symbol> sprite, <use>, externos).
//     - JSON embebido (application/json, ld+json, .json externos).
//     - Animaciones (@keyframes, elementos animados, transiciones, CSS
//       scroll-driven animations).
//     - Uso de IntersectionObserver / MutationObserver (heurística sobre
//       scripts inline; ver limitaciones más abajo).
//     - Custom Elements / Shadow DOM.
//     - Framework de UI y librerías CSS (reutiliza window.CDEAnalysis).
//   ...y con todo eso arma un plan de reconstrucción: estructura de carpetas
//   sugerida y pasos concretos según el framework detectado.
//
// LIMITACIONES DECLARADAS (no se inventa nada que no se pueda observar):
//   - Scripts externos (con `src`) NO se descargan ni se leen: solo se
//     registra su URL, atributos y una detección de librería por nombre de
//     archivo. Su contenido real (y por tanto imports/observers dentro de
//     ellos) queda fuera del alcance de este módulo síncrono.
//   - Shadow DOM en modo "closed" es intencionalmente inaccesible desde
//     fuera de la página (limitación de la plataforma web, no de este
//     módulo) — mismo criterio que ya usa CDEInfra/CDEAnalysis.
//   - La detección de IntersectionObserver/MutationObserver es heurística
//     (regex sobre scripts inline + atributos como loading="lazy" + clases
//     habituales de librerías de scroll-reveal). No es una traza real de
//     ejecución.
// ============================================================================

(() => {
  if (window.CDEReconstruction) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda15';

  // --------------------------------------------------------------------
  // Utilidades internas (sin dependencias externas — mismo criterio que
  // el resto de los módulos de esta extensión)
  // --------------------------------------------------------------------

  function safeQueryAll(selector, raiz) {
    try {
      return Array.from((raiz || document).querySelectorAll(selector));
    } catch (e) {
      return [];
    }
  }

  function hojasAccesibles() {
    const resultado = [];
    Array.from(document.styleSheets || []).forEach((sheet) => {
      try {
        const reglas = sheet.cssRules || sheet.rules;
        if (reglas) resultado.push({ sheet, reglas });
      } catch (e) {
        // hoja cross-origin sin CORS: se ignora, no rompe el análisis
      }
    });
    return resultado;
  }

  function muestraElementos(maxItems, raiz) {
    const todos = safeQueryAll('*', raiz);
    if (todos.length <= maxItems) return todos;
    const paso = Math.max(1, Math.floor(todos.length / maxItems));
    const muestra = [];
    for (let i = 0; i < todos.length && muestra.length < maxItems; i += paso) {
      muestra.push(todos[i]);
    }
    return muestra;
  }

  function urlAbsoluta(url) {
    try { return new URL(url, location.href).href; } catch (e) { return url || null; }
  }

  function nombreArchivoDeUrl(url) {
    try {
      const u = new URL(url, location.href);
      const partes = u.pathname.split('/').filter(Boolean);
      return partes.length ? partes[partes.length - 1] : u.pathname;
    } catch (e) {
      return String(url || '');
    }
  }

  // ==========================================================================
  // 1. SCRIPTS — orden de carga + dependencias + librerías reconocidas
  // ==========================================================================

  const LIBRERIAS_JS_CONOCIDAS = [
    [/jquery-ui/i, 'jQuery UI'],
    [/jquery(\.min|\.slim)?\.js/i, 'jQuery'],
    [/react-dom(\.min|\.production|\.development)?\.js/i, 'React DOM'],
    [/\breact(\.min|\.production|\.development)?\.js/i, 'React'],
    [/vue(\.global|\.runtime)?(\.min)?\.js/i, 'Vue'],
    [/angular(\.min)?\.js/i, 'AngularJS'],
    [/lodash(\.min)?\.js/i, 'Lodash'],
    [/underscore(\.min)?\.js/i, 'Underscore.js'],
    [/moment(\.min)?\.js/i, 'Moment.js'],
    [/dayjs(\.min)?\.js/i, 'Day.js'],
    [/axios(\.min)?\.js/i, 'Axios'],
    [/gsap|greensock/i, 'GSAP'],
    [/three(\.min)?\.js/i, 'Three.js'],
    [/\bd3(\.min)?\.js/i, 'D3.js'],
    [/chart(\.min)?\.js/i, 'Chart.js'],
    [/swiper/i, 'Swiper'],
    [/\baos\.js/i, 'AOS (Animate On Scroll)'],
    [/alpine(\.min)?\.js/i, 'Alpine.js'],
    [/htmx/i, 'HTMX'],
    [/bootstrap(\.bundle)?(\.min)?\.js/i, 'Bootstrap (JS)'],
    [/popper/i, 'Popper.js'],
    [/gtag\.js|analytics\.js|googletagmanager/i, 'Google Analytics / Tag Manager'],
    [/stripe\.js/i, 'Stripe.js'],
    [/hls\.js/i, 'HLS.js'],
    [/video(-)?js/i, 'Video.js'],
    [/leaflet/i, 'Leaflet'],
    [/mapbox-gl/i, 'Mapbox GL'],
    [/swup/i, 'Swup'],
    [/barba/i, 'Barba.js'],
    [/locomotive-scroll/i, 'Locomotive Scroll'],
    [/\blenis/i, 'Lenis (smooth scroll)'],
    [/lottie/i, 'Lottie'],
    [/fontawesome|font-awesome/i, 'Font Awesome (JS)'],
  ];

  function detectarLibreriaPorNombre(url) {
    if (!url) return null;
    for (const [regex, nombre] of LIBRERIAS_JS_CONOCIDAS) {
      if (regex.test(url)) return nombre;
    }
    return null;
  }

  // Imports ES module dentro de un script inline type="module". No sigue los
  // imports (no hay descarga), solo los enumera tal cual aparecen en el texto.
  function extraerImportsESModule(texto) {
    if (!texto) return [];
    const encontrados = new Set();
    const regexImport = /import\s+(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g;
    const regexDynImport = /import\(\s*['"]([^'"]+)['"]\s*\)/g;
    let m;
    while ((m = regexImport.exec(texto))) encontrados.add(m[1]);
    while ((m = regexDynImport.exec(texto))) encontrados.add(m[1]);
    return Array.from(encontrados);
  }

  function detectarScripts() {
    const nodos = safeQueryAll('script');
    return nodos.map((el, i) => {
      const src = el.src ? urlAbsoluta(el.getAttribute('src')) : null;
      const inline = !src;
      const tipoAttr = (el.getAttribute('type') || '').toLowerCase();
      let tipo = 'classic';
      if (tipoAttr === 'module') tipo = 'module';
      else if (tipoAttr && tipoAttr !== 'text/javascript' && tipoAttr !== 'application/javascript') tipo = tipoAttr; // json-ld, application/json, etc.

      const texto = inline ? (el.textContent || '') : '';

      return {
        orden: i,
        ubicacion: el.closest('head') ? 'head' : 'body',
        tipo,
        src,
        inline,
        async: !!el.async,
        defer: !!el.defer,
        crossorigin: el.getAttribute('crossorigin') || null,
        nomodule: el.hasAttribute('nomodule'),
        longitud_aprox: inline ? texto.length : null,
        libreria_detectada: src ? detectarLibreriaPorNombre(nombreArchivoDeUrl(src)) : null,
        imports_es_module: (tipo === 'module' && inline) ? extraerImportsESModule(texto) : [],
      };
    });
  }

  // ==========================================================================
  // 2. HOJAS CSS — orden + crítico vs diferido
  // ==========================================================================

  function detectarHojasCSS() {
    const nodos = safeQueryAll('link[rel="stylesheet"], link[rel="preload"][as="style"], style');
    return nodos.map((el, i) => {
      const esLink = el.tagName === 'LINK';
      const media = el.getAttribute('media') || 'all';
      const esPreload = esLink && el.getAttribute('rel') === 'preload';
      // Patrón habitual de "swap" para diferir CSS: <link rel="stylesheet"
      // media="print" onload="this.media='all'">. Se detecta por el propio
      // atributo media="print" combinado con un onload presente.
      const tieneSwapOnload = esLink && !!el.getAttribute('onload') && /media\s*=/.test(el.getAttribute('onload') || '');
      const esDiferido = esPreload || media === 'print' || tieneSwapOnload || el.disabled === true;

      return {
        orden: i,
        ubicacion: el.closest('head') ? 'head' : 'body',
        tipo: esLink ? 'link' : 'inline',
        href: esLink ? urlAbsoluta(el.getAttribute('href')) : null,
        media,
        preload: esPreload,
        disabled: el.disabled === true,
        critico: !esDiferido,
        diferido: esDiferido,
        longitud_aprox: !esLink ? (el.textContent || '').length : null,
      };
    });
  }

  // Secuencia real del documento (scripts + hojas CSS entremezclados, en el
  // orden en que el navegador los encuentra al parsear el HTML).
  function detectarSecuenciaDocumento() {
    const nodos = safeQueryAll('script, link[rel="stylesheet"], link[rel="preload"], style, link[rel="modulepreload"]');
    return nodos.map((el, i) => ({
      orden: i,
      ubicacion: el.closest('head') ? 'head' : 'body',
      tag: el.tagName.toLowerCase(),
      rel: el.getAttribute && el.getAttribute('rel') || null,
      src_o_href: el.src || el.href ? urlAbsoluta(el.src || el.getAttribute('href')) : null,
    }));
  }

  // ==========================================================================
  // 3. VARIABLES CSS Y FUENTES (nivel documento)
  // ==========================================================================

  function detectarVariablesCSS() {
    const root = {};
    const locales = [];
    const usadas = new Set();

    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.type !== CSSRule.STYLE_RULE || !r.style) return;
          const selector = r.selectorText || '';
          const esRoot = /^(:root|html)\b/i.test(selector.split(',')[0].trim());
          const declaraciones = {};
          let tieneVars = false;
          for (let i = 0; i < r.style.length; i++) {
            const prop = r.style[i];
            const valor = r.style.getPropertyValue(prop);
            if (prop.indexOf('--') === 0) {
              declaraciones[prop] = valor;
              tieneVars = true;
              if (esRoot) root[prop] = valor;
            }
            (valor.match(/var\(\s*(--[a-zA-Z0-9_-]+)/g) || []).forEach((ref) => usadas.add(ref.replace(/var\(\s*/, '')));
          }
          if (tieneVars && !esRoot) locales.push({ selector, variables: declaraciones });
        });
      } catch (e) { /* regla puntual inaccesible: se ignora */ }
    });

    return { root, locales, usadas: Array.from(usadas), total_definidas: Object.keys(root).length + locales.length };
  }

  function detectarFuentesDocumento() {
    const resultado = [];
    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.type !== CSSRule.FONT_FACE_RULE || !r.style) return;
          resultado.push({
            'font-family': r.style.getPropertyValue('font-family'),
            'font-weight': r.style.getPropertyValue('font-weight') || 'normal',
            'font-style': r.style.getPropertyValue('font-style') || 'normal',
            src: r.style.getPropertyValue('src'),
          });
        });
      } catch (e) { /* regla puntual inaccesible: se ignora */ }
    });
    return resultado;
  }

  // ==========================================================================
  // 4. SPRITES CSS — mismo background-image, distintas posiciones
  // ==========================================================================

  function normalizarUrlFondo(valorBackgroundImage) {
    const m = /url\((['"]?)(.*?)\1\)/.exec(valorBackgroundImage || '');
    return m ? urlAbsoluta(m[2]) : null;
  }

  function detectarSprites() {
    const grupos = new Map(); // url -> [{selectorAprox, posicion, tamano}]
    muestraElementos(3000).forEach((el) => {
      let cs;
      try { cs = getComputedStyle(el); } catch (e) { return; }
      const bg = cs.backgroundImage;
      if (!bg || bg === 'none') return;
      const url = normalizarUrlFondo(bg);
      if (!url) return;
      if (!grupos.has(url)) grupos.set(url, []);
      grupos.get(url).push({
        tag: el.tagName.toLowerCase(),
        clase: (el.className && typeof el.className === 'string') ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : null,
        posicion: cs.backgroundPosition,
        tamano: cs.backgroundSize,
      });
    });

    const sprites = [];
    grupos.forEach((usos, url) => {
      const posicionesUnicas = new Set(usos.map((u) => u.posicion));
      if (usos.length >= 2 && posicionesUnicas.size >= 2) {
        sprites.push({
          url,
          usos_detectados: usos.length,
          posiciones_distintas: posicionesUnicas.size,
          ejemplos: usos.slice(0, 12),
        });
      }
    });
    return sprites;
  }

  // ==========================================================================
  // 5. SVG
  // ==========================================================================

  function detectarSVG() {
    const inlineTotal = safeQueryAll('svg').length;
    const conSymbol = safeQueryAll('svg symbol').length > 0;
    const usos = safeQueryAll('use').map((u) => {
      const href = u.getAttribute('href') || u.getAttribute('xlink:href') || null;
      return href;
    }).filter(Boolean);

    const externosImg = safeQueryAll('img[src$=".svg" i]').map((img) => urlAbsoluta(img.getAttribute('src')));
    const externosLink = safeQueryAll('link[href$=".svg" i]').map((l) => urlAbsoluta(l.getAttribute('href')));

    return {
      inline_total: inlineTotal,
      es_sprite_de_iconos: conSymbol,
      referencias_use: Array.from(new Set(usos)),
      externos: Array.from(new Set([...externosImg, ...externosLink])),
    };
  }

  // ==========================================================================
  // 6. JSON EMBEBIDO
  // ==========================================================================

  function detectarJSON() {
    const scripts = safeQueryAll('script[type="application/json"], script[type="application/ld+json"]').map((el, i) => {
      const texto = el.textContent || '';
      let parseable = false;
      let claves = [];
      try {
        const obj = JSON.parse(texto);
        parseable = true;
        if (obj && typeof obj === 'object') claves = Array.isArray(obj) ? [`(array de ${obj.length} elementos)`] : Object.keys(obj).slice(0, 20);
      } catch (e) { /* no es JSON válido o está truncado; se registra igual */ }
      return {
        orden: i,
        id: el.id || null,
        tipo: el.getAttribute('type'),
        longitud_aprox: texto.length,
        parseable,
        claves_nivel_superior: claves,
      };
    });

    const externos = safeQueryAll('link[href$=".json" i]').map((l) => urlAbsoluta(l.getAttribute('href')));

    return {
      scripts_embebidos: scripts,
      externos,
      nota_runtime: 'El JSON obtenido en tiempo de ejecución vía fetch/XHR (APIs, datos dinámicos) no se repite acá: ya se captura por separado en api/requests.json cuando el Inspector de APIs estuvo activo durante la navegación.',
    };
  }

  // ==========================================================================
  // 7. ANIMACIONES
  // ==========================================================================

  function detectarKeyframes() {
    const resultado = [];
    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.type === CSSRule.KEYFRAMES_RULE) {
            resultado.push({ nombre: r.name, pasos: r.cssRules ? r.cssRules.length : 0 });
          }
        });
      } catch (e) { /* regla puntual inaccesible: se ignora */ }
    });
    return resultado;
  }

  function detectarAnimaciones() {
    const keyframes = detectarKeyframes();
    const nombresEnUso = new Set();
    let elementosAnimados = 0;
    let elementosConTransicion = 0;
    let usaScrollTimeline = false;

    muestraElementos(3000).forEach((el) => {
      let cs;
      try { cs = getComputedStyle(el); } catch (e) { return; }
      if (cs.animationName && cs.animationName !== 'none') {
        elementosAnimados++;
        cs.animationName.split(',').forEach((n) => nombresEnUso.add(n.trim()));
      }
      if (cs.transitionDuration && cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0)) {
        elementosConTransicion++;
      }
    });

    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.cssText && /animation-timeline\s*:/i.test(r.cssText)) usaScrollTimeline = true;
        });
      } catch (e) { /* ignorar */ }
    });

    return {
      keyframes_definidos: keyframes,
      nombres_en_uso: Array.from(nombresEnUso),
      elementos_con_animacion_activa_aprox: elementosAnimados,
      elementos_con_transicion_aprox: elementosConTransicion,
      usa_scroll_driven_animations: usaScrollTimeline,
    };
  }

  // ==========================================================================
  // 8. OBSERVERS (heurística) — ver limitaciones en el encabezado del archivo
  // ==========================================================================

  function detectarObservers() {
    let menorIntersection = 0;
    let menorMutation = 0;
    safeQueryAll('script:not([src])').forEach((el) => {
      const texto = el.textContent || '';
      if (/new\s+IntersectionObserver/.test(texto)) menorIntersection++;
      if (/new\s+MutationObserver/.test(texto)) menorMutation++;
    });

    const lazyLoading = safeQueryAll('img[loading="lazy"], iframe[loading="lazy"]').length;
    const clasesScrollReveal = safeQueryAll(
      '[class*="aos-"], [class*="wow"], [class*="reveal"], [class*="lazyload"], [class*="lazy-load"], [data-aos], [data-observe]'
    ).length;

    return {
      intersection_observer: {
        instanciado_en_scripts_inline: menorIntersection,
        indicios_indirectos: { atributo_loading_lazy: lazyLoading, clases_scroll_reveal: clasesScrollReveal },
      },
      mutation_observer: {
        instanciado_en_scripts_inline: menorMutation,
      },
      limitacion: 'Los scripts externos (con src) no se descargan ni se leen: si el observer se crea dentro de un bundle externo, no se refleja acá. Esta detección es heurística, no una traza real de ejecución.',
    };
  }

  // ==========================================================================
  // 9. CUSTOM ELEMENTS Y SHADOW DOM
  // ==========================================================================

  function detectarCustomElements() {
    const tags = new Set();
    safeQueryAll('*').forEach((el) => {
      const tag = el.tagName ? el.tagName.toLowerCase() : '';
      if (tag.indexOf('-') > 0) tags.add(tag);
    });

    return Array.from(tags).map((tag) => {
      let definido = false;
      let constructorNombre = null;
      try {
        if (window.customElements && typeof window.customElements.get === 'function') {
          const ctor = window.customElements.get(tag);
          definido = !!ctor;
          constructorNombre = ctor ? (ctor.name || null) : null;
        }
      } catch (e) { /* customElements no accesible: se deja como no definido */ }
      const ejemplo = document.querySelector(tag);
      return {
        tag,
        definido_en_registry: definido,
        constructor: constructorNombre,
        tiene_shadow_root_abierto: !!(ejemplo && ejemplo.shadowRoot),
      };
    });
  }

  function detectarShadowDOM() {
    const abiertos = [];
    muestraElementos(4000).forEach((el) => {
      if (el.shadowRoot) {
        abiertos.push({ tag: el.tagName.toLowerCase(), modo: 'open' });
      }
    });
    return {
      total_abiertos_detectados: abiertos.length,
      elementos: abiertos.slice(0, 100),
      nota: 'Shadow DOM en modo "closed" es intencionalmente inaccesible desde fuera de la página (limitación de la plataforma, no de esta extensión); no se puede contar ni reconstruir.',
    };
  }

  // ==========================================================================
  // 10. FRAMEWORK — reutiliza window.CDEAnalysis (no se recalcula)
  // ==========================================================================

  const PRIORIDAD_FRAMEWORK = ['Next.js', 'Nuxt', 'Astro', 'Angular', 'AngularJS (1.x)', 'Vue', 'React', 'Svelte', 'Solid', 'Preact'];

  function obtenerFrameworkInfo() {
    const cache = (window.CDEAnalysis && typeof window.CDEAnalysis.obtenerCache === 'function') ? window.CDEAnalysis.obtenerCache() : null;
    if (!cache) {
      return {
        analisis_disponible: false,
        frameworks_detectados: [],
        librerias_css_detectadas: [],
        principal: null,
        nota: 'El panel "📊 Análisis" todavía no se ejecutó en esta carga de página, así que no hay detección de framework disponible. Abrí ese panel (o exportá el proyecto después de abrirlo) para que este reporte incluya el framework detectado.',
      };
    }
    const nombres = (cache.frameworks || []).map((f) => f.nombre);
    let principal = null;
    for (const candidato of PRIORIDAD_FRAMEWORK) {
      if (nombres.includes(candidato)) { principal = candidato; break; }
    }
    if (!principal && nombres.length) principal = nombres[0];

    return {
      analisis_disponible: true,
      frameworks_detectados: cache.frameworks || [],
      librerias_css_detectadas: cache.librerias || [],
      principal,
    };
  }

  // ==========================================================================
  // 11. PLAN DE RECONSTRUCCIÓN según framework detectado
  // ==========================================================================

  const PLANES_RECONSTRUCCION = {
    'Next.js': {
      motor_recomendado: 'Next.js (React + Node.js)',
      estructura_sugerida: ['app/ o pages/', 'components/', 'public/', 'styles/', 'next.config.js', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npx create-next-app@latest`.',
        'Volcar el markup capturado (tree.json/index.html) como punto de partida de los componentes de app/ o pages/.',
        'Mover los assets descargados (assets/images, assets/fonts, etc.) a public/.',
        'Trasladar styles.css/variables.css a styles/ o a CSS Modules por componente.',
        'Reimplementar la lógica dinámica: Next embebe React, por lo que el HTML capturado es el resultado ya renderizado, no el código fuente de los componentes.',
      ],
    },
    'Nuxt': {
      motor_recomendado: 'Nuxt (Vue + Node.js)',
      estructura_sugerida: ['pages/', 'components/', 'layouts/', 'public/', 'assets/', 'nuxt.config.ts', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npx nuxi init`.',
        'Usar el markup capturado como referencia visual para reconstruir pages/ y components/.',
        'Mover los assets descargados a public/ o assets/ según corresponda.',
        'Trasladar styles.css/variables.css a assets/css/ o a los bloques <style> de cada componente .vue.',
      ],
    },
    'Astro': {
      motor_recomendado: 'Astro',
      estructura_sugerida: ['src/pages/', 'src/components/', 'src/layouts/', 'public/', 'astro.config.mjs', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npm create astro@latest`.',
        'Convertir el HTML capturado en archivos .astro dentro de src/pages/.',
        'Mover assets descargados a public/.',
        'Trasladar styles.css/variables.css como estilos globales o scoped por componente.',
      ],
    },
    'React': {
      motor_recomendado: 'Vite + React (o Create React App)',
      estructura_sugerida: ['src/', 'src/components/', 'public/', 'package.json', 'vite.config.js'],
      pasos: [
        'Crear un proyecto base con `npm create vite@latest -- --template react`.',
        'Usar tree.json/layout.json para identificar los bloques repetidos del árbol capturado y convertirlos en componentes .jsx.',
        'Mover assets descargados a public/ o src/assets/.',
        'Trasladar styles.css/variables.css a src/ (globales) o CSS Modules por componente.',
        'El HTML capturado es el DOM ya renderizado por React; la lógica de estado/props original no es recuperable desde afuera, solo su resultado visual.',
      ],
    },
    'Vue': {
      motor_recomendado: 'Vite + Vue',
      estructura_sugerida: ['src/', 'src/components/', 'public/', 'package.json', 'vite.config.js'],
      pasos: [
        'Crear un proyecto base con `npm create vite@latest -- --template vue`.',
        'Convertir las secciones repetidas del árbol capturado en componentes .vue de un solo archivo.',
        'Mover assets descargados a public/ o src/assets/.',
        'Trasladar styles.css/variables.css a bloques <style> globales o scoped.',
      ],
    },
    'Angular': {
      motor_recomendado: 'Angular CLI',
      estructura_sugerida: ['src/app/', 'src/assets/', 'angular.json', 'package.json'],
      pasos: [
        'Crear un proyecto base con `ng new`.',
        'Convertir el árbol capturado en componentes bajo src/app/.',
        'Mover assets descargados a src/assets/.',
        'Trasladar styles.css/variables.css a los estilos globales o por componente.',
      ],
    },
    'AngularJS (1.x)': {
      motor_recomendado: 'AngularJS 1.x (legacy, sin build moderno obligatorio)',
      estructura_sugerida: ['app/', 'app/controllers/', 'app/views/', 'assets/'],
      pasos: [
        'Reconstruir index.html con los <script> de AngularJS en el mismo orden detectado.',
        'Recrear los controladores/vistas a partir del markup y directivas (ng-*) observadas en el árbol capturado.',
        'Mover assets descargados a assets/.',
      ],
    },
    'Svelte': {
      motor_recomendado: 'SvelteKit (o Vite + Svelte)',
      estructura_sugerida: ['src/routes/', 'src/lib/', 'static/', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npm create svelte@latest`.',
        'Convertir las secciones repetidas del árbol capturado en componentes .svelte.',
        'Mover assets descargados a static/.',
        'Trasladar styles.css/variables.css a estilos globales o scoped por componente.',
      ],
    },
    'Solid': {
      motor_recomendado: 'Vite + Solid',
      estructura_sugerida: ['src/', 'src/components/', 'public/', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npm create vite@latest -- --template solid`.',
        'Convertir las secciones repetidas del árbol capturado en componentes .jsx/.tsx de Solid.',
        'Mover assets descargados a public/.',
      ],
    },
    'Preact': {
      motor_recomendado: 'Vite + Preact',
      estructura_sugerida: ['src/', 'src/components/', 'public/', 'package.json'],
      pasos: [
        'Crear un proyecto base con `npm create vite@latest -- --template preact`.',
        'Convertir las secciones repetidas del árbol capturado en componentes .jsx.',
        'Mover assets descargados a public/.',
      ],
    },
    'default': {
      motor_recomendado: 'Ninguno — sitio estático (HTML/CSS/JS)',
      estructura_sugerida: ['index.html', 'styles.css', 'variables.css', 'fonts.css', 'scripts/', 'assets/'],
      pasos: [
        'No se detectó ningún framework de UI: index.html/styles.css/variables.css/fonts.css ya generados por esta extensión son el punto de partida directo.',
        'Ordenar los scripts propios dentro de scripts/ respetando exactamente el orden de scripts.json (async/defer/module tal como fueron detectados).',
        'Servir assets/ tal cual la estructura de carpetas ya preparada por el gestor de assets.',
      ],
    },
  };

  function construirPlanReconstruccion(frameworkInfo) {
    const clave = frameworkInfo.principal && PLANES_RECONSTRUCCION[frameworkInfo.principal]
      ? frameworkInfo.principal
      : 'default';
    const plan = PLANES_RECONSTRUCCION[clave];
    return {
      framework_base: clave === 'default' ? null : clave,
      ...plan,
      advertencia: 'Guía orientativa basada en patrones típicos de cada framework. El HTML/CSS capturado es el resultado ya renderizado; no reemplaza revisar el código fuente real del sitio (a menudo minificado/bundleado) para una reconstrucción 1:1 de la lógica interna.',
    };
  }

  // ==========================================================================
  // 12. ESTRUCTURA DE CARPETAS SUGERIDA (combina plan + assets ya preparados)
  // ==========================================================================

  function construirEstructuraCarpetas(plan, assetManagerResult) {
    const carpetasAssets = (assetManagerResult && assetManagerResult.carpetas)
      ? Object.values(assetManagerResult.carpetas)
      : ['images', 'svg', 'fonts', 'icons', 'backgrounds'];

    const rutas = new Set();
    plan.estructura_sugerida.forEach((r) => rutas.add(r));
    carpetasAssets.forEach((c) => rutas.add(`assets/${c}/`));
    rutas.add('reconstruccion/estructura.json');
    rutas.add('reconstruccion/dependencias.json');
    rutas.add('reconstruccion/assets.json');
    rutas.add('reconstruccion/scripts.json');
    rutas.add('reconstruccion/framework.json');

    return Array.from(rutas);
  }

  // ==========================================================================
  // API PRINCIPAL — analizar() reúne todas las secciones (síncrono)
  // ==========================================================================

  function analizar(opciones = {}) {
    const assetManagerResult = opciones.assetManagerResult || null;

    const scripts = detectarScripts();
    const hojasCss = detectarHojasCSS();
    const secuenciaDocumento = detectarSecuenciaDocumento();
    const variables = detectarVariablesCSS();
    const fuentes = detectarFuentesDocumento();
    const sprites = detectarSprites();
    const svg = detectarSVG();
    const json = detectarJSON();
    const animaciones = detectarAnimaciones();
    const observers = detectarObservers();
    const customElements = detectarCustomElements();
    const shadowDom = detectarShadowDOM();
    const framework = obtenerFrameworkInfo();
    const plan = construirPlanReconstruccion(framework);
    const estructuraCarpetas = construirEstructuraCarpetas(plan, assetManagerResult);

    const scriptsExternos = scripts.filter((s) => !s.inline);
    const librerias = Array.from(new Set(scripts.map((s) => s.libreria_detectada).filter(Boolean)));

    return {
      version: VERSION,
      url: location.href,
      timestamp: Date.now(),

      orden_carga: {
        scripts,
        hojas_css: hojasCss,
        secuencia_documento: secuenciaDocumento,
      },

      dependencias: {
        scripts_externos: scriptsExternos.map((s) => ({ src: s.src, async: s.async, defer: s.defer, tipo: s.tipo, libreria_detectada: s.libreria_detectada })),
        librerias_js_detectadas: librerias,
        imports_es_module: scripts.filter((s) => s.imports_es_module.length).map((s) => ({ orden: s.orden, imports: s.imports_es_module })),
        hojas_css_externas: hojasCss.filter((h) => h.tipo === 'link').map((h) => ({ href: h.href, critico: h.critico, diferido: h.diferido })),
        nota: 'Solo se listan dependencias observables desde afuera (URLs, atributos, imports en scripts inline). El contenido de scripts externos no se descarga.',
      },

      css: {
        variables_documento: variables,
        fuentes_documento: fuentes,
        hojas_criticas: hojasCss.filter((h) => h.critico),
        hojas_diferidas: hojasCss.filter((h) => h.diferido),
      },

      assets_especiales: {
        sprites_css: sprites,
        svg,
        json,
      },

      animaciones,
      observers,
      custom_elements: customElements,
      shadow_dom: shadowDom,
      framework,
      plan_reconstruccion: plan,
      estructura_carpetas_sugerida: estructuraCarpetas,

      notas_y_limitaciones: [
        'Detección 100% de solo lectura sobre el DOM/CSSOM actual: no ejecuta, instrumenta ni modifica el sitio.',
        'Scripts externos no se descargan: la detección de librerías/imports en ellos se limita al nombre del archivo.',
        'La detección de framework se reutiliza del panel "📊 Análisis" (window.CDEAnalysis); si ese panel no corrió antes, framework.principal queda en null.',
        'Shadow DOM cerrado y observers dentro de bundles externos no son accesibles desde fuera de la página.',
      ],
    };
  }

  // --------------------------------------------------------------------
  // Arma el CONTENIDO (objetos JS, sin serializar) de cada uno de los 5
  // archivos pedidos. project-exporter.js decide cómo serializarlos
  // (jsonSeguro) y dónde ubicarlos dentro del ZIP, igual que hace con el
  // resto de los archivos del proyecto.
  // --------------------------------------------------------------------
  function generarArchivosJson(resultado) {
    return {
      estructura: {
        generado_en: new Date(resultado.timestamp).toISOString(),
        url: resultado.url,
        estructura_sugerida: resultado.estructura_carpetas_sugerida,
        framework_base: resultado.plan_reconstruccion.framework_base,
      },
      dependencias: {
        generado_en: new Date(resultado.timestamp).toISOString(),
        url: resultado.url,
        ...resultado.dependencias,
      },
      assets: {
        generado_en: new Date(resultado.timestamp).toISOString(),
        url: resultado.url,
        sprites_css: resultado.assets_especiales.sprites_css,
        svg: resultado.assets_especiales.svg,
        json: resultado.assets_especiales.json,
        fuentes_documento: resultado.css.fuentes_documento,
        variables_css: resultado.css.variables_documento,
      },
      scripts: {
        generado_en: new Date(resultado.timestamp).toISOString(),
        url: resultado.url,
        orden_carga: resultado.orden_carga,
        animaciones: resultado.animaciones,
        observers: resultado.observers,
        custom_elements: resultado.custom_elements,
        shadow_dom: resultado.shadow_dom,
      },
      framework: {
        generado_en: new Date(resultado.timestamp).toISOString(),
        url: resultado.url,
        framework: resultado.framework,
        plan_reconstruccion: resultado.plan_reconstruccion,
      },
    };
  }

  window.CDEReconstruction = {
    version: VERSION,
    analizar,             // (opciones?: { assetManagerResult }) => resultado completo (síncrono)
    generarArchivosJson,  // (resultado) => { estructura, dependencias, assets, scripts, framework }
  };
})();
