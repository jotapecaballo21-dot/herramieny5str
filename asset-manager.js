// ============================================================================
// RONDA 5 (PARTE 1) — ASSET MANAGER
// ============================================================================
// Módulo ADITIVO e INDEPENDIENTE. Convierte en un módulo propio lo que hoy
// vive disperso entre CDEInfra (clasificación, ronda 3) y construirAssets()
// dentro de project-exporter.js (ronda 4).
//
// No modifica content.js, extraction-context.js ni project-exporter.js.
// No lee `document`/`window` mutable de la página. Recibe como entrada la
// salida de Normalizer.normalizar() (o, en su defecto, cualquier objeto con
// la misma forma `{ recursos: { lista: [...] } }`).
//
// QUÉ HACE (todo en memoria, nada se descarga):
//   - Clasifica cada recurso en una categoría (reutiliza
//     CDEInfra.clasificarRecurso — no reinventa el mapa tipo->categoría).
//   - Deduplica defensivamente por URL (Normalizer ya dedupe, pero este
//     módulo puede usarse solo, sin pasar por Normalizer primero).
//   - Genera un ID estable por recurso: un hash determinístico de la URL,
//     así el mismo recurso obtiene siempre el mismo ID entre distintas
//     exportaciones (útil para futuras rondas: cachear descargas, diffs).
//   - Registra dependencias: para cada asset, qué nodo(s) del árbol lo usan.
//   - Prepara la estructura de carpetas por categoría.
//   - Prepara el nombre de archivo final (a partir de la URL, sanitizado,
//     con extensión resuelta y sin colisiones dentro de una misma carpeta).
//   - Registra advertencias (ej. recurso sin URL, sin extensión detectable)
//     y errores (ej. entrada inválida) — nunca lanza por un recurso puntual
//     mal formado, ese recurso simplemente se omite y queda advertido.
//
// QUÉ NO HACE TODAVÍA:
//   - No descarga ningún archivo (fetch/chrome.downloads queda para una
//     ronda futura).
// ============================================================================

(() => {
  if (window.CDEAssetManager) return; // evita doble inicialización

  const VERSION_ASSET_MANAGER = '1.2.0-ronda6';

  // Carpeta por categoría. Superconjunto de CARPETAS_ASSETS (project-exporter.js,
  // ronda 4: ['images','svg','fonts','icons','backgrounds']) porque
  // CDEInfra.CATEGORIAS_RECURSOS (ronda 3) ya reconoce más categorías
  // (masks, cursor, filters, videos, audio, canvas, favicon) que la ronda 4
  // todavía no tenía carpeta propia. Se agrega 'otros' como resguardo para
  // cualquier tipo no mapeado.
  const CARPETAS_POR_CATEGORIA = {
    images: 'assets/images',
    backgrounds: 'assets/backgrounds',
    svg: 'assets/svg',
    masks: 'assets/masks',
    icons: 'assets/icons',
    cursor: 'assets/cursor',
    filters: 'assets/filters',
    videos: 'assets/videos',
    audio: 'assets/audio',
    canvas: 'assets/canvas',
    fonts: 'assets/fonts',
    favicon: 'assets/favicon',
    otros: 'assets/otros',
    // RONDA 14 (PARTE 1): carpeta genérica usada por resource-scanner.js
    // para recursos de documento sin categoría visual propia (manifest.json,
    // robots.txt, sitemap.xml, preload/prefetch genéricos).
    misc: 'assets/misc',
  };

  // --------------------------------------------------------------------
  // Hash determinístico y no criptográfico (djb2). No hace falta
  // resistencia a colisiones adversarias acá: solo IDs cortos, estables y
  // reproducibles a partir de la URL, para nombrar assets consistentemente
  // entre exportaciones del mismo sitio.
  // --------------------------------------------------------------------
  function hashEstable(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) + str.charCodeAt(i);
      h = h | 0; // fuerza int32
    }
    return (h >>> 0).toString(36);
  }

  function extraerExtension(url) {
    if (!url || typeof url !== 'string') return null;
    const limpio = url.split('#')[0].split('?')[0];
    const match = limpio.match(/\.([a-zA-Z0-9]{1,5})$/);
    return match ? match[1].toLowerCase() : null;
  }

  // Extensión de respaldo cuando la URL no la trae explícita (ej. recursos
  // servidos desde un endpoint sin extensión, o generados como `canvas`).
  function extensionPorTipo(tipo) {
    const mapa = {
      'svg-embebido': 'svg',
      favicon: 'ico',
      video: 'mp4',
      audio: 'mp3',
      canvas: 'png',
      font: 'woff2',
      'imagen-srcset': 'jpg',
    };
    return mapa[tipo] || null;
  }

  // --------------------------------------------------------------------
  // RONDA 6 (PARTE 1) — soporte de fuentes, srcset y recursos especiales.
  // --------------------------------------------------------------------

  // Esquema de una URL (http/data/blob/object/relativo/otro). AssetManager
  // recalcula esto por su cuenta (no asume que vino de Normalizer, ya que
  // el módulo puede usarse solo — ver cabecera del archivo).
  function esquemaDeUrl(url) {
    if (!url || typeof url !== 'string') return 'desconocido';
    const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(url);
    if (!m) return 'relativo';
    const esquema = m[1].toLowerCase();
    return (esquema === 'http' || esquema === 'https') ? 'http' : esquema;
  }

  // Esquemas que nunca pueden re-descargarse desde el content script después
  // de la extracción: blob:/object: son referencias efímeras al contexto en
  // memoria de la página original y dejan de ser válidas apenas esa página
  // (o ese objeto JS) desaparece.
  const ESQUEMAS_NO_EXPORTABLES = new Set(['blob', 'object']);

  // Extensión a partir del `format("...")` de un @font-face (RFC del propio
  // CSS), cuando la URL no trae extensión explícita.
  function extensionDesdeFormato(formato) {
    if (!formato) return null;
    const mapa = {
      woff2: 'woff2',
      woff: 'woff',
      truetype: 'ttf',
      opentype: 'otf',
      svg: 'svg',
      'embedded-opentype': 'eot',
    };
    return mapa[String(formato).toLowerCase()] || null;
  }

  // Extensión a partir del MIME type de una data: URI (ej.
  // 'data:image/svg+xml;base64,...' -> 'svg'). Se usa en vez de
  // extraerExtension(), que sobre una data URI intentaría (mal) leer los
  // últimos caracteres del base64 como si fueran una extensión de archivo.
  function extensionDesdeDataUri(url) {
    const m = /^data:([a-zA-Z0-9.+-]+)\/([a-zA-Z0-9.+-]+)/.exec(url || '');
    if (!m) return null;
    const subtipo = m[2].toLowerCase();
    const mapa = { 'svg+xml': 'svg', jpeg: 'jpg' };
    return mapa[subtipo] || subtipo;
  }

  function nombreBaseDesdeUrl(url) {
    if (!url) return 'recurso';
    try {
      const limpio = url.split('#')[0].split('?')[0];
      const partes = limpio.split('/').filter(Boolean);
      const ultimo = partes[partes.length - 1] || 'recurso';
      return ultimo.replace(/\.[a-zA-Z0-9]{1,5}$/, '');
    } catch (e) {
      return 'recurso';
    }
  }

  // Reutiliza Normalizer.slugificar si el módulo está cargado (orden normal
  // según manifest.json); si no, cae a una versión mínima propia para que
  // AssetManager pueda usarse de forma aislada (ej. en tests).
  function slugificar(str, fallback) {
    if (window.CDENormalize && typeof window.CDENormalize.slugificar === 'function') {
      return window.CDENormalize.slugificar(str, fallback);
    }
    const base = String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return base || fallback || 'recurso';
  }

  // Reutiliza CDEInfra.clasificarRecurso (Ronda 3) — no duplica el mapa
  // tipo->categoría. Si CDEInfra no está disponible por algún motivo, todo
  // recurso cae en 'otros' en vez de fallar.
  function clasificar(tipo) {
    if (window.CDEInfra && typeof window.CDEInfra.clasificarRecurso === 'function') {
      return window.CDEInfra.clasificarRecurso(tipo);
    }
    return 'otros';
  }

  // --------------------------------------------------------------------
  // API PÚBLICA
  // --------------------------------------------------------------------
  // Entrada esperada: la salida de Normalizer.normalizar(), es decir un
  // objeto con `recursos.lista` = [{ url, tipo, nodos, origenes }, ...].
  // No descarga nada; devuelve el REGISTRO de assets listo para que una
  // ronda futura los descargue y para que ProjectExporter arme assets.json.
  function prepararAssets(normalizado, _opciones = {}) {
    const advertencias = [];
    const errores = [];

    if (!normalizado || !normalizado.recursos || !Array.isArray(normalizado.recursos.lista)) {
      errores.push({
        fase: 'asset-manager',
        mensaje: 'Entrada inválida: se esperaba la salida de Normalizer.normalizar() (con `recursos.lista`).',
      });
      return {
        version: VERSION_ASSET_MANAGER,
        total_assets: 0,
        assets: [],
        porCategoria: {},
        dependencias: {},
        carpetas: CARPETAS_POR_CATEGORIA,
        advertencias,
        errores,
      };
    }

    const nombresUsadosPorCarpeta = new Map(); // carpeta -> Set(nombres ya asignados)
    const vistosPorUrl = new Set(); // defensa extra contra duplicados si no vino de Normalizer
    const assets = [];
    const dependencias = {}; // assetId -> [nodoId, ...]

    normalizado.recursos.lista.forEach((ref) => {
      if (!ref || !ref.url) {
        advertencias.push('Referencia de recurso sin URL: se omite.');
        return;
      }
      if (vistosPorUrl.has(ref.url)) {
        advertencias.push(`URL de recurso duplicada, ya registrada: "${ref.url}" (se omite la repetición).`);
        return;
      }
      vistosPorUrl.add(ref.url);

      const categoria = clasificar(ref.tipo);
      const carpeta = CARPETAS_POR_CATEGORIA[categoria] || CARPETAS_POR_CATEGORIA.otros;
      const id = 'asset_' + hashEstable(ref.url);

      // RONDA 6: esquema de la URL decide exportabilidad real. Nunca se
      // ignora en silencio: todo esquema especial deja una advertencia
      // explícita, aunque el asset se siga registrando (para no perder la
      // dependencia ni la trazabilidad de dónde se usa).
      const esquema = ref.esquema || esquemaDeUrl(ref.url);
      let exportable = true;
      if (ESQUEMAS_NO_EXPORTABLES.has(esquema)) {
        exportable = false;
        advertencias.push(
          `Recurso con esquema "${esquema}:" no puede exportarse: es una URL efímera ligada al ` +
          `contexto en memoria de la página original y no es recuperable después de la extracción ` +
          `("${ref.url}"). Se registra la referencia (tipo, dependencias) pero no habrá descarga real.`
        );
      } else if (esquema === 'data') {
        advertencias.push(
          `Recurso "data:" detectado (tipo "${ref.tipo}"): se registra para decodificarse ` +
          `directamente a archivo en la ronda de descarga (no requiere red).`
        );
      } else if (esquema !== 'http' && esquema !== 'relativo') {
        exportable = false;
        advertencias.push(
          `Recurso con esquema no reconocido ("${esquema}:"): se registra pero podría no poder ` +
          `exportarse ("${ref.url}").`
        );
      }

      // RONDA 6: extensión también puede venir del `format()` de un
      // @font-face o del MIME type de una data: URI, no solo del sufijo de
      // la URL.
      let extension;
      if (esquema === 'data') {
        extension = extensionDesdeDataUri(ref.url) || extensionDesdeFormato(ref.formato) || extensionPorTipo(ref.tipo);
      } else {
        extension = extraerExtension(ref.url) || extensionDesdeFormato(ref.formato) || extensionPorTipo(ref.tipo);
      }
      if (!extension) {
        advertencias.push(`No se pudo determinar extensión para "${ref.url}"; se usa ".bin" como resguardo.`);
        extension = 'bin';
      }

      // RONDA 6: para data:/blob:/object: no tiene sentido derivar el
      // nombre de archivo de la URL completa (sería un base64 gigante, o un
      // UUID sin significado); se usa la categoría + id estable en su lugar.
      const nombreBase = (esquema === 'data' || esquema === 'blob' || esquema === 'object')
        ? `${categoria}-${id.replace('asset_', '')}`
        : nombreBaseDesdeUrl(ref.url);
      const base = slugificar(nombreBase, categoria);
      let nombreArchivo = `${base}.${extension}`;
      const usadosEnCarpeta = nombresUsadosPorCarpeta.get(carpeta) || new Set();
      let contador = 2;
      const nombreOriginal = nombreArchivo;
      while (usadosEnCarpeta.has(nombreArchivo)) {
        nombreArchivo = `${base}-${contador}.${extension}`;
        contador++;
      }

      if (nombreArchivo !== nombreOriginal) {
        advertencias.push(`Conflicto de nombre de archivo resuelto: "${nombreOriginal}" fue renombrado a "${nombreArchivo}" en la carpeta "${carpeta}" para evitar duplicados.`);
      }

      usadosEnCarpeta.add(nombreArchivo);
      nombresUsadosPorCarpeta.set(carpeta, usadosEnCarpeta);

      const asset = {
        id,
        url: ref.url,
        tipo: ref.tipo,
        categoria,
        carpeta,
        nombreArchivo,
        rutaRelativa: `${carpeta}/${nombreArchivo}`,
        nodos: ref.nodos || [],
        origenes: ref.origenes || [],
        descargado: false, // la descarga real queda para una ronda futura
        // RONDA 6 (PARTE 1):
        esquema,            // 'http' | 'data' | 'blob' | 'object' | 'relativo' | otro
        exportable,         // false para esquemas efímeros (blob:/object:) o no reconocidos
        formato: ref.formato || null,     // format() de @font-face, si venía declarado
        descriptor: ref.descriptor || null, // '2x' / '480w', si el asset vino de srcset
        familia: ref.familia || null,     // font-family, si el asset es una fuente
      };
      assets.push(asset);
      dependencias[id] = ref.nodos || [];
    });

    const porCategoria = {};
    Object.keys(CARPETAS_POR_CATEGORIA).forEach(cat => { porCategoria[cat] = []; });
    assets.forEach(a => {
      if (!porCategoria[a.categoria]) porCategoria[a.categoria] = [];
      porCategoria[a.categoria].push(a);
    });

    return {
      version: VERSION_ASSET_MANAGER,
      total_assets: assets.length,
      assets,
      porCategoria,
      dependencias,
      carpetas: CARPETAS_POR_CATEGORIA,
      advertencias,
      errores,
    };
  }

  window.CDEAssetManager = {
    version: VERSION_ASSET_MANAGER,
    carpetas: CARPETAS_POR_CATEGORIA,
    prepararAssets,
  };
})();