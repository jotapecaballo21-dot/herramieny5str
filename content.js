(() => {

  function _renderCard(title, dict) {
    const div = document.createElement('div');
    div.className = 'card';
    div.style.marginBottom = '10px';
    const h3 = document.createElement('h3');
    h3.textContent = title;
    h3.style.marginTop = '0';
    div.appendChild(h3);
    if (!dict || Object.keys(dict).length === 0) {
      const p = document.createElement('p');
      p.textContent = '[NO DETECTADO] / [SIN DATOS]';
      p.style.color = '#888';
      div.appendChild(p);
      return div;
    }
    const ul = document.createElement('ul');
    ul.style.listStyle = 'none';
    ul.style.padding = '0';
    ul.style.margin = '0';
    for (const [k, v] of Object.entries(dict)) {
      const li = document.createElement('li');
      li.style.marginBottom = '4px';
      const b = document.createElement('strong');
      b.textContent = k + ': ';
      li.appendChild(b);
      const span = document.createElement('span');
      span.textContent = (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
      li.appendChild(span);
      ul.appendChild(li);
    }
    div.appendChild(ul);
    return div;
  }

  function _preRender(obj) {
    const pre = document.createElement('pre');
    pre.style.background = '#f5f5f5';
    pre.style.padding = '10px';
    pre.style.borderRadius = '4px';
    pre.style.overflow = 'auto';
    pre.style.maxHeight = '400px';
    pre.style.fontSize = '12px';
    pre.textContent = JSON.stringify(obj, null, 2);
    return pre;
  }

  function renderDashboardTecnico(resultado, datos) {
    if (!datos) return mensajeNoDisponible('No hay datos disponibles.');
    const wrap = document.createElement('div');
    
    if (datos.cssAudit && datos.cssAudit.resumen) wrap.appendChild(_renderCard('CSS Audit', datos.cssAudit.resumen));
    if (datos.fontsReport && datos.fontsReport.resumen) wrap.appendChild(_renderCard('Fonts Report', datos.fontsReport.resumen));
    if (datos.svgReport && datos.svgReport.resumen) wrap.appendChild(_renderCard('SVG Report', datos.svgReport.resumen));
    if (datos.canvasReport && datos.canvasReport.resumen) wrap.appendChild(_renderCard('Canvas Report', datos.canvasReport.resumen));
    if (datos.webglReport && datos.webglReport.resumen) wrap.appendChild(_renderCard('WebGL Report', datos.webglReport.resumen));
    if (datos.resourcesReport && datos.resourcesReport.resumen) wrap.appendChild(_renderCard('Resources Report', datos.resourcesReport.resumen));
    if (datos.globalsReport && datos.globalsReport.resumen) wrap.appendChild(_renderCard('Globals Report', datos.globalsReport.resumen));
    
    return wrap;
  }

  function renderExplorerCSS(datos) {
    if (!datos || !datos.cssAudit || !datos.cssAudit.disponible) return mensajeNoDisponible('No hay datos CSS disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen CSS', datos.cssAudit.resumen));
    
    if (datos.cssAudit.selectores && datos.cssAudit.selectores.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.cssAudit.selectores, sel => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.innerHTML = `<strong>${sel.selector}</strong> <br/> Especificidad: ${sel.especificidad.join(',')} | Decls aprox: ${sel.declaraciones_aprox}`;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Selectores', datos.cssAudit.selectores.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.cssAudit));
    wrap.appendChild(seccionColapsable('Datos CSS Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerFuentes(datos) {
    if (!datos || !datos.fontsReport) return mensajeNoDisponible('No hay datos de Fuentes disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Fuentes', datos.fontsReport.resumen));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.fontsReport));
    wrap.appendChild(seccionColapsable('Datos Fuentes Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerSVG(datos) {
    if (!datos || !datos.svgReport) return mensajeNoDisponible('No hay datos SVG disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen SVG', datos.svgReport.resumen));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.svgReport));
    wrap.appendChild(seccionColapsable('Datos SVG Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerRecursos(datos) {
    if (!datos || !datos.resourcesReport) return mensajeNoDisponible('No hay datos de Recursos disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Recursos', datos.resourcesReport.resumen));
    
    if (datos.resourcesReport.imagenes && datos.resourcesReport.imagenes.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.resourcesReport.imagenes, img => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.textContent = img.url;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Imágenes', datos.resourcesReport.imagenes.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.resourcesReport));
    wrap.appendChild(seccionColapsable('Datos Recursos Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerStorage(datos) {
    if (!datos || !datos.storageReport) return mensajeNoDisponible('No hay datos de Storage disponibles.');
    const wrap = document.createElement('div');
    
    if (datos.storageReport.localStorage) wrap.appendChild(_renderCard('Local Storage', datos.storageReport.localStorage));
    if (datos.storageReport.sessionStorage) wrap.appendChild(_renderCard('Session Storage', datos.storageReport.sessionStorage));
    if (datos.storageReport.cookies) wrap.appendChild(_renderCard('Cookies', datos.storageReport.cookies));
    if (datos.storageReport.indexedDB) wrap.appendChild(_renderCard('IndexedDB', datos.storageReport.indexedDB));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.storageReport));
    wrap.appendChild(seccionColapsable('Datos Storage Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerGlobals(datos) {
    if (!datos || !datos.globalsReport) return mensajeNoDisponible('No hay datos de Globals disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Globals', datos.globalsReport.resumen));
    
    if (datos.globalsReport.globals && datos.globalsReport.globals.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.globalsReport.globals, g => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.innerHTML = `<strong>${g.nombre}</strong> <span style="color:#666;">(${g.tipo})</span>`;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Globals', datos.globalsReport.globals.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.globalsReport));
    wrap.appendChild(seccionColapsable('Datos Globals Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function mensajeNoDisponible(texto) {
    const div = document.createElement('div');
    div.style.padding = '20px';
    div.style.color = '#888';
    div.style.textAlign = 'center';
    div.textContent = texto || 'Esta información no está disponible.';
    return div;
  }
  
  
  
  
  
  
  

  function crearListaLazy(items, renderFn) {
    const contenedor = document.createElement('div');
    contenedor.style.display = 'flex';
    contenedor.style.flexDirection = 'column';
    contenedor.style.gap = '4px';
    items.slice(0, 100).forEach(item => contenedor.appendChild(renderFn(item)));
    if (items.length > 100) {
      const mas = document.createElement('div');
      mas.textContent = `...y ${items.length - 100} más`;
      mas.style.fontSize = '11px';
      mas.style.color = '#888';
      contenedor.appendChild(mas);
    }
    return { contenedor };
  }

  function seccionColapsable(title, count, body, open) {
    const details = document.createElement('details');
    if (open) details.open = true;
    const summary = document.createElement('summary');
    summary.style.cursor = 'pointer';
    summary.style.fontWeight = 'bold';
    summary.style.marginBottom = '8px';
    summary.textContent = `${title} (${count})`;
    details.appendChild(summary);
    details.appendChild(body);
    return details;
  }

  let picking = false;
  let highlightBox = null;
  let highlightLabel = null; // RONDA 17: etiqueta flotante del inspector visual (tag/clases/tamaño en vivo)
  let panelHost = null;
  let shadowRoot = null;

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'activar-selector') { activarSelector(); if (sendResponse) sendResponse({ ok: true }); return; }
    if (msg.action === 'desactivar-selector') { desactivarSelector(); if (sendResponse) sendResponse({ ok: true }); return; }
    if (msg.action === 'estado-selector') { if (sendResponse) sendResponse({ picking }); return; }
    if (msg.action === 'mostrar-panel-api') { mostrarPanelAPI(); if (sendResponse) sendResponse({ ok: true }); return; }
    if (msg.action === 'mostrar-panel-analisis') { mostrarPanelAnalisis(); if (sendResponse) sendResponse({ ok: true }); return; }
    if (msg.action === 'mostrar-panel-workspace') { mostrarPanelWorkspace(); if (sendResponse) sendResponse({ ok: true }); return; }
  });

  window.addEventListener('message', (e) => {
    if (e.data && e.data.action === 'cde-open-workspace') mostrarPanelWorkspace();
    if (e.data && e.data.action === 'cde-open-api') mostrarPanelAPI();
    if (e.data && e.data.action === 'cde-open-analysis') mostrarPanelAnalisis();
  });

  // Atajo de teclado: presionar Ctrl o Alt activa el selector (sin
  // combinarse con otra tecla, y no si se está escribiendo en un campo).
  document.addEventListener('keydown', onAtajoActivarSelector, true);

  function onAtajoActivarSelector(e) {
    if (picking) return;
    if (e.key !== 'Control' && e.key !== 'Alt') return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;
    e.preventDefault();
    activarSelector();
  }

  let targetsEventos = new Set();
  let _selectorObserver = null;
  let indicadorFlotante = null;

  function registrarEventosSelector() {
    targetsEventos.clear();
    const targets = [window, document, document.documentElement, document.body];
    
    document.querySelectorAll('iframe').forEach(iframe => {
      try {
        if (iframe.contentWindow) targets.push(iframe.contentWindow);
        if (iframe.contentDocument) {
          targets.push(iframe.contentDocument);
          if (iframe.contentDocument.documentElement) targets.push(iframe.contentDocument.documentElement);
          if (iframe.contentDocument.body) targets.push(iframe.contentDocument.body);
        }
      } catch (e) { /* ignore cross-origin */ }
    });
    
    for (const t of targets) {
      if (!t) continue;
      try {
        t.addEventListener('mousemove', onMouseMove, true);
        t.addEventListener('click', onClick, true);
        t.addEventListener('keydown', onKeyDown, true);
        targetsEventos.add(t);
      } catch (e) {
        continue;
      }
      
      try {
        let st = t.style;
        if (!st && t.documentElement) st = t.documentElement.style;
        if (!st && t.body) st = t.body.style;
        if (st && st.cursor !== 'crosshair') {
          t._cdeOldCursor = st.cursor;
          st.setProperty('cursor', 'crosshair', 'important');
        }
      } catch (e) { /* ignore */ }
    }

    if (!_selectorObserver && document.documentElement) {
      _selectorObserver = new MutationObserver((mutations) => {
        if (!picking) return;
        let newRoots = [];
        for (const m of mutations) {
          if (!m.addedNodes) continue;
          for (const nodo of m.addedNodes) {
            if (nodo.tagName === 'IFRAME') newRoots.push(nodo);
          }
        }
        newRoots.forEach(root => {
           let r = root;
           if (r.tagName === 'IFRAME') {
             try { if (r.contentWindow) r = r.contentWindow; } catch(e) { return; }
           }
           if (r && !targetsEventos.has(r)) {
             try {
               r.addEventListener('mousemove', onMouseMove, true);
               r.addEventListener('click', onClick, true);
               r.addEventListener('keydown', onKeyDown, true);
               targetsEventos.add(r);
             } catch (e) {
               return; // cross-origin
             }
             try {
                if (r.style) {
                   r._cdeOldCursor = r.style.cursor;
                   r.style.setProperty('cursor', 'crosshair', 'important');
                }
             } catch(e) { /* ignore */ }
           }
        });
      });
      _selectorObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  function eliminarEventosSelector() {
    for (const t of targetsEventos) {
      if (!t) continue;
      try {
        t.removeEventListener('mousemove', onMouseMove, true);
        t.removeEventListener('click', onClick, true);
        t.removeEventListener('keydown', onKeyDown, true);
      } catch (e) { /* ignore */ }
      try {
        let st = t.style;
        if (!st && t.documentElement) st = t.documentElement.style;
        if (!st && t.body) st = t.body.style;
        if (st && t._cdeOldCursor !== undefined) {
          st.cursor = t._cdeOldCursor;
          delete t._cdeOldCursor;
        }
      } catch (e) { /* ignore */ }
    }
    targetsEventos.clear();
    if (_selectorObserver) {
      _selectorObserver.disconnect();
      _selectorObserver = null;
    }
  }

  function activarSelector() {
    if (picking) return;
    picking = true;
    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();

    if (!highlightBox) {
      highlightBox = document.createElement('div');
      highlightBox.id = 'cde-highlight-box';
      document.body.appendChild(highlightBox);
    }
    highlightBox.style.display = 'block';

    if (!highlightLabel) {
      highlightLabel = document.createElement('div');
      highlightLabel.id = 'cde-highlight-label';
      document.body.appendChild(highlightLabel);
    }
    highlightLabel.style.display = 'block';

    const btnFlotante = document.getElementById('cde-main-flotante');
    if (btnFlotante) btnFlotante.style.display = 'none';

    if (!indicadorFlotante) {
      indicadorFlotante = document.createElement('div');
      indicadorFlotante.id = 'cde-indicador-flotante';
      indicadorFlotante.innerHTML = '🔍 Seleccionando...<br><span style="font-size:10px">Pulsa ESC para cancelar</span>';
      indicadorFlotante.style.cssText = 'position:fixed;bottom:16px;right:16px;background:#2563eb;color:#fff;padding:8px 12px;border-radius:8px;font-family:sans-serif;font-size:12px;z-index:999999999;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);text-align:center;cursor:pointer;';
      indicadorFlotante.addEventListener('click', () => desactivarSelector());
      document.body.appendChild(indicadorFlotante);
    }
    indicadorFlotante.style.display = 'block';

    registrarEventosSelector();
    
    if (panelHost) {
      panelHost.dispatchEvent(new CustomEvent('cde-selector-changed'));
    }
  }

  function desactivarSelector() {
    picking = false;
    if (highlightBox) highlightBox.style.display = 'none';
    if (highlightLabel) highlightLabel.style.display = 'none';
    if (indicadorFlotante) indicadorFlotante.style.display = 'none';
    
    const btnFlotante = document.getElementById('cde-main-flotante');
    if (btnFlotante) btnFlotante.style.display = 'flex';
    
    eliminarEventosSelector();
    
    if (panelHost) {
      panelHost.dispatchEvent(new CustomEvent('cde-selector-changed'));
    }
  }

  function cerrarPanelCompleto() {
    desactivarSelector();
    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();
    if (panelHost) {
      panelHost.remove();
      panelHost = null;
    }
    if (typeof _observerHojas !== 'undefined' && _observerHojas) {
      _observerHojas.disconnect();
      _observerHojas = null;
    }
    if (typeof _selectorObserver !== 'undefined' && _selectorObserver) {
      _selectorObserver.disconnect();
      _selectorObserver = null;
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') desactivarSelector();
  }

  // RONDA 17: arma el texto de la etiqueta flotante del inspector visual:
  // tag, #id, .clases (hasta 3) y el tamaño en vivo del elemento bajo el
  // cursor. Solo lectura — no dispara ningún cálculo pesado (no toca
  // estilosCompletos/datosCompletos, que siguen corriendo únicamente al
  // hacer click, como antes).
  function textoEtiquetaInspector(el, rect) {
    let texto = el.tagName ? el.tagName.toLowerCase() : '(nodo)';
    if (el.id) texto += '#' + el.id;
    if (el.classList && el.classList.length) {
      const clases = Array.from(el.classList).slice(0, 3).join('.');
      texto += '.' + clases;
      if (el.classList.length > 3) texto += `…(+${el.classList.length - 3})`;
    }
    texto += `  ${Math.round(rect.width)}×${Math.round(rect.height)}`;
    return texto;
  }

  function posicionarEtiquetaInspector(rect) {
    if (!highlightLabel) return;
    const margen = 6;
    const alturaAprox = 22;
    // Por defecto, la etiqueta va pegada arriba del elemento resaltado;
    // si no entra (elemento pegado al borde superior de la ventana), se
    // ubica debajo, para que nunca quede cortada ni fuera de pantalla.
    let top = rect.top - alturaAprox - margen;
    if (top < 0) top = Math.min(rect.bottom + margen, window.innerHeight - alturaAprox);
    let left = Math.max(0, Math.min(rect.left, window.innerWidth - 8));
    highlightLabel.style.top = top + 'px';
    highlightLabel.style.left = left + 'px';
  }

  function getDeepElementFromPoint(doc, x, y) {
    let el;
    try {
      el = doc.elementFromPoint(x, y);
    } catch (err) {
      return null;
    }
    if (!el) return null;
    
    let limit = 10;
    while (el && limit-- > 0) {
      if (el.shadowRoot) {
        try {
          const shadowEl = el.shadowRoot.elementFromPoint(x, y);
          if (shadowEl && shadowEl !== el) {
            el = shadowEl;
            continue;
          }
        } catch (err) { break; }
      }
      break;
    }
    return el;
  }

  function onMouseMove(e) {
    const doc = (e.view && e.view.document) || document;
    let el = getDeepElementFromPoint(doc, e.clientX, e.clientY);
    if (!el) return;
    if (el === panelHost || (panelHost && panelHost.contains(el))) {
      return; // Ignore mouse movements over the panel
    }
    if (el.id === 'cde-highlight-box' || el.id === 'cde-highlight-label' || el.id === 'cde-indicador-flotante') return;
    
    // Si el evento viene de un iframe, e.clientX/Y son relativos al iframe,
    // pero el rectángulo también lo será, así que para highlightBox (que está en window top)
    // habrá que compensar el offset del iframe si queremos que el recuadro se vea bien.
    // Como es complejo y no fue estrictamente pedido un recuadro perfecto *dentro* del iframe,
    // usaremos la posición simple por ahora, o intentaremos compensar:
    let offsetX = 0;
    let offsetY = 0;
    if (doc !== document) {
      // Find the iframe element in the top document
      const iframes = document.querySelectorAll('iframe');
      for (let ifr of Array.from(iframes)) {
        try {
          if (ifr.contentDocument === doc) {
            const ifrRect = ifr.getBoundingClientRect();
            if (ifrRect) {
               offsetX = ifrRect.left || 0;
               offsetY = ifrRect.top || 0;
            }
            break;
          }
        } catch(e) { /* ignore */ }
      }
    }

    let rect = null;
    try {
      rect = el.getBoundingClientRect();
    } catch(err) { /* ignore */ }
    if (!rect) return;
    
    highlightBox.style.top = (rect.top + offsetY) + 'px';
    highlightBox.style.left = (rect.left + offsetX) + 'px';
    highlightBox.style.width = rect.width + 'px';
    highlightBox.style.height = rect.height + 'px';

    if (highlightLabel) {
      highlightLabel.textContent = textoEtiquetaInspector(el, rect);
      // posicionarEtiquetaInspector expects rect relative to top window
      const topRect = {
        top: rect.top + offsetY,
        left: rect.left + offsetX,
        bottom: rect.bottom + offsetY,
        right: rect.right + offsetX,
        width: rect.width,
        height: rect.height
      };
      posicionarEtiquetaInspector(topRect);
    }
  }

  function onClick(e) {
    const doc = (e.view && e.view.document) || document;
    let el = getDeepElementFromPoint(doc, e.clientX, e.clientY);
    
    // Si el clic es dentro del panel, ignorar completamente (permitir el clic normal)
    if (el === panelHost || (panelHost && panelHost.contains(el))) {
      return; 
    }
    
    // Si el clic es fuera del panel, lo interceptamos
    e.preventDefault();
    e.stopPropagation();
    
    desactivarSelector();
    if (el && el.id !== 'cde-indicador-flotante') analizarElemento(el);
  }

  // ---------- HELPERS DE COLOR ----------

  function colorToHex(colorStr) {
    if (!colorStr) return null;
    if (colorStr === 'rgba(0, 0, 0, 0)' || colorStr === 'transparent') return 'transparent';
    const match = colorStr.match(/rgba?\(([^)]+)\)/);
    if (!match) return colorStr;
    const parts = match[1].split(',').map(p => parseFloat(p.trim()));
    const [r, g, b, a] = parts;
    const toHex = (n) => Math.round(n).toString(16).padStart(2, '0');
    let hex = '#' + toHex(r) + toHex(g) + toHex(b);
    if (a !== undefined && a < 1) hex += toHex(a * 255);
    return hex.toUpperCase();
  }

  // ---------- SEGURIDAD (evitar XSS con contenido de la página inspeccionada) ----------
  // El texto/CSS que leemos viene de una página que no controlamos, así que
  // nunca debe insertarse con innerHTML sin escapar antes.

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  // Antes de mostrar un SVG ajeno en el preview, le quitamos <script> y
  // cualquier atributo on* (onload, onerror...) que pudiera ejecutar código.
  function sanitizarSVG(svgEl) {
    const clon = svgEl.cloneNode(true);
    clon.querySelectorAll('script').forEach(n => n.remove());
    const recorrer = (nodo) => {
      if (nodo.attributes) {
        Array.from(nodo.attributes).forEach(attr => {
          if (/^on/i.test(attr.name) || /javascript:/i.test(attr.value)) {
            nodo.removeAttribute(attr.name);
          }
        });
      }
      Array.from(nodo.children || []).forEach(recorrer);
    };
    recorrer(clon);
    return clon.outerHTML;
  }

  // ---------- LECTURA REAL DE HOJAS DE ESTILO ----------
  // Todo esto lee las reglas CSS reales del sitio (sin permisos nuevos),
  // por eso resuelve las clases utilitarias, variables y @font-face
  // exactamente como las escribió el sitio, en vez de "adivinar" valores.

  const PSEUDOS_ESTADO = [':hover', ':focus', ':focus-visible', ':focus-within', ':active', ':disabled'];

  function quitarPseudos(selector) {
    let s = selector;
    PSEUDOS_ESTADO.forEach(p => { s = s.split(p).join(''); });
    return s.trim();
  }

  function detectarEstado(selector) {
    return PSEUDOS_ESTADO.find(p => selector.includes(p)) || null;
  }

  // Recorre todas las hojas de estilo accesibles (mismo origen o con CORS),
  // "aplanando" @media/@supports, y devuelve una lista plana de reglas
  // { regla, media } donde `regla` es un CSSStyleRule o CSSFontFaceRule.
  function leerHojasDeEstiloSinCache() {
    const salida = [];
    let bloqueadas = 0;
    for (const hoja of Array.from(document.styleSheets)) {
      let reglas;
      try { reglas = hoja.cssRules; } catch (e) { bloqueadas++; continue; }
      if (!reglas) continue;
      recorrer(reglas, null);
    }
    
    if (window._CDERecoveryDatos && window._CDERecoveryDatos.recoveredRules) {
      recorrer(window._CDERecoveryDatos.recoveredRules, null);
      bloqueadas = window._CDERecoveryDatos.stats.imposibles;
    }

    function recorrer(lista, media) {
      for (const regla of Array.from(lista)) {
        if (regla.cssRules && regla.conditionText) {
          // @media, @supports, @container...
          recorrer(regla.cssRules, media ? `${media} and ${regla.conditionText}` : regla.conditionText);
        } else if (regla.type === CSSRule.STYLE_RULE || (regla.type === CSSRule.FONT_FACE_RULE)) {
          salida.push({ regla, media });
        }
      }
    }
    return { reglas: salida, bloqueadas };
  }

  // ---------- CACHE DE HOJAS DE ESTILO ----------
  // leerHojasDeEstiloSinCache() es costosa en sitios con mucho CSS (recorre
  // TODAS las reglas de TODAS las hojas). Antes se repetía en cada click.
  // Ahora se cachea y solo se invalida si el sitio agrega/quita <style> o
  // <link rel="stylesheet"> mientras la extensión está activa.
  let _cacheHojas = null;
  let _observerHojas = null;

  function invalidarCacheHojas() {
    _cacheHojas = null;
  }

  function esNodoDeHojaDeEstilo(nodo) {
    if (!nodo || nodo.nodeType !== 1) return false;
    const tag = nodo.tagName;
    return tag === 'STYLE' || (tag === 'LINK' && (nodo.getAttribute('rel') || '').includes('stylesheet'));
  }

  function asegurarObserverHojas() {
    if (_observerHojas || !document.documentElement) return;
    _observerHojas = new MutationObserver((mutaciones) => {
      for (const m of mutaciones) {
        for (const nodo of m.addedNodes) { if (esNodoDeHojaDeEstilo(nodo)) { invalidarCacheHojas(); return; } }
        for (const nodo of m.removedNodes) { if (esNodoDeHojaDeEstilo(nodo)) { invalidarCacheHojas(); return; } }
      }
    });
    _observerHojas.observe(document.documentElement, { childList: true, subtree: true });
  }

  // Punto de entrada que reemplaza a leerHojasDeEstilo() en el resto del código.
  function leerHojasDeEstilo() {
    asegurarObserverHojas();
    if (_cacheHojas) return _cacheHojas;
    _cacheHojas = leerHojasDeEstiloSinCache();
    return _cacheHojas;
  }

  // Reglas de estilo (no @font-face) que afectan al elemento, separando
  // estado normal, estados interactivos (:hover, :focus...) y si vienen
  // dentro de un @media (para detectar breakpoints responsive).
  function reglasQueAplican(el, todasLasReglas) {
    const normales = [];
    const conEstado = [];
    const responsive = [];
    for (const { regla, media } of todasLasReglas) {
      if (regla.type !== CSSRule.STYLE_RULE) continue;
      const partes = regla.selectorText.split(',').map(p => p.trim());
      for (const parte of partes) {
        const estado = detectarEstado(parte);
        const base = estado ? quitarPseudos(parte) : parte;
        if (!base) continue;
        let matchea;
        try { matchea = el.matches(base); } catch (e) { continue; }
        if (!matchea) continue;
        const item = { selector: parte, cssText: reglaSoloDeclaraciones(regla), media };
        if (media) responsive.push(item);
        else if (estado) conEstado.push({ ...item, estado });
        else normales.push(item);
      }
    }
    return { normales, conEstado, responsive };
  }

  // Texto legible de una regla: solo las declaraciones (sin repetir el selector).
  function reglaSoloDeclaraciones(regla) {
    return regla.style.cssText;
  }

  // Todas las custom properties (--variable) definidas en el sitio,
  // resueltas al valor final que "ve" este elemento en concreto.
  function obtenerVariablesCSS(el, todasLasReglas) {
    const nombres = new Set();
    for (const { regla } of todasLasReglas) {
      if (regla.type !== CSSRule.STYLE_RULE) continue;
      for (const prop of Array.from(regla.style)) {
        if (prop.startsWith('--')) nombres.add(prop);
      }
    }
    const cs = getComputedStyle(el);
    const variables = {};
    nombres.forEach(n => {
      const valor = cs.getPropertyValue(n).trim();
      if (valor) variables[n] = valor;
    });
    return variables;
  }

  // Busca @font-face que coincida con el font-family calculado del elemento,
  // y devuelve la familia, peso, estilo y URLs (.woff2, etc.) declaradas.
  function obtenerFontFace(fontFamilyCss, todasLasReglas) {
    const primerNombre = fontFamilyCss.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
    const resultados = [];
    for (const { regla } of todasLasReglas) {
      if (regla.type !== CSSRule.FONT_FACE_RULE) continue;
      const familia = (regla.style.getPropertyValue('font-family') || '').replace(/^["']|["']$/g, '').toLowerCase();
      if (familia !== primerNombre) continue;
      resultados.push({
        'font-family': regla.style.getPropertyValue('font-family'),
        'font-weight': regla.style.getPropertyValue('font-weight') || 'normal',
        'font-style': regla.style.getPropertyValue('font-style') || 'normal',
        'src': regla.style.getPropertyValue('src'),
      });
    }
    return resultados;
  }

  // Clases utilitarias del elemento (.flex, .gap-medium, etc.) con su
  // definición CSS real, tal como está en la hoja de estilos del sitio.
  function clasesUtilitarias(el, todasLasReglas) {
    if (!el.className || typeof el.className !== 'string') return [];
    const clases = el.className.trim().split(/\s+/).filter(Boolean);
    const encontradas = [];
    for (const clase of clases) {
      const selectorClase = '.' + clase.replace(/[^a-zA-Z0-9_-]/g, m => '\\' + m);
      for (const { regla, media } of todasLasReglas) {
        if (regla.type !== CSSRule.STYLE_RULE) continue;
        if (!regla.selectorText.split(',').map(s => s.trim()).includes(selectorClase)) continue;
        encontradas.push({ clase, selector: regla.selectorText, css: reglaSoloDeclaraciones(regla), media });
      }
    }
    return encontradas;
  }

  // ---------- ÁRBOL DOM COMPLETO (hijos, Shadow DOM, iframes) ----------
  // Todo esto es bajo demanda (no se ejecuta en cada clic) porque recorrer
  // un componente grande + recalcular estilos por cada nodo tiene costo real.

  function extraerUrlsDeCSS(valorCss) {
    const urls = [];
    const regex = /url\((['"]?)([^'")]+)\1\)/g;
    let m;
    while ((m = regex.exec(valorCss || '')) !== null) urls.push(m[2]);
    return urls;
  }

  // Absolutamente todas las propiedades de getComputedStyle() para un
  // elemento puntual (barato: es un solo elemento, no un árbol).
  function estilosCompletos(el) {
    const s = getComputedStyle(el);
    const obj = {};
    for (let i = 0; i < s.length; i++) {
      const prop = s[i];
      obj[prop] = s.getPropertyValue(prop);
    }
    return obj;
  }

  // ::before / ::after con contenido real (Roblox los usa para iconografía
  // decorativa que nunca aparece en el HTML), más ::first-letter/::first-line
  // que afectan tipografía sin agregar contenido nuevo.
  function pseudoElementos(el) {
    const resultado = {};

    ['::before', '::after'].forEach(pseudo => {
      let cs;
      try { cs = getComputedStyle(el, pseudo); } catch (e) { return; }
      if (!cs || !cs.content || cs.content === 'none' || cs.content === '""' || cs.content === 'normal') return;
      resultado[pseudo] = {
        content: cs.content,
        'font-family': cs.fontFamily,
        'font-size': cs.fontSize,
        color: colorToHex(cs.color),
        'background-color': colorToHex(cs.backgroundColor),
        width: cs.width,
        height: cs.height,
        display: cs.display,
        position: cs.position,
      };
    });

    // ::first-letter / ::first-line no tienen "content": son estilos que el
    // navegador aplica automáticamente si el elemento tiene texto propio.
    // Solo vale la pena guardarlos si difieren del estilo base del elemento.
    const tieneTextoPropio = Array.from(el.childNodes)
      .some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (tieneTextoPropio) {
      const base = getComputedStyle(el);
      ['::first-letter', '::first-line'].forEach(pseudo => {
        let cs;
        try { cs = getComputedStyle(el, pseudo); } catch (e) { return; }
        if (!cs) return;
        const difiere = cs.fontSize !== base.fontSize || cs.fontWeight !== base.fontWeight
          || cs.color !== base.color || cs.textTransform !== base.textTransform
          || cs.fontStyle !== base.fontStyle;
        if (!difiere) return;
        resultado[pseudo] = {
          'font-family': cs.fontFamily,
          'font-size': cs.fontSize,
          'font-weight': cs.fontWeight,
          'font-style': cs.fontStyle,
          color: colorToHex(cs.color),
          'text-transform': cs.textTransform,
        };
      });
    }

    return resultado;
  }

  // Subconjunto esencial de estilos por nodo del árbol (a propósito NO es
  // estilosCompletos(): en un árbol de cientos de nodos, volcar las ~300
  // propiedades de cada uno sería lento e infla muchísimo el JSON).
  function estilosEsencialesNodo(el, csPrevio) {
    const s = csPrevio || getComputedStyle(el);
    const estilos = {
      // Box Model
      display: s.display,
      position: s.position,
      width: s.width,
      height: s.height,
      'box-sizing': s.boxSizing,
      padding: s.padding,
      margin: s.margin,
      overflow: s.overflow,
      'aspect-ratio': s.aspectRatio,
      // Flex & Grid Layout
      gap: s.gap,
      'row-gap': s.rowGap,
      'column-gap': s.columnGap,
      'flex-direction': s.flexDirection,
      flex: s.flex,
      'flex-grow': s.flexGrow,
      'flex-shrink': s.flexShrink,
      'flex-basis': s.flexBasis,
      order: s.order,
      // Box Alignment
      'justify-content': s.justifyContent,
      'align-items': s.alignItems,
      'justify-items': s.justifyItems,
      'align-content': s.alignContent,
      'place-content': s.placeContent,
      'place-items': s.placeItems,
      'align-self': s.alignSelf,
      'justify-self': s.justifySelf,
      'place-self': s.placeSelf,
      // Background & Borders
      'background-color': colorToHex(s.backgroundColor),
      'background-image': s.backgroundImage,
      'border-width': s.borderWidth,
      'border-style': s.borderStyle,
      'border-color': colorToHex(s.borderColor),
      'border-radius': s.borderRadius,
      'border-image': s.borderImage,
      outline: s.outline,
      'outline-offset': s.outlineOffset,
      // Contenido
      'object-fit': s.objectFit,
      'object-position': s.objectPosition,
      // Tipografía
      'font-family': s.fontFamily,
      'font-size': s.fontSize,
      'font-weight': s.fontWeight,
      color: colorToHex(s.color),
      'line-height': s.lineHeight,
      'text-shadow': s.textShadow,
      'font-feature-settings': s.fontFeatureSettings,
      'font-variation-settings': s.fontVariationSettings,
      'font-kerning': s.fontKerning,
      'font-optical-sizing': s.fontOpticalSizing,
      'font-synthesis': s.fontSynthesis,
      'text-rendering': s.textRendering,
      'text-decoration': s.textDecoration,
      '-webkit-text-stroke': s.webkitTextStroke,
      '-webkit-text-fill-color': colorToHex(s.webkitTextFillColor),
      'hyphens': s.hyphens,
      'white-space': s.whiteSpace,
      'writing-mode': s.writingMode,
      // Efectos visuales
      opacity: s.opacity,
      transform: s.transform,
      perspective: s.perspective,
      filter: s.filter,
      'backdrop-filter': s.backdropFilter,
      // RONDA 14 (PARTE 1): animación/transición por nodo (además de las
      // reglas de sitio que captura css-advanced.js a nivel documento).
      animation: s.animation,
      transition: s.transition,
      'box-shadow': s.boxShadow,
      'mix-blend-mode': s.mixBlendMode,
      isolation: s.isolation,
      'clip-path': s.clipPath,
      mask: s.mask,
      'mask-image': s.maskImage,
      'mask-size': s.maskSize,
      'mask-position': s.maskPosition,
      'mask-repeat': s.maskRepeat,
    };
    
    // Filtrar valores por defecto para no saturar el JSON
    const valoresPorDefecto = {
      'background-image': 'none',
      'border-image': 'none',
      'text-shadow': 'none',
      transform: 'none',
      perspective: 'none',
      filter: 'none',
      'backdrop-filter': 'none',
      'box-shadow': 'none',
      'mix-blend-mode': 'normal',
      isolation: 'auto',
      'clip-path': 'none',
      mask: 'none',
      'mask-image': 'none',
      'font-feature-settings': 'normal',
      'font-variation-settings': 'normal',
      '-webkit-text-stroke': '0px rgb(0, 0, 0)',
    };

    for(const [prop, valorDefecto] of Object.entries(valoresPorDefecto)) {
        if(estilos[prop] === valorDefecto) {
            estilos[prop] = null;
        }
    }

    return estilos;
  }

  const LIMITE_NODOS_ARBOL = 600;
  const PROFUNDIDAD_MAXIMA_ARBOL = 30;

  // Tags que nunca aportan nada visual y solo consumen presupuesto de nodos.
  const TAGS_EXCLUIDOS_ARBOL = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'NOSCRIPT', 'TEMPLATE']);

  function esNodoVisible(cs) {
    if (!cs) return true;
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  // Bounding box ampliado: geometría real (rect), tamaño de layout (offset),
  // área visible (client) y contenido con scroll (scroll*). Necesario para
  // reconstruir con precisión contenedores con overflow o scroll interno.
  function rectCompleto(el) {
    let r = { width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 };
    if (el && el.getBoundingClientRect) {
      try { r = el.getBoundingClientRect(); } catch (e) { /* ignore */ }
    }
    return {
      w: +(r.width || 0).toFixed(1),
      h: +(r.height || 0).toFixed(1),
      top: +(r.top || 0).toFixed(1),
      left: +(r.left || 0).toFixed(1),
      offsetWidth: el.offsetWidth ?? null,
      offsetHeight: el.offsetHeight ?? null,
      clientWidth: el.clientWidth ?? null,
      clientHeight: el.clientHeight ?? null,
      scrollWidth: el.scrollWidth ?? null,
      scrollHeight: el.scrollHeight ?? null,
      scrollTop: el.scrollTop ?? null,
      scrollLeft: el.scrollLeft ?? null,
    };
  }

  const TAGS_FOCUSABLES_NATIVOS = new Set(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY', 'AUDIO', 'VIDEO']);

  // Datos de accesibilidad: útiles para exportaciones interactivas futuras
  // y para entender por qué un elemento reacciona (o no) a foco/click.
  function atributosAccesibilidad(el, csPrevio) {
    const s = csPrevio || getComputedStyle(el);
    const aria = {};
    if (el.attributes) {
      Array.from(el.attributes).forEach(attr => {
        if (attr.name.startsWith('aria-')) aria[attr.name] = attr.value;
      });
    }
    const tabindexAttr = (el.hasAttribute && el.hasAttribute('tabindex')) ? el.getAttribute('tabindex') : null;
    const focusable = tabindexAttr !== null
      ? parseInt(tabindexAttr, 10) >= 0
      : (TAGS_FOCUSABLES_NATIVOS.has(el.tagName) && !el.disabled);
    return {
      role: (el.getAttribute && el.getAttribute('role')) || null,
      aria,
      tabindex: tabindexAttr,
      focusable,
      'pointer-events': s.pointerEvents,
      cursor: s.cursor,
    };
  }

  // Detección (NO descarga) de recursos visuales usados por un nodo, más
  // allá de background-image: mask-image, border-image, list-style-image,
  // content:url(), cursor:url(), filter:url(), clip-path:url() y SVG embebido.
  function recursosDeNodo(el, csPrevio) {
    const s = csPrevio || getComputedStyle(el);
    const recursos = [];
    const propiedadesConUrl = [
      ['background-image', s.backgroundImage],
      ['mask-image', s.maskImage || s.webkitMaskImage],
      ['border-image', s.borderImageSource],
      ['list-style-image', s.listStyleImage],
      ['content', s.content],
      ['cursor', s.cursor],
      ['filter', s.filter],
      ['clip-path', s.clipPath],
    ];
    propiedadesConUrl.forEach(([tipo, valor]) => {
      if (!valor || valor === 'none' || valor === 'normal') return;
      extraerUrlsDeCSS(valor).forEach(url => recursos.push({ tipo, url }));
    });
    if (el && el.tagName === 'IMG' && el.src) recursos.push({ tipo: 'img', url: el.src });
    // RONDA 6 (PARTE 2A): SVG Avanzado - Detectar recursos dentro de <image>.
    if (el && el.tagName === 'image' && el.ownerSVGElement) {
      const href = el.getAttribute('href') || el.getAttribute('xlink:href');
      if (href) {
        recursos.push({ tipo: 'img', url: href });
      }
    }
    if (el && el.tagName === 'SVG') recursos.push({ tipo: 'svg-embebido', viewBox: el.getAttribute('viewBox') || null });
    return recursos;
  }

  // Motivo legible por el que un iframe no pudo abrirse (cross-origin,
  // sandbox, u otra política). No dejamos el nodo vacío sin explicación.
  function motivoIframeBloqueado(el) {
    const src = el.src || '';
    let mismoOrigen;
    try { mismoOrigen = !src || new URL(src, location.href).origin === location.origin; } catch (e) { mismoOrigen = false; }
    if (!mismoOrigen) return 'Cross-Origin (Same-Origin Policy): el iframe carga un dominio distinto al de esta página, y el navegador bloquea el acceso a su DOM.';
    if (el.hasAttribute('sandbox')) return 'Atributo sandbox presente: restringe el acceso al documento incluso siendo del mismo origen.';
    return 'No se pudo acceder al contentDocument por una razón no identificada (posible política de seguridad adicional del sitio).';
  }

  // Favicon del sitio (nivel documento, se calcula una sola vez por captura,
  // no por nodo).
  function detectarFavicon() {
    const link = document.querySelector('link[rel~="icon"]') || document.querySelector('link[rel="shortcut icon"]');
    try {
      return link ? new URL(link.getAttribute('href'), location.href).href : new URL('/favicon.ico', location.href).href;
    } catch (e) {
      return null;
    }
  }

  // Recorre el elemento y todos sus descendientes (incluyendo Shadow DOM
  // abierto e iframes same-origin), con límites de nodos/profundidad para
  // no colgar la pestaña si se elige un contenedor gigante por error.
  //
  // opciones:
  //   limiteNodos        (default 600)
  //   profundidadMaxima  (default 30)
  //   soloVisibles       (default true) — omite display:none / visibility:hidden
  //   visibilidadEstricta (default false) — Ronda 3: si es true, el filtro de
  //     soloVisibles usa además la detección avanzada (opacity:0, tamaño 0x0,
  //     clip-path colapsado, scale(0)...). Queda en false por defecto para no
  //     cambiar qué nodos entraban al árbol antes de esta ronda; el detalle
  //     de visibilidad avanzada se calcula y adjunta SIEMPRE por nodo
  //     (item.visibilidad_avanzada), se use o no para filtrar.
  //
  // contexto (nuevo en Ronda 3, opcional): instancia de
  // window.CDEInfra.crearExtractionContext(). Si no se pasa una, se crea una
  // internamente — los llamados existentes (renderArbolCompleto) no necesitan
  // cambiar para seguir funcionando igual que antes.
  function capturarArbol(elRaiz, opcionesUsuario = {}, contextoExterno = null) {
    const opciones = {
      limiteNodos: opcionesUsuario.limiteNodos || LIMITE_NODOS_ARBOL,
      profundidadMaxima: opcionesUsuario.profundidadMaxima || PROFUNDIDAD_MAXIMA_ARBOL,
      soloVisibles: opcionesUsuario.soloVisibles !== false,
      visibilidadEstricta: opcionesUsuario.visibilidadEstricta === true,
    };

    const infra = window.CDEInfra || null;
    const contexto = contextoExterno || (infra ? infra.crearExtractionContext() : null);

    let contador = 0;
    let truncado = false;
    const shadowRootsEncontrados = [];
    const iframesEncontrados = [];
    const imagenesEncontradas = [];

    function visitar(el, profundidad, parentId, indiceHermano) {
      if (!el || !el.tagName) return null;
      if (truncado) return null;
      if (TAGS_EXCLUIDOS_ARBOL.has(el.tagName)) return null;

      const csCompleto = contexto ? contexto.getComputedCacheado(el) : getComputedStyle(el);

      const visibilidadAvanzada = infra ? infra.esVisibleAvanzado(el, csCompleto) : null;
      const pasaFiltroVisibilidad = !opciones.soloVisibles
        ? true
        : (opciones.visibilidadEstricta && visibilidadAvanzada ? visibilidadAvanzada.visible : esNodoVisible(csCompleto));
      if (!pasaFiltroVisibilidad) return null;

      if (contador >= opciones.limiteNodos || profundidad > opciones.profundidadMaxima) {
        truncado = true;
        return null;
      }
      contador++;
      if (contexto) contexto.incrementarStat('nodosProcesados');

      const atributos = {};
      const estadoVivo = {};

      // Captura todos los atributos, incluyendo data-* y personalizados
      if(el.attributes) {
        Array.from(el.attributes).forEach(attr => {
            atributos[attr.name] = attr.value;
        });
      }
      
      // Captura de estado vivo
      const tag = el.tagName.toLowerCase();
      if (tag === 'input') {
        const type = el.type.toLowerCase();
        if (type === 'checkbox' || type === 'radio') {
          estadoVivo.checked = el.checked;
        } else {
          estadoVivo.value = el.value;
        }
      } else if (tag === 'textarea' || tag === 'select') {
        estadoVivo.value = el.value;
      } else if (tag === 'option') {
        estadoVivo.selected = el.selected;
      } else if (tag === 'progress' || tag === 'meter') {
        estadoVivo.value = el.value;
      } else if (tag === 'details' || tag === 'dialog') {
        estadoVivo.open = el.open;
      } else if (el.isContentEditable) {
        estadoVivo.innerHTML = el.innerHTML;
      }

      const estilos = estilosEsencialesNodo(el, csCompleto);
      recursosDeNodo(el, csCompleto).forEach(r => imagenesEncontradas.push(r));
      if (infra) infra.detectarRecursoTag(el).forEach(r => imagenesEncontradas.push(r));

      const identidad = infra
        ? infra.asignarIdentidad(el, contexto, { parentId, depth: profundidad, indiceHermano })
        : { id: null, parentId, depth: profundidad, indiceHermano, path: null };

      const item = {
        tag: el.tagName.toLowerCase(),
        id: el.id || null,
        clases: (el.className && typeof el.className === 'string') ? el.className.trim() : null,
        atributos,
        estado_vivo: Object.keys(estadoVivo).length > 0 ? estadoVivo : null,
        accesibilidad: atributosAccesibilidad(el, csCompleto),
        texto_propio: Array.from(el.childNodes)
          .filter(n => n.nodeType === 3)
          .map(n => n.textContent.trim()).filter(Boolean).join(' ') || null,
        rect: rectCompleto(el),
        estilos,
        identidad,
        bounding_avanzado: infra ? infra.boundingAvanzado(el, contexto) : null,
        visibilidad_avanzada: visibilidadAvanzada,
        hijos: [],
      };

      const shadowRootReal = (contexto && contexto.hooks) ? contexto.hooks.resolverShadowRoot(el) : (el.shadowRoot || null);
      if (shadowRootReal) {
        shadowRootsEncontrados.push(item.tag + (item.id ? '#' + item.id : item.clases ? '.' + item.clases.split(' ')[0] : ''));
        item.shadow_dom = Array.from(shadowRootReal.children)
          .map((h, i) => visitar(h, profundidad + 1, identidad.id, i)).filter(Boolean);
      }

      if (el.tagName === 'IFRAME') {
        let accesible;
        try { accesible = !!el.contentDocument; } catch (e) { accesible = false; }
        const motivo = accesible ? null : motivoIframeBloqueado(el);
        iframesEncontrados.push({ src: el.src || null, accesible, motivo });
        item.iframe = { accesible, src: el.src || null, motivo };
        if (accesible && el.contentDocument.body) {
          const capturado = visitar(el.contentDocument.body, profundidad + 1, identidad.id, 0);
          if (capturado) item.hijos.push(capturado);
        }
      } else {
        // Para elementos contenteditable, no recorremos los hijos para evitar duplicar el contenido
        if (!el.isContentEditable) {
            Array.from(el.children).forEach((hijo, i) => {
                const capturado = visitar(hijo, profundidad + 1, identidad.id, i);
                if (capturado) item.hijos.push(capturado);
            });
        }
      }

      return item;
    }

    const arbol = visitar(elRaiz, 0, null, 0);

    const recursosPorTipo = {};
    imagenesEncontradas.forEach(r => { recursosPorTipo[r.tipo] = (recursosPorTipo[r.tipo] || 0) + 1; });

    const favicon = detectarFavicon();

    const recursosClasificados = infra
      ? infra.clasificarListaRecursos(
          favicon ? [...imagenesEncontradas, { tipo: 'favicon', url: favicon }] : imagenesEncontradas,
          contexto
        )
      : null;

    return {
      arbol,
      resumen: {
        nodos_capturados: contador,
        truncado,
        limite_nodos: opciones.limiteNodos,
        profundidad_maxima: opciones.profundidadMaxima,
        solo_visibles: opciones.soloVisibles,
        visibilidad_estricta: opciones.visibilidadEstricta,
        shadow_roots_encontrados: shadowRootsEncontrados,
        iframes_encontrados: iframesEncontrados,
        imagenes_encontradas: imagenesEncontradas,
        recursos_por_tipo: recursosPorTipo,
        recursos_clasificados: recursosClasificados,
        favicon,
        contexto: contexto ? contexto.resumen() : null,
      },
    };
  }

  // ---------- ANÁLISIS ----------

  function esIcono(el) {
    if (!el || !el.tagName) return false;
    if (el.tagName.toLowerCase() === 'svg') return true;
    const svgs = el.querySelectorAll ? el.querySelectorAll('svg') : [];
    const textoPropio = Array.from(el.childNodes || [])
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent.trim()).join('');
    return svgs.length === 1 && textoPropio.length === 0 && el.children && el.children.length <= 2;
  }

  function esGrupoDeBloques(el) {
    if (!el || !el.children) return false;
    const hijos = el.children.length >= 2 ? Array.from(el.children) : [];
    if (hijos.length < 2) return false;
    const tagPrincipal = hijos[0] && hijos[0].tagName ? hijos[0].tagName : null;
    if (!tagPrincipal) return false;
    return hijos.every(h => h && h.tagName === tagPrincipal);
  }

  function buscarNodoDeTexto(el) {
    if (el.children.length === 0) return el;
    for (const hijo of el.querySelectorAll('span, a, div, b, strong, p')) {
      if (hijo.children.length === 0 && hijo.textContent.trim().length > 0) return hijo;
    }
    return el;
  }

  function datosCompletos(el, contextoExterno = null) {
    if (!el) return { etiqueta: '(nodo-invalido)', texto: '', texto_estilos: {}, bloque_estilos: {} };
    const infra = window.CDEInfra || null;
    const contexto = contextoExterno || (infra ? infra.crearExtractionContext() : null);

    const nodoTexto = buscarNodoDeTexto(el);
    const s = el.nodeType === 1 ? (contexto ? contexto.getComputedCacheado(el) : getComputedStyle(el)) : (contexto ? contexto.getComputedCacheado(el.parentElement || document.body) : getComputedStyle(el.parentElement || document.body));
    const st = contexto ? contexto.getComputedCacheado(nodoTexto) : getComputedStyle(nodoTexto);
    let rect = { width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 };
    if (el && el.getBoundingClientRect) {
      try { rect = el.getBoundingClientRect(); } catch(e) { /* ignore */ }
    }
    const { reglas: todasLasReglas, bloqueadas } = leerHojasDeEstilo();
    if (contexto) contexto.registrarReglasCSS(todasLasReglas);

    // Imagen interna (miniatura, ícono raster, etc.) si existe.
    const imgInterna = el.tagName && el.tagName.toLowerCase() === 'img' ? el : el.querySelector ? el.querySelector('img') : null;
    let imagen_estilos = null;
    if (imgInterna) {
      const si = getComputedStyle(imgInterna);
      let ri = { width: 0, height: 0 };
      if (imgInterna.getBoundingClientRect) {
        try { ri = imgInterna.getBoundingClientRect(); } catch(e) { /* ignore */ }
      }
      imagen_estilos = {
        ancho: ri.width.toFixed(1) + 'px',
        alto: ri.height.toFixed(1) + 'px',
        display: si.display,
        'object-fit': si.objectFit,
        'object-position': si.objectPosition,
        'border-radius': si.borderRadius,
      };
    }

    const tagStr = el && el.tagName ? el.tagName.toLowerCase() : 'div';
    const datos = {
      etiqueta: `<${tagStr}>` + (el && el.className && typeof el.className === 'string' ? '.' + String(el.className).split(' ').join('.') : ''),
      texto: el.textContent.trim(),
      texto_estilos: {
        'font-family': st.fontFamily,
        'font-size': st.fontSize,
        'font-weight': st.fontWeight,
        'font-style': st.fontStyle,
        color: st.color,
        'line-height': st.lineHeight,
        'letter-spacing': st.letterSpacing,
        'text-align': st.textAlign,
        'text-transform': st.textTransform,
        'text-decoration': st.textDecoration,
        'text-shadow': s.textShadow,
        'font-feature-settings': st.fontFeatureSettings,
        'font-variation-settings': st.fontVariationSettings,
        'font-kerning': st.fontKerning,
        'font-optical-sizing': st.fontOpticalSizing,
        'font-synthesis': st.fontSynthesis,
        'text-rendering': st.textRendering,
        '-webkit-text-stroke': s.webkitTextStroke,
        '-webkit-text-fill-color': s.webkitTextFillColor,
        'hyphens': st.hyphens,
        'white-space': st.whiteSpace,
        'writing-mode': st.writingMode,
      },
      bloque_estilos: {
        ancho: rect.width.toFixed(1) + 'px',
        alto: rect.height.toFixed(1) + 'px',
        width: s.width,
        height: s.height,
        'max-width': s.maxWidth,
        'min-width': s.minWidth,
        'box-sizing': s.boxSizing,
        'aspect-ratio': s.aspectRatio,
        padding: s.padding,
        margin: s.margin,
        display: s.display,
        posicion: s.position,
        overflow: s.overflow,
        'overflow-x': s.overflowX,
        'overflow-y': s.overflowY,
        gap: s.gap,
        'row-gap': s.rowGap,
        'column-gap': s.columnGap,
        'flex-direction': s.flexDirection,
        'justify-content': s.justifyContent,
        'align-items': s.alignItems,
        'align-content': s.alignContent,
        'place-content': s.placeContent,
        'place-items': s.placeItems,
        'justify-items': s.justifyItems,
        'align-self': s.alignSelf,
        'justify-self': s.justifySelf,
        'place-self': s.placeSelf,
        order: s.order,
        flex: s.flex,
        'flex-grow': s.flexGrow,
        'flex-shrink': s.flexShrink,
        'flex-basis': s.flexBasis,
        'background-color': s.backgroundColor,
        'background-image': s.backgroundImage,
        'border-color': s.borderColor,
        'border-width': s.borderWidth,
        'border-style': s.borderStyle,
        'border-radius': s.borderRadius,
        'border-image': s.borderImage,
        outline: s.outline,
        'outline-offset': s.outlineOffset,
        'box-shadow': s.boxShadow,
        opacity: s.opacity,
        transform: s.transform,
        perspective: s.perspective,
        filter: s.filter,
        'backdrop-filter': s.backdropFilter,
        'mix-blend-mode': s.mixBlendMode,
        isolation: s.isolation,
        'clip-path': s.clipPath,
        mask: s.mask,
        'mask-image': s.maskImage,
        'mask-size': s.maskSize,
        'mask-position': s.maskPosition,
        'mask-repeat': s.maskRepeat,
      },
      imagen_estilos,
      variables_css: obtenerVariablesCSS(el, todasLasReglas),
      fuente_personalizada: obtenerFontFace(st.fontFamily, todasLasReglas),
      clases_utilitarias: clasesUtilitarias(el, todasLasReglas),
      reglas_estado_responsive: reglasQueAplican(el, todasLasReglas),
      hojas_bloqueadas_por_cors: bloqueadas,
      estilos_completos: estilosCompletos(el),
      pseudo_elementos: pseudoElementos(el),
      imagenes_detectadas: [
        ...extraerUrlsDeCSS(s.backgroundImage).map(url => ({ tipo: 'background-image', url })),
        ...(el && el.tagName && el.tagName.toLowerCase() === 'img' && el.src ? [{ tipo: 'img', url: el.src }] : []),
      ],
    };

    // Post-procesamiento para limpiar y mejorar la legibilidad de los datos
    ['texto_estilos', 'bloque_estilos'].forEach(key => {
      Object.keys(datos[key]).forEach(prop => {
        if (prop.includes('color')) {
          datos[key][`${prop}-hex`] = colorToHex(datos[key][prop]);
        }
      });
    });

    // ---- Ronda 3: infraestructura de extracción (campos aditivos) ----
    // Nada de lo de arriba se modifica; generarCSS() solo lee los campos de
    // siempre, así que sigue funcionando exactamente igual.
    if (infra) {
      datos.identidad = infra.asignarIdentidad(el, contexto, { parentId: null, depth: 0, indiceHermano: 0 });
      datos.bounding_avanzado = infra.boundingAvanzado(el, contexto);
      datos.visibilidad_avanzada = infra.esVisibleAvanzado(el, s);

      const recursosTagPropio = infra.detectarRecursoTag(el);
      datos.recursos_clasificados = infra.clasificarListaRecursos(
        [...datos.imagenes_detectadas, ...recursosTagPropio],
        contexto
      );

      const variablesDocumento = infra.extraerVariablesDocumento(todasLasReglas, contexto);
      datos.variables_documento = variablesDocumento; // base para variables.css (rondas futuras)
      datos.variables_resueltas_elemento = infra.resolverVariablesDeElemento(
        el, Object.keys(variablesDocumento.root), contexto
      );

      datos.fuentes_documento = infra.extraerFontFacesDocumento(todasLasReglas, contexto);

      datos.contexto_stats = contexto.resumen();
    }

    return datos;
  }

  function generarCSS(nombre, datos) {
    const t = datos.texto_estilos;
    const b = datos.bloque_estilos;
    const i = datos.imagen_estilos;

    const variables = Object.entries(datos.variables_css || {});
    const bloqueVariables = variables.length
      ? `:root {\n${variables.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n\n`
      : '';

    const fontFaces = (datos.fuente_personalizada || []).map(f => `@font-face {
  font-family: ${f['font-family']};
  font-weight: ${f['font-weight']};
  font-style: ${f['font-style']};
  src: ${f.src};
}`).join('\n\n');
    const bloqueFontFace = fontFaces ? fontFaces + '\n\n' : '';

    const estadosCss = (datos.reglas_estado_responsive?.conEstado || [])
      .map(r => `.${nombre}${r.estado} { ${r.cssText} }`).join('\n');

    const imagenCss = i ? `\n.${nombre} img {
  width: ${i.ancho};
  height: ${i.alto};
  display: ${i.display};
  object-fit: ${i['object-fit']};
  object-position: ${i['object-position']};
  border-radius: ${i['border-radius']};
}\n` : '';

    return `${bloqueVariables}${bloqueFontFace}.${nombre} {
  width: ${b.ancho};
  max-width: ${b['max-width']};
  min-width: ${b['min-width']};
  box-sizing: ${b['box-sizing']};
  padding: ${b.padding};
  margin: ${b.margin};
  display: ${b.display};
  flex-direction: ${b['flex-direction']};
  justify-content: ${b['justify-content']};
  align-items: ${b['align-items']};
  gap: ${b.gap};
  overflow: ${b.overflow};
  background-color: ${b['background-color-hex']}; /* ${b['background-color']} */
  border: ${b['border-width']} ${b['border-style']} ${b['border-color-hex']};
  border-radius: ${b['border-radius']};
  box-shadow: ${b['box-shadow']};
}
.${nombre} .texto {
  font-family: ${t['font-family']};
  font-size: ${t['font-size']};
  font-weight: ${t['font-weight']};
  font-style: ${t['font-style']};
  color: ${t['color-hex']}; /* ${t['color']} */
  line-height: ${t['line-height']};
  letter-spacing: ${t['letter-spacing']};
  text-align: ${t['text-align']};
  text-transform: ${t['text-transform']};
  text-decoration: ${t['text-decoration']};
}
${imagenCss}${estadosCss ? '\n/* Estados interactivos detectados en el sitio */\n' + estadosCss : ''}`;
  }

  // Ronda 13.1: se muestra un panel "skeleton" de inmediato (mejor
  // percepción de velocidad) y, una vez que el navegador pintó ese
  // esqueleto, se ejecuta la extracción real (datosCompletos/generarCSS/
  // capturarArbol) exactamente igual que antes. Ninguna función de
  // extracción cambia de firma ni de comportamiento.

  let _recoveryTerminado = false;
  async function asegurarRecoveryCSS() {
    if (_recoveryTerminado) return;
    if (window.CDECssRecovery && window.CDECssRecovery.ejecutarRecuperacion) {
      try {
        window._CDERecoveryDatos = await window.CDECssRecovery.ejecutarRecuperacion(Array.from(document.styleSheets));
        invalidarCacheHojas();
      } catch (e) {
        console.warn("CDE: Error en recuperación de CSS", e);
      }
    }
    _recoveryTerminado = true;
  }

  async function analizarElemento(el) {
    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();
    await mostrarPanelCargando();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await asegurarRecoveryCSS();
    try {
      const datos = datosCompletos(el);
      const css = generarCSS('mi-elemento', datos);
      await mostrarPanelElemento(datos, css, el);
      
      if (window.CDEWorkspace) {
        if (esIcono(el)) {
          const svg = el && el.tagName && el.tagName.toLowerCase() === 'svg' ? el : (el && el.querySelector ? el.querySelector('svg') : null);
          window.CDEWorkspace.guardarExtraccion({ tipo: 'icono', markup: svg ? svg.outerHTML : '' }, { titulo: 'Ícono SVG' });
        } else if (esGrupoDeBloques(el)) {
          const hijos = Array.from(el.children);
          const grupo = hijos.map((li, i) => {
            const datosHijo = datosCompletos(li);
            return { ...datosHijo, nombre: `bloque-${i + 1}`, css: generarCSS(`bloque-${i + 1}`, datosHijo) };
          });
          window.CDEWorkspace.guardarExtraccion({ tipo: 'grupo', elementos: grupo }, { titulo: 'Grupo de bloques' });
        } else {
          window.CDEWorkspace.guardarExtraccion({ tipo: 'elemento', datos, css }, { titulo: datos.etiqueta });
        }
      }
    } catch (e) {
      mostrarToast('❌ No se pudo analizar el elemento: ' + e.message);
    }
  }

  // ---------- DESCARGA (vía background, más confiable que <a download>) ----------

  function toBase64Utf8(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  function descargarArchivo(contenido, nombre, tipo) {
    const base64 = toBase64Utf8(contenido);
    const dataUrl = `data:${tipo};base64,${base64}`;
    chrome.runtime.sendMessage({ action: 'descargar', url: dataUrl, filename: nombre }, (resp) => {
      if (chrome.runtime.lastError || !resp || !resp.ok) {
        mostrarToast('❌ No se pudo descargar: ' + (resp && resp.error ? resp.error : 'error desconocido'));
      } else {
        mostrarToast('✅ Descargado: ' + nombre);
      }
    });
  }

  // Ronda 12: en vez de descargar archivo por archivo, se envía el proyecto
  // completo al service worker (background.js) para que lo empaquete como
  // un único .zip (vía JSZip) y lo descargue. Mantiene la misma firma de
  // entrada (proyecto.archivos con el contrato de siempre: origen, ruta,
  // contenido/tipo o url) para no afectar a quien construye `proyecto`.
  function descargarProyecto(proyecto) {
    if (!proyecto || !Array.isArray(proyecto.archivos) || !proyecto.carpeta_raiz) {
      mostrarToast('❌ Error: Proyecto inválido para exportar.');
      return;
    }

    const nombreZip = `${proyecto.carpeta_raiz}.zip`;
    mostrarToast(`📦 Creando ${nombreZip}...`);

    chrome.runtime.sendMessage(
      { action: 'descargar-zip', archivos: proyecto.archivos, carpeta_raiz: proyecto.carpeta_raiz },
      (resp) => {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          const errorMsg = chrome.runtime.lastError?.message || (resp && resp.error) || 'error desconocido';
          mostrarToast(`❌ Falló la exportación del ZIP: ${errorMsg}`);
        } else {
          mostrarToast(`✅ Descarga del ZIP iniciada: ${nombreZip}`);
        }
      }
    );
  }

  // Metadata real de la página (la exportación NO la lee sola desde dentro
  // de project-exporter.js: content.js corre en la página y se la pasa
  // explícita, para mantener ese módulo independiente del DOM).
  function metadataPagina() {
    return {
      url: location.href,
      titulo: document.title || null,
      userAgent: navigator.userAgent || null,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      scroll: {
        x: window.scrollX,
        y: window.scrollY,
        doc_w: document.documentElement.scrollWidth,
        doc_h: document.documentElement.scrollHeight,
      }
    };
  }

  // RONDA 14 (PARTE 1): datos de nivel-documento para el Motor de
  // Reconstrucción Inteligente (CSS avanzado + recursos ampliados). Se
  // recolectan acá (no en project-exporter.js, que por diseño no toca
  // `document`) y se adjuntan al ExtractionResult, igual que ya se hace con
  // metadata. Si los módulos no están cargados, quedan en null y el resto
  // del pipeline sigue exactamente igual que antes (100% aditivo).
  function datosAvanzadosRonda14() {
    let cssAvanzado = null;
    let recursosDocumento = null;
    try {
      if (window.CDECssAvanzado && typeof window.CDECssAvanzado.recolectarCSSAvanzado === 'function') {
        cssAvanzado = window.CDECssAvanzado.recolectarCSSAvanzado();
      }
    } catch (e) { /* no debe interrumpir la extracción principal */ }
    try {
      if (window.CDEResourceScanner && typeof window.CDEResourceScanner.detectarRecursosDocumento === 'function') {
        recursosDocumento = window.CDEResourceScanner.detectarRecursosDocumento();
      }
    } catch (e) { /* no debe interrumpir la extracción principal */ }
    return { cssAvanzado, recursosDocumento };
  }

  // RONDA 15 (PARTE 1): Auditoría técnica avanzada del sitio. Envuelve a
  // datosAvanzadosRonda14() (no la reemplaza ni la modifica: se sigue
  // usando tal cual) y le suma window.CDESiteAudit.recolectarTodo(), que
  // recibe cssAvanzado/recursosDocumento ya calculados para no recorrer el
  // DOM dos veces. Es async porque la auditoría de almacenamiento consulta
  // IndexedDB/CacheStorage (APIs asíncronas). Si CDESiteAudit no está
  // cargado, `siteAudit` queda en null y el resto del pipeline de
  // exportación sigue exactamente igual que antes.
  async function datosAvanzadosRonda15() {
    const base = datosAvanzadosRonda14();
    let siteAudit = null;
    try {
      if (window.CDESiteAudit && typeof window.CDESiteAudit.recolectarTodo === 'function') {
        siteAudit = await window.CDESiteAudit.recolectarTodo(base.cssAvanzado, base.recursosDocumento);
      }
    } catch (e) { /* no debe interrumpir la extracción principal */ }
    return { ...base, siteAudit, cssRecovery: window._CDERecoveryDatos || null };
  }

  // ============================================================================
  // RONDA 15 (PARTE 2) — CACHÉ DE AUDITORÍA TÉCNICA PARA LOS EXPLORADORES
  // ============================================================================
  // datosAvanzadosRonda15() ya existía (Ronda 15 Parte 1) y se usaba solo en
  // el momento de exportar el proyecto (recalculando cada vez). Los paneles
  // exploradores nuevos de esta ronda necesitan la MISMA información pero
  // para mostrarla en pantalla, y no para descargarla — por eso se cachea acá
  // (una sola vez por carga de página, igual que window.CDEAnalysis), sin
  // tocar datosAvanzadosRonda15()/datosAvanzadosRonda14() ni el flujo de
  // exportación, que siguen funcionando exactamente igual que antes.
  let _siteAuditCache = null;
  let _siteAuditPromise = null;
  async function obtenerSiteAuditCacheado(forzar) {
    if (_siteAuditCache && !forzar) return _siteAuditCache;
    if (_siteAuditPromise && !forzar) return _siteAuditPromise;
    _siteAuditPromise = datosAvanzadosRonda15().then((datos) => {
      _siteAuditCache = datos;
      _siteAuditPromise = null;
      return datos;
    });
    return _siteAuditPromise;
  }
  function invalidarSiteAuditCache() {
    _siteAuditCache = null;
  }

  function copiarAlPortapapeles(texto, callback) {
    navigator.clipboard.writeText(texto).then(callback).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      callback();
    });
  }

  // ---------- PANEL (Shadow DOM) ----------

  // Estilos de respaldo, solo por si content.css no pudiera cargarse (por
  // ejemplo, un bloqueo puntual de red). Minimalistas pero funcionales:
  // el panel nunca se queda sin estilos ni sin scroll/footer utilizables.
  const CSS_PANEL_FALLBACK = `
    * { box-sizing: border-box; }
    .panel { width: 380px; height: 100%; background: #fff; color: #111; display: flex; flex-direction: column;
      overflow: hidden; font-family: -apple-system, "Segoe UI", Arial, sans-serif; box-shadow: -4px 0 24px rgba(0,0,0,0.18); }
    .header { display: flex; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid #eee; flex-shrink: 0; }
    .close-btn { cursor: pointer; border: none; background: #f1f1f1; border-radius: 6px; width: 26px; height: 26px; }
    .tabs { display: flex; flex-wrap: nowrap; white-space: nowrap; border-bottom: 1px solid #eee; padding: 0 16px;
      flex-shrink: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; -ms-overflow-style: none;
      -webkit-overflow-scrolling: touch; touch-action: pan-x; scroll-behavior: smooth; }
    .tabs::-webkit-scrollbar { display: none; }
    .tab-btn { border: none; background: none; padding: 10px 12px; cursor: pointer; flex: 0 0 auto; white-space: nowrap; }
    .tab-btn.active { color: #2563eb; }
    .tab-content-wrap { flex: 1 1 auto; min-height: 0; overflow-y: auto; }
    .tab-content { padding: 14px 16px; }
    .tab-content.hidden { display: none; }
    .card { border: 1px solid #eee; border-radius: 10px; padding: 12px; margin-bottom: 12px; background: #fafafa; }
    pre { background: #f7f7f7; border-radius: 8px; padding: 10px; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
    button.action { width: 100%; background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 10px; margin-top: 8px; cursor: pointer; }
    .footer-actions { padding: 12px 16px; border-top: 1px solid #eee; flex-shrink: 0; }
    .toast { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); background: #111; color: #fff;
      padding: 8px 14px; border-radius: 8px; opacity: 0; transition: opacity .2s; }
    .toast.show { opacity: 1; }
  `;

  // El CSS real vive en content.css (Ronda 13.1: rediseño completo). Se
  // pide una sola vez y se cachea en memoria; si falla, se usa el
  // fallback de arriba para que el panel siga siendo utilizable.
  let _cssPanelPromise = null;
  function cargarCSSPanel() {
    if (!_cssPanelPromise) {
      const cssUrl = (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function')
        ? chrome.runtime.getURL('content.css')
        : 'content.css';
      _cssPanelPromise = fetch(cssUrl)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('respuesta no OK'))))
        .catch(() => CSS_PANEL_FALLBACK);
    }
    return _cssPanelPromise;
  }

  async function crearPanelBase() {
    if (panelHost) panelHost.remove();
    panelHost = document.createElement('div');
    panelHost.id = 'cde-panel-host';
    
    // Set initial defaults before loading from storage
    panelHost.style.top = '0px';
    panelHost.style.right = '0px';
    panelHost.style.width = '400px';
    panelHost.style.height = '100vh';
    
    document.body.appendChild(panelHost);
    shadowRoot = panelHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = await cargarCSSPanel();
    shadowRoot.appendChild(style);

    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Panel de inspección de diseño');
    shadowRoot.appendChild(panel);
    
    // Resize handles
    ['left', 'right', 'bottom', 'bottom-left', 'bottom-right'].forEach(pos => {
      const handle = document.createElement('div');
      handle.className = `resize-handle ${pos}`;
      panel.appendChild(handle);
      
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const startX = e.clientX;
        const startY = e.clientY;
        const startRect = panelHost.getBoundingClientRect();
        
        const onMouseMove = (moveEvent) => {
          let newWidth = startRect.width;
          let newHeight = startRect.height;
          let newTop = startRect.top;
          let newLeft = startRect.left;
          
          if (pos.includes('right')) {
            newWidth = startRect.width + (moveEvent.clientX - startX);
          }
          if (pos.includes('left')) {
            newWidth = startRect.width - (moveEvent.clientX - startX);
            newLeft = startRect.left + (moveEvent.clientX - startX);
          }
          if (pos.includes('bottom')) {
            newHeight = startRect.height + (moveEvent.clientY - startY);
          }
          
          newWidth = Math.max(350, Math.min(newWidth, window.innerWidth * 0.9));
          newHeight = Math.max(500, Math.min(newHeight, window.innerHeight * 0.95));
          
          // Adjust left if we bounded the width while dragging left
          if (pos.includes('left') && newWidth !== (startRect.width - (moveEvent.clientX - startX))) {
              newLeft = startRect.right - newWidth;
          }
          
          // Ensure panel stays within window
          newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - newWidth));
          newTop = Math.max(0, Math.min(newTop, window.innerHeight - 30)); // 30px header visibility
          
          panelHost.style.width = newWidth + 'px';
          panelHost.style.height = newHeight + 'px';
          panelHost.style.left = newLeft + 'px';
          panelHost.style.top = newTop + 'px';
          panelHost.style.right = 'auto'; // clear right when moving
        };
        
        const onMouseUp = () => {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          guardarEstadoPanel();
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
    });

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.id = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    shadowRoot.appendChild(toast);
    
    // Load saved state
    try {
      chrome.storage.local.get(['cdePanelState'], (res) => {
        if (res && res.cdePanelState) {
          const state = res.cdePanelState;
          if (state.w) panelHost.style.width = Math.max(350, Math.min(state.w, window.innerWidth * 0.9)) + 'px';
          if (state.h) panelHost.style.height = Math.max(500, Math.min(state.h, window.innerHeight * 0.95)) + 'px';
          if (state.x !== undefined) {
             panelHost.style.left = Math.max(0, Math.min(state.x, window.innerWidth - parseInt(panelHost.style.width))) + 'px';
             panelHost.style.right = 'auto';
          }
          if (state.y !== undefined) panelHost.style.top = Math.max(0, Math.min(state.y, window.innerHeight - 30)) + 'px';
        }
      });
    } catch (e) { /* ignore */ }

    return panel;
  }
  
  function guardarEstadoPanel() {
    if (!panelHost) return;
    const rect = panelHost.getBoundingClientRect();
    const state = {
      w: rect.width,
      h: rect.height,
      x: rect.left,
      y: rect.top
    };
    try {
      chrome.storage.local.set({ cdePanelState: state });
    } catch (e) { /* ignore */ }
  }

  // Panel "skeleton": se muestra de inmediato, antes de correr la
  // extracción real, para dar feedback visual instantáneo.
  async function mostrarPanelCargando() {
    const panel = await crearPanelBase();
    headerPanel(panel, 'Analizando elemento…', 'Leyendo estilos y estructura');
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton-wrap';
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.innerHTML = `
      <div class="skeleton-stats">${'<div class="skeleton sk-stat"></div>'.repeat(5)}</div>
      <div class="skeleton-tabs">${'<div class="skeleton sk-tab"></div>'.repeat(4)}</div>
      <div class="skeleton-cards">
        <div class="skeleton sk-card"></div>
        <div class="skeleton sk-card"></div>
        <div class="skeleton sk-card tall"></div>
      </div>
    `;
    panel.appendChild(skeleton);
    return panel;
  }

  let _toastTimer = null;
  function mostrarToast(msg) {
    const toast = shadowRoot && shadowRoot.getElementById('toast');
    if (!toast) return;
    clearTimeout(_toastTimer);
    toast.textContent = msg;
    toast.classList.remove('show');
    void toast.offsetWidth; // fuerza reflow para reiniciar la animación
    toast.classList.add('show');
    _toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // RONDA 17: headerPanel() ahora acepta un 4to parámetro opcional `meta`
  // (array de { icon?, label, valor } ya calculados por quien la llama,
  // igual que crearEstadisticas). Es 100% retrocompatible: los 6 llamados
  // existentes en este archivo pasan solo (panel, titulo, subtitulo) y
  // siguen funcionando idénticos, porque meta queda undefined y la fila
  // simplemente no se renderiza.
  function headerPanel(panel, titulo, subtitulo, meta) {
    const header = document.createElement('div');
    header.className = 'header';
    
    // Drag functionality
    header.addEventListener('mousedown', (e) => {
      // Don't drag if clicking buttons
      if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
      
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const startRect = panelHost.getBoundingClientRect();
      
      const onMouseMove = (moveEvent) => {
        let newLeft = startRect.left + (moveEvent.clientX - startX);
        let newTop = startRect.top + (moveEvent.clientY - startY);
        
        newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - startRect.width));
        newTop = Math.max(0, Math.min(newTop, window.innerHeight - 30));
        
        panelHost.style.left = newLeft + 'px';
        panelHost.style.top = newTop + 'px';
        panelHost.style.right = 'auto';
      };
      
      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        guardarEstadoPanel();
      };
      
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });

    const headerMain = document.createElement('div');
    headerMain.className = 'header-main-row';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'header-title-wrap';

    const h2 = document.createElement('h2');
    h2.textContent = titulo || 'Copiador de Diseño';
    h2.title = titulo || 'Copiador de Diseño';
    titleWrap.appendChild(h2);

    if (subtitulo) {
      const p = document.createElement('span');
      p.className = 'sub';
      p.textContent = subtitulo;
      p.title = subtitulo;
      titleWrap.appendChild(p);
    }
    
    // Add selector buttons and indicator
    const selectorTools = document.createElement('div');
    selectorTools.className = 'header-selector-tools';
    
    const indicator = document.createElement('span');
    indicator.className = 'selector-indicator';
    
    const btnToggleSelector = document.createElement('button');
    btnToggleSelector.type = 'button';
    btnToggleSelector.className = 'action small selector-btn';
    
    const updateSelectorState = () => {
      if (picking) {
        indicator.textContent = '🟢 Activo';
        btnToggleSelector.textContent = '❌ Detener';
        btnToggleSelector.classList.add('secondary');
      } else {
        indicator.textContent = '⚪ Inactivo';
        btnToggleSelector.textContent = '🎯 Activar';
        btnToggleSelector.classList.remove('secondary');
      }
    };
    
    // Initial state
    updateSelectorState();
    
    if (panelHost) {
      panelHost.addEventListener('cde-selector-changed', updateSelectorState);
    }
    
    btnToggleSelector.onclick = (e) => {
      e.stopPropagation();
      if (picking) {
        desactivarSelector();
      } else {
        activarSelector();
      }
    };
    
    selectorTools.appendChild(indicator);
    selectorTools.appendChild(btnToggleSelector);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close-btn';
    closeBtn.setAttribute('aria-label', 'Cerrar panel');
    closeBtn.textContent = '✕';
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      cerrarPanelCompleto();
    };

    headerMain.appendChild(titleWrap);
    headerMain.appendChild(selectorTools);
    headerMain.appendChild(closeBtn);
    header.appendChild(headerMain);
    panel.appendChild(header);

    if (meta && meta.length) {
      const metaRow = document.createElement('div');
      metaRow.className = 'header-meta';
      metaRow.setAttribute('role', 'list');

      meta.forEach(m => {
        if (m.valor == null || m.valor === '') return;
        const item = document.createElement('div');
        item.className = 'meta-item';
        item.setAttribute('role', 'listitem');
        item.title = `${m.label}: ${m.valor}`;
        item.innerHTML = `${m.icon ? `<span aria-hidden="true">${m.icon}</span> ` : ''}${escapeHtml(String(m.valor))}`;
        metaRow.appendChild(item);
      });
      if (metaRow.children.length) panel.appendChild(metaRow);
    }
  }

  // Ronda 13.1: estadísticas superiores (Variables, Assets, Reglas CSS,
  // Hijos, JSON...). Es puramente presentacional: recibe valores ya
  // calculados por quien la llama, no vuelve a tocar datos del DOM.
  function crearEstadisticas(panel, stats) {
    const bar = document.createElement('div');
    bar.className = 'stats-bar';
    bar.setAttribute('role', 'list');
    bar.setAttribute('aria-label', 'Estadísticas del elemento inspeccionado');
    stats.forEach((s) => {
      const item = document.createElement('div');
      item.className = 'stat-chip';
      item.setAttribute('role', 'listitem');
      item.title = `${s.label}: ${s.valor}`;
      item.innerHTML = `
        <span class="stat-chip-icon" aria-hidden="true">${s.icon || '•'}</span>
        <span class="stat-chip-value">${escapeHtml(String(s.valor))}</span>
        <span class="stat-chip-label">${escapeHtml(s.label)}</span>
      `;
      bar.appendChild(item);
    });
    panel.appendChild(bar);
  }

  function formatearBytes(n) {
    if (!Number.isFinite(n)) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // Iconos por etiqueta de pestaña (solo decorativos, aria-hidden).
  const CDE_TAB_ICONS = {
    'CSS': '🎨',
    'CSS del sitio': '🌐',
    'Computed': '🧮',
    'Árbol / Hijos': '🌳',
    'JSON': '{ }',
    'Vista': '👁️',
    'Código': '</>',
    'API': '🌐',
    'Análisis': '📊',
    'Frameworks': '🧩',
    'Librerías CSS': '🎨',
    'Recursos': '🗂️',
    'Estadísticas': '📈',
    // RONDA 15 (PARTE 2) — Exploradores técnicos
    'CSS Explorer': '🎨',
    'Fuentes': '🔤',
    'SVG': '🖼️',
    'Recursos avanzados': '🗂️',
    'Almacenamiento': '💾',
    'Globals': '𝑥',
    '📊 Dashboard': '📊',
    '🤖 AI Workspace': '🤖',
    '🤖 AI Context Studio': '🤖',
    '🖼️ Media Assets': '🖼️',
  };

  function crearTabs(panel, tabs) {
    const tabsSearchWrap = document.createElement('div');
    tabsSearchWrap.className = 'tabs-search-wrap';

    const tabBar = document.createElement('div');
    tabBar.className = 'tabs';
    tabBar.setAttribute('role', 'tablist');

    const searchBar = document.createElement('div');
    searchBar.className = 'search-bar';
    searchBar.innerHTML = `
      <span class="search-icon" aria-hidden="true">🔎</span>
      <input type="text" class="search-input" placeholder="Filtrar contenido..." aria-label="Filtrar contenido de esta pestaña">
      <button type="button" class="search-clear" aria-label="Limpiar filtro" hidden>✕</button>
    `;
    const searchInput = searchBar.querySelector('.search-input');
    const searchClear = searchBar.querySelector('.search-clear');

    const contentWrap = document.createElement('div');
    contentWrap.className = 'tab-content-wrap';
    contentWrap.tabIndex = 0;

    // Filtra las tarjetas (.card) de la pestaña activa según el texto
    function aplicarFiltro() {
      const q = searchInput.value.trim().toLowerCase();
      searchClear.hidden = q.length === 0;
      const activo = contentWrap.querySelector('.tab-content:not(.hidden)');
      if (!activo) return;

      const bloques = activo.querySelectorAll(':scope > * > .card, :scope > .card');
      let visibles = 0;
      bloques.forEach((card) => {
        const coincide = !q || card.textContent.toLowerCase().includes(q);
        card.classList.toggle('search-hidden', !coincide);
        if (coincide) visibles++;
      });

      let aviso = activo.querySelector('.search-empty');
      if (bloques.length && q && visibles === 0) {
        if (!aviso) {
          aviso = document.createElement('p');
          aviso.className = 'search-empty';
          activo.appendChild(aviso);
        }
        aviso.textContent = `Sin resultados para "${searchInput.value.trim()}".`;
      } else if (aviso) {
        aviso.remove();
      }
    }

    searchInput.addEventListener('input', aplicarFiltro);
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      aplicarFiltro();
      searchInput.focus();
    });

    // If tabs.length > 3, keep first 3 primary tabs visible, and put remaining secondary tabs in "Más datos ▼" dropdown
    const useDropdown = tabs.length > 3;
    const primaryLimit = useDropdown ? 3 : tabs.length;

    let dropdownWrap = null;
    let dropdownSelect = null;

    if (useDropdown) {
      dropdownWrap = document.createElement('div');
      dropdownWrap.className = 'tabs-dropdown-wrap';

      dropdownSelect = document.createElement('select');
      dropdownSelect.className = 'tabs-dropdown-select';
      dropdownSelect.setAttribute('aria-label', 'Más datos y herramientas');

      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '📂 Más datos ▼';
      dropdownSelect.appendChild(defaultOpt);

      dropdownWrap.appendChild(dropdownSelect);
    }

    tabs.forEach((tab, i) => {
      const sufijo = `${i}-${Math.random().toString(36).slice(2, 7)}`;
      const tabId = `cde-tab-${sufijo}`;
      const panelId = `cde-tabpanel-${sufijo}`;

      const content = document.createElement('div');
      content.className = 'tab-content' + (i === 0 ? '' : ' hidden');
      content.id = panelId;
      content.setAttribute('role', 'tabpanel');
      content.setAttribute('aria-labelledby', tabId);
      content.appendChild(tab.render());
      contentWrap.appendChild(content);

      const isPrimary = i < primaryLimit;

      if (isPrimary) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
        btn.id = tabId;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        btn.setAttribute('aria-controls', panelId);
        const icono = CDE_TAB_ICONS[tab.label] || '▸';
        btn.innerHTML = `<span class="tab-icon" aria-hidden="true">${icono}</span><span class="tab-label">${escapeHtml(tab.label)}</span>`;

        btn.onclick = () => {
          tabBar.querySelectorAll('.tab-btn').forEach((b) => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
          });
          if (dropdownSelect) {
            dropdownSelect.value = '';
            dropdownWrap.classList.remove('active');
          }
          contentWrap.querySelectorAll('.tab-content').forEach((c) => c.classList.add('hidden'));
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          content.classList.remove('hidden');
          searchInput.value = '';
          aplicarFiltro();
          contentWrap.scrollTop = 0;
          btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        };
        tabBar.appendChild(btn);
      } else if (useDropdown && dropdownSelect) {
        const opt = document.createElement('option');
        opt.value = panelId;
        const icono = CDE_TAB_ICONS[tab.label] || '▸';
        opt.textContent = `${icono} ${tab.label}`;
        dropdownSelect.appendChild(opt);
      }
    });

    if (useDropdown && dropdownWrap && dropdownSelect) {
      dropdownSelect.onchange = () => {
        const targetPanelId = dropdownSelect.value;
        if (!targetPanelId) return;

        tabBar.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });

        contentWrap.querySelectorAll('.tab-content').forEach((c) => c.classList.add('hidden'));

        const targetContent = contentWrap.querySelector(`#${targetPanelId}`);
        if (targetContent) {
          targetContent.classList.remove('hidden');
        }

        dropdownWrap.classList.add('active');
        searchInput.value = '';
        aplicarFiltro();
        contentWrap.scrollTop = 0;
      };

      tabBar.appendChild(dropdownWrap);
    }

    tabBar.addEventListener('wheel', (e) => {
      if (tabBar.scrollWidth <= tabBar.clientWidth) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      tabBar.scrollLeft += e.deltaY;
    }, { passive: false });

    const tabActivaInicial = tabBar.querySelector('.tab-btn.active');
    if (tabActivaInicial) tabActivaInicial.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    tabsSearchWrap.appendChild(tabBar);
    tabsSearchWrap.appendChild(searchBar);
    panel.appendChild(tabsSearchWrap);
    panel.appendChild(contentWrap);
    contentWrap.focus({ preventScroll: true });
  }

  function tablaDe(obj) {
    const table = document.createElement('table');
    for (const [k, v] of Object.entries(obj)) {
      const tr = document.createElement('tr');
      const esColor = k.includes('hex') || k.includes('rgb') || k.toLowerCase().includes('color') || k.toLowerCase().includes('background') || k.toLowerCase().includes('fill') || k.toLowerCase().includes('stroke');
      const swatch = esColor && v && v !== 'transparent'
        ? `<span class="swatch" style="background:${v}"></span>` : '';
      tr.innerHTML = `<td class="k">${escapeHtml(k)}</td><td class="v">${swatch}${escapeHtml(v)}</td>`;
      table.appendChild(tr);
    }
    return table;
  }

  // Muestra, tal como están definidas en el sitio: clases utilitarias
  // (.flex, .gap-medium...), variables CSS (--spacing-medium...),
  // @font-face y las reglas :hover/:focus/@media que aplican al elemento.
  function renderCSSFuente(datos) {
    const wrap = document.createElement('div');

    if (window._CDERecoveryDatos) {
      const { stats } = window._CDERecoveryDatos;
      const aviso = document.createElement('div');
      aviso.style.cssText = 'font-size:11px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin:0 0 12px;';
      aviso.innerHTML = `
        <h4 style="margin:0 0 8px;color:#0f172a;font-size:12px;">RECUPERACIÓN CSS</h4>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;color:#475569;">
          <div>Hojas detectadas: <strong>${stats.detectadas}</strong></div>
          <div>Accesibles: <strong>${stats.accesibles}</strong></div>
          <div>Recuperadas mediante fetch: <strong>${stats.fetch}</strong></div>
          <div>Recuperadas desde cache: <strong>${stats.cache}</strong></div>
          <div>Reconstruidas por computed: <strong>${stats.computed}</strong></div>
          <div>No recuperables: <strong>${stats.imposibles}</strong></div>
        </div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0;color:#0f172a;font-weight:bold;">
          Cobertura estimada: ${stats.cobertura}%
        </div>
      `;
      wrap.appendChild(aviso);
    } else if (datos.hojas_bloqueadas_por_cors > 0) {
      const aviso = document.createElement('p');
      aviso.style.cssText = 'font-size:11px;color:#c2410c;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:8px;margin:0 0 12px;';
      aviso.textContent = `⚠️ ${datos.hojas_bloqueadas_por_cors} hoja(s) de estilo no se pudieron leer por CORS.`;
      wrap.appendChild(aviso);
    }

    const seccion = (titulo, contenidoHtml) => {
      const c = document.createElement('div');
      c.className = 'card';
      c.innerHTML = `<h3>${titulo}</h3>${contenidoHtml}`;
      return c;
    };

    // Clases utilitarias reales
    if (datos.clases_utilitarias && datos.clases_utilitarias.length) {
      const html = datos.clases_utilitarias.map(c =>
        `<div style="margin-bottom:8px;"><div style="font-family:monospace;font-size:11px;color:#2563eb;">.${escapeHtml(c.clase)}${c.media ? ` <span style="color:#999;">@media ${escapeHtml(c.media)}</span>` : ''}</div><pre style="margin-top:4px;">${escapeHtml(c.css)}</pre></div>`
      ).join('');
      wrap.appendChild(seccion('Clases utilitarias encontradas', html));
    } else {
      wrap.appendChild(seccion('Clases utilitarias encontradas', '<p style="font-size:11.5px;color:#999;margin:0;">Este elemento no usa clases, o no se encontraron reglas para ellas en hojas accesibles.</p>'));
    }

    // Variables CSS resueltas
    const vars = Object.entries(datos.variables_css || {});
    if (vars.length) {
      const html = '<table>' + vars.map(([k, v]) =>
        `<tr><td class="k">${escapeHtml(k)}</td><td class="v">${escapeHtml(v)}</td></tr>`
      ).join('') + '</table>';
      wrap.appendChild(seccion('Variables CSS (--variables) resueltas', html));
    }

    // @font-face
    if (datos.fuente_personalizada && datos.fuente_personalizada.length) {
      const html = datos.fuente_personalizada.map(f =>
        `<pre>@font-face {\n  font-family: ${escapeHtml(f['font-family'])};\n  font-weight: ${escapeHtml(f['font-weight'])};\n  font-style: ${escapeHtml(f['font-style'])};\n  src: ${escapeHtml(f.src)};\n}</pre>`
      ).join('');
      wrap.appendChild(seccion('@font-face encontrada', html));
    } else {
      wrap.appendChild(seccion('@font-face encontrada', '<p style="font-size:11.5px;color:#999;margin:0;">No se encontró ninguna regla @font-face para esta fuente en hojas accesibles (puede estar en una hoja bloqueada por CORS, o ser una fuente de sistema).</p>'));
    }

    // Estados interactivos
    const rer = datos.reglas_estado_responsive || {};
    if (rer.conEstado && rer.conEstado.length) {
      const html = rer.conEstado.map(r =>
        `<div style="margin-bottom:8px;"><div style="font-family:monospace;font-size:11px;color:#16a34a;">${escapeHtml(r.selector)}</div><pre style="margin-top:4px;">${escapeHtml(r.cssText)}</pre></div>`
      ).join('');
      wrap.appendChild(seccion('Estados interactivos (:hover, :focus, :active...)', html));
    }

    // Responsive
    if (rer.responsive && rer.responsive.length) {
      const html = rer.responsive.map(r =>
        `<div style="margin-bottom:8px;"><div style="font-family:monospace;font-size:11px;color:#7c3aed;">@media ${escapeHtml(r.media)}</div><div style="font-size:11px;color:#666;">${escapeHtml(r.selector)}</div><pre style="margin-top:4px;">${escapeHtml(r.cssText)}</pre></div>`
      ).join('');
      wrap.appendChild(seccion('Breakpoints / reglas responsive detectadas', html));
    }

    return wrap;
  }

  // Vuelca la tabla completa de getComputedStyle() del elemento raíz
  // (todas las propiedades, no un subconjunto), más los pseudo-elementos
  // ::before/::after si tienen contenido real. Barato: un solo elemento.
  function renderComputedCompleto(datos) {
    const wrap = document.createElement('div');

    const infoTop = document.createElement('p');
    infoTop.style.cssText = 'font-size:11px;color:#666;margin:0 0 10px;';
    const totalProps = Object.keys(datos.estilos_completos || {}).length;
    infoTop.textContent = `${totalProps} propiedades CSS computadas para este elemento.`;
    wrap.appendChild(infoTop);

    const btnDescargar = document.createElement('button');
    btnDescargar.className = 'action';
    btnDescargar.textContent = '⬇️ Descargar computed.json';
    btnDescargar.onclick = () => descargarArchivo(JSON.stringify(datos.estilos_completos, null, 2), 'computed.json', 'application/json');
    wrap.appendChild(btnDescargar);

    const pseudos = Object.entries(datos.pseudo_elementos || {});
    if (pseudos.length) {
      const c = document.createElement('div');
      c.className = 'card';
      c.style.marginTop = '12px';
      c.innerHTML = `<h3>Pseudo-elementos detectados</h3>`;
      pseudos.forEach(([nombre, estilo]) => {
        const sub = document.createElement('div');
        sub.style.marginBottom = '8px';
        sub.innerHTML = `<div style="font-family:monospace;font-size:11px;color:#2563eb;">${escapeHtml(nombre)}</div>`;
        sub.appendChild(tablaDe(estilo));
        c.appendChild(sub);
      });
      wrap.appendChild(c);
    }

    if (datos.imagenes_detectadas && datos.imagenes_detectadas.length) {
      const c = document.createElement('div');
      c.className = 'card';
      c.style.marginTop = '12px';
      c.innerHTML = `<h3>Imágenes detectadas en este elemento</h3>`;
      const lista = document.createElement('div');
      lista.innerHTML = datos.imagenes_detectadas.map(img =>
        `<div style="font-size:11px;margin-bottom:4px;"><b>${escapeHtml(img.tipo)}:</b> <span style="font-family:monospace;word-break:break-all;">${escapeHtml(img.url)}</span></div>`
      ).join('');
      c.appendChild(lista);
      wrap.appendChild(c);
    }

    const tabla = document.createElement('div');
    tabla.className = 'card';
    tabla.style.marginTop = '12px';
    tabla.innerHTML = `<h3>Todas las propiedades</h3>`;
    tabla.appendChild(tablaDe(datos.estilos_completos || {}));
    wrap.appendChild(tabla);

    return wrap;
  }

  // Pestaña "Árbol / Hijos": la captura NO se dispara sola (recorrer un
  // componente grande tiene costo), el usuario la pide con un botón.
  function renderArbolCompleto(el) {
    const wrap = document.createElement('div');

    const info = document.createElement('p');
    info.style.cssText = 'font-size:11.5px;color:#666;margin:0 0 10px;';
    info.textContent = 'Captura este elemento y todos sus descendientes (incluyendo Shadow DOM abierto e iframes del mismo origen). Puede tardar un instante en componentes grandes.';
    wrap.appendChild(info);

    // ---- Filtros de recorrido ----
    const filtros = document.createElement('div');
    filtros.className = 'card';
    filtros.innerHTML = `<h3>Filtros de recorrido</h3>`;

    const filaVisibles = document.createElement('label');
    filaVisibles.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:11.5px;margin-bottom:8px;cursor:pointer;';
    const chkVisibles = document.createElement('input');
    chkVisibles.type = 'checkbox';
    chkVisibles.checked = true;
    filaVisibles.appendChild(chkVisibles);
    filaVisibles.appendChild(document.createTextNode('Solo nodos visibles (omite display:none / visibility:hidden)'));
    filtros.appendChild(filaVisibles);

    const filaLimites = document.createElement('div');
    filaLimites.style.cssText = 'display:flex;gap:10px;';
    filaLimites.innerHTML = `
      <label style="font-size:11px;color:#666;flex:1;">Máx. nodos
        <input id="cde-max-nodos" type="number" value="${LIMITE_NODOS_ARBOL}" min="10" step="50"
          style="width:100%;margin-top:2px;padding:4px;border:1px solid #ddd;border-radius:6px;font-size:11.5px;">
      </label>
      <label style="font-size:11px;color:#666;flex:1;">Profundidad máx.
        <input id="cde-max-profundidad" type="number" value="${PROFUNDIDAD_MAXIMA_ARBOL}" min="1" step="1"
          style="width:100%;margin-top:2px;padding:4px;border:1px solid #ddd;border-radius:6px;font-size:11.5px;">
      </label>
    `;
    filtros.appendChild(filaLimites);
    wrap.appendChild(filtros);

    const inputNodos = filaLimites.querySelector('#cde-max-nodos');
    const inputProfundidad = filaLimites.querySelector('#cde-max-profundidad');

    const btnGenerar = document.createElement('button');
    btnGenerar.className = 'action';
    btnGenerar.textContent = '🌳 Generar árbol completo';
    wrap.appendChild(btnGenerar);

    const resultado = document.createElement('div');
    resultado.style.marginTop = '12px';
    wrap.appendChild(resultado);

    btnGenerar.onclick = () => {
      btnGenerar.disabled = true;
      btnGenerar.textContent = 'Generando...';
      const opciones = {
        soloVisibles: chkVisibles.checked,
        limiteNodos: parseInt(inputNodos.value, 10) || LIMITE_NODOS_ARBOL,
        profundidadMaxima: parseInt(inputProfundidad.value, 10) || PROFUNDIDAD_MAXIMA_ARBOL,
      };
      // setTimeout para no bloquear el repintado del botón mientras se recorre.
      setTimeout(() => {
        const { arbol, resumen } = capturarArbol(el, opciones);
        resultado.innerHTML = '';

        const grid = document.createElement('div');
        grid.className = 'grid2';
        grid.innerHTML = `
          <div class="stat"><div class="label">Nodos capturados</div><div class="value">${resumen.nodos_capturados}</div></div>
          <div class="stat"><div class="label">Truncado</div><div class="value">${resumen.truncado ? 'Sí' : 'No'}</div></div>
        `;
        resultado.appendChild(grid);

        if (resumen.truncado) {
          const aviso = document.createElement('p');
          aviso.style.cssText = 'font-size:11px;color:#c2410c;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:8px;margin:8px 0;';
          aviso.textContent = `⚠️ Se alcanzó el límite (${resumen.limite_nodos} nodos o ${resumen.profundidad_maxima} niveles de profundidad). El componente elegido es muy grande — probá seleccionar un bloque más chico, o subí los límites arriba.`;
          resultado.appendChild(aviso);
        }

        if (resumen.shadow_roots_encontrados.length) {
          resultado.appendChild(seccionSimple('Shadow DOM abierto encontrado', resumen.shadow_roots_encontrados.map(escapeHtml).join('<br>')));
        }

        if (resumen.iframes_encontrados.length) {
          const html = resumen.iframes_encontrados.map(f =>
            `<div style="margin-bottom:6px;">${f.accesible ? '✅' : '🚫'} ${escapeHtml(f.src || '(sin src)')}`
            + (f.motivo ? `<div style="color:#999;font-size:10.5px;margin-top:2px;">${escapeHtml(f.motivo)}</div>` : '')
            + `</div>`
          ).join('');
          resultado.appendChild(seccionSimple('Iframes detectados', html));
        }

        if (resumen.recursos_por_tipo && Object.keys(resumen.recursos_por_tipo).length) {
          const html = Object.entries(resumen.recursos_por_tipo)
            .map(([tipo, n]) => `<div style="display:flex;justify-content:space-between;"><span>${escapeHtml(tipo)}</span><b>${n}</b></div>`)
            .join('');
          resultado.appendChild(seccionSimple('Recursos detectados por tipo', html));
        }

        if (resumen.imagenes_encontradas.length) {
          const vistas = resumen.imagenes_encontradas.slice(0, 30);
          const html = vistas.map(img => `<div style="font-size:11px;word-break:break-all;">${escapeHtml(img.tipo)}: ${escapeHtml(img.url || img.viewBox || '')}</div>`).join('')
            + (resumen.imagenes_encontradas.length > 30 ? `<div style="font-size:11px;color:#999;">... y ${resumen.imagenes_encontradas.length - 30} más (están todas en el JSON descargable)</div>` : '');
          resultado.appendChild(seccionSimple(`Recursos visuales encontrados (${resumen.imagenes_encontradas.length})`, html));
        }

        if (resumen.favicon) {
          resultado.appendChild(seccionSimple('Favicon del sitio', `<div style="word-break:break-all;">${escapeHtml(resumen.favicon)}</div>`));
        }

        const btnDescargar = document.createElement('button');
        btnDescargar.className = 'action secondary';
        btnDescargar.textContent = '⬇️ Descargar árbol completo (.json)';
        btnDescargar.onclick = () => descargarArchivo(JSON.stringify({ arbol, resumen }, null, 2), 'arbol-componente.json', 'application/json');
        resultado.appendChild(btnDescargar);

        if (window.CDEExport) {
          const btnExportarProyecto = document.createElement('button');
          btnExportarProyecto.className = 'action small';
          btnExportarProyecto.style.background = '#7c3aed';
          btnExportarProyecto.textContent = '📦 Exportar proyecto completo (carpeta)';
          btnExportarProyecto.onclick = async () => {
            try {
              const proyecto = window.CDEExport.crearProyecto({ arbol: { arbol, resumen }, metadata: metadataPagina(), ...(await datosAvanzadosRonda15()) });
              descargarProyecto(proyecto);
            } catch (e) {
              mostrarToast('❌ No se pudo exportar el proyecto: ' + e.message);
            }
          };
          resultado.appendChild(btnExportarProyecto);
        }

        btnGenerar.disabled = false;
        btnGenerar.textContent = '🌳 Regenerar árbol completo';
      }, 10);
    };

    return wrap;
  }

  function seccionSimple(titulo, htmlInterno) {
    const c = document.createElement('div');
    c.className = 'card';
    c.innerHTML = `<h3>${titulo}</h3><div style="font-size:11.5px;">${htmlInterno}</div>`;
    return c;
  }

  // ---------- PANEL: ELEMENTO ÚNICO (texto o bloque) ----------

  async function mostrarPanelElemento(datos, css, el) {
    const panel = await crearPanelBase();
    headerPanel(panel, `🔤 "${datos.texto.slice(0, 30) || '(sin texto)'}"`, datos.etiqueta);

    const reglasCss = (datos.clases_utilitarias || []).length
      + ((datos.reglas_estado_responsive && datos.reglas_estado_responsive.conEstado) || []).length
      + ((datos.reglas_estado_responsive && datos.reglas_estado_responsive.responsive) || []).length;

    crearEstadisticas(panel, [
      { icon: '𝑥', label: 'Variables', valor: Object.keys(datos.variables_css || {}).length },
      { icon: '🖼️', label: 'Assets', valor: (datos.imagenes_detectadas || []).length },
      { icon: '🎨', label: 'Reglas CSS', valor: reglasCss },
      { icon: '🌳', label: 'Hijos', valor: el.children.length },
      { icon: '{ }', label: 'JSON', valor: formatearBytes(JSON.stringify(datos).length) },
    ]);

    crearTabs(panel, [
      {
        label: '🎨 Diseño',
        render: () => window.CDEDesignSnapshot ? window.CDEDesignSnapshot.renderTab(el) : (() => { const d = document.createElement('div'); d.textContent = 'Módulo no cargado'; return d; })()
      },
      {
        label: '🤖 AI Context Studio',
        render: () => window.CDEAIWorkspace ? window.CDEAIWorkspace.renderWorkspace(el) : (() => { const d = document.createElement('div'); d.textContent = 'Módulo no cargado'; return d; })()
      },
      {
        label: '🖼️ Media Assets',
        render: () => window.CDEMediaAssets ? window.CDEMediaAssets.renderTab() : (() => { const d = document.createElement('div'); d.textContent = 'Módulo no cargado'; return d; })()
      },
      {
        label: 'CSS',
        render: () => {
          const wrap = document.createElement('div');
          const pre = document.createElement('pre');
          pre.textContent = css;
          wrap.appendChild(pre);
          return wrap;
        }
      },
      {
        label: 'JSON',
        render: () => {
          const wrap = document.createElement('div');
          const pre = document.createElement('pre');
          pre.textContent = JSON.stringify(datos, null, 2);
          wrap.appendChild(pre);
          return wrap;
        }
      },
      {
        label: 'APIs',
        render: () => renderPanelAPI()
      },
      {
        label: 'Eventos',
        render: () => window.CDEEventsInspector ? window.CDEEventsInspector.renderTab ? window.CDEEventsInspector.renderTab(el) : (() => { const d = document.createElement('div'); d.textContent = 'Módulo no disponible'; return d; })() : (() => { const d = document.createElement('div'); d.textContent = 'Módulo no cargado'; return d; })()
      },
      {
        label: 'Computed',
        render: () => renderComputedCompleto(datos)
      },
      {
        label: 'Árbol / Hijos',
        render: () => renderArbolCompleto(el)
      },
      {
        label: 'CSS del sitio',
        render: () => renderCSSFuente(datos)
      }
    ]);

    const footer = document.createElement('div');
    footer.className = 'footer-actions';

    const btnCopiarCSS = document.createElement('button');
    btnCopiarCSS.className = 'action';
    btnCopiarCSS.textContent = '📋 Copiar CSS';
    btnCopiarCSS.onclick = () => copiarAlPortapapeles(css, () => mostrarToast('✅ CSS copiado'));
    footer.appendChild(btnCopiarCSS);

    const btnDescargarCSS = document.createElement('button');
    btnDescargarCSS.className = 'action secondary';
    btnDescargarCSS.textContent = '⬇️ Descargar .css';
    btnDescargarCSS.onclick = () => descargarArchivo(css, 'estilo.css', 'text/css');
    footer.appendChild(btnDescargarCSS);

    const btnDescargarJSON = document.createElement('button');
    btnDescargarJSON.className = 'action small';
    btnDescargarJSON.style.background = '#555';
    btnDescargarJSON.textContent = '⬇️ Descargar .json (todos los datos)';
    btnDescargarJSON.onclick = () => descargarArchivo(JSON.stringify(datos, null, 2), 'datos.json', 'application/json');
    footer.appendChild(btnDescargarJSON);

    if (window.CDEExport) {
      const btnExportarProyecto = document.createElement('button');
      btnExportarProyecto.className = 'action small';
      btnExportarProyecto.style.background = '#7c3aed';
      btnExportarProyecto.textContent = '📦 Exportar proyecto completo (carpeta)';
      btnExportarProyecto.onclick = async () => {
        try {
          const proyecto = window.CDEExport.crearProyecto({ elemento: { datos, css }, metadata: metadataPagina(), ...(await datosAvanzadosRonda15()) });
          descargarProyecto(proyecto);
        } catch (e) {
          mostrarToast('❌ No se pudo exportar el proyecto: ' + e.message);
        }
      };
      footer.appendChild(btnExportarProyecto);
    }

    panel.appendChild(footer);
  }

  // ---------- RONDA 13.2: PESTAÑA "API" (inspector de llamadas de red) ----------
  // Muestra las llamadas capturadas por api-inspector.js/api-inspector-page.js
  // (fetch, XHR/Axios, GraphQL, WebSocket, EventSource, sendBeacon) durante
  // la navegación de la página, sin importar qué elemento esté seleccionado:
  // la lista es global a la pestaña, no depende del elemento inspeccionado.

  function claseEstadoApi(status) {
    if (status == null) return 'api-status-none';
    if (status >= 200 && status < 300) return 'api-status-ok';
    if (status >= 300 && status < 400) return 'api-status-redirect';
    if (status >= 400) return 'api-status-error';
    return 'api-status-none';
  }

  function etiquetaTipoApi(tipo) {
    return {
      fetch: 'Fetch',
      xhr: 'XHR / Axios',
      websocket: 'WebSocket',
      eventsource: 'EventSource',
      beacon: 'sendBeacon',
    }[tipo] || tipo || '?';
  }

  // Nombre de archivo corto y seguro para descargas individuales (.http).
  function nombreArchivoRequest(req) {
    try {
      const u = new URL(req.url, req.pagina || location.href);
      const base = `${(req.method || 'req').toLowerCase()}-${u.hostname}${u.pathname}`.replace(/[^a-z0-9-]+/gi, '-');
      return base.replace(/^-+|-+$/g, '').slice(0, 60) || 'request';
    } catch (e) {
      return 'request';
    }
  }

  function bloqueConTitulo(titulo, contenidoTexto) {
    const bloque = document.createElement('div');
    const h4 = document.createElement('h4');
    h4.className = 'api-subtitulo';
    h4.textContent = titulo;
    bloque.appendChild(h4);
    const pre = document.createElement('pre');
    pre.textContent = contenidoTexto;
    bloque.appendChild(pre);
    return bloque;
  }

  function crearCardRequest(req) {
    const card = document.createElement('div');
    card.className = 'card api-card';

    const cabecera = document.createElement('div');
    cabecera.className = 'api-card-header';

    const metodo = document.createElement('span');
    metodo.className = 'api-method';
    metodo.textContent = req.method || '?';
    cabecera.appendChild(metodo);

    const url = document.createElement('span');
    url.className = 'api-url';
    url.title = req.url || '';
    url.textContent = req.url || '';
    cabecera.appendChild(url);

    const estado = document.createElement('span');
    estado.className = 'api-status ' + claseEstadoApi(req.status);
    estado.textContent = req.status != null ? String(req.status) : (req.error ? 'ERROR' : '…');
    cabecera.appendChild(estado);

    if (req.duracionMs != null) {
      const tiempo = document.createElement('span');
      tiempo.className = 'api-time';
      tiempo.textContent = req.duracionMs + ' ms';
      cabecera.appendChild(tiempo);
    }

    card.appendChild(cabecera);

    const metaPartes = [etiquetaTipoApi(req.tipo)];
    if (req.graphql) metaPartes.push('GraphQL' + (req.graphql.operationName ? ': ' + req.graphql.operationName : ''));
    if (req.contentType) metaPartes.push(req.contentType);
    if (req.authorization) metaPartes.push('🔑 Bearer detectado');
    const meta = document.createElement('div');
    meta.className = 'api-meta';
    meta.textContent = metaPartes.join(' · ');
    card.appendChild(meta);

    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Ver Request / Response';
    details.appendChild(summary);

    // ---- Request ----
    const secReq = document.createElement('div');
    const h4Req = document.createElement('h4');
    h4Req.className = 'api-subtitulo';
    h4Req.textContent = 'Request headers';
    secReq.appendChild(h4Req);
    secReq.appendChild(tablaDe(req.requestHeaders || {}));
    if (req.requestBody) secReq.appendChild(bloqueConTitulo('Request body', req.requestBody));
    if (req.cookies) secReq.appendChild(bloqueConTitulo('Cookies (document.cookie)', req.cookies));
    details.appendChild(secReq);

    // ---- Response ----
    const secRes = document.createElement('div');
    const h4Res = document.createElement('h4');
    h4Res.className = 'api-subtitulo';
    h4Res.textContent = 'Response headers';
    secRes.appendChild(h4Res);
    secRes.appendChild(tablaDe(req.responseHeaders || {}));
    if (req.responseBody) secRes.appendChild(bloqueConTitulo('Response body', req.responseBody));
    if (req.error) {
      const err = document.createElement('p');
      err.className = 'api-error';
      err.textContent = '⚠️ ' + req.error;
      secRes.appendChild(err);
    }
    details.appendChild(secRes);

    // ---- GraphQL (si aplica) ----
    if (req.graphql && req.graphql.query) {
      const secGql = document.createElement('div');
      secGql.appendChild(bloqueConTitulo('GraphQL query', req.graphql.query));
      if (req.graphql.variables) {
        secGql.appendChild(bloqueConTitulo('Variables', JSON.stringify(req.graphql.variables, null, 2)));
      }
      details.appendChild(secGql);
    }

    card.appendChild(details);

    // ---- Acciones ----
    const acciones = document.createElement('div');
    acciones.className = 'api-actions';

    const botonAccion = (texto, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'action small api-action-btn';
      b.textContent = texto;
      b.onclick = onClick;
      return b;
    };

    if (window.CDEApiInspector) {
      acciones.appendChild(botonAccion('📋 Fetch', () =>
        copiarAlPortapapeles(window.CDEApiInspector.generarFetch(req), () => mostrarToast('✅ Copiado como fetch()'))));
      acciones.appendChild(botonAccion('📋 Axios', () =>
        copiarAlPortapapeles(window.CDEApiInspector.generarAxios(req), () => mostrarToast('✅ Copiado como Axios'))));
      acciones.appendChild(botonAccion('📋 cURL', () =>
        copiarAlPortapapeles(window.CDEApiInspector.generarCurl(req), () => mostrarToast('✅ Copiado como cURL'))));
      acciones.appendChild(botonAccion('⬇️ .http', () =>
        descargarArchivo(window.CDEApiInspector.generarHttp(req), nombreArchivoRequest(req) + '.http', 'text/plain')));
    }
    acciones.appendChild(botonAccion('📋 JSON', () =>
      copiarAlPortapapeles(JSON.stringify(req, null, 2), () => mostrarToast('✅ JSON copiado'))));
    acciones.appendChild(botonAccion('📋 Headers', () =>
      copiarAlPortapapeles(JSON.stringify(req.requestHeaders || {}, null, 2), () => mostrarToast('✅ Headers copiados'))));

    card.appendChild(acciones);
    return card;
  }

  
  function crearBuscadorLocal(placeholder, callback) {
    const contenedor = document.createElement('div');
    contenedor.className = 'search-bar';
    contenedor.innerHTML = `
      <span class="search-icon" aria-hidden="true">🔎</span>
      <input type="text" class="search-input" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(placeholder)}">
      <button type="button" class="search-clear" aria-label="Limpiar filtro" hidden>✕</button>
    `;
    const input = contenedor.querySelector('.search-input');
    const btnLimpiar = contenedor.querySelector('.search-clear');

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      btnLimpiar.hidden = q.length === 0;
      callback(q);
    });

    btnLimpiar.addEventListener('click', () => {
      input.value = '';
      btnLimpiar.hidden = true;
      callback('');
      input.focus();
    });

    return contenedor;
  }

  // Construye el contenido completo de la pestaña "API". Puede llamarse
  // más de una vez (cada vez que se abre/recrea el panel), siempre lee el
  // estado actual de window.CDEApiInspector.
  function renderPanelAPI() {
    const wrap = document.createElement('div');

    if (!window.CDEApiInspector) {
      const aviso = document.createElement('p');
      aviso.className = 'api-empty';
      aviso.textContent = 'El inspector de APIs no está disponible en esta página.';
      wrap.appendChild(aviso);
      return wrap;
    }

    const capturas = window.CDEApiInspector.obtenerCapturas();

    const toolbar = document.createElement('div');
    toolbar.className = 'api-toolbar';

    const info = document.createElement('span');
    info.className = 'api-toolbar-info';
    info.textContent = `${capturas.length} llamada(s) detectada(s) desde que se cargó la página.`;
    toolbar.appendChild(info);

    const btnLimpiar = document.createElement('button');
    btnLimpiar.type = 'button';
    btnLimpiar.className = 'action small api-action-btn';
    btnLimpiar.textContent = '🗑️ Limpiar capturas';
    btnLimpiar.onclick = () => {
      window.CDEApiInspector.limpiar();
      mostrarToast('🧹 Capturas de API limpiadas');
      wrap.replaceWith(renderPanelAPI());
    };
    toolbar.appendChild(btnLimpiar);

    const btnActualizar = document.createElement('button');
    btnActualizar.type = 'button';
    btnActualizar.className = 'action small secondary api-action-btn';
    btnActualizar.textContent = '🔄 Actualizar';
    btnActualizar.onclick = () => wrap.replaceWith(renderPanelAPI());
    toolbar.appendChild(btnActualizar);

    wrap.appendChild(toolbar);

    if (!capturas.length) {
      const vacio = document.createElement('p');
      vacio.className = 'api-empty';
      vacio.textContent = 'Todavía no se detectó ninguna llamada (fetch, XHR/Axios, GraphQL, WebSocket, EventSource o sendBeacon). Interactuá con la página y volvé a abrir esta pestaña, o tocá "Actualizar".';
      wrap.appendChild(vacio);
      return wrap;
    }

    const dominioDe = (req) => {
      try { return new URL(req.url, location.href).hostname || '(desconocido)'; }
      catch (e) { return '(desconocido)'; }
    };
    const ordenadas = capturas.slice().reverse();

    // RONDA 15 (PARTE 2): estadísticas del panel API (punto 5 "API Explorer
    // mejorado" — estadísticas + tiempos promedio + cantidad de llamadas).
    // Cálculo puro sobre `capturas` (ya recolectadas por api-inspector.js);
    // no dispara ninguna llamada nueva.
    const conDuracion = ordenadas.filter((r) => typeof r.duracionMs === 'number');
    const promedioMs = conDuracion.length
      ? Math.round(conDuracion.reduce((acc, r) => acc + r.duracionMs, 0) / conDuracion.length)
      : null;
    const dominiosUnicos = Array.from(new Set(ordenadas.map(dominioDe))).sort();
    const metodosUnicos = Array.from(new Set(ordenadas.map((r) => r.method || '?'))).sort();
    const conError = ordenadas.filter((r) => r.error || (r.status != null && r.status >= 400)).length;

    const statsGrid = document.createElement('div');
    statsGrid.className = 'grid2 cde-dash-grid-inline';
    statsGrid.innerHTML = [
      ['Llamadas totales', ordenadas.length],
      ['Tiempo promedio', promedioMs != null ? promedioMs + ' ms' : '—'],
      ['Dominios distintos', dominiosUnicos.length],
      ['Con error (4xx/5xx)', conError],
    ].map(([label, valor]) => `<div class="stat"><div class="label">${escapeHtml(label)}</div><div class="value">${valor}</div></div>`).join('');
    wrap.appendChild(statsGrid);

    // ---- Filtros: búsqueda por URL, método y dominio (punto 5 "filtros",
    // "agrupación por dominio", "búsqueda"). Son puramente visuales: ocultan
    // tarjetas ya renderizadas con una clase (igual técnica que usa el
    // buscador de crearTabs), no vuelven a pedir datos.
    const filtros = document.createElement('div');
    filtros.className = 'cde-explorer-toolbar';

    let filtroTexto = '';
    let filtroMetodo = '';
    let filtroDominio = '';

    const buscador = crearBuscadorLocal('Buscar por URL o método…', (q) => { filtroTexto = q; aplicarFiltrosApi(); });
    filtros.appendChild(buscador);

    const selMetodo = document.createElement('select');
    selMetodo.className = 'cde-select';
    selMetodo.innerHTML = '<option value="">Todos los métodos</option>' + metodosUnicos.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
    selMetodo.addEventListener('change', () => { filtroMetodo = selMetodo.value; aplicarFiltrosApi(); });
    filtros.appendChild(selMetodo);

    const selDominio = document.createElement('select');
    selDominio.className = 'cde-select';
    selDominio.innerHTML = '<option value="">Todos los dominios</option>' + dominiosUnicos.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    selDominio.addEventListener('change', () => { filtroDominio = selDominio.value; aplicarFiltrosApi(); });
    filtros.appendChild(selDominio);

    wrap.appendChild(filtros);

    const listaWrap = document.createElement('div');
    wrap.appendChild(listaWrap);

    // Cada tarjeta se crea una sola vez (crearCardRequest ya existente, sin
    // modificar) y se reutiliza al filtrar: solo se alterna su visibilidad.
    const tarjetasPorRequest = ordenadas.map((req) => ({ req, dominio: dominioDe(req), card: crearCardRequest(req) }));

    function aplicarFiltrosApi() {
      const visibles = tarjetasPorRequest.filter(({ req, dominio }) => {
        if (filtroMetodo && (req.method || '?') !== filtroMetodo) return false;
        if (filtroDominio && dominio !== filtroDominio) return false;
        if (filtroTexto && !((req.url || '').toLowerCase().includes(filtroTexto) || (req.method || '').toLowerCase().includes(filtroTexto))) return false;
        return true;
      });
      tarjetasPorRequest.forEach(({ card }) => { card.style.display = 'none'; });

      listaWrap.innerHTML = '';
      if (!visibles.length) {
        listaWrap.appendChild(mensajeNoDisponible('Ninguna llamada coincide con los filtros aplicados.'));
        return;
      }

      // Si hay más de un dominio entre las visibles, se conserva la
      // agrupación visual por dominio (comportamiento ya existente desde
      // Ronda 17); si el filtro dejó un solo dominio, se listan sin
      // encabezados repetidos.
      const dominiosVisibles = new Set(visibles.map((v) => v.dominio));
      if (dominiosVisibles.size <= 1) {
        visibles.forEach(({ card }) => { card.style.display = ''; listaWrap.appendChild(card); });
        return;
      }
      const agruparPorClave = (arr, fn) => {
        const m = new Map();
        arr.forEach(x => {
          const k = fn(x);
          if (!m.has(k)) m.set(k, []);
          m.get(k).push(x);
        });
        return m;
      };
      const grupos = agruparPorClave(visibles, (v) => v.dominio);
      grupos.forEach((items, dominio) => {
        const grupoWrap = document.createElement('div');
        grupoWrap.className = 'api-domain-group';
        const titulo = document.createElement('h4');
        titulo.className = 'api-subtitulo';
        titulo.textContent = `🌐 ${dominio} (${items.length})`;
        grupoWrap.appendChild(titulo);
        items.forEach(({ card }) => { card.style.display = ''; grupoWrap.appendChild(card); });
        listaWrap.appendChild(grupoWrap);
      });
    }

    aplicarFiltrosApi();
    return wrap;
  }

  // Panel independiente, accesible directamente desde el popup (sin
  // necesidad de seleccionar antes un elemento de la página).
  async function mostrarPanelAPI() {
    const panel = await crearPanelBase();
    const total = window.CDEApiInspector ? window.CDEApiInspector.obtenerCapturas().length : 0;
    headerPanel(panel, '🌐 Llamadas API detectadas', location.hostname);
    crearEstadisticas(panel, [
      { icon: '🌐', label: 'Llamadas', valor: total },
    ]);
    crearTabs(panel, [
      { label: 'API', render: () => renderPanelAPI() }
    ]);

    if (window.CDEApiInspector) {
      const footer = document.createElement('div');
      footer.className = 'footer-actions';
      const btnExportar = document.createElement('button');
      btnExportar.className = 'action small';
      btnExportar.style.background = '#7c3aed';
      btnExportar.textContent = '📦 Exportar API (carpeta con requests.json, Postman, cURL, fetch, axios)';
      btnExportar.onclick = () => {
        if (!window.CDEExport || typeof window.CDEExport.crearProyectoAPI !== 'function') {
          mostrarToast('❌ El exportador de API no está disponible.');
          return;
        }
        try {
          const proyecto = window.CDEExport.crearProyectoAPI(metadataPagina());
          descargarProyecto(proyecto);
        } catch (e) {
          mostrarToast('❌ No se pudo exportar el proyecto: ' + e.message);
        }
      };
      footer.appendChild(btnExportar);
      panel.appendChild(footer);
    }
  }

  // ---------- PANEL: ANÁLISIS DE PÁGINA (Ronda 14) ----------
  // Usa window.CDEAnalysis (analisis.js) para detectar framework, librerías
  // CSS, recursos y estadísticas. El análisis se cachea allí y este panel
  // simplemente lo pide/renderiza; no vuelve a calcular nada por su cuenta.

  function listaConDetalle(items, vacioTexto) {
    const wrap = document.createElement('div');
    if (!items || !items.length) {
      wrap.innerHTML = `<p class="api-empty">${escapeHtml(vacioTexto)}</p>`;
      return wrap;
    }
    items.forEach((it) => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `<h3>${escapeHtml(it.nombre)}</h3>`
        + (it.detalle ? `<div style="font-size:11px;color:#888;margin-top:4px;">${escapeHtml(it.detalle)}</div>` : '');
      wrap.appendChild(card);
    });
    return wrap;
  }

  function listaEtiquetas(nombres) {
    const cont = document.createElement('div');
    cont.style.display = 'flex';
    cont.style.flexWrap = 'wrap';
    cont.style.gap = '6px';
    nombres.forEach((nombre) => {
      const chip = document.createElement('span');
      chip.textContent = nombre;
      chip.style.cssText = 'display:inline-block;background:#eef2ff;color:#4338ca;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:600;';
      cont.appendChild(chip);
    });
    return cont;
  }

  function renderResumenAnalisis(resultado) {
    const wrap = document.createElement('div');

    const cardFrameworks = document.createElement('div');
    cardFrameworks.className = 'card';
    cardFrameworks.innerHTML = '<h3>🧩 Framework detectado</h3>';
    cardFrameworks.appendChild(
      resultado.frameworks.length
        ? listaEtiquetas(resultado.frameworks.map((f) => f.nombre))
        : (() => { const p = document.createElement('p'); p.className = 'api-empty'; p.textContent = 'No se detectó ningún framework de UI conocido.'; return p; })()
    );
    wrap.appendChild(cardFrameworks);

    const cardCss = document.createElement('div');
    cardCss.className = 'card';
    cardCss.innerHTML = '<h3>🎨 Librerías CSS detectadas</h3>';
    cardCss.appendChild(
      resultado.librerias.length
        ? listaEtiquetas(resultado.librerias.map((l) => l.nombre))
        : (() => { const p = document.createElement('p'); p.className = 'api-empty'; p.textContent = 'No se detectó ninguna librería CSS conocida.'; return p; })()
    );
    wrap.appendChild(cardCss);

    if (resultado.error) {
      const aviso = document.createElement('p');
      aviso.className = 'api-error';
      aviso.textContent = '⚠️ El análisis terminó con un error parcial: ' + resultado.error;
      wrap.appendChild(aviso);
    }

    return wrap;
  }

  function renderRecursosAnalisis(recursos) {
    const wrap = document.createElement('div');

    const conteos = {
      'SVG': recursos.svg,
      'Canvas': recursos.canvas,
      'Video': recursos.videos,
      'Audio': recursos.audios,
      'PDF': recursos.pdfs,
      'JSON': recursos.jsons,
      'Shadow DOM (open)': recursos.shadowDom,
    };
    wrap.appendChild(seccionSimple('Recursos por tipo',
      Object.entries(conteos).map(([k, v]) => `<div style="display:flex;justify-content:space-between;"><span>${escapeHtml(k)}</span><b>${v}</b></div>`).join('')
    ));

    const fuentes = recursos.fuentes.slice(0, 40);
    wrap.appendChild(seccionSimple(`Fuentes detectadas (${recursos.fuentes.length})`,
      fuentes.length
        ? fuentes.map((f) => `<div style="font-size:11px;">${escapeHtml(f)}</div>`).join('') + (recursos.fuentes.length > 40 ? `<div style="font-size:11px;color:#999;">... y ${recursos.fuentes.length - 40} más</div>` : '')
        : '<span style="color:#999;">No se detectaron fuentes personalizadas.</span>'
    ));

    const vars = recursos.variablesCss.slice(0, 40);
    wrap.appendChild(seccionSimple(`Variables CSS (${recursos.variablesCss.length})`,
      vars.length
        ? vars.map((v) => `<div style="font-size:11px;font-family:monospace;">${escapeHtml(v)}</div>`).join('') + (recursos.variablesCss.length > 40 ? `<div style="font-size:11px;color:#999;">... y ${recursos.variablesCss.length - 40} más</div>` : '')
        : '<span style="color:#999;">No se detectaron variables CSS.</span>'
    ));

    const wcs = recursos.webComponents.slice(0, 40);
    wrap.appendChild(seccionSimple(`Web Components / etiquetas personalizadas (${recursos.webComponents.length})`,
      wcs.length
        ? wcs.map((t) => `<div style="font-size:11px;font-family:monospace;">&lt;${escapeHtml(t)}&gt;</div>`).join('') + (recursos.webComponents.length > 40 ? `<div style="font-size:11px;color:#999;">... y ${recursos.webComponents.length - 40} más</div>` : '')
        : '<span style="color:#999;">No se detectaron Web Components.</span>'
    ));

    return wrap;
  }

  function renderEstadisticasAnalisis(estadisticas) {
    const wrap = document.createElement('div');
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = '<h3>Estadísticas generales</h3>';
    card.appendChild(tablaDe({
      'Cantidad de nodos': estadisticas.nodos,
      'Cantidad de imágenes': estadisticas.imagenes,
      'Cantidad de SVG': estadisticas.svg,
      'Cantidad de scripts': estadisticas.scripts,
      'Cantidad de hojas CSS': estadisticas.hojasCss,
      'Variables CSS': estadisticas.variablesCss,
      'Fuentes': estadisticas.fuentes,
      'Assets (aprox.)': estadisticas.assets,
      'Peso aproximado': formatearBytes(estadisticas.pesoAproximadoBytes),
    }));
    wrap.appendChild(card);
    return wrap;
  }

  // ---------- PANEL: RECONSTRUCCIÓN (Ronda 15) ----------
  // Usa window.CDEReconstruction (reconstruction.js), que ya reutiliza el
  // resultado de window.CDEAnalysis (framework/librerías) en vez de
  // recalcularlo. Es una pestaña más dentro del panel de Análisis, no un
  // panel nuevo separado: no cambia ninguno de los botones/flujos que ya
  // existían para abrir el Análisis.
  function renderReconstruccion() {
    const wrap = document.createElement('div');

    if (!window.CDEReconstruction) {
      const p = document.createElement('p');
      p.className = 'api-empty';
      p.textContent = 'El módulo de reconstrucción no está disponible en esta página.';
      wrap.appendChild(p);
      return wrap;
    }

    const r = window.CDEReconstruction.analizar();
    const plan = r.plan_reconstruccion;

    const cardFramework = document.createElement('div');
    cardFramework.className = 'card';
    cardFramework.innerHTML = `<h3>🧱 Cómo reconstruir este sitio</h3>
      <div style="font-size:12px;margin-top:4px;"><b>Framework base:</b> ${escapeHtml(plan.framework_base || 'Ninguno (sitio estático)')}</div>
      <div style="font-size:12px;margin-top:2px;"><b>Motor recomendado:</b> ${escapeHtml(plan.motor_recomendado)}</div>`;
    wrap.appendChild(cardFramework);

    wrap.appendChild(seccionSimple('Pasos sugeridos', plan.pasos.map((p, i) => `<div style="margin-bottom:4px;">${i + 1}. ${escapeHtml(p)}</div>`).join('')));

    wrap.appendChild(seccionSimple('Estructura de carpetas sugerida', r.estructura_carpetas_sugerida.map((ruta) => `<div style="font-family:monospace;font-size:11px;">${escapeHtml(ruta)}</div>`).join('')));

    const resumenTecnico = {
      'Scripts detectados': r.orden_carga.scripts.length,
      'Hojas CSS detectadas': r.orden_carga.hojas_css.length,
      'CSS crítico / diferido': `${r.css.hojas_criticas.length} / ${r.css.hojas_diferidas.length}`,
      'Sprites CSS detectados': r.assets_especiales.sprites_css.length,
      'SVG inline': r.assets_especiales.svg.inline_total,
      'JSON embebido': r.assets_especiales.json.scripts_embebidos.length,
      '@keyframes definidos': r.animaciones.keyframes_definidos.length,
      'Custom elements': r.custom_elements.length,
      'Shadow DOM abierto': r.shadow_dom.total_abiertos_detectados,
    };
    wrap.appendChild(seccionSimple('Resumen técnico detectado', tablaDe(resumenTecnico).outerHTML));

    if (!r.framework.analisis_disponible) {
      const aviso = document.createElement('p');
      aviso.className = 'api-empty';
      aviso.textContent = 'ℹ️ ' + r.framework.nota;
      wrap.appendChild(aviso);
    }

    const btnDescargar = document.createElement('button');
    btnDescargar.className = 'action small secondary';
    btnDescargar.textContent = '⬇️ Descargar plan de reconstrucción (.json)';
    btnDescargar.onclick = () => descargarArchivo(JSON.stringify(r, null, 2), 'plan-reconstruccion.json', 'application/json');
    wrap.appendChild(btnDescargar);

    return wrap;
  }

  // Panel independiente, accesible directamente desde el popup (botón
  // "📊 Análisis"), sin necesidad de seleccionar antes un elemento de la
  // página. El análisis en sí vive en window.CDEAnalysis y se ejecuta una
  // sola vez por carga de página; este panel solo lo consulta y lo dibuja.
  async function mostrarPanelAnalisis() {
    const panel = await mostrarPanelCargando();
    headerPanel(panel, '📊 Análisis de la página', location.hostname);

    if (!window.CDEAnalysis) {
      const aviso = document.createElement('p');
      aviso.className = 'api-empty';
      aviso.textContent = 'El módulo de análisis no está disponible en esta página.';
      panel.appendChild(aviso);
      return;
    }

    const resultado = await window.CDEAnalysis.analizar();
    const datosExploradores = await obtenerSiteAuditCacheado();
    
    if (window.CDEWorkspace) {
      const snapshot = {
        analisis: resultado,
        exploradores: datosExploradores,
        api: window.CDEApiInspector ? window.CDEApiInspector.obtenerCapturas() : [],
        eventos: window.CDEEventsInspector ? window.CDEEventsInspector.generarResumen() : null,
        dom: typeof capturarArbol === 'function' ? capturarArbol() : null
      };
      
      window.CDEWorkspace.guardarExtraccion(
        { tipo: 'auditoria_completa' },
        { titulo: 'Auditoría: ' + location.hostname, snapshotCompleto: snapshot }
      );
    }
    
    await dibujarPanelAnalisis(resultado);
  }

  async function dibujarPanelAnalisis(resultado) {
    const panel = await crearPanelBase();
    // RONDA 17: fila de metadatos bajo el header con URL, framework
    // principal detectado, hora del análisis y peso aproximado. Todos los
    // valores ya vienen calculados en `resultado` (window.CDEAnalysis);
    // esto es solo presentación, no agrega ningún cálculo nuevo.
    const horaAnalisis = resultado.timestamp
      ? new Date(resultado.timestamp).toLocaleTimeString()
      : null;
    headerPanel(panel, '📊 Análisis de la página', location.hostname, [
      { icon: '🔗', label: 'URL', valor: resultado.url },
      { icon: '🧩', label: 'Framework principal', valor: resultado.frameworks[0] && resultado.frameworks[0].nombre },
      { icon: '🕐', label: 'Analizado a las', valor: horaAnalisis },
      { icon: '⚖️', label: 'Peso aproximado', valor: formatearBytes(resultado.estadisticas.pesoAproximadoBytes) },
      { icon: '🗂️', label: 'Assets detectados', valor: resultado.estadisticas.assets },
    ]);

    crearEstadisticas(panel, [
      { icon: '🧩', label: 'Frameworks', valor: resultado.frameworks.length },
      { icon: '🎨', label: 'Librerías CSS', valor: resultado.librerias.length },
      { icon: '🖼️', label: 'Assets', valor: resultado.estadisticas.assets },
      { icon: '🌳', label: 'Nodos', valor: resultado.estadisticas.nodos },
      { icon: '⚖️', label: 'Peso aprox.', valor: formatearBytes(resultado.estadisticas.pesoAproximadoBytes) },
    ]);

    // RONDA 15 (PARTE 2): la auditoría técnica (CSS/fuentes/SVG/recursos/
    // globals/storage) se pide UNA sola vez y se cachea (obtenerSiteAuditCacheado),
    // reutilizando exactamente el mismo dato que ya usa "Exportar proyecto".
    // Si algún módulo no está cargado, los exploradores muestran un aviso
    // (mensajeNoDisponible) en vez de fallar.
    const datosExploradores = await obtenerSiteAuditCacheado();

    crearTabs(panel, [
      { label: 'Resumen', render: () => renderResumenAnalisis(resultado) },
      { label: 'Frameworks', render: () => listaConDetalle(resultado.frameworks, 'No se detectó ningún framework de UI conocido.') },
      { label: 'Librerías CSS', render: () => listaConDetalle(resultado.librerias, 'No se detectó ninguna librería CSS conocida.') },
      { label: 'Recursos', render: () => renderRecursosAnalisis(resultado.recursos) },
      { label: 'Estadísticas', render: () => renderEstadisticasAnalisis(resultado.estadisticas) },
      { label: '🧱 Reconstrucción', render: () => renderReconstruccion() },
      { label: '📊 Dashboard', render: () => renderDashboardTecnico(resultado, datosExploradores) },
      { label: 'CSS Explorer', render: () => renderExplorerCSS(datosExploradores) },
      { label: 'Fuentes', render: () => renderExplorerFuentes(datosExploradores) },
      { label: 'SVG', render: () => renderExplorerSVG(datosExploradores) },
      { label: 'Recursos avanzados', render: () => renderExplorerRecursos(datosExploradores) },
      { label: 'Almacenamiento', render: () => renderExplorerStorage(datosExploradores) },
      { label: 'Globals', render: () => renderExplorerGlobals(datosExploradores) },
      { label: '⚖️ Comparar', render: () => renderTabComparar() },
      { label: '🤖 AI Context Studio', render: () => window.CDEAIWorkspace ? window.CDEAIWorkspace.renderWorkspace() : (() => { const div = document.createElement('div'); div.textContent = 'Módulo no cargado'; return div; })() },
      { label: '🖼️ Media Assets', render: () => window.CDEMediaAssets ? window.CDEMediaAssets.renderTab() : (() => { const div = document.createElement('div'); div.textContent = 'Módulo no cargado'; return div; })() }
    ]);

    const footer = document.createElement('div');
    footer.className = 'footer-actions';

    const btnRecalcular = document.createElement('button');
    btnRecalcular.className = 'action small secondary';
    btnRecalcular.textContent = '🔄 Recalcular análisis';
    btnRecalcular.onclick = async () => {
      mostrarToast('🔎 Analizando la página de nuevo...');
      invalidarSiteAuditCache();
      const nuevo = await window.CDEAnalysis.analizar(true);
      await dibujarPanelAnalisis(nuevo);
    };
    footer.appendChild(btnRecalcular);

    const btnDescargar = document.createElement('button');
    btnDescargar.className = 'action small';
    btnDescargar.textContent = '⬇️ Descargar análisis (.json)';
    btnDescargar.onclick = () => descargarArchivo(JSON.stringify(resultado, null, 2), 'analisis-pagina.json', 'application/json');
    footer.appendChild(btnDescargar);

    panel.appendChild(footer);
  }

  // RONDA 16.2: Workspace y Productividad
  async function mostrarPanelWorkspace() {
    const panel = await crearPanelBase();
    headerPanel(panel, '🎯 Workspace', 'Historial, Favoritos y Productividad');

    if (!window.CDEWorkspace) {
      const aviso = document.createElement('p');
      aviso.className = 'api-empty';
      aviso.textContent = 'El módulo de Workspace no está disponible en esta página.';
      panel.appendChild(aviso);
      return;
    }

    const container = document.createElement('div');
    container.style.cssText = 'flex: 1; display: flex; flex-direction: column; overflow: hidden;';
    panel.appendChild(container);

    window.CDEWorkspace.renderDashboard(container);
  }

  // Auto-guardado en el Workspace al extraer elementos
  // Sobrescribimos el botón de "Copiar al portapapeles" y "Descargar como proyecto"
  // para que también guarden en el historial, o modificamos analizarElemento?
  // Lo más limpio es escuchar cuando se hace una descarga o copia, pero es más
  // fácil si lo inyectamos al final de generarCSS o en analizarElemento.



  // ==========================================================================


  function renderTabComparar() {
    const wrap = document.createElement('div');
    wrap.className = 'cde-diff-tab';
    
    if (!window.CDEWorkspace) {
      wrap.innerHTML = '<p class="api-empty">Workspace no disponible. Habilita el guardado de historial para comparar snapshots.</p>';
      return wrap;
    }

    const state = {
      snapshotA: null, // "actual" por defecto
      snapshotB: null,
      historial: [],
      diff: null
    };

    const ui = document.createElement('div');
    wrap.appendChild(ui);

    async function loadData() {
      state.historial = (await window.CDEWorkspace.obtenerHistorial()).filter(e => e.snapshotCompleto);
      
      const resultadoA = window.CDEAnalysis ? await window.CDEAnalysis.analizar(false) : null;
      const exploradoresA = typeof obtenerSiteAuditCacheado === 'function' ? await obtenerSiteAuditCacheado(false) : null;
      state.snapshotA = {
        meta: { url: location.href, hostname: location.hostname, timestamp: Date.now() },
        analisis: resultadoA,
        exploradores: exploradoresA,
        api: window.CDEApiInspector ? window.CDEApiInspector.obtenerCapturas() : [],
        eventos: window.CDEEventsInspector ? window.CDEEventsInspector.generarResumen() : null,
        dom: typeof capturarArbol === 'function' ? capturarArbol() : null
      };

      renderSelectors();
    }

    function renderSelectors() {
      if (state.historial.length === 0) {
        ui.innerHTML = '<p class="api-empty">No hay auditorías guardadas con snapshot completo. Realiza una auditoría y guárdala para poder compararla.</p>';
        return;
      }

      ui.innerHTML = `
        <div style="padding: 16px; background: #f9f9f9; border-bottom: 1px solid #ddd; margin-bottom: 16px;">
          <h3 style="margin-top:0;">Seleccionar auditorías a comparar</h3>
          <div style="display:flex; gap: 16px; align-items: center;">
            <div style="flex:1;">
              <label style="display:block; font-size: 12px; color:#666; margin-bottom: 4px;">Auditoría Base (A)</label>
              <select id="diff-sel-a" style="width:100%; padding: 6px; border:1px solid #ccc; border-radius:4px;">
                <option value="actual">Página Actual (${state.snapshotA.meta.hostname})</option>
                ${state.historial.map(h => `<option value="${h.id}">${escapeHtml(h.titulo)} (${new Date(h.fecha).toLocaleString()})</option>`).join('')}
              </select>
            </div>
            <div style="font-size: 20px; color:#999; padding-top: 18px;">vs</div>
            <div style="flex:1;">
              <label style="display:block; font-size: 12px; color:#666; margin-bottom: 4px;">Auditoría a Comparar (B)</label>
              <select id="diff-sel-b" style="width:100%; padding: 6px; border:1px solid #ccc; border-radius:4px;">
                <option value="">-- Seleccionar --</option>
                ${state.historial.map(h => `<option value="${h.id}">${escapeHtml(h.titulo)} (${new Date(h.fecha).toLocaleString()})</option>`).join('')}
              </select>
            </div>
            <div style="padding-top: 18px;">
              <button id="diff-run-btn" class="action primary" disabled>Comparar</button>
            </div>
          </div>
        </div>
        <div id="diff-results"></div>
      `;

      const selA = ui.querySelector('#diff-sel-a');
      const selB = ui.querySelector('#diff-sel-b');
      const runBtn = ui.querySelector('#diff-run-btn');

      selA.onchange = checkReady;
      selB.onchange = checkReady;
      
      function checkReady() {
        runBtn.disabled = !selA.value || !selB.value;
      }
      checkReady();

      runBtn.onclick = async () => {
        let snapA = selA.value === 'actual' ? state.snapshotA : state.historial.find(h => h.id === selA.value).snapshotCompleto;
        let snapB = state.historial.find(h => h.id === selB.value).snapshotCompleto;

        if (snapA === true && window.CDEWorkspace) {
           snapA = await window.CDEWorkspace.obtenerSnapshot(selA.value);
        }
        if (snapB === true && window.CDEWorkspace) {
           snapB = await window.CDEWorkspace.obtenerSnapshot(selB.value);
        }
        
        // Add meta if missing (legacy)
        if (!snapA.meta) snapA.meta = { url: snapA.analisis?.url || snapA.url, hostname: snapA.hostname || 'Local', timestamp: snapA.fecha || Date.now() };
        if (!snapB.meta) snapB.meta = { url: snapB.analisis?.url || snapB.url, hostname: snapB.hostname || 'Local', timestamp: snapB.fecha || Date.now() };

        state.diff = window.CDEDiffEngine.comparar(snapA, snapB);
        renderDiffResults();
      };
    }

    function renderDiffResults() {
      const resDiv = ui.querySelector('#diff-results');
      resDiv.innerHTML = '';
      const diff = state.diff;

      // Resumen estadisticas
      const stats = document.createElement('div');
      stats.style.marginBottom = '16px';
      resDiv.appendChild(stats);
      crearEstadisticas(stats, [
        { icon: '🎨', label: 'CSS (Reglas)', valor: diff.resumen.css },
        { icon: '🖼️', label: 'Recursos', valor: diff.resumen.resources },
        { icon: '🌐', label: 'API', valor: diff.resumen.api },
        { icon: '⚡', label: 'Eventos', valor: diff.resumen.events },
        { icon: '🌳', label: 'DOM', valor: diff.resumen.dom }
      ]);

      function renderDiffCategory(title, listAgg, listDel, listMod, renderFn) {
        if (listAgg.length === 0 && listDel.length === 0 && listMod.length === 0) return;
        
        const catWrap = document.createElement('div');
        catWrap.style.marginBottom = '8px';
        
        const count = listAgg.length + listDel.length + listMod.length;
        const body = document.createElement('div');
        body.style.display = 'flex';
        body.style.flexDirection = 'column';
        body.style.gap = '8px';
        
        if (listAgg.length > 0) {
          const b = document.createElement('div');
          b.innerHTML = `<h4 style="margin:0 0 8px; color:var(--cde-success);"><span aria-hidden="true">+</span> Agregados (${listAgg.length})</h4>`;
          const listaLazy = crearListaLazy(listAgg, item => renderFn(item, 'add')); b.appendChild(listaLazy.contenedor);
          body.appendChild(b);
        }
        if (listDel.length > 0) {
          const b = document.createElement('div');
          b.innerHTML = `<h4 style="margin:0 0 8px; color:var(--cde-danger);"><span aria-hidden="true">-</span> Eliminados (${listDel.length})</h4>`;
          const listaLazy = crearListaLazy(listDel, item => renderFn(item, 'del')); b.appendChild(listaLazy.contenedor);
          body.appendChild(b);
        }
        if (listMod.length > 0) {
          const b = document.createElement('div');
          b.innerHTML = `<h4 style="margin:0 0 8px; color:var(--cde-warning);"><span aria-hidden="true">~</span> Modificados (${listMod.length})</h4>`;
          const listaLazy = crearListaLazy(listMod, item => renderFn(item, 'mod')); b.appendChild(listaLazy.contenedor);
          body.appendChild(b);
        }

        const sec = seccionColapsable(title, count, body, false);
        catWrap.appendChild(sec);
        resDiv.appendChild(catWrap);
      }

      renderDiffCategory('Reglas CSS', diff.css.reglas.agregadas, diff.css.reglas.eliminadas, diff.css.reglas.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '8px'; div.style.border = '1px solid #eee'; div.style.marginBottom = '4px';
        div.style.background = type === 'add' ? '#e8f5e9' : (type === 'del' ? '#ffebee' : '#fff3e0');
        if (type === 'mod') {
          div.innerHTML = `<strong>${escapeHtml(item.a.selector)}</strong><br>
            <span style="color:var(--cde-danger)">- ${escapeHtml(item.a.cssText)}</span><br>
            <span style="color:var(--cde-success)">+ ${escapeHtml(item.b.cssText)}</span>`;
        } else {
          div.innerHTML = `<strong>${escapeHtml(item.selector)}</strong><br><code>${escapeHtml(item.cssText)}</code>`;
        }
        return div;
      });

      renderDiffCategory('Variables CSS', diff.cssVars.agregadas, diff.cssVars.eliminadas, diff.cssVars.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        if (type === 'mod') {
          div.innerHTML = `<strong>${escapeHtml(item.nombre)}</strong>: <del>${escapeHtml(item.a)}</del> &rarr; <span>${escapeHtml(item.b)}</span>`;
        } else {
          div.innerHTML = `<strong>${escapeHtml(item.nombre)}</strong>: <span>${escapeHtml(item.valor)}</span>`;
        }
        return div;
      });

      renderDiffCategory('Fuentes (@font-face)', diff.fonts.agregadas, diff.fonts.eliminadas, diff.fonts.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        const getK = (f) => f.family + ' (' + f.weight + ' ' + f.style + ')';
        if (type === 'mod') {
          div.innerHTML = `<strong>${escapeHtml(getK(item.a))}</strong> src cambió`;
        } else {
          div.innerHTML = `<strong>${escapeHtml(getK(item))}</strong>`;
        }
        return div;
      });

      renderDiffCategory('Recursos', diff.resources.agregadas, diff.resources.eliminadas, diff.resources.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        if (type === 'mod') {
          div.innerHTML = `<span style="word-break:break-all;">${escapeHtml(item.a.url || item.a.src || item.a.href)}</span> (Tamaño cambió: ${formatearBytes(item.a.pesoBytes)} &rarr; ${formatearBytes(item.b.pesoBytes)})`;
        } else {
          div.innerHTML = `<span style="word-break:break-all;">${escapeHtml(item.url || item.src || item.href)}</span>`;
        }
        return div;
      });

      renderDiffCategory('Llamadas API', diff.api.agregadas, diff.api.eliminadas, diff.api.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        if (type === 'mod') {
          div.innerHTML = `<strong>${item.a.method}</strong> ${escapeHtml(item.a.url.split('?')[0])} (Status: ${item.a.status} &rarr; ${item.b.status})`;
        } else {
          div.innerHTML = `<strong>${item.method}</strong> ${escapeHtml(item.url.split('?')[0])}`;
        }
        return div;
      });

      renderDiffCategory('Eventos DOM', diff.events.agregadas, diff.events.eliminadas, diff.events.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        if (type === 'mod') {
          div.innerHTML = `<strong>${escapeHtml(item.a.tipo)}</strong>: ${item.a.count} &rarr; ${item.b.count}`;
        } else {
          div.innerHTML = `<strong>${escapeHtml(item.tipo)}</strong>: ${item.count}`;
        }
        return div;
      });

      renderDiffCategory('DOM (Tags)', diff.dom.agregadas, diff.dom.eliminadas, diff.dom.modificadas, (item, type) => {
        const div = document.createElement('div');
        div.style.padding = '4px 8px'; div.style.borderBottom = '1px solid #eee';
        if (type === 'mod') {
          div.innerHTML = `<strong>&lt;${escapeHtml(item.tag)}&gt;</strong>: ${item.a} &rarr; ${item.b} nodos`;
        } else {
          div.innerHTML = `<strong>&lt;${escapeHtml(item.tag)}&gt;</strong>: ${item.count} nodos`;
        }
        return div;
      });

      // Actions footer
      const footer = document.createElement('div');
      footer.className = 'footer-actions';
      footer.style.marginTop = '16px';
      
      const btnJson = document.createElement('button');
      btnJson.className = 'action small';
      btnJson.textContent = '⬇️ Descargar JSON (diff-report.json)';
      btnJson.onclick = () => descargarArchivo(JSON.stringify(diff, null, 2), 'diff-report.json', 'application/json');
      footer.appendChild(btnJson);
      
      const btnMd = document.createElement('button');
      btnMd.className = 'action small';
      btnMd.textContent = '⬇️ Descargar Reporte (DIFF.md)';
      btnMd.onclick = () => descargarArchivo(window.CDEDiffEngine.generarMarkdown(diff), 'DIFF.md', 'text/markdown');
      footer.appendChild(btnMd);
      
      resDiv.appendChild(footer);
    }

    loadData();
    return wrap;
  }


  if (window.CDEDiffEngine) {
    window.CDEDiffEngine.iniciarComparacion = (idB) => {
      // Abre el panel de analisis
      mostrarPanelAnalisis().then(() => {
        // busca el tab de Comparar y hace clic
        setTimeout(() => {
           const container = shadowRoot || document;
           const tabs = Array.from(container.querySelectorAll('.tab-btn'));
           const compararTab = tabs.find(t => t.textContent.includes('Comparar'));
           if (compararTab) {
             compararTab.click();
             if (idB) {
               // Preselecciona
               setTimeout(() => {
                 const selB = shadowRoot ? shadowRoot.getElementById('diff-sel-b') : document.getElementById('diff-sel-b');
                 if (selB) {
                   selB.value = idB;
                   selB.dispatchEvent(new Event('change'));
                 }
               }, 200);
             }
           }
        }, 300);
      });
    };
  }

  // Inject floating button
  function initBotonFlotante() {
    if (document.getElementById('cde-main-flotante')) return;
    const btn = document.createElement('div');
    btn.id = 'cde-main-flotante';
    btn.innerHTML = '🔍';
    btn.title = 'Activar/Desactivar Selector (Copiador de Diseño Exacto)';
    btn.style.cssText = 'position:fixed;bottom:16px;right:16px;width:40px;height:40px;background:#2563eb;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;z-index:999999998;box-shadow:0 4px 6px -1px rgba(0,0,0,0.2);user-select:none;transition:transform 0.1s;';
    
    btn.addEventListener('mouseenter', () => btn.style.transform = 'scale(1.1)');
    btn.addEventListener('mouseleave', () => btn.style.transform = 'scale(1)');
    btn.addEventListener('click', () => {
      if (picking) desactivarSelector();
      else activarSelector();
    });
    
    if (document.body) {
      document.body.appendChild(btn);
    } else {
      document.addEventListener('DOMContentLoaded', () => document.body.appendChild(btn));
    }
  }

  let activeHighlight = null;
  let activeHighlightObserver = null;

  window.CDEUbicar = function(el) {
    if (el && el.nodeType === 3) el = el.parentElement;
    if (!el || !el.getBoundingClientRect) return;
    
    // Smooth scroll to the element
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Clear previous highlight
    if (activeHighlight) {
      activeHighlight.remove();
      activeHighlight = null;
    }
    if (activeHighlightObserver) {
      window.removeEventListener('scroll', activeHighlightObserver, true);
      window.removeEventListener('resize', activeHighlightObserver, true);
      activeHighlightObserver = null;
    }

    // Create highlight overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; z-index:2147483647; pointer-events:none; border:2px solid #3b82f6; background:rgba(59, 130, 246, 0.1); box-sizing:border-box; transition:all 0.1s ease-out;';
    
    // Create label
    const label = document.createElement('div');
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    const id = el.id ? '#' + el.id : '';
    const cls = typeof el.className === 'string' && el.className ? '.' + el.className.split(' ').join('.') : '';
    const rect = el.getBoundingClientRect();
    
    label.textContent = `${tag}${id}${cls} ${Math.round(rect.width)}x${Math.round(rect.height)}`;
    label.style.cssText = 'position:absolute; top:-24px; left:-2px; background:#3b82f6; color:#fff; font-size:11px; font-family:monospace; padding:2px 6px; border-radius:4px 4px 0 0; white-space:nowrap; max-width:90vw; overflow:hidden; text-overflow:ellipsis;';
    
    overlay.appendChild(label);
    document.documentElement.appendChild(overlay);
    activeHighlight = overlay;

    // Update position
    const updatePosition = () => {
      if (!el.isConnected) {
        if (activeHighlight) activeHighlight.remove();
        if (activeHighlightObserver) {
          window.removeEventListener('scroll', activeHighlightObserver, true);
          window.removeEventListener('resize', activeHighlightObserver, true);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      overlay.style.top = r.top + 'px';
      overlay.style.left = r.left + 'px';
      overlay.style.width = r.width + 'px';
      overlay.style.height = r.height + 'px';
      label.textContent = `${tag}${id}${cls} ${Math.round(r.width)}x${Math.round(r.height)}`;
      if (r.top < 24) {
        label.style.top = '0px';
        label.style.left = '0px';
        label.style.borderRadius = '0 0 4px 0';
      } else {
        label.style.top = '-24px';
        label.style.left = '-2px';
        label.style.borderRadius = '4px 4px 0 0';
      }
    };
    
    updatePosition();
    
    activeHighlightObserver = () => {
      requestAnimationFrame(updatePosition);
    };
    
    window.addEventListener('scroll', activeHighlightObserver, true);
    window.addEventListener('resize', activeHighlightObserver, true);
  };

  window.CDEUbicar.limpiar = function() {
    if (activeHighlight) {
      activeHighlight.remove();
      activeHighlight = null;
    }
    if (activeHighlightObserver) {
      window.removeEventListener('scroll', activeHighlightObserver, true);
      window.removeEventListener('resize', activeHighlightObserver, true);
      activeHighlightObserver = null;
    }
  };

  initBotonFlotante();
})();
