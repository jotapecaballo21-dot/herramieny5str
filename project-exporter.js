// ============================================================================
// RONDA 4 — EXPORTADOR PROFESIONAL DEL PROYECTO
// ============================================================================
// Este archivo es ADITIVO e INDEPENDIENTE:
//   - No modifica ninguna función existente de content.js ni de
//     extraction-context.js.
//   - No lee `window` mutable de la app (picking, panelHost, shadowRoot...),
//     ni `document`/`location` directamente. Todo lo que necesita entra
//     como parámetro explícito (ExtractionResult + opciones).
//   - No hace descargas ni llamadas a chrome.* — eso sigue siendo
//     responsabilidad de quien lo use (hoy: content.js, vía la
//     descargarArchivo() que ya existe). Así el módulo puede probarse o
//     reutilizarse fuera del content script (popup, futuros paneles, tests).
//
// CONTRATO DE ENTRADA — "ExtractionResult"
// ------------------------------------------------------------------------
// Un objeto plano con esta forma (todos los campos opcionales, pero se
// necesita al menos `arbol` o `elemento`):
//
//   {
//     metadata: {            // datos de la página, los provee el llamador
//       url, titulo, userAgent, viewport: { w, h }
//     },
//     arbol: { arbol, resumen },      // salida de capturarArbol() (content.js)
//     elemento: { datos, css },       // salida de datosCompletos()+generarCSS()
//   }
//
// No se inventa nada que no venga en este objeto: si un dato no está
// presente, el archivo generado lo deja explícito ("no disponible" /
// comentario), nunca se rellena con valores ficticios.
//
// TODAVÍA NO SE HACE EN ESTA RONDA:
//   - Descargar recursos (imágenes, fuentes, svg...).
//   - Generar un .zip (se generan archivos individuales; empaquetarlos
//     queda para una ronda futura).
//
// ACTUALIZACIÓN — RONDA 5 (PARTE 2): CSSBuilder + HTMLBuilder
// ------------------------------------------------------------------------
// index.html y styles.css dejan de ser placeholders fijos: si
// window.CDEHtmlBuilder / window.CDECssBuilder están cargados (ver
// manifest.json — se cargan antes que este archivo), este exportador delega
// en ellos la construcción real de esos archivos a partir del árbol/elemento
// ya extraído. Si no están cargados (uso aislado de este módulo, tests),
// se cae a los generadores locales de Ronda 4 (construirIndexHtml /
// construirStylesCss de más abajo), que siguen existiendo sin cambios.
// Nada de la arquitectura de este archivo se reescribe: solo se agrega un
// punto de extensión más, igual que ya existía para Normalizer/AssetManager.
//
// ACTUALIZACIÓN — RONDA 8 (PARTE 3):
// Se añade la creación de state.json para almacenar el estado de scroll
// de la página y de los elementos internos, preparando el terreno para una
// futura restauración automática.
//
// ACTUALIZACIÓN — RONDA 15: MÓDULO DE RECONSTRUCCIÓN
// ------------------------------------------------------------------------
// Se agrega la FASE 3.5 del pipeline: si window.CDEReconstruction está
// cargado (ver reconstruction.js — se carga antes que este archivo), se
// invoca su analizar() y se vuelcan sus 5 archivos (reconstruccion/
// estructura.json, dependencias.json, assets.json, scripts.json,
// framework.json) dentro del ZIP automáticamente. Es aditivo: no cambia
// ninguna fase existente ni ningún archivo ya generado; si el módulo no
// está cargado, el ZIP queda exactamente igual que antes de esta ronda.
// ============================================================================

(() => {
  if (window.CDEExport) return; // evita doble inicialización

  const VERSION_EXPORTADOR = '1.7.0-ronda14-motor-reconstruccion';

  // Estructura de carpetas de assets que se PREPARA (no se descarga nada
  // todavía). Ronda 4: lista fija propia. Ronda 5: si AssetManager está
  // cargado, sus carpetas (superconjunto) son la fuente de verdad; si no,
  // se cae a esta lista para que el módulo siga funcionando solo.
  const CARPETAS_ASSETS_RESPALDO = ['images', 'svg', 'fonts', 'icons', 'backgrounds'];

  function carpetasAssetsDisponibles() {
    if (window.CDEAssetManager && window.CDEAssetManager.carpetas) {
      return Object.keys(window.CDEAssetManager.carpetas);
    }
    return CARPETAS_ASSETS_RESPALDO;
  }

  // --------------------------------------------------------------------
  // Utilidades internas (sin dependencias externas)
  // --------------------------------------------------------------------

  function jsonSeguro(valor) {
    try {
      return JSON.stringify(valor, null, 2);
    } catch (e) {
      return JSON.stringify({ error: 'No se pudo serializar', mensaje: e.message }, null, 2);
    }
  }

  function aproxBytes(str) {
    // Aproximación simple (UTF-16 en memoria de JS); suficiente para
    // metadata informativa, no necesita ser exacta byte a byte.
    return typeof str === 'string' ? str.length : 0;
  }

  // Recorre recursivamente un nodo del árbol (formato de capturarArbol)
  // aplicando `fn` a cada item, incluyendo shadow_dom e hijos de iframe
  // (ya vienen aplanados dentro de `hijos` por capturarArbol).
  function recorrerArbol(nodo, fn) {
    if (!nodo) return;
    fn(nodo);
    (nodo.hijos || []).forEach(hijo => recorrerArbol(hijo, fn));
    (nodo.shadow_dom || []).forEach(hijo => recorrerArbol(hijo, fn));
  }

  function detectarModo(extractionResult) {
    const tieneArbol = !!(extractionResult && extractionResult.arbol && extractionResult.arbol.arbol);
    const tieneElemento = !!(extractionResult && extractionResult.elemento && extractionResult?.elemento?.datos);
    if (tieneArbol && tieneElemento) return 'combinado';
    if (tieneArbol) return 'arbol';
    if (tieneElemento) return 'elemento';
    return null;
  }

  // --------------------------------------------------------------------
  // tree.json — el árbol capturado, tal cual lo produce capturarArbol().
  // Si solo hay `elemento` (sin árbol de hijos), se envuelve el nodo único
  // para que la forma del archivo sea siempre la misma en cualquier modo.
  // --------------------------------------------------------------------
  function construirTree(extractionResult, modo) {
    if (modo === 'arbol' || modo === 'combinado') {
      const { arbol, resumen } = extractionResult?.arbol || {};
      return { modo, arbol, resumen };
    }
    if (modo === 'elemento') {
      const datos = extractionResult?.elemento?.datos || {};
      return {
        modo,
        arbol: {
          tag: null,
          etiqueta: datos.etiqueta,
          identidad: datos.identidad || null,
          hijos: [],
          _nota: 'Extracción de un solo elemento (sin recorrido de hijos). Ver datos completos en computed.json.',
        },
        resumen: null,
      };
    }
    return { modo: null, arbol: null, resumen: null, _nota: 'Sin datos de árbol ni de elemento.' };
  }

  // --------------------------------------------------------------------
  // layout.json — geometría/identidad por nodo, aplanada. Reutiliza los
  // campos que capturarArbol() ya calculó (rect, bounding_avanzado,
  // identidad, visibilidad_avanzada); no vuelve a tocar el DOM.
  // --------------------------------------------------------------------
  function construirLayout(extractionResult, modo) {
    const nodos = [];
    if (modo === 'arbol' || modo === 'combinado') {
      recorrerArbol(extractionResult?.arbol?.arbol, (n) => {
        nodos.push({
          id: n.identidad ? n.identidad.id : null,
          parentId: n.identidad ? n.identidad.parentId : null,
          path: n.identidad ? n.identidad.path : null,
          tag: n.tag,
          rect: n.rect || null,
          bounding_avanzado: n.bounding_avanzado || null,
          visibilidad_avanzada: n.visibilidad_avanzada || null,
        });
      });
    }
    if (modo === 'elemento' || modo === 'combinado') {
      const datos = extractionResult?.elemento?.datos || {};
      nodos.push({
        id: datos.identidad ? datos.identidad.id : null,
        parentId: null,
        path: null,
        tag: null,
        rect: datos.bloque_estilos ? { w: datos.bloque_estilos.ancho, h: datos.bloque_estilos.alto } : null,
        bounding_avanzado: datos.bounding_avanzado || null,
        visibilidad_avanzada: datos.visibilidad_avanzada || null,
      });
    }
    return { modo, total_nodos: nodos.length, nodos };
  }

  // --------------------------------------------------------------------
  // computed.json — estilos calculados por nodo, aplanados.
  // --------------------------------------------------------------------
  function construirComputed(extractionResult, modo) {
    const nodos = [];
    if (modo === 'arbol' || modo === 'combinado') {
      recorrerArbol(extractionResult?.arbol?.arbol, (n) => {
        nodos.push({
          id: n.identidad ? n.identidad.id : null,
          tag: n.tag,
          clases: n.clases || null,
          estilos: n.estilos || null,
          accesibilidad: n.accesibilidad || null,
        });
      });
    }
    if (modo === 'elemento' || modo === 'combinado') {
      const datos = extractionResult?.elemento?.datos || {};
      nodos.push({
        id: datos.identidad ? datos.identidad.id : null,
        tag: null,
        etiqueta: datos.etiqueta,
        texto_estilos: datos.texto_estilos || null,
        bloque_estilos: datos.bloque_estilos || null,
        imagen_estilos: datos.imagen_estilos || null,
        estilos_completos: datos.estilos_completos || null,
        pseudo_elementos: datos.pseudo_elementos || null,
      });
    }
    return { modo, total_nodos: nodos.length, nodos };
  }

  // --------------------------------------------------------------------
  // assets.json — recursos ya detectados (por CDEInfra / recursosDeNodo),
  // agrupados por la misma estructura de carpetas que se va a preparar.
  // Ningún recurso se descarga; cada entrada queda con descargado:false.
  // --------------------------------------------------------------------
  // Ronda 5: si `crearProyecto` ya corrió el pipeline (Normalizer +
  // AssetManager) y pasa `assetManagerResult`, este es ahora el camino
  // preferido: assets.json refleja exactamente el registro que preparó
  // AssetManager (con id estable, carpeta y nombreArchivo ya resueltos).
  //
  // Si `assetManagerResult` no viene (uso directo de ProjectExporter sin
  // pasar por el pipeline, tal como funcionaba en Ronda 4), se conserva el
  // comportamiento anterior tal cual, para no romper a quien ya lo use así.
  function construirAssets(extractionResult, modo, assetManagerResult) {
    if (assetManagerResult) {
      return {
        modo,
        favicon: null, // el favicon ya queda representado como un asset más (categoría "favicon")
        total_recursos_detectados: assetManagerResult.total_assets,
        recursos_sin_clasificar: null,
        por_categoria: assetManagerResult.porCategoria,
        carpetas_preparadas: Object.values(assetManagerResult.carpetas),
        dependencias: assetManagerResult.dependencias,
        advertencias: assetManagerResult.advertencias,
        errores: assetManagerResult.errores,
        nota: 'Estructura preparada por AssetManager; la descarga real de recursos queda para una ronda futura.',
      };
    }

    // ---- Camino legacy (Ronda 4): sin Normalizer/AssetManager cargados ----
    let recursosClasificados = null;
    let favicon = null;
    let imagenesEncontradas = [];

    if (modo === 'arbol' || modo === 'combinado') {
      const { resumen } = extractionResult.arbol;
      recursosClasificados = resumen.recursos_clasificados || null;
      favicon = resumen.favicon || null;
      imagenesEncontradas = resumen.imagenes_encontradas || [];
    }
    if (modo === 'elemento' || modo === 'combinado') {
      const datos = extractionResult?.elemento?.datos || {};
      if (!recursosClasificados) recursosClasificados = datos.recursos_clasificados || null;
      imagenesEncontradas = imagenesEncontradas.concat(datos.imagenes_detectadas || []);
    }

    const porCategoria = {};
    carpetasAssetsDisponibles().forEach(cat => { porCategoria[cat] = []; });
    if (recursosClasificados) {
      Object.entries(recursosClasificados).forEach(([categoria, lista]) => {
        porCategoria[categoria] = (lista || []).map(r => ({ ...r, descargado: false }));
      });
    }

    return {
      modo,
      favicon,
      total_recursos_detectados: imagenesEncontradas.length,
      recursos_sin_clasificar: recursosClasificados ? null : imagenesEncontradas.map(r => ({ ...r, descargado: false })),
      por_categoria: porCategoria,
      carpetas_preparadas: carpetasAssetsDisponibles(),
      nota: 'Estructura preparada; la descarga real de recursos queda para una ronda futura.',
    };
  }

  // --------------------------------------------------------------------
  // state.json (Ronda 8) - Estado dinámico de scroll y otros.
  // --------------------------------------------------------------------
  function construirState(extractionResult, modo) {
    const scrollGlobal = ((extractionResult?.metadata || {}) && (extractionResult?.metadata || {}).scroll) || null;
    const scrollElementos = [];

    if (modo === 'arbol' || modo === 'combinado') {
        recorrerArbol(extractionResult.arbol.arbol, (nodo) => {
            if (nodo.rect && (nodo.rect.scrollTop > 0 || nodo.rect.scrollLeft > 0)) {
                scrollElementos.push({
                    id: nodo.identidad ? nodo.identidad.id : null,
                    scrollTop: nodo.rect.scrollTop,
                    scrollLeft: nodo.rect.scrollLeft,
                });
            }
        });
    }

    return {
        scroll: {
            global: scrollGlobal,
            elementos: scrollElementos,
        },
        nota: 'Estado de scroll capturado. La restauración se implementará en una futura ronda a través de un script (restore.js).',
    };
  }

  // --------------------------------------------------------------------
  // restore.js (Ronda 9 Parte 2) - Script robusto para restaurar estado.
  // --------------------------------------------------------------------
  function construirRestoreJs() {
    return `// ============================================================================
// restore.js — Generado por ProjectExporter (Ronda 9 - Parte 2)
// ============================================================================
// Este script lee los datos de estado del DOM (inyectados en un <script>
// JSON) y restaura el scroll de la página y de los elementos internos.
// Se ejecuta en el evento 'load' para asegurar que todo el contenido,
// incluyendo imágenes y CSS, esté cargado y las dimensiones sean finales.
// ============================================================================
(() => {
  function restaurarEstado() {
    let state;
    try {
      const stateScript = document.getElementById('cde-state-data');
      if (!stateScript || !stateScript.textContent) {
        console.warn('Script de estado [id="cde-state-data"] no encontrado o vacío.');
        return;
      }
      state = JSON.parse(stateScript.textContent);
    } catch (e) {
      console.error('Error al parsear los datos de estado del DOM.', e);
      return;
    }

    if (!state) {
      console.warn('Datos de estado no válidos. No se restaurará el estado.');
      return;
    }

    try {
      // 1. Restaurar scroll de elementos internos
      if (state.scroll && state.scroll.elementos && Array.isArray(state.scroll.elementos)) {
        state.scroll.elementos.forEach(item => {
          if (item.id) {
            const el = document.querySelector(\`[data-cde-id="\${item.id}"]\`);
            if (el) {
              if (typeof item.scrollTop === 'number') {
                el.scrollTop = item.scrollTop;
              }
              if (typeof item.scrollLeft === 'number') {
                el.scrollLeft = item.scrollLeft;
              }
            } else {
              console.warn(\`Scroll: No se encontró el elemento [data-cde-id="\${item.id}"].\`);
            }
          }
        });
      }

      // 2. Restaurar scroll global (se aplica al final)
      if (state.scroll && state.scroll.global && typeof state.scroll.global.x === 'number' && typeof state.scroll.global.y === 'number') {
        window.scrollTo(state.scroll.global.x, state.scroll.global.y);
      }
    } catch (error) {
      console.error('Error durante la restauración del estado:', error);
    }
  }
  // Usar el evento 'load' es más robusto que 'DOMContentLoaded' para restaurar
  // el scroll, ya que garantiza que las imágenes y hojas de estilo han sido
  // cargadas, y por tanto, las dimensiones de la página son las definitivas.
  window.addEventListener('load', restaurarEstado);
})();
`;
  }

  // --------------------------------------------------------------------
  // variables.css — a partir de variables_documento.root (ya resuelto por
  // CDEInfra.extraerVariablesDocumento). Solo variables reales; si no hay
  // datos, el archivo lo dice explícitamente en un comentario.
  // --------------------------------------------------------------------
  function construirVariablesCss(extractionResult, modo) {
    const datosElemento = modo === 'elemento' || modo === 'combinado' ? extractionResult?.elemento?.datos : null;
    const variablesDoc = datosElemento && datosElemento.variables_documento;

    if (!variablesDoc || !variablesDoc.root || !Object.keys(variablesDoc?.root || {}).length) {
      return '/* variables.css\n' +
        '   No hay variables CSS de documento disponibles en este ExtractionResult.\n' +
        '   Se generan cuando la extracción incluye datosCompletos() de al menos\n' +
        '   un elemento (usa window.CDEInfra.extraerVariablesDocumento). */\n';
    }

    const lineas = Object.entries(variablesDoc?.root || {}).map(([k, v]) => `  ${k}: ${v};`);
    let salida = `:root {\n${lineas.join('\n')}\n}\n`;

    if (variablesDoc.locales && variablesDoc.locales.length) {
      salida += '\n/* Variables locales detectadas en selectores específicos del sitio */\n';
      variablesDoc.locales.forEach(({ selector, variables }) => {
        const decl = Object.entries(variables).map(([k, v]) => `  ${k}: ${v};`).join('\n');
        salida += `${selector} {\n${decl}\n}\n\n`;
      });
    }
    return salida;
  }

  // --------------------------------------------------------------------
  // fonts.css — a partir de fuentes_documento (todas las @font-face) o,
  // si no está disponible, de fuente_personalizada (solo la del elemento).
  // --------------------------------------------------------------------
  function construirFontsCss(extractionResult, modo) {
    const datosElemento = modo === 'elemento' || modo === 'combinado' ? extractionResult?.elemento?.datos : null;
    const fuentes = (datosElemento && datosElemento.fuentes_documento) || (datosElemento && datosElemento.fuente_personalizada) || [];

    if (!fuentes.length) {
      return '/* fonts.css\n' +
        '   No se detectaron declaraciones @font-face en este ExtractionResult. */\n';
    }

    return fuentes.map(f => `@font-face {\n  font-family: ${f['font-family']};\n  font-weight: ${f['font-weight']};\n  font-style: ${f['font-style']};\n  src: ${f.src};\n}`).join('\n\n') + '\n';
  }

  // --------------------------------------------------------------------
  // styles.css — SOLO si ya existe CSS real generado (generarCSS() de
  // content.js, para el modo `elemento`). En modo `arbol` puro no se
  // inventa CSS para todos los nodos todavía: se deja explícito por qué.
  // --------------------------------------------------------------------
  function construirStylesCss(extractionResult, modo) {
    if (modo === 'elemento' || modo === 'combinado') {
      const css = extractionResult?.elemento?.css;
      if (css) return css;
    }
    return '/* styles.css\n' +
      '   Todavía no se reconstruye CSS para el árbol completo (fuera del alcance\n' +
      '   de esta ronda). Cuando la extracción incluya un `elemento` (datos +\n' +
      '   css de generarCSS()), ese CSS real se vuelca aquí sin modificarlo. */\n';
  }

  // --------------------------------------------------------------------
  // index.html — placeholder explícito, NO HTML inventado. Solo referencia
  // los archivos reales del proyecto y deja metadata real en comentarios.
  // --------------------------------------------------------------------
  function construirIndexHtml(metadata) {
    const titulo = (metadata && metadata.titulo) || 'Proyecto exportado';
    const url = (metadata && metadata.url) || 'no disponible';
    return `<!DOCTYPE html>
<!--
  Este archivo es un PLACEHOLDER preparado por ProjectExporter (Ronda 4).
  No contiene HTML reconstruido: eso queda para una ronda futura, cuando
  el exportador pueda reconstruir markup a partir de tree.json + layout.json
  + computed.json usando únicamente datos reales de la extracción.

  Origen: ${url}
-->
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtmlLigero(titulo)}</title>
  <link rel="stylesheet" href="variables.css">
  <link rel="stylesheet" href="fonts.css">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <!-- Reconstrucción pendiente. Ver README.md para el estado de cada archivo. -->
</body>
</html>
`;
  }

  function escapeHtmlLigero(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // --------------------------------------------------------------------
  // Validación del proyecto (Ronda 6 - Parte 2B)
  // --------------------------------------------------------------------

  function validarReferenciasInternas(normalizado, advertencias) {
    if (!normalizado || !normalizado.arbol || !normalizado.arbol.arbol) return;

    const idMap = new Set();
    // Primera pasada: recolectar todos los IDs del árbol capturado.
    // Los IDs pueden estar en `nodo.id` (del atributo id del elemento) o en `nodo.atributos.id`
    // (para elementos SVG donde se capturan todos los atributos).
    recorrerArbol(normalizado.arbol.arbol, (nodo) => {
        if (nodo.id) {
            idMap.add(nodo.id);
        }
        if (nodo.atributos && nodo.atributos.id) {
            idMap.add(nodo.atributos.id);
        }
    });

    // Segunda pasada: verificar las referencias en las etiquetas <use>.
    recorrerArbol(normalizado.arbol.arbol, (nodo) => {
        if (nodo.tag === 'use') {
            const href = (nodo.atributos && (nodo.atributos.href || nodo.atributos['xlink:href'])) || '';
            if (href.startsWith('#')) {
                const targetId = href.substring(1);
                if (!idMap.has(targetId)) {
                    const nodeId = (nodo.identidad && nodo.identidad.id) || '(desconocido)';
                    advertencias.push(`Referencia interna rota detectada: El elemento <use> (data-cde-id: ${nodeId}) apunta a un ID no encontrado en el árbol capturado: "${href}".`);
                }
            }
        }
    });
  }

  // --------------------------------------------------------------------
  // metadata.json — info real del proyecto exportado.
  // --------------------------------------------------------------------
  function construirMetadata(extractionResult, modo, resumenArchivos, normalizado, assetManagerResult, cssBuilderResult, htmlBuilderResult, advertenciasValidacion, reconstruccionResult) {
    const metadata = (extractionResult?.metadata || {}) || {};
    const contextoStats = (modo === 'arbol' || modo === 'combinado')
      ? extractionResult?.arbol?.resumen && extractionResult?.arbol?.resumen.contexto
      : (extractionResult.elemento && extractionResult?.elemento?.datos && extractionResult?.elemento?.datos.contexto_stats);

    // RONDA 6 (PARTE 2C): Sistema de diagnóstico.
    const diagnostico = {
      resumen: {
        total_problemas: 0,
        recursos_inaccesibles: 0,
        conflictos_de_nombre: 0,
        recursos_omitidos: 0,
        urls_duplicadas: 0,
        referencias_rotas: 0,
      },
      recursos_inaccesibles: [],
      conflictos_de_nombre: [],
      recursos_omitidos: [],
      urls_duplicadas: [],
      referencias_rotas: [],
    };

    if (assetManagerResult) {
      (assetManagerResult?.assets || []).forEach(asset => {
        if (!asset.exportable) {
          diagnostico.recursos_inaccesibles.push({
            url: asset.url,
            tipo: asset.tipo,
            esquema: asset.esquema,
            motivo: `El esquema "${asset.esquema}" no es exportable (referencia efímera o no soportada).`
          });
        }
      });
      (assetManagerResult.advertencias || []).forEach(msg => {
        if (msg.includes('Conflicto de nombre de archivo resuelto')) {
          const match = /"([^"]+)" fue renombrado a "([^"]+)" en la carpeta "([^"]+)"/.exec(msg);
          if (match) diagnostico.conflictos_de_nombre.push({ original: match[1], nuevo: match[2], carpeta: match[3] });
        } else if (msg.includes('URL de recurso duplicada')) {
          const match = /"([^"]+)"/.exec(msg);
          if (match) diagnostico.urls_duplicadas.push({ url: match[1] });
        } else if (msg.includes('recurso sin URL')) {
          diagnostico.recursos_omitidos.push({ motivo: msg });
        }
      });
    }

    if (advertenciasValidacion) {
      diagnostico.referencias_rotas = advertenciasValidacion.map(msg => {
        const matchId = /data-cde-id: ([^)]+)/.exec(msg);
        const matchHref = /apunta a un ID no encontrado.*: "([^"]+)"/.exec(msg);
        return {
          nodo_id: matchId ? matchId[1] : 'desconocido',
          referencia: matchHref ? matchHref[1] : 'desconocida',
          mensaje: msg,
        };
      });
    }

    diagnostico.resumen.recursos_inaccesibles = diagnostico.recursos_inaccesibles.length;
    diagnostico.resumen.conflictos_de_nombre = diagnostico.conflictos_de_nombre.length;
    diagnostico.resumen.recursos_omitidos = diagnostico.recursos_omitidos.length;
    diagnostico.resumen.urls_duplicadas = diagnostico.urls_duplicadas.length;
    diagnostico.resumen.referencias_rotas = diagnostico.referencias_rotas.length;
    diagnostico.resumen.total_problemas = Object.values(diagnostico.resumen).reduce((a, b) => a + b, 0) - diagnostico.resumen.total_problemas;

    const advertenciasGenerales = [
      ...((cssBuilderResult && cssBuilderResult.advertencias) || []),
      ...((htmlBuilderResult && htmlBuilderResult.advertencias) || []),
      ...(normalizado && normalizado.advertencias ? normalizado.advertencias.filter(a => !a.includes('recurso')) : []),
    ];

    const erroresPipeline = [
      ...((normalizado && normalizado.errores) || []),
      ...((assetManagerResult && assetManagerResult.errores) || []),
    ];

    const advertenciasFallbackSinBuilders = [
      !htmlBuilderResult ? 'index.html es un placeholder (HTMLBuilder no está cargado): no hay HTML reconstruido.' : null,
      (!cssBuilderResult && modo === 'arbol') ? 'styles.css es un placeholder (CSSBuilder no está cargado): no hay CSS reconstruido para el árbol.' : null,
    ].filter(Boolean);

    return {
      generador: 'Copiador de Diseño Exacto — ProjectExporter',
      version_exportador: VERSION_EXPORTADOR,
      generado_en: new Date().toISOString(),
      pagina: {
        url: metadata.url || null,
        titulo: metadata.titulo || null,
        userAgent: metadata.userAgent || null,
        viewport: metadata.viewport || null,
      },
      modo_extraccion: modo,
      estadisticas_extraccion: contextoStats || null,
      pipeline: {
        normalizer_usado: !!normalizado,
        asset_manager_usado: !!assetManagerResult,
        css_builder_usado: !!cssBuilderResult,
        html_builder_usado: !!htmlBuilderResult,
        normalizer_version: normalizado ? normalizado.version : null,
        asset_manager_version: assetManagerResult ? assetManagerResult.version : null,
        css_builder_version: cssBuilderResult ? cssBuilderResult.version : null,
        html_builder_version: htmlBuilderResult ? htmlBuilderResult.version : null,
        reconstruction_usado: !!reconstruccionResult,
        reconstruction_version: reconstruccionResult ? reconstruccionResult.version : null,
      },
      reconstruccion: reconstruccionResult ? {
        framework_detectado: reconstruccionResult?.framework?.principal,
        motor_recomendado: reconstruccionResult?.plan_reconstruccion?.motor_recomendado,
        archivos: ['reconstruccion/estructura.json', 'reconstruccion/dependencias.json', 'reconstruccion/assets.json', 'reconstruccion/scripts.json', 'reconstruccion/framework.json'],
      } : null,
      archivos_generados: resumenArchivos,
      diagnostico,
      advertencias: [
        ...advertenciasFallbackSinBuilders,
        ...advertenciasGenerales,
      ].filter(Boolean),
      errores_pipeline: erroresPipeline,
    };
  }

  // --------------------------------------------------------------------
  // README.md — documentación real del estado del proyecto exportado.
  // --------------------------------------------------------------------
  function construirReadme(modo, resumenArchivos, metadata) {
    const filas = resumenArchivos.map(a => `| \`${a.ruta}\` | ${a.estado} |`).join('\n');
    return `# Proyecto exportado

Generado por **Copiador de Diseño Exacto** (ProjectExporter, Ronda 12).

- Modo de extracción: \`${modo}\`
- Origen: ${(metadata && metadata.url) || 'no disponible'}
- Generado: ${new Date().toISOString()}

## Estado de los archivos

| Archivo | Estado |
|---|---|
${filas}

El sistema de descarga de assets se ha mejorado con un mecanismo de reintentos
para aumentar la robustez frente a fallos de red transitorios. El proyecto
completo se empaqueta como un único archivo .zip antes de descargarse, por lo
que es autosuficiente y contiene todos los recursos necesarios.

## Reconstrucción (carpeta \`reconstruccion/\`)

Si el módulo de Reconstrucción estuvo cargado, el ZIP incluye además:

- \`reconstruccion/estructura.json\`: estructura de carpetas sugerida para reconstruir el proyecto como código fuente.
- \`reconstruccion/dependencias.json\`: scripts externos, librerías JS detectadas e imports ES module.
- \`reconstruccion/assets.json\`: sprites CSS, SVG, JSON embebido, fuentes y variables CSS del documento.
- \`reconstruccion/scripts.json\`: orden real de carga (scripts/CSS), animaciones, observers, custom elements y Shadow DOM.
- \`reconstruccion/framework.json\`: framework de UI y librerías CSS detectadas (React, Vue, Angular, Next, Nuxt, Astro, Svelte, Tailwind, Bootstrap, Material UI...), con un plan de reconstrucción sugerido.

## Motor de Reconstrucción Inteligente (Ronda 14)

- \`styles/site.css\`, \`styles/computed.css\`, \`styles/animations.css\`, \`styles/media.css\`, \`styles/variables.css\`: CSS avanzado a nivel documento (reglas originales, computadas, @keyframes/animation/transition/transform/filter, @media agrupadas y variables CSS con herencia).
- \`dom-tree.json\`: árbol DOM enriquecido (posición, profundidad, índice, atributos, dataset, clases, estilos inline, shadow root, iframe, slot, rol ARIA y accesibilidad).
- \`events.json\`: listeners (\`addEventListener\` reales + atributos \`on*\` inline) y observers (\`MutationObserver\`/\`IntersectionObserver\`) detectados.
- \`apis.json\`: vista interpretada de las llamadas de red capturadas (endpoint, método, headers, parámetros, body de ejemplo, respuesta observada, autenticación/CSRF/cookies detectados).
- \`REPORT.md\`: reporte técnico agregando framework, componentes, assets, CSS, APIs, eventos, variables CSS, Shadow DOM, iframes, peso total, tiempo de captura, advertencias y errores.
- Recursos ampliados en \`assets/\`: manifest.json, robots.txt, sitemap.xml, preload/prefetch/modulepreload, video/audio de toda la página e íconos adicionales (además de lo que ya preparaba AssetManager).

## Auditoría técnica avanzada (Ronda 15)

Si el módulo de Auditoría (\`site-audit.js\`) estuvo cargado, el ZIP incluye además:

- \`css-audit.json\`: inventario de selectores con especificidad aproximada, reglas potencialmente redundantes, variables CSS, media queries, \`@supports\`, \`@layer\`, \`@keyframes\`, pseudo-clases y pseudo-elementos.
- \`fonts-report.json\`: Google Fonts, Adobe Fonts (Typekit), fuentes locales, fuentes variables y formatos (\`woff\`/\`woff2\`/\`ttf\`/\`otf\`/\`eot\`/\`svg\`).
- \`svg-report.json\`: SVG inline y externos, \`symbol\`/\`use\` (sprites), gradients, masks, clipPath, patterns y filters.
- \`canvas-report.json\`: inventario de \`<canvas>\` (tamaño, atributos, contexto inferido sin forzar \`getContext()\` sobre el canvas real).
- \`webgl-report.json\`: soporte WebGL/WebGL2 del navegador y detección de Three.js, PixiJS y Babylon.js.
- \`resources-report.json\`: imágenes, videos, audios, subtítulos, posters, favicons, iconos y preload/prefetch/modulepreload.
- \`globals.json\`: variables globales relevantes (nombre y tipo únicamente, sin serializar valores).
- \`storage-report.json\`: estructura de localStorage/sessionStorage/cookies/IndexedDB/CacheStorage (claves y tamaños aproximados, nunca valores).

## Próximos pasos (rondas futuras)

1. Captura y restauración de estados más complejos (ej. animaciones, localStorage).
2. Soporte para Shadow DOM cerrado.
`;
  }

  // --------------------------------------------------------------------
  // Marcadores de carpeta para assets/ (no son recursos, son placeholders
  // de texto para que la estructura de carpetas quede creada al descargar).
  // --------------------------------------------------------------------
  // ======================================================================
  // RONDA 14 (PARTE 1) — MOTOR DE RECONSTRUCCIÓN INTELIGENTE
  // ======================================================================
  // Todo lo de acá abajo es ADITIVO: si los módulos de origen (css-advanced.js,
  // resource-scanner.js, events-inspector.js/-page.js) no están cargados, o
  // el ExtractionResult no trae `cssAvanzado`/`recursosDocumento` (rondas
  // anteriores de content.js no los adjuntaban), estas funciones devuelven
  // contenido "sin datos" en vez de fallar, y el resto del ZIP no se ve
  // afectado. Nada de lo que sigue modifica una función existente.
  // ----------------------------------------------------------------------

  // ---- 1. CSS avanzado: styles/site.css, media.css, animations.css, ----
  // ----    variables.css, computed.css                                ----
  function construirSiteCss(cssAvanzado) {
    if (!cssAvanzado || !cssAvanzado.reglas || !cssAvanzado.reglas.length) {
      return '/* styles/site.css — sin datos: css-advanced.js no estaba cargado o no se detectaron reglas accesibles (CORS). */\n';
    }
    const encabezado = `/* styles/site.css — RONDA 14: reglas originales del sitio, en orden de documento.\n   Hojas de estilo: ${cssAvanzado.hojas.total} (bloqueadas por CORS: ${cssAvanzado.hojas.bloqueadas}) */\n\n`;
    const cuerpo = cssAvanzado.reglas.map(r => {
      const notas = [r.media ? `media: ${r.media}` : null, r.supports ? `supports: ${r.supports}` : null, r.layer ? `layer: ${r.layer}` : null].filter(Boolean);
      const prefijo = notas.length ? `/* ${notas.join(' | ')} */\n` : '';
      return `${prefijo}${r.selector} {\n  ${r.cssText}\n}\n`;
    }).join('\n');
    return encabezado + cuerpo;
  }

  function construirMediaCss(cssAvanzado) {
    if (!cssAvanzado || !cssAvanzado.mediaQueries || !cssAvanzado.mediaQueries.length) {
      return '/* styles/media.css — no se detectaron reglas dentro de @media en este sitio. */\n';
    }
    return cssAvanzado.mediaQueries.map(bloque => {
      const reglas = bloque.reglas.map(r => `  ${r.selector} {\n    ${r.cssText}\n  }`).join('\n');
      return `@media ${bloque.query} {\n${reglas}\n}\n`;
    }).join('\n');
  }

  function construirAnimationsCss(cssAvanzado) {
    if (!cssAvanzado) return '/* styles/animations.css — sin datos: css-advanced.js no estaba cargado. */\n';
    const partes = [];
    (cssAvanzado.keyframes || []).forEach(k => { if (k.cssText) partes.push(k.cssText); });
    (cssAvanzado.animaciones || []).forEach(a => {
      const decls = [
        ...(a.animation ? Object.entries(a.animation) : []),
        ...(a.transition ? Object.entries(a.transition) : []),
        ...(a.transform ? Object.entries(a.transform) : []),
        ...(a.filtro ? Object.entries(a.filtro) : []),
      ].map(([k, v]) => `  ${k}: ${v};`).join('\n');
      if (!decls) return;
      const prefijo = a.media ? `/* media: ${a.media} */\n` : '';
      partes.push(`${prefijo}${a.selector} {\n${decls}\n}`);
    });
    return partes.length ? partes.join('\n\n') + '\n' : '/* styles/animations.css — no se detectaron @keyframes, animation, transition, transform ni filter/backdrop-filter. */\n';
  }

  function construirVariablesCssAvanzado(cssAvanzado) {
    if (!cssAvanzado || !cssAvanzado.variablesDocumento) return '/* styles/variables.css — sin datos: css-advanced.js no estaba cargado. */\n';
    const { root, locales } = cssAvanzado.variablesDocumento;
    const partes = [];
    const rootDecls = Object.entries(root || {}).map(([k, v]) => `  ${k}: ${v};`).join('\n');
    partes.push(`:root {\n${rootDecls || '  /* sin variables detectadas en :root */'}\n}`);
    (locales || []).forEach(({ selector, variables }) => {
      const decls = Object.entries(variables).map(([k, v]) => `  ${k}: ${v};`).join('\n');
      if (decls) partes.push(`${selector} {\n${decls}\n}`);
    });
    return partes.join('\n\n') + '\n';
  }

  function construirComputedCss(entrada, modo) {
    const bloques = [];
    const agregar = (path, estilos) => {
      if (!estilos) return;
      const decls = Object.entries(estilos).filter(([, v]) => v != null && v !== '').map(([k, v]) => `  ${k}: ${v};`).join('\n');
      if (!decls) return;
      bloques.push(`${path || '/* selector no disponible */ *'} {\n${decls}\n}`);
    };
    if (modo === 'arbol' || modo === 'combinado') {
      recorrerArbol(entrada.arbol.arbol, (n) => agregar(n.identidad ? n.identidad.path : null, n.estilos));
    }
    if (modo === 'elemento' || modo === 'combinado') {
      const { datos } = entrada.elemento;
      agregar(datos.identidad ? datos.identidad.path : null, datos.estilos_completos || null);
    }
    return bloques.length ? bloques.join('\n\n') + '\n' : '/* styles/computed.css — sin nodos capturados. */\n';
  }

  // Arma los 5 archivos nuevos bajo styles/. `entrada.cssAvanzado` lo
  // adjunta content.js (ver datosAvanzadosRonda14()) antes de llamar a
  // crearProyecto(); si no está presente, cada archivo queda con su
  // contenido "sin datos" (nunca se inventa CSS que no se detectó).
  function construirArchivosCssAvanzado(entrada, modo) {
    const cssAvanzado = entrada.cssAvanzado || null;
    return [
      { ruta: 'styles/site.css', contenido: construirSiteCss(cssAvanzado), tipo: 'text/css' },
      { ruta: 'styles/computed.css', contenido: construirComputedCss(entrada, modo), tipo: 'text/css' },
      { ruta: 'styles/animations.css', contenido: construirAnimationsCss(cssAvanzado), tipo: 'text/css' },
      { ruta: 'styles/media.css', contenido: construirMediaCss(cssAvanzado), tipo: 'text/css' },
      { ruta: 'styles/variables.css', contenido: construirVariablesCssAvanzado(cssAvanzado), tipo: 'text/css' },
    ];
  }

  // ---- 2. Recursos completos: assets detectados a nivel documento por ----
  // ----    resource-scanner.js (manifest, robots.txt, sitemap.xml,     ----
  // ----    preload/prefetch/modulepreload, video/audio de toda la      ----
  // ----    página, íconos adicionales). Se suman a los assets que ya   ----
  // ----    prepara AssetManager (arquitectura Ronda 5), sin tocarla.   ----
  function construirArchivosDeRecursosDocumento(entrada) {
    const recursosDocumento = entrada && entrada.recursosDocumento;
    if (!recursosDocumento || !recursosDocumento.recursos || !recursosDocumento.recursos.length) return [];
    return recursosDocumento.recursos.map(r => ({
      ruta: `${r.carpeta}/${r.nombre}`,
      origen: 'asset',
      url: r.url,
    }));
  }

  // ---- RONDA 15 (PARTE 1): Auditoría técnica avanzada del sitio. ----
  // Toma entrada.siteAudit (ya calculado por content.js vía
  // window.CDESiteAudit.recolectarTodo(), ver content.js) y lo separa en
  // los 8 archivos pedidos por la especificación. 100% aditivo: si
  // entrada.siteAudit es null (CDESiteAudit no cargó, o falló), esta
  // función devuelve una lista vacía y el resto del ZIP no cambia.
  function construirArchivosSiteAudit(entrada) {
    const siteAudit = entrada && entrada.siteAudit;
    if (!siteAudit) return [];
    const archivo = (ruta, contenido) => ({ ruta, contenido: jsonSeguro(contenido), tipo: 'application/json' });
    return [
      archivo('css-audit.json', siteAudit.cssAudit),
      archivo('fonts-report.json', siteAudit.fontsReport),
      archivo('svg-report.json', siteAudit.svgReport),
      archivo('canvas-report.json', siteAudit.canvasReport),
      archivo('webgl-report.json', siteAudit.webglReport),
      archivo('resources-report.json', siteAudit.resourcesReport),
      archivo('globals.json', siteAudit.globalsReport),
      archivo('storage-report.json', siteAudit.storageReport),
    ];
  }

  // ---- 4. DOM enriquecido: dom-tree.json ----
  // Reproyecta el árbol que capturarArbol() ya construyó (content.js),
  // exponiendo explícitamente los campos que pide la Ronda 14 (posición,
  // profundidad, índice, dataset, estilos inline, shadow root, iframe,
  // slot, rol ARIA...). No vuelve a tocar el DOM: son los mismos datos que
  // ya existían en tree.json, reorganizados.
  function proyectarNodoDomEnriquecido(n) {
    if (!n) return null;
    const atributos = n.atributos || {};
    const dataset = {};
    Object.keys(atributos).forEach(k => { if (k.startsWith('data-')) dataset[k.slice(5)] = atributos[k]; });
    return {
      tag: n.tag,
      id: n.id || null,
      clases: n.clases ? n.clases.split(/\s+/).filter(Boolean) : [],
      atributos,
      dataset,
      estilos_inline: atributos.style || null,
      posicion: n.rect ? { top: n.rect.top, left: n.rect.left, w: n.rect.w, h: n.rect.h } : null,
      profundidad: n.identidad ? n.identidad.depth : null,
      indice: n.identidad ? n.identidad.indiceHermano : null,
      path: n.identidad ? n.identidad.path : null,
      rol_aria: (n.accesibilidad && n.accesibilidad.role) || atributos.role || null,
      accesibilidad: n.accesibilidad || null,
      shadow_root: !!(n.shadow_dom && n.shadow_dom.length),
      iframe: n.iframe || null,
      slot: atributos.slot || null,
      hijos: (n.hijos || []).map(proyectarNodoDomEnriquecido).filter(Boolean),
      shadow_dom: (n.shadow_dom || []).map(proyectarNodoDomEnriquecido).filter(Boolean),
    };
  }

  function construirDomTree(entrada, modo) {
    if (modo === 'arbol' || modo === 'combinado') {
      return { modo, arbol: proyectarNodoDomEnriquecido(entrada.arbol.arbol) };
    }
    if (modo === 'elemento') {
      const { datos } = entrada.elemento;
      return {
        modo,
        arbol: {
          tag: null, etiqueta: datos.etiqueta, id: null, clases: [], atributos: {}, dataset: {},
          estilos_inline: null, posicion: null, profundidad: 0, indice: 0,
          path: datos.identidad ? datos.identidad.path : null,
          rol_aria: null, accesibilidad: null, shadow_root: false, iframe: null, slot: null,
          hijos: [], shadow_dom: [],
          _nota: 'Extracción de un solo elemento: no hay recorrido de hijos.',
        },
      };
    }
    return { modo: null, arbol: null };
  }

  // ---- 5. Eventos: events.json ----
  // Combina listeners detectados en tiempo real (addEventListener,
  // MutationObserver, IntersectionObserver — vía events-inspector.js) con
  // una detección estática de atributos on*="" ya presentes en el árbol
  // capturado (sin tocar `document` de nuevo).
  function listenersInlineDesdeArbol(entrada, modo) {
    const encontrados = [];
    const REGEX_ON = /^on[a-z]+$/i;
    const visit = (n) => {
      const atributos = n.atributos || {};
      Object.keys(atributos).forEach(k => {
        if (REGEX_ON.test(k)) {
          encontrados.push({ tipoEvento: k.slice(2), objetivo: (n.identidad && n.identidad.path) || n.tag });
        }
      });
    };
    if (modo === 'arbol' || modo === 'combinado') recorrerArbol(entrada.arbol.arbol, visit);
    return encontrados;
  }

  function construirArchivoEvents(entrada, modo) {
    const inline = listenersInlineDesdeArbol(entrada, modo);
    if (window.CDEEventsInspector && typeof window.CDEEventsInspector.generarResumen === 'function') {
      return window.CDEEventsInspector.generarResumen(inline);
    }
    return {
      total_listeners: inline.length,
      total_observers: 0,
      listeners: inline.map(i => ({ ...i, origen: 'atributo-inline', delegacion: false })),
      observers: { mutation_observer: 0, intersection_observer: 0, detalle: [] },
      nota: 'events-inspector.js no estaba cargado: solo se detectaron listeners inline (atributos on*).',
    };
  }

  // ---- 3. APIs inteligentes: apis.json ----
  function construirApisJson() {
    if (!window.CDEApiInspector || typeof window.CDEApiInspector.obtenerCapturas !== 'function') return null;
    const capturas = window.CDEApiInspector.obtenerCapturas();
    if (!capturas.length) return null;
    const lista = typeof window.CDEApiInspector.generarApisJson === 'function' ? window.CDEApiInspector.generarApisJson(capturas) : [];
    return { total: lista.length, apis: lista };
  }

  // ---- 6. REPORT.md ----
  function construirReport(entrada, modo, resumenArchivos, assetManagerResult, cssAvanzado, eventsResumen, apisJson, reconstruccionResult, contextoStats, siteAudit) {
    const frameworkDetectado = reconstruccionResult && reconstruccionResult.framework
      ? (reconstruccionResult?.framework?.principal || 'no identificado')
      : 'no detectado (módulo de Reconstrucción no cargado)';

    let componentesAprox = 0, shadowCount = 0, iframeCount = 0;
    if (modo === 'arbol' || modo === 'combinado') {
      recorrerArbol(entrada.arbol.arbol, (n) => {
        componentesAprox++;
        if (n.shadow_dom && n.shadow_dom.length) shadowCount++;
        if (n.iframe) iframeCount++;
      });
    }

    const totalAssets = assetManagerResult ? assetManagerResult.total_assets : 0;
    const totalReglasCss = cssAvanzado ? cssAvanzado.reglas.length : 0;
    const totalVariables = cssAvanzado ? Object.keys((cssAvanzado.variablesDocumento && cssAvanzado.variablesDocumento.root) || {}).length : 0;
    const totalMediaQueries = cssAvanzado ? cssAvanzado.mediaQueries.length : 0;
    const totalKeyframes = cssAvanzado ? cssAvanzado.keyframes.length : 0;
    const totalApis = apisJson ? apisJson.total : 0;
    const totalEventos = eventsResumen ? eventsResumen.total_listeners : 0;
    const totalObservers = eventsResumen ? eventsResumen.total_observers : 0;
    const pesoTotalBytes = resumenArchivos.reduce((acc, f) => acc + (f.bytes_aprox || 0), 0);
    const tiempoCaptura = contextoStats ? `${contextoStats.duracion_ms} ms` : 'no disponible';

    const advertencias = [
      ...((assetManagerResult && assetManagerResult.advertencias) || []),
      ...((cssAvanzado && cssAvanzado.advertencias) || []),
    ];
    const errores = [
      ...((assetManagerResult && assetManagerResult.errores) || []),
      ...((contextoStats && contextoStats.errores) ? contextoStats.errores.map(e => e.mensaje) : []),
    ];

    const tableCssRecuperacion = entrada.cssRecovery ? `
## Recuperación CSS (Ronda 18)

- **Hojas detectadas**: ${entrada.cssRecovery.stats.detectadas}
- **Accesibles**: ${entrada.cssRecovery.stats.accesibles}
- **Recuperadas mediante fetch**: ${entrada.cssRecovery.stats.fetch}
- **Recuperadas desde cache**: ${entrada.cssRecovery.stats.cache}
- **Reconstruidas por computed**: ${entrada.cssRecovery.stats.computed}
- **No recuperables**: ${entrada.cssRecovery.stats.imposibles}
- **Cobertura estimada**: ${entrada.cssRecovery.stats.cobertura}%
` : '';

    return `# Reporte técnico — Motor de Reconstrucción Inteligente

Generado por **Copiador de Diseño Exacto** (Ronda 14, Parte 1).

- Origen: ${(entrada.metadata && entrada.metadata.url) || 'no disponible'}
- Modo de extracción: \`${modo}\`
- Generado: ${new Date().toISOString()}

## Resumen

| Métrica | Valor |
|---|---|
| Framework detectado | ${frameworkDetectado} |
| Componentes/nodos capturados | ${componentesAprox} |
| Shadow DOM detectados | ${shadowCount} |
| Iframes detectados | ${iframeCount} |
| Assets detectados | ${totalAssets} |
| Reglas CSS capturadas | ${totalReglasCss} |
| Variables CSS (:root) | ${totalVariables} |
| Media queries | ${totalMediaQueries} |
| @keyframes | ${totalKeyframes} |
| Llamadas API capturadas | ${totalApis} |
| Listeners de eventos detectados | ${totalEventos} |
| Observers (Mutation/Intersection) | ${totalObservers} |
| Peso total aproximado | ${pesoTotalBytes} bytes (archivos de texto; no incluye assets binarios) |
| Tiempo de captura | ${tiempoCaptura} |

${tableCssRecuperacion}

## Advertencias (${advertencias.length})

${advertencias.length ? advertencias.map(a => `- ${a}`).join('\n') : '_Sin advertencias._'}

## Errores (${errores.length})

${errores.length ? errores.map(e => `- ${e}`).join('\n') : '_Sin errores._'}

## Archivos generados

${resumenArchivos.map(a => `- \`${a.ruta}\` (${a.estado})`).join('\n')}

${construirSeccionSiteAudit(siteAudit)}`;
  }

  // RONDA 15 (PARTE 1): sección adicional de REPORT.md con las métricas de
  // la auditoría técnica avanzada (css-audit, fonts, svg, canvas, webgl,
  // resources, globals, storage). Aditiva y aislada: si siteAudit es null
  // (CDESiteAudit no cargó), devuelve una nota y el resto de REPORT.md
  // queda exactamente igual que en la Ronda 14.
  function construirSeccionSiteAudit(siteAudit) {
    if (!siteAudit) {
      return `## Auditoría técnica avanzada (Ronda 15)\n\n_No disponible: el módulo de auditoría (site-audit.js) no estaba cargado._\n`;
    }
    const css = siteAudit.cssAudit || {};
    const cssResumen = css.resumen || {};
    const fonts = (siteAudit.fontsReport && siteAudit.fontsReport.resumen) || {};
    const svg = (siteAudit.svgReport && siteAudit.svgReport.resumen) || {};
    const canvas = (siteAudit.canvasReport && siteAudit.canvasReport.resumen) || {};
    const webgl = (siteAudit.webglReport && siteAudit.webglReport.resumen) || {};
    const resources = (siteAudit.resourcesReport && siteAudit.resourcesReport.resumen) || {};
    const globals = (siteAudit.globalsReport && siteAudit.globalsReport.resumen) || {};
    const storage = siteAudit.storageReport || {};
    const storageClaves = (storage.localStorage ? storage.localStorage.total_claves || 0 : 0)
      + (storage.sessionStorage ? storage.sessionStorage.total_claves || 0 : 0);

    return `## Auditoría técnica avanzada (Ronda 15)

Generado en ${siteAudit.tiempo_analisis_ms != null ? `${siteAudit.tiempo_analisis_ms} ms` : 'tiempo no disponible'}.

| Auditoría | Métrica clave | Valor |
|---|---|---|
| CSS | Selectores únicos / reglas totales | ${cssResumen.selectores_unicos ?? '—'} / ${cssResumen.total_reglas ?? '—'} |
| CSS | Reglas potencialmente redundantes | ${cssResumen.reglas_potencialmente_redundantes ?? '—'} |
| CSS | Pseudo-clases / pseudo-elementos | ${cssResumen.selectores_con_pseudo_clases ?? '—'} / ${cssResumen.selectores_con_pseudo_elementos ?? '—'} |
| Fuentes | @font-face totales | ${fonts.total_font_face ?? '—'} |
| Fuentes | Google Fonts / Adobe Fonts | ${fonts.google_fonts ? 'sí' : 'no'} / ${fonts.adobe_fonts ? 'sí' : 'no'} |
| Fuentes | Fuentes variables detectadas | ${fonts.fuentes_variables_detectadas ?? '—'} |
| SVG | Inline / externos | ${svg.svg_inline ?? '—'} / ${svg.svg_externos ?? '—'} |
| SVG | Sprites detectados | ${svg.sprites_detectados ?? '—'} |
| Canvas | Elementos \`<canvas>\` | ${canvas.total_canvas ?? '—'} |
| WebGL | Soporte del navegador (WebGL / WebGL2) | ${webgl.soporte_webgl_navegador ? 'sí' : 'no'} / ${webgl.soporte_webgl2_navegador ? 'sí' : 'no'} |
| WebGL | Three.js / PixiJS / Babylon.js | ${webgl.threejs_detectado ? 'sí' : 'no'} / ${webgl.pixijs_detectado ? 'sí' : 'no'} / ${webgl.babylonjs_detectado ? 'sí' : 'no'} |
| Recursos | Recursos de documento / imágenes | ${resources.total_recursos_documento ?? '—'} / ${resources.total_imagenes ?? '—'} |
| Globals | Variables globales no nativas | ${globals.total_globals_no_nativas ?? '—'} |
| Storage | Claves localStorage + sessionStorage | ${storageClaves} |

Ver \`css-audit.json\`, \`fonts-report.json\`, \`svg-report.json\`, \`canvas-report.json\`, \`webgl-report.json\`, \`resources-report.json\`, \`globals.json\` y \`storage-report.json\` para el detalle completo.
`;
  }

  function construirMarcadoresAssets() {
    return carpetasAssetsDisponibles().map(carpeta => ({
      ruta: `assets/${carpeta}/.mantener`,
      contenido: `Carpeta reservada para recursos de tipo "${carpeta}".\nTodavía sin contenido: la descarga de recursos es una ronda futura.\n`,
      tipo: 'text/plain',
    }));
  }

  // --------------------------------------------------------------------
  // Construcción de archivos de assets (Ronda 10)
  // --------------------------------------------------------------------
  function construirArchivosDeAssets(assetManagerResult) {
    if (!assetManagerResult || !assetManagerResult.assets) {
      return [];
    }

    return assetManagerResult.assets
      .filter(asset => asset.exportable) // Omitir assets no exportables (blob:, etc.)
      .map(asset => ({
        // El campo 'ruta' será completado por crearProyecto con la carpetaRaiz.
        // Aquí solo preparamos la estructura del "trabajo" de descarga.
        ruta: asset.rutaRelativa,
        origen: 'asset',
        url: asset.url, // URL original para que background.js la descargue
      }));
  }

  // --------------------------------------------------------------------
  // RONDA 13.2 — Archivos de la carpeta api/ (llamadas de red capturadas
  // por api-inspector.js). Es aditivo: si window.CDEApiInspector no está
  // cargado, o no capturó ninguna llamada, no se genera nada y el resto
  // del ZIP queda exactamente igual que antes.
  // --------------------------------------------------------------------

  function nombreArchivoParaRequest(req, indice) {
    let base = `${indice + 1}-${(req.method || 'req').toLowerCase()}`;
    try {
      const u = new URL(req.url, req.pagina || undefined);
      base += `-${u.hostname}${u.pathname}`;
    } catch (e) {
      base += `-${req.url || 'sin-url'}`;
    }
    base = base.replace(/[^a-z0-9-]+/gi, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    return base.slice(0, 80) || `request-${indice + 1}`;
  }

  function construirArchivosAPI() {
    if (!window.CDEApiInspector || typeof window.CDEApiInspector.obtenerCapturas !== 'function') {
      return [];
    }
    const capturas = window.CDEApiInspector.obtenerCapturas();
    if (!capturas.length) return [];

    const archivos = [];

    // api/requests.json — todas las capturas, tal cual las guardó el inspector.
    archivos.push({
      ruta: 'api/requests.json',
      contenido: jsonSeguro({ total: capturas.length, capturas }),
      tipo: 'application/json',
    });

    // api/postman_collection.json — colección importable en Postman/Insomnia.
    if (typeof window.CDEApiInspector.generarColeccionPostman === 'function') {
      archivos.push({
        ruta: 'api/postman_collection.json',
        contenido: jsonSeguro(window.CDEApiInspector.generarColeccionPostman(capturas, 'APIs detectadas — Copiador de Diseño Exacto')),
        tipo: 'application/json',
      });
    }

    // api/curl/*, api/fetch/*, api/axios/* — un archivo por request capturado.
    capturas.forEach((req, i) => {
      const nombre = nombreArchivoParaRequest(req, i);
      if (typeof window.CDEApiInspector.generarCurl === 'function') {
        archivos.push({ ruta: `api/curl/${nombre}.sh`, contenido: window.CDEApiInspector.generarCurl(req), tipo: 'text/x-shellscript' });
      }
      if (typeof window.CDEApiInspector.generarFetch === 'function') {
        archivos.push({ ruta: `api/fetch/${nombre}.js`, contenido: window.CDEApiInspector.generarFetch(req), tipo: 'application/javascript' });
      }
      if (typeof window.CDEApiInspector.generarAxios === 'function') {
        archivos.push({ ruta: `api/axios/${nombre}.js`, contenido: window.CDEApiInspector.generarAxios(req), tipo: 'application/javascript' });
      }
    });

    return archivos;
  }

  // --------------------------------------------------------------------
  // API PÚBLICA
  // --------------------------------------------------------------------

  // Construye el proyecto completo en memoria a partir de un
  // ExtractionResult. No descarga ni escribe nada en disco: devuelve la
  // lista de archivos con su ruta y contenido, lista para que quien la
  // reciba (content.js, popup, tests) decida cómo persistirla.
  function crearProyecto(extractionResult, opciones = {}) {
    if (!extractionResult || typeof extractionResult !== 'object') {
      throw new Error('ProjectExporter.crearProyecto: se requiere un ExtractionResult.');
    }

    // ==================================================================
    // FASE 1: NORMALIZACIÓN
    // Convierte el ExtractionResult crudo en una estructura limpia y
    // predecible, y extrae una lista plana de referencias a recursos.
    // ==================================================================
    const normalizado = (window.CDENormalize && typeof window.CDENormalize.normalizar === 'function')
      ? window.CDENormalize.normalizar(extractionResult, opciones)
      : null;

    const modo = normalizado ? normalizado.modo : detectarModo(extractionResult);
    if (!modo) {
      throw new Error('ProjectExporter.crearProyecto: el ExtractionResult no tiene `arbol` ni `elemento`.');
    }

    // La entrada para los constructores será el resultado normalizado si
    // existe; si no, el original.
    const entrada = normalizado || extractionResult;

    // ==================================================================
    // FASE 2: PREPARACIÓN DE ASSETS
    // Procesa la lista de recursos, los clasifica, resuelve nombres de
    // archivo y rutas, y genera un registro completo de assets.
    // ==================================================================
    const assetManagerResult = (normalizado && window.CDEAssetManager && typeof window.CDEAssetManager.prepararAssets === 'function')
      ? window.CDEAssetManager.prepararAssets(normalizado, opciones)
      : null;

    // ==================================================================
    // FASE 3: VALIDACIÓN
    // Realiza comprobaciones de integridad sobre el proyecto, como
    // detectar referencias internas rotas en el árbol DOM/SVG.
    // ==================================================================
    const advertenciasValidacion = [];
    if (normalizado) {
        validarReferenciasInternas(normalizado, advertenciasValidacion);
    }

    // ==================================================================
    // FASE 3.5: RECONSTRUCCIÓN (RONDA 15)
    // Delega en window.CDEReconstruction la detección de orden de carga,
    // dependencias, CSS crítico/diferido, sprites, SVG, JSON, animaciones,
    // observers, custom elements/shadow DOM y framework, y arma con eso el
    // plan de reconstrucción del proyecto. Es aditivo: si el módulo no está
    // cargado, esta fase simplemente no agrega nada y el resto del ZIP
    // queda exactamente igual que antes.
    // ==================================================================
    const reconstruccionResult = (window.CDEReconstruction && typeof window.CDEReconstruction.analizar === 'function')
      ? window.CDEReconstruction.analizar({ assetManagerResult })
      : null;
    const archivosReconstruccion = (reconstruccionResult && typeof window.CDEReconstruction.generarArchivosJson === 'function')
      ? window.CDEReconstruction.generarArchivosJson(reconstruccionResult)
      : null;

    // ==================================================================
    // FASE 4: CONSTRUCCIÓN DE ARTEFACTOS (HTML/CSS)
    // Delega en los builders especializados la generación del HTML y CSS
    // final, pasándoles el registro de assets para la reescritura de URLs.
    // ==================================================================
    const cssBuilderResult = (window.CDECssBuilder && typeof window.CDECssBuilder.construir === 'function')
      ? window.CDECssBuilder.construir(entrada, modo, assetManagerResult)
      : null;
    const stateJsonContenido = jsonSeguro(construirState(entrada, modo));
    const restoreJsContenido = construirRestoreJs();

    const htmlBuilderResult = (window.CDEHtmlBuilder && typeof window.CDEHtmlBuilder.construir === 'function')
      ? window.CDEHtmlBuilder.construir(entrada, modo, assetManagerResult, { stateJson: stateJsonContenido, restoreJs: restoreJsContenido })
      : null;

    // ==================================================================
    // FASE 5: ENSAMBLAJE FINAL
    // Reúne todos los artefactos generados (JSONs, HTML, CSS, README)
    // en una estructura de proyecto lista para ser descargada.
    // ==================================================================
    const carpetaRaiz = opciones.carpetaRaiz || 'Proyecto';
    const metadata = entrada.metadata || {};

    const indexHtmlContenido = htmlBuilderResult ? htmlBuilderResult.indexHtml.contenido : construirIndexHtml(metadata);
    const stylesCssContenido = cssBuilderResult ? cssBuilderResult.styles.contenido : construirStylesCss(entrada, modo);
    const variablesCssContenido = cssBuilderResult ? cssBuilderResult.variables.contenido : construirVariablesCss(entrada, modo);
    const fontsCssContenido = cssBuilderResult ? cssBuilderResult.fonts.contenido : construirFontsCss(entrada, modo);

    const archivosBase = [
      { ruta: 'index.html', contenido: indexHtmlContenido, tipo: 'text/html' },
      { ruta: 'styles.css', contenido: stylesCssContenido, tipo: 'text/css' },
      { ruta: 'variables.css', contenido: variablesCssContenido, tipo: 'text/css' },
      { ruta: 'fonts.css', contenido: fontsCssContenido, tipo: 'text/css' },
      { ruta: 'tree.json', contenido: jsonSeguro(construirTree(entrada, modo)), tipo: 'application/json' },
      { ruta: 'layout.json', contenido: jsonSeguro(construirLayout(entrada, modo)), tipo: 'application/json' },
      { ruta: 'computed.json', contenido: jsonSeguro(construirComputed(entrada, modo)), tipo: 'application/json' },
      { ruta: 'assets.json', contenido: jsonSeguro(construirAssets(entrada, modo, assetManagerResult)), tipo: 'application/json' },
      { ruta: 'state.json', contenido: stateJsonContenido, tipo: 'application/json' },
      // restore.js se inyecta directamente en el HTML, no se crea como archivo separado.
      ...construirMarcadoresAssets(),
      // RONDA 14 (PARTE 1): Motor de Reconstrucción Inteligente.
      // styles/site.css, computed.css, animations.css, media.css,
      // variables.css — CSS avanzado a nivel documento (ver css-advanced.js).
      ...construirArchivosCssAvanzado(entrada, modo),
      // dom-tree.json — árbol DOM enriquecido (posición, profundidad,
      // índice, dataset, shadow root, iframe, slot, rol ARIA...).
      { ruta: 'dom-tree.json', contenido: jsonSeguro(construirDomTree(entrada, modo)), tipo: 'application/json' },
      // events.json — listeners (addEventListener + atributos on*) y
      // observers (MutationObserver/IntersectionObserver) detectados.
      { ruta: 'events.json', contenido: jsonSeguro(construirArchivoEvents(entrada, modo)), tipo: 'application/json' },
      // RONDA 15: archivos del módulo de Reconstrucción. Si CDEReconstruction
      // no está cargado (archivosReconstruccion === null), esta lista queda
      // vacía y el resto del ZIP no cambia.
      ...(archivosReconstruccion ? [
        { ruta: 'reconstruccion/estructura.json', contenido: jsonSeguro(archivosReconstruccion?.estructura), tipo: 'application/json' },
        { ruta: 'reconstruccion/dependencias.json', contenido: jsonSeguro(archivosReconstruccion?.dependencias), tipo: 'application/json' },
        { ruta: 'reconstruccion/assets.json', contenido: jsonSeguro(archivosReconstruccion?.assets), tipo: 'application/json' },
        { ruta: 'reconstruccion/scripts.json', contenido: jsonSeguro(archivosReconstruccion?.scripts), tipo: 'application/json' },
        { ruta: 'reconstruccion/framework.json', contenido: jsonSeguro(archivosReconstruccion?.framework), tipo: 'application/json' },
      ] : []),
    ];

    // Estado real de cada archivo (completo / parcial / placeholder), para
    // metadata.json y README.md. Cuando CSSBuilder/HTMLBuilder corrieron, se
    // usa el estado que ellos mismos reportan (más preciso que adivinar por
    // el contenido); si no, se conserva la heurística de Ronda 4 tal cual.

    const archivosDeAssets = construirArchivosDeAssets(assetManagerResult);
    const archivosDeRecursosDocumento = construirArchivosDeRecursosDocumento(entrada);
    const archivosDeAPI = construirArchivosAPI();
    const apisJson = construirApisJson();
    const archivoApisJson = apisJson ? [{ ruta: 'apis.json', contenido: jsonSeguro(apisJson), tipo: 'application/json' }] : [];
    
    
    const archivosExtrasParaTodos = [
      ...archivosDeAssets, ...archivosDeRecursosDocumento,
      ...archivosDeAPI, ...archivoApisJson,
      ...archivosDeSiteAudit, ...archivosDeRecovery
    ];
    const todosLosArchivosPrevios = [ ...archivosBase, ...archivosExtrasParaTodos ];
       
    const estadosDesdeBuilders = {
      'index.html': htmlBuilderResult ? htmlBuilderResult?.indexHtml?.estado : null,
      'styles.css': cssBuilderResult ? cssBuilderResult?.styles?.estado : null,
      'variables.css': cssBuilderResult ? cssBuilderResult?.variables?.estado : null,
      'fonts.css': cssBuilderResult ? cssBuilderResult?.fonts?.estado : null,
    };
    const resumenArchivos = todosLosArchivosPrevios.map(a => {
      const estadoBuilder = estadosDesdeBuilders[a.ruta];
      let estado;
      if (estadoBuilder) estado = estadoBuilder;
      else if (a.contenido && typeof a.contenido === 'string' && a.contenido.trim().startsWith('/*') && a.contenido.includes('placeholder')) estado = 'placeholder';
      else if (a.ruta === 'index.html') estado = 'placeholder'; // fallback sin HTMLBuilder cargado
      else if (a.ruta.endsWith('.mantener')) estado = 'carpeta preparada';
      else estado = 'completo';
      return { ruta: a.ruta, tipo: a.tipo, bytes_aprox: aproxBytes(a.contenido), estado };
    }).concat([
      { ruta: 'restore.js', tipo: 'application/javascript', bytes_aprox: aproxBytes(restoreJsContenido), estado: 'inyectado en HTML' }
    ]);

    const metadataJson = {
      ruta: 'metadata.json',
      contenido: jsonSeguro(construirMetadata(entrada, modo, resumenArchivos, normalizado, assetManagerResult, cssBuilderResult, htmlBuilderResult, advertenciasValidacion, reconstruccionResult)),
      tipo: 'application/json',
    };
    const readmeMd = { ruta: 'README.md', contenido: construirReadme(modo, resumenArchivos, metadata), tipo: 'text/markdown' };

    

    // RONDA 14 (PARTE 1): REPORT.md — reporte técnico agregando todo lo de
    // esta ronda (framework, componentes, assets, CSS, APIs, eventos,
    // variables CSS, shadow DOM, iframes, peso total, tiempo de captura,
    // advertencias y errores).
    const contextoStats = (modo === 'arbol' || modo === 'combinado')
      ? (extractionResult?.arbol?.resumen && extractionResult?.arbol?.resumen.contexto)
      : (extractionResult.elemento && extractionResult?.elemento?.datos && extractionResult?.elemento?.datos.contexto_stats);
    const eventsResumenParaReport = construirArchivoEvents(entrada, modo);
    const reportMd = {
      ruta: 'REPORT.md',
      contenido: construirReport(entrada, modo, resumenArchivos, assetManagerResult, entrada.cssAvanzado || null, eventsResumenParaReport, apisJson, reconstruccionResult, contextoStats, entrada.siteAudit || null),
      tipo: 'text/markdown',
    };

    // RONDA 15 (PARTE 1): css-audit.json, fonts-report.json, svg-report.json,
    // canvas-report.json, webgl-report.json, resources-report.json,
    // globals.json, storage-report.json. Vacío si CDESiteAudit no cargó.
    const archivosDeSiteAudit = construirArchivosSiteAudit(entrada);

    const archivosDeRecovery = [];
    if (extractionResult.cssRecovery) {
      if (extractionResult.cssRecovery.recoveredCSS) {
        archivosDeRecovery.push({
          ruta: 'styles/recovered.css',
          contenido: extractionResult.cssRecovery.recoveredCSS,
          tipo: 'text/css'
        });
      }
      archivosDeRecovery.push({
        ruta: 'css-recovery.json',
        contenido: jsonSeguro({ stats: extractionResult.cssRecovery.stats, log: extractionResult.cssRecovery.log }),
        tipo: 'application/json'
      });
    }

    const todosLosArchivos = [
      ...archivosBase, metadataJson, readmeMd, reportMd,
      ...archivosDeAssets, ...archivosDeRecursosDocumento,
      ...archivosDeAPI, ...archivoApisJson,
      ...archivosDeSiteAudit, ...archivosDeRecovery
    ];

    
    const normalizePath = (p) => (p || '').replace(/\\\\/g, '/').replace(/^\/+/g, '');
    const archivosFinales = todosLosArchivos.map(a => ({
      ...a,
      ruta: `${normalizePath(carpetaRaiz)}/${normalizePath(a.ruta)}`,
    }));


    return {
      modo,
      carpeta_raiz: carpetaRaiz,
      archivos: archivosFinales,
      resumen: {
        total_archivos: archivosFinales.length,
        total_bytes_aprox: archivosBase.concat(metadataJson, readmeMd, reportMd).reduce((acc, a) => acc + aproxBytes(a.contenido), 0),
      },
    };
  }

  // Ronda 13.2: exportación standalone de SOLO las llamadas de API
  // capturadas, sin depender de haber analizado antes un elemento o un
  // árbol de la página (usada por el botón "Exportar API" del panel
  // independiente que se abre desde el popup). No reutiliza el pipeline
  // de crearProyecto() (que exige `arbol` o `elemento`); arma su propio
  // README/metadata mínimos para no tocar ninguna función existente.
  function crearProyectoAPI(metadata = {}, opciones = {}) {
    const archivosDeAPI = construirArchivosAPI();
    const carpetaRaiz = opciones.carpetaRaiz || 'Proyecto-API';

    const totalCapturas = (window.CDEApiInspector && typeof window.CDEApiInspector.obtenerCapturas === 'function')
      ? window.CDEApiInspector.obtenerCapturas().length
      : 0;

    const metadataJson = {
      ruta: 'metadata.json',
      contenido: jsonSeguro({
        exportador: VERSION_EXPORTADOR,
        modo: 'api',
        generado: new Date().toISOString(),
        origen: metadata,
        total_llamadas_capturadas: totalCapturas,
      }),
      tipo: 'application/json',
    };

    const readmeMd = {
      ruta: 'README.md',
      contenido: `# Llamadas API exportadas

Generado por **Copiador de Diseño Exacto** — Inspector de APIs (Ronda 13.2).

- Origen: ${metadata && metadata.url ? metadata.url : 'no disponible'}
- Total de llamadas capturadas: ${totalCapturas}
- Generado: ${new Date().toISOString()}

## Contenido

- \`api/requests.json\`: todas las llamadas capturadas (request + response completos).
- \`api/postman_collection.json\`: colección importable en Postman/Insomnia.
- \`api/curl/\`: cada llamada como comando \`curl\`.
- \`api/fetch/\`: cada llamada como snippet \`fetch()\`.
- \`api/axios/\`: cada llamada como snippet \`axios()\`.
`,
      tipo: 'text/markdown',
    };

    const todosLosArchivos = [metadataJson, readmeMd, ...archivosDeAPI];
    
    const normalizePath = (p) => (p || '').replace(/\\\\/g, '/').replace(/^\/+/g, '');
    const archivosFinales = todosLosArchivos.map(a => ({ ...a, ruta: `${normalizePath(carpetaRaiz)}/${normalizePath(a.ruta)}` }));


    return {
      modo: 'api',
      carpeta_raiz: carpetaRaiz,
      archivos: archivosFinales,
      resumen: {
        total_archivos: archivosFinales.length,
        total_bytes_aprox: todosLosArchivos.reduce((acc, a) => acc + aproxBytes(a.contenido), 0),
      },
    };
  }

  window.CDEExport = {
    version: VERSION_EXPORTADOR,
    carpetasAssets: carpetasAssetsDisponibles(),
    crearProyecto,
    crearProyectoAPI,
  };
})();