// ============================================================================
// RONDA 13.2 — INSPECTOR DE APIS (parte 2: registro + generadores de código)
// ============================================================================
// Este módulo corre en el "isolated world" del content script (igual que
// content.js, project-exporter.js, etc.). Escucha los eventos que despacha
// api-inspector-page.js (que corre en el MAIN world, ver manifest.json) y
// mantiene en memoria la lista de llamadas detectadas durante la navegación.
//
// Es ADITIVO e INDEPENDIENTE: no toca el DOM de la página, no depende de
// content.js y expone su API pública en window.CDEApiInspector, siguiendo
// el mismo patrón que window.CDEExport, window.CDEAssetManager, etc.
// ============================================================================

(() => {
  if (window.CDEApiInspector) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda13.2';
  const MAX_CAPTURAS = 300; // límite de memoria; las más viejas se descartan

  let capturas = [];
  const listeners = [];

  function notificar() {
    listeners.forEach((fn) => { try { fn(); } catch (e) { /* silencioso */ } });
  }

  let configInspector = {
    activa: true,
    limite: MAX_CAPTURAS
  };

  window.addEventListener('cde:api-capture-batch', (ev) => {
    let batch;
    try {
      batch = JSON.parse(ev.detail);
    } catch (e) {
      return;
    }
    if (!Array.isArray(batch)) return;
    
    let nuevos = 0;
    batch.forEach(captura => {
      if (!captura || typeof captura !== 'object') return;
      capturas.push(captura);
      nuevos++;
    });
    
    if (nuevos > 0) {
      if (capturas.length > configInspector.limite) {
        capturas.splice(0, capturas.length - configInspector.limite);
      }
      notificar();
    }
  });
  
  // Soporte legacy por si acaso
  window.addEventListener('cde:api-capture', (ev) => {
    let captura;
    try {
      captura = JSON.parse(ev.detail);
    } catch (e) {
      return;
    }
    if (!captura || typeof captura !== 'object') return;
    capturas.push(captura);
    if (capturas.length > configInspector.limite) capturas.shift();
    notificar();
  });

  function configurar(opciones) {
    if (typeof opciones.activa === 'boolean') configInspector.activa = opciones.activa;
    if (typeof opciones.limite === 'number') {
       configInspector.limite = opciones.limite;
       if (capturas.length > configInspector.limite) {
          capturas.splice(0, capturas.length - configInspector.limite);
          notificar();
       }
    }
    if (opciones.vaciar) {
       capturas = [];
       notificar();
    }
    // Propagar al MAIN world
    try {
      window.dispatchEvent(new CustomEvent('cde:api-config', { detail: JSON.stringify(opciones) }));
    } catch(e) { /* ignore */ }
  }

  function obtenerCapturas() {
    return capturas.slice();
  }

  function limpiar() {
    capturas = [];
    notificar();
  }

  // Permite que la UI (content.js) reaccione cuando llegan nuevas capturas
  // sin tener que hacer polling.
  function onCambio(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  // --------------------------------------------------------------------
  // GENERADORES DE CÓDIGO — a partir de una captura ya guardada, generan
  // el snippet equivalente para reproducir esa llamada.
  // --------------------------------------------------------------------

  function intentarParsearJSON(str) {
    if (typeof str !== 'string') return str;
    try { return JSON.parse(str); } catch (e) { return str; }
  }

  // JS "object literal" legible (sin comillas en las claves) a partir de
  // un objeto ya serializable en JSON.
  function comoLiteralJS(obj) {
    return JSON.stringify(obj, null, 2).replace(/"([A-Za-z0-9_$-]+)":/g, '$1:');
  }

  function generarFetch(req) {
    const headersObj = req.requestHeaders || {};
    const opciones = { method: req.method || 'GET' };
    if (Object.keys(headersObj).length) opciones.headers = headersObj;
    if (req.requestBody != null) opciones.body = intentarParsearJSON(req.requestBody);
    return `fetch(${JSON.stringify(req.url)}, ${comoLiteralJS(opciones)})\n` +
      `  .then((res) => res.json())\n` +
      `  .then((data) => console.log(data))\n` +
      `  .catch((err) => console.error(err));`;
  }

  function generarAxios(req) {
    const headersObj = req.requestHeaders || {};
    const config = { method: String(req.method || 'GET').toLowerCase(), url: req.url };
    if (Object.keys(headersObj).length) config.headers = headersObj;
    if (req.requestBody != null) config.data = intentarParsearJSON(req.requestBody);
    return `axios(${comoLiteralJS(config)})\n` +
      `  .then((res) => console.log(res.data))\n` +
      `  .catch((err) => console.error(err));`;
  }

  function escaparComillasSimples(str) {
    return String(str).replace(/'/g, `'\\''`);
  }

  function generarCurl(req) {
    const partes = [`curl -X ${req.method || 'GET'} \\`, `  '${escaparComillasSimples(req.url)}'`];
    Object.entries(req.requestHeaders || {}).forEach(([k, v]) => {
      partes.push(`  -H '${escaparComillasSimples(k)}: ${escaparComillasSimples(v)}'`);
    });
    if (req.requestBody != null) {
      partes.push(`  --data-raw '${escaparComillasSimples(req.requestBody)}'`);
    }
    return partes.join(' \\\n').replace(/\\\n  '/, "\\\n  '"); // (no-op, mantiene formato legible)
  }

  function generarHttp(req) {
    let host = '';
    let rutaCompleta = req.url;
    try {
      const u = new URL(req.url, req.pagina || undefined);
      host = u.host;
      rutaCompleta = u.pathname + u.search;
    } catch (e) { /* URL relativa o inválida: se deja tal cual */ }

    const lineas = [`${req.method || 'GET'} ${rutaCompleta} HTTP/1.1`];
    if (host) lineas.push(`Host: ${host}`);
    Object.entries(req.requestHeaders || {}).forEach(([k, v]) => lineas.push(`${k}: ${v}`));
    lineas.push('');
    if (req.requestBody != null) lineas.push(req.requestBody);
    return lineas.join('\n');
  }

  // Colección Postman v2.1 con TODAS las capturas (usada por
  // project-exporter.js para api/postman_collection.json).
  function generarColeccionPostman(listaCapturas, nombreColeccion) {
    return {
      info: {
        name: nombreColeccion || 'APIs detectadas — Copiador de Diseño Exacto',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      },
      item: listaCapturas.map((req, i) => ({
        name: `${i + 1}. ${req.method || 'GET'} ${req.url}`,
        request: {
          method: req.method || 'GET',
          header: Object.entries(req.requestHeaders || {}).map(([key, value]) => ({ key, value })),
          body: req.requestBody != null ? { mode: 'raw', raw: req.requestBody } : undefined,
          url: req.url,
        },
        response: [],
      })),
    };
  }

  // --------------------------------------------------------------------
  // RONDA 14 (PARTE 1) — apis.json: vista "inteligente" de cada llamada
  // capturada (endpoint, método, headers, parámetros, body de ejemplo,
  // respuesta observada, autenticación/csrf/cookies detectados). No
  // reemplaza api/requests.json (crudo, ronda 13.2): lo complementa con
  // campos ya interpretados, para consumo humano o de otras herramientas.
  // --------------------------------------------------------------------

  function parametrosDeUrl(url) {
    try {
      const u = new URL(url, (typeof location !== 'undefined' ? location.href : undefined));
      const params = {};
      u.searchParams.forEach((v, k) => { params[k] = v; });
      return { params, endpoint: u.origin + u.pathname };
    } catch (e) {
      return { params: {}, endpoint: url };
    }
  }

  // Busca en los headers (insensible a mayúsculas) alguna clave que matchee
  // el patrón dado, y devuelve su valor.
  function buscarHeader(headers, patron) {
    if (!headers) return null;
    const entrada = Object.entries(headers).find(([k]) => patron.test(k));
    return entrada ? entrada[1] : null;
  }

  function detectarAutenticacion(req) {
    const auth = req.authorization || buscarHeader(req.requestHeaders, /^authorization$/i);
    if (!auth) return null;
    if (/^bearer\s/i.test(auth)) return { tipo: 'bearer', valor: auth };
    if (/^basic\s/i.test(auth)) return { tipo: 'basic', valor: auth };
    return { tipo: 'otro', valor: auth };
  }

  function detectarCsrf(req) {
    const headerCsrf = buscarHeader(req.requestHeaders, /csrf|xsrf/i);
    if (headerCsrf) return { origen: 'header', valor: headerCsrf };
    if (req.cookies && /csrf|xsrf/i.test(req.cookies)) return { origen: 'cookie', valor: 'detectado en document.cookie' };
    return null;
  }

  function generarApisJson(listaCapturas) {
    return (listaCapturas || []).map((req) => {
      const { params, endpoint } = parametrosDeUrl(req.url);
      return {
        id: req.id || null,
        endpoint,
        metodo: req.method || 'GET',
        tipo: req.tipo || null,
        headers: req.requestHeaders || {},
        parametros: params,
        body_ejemplo: req.requestBody != null ? req.requestBody : null,
        respuesta_observada: {
          status: req.status != null ? req.status : null,
          headers: req.responseHeaders || {},
          body: req.responseBody != null ? req.responseBody : null,
        },
        autenticacion_detectada: detectarAutenticacion(req),
        csrf_detectado: detectarCsrf(req),
        cookies_utilizadas: req.cookies || null,
        pagina_origen: req.pagina || null,
        timestamp: req.timestamp || null,
      };
    });
  }

  window.CDEApiInspector = {
    configurar,
    version: VERSION,
    obtenerCapturas,
    limpiar,
    onCambio,
    generarFetch,
    generarAxios,
    generarCurl,
    generarHttp,
    generarColeccionPostman,
    generarApisJson,
  };
})();
