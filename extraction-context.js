// ============================================================================
// RONDA 3 — INFRAESTRUCTURA DE EXTRACCIÓN
// ============================================================================
// Este archivo es ADITIVO: no reemplaza ni modifica ninguna función existente
// de content.js. Expone un namespace global (window.CDEInfra) con utilidades
// de infraestructura que content.js consume desde sus propias funciones
// (capturarArbol, datosCompletos), reutilizando lo que ya existe allí
// (leerHojasDeEstilo, recursosDeNodo, obtenerVariablesCSS, etc.) en vez de
// duplicarlo.
//
// Se carga ANTES que content.js (ver manifest.json). Ambos scripts corren en
// el mismo "mundo aislado" de content scripts de la extensión, por lo que
// comparten el mismo objeto `window` y pueden intercambiar datos sin permisos
// adicionales.
//
// Todavía NO se usa para: descargar recursos, generar ZIP, exportar proyecto,
// generar HTML/React/Vue/Tailwind. Eso queda para rondas futuras.
// ============================================================================

(() => {
  if (window.CDEInfra) return; // evita doble inicialización si el script se inyecta más de una vez

  // ==========================================================================
  // 1. EXTRACTION CONTEXT
  // ==========================================================================
  // Objeto único compartido durante toda una extracción. Centraliza los
  // caches que antes hubieran estado dispersos en distintas funciones:
  // cssCache, computedCache, rectCache, resourceCache, variableCache,
  // fontCache, layoutCache, además de errores y estadísticas.

  class ExtractionContext {
    constructor(opciones = {}) {
      this.id = 'ctx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);

      // ---- Caches centralizados ----
      // cssCache: no se recalcula acá — content.js ya tiene su propio cache de
      // hojas de estilo (leerHojasDeEstilo/_cacheHojas) porque se invalida con
      // un MutationObserver ligado al ciclo de vida del content script. En vez
      // de duplicar ese mecanismo, el contexto simplemente GUARDA una
      // referencia a esas reglas ya parseadas para que el resto de las
      // funciones de este archivo no tengan que recibirlas por separado cada
      // vez. Se completa con registrarReglasCSS().
      this.cssCache = opciones.cssCache || null;

      this.computedCache = new WeakMap();   // el -> Map(pseudo|'' -> CSSStyleDeclaration)
      this.rectCache = new WeakMap();       // el -> rect enriquecido ya calculado
      this.resourceCache = new WeakMap();   // el -> recursos ya detectados para ese nodo
      this.variableCache = new Map();       // nombre de variable --x -> valor resuelto (nivel documento)
      this.fontCache = new Map();           // familia de fuente -> @font-face[]
      this.layoutCache = new WeakMap();     // el -> { identidad, boundingAvanzado, visibilidad }
      this.identidadPorNodo = new WeakMap(); // el -> identidad (id interno, path, depth...)

      this._contadorId = 0;

      // ---- Errores y estadísticas ----
      this.errores = [];
      this.estadisticas = {
        nodosProcesados: 0,
        cacheHitsComputed: 0,
        cacheMissComputed: 0,
        recursosDetectados: 0,
        variablesDetectadas: 0,
        tiempoInicioMs: (typeof performance !== 'undefined' ? performance.now() : Date.now()),
      };

      // ---- Hooks de extensión ----
      // Punto de extensión pensado para una futura ronda de Shadow DOM cerrado
      // (parche vía MAIN world). Hoy resuelve solo Shadow DOM abierto, igual
      // que el código existente en content.js. El día que exista un bridge al
      // MAIN world, se reemplaza esta función sin tocar el resto de la
      // infraestructura ni el recorrido del árbol.
      this.hooks = {
        resolverShadowRoot: (el) => el.shadowRoot || null,
      };
    }

    registrarReglasCSS(todasLasReglas) {
      this.cssCache = todasLasReglas;
      return this.cssCache;
    }

    siguienteId() {
      return 'n' + (this._contadorId++);
    }

    // getComputedStyle con cache por elemento + pseudo-elemento. Evita que
    // distintas funciones (rect, visibilidad, bounding, variables...) vuelvan
    // a pedir el mismo computed style para el mismo nodo dentro de una misma
    // extracción.
    getComputedCacheado(el, pseudo) {
      const clave = pseudo || '';
      let mapaEl = this.computedCache.get(el);
      if (!mapaEl) {
        mapaEl = new Map();
        this.computedCache.set(el, mapaEl);
      }
      if (mapaEl.has(clave)) {
        this.estadisticas.cacheHitsComputed++;
        return mapaEl.get(clave);
      }
      let cs = null;
      try {
        cs = pseudo ? getComputedStyle(el, pseudo) : getComputedStyle(el);
      } catch (e) {
        this.registrarError('computedCache', 'getComputedStyle falló', { pseudo, mensaje: e.message });
      }
      this.estadisticas.cacheMissComputed++;
      mapaEl.set(clave, cs);
      return cs;
    }

    registrarError(fase, mensaje, detalle) {
      this.errores.push({ fase, mensaje, detalle: detalle || null, ts: Date.now() });
    }

    incrementarStat(nombre, delta = 1) {
      this.estadisticas[nombre] = (this.estadisticas[nombre] || 0) + delta;
    }

    // Resumen serializable para adjuntar al JSON exportado (debugging /
    // informe técnico), sin volcar los WeakMaps (no son serializables ni
    // tendría sentido hacerlo).
    resumen() {
      const ahora = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      return {
        id: this.id,
        duracion_ms: +(ahora - this.estadisticas.tiempoInicioMs).toFixed(1),
        estadisticas: { ...this.estadisticas, tiempoInicioMs: undefined },
        total_errores: this.errores.length,
        errores: this.errores.slice(0, 50),
        tamanos_cache: {
          variableCache: this.variableCache.size,
          fontCache: this.fontCache.size,
        },
      };
    }
  }

  function crearExtractionContext(opciones) {
    return new ExtractionContext(opciones);
  }

  // ==========================================================================
  // 2. IDENTIDAD DEL ÁRBOL
  // ==========================================================================

  // Selector CSS legible desde <html> hasta el nodo. No garantiza unicidad
  // absoluta (un sitio puede repetir clases), pero es determinístico y sirve
  // para debug, búsqueda y reconstrucción entre capturas.
  function generarPathCSS(el) {
    if (!el || el.nodeType !== 1) return '';
    const partes = [];
    let actual = el;
    let guarda = 0;
    while (actual && actual.nodeType === 1 && guarda < 200) {
      guarda++;
      let parte = actual.tagName.toLowerCase();
      if (actual.id) {
        parte += '#' + actual.id;
        partes.unshift(parte);
        break; // un id ya es suficientemente específico
      }
      if (actual.className && typeof actual.className === 'string' && actual.className.trim()) {
        parte += '.' + actual.className.trim().split(/\s+/).slice(0, 2).join('.');
      }
      const padre = actual.parentElement;
      if (padre) {
        const hermanosMismoTag = Array.from(padre.children).filter(h => h.tagName === actual.tagName);
        if (hermanosMismoTag.length > 1) {
          parte += `:nth-of-type(${hermanosMismoTag.indexOf(actual) + 1})`;
        }
      }
      partes.unshift(parte);
      actual = padre;
    }
    return partes.join(' > ');
  }

  // Arma la identidad de un nodo. depth, parentId e indiceHermano se reciben
  // como parámetros porque ya se conocen durante el recorrido del árbol que
  // hace capturarArbol() en content.js — no hace falta un segundo recorrido
  // solo para calcular identidad.
  function asignarIdentidad(el, contexto, { parentId = null, depth = 0, indiceHermano = 0 } = {}) {
    const identidad = {
      id: contexto.siguienteId(),
      parentId,
      depth,
      indiceHermano,
      path: generarPathCSS(el),
    };
    contexto.identidadPorNodo.set(el, identidad);
    return identidad;
  }

  // ==========================================================================
  // 3. VISIBILIDAD AVANZADA
  // ==========================================================================
  // display:none y visibility:hidden ya se controlaban en content.js
  // (esNodoVisible). Esta función es un chequeo INFORMATIVO adicional (no
  // reemplaza al filtro existente, así no cambia qué nodos entran o salen del
  // árbol por defecto) que además considera: opacity 0, clip-path colapsado,
  // transform scale(0), tamaño 0x0 y aria-hidden.
  function esVisibleAvanzado(el, cs) {
    const detalle = { visible: true, motivos: [] };
    if (!cs) return detalle;

    if (cs.display === 'none') { detalle.visible = false; detalle.motivos.push('display:none'); }
    if (cs.visibility === 'hidden' || cs.visibility === 'collapse') {
      detalle.visible = false; detalle.motivos.push('visibility:' + cs.visibility);
    }

    const opacidad = parseFloat(cs.opacity);
    if (!Number.isNaN(opacidad) && opacidad === 0) { detalle.visible = false; detalle.motivos.push('opacity:0'); }

    if (cs.clipPath && cs.clipPath !== 'none' && /inset\(\s*100%|circle\(\s*0/.test(cs.clipPath)) {
      detalle.visible = false; detalle.motivos.push('clip-path colapsado');
    }

    if (cs.transform && cs.transform !== 'none') {
      const m = cs.transform.match(/matrix\(([^)]+)\)/);
      if (m) {
        const vals = m[1].split(',').map(v => parseFloat(v.trim()));
        if (vals.length >= 4 && vals[0] === 0 && vals[3] === 0) {
          detalle.visible = false; detalle.motivos.push('transform: scale(0)');
        }
      }
    }

    if (cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.overflowY === 'hidden') {
      // Solo relevante si además el propio elemento colapsó a 0 — se marca
      // como motivo secundario, no dispara por sí solo la invisibilidad,
      // porque overflow:hidden es normalísimo en contenedores con contenido
      // visible adentro.
    }

    let w = 0, h = 0;
    try {
      const r = el.getBoundingClientRect();
      w = r.width; h = r.height;
    } catch (e) { /* noop */ }
    if (w === 0 && h === 0) { detalle.visible = false; detalle.motivos.push('tamaño 0x0'); }

    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') {
      // No se fuerza detalle.visible = false: aria-hidden oculta para
      // accesibilidad pero NO implica invisibilidad visual (se usa a veces en
      // elementos puramente decorativos que sí se ven en pantalla). Se deja
      // como advertencia aparte para que quien consuma el dato decida.
      detalle.motivos.push('aria-hidden="true" (oculto para accesibilidad; no implica invisibilidad visual)');
    }

    return detalle;
  }

  // ==========================================================================
  // 4. BOUNDING AVANZADO
  // ==========================================================================

  function creaStackingContext(cs) {
    if (!cs) return false;
    if ((cs.position === 'absolute' || cs.position === 'relative') && cs.zIndex !== 'auto') return true;
    if (cs.position === 'fixed' || cs.position === 'sticky') return true;
    if (!Number.isNaN(parseFloat(cs.opacity)) && parseFloat(cs.opacity) < 1) return true;
    if (cs.transform && cs.transform !== 'none') return true;
    if (cs.filter && cs.filter !== 'none') return true;
    if (cs.perspective && cs.perspective !== 'none') return true;
    if (cs.isolation === 'isolate') return true;
    if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') return true;
    if (cs.willChange && /transform|opacity|filter/.test(cs.willChange)) return true;
    if (cs.contain && /layout|paint|strict|content/.test(cs.contain)) return true;
    return false;
  }

  function descripcionCorta(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) return el.tagName.toLowerCase() + '#' + el.id;
    if (el.className && typeof el.className === 'string' && el.className.trim()) {
      return el.tagName.toLowerCase() + '.' + el.className.trim().split(/\s+/)[0];
    }
    return el.tagName.toLowerCase();
  }

  // Además del BoundingClientRect (que content.js ya calcula en
  // rectCompleto()), agrega: offsetParent, scrollParent, si el nodo forma un
  // stacking context propio, y un z-index "efectivo" aproximado.
  //
  // El z-index efectivo es una APROXIMACIÓN heurística (no reimplementa el
  // algoritmo completo de pintado del navegador): si el propio nodo no fija
  // z-index, sube por los ancestros hasta encontrar el primero que sí forma
  // stacking context y tiene z-index numérico. Sirve como pista de orden de
  // apilamiento, no como valor garantizado en todos los casos (p.ej. no
  // contempla z-index dentro de distintos stacking contexts hermanos).
  function boundingAvanzado(el, contexto) {
    const obtenerCS = (nodo) => (contexto ? contexto.getComputedCacheado(nodo) : (() => { try { return getComputedStyle(nodo); } catch (e) { return null; } })());

    const cs = obtenerCS(el);

    let offsetParent = null;
    try { offsetParent = descripcionCorta(el.offsetParent); } catch (e) { /* noop */ }

    let scrollParent = null;
    try {
      let actual = el.parentElement;
      while (actual && actual !== document.documentElement) {
        const csActual = obtenerCS(actual);
        if (csActual && /(auto|scroll)/.test(csActual.overflowY + csActual.overflowX)) {
          scrollParent = descripcionCorta(actual);
          break;
        }
        actual = actual.parentElement;
      }
    } catch (e) { /* noop */ }

    const stackingContext = creaStackingContext(cs);

    let zIndexEfectivo = (cs && cs.zIndex !== 'auto') ? cs.zIndex : null;
    if (zIndexEfectivo === null) {
      try {
        let actual = el.parentElement;
        while (actual) {
          const csActual = obtenerCS(actual);
          if (csActual && creaStackingContext(csActual) && csActual.zIndex !== 'auto') {
            zIndexEfectivo = csActual.zIndex;
            break;
          }
          actual = actual.parentElement;
        }
      } catch (e) { /* noop */ }
    }

    return { offsetParent, scrollParent, stackingContext, zIndexEfectivo };
  }

  // ==========================================================================
  // 5. CLASIFICACIÓN COMPLETA DE RECURSOS (sin descargar nada)
  // ==========================================================================

  // tipo detectado (tal como ya los etiqueta recursosDeNodo() en content.js,
  // más los nuevos tipos de detectarRecursoTag() de abajo) -> categoría.
  const MAPA_TIPO_A_CATEGORIA = {
    'img': 'images',
    'background-image': 'backgrounds',
    'border-image': 'backgrounds',
    'mask-image': 'masks',
    'clip-path': 'masks',
    'list-style-image': 'icons',
    'content': 'icons',
    'cursor': 'cursor',
    'filter': 'filters',
    'svg-embebido': 'svg',
    'favicon': 'favicon',
    'video': 'videos',
    'audio': 'audio',
    'canvas': 'canvas',
    'font': 'fonts',
    // RONDA 6 (PARTE 1): candidatos de srcset (<img srcset>, <picture><source>)
    // se clasifican como imágenes, igual que 'img'.
    'imagen-srcset': 'images',
  };

  const CATEGORIAS_RECURSOS = [
    'images', 'backgrounds', 'svg', 'masks', 'icons', 'cursor',
    'filters', 'videos', 'audio', 'canvas', 'fonts', 'favicon',
  ];

  function clasificarRecurso(tipoDetectado) {
    return MAPA_TIPO_A_CATEGORIA[tipoDetectado] || 'otros';
  }

  // Recibe la lista PLANA de recursos que content.js ya detectó (con
  // recursosDeNodo() + tags <img>/<svg> + favicon + detectarRecursoTag() de
  // abajo) y los agrupa por categoría. No detecta nada nuevo por su cuenta:
  // solo clasifica lo que ya fue encontrado.
  function clasificarListaRecursos(listaPlana, contexto) {
    const porCategoria = {};
    (listaPlana || []).forEach(item => {
      const categoria = clasificarRecurso(item.tipo);
      if (!porCategoria[categoria]) porCategoria[categoria] = [];
      porCategoria[categoria].push(item);
      if (contexto) contexto.incrementarStat('recursosDetectados');
    });
    return porCategoria;
  }

  // Detección NUEVA (no existía en content.js) de recursos por tag para
  // <video>, <audio> y <canvas> — content.js hoy solo recorre <img> y <svg>.
  // Solo detecta/clasifica, no descarga nada.
  function detectarRecursoTag(el) {
    const recursos = [];
    if (!el || el.nodeType !== 1) return recursos;
    const tag = el.tagName;
    if (tag === 'VIDEO') {
      const fuente = el.querySelector('source');
      const src = el.currentSrc || el.getAttribute('src') || (fuente && fuente.src) || null;
      recursos.push({ tipo: 'video', url: src, poster: el.getAttribute('poster') || null });
    } else if (tag === 'AUDIO') {
      const fuente = el.querySelector('source');
      const src = el.currentSrc || el.getAttribute('src') || (fuente && fuente.src) || null;
      recursos.push({ tipo: 'audio', url: src });
    } else if (tag === 'CANVAS') {
      recursos.push({ tipo: 'canvas', url: null, width: el.width, height: el.height });
    }
    return recursos;
  }

  // ==========================================================================
  // 6. VARIABLES CSS — base para variables.css (todavía no se genera el archivo)
  // ==========================================================================

  // Reutiliza `todasLasReglas` ya parseadas por leerHojasDeEstilo() en
  // content.js (se las pasa content.js, no se vuelven a leer las hojas acá).
  // Devuelve:
  //   root     -> variables definidas en :root / html
  //   locales  -> variables definidas en selectores específicos (no root),
  //               con el selector de origen
  //   usadas   -> nombres de variables referenciados con var(--x) en
  //               cualquier declaración del sitio
  function extraerVariablesDocumento(todasLasReglas, contexto) {
    const root = {};
    const locales = [];
    const usadasSet = new Set();

    (todasLasReglas || []).forEach(({ regla }) => {
      if (!regla || regla.type !== CSSRule.STYLE_RULE) return;
      const selector = regla.selectorText || '';
      const esRoot = /^(:root|html)\b/i.test(selector.split(',')[0].trim());

      const declaraciones = {};
      let tieneVariables = false;
      for (const prop of Array.from(regla.style)) {
        const valor = regla.style.getPropertyValue(prop);
        if (prop.startsWith('--')) {
          declaraciones[prop] = valor;
          tieneVariables = true;
          if (esRoot) root[prop] = valor;
        }
        const referencias = valor.match(/var\(\s*(--[a-zA-Z0-9_-]+)/g) || [];
        referencias.forEach(r => usadasSet.add(r.replace(/var\(\s*/, '')));
      }
      if (tieneVariables && !esRoot) {
        locales.push({ selector, variables: declaraciones });
      }
    });

    if (contexto) {
      Object.entries(root).forEach(([k, v]) => contexto.variableCache.set(k, v));
      contexto.incrementarStat('variablesDetectadas', Object.keys(root).length);
    }

    return { root, locales, usadas: Array.from(usadasSet) };
  }

  // Para un elemento puntual: de todas las variables del documento, cuáles
  // resuelve (valor final vía getComputedStyle) y cuáles de esas coinciden
  // con el valor del padre (es decir, las hereda en vez de redefinirlas).
  function resolverVariablesDeElemento(el, nombresVariables, contexto) {
    const cs = contexto ? contexto.getComputedCacheado(el) : getComputedStyle(el);
    const resueltas = {};
    const heredadas = {};
    let csPadre = null;
    try {
      const padre = el.parentElement;
      if (padre) csPadre = contexto ? contexto.getComputedCacheado(padre) : getComputedStyle(padre);
    } catch (e) { /* noop */ }

    (nombresVariables || []).forEach(nombre => {
      const valor = cs ? cs.getPropertyValue(nombre).trim() : '';
      if (!valor) return;
      resueltas[nombre] = valor;
      if (csPadre) {
        const valorPadre = csPadre.getPropertyValue(nombre).trim();
        if (valorPadre === valor) heredadas[nombre] = valor;
      }
    });

    return { resueltas, heredadas };
  }

  // ==========================================================================
  // 7. FUENTES A NIVEL DOCUMENTO
  // ==========================================================================
  // content.js ya tiene obtenerFontFace(familia, todasLasReglas) para buscar
  // UNA familia puntual. Esto complementa (no reemplaza) devolviendo TODAS
  // las @font-face del documento, reutilizando las mismas reglas ya parseadas.
  function extraerFontFacesDocumento(todasLasReglas, contexto) {
    const resultado = [];
    (todasLasReglas || []).forEach(({ regla }) => {
      if (!regla || regla.type !== CSSRule.FONT_FACE_RULE) return;
      const info = {
        'font-family': regla.style.getPropertyValue('font-family'),
        'font-weight': regla.style.getPropertyValue('font-weight') || 'normal',
        'font-style': regla.style.getPropertyValue('font-style') || 'normal',
        src: regla.style.getPropertyValue('src'),
      };
      resultado.push(info);
      if (contexto) {
        const clave = (info['font-family'] || '').replace(/^["']|["']$/g, '').toLowerCase();
        const lista = contexto.fontCache.get(clave) || [];
        lista.push(info);
        contexto.fontCache.set(clave, lista);
      }
    });
    return resultado;
  }

  // ==========================================================================
  // NAMESPACE PÚBLICO
  // ==========================================================================
  window.CDEInfra = {
    crearExtractionContext,
    generarPathCSS,
    asignarIdentidad,
    esVisibleAvanzado,
    boundingAvanzado,
    clasificarRecurso,
    clasificarListaRecursos,
    detectarRecursoTag,
    CATEGORIAS_RECURSOS,
    extraerVariablesDocumento,
    resolverVariablesDeElemento,
    extraerFontFacesDocumento,
  };
})();
