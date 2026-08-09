// ============================================================================
// RONDA 18 — MÓDULO MEDIA ASSETS (IMÁGENES / VECTORES / RECURSOS VISUALES)
// ============================================================================
// Escanea exhaustivamente la página para detectar todos los recursos visuales
// (Imágenes, SVG, Iconos, Backgrounds, Canvas, Videos, Sprites) con vista previa real,
// información técnica, conversión de formato, descarga individual y masiva (ZIP),
// ubicación en el DOM e integración directa con AI Context Studio.
// ============================================================================

(() => {
  if (window.CDEMediaAssets) return;

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function hashStr(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) + str.charCodeAt(i);
      h = h | 0;
    }
    return (h >>> 0).toString(36);
  }

  function sanitizarNombre(str, defaultName = 'asset') {
    if (!str) return defaultName;
    try {
      const limpio = String(str).split('#')[0].split('?')[0];
      const partes = limpio.split('/').filter(Boolean);
      let nom = partes[partes.length - 1] || defaultName;
      nom = nom.replace(/[^a-zA-Z0-9_.-]/g, '_');
      return nom.length > 50 ? nom.substring(0, 47) + '...' : nom;
    } catch (e) {
      return defaultName;
    }
  }

  function obtenerExtension(url) {
    if (!url) return '';
    if (url.startsWith('data:image/svg+xml')) return 'svg';
    if (url.startsWith('data:image/png')) return 'png';
    if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) return 'jpg';
    if (url.startsWith('data:image/webp')) return 'webp';
    if (url.startsWith('data:image/gif')) return 'gif';
    try {
      const path = url.split('#')[0].split('?')[0];
      const m = path.match(/\.([a-zA-Z0-9]{1,5})$/);
      return m ? m[1].toLowerCase() : '';
    } catch (e) {
      return '';
    }
  }

  function construirSelectorDOM(el) {
    if (!el || el.nodeType !== 1) return 'nodo';
    if (el.id) return `#${el.id}`;
    let sel = el.tagName.toLowerCase();
    if (el.className && typeof el.className === 'string') {
      const cls = el.className.trim().split(/\s+/).filter(c => c && !c.startsWith('cde-')).slice(0, 2).join('.');
      if (cls) sel += '.' + cls;
    }
    if (el.parentElement) {
      const pSel = el.parentElement.tagName.toLowerCase();
      return `${pSel} > ${sel}`;
    }
    return sel;
  }

  function esElementoHerramienta(el) {
    if (!el) return true;
    try {
      if (el.id && el.id.startsWith('cde-')) return true;
      if (el.closest && (el.closest('#cde-panel-host') || el.closest('#cde-highlight-box') || el.closest('.cde-ai-wrapper'))) return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  // ============================================================================
  // 1. MOTOR DE ESCANEO COMPLETO DE MEDIA ASSETS
  // ============================================================================
  function escanearMediaAssets() {
    const assetsMap = new Map(); // key -> asset object
    const orden = [];

    function registrarAsset(key, assetData, refEl) {
      if (!assetsMap.has(key)) {
        const item = {
          id: 'ma_' + hashStr(key) + '_' + Math.random().toString(36).substr(2, 4),
          key,
          nombre: assetData.nombre || 'recurso',
          tipo: assetData.tipo || 'OTHER', // IMG, SVG, ICON, BACKGROUND, SPRITE, VIDEO, CANVAS, FONT ICON, OTHER
          categoriaFiltro: assetData.categoriaFiltro || 'Otros', // Imágenes, SVG, Iconos, Backgrounds, Videos, Canvas, Otros
          formato: assetData.formato || 'DESCONOCIDO',
          mime: assetData.mime || 'application/octet-stream',
          url: assetData.url || '',
          thumbUrl: assetData.thumbUrl || assetData.url || '',
          svgCode: assetData.svgCode || null,
          dimensiones: assetData.dimensiones || { width: 0, height: 0 },
          atributos: assetData.atributos || {},
          css: assetData.css || {},
          origenTipo: assetData.origenTipo || 'LOCAL', // LOCAL, DATA URI, BLOB, EXTERNO, INLINE
          estado: assetData.estado || 'Capturado',
          tamanoEstimado: assetData.tamanoEstimado || 'Detectado',
          referencias: []
        };
        assetsMap.set(key, item);
        orden.push(item);
      }

      const existing = assetsMap.get(key);
      if (refEl && !esElementoHerramienta(refEl)) {
        const sel = construirSelectorDOM(refEl);
        if (!existing.referencias.some(r => r.el === refEl)) {
          existing.referencias.push({
            el: refEl,
            selector: sel,
            tag: refEl.tagName ? refEl.tagName.toUpperCase() : 'NODO',
            idText: refEl.id || '—',
            classText: typeof refEl.className === 'string' ? refEl.className.trim() : '—'
          });
        }
      }
    }

    // ------------------------------------------------------------------
    // A) ESCANEO DE IMÁGENES (<img>, <picture>, <source>)
    // ------------------------------------------------------------------
    try {
      const imgs = Array.from(document.querySelectorAll('img'));
      imgs.forEach((img) => {
        if (esElementoHerramienta(img)) return;

        const src = img.currentSrc || img.src || img.getAttribute('data-src') || img.getAttribute('data-original');
        if (!src) return;

        let absoluteUrl = src;
        try { absoluteUrl = new URL(src, location.href).href; } catch (e) { /* keep as is */ }

        const ext = obtenerExtension(absoluteUrl) || 'png';
        const isData = absoluteUrl.startsWith('data:');
        const isBlob = absoluteUrl.startsWith('blob:');
        const isExternal = !isData && !isBlob && !absoluteUrl.includes(location.hostname);

        const rect = img.getBoundingClientRect();
        const w = img.naturalWidth || Math.round(rect.width);
        const h = img.naturalHeight || Math.round(rect.height);

        // Determinación de Icono vs Imagen
        const isSmall = (w > 0 && w <= 48 && h > 0 && h <= 48);
        const roleImg = img.getAttribute('role') === 'img';
        const ariaLabel = (img.getAttribute('aria-label') || '').toLowerCase();
        const isIconByName = /icon|logo|avatar|badge|symbol|button/i.test(img.className + ' ' + img.id + ' ' + ariaLabel);
        const isInsideClickable = Boolean(img.closest('button, a, nav'));

        const isIcon = isSmall || (isIconByName && isInsideClickable) || roleImg;
        const tipo = isIcon ? 'ICON' : 'IMG';
        const categoriaFiltro = isIcon ? 'Iconos' : 'Imágenes';

        const cs = getComputedStyle(img);

        const assetData = {
          nombre: sanitizarNombre(absoluteUrl, isIcon ? 'icon' : 'imagen') + (ext ? `.${ext}` : ''),
          tipo,
          categoriaFiltro,
          formato: ext ? ext.toUpperCase() : (isData ? 'DATA URI' : 'IMAGE'),
          mime: isData ? absoluteUrl.split(';')[0].replace('data:', '') : `image/${ext || 'png'}`,
          url: absoluteUrl,
          thumbUrl: absoluteUrl,
          dimensiones: {
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            naturalWidth: img.naturalWidth || 0,
            naturalHeight: img.naturalHeight || 0,
            aspectRatio: cs.aspectRatio || (w && h ? (w / h).toFixed(2) : 'auto')
          },
          atributos: {
            src: img.getAttribute('src') || '—',
            srcset: img.getAttribute('srcset') || '—',
            alt: img.getAttribute('alt') || '—',
            loading: img.getAttribute('loading') || 'eager',
            decoding: img.getAttribute('decoding') || 'auto',
            crossorigin: img.getAttribute('crossorigin') || '—'
          },
          css: {
            objectFit: cs.objectFit || 'fill',
            objectPosition: cs.objectPosition || '50% 50%',
            display: cs.display || 'inline',
            opacity: cs.opacity || '1'
          },
          origenTipo: isData ? 'DATA URI' : (isBlob ? 'BLOB' : (isExternal ? 'EXTERNO' : 'LOCAL')),
          estado: 'Cargado',
          tamanoEstimado: isData ? `${Math.round(absoluteUrl.length * 0.75 / 1024)} KB` : 'Remoto'
        };

        registrarAsset(absoluteUrl, assetData, img);
      });
    } catch (e) {
      console.warn('CDE MediaAssets: error escaneando <img>', e);
    }

    // ------------------------------------------------------------------
    // B) ESCANEO DE SVG INLINE Y VECTORES (<svg>, <use>, <symbol>)
    // ------------------------------------------------------------------
    try {
      const svgs = Array.from(document.querySelectorAll('svg'));
      svgs.forEach((svg) => {
        if (esElementoHerramienta(svg)) return;

        const rawHtml = svg.outerHTML;
        if (!rawHtml) return;

        const rect = svg.getBoundingClientRect();
        const w = Math.round(rect.width) || parseInt(svg.getAttribute('width') || '0', 10);
        const h = Math.round(rect.height) || parseInt(svg.getAttribute('height') || '0', 10);
        const viewBox = svg.getAttribute('viewBox') || (w && h ? `0 0 ${w} ${h}` : '—');

        const pathsCount = svg.querySelectorAll('path').length;
        const shapesCount = svg.querySelectorAll('circle, rect, line, polygon, polyline').length;

        const isSmall = (w > 0 && w <= 64 && h > 0 && h <= 64);
        const isIcon = isSmall || Boolean(svg.closest('button, a, nav, header')) || svg.getAttribute('aria-hidden') === 'true';

        const tipo = isIcon ? 'ICON' : 'SVG';
        const categoriaFiltro = isIcon ? 'Iconos' : 'SVG';

        const fill = svg.getAttribute('fill') || getComputedStyle(svg).fill || 'currentColor';
        const stroke = svg.getAttribute('stroke') || getComputedStyle(svg).stroke || 'none';

        const key = 'svg_code_' + hashStr(rawHtml);

        const assetData = {
          nombre: `vector_${hashStr(rawHtml).substring(0, 6)}.svg`,
          tipo,
          categoriaFiltro,
          formato: 'SVG',
          mime: 'image/svg+xml',
          url: `data:image/svg+xml;utf8,${encodeURIComponent(rawHtml)}`,
          thumbUrl: `data:image/svg+xml;utf8,${encodeURIComponent(rawHtml)}`,
          svgCode: rawHtml,
          dimensiones: {
            width: w,
            height: h,
            viewBox,
            pathsCount,
            shapesCount
          },
          atributos: {
            viewBox,
            fill,
            stroke,
            width: svg.getAttribute('width') || '100%',
            height: svg.getAttribute('height') || '100%'
          },
          css: {
            display: getComputedStyle(svg).display,
            opacity: getComputedStyle(svg).opacity
          },
          origenTipo: 'INLINE',
          estado: 'Inline SVG',
          tamanoEstimado: `${(rawHtml.length / 1024).toFixed(1)} KB`
        };

        registrarAsset(key, assetData, svg);
      });
    } catch (e) {
      console.warn('CDE MediaAssets: error escaneando <svg>', e);
    }

    // ------------------------------------------------------------------
    // C) ESCANEO DE FONDOS (background-image: url(...))
    // ------------------------------------------------------------------
    try {
      const allEls = document.querySelectorAll('*');
      allEls.forEach((el) => {
        if (esElementoHerramienta(el)) return;

        const cs = getComputedStyle(el);
        const bgImg = cs.backgroundImage;
        if (!bgImg || bgImg === 'none') return;

        const matches = Array.from(bgImg.matchAll(/url\(["']?(.*?)["']?\)/g));
        matches.forEach((m) => {
          const bgUrl = m[1];
          if (!bgUrl || bgUrl.startsWith('data:image/svg+xml')) return;

          let absBgUrl = bgUrl;
          try { absBgUrl = new URL(bgUrl, location.href).href; } catch (e) { /* keep */ }

          const ext = obtenerExtension(absBgUrl) || 'png';
          const isData = absBgUrl.startsWith('data:');
          const isExternal = !isData && !absBgUrl.includes(location.hostname);

          const isSprite = cs.backgroundPosition !== '0% 0%' && cs.backgroundPosition !== '0px 0px';
          const tipo = isSprite ? 'SPRITE' : 'BACKGROUND';

          const rect = el.getBoundingClientRect();

          const assetData = {
            nombre: sanitizarNombre(absBgUrl, 'background') + (ext ? `.${ext}` : ''),
            tipo,
            categoriaFiltro: 'Backgrounds',
            formato: ext ? ext.toUpperCase() : 'IMAGE',
            mime: `image/${ext || 'png'}`,
            url: absBgUrl,
            thumbUrl: absBgUrl,
            dimensiones: {
              width: Math.round(rect.width),
              height: Math.round(rect.height)
            },
            atributos: {},
            css: {
              backgroundSize: cs.backgroundSize || 'auto',
              backgroundPosition: cs.backgroundPosition || '0% 0%',
              backgroundRepeat: cs.backgroundRepeat || 'repeat'
            },
            origenTipo: isData ? 'DATA URI' : (isExternal ? 'EXTERNO' : 'LOCAL'),
            estado: 'Cargado',
            tamanoEstimado: 'Fondo CSS'
          };

          registrarAsset(absBgUrl, assetData, el);
        });
      });
    } catch (e) {
      console.warn('CDE MediaAssets: error escaneando background-image', e);
    }

    // ------------------------------------------------------------------
    // D) ESCANEO DE CANVAS (<canvas>)
    // ------------------------------------------------------------------
    try {
      const canvases = Array.from(document.querySelectorAll('canvas'));
      canvases.forEach((c) => {
        if (esElementoHerramienta(c)) return;

        let dataUrl = '';
        try {
          dataUrl = c.toDataURL('image/png');
        } catch (e) {
          /* canvas tainted by cross-origin */
        }

        const rect = c.getBoundingClientRect();
        const key = 'canvas_' + (dataUrl ? hashStr(dataUrl) : (c.id || Math.random()));

        const assetData = {
          nombre: `canvas_${c.id || 'render'}.png`,
          tipo: 'CANVAS',
          categoriaFiltro: 'Canvas',
          formato: 'PNG',
          mime: 'image/png',
          url: dataUrl || '',
          thumbUrl: dataUrl || '',
          dimensiones: {
            width: c.width || Math.round(rect.width),
            height: c.height || Math.round(rect.height)
          },
          atributos: {
            width: c.width,
            height: c.height
          },
          css: {
            display: getComputedStyle(c).display
          },
          origenTipo: 'DATA URI',
          estado: dataUrl ? 'Capturado' : 'CORS restringido',
          tamanoEstimado: dataUrl ? `${Math.round(dataUrl.length * 0.75 / 1024)} KB` : 'Canvas 2D/3D'
        };

        registrarAsset(key, assetData, c);
      });
    } catch (e) {
      console.warn('CDE MediaAssets: error escaneando <canvas>', e);
    }

    // ------------------------------------------------------------------
    // E) ESCANEO DE VÍDEOS Y MEDIA (<video>, poster, <source>)
    // ------------------------------------------------------------------
    try {
      const videos = Array.from(document.querySelectorAll('video'));
      videos.forEach((v) => {
        if (esElementoHerramienta(v)) return;

        if (v.poster) {
          let absPoster = v.poster;
          try { absPoster = new URL(v.poster, location.href).href; } catch (e) { /* keep */ }
          registrarAsset(absPoster, {
            nombre: sanitizarNombre(absPoster, 'video_poster') + '.jpg',
            tipo: 'IMG',
            categoriaFiltro: 'Imágenes',
            formato: 'JPG',
            mime: 'image/jpeg',
            url: absPoster,
            thumbUrl: absPoster,
            dimensiones: { width: v.videoWidth || 0, height: v.videoHeight || 0 },
            origenTipo: 'LOCAL',
            estado: 'Poster Video'
          }, v);
        }

        const videoSrc = v.currentSrc || v.src || (v.querySelector('source') && v.querySelector('source').src);
        if (videoSrc) {
          let absVideo = videoSrc;
          try { absVideo = new URL(videoSrc, location.href).href; } catch (e) { /* keep */ }

          const ext = obtenerExtension(absVideo) || 'mp4';
          registrarAsset(absVideo, {
            nombre: sanitizarNombre(absVideo, 'video') + `.${ext}`,
            tipo: 'VIDEO',
            categoriaFiltro: 'Videos',
            formato: ext.toUpperCase(),
            mime: `video/${ext}`,
            url: absVideo,
            thumbUrl: v.poster || '',
            dimensiones: { width: v.videoWidth || 0, height: v.videoHeight || 0 },
            atributos: {
              controls: v.controls,
              autoplay: v.autoplay,
              loop: v.loop
            },
            origenTipo: 'LOCAL',
            estado: 'Video HTML5'
          }, v);
        }
      });
    } catch (e) {
      console.warn('CDE MediaAssets: error escaneando <video>', e);
    }

    return orden;
  }

  // ============================================================================
  // 2. MOTOR DE CONVERSIÓN DE FORMATOS (OFFSCREEN CANVAS)
  // ============================================================================
  function convertirYDescargar(asset, formatoDestino, customFilename = '') {
    const filename = customFilename || asset.nombre.replace(/\.[^/.]+$/, "") + '.' + formatoDestino;

    if (asset.tipo === 'SVG' || asset.svgCode) {
      if (formatoDestino === 'svg') {
        const blob = new Blob([asset.svgCode], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        descargarBlobDirecto(url, filename);
        return;
      }

      // Convert SVG to PNG / JPG / WEBP
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const w = asset.dimensiones.width || asset.dimensiones.naturalWidth || 300;
      const h = asset.dimensiones.height || asset.dimensiones.naturalHeight || 300;
      canvas.width = w;
      canvas.height = h;

      const svgBlob = new Blob([asset.svgCode], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        if (formatoDestino === 'jpg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);

        const mime = formatoDestino === 'jpg' ? 'image/jpeg' : (formatoDestino === 'webp' ? 'image/webp' : 'image/png');
        try {
          const dataUrl = canvas.toDataURL(mime, 0.95);
          descargarDataUrl(dataUrl, filename);
        } catch (e) {
          alert('❌ No se pudo convertir el SVG: ' + e.message);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        alert('❌ Error al renderizar SVG para conversión.');
      };
      img.src = url;
    } else {
      // Raster image
      if (formatoDestino === asset.formato.toLowerCase()) {
        if (asset.url.startsWith('data:')) {
          descargarDataUrl(asset.url, filename);
        } else {
          descargarUrlRemota(asset.url, filename);
        }
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const w = img.naturalWidth || asset.dimensiones.width || 300;
        const h = img.naturalHeight || asset.dimensiones.height || 300;
        canvas.width = w;
        canvas.height = h;

        if (formatoDestino === 'jpg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);

        const mime = formatoDestino === 'jpg' ? 'image/jpeg' : (formatoDestino === 'webp' ? 'image/webp' : 'image/png');
        try {
          const dataUrl = canvas.toDataURL(mime, 0.95);
          descargarDataUrl(dataUrl, filename);
        } catch (e) {
          alert('⚠️ [NO DESCARGABLE DIRECTAMENTE] La imagen tiene restricciones CORS del servidor remoto. Podés descargar el enlace directo.');
          descargarUrlRemota(asset.url, filename);
        }
      };

      img.onerror = () => {
        descargarUrlRemota(asset.url, filename);
      };

      img.src = asset.url;
    }
  }

  function descargarDataUrl(dataUrl, filename) {
    if (window.chrome && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ action: 'descargar', url: dataUrl, filename }, (res) => {
        if (chrome.runtime.lastError || (res && !res.ok)) {
          descargarFallbackA(dataUrl, filename);
        }
      });
    } else {
      descargarFallbackA(dataUrl, filename);
    }
  }

  function descargarBlobDirecto(blobUrl, filename) {
    descargarFallbackA(blobUrl, filename);
  }

  function descargarUrlRemota(url, filename) {
    if (window.chrome && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({ action: 'descargar-asset', url, filename }, (res) => {
        if (chrome.runtime.lastError || (res && !res.ok)) {
          window.open(url, '_blank');
        }
      });
    } else {
      window.open(url, '_blank');
    }
  }

  function descargarFallbackA(href, filename) {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // ============================================================================
  // 3. RENDERIZADO DEL NÚCLEO DE LA INTERFAZ MEDIA ASSETS
  // ============================================================================
  function renderTabMediaAssets() {
    const wrap = document.createElement('div');
    wrap.className = 'cde-media-assets-root';
    wrap.style.cssText = 'display:flex; flex-direction:column; gap:16px; font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color:#0f172a; padding:4px;';

    // Header & Counters
    const headerBox = document.createElement('div');
    headerBox.style.cssText = 'background:#1e293b; color:#f8fafc; padding:16px; border-radius:12px; display:flex; flex-direction:column; gap:12px; box-shadow:0 4px 12px rgba(0,0,0,0.1);';
    
    headerBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div style="display:flex; align-items:center; gap:10px;">
          <span style="font-size:22px;">🖼️</span>
          <div>
            <h2 style="margin:0; font-size:16px; font-weight:800; color:#ffffff; letter-spacing:-0.02em;">Media Assets & Inspector Visual</h2>
            <p style="margin:2px 0 0; font-size:11.5px; color:#94a3b8;">Escaneo completo de imágenes, SVG, iconos, backgrounds, canvas y recursos de la página.</p>
          </div>
        </div>
        <button id="ma-btn-rescan" style="background:#4f46e5; color:#fff; border:none; padding:8px 14px; border-radius:8px; font-size:11.5px; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:6px; transition:all 0.15s ease;">
          <span>🔄</span> Recalcular Escaneo
        </button>
      </div>

      <div id="ma-stats-bar" style="display:flex; flex-wrap:wrap; gap:8px; font-size:11px; background:#0f172a; padding:10px 12px; border-radius:8px; border:1px solid #334155;">
        <span style="color:#94a3b8;">Escaneando documento...</span>
      </div>
    `;

    wrap.appendChild(headerBox);

    // Filter Controls Bar
    const filterBar = document.createElement('div');
    filterBar.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; background:#ffffff; padding:12px; border-radius:10px; border:1px solid #e2e8f0; shadow:0 1px 3px rgba(0,0,0,0.05);';

    filterBar.innerHTML = `
      <div id="ma-category-filters" style="display:flex; flex-wrap:wrap; gap:6px;">
        <!-- Categorías dinámicas -->
      </div>

      <div style="display:flex; align-items:center; gap:8px; flex:1; max-width:280px;">
        <span style="font-size:13px; color:#64748b;">🔍</span>
        <input type="text" id="ma-search-input" placeholder="Buscar por nombre, URL, selector..." style="width:100%; padding:6px 10px; border-radius:6px; border:1px solid #cbd5e1; font-size:11.5px; outline:none;" />
      </div>

      <div style="display:flex; align-items:center; gap:8px;">
        <button id="ma-btn-select-all" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; padding:6px 10px; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer;">☑️ Seleccionar Todos</button>
        <button id="ma-btn-download-selected" style="background:#059669; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer;">📦 Descargar Seleccionados (ZIP)</button>
        <button id="ma-btn-download-all" style="background:#0284c7; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer;">⬇️ Descargar Todo (ZIP)</button>
      </div>
    `;

    wrap.appendChild(filterBar);

    // Layout principal: Grid + Panel de detalles lateral
    const mainContainer = document.createElement('div');
    mainContainer.style.cssText = 'display:grid; grid-template-columns:1fr; gap:16px; transition:grid-template-columns 0.2s ease;';

    const gridContainer = document.createElement('div');
    gridContainer.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:12px; max-height:550px; overflow-y:auto; padding:4px;';

    const detailDrawer = document.createElement('div');
    detailDrawer.id = 'ma-detail-drawer';
    detailDrawer.style.cssText = 'display:none; background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; box-shadow:0 4px 12px rgba(0,0,0,0.08); flex-direction:column; gap:12px; max-height:550px; overflow-y:auto;';

    mainContainer.appendChild(gridContainer);
    mainContainer.appendChild(detailDrawer);
    wrap.appendChild(mainContainer);

    // State Variables
    let allAssets = [];
    let activeCategory = 'Todos';
    let searchQuery = '';
    const selectedIds = new Set();
    let selectedAssetForDetail = null;

    const categories = ['Todos', 'Imágenes', 'SVG', 'Iconos', 'Backgrounds', 'Videos', 'Canvas', 'Otros'];

    function ejecutarEscaneo() {
      gridContainer.innerHTML = '<div style="grid-column:1/-1; padding:40px; text-align:center; color:#64748b; font-size:12px;">⏳ Escaneando recursos visuales de la página...</div>';
      
      setTimeout(() => {
        allAssets = escanearMediaAssets();
        actualizarStats();
        renderFilterButtons();
        renderGrid();
      }, 50);
    }

    function actualizarStats() {
      const counts = {
        total: allAssets.length,
        imgs: allAssets.filter(a => a.categoriaFiltro === 'Imágenes').length,
        svgs: allAssets.filter(a => a.categoriaFiltro === 'SVG').length,
        icons: allAssets.filter(a => a.categoriaFiltro === 'Iconos').length,
        bgs: allAssets.filter(a => a.categoriaFiltro === 'Backgrounds').length,
        videos: allAssets.filter(a => a.categoriaFiltro === 'Videos').length,
        canvas: allAssets.filter(a => a.categoriaFiltro === 'Canvas').length,
        otros: allAssets.filter(a => a.categoriaFiltro === 'Otros').length
      };

      const statsBar = headerBox.querySelector('#ma-stats-bar');
      statsBar.innerHTML = `
        <span style="color:#ffffff; font-weight:700;">Recursos Encontrados: <strong style="color:#38bdf8;">${counts.total}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">Imágenes: <strong>${counts.imgs}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">SVG: <strong>${counts.svgs}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">Iconos: <strong>${counts.icons}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">Backgrounds: <strong>${counts.bgs}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">Videos: <strong>${counts.videos}</strong></span>
        <span style="color:#cbd5e1;">·</span>
        <span style="color:#cbd5e1;">Canvas: <strong>${counts.canvas}</strong></span>
      `;
    }

    function renderFilterButtons() {
      const container = filterBar.querySelector('#ma-category-filters');
      container.innerHTML = '';

      categories.forEach(cat => {
        const btn = document.createElement('button');
        const isActive = activeCategory === cat;
        btn.style.cssText = `background:${isActive ? '#4f46e5' : '#f1f5f9'}; color:${isActive ? '#ffffff' : '#334155'}; border:${isActive ? 'none' : '1px solid #cbd5e1'}; padding:5px 10px; border-radius:6px; font-size:11px; font-weight:700; cursor:pointer; transition:all 0.15s ease;`;
        
        const count = cat === 'Todos' ? allAssets.length : allAssets.filter(a => a.categoriaFiltro === cat).length;
        btn.textContent = `${cat} (${count})`;

        btn.onclick = () => {
          activeCategory = cat;
          renderFilterButtons();
          renderGrid();
        };

        container.appendChild(btn);
      });
    }

    function renderGrid() {
      gridContainer.innerHTML = '';

      const filtrados = allAssets.filter(a => {
        if (activeCategory !== 'Todos' && a.categoriaFiltro !== activeCategory) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const matchName = a.nombre.toLowerCase().includes(q);
          const matchUrl = a.url.toLowerCase().includes(q);
          const matchSel = a.referencias.some(r => r.selector.toLowerCase().includes(q));
          if (!matchName && !matchUrl && !matchSel) return false;
        }
        return true;
      });

      if (filtrados.length === 0) {
        gridContainer.innerHTML = '<div style="grid-column:1/-1; padding:40px; text-align:center; color:#64748b; font-size:12px; background:#f8fafc; border-radius:8px;">[NO DETECTADO] Ningún recurso visual coincide con los filtros aplicados.</div>';
        return;
      }

      filtrados.forEach(asset => {
        const card = document.createElement('div');
        const isSelected = selectedIds.has(asset.id);
        const isInspected = selectedAssetForDetail && selectedAssetForDetail.id === asset.id;

        card.style.cssText = `background:#ffffff; border:2px solid ${isInspected ? '#4f46e5' : (isSelected ? '#818cf8' : '#e2e8f0')}; border-radius:10px; padding:10px; display:flex; flex-direction:column; gap:8px; position:relative; cursor:pointer; transition:all 0.15s ease; box-shadow:0 2px 4px rgba(0,0,0,0.02);`;

        // Checkbox & Type Badge
        const topRow = document.createElement('div');
        topRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center;';

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = isSelected;
        chk.onclick = (e) => {
          e.stopPropagation();
          if (chk.checked) selectedIds.add(asset.id);
          else selectedIds.delete(asset.id);
          card.style.borderColor = chk.checked ? '#818cf8' : '#e2e8f0';
        };

        const typeBadge = document.createElement('span');
        typeBadge.style.cssText = 'font-size:9px; font-weight:800; background:#e0e7ff; color:#3730a3; padding:2px 6px; border-radius:4px; text-transform:uppercase;';
        typeBadge.textContent = asset.tipo;

        topRow.appendChild(chk);
        topRow.appendChild(typeBadge);
        card.appendChild(topRow);

        // Preview Box (Thumbnail Real)
        const thumbBox = document.createElement('div');
        thumbBox.style.cssText = 'height:90px; background:#f8fafc; border:1px solid #f1f5f9; border-radius:6px; display:flex; align-items:center; justify-content:center; overflow:hidden; padding:4px;';

        if (asset.svgCode) {
          thumbBox.innerHTML = asset.svgCode;
          const svgEl = thumbBox.querySelector('svg');
          if (svgEl) {
            svgEl.style.maxWidth = '100%';
            svgEl.style.maxHeight = '80px';
            svgEl.style.height = 'auto';
            if (!svgEl.getAttribute('fill') && !svgEl.getAttribute('stroke')) svgEl.style.color = '#1e293b';
          }
        } else if (asset.thumbUrl) {
          const img = document.createElement('img');
          img.src = asset.thumbUrl;
          img.loading = 'lazy';
          img.style.cssText = 'max-width:100%; max-height:80px; object-fit:contain; border-radius:4px;';
          img.onerror = () => {
            thumbBox.innerHTML = '<span style="font-size:10px; color:#94a3b8;">⚠️ Imagen remota</span>';
          };
          thumbBox.appendChild(img);
        } else {
          thumbBox.innerHTML = '<span style="font-size:10px; color:#94a3b8;">📁 Sin miniatura</span>';
        }

        card.appendChild(thumbBox);

        // Metadata Text
        const dimStr = asset.dimensiones.width && asset.dimensiones.height
          ? `${asset.dimensiones.width} × ${asset.dimensiones.height}`
          : (asset.dimensiones.viewBox || 'Dim. auto');

        const refSel = asset.referencias[0] ? asset.referencias[0].selector : 'Documento global';

        const infoBox = document.createElement('div');
        infoBox.style.cssText = 'display:flex; flex-direction:column; gap:2px; font-size:10.5px;';
        infoBox.innerHTML = `
          <strong style="color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(asset.nombre)}">${escapeHtml(asset.nombre)}</strong>
          <span style="color:#64748b;">${asset.formato} · ${dimStr}</span>
          <span style="color:#94a3b8; font-size:9.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(refSel)}">${escapeHtml(refSel)}</span>
        `;
        card.appendChild(infoBox);

        // Click on Card -> Open Detail Panel
        card.onclick = () => {
          selectedAssetForDetail = asset;
          abrirPanelDetalles(asset);
          renderGrid();
        };

        gridContainer.appendChild(card);
      });
    }

    function abrirPanelDetalles(asset) {
      mainContainer.style.gridTemplateColumns = '1fr 340px';
      detailDrawer.style.display = 'flex';
      detailDrawer.innerHTML = '';

      const header = document.createElement('div');
      header.style.cssText = 'display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #f1f5f9; padding-bottom:8px;';
      header.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-size:16px;">🔍</span>
          <h3 style="margin:0; font-size:13px; font-weight:800; color:#0f172a;">Detalles del Recurso</h3>
        </div>
        <button id="ma-close-drawer" style="background:transparent; border:none; color:#64748b; font-size:16px; cursor:pointer;">✕</button>
      `;
      header.querySelector('#ma-close-drawer').onclick = () => {
        mainContainer.style.gridTemplateColumns = '1fr';
        detailDrawer.style.display = 'none';
        selectedAssetForDetail = null;
        renderGrid();
      };
      detailDrawer.appendChild(header);

      // Large Preview
      const previewBox = document.createElement('div');
      previewBox.style.cssText = 'background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px; display:flex; justify-content:center; align-items:center; min-height:140px;';
      
      if (asset.svgCode) {
        previewBox.innerHTML = asset.svgCode;
        const svgEl = previewBox.querySelector('svg');
        if (svgEl) {
          svgEl.style.maxWidth = '100%';
          svgEl.style.maxHeight = '140px';
        }
      } else if (asset.url) {
        previewBox.innerHTML = `<img src="${asset.url}" style="max-width:100%; max-height:140px; object-fit:contain;" />`;
      } else {
        previewBox.innerHTML = '<span style="font-size:11px; color:#64748b;">Sin previsualización</span>';
      }
      detailDrawer.appendChild(previewBox);

      // Detail Tabs / Properties Table
      const dimStr = asset.dimensiones.width && asset.dimensiones.height
        ? `${asset.dimensiones.width} × ${asset.dimensiones.height} px`
        : 'Dimensiones variables';

      const infoTable = document.createElement('table');
      infoTable.style.cssText = 'width:100%; font-size:11px; border-collapse:collapse; color:#334155;';
      
      const props = [
        ['Nombre', asset.nombre],
        ['Tipo', asset.tipo],
        ['Categoría', asset.categoriaFiltro],
        ['Formato', asset.formato],
        ['Origen', asset.origenTipo],
        ['Dimensiones', dimStr],
        ['ViewBox', asset.dimensiones.viewBox || '—'],
        ['Estado', asset.estado],
        ['URL', asset.url.length > 40 ? asset.url.substring(0, 37) + '...' : asset.url]
      ];

      props.forEach(([k, v]) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td style="padding:3px 0; color:#64748b; font-weight:500; width:35%; border-bottom:1px solid #f1f5f9;">${k}</td><td style="padding:3px 0; font-family:monospace; word-break:break-all; border-bottom:1px solid #f1f5f9;">${escapeHtml(v)}</td>`;
        infoTable.appendChild(tr);
      });

      detailDrawer.appendChild(infoTable);

      // References / Element Locator Section
      const refSection = document.createElement('div');
      refSection.style.cssText = 'display:flex; flex-direction:column; gap:6px; background:#f8fafc; padding:10px; border-radius:8px; border:1px solid #e2e8f0; font-size:11px;';
      
      const refCount = asset.referencias.length;
      refSection.innerHTML = `<strong style="color:#0f172a;">📍 ${refCount} Referencia(s) en la página:</strong>`;

      if (refCount === 0) {
        refSection.innerHTML += '<span style="color:#94a3b8;">Recurso global o no vinculado a un elemento individual.</span>';
      } else {
        asset.referencias.forEach((ref) => {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:#ffffff; padding:4px 8px; border-radius:4px; border:1px solid #cbd5e1;';
          row.innerHTML = `<span style="font-family:monospace; color:#4f46e5; overflow:hidden; text-overflow:ellipsis; max-width:180px;">${escapeHtml(ref.selector)}</span>`;

          const locateBtn = document.createElement('button');
          locateBtn.textContent = '🎯 Ubicar';
          locateBtn.style.cssText = 'background:#10b981; color:#fff; border:none; padding:2px 6px; border-radius:4px; font-size:10px; font-weight:700; cursor:pointer;';
          
          locateBtn.onclick = () => {
            if (ref.el && document.body.contains(ref.el)) {
              ref.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
              
              // Trigger existing highlight or flash outline
              if (window.CDEInspector && typeof window.CDEInspector.posicionarHighlight === 'function') {
                window.CDEInspector.posicionarHighlight(ref.el);
              } else {
                const orig = ref.el.style.outline;
                ref.el.style.outline = '3px solid #6366f1';
                setTimeout(() => { ref.el.style.outline = orig; }, 2000);
              }
            } else {
              alert('⚠️ El elemento ya no existe en el DOM.');
            }
          };

          row.appendChild(locateBtn);
          refSection.appendChild(row);
        });
      }

      detailDrawer.appendChild(refSection);

      // SVG Code Section if SVG
      if (asset.svgCode) {
        const codeBox = document.createElement('div');
        codeBox.style.cssText = 'display:flex; flex-direction:column; gap:4px;';
        codeBox.innerHTML = `
          <strong style="font-size:11px; color:#0f172a;">📝 Código SVG Completo:</strong>
          <textarea readonly style="width:100%; height:90px; background:#1e293b; color:#38bdf8; font-family:monospace; font-size:10px; padding:6px; border-radius:6px; border:none; resize:vertical;">${asset.svgCode}</textarea>
          <button id="ma-copy-svg" style="align-self:flex-start; background:#4f46e5; color:#fff; border:none; padding:4px 8px; border-radius:4px; font-size:10.5px; font-weight:700; cursor:pointer;">📋 Copiar Código SVG</button>
        `;
        codeBox.querySelector('#ma-copy-svg').onclick = () => {
          navigator.clipboard.writeText(asset.svgCode);
          codeBox.querySelector('#ma-copy-svg').textContent = '¡Copiado!';
          setTimeout(() => codeBox.querySelector('#ma-copy-svg').textContent = '📋 Copiar Código SVG', 2000);
        };
        detailDrawer.appendChild(codeBox);
      }

      // Download Actions
      const actionsBox = document.createElement('div');
      actionsBox.style.cssText = 'display:flex; flex-direction:column; gap:8px; border-top:1px solid #f1f5f9; padding-top:12px;';
      
      actionsBox.innerHTML = `
        <strong style="font-size:11px; color:#0f172a;">⬇️ Descargar / Convertir:</strong>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button id="ma-btn-orig" style="flex:1; background:#0f172a; color:#fff; border:none; padding:6px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">Original</button>
          <button id="ma-btn-png" style="flex:1; background:#3b82f6; color:#fff; border:none; padding:6px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">PNG</button>
          <button id="ma-btn-jpg" style="flex:1; background:#f59e0b; color:#fff; border:none; padding:6px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">JPG</button>
          <button id="ma-btn-webp" style="flex:1; background:#10b981; color:#fff; border:none; padding:6px; border-radius:6px; font-size:10.5px; font-weight:700; cursor:pointer;">WEBP</button>
        </div>
        <button id="ma-btn-send-ai" style="background:linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color:#ffffff; border:none; padding:8px; border-radius:6px; font-size:11px; font-weight:800; cursor:pointer; margin-top:4px; display:flex; justify-content:center; align-items:center; gap:6px;">
          🤖 Enviar a AI Context Studio
        </button>
      `;

      actionsBox.querySelector('#ma-btn-orig').onclick = () => convertirYDescargar(asset, asset.formato.toLowerCase());
      actionsBox.querySelector('#ma-btn-png').onclick = () => convertirYDescargar(asset, 'png');
      actionsBox.querySelector('#ma-btn-jpg').onclick = () => convertirYDescargar(asset, 'jpg');
      actionsBox.querySelector('#ma-btn-webp').onclick = () => convertirYDescargar(asset, 'webp');

      // AI Context Studio Integration
      actionsBox.querySelector('#ma-btn-send-ai').onclick = () => {
        const mdText = `
### 🖼️ RECURSO VISUAL (Media Assets)
- **Nombre**: ${asset.nombre}
- **Tipo**: ${asset.tipo}
- **Formato**: ${asset.formato}
- **Dimensiones**: ${asset.dimensiones.width || 0} × ${asset.dimensiones.height || 0}
- **URL**: ${asset.url}
- **Selector DOM**: ${asset.referencias[0] ? asset.referencias[0].selector : 'Global'}
- **Atributos**: ${JSON.stringify(asset.atributos)}
- **CSS Relevante**: ${JSON.stringify(asset.css)}
${asset.svgCode ? `\n\`\`\`xml\n${asset.svgCode}\n\`\`\`` : ''}
`;
        navigator.clipboard.writeText(mdText);
        alert('✅ Recurso enviado a AI Context Studio (Información técnica copiada al portapapeles y lista para tu prompt).');
      };

      detailDrawer.appendChild(actionsBox);
    }

    // Event Handlers for Filter Bar
    filterBar.querySelector('#ma-search-input').oninput = (e) => {
      searchQuery = e.target.value;
      renderGrid();
    };

    filterBar.querySelector('#ma-btn-select-all').onclick = () => {
      if (selectedIds.size === allAssets.length) {
        selectedIds.clear();
      } else {
        allAssets.forEach(a => selectedIds.add(a.id));
      }
      renderGrid();
    };

    // Bulk ZIP Download
    filterBar.querySelector('#ma-btn-download-selected').onclick = () => {
      if (selectedIds.size === 0) {
        alert('⚠️ Seleccioná al menos un recurso antes de descargar.');
        return;
      }
      const seleccionados = allAssets.filter(a => selectedIds.has(a.id));
      descargarMasivoZip(seleccionados, 'media-assets-seleccionados');
    };

    filterBar.querySelector('#ma-btn-download-all').onclick = () => {
      if (allAssets.length === 0) {
        alert('⚠️ No hay recursos para descargar.');
        return;
      }
      descargarMasivoZip(allAssets, 'media-assets-completo');
    };

    headerBox.querySelector('#ma-btn-rescan').onclick = () => {
      ejecutarEscaneo();
    };

    // Initial Trigger
    ejecutarEscaneo();

    return wrap;
  }

  // ============================================================================
  // 4. DESCARGA MASIVA EN ESTRUCTURA DE CARPETAS (ZIP)
  // ============================================================================
  function descargarMasivoZip(assetsList, zipName = 'media-assets') {
    const archivos = [];
    const nameTracker = new Map(); // folder -> Set of used names

    function getUniqueName(folder, rawName) {
      if (!nameTracker.has(folder)) nameTracker.set(folder, new Set());
      const set = nameTracker.get(folder);

      let name = rawName;
      let counter = 2;
      const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
      const base = name.replace(/\.[^/.]+$/, "");

      while (set.has(name)) {
        name = `${base}-${counter}${ext}`;
        counter++;
      }
      set.add(name);
      return name;
    }

    assetsList.forEach((asset) => {
      let folder = 'images';
      if (asset.categoriaFiltro === 'SVG') folder = 'svg';
      else if (asset.categoriaFiltro === 'Iconos') folder = 'icons';
      else if (asset.categoriaFiltro === 'Backgrounds') folder = 'backgrounds';
      else if (asset.categoriaFiltro === 'Videos') folder = 'video';
      else if (asset.categoriaFiltro === 'Canvas' || asset.categoriaFiltro === 'Otros') folder = 'other';

      const safeName = getUniqueName(folder, asset.nombre);
      const targetPath = `${zipName}/${folder}/${safeName}`;

      if (asset.svgCode) {
        archivos.push({
          ruta: targetPath,
          contenido: asset.svgCode
        });
      } else if (asset.url.startsWith('data:')) {
        archivos.push({
          ruta: targetPath,
          contenido: asset.url
        });
      } else if (asset.url.startsWith('http')) {
        archivos.push({
          ruta: targetPath,
          origen: 'asset',
          url: asset.url
        });
      }
    });

    if (window.chrome && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'descargar-zip',
        carpeta_raiz: zipName,
        archivos
      }, (res) => {
        if (chrome.runtime.lastError || (res && !res.ok)) {
          alert('❌ Error al generar el ZIP masivo: ' + (chrome.runtime.lastError?.message || res?.error));
        } else {
          // Exito
        }
      });
    } else {
      alert('⚠️ Descarga masiva ZIP requiere el canal de extensión activo.');
    }
  }

  // Exports Module API
  window.CDEMediaAssets = {
    escanear: escanearMediaAssets,
    convertirYDescargar,
    renderTab: renderTabMediaAssets
  };

})();
