// ============================================================================
// RONDA 14 (PARTE 1) — DETECCIÓN DE EVENTOS (parte 2: registro + resumen)
// ============================================================================
// Mismo patrón que api-inspector.js (Ronda 13.2): corre en el "isolated
// world", escucha los eventos que despacha events-inspector-page.js (MAIN
// world) y mantiene en memoria la lista de listeners/observers detectados.
//
// ADITIVO e INDEPENDIENTE: no toca el DOM, no depende de content.js, expone
// su API pública en window.CDEEventsInspector.
// ============================================================================

(() => {
  if (window.CDEEventsInspector) return; // evita doble inicialización

  const VERSION = '1.0.0-ronda14';
  const MAX_CAPTURAS = 1500; // límite de memoria; las más viejas se descartan

  let capturas = [];

  let configEventInspector = {
    activa: true,
    limite: MAX_CAPTURAS
  };

  window.addEventListener('cde:event-capture-batch', (ev) => {
    let batch;
    try {
      batch = JSON.parse(ev.detail);
    } catch (e) {
      return;
    }
    if (!Array.isArray(batch)) return;
    
    let nuevos = 0;
    batch.forEach(detalle => {
      if (!detalle || typeof detalle !== 'object') return;
      if (detalle.tipo === 'observer_mutation' && window.CDEEvents && window.CDEEvents.limpiarNodosMutacion) {
        detalle = window.CDEEvents.limpiarNodosMutacion(detalle);
      }
      
      const idx = capturas.findIndex(r => 
        r.origen === detalle.origen && 
        r.tipoEvento === detalle.tipoEvento && 
        r.objetivo === detalle.objetivo && 
        r.tipo === detalle.tipo
      );
      
      if (idx !== -1) {
        capturas.splice(idx, 1);
      }
      
      capturas.push(detalle);
      nuevos++;
    });
    
    if (nuevos > 0) {
      if (capturas.length > configEventInspector.limite) {
        capturas.splice(0, capturas.length - configEventInspector.limite);
      }
    }
  });

  window.addEventListener('cde:event-capture', (ev) => {
    let detalle;
    try {
      detalle = JSON.parse(ev.detail);
    } catch (e) { return; }
    if (!detalle || typeof detalle !== 'object') return;
    
    if (detalle.tipo === 'observer_mutation' && window.CDEEvents && window.CDEEvents.limpiarNodosMutacion) {
      detalle = window.CDEEvents.limpiarNodosMutacion(detalle);
    }

    const idx = capturas.findIndex(r => r.origen === detalle.origen && r.tipoEvento === detalle.tipoEvento && r.objetivo === detalle.objetivo && r.tipo === detalle.tipo);
    if (idx !== -1) capturas.splice(idx, 1);
    
    capturas.push(detalle);
    if (capturas.length > configEventInspector.limite) capturas.shift();
  });

  function configurar(opciones) {
    if (typeof opciones.activa === 'boolean') configEventInspector.activa = opciones.activa;
    if (typeof opciones.limite === 'number') {
       configEventInspector.limite = opciones.limite;
       if (capturas.length > configEventInspector.limite) {
          capturas.splice(0, capturas.length - configEventInspector.limite);
       }
    }
    if (opciones.vaciar) {
       capturas = [];
    }
    try {
      window.dispatchEvent(new CustomEvent('cde:events-config', { detail: JSON.stringify(opciones) }));
    } catch (_e) { /* ignore */ }
  }

  function obtenerCapturas() {
    return capturas.slice();
  }

  function limpiar() {
    capturas = [];
  }

  // Categoría legible de un tipo de evento nativo (click, pointerdown...).
  const CATEGORIAS_EVENTO = {
    pointer: /^pointer/i,
    mouse: /^(mouse|click|dblclick|contextmenu|wheel)/i,
    touch: /^touch/i,
    keyboard: /^key/i,
    scroll: /^scroll$/i,
    resize: /^resize$/i,
    focus: /^(focus|blur)/i,
    formulario: /^(input|change|submit|invalid|reset)/i,
    arrastre: /^drag|drop/i,
  };

  function categoriaDeEvento(tipoEvento) {
    for (const [categoria, regex] of Object.entries(CATEGORIAS_EVENTO)) {
      if (regex.test(tipoEvento || '')) return categoria;
    }
    return 'otro';
  }

  // Objetivos que casi con certeza indican DELEGACIÓN de eventos (el
  // listener no está en el elemento final, sino en un ancestro común).
  const OBJETIVOS_DELEGACION = new Set(['window', 'document', 'html', 'body']);

  // Arma el resumen que project-exporter.js vuelca a events.json. Recibe
  // opcionalmente `listenersInline` (listeners on*="" detectados de forma
  // estática recorriendo el árbol ya capturado, ver project-exporter.js),
  // para no requerir un segundo acceso a `document` desde este módulo.
  function generarResumen(listenersInline) {
    const capturasActuales = obtenerCapturas();
    const listeners = capturasActuales
      .filter(c => c.origen === 'addEventListener')
      .map(c => ({
        tipoEvento: c.tipoEvento,
        categoria: categoriaDeEvento(c.tipoEvento),
        objetivo: c.objetivo,
        capture: !!c.capture,
        passive: !!c.passive,
        once: !!c.once,
        delegacion: OBJETIVOS_DELEGACION.has(c.objetivo),
        origen: 'addEventListener',
        timestamp: c.timestamp,
      }))
      .concat((listenersInline || []).map(c => ({
        tipoEvento: c.tipoEvento,
        categoria: categoriaDeEvento(c.tipoEvento),
        objetivo: c.objetivo,
        capture: false,
        passive: false,
        once: false,
        delegacion: false,
        origen: 'atributo-inline',
        timestamp: null,
      })));

    const observers = capturasActuales.filter(c => c.origen === 'MutationObserver' || c.origen === 'IntersectionObserver');

    const porTipo = {};
    listeners.forEach(l => { porTipo[l.tipoEvento] = (porTipo[l.tipoEvento] || 0) + 1; });
    const porCategoria = {};
    listeners.forEach(l => { porCategoria[l.categoria] = (porCategoria[l.categoria] || 0) + 1; });

    return {
      version: VERSION,
      total_listeners: listeners.length,
      total_observers: observers.length,
      por_tipo_evento: porTipo,
      por_categoria: porCategoria,
      con_delegacion: listeners.filter(l => l.delegacion).length,
      con_captura: listeners.filter(l => l.capture).length,
      listeners,
      observers: {
        mutation_observer: observers.filter(o => o.origen === 'MutationObserver').length,
        intersection_observer: observers.filter(o => o.origen === 'IntersectionObserver').length,
        detalle: observers,
      },
    };
  }

  window.CDEEventsInspector = {
    configurar,
    version: VERSION,
    obtenerCapturas,
    limpiar,
    categoriaDeEvento,
    generarResumen,
  };
})();
