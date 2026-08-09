// ============================================================================
// RONDA 16 — PARTE 1: MOTOR DE COMPARACIÓN (DIFF ENGINE)
// ============================================================================

(() => {
  if (window.CDEDiffEngine) return;

  function comparar(snapA, snapB) {
    const diff = {
      meta: {
        A: { url: snapA.url || 'Actual', hostname: snapA.hostname || 'Actual', timestamp: snapA.timestamp || Date.now() },
        B: { url: snapB.url, hostname: snapB.hostname, timestamp: snapB.timestamp }
      },
      css: {
        reglas: { agregadas: [], eliminadas: [], modificadas: [] },
        media: { agregadas: [], eliminadas: [], modificadas: [] },
        supports: { agregadas: [], eliminadas: [], modificadas: [] },
        layer: { agregadas: [], eliminadas: [], modificadas: [] },
        keyframes: { agregadas: [], eliminadas: [], modificadas: [] }
      },
      cssVars: { agregadas: [], eliminadas: [], modificadas: [] },
      fonts: { agregadas: [], eliminadas: [], modificadas: [] },
      resources: { agregadas: [], eliminadas: [], modificadas: [] },
      api: { agregadas: [], eliminadas: [], modificadas: [] },
      dom: { agregadas: [], eliminadas: [], modificadas: [] },
      events: { agregadas: [], eliminadas: [], modificadas: [] },
      storage: { agregadas: [], eliminadas: [] }, // No comparamos valores
      globals: { agregadas: [], eliminadas: [], modificadas: [] },
      resumen: {}
    };

    // --- 1. CSS ---
    if (snapA.exploradores?.cssAvanzado && snapB.exploradores?.cssAvanzado) {
      const cssA = snapA.exploradores.cssAvanzado;
      const cssB = snapB.exploradores.cssAvanzado;
      
      const reglasA = new Map((cssA.reglas || []).map(r => [r.selector + r.media + r.layer, r]));
      const reglasB = new Map((cssB.reglas || []).map(r => [r.selector + r.media + r.layer, r]));
      
      for (const [key, rA] of reglasA.entries()) {
        if (!reglasB.has(key)) {
          diff.css.reglas.eliminadas.push(rA);
        } else {
          const rB = reglasB.get(key);
          if (rA.cssText !== rB.cssText) {
            diff.css.reglas.modificadas.push({ a: rA, b: rB });
          }
        }
      }
      for (const [key, rB] of reglasB.entries()) {
        if (!reglasA.has(key)) diff.css.reglas.agregadas.push(rB);
      }

      // Arrays simples como mediaQueries, supportsBlocks, etc.
      ['mediaQueries', 'supportsBlocks', 'layers', 'keyframes'].forEach(tipo => {
        const t = tipo === 'mediaQueries' ? 'media' : (tipo === 'supportsBlocks' ? 'supports' : (tipo === 'layers' ? 'layer' : 'keyframes'));
        const aKeys = new Set(cssA[tipo] || []);
        const bKeys = new Set(cssB[tipo] || []);
        
        aKeys.forEach(k => { if (!bKeys.has(k)) diff.css[t].eliminadas.push(k); });
        bKeys.forEach(k => { if (!aKeys.has(k)) diff.css[t].agregadas.push(k); });
      });
      
      // cssVars (variablesDocumento)
      const varsA = new Map((cssA.variablesDocumento || []).map(v => [v.nombre, v.valor]));
      const varsB = new Map((cssB.variablesDocumento || []).map(v => [v.nombre, v.valor]));
      
      for (const [nombre, valorA] of varsA.entries()) {
        if (!varsB.has(nombre)) diff.cssVars.eliminadas.push({ nombre, valor: valorA });
        else if (varsB.get(nombre) !== valorA) diff.cssVars.modificadas.push({ nombre, a: valorA, b: varsB.get(nombre) });
      }
      for (const [nombre, valorB] of varsB.entries()) {
        if (!varsA.has(nombre)) diff.cssVars.agregadas.push({ nombre, valor: valorB });
      }
      
      // fonts (fontFace)
      const fontsA = new Map((cssA.fontFace || []).map(f => [f.family + f.weight + f.style, f]));
      const fontsB = new Map((cssB.fontFace || []).map(f => [f.family + f.weight + f.style, f]));
      for (const [key, fA] of fontsA.entries()) {
        if (!fontsB.has(key)) diff.fonts.eliminadas.push(fA);
        else if (fA.src !== fontsB.get(key).src) diff.fonts.modificadas.push({ a: fA, b: fontsB.get(key) });
      }
      for (const [key, fB] of fontsB.entries()) {
        if (!fontsA.has(key)) diff.fonts.agregadas.push(fB);
      }
    }

    // --- 2. Resources ---
    if (snapA.exploradores?.recursosDocumento && snapB.exploradores?.recursosDocumento) {
      const rA = snapA.exploradores.recursosDocumento;
      const rB = snapB.exploradores.recursosDocumento;
      // agrupar todos en mapas por URL
      const mR_A = new Map();
      const mR_B = new Map();
      Object.values(rA).forEach(arr => arr.forEach && arr.forEach(r => mR_A.set(r.url || r.src || r.href, r)));
      Object.values(rB).forEach(arr => arr.forEach && arr.forEach(r => mR_B.set(r.url || r.src || r.href, r)));
      
      for (const [url, resA] of mR_A.entries()) {
        if (!url) continue;
        if (!mR_B.has(url)) diff.resources.eliminadas.push(resA);
        else {
          const resB = mR_B.get(url);
          if (resA.pesoBytes !== resB.pesoBytes) diff.resources.modificadas.push({ a: resA, b: resB });
        }
      }
      for (const [url, resB] of mR_B.entries()) {
        if (url && !mR_A.has(url)) diff.resources.agregadas.push(resB);
      }
    }

    // --- 3. APIs ---
    if (snapA.api && snapB.api) {
      const apiA = new Map(snapA.api.map(r => [r.method + ':' + r.url.split('?')[0], r]));
      const apiB = new Map(snapB.api.map(r => [r.method + ':' + r.url.split('?')[0], r]));
      
      for (const [key, reqA] of apiA.entries()) {
        if (!apiB.has(key)) diff.api.eliminadas.push(reqA);
        else {
          const reqB = apiB.get(key);
          if (reqA.status !== reqB.status) diff.api.modificadas.push({ a: reqA, b: reqB });
        }
      }
      for (const [key, reqB] of apiB.entries()) {
        if (!apiA.has(key)) diff.api.agregadas.push(reqB);
      }
    }

    // --- 4. Eventos ---
    if (snapA.eventos && snapB.eventos) {
      // asumimos snap.eventos.resumen que es un array de { tipo, count }
      const evA = new Map((snapA.eventos.resumen || []).map(e => [e.tipo, e]));
      const evB = new Map((snapB.eventos.resumen || []).map(e => [e.tipo, e]));
      for (const [key, eA] of evA.entries()) {
        if (!evB.has(key)) diff.events.eliminadas.push(eA);
        else if (eA.count !== evB.get(key).count) diff.events.modificadas.push({ a: eA, b: evB.get(key) });
      }
      for (const [key, eB] of evB.entries()) {
        if (!evA.has(key)) diff.events.agregadas.push(eB);
      }
    }

    // --- 5. Storage ---
    if (snapA.exploradores?.siteAudit?.storageReport && snapB.exploradores?.siteAudit?.storageReport) {
      const stA = snapA.exploradores.siteAudit.storageReport;
      const stB = snapB.exploradores.siteAudit.storageReport;
      
      ['localStorage', 'sessionStorage', 'cookies', 'indexedDB'].forEach(tipo => {
        const getKeys = (obj) => {
          if (!obj) return [];
          if (Array.isArray(obj)) return obj.map(o => o.nombre || o.key);
          return Object.keys(obj);
        };
        const kA = new Set(getKeys(stA[tipo]));
        const kB = new Set(getKeys(stB[tipo]));
        
        kA.forEach(k => { if (!kB.has(k)) diff.storage.eliminadas.push({ tipo, clave: k }); });
        kB.forEach(k => { if (!kA.has(k)) diff.storage.agregadas.push({ tipo, clave: k }); });
      });
    }

    // --- 6. Globals ---
    if (snapA.exploradores?.siteAudit?.globalsReport && snapB.exploradores?.siteAudit?.globalsReport) {
      const glA = new Map((snapA.exploradores.siteAudit.globalsReport.windowKeys || []).map(g => [g.key, g]));
      const glB = new Map((snapB.exploradores.siteAudit.globalsReport.windowKeys || []).map(g => [g.key, g]));
      for (const [key, gA] of glA.entries()) {
        if (!glB.has(key)) diff.globals.eliminadas.push(gA);
        else if (gA.type !== glB.get(key).type) diff.globals.modificadas.push({ a: gA, b: glB.get(key) });
      }
      for (const [key, gB] of glB.entries()) {
        if (!glA.has(key)) diff.globals.agregadas.push(gB);
      }
    }

    // --- 7. DOM ---
    if (snapA.dom && snapB.dom) {
      // conteo basico de tags
      function contarTags(nodo, map) {
        if (nodo && nodo.tagName) {
          const t = nodo.tagName.toLowerCase();
          map.set(t, (map.get(t) || 0) + 1);
        }
        if (nodo.children) nodo.children.forEach(c => contarTags(c, map));
      }
      const mapA = new Map();
      const mapB = new Map();
      contarTags(snapA.dom, mapA);
      contarTags(snapB.dom, mapB);
      
      for (const [tag, countA] of mapA.entries()) {
        const countB = mapB.get(tag) || 0;
        if (countB === 0) diff.dom.eliminadas.push({ tag, count: countA });
        else if (countA !== countB) diff.dom.modificadas.push({ tag, a: countA, b: countB });
      }
      for (const [tag, countB] of mapB.entries()) {
        if (!mapA.has(tag)) diff.dom.agregadas.push({ tag, count: countB });
      }
    }

    // --- Resumen ---
    diff.resumen = {
      css: diff.css.reglas.agregadas.length + diff.css.reglas.eliminadas.length + diff.css.reglas.modificadas.length,
      cssVars: diff.cssVars.agregadas.length + diff.cssVars.eliminadas.length + diff.cssVars.modificadas.length,
      fonts: diff.fonts.agregadas.length + diff.fonts.eliminadas.length + diff.fonts.modificadas.length,
      resources: diff.resources.agregadas.length + diff.resources.eliminadas.length + diff.resources.modificadas.length,
      api: diff.api.agregadas.length + diff.api.eliminadas.length + diff.api.modificadas.length,
      events: diff.events.agregadas.length + diff.events.eliminadas.length + diff.events.modificadas.length,
      storage: diff.storage.agregadas.length + diff.storage.eliminadas.length,
      globals: diff.globals.agregadas.length + diff.globals.eliminadas.length + diff.globals.modificadas.length,
      dom: diff.dom.agregadas.length + diff.dom.eliminadas.length + diff.dom.modificadas.length
    };

    return diff;
  }
  
  function generarMarkdown(diff) {
    const d = (fecha) => new Date(fecha).toLocaleString();
    let md = `# Reporte de Comparación (Diff Engine)\n\n`;
    md += `**Snapshot A:** ${diff.meta.A.url} (${d(diff.meta.A.timestamp)})\n`;
    md += `**Snapshot B:** ${diff.meta.B.url} (${d(diff.meta.B.timestamp)})\n\n`;
    
    md += `## Resumen\n`;
    md += `- **Reglas CSS:** ${diff.resumen.css} cambios\n`;
    md += `- **Variables CSS:** ${diff.resumen.cssVars} cambios\n`;
    md += `- **Fuentes:** ${diff.resumen.fonts} cambios\n`;
    md += `- **Recursos:** ${diff.resumen.resources} cambios\n`;
    md += `- **Llamadas API:** ${diff.resumen.api} cambios\n`;
    md += `- **Eventos:** ${diff.resumen.events} cambios\n`;
    md += `- **Almacenamiento:** ${diff.resumen.storage} cambios\n`;
    md += `- **Globals:** ${diff.resumen.globals} cambios\n`;
    md += `- **DOM (Nodos):** ${diff.resumen.dom} cambios\n\n`;
    
    return md;
  }

  window.CDEDiffEngine = {
    comparar,
    generarMarkdown
  };

})();
