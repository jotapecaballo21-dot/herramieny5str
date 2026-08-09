// ============================================================================
// RONDA 14 — MÓDULO DE ANÁLISIS AUTOMÁTICO DE PÁGINA
// ============================================================================
// Este módulo es ADITIVO e INDEPENDIENTE: no toca ninguna función existente
// de content.js, project-exporter.js, asset-manager.js, etc. Corre en el
// mismo "isolated world" que content.js (ver manifest.json) y expone su API
// pública en window.CDEAnalysis, siguiendo el mismo patrón que
// window.CDEExport, window.CDEApiInspector, window.CDEAssetManager...
//
// Responsabilidad única: detectar automáticamente
//   - Framework de UI utilizado (React, Vue, Angular, Next, Nuxt, Astro,
//     Svelte, Preact, Solid)
//   - Librerías / frameworks CSS (Bootstrap, Tailwind, Bulma, Foundation,
//     Material UI, Chakra UI, Styled Components, Emotion)
//   - Recursos presentes en la página (fuentes, variables CSS, SVG, canvas,
//     video, audio, PDF, JSON, Shadow DOM, Web Components)
//   - Estadísticas generales (nodos, imágenes, SVG, scripts, hojas CSS,
//     variables CSS, fuentes, assets, peso aproximado)
//
// El análisis se ejecuta UNA sola vez por carga de página y el resultado se
// cachea en memoria (variable de módulo `_cache`). Llamadas posteriores a
// analizar() devuelven el resultado cacheado a menos que se pida forzar el
// recálculo explícitamente (botón "Recalcular" en el panel).
// ============================================================================

(() => {
  if (window.CDEAnalysis) return; // evita doble inicialización si el script se inyecta más de una vez

  const VERSION = '1.0.0-ronda14';

  let _cache = null; // resultado del último análisis completo
  let _analizando = null; // Promise en curso, para no duplicar trabajo si se llama en paralelo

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

  // Recorre document.styleSheets con manejo de errores (hojas cross-origin
  // sin CORS lanzan al leer .cssRules). Devuelve la lista de CSSRuleList
  // accesibles junto con su hoja de origen.
  function hojasAccesibles() {
    const resultado = [];
    Array.from(document.styleSheets || []).forEach((sheet) => {
      try {
        const reglas = sheet.cssRules || sheet.rules;
        if (reglas) resultado.push({ sheet, reglas });
      } catch (e) {
        // hoja cross-origin sin permiso de lectura: se ignora, no rompe el análisis
      }
    });
    return resultado;
  }

  // Texto plano de cada hoja accesible (para heurísticas por contenido,
  // p. ej. detectar el comentario de banner "tailwindcss" en dev builds).
  function textoDeHojas() {
    let texto = '';
    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => { texto += (r.cssText || '') + '\n'; });
      } catch (e) { /* ignorar regla puntual inaccesible */ }
    });
    return texto;
  }

  // Muestra acotada de elementos del DOM para heurísticas costosas (no se
  // recorre el árbol completo para no penalizar páginas enormes).
  function muestraElementos(maxItems) {
    const todos = safeQueryAll('*');
    if (todos.length <= maxItems) return todos;
    const paso = Math.max(1, Math.floor(todos.length / maxItems));
    const muestra = [];
    for (let i = 0; i < todos.length && muestra.length < maxItems; i += paso) {
      muestra.push(todos[i]);
    }
    return muestra;
  }

  function tieneAlgunaClaseQueEmpieceCon(el, prefijos) {
    if (!el.classList || !el.classList.length) return false;
    for (const c of el.classList) {
      for (const p of prefijos) {
        if (c.indexOf(p) === 0) return true;
      }
    }
    return false;
  }

  // --------------------------------------------------------------------
  // 1. DETECCIÓN DE FRAMEWORK
  // --------------------------------------------------------------------

  function detectarFrameworks() {
    const encontrados = [];
    const agregar = (nombre, detalle) => {
      if (!encontrados.some((f) => f.nombre === nombre)) {
        encontrados.push({ nombre, detalle: detalle || null });
      }
    };

    const muestra = muestraElementos(400);
    const html = document.documentElement;
    const metaGenerator = (document.querySelector('meta[name="generator"]') || {}).content || '';

    // ---- Next.js (se chequea antes que React porque Next embebe React) ----
    if (window.__NEXT_DATA__ || document.getElementById('__next') || safeQueryAll('script[src*="/_next/"]').length) {
      agregar('Next.js', window.__NEXT_DATA__ ? 'window.__NEXT_DATA__ detectado' : 'assets /_next/ detectados');
    }

    // ---- Nuxt ----
    if (window.__NUXT__ || document.getElementById('__nuxt') || document.getElementById('__layout') || safeQueryAll('script[src*="/_nuxt/"]').length) {
      agregar('Nuxt', window.__NUXT__ ? 'window.__NUXT__ detectado' : 'assets /_nuxt/ detectados');
    }

    // ---- Astro ----
    if (safeQueryAll('astro-island').length || html.hasAttribute('data-astro-cid') || /astro/i.test(metaGenerator)) {
      agregar('Astro', safeQueryAll('astro-island').length ? '<astro-island> detectado' : 'meta generator');
    }

    // ---- React (y Preact, que imita su API) ----
    if (window.React || window.__REACT_DEVTOOLS_GLOBAL_HOOK__ || document.querySelector('[data-reactroot]')) {
      agregar('React', 'window.React o data-reactroot');
    } else {
      const tieneFiber = muestra.some((el) => Object.keys(el).some((k) => k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactContainer$') === 0 || k.indexOf('__reactProps$') === 0));
      if (tieneFiber) agregar('React', 'propiedades internas __reactFiber$ detectadas');
    }

    // ---- Preact ----
    if (window.preact || window.__PREACT_DEVTOOLS__) {
      agregar('Preact', 'window.preact detectado');
    } else {
      const tienePreact = muestra.some((el) => Object.keys(el).some((k) => k.indexOf('__preactattr_') === 0 || k.indexOf('_component') === 0 || k.indexOf('__k') === 0));
      if (tienePreact && !encontrados.some((f) => f.nombre === 'React')) agregar('Preact', 'propiedades internas __k / __preactattr_ detectadas');
    }

    // ---- Vue ----
    if (window.Vue || window.__VUE__) {
      agregar('Vue', 'window.Vue detectado');
    } else {
      const tieneVue = muestra.some((el) => el.__vue__ || el.__vue_app__ || (el.getAttributeNames && el.getAttributeNames().some((a) => a.indexOf('data-v-') === 0)));
      if (tieneVue) agregar('Vue', 'atributos data-v-* / __vue__ detectados');
    }

    // ---- Angular (2+) ----
    if (window.ng || document.querySelector('[ng-version]') || html.hasAttribute('ng-version')) {
      const el = document.querySelector('[ng-version]');
      agregar('Angular', el ? `versión ${el.getAttribute('ng-version')}` : 'window.ng detectado');
    } else if (window.angular) {
      agregar('AngularJS (1.x)', 'window.angular detectado');
    }

    // ---- Svelte ----
    const tieneSvelte = muestra.some((el) => tieneAlgunaClaseQueEmpieceCon(el, ['svelte-']));
    if (tieneSvelte || window.__svelte) agregar('Svelte', 'clases svelte-* detectadas');

    // ---- Solid ----
    if (window._$HY || window._$DX_DELEGATE) {
      agregar('Solid', 'globals de hidratación de solid-js detectados');
    } else {
      const tieneSolid = muestra.some((el) => el.hasAttribute && el.hasAttribute('data-hk'));
      if (tieneSolid) agregar('Solid', 'atributo data-hk (SolidStart) detectado');
    }

    // ---- Lit (Web Components) ----
    const tieneLit = muestra.some((el) => el.shadowRoot && el.tagName && el.tagName.indexOf('-') !== -1)
      && (window.litElementVersions || window.litHtmlVersions || safeQueryAll('script[src*="lit-element"], script[src*="lit-html"], script[src*="/lit@"]').length);
    if (window.litElementVersions || window.litHtmlVersions) {
      agregar('Lit', 'window.litElementVersions / litHtmlVersions detectado');
    } else if (tieneLit) {
      agregar('Lit', 'custom elements con Shadow DOM y assets de lit detectados');
    }

    // ---- CMS / e-commerce (backend, se infieren desde marcas livianas:
    // atributos src/href y cookies — nunca se serializa outerHTML completo,
    // para no pagar un costo O(n) extra en páginas grandes) ----
    const assetsUrls = safeQueryAll('script[src], link[href]')
      .map((n) => n.src || n.href || '')
      .join(' ');
    if (/wp-content|wp-includes/i.test(assetsUrls) || document.querySelector('meta[name="generator"][content*="WordPress" i]')) {
      agregar('WordPress', 'rutas /wp-content/ o /wp-includes/ detectadas');
    }
    if (window.Shopify || /cdn\.shopify\.com/i.test(assetsUrls)) {
      agregar('Shopify', 'window.Shopify o assets cdn.shopify.com detectados');
    }
    if (/\/skin\/frontend\/|\/static\/frontend\//i.test(assetsUrls) || window.Mage) {
      agregar('Magento', 'rutas /skin|static/frontend/ o window.Mage detectadas');
    }
    if (document.querySelector('meta[name="generator"][content*="Drupal" i]') || document.querySelector('body[class*="page-node-"]') || /\/sites\/default\/files\//i.test(assetsUrls)) {
      agregar('Drupal', 'meta generator o rutas /sites/default/files/ detectadas');
    }
    if (document.querySelector('meta[name="csrf-token"]') && (document.querySelector('script[src*="/build/"]') || /laravel_session/i.test(document.cookie))) {
      agregar('Laravel', 'meta csrf-token junto a cookie laravel_session detectada');
    }
    if (/PHPSESSID/.test(document.cookie) && document.querySelector('input[name="_csrf_token"], input[name="_token"]')) {
      agregar('Symfony', 'input _csrf_token/_token (Symfony Forms) detectado');
    }
    if (document.querySelector('input[name="csrfmiddlewaretoken"]') || /csrftoken=/.test(document.cookie)) {
      agregar('Django', 'input csrfmiddlewaretoken o cookie csrftoken detectada');
    }
    if (document.querySelector('meta[name="csrf-param"][content="authenticity_token"]') || document.querySelector('input[name="authenticity_token"]')) {
      agregar('Ruby on Rails', 'meta csrf-param authenticity_token detectado');
    }
    if (/\.aspxauth=|__RequestVerificationToken/i.test(document.cookie) || document.querySelector('input[name="__RequestVerificationToken"], input[name="__VIEWSTATE"]')) {
      agregar('ASP.NET', 'input __RequestVerificationToken/__VIEWSTATE o cookie .ASPXAUTH detectada');
    }
    if (document.querySelector('meta[name="generator"][content*="Express" i], meta[name="generator"][content*="Node" i]')) {
      agregar('Node.js / Express', 'meta generator con Node/Express detectado');
    }

    return encontrados;
  }

  // --------------------------------------------------------------------
  // 2. DETECCIÓN DE LIBRERÍAS CSS
  // --------------------------------------------------------------------

  function detectarLibreriasCSS() {
    const encontrados = [];
    const agregar = (nombre, detalle) => {
      if (!encontrados.some((f) => f.nombre === nombre)) {
        encontrados.push({ nombre, detalle: detalle || null });
      }
    };

    const hrefs = safeQueryAll('link[rel="stylesheet"]').map((l) => l.href || '').join(' ')
      + ' ' + safeQueryAll('script[src]').map((s) => s.src || '').join(' ');
    const muestra = muestraElementos(600);
    const clasesVistas = new Set();
    muestra.forEach((el) => { if (el.classList) el.classList.forEach((c) => clasesVistas.add(c)); });
    const textoHojas = textoDeHojas();

    // ---- Bootstrap ----
    if (/bootstrap/i.test(hrefs) || window.bootstrap || clasesVistas.has('navbar-expand-lg') || clasesVistas.has('container-fluid') || [...clasesVistas].some((c) => /^col-(xs|sm|md|lg|xl)?-?\d+$/.test(c))) {
      agregar('Bootstrap', 'assets o clases utilitarias (container-fluid, col-*, navbar-expand-*)');
    }

    // ---- Tailwind CSS ----
    const clasesTailwindLike = [...clasesVistas].filter((c) => /^(sm:|md:|lg:|xl:|2xl:|dark:|hover:|focus:)?-?(flex|grid|px|py|pt|pb|pl|pr|mx|my|mt|mb|ml|mr|text|bg|border|rounded|shadow|w-|h-|gap|items-|justify-)/.test(c));
    if (/tailwindcss/i.test(textoHojas) || /tailwind/i.test(hrefs) || clasesTailwindLike.length >= 15) {
      agregar('Tailwind CSS', clasesTailwindLike.length >= 15 ? `${clasesTailwindLike.length} clases utilitarias detectadas` : 'referencia a tailwindcss detectada');
    }

    // ---- Bulma ----
    if (/bulma/i.test(hrefs) || clasesVistas.has('navbar-burger') || (clasesVistas.has('columns') && [...clasesVistas].some((c) => c.indexOf('is-') === 0))) {
      agregar('Bulma', 'assets o clases columns / is-* / navbar-burger');
    }

    // ---- Foundation ----
    if (/foundation/i.test(hrefs) || (clasesVistas.has('grid-x') && clasesVistas.has('cell'))) {
      agregar('Foundation', 'assets o clases grid-x / cell');
    }

    // ---- Material UI (MUI) ----
    if ([...clasesVistas].some((c) => c.indexOf('Mui') === 0) || document.querySelector('[class*="MuiButtonBase"]')) {
      agregar('Material UI', 'clases con prefijo Mui* detectadas');
    }

    // ---- Chakra UI ----
    if ([...clasesVistas].some((c) => c.indexOf('chakra-') === 0) || /--chakra-/.test(textoHojas)) {
      agregar('Chakra UI', 'clases chakra-* o variables --chakra-* detectadas');
    }

    // ---- Styled Components ----
    if (document.querySelector('style[data-styled], style[data-styled-version]') || [...clasesVistas].some((c) => /^sc-[a-zA-Z0-9]{6,}$/.test(c))) {
      agregar('Styled Components', 'style[data-styled] o clases sc-* detectadas');
    }

    // ---- Emotion ----
    if (document.querySelector('style[data-emotion], meta[name="emotion-insertion-point"]')) {
      agregar('Emotion', 'style[data-emotion] o meta emotion-insertion-point detectado');
    }

    // ---- shadcn/ui ----
    // No es una librería que se referencia por <link>/<script> (el código
    // se copia al proyecto), así que se infiere por la combinación de sus
    // señales típicas: primitivas Radix UI (de las que se compone) +
    // variables CSS --radius/--background que genera su tema por defecto.
    const tieneRadix = safeQueryAll('[data-radix-collection-item], [data-state][data-radix-collection-item], [data-radix-popper-content-wrapper]').length > 0
      || muestra.some((el) => el.hasAttribute && (el.hasAttribute('data-radix-collection-item') || el.hasAttribute('data-radix-popper-content-wrapper')));
    if (tieneRadix && (/--radius\s*:/.test(textoHojas) || clasesVistas.has('border-input') || clasesVistas.has('bg-background'))) {
      agregar('shadcn/ui', 'primitivas Radix UI + variables de tema --radius/--background detectadas');
    }

    return encontrados;
  }

  // --------------------------------------------------------------------
  // 3. DETECCIÓN DE RECURSOS
  // --------------------------------------------------------------------

  function detectarFuentes() {
    const nombres = new Set();
    try {
      if (document.fonts && document.fonts.forEach) {
        document.fonts.forEach((f) => nombres.add(f.family));
      }
    } catch (e) { /* API no disponible */ }
    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.type === CSSRule.FONT_FACE_RULE && r.style) {
            const fam = (r.style.getPropertyValue('font-family') || '').replace(/["']/g, '').trim();
            if (fam) nombres.add(fam);
          }
        });
      } catch (e) { /* ignorar regla puntual inaccesible */ }
    });
    return Array.from(nombres).filter(Boolean);
  }

  function detectarVariablesCSS() {
    const nombres = new Set();
    hojasAccesibles().forEach(({ reglas }) => {
      try {
        Array.from(reglas).forEach((r) => {
          if (r.style) {
            for (let i = 0; i < r.style.length; i++) {
              const prop = r.style[i];
              if (prop && prop.indexOf('--') === 0) nombres.add(prop);
            }
          }
        });
      } catch (e) { /* ignorar regla puntual inaccesible */ }
    });
    return Array.from(nombres);
  }

  function contarShadowDOM() {
    // Solo se pueden detectar shadow roots en modo "open"; los "closed" son
    // intencionalmente inaccesibles desde fuera y no cuentan (limitación de
    // la plataforma, no del análisis).
    let n = 0;
    muestraElementos(2000).forEach((el) => { if (el.shadowRoot) n += 1; });
    return n;
  }

  function detectarWebComponents() {
    const tags = new Set();
    safeQueryAll('*').forEach((el) => {
      const tag = el.tagName ? el.tagName.toLowerCase() : '';
      if (tag.indexOf('-') > 0) tags.add(tag);
    });
    return Array.from(tags);
  }

  function detectarRecursos() {
    const fuentes = detectarFuentes();
    const variablesCss = detectarVariablesCSS();
    const svg = safeQueryAll('svg').length + safeQueryAll('img[src$=".svg" i]').length;
    const canvas = safeQueryAll('canvas').length;
    const videos = safeQueryAll('video').length;
    const audios = safeQueryAll('audio').length;
    const pdfs = safeQueryAll('a[href$=".pdf" i], embed[type="application/pdf"], object[type="application/pdf"]').length;
    const jsons = safeQueryAll('script[type="application/json"], script[type="application/ld+json"], link[href$=".json" i]').length;
    const webComponents = detectarWebComponents();

    return {
      fuentes,
      variablesCss,
      svg,
      canvas,
      videos,
      audios,
      pdfs,
      jsons,
      shadowDom: contarShadowDOM(),
      webComponents,
    };
  }

  // --------------------------------------------------------------------
  // 4. ESTADÍSTICAS GENERALES
  // --------------------------------------------------------------------

  function pesoAproximadoBytes() {
    // Suma vía Performance API (Resource Timing): decodedBodySize / transferSize
    // cuando el navegador los expone (mismo origen o Timing-Allow-Origin).
    // Los recursos cross-origin sin ese header devuelven 0, así que el total
    // es una estimación conservadora, no un valor exacto.
    let total = 0;
    try {
      const entradas = performance.getEntriesByType('resource') || [];
      entradas.forEach((e) => { total += e.decodedBodySize || e.transferSize || e.encodedBodySize || 0; });
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) total += nav.decodedBodySize || nav.transferSize || 0;
    } catch (e) { /* Performance API no disponible */ }
    if (!total) {
      // Fallback: tamaño del HTML servido, como piso mínimo de referencia.
      try { total = new Blob([document.documentElement.outerHTML]).size; } catch (e) { total = 0; }
    }
    return total;
  }

  function calcularEstadisticas(recursos) {
    const nodos = safeQueryAll('*').length;
    const imagenes = document.images ? document.images.length : safeQueryAll('img').length;
    const scripts = document.scripts ? document.scripts.length : safeQueryAll('script').length;
    const hojasCss = document.styleSheets ? document.styleSheets.length : 0;
    const assets = imagenes + recursos.svg + recursos.videos + recursos.audios + recursos.fuentes.length;

    return {
      nodos,
      imagenes,
      svg: recursos.svg,
      scripts,
      hojasCss,
      variablesCss: recursos.variablesCss.length,
      fuentes: recursos.fuentes.length,
      assets,
      pesoAproximadoBytes: pesoAproximadoBytes(),
    };
  }

  // --------------------------------------------------------------------
  // API pública
  // --------------------------------------------------------------------

  function ejecutarAnalisis() {
    const frameworks = detectarFrameworks();
    const librerias = detectarLibreriasCSS();
    const recursos = detectarRecursos();
    const estadisticas = calcularEstadisticas(recursos);

    return {
      version: VERSION,
      url: location.href,
      timestamp: Date.now(),
      frameworks,
      librerias,
      recursos,
      estadisticas,
    };
  }

  // analizar(forzar): devuelve una Promise con el resultado. Si ya hay un
  // análisis cacheado y no se pide forzar, se resuelve inmediatamente con el
  // caché (el análisis corre una sola vez por carga de página, como pide el
  // requerimiento). Se ejecuta en un setTimeout(0) para no bloquear el hilo
  // principal al construir el panel.
  function analizar(forzar) {
    if (_cache && !forzar) return Promise.resolve(_cache);
    if (_analizando && !forzar) return _analizando;

    _analizando = new Promise((resolve) => {
      setTimeout(() => {
        try {
          _cache = ejecutarAnalisis();
        } catch (e) {
          _cache = {
            version: VERSION,
            url: location.href,
            timestamp: Date.now(),
            error: e && e.message ? e.message : 'Error desconocido durante el análisis',
            frameworks: [],
            librerias: [],
            recursos: { fuentes: [], variablesCss: [], svg: 0, canvas: 0, videos: 0, audios: 0, pdfs: 0, jsons: 0, shadowDom: 0, webComponents: [] },
            estadisticas: { nodos: 0, imagenes: 0, svg: 0, scripts: 0, hojasCss: 0, variablesCss: 0, fuentes: 0, assets: 0, pesoAproximadoBytes: 0 },
          };
        }
        _analizando = null;
        resolve(_cache);
      }, 0);
    });

    return _analizando;
  }

  function obtenerCache() {
    return _cache;
  }

  function invalidar() {
    _cache = null;
  }

  window.CDEAnalysis = {
    version: VERSION,
    analizar,       // (forzar?: boolean) => Promise<resultado>
    obtenerCache,   // () => resultado | null, sin disparar un nuevo análisis
    invalidar,      // fuerza que la próxima llamada a analizar() recalcule
  };
})();
