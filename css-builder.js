// ============================================================================
// RONDA 5 (PARTE 2) — CSS BUILDER
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE, misma filosofía que normalizer.js /
// asset-manager.js / project-exporter.js:
//   - No modifica content.js, extraction-context.js, normalizer.js,
//     asset-manager.js ni project-exporter.js.
//   - No lee `window`/`document`/`location` de la página. Todo entra como
//     parámetro explícito: la `entrada` con la MISMA forma que ya consume
//     ProjectExporter ({ metadata, arbol, elemento }, típicamente la salida
//     de Normalizer.normalizar()) + el `modo` ya detectado + opcionalmente
//     el resultado de AssetManager.prepararAssets().
//
// QUÉ HACE (todo a partir de datos YA extraídos, nada se inventa):
//   - variables.css: vuelca variables_documento.root/locales (ya extraídas
//     por CDEInfra.extraerVariablesDocumento en datosCompletos()).
//   - fonts.css: vuelca fuentes_documento / fuente_personalizada (ya
//     extraídas por CDEInfra.extraerFontFacesDocumento / obtenerFontFace).
//   - styles.css:
//       · modo 'elemento'/'combinado': reutiliza tal cual el CSS real que
//         ya generó generarCSS() en content.js (no se reescribe).
//       · modo 'arbol'/'combinado': genera UNA regla por nodo del árbol
//         capturado, usando el subconjunto esencial de getComputedStyle()
//         que ya calculó capturarArbol() (item.estilos). Antes de generar el
//         string final, optimiza las reglas agrupando selectores que
//         comparten las mismas declaraciones para reducir la redundancia.
//   - Si se recibe un AssetManagerResult, reescribe las URLs dentro de
//     url(...) que coincidan EXACTAMENTE con una URL ya registrada por
//     AssetManager, apuntándolas a la ruta local que AssetManager ya
//     resolvió (asset.rutaRelativa). Ninguna URL se descarga ni se inventa:
//     si no hay coincidencia exacta, la URL original queda intacta.
//
// QUÉ NO HACE (fuera de alcance de esta ronda, ver README del proyecto
// exportado):
//   - No descarga recursos.
//   - No reconstruye la cascada CSS original (especificidad, herencia):
//     usa el valor ya resuelto por el navegador (computed style), que es
//     el dato real disponible.
//   - No usa `rect` / `bounding_avanzado` (coordenadas de viewport) para
//     fijar posición: esos valores son relativos a la página original y
//     fijarlos como CSS produciría un layout falso fuera de contexto. Esa
//     información sigue disponible en layout.json para quien la necesite.
// ============================================================================

(() => {
  if (window.CDECssBuilder) return; // evita doble inicialización

  const VERSION_CSS_BUILDER = '1.4.0-ronda7';

  // --------------------------------------------------------------------
  // Utilidades compartidas
  // --------------------------------------------------------------------
  function datosElementoDe(entrada, modo) {
    return (modo === 'elemento' || modo === 'combinado') ? (entrada.elemento && entrada.elemento.datos) || null : null;
  }

  function recorrerArbol(nodo, fn) {
    if (!nodo) return;
    fn(nodo);
    (nodo.hijos || []).forEach(h => recorrerArbol(h, fn));
    (nodo.shadow_dom || []).forEach(h => recorrerArbol(h, fn));
  }

  // Mapa url original -> asset ya preparado por AssetManager (solo lectura,
  // no descarga nada). Si no hay assetManagerResult, devuelve un Map vacío
  // y todo el CSS se genera igual, solo que sin reescribir URLs.
  function mapaAssetsPorUrl(assetManagerResult) {
    const mapa = new Map();
    if (assetManagerResult && Array.isArray(assetManagerResult.assets)) {
      assetManagerResult.assets.forEach(a => { if (a && a.url) mapa.set(a.url, a); });
    }
    return mapa;
  }

  // Reescribe únicamente las url(...) que coinciden EXACTO con una URL ya
  // registrada por AssetManager. Cualquier otra url() se deja intacta (no
  // se inventa una ruta local para algo que AssetManager no clasificó).
  function reescribirUrls(valorCss, mapa) {
    if (!valorCss || typeof valorCss !== 'string' || !valorCss.includes('url(') || !mapa.size) return valorCss;
    return valorCss.replace(/url\((['"]?)([^'")]+)\1\)/g, (coincidenciaCompleta, _comilla, url) => {
      const asset = mapa.get(url);
      return asset ? `url("${asset.rutaRelativa}")` : coincidenciaCompleta;
    });
  }

  // --------------------------------------------------------------------
  // variables.css
  // --------------------------------------------------------------------
  function construirVariablesCss(entrada, modo) {
    const datosElemento = datosElementoDe(entrada, modo);
    const variablesDoc = datosElemento && datosElemento.variables_documento;

    if (!variablesDoc || !variablesDoc.root || !Object.keys(variablesDoc.root).length) {
      const motivo = modo === 'arbol'
        ? '   El modo "arbol" (capturarArbol) no recorre las hojas de estilo a nivel\n' +
          '   documento; esta información solo se genera cuando la extracción incluye\n' +
          '   un `elemento` (datosCompletos() + CDEInfra.extraerVariablesDocumento).\n'
        : '   Se generan cuando la extracción incluye datosCompletos() de al menos un\n' +
          '   elemento (usa window.CDEInfra.extraerVariablesDocumento).\n';
      return {
        contenido: '/* variables.css\n   No hay variables CSS de documento disponibles en este ExtractionResult.\n' + motivo + '*/\n',
        estado: 'placeholder',
      };
    }

    const lineas = Object.entries(variablesDoc.root).map(([k, v]) => `  ${k}: ${v};`);
    let salida = `:root {\n${lineas.join('\n')}\n}\n`;

    if (variablesDoc.locales && variablesDoc.locales.length) {
      salida += '\n/* Variables locales detectadas en selectores específicos del sitio */\n';
      variablesDoc.locales.forEach(({ selector, variables }) => {
        const decl = Object.entries(variables).map(([k, v]) => `  ${k}: ${v};`).join('\n');
        salida += `${selector} {\n${decl}\n}\n\n`;
      });
    }
    return { contenido: salida, estado: 'completo' };
  }

  // --------------------------------------------------------------------
  // fonts.css
  // --------------------------------------------------------------------
  function construirFontsCss(entrada, modo, mapaAssets) {
    const datosElemento = datosElementoDe(entrada, modo);
    const fuentes = (datosElemento && datosElemento.fuentes_documento)
      || (datosElemento && datosElemento.fuente_personalizada)
      || [];

    if (!fuentes.length) {
      const motivo = modo === 'arbol' ? '   (El modo "arbol" tampoco recorre @font-face a nivel documento.)\n' : '';
      return {
        contenido: '/* fonts.css\n   No se detectaron declaraciones @font-face en este ExtractionResult.\n' + motivo + '*/\n',
        estado: 'placeholder',
      };
    }

    // RONDA 6 (PARTE 1): antes este `src` se volcaba tal cual, así que aunque
    // AssetManager ya registrara la fuente como asset, fonts.css nunca
    // apuntaba a la ruta local (assets/fonts/...). reescribirUrls ya soporta
    // varios url(...) por valor (ej. "url(a) format(woff2), url(b) format(woff)"),
    // así que no hace falta ningún parseo nuevo acá: solo pasar mapaAssets.
    const contenido = fuentes.map(f => `@font-face {
  font-family: ${f['font-family']};
  font-weight: ${f['font-weight']};
  font-style: ${f['font-style']};
  src: ${reescribirUrls(f.src, mapaAssets)};
}`).join('\n\n') + '\n';
    return { contenido, estado: 'completo' };
  }

  // --------------------------------------------------------------------
  // styles.css — a partir del árbol (una regla por nodo)
  // --------------------------------------------------------------------
  function optimizarReglas(reglas, advertencias) {
    const porDeclaracion = new Map();
    let reglasOriginales = 0;
    
    reglas.forEach(regla => {
      if(!regla) return;
      reglasOriginales++;
      const selector = regla.selector;
      const declaraciones = regla.declaraciones.sort().join(';');
      
      if (!porDeclaracion.has(declaraciones)) {
        porDeclaracion.set(declaraciones, []);
      }
      porDeclaracion.get(declaraciones).push(selector);
    });

    if(reglasOriginales > porDeclaracion.size) {
        advertencias.push(`Optimización: ${reglasOriginales} reglas individuales se agruparon en ${porDeclaracion.size} bloques CSS únicos para reducir la duplicación.`);
    }

    const reglasOptimizadas = [];
    porDeclaracion.forEach((selectores, declaraciones) => {
      reglasOptimizadas.push(`${selectores.join(',\n')} {\n${declaraciones.replace(/;/g, ';\n  ')}\n}`);
    });

    return reglasOptimizadas.join('\n\n');
  }

  function reglaDeNodo(nodo, mapaAssets, advertencias) {
    if (!nodo || !nodo.identidad || nodo.identidad.id == null) return null;
    const estilos = nodo.estilos || {};

    const efectosComplejos = ['filter', 'backdrop-filter', 'mask', 'clip-path'];
    efectosComplejos.forEach(prop => {
        if(estilos[prop] && estilos[prop] !== 'none') {
            advertencias.push(`Efecto complejo detectado: El nodo [data-cde-id="${nodo.identidad.id}"] usa "${prop}: ${estilos[prop]}". La fidelidad visual puede depender de recursos externos (SVG, imágenes) que deben estar disponibles en el proyecto exportado.`);
        }
    });

    const declaraciones = Object.entries(estilos)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `  ${k}: ${reescribirUrls(String(v), mapaAssets)}`);
    if (!declaraciones.length) return null;
    return {
      selector: `[data-cde-id="${nodo.identidad.id}"]`,
      declaraciones,
    };
  }

  function construirReglasDesdeArbol(raiz, mapaAssets, advertencias) {
    const reglas = [];
    recorrerArbol(raiz, (nodo) => {
      const r = reglaDeNodo(nodo, mapaAssets, advertencias);
      if (r) reglas.push(r);
    });
    return reglas;
  }

  function construirStylesCss(entrada, modo, mapaAssets) {
    const partes = [];
    const advertencias = [];

    // Estilos base (mobile-first)
    if (modo === 'arbol' || modo === 'combinado') {
      const raiz = entrada.arbol && entrada.arbol.arbol;
      if (raiz) {
        const reglasBase = construirReglasDesdeArbol(raiz, mapaAssets, advertencias);
        if (reglasBase.length) {
            const reglasBaseOptimizadas = optimizarReglas(reglasBase, advertencias);
            if (reglasBaseOptimizadas) {
                partes.push(
                    '/* ---- Estilos por nodo del árbol capturado (base optimizada) ----\n' +
                    '   Selectores con las mismas declaraciones fueron agrupados. */\n\n' +
                    reglasBaseOptimizadas
                );
            }
        }
      }
    }

    // Estilos de elemento único (si aplica)
    if (modo === 'elemento' || modo === 'combinado') {
      const css = entrada.elemento && entrada.elemento.css;
      if (css) {
        partes.push(
          '/* ---- Estilos del elemento analizado (generarCSS, content.js) ---- */\n'
          + reescribirUrls(css, mapaAssets)
        );
      } else if(modo === 'elemento') {
        advertencias.push('No había CSS de elemento (generarCSS) en el ExtractionResult.');
      }
    }

    // Estilos responsive y de estado (extraídos de las reglas originales)
    if (modo === 'elemento' || modo === 'combinado') {
      const datos = entrada.elemento && entrada.elemento.datos;
      const rer = datos && datos.reglas_estado_responsive;
      if (rer) {
        const porMedia = {};
        (rer.responsive || []).forEach(r => {
          if (!porMedia[r.media]) porMedia[r.media] = [];
          porMedia[r.media].push(`  ${r.selector} { ${reescribirUrls(r.cssText, mapaAssets)} }`);
        });

        if (Object.keys(porMedia).length > 0) {
          partes.push('/* ---- Reglas responsive detectadas en el sitio ---- */');
          Object.entries(porMedia).forEach(([media, reglas]) => {
            partes.push(`@media ${media} {\n${reglas.join('\n\n')}\n}`);
          });
        }

        if (rer.conEstado && rer.conEstado.length > 0) {
          partes.push('/* ---- Estados interactivos detectados en el sitio ---- */');
          rer.conEstado.forEach(r => {
            partes.push(`${r.selector} { ${reescribirUrls(r.cssText, mapaAssets)} }`);
          });
        }
      }
    }

    if (partes.length === 0) {
      return {
        contenido: '/* styles.css\n   No hay datos suficientes (ni `elemento.css` ni `arbol.arbol`) para\n   generar estilos reales en este ExtractionResult. */\n',
        estado: 'placeholder',
        advertencias,
      };
    }
    
    if ((modo === 'arbol') && !(modo === 'elemento' || modo === 'combinado')) {
       advertencias.push('El modo "árbol" puro no captura reglas @media; los estilos responsive solo se extraen si se incluye un análisis de "elemento".');
    }

    const encabezado = advertencias.length
      ? advertencias.map(a => `/* Advertencia: ${a} */`).join('\n') + '\n\n'
      : '';
    return {
      contenido: encabezado + partes.join('\n\n') + '\n',
      estado: advertencias.length ? 'parcial' : 'completo',
      advertencias,
    };
  }

  // --------------------------------------------------------------------
  // API PÚBLICA
  // --------------------------------------------------------------------
  // entrada: misma forma que ya consume ProjectExporter ({metadata, arbol,
  //          elemento}), típicamente la salida de Normalizer.normalizar().
  // modo:    'arbol' | 'elemento' | 'combinado' (ya detectado por quien llama).
  // assetManagerResult: salida opcional de AssetManager.prepararAssets(),
  //          usada solo para reescribir url(...) ya clasificadas — nunca para
  //          descargar ni inventar recursos.
  let _cacheBuilder = null;
  let _cacheBuilderTimer = 0;

  function construir(entrada, modo, assetManagerResult) {
    const ahora = Date.now();
    if (_cacheBuilder && (ahora - _cacheBuilderTimer < 3000)) {
       if (_cacheBuilder.modo === modo) {
          return _cacheBuilder.result;
       }
    }

    const mapaAssets = mapaAssetsPorUrl(assetManagerResult);
    const variables = construirVariablesCss(entrada, modo);
    const fonts = construirFontsCss(entrada, modo, mapaAssets);
    const styles = construirStylesCss(entrada, modo, mapaAssets);
    
    const result = {
      version: VERSION_CSS_BUILDER,
      styles,
      variables,
      fonts,
      advertencias: [...(styles.advertencias || [])],
    };

    _cacheBuilder = { modo, result };
    _cacheBuilderTimer = ahora;
    
    return result;
  }

  window.CDECssBuilder = {
    version: VERSION_CSS_BUILDER,
    construir,
  };
})();