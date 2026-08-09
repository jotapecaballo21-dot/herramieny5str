// ============================================================================
// RONDA 14 (PARTE 1) — DETECCIÓN DE EVENTOS (parte 1: hooks en el MAIN world)
// ============================================================================
// Mismo patrón que api-inspector-page.js (Ronda 13.2): corre en world:"MAIN"
// porque un content script "isolated" tiene su propio EventTarget.prototype,
// separado del de la página real — si se parcheara desde el isolated world,
// nunca se verían los listeners que registra el sitio.
//
// 100% ADITIVO: envuelve addEventListener/MutationObserver/
// IntersectionObserver, siempre delega en la implementación nativa con los
// mismos argumentos y devuelve exactamente lo mismo que devolvía antes. Si
// algo falla capturando datos, se ignora en silencio para no romper la
// página anfitriona.
//
// Comunica hacia el content script (isolated world) vía CustomEvent en
// `window`, igual que api-inspector-page.js.
// ============================================================================

(() => {
  if (window.__cdeEventsHookInstalado__) return;
  window.__cdeEventsHookInstalado__ = true;

  let contador = 0;
  let configCapturaEventos = {
    activa: true,
    limiteBuffer: 1000
  };
  
  let bufferEventos = [];
  let timerBatchEventos = null;

  window.addEventListener('cde:events-config', (ev) => {
    try {
      const detail = JSON.parse(ev.detail);
      if (typeof detail.activa === 'boolean') configCapturaEventos.activa = detail.activa;
      if (typeof detail.limiteBuffer === 'number') configCapturaEventos.limiteBuffer = detail.limiteBuffer;
      if (detail.vaciar) bufferEventos = [];
    } catch (_e) { /* ignore */ }
  });

  function despacharBatchEventos() {
    if (bufferEventos.length === 0) {
      timerBatchEventos = null;
      return;
    }
    const batch = bufferEventos.splice(0, bufferEventos.length);
    try {
      window.dispatchEvent(new CustomEvent('cde:event-capture-batch', { detail: JSON.stringify(batch) }));
    } catch (_e) { /* ignore */ }
    timerBatchEventos = null;
  }

  function encolarDespachoEventos() {
    if (timerBatchEventos) return;
    if (typeof requestIdleCallback !== 'undefined') {
      timerBatchEventos = requestIdleCallback(() => despacharBatchEventos(), { timeout: 1000 });
    } else {
      timerBatchEventos = setTimeout(() => despacharBatchEventos(), 500);
    }
  }

  function emitir(detalle) {
    if (!configCapturaEventos.activa) return;
    try {
      contador++;
      detalle.id = 'evt-' + Date.now() + '-' + contador;
      detalle.timestamp = new Date().toISOString();
      
      bufferEventos.push(detalle);
      
      if (bufferEventos.length > configCapturaEventos.limiteBuffer) {
        bufferEventos.shift();
      }
      encolarDespachoEventos();
    } catch (e) { /* nunca debe romper la app anfitriona */ }
  }

  // Descriptor liviano y legible del target de un listener, sin depender
  // de CDEInfra (no es visible desde este mundo — ver cabecera del archivo).
  function describirTarget(target) {
    try {
      if (target === window) return 'window';
      if (target === document) return 'document';
      if (!target || target.nodeType !== 1) return typeof target;
      const el = target;
      let desc = el.tagName.toLowerCase();
      if (el.id) desc += '#' + el.id;
      else if (el.className && typeof el.className === 'string' && el.className.trim()) {
        desc += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
      }
      return desc;
    } catch (e) { return 'desconocido'; }
  }

  // ---------------------------------------------------------------------
  // EventTarget.prototype.addEventListener
  // ---------------------------------------------------------------------
  try {
    const _addOriginal = EventTarget.prototype.addEventListener;
    if (typeof _addOriginal === 'function') {
      EventTarget.prototype.addEventListener = function (type, listener, options) {
        try {
          const opts = (options && typeof options === 'object') ? options : {};
          const capture = options === true || !!opts.capture;
          emitir({
            origen: 'addEventListener',
            tipoEvento: String(type || ''),
            objetivo: describirTarget(this),
            capture,
            passive: !!opts.passive,
            once: !!opts.once,
          });
        } catch (e) { /* silencioso */ }
        return _addOriginal.call(this, type, listener, options);
      };
    }
  } catch (e) { /* silencioso */ }

  // ---------------------------------------------------------------------
  // MutationObserver
  // ---------------------------------------------------------------------
  try {
    const _MOriginal = window.MutationObserver;
    if (typeof _MOriginal === 'function') {
      window.MutationObserver = function (callback) {
        try {
          emitir({ origen: 'MutationObserver', tipoEvento: 'mutation-observer', objetivo: 'constructor' });
        } catch (e) { /* silencioso */ }
        return new _MOriginal(callback);
      };
      window.MutationObserver.prototype = _MOriginal.prototype;
    }
  } catch (e) { /* silencioso */ }

  // ---------------------------------------------------------------------
  // IntersectionObserver
  // ---------------------------------------------------------------------
  try {
    const _IOriginal = window.IntersectionObserver;
    if (typeof _IOriginal === 'function') {
      window.IntersectionObserver = function (callback, options) {
        try {
          emitir({ origen: 'IntersectionObserver', tipoEvento: 'intersection-observer', objetivo: 'constructor', opciones: options ? JSON.stringify(options) : null });
        } catch (e) { /* silencioso */ }
        return new _IOriginal(callback, options);
      };
      window.IntersectionObserver.prototype = _IOriginal.prototype;
    }
  } catch (e) { /* silencioso */ }
})();
