// ============================================================================
// RONDA 5 (PARTE 1) — NORMALIZER
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE, igual en filosofía a project-exporter.js:
//   - No modifica content.js, extraction-context.js ni project-exporter.js.
//   - No lee `window`/`document`/`location` de la página. Todo entra como
//     parámetro explícito (un ExtractionResult, el mismo contrato ya definido
//     en project-exporter.js: { metadata, arbol, elemento }).
//   - Trabaja SIEMPRE sobre una copia profunda. El ExtractionResult original
//     que le pasa content.js (proveniente de capturarArbol()/datosCompletos())
//     nunca se muta.
//
// QUÉ HACE (todo sobre la copia, nada se descarga ni se reconstruye visual):
//   - Normaliza datos: detecta el modo ('arbol' | 'elemento' | 'combinado'),
//     igual que ya lo hacía detectarModo() en project-exporter.js.
//   - Resuelve referencias: recorre árbol + elemento y arma una lista PLANA
//     de referencias a recursos (url, tipo, qué nodo lo usa).
//   - Elimina duplicados: la misma URL de recurso puede aparecer en varios
//     nodos (ej. mismo ícono repetido); se agrupa en una sola entrada con
//     todos los nodos que la referencian.
//   - Prepara nombres/rutas: agrega un slug legible para el título de página
//     (útil para nombrar la carpeta del proyecto en una ronda futura).
//   - Valida estructura: si falta `arbol`/`elemento`, o un nodo no tiene
//     identidad.id, lo registra como advertencia o error explícito, sin
//     inventar datos ni lanzar excepciones salvo entrada totalmente inválida.
//
// QUÉ NO HACE TODAVÍA:
//   - No descarga recursos (eso es AssetManager/rondas futuras).
//   - No genera HTML ni CSS reconstruido.
// ============================================================================

(() => {
  if (window.CDENormalize) return; // evita doble inicialización

  const VERSION_NORMALIZER = '1.1.0-ronda6';

  // --------------------------------------------------------------------
  // Copia profunda — nunca se toca el ExtractionResult original.
  // structuredClone existe en todos los Chrome modernos (soporte de
  // extension content scripts incluido); JSON.parse/stringify queda como
  // respaldo por si algún día el objeto trae algo no clonable con
  // structuredClone (no debería, ya que capturarArbol()/datosCompletos()
  // devuelven solo JSON plano).
  // --------------------------------------------------------------------
  function cloneProfundo(valor) {
    if (typeof structuredClone === 'function') {
      try { return structuredClone(valor); } catch (e) { /* cae al respaldo de abajo */ }
    }
    return JSON.parse(JSON.stringify(valor));
  }

  // Mismo criterio que detectarModo() en project-exporter.js (Ronda 4), para
  // que ambos módulos entiendan "modo" de la misma forma.
  function detectarModo(extractionResult) {
    const tieneArbol = !!(extractionResult && extractionResult.arbol && extractionResult.arbol.arbol);
    const tieneElemento = !!(extractionResult && extractionResult.elemento && extractionResult.elemento.datos);
    if (tieneArbol && tieneElemento) return 'combinado';
    if (tieneArbol) return 'arbol';
    if (tieneElemento) return 'elemento';
    return null;
  }

  // Recorre un nodo del árbol (formato de capturarArbol) incluyendo
  // shadow_dom (los hijos de iframe ya vienen aplanados dentro de `hijos`).
  function recorrerArbol(nodo, fn) {
    if (!nodo) return;
    fn(nodo);
    (nodo.hijos || []).forEach(hijo => recorrerArbol(hijo, fn));
    (nodo.shadow_dom || []).forEach(hijo => recorrerArbol(hijo, fn));
  }

  // --------------------------------------------------------------------
  // Nombres y rutas
  // --------------------------------------------------------------------
  function slugificar(str, fallback = 'sin-nombre') {
    const base = String(str || '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita acentos (á->a)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return base || fallback;
  }

  // --------------------------------------------------------------------
  // Validación de estructura (no lanza salvo entrada totalmente inválida;
  // el resto queda como advertencia/error explícito en el resultado).
  // --------------------------------------------------------------------
  function validarEstructura(copia, modo, advertencias, errores) {
    if (!modo) {
      errores.push({ fase: 'normalizer', mensaje: 'El ExtractionResult no tiene `arbol` ni `elemento`.' });
      return;
    }
    if ((modo === 'arbol' || modo === 'combinado') && !copia.arbol.arbol) {
      errores.push({ fase: 'normalizer', mensaje: '`arbol.arbol` está vacío.' });
    }
    if ((modo === 'elemento' || modo === 'combinado') && !copia.elemento.datos) {
      errores.push({ fase: 'normalizer', mensaje: '`elemento.datos` está vacío.' });
    }
    if (!copia.metadata) {
      advertencias.push('No había `metadata`: los campos derivados de página quedan en null.');
    }
  }

  // --------------------------------------------------------------------
  // Identidad de nodos: capturarArbol() ya asigna identidad.id a través de
  // CDEInfra.asignarIdentidad(). Esto es una red de seguridad para el modo
  // 'elemento' (donde project-exporter.js envuelve el nodo único sin pasar
  // por capturarArbol) o para cualquier nodo que llegara sin id por algún
  // motivo — nunca se sobreescribe un id ya presente.
  // --------------------------------------------------------------------
  function normalizarIdentidadNodos(raizArbol, advertencias) {
    if (!raizArbol) return;
    let contadorRespaldo = 0;
    recorrerArbol(raizArbol, (nodo) => {
      if (!nodo.identidad || nodo.identidad.id == null) {
        nodo.identidad = nodo.identidad || {};
        nodo.identidad.id = 'norm_' + (contadorRespaldo++);
        nodo.identidad._idGenerado = true; // deja explícito que no vino de la extracción original
        advertencias.push(`Nodo sin identidad.id: se asignó id de respaldo "${nodo.identidad.id}".`);
      }
    });
  }

  // --------------------------------------------------------------------
  // RONDA 6 (PARTE 1) — recursos especiales: fuentes (@font-face), srcset y
  // esquema de URL (http/data/blob/object). Nada de esto se descarga acá:
  // solo se registra la referencia con el detalle suficiente para que
  // AssetManager la clasifique y, si corresponde, advierta.
  // --------------------------------------------------------------------

  // Parsea el valor `src` de un @font-face (ej. 'url("a.woff2")
  // format("woff2"), url("a.woff") format("woff")'), ya extraído por
  // CDEInfra.extraerFontFacesDocumento. Solo separa el string en sus partes,
  // no reinterpreta nada que CDEInfra ya haya resuelto.
  function parsearSrcFontFace(srcCss) {
    if (!srcCss || typeof srcCss !== 'string') return [];
    const partes = [];
    const regex = /url\(\s*(['"]?)([^'")]+)\1\s*\)(?:\s*format\(\s*(['"]?)([^'")]+)\3\s*\))?/g;
    let m;
    while ((m = regex.exec(srcCss)) !== null) {
      partes.push({ url: m[2], formato: m[4] || null });
    }
    return partes;
  }

  // Parsea un atributo srcset (ej. 'a.jpg 1x, b.jpg 2x' o
  // 'a.jpg 480w, b.jpg 800w') en entradas { url, descriptor }.
  function parsearSrcset(srcsetAttr) {
    if (!srcsetAttr || typeof srcsetAttr !== 'string') return [];
    return srcsetAttr.split(',').map(p => p.trim()).filter(Boolean).map(parte => {
      const [url, descriptor] = parte.split(/\s+/);
      return { url, descriptor: descriptor || null };
    }).filter(e => e.url);
  }

  // Esquema de una URL (http/data/blob/object/relativo/otro). Solo
  // clasifica; qué hacer con cada esquema es decisión de AssetManager.
  function esquemaDeUrl(url) {
    if (!url || typeof url !== 'string') return 'desconocido';
    const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(url);
    if (!m) return 'relativo';
    const esquema = m[1].toLowerCase();
    return (esquema === 'http' || esquema === 'https') ? 'http' : esquema;
  }

  // --------------------------------------------------------------------
  // Recolecta referencias a recursos desde árbol + elemento, sin perder de
  // qué nodo viene cada una. No detecta recursos nuevos por su cuenta: solo
  // reutiliza lo que capturarArbol()/datosCompletos() ya detectaron
  // (resumen.imagenes_encontradas, resumen.favicon, datos.imagenes_
  // detectadas, datos.fuentes_documento) más el atributo srcset ya presente
  // en los nodos del árbol (RONDA 6, ver content.js: atributosUtiles).
  // --------------------------------------------------------------------
  function recolectarReferenciasRecursos(copia, modo) {
    const referencias = []; // { url, tipo, nodoId, origen, formato?, descriptor?, familia? }

    function agregarDesdeResumen(resumen, origenEtiqueta) {
      if (!resumen) return;
      (resumen.imagenes_encontradas || []).forEach(r => {
        if (r && r.url) referencias.push({ url: r.url, tipo: r.tipo || 'desconocido', nodoId: null, origen: origenEtiqueta });
      });
      if (resumen.favicon) {
        referencias.push({ url: resumen.favicon, tipo: 'favicon', nodoId: null, origen: origenEtiqueta });
      }
    }

    if (modo === 'arbol' || modo === 'combinado') {
      agregarDesdeResumen(copia.arbol.resumen, 'arbol.resumen');

      // RONDA 6: candidatos de srcset (<img srcset>, <picture><source>) ya
      // capturados como atributo plano por content.js. Cada candidato se
      // registra como su propio recurso, ligado al nodo que lo trae.
      recorrerArbol(copia.arbol.arbol, (nodo) => {
        const srcsetAttr = nodo.atributos && nodo.atributos.srcset;
        if (!srcsetAttr) return;
        const nodoId = nodo.identidad ? nodo.identidad.id : null;
        parsearSrcset(srcsetAttr).forEach(({ url, descriptor }) => {
          referencias.push({ url, tipo: 'imagen-srcset', nodoId, origen: 'srcset', descriptor });
        });
      });
    }

    if (modo === 'elemento' || modo === 'combinado') {
      const datos = copia.elemento.datos;
      (datos.imagenes_detectadas || []).forEach(r => {
        if (r && r.url) {
          referencias.push({
            url: r.url,
            tipo: r.tipo || 'desconocido',
            nodoId: datos.identidad ? datos.identidad.id : null,
            origen: 'elemento.datos',
          });
        }
      });

      // RONDA 6: fuentes @font-face a nivel documento (datos.fuentes_
      // documento, ya extraídas por CDEInfra.extraerFontFacesDocumento).
      (datos.fuentes_documento || []).forEach(f => {
        parsearSrcFontFace(f.src).forEach(({ url, formato }) => {
          if (!url) return;
          referencias.push({
            url,
            tipo: 'font',
            nodoId: datos.identidad ? datos.identidad.id : null,
            origen: 'fuentes_documento',
            formato,
            familia: f['font-family'] || null,
          });
        });
      });
    }

    // Esquema de cada referencia (http/data/blob/object/...), para que
    // AssetManager decida qué es exportable sin tener que volver a parsear.
    referencias.forEach(ref => { ref.esquema = esquemaDeUrl(ref.url); });

    return referencias;
  }

  // Deduplica por URL exacta, conservando el conjunto de nodos y orígenes
  // que la referencian (así AssetManager puede registrar dependencias sin
  // volver a recorrer nada).
  function deduplicarReferencias(referencias) {
    const porUrl = new Map();
    referencias.forEach(ref => {
      if (!ref.url) return;
      if (!porUrl.has(ref.url)) {
        porUrl.set(ref.url, {
          url: ref.url,
          tipo: ref.tipo,
          nodos: new Set(),
          origenes: new Set(),
          // RONDA 6: campos extra (solo se completan si la primera aparición
          // de esta URL los trae; no se pisan entre distintas referencias).
          esquema: ref.esquema || 'desconocido',
          formato: ref.formato || null,
          descriptor: ref.descriptor || null,
          familia: ref.familia || null,
        });
      }
      const entrada = porUrl.get(ref.url);
      if (ref.nodoId != null) entrada.nodos.add(ref.nodoId);
      entrada.origenes.add(ref.origen);
    });
    return Array.from(porUrl.values()).map(e => ({
      url: e.url,
      tipo: e.tipo,
      nodos: Array.from(e.nodos),
      origenes: Array.from(e.origenes),
      esquema: e.esquema,
      formato: e.formato,
      descriptor: e.descriptor,
      familia: e.familia,
    }));
  }

  // --------------------------------------------------------------------
  // API PÚBLICA
  // --------------------------------------------------------------------
  // Recibe el mismo ExtractionResult que ya consume ProjectExporter.crearProyecto()
  // y devuelve una copia normalizada con la MISMA forma general
  // ({ modo, metadata, arbol, elemento, ... }) más los campos nuevos
  // (`recursos`, `advertencias`, `errores`), para que quien ya lee
  // extractionResult.arbol / extractionResult.elemento siga pudiendo
  // hacerlo sin cambios.
  function normalizar(extractionResult, _opciones = {}) {
    if (!extractionResult || typeof extractionResult !== 'object') {
      throw new Error('Normalizer.normalizar: se requiere un ExtractionResult.');
    }

    const advertencias = [];
    const errores = [];

    // Copia profunda: a partir de acá NUNCA se toca extractionResult.
    const copia = cloneProfundo(extractionResult);
    const modo = detectarModo(copia);

    validarEstructura(copia, modo, advertencias, errores);

    if (modo === 'arbol' || modo === 'combinado') {
      normalizarIdentidadNodos(copia.arbol.arbol, advertencias);
    }

    const metadata = copia.metadata || null;
    if (metadata) {
      metadata.tituloSlug = slugificar(metadata.titulo, 'pagina');
    }

    const referencias = modo ? recolectarReferenciasRecursos(copia, modo) : [];
    const recursosUnicos = deduplicarReferencias(referencias);
    if (referencias.length !== recursosUnicos.length) {
      advertencias.push(
        `Se agruparon ${referencias.length} referencia(s) de recursos en ${recursosUnicos.length} recurso(s) único(s) por URL.`
      );
    }

    return {
      version: VERSION_NORMALIZER,
      modo,
      metadata,
      arbol: copia.arbol || null,
      elemento: copia.elemento || null,
      recursos: {
        total_referencias: referencias.length,
        total_unicos: recursosUnicos.length,
        lista: recursosUnicos,
      },
      // RONDA 14 (PARTE 1): datos de nivel-documento que content.js adjunta
      // al ExtractionResult (ver datosAvanzadosRonda14() en content.js).
      // Se pasan a través de la copia profunda tal cual, sin reinterpretar
      // nada — Normalizer no sabe (ni necesita saber) qué hay adentro,
      // project-exporter.js es quien los consume.
      cssAvanzado: copia.cssAvanzado || null,
      recursosDocumento: copia.recursosDocumento || null,
      advertencias,
      errores,
    };
  }

  window.CDENormalize = {
    version: VERSION_NORMALIZER,
    slugificar,
    normalizar,
  };
})();
