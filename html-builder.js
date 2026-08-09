// ============================================================================
// RONDA 5 (PARTE 2) — HTML BUILDER
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE, misma filosofía que css-builder.js /
// normalizer.js / asset-manager.js / project-exporter.js:
//   - No modifica ningún archivo existente.
//   - No lee `window`/`document`/`location` de la página. Todo entra como
//     parámetro explícito: la `entrada` ({ metadata, arbol, elemento }) +
//     el `modo` ya detectado + opcionalmente el resultado de AssetManager.
//
// QUÉ HACE (a partir del árbol REAL ya capturado, nada se inventa):
//   - modo 'arbol' / 'combinado': recorre `entrada.arbol.arbol` (la salida
//     real de capturarArbol()) y genera markup respetando exactamente:
//       · jerarquía  -> mismo anidado que `hijos` (y `shadow_dom`).
//       · estructura -> mismo tag por nodo (item.tag).
//       · atributos  -> los atributos ya capturados y el estado vivo del DOM
//                        (valor de inputs, estado de checkboxes, etc.).
//       · contenido  -> item.texto_propio o el innerHTML de un contenteditable.
//     Cada elemento recibe además `data-cde-id="<identidad.id>"`, el mismo
//     id que ya asignó CDEInfra.asignarIdentidad() durante la extracción —
//     así CSSBuilder puede referenciar exactamente ese nodo.
//   - modo 'elemento' (sin árbol): datosCompletos() no recorre hijos, así
//     que NO existe estructura interna real capturada. Se genera un único
//     elemento con su tag real (parseado de `datos.etiqueta`, ej. "<div>")
//     y su texto completo (`datos.texto`), y se deja explícito en un
//     comentario que la estructura interna no está disponible — nunca se
//     inventa el markup anidado que pudiera existir en el sitio original.
//   - Si se recibe un AssetManagerResult, reescribe atributos que sean URLs
//     (src, href, etc.) SOLO cuando coinciden EXACTO con una URL ya
//     registrada, apuntándolas a la ruta local que AssetManager ya resolvió.
//
// QUÉ NO HACE (fuera de alcance de esta ronda):
//   - No descarga recursos.
//   - No reconstruye markup para modo 'elemento' más allá de un único nodo
//     con su texto (ver advertencia arriba).
// ============================================================================

(() => {
  if (window.CDEHtmlBuilder) return; // evita doble inicialización

  const VERSION_HTML_BUILDER = '1.3.0-ronda8';

  const TAGS_VOID = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr',
  ]);

  const ATRIBUTOS_CON_URL = new Set(['src', 'href', 'xlink:href']);

  function escapeHtmlTexto(str) {
    return String(str ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  function escapeAttr(str) {
    return String(str ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function mapaAssetsPorUrl(assetManagerResult) {
    const mapa = new Map();
    if (assetManagerResult && Array.isArray(assetManagerResult.assets)) {
      assetManagerResult.assets.forEach(a => { if (a && a.url) mapa.set(a.url, a); });
    }
    return mapa;
  }

  function reescribirUrlAtributo(valor, mapa) {
    if (!valor || !mapa.size) return valor;
    const asset = mapa.get(valor);
    return asset ? asset.rutaRelativa : valor;
  }

  function reescribirSrcset(valor, mapa) {
    if (!valor || !mapa.size) return valor;
    return valor.split(',').map(parte => {
      const recortado = parte.trim();
      const espacio = recortado.indexOf(' ');
      const url = espacio === -1 ? recortado : recortado.slice(0, espacio);
      const resto = espacio === -1 ? '' : recortado.slice(espacio);
      const asset = mapa.get(url);
      return asset ? `${asset.rutaRelativa}${resto}` : recortado;
    }).join(', ');
  }

  // --------------------------------------------------------------------
  // Serialización de un nodo del árbol (formato real de capturarArbol)
  // --------------------------------------------------------------------
  function serializarAtributos(nodo, mapaAssets) {
    // Clona los atributos para no mutar el objeto original del árbol.
    const atributosFinales = { ...(nodo.atributos || {}) };

    // RONDA 8: Aplicar el estado vivo a los atributos.
    if (nodo.estado_vivo) {
        if (nodo.tag === 'input' || nodo.tag === 'textarea' || nodo.tag === 'select' || nodo.tag === 'progress' || nodo.tag === 'meter') {
            if (nodo.estado_vivo.value !== undefined) {
                atributosFinales.value = nodo.estado_vivo.value;
            }
        }
        if ((nodo.tag === 'input' && (atributosFinales.type === 'checkbox' || atributosFinales.type === 'radio')) && nodo.estado_vivo.checked) {
            atributosFinales.checked = ''; // Atributo booleano
        }
        if (nodo.tag === 'option' && nodo.estado_vivo.selected) {
            atributosFinales.selected = '';
        }
        if ((nodo.tag === 'details' || nodo.tag === 'dialog') && nodo.estado_vivo.open) {
            atributosFinales.open = '';
        }
    }
    
    const attrs = [];
    Object.entries(atributosFinales).forEach(([k, v]) => {
      let valorFinal = v;
      if (ATRIBUTOS_CON_URL.has(k)) {
        valorFinal = reescribirUrlAtributo(v, mapaAssets);
      } else if (k === 'srcset') {
        valorFinal = reescribirSrcset(v, mapaAssets);
      }
      
      // Atributos booleanos (checked, selected, open) no necesitan valor.
      if (v === '') {
        attrs.push(k);
      } else {
        attrs.push(`${k}="${escapeAttr(valorFinal)}"`);
      }
    });

    if (nodo.identidad && nodo.identidad.id != null) {
      attrs.push(`data-cde-id="${escapeAttr(nodo.identidad.id)}"`);
    }

    return attrs.length ? ' ' + attrs.join(' ') : '';
  }


  function comentarioIframe(nodo, indent) {
    const espacio = '  '.repeat(indent);
    if (nodo.iframe && nodo.iframe.accesible) {
      return `${espacio}<!-- Contenido interno de este iframe (mismo origen) fue capturado por\n`
        + `${espacio}     separado durante la extracción; ver tree.json. No se anida aquí para\n`
        + `${espacio}     no generar HTML inválido (un <body> no puede ser hijo de <iframe>). -->`;
    }
    const motivo = (nodo.iframe && nodo.iframe.motivo) || 'motivo no disponible';
    return `${espacio}<!-- Iframe no accesible durante la extracción: ${escapeHtmlTexto(motivo)} -->`;
  }

  function nodoAHtml(nodo, indent, mapaAssets) {
    if (!nodo || !nodo.tag) return '';
    const espacio = '  '.repeat(indent);
    const atributosHtml = serializarAtributos(nodo, mapaAssets);

    if (TAGS_VOID.has(nodo.tag)) {
      return `${espacio}<${nodo.tag}${atributosHtml}>`;
    }

    if (nodo.tag === 'iframe') {
      return `${espacio}<${nodo.tag}${atributosHtml}>\n${comentarioIframe(nodo, indent + 1)}\n${espacio}</${nodo.tag}>`;
    }

    // RONDA 8: Para elementos contenteditable, usamos el innerHTML capturado
    // en lugar de reconstruir los hijos, que no se capturaron.
    if (nodo.estado_vivo && nodo.estado_vivo.innerHTML !== undefined) {
        return `${espacio}<${nodo.tag}${atributosHtml}>${nodo.estado_vivo.innerHTML}</${nodo.tag}>`;
    }

    // RONDA 8: Para <textarea>, el valor se pone como contenido, no como atributo.
    if (nodo.tag === 'textarea' && nodo.estado_vivo && nodo.estado_vivo.value !== undefined) {
        return `${espacio}<${nodo.tag}${atributosHtml}>${escapeHtmlTexto(nodo.estado_vivo.value)}</${nodo.tag}>`;
    }

    const hijosHtml = (nodo.hijos || []).map(h => nodoAHtml(h, indent + 1, mapaAssets)).filter(Boolean);
    const shadowHtml = (nodo.shadow_dom || []).map(h => nodoAHtml(h, indent + 1, mapaAssets)).filter(Boolean);

    const partesInternas = [];
    if (nodo.texto_propio && nodo.texto_propio.trim()) {
      partesInternas.push(`${'  '.repeat(indent + 1)}${escapeHtmlTexto(nodo.texto_propio)}`);
    }
    partesInternas.push(...hijosHtml);
    if (shadowHtml.length) {
      const espacioInterno = '  '.repeat(indent + 1);
      partesInternas.push(
        `${espacioInterno}<!-- Shadow DOM (open) capturado; se vuelca aquí como referencia de su\n`
        + `${espacioInterno}     contenido real, aunque en el navegador vive encapsulado dentro de\n`
        + `${espacioInterno}     #shadow-root y no como hijos directos en el DOM claro. -->`
      );
      partesInternas.push(...shadowHtml);
    }

    if (!partesInternas.length) {
      return `${espacio}<${nodo.tag}${atributosHtml}></${nodo.tag}>`;
    }
    return `${espacio}<${nodo.tag}${atributosHtml}>\n${partesInternas.join('\n')}\n${espacio}</${nodo.tag}>`;
  }

  // Si la raíz elegida por el usuario ya era <html> o <body>, evita anidar
  // un segundo <html>/<body> en el documento final: usa sus atributos y
  // descendientes reales directamente.
  function construirCuerpoDesdeArbol(raiz, mapaAssets) {
    if (raiz.tag === 'html') {
      const bodyNodo = (raiz.hijos || []).find(h => h.tag === 'body');
      if (bodyNodo) {
        return {
          atributosBody: serializarAtributos(bodyNodo, mapaAssets),
          interior: (bodyNodo.hijos || []).map(h => nodoAHtml(h, 1, mapaAssets)).join('\n'),
        };
      }
      return {
        atributosBody: '',
        interior: (raiz.hijos || []).map(h => nodoAHtml(h, 1, mapaAssets)).join('\n'),
      };
    }
    if (raiz.tag === 'body') {
      return {
        atributosBody: serializarAtributos(raiz, mapaAssets),
        interior: (raiz.hijos || []).map(h => nodoAHtml(h, 1, mapaAssets)).join('\n'),
      };
    }
    return { atributosBody: '', interior: nodoAHtml(raiz, 1, mapaAssets) };
  }

  // --------------------------------------------------------------------
  // modo 'elemento' — sin recorrido de hijos disponible
  // --------------------------------------------------------------------
  function construirDesdeElemento(datosElemento, _mapaAssets) {
    const match = /^<([a-zA-Z0-9-]+)>/.exec(datosElemento.etiqueta || '');
    const tag = match ? match[1] : 'div';

    const restoEtiqueta = (datosElemento.etiqueta || '').replace(/^<[a-zA-Z0-9-]+>/, '');
    const clases = restoEtiqueta.startsWith('.')
      ? restoEtiqueta.slice(1).split('.').filter(Boolean).join(' ')
      : null;

    const attrs = [];
    if (clases) attrs.push(`class="${escapeAttr(clases)}"`);
    if (datosElemento.identidad && datosElemento.identidad.id != null) {
      attrs.push(`data-cde-id="${escapeAttr(datosElemento.identidad.id)}"`);
    }
    const atributosHtml = attrs.length ? ' ' + attrs.join(' ') : '';

    const texto = datosElemento.texto ? escapeHtmlTexto(datosElemento.texto) : '';
    const interior = TAGS_VOID.has(tag)
      ? ''
      : `  <${tag}${atributosHtml}>\n    ${texto}\n  </${tag}>`;

    return {
      atributosBody: '',
      interior: TAGS_VOID.has(tag) ? `  <${tag}${atributosHtml}>` : interior,
      nota: 'Extracción de un solo elemento (modo "elemento"): datosCompletos() no '
        + 'recorre hijos, así que la estructura interna real (sub-etiquetas anidadas) '
        + 'no está disponible en este ExtractionResult. Se representa el elemento con '
        + 'su texto completo (el.textContent) sin inventar el markup interno que sí '
        + 'podría existir en el sitio original.',
    };
  }

  function documentoCompleto({ atributosBody, interior, nota }, metadata, opciones) {
    const titulo = (metadata && metadata.titulo) || 'Proyecto exportado';
    const url = (metadata && metadata.url) || 'no disponible';
    const comentarioNota = nota ? `\n\n  Advertencia: ${nota.replace(/\n/g, '\n  ')}` : '';
    return `<!DOCTYPE html>
<!--
  index.html generado por HTMLBuilder a partir del árbol real capturado
  (ver tree.json). Jerarquía, estructura, atributos, clases y contenido de
  texto provienen directamente de la extracción; no se inventan nodos.${comentarioNota}

  Origen: ${url}
-->
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${escapeAttr(titulo)}</title>
  <link rel="stylesheet" href="variables.css">
  <link rel="stylesheet" href="fonts.css">
  <link rel="stylesheet" href="styles.css">
</head>
<body${atributosBody}>
${interior}
<script id="cde-state-data" type="application/json">${
  (opciones && opciones.stateJson) ? opciones.stateJson : 'null'
}</script>
<script>${
  (opciones && opciones.restoreJs) ? opciones.restoreJs : ''
}</script>
</body>
</html>
`;
  }

  function documentoSinDatos() {
    return `<!DOCTYPE html>
<!-- index.html: no había \`arbol\` ni \`elemento\` en el ExtractionResult; no se pudo generar HTML real. -->
<html lang="es">
<head><meta charset="UTF-8"><title>Proyecto exportado</title></head>
<body></body>
</html>
`;
  }

  // --------------------------------------------------------------------
  // API PÚBLICA
  // --------------------------------------------------------------------
  function construir(entrada, modo, assetManagerResult, opciones = {}) {
    const mapaAssets = mapaAssetsPorUrl(assetManagerResult);
    const metadata = entrada && entrada.metadata;
    const advertencias = [];

    if (modo === 'arbol' || modo === 'combinado') {
      const raiz = entrada.arbol && entrada.arbol.arbol;
      if (!raiz) {
        advertencias.push('No había árbol capturado (`arbol.arbol`) en el ExtractionResult.');
        return {
          version: VERSION_HTML_BUILDER,
          indexHtml: { contenido: documentoSinDatos(), estado: 'placeholder' },
          advertencias,
        };
      }
      const cuerpo = construirCuerpoDesdeArbol(raiz, mapaAssets);
      return {
        version: VERSION_HTML_BUILDER,
        indexHtml: { contenido: documentoCompleto(cuerpo, metadata, opciones), estado: 'completo' },
        advertencias,
      };
    }

    if (modo === 'elemento') {
      const datosElemento = entrada.elemento && entrada.elemento.datos;
      if (!datosElemento) {
        advertencias.push('No había `elemento.datos` en el ExtractionResult.');
        return {
          version: VERSION_HTML_BUILDER,
          indexHtml: { contenido: documentoSinDatos(), estado: 'placeholder' },
          advertencias,
        };
      }
      const cuerpo = construirDesdeElemento(datosElemento, mapaAssets);
      advertencias.push(cuerpo.nota);
      return {
        version: VERSION_HTML_BUILDER,
        indexHtml: { contenido: documentoCompleto(cuerpo, metadata, opciones), estado: 'parcial' },
        advertencias,
      };
    }

    advertencias.push('Modo de extracción no reconocido: no se pudo generar index.html.');
    return {
      version: VERSION_HTML_BUILDER,
      indexHtml: { contenido: documentoSinDatos(), estado: 'placeholder' },
      advertencias,
    };
  }

  window.CDEHtmlBuilder = {
    version: VERSION_HTML_BUILDER,
    construir,
  };
})();