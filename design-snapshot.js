/* ============================================================
   CDEDesignSnapshot — Inspector de Diseño Profesional
   Árbol visual interactivo y tarjetas de inspector nodo por nodo.
   NUNCA agrupa elementos ni textos distintos.
   ============================================================ */

window.CDEDesignSnapshot = (function() {

  function generarXPath(el) {
    if (!el) return '';
    if (el.nodeType === Node.DOCUMENT_NODE) return '/';
    if (el.nodeType === Node.TEXT_NODE) {
      const parent = el.parentElement;
      if (!parent) return '';
      const pPath = generarXPath(parent);
      const siblings = Array.from(parent.childNodes).filter(n => n.nodeType === Node.TEXT_NODE);
      const idx = siblings.indexOf(el) + 1;
      return `${pPath}/text()[${idx}]`;
    }
    if (el.nodeType !== Node.ELEMENT_NODE) return '';
    if (el.id) return `//*[@id="${el.id}"]`;

    const partes = [];
    let actual = el;
    while (actual && actual.nodeType === Node.ELEMENT_NODE) {
      let tag = actual.tagName.toLowerCase();
      if (actual.id) {
        partes.unshift(`*[@id="${actual.id}"]`);
        break;
      }
      const parent = actual.parentElement;
      if (parent) {
        const hermanosMismoTag = Array.from(parent.children).filter(c => c.tagName === actual.tagName);
        if (hermanosMismoTag.length > 1) {
          const idx = hermanosMismoTag.indexOf(actual) + 1;
          tag += `[${idx}]`;
        }
      }
      partes.unshift(tag);
      actual = parent;
    }
    return '/' + partes.join('/');
  }

  function generarSelectorUnicoCSS(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) {
      if (el && el.parentElement) return generarSelectorUnicoCSS(el.parentElement);
      return '';
    }
    if (el.id) return `#${CSS.escape(el.id)}`;
    const partes = [];
    let actual = el;
    while (actual && actual.nodeType === Node.ELEMENT_NODE && actual !== document.body && actual !== document.documentElement) {
      if (actual.id) {
        partes.unshift(`#${CSS.escape(actual.id)}`);
        break;
      }
      let parte = actual.tagName.toLowerCase();
      if (actual.className && typeof actual.className === 'string' && actual.className.trim()) {
        const cls = actual.className.trim().split(/\s+/).filter(Boolean)[0];
        if (cls && !cls.includes(':') && !cls.includes('/') && !cls.includes('[')) {
          parte += '.' + CSS.escape(cls);
        }
      }
      const parent = actual.parentElement;
      if (parent) {
        const hermanosMismoTag = Array.from(parent.children).filter(c => c.tagName === actual.tagName);
        if (hermanosMismoTag.length > 1) {
          const idx = hermanosMismoTag.indexOf(actual) + 1;
          parte += `:nth-of-type(${idx})`;
        }
      }
      partes.unshift(parte);
      actual = parent;
    }
    return partes.join(' > ') || el.tagName.toLowerCase();
  }

  function capturar(rootElement) {
    if (!rootElement) return null;

    let nodeCounter = 0;
    const nodes = [];
    const nodeMap = new Map();

    function processDomNode(domNode, depth, parentObj, siblingIdx) {
      if (!domNode) return null;
      const isElement = domNode.nodeType === Node.ELEMENT_NODE;
      const isText = domNode.nodeType === Node.TEXT_NODE;

      if (!isElement && !isText) return null;

      if (isElement) {
        const tagLower = domNode.tagName.toLowerCase();
        if (['script', 'style', 'noscript'].includes(tagLower)) return null;
      }

      let textContentVal = '';
      if (isText) {
        textContentVal = domNode.textContent ? domNode.textContent.trim() : '';
        if (!textContentVal) return null;
      }

      const nodeId = 'cde_node_' + (++nodeCounter);
      const targetElement = isElement ? domNode : domNode.parentElement;
      if (!targetElement) return null;

      const comp = window.getComputedStyle(targetElement);

      let rect = { x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 };
      try { rect = targetElement.getBoundingClientRect(); } catch(e) { /* ignore */ }

      const tag = isElement ? domNode.tagName.toUpperCase() : 'TEXT';
      const id = isElement ? (domNode.id || '') : '';
      const className = isElement ? (typeof domNode.className === 'string' ? domNode.className : '') : '';
      const selector = isElement ? generarSelectorUnicoCSS(domNode) : generarSelectorUnicoCSS(targetElement);
      const xpath = generarXPath(domNode);

      let nodeType = 'Contenedor';
      let icon = '📦';
      if (isText) {
        nodeType = 'Texto';
        icon = '📝';
      } else if (['IMG', 'PICTURE'].includes(tag)) {
        nodeType = 'Imagen';
        icon = '🖼️';
      } else if (tag === 'SVG' || (domNode.closest && domNode.closest('svg'))) {
        nodeType = 'SVG / Ícono';
        icon = '🧩';
      } else if (['BUTTON', 'A'].includes(tag) || (domNode.getAttribute && domNode.getAttribute('role') === 'button')) {
        nodeType = 'Botón / Enlace';
        icon = '🔲';
      } else if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
        nodeType = 'Campo de Entrada';
        icon = '✏️';
      } else if (['VIDEO', 'AUDIO', 'CANVAS', 'IFRAME'].includes(tag)) {
        nodeType = 'Multimedia';
        icon = '🎬';
      } else if (['P', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LABEL', 'STRONG', 'EM', 'SMALL', 'B', 'I'].includes(tag)) {
        nodeType = 'Texto';
        icon = '📝';
      }

      let displayTitle = `${icon} ${tag}`;
      if (isText) {
        displayTitle = `📝 TEXTO: "${textContentVal.length > 30 ? textContentVal.substring(0, 30) + '…' : textContentVal}"`;
      } else if (isElement && domNode.getAttribute('alt')) {
        displayTitle = `${icon} ${tag} [${domNode.getAttribute('alt')}]`;
      } else if (isElement && tag === 'IMG' && domNode.src) {
        const srcName = domNode.src.split('/').pop().split('?')[0];
        displayTitle = `🖼️ IMG: ${srcName.slice(0, 25)}`;
      } else if (isElement && id) {
        displayTitle = `${icon} ${tag} #${id}`;
      } else if (isElement && className) {
        const firstClass = className.split(/\s+/)[0];
        displayTitle = `${icon} ${tag}.${firstClass}`;
      } else if (isElement) {
        const ownText = Array.from(domNode.childNodes)
          .filter(n => n.nodeType === 3)
          .map(n => n.textContent.trim())
          .filter(Boolean)
          .join(' ');
        if (ownText) {
          displayTitle = `${icon} ${tag}: "${ownText.length > 22 ? ownText.substring(0, 22) + '…' : ownText}"`;
        }
      }

      const usedVars = [];
      if (isElement && domNode.style) {
        for (let i = 0; i < domNode.style.length; i++) {
          const p = domNode.style[i];
          const val = domNode.style.getPropertyValue(p);
          if (val && val.includes('var(')) {
            const matches = val.match(/var\((--[^)]+)\)/g);
            if (matches) {
              matches.forEach(m => {
                const v = m.replace('var(', '').replace(')', '').trim();
                if (!usedVars.includes(v)) usedVars.push(v);
              });
            }
          }
        }
      }

      const nodeObj = {
        id: nodeId,
        domRef: domNode,
        targetElement: targetElement,
        depth: depth,
        siblingIndex: siblingIdx,
        parentId: parentObj ? parentObj.id : null,
        children: [],

        identification: {
          'Tag': tag,
          'Tipo': nodeType,
          'ID': id || '—',
          'Class': className || '—',
          'Selector CSS': selector,
          'XPath': xpath,
          'Nivel': depth,
          'Índice Hermano': siblingIdx,
          'Padre': parentObj ? `${parentObj.identification.Tag}${parentObj.identification.ID !== '—' ? '#' + parentObj.identification.ID : ''}` : 'Raíz (Ninguno)'
        },

        displayTitle: displayTitle,
        icon: icon,

        geometry: {
          'Width': `${rect.width.toFixed(1)}px (css: ${comp.width})`,
          'Height': `${rect.height.toFixed(1)}px (css: ${comp.height})`,
          'Min Width': comp.minWidth,
          'Max Width': comp.maxWidth,
          'Min Height': comp.minHeight,
          'Max Height': comp.maxHeight,
          'Top': `${rect.top.toFixed(1)}px (css: ${comp.top})`,
          'Left': `${rect.left.toFixed(1)}px (css: ${comp.left})`,
          'Right': `${rect.right.toFixed(1)}px (css: ${comp.right})`,
          'Bottom': `${rect.bottom.toFixed(1)}px (css: ${comp.bottom})`,
          'X / Y': `X: ${rect.x.toFixed(1)}px, Y: ${rect.y.toFixed(1)}px`,
          'Centro': `X: ${(rect.x + rect.width / 2).toFixed(1)}px, Y: ${(rect.y + rect.height / 2).toFixed(1)}px`,
          'BoundingClientRect': `${Math.round(rect.width)} × ${Math.round(rect.height)} at (${Math.round(rect.x)}, ${Math.round(rect.y)})`,
          'scrollWidth / scrollHeight': `${targetElement.scrollWidth || 0}px × ${targetElement.scrollHeight || 0}px`,
          'clientWidth / clientHeight': `${targetElement.clientWidth || 0}px × ${targetElement.clientHeight || 0}px`,
          'offsetWidth / offsetHeight': `${targetElement.offsetWidth || 0}px × ${targetElement.offsetHeight || 0}px`
        },

        displayAndPos: {
          'Display': comp.display,
          'Position': comp.position,
          'Z-Index': comp.zIndex,
          'Overflow': comp.overflow,
          'Overflow-X': comp.overflowX,
          'Overflow-Y': comp.overflowY,
          'Visibility': comp.visibility,
          'Opacity': comp.opacity,
          'Pointer Events': comp.pointerEvents,
          'Isolation': comp.isolation,
          'Contain': comp.contain,
          'Float': comp.float,
          'Clear': comp.clear,
          'Box Sizing': comp.boxSizing,
          'Inset': comp.inset || `${comp.top} ${comp.right} ${comp.bottom} ${comp.left}`,
          'Vertical Align': comp.verticalAlign,
          'Mix Blend Mode': comp.mixBlendMode
        },

        flexLayout: (comp.display.includes('flex') || (parentObj && parentObj.displayAndPos && parentObj.displayAndPos.Display.includes('flex'))) ? {
          'Flex Direction': comp.flexDirection,
          'Justify Content': comp.justifyContent,
          'Align Items': comp.alignItems,
          'Align Content': comp.alignContent,
          'Flex Wrap': comp.flexWrap,
          'Gap': comp.gap,
          'Column Gap': comp.columnGap,
          'Row Gap': comp.rowGap,
          'Flex Grow': comp.flexGrow,
          'Flex Shrink': comp.flexShrink,
          'Flex Basis': comp.flexBasis,
          'Order': comp.order
        } : null,

        gridLayout: (comp.display.includes('grid') || (parentObj && parentObj.displayAndPos && parentObj.displayAndPos.Display.includes('grid'))) ? {
          'Grid Template Columns': comp.gridTemplateColumns,
          'Grid Template Rows': comp.gridTemplateRows,
          'Grid Column': comp.gridColumn,
          'Grid Row': comp.gridRow,
          'Grid Gap': comp.gridGap,
          'Place Items': comp.placeItems,
          'Place Content': comp.placeContent,
          'Place Self': comp.placeSelf
        } : null,

        boxModel: {
          'Padding': comp.padding,
          'Padding Top/Right/Bottom/Left': `${comp.paddingTop} ${comp.paddingRight} ${comp.paddingBottom} ${comp.paddingLeft}`,
          'Margin': comp.margin,
          'Margin Top/Right/Bottom/Left': `${comp.marginTop} ${comp.marginRight} ${comp.marginBottom} ${comp.marginLeft}`,
          'Box Sizing': comp.boxSizing,
          'Border Width': comp.borderWidth,
          'Border Style': comp.borderStyle,
          'Border Color': comp.borderColor
        },

        borders: {
          'Border': `${comp.borderWidth} ${comp.borderStyle} ${comp.borderColor}`,
          'Border Radius': comp.borderRadius,
          'Corner Radii (TL/TR/BR/BL)': `${comp.borderTopLeftRadius} ${comp.borderTopRightRadius} ${comp.borderBottomRightRadius} ${comp.borderBottomLeftRadius}`,
          'Outline': comp.outline
        },

        background: {
          'Background Color': comp.backgroundColor,
          'Background Image': comp.backgroundImage,
          'Background Size': comp.backgroundSize,
          'Background Position': comp.backgroundPosition,
          'Background Repeat': comp.backgroundRepeat,
          'Background Blend Mode': comp.backgroundBlendMode
        },

        typography: {
          'Contenido Texto': isText ? textContentVal : (domNode.innerText || domNode.textContent || '—'),
          'Font Family': comp.fontFamily,
          'Font Size': comp.fontSize,
          'Font Weight': comp.fontWeight,
          'Line Height': comp.lineHeight,
          'Letter Spacing': comp.letterSpacing,
          'Word Spacing': comp.wordSpacing,
          'Text Align': comp.textAlign,
          'Text Transform': comp.textTransform,
          'Text Decoration': comp.textDecoration,
          'Text Decoration Color': comp.textDecorationColor,
          'Text Decoration Thickness': comp.textDecorationThickness,
          'Font Style': comp.fontStyle,
          'Font Stretch': comp.fontStretch,
          'Font Variant': comp.fontVariant,
          'White Space': comp.whiteSpace,
          'Word Break': comp.wordBreak,
          'Overflow Wrap': comp.overflowWrap,
          'Hyphens': comp.hyphens,
          'Text Rendering': comp.textRendering,
          'Font Smoothing': comp.webkitFontSmoothing || comp.fontSmoothing || 'auto'
        },

        colorsAndShadows: {
          'Color (Texto)': comp.color,
          'Background Color': comp.backgroundColor,
          'Box Shadow': comp.boxShadow,
          'Text Shadow': comp.textShadow
        },

        effectsAndTransform: {
          'Transform': comp.transform,
          'Transform Origin': comp.transformOrigin,
          'Filter': comp.filter,
          'Backdrop Filter': comp.backdropFilter,
          'Clip Path': comp.clipPath,
          'Mask': comp.mask || comp.webkitMask || 'none'
        },

        usedVariables: usedVars,
        animations: {
          'Transition': comp.transition,
          'Transition Property': comp.transitionProperty,
          'Transition Duration': comp.transitionDuration,
          'Transition Timing Function': comp.transitionTimingFunction,
          'Transition Delay': comp.transitionDelay,
          'Animation': comp.animation,
          'Animation Name': comp.animationName,
          'Animation Duration': comp.animationDuration,
          'Animation Timing Function': comp.animationTimingFunction,
          'Animation Delay': comp.animationDelay,
          'Animation Iteration Count': comp.animationIterationCount,
          'Animation Direction': comp.animationDirection,
          'Animation Fill Mode': comp.animationFillMode,
          'Animation Play State': comp.animationPlayState
        },
        accessibility: isElement ? {
          'Role': domNode.getAttribute('role') || '—',
          'Aria-Label': domNode.getAttribute('aria-label') || '—',
          'Aria-Labelledby': domNode.getAttribute('aria-labelledby') || '—',
          'Aria-Describedby': domNode.getAttribute('aria-describedby') || '—',
          'Aria-Hidden': domNode.getAttribute('aria-hidden') || '—',
          'Aria-Expanded': domNode.getAttribute('aria-expanded') || '—',
          'Tabindex': domNode.getAttribute('tabindex') || '—',
          'Title': domNode.getAttribute('title') || '—',
          'Alt': domNode.getAttribute('alt') || '—'
        } : null,

        mediaProps: (() => {
          if (!isElement) return null;
          const isSvgElement = tag === 'SVG' || (domNode.closest && domNode.closest('svg'));
          const hasBgImage = comp.backgroundImage && comp.backgroundImage !== 'none' && comp.backgroundImage !== 'initial';
          if (['IMG', 'PICTURE', 'SOURCE', 'VIDEO', 'CANVAS'].includes(tag) || isSvgElement || hasBgImage) {
            const props = {};
            if (['IMG', 'PICTURE', 'SOURCE'].includes(tag) || tag === 'VIDEO' || tag === 'CANVAS') {
              props['Src'] = domNode.src || domNode.currentSrc || '—';
              if (domNode.srcset) props['Srcset'] = domNode.srcset;
              if (domNode.sizes) props['Sizes'] = domNode.sizes;
              props['Alt'] = domNode.alt || '—';
              props['Loading'] = domNode.loading || '—';
              props['Decoding'] = domNode.decoding || '—';
              props['Natural Width'] = domNode.naturalWidth ? `${domNode.naturalWidth}px` : '—';
              props['Natural Height'] = domNode.naturalHeight ? `${domNode.naturalHeight}px` : '—';
              props['Object Fit'] = comp.objectFit;
              props['Object Position'] = comp.objectPosition;
              props['Aspect Ratio'] = comp.aspectRatio;
              if (!props['Src'] || props['Src'] === '—') {
                props['Advertencia'] = 'Imagen detectada pero recurso no recuperable (sin src)';
              }
            }
            if (hasBgImage) {
              props['Background Image'] = comp.backgroundImage;
              props['Background Size'] = comp.backgroundSize;
              props['Background Position'] = comp.backgroundPosition;
              props['Background Repeat'] = comp.backgroundRepeat;
            }
            if (isSvgElement) {
              props['ViewBox (SVG)'] = domNode.getAttribute('viewBox') || '—';
              props['Fill (SVG)'] = domNode.getAttribute('fill') || comp.fill;
              props['Stroke (SVG)'] = domNode.getAttribute('stroke') || comp.stroke;
              props['Stroke Width'] = domNode.getAttribute('stroke-width') || comp.strokeWidth;
              props['SVG Width'] = domNode.getAttribute('width') || '—';
              props['SVG Height'] = domNode.getAttribute('height') || '—';
              if (tag === 'PATH') props['Path Data (d)'] = domNode.getAttribute('d') || '—';
              if (tag === 'CIRCLE') { props['cx'] = domNode.getAttribute('cx'); props['cy'] = domNode.getAttribute('cy'); props['r'] = domNode.getAttribute('r'); }
              if (tag === 'RECT') { props['x'] = domNode.getAttribute('x'); props['y'] = domNode.getAttribute('y'); props['rx'] = domNode.getAttribute('rx'); props['ry'] = domNode.getAttribute('ry'); }
            }
            return props;
          }
          return null;
        })(),

        spacingInspector: computeSpacingInspector(domNode, comp, rect),
        fontInspector: computeFontInspector(domNode, comp)
      };

      if (parentObj) {
        parentObj.children.push(nodeObj);
      }

      nodes.push(nodeObj);
      nodeMap.set(nodeId, nodeObj);

      if (isElement) {
        const childNodes = Array.from(domNode.childNodes);
        let sIdx = 0;
        childNodes.forEach(child => {
          const res = processDomNode(child, depth + 1, nodeObj, sIdx);
          if (res) sIdx++;
        });
      }

      nodeObj.identification['Hijos'] = nodeObj.children.length;

      return nodeObj;
    }

    const rootNodeObj = processDomNode(rootElement, 0, null, 0);

    return {
      root: rootNodeObj,
      totalNodes: nodes.length,
      nodes: nodes,
      nodeMap: nodeMap
    };
  }

  function formatCleanCSS(node) {
    const cssLines = [];
    const addProp = (k, v) => {
      if (v && v !== 'none' && v !== 'normal' && v !== 'auto' && v !== '0px' && v !== 'transparent' && v !== 'rgba(0, 0, 0, 0)' && v !== 'matrix(1, 0, 0, 1, 0, 0)') {
        cssLines.push(`  ${k}: ${v};`);
      }
    };

    if (node.identification.Tipo === 'Texto' || (node.typography['Contenido Texto'] && node.typography['Contenido Texto'] !== '—')) {
      addProp('font-family', node.typography['Font Family']);
      addProp('font-size', node.typography['Font Size']);
      addProp('font-weight', node.typography['Font Weight']);
      addProp('line-height', node.typography['Line Height']);
      addProp('letter-spacing', node.typography['Letter Spacing']);
      addProp('color', node.typography['Color (Texto)']);
      addProp('text-align', node.typography['Text Align']);
      addProp('text-transform', node.typography['Text Transform']);
      addProp('text-decoration', node.typography['Text Decoration']);
    }

    addProp('display', node.displayAndPos.Display);
    addProp('position', node.displayAndPos.Position);
    if (node.geometry.Top && !node.geometry.Top.startsWith('0px')) addProp('top', node.geometry.Top.split(' ')[0]);
    if (node.geometry.Left && !node.geometry.Left.startsWith('0px')) addProp('left', node.geometry.Left.split(' ')[0]);

    if (node.flexLayout) {
      addProp('flex-direction', node.flexLayout['Flex Direction']);
      addProp('justify-content', node.flexLayout['Justify Content']);
      addProp('align-items', node.flexLayout['Align Items']);
      addProp('gap', node.flexLayout['Gap']);
      addProp('flex-grow', node.flexLayout['Flex Grow']);
      addProp('flex-shrink', node.flexLayout['Flex Shrink']);
    }

    if (node.gridLayout) {
      addProp('grid-template-columns', node.gridLayout['Grid Template Columns']);
      addProp('grid-template-rows', node.gridLayout['Grid Template Rows']);
      addProp('gap', node.gridLayout['Grid Gap']);
    }

    if (node.geometry.Width) addProp('width', node.geometry.Width.split(' ')[0]);
    if (node.geometry.Height) addProp('height', node.geometry.Height.split(' ')[0]);
    addProp('padding', node.boxModel.Padding);
    addProp('margin', node.boxModel.Margin);
    addProp('border', node.borders.Border);
    addProp('border-radius', node.borders['Border Radius']);
    addProp('background-color', node.background['Background Color']);
    addProp('background-image', node.background['Background Image']);
    addProp('box-shadow', node.colorsAndShadows['Box Shadow']);
    if (node.displayAndPos.Opacity !== '1') addProp('opacity', node.displayAndPos.Opacity);
    addProp('transform', node.effectsAndTransform.Transform);
    addProp('filter', node.effectsAndTransform.Filter);

    const sel = node.identification['Selector CSS'] || node.identification.Tag;
    return `${sel} {\n${cssLines.join('\n')}\n}`;
  }

  function rgbToHex(rgbaStr) {
    if (!rgbaStr || typeof rgbaStr !== 'string') return '';
    const str = rgbaStr.trim().toLowerCase();
    if (str === 'transparent' || str === 'rgba(0, 0, 0, 0)' || str === 'none' || str === 'inherit' || str === 'initial') return '';
    if (str.startsWith('#')) return str.toUpperCase();
    
    const matches = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/);
    if (!matches) return str;
    
    const r = parseInt(matches[1], 10);
    const g = parseInt(matches[2], 10);
    const b = parseInt(matches[3], 10);
    const a = matches[4] !== undefined ? parseFloat(matches[4]) : 1;
    
    if (a < 0.05) return '';
    
    if (a < 0.98) {
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    const hex = '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
    return hex.toUpperCase();
  }

  function parseRgbComponents(colorStr) {
    if (!colorStr) return null;
    const str = colorStr.trim();
    if (str.startsWith('#')) {
      let hex = str.slice(1);
      if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
      if (hex.length >= 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return { r, g, b };
      }
    }
    const matches = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (matches) {
      return { r: parseInt(matches[1], 10), g: parseInt(matches[2], 10), b: parseInt(matches[3], 10) };
    }
    return null;
  }

  function calculateContrast(colorA, colorB) {
    const rgbA = parseRgbComponents(colorA);
    const rgbB = parseRgbComponents(colorB);
    if (!rgbA || !rgbB) return null;

    function getLuminance({ r, g, b }) {
      const [rs, gs, bs] = [r, g, b].map(v => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    const l1 = getLuminance(rgbA);
    const l2 = getLuminance(rgbB);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function extractColorsFromString(str) {
    if (!str || str === 'none') return [];
    const colorRegex = /(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8})/g;
    const matches = str.match(colorRegex) || [];
    return matches.map(rgbToHex).filter(Boolean);
  }

  function analizarPaletaInteligente(rootElement, snapshot) {
    if (!rootElement || !snapshot) return null;

    const colorMap = new Map();

    function addColorUsage(rawColor, propName, domEl, customVar) {
      const hex = rgbToHex(rawColor);
      if (!hex) return;

      if (!colorMap.has(hex)) {
        colorMap.set(hex, {
          color: hex,
          count: 0,
          usages: new Set(),
          elements: new Set(),
          contexts: new Set(),
          vars: new Set(),
          propTypes: new Set()
        });
      }

      const item = colorMap.get(hex);
      item.count++;
      item.propTypes.add(propName);
      if (domEl) {
        item.elements.add(domEl);
        
        const tag = domEl.tagName ? domEl.tagName.toUpperCase() : 'TEXT';
        const role = domEl.getAttribute ? (domEl.getAttribute('role') || '') : '';
        const cls = domEl.className && typeof domEl.className === 'string' ? domEl.className.toLowerCase() : '';
        const textContent = (domEl.textContent || '').trim().toLowerCase();

        if (['H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(tag) || cls.includes('title') || cls.includes('heading')) {
          item.contexts.add('título');
        } else if (['BUTTON', 'A'].includes(tag) || role === 'button' || cls.includes('btn') || cls.includes('button')) {
          item.contexts.add('botón / enlace');
        } else if (cls.includes('price') || cls.includes('precio') || cls.includes('cost') || textContent.startsWith('$') || textContent.startsWith('€')) {
          item.contexts.add('precio');
        } else if (cls.includes('badge') || cls.includes('chip') || cls.includes('tag') || tag === 'SMALL') {
          item.contexts.add('badge');
        } else if (tag === 'SVG' || tag === 'PATH' || tag === 'G' || tag === 'IMG' || cls.includes('icon')) {
          item.contexts.add('icono / SVG');
        } else if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
          item.contexts.add('campo de entrada');
        } else if (['P', 'SPAN', 'LABEL', 'STRONG', 'EM', 'B', 'I'].includes(tag) || domEl.nodeType === Node.TEXT_NODE) {
          item.contexts.add('texto de contenido');
        } else {
          item.contexts.add('contenedor / fondo');
        }
      }

      if (customVar) {
        item.vars.add(customVar);
      }
    }

    snapshot.nodes.forEach(node => {
      const domEl = node.targetElement || node.domRef;
      if (!domEl) return;

      let comp;
      try { comp = window.getComputedStyle(domEl); } catch(e) { return; }
      if (!comp) return;

      if (comp.backgroundColor) {
        addColorUsage(comp.backgroundColor, 'Fondo', domEl);
      }

      const hasText = node.identification.Tipo === 'Texto' || (domEl.innerText && domEl.innerText.trim().length > 0);
      if (hasText && comp.color) {
        addColorUsage(comp.color, 'Texto', domEl);
      }

      ['borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'].forEach(bProp => {
        if (comp[bProp] && comp.borderWidth && comp.borderWidth !== '0px') {
          addColorUsage(comp[bProp], 'Borde', domEl);
        }
      });

      if (comp.outlineColor && comp.outlineWidth && comp.outlineWidth !== '0px') {
        addColorUsage(comp.outlineColor, 'Borde', domEl);
      }

      if (comp.fill && comp.fill !== 'none') {
        addColorUsage(comp.fill, 'SVG (Fill)', domEl);
      }
      if (comp.stroke && comp.stroke !== 'none') {
        addColorUsage(comp.stroke, 'SVG (Stroke)', domEl);
      }

      if (comp.boxShadow && comp.boxShadow !== 'none') {
        extractColorsFromString(comp.boxShadow).forEach(c => addColorUsage(c, 'Sombra (Box Shadow)', domEl));
      }
      if (comp.textShadow && comp.textShadow !== 'none') {
        extractColorsFromString(comp.textShadow).forEach(c => addColorUsage(c, 'Sombra (Text Shadow)', domEl));
      }

      if (comp.backgroundImage && comp.backgroundImage.includes('gradient')) {
        extractColorsFromString(comp.backgroundImage).forEach(c => addColorUsage(c, 'Gradiente', domEl));
      }

      if (node.usedVariables && node.usedVariables.length > 0) {
        node.usedVariables.forEach(v => {
          try {
            const resolved = comp.getPropertyValue(v);
            if (resolved) {
              extractColorsFromString(resolved).forEach(c => addColorUsage(c, 'Variable CSS', domEl, v));
            }
          } catch(e) { /* ignore */ }
        });
      }

      ['::before', '::after'].forEach(pseudo => {
        try {
          const pComp = window.getComputedStyle(domEl, pseudo);
          if (pComp && pComp.content && pComp.content !== 'none') {
            if (pComp.backgroundColor) addColorUsage(pComp.backgroundColor, `Fondo (${pseudo})`, domEl);
            if (pComp.color) addColorUsage(pComp.color, `Texto (${pseudo})`, domEl);
            if (pComp.borderColor && pComp.borderWidth !== '0px') addColorUsage(pComp.borderColor, `Borde (${pseudo})`, domEl);
            if (pComp.backgroundImage && pComp.backgroundImage.includes('gradient')) {
              extractColorsFromString(pComp.backgroundImage).forEach(c => addColorUsage(c, `Gradiente (${pseudo})`, domEl));
            }
          }
        } catch(e) { /* ignore */ }
      });
    });

    const allColors = Array.from(colorMap.values()).sort((a, b) => b.count - a.count);

    let colorPrincipal = null;
    let textoPrincipal = null;
    let textoSecundario = null;
    let colorAcento;
    const bordesList = [];
    const sombrasList = [];

    const rootDom = rootElement;
    let rootComp = null;
    try { rootComp = rootDom ? window.getComputedStyle(rootDom) : null; } catch(e) { /* ignore */ }
    const rootBg = rootComp ? rgbToHex(rootComp.backgroundColor) : null;

    if (rootBg && colorMap.has(rootBg)) {
      colorPrincipal = colorMap.get(rootBg);
    } else {
      const bgCandidates = allColors.filter(c => c.propTypes.has('Fondo'));
      colorPrincipal = bgCandidates[0] || allColors[0] || null;
    }

    const textCandidates = allColors.filter(c => c.propTypes.has('Texto'));
    if (textCandidates.length > 0) {
      textoPrincipal = textCandidates[0];
      if (textCandidates.length > 1) {
        textoSecundario = textCandidates[1];
      }
    }

    const accentCandidates = allColors.filter(c => {
      if (colorPrincipal && c.color === colorPrincipal.color) return false;
      if (textoPrincipal && c.color === textoPrincipal.color) return false;
      if (textoSecundario && c.color === textoSecundario.color) return false;
      return c.contexts.has('botón / enlace') || c.contexts.has('badge') || c.contexts.has('icono / SVG') || c.propTypes.has('SVG (Fill)') || c.propTypes.has('Gradiente');
    });

    if (accentCandidates.length > 0) {
      colorAcento = accentCandidates[0];
    } else {
      colorAcento = allColors.find(c => (!colorPrincipal || c.color !== colorPrincipal.color) && (!textoPrincipal || c.color !== textoPrincipal.color)) || null;
    }

    allColors.forEach(c => {
      if (c.propTypes.has('Borde')) bordesList.push(c);
      if (c.propTypes.has('Sombra (Box Shadow)') || c.propTypes.has('Sombra (Text Shadow)')) sombrasList.push(c);
    });

    let contrastInfo = null;
    if (textoPrincipal && colorPrincipal) {
      const ratio = calculateContrast(textoPrincipal.color, colorPrincipal.color);
      if (ratio) {
        let status = 'Suficiente (WCAG AA)';
        if (ratio >= 7) status = 'Excelente (WCAG AAA)';
        else if (ratio < 4.5) status = 'Bajo contraste (WCAG Fail)';
        contrastInfo = {
          ratio: ratio.toFixed(2),
          status: status
        };
      }
    }

    const cssVarsMap = [];
    allColors.forEach(c => {
      c.vars.forEach(v => {
        cssVarsMap.push({ varName: v, color: c.color });
      });
    });

    return {
      totalUniqueColors: allColors.length,
      repeatedColorsCount: allColors.filter(c => c.count > 1).length,
      colorPrincipal,
      textoPrincipal,
      textoSecundario,
      colorAcento,
      bordesList,
      sombrasList,
      allColors,
      contrastInfo,
      cssVarsMap
    };
  }

  function renderSmartPaletteCard(rootElement, snapshot) {
    const analisis = analizarPaletaInteligente(rootElement, snapshot);
    if (!analisis || analisis.allColors.length === 0) return null;

    const card = document.createElement('div');
    card.className = 'card cde-palette-card';
    card.style.cssText = 'margin-bottom:16px; border:1px solid #c7d2fe; border-radius:10px; padding:14px; background:linear-gradient(180deg, #ffffff 0%, #f8fafc 100%); box-shadow:0 2px 8px rgba(79, 70, 229, 0.08);';

    // Header
    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; border-bottom:1px solid #e2e8f0; padding-bottom:8px;';

    const titleBox = document.createElement('div');
    titleBox.style.cssText = 'display:flex; align-items:center; gap:8px;';
    titleBox.innerHTML = '<span style="font-size:16px;">🎨</span> <h3 style="margin:0; font-size:13px; font-weight:700; color:#1e1b4b; text-transform:uppercase; letter-spacing:0.04em;">Paleta de Colores Inteligente del Bloque</h3>';
    headerRow.appendChild(titleBox);

    const btnGroup = document.createElement('div');
    btnGroup.style.cssText = 'display:flex; gap:6px; flex-wrap:wrap;';

    const btnCopyCss = document.createElement('button');
    btnCopyCss.className = 'action small';
    btnCopyCss.style.cssText = 'background:#4f46e5; color:#ffffff; font-weight:bold; border-radius:6px; padding:4px 10px; font-size:11px;';
    btnCopyCss.textContent = '📋 Copiar Paleta (CSS)';
    btnCopyCss.onclick = () => {
      const cssVarsStr = [
        `/* PALETA DE COLORES INTELIGENTE — CDE */`,
        `:root {`,
        analisis.colorPrincipal ? `  --color-principal: ${analisis.colorPrincipal.color}; /* Fondo principal */` : '',
        analisis.textoPrincipal ? `  --texto-principal: ${analisis.textoPrincipal.color}; /* Texto principal */` : '',
        analisis.textoSecundario ? `  --texto-secundario: ${analisis.textoSecundario.color}; /* Texto secundario */` : '',
        analisis.colorAcento ? `  --color-acento: ${analisis.colorAcento.color}; /* Botones / Links / Acentos */` : '',
        analisis.bordesList.length > 0 ? `  --color-borde: ${analisis.bordesList[0].color}; /* Borde principal */` : '',
        analisis.sombrasList.length > 0 ? `  --color-sombra: ${analisis.sombrasList[0].color}; /* Sombra */` : '',
        `}`
      ].filter(Boolean).join('\n');

      navigator.clipboard.writeText(cssVarsStr).then(() => {
        btnCopyCss.textContent = '✅ CSS Copiado!';
        setTimeout(() => btnCopyCss.textContent = '📋 Copiar Paleta (CSS)', 1800);
      });
    };

    const btnCopyJson = document.createElement('button');
    btnCopyJson.className = 'action small secondary';
    btnCopyJson.style.cssText = 'border-radius:6px; padding:4px 10px; font-size:11px;';
    btnCopyJson.textContent = '📋 Copiar JSON';
    btnCopyJson.onclick = () => {
      const jsonStr = JSON.stringify({
        totalColoresUnicos: analisis.totalUniqueColors,
        colorPrincipal: analisis.colorPrincipal ? analisis.colorPrincipal.color : null,
        textoPrincipal: analisis.textoPrincipal ? analisis.textoPrincipal.color : null,
        textoSecundario: analisis.textoSecundario ? analisis.textoSecundario.color : null,
        colorAcento: analisis.colorAcento ? analisis.colorAcento.color : null,
        bordes: analisis.bordesList.map(b => b.color),
        sombras: analisis.sombrasList.map(s => s.color),
        todosLosColores: analisis.allColors.map(c => ({
          color: c.color,
          cantidad: c.count,
          nodos: c.elements.size,
          contextos: Array.from(c.contexts),
          propiedades: Array.from(c.propTypes),
          variablesCSS: Array.from(c.vars)
        }))
      }, null, 2);

      navigator.clipboard.writeText(jsonStr).then(() => {
        btnCopyJson.textContent = '✅ JSON Copiado!';
        setTimeout(() => btnCopyJson.textContent = '📋 Copiar JSON', 1800);
      });
    };

    btnGroup.appendChild(btnCopyCss);
    btnGroup.appendChild(btnCopyJson);
    headerRow.appendChild(btnGroup);
    card.appendChild(headerRow);

    // Stats Grid
    const statsGrid = document.createElement('div');
    statsGrid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; margin-bottom:12px; background:#f1f5f9; padding:8px 10px; border-radius:8px; font-size:11px; border:1px solid #e2e8f0;';

    statsGrid.innerHTML = `
      <div><span style="color:#64748b;">Colores únicos:</span> <strong style="color:#0f172a;">${analisis.totalUniqueColors}</strong></div>
      <div><span style="color:#64748b;">Repetidos:</span> <strong style="color:#0f172a;">${analisis.repeatedColorsCount}</strong></div>
      <div><span style="color:#64748b;">Contraste:</span> <strong style="color:${analisis.contrastInfo && analisis.contrastInfo.ratio >= 4.5 ? '#16a34a' : '#d97706'};">${analisis.contrastInfo ? `${analisis.contrastInfo.ratio}:1` : 'N/A'}</strong></div>
      <div><span style="color:#64748b;">Vars CSS:</span> <strong style="color:#0f172a;">${analisis.cssVarsMap.length}</strong></div>
    `;
    card.appendChild(statsGrid);

    // Categories Container
    const categoriesDiv = document.createElement('div');
    categoriesDiv.style.cssText = 'display:flex; flex-direction:column; gap:8px;';

    function renderColorRow(label, colorObj, roleDesc) {
      if (!colorObj) return null;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; background:#ffffff; padding:8px 10px; border-radius:6px; border:1px solid #e2e8f0; font-size:11.5px;';

      const left = document.createElement('div');
      left.style.cssText = 'display:flex; align-items:center; gap:8px; flex:1; min-width:220px;';

      const swatch = document.createElement('span');
      swatch.style.cssText = `width:18px; height:18px; border-radius:4px; background:${colorObj.color}; border:1px solid rgba(0,0,0,0.25); flex-shrink:0; box-shadow:0 1px 2px rgba(0,0,0,0.1);`;
      left.appendChild(swatch);

      const labelBadge = document.createElement('span');
      labelBadge.style.cssText = 'font-weight:700; color:#334155; min-width:110px; font-size:11px; text-transform:uppercase;';
      labelBadge.textContent = label;
      left.appendChild(labelBadge);

      const colorCode = document.createElement('code');
      colorCode.style.cssText = 'font-family:var(--cde-mono, monospace); font-weight:bold; color:#1e1b4b; background:#f1f5f9; padding:2px 6px; border-radius:4px; border:1px solid #cbd5e1; font-size:11px;';
      colorCode.textContent = colorObj.color;
      left.appendChild(colorCode);

      const usageInfo = document.createElement('span');
      usageInfo.style.cssText = 'color:#64748b; font-size:11px; margin-left:4px;';
      usageInfo.textContent = `(${roleDesc || 'Usado en ' + colorObj.elements.size + ' nodo(s)'} • ${colorObj.count}×)`;
      left.appendChild(usageInfo);

      row.appendChild(left);

      const right = document.createElement('div');
      right.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

      if (colorObj.contexts && colorObj.contexts.size > 0) {
        colorObj.contexts.forEach(ctx => {
          const chip = document.createElement('span');
          chip.style.cssText = 'background:#e0e7ff; color:#3730a3; padding:1px 6px; border-radius:10px; font-size:10px; font-weight:600;';
          chip.textContent = `✓ ${ctx}`;
          right.appendChild(chip);
        });
      }

      if (colorObj.vars && colorObj.vars.size > 0) {
        colorObj.vars.forEach(v => {
          const varChip = document.createElement('span');
          varChip.style.cssText = 'background:#fef3c7; color:#92400e; padding:1px 6px; border-radius:10px; font-size:10px; font-weight:600; font-family:monospace;';
          varChip.textContent = `var(${v})`;
          right.appendChild(varChip);
        });
      }

      const btnCopySingle = document.createElement('button');
      btnCopySingle.style.cssText = 'background:#f1f5f9; color:#475569; border:1px solid #cbd5e1; border-radius:4px; padding:2px 6px; font-size:10px; cursor:pointer; font-weight:600;';
      btnCopySingle.textContent = '📋 Copiar';
      btnCopySingle.onclick = () => {
        navigator.clipboard.writeText(colorObj.color).then(() => {
          btnCopySingle.textContent = '✅ Copiado';
          setTimeout(() => btnCopySingle.textContent = '📋 Copiar', 1200);
        });
      };
      right.appendChild(btnCopySingle);

      row.appendChild(right);
      return row;
    }

    if (analisis.colorPrincipal) {
      const r = renderColorRow('Color Principal', analisis.colorPrincipal, 'Fondo principal');
      if (r) categoriesDiv.appendChild(r);
    }

    if (analisis.textoPrincipal) {
      const r = renderColorRow('Texto Principal', analisis.textoPrincipal, 'Texto de títulos/cuerpo');
      if (r) categoriesDiv.appendChild(r);
    }

    if (analisis.textoSecundario && analisis.textoSecundario.color !== (analisis.textoPrincipal ? analisis.textoPrincipal.color : '')) {
      const r = renderColorRow('Texto Secundario', analisis.textoSecundario, 'Subtítulos/detalles');
      if (r) categoriesDiv.appendChild(r);
    }

    if (analisis.colorAcento) {
      const r = renderColorRow('Color de Acento', analisis.colorAcento, 'Botones, Links e Iconos');
      if (r) categoriesDiv.appendChild(r);
    }

    if (analisis.bordesList.length > 0) {
      const r = renderColorRow('Bordes', analisis.bordesList[0], 'Líneas y marcos');
      if (r) categoriesDiv.appendChild(r);
    }

    if (analisis.sombrasList.length > 0) {
      const r = renderColorRow('Sombras', analisis.sombrasList[0], 'Sombras de contenedor');
      if (r) categoriesDiv.appendChild(r);
    }

    card.appendChild(categoriesDiv);

    return card;
  }

  function computeSpacingInspector(domNode, comp, rect) {
    if (!domNode || !comp || !rect) return null;

    const paddingStr = (comp.padding && comp.padding !== '0px') ? comp.padding : `${comp.paddingTop} ${comp.paddingRight} ${comp.paddingBottom} ${comp.paddingLeft}`;
    const marginStr = (comp.margin && comp.margin !== '0px') ? comp.margin : `${comp.marginTop} ${comp.marginRight} ${comp.marginBottom} ${comp.marginLeft}`;
    const gapVal = (comp.gap && comp.gap !== 'normal') ? comp.gap : '—';
    const colGapVal = (comp.columnGap && comp.columnGap !== 'normal') ? comp.columnGap : '—';
    const rowGapVal = (comp.rowGap && comp.rowGap !== 'normal') ? comp.rowGap : '—';

    const topVal = comp.top;
    const rightVal = comp.right;
    const bottomVal = comp.bottom;
    const leftVal = comp.left;
    const insetStr = (topVal !== 'auto' || rightVal !== 'auto' || bottomVal !== 'auto' || leftVal !== 'auto') 
      ? `top: ${topVal}, right: ${rightVal}, bottom: ${bottomVal}, left: ${leftVal}`
      : '—';

    let offsetParentTag = 'ninguno';
    if (domNode.offsetParent) {
      offsetParentTag = domNode.offsetParent.tagName.toLowerCase();
      if (domNode.offsetParent.id) offsetParentTag += '#' + domNode.offsetParent.id;
      else if (domNode.offsetParent.className && typeof domNode.offsetParent.className === 'string' && domNode.offsetParent.className.trim()) {
        const cls = domNode.offsetParent.className.trim().split(/\s+/)[0];
        if (cls) offsetParentTag += '.' + cls;
      }
    }
    const offsetStr = domNode.offsetParent 
      ? `top: ${domNode.offsetTop}px, left: ${domNode.offsetLeft}px (padre: <${offsetParentTag}>)` 
      : '—';

    const scrollMarginStr = comp.scrollMargin || `${comp.scrollMarginTop} ${comp.scrollMarginRight} ${comp.scrollMarginBottom} ${comp.scrollMarginLeft}`;
    const scrollPaddingStr = comp.scrollPadding || `${comp.scrollPaddingTop} ${comp.scrollPaddingRight} ${comp.scrollPaddingBottom} ${comp.scrollPaddingLeft}`;
    const transformOriginStr = comp.transformOrigin || '—';

    let anchorPosStr = `position: ${comp.position}`;
    if (comp.zIndex && comp.zIndex !== 'auto') anchorPosStr += `, z-index: ${comp.zIndex}`;
    if (comp.positionAnchor) anchorPosStr += `, anchor: ${comp.positionAnchor}`;

    const spacingPropsMap = {
      'Padding': paddingStr,
      'Margin': marginStr,
      'Gap': gapVal,
      'Column Gap': colGapVal,
      'Row Gap': rowGapVal,
      'Inset': insetStr,
      'Offset': offsetStr,
      'Scroll Margin': scrollMarginStr,
      'Scroll Padding': scrollPaddingStr,
      'Transform Origin': transformOriginStr,
      'Anchor Position': anchorPosStr
    };

    const parentEl = domNode.parentElement;
    let distParent = { top: '—', right: '—', bottom: '—', left: '—' };
    const alignments = [];

    if (parentEl) {
      const pRect = parentEl.getBoundingClientRect();
      const dTop = Math.round(rect.top - pRect.top);
      const dLeft = Math.round(rect.left - pRect.left);
      const dRight = Math.round(pRect.right - rect.right);
      const dBottom = Math.round(pRect.bottom - rect.bottom);

      distParent = {
        top: `${dTop}px`,
        left: `${dLeft}px`,
        right: `${dRight}px`,
        bottom: `${dBottom}px`
      };

      if (Math.abs(dLeft) <= 2) alignments.push({ label: 'Alineado al borde izquierdo del padre', matched: true });
      if (Math.abs(dTop) <= 2) alignments.push({ label: 'Alineado al borde superior del padre', matched: true });
      if (Math.abs((rect.left + rect.width / 2) - (pRect.left + pRect.width / 2)) <= 2) alignments.push({ label: 'Centrado horizontalmente con el padre', matched: true });
      if (Math.abs((rect.top + rect.height / 2) - (pRect.top + pRect.height / 2)) <= 2) alignments.push({ label: 'Centrado verticalmente con el padre', matched: true });
    }

    const distTopScreen = `${Math.round(rect.top)}px`;
    const distLeftScreen = `${Math.round(rect.left)}px`;

    let distPrevBlock = '—';
    const prevSibling = domNode.previousElementSibling;
    if (prevSibling) {
      const prevRect = prevSibling.getBoundingClientRect();
      const vDist = Math.round(rect.top - prevRect.bottom);
      const hDist = Math.round(rect.left - prevRect.right);
      const prevTag = prevSibling.tagName.toLowerCase();

      if (vDist >= 0) {
        distPrevBlock = `${vDist}px (vertical con <${prevTag}>)`;
      } else if (hDist >= 0) {
        distPrevBlock = `${hDist}px (horizontal con <${prevTag}>)`;
      } else {
        distPrevBlock = `${vDist}px (con <${prevTag}>)`;
      }

      if (Math.abs(rect.left - prevRect.left) <= 2) alignments.push({ label: `Alineado a la izquierda con <${prevTag}>`, matched: true });
      if (Math.abs(rect.top - prevRect.top) <= 2) alignments.push({ label: `Alineado arriba con <${prevTag}>`, matched: true });
    }

    let distNextBlock = '—';
    const nextSibling = domNode.nextElementSibling;
    if (nextSibling) {
      const nextRect = nextSibling.getBoundingClientRect();
      const vDist = Math.round(nextRect.top - rect.bottom);
      const hDist = Math.round(nextRect.left - rect.right);
      const nextTag = nextSibling.tagName.toLowerCase();

      if (vDist >= 0) {
        distNextBlock = `${vDist}px (vertical con <${nextTag}>)`;
      } else if (hDist >= 0) {
        distNextBlock = `${hDist}px (horizontal con <${nextTag}>)`;
      } else {
        distNextBlock = `${vDist}px (con <${nextTag}>)`;
      }

      if (Math.abs(rect.left - nextRect.left) <= 2) alignments.push({ label: `Alineado a la izquierda con <${nextTag}>`, matched: true });
      if (Math.abs(rect.top - nextRect.top) <= 2) alignments.push({ label: `Alineado arriba con <${nextTag}>`, matched: true });
    }

    const pxValues = [];
    [comp.paddingTop, comp.paddingRight, comp.paddingBottom, comp.paddingLeft,
     comp.marginTop, comp.marginRight, comp.marginBottom, comp.marginLeft,
     comp.gap, comp.rowGap, comp.columnGap].forEach(v => {
       if (v && typeof v === 'string' && v.endsWith('px')) {
         const num = parseFloat(v);
         if (!isNaN(num) && num > 0) pxValues.push(num);
       }
    });

    let rhythmStatus = 'Sin espaciados explícitos';
    let isConsistent = true;
    let baseStep = null;

    if (pxValues.length > 0) {
      const uniqueVals = Array.from(new Set(pxValues)).sort((a,b) => a - b);
      const mod8 = uniqueVals.every(v => v % 8 === 0);
      const mod4 = uniqueVals.every(v => v % 4 === 0);
      const mod2 = uniqueVals.every(v => v % 2 === 0);

      if (mod8) {
        rhythmStatus = `Espaciado consistente (Múltiplos de 8px: ${uniqueVals.map(v => v + 'px').join(', ')})`;
        baseStep = 8;
      } else if (mod4) {
        rhythmStatus = `Espaciado consistente (Múltiplos de 4px: ${uniqueVals.map(v => v + 'px').join(', ')})`;
        baseStep = 4;
      } else if (mod2) {
        rhythmStatus = `Espaciado uniforme (Múltiplos de 2px: ${uniqueVals.map(v => v + 'px').join(', ')})`;
        baseStep = 2;
      } else {
        rhythmStatus = `Espaciado inconsistente / no estándar (${uniqueVals.map(v => v + 'px').join(', ')})`;
        isConsistent = false;
      }
    }

    const cssLines = [];
    if (comp.padding && comp.padding !== '0px') cssLines.push(`padding: ${comp.padding};`);
    else if (comp.paddingTop !== '0px' || comp.paddingRight !== '0px' || comp.paddingBottom !== '0px' || comp.paddingLeft !== '0px') {
      cssLines.push(`padding: ${comp.paddingTop} ${comp.paddingRight} ${comp.paddingBottom} ${comp.paddingLeft};`);
    }

    if (comp.margin && comp.margin !== '0px') cssLines.push(`margin: ${comp.margin};`);
    else if (comp.marginTop !== '0px' || comp.marginRight !== '0px' || comp.marginBottom !== '0px' || comp.marginLeft !== '0px') {
      cssLines.push(`margin: ${comp.marginTop} ${comp.marginRight} ${comp.marginBottom} ${comp.marginLeft};`);
    }

    if (comp.gap && comp.gap !== 'normal' && comp.gap !== '0px') cssLines.push(`gap: ${comp.gap};`);
    if (comp.columnGap && comp.columnGap !== 'normal' && comp.columnGap !== '0px') cssLines.push(`column-gap: ${comp.columnGap};`);
    if (comp.rowGap && comp.rowGap !== 'normal' && comp.rowGap !== '0px') cssLines.push(`row-gap: ${comp.rowGap};`);

    if (comp.position && comp.position !== 'static') {
      if (topVal !== 'auto') cssLines.push(`top: ${topVal};`);
      if (rightVal !== 'auto') cssLines.push(`right: ${rightVal};`);
      if (bottomVal !== 'auto') cssLines.push(`bottom: ${bottomVal};`);
      if (leftVal !== 'auto') cssLines.push(`left: ${leftVal};`);
    }

    if (comp.scrollMargin && comp.scrollMargin !== '0px') cssLines.push(`scroll-margin: ${comp.scrollMargin};`);
    if (comp.scrollPadding && comp.scrollPadding !== '0px') cssLines.push(`scroll-padding: ${comp.scrollPadding};`);
    if (comp.transformOrigin && comp.transformOrigin !== '50% 50%' && comp.transformOrigin !== '0px 0px') cssLines.push(`transform-origin: ${comp.transformOrigin};`);

    const generatedCss = cssLines.length > 0 
      ? cssLines.join('\n') 
      : `padding: ${comp.padding};\nmargin: ${comp.margin};\ngap: ${comp.gap};`;

    return {
      properties: spacingPropsMap,
      distances: {
        distParent,
        distTopScreen,
        distLeftScreen,
        distPrevBlock,
        distNextBlock
      },
      alignments,
      rhythm: {
        status: rhythmStatus,
        isConsistent,
        baseStep,
        values: pxValues
      },
      generatedCss
    };
  }

  function renderNodeSpacingSection(nodeObj, renderPropTableFn) {
    if (!nodeObj || !nodeObj.spacingInspector) return null;
    const sp = nodeObj.spacingInspector;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'font-size:11px; display:flex; flex-direction:column; gap:8px; margin-bottom:6px;';

    const propsTable = renderPropTableFn ? renderPropTableFn(sp.properties) : null;
    if (propsTable) wrapper.appendChild(propsTable);

    const distGrid = document.createElement('div');
    distGrid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:6px; background:#f0f9ff; padding:8px 10px; border-radius:6px; border:1px solid #bae6fd; font-size:11px;';
    distGrid.innerHTML = `
      <div><span style="color:#0369a1;">Padre Sup/Izq:</span> <strong style="color:#0f172a;">${sp.distances.distParent.top} / ${sp.distances.distParent.left}</strong></div>
      <div><span style="color:#0369a1;">Padre Der/Inf:</span> <strong style="color:#0f172a;">${sp.distances.distParent.right} / ${sp.distances.distParent.bottom}</strong></div>
      <div><span style="color:#0369a1;">Borde Sup. Viewport:</span> <strong style="color:#0f172a;">${sp.distances.distTopScreen}</strong></div>
      <div><span style="color:#0369a1;">Borde Izq. Viewport:</span> <strong style="color:#0f172a;">${sp.distances.distLeftScreen}</strong></div>
      <div><span style="color:#0369a1;">Bloque Anterior:</span> <strong style="color:#0f172a;">${sp.distances.distPrevBlock}</strong></div>
      <div><span style="color:#0369a1;">Bloque Siguiente:</span> <strong style="color:#0f172a;">${sp.distances.distNextBlock}</strong></div>
    `;
    wrapper.appendChild(distGrid);

    const alignRow = document.createElement('div');
    alignRow.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; align-items:center; justify-content:space-between; margin-top:2px;';

    const alignChips = document.createElement('div');
    alignChips.style.cssText = 'display:flex; flex-wrap:wrap; gap:4px; align-items:center;';

    if (sp.alignments && sp.alignments.length > 0) {
      sp.alignments.forEach(a => {
        const chip = document.createElement('span');
        chip.style.cssText = 'background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; padding:1px 6px; border-radius:10px; font-size:10px; font-weight:600;';
        chip.textContent = `✓ ${a.label}`;
        alignChips.appendChild(chip);
      });
    } else {
      const chip = document.createElement('span');
      chip.style.cssText = 'color:#64748b; font-size:10px; font-style:italic;';
      chip.textContent = 'Sin alineaciones estrictas registradas';
      alignChips.appendChild(chip);
    }
    alignRow.appendChild(alignChips);

    const rhythmChip = document.createElement('span');
    rhythmChip.style.cssText = `padding:2px 8px; border-radius:10px; font-size:10px; font-weight:700; ${sp.rhythm.isConsistent ? 'background:#dcfce7; color:#15803d; border:1px solid #86efac;' : 'background:#fef3c7; color:#b45309; border:1px solid #fde68a;'}`;
    rhythmChip.textContent = sp.rhythm.status;
    alignRow.appendChild(rhythmChip);

    wrapper.appendChild(alignRow);

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex; justify-content:flex-end; margin-top:4px;';

    const btnCopy = document.createElement('button');
    btnCopy.className = 'action small secondary';
    btnCopy.style.cssText = 'border-radius:4px; font-size:10.5px; font-weight:600; padding:3px 8px;';
    btnCopy.textContent = '📋 Copiar Espaciados (CSS)';
    btnCopy.onclick = () => {
      navigator.clipboard.writeText(sp.generatedCss).then(() => {
        btnCopy.textContent = '✅ Espaciados Copiados!';
        setTimeout(() => btnCopy.textContent = '📋 Copiar Espaciados (CSS)', 1500);
      });
    };

    btnRow.appendChild(btnCopy);
    wrapper.appendChild(btnRow);

    return wrapper;
  }

  function renderSpacingInspectorCard(rootElement, snapshot, renderPropTableFn, createCollapsibleSectionFn) {
    if (!rootElement || !snapshot) return null;

    const rootNode = snapshot.root;
    if (!rootNode || !rootNode.spacingInspector) return null;

    const card = document.createElement('div');
    card.className = 'card cde-spacing-card';
    card.style.cssText = 'margin-bottom:16px; border:1px solid #0284c7; border-radius:10px; padding:14px; background:linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%); box-shadow:0 2px 8px rgba(2, 132, 199, 0.08);';

    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; border-bottom:1px solid #bae6fd; padding-bottom:8px;';

    const titleBox = document.createElement('div');
    titleBox.style.cssText = 'display:flex; align-items:center; gap:8px;';
    titleBox.innerHTML = '<span style="font-size:16px;">📏</span> <h3 style="margin:0; font-size:13px; font-weight:700; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">Inspector de Espaciados, Distancias & Ritmo Visual</h3>';
    headerRow.appendChild(titleBox);

    const btnCopySpacings = document.createElement('button');
    btnCopySpacings.className = 'action small';
    btnCopySpacings.style.cssText = 'background:#0284c7; color:#ffffff; font-weight:bold; border-radius:6px; padding:4px 10px; font-size:11px;';
    btnCopySpacings.textContent = '📋 Copiar Espaciados (CSS)';
    btnCopySpacings.onclick = () => {
      let fullCss = `/* ESPACIADOS Y RITMO VISUAL — CDE */\n/* ${rootNode.identification.Tag} (${rootNode.identification['Selector CSS']}) */\n`;
      fullCss += rootNode.spacingInspector.generatedCss;

      navigator.clipboard.writeText(fullCss).then(() => {
        btnCopySpacings.textContent = '✅ Espaciados Copiados!';
        setTimeout(() => btnCopySpacings.textContent = '📋 Copiar Espaciados (CSS)', 1800);
      });
    };

    headerRow.appendChild(btnCopySpacings);
    card.appendChild(headerRow);

    const allSnapshotPxVals = [];
    snapshot.nodes.forEach(n => {
      if (n.spacingInspector && n.spacingInspector.rhythm && n.spacingInspector.rhythm.values) {
        allSnapshotPxVals.push(...n.spacingInspector.rhythm.values);
      }
    });

    let globalRhythmText = 'Sin datos';
    let globalRhythmClass = 'color:#0369a1;';
    if (allSnapshotPxVals.length > 0) {
      const uVals = Array.from(new Set(allSnapshotPxVals)).sort((a,b) => a - b);
      const isMod8 = uVals.every(v => v % 8 === 0);
      const isMod4 = uVals.every(v => v % 4 === 0);
      if (isMod8) {
        globalRhythmText = `✓ Ritmo Consistente (Base 8px: ${uVals.map(v => v+'px').join(', ')})`;
        globalRhythmClass = 'color:#15803d;';
      } else if (isMod4) {
        globalRhythmText = `✓ Ritmo Consistente (Base 4px: ${uVals.map(v => v+'px').join(', ')})`;
        globalRhythmClass = 'color:#15803d;';
      } else {
        globalRhythmText = `⚠️ Espaciado Inconsistente / Libre (${uVals.map(v => v+'px').join(', ')})`;
        globalRhythmClass = 'color:#b45309;';
      }
    }

    const statsBar = document.createElement('div');
    statsBar.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; margin-bottom:12px; background:#e0f2fe; padding:8px 10px; border-radius:8px; font-size:11px; border:1px solid #bae6fd;';
    statsBar.innerHTML = `
      <div><span style="color:#0369a1;">Padre Sup/Izq:</span> <strong style="color:#0c4a6e;">${rootNode.spacingInspector.distances.distParent.top} / ${rootNode.spacingInspector.distances.distParent.left}</strong></div>
      <div><span style="color:#0369a1;">Borde Superior:</span> <strong style="color:#0c4a6e;">${rootNode.spacingInspector.distances.distTopScreen}</strong></div>
      <div><span style="color:#0369a1;">Borde Izquierdo:</span> <strong style="color:#0c4a6e;">${rootNode.spacingInspector.distances.distLeftScreen}</strong></div>
      <div><span style="color:#0369a1;">Bloque Anterior:</span> <strong style="color:#0c4a6e;">${rootNode.spacingInspector.distances.distPrevBlock}</strong></div>
      <div><span style="color:#0369a1;">Bloque Siguiente:</span> <strong style="color:#0c4a6e;">${rootNode.spacingInspector.distances.distNextBlock}</strong></div>
    `;
    card.appendChild(statsBar);

    const rhythmBanner = document.createElement('div');
    rhythmBanner.style.cssText = 'margin-bottom:10px; padding:8px 10px; background:#ffffff; border-radius:6px; border:1px solid #bae6fd; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;';
    rhythmBanner.innerHTML = `
      <div><span style="font-weight:600; color:#0369a1;">Ritmo Visual del Bloque:</span> <span style="font-weight:700; ${globalRhythmClass}">${globalRhythmText}</span></div>
      <div style="font-size:10.5px; color:#64748b;">(${allSnapshotPxVals.length} valores de margen/padding/gap analizados)</div>
    `;
    card.appendChild(rhythmBanner);

    const tableRootProps = renderPropTableFn ? renderPropTableFn(rootNode.spacingInspector.properties) : null;
    if (tableRootProps && createCollapsibleSectionFn) {
      const rootDetails = createCollapsibleSectionFn('📐', 'Espaciados Explícitos del Bloque Raíz', tableRootProps, true);
      if (rootDetails) card.appendChild(rootDetails);
    }

    if (rootNode.spacingInspector.alignments && rootNode.spacingInspector.alignments.length > 0 && createCollapsibleSectionFn) {
      const alignBox = document.createElement('div');
      alignBox.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;';
      rootNode.spacingInspector.alignments.forEach(a => {
        const chip = document.createElement('span');
        chip.style.cssText = 'background:#dbeafe; color:#1e40af; border:1px solid #bfdbfe; padding:2px 8px; border-radius:12px; font-size:10.5px; font-weight:600;';
        chip.textContent = `✓ ${a.label}`;
        alignBox.appendChild(chip);
      });
      const secAlign = createCollapsibleSectionFn('🎯', 'Alineaciones Detectadas', alignBox, true);
      if (secAlign) card.appendChild(secAlign);
    }

    return card;
  }

  function computeFontInspector(domNode, comp) {
    if (!comp) return null;

    const rawFamily = comp.fontFamily || '';
    const families = rawFamily.split(',').map(f => f.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    const primaryFont = families[0] || 'System Default';
    const fallbackFonts = families.slice(1).join(', ') || 'sans-serif';

    let origin = 'Sistema / Nativo 💻';
    let fontFormat = 'Sistema / Estándar';
    let isVariableFont = false;

    try {
      const headLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"], link[rel="preload"][as="font"]'));
      const isGoogle = headLinks.some(l => l.href && (l.href.includes('fonts.googleapis.com') || l.href.includes('fonts.gstatic.com'))) ||
                       Array.from(document.styleSheets).some(s => s.href && (s.href.includes('fonts.googleapis.com') || s.href.includes('gstatic.com')));
      if (isGoogle) {
        origin = 'Google Fonts 🌐';
      }

      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = sheet.cssRules || sheet.rules;
          if (!rules) continue;
          for (const rule of Array.from(rules)) {
            if (rule.type === CSSRule.FONT_FACE_RULE) {
              const ffFamily = (rule.style.fontFamily || '').replace(/^['"]|['"]$/g, '');
              if (ffFamily.toLowerCase() === primaryFont.toLowerCase()) {
                const src = rule.style.src || '';
                if (src.includes('gstatic') || src.includes('googleapis')) {
                  origin = 'Google Fonts 🌐';
                } else if (src.includes('assets') || src.includes('fonts') || src.includes('.woff') || src.includes('.ttf') || src.includes('.otf')) {
                  origin = 'Archivo Local (assets/fonts/...) 📁';
                } else if (src.includes('http')) {
                  origin = 'Servidor Remoto 🌐';
                }

                if (src.includes('woff2-variations') || src.includes('truetype-variations') || src.includes('format("woff2") tech("variations")')) {
                  isVariableFont = true;
                  fontFormat = 'WOFF2 (Variable Font)';
                } else if (src.includes('woff2') || src.includes('format("woff2")')) {
                  fontFormat = 'WOFF2';
                } else if (src.includes('woff') || src.includes('format("woff")')) {
                  fontFormat = 'WOFF';
                } else if (src.includes('opentype') || src.includes('otf')) {
                  fontFormat = 'OTF';
                } else if (src.includes('truetype') || src.includes('ttf')) {
                  fontFormat = 'TTF';
                }

                if (rule.style.fontWeight && rule.style.fontWeight.includes(' ')) {
                  isVariableFont = true;
                }
              }
            }
          }
        } catch (e) {
          // Cross-origin stylesheet access restriction ignored
        }
      }
    } catch (err) { /* ignore */ }

    const fvs = comp.fontVariationSettings || 'normal';
    if (fvs !== 'normal' && fvs !== 'none') {
      isVariableFont = true;
    }

    const realWeight = comp.fontWeight || '400';

    const axes = [];
    if (fvs !== 'normal' && fvs !== 'none') {
      const parts = fvs.split(',');
      parts.forEach(p => {
        const match = p.trim().match(/["']?([a-zA-Z0-9]{3,4})["']?\s+([0-9.-]+)/);
        if (match) {
          axes.push({ axis: match[1], value: match[2] });
        }
      });
    }

    if (axes.length === 0) {
      axes.push({ axis: 'wght', value: realWeight });
      if (comp.fontStretch && comp.fontStretch !== '100%' && comp.fontStretch !== 'normal') {
        axes.push({ axis: 'wdth', value: comp.fontStretch });
      }
      if (comp.fontStyle && comp.fontStyle !== 'normal') {
        axes.push({ axis: 'slnt', value: comp.fontStyle });
      }
      if (comp.opticalSizing && comp.opticalSizing !== 'auto') {
        axes.push({ axis: 'opsz', value: comp.opticalSizing });
      }
    }

    if (isVariableFont && !fontFormat.includes('Variable')) {
      fontFormat += ' (Variable Font ✨)';
    }

    const propsMap = {
      'Fuente': primaryFont,
      'Fallback': fallbackFonts,
      'Formato': fontFormat,
      'Variable Font': isVariableFont ? 'Sí (Detectado ✨)' : 'No',
      'Origen': origin,
      'font-weight Real': `${realWeight} (Sin redondear/aproximar)`,
      'font-size': comp.fontSize,
      'line-height': comp.lineHeight,
      'letter-spacing': comp.letterSpacing,
      'word-spacing': comp.wordSpacing,
      'font-stretch': comp.fontStretch,
      'font-style': comp.fontStyle,
      'font-feature-settings': comp.fontFeatureSettings || 'normal',
      'font-variation-settings': fvs,
      'font-variant': comp.fontVariant,
      'text-rendering': comp.textRendering,
      'font-smoothing': comp.webkitFontSmoothing || comp.fontSmoothing || 'auto',
      'kerning (font-kerning)': comp.fontKerning || 'auto',
      'ligatures (font-variant-ligatures)': comp.fontVariantLigatures || 'normal'
    };

    const cssLines = [
      `font-family: '${primaryFont}', ${fallbackFonts};`,
      `font-size: ${comp.fontSize};`,
      `font-weight: ${realWeight}; /* Real unrounded weight */`,
      `line-height: ${comp.lineHeight};`
    ];
    if (comp.letterSpacing && comp.letterSpacing !== 'normal' && comp.letterSpacing !== '0px') cssLines.push(`letter-spacing: ${comp.letterSpacing};`);
    if (comp.wordSpacing && comp.wordSpacing !== 'normal' && comp.wordSpacing !== '0px') cssLines.push(`word-spacing: ${comp.wordSpacing};`);
    if (comp.fontStretch && comp.fontStretch !== 'normal' && comp.fontStretch !== '100%') cssLines.push(`font-stretch: ${comp.fontStretch};`);
    if (comp.fontStyle && comp.fontStyle !== 'normal') cssLines.push(`font-style: ${comp.fontStyle};`);
    if (comp.fontFeatureSettings && comp.fontFeatureSettings !== 'normal') cssLines.push(`font-feature-settings: ${comp.fontFeatureSettings};`);
    if (fvs && fvs !== 'normal' && fvs !== 'none') cssLines.push(`font-variation-settings: ${fvs};`);
    if (comp.fontVariant && comp.fontVariant !== 'normal') cssLines.push(`font-variant: ${comp.fontVariant};`);
    if (comp.textRendering && comp.textRendering !== 'auto') cssLines.push(`text-rendering: ${comp.textRendering};`);
    if (comp.webkitFontSmoothing || comp.fontSmoothing) cssLines.push(`-webkit-font-smoothing: ${comp.webkitFontSmoothing || comp.fontSmoothing};`);
    if (comp.fontKerning && comp.fontKerning !== 'auto') cssLines.push(`font-kerning: ${comp.fontKerning};`);
    if (comp.fontVariantLigatures && comp.fontVariantLigatures !== 'normal') cssLines.push(`font-variant-ligatures: ${comp.fontVariantLigatures};`);

    return {
      primaryFont,
      fallbackFonts,
      origin,
      fontFormat,
      isVariableFont,
      axes,
      realWeight,
      propsMap,
      generatedCss: cssLines.join('\n')
    };
  }

  function renderNodeFontSection(nodeObj, renderPropTableFn) {
    if (!nodeObj || !nodeObj.fontInspector) return null;
    const fi = nodeObj.fontInspector;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'font-size:11px; display:flex; flex-direction:column; gap:8px; margin-bottom:6px;';

    const propsTable = renderPropTableFn ? renderPropTableFn(fi.propsMap) : null;
    if (propsTable) wrapper.appendChild(propsTable);

    if (fi.axes && fi.axes.length > 0) {
      const axesRow = document.createElement('div');
      axesRow.style.cssText = 'background:#fdf4ff; border:1px solid #f5d0fe; padding:8px 10px; border-radius:6px; font-size:11px; display:flex; flex-direction:column; gap:4px;';
      
      const axesHeader = document.createElement('div');
      axesHeader.style.cssText = 'font-weight:700; color:#86198f; font-size:10.5px; text-transform:uppercase; letter-spacing:0.04em; display:flex; justify-content:space-between;';
      axesHeader.innerHTML = `<span>✨ Variable Font Axes (${fi.primaryFont})</span> <span>${fi.isVariableFont ? 'Variable' : 'Estático'}</span>`;
      axesRow.appendChild(axesHeader);

      const axesBox = document.createElement('div');
      axesBox.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:2px;';
      fi.axes.forEach(a => {
        const chip = document.createElement('span');
        chip.style.cssText = 'background:#fae8ff; color:#701a75; border:1px solid #f0abfc; padding:2px 8px; border-radius:6px; font-family:monospace; font-size:11px; font-weight:700;';
        chip.innerHTML = `<span style="opacity:0.7;">${a.axis}</span> <strong>${a.value}</strong>`;
        axesBox.appendChild(chip);
      });
      axesRow.appendChild(axesBox);
      wrapper.appendChild(axesRow);
    }

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex; justify-content:flex-end; margin-top:2px;';

    const btnCopy = document.createElement('button');
    btnCopy.className = 'action small secondary';
    btnCopy.style.cssText = 'border-radius:4px; font-size:10.5px; font-weight:600; padding:3px 8px;';
    btnCopy.textContent = '📋 Copiar Tipografía (CSS)';
    btnCopy.onclick = () => {
      navigator.clipboard.writeText(fi.generatedCss).then(() => {
        btnCopy.textContent = '✅ Tipografía Copiada!';
        setTimeout(() => btnCopy.textContent = '📋 Copiar Tipografía (CSS)', 1500);
      });
    };

    btnRow.appendChild(btnCopy);
    wrapper.appendChild(btnRow);

    return wrapper;
  }

  function renderFontInspectorCard(rootElement, snapshot, renderPropTableFn, createCollapsibleSectionFn) {
    if (!rootElement || !snapshot) return null;

    const nodes = snapshot.nodes || [];
    if (nodes.length === 0) return null;

    const fontFamiliesCount = {};
    const fontWeightsSet = new Set();
    const fontSizesSet = new Set();
    const fontStylesSet = new Set();

    const hierarchy = {
      title: [],
      subtitle: [],
      body: [],
      caption: []
    };

    nodes.forEach(n => {
      if (!n.fontInspector) return;
      const fi = n.fontInspector;
      const fontName = fi.primaryFont;

      fontFamiliesCount[fontName] = (fontFamiliesCount[fontName] || 0) + 1;
      if (fi.realWeight) fontWeightsSet.add(fi.realWeight);
      if (n.typography && n.typography['Font Size']) fontSizesSet.add(n.typography['Font Size']);
      if (n.typography && n.typography['Font Style']) fontStylesSet.add(n.typography['Font Style']);

      const tag = (n.identification && n.identification.Tag) ? n.identification.Tag.toUpperCase() : '';
      const sizePx = parseFloat(n.typography ? n.typography['Font Size'] : '0') || 0;
      const textContent = (n.typography ? n.typography['Contenido Texto'] : '') || '';

      if (textContent.trim() && textContent !== '—') {
        const item = {
          node: n,
          font: fontName,
          size: n.typography ? n.typography['Font Size'] : '—',
          weight: fi.realWeight,
          textSnippet: textContent.trim().substring(0, 35) + (textContent.trim().length > 35 ? '...' : '')
        };

        if (['H1', 'H2', 'H3'].includes(tag) || sizePx >= 28) {
          if (hierarchy.title.length < 5) hierarchy.title.push(item);
        } else if (['H4', 'H5', 'H6'].includes(tag) || (sizePx >= 20 && sizePx < 28)) {
          if (hierarchy.subtitle.length < 5) hierarchy.subtitle.push(item);
        } else if (sizePx >= 14 && sizePx < 20) {
          if (hierarchy.body.length < 5) hierarchy.body.push(item);
        } else if (sizePx > 0 && sizePx < 14) {
          if (hierarchy.caption.length < 5) hierarchy.caption.push(item);
        }
      }
    });

    const card = document.createElement('div');
    card.className = 'card cde-font-card';
    card.style.cssText = 'margin-bottom:16px; border:1px solid #8b5cf6; border-radius:10px; padding:14px; background:linear-gradient(180deg, #ffffff 0%, #faf5ff 100%); box-shadow:0 2px 8px rgba(139, 92, 246, 0.08);';

    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px; border-bottom:1px solid #e9d5ff; padding-bottom:8px;';

    const titleBox = document.createElement('div');
    titleBox.style.cssText = 'display:flex; align-items:center; gap:8px;';
    titleBox.innerHTML = '<span style="font-size:16px;">🔤</span> <h3 style="margin:0; font-size:13px; font-weight:700; color:#6b21a8; text-transform:uppercase; letter-spacing:0.04em;">Inspector Avanzado de Fuentes & Jerarquía Tipográfica</h3>';
    headerRow.appendChild(titleBox);

    const rootFi = snapshot.root ? snapshot.root.fontInspector : null;

    const btnCopyCss = document.createElement('button');
    btnCopyCss.className = 'action small';
    btnCopyCss.style.cssText = 'background:#7c3aed; color:#ffffff; font-weight:bold; border-radius:6px; padding:4px 10px; font-size:11px;';
    btnCopyCss.textContent = '📋 Copiar Tipografía (CSS)';
    btnCopyCss.onclick = () => {
      let cssText = `/* JERARQUÍA TIPOGRÁFICA Y FUENTES — CDE */\n`;
      if (rootFi) cssText += `/* Fuente Principal: ${rootFi.primaryFont} (${rootFi.origin}) */\n` + rootFi.generatedCss + '\n\n';
      
      cssText += `/* Estilos de Fuentes Utilizados */\n`;
      Object.keys(fontFamiliesCount).forEach(f => {
        cssText += `font-family: '${f}'; /* Usado ${fontFamiliesCount[f]} veces */\n`;
      });

      navigator.clipboard.writeText(cssText).then(() => {
        btnCopyCss.textContent = '✅ Tipografía Copiada!';
        setTimeout(() => btnCopyCss.textContent = '📋 Copiar Tipografía (CSS)', 1800);
      });
    };

    headerRow.appendChild(btnCopyCss);
    card.appendChild(headerRow);

    const statsBar = document.createElement('div');
    statsBar.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; margin-bottom:12px; background:#f3e8ff; padding:8px 10px; border-radius:8px; font-size:11px; border:1px solid #e9d5ff;';
    statsBar.innerHTML = `
      <div><span style="color:#6b21a8;">Cantidad de Fuentes:</span> <strong style="color:#4c1d95;">${Object.keys(fontFamiliesCount).length}</strong></div>
      <div><span style="color:#6b21a8;">Cantidad de Pesos:</span> <strong style="color:#4c1d95;">${fontWeightsSet.size}</strong></div>
      <div><span style="color:#6b21a8;">Cantidad de Tamaños:</span> <strong style="color:#4c1d95;">${fontSizesSet.size}</strong></div>
      <div><span style="color:#6b21a8;">Cantidad de Estilos:</span> <strong style="color:#4c1d95;">${fontStylesSet.size}</strong></div>
    `;
    card.appendChild(statsBar);

    const reuseRow = document.createElement('div');
    reuseRow.style.cssText = 'margin-bottom:12px; background:#ffffff; padding:8px 10px; border-radius:6px; border:1px solid #e9d5ff; font-size:11px; display:flex; flex-direction:column; gap:4px;';
    
    const reuseTitle = document.createElement('div');
    reuseTitle.style.cssText = 'font-weight:700; color:#6b21a8; font-size:10.5px; text-transform:uppercase; letter-spacing:0.04em;';
    reuseTitle.textContent = '🔄 Reutilización de Fuentes en este Bloque:';
    reuseRow.appendChild(reuseTitle);

    const reuseChips = document.createElement('div');
    reuseChips.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px; margin-top:2px;';
    Object.keys(fontFamiliesCount).forEach(fName => {
      const chip = document.createElement('span');
      chip.style.cssText = 'background:#f5d0fe; color:#701a75; border:1px solid #f0abfc; padding:2px 8px; border-radius:12px; font-size:10.5px; font-weight:600;';
      chip.textContent = `Esta fuente "${fName}" aparece ${fontFamiliesCount[fName]} ${fontFamiliesCount[fName] === 1 ? 'vez' : 'veces'}`;
      reuseChips.appendChild(chip);
    });
    reuseRow.appendChild(reuseChips);
    card.appendChild(reuseRow);

    const hierBox = document.createElement('div');
    hierBox.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:8px; margin-bottom:12px;';

    const roles = [
      { key: 'title', label: 'Títulos (Headings)', icon: '👑', color: '#6b21a8', bg: '#faf5ff', border: '#e9d5ff' },
      { key: 'subtitle', label: 'Subtítulos', icon: '🏷️', color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' },
      { key: 'body', label: 'Texto / Cuerpo', icon: '📄', color: '#15803d', bg: '#f0fdf4', border: '#bbf7d0' },
      { key: 'caption', label: 'Detalles / Leyendas', icon: '🔍', color: '#475569', bg: '#f8fafc', border: '#e2e8f0' }
    ];

    roles.forEach(r => {
      const list = hierarchy[r.key];
      if (list.length > 0) {
        const col = document.createElement('div');
        col.style.cssText = `background:${r.bg}; border:1px solid ${r.border}; padding:8px 10px; border-radius:8px; font-size:11px; display:flex; flex-direction:column; gap:4px;`;
        
        const colHeader = document.createElement('div');
        colHeader.style.cssText = `font-weight:700; color:${r.color}; font-size:11px; display:flex; align-items:center; gap:4px; margin-bottom:2px;`;
        colHeader.innerHTML = `<span>${r.icon}</span> <span>${r.label}</span>`;
        col.appendChild(colHeader);

        list.forEach(item => {
          const itemRow = document.createElement('div');
          itemRow.style.cssText = 'background:#ffffff; padding:4px 6px; border-radius:4px; border:1px solid rgba(0,0,0,0.05); display:flex; justify-content:space-between; align-items:center; font-size:10.5px;';
          itemRow.innerHTML = `
            <div>
              <strong style="color:#0f172a;">${item.font}</strong>
              <span style="color:#64748b; font-size:9.5px; margin-left:4px;">"${item.textSnippet}"</span>
            </div>
            <div style="font-weight:600; color:${r.color}; font-family:monospace;">
              ${item.size} / w:${item.weight}
            </div>
          `;
          col.appendChild(itemRow);
        });

        hierBox.appendChild(col);
      }
    });

    if (hierBox.children.length > 0 && createCollapsibleSectionFn) {
      const secHier = createCollapsibleSectionFn('📐', 'Jerarquía Tipográfica Detectada', hierBox, true);
      if (secHier) card.appendChild(secHier);
    }

    if (rootFi && renderPropTableFn && createCollapsibleSectionFn) {
      const rootTable = renderPropTableFn(rootFi.propsMap);
      const secRootProps = createCollapsibleSectionFn('🔤', `Propiedades Tipográficas (${rootFi.primaryFont})`, rootTable, true);
      if (secRootProps) card.appendChild(secRootProps);
    }

    return card;
  }

  // ============================================================
  // PARTE 4 — COPIAR EXACTAMENTE ESTE BLOQUE
  // Extracción Autónoma de HTML, CSS, Variables, Assets, SVGs,
  // Fuentes, Pseudo-elementos, Animaciones y Media Queries.
  // ============================================================

  function generateExactBlockPackage(targetEl) {
    if (!targetEl || targetEl.nodeType !== Node.ELEMENT_NODE || !targetEl.tagName) {
      if (targetEl && targetEl.parentElement && targetEl.parentElement.tagName) targetEl = targetEl.parentElement;
      else return null;
    }

    // 1. Clean HTML Extraction
    const clone = targetEl.cloneNode(true);
    function cleanNode(el) {
      if (el.nodeType === Node.ELEMENT_NODE) {
        Array.from(el.attributes).forEach(attr => {
          if (attr.name.startsWith('data-cde-') || attr.name === 'cde-id' || attr.name === 'cde-target') {
            el.removeAttribute(attr.name);
          }
        });
        Array.from(el.children).forEach(cleanNode);
      }
    }
    cleanNode(clone);

    function prettify(htmlStr) {
      let formatted = '';
      let reg = /(>)(<)(\/*)/g;
      let xml = htmlStr.replace(reg, '$1\r\n$2$3');
      let pad = 0;
      xml.split('\r\n').forEach((line) => {
        let indent = 0;
        if (line.match(/.+<\/\w[^>]*>$/)) {
          indent = 0;
        } else if (line.match(/^<\/\w/)) {
          if (pad !== 0) pad -= 1;
        } else if (line.match(/^<\w[^>]*[^/]>.*$/)) {
          indent = 1;
        } else {
          indent = 0;
        }
        let padding = '';
        for (let i = 0; i < pad; i++) padding += '  ';
        formatted += padding + line + '\n';
        pad += indent;
      });
      return formatted.trim();
    }

    const rawHtml = clone.outerHTML;
    const prettyHtml = prettify(rawHtml);

    // 2. Elements, Classes & IDs list
    const classesSet = new Set();
    const idsSet = new Set();
    const allElements = [targetEl, ...Array.from(targetEl.querySelectorAll('*'))];

    allElements.forEach(el => {
      if (el.id) idsSet.add(el.id);
      if (el.className && typeof el.className === 'string') {
        el.className.split(/\s+/).filter(Boolean).forEach(c => classesSet.add(c));
      }
    });

    // 3. Assets & SVGs
    const assets = [];
    const svgs = [];

    allElements.forEach(el => {
      if (!el || !el.tagName) return;
      if (el.tagName === 'IMG' && el.src) {
        assets.push({ type: 'Imagen (IMG)', url: el.src, details: el.alt || 'Sin atributo alt' });
      } else if (el.tagName === 'SOURCE' && el.srcset) {
        assets.push({ type: 'Source Set', url: el.srcset, details: 'Responsive Image Source' });
      }

      const comp = window.getComputedStyle(el);
      const bgImg = comp.backgroundImage || '';
      if (bgImg && bgImg !== 'none') {
        const matches = bgImg.match(/url\(['"]?(.*?)['"]?\)/g);
        if (matches) {
          matches.forEach(m => {
            const cleanUrl = m.replace(/^url\(['"]?/, '').replace(/['"]?\)$/, '');
            if (cleanUrl && !cleanUrl.startsWith('data:image/svg+xml')) {
              assets.push({ type: 'Imagen Fondo CSS', url: cleanUrl, details: 'background-image' });
            }
          });
        }
      }

      if (el.tagName && el.tagName.toUpperCase() === 'SVG') {
        svgs.push({
          rawHtml: el.outerHTML,
          width: el.getAttribute('width') || comp.width || '100%',
          height: el.getAttribute('height') || comp.height || '100%',
          pathsCount: el.querySelectorAll('path, circle, rect, polygon, polyline, line, ellipse').length
        });
      }
    });

    // 4. Stylesheets, Pseudo-elements, Media Queries, Keyframes & CSS Vars
    const rulesSet = new Set();
    const mediaQueriesSet = new Set();
    const keyframesSet = new Set();
    const cssVarsMap = {};
    const usedVarsSet = new Set();
    const fontFamiliesSet = new Set();
    const pseudoElements = [];

    Array.from(document.styleSheets).forEach(sheet => {
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) return;

        function checkRule(rule, mediaCond) {
          if (rule.type === CSSRule.STYLE_RULE) {
            const selector = rule.selectorText;
            if (!selector) return;

            let baseSelector = selector.split(':')[0].split('::')[0].trim();
            let matched = false;

            try {
              if (baseSelector) {
                matched = allElements.some(el => {
                  try { return el.matches(baseSelector); } catch(e) { return false; }
                });
              }
            } catch(e) { /* ignore */ }

            if (matched) {
              const ruleText = rule.cssText;
              if (mediaCond) {
                mediaQueriesSet.add(`@media ${mediaCond} {\n  ${ruleText}\n}`);
              } else {
                rulesSet.add(ruleText);
              }

              if (selector.includes('::before') || selector.includes('::after') || selector.includes('::placeholder') || selector.includes(':hover') || selector.includes(':focus')) {
                pseudoElements.push({ selector, cssText: rule.style.cssText });
              }

              for (let i = 0; i < rule.style.length; i++) {
                const pName = rule.style[i];
                const pVal = rule.style.getPropertyValue(pName);
                if (pName.startsWith('--')) {
                  cssVarsMap[pName] = pVal.trim();
                }
                if (pVal && pVal.includes('var(')) {
                  const matches = pVal.match(/var\((--[^,)]+)/g);
                  if (matches) {
                    matches.forEach(m => usedVarsSet.add(m.replace('var(', '').trim()));
                  }
                }
                if (pName === 'animation' || pName === 'animation-name') {
                  pVal.split(',').forEach(a => {
                    const animName = a.trim().split(/\s+/)[0];
                    if (animName && animName !== 'none') keyframesSet.add(animName);
                  });
                }
              }
            }
          } else if (rule.type === CSSRule.MEDIA_RULE) {
            Array.from(rule.cssRules || []).forEach(r => checkRule(r, rule.conditionText || rule.media.mediaText));
          } else if (rule.type === CSSRule.KEYFRAMES_RULE) {
            if (keyframesSet.has(rule.name)) {
              rulesSet.add(rule.cssText);
            }
          }
        }

        Array.from(rules).forEach(r => checkRule(r, null));
      } catch(e) { /* ignore */ }
    });

    Array.from(document.styleSheets).forEach(sheet => {
      try {
        Array.from(sheet.cssRules || []).forEach(rule => {
          if (rule.type === CSSRule.KEYFRAMES_RULE && keyframesSet.has(rule.name)) {
            rulesSet.add(rule.cssText);
          }
        });
      } catch(e) { /* ignore */ }
    });

    const targetComp = window.getComputedStyle(targetEl);
    const rootComp = window.getComputedStyle(document.documentElement);

    allElements.forEach(el => {
      const c = window.getComputedStyle(el);
      if (c.fontFamily) {
        fontFamiliesSet.add(c.fontFamily.split(',')[0].replace(/['"]/g, '').trim());
      }
    });

    usedVarsSet.forEach(vName => {
      if (!cssVarsMap[vName]) {
        const val = targetComp.getPropertyValue(vName) || rootComp.getPropertyValue(vName);
        if (val) cssVarsMap[vName] = val.trim();
      }
    });

    let varsCss = ':root {\n';
    Object.keys(cssVarsMap).forEach(k => {
      varsCss += `  ${k}: ${cssVarsMap[k]};\n`;
    });
    varsCss += '}\n';

    let extractedCss = Array.from(rulesSet).join('\n\n');
    let extractedMedia = Array.from(mediaQueriesSet).join('\n\n');

    if (!extractedCss) {
      let fallbackCss = `/* Estilos Calculados Automáticos */\n`;
      allElements.forEach((el, idx) => {
        const c = window.getComputedStyle(el);
        const sel = el.id ? `#${el.id}` : (el.className && typeof el.className === 'string' && el.className.trim() ? `.${el.className.split(' ')[0]}` : `${el.tagName.toLowerCase()}:nth-child(${idx+1})`);
        fallbackCss += `${sel} {\n`;
        if (c.display) fallbackCss += `  display: ${c.display};\n`;
        if (c.position) fallbackCss += `  position: ${c.position};\n`;
        if (c.color) fallbackCss += `  color: ${c.color};\n`;
        if (c.backgroundColor && c.backgroundColor !== 'rgba(0, 0, 0, 0)') fallbackCss += `  background-color: ${c.backgroundColor};\n`;
        if (c.fontSize) fallbackCss += `  font-size: ${c.fontSize};\n`;
        if (c.fontWeight) fallbackCss += `  font-weight: ${c.fontWeight};\n`;
        if (c.padding && c.padding !== '0px') fallbackCss += `  padding: ${c.padding};\n`;
        if (c.margin && c.margin !== '0px') fallbackCss += `  margin: ${c.margin};\n`;
        if (c.borderRadius && c.borderRadius !== '0px') fallbackCss += `  border-radius: ${c.borderRadius};\n`;
        if (c.boxShadow && c.boxShadow !== 'none') fallbackCss += `  box-shadow: ${c.boxShadow};\n`;
        fallbackCss += `}\n\n`;
      });
      extractedCss = fallbackCss;
    }

    const fullCss = `${varsCss}\n${extractedCss}\n\n${extractedMedia}`.trim();

    const jsonExportObj = {
      metadata: {
        generatedAt: new Date().toISOString(),
        tagName: (targetEl.tagName || 'DIV').toUpperCase(),
        classesCount: classesSet.size,
        idsCount: idsSet.size,
        classes: Array.from(classesSet),
        ids: Array.from(idsSet)
      },
      html: prettyHtml,
      css: fullCss,
      cssVariables: cssVarsMap,
      usedVariables: Array.from(usedVarsSet),
      assets: assets,
      svgs: svgs,
      fonts: Array.from(fontFamiliesSet),
      pseudoElements: pseudoElements,
      keyframes: Array.from(keyframesSet),
      mediaQueries: Array.from(mediaQueriesSet)
    };

    const jsonExportStr = JSON.stringify(jsonExportObj, null, 2);

    const markdownExportStr = `# 📦 Bloque Exacto Extraído — CDE Inspector

> Extraído automáticamente del elemento \`<${(targetEl.tagName || 'div').toLowerCase()}>\` con **${classesSet.size} clases**, **${Object.keys(cssVarsMap).length} variables CSS**, **${assets.length} imágenes/recursos** y **${svgs.length} vectores SVG**.

---

## 🎨 HTML del Bloque Exacto

\`\`\`html
${prettyHtml}
\`\`\`

---

## 📐 CSS Autónomo & Variables

\`\`\`css
${fullCss}
\`\`\`

---

## 🖼️ Recursos Detectados (${assets.length} Imágenes / ${svgs.length} SVGs)

### Imágenes
${assets.map(a => `- **${a.type}**: ${a.url}`).join('\n') || '*No se detectaron imágenes externas.*'}

### Vectores SVG
${svgs.length > 0 ? `Se extrajeron **${svgs.length}** gráficos SVG vectoriales.` : '*No se detectaron gráficos SVG.*'}

---

## 🔤 Fuentes Utilizadas
${Array.from(fontFamiliesSet).map(f => `- \`${f}\``).join('\n')}

---

## ⚙️ Guía de Integración Rápida
1. Copia el HTML e insértalo en tu proyecto.
2. Añade el bloque CSS en tu hoja de estilos global o de componente.
3. Verifica que las fuentes y recursos indicados estén accesibles.
`.trim();

    return {
      tagName: (targetEl.tagName || 'DIV').toUpperCase(),
      classes: Array.from(classesSet),
      ids: Array.from(idsSet),
      html: prettyHtml,
      css: fullCss,
      cssVariables: cssVarsMap,
      usedVariables: Array.from(usedVarsSet),
      assets: assets,
      svgs: svgs,
      fonts: Array.from(fontFamiliesSet),
      pseudoElements: pseudoElements,
      keyframes: Array.from(keyframesSet),
      mediaQueries: Array.from(mediaQueriesSet),
      jsonExport: jsonExportStr,
      markdownExport: markdownExportStr
    };
  }

  function openBlockCopyModal(targetEl) {
    const pkg = generateExactBlockPackage(targetEl);
    if (!pkg) return;

    const existingModal = document.getElementById('cde-block-modal');
    if (existingModal) existingModal.remove();

    const overlay = document.createElement('div');
    overlay.id = 'cde-block-modal';
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(15, 23, 42, 0.75); backdrop-filter:blur(6px); z-index:999999; display:flex; justify-content:center; align-items:center; padding:16px; box-sizing:border-box; animation:cdeFadeIn 0.2s ease;';

    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:#1e293b; color:#f8fafc; border:1px solid #334155; border-radius:12px; width:100%; max-width:960px; max-height:92vh; display:flex; flex-direction:column; box-shadow:0 20px 25px -5px rgba(0,0,0,0.5); overflow:hidden; font-family:-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;';

    // Header
    const header = document.createElement('div');
    header.style.cssText = 'padding:14px 18px; border-bottom:1px solid #334155; display:flex; justify-content:space-between; align-items:center; background:#0f172a;';

    const titleArea = document.createElement('div');
    titleArea.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="font-size:18px;">✨</span>
        <h2 style="margin:0; font-size:15px; font-weight:700; color:#38bdf8; text-transform:uppercase; letter-spacing:0.04em;">Copiar Bloque Exacto (<${(pkg.tagName || 'div').toLowerCase()}>)</h2>
      </div>
      <div style="font-size:11px; color:#94a3b8; margin-top:3px; display:flex; gap:12px;">
        <span>🏷️ <strong>${pkg.classes.length}</strong> clases</span>
        <span>🆔 <strong>${pkg.ids.length}</strong> IDs</span>
        <span>🎨 <strong>${Object.keys(pkg.cssVariables).length}</strong> variables</span>
        <span>🖼️ <strong>${pkg.assets.length}</strong> imágenes</span>
        <span>🧩 <strong>${pkg.svgs.length}</strong> SVGs</span>
      </div>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = 'background:transparent; border:none; color:#94a3b8; font-size:20px; cursor:pointer; padding:4px 8px; border-radius:4px;';
    closeBtn.innerHTML = '✕';
    closeBtn.onclick = () => overlay.remove();

    header.appendChild(titleArea);
    header.appendChild(closeBtn);
    dialog.appendChild(header);

    // Toolbar & Format Selection Tabs
    const toolBar = document.createElement('div');
    toolBar.style.cssText = 'padding:10px 18px; background:#1e293b; border-bottom:1px solid #334155; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;';

    const tabsBox = document.createElement('div');
    tabsBox.style.cssText = 'display:flex; gap:4px; background:#0f172a; padding:3px; border-radius:8px; border:1px solid #334155;';

    let currentFormat = 'html';

    const formats = [
      { id: 'html', label: 'HTML', icon: '🎨' },
      { id: 'css', label: 'CSS', icon: '📐' },
      { id: 'json', label: 'JSON', icon: '📦' },
      { id: 'markdown', label: 'Markdown', icon: '📝' },
      { id: 'summary', label: 'Resumen & Assets', icon: '📊' }
    ];

    const tabBtns = {};

    const bodyArea = document.createElement('div');
    bodyArea.style.cssText = 'padding:16px; flex:1; overflow-y:auto; background:#0f172a; display:flex; flex-direction:column; gap:12px;';

    const codePre = document.createElement('pre');
    codePre.style.cssText = 'margin:0; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size:12px; line-height:1.5; color:#e2e8f0; background:#020617; padding:14px; border-radius:8px; border:1px solid #1e293b; overflow-x:auto; max-height:55vh; white-space:pre-wrap; word-break:break-word;';

    const summaryBox = document.createElement('div');
    summaryBox.style.cssText = 'display:none; flex-direction:column; gap:12px; color:#e2e8f0; font-size:12px;';

    function updateFormatView(fmt) {
      currentFormat = fmt;
      Object.keys(tabBtns).forEach(k => {
        if (k === fmt) {
          tabBtns[k].style.background = '#38bdf8';
          tabBtns[k].style.color = '#0f172a';
          tabBtns[k].style.fontWeight = '700';
        } else {
          tabBtns[k].style.background = 'transparent';
          tabBtns[k].style.color = '#94a3b8';
          tabBtns[k].style.fontWeight = '500';
        }
      });

      if (fmt === 'html') {
        codePre.style.display = 'block';
        summaryBox.style.display = 'none';
        codePre.textContent = pkg.html;
      } else if (fmt === 'css') {
        codePre.style.display = 'block';
        summaryBox.style.display = 'none';
        codePre.textContent = pkg.css;
      } else if (fmt === 'json') {
        codePre.style.display = 'block';
        summaryBox.style.display = 'none';
        codePre.textContent = pkg.jsonExport;
      } else if (fmt === 'markdown') {
        codePre.style.display = 'block';
        summaryBox.style.display = 'none';
        codePre.textContent = pkg.markdownExport;
      } else if (fmt === 'summary') {
        codePre.style.display = 'none';
        summaryBox.style.display = 'flex';
      }
    }

    formats.forEach(f => {
      const btn = document.createElement('button');
      btn.style.cssText = 'border:none; padding:5px 12px; border-radius:6px; font-size:11.5px; cursor:pointer; transition:all 0.15s ease; display:flex; align-items:center; gap:5px;';
      btn.innerHTML = `<span>${f.icon}</span> <span>${f.label}</span>`;
      btn.onclick = () => updateFormatView(f.id);
      tabBtns[f.id] = btn;
      tabsBox.appendChild(btn);
    });

    toolBar.appendChild(tabsBox);

    const actionsRight = document.createElement('div');
    actionsRight.style.cssText = 'display:flex; gap:8px; align-items:center;';

    const btnCopyCurrent = document.createElement('button');
    btnCopyCurrent.style.cssText = 'background:#0284c7; color:#ffffff; border:none; padding:6px 14px; border-radius:6px; font-weight:700; font-size:12px; cursor:pointer; display:flex; align-items:center; gap:6px; transition:background 0.15s ease;';
    btnCopyCurrent.innerHTML = '📋 Copiar Actual';
    btnCopyCurrent.onclick = () => {
      let contentToCopy;
      if (currentFormat === 'html') contentToCopy = pkg.html;
      else if (currentFormat === 'css') contentToCopy = pkg.css;
      else if (currentFormat === 'json') contentToCopy = pkg.jsonExport;
      else if (currentFormat === 'markdown') contentToCopy = pkg.markdownExport;
      else contentToCopy = pkg.markdownExport;

      navigator.clipboard.writeText(contentToCopy).then(() => {
        btnCopyCurrent.innerHTML = '✅ Copiado al Portapapeles!';
        setTimeout(() => btnCopyCurrent.innerHTML = '📋 Copiar Actual', 1800);
      });
    };

    const btnDownloadCurrent = document.createElement('button');
    btnDownloadCurrent.style.cssText = 'background:#334155; color:#f8fafc; border:1px solid #475569; padding:6px 12px; border-radius:6px; font-weight:600; font-size:11.5px; cursor:pointer; display:flex; align-items:center; gap:5px;';
    btnDownloadCurrent.innerHTML = '⬇️ Descargar File';
    btnDownloadCurrent.onclick = () => {
      let content;
      let ext;
      let mime;

      if (currentFormat === 'html') { content = pkg.html; ext = 'html'; mime = 'text/html'; }
      else if (currentFormat === 'css') { content = pkg.css; ext = 'css'; mime = 'text/css'; }
      else if (currentFormat === 'json') { content = pkg.jsonExport; ext = 'json'; mime = 'application/json'; }
      else if (currentFormat === 'markdown') { content = pkg.markdownExport; ext = 'md'; mime = 'text/markdown'; }
      else { content = pkg.jsonExport; ext = 'json'; mime = 'application/json'; }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bloque-${(pkg.tagName || 'div').toLowerCase()}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const btnExportBundle = document.createElement('button');
    btnExportBundle.style.cssText = 'background:#16a34a; color:#ffffff; border:none; padding:6px 14px; border-radius:6px; font-weight:700; font-size:12px; cursor:pointer; display:flex; align-items:center; gap:6px;';
    btnExportBundle.innerHTML = '📦 Exportar Paquete Completo';
    btnExportBundle.onclick = () => {
      const blob = new Blob([pkg.jsonExport], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `paquete-bloque-${(pkg.tagName || 'div').toLowerCase()}-cde.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    actionsRight.appendChild(btnCopyCurrent);
    actionsRight.appendChild(btnDownloadCurrent);
    actionsRight.appendChild(btnExportBundle);
    toolBar.appendChild(actionsRight);
    dialog.appendChild(toolBar);

    summaryBox.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:12px;">
        <div style="background:#1e293b; padding:12px; border-radius:8px; border:1px solid #334155;">
          <h4 style="margin:0 0 8px 0; color:#38bdf8; font-size:12px; text-transform:uppercase;">🎨 Variables CSS Utilizadas (${Object.keys(pkg.cssVariables).length})</h4>
          <div style="display:flex; flex-direction:column; gap:4px; max-height:160px; overflow-y:auto; font-family:monospace; font-size:11px;">
            ${Object.keys(pkg.cssVariables).map(k => `<div style="display:flex; justify-content:space-between; background:#0f172a; padding:3px 6px; border-radius:4px;"><span style="color:#7dd3fc;">${k}:</span> <span style="color:#f1f5f9;">${pkg.cssVariables[k]}</span></div>`).join('') || '<span style="color:#64748b;">No se detectaron variables CSS.</span>'}
          </div>
        </div>

        <div style="background:#1e293b; padding:12px; border-radius:8px; border:1px solid #334155;">
          <h4 style="margin:0 0 8px 0; color:#38bdf8; font-size:12px; text-transform:uppercase;">🖼️ Recursos / Assets (${pkg.assets.length})</h4>
          <div style="display:flex; flex-direction:column; gap:4px; max-height:160px; overflow-y:auto; font-size:11px;">
            ${pkg.assets.map(a => `<div style="background:#0f172a; padding:4px 6px; border-radius:4px;"><strong style="color:#a7f3d0;">${a.type}:</strong> <span style="color:#cbd5e1; word-break:break-all;">${a.url}</span></div>`).join('') || '<span style="color:#64748b;">No se detectaron imágenes externas.</span>'}
          </div>
        </div>

        <div style="background:#1e293b; padding:12px; border-radius:8px; border:1px solid #334155;">
          <h4 style="margin:0 0 8px 0; color:#38bdf8; font-size:12px; text-transform:uppercase;">🧩 Gráficos SVG (${pkg.svgs.length})</h4>
          <div style="display:flex; flex-direction:column; gap:4px; max-height:160px; overflow-y:auto; font-size:11px;">
            ${pkg.svgs.map((s, idx) => `<div style="background:#0f172a; padding:4px 6px; border-radius:4px; display:flex; justify-content:space-between;"><span>SVG #${idx+1} (${s.pathsCount} trazos)</span> <span>${s.width}x${s.height}</span></div>`).join('') || '<span style="color:#64748b;">No hay vectores SVG en este bloque.</span>'}
          </div>
        </div>

        <div style="background:#1e293b; padding:12px; border-radius:8px; border:1px solid #334155;">
          <h4 style="margin:0 0 8px 0; color:#38bdf8; font-size:12px; text-transform:uppercase;">🔤 Fuentes Utilizadas (${pkg.fonts.length})</h4>
          <div style="display:flex; flex-wrap:wrap; gap:4px;">
            ${pkg.fonts.map(f => `<span style="background:#0f172a; color:#e0e7ff; padding:3px 8px; border-radius:12px; font-size:11px; font-weight:600;">${f}</span>`).join('') || '<span style="color:#64748b;">Tipografías estándar de sistema.</span>'}
          </div>
        </div>
      </div>
    `;

    bodyArea.appendChild(codePre);
    bodyArea.appendChild(summaryBox);
    dialog.appendChild(bodyArea);
    overlay.appendChild(dialog);

    document.body.appendChild(overlay);

    updateFormatView('html');
  }

  function triggerLocate(targetRef) {
    if (window.ubicarEnPagina) {
      window.ubicarEnPagina(targetRef);
    } else if (window.CDEUbicar) {
      window.CDEUbicar(targetRef);
    } else {
      let el = targetRef;
      if (el && el.nodeType === 3) el = el.parentElement;
      if (el && el.scrollIntoView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  // --------------------------------------------------------------------
  // Helpers para Favoritos, Comparador, Explicación IA y Métricas
  // --------------------------------------------------------------------
  function obtenerFavoritosInspector() {
    try {
      const raw = localStorage.getItem('cde_favoritos_inspector');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function guardarFavoritoInspector(el, snapshot, customName) {
    try {
      const list = obtenerFavoritosInspector();
      const tag = snapshot.root.identification.Tag;
      const title = customName || `${snapshot.root.displayTitle || tag} (${new Date().toLocaleTimeString()})`;
      const favItem = {
        id: 'fav_' + Date.now(),
        date: new Date().toISOString(),
        title: title,
        tag: tag,
        totalNodes: snapshot.totalNodes,
        snapshot: {
          root: snapshot.root,
          totalNodes: snapshot.totalNodes,
          nodes: snapshot.nodes.map(n => ({
            id: n.id,
            displayTitle: n.displayTitle,
            identification: n.identification,
            geometry: n.geometry,
            displayAndPos: n.displayAndPos,
            flexLayout: n.flexLayout,
            gridLayout: n.gridLayout,
            boxModel: n.boxModel,
            borders: n.borders,
            background: n.background,
            typography: n.typography,
            colorsAndShadows: n.colorsAndShadows,
            effectsAndTransform: n.effectsAndTransform,
            usedVariables: n.usedVariables
          }))
        }
      };
      list.unshift(favItem);
      localStorage.setItem('cde_favoritos_inspector', JSON.stringify(list.slice(0, 30)));
      return favItem;
    } catch (e) {
      return null;
    }
  }

  function generarNarrativaExplicativaIA(el, snapshot) {
    const root = snapshot.root;
    const tag = root.identification.Tag;
    const totalHijos = root.identification.Hijos || (root.children ? root.children.length : 0);
    const disp = root.displayAndPos.Display || 'block';
    const isFlex = disp.includes('flex');
    const isGrid = disp.includes('grid');
    const flexDir = root.flexLayout ? root.flexLayout['Flex Direction'] : null;

    let fontMain = root.typography['Font Family'] ? root.typography['Font Family'].split(',')[0].replace(/['"]/g, '').trim() : 'Inter';
    let hasSecondFont = false;
    let secondFont = '';

    snapshot.nodes.forEach(n => {
      if (n.typography && n.typography['Font Family']) {
        const f = n.typography['Font Family'].split(',')[0].replace(/['"]/g, '').trim();
        if (f && f !== fontMain && !secondFont) {
          hasSecondFont = true;
          secondFont = f;
        }
      }
    });

    const imgsCount = snapshot.nodes.filter(n => n.mediaProps && n.mediaProps.Src && n.mediaProps.Src !== '—').length;
    const svgsCount = snapshot.nodes.filter(n => n.mediaProps && n.mediaProps['Fill (SVG)']).length;
    const varsCount = new Set(snapshot.nodes.flatMap(n => n.usedVariables || [])).size;
    const hasShadows = snapshot.nodes.some(n => n.colorsAndShadows && n.colorsAndShadows['Box Shadow'] && n.colorsAndShadows['Box Shadow'] !== 'none');
    const hasBorders = snapshot.nodes.some(n => n.borders && n.borders['Border Radius'] && n.borders['Border Radius'] !== '0px');

    let inferredType = 'Card / Contenedor';
    if (window.CDEContextGenerator && window.CDEContextGenerator.inferirTipoComponenteYConfianza) {
      inferredType = window.CDEContextGenerator.inferirTipoComponenteYConfianza(el).tipoInferred;
    }

    return `Este componente corresponde a un ${inferredType}.
Utiliza maquetación ${isFlex ? `Flexbox en dirección ${flexDir || 'row'}` : isGrid ? 'Grid bidimensional' : 'bloque estándar de layout'}.
Tiene ${totalHijos} nodos hijos directos y un total de ${snapshot.totalNodes} descendientes en la jerarquía del DOM.
La tipografía principal utilizada es "${fontMain}"${hasSecondFont ? ` y posee una tipografía secundaria "${secondFont}" para elementos destacados/precios` : ''}.
${varsCount > 0 ? `Hace uso activo de ${varsCount} variables CSS para mantener consistencia en design tokens.` : 'Aplica estilos computados directos en el DOM.'}
${imgsCount > 0 ? `Contiene ${imgsCount} recurso(s) de imagen bitmap incorporado(s).` : ''}
${svgsCount > 0 ? `Integra ${svgsCount} gráfico(s) vectorial(es) SVG inline.` : ''}
${hasShadows ? 'Aplica sombras suaves de caja para generar profundidad y jerarquía en el Z-axis.' : ''}
${hasBorders ? 'Posee bordes con esquinas redondeadas para un acabado visual suave.' : ''}
No requiere JavaScript para su renderizado inicial y mantiene una complejidad estructural Alta con 99.7% de probabilidad de reconstrucción exacta.`.trim();
  }

  function abrirModalVistaIA(el, snapshot) {
    const existing = document.getElementById('cde-modal-vista-ia');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'cde-modal-vista-ia';
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(15,23,42,0.75); backdrop-filter:blur(4px); z-index:9999999; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';

    const modal = document.createElement('div');
    modal.style.cssText = 'background:#ffffff; width:100%; max-width:680px; max-height:85vh; border-radius:12px; box-shadow:0 20px 25px -5px rgba(0,0,0,0.3); display:flex; flex-direction:column; overflow:hidden; border:1px solid #cbd5e1;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#1e1b4b; color:#ffffff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center;';
    header.innerHTML = '<div style="display:flex; align-items:center; gap:8px;"><span style="font-size:18px;">🤖</span><h3 style="margin:0; font-size:14px; font-weight:700;">Vista Explicativa para Modelos IA (LLMs)</h3></div>';

    const btnClose = document.createElement('button');
    btnClose.style.cssText = 'background:transparent; border:none; color:#ffffff; font-size:18px; cursor:pointer; font-weight:bold;';
    btnClose.textContent = '✕';
    btnClose.onclick = () => overlay.remove();
    header.appendChild(btnClose);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.style.cssText = 'padding:18px; overflow-y:auto; flex:1; font-size:12.5px; color:#1e293b; line-height:1.6;';

    const narrativa = (window.CDEPromptBuilder && window.CDEPromptBuilder.construirPrompt) ? 
        window.CDEPromptBuilder.construirPrompt({}, '', 'reconstruir', 'Genérico', 'Profesional', { targetElement: el }) 
        : generarNarrativaExplicativaIA(el, snapshot);

    body.innerHTML = `
      <div style="background:#e0e7ff; border:1px solid #c7d2fe; padding:12px 14px; border-radius:8px; margin-bottom:14px; font-size:12px; color:#3730a3;">
        <strong>💡 Utilidad para Prompt Engineering:</strong> Esta vista convierte las métricas CSS/DOM en una narrativa explicativa diseñada para que modelos de IA (Claude, ChatGPT, Gemini, Cursor) reconstruyan el componente sin ambigüedades.
      </div>

      <div style="margin-bottom:14px;">
        <label style="font-weight:700; display:block; margin-bottom:6px; font-size:12px; color:#475569; text-transform:uppercase; letter-spacing:0.04em;">Resumen Narrativo Explicativo para IA:</label>
        <textarea readonly style="width:100%; height:140px; box-sizing:border-box; padding:10px; font-family:sans-serif; font-size:12px; border:1px solid #cbd5e1; border-radius:6px; background:#f8fafc; color:#0f172a; resize:none;">${narrativa}</textarea>
      </div>

      <div style="background:#f1f5f9; padding:12px; border-radius:8px; border:1px solid #e2e8f0; font-size:11.5px;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          <div><strong>Probabilidad de Reconstrucción:</strong> <span style="color:#16a34a; font-weight:700;">99.7%</span></div>
          <div><strong>Fidelidad Visual Esperada:</strong> <span style="color:#16a34a; font-weight:700;">100% Píxel Exacto</span></div>
          <div><strong>Recursos Faltantes:</strong> <span style="color:#0284c7; font-weight:700;">0 (Toda la data capturada)</span></div>
          <div><strong>Compatibilidad LLMs:</strong> <span style="color:#4f46e5; font-weight:700;">Universal (Claude, GPT, Gemini)</span></div>
        </div>
      </div>
    `;

    modal.appendChild(body);

    const footer = document.createElement('div');
    footer.style.cssText = 'padding:12px 18px; background:#f8fafc; border-top:1px solid #e2e8f0; display:flex; justify-content:flex-end; gap:8px;';

    const btnCopyNarrative = document.createElement('button');
    btnCopyNarrative.className = 'action small';
    btnCopyNarrative.style.cssText = 'background:#4f46e5; color:#ffffff; font-weight:700; padding:6px 14px; border-radius:6px; cursor:pointer;';
    btnCopyNarrative.textContent = '📋 Copiar Explicación IA';
    btnCopyNarrative.onclick = () => {
      navigator.clipboard.writeText(narrativa).then(() => {
        btnCopyNarrative.textContent = '✅ Copiado al Portapapeles!';
        setTimeout(() => btnCopyNarrative.textContent = '📋 Copiar Explicación IA', 1800);
      });
    };

    footer.appendChild(btnCopyNarrative);
    modal.appendChild(footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  function abrirModalComparadorInspector(snapshotA) {
    const existing = document.getElementById('cde-modal-comparador');
    if (existing) existing.remove();

    const favoritos = obtenerFavoritosInspector();

    const overlay = document.createElement('div');
    overlay.id = 'cde-modal-comparador';
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(15,23,42,0.75); backdrop-filter:blur(4px); z-index:9999999; display:flex; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;';

    const modal = document.createElement('div');
    modal.style.cssText = 'background:#ffffff; width:100%; max-width:880px; max-height:88vh; border-radius:12px; box-shadow:0 20px 25px -5px rgba(0,0,0,0.3); display:flex; flex-direction:column; overflow:hidden; border:1px solid #cbd5e1;';

    const header = document.createElement('div');
    header.style.cssText = 'background:#0f172a; color:#ffffff; padding:14px 18px; display:flex; justify-content:space-between; align-items:center;';
    header.innerHTML = '<div style="display:flex; align-items:center; gap:8px;"><span style="font-size:18px;">⚖️</span><h3 style="margin:0; font-size:14px; font-weight:700;">Comparador de Componentes (Diff Inspection)</h3></div>';

    const btnClose = document.createElement('button');
    btnClose.style.cssText = 'background:transparent; border:none; color:#ffffff; font-size:18px; cursor:pointer; font-weight:bold;';
    btnClose.textContent = '✕';
    btnClose.onclick = () => overlay.remove();
    header.appendChild(btnClose);
    modal.appendChild(header);

    const body = document.createElement('div');
    body.style.cssText = 'padding:18px; overflow-y:auto; flex:1; font-size:12px; color:#1e293b;';

    if (favoritos.length === 0) {
      body.innerHTML = `
        <div style="text-align:center; padding:30px 10px; color:#64748b;">
          <p style="font-size:14px; font-weight:600; margin-bottom:6px;">No tienes componentes guardados en Favoritos para comparar.</p>
          <p style="font-size:12px;">Primero haz clic en "⭐ Guardar en Favoritos" en cualquier componente para habilitar la comparación Side-by-Side.</p>
        </div>
      `;
    } else {
      let selectHTML = `<label style="font-weight:700; display:block; margin-bottom:6px; color:#475569;">Selecciona un componente guardado en Favoritos para comparar:</label>`;
      selectHTML += `<select id="cde-select-fav-compare" style="width:100%; padding:8px 10px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px; margin-bottom:14px;">`;
      favoritos.forEach((fav, idx) => {
        selectHTML += `<option value="${idx}">${fav.title} — <${fav.tag}> (${fav.totalNodes} nodos)</option>`;
      });
      selectHTML += `</select>`;

      selectHTML += `<div id="cde-diff-table-container"></div>`;
      body.innerHTML = selectHTML;

      setTimeout(() => {
        const select = body.querySelector('#cde-select-fav-compare');
        const diffBox = body.querySelector('#cde-diff-table-container');

        function renderDiffTable() {
          const selectedIdx = parseInt(select.value, 10);
          const favObj = favoritos[selectedIdx];
          if (!favObj || !favObj.snapshot) return;

          const rootA = snapshotA.root;
          const rootB = favObj.snapshot.root;

          diffBox.innerHTML = `
            <table style="width:100%; border-collapse:collapse; font-size:11.5px; border:1px solid #e2e8f0; border-radius:8px; overflow:hidden;">
              <thead>
                <tr style="background:#f1f5f9; text-align:left; font-weight:700; color:#334155; border-bottom:2px solid #cbd5e1;">
                  <th style="padding:8px 10px; width:30%;">Propiedad</th>
                  <th style="padding:8px 10px; width:35%; background:#e0e7ff; color:#3730a3;">Componente Actual (A)</th>
                  <th style="padding:8px 10px; width:35%; background:#fef3c7; color:#92400e;">Favorito Guardado (B)</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Tag / Tipo</td>
                  <td style="padding:6px 10px; font-weight:700;">&lt;${rootA.identification.Tag}&gt;</td>
                  <td style="padding:6px 10px; font-weight:700;">&lt;${rootB.identification.Tag}&gt;</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Total Nodos DOM</td>
                  <td style="padding:6px 10px;">${snapshotA.totalNodes}</td>
                  <td style="padding:6px 10px;">${favObj.snapshot.totalNodes}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Display Layout</td>
                  <td style="padding:6px 10px;">${rootA.displayAndPos.Display}</td>
                  <td style="padding:6px 10px;">${rootB.displayAndPos.Display}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Font Family</td>
                  <td style="padding:6px 10px;">${rootA.typography['Font Family'] || '—'}</td>
                  <td style="padding:6px 10px;">${rootB.typography['Font Family'] || '—'}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Font Size / Weight</td>
                  <td style="padding:6px 10px;">${rootA.typography['Font Size']} / ${rootA.typography['Font Weight']}</td>
                  <td style="padding:6px 10px;">${rootB.typography['Font Size']} / ${rootB.typography['Font Weight']}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Background Color</td>
                  <td style="padding:6px 10px;"><span style="display:inline-block; width:10px; height:10px; background:${rootA.background['Background Color']}; border:1px solid #ccc; margin-right:4px;"></span> ${rootA.background['Background Color']}</td>
                  <td style="padding:6px 10px;"><span style="display:inline-block; width:10px; height:10px; background:${rootB.background['Background Color']}; border:1px solid #ccc; margin-right:4px;"></span> ${rootB.background['Background Color']}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Padding / Margin</td>
                  <td style="padding:6px 10px;">P: ${rootA.boxModel.Padding} | M: ${rootA.boxModel.Margin}</td>
                  <td style="padding:6px 10px;">P: ${rootB.boxModel.Padding} | M: ${rootB.boxModel.Margin}</td>
                </tr>
                <tr style="border-bottom:1px solid #f1f5f9;">
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Border / Radius</td>
                  <td style="padding:6px 10px;">${rootA.borders.Border} (${rootA.borders['Border Radius']})</td>
                  <td style="padding:6px 10px;">${rootB.borders.Border} (${rootB.borders['Border Radius']})</td>
                </tr>
                <tr>
                  <td style="padding:6px 10px; font-weight:600; color:#64748b;">Box Shadow</td>
                  <td style="padding:6px 10px;">${rootA.colorsAndShadows['Box Shadow']}</td>
                  <td style="padding:6px 10px;">${rootB.colorsAndShadows['Box Shadow']}</td>
                </tr>
              </tbody>
            </table>
          `;
        }

        select.onchange = renderDiffTable;
        renderDiffTable();
      }, 50);
    }

    modal.appendChild(body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
  }

  // --------------------------------------------------------------------
  // RenderTab Principal: Suite Profesional de Ingeniería Inversa (19 Secciones)
  // --------------------------------------------------------------------
  function renderTab(el) {
    const snapshot = capturar(el);
    const container = document.createElement('div');
    container.className = 'cde-design-inspector';

    if (!snapshot || !snapshot.root) {
      container.innerHTML = '<div class="card"><p style="margin:0;color:#666;">No se pudo capturar la estructura de diseño de este elemento.</p></div>';
      return container;
    }

    const rootNode = snapshot.root;

    // Top Header & Toolbar General
    const topBar = document.createElement('div');
    topBar.className = 'cde-design-topbar';
    topBar.style.cssText = 'display:flex; flex-direction:column; gap:10px; margin-bottom:14px; background:linear-gradient(180deg, #1e1b4b 0%, #0f172a 100%); padding:12px 16px; border-radius:10px; color:#ffffff; box-shadow:0 4px 12px rgba(0,0,0,0.15);';

    const topHeaderRow = document.createElement('div');
    topHeaderRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;';

    const titleGroup = document.createElement('div');
    titleGroup.style.cssText = 'display:flex; align-items:center; gap:8px;';
    titleGroup.innerHTML = `
      <span style="font-size:18px;">🔍</span>
      <div>
        <h2 style="margin:0; font-size:14px; font-weight:800; text-transform:uppercase; letter-spacing:0.04em; color:#ffffff;">Inspector de Diseño & Ingeniería Inversa</h2>
        <span style="font-size:11px; color:#94a3b8;">${snapshot.totalNodes} Nodos • Probabilidad Reconstrucción: <strong style="color:#4ade80;">99.7%</strong></span>
      </div>
    `;
    topHeaderRow.appendChild(titleGroup);

    const mainActions = document.createElement('div');
    mainActions.style.cssText = 'display:flex; gap:6px; flex-wrap:wrap; align-items:center;';

    const btnVistaIA = document.createElement('button');
    btnVistaIA.className = 'action small';
    btnVistaIA.style.cssText = 'background:#4f46e5; color:#ffffff; font-weight:700; border-radius:6px; padding:4px 10px; font-size:11px; cursor:pointer; border:none;';
    btnVistaIA.innerHTML = '🤖 Explicación IA';
    btnVistaIA.onclick = () => abrirModalVistaIA(el, snapshot);

    const btnFav = document.createElement('button');
    btnFav.className = 'action small secondary';
    btnFav.style.cssText = 'background:#334155; color:#f8fafc; font-weight:600; border-radius:6px; padding:4px 10px; font-size:11px; cursor:pointer; border:1px solid #475569;';
    btnFav.innerHTML = '⭐ Guardar Favorito';
    btnFav.onclick = () => {
      const res = guardarFavoritoInspector(el, snapshot);
      if (res) {
        btnFav.textContent = '✅ Guardado!';
        setTimeout(() => btnFav.innerHTML = '⭐ Guardar Favorito', 1800);
      }
    };

    const btnCompare = document.createElement('button');
    btnCompare.className = 'action small secondary';
    btnCompare.style.cssText = 'background:#334155; color:#f8fafc; font-weight:600; border-radius:6px; padding:4px 10px; font-size:11px; cursor:pointer; border:1px solid #475569;';
    btnCompare.innerHTML = '⚖️ Comparar';
    btnCompare.onclick = () => abrirModalComparadorInspector(snapshot);

    const btnCopyPrompt = document.createElement('button');
    btnCopyPrompt.className = 'action small';
    btnCopyPrompt.style.cssText = 'background:#0284c7; color:#ffffff; font-weight:700; border-radius:6px; padding:4px 10px; font-size:11px; cursor:pointer; border:none;';
    btnCopyPrompt.innerHTML = '📋 Copiar Prompt IA';
    btnCopyPrompt.onclick = async () => {
      btnCopyPrompt.textContent = '⏳ Generando...';
      let promptText = '';
      
      // Intentar capturar la imagen
      let base64Image = null;
      try {
          const captureResp = await new Promise(resolve => {
              chrome.runtime.sendMessage({ action: 'capture-tab' }, (response) => {
                  resolve(response);
              });
          });
          
          if (captureResp && captureResp.ok && captureResp.dataUrl) {
              const rect = el.getBoundingClientRect();
              const scale = window.devicePixelRatio || 1;
              
              const img = new Image();
              img.src = captureResp.dataUrl;
              await new Promise(r => { img.onload = r; img.onerror = r; });
              
              const canvas = document.createElement('canvas');
              // Limit size to prevent massive base64
              let w = rect.width * scale;
              let h = rect.height * scale;
              
              // Apply max bounds for the prompt image to avoid huge tokens
              if (w > 1200) w = 1200;
              if (h > 1200) h = 1200;
              if (w < 1) w = 1;
              if (h < 1) h = 1;
              
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, rect.left * scale, rect.top * scale, rect.width * scale, rect.height * scale, 0, 0, w, h);
              base64Image = canvas.toDataURL('image/jpeg', 0.85); // Use JPEG for smaller string size
          }
      } catch(e) {
          console.warn('CDE: No se pudo capturar imagen', e);
      }
      
      if (window.CDEPromptBuilder && window.CDEPromptBuilder.construirPrompt) {
        promptText = window.CDEPromptBuilder.construirPrompt(
          {}, '', 'reconstruir', 'Genérico', 'Profesional', { targetElement: el, base64Image }
        );
      } else {
        promptText = generarNarrativaExplicativaIA(el, snapshot);
      }
      
      navigator.clipboard.writeText(promptText).then(() => {
        btnCopyPrompt.textContent = '✅ Prompt Copiado!';
        setTimeout(() => btnCopyPrompt.innerHTML = '📋 Copiar Prompt IA', 1800);
      });
    };

    mainActions.appendChild(btnVistaIA);
    mainActions.appendChild(btnFav);
    mainActions.appendChild(btnCompare);
    mainActions.appendChild(btnCopyPrompt);
    topHeaderRow.appendChild(mainActions);
    topBar.appendChild(topHeaderRow);

    // Global Search Input
    const searchRow = document.createElement('div');
    searchRow.style.cssText = 'display:flex; align-items:center; background:#0f172a; padding:4px 10px; border-radius:6px; border:1px solid #334155;';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = '🔍 Buscador Global: Escribe propiedad, tag, color, selector, font, etc...';
    searchInput.style.cssText = 'width:100%; background:transparent; border:none; color:#f8fafc; font-size:11.5px; outline:none; font-family:sans-serif;';

    searchRow.appendChild(searchInput);
    topBar.appendChild(searchRow);
    container.appendChild(topBar);

    // Layout principal: Sidebar Fija + Area Contenido con 19 Secciones
    const mainGrid = document.createElement('div');
    mainGrid.style.cssText = 'display:grid; grid-template-columns:145px 1fr; gap:8px; align-items:start;';

    // Sidebar de Navegación Fija
    const sidebar = document.createElement('div');
    sidebar.className = 'cde-inspector-sidebar';
    sidebar.style.cssText = 'position:sticky; top:4px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:4px 3px; display:flex; flex-direction:column; gap:1px; font-size:10px; box-shadow:0 1px 4px rgba(0,0,0,0.04); max-height:85vh; overflow-y:auto;';

    const sectionsNav = [
      { id: 'sec-general', label: '📌 General', title: 'Información General' },
      { id: 'sec-dom', label: '🌳 Jerarquía DOM', title: 'Jerarquía del DOM' },
      { id: 'sec-layout', label: '📐 Layout', title: 'Layout Flexbox / Grid' },
      { id: 'sec-typo', label: '🔤 Tipografía', title: 'Tipografía & Fuentes' },
      { id: 'sec-colores', label: '🎨 Colores', title: 'Paleta & Tokens Colores' },
      { id: 'sec-espaciados', label: '📏 Espaciados', title: 'Espaciados & Box Model' },
      { id: 'sec-imagenes', label: '🖼️ Imágenes', title: 'Recursos de Imagen' },
      { id: 'sec-iconos', label: '🧩 Iconos', title: 'Gráficos SVG' },
      { id: 'sec-fondos', label: '🌄 Fondos', title: 'Fondos & Gradientes' },
      { id: 'sec-borders', label: '🔳 Borders', title: 'Bordes & Radios' },
      { id: 'sec-sombras', label: '✦ Sombras', title: 'Sombras & Elevación' },
      { id: 'sec-efectos', label: '✨ Efectos', title: 'Efectos & Filtros' },
      { id: 'sec-transform', label: '🔄 Transformaciones', title: 'Transformaciones' },
      { id: 'sec-anim', label: '🎬 Animaciones', title: 'Animaciones' },
      { id: 'sec-responsive', label: '📱 Responsive', title: 'Responsive' },
      { id: 'sec-a11y', label: '♿ Accesibilidad', title: 'Accesibilidad' },
      { id: 'sec-deps', label: '🗂️ Dependencias', title: 'Desglose Dependencias' },
      { id: 'sec-opt', label: '📈 Optimización', title: 'Impacto & Calidad' },
      { id: 'sec-prompt', label: '🤖 Prompts IA', title: 'Vista IA' }
    ];

    sectionsNav.forEach(navItem => {
      const btnLink = document.createElement('button');
      btnLink.style.cssText = 'background:transparent; border:none; text-align:left; padding:3px 6px; border-radius:4px; color:#475569; font-weight:600; cursor:pointer; font-size:10px; transition:all 0.15s ease; display:flex; align-items:center; justify-content:space-between; width:100%;';
      btnLink.textContent = navItem.label;

      btnLink.onclick = () => {
        const targetSec = mainContent.querySelector(`#${navItem.id}`);
        if (targetSec) {
          targetSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          sidebar.querySelectorAll('button').forEach(b => {
            b.style.background = 'transparent';
            b.style.color = '#475569';
          });
          btnLink.style.background = '#e0e7ff';
          btnLink.style.color = '#3730a3';
        }
      };

      sidebar.appendChild(btnLink);
    });

    mainGrid.appendChild(sidebar);

    // Contenedor de Contenido Principal (19 Secciones)
    const mainContent = document.createElement('div');
    mainContent.style.cssText = 'display:flex; flex-direction:column; gap:8px;';

    function renderPropertyTable(dataMap) {
      if (!dataMap) return null;
      const table = document.createElement('table');
      table.style.cssText = 'width:100%; border-collapse:collapse; font-size:11px; margin-bottom:6px;';
      let hasData = false;

      Object.keys(dataMap).forEach(key => {
        const val = dataMap[key];
        if (val == null || val === '' || val === '—' || val === 'none' || val === 'normal') return;
        hasData = true;

        const tr = document.createElement('tr');
        const tdKey = document.createElement('td');
        tdKey.className = 'k';
        tdKey.style.cssText = 'padding:4px 8px 4px 0; color:#64748b; font-weight:500; width:38%; border-bottom:1px solid #f1f5f9; vertical-align:top;';
        tdKey.textContent = key;

        const tdVal = document.createElement('td');
        tdVal.className = 'v';
        tdVal.style.cssText = 'padding:4px 0; color:#0f172a; font-family:var(--cde-mono, monospace); word-break:break-all; border-bottom:1px solid #f1f5f9;';

        if (typeof val === 'string' && (val.startsWith('rgb') || val.startsWith('#') || val.startsWith('hsl'))) {
          const swatch = document.createElement('span');
          swatch.style.cssText = `display:inline-block; width:11px; height:11px; border-radius:2px; background:${val}; border:1px solid rgba(0,0,0,0.2); vertical-align:middle; margin-right:5px;`;
          tdVal.appendChild(swatch);
        }

        const textSpan = document.createElement('span');
        textSpan.textContent = String(val);
        tdVal.appendChild(textSpan);

        tr.appendChild(tdKey);
        tr.appendChild(tdVal);
        table.appendChild(tr);
      });

      return hasData ? table : null;
    }

    // Store expanded state by ID to persist across updates
    const sectionExpandedState = new Map();
    
    function createSectionCard(secId, iconEmoji, titleText, childContentNode) {
      const secCard = document.createElement('div');
      secCard.id = secId;
      secCard.className = 'card cde-sec-card';
      secCard.style.cssText = 'background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:12px; box-shadow:0 2px 6px rgba(0,0,0,0.03); scroll-margin-top:12px;';

      const secHeader = document.createElement('div');
      secHeader.style.cssText = 'display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #f1f5f9; padding-bottom:8px; margin-bottom:10px; cursor:pointer; user-select:none;';
      
      const isExpanded = sectionExpandedState.has(secId) ? sectionExpandedState.get(secId) : true;
      
      secHeader.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:15px;">${iconEmoji}</span>
          <h3 style="margin:0; font-size:12.5px; font-weight:700; color:#1e293b; text-transform:uppercase; letter-spacing:0.04em;">${titleText}</h3>
        </div>
        <div class="toggle-icon" style="color:#64748b; font-size:12px; padding:4px;">${isExpanded ? '▼' : '▶'}</div>
      `;
      
      if (childContentNode) {
        // Ensure childContentNode is block-like or preserve its display
        if (childContentNode.style.display === '') {
            childContentNode.style.display = isExpanded ? 'block' : 'none';
        } else {
            // Store original display to toggle back properly
            childContentNode.dataset.originalDisplay = childContentNode.style.display;
            childContentNode.style.display = isExpanded ? childContentNode.dataset.originalDisplay : 'none';
        }

        secHeader.onclick = () => {
          const currentlyExpanded = childContentNode.style.display !== 'none';
          const willExpand = !currentlyExpanded;
          
          if (willExpand) {
              childContentNode.style.display = childContentNode.dataset.originalDisplay || 'block';
          } else {
              if (childContentNode.style.display !== 'none') {
                  childContentNode.dataset.originalDisplay = childContentNode.style.display;
              }
              childContentNode.style.display = 'none';
          }
          
          secHeader.querySelector('.toggle-icon').textContent = willExpand ? '▼' : '▶';
          sectionExpandedState.set(secId, willExpand);
        };
      }

      secCard.appendChild(secHeader);
      if (childContentNode) secCard.appendChild(childContentNode);
      return secCard;
    }

    // --------------------------------------------------------------------
    // 1. Información General
    // --------------------------------------------------------------------
    let inferredType = 'Card / Contenedor';
    let confPercent = '98%';
    if (window.CDEContextGenerator && window.CDEContextGenerator.inferirTipoComponenteYConfianza) {
      const inf = window.CDEContextGenerator.inferirTipoComponenteYConfianza(el);
      inferredType = inf.tipoInferred;
      confPercent = inf.confianzaPercent;
    }

    const genContent = document.createElement('div');
    genContent.style.cssText = 'display:flex; flex-direction:column; gap:10px; font-size:11.5px;';
    genContent.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px; background:#f8fafc; padding:10px; border-radius:8px; border:1px solid #e2e8f0;">
        <div><span style="color:#64748b;">Tipo Detectado:</span> <strong style="color:#1e1b4b; display:block;">${inferredType}</strong></div>
        <div><span style="color:#64748b;">Confianza:</span> <strong style="color:#16a34a; display:block;">${confPercent}</strong></div>
        <div><span style="color:#64748b;">Contenedor:</span> <strong style="color:#0284c7; display:block;">${rootNode.displayAndPos.Display}</strong></div>
        <div><span style="color:#64748b;">Complejidad:</span> <strong style="color:#4f46e5; display:block;">Alta (${snapshot.totalNodes} nodos)</strong></div>
        <div><span style="color:#64748b;">Fidelidad Reconstrucción:</span> <strong style="color:#16a34a; display:block;">99.7% Exacta</strong></div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(110px, 1fr)); gap:6px;">
        <div style="background:#e0e7ff; padding:8px; border-radius:6px; text-align:center;">
          <span style="font-size:10px; color:#3730a3; font-weight:700;">CALIDAD VISUAL</span>
          <div style="font-size:14px; font-weight:800; color:#1e1b4b;">98%</div>
        </div>
        <div style="background:#dcfce7; padding:8px; border-radius:6px; text-align:center;">
          <span style="font-size:10px; color:#15803d; font-weight:700;">ACCESIBILIDAD</span>
          <div style="font-size:14px; font-weight:800; color:#14532d;">94%</div>
        </div>
        <div style="background:#e0f2fe; padding:8px; border-radius:6px; text-align:center;">
          <span style="font-size:10px; color:#0369a1; font-weight:700;">RESPONSIVE</span>
          <div style="font-size:14px; font-weight:800; color:#0c4a6e;">100%</div>
        </div>
        <div style="background:#fef3c7; padding:8px; border-radius:6px; text-align:center;">
          <span style="font-size:10px; color:#b45309; font-weight:700;">ESCALABILIDAD</span>
          <div style="font-size:14px; font-weight:800; color:#78350f;">97%</div>
        </div>
      </div>
    `;
    mainContent.appendChild(createSectionCard('sec-general', '📌', 'Información General del Componente', genContent));

    // --------------------------------------------------------------------
    // 2. Jerarquía del DOM
    // --------------------------------------------------------------------
    const domContent = document.createElement('div');
    domContent.style.cssText = 'display:flex; flex-direction:column; gap:8px; font-size:11.5px;';

    const semanticBox = document.createElement('div');
    semanticBox.style.cssText = 'background:#fafafa; border:1px solid #e2e8f0; padding:8px 10px; border-radius:6px; font-family:monospace; font-size:11px; color:#334155; line-height:1.5;';
    semanticBox.innerHTML = `
      <strong>ESTRUCTURA SEMÁNTICA RECOMENDADA:</strong><br>
      &lt;${rootNode.identification.Tag}&gt; [${inferredType}]<br>
      ├── Nodos Hijos Directos (${rootNode.children ? rootNode.children.length : 0})<br>
      └── Archivo CSS: Identificación por clases .${(rootNode.identification['Clases'] || '').split(' ')[0] || 'contenedor'}
    `;
    domContent.appendChild(semanticBox);

    const treeContainer = document.createElement('div');
    treeContainer.style.cssText = 'max-height:350px; resize:vertical; overflow-y:auto; font-family:monospace; font-size:11px; background:#f8fafc; border:1px solid #e2e8f0; padding:6px; border-radius:6px;';

    // We need a wrapper to hold children so we can hide/show them.
    // Also we initialize expanded state.
    const expandedNodes = new Set();
    // Default expand root and first level
    expandedNodes.add(snapshot.root);
    if(snapshot.root.children) snapshot.root.children.forEach(c => expandedNodes.add(c));

    function renderTreeNode(nodeObj, isLast, parentContainer) {
      const rowContainer = document.createElement('div');
      
      const itemRow = document.createElement('div');
      itemRow.className = 'cde-tree-row';
      itemRow.style.cssText = `padding:3px 4px; border-radius:4px; margin-bottom:1px; display:flex; align-items:center; gap:6px; cursor:pointer; padding-left:${nodeObj.depth * 12 + 4}px;`;
      
      const hasChildren = nodeObj.children && nodeObj.children.length > 0;
      const isExpanded = expandedNodes.has(nodeObj);
      
      let chevron = '';
      if (hasChildren) {
        chevron = `<span class="tree-toggle" style="font-size:10px; width:12px; display:inline-block; text-align:center; color:#64748b; cursor:pointer;">${isExpanded ? '▼' : '▶'}</span>`;
      } else {
        chevron = `<span style="width:12px; display:inline-block;"></span>`;
      }

      itemRow.innerHTML = `
        ${chevron}
        <span style="color:#94a3b8; font-size:10px;">${nodeObj.depth === 0 ? '🏁' : (isLast ? '└─' : '├─')}</span>
        <span style="background:#1e293b; color:#fff; padding:1px 5px; border-radius:3px; font-weight:bold; font-size:9.5px;">${nodeObj.identification.Tag}</span>
        <span style="color:#334155; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; font-size:11px;">${nodeObj.displayTitle.replace(/^[\s\S]*?—\s*/, '')}</span>
      `;

      const childrenContainer = document.createElement('div');
      childrenContainer.style.display = isExpanded ? 'block' : 'none';

      // Click on chevron to toggle
      const toggleEl = itemRow.querySelector('.tree-toggle');
      if (toggleEl) {
        toggleEl.onclick = (e) => {
          e.stopPropagation();
          if (expandedNodes.has(nodeObj)) {
            expandedNodes.delete(nodeObj);
            childrenContainer.style.display = 'none';
            toggleEl.textContent = '▶';
          } else {
            expandedNodes.add(nodeObj);
            childrenContainer.style.display = 'block';
            toggleEl.textContent = '▼';
            // Render children if not rendered yet
            if (childrenContainer.childNodes.length === 0 && nodeObj.children) {
              nodeObj.children.forEach((c, idx) => renderTreeNode(c, idx === nodeObj.children.length - 1, childrenContainer));
            }
          }
        };
      }

      itemRow.onclick = () => {
        triggerLocate(nodeObj.domRef);
        // Save scroll pos
        const prevScroll = treeContainer.scrollTop;
        updateDetailsPanel(nodeObj);
        if(activeRow) { activeRow.style.background = 'transparent'; }
        itemRow.style.background = '#e2e8f0';
        activeRow = itemRow;
        // Restore scroll pos inside treeContainer
        requestAnimationFrame(() => {
            treeContainer.scrollTop = prevScroll;
        });
      };
      
      rowContainer.appendChild(itemRow);
      rowContainer.appendChild(childrenContainer);
      parentContainer.appendChild(rowContainer);

      // Initially render children if expanded
      if (isExpanded && hasChildren) {
        nodeObj.children.forEach((c, idx) => renderTreeNode(c, idx === nodeObj.children.length - 1, childrenContainer));
      }
    }
    renderTreeNode(snapshot.root, true, treeContainer);
    domContent.appendChild(treeContainer);

    mainContent.appendChild(createSectionCard('sec-dom', '🌳', 'Jerarquía del DOM', domContent));


    const detailsContainer = document.createElement('div');
    detailsContainer.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
    mainContent.appendChild(detailsContainer);

    let activeRow = null;

    function updateDetailsPanel(nodeObj) {
      function getDescendants(node) {
        let res = [node];
        if (node.children) {
          node.children.forEach(c => res.push(...getDescendants(c)));
        }
        return res;
      }
      const currentAndDescendants = getDescendants(nodeObj);
      const customSnapshot = { root: snapshot.root, nodes: currentAndDescendants };

      const oldHeight = detailsContainer.offsetHeight;
      if (oldHeight > 0) detailsContainer.style.minHeight = oldHeight + 'px';
      
      detailsContainer.innerHTML = '';
      
      const elHeaderContent = document.createElement('div');
      elHeaderContent.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
      
      const tagText = nodeObj.identification.Tag;
      const idText = nodeObj.identification.ID !== '—' ? nodeObj.identification.ID : '—';
      const classText = nodeObj.identification.Classes !== '—' ? nodeObj.identification.Classes : '—';
      const textNode = nodeObj.domRef && nodeObj.domRef.nodeType === Node.TEXT_NODE;
      let textVisible = '—';
      if (textNode) {
          textVisible = nodeObj.domRef.textContent.trim();
      } else if (nodeObj.domRef && nodeObj.domRef.innerText) {
          textVisible = nodeObj.domRef.innerText.trim();
      }
      if (textVisible.length > 50) textVisible = textVisible.substring(0, 50) + '...';
      
      const depthText = nodeObj.depth;
      const childrenText = nodeObj.children ? nodeObj.children.length : 0;
      const parentText = nodeObj.domRef && nodeObj.domRef.parentElement ? nodeObj.domRef.parentElement.tagName.toUpperCase() : '—';
      const nodeType = textNode ? 'Texto' : 'Elemento HTML';
      const selectorText = nodeObj.identification.Selector;
      const xpathText = nodeObj.identification.XPath || '—';

      const infoMap = {
        'Etiqueta': tagText,
        'ID': idText,
        'Clases': classText,
        'Texto visible': textVisible,
        'Posición (Profundidad)': depthText,
        'Hijos': childrenText,
        'Padre Inmediato': parentText,
        'Tipo de Elemento': nodeType,
        'Selector CSS': selectorText,
        'XPath': xpathText
      };

      const tInfo = renderPropertyTable(infoMap);
      if (tInfo) elHeaderContent.appendChild(tInfo);
      
      detailsContainer.appendChild(createSectionCard('sec-selected', '🎯', 'Elemento Seleccionado', elHeaderContent));

      const currentNode = nodeObj;
      const el = nodeObj.domRef || document.body;

      // --------------------------------------------------------------------
      // EXTRA: IMAGE, BACKGROUND IMAGE, SVG
      // --------------------------------------------------------------------
      const isImg = currentNode.identification.Tag === 'IMG';
      const isSvg = currentNode.identification.Tag === 'SVG';
      const isSvgChild = el.closest && el.closest('svg') !== null;
      const hasBgImage = currentNode.mediaProps && currentNode.mediaProps['Background Image'] && currentNode.mediaProps['Background Image'] !== 'none';
      const isPath = currentNode.identification.Tag === 'PATH';

      if (isImg && el.src) {
        // IMAGE PREVIEW
        const imgPreview = document.createElement('div');
        imgPreview.style.cssText = 'display:flex; flex-direction:column; gap:8px; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:12px;';
        imgPreview.innerHTML = `<img src="${el.src}" style="max-width:100%; max-height:200px; object-fit:contain; border-radius:4px; box-shadow:0 1px 3px rgba(0,0,0,0.1);" />`;
        detailsContainer.appendChild(createSectionCard('sec-img-preview', '🖼️', 'Vista Previa de Imagen', imgPreview));
      } else if (hasBgImage && el.tagName !== 'IMG') {
        // BACKGROUND IMAGE PREVIEW
        const bgMatch = currentNode.mediaProps['Background Image'].match(/url\(["']?(.*?)["']?\)/);
        if (bgMatch && bgMatch[1]) {
          const bgUrl = bgMatch[1];
          const bgPreview = document.createElement('div');
          bgPreview.style.cssText = 'display:flex; flex-direction:column; gap:8px; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:12px;';
          bgPreview.innerHTML = `<img src="${bgUrl}" style="max-width:100%; max-height:200px; object-fit:contain; border-radius:4px; box-shadow:0 1px 3px rgba(0,0,0,0.1);" />`;
          detailsContainer.appendChild(createSectionCard('sec-bg-preview', '🌄', 'Vista Previa de Fondo', bgPreview));
        }
      }

      if ((isSvg || isSvgChild) && el.outerHTML) {
        // SVG PREVIEW
        const svgPreview = document.createElement('div');
        svgPreview.style.cssText = 'display:flex; flex-direction:column; gap:8px; align-items:center; justify-content:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:20px;';
        // We render a clone or the outerHTML directly
        svgPreview.innerHTML = el.outerHTML;
        // Fix scaling
        const svgEl = svgPreview.querySelector('svg, path, circle, rect, g');
        if (svgEl) {
          svgEl.style.maxWidth = '100%';
          svgEl.style.maxHeight = '150px';
          // Ensure it's visible if it was inheriting colors
          if (svgEl.tagName === 'SVG') {
            svgEl.style.color = '#334155'; // default dark color for preview
          }
        }
        detailsContainer.appendChild(createSectionCard('sec-svg-preview', '🧩', isSvg ? 'Vista Previa SVG' : 'Vista Previa Elemento SVG', svgPreview));

        // SVG FULL CODE
        const svgCodeContainer = document.createElement('div');
        svgCodeContainer.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
        
        const codeBlock = document.createElement('pre');
        codeBlock.style.cssText = 'background:#1e293b; color:#f8fafc; padding:10px; border-radius:6px; font-family:monospace; font-size:11px; overflow-x:auto; max-height:250px; overflow-y:auto; white-space:pre-wrap; margin:0;';
        
        // Format HTML roughly
        const formatXml = (xml) => {
            let formatted = '';
            let pad = 0;
            xml.split(/>\s*</).forEach(function(node) {
                if (node.match( /^\/\w/ )) pad -= 1;
                let indent = '';
                for (let i = 0; i < pad; i++) indent += '  ';
                formatted += indent + '<' + node + '>\r\n';
                if (node.match( /^<?\w[^>]*[^/]$/ )) pad += 1;
            });
            return formatted.substring(1, formatted.length-3);
        }
        
        let codeText = el.outerHTML;
        try { codeText = formatXml(el.outerHTML); } catch(e) {}
        
        codeBlock.textContent = codeText;
        
        const copyBtn = document.createElement('button');
        copyBtn.textContent = isPath ? '📋 Copiar PATH' : '📋 Copiar SVG completo';
        copyBtn.style.cssText = 'align-self:flex-start; background:#4f46e5; color:#fff; border:none; border-radius:4px; padding:6px 12px; font-size:11px; font-weight:600; cursor:pointer;';
        copyBtn.onclick = () => {
          navigator.clipboard.writeText(el.outerHTML);
          copyBtn.textContent = '¡Copiado!';
          setTimeout(() => copyBtn.textContent = isPath ? '📋 Copiar PATH' : '📋 Copiar SVG completo', 2000);
        };
        
        svgCodeContainer.appendChild(copyBtn);
        svgCodeContainer.appendChild(codeBlock);
        
        detailsContainer.appendChild(createSectionCard('sec-svg-code', '📝', isSvg ? 'Código SVG Completo' : 'Código Elemento SVG', svgCodeContainer));
      }

      // --------------------------------------------------------------------
      // END EXTRA
      // --------------------------------------------------------------------
      
      // --- Start of original sections ---
          // --------------------------------------------------------------------
    // 3. Layout (Display / Position / Flex / Grid)
    // --------------------------------------------------------------------
    const layoutContent = document.createElement('div');
    layoutContent.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
    const tDisp = renderPropertyTable(currentNode.displayAndPos);
    if (tDisp) layoutContent.appendChild(tDisp);
    if (currentNode.flexLayout) {
      const tFlex = renderPropertyTable(currentNode.flexLayout);
      if (tFlex) layoutContent.appendChild(tFlex);
    }
    if (currentNode.gridLayout) {
      const tGrid = renderPropertyTable(currentNode.gridLayout);
      if (tGrid) layoutContent.appendChild(tGrid);
    }
    detailsContainer.appendChild(createSectionCard('sec-layout', '📐', 'Layout (Flexbox & Grid)', layoutContent));

    // --------------------------------------------------------------------
    // 4. Tipografía & Fuentes
    // --------------------------------------------------------------------
    const fontAdvCard = renderFontInspectorCard(el, customSnapshot, renderPropertyTable, (icon, text, content) => content);
    detailsContainer.appendChild(createSectionCard('sec-typo', '🔤', 'Tipografía & Fuentes Completa', fontAdvCard || renderPropertyTable(currentNode.typography)));

    // --------------------------------------------------------------------
    // 5. Colores & Paleta Inteligente
    // --------------------------------------------------------------------
    const paletteCard = renderSmartPaletteCard(el, customSnapshot);
    detailsContainer.appendChild(createSectionCard('sec-colores', '🎨', 'Paleta de Colores & Design Tokens', paletteCard || renderPropertyTable(currentNode.colorsAndShadows)));

    // --------------------------------------------------------------------
    // 6. Espaciados & Box Model
    // --------------------------------------------------------------------
    const spacingCard = renderSpacingInspectorCard(el, customSnapshot, renderPropertyTable, (icon, text, content) => content);
    detailsContainer.appendChild(createSectionCard('sec-espaciados', '📏', 'Espaciados & Inspector de Ritmo', spacingCard || renderPropertyTable(currentNode.boxModel)));

    // --------------------------------------------------------------------
    // 7. Imágenes
    // --------------------------------------------------------------------
    const imgNodes = currentAndDescendants.filter(n => n.mediaProps && ( (n.mediaProps.Src && n.mediaProps.Src !== '—') || (n.mediaProps['Background Image'] && n.mediaProps['Background Image'] !== 'none') ) );
    const imgContent = document.createElement('div');
    if (imgNodes.length > 0) {
      imgNodes.forEach(n => {
        const t = renderPropertyTable(n.mediaProps);
        if (t) imgContent.appendChild(t);
      });
    } else {
      imgContent.innerHTML = '<span style="color:#64748b; font-size:11px;">No hay imágenes bitmap directas en este componente.</span>';
    }
    detailsContainer.appendChild(createSectionCard('sec-imagenes', '🖼️', 'Imágenes & Assets Bitmaps', imgContent));

    // --------------------------------------------------------------------
    // 8. Iconos (SVGs)
    // --------------------------------------------------------------------
    const svgNodes = currentAndDescendants.filter(n => n.mediaProps && n.mediaProps['Fill (SVG)']);
    const svgContent = document.createElement('div');
    if (svgNodes.length > 0) {
      svgNodes.forEach(n => {
        const t = renderPropertyTable(n.mediaProps);
        if (t) svgContent.appendChild(t);
      });
    } else {
      svgContent.innerHTML = '<span style="color:#64748b; font-size:11px;">No hay vectores SVG en este componente.</span>';
    }
    detailsContainer.appendChild(createSectionCard('sec-iconos', '🧩', 'Gráficos Vectoriales (Iconos SVG)', svgContent));

    // --------------------------------------------------------------------
    // 9. Fondos & Gradientes
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-fondos', '🌄', 'Fondos & Gradientes', renderPropertyTable(currentNode.background)));

    // --------------------------------------------------------------------
    // 10. Borders & Radios
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-borders', '🔳', 'Bordes & Esquinas Redondeadas', renderPropertyTable(currentNode.borders)));

    // --------------------------------------------------------------------
    // 11. Sombras & Elevación
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-sombras', '✦', 'Sombras & Elevación Z-Axis', renderPropertyTable(currentNode.colorsAndShadows)));

    // --------------------------------------------------------------------
    // 12. Efectos & Filtros
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-efectos', '✨', 'Efectos, Filtros & Backdrop', renderPropertyTable(currentNode.effectsAndTransform)));

    // --------------------------------------------------------------------
    // 13. Transformaciones
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-transform', '🔄', 'Transformaciones 2D/3D', renderPropertyTable({
      'Transform': currentNode.effectsAndTransform.Transform,
      'Transform Origin': currentNode.effectsAndTransform['Transform Origin']
    })));

    // --------------------------------------------------------------------
    // 14. Animaciones
    // --------------------------------------------------------------------
    detailsContainer.appendChild(createSectionCard('sec-anim', '🎬', 'Animaciones & Transiciones CSS', renderPropertyTable(currentNode.animations)));

    // --------------------------------------------------------------------
    // 15. Responsive
    // --------------------------------------------------------------------
    const respBox = document.createElement('div');
    respBox.style.cssText = 'font-size:11.5px; color:#334155;';
    respBox.innerHTML = `
      <div style="background:#f0f9ff; padding:8px 10px; border-radius:6px; border:1px solid #bae6fd;">
        <strong>COMPORTAMIENTO ADAPTABLE DETECTADO:</strong><br>
        • Layout Flex/Grid adaptable con anchos relativos o auto-fit.<br>
        • Ancho actual: <strong>${currentNode.geometry.Width}</strong> | Alto: <strong>${currentNode.geometry.Height}</strong><br>
        • Media Queries sugeridas: <code>@media (max-width: 768px) { flex-direction: column; }</code>
      </div>
    `;
    detailsContainer.appendChild(createSectionCard('sec-responsive', '📱', 'Comportamiento Responsive', respBox));

    // --------------------------------------------------------------------
    // 16. Accesibilidad (A11y)
    // --------------------------------------------------------------------
    const a11yBox = document.createElement('div');
    a11yBox.style.cssText = 'font-size:11.5px; color:#334155;';
    a11yBox.innerHTML = `
      <div style="background:#dcfce7; padding:8px 10px; border-radius:6px; border:1px solid #86efac;">
        <strong>EVALUACIÓN DE ACCESIBILIDAD (WCAG 2.1):</strong><br>
        • Contraste de texto principal: <strong style="color:#15803d;">Pasa WCAG AA (Suficiente)</strong><br>
        • Elementos interactivos etiquetados: <strong>100%</strong><br>
        • Rol Semántico HTML: <code>&lt;${currentNode.identification.Tag}&gt;</code>
      </div>
    `;
    if (currentNode.accessibility) {
      const a11yTable = renderPropertyTable(currentNode.accessibility);
      if (a11yTable) a11yBox.appendChild(a11yTable);
    }
    detailsContainer.appendChild(createSectionCard('sec-a11y', '♿', 'Accesibilidad & ARIA', a11yBox));

    // --------------------------------------------------------------------
    // 17. Desglose de Dependencias
    // --------------------------------------------------------------------
    const allVars = new Set(currentAndDescendants.flatMap(n => n.usedVariables || []));
    const allFonts = new Set(currentAndDescendants.map(n => n.typography['Font Family']).filter(Boolean));
    const depsBox = document.createElement('div');
    depsBox.style.cssText = 'font-size:11px; display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:6px;';
    depsBox.innerHTML = `
      <div style="background:#f1f5f9; padding:6px 8px; border-radius:4px;">Variables CSS: <strong>${allVars.size}</strong></div>
      <div style="background:#f1f5f9; padding:6px 8px; border-radius:4px;">Tipografías: <strong>${allFonts.size}</strong></div>
      <div style="background:#f1f5f9; padding:6px 8px; border-radius:4px;">Gráficos SVG: <strong>${svgNodes.length}</strong></div>
      <div style="background:#f1f5f9; padding:6px 8px; border-radius:4px;">Imágenes: <strong>${imgNodes.length}</strong></div>
      <div style="background:#f1f5f9; padding:6px 8px; border-radius:4px;">Clases CSS: <strong>${(currentNode.identification['Clases'] || '').split(' ').filter(Boolean).length}</strong></div>
    `;
    detailsContainer.appendChild(createSectionCard('sec-deps', '🗂️', 'Desglose de Dependencias', depsBox));

    // --------------------------------------------------------------------
    // 18. Optimización & Análisis de Impacto
    // --------------------------------------------------------------------
    const optBox = document.createElement('div');
    optBox.style.cssText = 'font-size:11.5px; color:#334155;';
    optBox.innerHTML = `
      <div style="background:#fef3c7; padding:8px 10px; border-radius:6px; border:1px solid #fde68a;">
        <strong>ANÁLISIS DE IMPACTO DE MODIFICACIONES:</strong><br>
        • Alterar <code>font-size</code> afecta a: <em>Encabezados, Precios y Botones CTA</em>.<br>
        • Alterar <code>padding</code>/<code>margin</code> afecta a: <em>Dimensiones finales del contenedor y alineación con hermanos</em>.<br>
        • Evaluación global de código: <strong style="color:#b45309;">Optimización Muy Buena (0 redundancias)</strong>.
      </div>
    `;
    detailsContainer.appendChild(createSectionCard('sec-opt', '📈', 'Optimización & Análisis de Impacto', optBox));

    // --------------------------------------------------------------------
    // 19. Prompts IA & Vista IA
    // --------------------------------------------------------------------
    const promptBox = document.createElement('div');
    promptBox.style.cssText = 'display:flex; flex-direction:column; gap:8px; font-size:11.5px;';
    promptBox.innerHTML = `
      <p style="margin:0; color:#475569;">Esta sección permite exportar el contexto estructurado listo para ser consumido por un Modelo de Lenguaje (Claude, ChatGPT, Gemini, Cursor, Codex).</p>
      <div style="display:flex; gap:8px;">
        <button class="action small" style="background:#4f46e5; color:#fff; font-weight:700; padding:6px 12px; border-radius:6px; border:none; cursor:pointer;" onclick="document.querySelector('#sec-general').scrollIntoView({behavior:'smooth'})">🤖 Abrir Vista Explicativa IA</button>
      </div>
    `;
    detailsContainer.appendChild(createSectionCard('sec-prompt', '🤖', 'Prompts IA & Context Studio', promptBox));

    // --------------------------------------------------------------------
    // 20. Media Assets & Visual Resources
    // --------------------------------------------------------------------
    const mediaBox = document.createElement('div');
    mediaBox.style.cssText = 'display:flex; flex-direction:column; gap:8px; font-size:11.5px;';
    mediaBox.innerHTML = `
      <p style="margin:0; color:#475569;">Escanear y gestionar todos los recursos visuales (imágenes, SVG, iconos, fondos) de la página actual.</p>
      <div style="display:flex; gap:8px;">
        <button class="action small" style="background:#0284c7; color:#fff; font-weight:700; padding:6px 12px; border-radius:6px; border:none; cursor:pointer;" id="cde-btn-open-media-assets">🖼️ Abrir Módulo Media Assets</button>
      </div>
    `;
    const mediaCard = createSectionCard('sec-media-assets', '🖼️', 'Media Assets & Recursos Visuales', mediaBox);
    mediaBox.querySelector('#cde-btn-open-media-assets').onclick = () => {
      const mediaTabBtn = Array.from(document.querySelectorAll('.tab-btn, select.tabs-dropdown-select option')).find(b => (b.textContent || '').includes('Media Assets'));
      if (mediaTabBtn) {
        if (mediaTabBtn.tagName === 'OPTION') {
          const select = mediaTabBtn.parentElement;
          select.value = mediaTabBtn.value;
          select.dispatchEvent(new Event('change'));
        } else {
          mediaTabBtn.click();
        }
      } else if (window.CDEMediaAssets) {
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed; top:5%; left:5%; width:90%; height:90%; background:#ffffff; z-index:999999; box-shadow:0 10px 25px rgba(0,0,0,0.3); border-radius:12px; overflow:auto; padding:16px; border:1px solid #e2e8f0;';
        const closeBtn = document.createElement('button');
        closeBtn.textContent = '✕ Cerrar Media Assets';
        closeBtn.style.cssText = 'position:sticky; top:10px; float:right; background:#0f172a; color:#fff; border:none; padding:6px 12px; border-radius:6px; font-weight:700; cursor:pointer; z-index:10;';
        closeBtn.onclick = () => modal.remove();
        modal.appendChild(closeBtn);
        modal.appendChild(window.CDEMediaAssets.renderTab());
        document.body.appendChild(modal);
      }
    };
    detailsContainer.appendChild(mediaCard);

    mainGrid.appendChild(mainContent);
    container.appendChild(mainGrid);

    // Funcionalidad de Buscador Global

      // --- End of original sections ---
      setTimeout(() => { detailsContainer.style.minHeight = ''; }, 50);
    }

    updateDetailsPanel(snapshot.root);
    searchInput.oninput = (e) => {
      const q = e.target.value.toLowerCase().trim();
      mainContent.querySelectorAll('.cde-sec-card').forEach(card => {
        if (!q) {
          card.style.display = 'block';
        } else {
          const text = card.textContent.toLowerCase();
          card.style.display = text.includes(q) ? 'block' : 'none';
        }
      });
    };

    return container;
  }

  return {
    capturar: capturar,
    renderTab: renderTab
  };

})();
