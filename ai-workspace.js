(() => {
  if (window.CDEAIWorkspace) return;

  function safeStringify(obj, indent = 2) {
    try { return JSON.stringify(obj, null, indent); } catch (e) { return '{}'; }
  }

  function copiarAlPortapapeles(texto, onSuccess) {
    if (!texto) return;
    navigator.clipboard.writeText(texto).then(() => {
      if (onSuccess) onSuccess();
    }).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); if (onSuccess) onSuccess(); } catch (err) { /* ignore */ }
      ta.remove();
    });
  }

  function descargarArchivo(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
  }

  const HISTORY_KEY = 'CDE_AI_Context_Studio_History_v3';
  let history = [];

  function loadHistory() {
    return new Promise((resolve) => {
      if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get([HISTORY_KEY], (res) => {
          history = res[HISTORY_KEY] || [];
          resolve();
        });
      } else {
        try {
          history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        } catch (e) { history = []; }
        resolve();
      }
    });
  }

  function saveHistory(promptText, options, model, action, detailLevel, customName = '') {
    const tokens = Math.round((promptText || '').length / 4);
    history.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      prompt: promptText,
      options,
      model,
      action,
      detailLevel,
      tokens,
      customName: customName || `${model} — ${action}`,
      favorite: false
    });
    if (history.length > 50) history = history.slice(0, 50);

    if (window.chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [HISTORY_KEY]: history });
    } else {
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) { /* ignore */ }
    }
  }

  function toggleFavorite(id) {
    const item = history.find(h => h.id === id);
    if (item) {
      item.favorite = !item.favorite;
      if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ [HISTORY_KEY]: history });
      } else {
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) { /* ignore */ }
      }
    }
  }

  function deleteHistory(id) {
    history = history.filter(h => h.id !== id);
    if (window.chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [HISTORY_KEY]: history });
    } else {
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch (e) { /* ignore */ }
    }
  }

  function renderWorkspace(targetElement = null) {
    if (targetElement && typeof window !== 'undefined') {
      window.CDEState = window.CDEState || {};
      window.CDEState.targetElement = targetElement;
    }
    const wrap = document.createElement('div');
    wrap.className = 'ai-workspace-container';

    if (!window.CDEContextGenerator || !window.CDEPromptBuilder) {
      wrap.innerHTML = '<div style="padding:20px; color:#ef4444; background:#1e293b; border-radius:8px;">❌ Error: No se pudieron cargar los módulos CDEContextGenerator o CDEPromptBuilder.</div>';
      return wrap;
    }

    const { comprimirContexto, generarResumenInteligente, obtenerDatosCentralizados, validarContexto } = window.CDEContextGenerator;
    const { OBJETIVOS, construirPrompt } = window.CDEPromptBuilder;

    let globalDatos = null;
    let currentRawContext = '';
    let currentFullPrompt = '';
    let selectedModel = 'ChatGPT';
    let selectedDetail = 'Normal';
    let selectedGoal = 'reconstruir';
    let selectedPrecision = 'Profesional';
    let selectedFidelity = 'Pixel Perfect';
    let selectedExplanation = 'Solo ejecutar';
    let selectedRisk = 'No modificar nada fuera del bloque';
    let selectedScope = 'bloque';
    let priority1 = 'Tipografía';
    let priority2 = 'Espaciado';
    let priority3 = 'Color';
    let priority4 = 'Responsive';
    let priority5 = 'Estructura DOM';

    const aiModels = [
      { id: 'ChatGPT', name: 'ChatGPT', icon: '🤖', badge: 'GPT-4o / o3' },
      { id: 'Claude', name: 'Claude', icon: '🧠', badge: '3.5 Sonnet / Opus' },
      { id: 'Gemini', name: 'Gemini', icon: '✨', badge: '2.0 / 1.5 Pro' },
      { id: 'Copilot', name: 'Copilot', icon: '💻', badge: 'Code AI' },
      { id: 'DeepSeek', name: 'DeepSeek', icon: '🔍', badge: 'R1 / V3' },
      { id: 'Qwen', name: 'Qwen', icon: '🌐', badge: '2.5 Architecture' },
      { id: 'Llama', name: 'Llama', icon: '🦙', badge: '3.1 Direct' },
      { id: 'Grok', name: 'Grok', icon: '⚡', badge: 'xAI Direct' },
      { id: 'Mistral', name: 'Mistral', icon: '💨', badge: 'Large / Codestral' },
      { id: 'Genérico', name: 'Genérico', icon: '📄', badge: 'Clean Markdown' }
    ];

    const detailLevels = [
      { id: 'Rápido', name: 'Rápido', desc: 'Resumen alto nivel' },
      { id: 'Profesional', name: 'Profesional', desc: 'Especificación completa' },
      { id: 'Ingeniería', name: 'Ingeniería', desc: 'Desglose técnico' },
      { id: 'Pixel Perfect', name: 'Pixel Perfect', desc: 'Réplica milimétrica' },
      { id: 'Experto', name: '⚡ Experto', desc: 'Ingeniería Inversa (2k-5k palabras)' }
    ];

    const checkboxList = [
      { id: 'html', label: 'HTML', group: 'Estructura' },
      { id: 'css', label: 'CSS', group: 'Estructura' },
      { id: 'dom', label: 'Árbol DOM', group: 'Estructura' },
      { id: 'jerarquia', label: 'Jerarquía', group: 'Estructura' },
      { id: 'shadowdom', label: 'Shadow DOM', group: 'Estructura' },
      { id: 'diseno', label: 'Diseño', group: 'Visual' },
      { id: 'colores', label: 'Colores', group: 'Visual' },
      { id: 'paleta', label: 'Paleta', group: 'Visual' },
      { id: 'espaciados', label: 'Espaciados', group: 'Visual' },
      { id: 'tipografia', label: 'Tipografía', group: 'Visual' },
      { id: 'fuentes', label: 'Fuentes', group: 'Visual' },
      { id: 'variablescss', label: 'Variables CSS', group: 'Visual' },
      { id: 'svg', label: 'SVG', group: 'Gráficos' },
      { id: 'canvas', label: 'Canvas 2D', group: 'Gráficos' },
      { id: 'assets', label: 'Assets & Imágenes', group: 'Gráficos' },
      { id: 'iconografia', label: 'Iconografía', group: 'Gráficos' },
      { id: 'responsive', label: 'Responsive', group: 'Layout' },
      { id: 'mediaqueries', label: 'Media Queries', group: 'Layout' },
      { id: 'pseudoelementos', label: 'Pseudo-elementos', group: 'Layout' },
      { id: 'flex', label: 'Flexbox', group: 'Layout' },
      { id: 'grid', label: 'CSS Grid', group: 'Layout' },
      { id: 'animaciones', label: 'Animaciones', group: 'Efectos' },
      { id: 'keyframes', label: 'Keyframes', group: 'Efectos' },
      { id: 'eventos', label: 'Eventos DOM', group: 'Lógica' },
      { id: 'apis', label: 'APIs & Red', group: 'Lógica' },
      { id: 'cookies', label: 'Cookies', group: 'Lógica' },
      { id: 'storage', label: 'Storage', group: 'Lógica' },
      { id: 'framework', label: 'Framework UI', group: 'Sistema' },
      { id: 'dependencias', label: 'Dependencias', group: 'Sistema' },
      { id: 'seo', label: 'SEO', group: 'Calidad' },
      { id: 'metadatos', label: 'Metadatos', group: 'Calidad' },
      { id: 'performance', label: 'Performance', group: 'Calidad' },
      { id: 'accesibilidad', label: 'Accesibilidad', group: 'Calidad' },
      { id: 'auditoria', label: 'Auditoría', group: 'Calidad' }
    ];

    wrap.innerHTML = `
      <style>
        .cde-ai-wrapper {
          display: flex;
          flex-direction: column;
          gap: 16px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #f8fafc;
          background: #0f172a;
          padding: 16px;
          border-radius: 12px;
        }

        .cde-ai-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border: 1px solid #334155;
          padding: 14px 18px;
          border-radius: 10px;
        }

        .cde-ai-header h2 {
          margin: 0;
          font-size: 16px;
          font-weight: 800;
          color: #38bdf8;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .cde-ai-card {
          background: #1e293b;
          border: 1px solid #334155;
          border-radius: 10px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .cde-ai-title {
          margin: 0;
          font-size: 13.5px;
          font-weight: 700;
          color: #38bdf8;
          display: flex;
          align-items: center;
          gap: 8px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .cde-validation-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #020617;
          border: 1px solid #334155;
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 11.5px;
        }

        .cde-ai-grid-models {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
          gap: 8px;
        }

        .cde-model-btn {
          background: #0f172a;
          border: 1px solid #334155;
          border-radius: 8px;
          padding: 8px 10px;
          color: #cbd5e1;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 2px;
          transition: all 0.15s ease;
        }

        .cde-model-btn:hover {
          border-color: #38bdf8;
          background: #1e293b;
        }

        .cde-model-btn.active {
          background: #0284c7;
          border-color: #38bdf8;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(2, 132, 199, 0.3);
        }

        .cde-model-btn .name {
          font-weight: 700;
          font-size: 12px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .cde-model-btn .badge {
          font-size: 10px;
          opacity: 0.8;
        }

        .cde-detail-tabs {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          background: #0f172a;
          padding: 4px;
          border-radius: 8px;
          border: 1px solid #334155;
        }

        .cde-detail-btn {
          flex: 1;
          min-width: 90px;
          background: transparent;
          border: none;
          color: #94a3b8;
          padding: 6px 10px;
          border-radius: 6px;
          font-size: 11.5px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          text-align: center;
        }

        .cde-detail-btn.active {
          background: #38bdf8;
          color: #0f172a;
          font-weight: 700;
        }

        .cde-goals-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
          gap: 8px;
          max-height: 200px;
          overflow-y: auto;
          background: #0f172a;
          padding: 10px;
          border-radius: 8px;
          border: 1px solid #334155;
        }

        .cde-goal-btn {
          background: #1e293b;
          border: 1px solid #334155;
          padding: 8px 10px;
          border-radius: 6px;
          color: #cbd5e1;
          font-size: 11px;
          cursor: pointer;
          text-align: left;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .cde-goal-btn:hover {
          border-color: #38bdf8;
          color: #f8fafc;
        }

        .cde-goal-btn.active {
          background: #0284c7;
          border-color: #38bdf8;
          color: #ffffff;
          font-weight: 700;
        }

        .cde-checkboxes-container {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 8px;
          max-height: 220px;
          overflow-y: auto;
          background: #0f172a;
          padding: 12px;
          border-radius: 8px;
          border: 1px solid #334155;
        }

        .cde-checkbox-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11px;
          color: #cbd5e1;
          cursor: pointer;
          user-select: none;
        }

        .cde-checkbox-item input {
          accent-color: #0284c7;
          cursor: pointer;
        }

        .cde-presets-bar {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .cde-preset-btn {
          background: #334155;
          color: #f8fafc;
          border: none;
          padding: 5px 10px;
          border-radius: 5px;
          font-size: 11px;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .cde-preset-btn:hover {
          background: #0284c7;
          color: #ffffff;
        }

        .cde-action-btn {
          background: #0284c7;
          color: #ffffff;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: all 0.15s ease;
        }

        .cde-action-btn:hover {
          background: #0369a1;
        }

        .cde-action-btn.secondary {
          background: #334155;
          color: #f8fafc;
        }

        .cde-action-btn.secondary:hover {
          background: #475569;
        }

        .cde-preview-textarea {
          width: 100%;
          height: 240px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          line-height: 1.5;
          color: #e2e8f0;
          background: #020617;
          border: 1px solid #334155;
          border-radius: 8px;
          padding: 12px;
          box-sizing: border-box;
          resize: vertical;
        }

        .cde-metrics-bar {
          display: flex;
          gap: 14px;
          flex-wrap: wrap;
          font-size: 11px;
          color: #94a3b8;
          background: #0f172a;
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid #334155;
        }

        .cde-metric-item {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .cde-metric-item strong {
          color: #38bdf8;
        }

        .cde-compatibility-matrix {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          align-items: center;
          margin-top: 4px;
        }

        .cde-compat-pill {
          background: rgba(16, 185, 129, 0.15);
          color: #34d399;
          border: 1px solid rgba(16, 185, 129, 0.3);
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 10.5px;
          font-weight: 600;
        }

        .cde-history-item {
          background: #0f172a;
          border: 1px solid #334155;
          border-radius: 6px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-size: 11px;
        }
      </style>

      <div class="cde-ai-wrapper">
        <!-- Header Principal -->
        <div class="cde-ai-header">
          <div>
            <h2>🤖 AI Context Studio (Engineered Context Studio)</h2>
            <div style="font-size:11.5px; color:#94a3b8; margin-top:2px;">
              Diseño inspecciona • AI Context Studio piensa • Reconstrucción, Auditoría & Prompts para IAs
            </div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <button class="cde-action-btn primary" id="cde-btn-prompt-experto" style="background:#0284c7; border-color:#38bdf8; color:#ffffff; font-weight:700;" title="Generar especificación técnica hiperdetallada en Modo Experto (2.000 a 5.000 palabras)">
              ⚡ Prompt Experto (2k-5k palabras)
            </button>
            <button class="cde-action-btn secondary" id="cde-btn-refresh-data" title="Recargar datos cacheados sin re-inspeccionar DOM">
              🔄 Sincronizar Datos
            </button>
          </div>
        </div>

        <!-- Barra de Validación y Salud -->
        <div class="cde-validation-bar" id="cde-validation-bar">
          <span style="color:#94a3b8;">🔎 Verificando integridad del contexto...</span>
        </div>

        <!-- 1. Perfiles de IA -->
        <div class="cde-ai-card">
          <div class="cde-ai-title">🤖 1. Selección de Perfil de IA (Formatos Específicos)</div>
          <div class="cde-ai-grid-models" id="cde-models-grid"></div>
        </div>

        <!-- 2. Nivel de Detalle & Objetivos Granulares -->
        <div class="cde-ai-card">
          <div class="cde-ai-title">📐 2. Nivel de Detalle & Objetivo Granular del Prompt</div>
          
          <div style="display:flex; flex-direction:column; gap:6px;">
            <label style="font-size:11px; color:#94a3b8; font-weight:600;">Nivel de detalle de información:</label>
            <div class="cde-detail-tabs" id="cde-detail-tabs"></div>
          </div>

          <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
            <label style="font-size:11px; color:#94a3b8; font-weight:600;">Objetivo específico a obtener:</label>
            <div class="cde-goals-grid" id="cde-goals-grid"></div>
          </div>
        </div>

        <!-- 3. Configuración de Precisión, Fidelidad, Riesgo y Prioridades -->
        <div class="cde-ai-card">
          <div class="cde-ai-title">⚙️ 3. Parámetros de Control (Precisión, Fidelidad, Riesgo y Prioridades)</div>
          
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:10px;">
            <!-- Nivel de Precisión -->
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label style="font-size:11px; color:#38bdf8; font-weight:700;">🎯 Nivel de Precisión:</label>
              <select id="cde-select-precision" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="Básico">Básico (Resumen alto nivel)</option>
                <option value="Intermedio">Intermedio (Propiedades clave)</option>
                <option value="Profesional" selected>Profesional (Especificación completa)</option>
                <option value="Ingeniería inversa">Ingeniería Inversa (1:1 Réplica)</option>
              </select>
            </div>

            <!-- Nivel de Fidelidad -->
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label style="font-size:11px; color:#38bdf8; font-weight:700;">👑 Nivel de Fidelidad:</label>
              <select id="cde-select-fidelity" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="Flexible">Flexible (Adaptable)</option>
                <option value="Muy parecido">Muy Parecido (Alta similitud)</option>
                <option value="Pixel Perfect" selected>Pixel Perfect (Milimétrico)</option>
              </select>
            </div>

            <!-- Alcance del Contexto -->
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label style="font-size:11px; color:#38bdf8; font-weight:700;">📐 Alcance de Contexto:</label>
              <select id="cde-select-scope" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="bloque" selected>Solo Bloque Seleccionado</option>
                <option value="bloque_padre">Bloque + Padre Directo</option>
                <option value="bloque_arbol">Bloque + Árbol Completo</option>
                <option value="pagina">Toda la Página Web</option>
              </select>
            </div>

            <!-- Nivel de Explicación -->
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label style="font-size:11px; color:#38bdf8; font-weight:700;">💬 Nivel de Explicación:</label>
              <select id="cde-select-explanation" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="Solo ejecutar" selected>Solo Ejecutar (Sin charlas)</option>
                <option value="Explicar cambios">Explicar Cambios Realizados</option>
                <option value="Explicar código">Explicar Código Generado</option>
                <option value="Explicar decisiones">Explicar Decisiones de Diseño</option>
                <option value="Explicar paso por paso">Explicar Paso por Paso</option>
              </select>
            </div>

            <!-- Nivel de Riesgo Permitido -->
            <div style="display:flex; flex-direction:column; gap:4px;">
              <label style="font-size:11px; color:#38bdf8; font-weight:700;">🛡️ Alcance de Modificación / Riesgo:</label>
              <select id="cde-select-risk" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="No modificar nada fuera del bloque" selected>Strict: No modificar nada fuera del bloque</option>
                <option value="Modificar únicamente estilos">Estilos: Modificar únicamente CSS</option>
                <option value="Permitir cambios estructurales">Estructura: Permitir cambios en HTML</option>
                <option value="Permitir optimización">Optimización: Permitir refactorizar CSS/JS</option>
                <option value="Permitir refactor">Libre: Refactorización integral del sistema</option>
              </select>
            </div>
          </div>

          <!-- Secuencia de Prioridades de Ejecución -->
          <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px; padding-top:8px; border-top:1px solid #334155;">
            <label style="font-size:11px; color:#38bdf8; font-weight:700;">📊 Secuencia de Prioridades de Ejecución (Orden de Importancia):</label>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:8px;">
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span style="font-size:10px; color:#94a3b8;">1ª Prioridad:</span>
                <select id="cde-p1" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:4px 6px; border-radius:4px; font-size:11px;">
                  <option value="Tipografía" selected>Tipografía</option>
                  <option value="Espaciado">Espaciado</option>
                  <option value="Color">Color</option>
                  <option value="Responsive">Responsive</option>
                  <option value="Estructura DOM">Estructura DOM</option>
                  <option value="Animaciones">Animaciones</option>
                </select>
              </div>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span style="font-size:10px; color:#94a3b8;">2ª Prioridad:</span>
                <select id="cde-p2" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:4px 6px; border-radius:4px; font-size:11px;">
                  <option value="Tipografía">Tipografía</option>
                  <option value="Espaciado" selected>Espaciado</option>
                  <option value="Color">Color</option>
                  <option value="Responsive">Responsive</option>
                  <option value="Estructura DOM">Estructura DOM</option>
                  <option value="Animaciones">Animaciones</option>
                </select>
              </div>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span style="font-size:10px; color:#94a3b8;">3ª Prioridad:</span>
                <select id="cde-p3" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:4px 6px; border-radius:4px; font-size:11px;">
                  <option value="Tipografía">Tipografía</option>
                  <option value="Espaciado">Espaciado</option>
                  <option value="Color" selected>Color</option>
                  <option value="Responsive">Responsive</option>
                  <option value="Estructura DOM">Estructura DOM</option>
                  <option value="Animaciones">Animaciones</option>
                </select>
              </div>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span style="font-size:10px; color:#94a3b8;">4ª Prioridad:</span>
                <select id="cde-p4" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:4px 6px; border-radius:4px; font-size:11px;">
                  <option value="Tipografía">Tipografía</option>
                  <option value="Espaciado">Espaciado</option>
                  <option value="Color">Color</option>
                  <option value="Responsive" selected>Responsive</option>
                  <option value="Estructura DOM">Estructura DOM</option>
                  <option value="Animaciones">Animaciones</option>
                </select>
              </div>
              <div style="display:flex; flex-direction:column; gap:2px;">
                <span style="font-size:10px; color:#94a3b8;">5ª Prioridad:</span>
                <select id="cde-p5" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:4px 6px; border-radius:4px; font-size:11px;">
                  <option value="Tipografía">Tipografía</option>
                  <option value="Espaciado">Espaciado</option>
                  <option value="Color">Color</option>
                  <option value="Responsive">Responsive</option>
                  <option value="Estructura DOM" selected>Estructura DOM</option>
                  <option value="Animaciones">Animaciones</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. Contenido a Incluir (Checkboxes & Presets Rápidos) -->
        <div class="cde-ai-card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div class="cde-ai-title">📦 4. Contenido Modular a Incluir</div>
          </div>

          <!-- Galería de Prompts Rápidos / Presets -->
          <div style="display:flex; flex-direction:column; gap:4px; margin-bottom:6px;">
            <span style="font-size:10.5px; color:#94a3b8; font-weight:600;">Presets de Prompts Rápidos:</span>
            <div class="cde-presets-bar">
              <button class="cde-preset-btn" id="btn-preset-transfer-func" style="background:#0d9488; color:#fff; font-weight:700;">🧩 Funcionalidad Bloque</button>
              <button class="cde-preset-btn" id="btn-preset-transfer-font" style="background:#0284c7; color:#fff; font-weight:700;">🔤 Tipografía Exacta</button>
              <button class="cde-preset-btn" id="btn-preset-transfer-size" style="background:#0284c7; color:#fff; font-weight:700;">📐 Tamaño Exacto</button>
              <button class="cde-preset-btn" id="btn-preset-transfer-style" style="background:#0284c7; color:#fff; font-weight:700;">🎨 Estilo Visual</button>
              <button class="cde-preset-btn" id="btn-preset-transfer-clone" style="background:#0284c7; color:#fff; font-weight:700;">👑 Clonar Componente</button>
              <button class="cde-preset-btn" id="btn-preset-1to1">🎯 Reconstrucción 1:1</button>
              <button class="cde-preset-btn" id="btn-preset-clone">✨ Clonar Visual</button>
              <button class="cde-preset-btn" id="btn-preset-refactor">🛠️ Refactorizar</button>
              <button class="cde-preset-btn" id="btn-preset-explain">🧠 Explicar</button>
              <button class="cde-preset-btn" id="btn-preset-doc">📝 Documentar & README</button>
              <button class="cde-preset-btn" id="btn-preset-optimize">⚡ Optimizar</button>
              <button class="cde-preset-btn" id="btn-preset-audit">🔍 Auditoría & A11y</button>
              <button class="cde-preset-btn" id="btn-preset-bugs">🐛 Corregir Bugs</button>
              <button class="cde-preset-btn" id="btn-preset-migrate">🚀 Migrar React/Vue</button>
              <button class="cde-preset-btn" id="btn-preset-tokens">🎨 Extraer Tokens</button>
              <button class="cde-preset-btn" id="btn-preset-all">✨ Marcar Todo</button>
              <button class="cde-preset-btn" id="btn-preset-none">🧹 Desmarcar Todo</button>
            </div>
          </div>

          <div class="cde-checkboxes-container" id="cde-checkboxes-grid"></div>
        </div>

        <!-- 4. Resumen Técnico Automático -->
        <div class="cde-ai-card">
          <div class="cde-ai-title">🧠 4. Resumen Técnico Automático (Generado sin re-travesía DOM)</div>
          <pre id="cde-auto-summary" style="margin:0; font-size:11px; white-space:pre-wrap; font-family:ui-monospace, monospace; background:#020617; padding:12px; border-radius:8px; border:1px solid #334155; max-height:180px; overflow-y:auto; color:#38bdf8;">
Generando resumen técnico ejecutivo...
          </pre>
        </div>

        <!-- 5. Compresión Inteligente & Acción de Generación -->
        <div class="cde-ai-card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <label style="font-size:11.5px; color:#94a3b8; font-weight:600;">Compresión inteligente de contexto:</label>
              <select id="cde-compress-select" style="background:#0f172a; color:#f8fafc; border:1px solid #334155; padding:6px 10px; border-radius:6px; font-size:11.5px;">
                <option value="none">Sin Límite (Completo)</option>
                <option value="5000">Límite 5,000 caracteres (5k)</option>
                <option value="10000">Límite 10,000 caracteres (10k)</option>
                <option value="20000">Límite 20,000 caracteres (20k)</option>
                <option value="50000">Límite 50,000 caracteres (50k)</option>
              </select>
            </div>

            <button class="cde-action-btn" id="cde-btn-generate">
              ⚡ Generar Prompt & Contexto IA
            </button>
          </div>
        </div>

        <!-- 6. Vista Previa, Medidor de Contexto & Copiado Avanzado -->
        <div class="cde-ai-card" id="cde-preview-section" style="display:none;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div class="cde-ai-title">👁️ Prompt Final & Medidor de Contexto</div>
            
            <!-- Botones Avanzados de Copiado -->
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="cde-action-btn" id="cde-btn-copy-prompt">📋 Copiar Prompt</button>
              <button class="cde-action-btn secondary" id="cde-btn-copy-context">🧩 Copiar Contexto</button>
              <button class="cde-action-btn secondary" id="cde-btn-copy-html">📄 Copiar HTML</button>
              <button class="cde-action-btn secondary" id="cde-btn-copy-css">🎨 Copiar CSS</button>
              <button class="cde-action-btn secondary" id="cde-btn-copy-vars">📐 Copiar Variables</button>
              <button class="cde-action-btn secondary" id="cde-btn-copy-all">⚡ Copiar Todo</button>
            </div>
          </div>

          <textarea class="cde-preview-textarea" id="cde-preview-textarea"></textarea>

          <!-- Medidor de Contexto Completo -->
          <div class="cde-metrics-bar">
            <div class="cde-metric-item">📏 Caracteres: <strong id="cde-metric-chars">0</strong></div>
            <div class="cde-metric-item">📝 Palabras: <strong id="cde-metric-words">0</strong></div>
            <div class="cde-metric-item">🪙 Tokens aprox: <strong id="cde-metric-tokens">0</strong></div>
            <div class="cde-metric-item">⏱️ Lectura: <strong id="cde-metric-time">0 min</strong></div>
            <div class="cde-metric-item">💰 Costo estimado: <strong id="cde-metric-cost">$0.00</strong></div>
            <div class="cde-metric-item">🎯 Calidad Contexto: <strong id="cde-metric-quality">98% Excelente</strong></div>
          </div>

          <div style="display:flex; flex-direction:column; gap:4px; margin-top:4px;">
            <span style="font-size:10.5px; color:#94a3b8; font-weight:600;">Compatibilidad con Modelos de IA:</span>
            <div class="cde-compatibility-matrix" id="cde-compat-matrix"></div>
          </div>

          <!-- Exportar Formatos -->
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:6px; padding-top:10px; border-top:1px solid #334155;">
            <span style="font-size:11px; color:#cbd5e1; font-weight:600;">Exportar como:</span>
            <button class="cde-preset-btn" id="btn-export-md">📝 Markdown (.md)</button>
            <button class="cde-preset-btn" id="btn-export-txt">📄 Texto (.txt)</button>
            <button class="cde-preset-btn" id="btn-export-json">📦 JSON (.json)</button>
            <button class="cde-preset-btn" id="btn-export-prompt">⚡ Prompt (.prompt)</button>
            <button class="cde-preset-btn" id="btn-export-ctx">🧩 Contexto (.ctx)</button>
          </div>
        </div>

        <!-- 7. Historial & Reutilización -->
        <div class="cde-ai-card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div class="cde-ai-title">📜 Historial de Prompts & Contextos Guardados</div>
            <button class="cde-preset-btn" id="btn-clear-history" style="color:#f87171;">🗑️ Vaciar Historial</button>
          </div>
          <div id="cde-history-list" style="display:flex; flex-direction:column; gap:8px; max-height:240px; overflow-y:auto;"></div>
        </div>
      </div>
    `;

    // Render Models Grid
    const modelsGrid = wrap.querySelector('#cde-models-grid');
    aiModels.forEach(m => {
      const btn = document.createElement('button');
      btn.className = `cde-model-btn ${m.id === selectedModel ? 'active' : ''}`;
      btn.innerHTML = `<span class="name">${m.icon} ${m.name}</span><span class="badge">${m.badge}</span>`;
      btn.onclick = () => {
        wrap.querySelectorAll('.cde-model-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedModel = m.id;
        if (currentFullPrompt) triggerRebuild();
      };
      modelsGrid.appendChild(btn);
    });

    // Render Detail Tabs
    const detailTabs = wrap.querySelector('#cde-detail-tabs');
    detailLevels.forEach(d => {
      const btn = document.createElement('button');
      btn.className = `cde-detail-btn ${d.id === selectedDetail ? 'active' : ''}`;
      btn.textContent = `${d.name}`;
      btn.title = d.desc;
      btn.onclick = () => {
        wrap.querySelectorAll('.cde-detail-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedDetail = d.id;
        if (currentFullPrompt) triggerRebuild();
      };
      detailTabs.appendChild(btn);
    });

    // Render Goals Grid Categorized
    const goalsGrid = wrap.querySelector('#cde-goals-grid');
    goalsGrid.style.display = 'flex';
    goalsGrid.style.flexDirection = 'column';
    goalsGrid.style.gap = '10px';

    const catMap = {};
    Object.keys(OBJETIVOS).forEach(gKey => {
      const g = OBJETIVOS[gKey];
      const cat = g.categoria || 'Otros';
      if (!catMap[cat]) catMap[cat] = [];
      catMap[cat].push({ key: gKey, goal: g });
    });

    Object.keys(catMap).forEach(catName => {
      const catBox = document.createElement('div');
      catBox.style.cssText = 'display:flex; flex-direction:column; gap:4px;';

      const catTitle = document.createElement('div');
      catTitle.style.cssText = 'font-size:11px; font-weight:700; color:#38bdf8; text-transform:uppercase; letter-spacing:0.04em; margin-top:2px;';
      catTitle.textContent = `🎯 ${catName}`;
      catBox.appendChild(catTitle);

      const itemsGrid = document.createElement('div');
      itemsGrid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:6px;';

      catMap[catName].forEach(({ key: gKey, goal: g }) => {
        const btn = document.createElement('button');
        btn.className = `cde-goal-btn ${gKey === selectedGoal ? 'active' : ''}`;
        btn.setAttribute('data-goal-key', gKey);
        if (g.categoria === 'Transferencia Exacta') {
          btn.style.borderColor = '#0284c7';
          if (gKey !== selectedGoal) {
            btn.style.background = '#0c4a6e';
          }
        }
        btn.innerHTML = `<span>${g.titulo}</span>`;
        btn.title = g.descripcion;
        btn.onclick = () => {
          wrap.querySelectorAll('.cde-goal-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          selectedGoal = gKey;
          if (currentFullPrompt) triggerRebuild();
        };
        itemsGrid.appendChild(btn);
      });

      catBox.appendChild(itemsGrid);
      goalsGrid.appendChild(catBox);
    });

    // Render Checkboxes
    const cbGrid = wrap.querySelector('#cde-checkboxes-grid');
    checkboxList.forEach(cb => {
      const label = document.createElement('label');
      label.className = 'cde-checkbox-item';
      const defaultChecked = ['html', 'css', 'dom', 'jerarquia', 'diseno', 'colores', 'fuentes', 'variablescss', 'flex', 'grid', 'apis', 'framework'].includes(cb.id);
      label.innerHTML = `<input type="checkbox" value="${cb.id}" ${defaultChecked ? 'checked' : ''}> <span>${cb.label}</span>`;
      cbGrid.appendChild(label);
    });

    // Button Prompt Experto
    const btnPromptExperto = wrap.querySelector('#cde-btn-prompt-experto');
    if (btnPromptExperto) {
      btnPromptExperto.onclick = () => {
        selectedDetail = 'Experto';
        selectedPrecision = 'Experto';
        selectedFidelity = 'Pixel Perfect';
        const selPrec = wrap.querySelector('#cde-select-precision');
        const selFid = wrap.querySelector('#cde-select-fidelity');
        if (selPrec) selPrec.value = 'Ingeniería inversa';
        if (selFid) selFid.value = 'Pixel Perfect';
        updateGoalAndDetailUI();
        setCheckboxes(checkboxList.map(c => c.id));
        triggerRebuild();
      };
    }

    // Preset Handlers — Transferencia Exacta
    wrap.querySelector('#btn-preset-transfer-func').onclick = () => {
      selectedGoal = 'copiar_funcionalidad_bloque';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'dom', 'jerarquia', 'diseno', 'colores', 'paleta', 'espaciados', 'tipografia', 'fuentes', 'variablescss', 'flex', 'grid', 'apis', 'eventos', 'framework', 'dependencias', 'animaciones', 'keyframes', 'auditoria', 'accesibilidad']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-transfer-font').onclick = () => {
      selectedGoal = 'transferir_tipografia';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['tipografia', 'fuentes', 'colores', 'variablescss', 'css', 'dom']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-transfer-size').onclick = () => {
      selectedGoal = 'transferir_tamano';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['espaciados', 'responsive', 'flex', 'grid', 'css', 'dom', 'jerarquia']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-transfer-style').onclick = () => {
      selectedGoal = 'transferir_estilo_visual';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['diseno', 'colores', 'paleta', 'variablescss', 'css', 'animaciones', 'keyframes']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-transfer-clone').onclick = () => {
      selectedGoal = 'transferir_clonar_componente';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'dom', 'jerarquia', 'diseno', 'colores', 'paleta', 'espaciados', 'tipografia', 'fuentes', 'variablescss', 'svg', 'assets', 'iconografia', 'responsive', 'flex', 'grid', 'animaciones', 'keyframes']);
      if (currentFullPrompt) triggerRebuild();
    };

    // Preset Handlers — Reconstrucción y Otros
    wrap.querySelector('#btn-preset-1to1').onclick = () => {
      selectedGoal = 'reconstruir';
      selectedDetail = 'Ingeniería inversa';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'dom', 'jerarquia', 'diseno', 'colores', 'paleta', 'espaciados', 'tipografia', 'fuentes', 'variablescss', 'svg', 'responsive', 'flex', 'grid']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-clone').onclick = () => {
      selectedGoal = 'clonar';
      selectedDetail = 'Normal';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'diseno', 'colores', 'fuentes', 'animaciones', 'responsive']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-refactor').onclick = () => {
      selectedGoal = 'refactorizar';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'framework', 'variablescss', 'eventos', 'apis']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-explain').onclick = () => {
      selectedGoal = 'explicar';
      selectedDetail = 'Normal';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'dom', 'jerarquia', 'framework', 'apis', 'eventos']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-doc').onclick = () => {
      selectedGoal = 'documentar';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'framework', 'dependencias', 'apis', 'eventos', 'seo', 'metadatos']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-optimize').onclick = () => {
      selectedGoal = 'optimizar_performance';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'performance', 'animaciones', 'keyframes', 'apis']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-audit').onclick = () => {
      selectedGoal = 'accesible';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'dom', 'accesibilidad', 'auditoria', 'seo', 'metadatos']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-bugs').onclick = () => {
      selectedGoal = 'corregir_bugs';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'eventos', 'apis', 'storage']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-migrate').onclick = () => {
      selectedGoal = 'migrar_react';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['html', 'css', 'framework', 'eventos', 'apis', 'variablescss']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-tokens').onclick = () => {
      selectedGoal = 'consistencia_visual';
      selectedDetail = 'Completo';
      updateGoalAndDetailUI();
      setCheckboxes(['colores', 'paleta', 'espaciados', 'tipografia', 'fuentes', 'variablescss']);
      if (currentFullPrompt) triggerRebuild();
    };

    wrap.querySelector('#btn-preset-all').onclick = () => setCheckboxes(checkboxList.map(c => c.id));
    wrap.querySelector('#btn-preset-none').onclick = () => setCheckboxes([]);

    function updateGoalAndDetailUI() {
      wrap.querySelectorAll('.cde-detail-btn').forEach(b => {
        b.classList.toggle('active', b.textContent === selectedDetail);
      });
      wrap.querySelectorAll('.cde-goal-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('title') === OBJETIVOS[selectedGoal]?.descripcion);
      });
    }

    function setCheckboxes(ids) {
      wrap.querySelectorAll('#cde-checkboxes-grid input').forEach(input => {
        input.checked = ids.includes(input.value);
      });
    }

    function getSelectedCheckboxes() {
      const opts = {};
      wrap.querySelectorAll('#cde-checkboxes-grid input:checked').forEach(input => {
        opts[input.value] = true;
      });
      return opts;
    }

    // Load Data and Summary
    async function initData(force = false) {
      try {
        globalDatos = await obtenerDatosCentralizados(force);
        
        // Validación de datos y VRFS (Visual Reconstruction Fitness Score)
        const activeTarget =
          targetElement ||
          (typeof window !== 'undefined' && (
            window.CDEState?.targetElement ||
            window.CDEContextState?.targetElement ||
            window.CDEInspectorState?.targetElement
          )) ||
          null;

        const val = validarContexto(globalDatos, activeTarget);
        const vrfs = val.vrfs || {};
        const p = vrfs.pilares || {};
        const score = (vrfs && typeof vrfs.score === 'number') ? vrfs.score : (val.salud || 0);

        if (typeof console !== 'undefined' && console.log) {
          console.log('[VRFS_TRACE]', {
            'vrfs.score': vrfs.score,
            'vrfs.pilares': p,
            'estructura': p.estructura?.obtenido,
            'estilos': p.estilos?.obtenido,
            'assets': p.assets?.obtenido,
            'geometria': p.geometria?.obtenido,
            'faltantes': val.faltantes,
            'uiObject': { score, pilares: p, valBarRendered: true }
          });
        }

        const valBar = wrap.querySelector('#cde-validation-bar');
        if (valBar) {
          const estText = p.estructura ? `Estructura ${p.estructura.obtenido}/${p.estructura.maximo}` : 'Estructura --/30';
          const estilText = p.estilos ? `Estilos/Layout/Tokens ${p.estilos.obtenido}/${p.estilos.maximo}` : 'Estilos --/35';
          const assText = p.assets ? `Assets ${p.assets.obtenido}/${p.assets.maximo}${p.assets.na ? ' (N/A)' : ''}` : 'Assets --/25';
          const geoText = p.geometria ? `Geometría ${p.geometria.obtenido}/${p.geometria.maximo}` : 'Geometría --/10';

          const icon = score >= 85 ? '🟢' : score >= 60 ? '🟡' : '🔴';
          
          let advertenciasHTML = '';
          if (val.advertencias && val.advertencias.length > 0) {
            advertenciasHTML = `<div style="font-size:10.5px; color:#f59e0b; margin-top:2px;">⚠️ Observación: ${val.advertencias.join(' • ')}</div>`;
          }
          let faltantesHTML = '';
          if (val.faltantes && val.faltantes.length > 0) {
            faltantesHTML = `<div style="font-size:10.5px; color:#ef4444; margin-top:2px;">❌ Faltante relevante: ${val.faltantes.join(', ')}</div>`;
          }

          valBar.innerHTML = `
            <div style="display:flex; flex-direction:column; gap:4px; width:100%;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="color:#f8fafc; font-weight:700; font-size:12px;">
                  ${icon} Contexto de Reconstrucción Visual: <span style="color:#38bdf8;">${score}% (VRFS)</span>
                </span>
                <div style="display:flex; gap:6px; font-size:11px; color:#cbd5e1; font-family:ui-monospace, monospace; flex-wrap:wrap;">
                  <span style="background:#0f172a; padding:2px 6px; border-radius:4px; border:1px solid #334155;">${estText}</span>
                  <span style="background:#0f172a; padding:2px 6px; border-radius:4px; border:1px solid #334155;">${estilText}</span>
                  <span style="background:#0f172a; padding:2px 6px; border-radius:4px; border:1px solid #334155;">${assText}</span>
                  <span style="background:#0f172a; padding:2px 6px; border-radius:4px; border:1px solid #334155;">${geoText}</span>
                </div>
              </div>
              ${advertenciasHTML}
              ${faltantesHTML}
            </div>
          `;
        }

        const autoSummaryEl = wrap.querySelector('#cde-auto-summary');
        if (autoSummaryEl) {
          autoSummaryEl.textContent = generarResumenInteligente(
            globalDatos.analisis,
            globalDatos.exploradores,
            globalDatos.apis,
            globalDatos.eventos,
            globalDatos,
            targetElement
          );
        }
      } catch (e) {
        console.error("CDE AI Context Studio: Error inicializando contexto datos", e);
      }
    }

    setTimeout(() => initData(false), 50);

    wrap.querySelector('#cde-btn-refresh-data').onclick = () => {
      initData(true);
      if (currentFullPrompt) triggerRebuild();
    };

    // Read parameter selects
    const precSel = wrap.querySelector('#cde-select-precision');
    const fidSel = wrap.querySelector('#cde-select-fidelity');
    const scopeSel = wrap.querySelector('#cde-select-scope');
    const expSel = wrap.querySelector('#cde-select-explanation');
    const riskSel = wrap.querySelector('#cde-select-risk');

    const p1Sel = wrap.querySelector('#cde-p1');
    const p2Sel = wrap.querySelector('#cde-p2');
    const p3Sel = wrap.querySelector('#cde-p3');
    const p4Sel = wrap.querySelector('#cde-p4');
    const p5Sel = wrap.querySelector('#cde-p5');

    const paramSelects = [precSel, fidSel, scopeSel, expSel, riskSel, p1Sel, p2Sel, p3Sel, p4Sel, p5Sel];
    paramSelects.forEach(sel => {
      if (sel) {
        sel.onchange = () => {
          if (currentFullPrompt) triggerRebuild();
        };
      }
    });

    // Generate Action
    wrap.querySelector('#cde-btn-generate').onclick = () => triggerRebuild();

    async function triggerRebuild() {
      if (!globalDatos) {
        globalDatos = await obtenerDatosCentralizados(false);
      }

      const opts = getSelectedCheckboxes();
      const compressVal = wrap.querySelector('#cde-compress-select').value;
      const maxLen = compressVal !== 'none' ? parseInt(compressVal, 10) : 0;

      selectedPrecision = precSel ? precSel.value : 'Profesional';
      selectedFidelity = fidSel ? fidSel.value : 'Pixel Perfect';
      selectedScope = scopeSel ? scopeSel.value : 'bloque';
      selectedExplanation = expSel ? expSel.value : 'Solo ejecutar';
      selectedRisk = riskSel ? riskSel.value : 'No modificar nada fuera del bloque';

      priority1 = p1Sel ? p1Sel.value : 'Tipografía';
      priority2 = p2Sel ? p2Sel.value : 'Espaciado';
      priority3 = p3Sel ? p3Sel.value : 'Color';
      priority4 = p4Sel ? p4Sel.value : 'Responsive';
      priority5 = p5Sel ? p5Sel.value : 'Estructura DOM';

      let base64Image = null;
      try {
          if (targetElement) {
              const btnGen = wrap.querySelector('#cde-btn-generate');
              if (btnGen) btnGen.textContent = '⏳ Capturando...';
              const captureResp = await new Promise(resolve => {
                  chrome.runtime.sendMessage({ action: 'capture-tab' }, resolve);
              });
              if (captureResp && captureResp.ok && captureResp.dataUrl) {
                  const rect = targetElement.getBoundingClientRect();
                  const scale = window.devicePixelRatio || 1;
                  const img = new Image();
                  img.src = captureResp.dataUrl;
                  await new Promise(r => { img.onload = r; img.onerror = r; });
                  const canvas = document.createElement('canvas');
                  let w = rect.width * scale;
                  let h = rect.height * scale;
                  if (w > 1200) w = 1200; if (h > 1200) h = 1200;
                  if (w < 1) w = 1; if (h < 1) h = 1;
                  canvas.width = w; canvas.height = h;
                  const ctx = canvas.getContext('2d');
                  ctx.drawImage(img, rect.left * scale, rect.top * scale, rect.width * scale, rect.height * scale, 0, 0, w, h);
                  base64Image = canvas.toDataURL('image/jpeg', 0.85);
              }
              if (btnGen) btnGen.innerHTML = '<span style="font-size:14px;">✨</span><span style="font-weight:700; font-size:13px;">Generar Prompt Completo</span>';
          }
      } catch(e) { console.warn('CDE: Error capturando imagen', e); }

      const extraParams = {
        rawEvents: globalDatos ? globalDatos.eventos : null,
        precisionLevel: selectedPrecision,
        fidelityLevel: selectedFidelity,
        explanationLevel: selectedExplanation,
        riskLevel: selectedRisk,
        contextScope: selectedScope,
        priorityOrder: [priority1, priority2, priority3, priority4, priority5],
        targetElement: targetElement,
        base64Image: base64Image
      };

      // Generar contexto
      let rawCtx = await window.CDEContextGenerator.generarContexto(opts, globalDatos, selectedDetail, targetElement, selectedGoal);
      if (maxLen > 0) {
        rawCtx = comprimirContexto(rawCtx, maxLen);
      }
      currentRawContext = rawCtx;

      // Construir prompt formateado para modelo
      const fullPrompt = construirPrompt(opts, currentRawContext, selectedGoal, selectedModel, selectedPrecision, extraParams);
      currentFullPrompt = fullPrompt;

      // Mostrar Vista Previa
      const previewSec = wrap.querySelector('#cde-preview-section');
      const previewText = wrap.querySelector('#cde-preview-textarea');
      previewSec.style.display = 'flex';
      previewText.value = currentFullPrompt;

      // Actualizar Métricas
      const chars = currentFullPrompt.length;
      const words = currentFullPrompt.trim().split(/\s+/).filter(Boolean).length;
      const tokens = Math.round(chars / 4);
      const readTime = Math.max(1, Math.ceil(words / 200));
      const estCost = (tokens * 0.000002).toFixed(4);

      wrap.querySelector('#cde-metric-chars').textContent = chars.toLocaleString();
      wrap.querySelector('#cde-metric-words').textContent = words.toLocaleString();
      wrap.querySelector('#cde-metric-tokens').textContent = tokens.toLocaleString();
      wrap.querySelector('#cde-metric-time').textContent = `${readTime} min`;
      wrap.querySelector('#cde-metric-cost').textContent = `$${estCost}`;
      wrap.querySelector('#cde-metric-quality').textContent = `${tokens > 150000 ? '92% Truncable' : '98% Excelente'}`;

      // Render Matrix Compatibilidad
      renderCompatibilityMatrix(chars, tokens);

      // Guardar Historial
      loadHistory().then(() => {
        saveHistory(currentFullPrompt, opts, selectedModel, OBJETIVOS[selectedGoal]?.titulo || selectedGoal, selectedDetail);
        renderHistory();
      });
    }

    function renderCompatibilityMatrix(chars, tokens) {
      const matrixEl = wrap.querySelector('#cde-compat-matrix');
      matrixEl.innerHTML = '';

      aiModels.forEach(m => {
        let score = '100% Óptimo';
        let colorClass = 'background:rgba(16,185,129,0.15); color:#34d399; border-color:rgba(16,185,129,0.3);';

        if (tokens > 120000 && (m.id === 'ChatGPT' || m.id === 'Mistral')) {
          score = '85% Recomendado comprimir';
          colorClass = 'background:rgba(245,158,11,0.15); color:#fbbf24; border-color:rgba(245,158,11,0.3);';
        } else if (tokens > 180000) {
          score = '70% Contexto muy extenso';
          colorClass = 'background:rgba(239,68,68,0.15); color:#f87171; border-color:rgba(239,68,68,0.3);';
        }

        const pill = document.createElement('span');
        pill.className = 'cde-compat-pill';
        pill.style.cssText = colorClass;
        pill.textContent = `${m.name}: ${score}`;
        matrixEl.appendChild(pill);
      });
    }

    // Advanced Copy Handlers
    wrap.querySelector('#cde-btn-copy-prompt').onclick = () => {
      const promptOnly = currentFullPrompt.split('### CONTEXTO TÉCNICO ###')[0] || currentFullPrompt;
      copiarAlPortapapeles(promptOnly, () => showToast(wrap.querySelector('#cde-btn-copy-prompt'), '¡Prompt Copiado!'));
    };

    wrap.querySelector('#cde-btn-copy-context').onclick = () => {
      copiarAlPortapapeles(currentRawContext, () => showToast(wrap.querySelector('#cde-btn-copy-context'), '¡Contexto Copiado!'));
    };

    wrap.querySelector('#cde-btn-copy-html').onclick = () => {
      const htmlBody = targetElement ? targetElement.outerHTML : document.body.outerHTML;
      copiarAlPortapapeles(htmlBody, () => showToast(wrap.querySelector('#cde-btn-copy-html'), '¡HTML Copiado!'));
    };

    wrap.querySelector('#cde-btn-copy-css').onclick = () => {
      const cssRules = globalDatos?.exploradores?.cssAvanzado?.reglas || [];
      const cssStr = cssRules.map(r => r.cssText).join('\n');
      copiarAlPortapapeles(cssStr || '/* CSS no disponible */', () => showToast(wrap.querySelector('#cde-btn-copy-css'), '¡CSS Copiado!'));
    };

    wrap.querySelector('#cde-btn-copy-vars').onclick = () => {
      const vars = globalDatos?.exploradores?.cssAvanzado?.variablesDocumento || {};
      copiarAlPortapapeles(safeStringify(vars), () => showToast(wrap.querySelector('#cde-btn-copy-vars'), '¡Variables Copiadas!'));
    };

    wrap.querySelector('#cde-btn-copy-all').onclick = () => {
      copiarAlPortapapeles(currentFullPrompt, () => showToast(wrap.querySelector('#cde-btn-copy-all'), '¡Todo Copiado!'));
    };

    function showToast(btn, text) {
      const orig = btn.textContent;
      btn.textContent = text;
      setTimeout(() => btn.textContent = orig, 1800);
    }

    // Export Handlers
    wrap.querySelector('#btn-export-md').onclick = () => descargarArchivo(`ai-prompt-${selectedModel.toLowerCase()}.md`, currentFullPrompt, 'text/markdown');
    wrap.querySelector('#btn-export-txt').onclick = () => descargarArchivo(`ai-prompt-${selectedModel.toLowerCase()}.txt`, currentFullPrompt, 'text/plain');
    wrap.querySelector('#btn-export-json').onclick = () => descargarArchivo(`ai-context-${Date.now()}.json`, safeStringify({ prompt: currentFullPrompt, context: currentRawContext, metadata: { model: selectedModel, goal: selectedGoal, detail: selectedDetail } }), 'application/json');
    wrap.querySelector('#btn-export-prompt').onclick = () => descargarArchivo(`ai-prompt-${selectedModel.toLowerCase()}.prompt`, currentFullPrompt, 'text/plain');
    wrap.querySelector('#btn-export-ctx').onclick = () => descargarArchivo(`ai-context-${Date.now()}.ctx`, currentRawContext, 'text/plain');

    // History Render
    function renderHistory() {
      const list = wrap.querySelector('#cde-history-list');
      list.innerHTML = '';

      if (history.length === 0) {
        list.innerHTML = '<div style="color:#64748b; font-style:italic;">No hay prompts guardados en el historial.</div>';
        return;
      }

      history.forEach(item => {
        const div = document.createElement('div');
        div.className = 'cde-history-item';
        div.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="color:#38bdf8;">${item.favorite ? '⭐ ' : ''}${item.model} — ${item.action || 'Prompt'} (${item.detailLevel || 'Normal'})</strong>
            <span style="color:#64748b; font-size:10px;">${new Date(item.date).toLocaleTimeString()} • ${item.tokens || 0} tokens</span>
          </div>
          <div style="color:#cbd5e1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-family:monospace; font-size:10.5px; background:#020617; padding:4px 8px; border-radius:4px;">
            ${(item.prompt || '').substring(0, 130)}...
          </div>
          <div style="display:flex; gap:6px; margin-top:4px; align-items:center;">
            <button class="cde-preset-btn copy-h">📋 Copiar Prompt</button>
            <button class="cde-preset-btn export-h">⬇️ Exportar TXT</button>
            <button class="cde-preset-btn reuse-h" style="color:#38bdf8;">🔄 Reutilizar</button>
            <button class="cde-preset-btn fav-h">${item.favorite ? '⭐ Favorito' : '☆ Favorito'}</button>
            <button class="cde-preset-btn del-h" style="color:#f87171;">🗑️ Eliminar</button>
          </div>
        `;

        div.querySelector('.copy-h').onclick = () => copiarAlPortapapeles(item.prompt, () => alert('¡Prompt copiado al portapapeles!'));
        div.querySelector('.export-h').onclick = () => descargarArchivo(`prompt-${item.id}.txt`, item.prompt, 'text/plain');
        div.querySelector('.reuse-h').onclick = () => {
          selectedModel = item.model || 'ChatGPT';
          selectedDetail = item.detailLevel || 'Normal';
          updateGoalAndDetailUI();
          triggerRebuild();
        };
        div.querySelector('.fav-h').onclick = () => {
          toggleFavorite(item.id);
          renderHistory();
        };
        div.querySelector('.del-h').onclick = () => {
          deleteHistory(item.id);
          renderHistory();
        };

        list.appendChild(div);
      });
    }

    wrap.querySelector('#btn-clear-history').onclick = () => {
      if (confirm('¿Vaciar todo el historial de prompts?')) {
        history = [];
        if (window.chrome && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ [HISTORY_KEY]: [] });
        } else {
          try { localStorage.setItem(HISTORY_KEY, '[]'); } catch (e) { /* ignore */ }
        }
        renderHistory();
      }
    };

    loadHistory().then(renderHistory);

    return wrap;
  }

  window.CDEAIWorkspace = {
    renderWorkspace,
    renderTab: renderWorkspace
  };
})();
