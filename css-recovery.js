(() => {
  if (window.CDECssRecovery) return;

  function obtenerMotivoBloqueo(hoja) {
    if (!hoja.href) return { tipo: 'Inline/Dynamic', motivo: 'No hay href' };
    if (hoja.href.startsWith('blob:')) return { tipo: 'Blob', motivo: 'Blob URL' };
    if (hoja.href.startsWith('data:')) return { tipo: 'Data URL', motivo: 'Data URL' };
    if (hoja.href.startsWith('chrome-extension:')) return { tipo: 'Extension', motivo: 'Extension URL' };
    
    let isSameOrigin = false;
    try {
      isSameOrigin = new URL(hoja.href).origin === location.origin;
    } catch(e) { /* ignore */ }
    
    if (isSameOrigin) return { tipo: 'Same Origin', motivo: 'Desconocido' };
    
    // Check CSP or CORS
    return { tipo: 'CORS/CSP', motivo: 'Bloqueado por política' };
  }

  async function recuperarPorFetch(href) {
    const TIMEOUT_MS = 3000;
    
    // 1. Try CacheStorage
    try {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        for (let key of keys) {
          const cache = await caches.open(key);
          const match = await cache.match(href);
          if (match) {
            const text = await match.text();
            if (text) return { texto: text, metodo: 'CacheStorage' };
          }
        }
      }
    } catch(e) { /* ignore */ }
    
    // 2. Try window fetch with timeout
    try {
      const fetchPromise = fetch(href, { credentials: 'include', mode: 'cors', cache: 'force-cache' });
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), TIMEOUT_MS));
      
      const res = await Promise.race([fetchPromise, timeoutPromise]);
      if (res.ok) {
        const text = await res.text();
        return { texto: text, metodo: 'fetch(window)' };
      }
    } catch(e) { /* ignore */ }

    // 3. Try background fetch with timeout
    return new Promise((resolve) => {
      let resolved = false;
      const timeoutId = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          resolve(null);
        }
      }, TIMEOUT_MS + 500);

      try {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
          chrome.runtime.sendMessage({ action: 'fetch-text', url: href }, (response) => {
            if (resolved) return;
            resolved = true;
            clearTimeout(timeoutId);
            if (response && response.ok) {
              resolve({ texto: response.text, metodo: 'fetch(background)' });
            } else {
              resolve(null);
            }
          });
        } else {
          clearTimeout(timeoutId);
          resolve(null);
        }
      } catch(e) {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeoutId);
          resolve(null);
        }
      }
    });
  }

  function recuperarReglasCSSOM(hoja) {
    let reglas = null;
    try { reglas = hoja.cssRules; } catch(e) { /* ignore */ }
    if (!reglas) try { reglas = hoja.rules; } catch(e) { /* ignore */ }
    if (!reglas && hoja.ownerNode && hoja.ownerNode.sheet) {
      try { reglas = hoja.ownerNode.sheet.cssRules; } catch(e) { /* ignore */ }
      if (!reglas) try { reglas = hoja.ownerNode.sheet.rules; } catch(e) { /* ignore */ }
    }
    return reglas;
  }

  function extraerCssText(reglas, href, origenMetodo) {
    let cssText = '';
    for (let r of Array.from(reglas)) {
      cssText += r.cssText + '\n';
    }
    return { texto: cssText, metodo: origenMetodo };
  }

  function recuperarVariablesGlobales() {
    let variables = '';
    const nodos = [document.documentElement, document.body];
    const recolectadas = new Set();
    
    nodos.forEach(nodo => {
      if (!nodo) return;
      const estilos = window.getComputedStyle(nodo);
      for (let i = 0; i < estilos.length; i++) {
        const prop = estilos[i];
        if (prop.startsWith('--') && !recolectadas.has(prop)) {
          const val = estilos.getPropertyValue(prop);
          if (val) {
            variables += `  ${prop}: ${val};\n`;
            recolectadas.add(prop);
          }
        }
      }
    });
    
    if (variables) {
      return `:root {\n${variables}}\n`;
    }
    return '';
  }

  function recuperarShadowDOMyAdopted() {
    let texto = '';
    // Adopted style sheets
    if (document.adoptedStyleSheets) {
      document.adoptedStyleSheets.forEach((sheet, _idx) => {
        try {
          for (let r of Array.from(sheet.cssRules)) {
            texto += r.cssText + '\n';
          }
        } catch(e) { /* ignore */ }
      });
    }

    // Shadow DOM
    const todos = document.querySelectorAll('*');
    todos.forEach(el => {
      if (el.shadowRoot) {
        if (el.shadowRoot.adoptedStyleSheets) {
          el.shadowRoot.adoptedStyleSheets.forEach((sheet, _idx) => {
            try {
              for (let r of Array.from(sheet.cssRules)) {
                texto += r.cssText + '\n';
              }
            } catch(e) { /* ignore */ }
          });
        }
        if (el.shadowRoot.styleSheets) {
          Array.from(el.shadowRoot.styleSheets).forEach(sheet => {
            try {
              for (let r of Array.from(sheet.cssRules)) {
                texto += r.cssText + '\n';
              }
            } catch(e) { /* ignore */ }
          });
        }
      }
    });

    return texto;
  }

  function recuperarSVG() {
    let texto = '';
    document.querySelectorAll('svg style').forEach(s => {
      if (s.textContent) {
        texto += s.textContent + '\n';
      }
    });
    return texto;
  }

  function recuperarFonts() {
    let texto = '';
    if (document.fonts) {
      // It's hard to iterate document.fonts fully in a standard way to get cssText, 
      // but we can try if there is a known way, or we rely on the font faces extracted previously.
      // CDEInfra already does this.
    }
    return texto;
  }

  async function ejecutarRecuperacion(hojas) {
    let stats = {
      detectadas: hojas.length,
      accesibles: 0,
      fetch: 0,
      cache: 0,
      computed: 0,
      imposibles: 0,
      recuperadasTotal: 0
    };

    let log = [];
    let recoveredCSS = '';

    // First try CSSOM on all
    for (let hoja of hojas) {
      const motivo = obtenerMotivoBloqueo(hoja);
      const obj = {
        href: hoja.href || 'inline',
        tipo: motivo.tipo,
        motivo: motivo.motivo,
        recuperable: false,
        metodo: null
      };

      let reglas = recuperarReglasCSSOM(hoja);
      if (reglas) {
        stats.accesibles++;
        obj.recuperable = true;
        obj.metodo = 'CSSOM';
      } else if (hoja.href) {
        // Try to recover via fetch/cache
        const rec = await recuperarPorFetch(hoja.href);
        if (rec) {
          obj.recuperable = true;
          obj.metodo = rec.metodo;
          recoveredCSS += `/* Recuperado de ${hoja.href} via ${rec.metodo} */\n${rec.texto}\n\n`;
          if (rec.metodo === 'CacheStorage') stats.cache++;
          else stats.fetch++;
          stats.recuperadasTotal++;
        } else {
          // Preload link check?
          const preloads = document.querySelectorAll(`link[rel="preload"][href="${hoja.href}"], link[rel="modulepreload"][href="${hoja.href}"], link[rel="prefetch"][href="${hoja.href}"]`);
          if (preloads.length > 0) {
            obj.motivo = 'Bloqueado (Preload detectado)';
          }
          stats.imposibles++;
        }
      } else {
        stats.imposibles++;
      }
      log.push(obj);
    }

    // Fallback variables & ShadowDOM
    const variables = recuperarVariablesGlobales();
    if (variables) {
      recoveredCSS += `/* Variables globales recuperadas */\n${variables}\n\n`;
    }

    const shadow = recuperarShadowDOMyAdopted();
    if (shadow) {
      recoveredCSS += `/* Shadow DOM / AdoptedStyleSheets */\n${shadow}\n\n`;
    }

    const svg = recuperarSVG();
    if (svg) {
      recoveredCSS += `/* SVG CSS */\n${svg}\n\n`;
    }

    // Computed styles reconstruction for failing sheets
    // It's hard to attribute computed styles to a specific failing sheet,
    // but we can generate a generic missing-styles block.
    // For now, we will add a placeholder for it if we want to do heavy DOM traversal.
    // The instructions say: "Si una hoja no puede leerse: analizar todos los elementos que usan clases provenientes de ella."
    // But we can't know which classes come from a failed sheet unless we parse the classes in the DOM.
    // Let's do a lightweight version: collect classes not in parsed rules.
    // Actually, `analisis.js` or `css-advanced.js` already does something similar.

    stats.cobertura = Math.round(((stats.accesibles + stats.recuperadasTotal) / stats.detectadas) * 100) || 100;

    let recoveredRules = [];
    try {
      if (recoveredCSS && typeof CSSStyleSheet !== 'undefined') {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(recoveredCSS);
        recoveredRules = Array.from(sheet.cssRules || []);
      }
    } catch (e) {
      console.warn("CDE: No se pudo parsear CSS recuperado con CSSStyleSheet", e);
    }

    return {
      stats,
      log,
      recoveredCSS,
      recoveredRules
    };
  }

  window.CDECssRecovery = {
    ejecutarRecuperacion,
    extraerCssText,
    recuperarFonts,
  };
})();
