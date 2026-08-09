// ============================================================================
// RONDA 16 — PARTE 2: WORKSPACE Y PRODUCTIVIDAD
// ============================================================================
// Módulo aditivo para gestionar el historial de extracciones, favoritos,
// etiquetas, notas, buscador global, dashboard, configuración, atajos y
// barra de comandos.
// Implementación real utilizando chrome.storage.local (CDE_Workspace_History).
// ============================================================================

(() => {
  if (window.CDEWorkspace) return;

  const HISTORY_KEY = 'CDE_Workspace_History';
  const SETTINGS_KEY = 'CDE_Workspace_Settings';

  async function getHistorial() {
    return new Promise((resolve) => {
      chrome.storage.local.get([HISTORY_KEY], (res) => {
        resolve(res[HISTORY_KEY] || []);
      });
    });
  }

  async function setHistorial(historial) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [HISTORY_KEY]: historial }, resolve);
    });
  }

  // ---- API de Datos ----

  async function guardarExtraccion(extraccion, metadatosExtra = {}) {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    
    // Save snapshotCompleto separately if it exists
    let tieneSnapshot = false;
    if (metadatosExtra.snapshotCompleto) {
       tieneSnapshot = true;
       // Compress it to avoid taking too much space? We can just store it in a separate key.
       const snapshotKey = 'snapshot_' + id;
       try {
           const jsonStr = JSON.stringify(metadatosExtra.snapshotCompleto);
           let compressed = jsonStr;
           
           if (typeof CompressionStream !== 'undefined') {
               const stream = new Blob([jsonStr]).stream();
               const compressedStream = stream.pipeThrough(new CompressionStream("gzip"));
               const buffer = await new Response(compressedStream).arrayBuffer();
               
               // Uint8Array to base64
               const bytes = new Uint8Array(buffer);
               let binary = '';
               for (let i = 0; i < bytes.byteLength; i++) {
                   binary += String.fromCharCode(bytes[i]);
               }
               compressed = 'GZIP:' + btoa(binary);
           }
           
           await new Promise(resolve => {
               chrome.storage.local.set({ [snapshotKey]: compressed }, resolve);
           });
       } catch (e) {
           console.error("Error guardando snapshot separado", e);
       }
    }
    
    // Solo resumen en historial
    let resumenDatos = {
       etiqueta: extraccion.etiqueta,
       clases: extraccion.clases,
       id: extraccion.id,
       tipo: extraccion.tipo
    };

    const registro = {
      id,
      fecha: Date.now(),
      favorito: false,
      etiquetas: [],
      nota: '',
      titulo: metadatosExtra.titulo || extraccion.etiqueta || 'Auditoría',
      url: window.location.href,
      hostname: window.location.hostname,
      datos: resumenDatos,
      snapshotCompleto: tieneSnapshot // boolean flag
    };
    
    const historial = await getHistorial();
    historial.push(registro);
    if (historial.length > 50) {
      const removido = historial.shift();
      if (removido.snapshotCompleto) {
         chrome.storage.local.remove('snapshot_' + removido.id);
      }
    }
    
    await setHistorial(historial);
    return id;
  }

  async function obtenerHistorial() {
    return await getHistorial();
  }

  async function eliminarExtraccion(id) {
    let historial = await getHistorial();
    const item = historial.find(e => e.id === id);
    if (item && item.snapshotCompleto) {
       chrome.storage.local.remove('snapshot_' + id);
    }
    historial = historial.filter(e => e.id !== id);
    await setHistorial(historial);
  }

  async function actualizarCampo(id, campo, valor) {
    const historial = await getHistorial();
    const item = historial.find(e => e.id === id);
    if (item) {
      item[campo] = valor;
      await setHistorial(historial);
    }
  }

  async function getConfig(key, defaultValue = null) {
    return new Promise((resolve) => {
      chrome.storage.local.get([SETTINGS_KEY], (res) => {
        const settings = res[SETTINGS_KEY] || {};
        resolve(settings[key] !== undefined ? settings[key] : defaultValue);
      });
    });
  }

  async function setConfig(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.get([SETTINGS_KEY], (res) => {
        const settings = res[SETTINGS_KEY] || {};
        settings[key] = value;
        chrome.storage.local.set({ [SETTINGS_KEY]: settings }, resolve);
      });
    });
  }

  async function exportarTodo() {
    const extracciones = await obtenerHistorial();
    const blob = new Blob([JSON.stringify(extracciones, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cde_workspace_export_${new Date().getTime()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---- UI: Dashboard del Workspace ----
  
  function renderDashboard(container) {
    container.innerHTML = `
      <div class="cde-workspace-layout" style="display:flex; height:100%; font-family:system-ui,sans-serif; color:#333;">
        <aside style="width:250px; border-right:1px solid #ddd; background:#f9f9f9; display:flex; flex-direction:column;">
          <div style="padding:16px; font-weight:bold; font-size:16px; border-bottom:1px solid #ddd;">
            🎯 Workspace
          </div>
          <nav style="flex:1; overflow-y:auto; padding:8px 0;">
            <a href="#" class="nav-item active" data-view="historial" style="display:block; padding:8px 16px; text-decoration:none; color:#333; font-weight:500;">⏱️ Historial</a>
            <a href="#" class="nav-item" data-view="favoritos" style="display:block; padding:8px 16px; text-decoration:none; color:#333;">⭐ Favoritos</a>
            <a href="#" class="nav-item" data-view="config" style="display:block; padding:8px 16px; text-decoration:none; color:#333;">⚙️ Configuración</a>
          </nav>
          <div style="padding:16px; border-top:1px solid #ddd;">
            <button id="ws-export-btn" style="width:100%; padding:8px; border:1px solid #ccc; background:#fff; border-radius:4px; cursor:pointer;">📥 Exportar Datos</button>
          </div>
        </aside>
        <main style="flex:1; display:flex; flex-direction:column; background:#fff;">
          <header style="padding:16px; border-bottom:1px solid #ddd; display:flex; gap:16px; align-items:center;">
            <input type="text" id="ws-search" placeholder="Buscar extracciones..." style="flex:1; padding:8px; border:1px solid #ccc; border-radius:4px; font-size:14px;">
          </header>
          <div id="ws-content" style="flex:1; overflow-y:auto; padding:16px;">
            Cargando...
          </div>
        </main>
      </div>
    `;

    const navItems = container.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        navItems.forEach(n => { n.style.fontWeight = 'normal'; n.style.background = 'transparent'; });
        item.style.fontWeight = '500';
        item.style.background = '#eee';
        cargarVista(item.dataset.view);
      });
    });

    container.querySelector('#ws-export-btn').addEventListener('click', exportarTodo);

    let debounceTimer;
    container.querySelector('#ws-search').addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        cargarVista(container.querySelector('.nav-item.active').dataset.view, e.target.value.toLowerCase());
      }, 300);
    });

    cargarVista('historial');

    async function cargarVista(vista, query = '') {
      const content = container.querySelector('#ws-content');
      if (vista === 'config') {
        content.innerHTML = `
          <h2 style="margin-top:0;">Configuración</h2>
          <p>Atajos de teclado configurables, limpieza de base de datos, etc.</p>
          <button id="ws-clear-db" style="padding:8px 16px; background:#d32f2f; color:#fff; border:none; border-radius:4px; cursor:pointer;">Borrar todos los datos</button>
        `;
        content.querySelector('#ws-clear-db').addEventListener('click', async () => {
          if (confirm('¿Estás seguro de que quieres borrar todo el historial?')) {
            await setHistorial([]);
            alert('Datos borrados');
          }
        });
        return;
      }

      let extracciones = await obtenerHistorial();
      
      if (vista === 'favoritos') {
        extracciones = extracciones.filter(e => e.favorito);
      }
      
      // Ordenar más recientes primero
      extracciones.sort((a,b) => b.fecha - a.fecha);
      
      if (query) {
        extracciones = extracciones.filter(e => 
          (e.titulo || '').toLowerCase().includes(query) ||
          (e.nota || '').toLowerCase().includes(query) ||
          (e.etiquetas || []).some(t => t.toLowerCase().includes(query))
        );
      }

      if (extracciones.length === 0) {
        content.innerHTML = '<div style="color:#666; text-align:center; padding:40px;">No hay extracciones que mostrar.</div>';
        return;
      }

      content.innerHTML = '<div style="display:flex; flex-direction:column; gap:16px;">' +
        extracciones.map(e => `
          <div class="ws-card" data-id="${e.id}" style="border:1px solid #ddd; border-radius:8px; padding:16px; display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:start;">
              <h3 style="margin:0; font-size:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(e.titulo)}</h3>
              <button class="ws-fav-btn" style="background:none; border:none; cursor:pointer; font-size:18px;" title="Marcar favorito">
                ${e.favorito ? '⭐' : '☆'}
              </button>
            </div>
            <div style="font-size:12px; color:#666;">${new Date(e.fecha).toLocaleString()}</div>
            <div style="font-size:12px; color:#444; word-break:break-all;">${escapeHtml(e.url)}</div>
            <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:4px;">
              ${(e.etiquetas || []).map(t => `<span style="background:#e0e0e0; padding:2px 6px; border-radius:4px; font-size:11px;">${escapeHtml(t)}</span>`).join('')}
              <button class="ws-add-tag" style="background:none; border:1px dashed #ccc; border-radius:4px; padding:2px 6px; font-size:11px; cursor:pointer;">+ Tag</button>
            </div>
            ${e.nota ? `<div style="font-size:13px; background:#fff9c4; padding:8px; border-radius:4px; margin-top:8px;">${escapeHtml(e.nota)}</div>` : ''}
            <div style="margin-top:auto; padding-top:12px; display:flex; gap:8px;">
              <button class="ws-note-btn action small" style="flex:1;">📝 Nota</button>
              ${e.snapshotCompleto ? `<button class="ws-compare-btn action small" style="flex:1;">⚖️ Comparar</button>` : ''}
              <button class="ws-del-btn action small danger" style="flex:1;">🗑️ Eliminar</button>
            </div>
          </div>
        `).join('') + '</div>';

      content.querySelectorAll('.ws-card').forEach(card => {
        const id = card.dataset.id;
        card.querySelector('.ws-fav-btn').addEventListener('click', async () => {
          const item = extracciones.find(ex => ex.id === id);
          await actualizarCampo(id, 'favorito', !item.favorito);
          cargarVista(vista, query);
        });
        card.querySelector('.ws-del-btn').addEventListener('click', async () => {
          if (confirm('¿Eliminar extracción?')) {
            await eliminarExtraccion(id);
            cargarVista(vista, query);
          }
        });
        card.querySelector('.ws-note-btn').addEventListener('click', async () => {
          const item = extracciones.find(ex => ex.id === id);
          const n = prompt('Nota:', item.nota || '');
          if (n !== null) {
            await actualizarCampo(id, 'nota', n);
            cargarVista(vista, query);
          }
        });
        card.querySelector('.ws-add-tag').addEventListener('click', async () => {
          const item = extracciones.find(ex => ex.id === id);
          const t = prompt('Nueva etiqueta (separadas por coma):');
          if (t) {
            const nuevas = t.split(',').map(s => s.trim()).filter(Boolean);
            const tags = Array.from(new Set([...(item.etiquetas || []), ...nuevas]));
            await actualizarCampo(id, 'etiquetas', tags);
            cargarVista(vista, query);
          }
        });
        const compareBtn = card.querySelector('.ws-compare-btn');
        if (compareBtn) {
          compareBtn.addEventListener('click', () => {
            if (window.CDEDiffEngine) window.CDEDiffEngine.iniciarComparacion(id);
          });
        }
      });
    }

    function escapeHtml(str) {
      return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
  }

  // ---- UI: Barra de Comandos (Ctrl+K) ----
  
  let _commandBar = null;

  function toggleCommandBar() {
    if (_commandBar) {
      _commandBar.remove();
      _commandBar = null;
      return;
    }

    _commandBar = document.createElement('div');
    _commandBar.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0,0,0,0.5); z-index: 2147483647;
      display: flex; justify-content: center; align-items: start; padding-top: 10vh;
      font-family: system-ui, sans-serif;
    `;
    
    const container = document.createElement('div');
    container.style.cssText = `
      width: 600px; max-width: 90vw; background: #fff; border-radius: 8px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2); display: flex; flex-direction: column;
      overflow: hidden;
    `;

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Comando... (ej: /workspace, /api, /audit, /export, /comparar)';
    input.style.cssText = `
      width: 100%; padding: 16px; border: none; border-bottom: 1px solid #ddd;
      font-size: 18px; outline: none; box-sizing: border-box;
    `;

    const resultsList = document.createElement('div');
    resultsList.style.cssText = `max-height: 400px; overflow-y: auto; padding: 8px 0;`;

    const comandosDisponibles = [
      { label: 'Abrir Workspace', action: () => { toggleCommandBar(); window.postMessage({ action: 'cde-open-workspace' }, '*'); } },
      { label: 'Activar Selector (Ctrl/Alt)', action: () => { toggleCommandBar(); chrome.runtime.sendMessage({ action: 'activar-selector' }).catch(()=>{}); } },
      { label: 'Panel API', action: () => { toggleCommandBar(); window.postMessage({ action: 'cde-open-api' }, '*'); } },
      { label: 'Panel de Análisis', action: () => { toggleCommandBar(); window.postMessage({ action: 'cde-open-analysis' }, '*'); } },
      { label: 'Comparar...', action: () => { toggleCommandBar(); if (window.CDEDiffEngine) window.CDEDiffEngine.iniciarComparacion(); } }
    ];

    function renderResults(query = '') {
      resultsList.innerHTML = '';
      const filtrados = comandosDisponibles.filter(c => c.label.toLowerCase().includes(query.toLowerCase()));
      filtrados.forEach((cmd, i) => {
        const item = document.createElement('div');
        item.style.cssText = `
          padding: 12px 16px; cursor: pointer; display: flex; align-items: center;
          background: ${i === 0 ? '#f0f0f0' : 'transparent'};
        `;
        item.textContent = cmd.label;
        item.onmouseenter = () => {
          Array.from(resultsList.children).forEach(c => c.style.background = 'transparent');
          item.style.background = '#f0f0f0';
        };
        item.onclick = cmd.action;
        resultsList.appendChild(item);
      });
    }

    input.addEventListener('input', (e) => renderResults(e.target.value));
    
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        toggleCommandBar();
      } else if (e.key === 'Enter') {
        const first = resultsList.querySelector('div');
        if (first) first.click();
      }
    });

    _commandBar.addEventListener('click', (e) => {
      if (e.target === _commandBar) toggleCommandBar();
    });

    container.appendChild(input);
    container.appendChild(resultsList);
    _commandBar.appendChild(container);
    document.documentElement.appendChild(_commandBar);

    renderResults();
    input.focus();
  }

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleCommandBar();
    }
  });

  
  async function obtenerSnapshot(id) {
     return new Promise(resolve => {
         chrome.storage.local.get(['snapshot_' + id], async (res) => {
             const data = res['snapshot_' + id];
             if (!data) return resolve(null);
             
             if (typeof data === 'string' && data.startsWith('GZIP:')) {
                 try {
                     const base64 = data.substring(5);
                     const binary = atob(base64);
                     const bytes = new Uint8Array(binary.length);
                     for (let i = 0; i < binary.length; i++) {
                         bytes[i] = binary.charCodeAt(i);
                     }
                     
                     if (typeof DecompressionStream !== 'undefined') {
                         const stream = new Blob([bytes]).stream();
                         const decompressedStream = stream.pipeThrough(new DecompressionStream("gzip"));
                         const text = await new Response(decompressedStream).text();
                         return resolve(JSON.parse(text));
                     }
                 } catch (e) {
                     console.error("Error descomprimiendo snapshot", e);
                     return resolve(null);
                 }
             } else if (typeof data === 'string') {
                 try { return resolve(JSON.parse(data)); } catch(e) { return resolve(data); }
             }
             resolve(data);
         });
     });
  }

  window.CDEWorkspace = {
    guardarExtraccion,
    obtenerHistorial,
    obtenerSnapshot,
    eliminarExtraccion,
    actualizarCampo,
    exportarTodo,
    renderDashboard,
    toggleCommandBar,
    getConfig,
    setConfig
  };

})();
