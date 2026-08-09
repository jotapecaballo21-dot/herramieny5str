// ============================================================================
// RONDA 13.2 — INSPECTOR DE APIS (parte 1: hooks en el MAIN world)
// ============================================================================
// Este script corre en el contexto REAL de la página (world: "MAIN", ver
// manifest.json), porque un content script "isolated" tiene su propio
// `window.fetch`/`window.XMLHttpRequest` separados de los de la página: si
// los parcheáramos ahí, nunca veríamos las llamadas que hace el sitio.
//
// Es 100% ADITIVO: envuelve las funciones nativas, siempre llama a la
// original con los mismos argumentos/this y devuelve exactamente lo mismo
// que devolvía antes. Si algo falla capturando datos, se ignora en
// silencio (try/catch) para no romper la llamada real de la página.
//
// La comunicación hacia el content script (isolated world) se hace vía
// CustomEvent en `window`, serializando el detalle a JSON (evita problemas
// de "Xray vision" entre mundos con objetos complejos).
// ============================================================================

(() => {
  if (window.__cdeApiHookInstalado__) return;
  window.__cdeApiHookInstalado__ = true;

  const MAX_BODY_CHARS = 20000;

  function truncar(str) {
    if (typeof str !== 'string') return str;
    if (str.length <= MAX_BODY_CHARS) return str;
    return str.slice(0, MAX_BODY_CHARS) + `\n…(truncado, ${str.length} caracteres en total)`;
  }

  function headersToObject(headers) {
    const out = {};
    if (!headers) return out;
    try {
      if (typeof Headers !== 'undefined' && headers instanceof Headers) {
        headers.forEach((v, k) => { out[k] = v; });
      } else if (Array.isArray(headers)) {
        headers.forEach((par) => { if (Array.isArray(par)) out[par[0]] = par[1]; });
      } else if (typeof headers === 'object') {
        Object.keys(headers).forEach((k) => { out[k] = headers[k]; });
      }
    } catch (e) { /* silencioso: nunca debe romper la llamada real */ }
    return out;
  }

  function extraerBearer(headersObj) {
    const claveAuth = Object.keys(headersObj || {}).find((k) => k.toLowerCase() === 'authorization');
    const auth = claveAuth ? headersObj[claveAuth] : null;
    if (auth && /^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '');
    return null;
  }

  function esGraphQL(url, bodyStr) {
    try {
      if (/graphql/i.test(String(url || ''))) return true;
      if (bodyStr && bodyStr.trim().startsWith('{')) {
        const obj = JSON.parse(bodyStr);
        if (obj && typeof obj.query === 'string') return true;
      }
    } catch (e) { /* no era JSON válido: no es GraphQL detectable */ }
    return false;
  }

  function extraerGraphQLInfo(bodyStr) {
    try {
      const obj = JSON.parse(bodyStr);
      if (obj && typeof obj.query === 'string') {
        const m = obj.query.match(/\b(query|mutation|subscription)\b\s+([A-Za-z0-9_]+)?/);
        return {
          operationType: m ? m[1] : null,
          operationName: obj.operationName || (m ? m[2] : null) || null,
          query: obj.query,
          variables: obj.variables || null,
        };
      }
    } catch (e) { /* no era una operación GraphQL estándar */ }
    return null;
  }

  function serializarBody(body) {
    try {
      if (body == null) return null;
      if (typeof body === 'string') return body;
      if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return body.toString();
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        const partes = [];
        body.forEach((v, k) => partes.push(`${k}=${typeof v === 'string' ? v : '[archivo]'}`));
        return partes.join('&');
      }
      if (typeof Blob !== 'undefined' && body instanceof Blob) return `[blob omitido, tipo: ${body.type || 'desconocido'}]`;
      if (typeof ArrayBuffer !== 'undefined' && body instanceof ArrayBuffer) return '[ArrayBuffer omitido]';
      if (typeof body === 'object') return JSON.stringify(body);
      return String(body);
    } catch (e) {
      return null;
    }
  }

  let contador = 0;
  let configCaptura = {
    activa: true,
    limiteBuffer: 1000
  };
  
  let bufferCapturas = [];
  let timerBatch = null;

  window.addEventListener('cde:api-config', (ev) => {
    try {
      const detail = JSON.parse(ev.detail);
      if (typeof detail.activa === 'boolean') configCaptura.activa = detail.activa;
      if (typeof detail.limiteBuffer === 'number') configCaptura.limiteBuffer = detail.limiteBuffer;
      if (detail.vaciar) bufferCapturas = [];
    } catch(e) { /* ignore */ }
  });

  function despacharBatch() {
    if (bufferCapturas.length === 0) {
      timerBatch = null;
      return;
    }
    const batch = bufferCapturas.splice(0, bufferCapturas.length);
    try {
      window.dispatchEvent(new CustomEvent('cde:api-capture-batch', { detail: JSON.stringify(batch) }));
    } catch(e) { /* ignore */ }
    timerBatch = null;
  }

  function encolarDespacho() {
    if (timerBatch) return;
    if (typeof requestIdleCallback !== 'undefined') {
      timerBatch = requestIdleCallback(() => despacharBatch(), { timeout: 1000 });
    } else {
      timerBatch = setTimeout(() => despacharBatch(), 500);
    }
  }

  function emitir(captura) {
    if (!configCaptura.activa) return;
    try {
      contador++;
      captura.id = 'req-' + Date.now() + '-' + contador;
      captura.timestamp = new Date().toISOString();
      captura.pagina = location.href;
      try { captura.cookies = document.cookie || ''; } catch (e) { captura.cookies = ''; }
      
      bufferCapturas.push(captura);
      
      // Límite circular / buffer circular
      if (bufferCapturas.length > configCaptura.limiteBuffer) {
        bufferCapturas.shift();
      }
      encolarDespacho();
    } catch (e) { /* nunca debe romper la app anfitriona */ }
  }

  // ---------------------------------------------------------------------
  // fetch()
  // ---------------------------------------------------------------------
  const _fetchOriginal = window.fetch;
  if (typeof _fetchOriginal === 'function') {
    window.fetch = function cdeFetch(input, init) {
      let url = '', method = 'GET', reqHeaders = {}, reqBodyStr = null;
      try {
        if (typeof Request !== 'undefined' && input instanceof Request) {
          url = input.url;
          method = (init && init.method) || input.method || 'GET';
          reqHeaders = headersToObject(input.headers);
          reqBodyStr = init && 'body' in init ? serializarBody(init.body) : null;
        } else {
          url = String(input);
          method = (init && init.method) || 'GET';
          reqHeaders = headersToObject(init && init.headers);
          reqBodyStr = serializarBody(init && init.body);
        }
        if (init && init.headers) reqHeaders = { ...reqHeaders, ...headersToObject(init.headers) };
      } catch (e) { /* seguimos con lo que se pudo leer */ }

      const inicio = (typeof performance !== 'undefined' ? performance.now() : Date.now());

      return _fetchOriginal.call(this, input, init).then((response) => {
        try {
          const fin = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          const resHeaders = headersToObject(response.headers);
          const contentType = resHeaders['content-type'] || resHeaders['Content-Type'] || '';
          const esTexto = !contentType || /json|text|xml|html|javascript|graphql/i.test(contentType);

          const finalizar = (resBodyStr) => {
            emitir({
              tipo: 'fetch',
              method: String(method || 'GET').toUpperCase(),
              url,
              requestHeaders: reqHeaders,
              requestBody: reqBodyStr != null ? truncar(reqBodyStr) : null,
              responseHeaders: resHeaders,
              responseBody: resBodyStr != null ? truncar(resBodyStr) : null,
              status: response.status,
              statusText: response.statusText,
              ok: response.ok,
              contentType,
              duracionMs: Math.round(fin - inicio),
              authorization: extraerBearer(reqHeaders),
              graphql: esGraphQL(url, reqBodyStr) ? extraerGraphQLInfo(reqBodyStr) : null,
              error: null,
            });
          };

          if (esTexto) {
            response.clone().text().then(finalizar).catch(() => finalizar(null));
          } else {
            finalizar(`[binario omitido: ${contentType}]`);
          }
        } catch (e) { /* la captura falló, pero la respuesta real sigue su curso normal */ }
        return response;
      }).catch((error) => {
        try {
          const fin = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          emitir({
            tipo: 'fetch',
            method: String(method || 'GET').toUpperCase(),
            url,
            requestHeaders: reqHeaders,
            requestBody: reqBodyStr != null ? truncar(reqBodyStr) : null,
            responseHeaders: {},
            responseBody: null,
            status: null,
            statusText: null,
            ok: false,
            contentType: null,
            duracionMs: Math.round(fin - inicio),
            authorization: extraerBearer(reqHeaders),
            graphql: esGraphQL(url, reqBodyStr) ? extraerGraphQLInfo(reqBodyStr) : null,
            error: error && error.message ? error.message : String(error),
          });
        } catch (e) { /* silencioso */ }
        throw error;
      });
    };
  }

  // ---------------------------------------------------------------------
  // XMLHttpRequest (también cubre a Axios, que por defecto usa XHR en
  // navegadores)
  // ---------------------------------------------------------------------
  const _XHR = window.XMLHttpRequest;
  if (_XHR) {
    const _open = _XHR.prototype.open;
    const _send = _XHR.prototype.send;
    const _setHeader = _XHR.prototype.setRequestHeader;

    _XHR.prototype.open = function cdeOpen(method, url, ...resto) {
      try {
        this.__cde = { method: String(method || 'GET').toUpperCase(), url: String(url), headers: {}, inicio: 0 };
      } catch (e) { /* silencioso */ }
      return _open.call(this, method, url, ...resto);
    };

    _XHR.prototype.setRequestHeader = function cdeSetHeader(name, value) {
      try { if (this.__cde) this.__cde.headers[name] = value; } catch (e) { /* silencioso */ }
      return _setHeader.call(this, name, value);
    };

    _XHR.prototype.send = function cdeSend(body) {
      try {
        if (this.__cde) {
          this.__cde.inicio = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          this.__cde.body = serializarBody(body);

          this.addEventListener('loadend', () => {
            try {
              const fin = (typeof performance !== 'undefined' ? performance.now() : Date.now());
              const resHeadersObj = {};
              try {
                const raw = this.getAllResponseHeaders() || '';
                raw.trim().split(/[\r\n]+/).forEach((line) => {
                  const idx = line.indexOf(':');
                  if (idx > -1) resHeadersObj[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
                });
              } catch (e) { /* algunos navegadores restringen esto tras error de red */ }

              let resBody = null;
              try {
                if (!this.responseType || this.responseType === 'text') {
                  resBody = truncar(this.responseText);
                } else if (this.responseType === 'json') {
                  resBody = truncar(JSON.stringify(this.response));
                } else {
                  resBody = `[binario omitido: responseType=${this.responseType}]`;
                }
              } catch (e) { /* responseText puede tirar si responseType no es text/'' */ }

              emitir({
                tipo: 'xhr',
                method: this.__cde.method,
                url: this.__cde.url,
                requestHeaders: this.__cde.headers,
                requestBody: this.__cde.body != null ? truncar(this.__cde.body) : null,
                responseHeaders: resHeadersObj,
                responseBody: resBody,
                status: this.status || null,
                statusText: this.statusText || null,
                ok: this.status >= 200 && this.status < 300,
                contentType: resHeadersObj['content-type'] || resHeadersObj['Content-Type'] || '',
                duracionMs: Math.round(fin - this.__cde.inicio),
                authorization: extraerBearer(this.__cde.headers),
                graphql: esGraphQL(this.__cde.url, this.__cde.body) ? extraerGraphQLInfo(this.__cde.body) : null,
                error: this.status === 0 ? 'Sin respuesta (posible error de red o bloqueo CORS)' : null,
              });
            } catch (e) { /* silencioso */ }
          });
        }
      } catch (e) { /* silencioso */ }
      return _send.call(this, body);
    };
  }

  // ---------------------------------------------------------------------
  // WebSocket
  // ---------------------------------------------------------------------
  const _WS = window.WebSocket;
  if (_WS) {
    function CdeWebSocket(url, protocols) {
      const ws = protocols !== undefined ? new _WS(url, protocols) : new _WS(url);
      const inicio = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const base = { tipo: 'websocket', method: 'WS', url: String(url), requestHeaders: {}, requestBody: null,
        responseHeaders: {}, responseBody: null, contentType: null, authorization: null, graphql: null };

      try {
        ws.addEventListener('open', () => {
          emitir({ ...base, status: 101, statusText: 'abierto', ok: true, error: null,
            duracionMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicio), evento: 'open' });
        });
        ws.addEventListener('close', (ev) => {
          emitir({ ...base, status: ev.code || null, statusText: 'cerrado', ok: false, error: ev.reason || null,
            duracionMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicio), evento: 'close' });
        });
        ws.addEventListener('error', () => {
          emitir({ ...base, status: null, statusText: 'error', ok: false, error: 'Error de conexión WebSocket',
            duracionMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicio), evento: 'error' });
        });
      } catch (e) { /* silencioso */ }

      return ws;
    }
    CdeWebSocket.prototype = _WS.prototype;
    CdeWebSocket.CONNECTING = _WS.CONNECTING;
    CdeWebSocket.OPEN = _WS.OPEN;
    CdeWebSocket.CLOSING = _WS.CLOSING;
    CdeWebSocket.CLOSED = _WS.CLOSED;
    try { Object.setPrototypeOf(CdeWebSocket, _WS); } catch (e) { /* silencioso */ }
    window.WebSocket = CdeWebSocket;
  }

  // ---------------------------------------------------------------------
  // EventSource (Server-Sent Events)
  // ---------------------------------------------------------------------
  const _ES = window.EventSource;
  if (_ES) {
    function CdeEventSource(url, config) {
      const es = config !== undefined ? new _ES(url, config) : new _ES(url);
      const inicio = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const base = { tipo: 'eventsource', method: 'SSE', url: String(url), requestHeaders: {}, requestBody: null,
        responseHeaders: {}, responseBody: null, contentType: 'text/event-stream', authorization: null, graphql: null };

      try {
        es.addEventListener('open', () => {
          emitir({ ...base, status: 200, statusText: 'abierto', ok: true, error: null,
            duracionMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicio), evento: 'open' });
        });
        es.addEventListener('error', () => {
          emitir({ ...base, status: null, statusText: 'error', ok: false, error: 'Error de conexión EventSource',
            duracionMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - inicio), evento: 'error' });
        });
      } catch (e) { /* silencioso */ }

      return es;
    }
    CdeEventSource.prototype = _ES.prototype;
    CdeEventSource.CONNECTING = _ES.CONNECTING;
    CdeEventSource.OPEN = _ES.OPEN;
    CdeEventSource.CLOSED = _ES.CLOSED;
    try { Object.setPrototypeOf(CdeEventSource, _ES); } catch (e) { /* silencioso */ }
    window.EventSource = CdeEventSource;
  }

  // ---------------------------------------------------------------------
  // navigator.sendBeacon
  // ---------------------------------------------------------------------
  try {
    if (navigator.sendBeacon) {
      const _beacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function cdeSendBeacon(url, data) {
        const bodyStr = serializarBody(data);
        const resultado = _beacon(url, data);
        emitir({
          tipo: 'beacon',
          method: 'BEACON',
          url: String(url),
          requestHeaders: {},
          requestBody: bodyStr != null ? truncar(bodyStr) : null,
          responseHeaders: {},
          responseBody: null,
          status: null,
          statusText: resultado ? 'enviado' : 'fallo',
          ok: resultado,
          contentType: null,
          duracionMs: 0,
          authorization: null,
          graphql: null,
          error: resultado ? null : 'navigator.sendBeacon devolvió false',
        });
        return resultado;
      };
    }
  } catch (e) { /* silencioso */ }
})();
