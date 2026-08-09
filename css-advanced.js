// ============================================================================
// RONDA 14 (PARTE 1) — MOTOR DE RECONSTRUCCIÓN INTELIGENTE: CSS AVANZADO
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE. Se agrega al pipeline sin modificar ningún
// archivo de rondas anteriores (más allá de sumar 2-3 líneas en content.js y
// project-exporter.js para conectarlo — ver comentarios en esos archivos).
//
// Corre en el "isolated world" del content script (igual que content.js,
// extraction-context.js, etc. — ver manifest.json), por lo que SÍ puede leer
// `document.styleSheets` directamente (a diferencia de project-exporter.js,
// que por diseño no toca `document`).
//
// Reutiliza lo que ya existe en vez de duplicarlo:
//   - window.CDEInfra.extraerVariablesDocumento()  (Ronda 3)
//   - window.CDEInfra.extraerFontFacesDocumento()  (Ronda 3)
// para variables CSS y @font-face, en vez de reimplementar ese parsing.
//
// Lo que SÍ es nuevo acá (no existía en ninguna ronda anterior):
//   - Captura de @media, @supports, @layer y @keyframes como bloques
//     independientes (content.js/leerHojasDeEstiloSinCache() los aplana a
//     un string `media` por regla; acá se conservan como estructuras).
//   - Detección de reglas que declaran animation/transition/transform/
//     filter/backdrop-filter.
//   - Detección de selectores con pseudo-clases (:hover, :focus, etc.).
// ============================================================================

(() => {
  if (window.CDECssAvanzado) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda14';

  const REGEX_PSEUDO_CLASES = /:(hover|focus(-visible|-within)?|active|disabled|checked|visited|target|empty|first-child|last-child|nth-child|nth-of-type|not|placeholder-shown|read-only|read-write|required|optional|valid|invalid|in-range|out-of-range|indeterminate|default|only-child|only-of-type)\b/gi;

  const PROPS_ANIMACION = ['animation', 'animation-name', 'animation-duration', 'animation-timing-function',
    'animation-delay', 'animation-iteration-count', 'animation-direction', 'animation-fill-mode', 'animation-play-state'];
  const PROPS_TRANSICION = ['transition', 'transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay'];
  const PROPS_TRANSFORM = ['transform', 'transform-origin', 'transform-style', 'perspective', 'perspective-origin'];
  const PROPS_FILTRO = ['filter', 'backdrop-filter'];

  function nombreConstructor(regla) {
    try { return regla && regla.constructor ? regla.constructor.name : ''; } catch (e) { return ''; }
  }

  // Clasifica una regla CSS por su constructor real (más robusto entre
  // versiones de Chrome que depender únicamente de CSSRule.TYPE, que no
  // define constantes estables para @layer).
  function tipoDeRegla(regla) {
    const nombre = nombreConstructor(regla);
    if (nombre === 'CSSStyleRule') return 'style';
    if (nombre === 'CSSMediaRule') return 'media';
    if (nombre === 'CSSSupportsRule') return 'supports';
    if (nombre === 'CSSFontFaceRule') return 'font-face';
    if (nombre === 'CSSKeyframesRule') return 'keyframes';
    if (nombre === 'CSSLayerBlockRule') return 'layer-block';
    if (nombre === 'CSSLayerStatementRule') return 'layer-statement';
    if (nombre === 'CSSPageRule') return 'page';
    if (regla && regla.type === CSSRule.STYLE_RULE) return 'style';
    if (regla && regla.type === CSSRule.FONT_FACE_RULE) return 'font-face';
    return nombre || 'desconocida';
  }

  function declaracionesConAlgunaDe(regla, listaProps) {
    const out = {};
    let tiene = false;
    listaProps.forEach(prop => {
      const valor = regla.style.getPropertyValue(prop);
      if (valor) { out[prop] = valor; tiene = true; }
    });
    return tiene ? out : null;
  }

  // Recorre TODAS las hojas de estilo del documento, conservando el
  // contexto de anidamiento (media / supports / layer) para cada regla de
  // estilo encontrada, y agrupando por separado @keyframes.
  let _cacheAvanzado = null;
  let _cacheFirma = null;

  function calcularFirmaCSS() {
    let firma = document.styleSheets.length + '-' + (document.adoptedStyleSheets ? document.adoptedStyleSheets.length : 0);
    if (window._CDERecoveryDatos && window._CDERecoveryDatos.recoveredRules) {
      firma += '-rec' + window._CDERecoveryDatos.recoveredRules.length;
    }
    const mut = window.CDEEvents && window.CDEEvents.obtenerMutaciones ? window.CDEEvents.obtenerMutaciones() : Date.now();
    return firma + '-' + mut; // Always recompute if we don't have a reliable mutation counter, or just use a small throttle
  }

  // A more robust cache that just lasts 2 seconds, enough to avoid duplicate calls in the same export pipeline
  let _cacheTimer = 0;

  function recolectarCSSAvanzado() {
    const ahora = Date.now();
    const firmaActual = document.styleSheets.length + '-' + (window._CDERecoveryDatos ? '1' : '0');
    if (_cacheAvanzado && (ahora - _cacheTimer < 2000) && _cacheFirma === firmaActual) {
      return _cacheAvanzado;
    }
    const reglasPlanasParaVariables = []; // forma { regla, media } — compatible con CDEInfra
    const reglasSitio = []; // para site.css, en orden de documento
    const bloquesMedia = new Map(); // query -> [{selector, cssText}]
    const bloquesSupports = new Map(); // condicion -> [{selector, cssText}]
    const capas = []; // { nombre, tipo, reglas: [...] }
    const keyframes = [];
    const animaciones = [];
    const selectoresConPseudoClases = new Set();
    const advertencias = [];
    let hojasBloqueadas = 0;
    let hojasTotales = 0;

    function agregarAnimacionSiAplica(regla, contextoMedia) {
      const animation = declaracionesConAlgunaDe(regla, PROPS_ANIMACION);
      const transition = declaracionesConAlgunaDe(regla, PROPS_TRANSICION);
      const transform = declaracionesConAlgunaDe(regla, PROPS_TRANSFORM);
      const filtro = declaracionesConAlgunaDe(regla, PROPS_FILTRO);
      if (!animation && !transition && !transform && !filtro) return;
      animaciones.push({
        selector: regla.selectorText || '',
        media: contextoMedia || null,
        animation, transition, transform, filtro,
      });
    }

    function recorrer(lista, contextoMedia, contextoSupports, contextoLayer) {
      for (const regla of Array.from(lista)) {
        const tipo = tipoDeRegla(regla);

        if (tipo === 'media') {
          const query = regla.media && regla.media.mediaText ? regla.media.mediaText : (regla.conditionText || '');
          recorrer(regla.cssRules, contextoMedia ? `${contextoMedia} and ${query}` : query, contextoSupports, contextoLayer);
          continue;
        }
        if (tipo === 'supports') {
          const condicion = regla.conditionText || '';
          recorrer(regla.cssRules, contextoMedia, contextoSupports ? `${contextoSupports} and ${condicion}` : condicion, contextoLayer);
          continue;
        }
        if (tipo === 'layer-block') {
          const nombreCapa = regla.name || '(anónima)';
          const reglasCapa = [];
          capas.push({ nombre: nombreCapa, tipo: 'block', reglas: reglasCapa });
          // Registrar temporalmente las reglas de esta capa recorriendo con
          // un colector dedicado (reutiliza el mismo recorrer, pero además
          // anota en reglasCapa vía closure de agregarAReglaCapa).
          recorrer(regla.cssRules, contextoMedia, contextoSupports, nombreCapa);
          // Vuelve a recorrer solo para completar reglasCapa (barato: son
          // los mismos nodos ya visitados por CSSOM, no se re-parsea nada).
          Array.from(regla.cssRules).forEach(r => {
            if (tipoDeRegla(r) === 'style') reglasCapa.push({ selector: r.selectorText, cssText: r.style.cssText });
          });
          continue;
        }
        if (tipo === 'layer-statement') {
          const nombres = regla.nameList || (regla.name ? [regla.name] : []);
          Array.from(nombres || []).forEach(n => capas.push({ nombre: n, tipo: 'statement', reglas: [] }));
          continue;
        }
        if (tipo === 'keyframes') {
          const nombreAnim = regla.name || '';
          let cssTextCompleto;
          try {
            cssTextCompleto = `@keyframes ${nombreAnim} {\n` +
              Array.from(regla.cssRules).map(kf => `  ${kf.keyText} { ${kf.style.cssText} }`).join('\n') +
              `\n}`;
          } catch (e) {
            cssTextCompleto = '';
          }
          keyframes.push({ nombre: nombreAnim, cssText: cssTextCompleto });
          continue;
        }
        if (tipo === 'font-face') {
          reglasPlanasParaVariables.push({ regla, media: contextoMedia || null });
          continue;
        }
        if (tipo === 'style') {
          reglasPlanasParaVariables.push({ regla, media: contextoMedia || null });

          const selector = regla.selectorText || '';
          const cssText = regla.style.cssText;
          const entrada = { selector, cssText, media: contextoMedia || null, supports: contextoSupports || null, layer: contextoLayer || null };
          reglasSitio.push(entrada);

          if (contextoMedia) {
            if (!bloquesMedia.has(contextoMedia)) bloquesMedia.set(contextoMedia, []);
            bloquesMedia.get(contextoMedia).push({ selector, cssText });
          }
          if (contextoSupports) {
            if (!bloquesSupports.has(contextoSupports)) bloquesSupports.set(contextoSupports, []);
            bloquesSupports.get(contextoSupports).push({ selector, cssText });
          }
          if (REGEX_PSEUDO_CLASES.test(selector)) selectoresConPseudoClases.add(selector);
          REGEX_PSEUDO_CLASES.lastIndex = 0;

          agregarAnimacionSiAplica(regla, contextoMedia);
          continue;
        }
        // Reglas no reconocidas (@page, @font-palette-values, etc.): se
        // ignoran para site.css pero no se pierde nada crítico — content.js
        // ya ignoraba estas mismas reglas antes de esta ronda.
      }
    }

    for (const hoja of Array.from(document.styleSheets)) {
      hojasTotales++;
      let reglas;
      try { reglas = hoja.cssRules; } catch (e) { hojasBloqueadas++; continue; }
      if (!reglas) continue;
      try {
        recorrer(reglas, null, null, null);
      } catch (e) {
        advertencias.push(`Error recorriendo una hoja de estilo: ${e.message}`);
      }
    }

    if (window._CDERecoveryDatos && window._CDERecoveryDatos.recoveredRules) {
      try {
        recorrer(window._CDERecoveryDatos.recoveredRules, null, null, null);
        hojasBloqueadas = window._CDERecoveryDatos.stats.imposibles;
      } catch (e) { /* ignorar */ }
    }

    // Reutiliza CDEInfra (Ronda 3) en vez de reimplementar extracción de
    // variables y @font-face.
    const infra = window.CDEInfra || null;
    const variablesDocumento = infra ? infra.extraerVariablesDocumento(reglasPlanasParaVariables, null) : { root: {}, locales: [], usadas: [] };
    const fontFace = infra ? infra.extraerFontFacesDocumento(reglasPlanasParaVariables, null) : [];

    _cacheFirma = document.styleSheets.length + '-' + (window._CDERecoveryDatos ? '1' : '0');
    _cacheTimer = Date.now();
    _cacheAvanzado = {
      version: VERSION,
      hojas: { total: hojasTotales, bloqueadas: hojasBloqueadas },
      reglas: reglasSitio,
      mediaQueries: Array.from(bloquesMedia.entries()).map(([query, reglas]) => ({ query, reglas })),
      supportsBlocks: Array.from(bloquesSupports.entries()).map(([condicion, reglas]) => ({ condicion, reglas })),
      layers: capas,
      keyframes,
      fontFace,
      variablesDocumento,
      animaciones,
      pseudoClases: Array.from(selectoresConPseudoClases),
      advertencias,
    };
    return _cacheAvanzado;
  }

  window.CDECssAvanzado = {
    version: VERSION,
    recolectarCSSAvanzado,
    calcularFirmaCSS,
  };
})();
