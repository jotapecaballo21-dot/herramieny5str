const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regex = /function construirPrompt\([\s\S]*?return aplicarFormatoIA\(promptEstructurado, iaModelo, precision\);\s*}/;

if (!regex.test(code)) {
    console.error("Could not find construirPrompt!");
    process.exit(1);
}

const replacement = `function construirPrompt(opciones, contexto, intencion = 'reconstruir', iaModelo = 'Genérico', nivelDetalle = 'Profesional', extraParams = {}) {
    const rootEl = extraParams.targetElement || (typeof document !== 'undefined' ? document.body : null);
    
    const precision = extraParams.precisionLevel || nivelDetalle || 'Profesional';
    const fidelity = extraParams.fidelityLevel || 'Pixel Perfect';
    const explanation = extraParams.explanationLevel || 'Solo ejecutar';
    const risk = extraParams.riskLevel || 'No modificar nada fuera del bloque';
    
    let instruccionText = OBJETIVOS[intencion]?.prompt || ACCIONES[intencion] || intencion || 'Reconstruir bloque con fidelidad 1:1.';

    const svgList = [];
    const imagesList = [];
    const containers = [];
    
    // Using objects instead of sets to prevent duplicates based on selector/property
    const typography = {};
    const colors = {};
    const backgrounds = {};
    const shadows = {};
    const borders = {};
    const transforms = {};
    const animations = {};
    const pseudoStates = []; 
    const responsiveRules = new Set();
    const spacings = {};
    
    let domHierarchy = '';
    
    let rootSelector = '[NO DETECTADO]';
    let rootTag = '[NO DETECTADO]';
    let rootId = '[NO DETECTADO]';
    let rootClasses = '[NO DETECTADO]';
    let rootHTML = '[NO DETECTADO]';

    // Viewport context
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    let currentBreakpoint = 'Mobile';
    if (viewportWidth >= 1024) currentBreakpoint = 'Desktop';
    else if (viewportWidth >= 768) currentBreakpoint = 'Tablet';

    let stats = {
        ruidoEliminado: 0,
        datosVerificados: 0,
        datosInferidos: 0,
        recursos: 0,
        svgs: 0,
        imagenes: 0,
        eventosRelevantes: 0
    };
    
    let nodosOriginales = 0;
    let nodosIncluidos = 0;

    const isToolElement = (el) => {
        if (!el) return false;
        if (el.id && typeof el.id === 'string' && el.id.startsWith('cde-')) return true;
        if (el.className && typeof el.className === 'string') {
            const classes = el.className.split(/\\s+/);
            return classes.some(c => c.startsWith('cde-'));
        }
        return false;
    };

    if (rootEl && !isToolElement(rootEl)) {
        rootTag = rootEl.tagName || '[NO DETECTADO]';
        rootId = rootEl.id ? \`#\${rootEl.id}\` : '[NO DETECTADO]';
        rootClasses = rootEl.className && typeof rootEl.className === 'string' ? \`.\${rootEl.className.trim().split(/\\s+/).join('.')}\` : '[NO DETECTADO]';
        rootSelector = \`\${rootTag.toLowerCase()}\${rootId !== '[NO DETECTADO]' ? rootId : ''}\${rootClasses !== '[NO DETECTADO]' ? rootClasses : ''}\`;
        
        const allElsRaw = [rootEl, ...rootEl.querySelectorAll('*')];
        nodosOriginales = allElsRaw.length;

        try { 
            const clone = rootEl.cloneNode(true);
            const toolNodes = clone.querySelectorAll('[id^="cde-"], [class*=" cde-"], [class^="cde-"]');
            stats.ruidoEliminado += toolNodes.length;
            toolNodes.forEach(n => n.remove());
            rootHTML = clone.outerHTML; 
        } catch(e){}

        const buildHierarchy = (el, depth = 0) => {
            if (!el || !el.tagName || isToolElement(el)) return '';
            let indent = '  '.repeat(depth);
            let tag = el.tagName.toLowerCase();
            let classes = el.className && typeof el.className === 'string' ? el.className.trim().replace(/\\s+/g, '.') : '';
            let id = el.id ? '#' + el.id : '';
            let str = \`\${indent}\${tag}\${id}\${classes ? '.' + classes : ''}\\n\`;
            Array.from(el.children).forEach(child => {
                str += buildHierarchy(child, depth + 1);
            });
            return str;
        };
        domHierarchy = buildHierarchy(rootEl);

        const safeGetComputed = (el) => {
            try { return window.getComputedStyle(el); } catch(e) { return null; }
        };

        allElsRaw.forEach(el => {
            if (isToolElement(el)) {
                stats.ruidoEliminado++;
                return;
            }
            nodosIncluidos++;
            let tag = el.tagName;
            if (!tag) return;
            tag = tag.toUpperCase();
            const computed = safeGetComputed(el);
            if (!computed) return;

            let selector = tag.toLowerCase();
            if (el.id) selector += '#' + el.id;
            else if (el.className && typeof el.className === 'string') selector += '.' + el.className.trim().split(/\\s+/)[0];

            // Helper to add unique verified properties
            const addVerified = (store, key, val) => {
                if (!store[selector]) store[selector] = new Set();
                const strVal = \`\${key}: \${val}\`;
                if (!store[selector].has(strVal)) {
                    store[selector].add(strVal);
                    stats.datosVerificados++;
                }
            };

            // Typografía
            if (computed.fontFamily !== 'none' && computed.fontFamily !== '') {
                addVerified(typography, 'Font', computed.fontFamily);
                addVerified(typography, 'Size', computed.fontSize);
                addVerified(typography, 'Weight', computed.fontWeight);
                if(computed.lineHeight !== 'normal') addVerified(typography, 'LineHeight', computed.lineHeight);
                if(computed.letterSpacing !== 'normal') addVerified(typography, 'Spacing', computed.letterSpacing);
            }
            // Color
            if (computed.color && computed.color !== 'rgba(0, 0, 0, 0)') addVerified(colors, 'Color', computed.color);
            // Background
            if (computed.backgroundColor && computed.backgroundColor !== 'rgba(0, 0, 0, 0)') addVerified(backgrounds, 'BgColor', computed.backgroundColor);
            if (computed.backgroundImage && computed.backgroundImage !== 'none') addVerified(backgrounds, 'BgImage', computed.backgroundImage);
            // Shadows
            if (computed.boxShadow && computed.boxShadow !== 'none') addVerified(shadows, 'BoxShadow', computed.boxShadow);
            if (computed.filter && computed.filter.includes('drop-shadow')) addVerified(shadows, 'DropShadow', computed.filter);
            // Borders
            if (computed.borderWidth && computed.borderWidth !== '0px') addVerified(borders, 'Border', \`\${computed.borderWidth} \${computed.borderStyle} \${computed.borderColor}\`);
            if (computed.borderRadius && computed.borderRadius !== '0px') addVerified(borders, 'Radius', computed.borderRadius);
            // Spacings
            if (computed.padding && computed.padding !== '0px') addVerified(spacings, 'Padding', computed.padding);
            if (computed.margin && computed.margin !== '0px') addVerified(spacings, 'Margin', computed.margin);
            if (computed.gap && computed.gap !== 'normal') addVerified(spacings, 'Gap', computed.gap);
            // Transforms & Animations
            if (computed.transform && computed.transform !== 'none') addVerified(transforms, 'Transform', computed.transform);
            if (computed.animationName && computed.animationName !== 'none') addVerified(animations, 'Anim', \`\${computed.animationName} \${computed.animationDuration} \${computed.animationTimingFunction}\`);
            if (computed.transitionProperty && computed.transitionProperty !== 'all') addVerified(animations, 'Transition', \`\${computed.transitionProperty} \${computed.transitionDuration}\`);

            // SVGs
            if (tag === 'SVG') {
                stats.svgs++;
                stats.recursos++;
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                let svgHtml = '[NO DETECTADO]';
                try { 
                    const sClone = el.cloneNode(true);
                    sClone.querySelectorAll('[id^="cde-"], [class*=" cde-"], [class^="cde-"]').forEach(n => n.remove());
                    svgHtml = sClone.outerHTML; 
                } catch(e){}
                
                svgList.push({
                    selector: selector,
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    viewBox: el.getAttribute('viewBox') || '[NO DETECTADO]',
                    fill: computed.fill || el.getAttribute('fill') || '[NO DETECTADO]',
                    stroke: computed.stroke || el.getAttribute('stroke') || '[NO DETECTADO]',
                    strokeWidth: computed.strokeWidth || el.getAttribute('stroke-width') || '[NO DETECTADO]',
                    outerHTML: svgHtml
                });
            }

            // Imágenes
            if (tag === 'IMG') {
                stats.imagenes++;
                stats.recursos++;
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                imagesList.push({
                    tag: tag,
                    src: el.src || '[NO DETECTADO]',
                    srcset: el.srcset || '[NO DETECTADO]',
                    alt: el.alt || '[NO DETECTADO]',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    naturalWidth: el.naturalWidth || '[NO DETECTADO]',
                    naturalHeight: el.naturalHeight || '[NO DETECTADO]',
                    objectFit: computed.objectFit || '[NO DETECTADO]',
                    objectPosition: computed.objectPosition || '[NO DETECTADO]',
                    borderRadius: computed.borderRadius || '0px'
                });
            }

            // Contenedores (capturamos TODO lo que afecte layout)
            if (['DIV', 'SECTION', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV', 'ARTICLE', 'UL', 'LI', 'FORM', 'BUTTON', 'A', 'SPAN', 'P', 'LABEL', 'FIELDSET', 'INPUT'].includes(tag)) {
                let rect = { width:0, height:0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                containers.push({
                    tag: tag,
                    selector: selector,
                    display: computed.display || '[NO DETECTADO]',
                    position: computed.position || '[NO DETECTADO]',
                    flexDirection: computed.flexDirection !== 'normal' ? computed.flexDirection : '[NO DETECTADO]',
                    justifyContent: computed.justifyContent !== 'normal' ? computed.justifyContent : '[NO DETECTADO]',
                    alignItems: computed.alignItems !== 'normal' ? computed.alignItems : '[NO DETECTADO]',
                    flexWrap: computed.flexWrap !== 'nowrap' ? computed.flexWrap : '[NO DETECTADO]',
                    gridTemplateColumns: computed.gridTemplateColumns !== 'none' ? computed.gridTemplateColumns : '[NO DETECTADO]',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    overflow: computed.overflow || '[NO DETECTADO]'
                });
            }
            
            // Pseudo-states via classes or explicit rules (inferred)
            if (el.className && typeof el.className === 'string') {
                const cn = el.className;
                if (cn.includes('hover:')) { pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de :hover.\`); stats.datosInferidos++; }
                if (cn.includes('focus:')) { pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de :focus.\`); stats.datosInferidos++; }
                if (cn.includes('active:')) { pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de :active.\`); stats.datosInferidos++; }
                if (cn.includes('disabled')) { pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de :disabled.\`); stats.datosInferidos++; }
            }
            
            // Responsive Rules
            if (el.className && typeof el.className === 'string') {
                const cn = el.className;
                if (cn.includes('sm:')) { responsiveRules.add('[INFERIDO] Breakpoint sm: detectado.'); stats.datosInferidos++; }
                if (cn.includes('md:')) { responsiveRules.add('[INFERIDO] Breakpoint md: detectado.'); stats.datosInferidos++; }
                if (cn.includes('lg:')) { responsiveRules.add('[INFERIDO] Breakpoint lg: detectado.'); stats.datosInferidos++; }
                if (cn.includes('xl:')) { responsiveRules.add('[INFERIDO] Breakpoint xl: detectado.'); stats.datosInferidos++; }
            }
            if (computed.width && (computed.width.includes('%') || computed.width.includes('vw'))) {
                responsiveRules.add(\`[VERIFICADO] \${selector} usa anchos fluidos (\${computed.width}).\`);
                stats.datosVerificados++;
            }
        });
    }

    const mapStoreToString = (store) => {
        let lines = [];
        for (const [selector, set] of Object.entries(store)) {
            if (set.size > 0) lines.push(\`[VERIFICADO] \${selector} -> \${Array.from(set).join(' | ')}\`);
        }
        return lines.length > 0 ? lines.join('\\n') : '[NO DETECTADO]';
    };

    const arrToString = (arr, mapper) => arr.length > 0 ? arr.map(mapper).join('\\n\\n') : '[NO DETECTADO]';

    let extraContext = '';
    let hasRelevantEvents = false;
    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        
        // Strict filtering to match only target element or descendants
        const targetTags = new Set(containers.map(c => c.tag.toLowerCase()));
        targetTags.add(rootTag.toLowerCase());
        
        const filteredBlock = apiBlock.split('\\n').filter(line => {
            const lower = line.toLowerCase();
            if (lower.includes('window') || lower.includes('document') || lower.includes('html') || lower.includes('body')) {
                stats.ruidoEliminado++;
                return false;
            }
            if (lower.includes('google-analytics') || lower.includes('gtag') || lower.includes('fbq') || lower.includes('telemetry') || lower.includes('beacon') || lower.includes('clarity')) {
                stats.ruidoEliminado++;
                return false;
            }
            
            // Check if it belongs to the component's tags or classes
            let isRelevant = false;
            for (const tag of targetTags) {
                if (lower.includes(tag)) { isRelevant = true; break; }
            }
            if (!isRelevant && rootClasses !== '[NO DETECTADO]') {
                const cls = rootClasses.replace('.', '').toLowerCase();
                if (lower.includes(cls)) isRelevant = true;
            }
            
            if (!isRelevant) {
                stats.ruidoEliminado++;
                return false;
            }
            return true;
        }).join('\\n').trim();

        if (filteredBlock) {
            extraContext = filteredBlock;
            hasRelevantEvents = true;
            stats.eventosRelevantes = filteredBlock.split('\\n').length;
        }
    }

    const hasVisualReference = !!extraParams.base64Image;
    const isPixelPerfectBlocked = fidelity.includes('Pixel Perfect') && !hasVisualReference;

    const validaciones = [];
    if (!hasVisualReference) validaciones.push('- [REFERENCIA VISUAL FALTANTE] No hay imagen real del componente. MODO PIXEL PERFECT BLOQUEADO.');
    if (rootHTML === '[NO DETECTADO]') validaciones.push('- [HTML FALTANTE] No se pudo obtener el DOM HTML.');
    if (containers.length === 0) validaciones.push('- [CSS FALTANTE] No se pudo obtener el layout CSS efectivo.');
    if (pseudoStates.length === 0) validaciones.push('- [ESTADOS VISUALES FALTANTES] No se detectaron pseudo-clases explícitas.');

    const promptEstructurado = \`====================================================================
# A. ESTADO DE VALIDACIÓN (Auditoría Automática)
====================================================================
RUIDO ELIMINADO: \${stats.ruidoEliminado} elementos/datos globales irrelevantes
DATOS VERIFICADOS: \${stats.datosVerificados} propiedades exactas extraídas
DATOS INFERIDOS: \${stats.datosInferidos} inferencias lógicas
RECURSOS ENCONTRADOS: \${stats.recursos} (SVG: \${stats.svgs}, Imágenes: \${stats.imagenes})
EVENTOS RELEVANTES: \${stats.eventosRelevantes}

[AUDITORÍA DE PÉRDIDA ESTRUCTURAL]
Nodos originales: \${nodosOriginales}
Nodos incluidos: \${nodosIncluidos}
\${nodosOriginales > nodosIncluidos ? \`ADVERTENCIA: \${nodosOriginales - nodosIncluidos} nodos fueron excluidos del prompt (posible ruido o CSS de herramienta).\` : 'Nodos excluidos: 0'}

\${validaciones.length > 0 ? validaciones.join('\\n') : '✅ Auditoría: Captura de datos exitosa y limpia de ruido.'}

====================================================================
# B. REFERENCIA VISUAL
====================================================================
\${hasVisualReference ? '![Referencia Visual](' + extraParams.base64Image + ')\\n[VISUALMENTE VERIFICADO] Imagen de referencia adjunta. Prioridad absoluta 1 para validación visual.' : '[REFERENCIA VISUAL NO ADJUNTA]\\n[NO DETECTADO] No se ha proporcionado imagen real del componente. NO INVENTES diseño visual sin evidencia.'}

====================================================================
# C. COMPONENTE OBJETIVO
====================================================================
Selector Raíz: \${rootSelector}
ID: \${rootId}
Clases Raíz: \${rootClasses}

====================================================================
# D. HTML / DOM
====================================================================
[JERARQUÍA COMPACTA]
\${domHierarchy || '[NO DETECTADO]'}

[HTML REAL VERIFICADO]
\\\`\\\`\\\`html
\${rootHTML}
\\\`\\\`\\\`

====================================================================
# E. SVG
====================================================================
\${arrToString(svgList, s => \`[VERIFICADO] \${s.selector}
  Dimensiones: \${s.width} x \${s.height}
  ViewBox: \${s.viewBox} | Fill: \${s.fill} | Stroke: \${s.stroke} | StrokeWidth: \${s.strokeWidth}
  [CÓDIGO SVG COMPLETO - NO RESUMIR]:
\\\`\\\`\\\`html
\${s.outerHTML}
\\\`\\\`\\\`\`)}

====================================================================
# F. IMÁGENES Y RECURSOS
====================================================================
\${arrToString(imagesList, i => \`[VERIFICADO] \${i.tag}
  Src: \${i.src}
  Alt: \${i.alt}
  Renderizado: \${i.width} x \${i.height} (Natural: \${i.naturalWidth} x \${i.naturalHeight})
  Object Fit: \${i.objectFit} | Position: \${i.objectPosition} | Radius: \${i.borderRadius}\`)}

====================================================================
# G. LAYOUT
====================================================================
\${arrToString(containers, c => {
    let props = [];
    if (c.display !== '[NO DETECTADO]') props.push(\`Display: \${c.display}\`);
    if (c.position !== '[NO DETECTADO]' && c.position !== 'static') props.push(\`Position: \${c.position}\`);
    if (c.display.includes('flex')) props.push(\`Flex: \${c.flexDirection} | Justify: \${c.justifyContent} | Align: \${c.alignItems} | Wrap: \${c.flexWrap}\`);
    if (c.display.includes('grid')) props.push(\`Grid Cols: \${c.gridTemplateColumns}\`);
    if (c.overflow !== '[NO DETECTADO]' && c.overflow !== 'visible') props.push(\`Overflow: \${c.overflow}\`);
    if (props.length === 0) return null;
    return \`[VERIFICADO] \${c.selector}\\n  \${props.join(' \\n  ')} \\n  Rendered Size: \${c.width} x \${c.height}\`;
}).split('\\n\\n').filter(Boolean).join('\\n\\n') || '[NO DETECTADO]'}

====================================================================
# H. TIPOGRAFÍA
====================================================================
\${mapStoreToString(typography)}

====================================================================
# I. COLORES
====================================================================
\${mapStoreToString(colors)}
\${mapStoreToString(backgrounds)}

====================================================================
# J. ESPACIADOS
====================================================================
\${mapStoreToString(spacings)}

====================================================================
# K. BORDES / SOMBRAS / EFECTOS
====================================================================
\${mapStoreToString(borders)}
\${mapStoreToString(shadows)}
\${mapStoreToString(transforms)}
\${mapStoreToString(animations)}

====================================================================
# L. ESTADOS VISUALES
====================================================================
\${pseudoStates.length > 0 ? pseudoStates.join('\\n') : '[NO DETECTADO]'}

====================================================================
# M. RESPONSIVE / VIEWPORT
====================================================================
[CONTEXTO DE CAPTURA]
Viewport Original: \${viewportWidth}px x \${viewportHeight}px
DPR: \${dpr}
Breakpoint Inferido: \${currentBreakpoint}

[REGLAS FLUIDAS / BREAKPOINTS]
\${responsiveRules.size > 0 ? Array.from(responsiveRules).join('\\n') : '[NO DETECTADO]'}

====================================================================
# N. ACCESIBILIDAD
====================================================================
[INFERIDO] Analizar HTML provisto para atributos aria-*, roles y tabIndex.

====================================================================
# O. COMPORTAMIENTO RELEVANTE
====================================================================
\${hasRelevantEvents ? \`[VERIFICADO] EVENTOS ASOCIADOS:\\n\${extraContext}\` : '[NO DETECTADO] No se detectaron listeners directos en el componente o sus descendientes (se excluyó telemetría y eventos globales).'}

====================================================================
# P. RESTRICCIONES DE RECONSTRUCCIÓN
====================================================================
Intención: \${intencion}
Instrucción: \${instruccionText}
Fidelidad Requerida: \${isPixelPerfectBlocked ? 'ALTA (Pixel Perfect BLOQUEADO: No hay referencia visual adjunta. No asumas dimensiones mágicas.)' : fidelity}
Explicación: \${explanation}
Riesgo: \${risk}

1. NO INVENTAR DATOS: Si algo aparece como [NO DETECTADO], no asumas valores.
2. NO AÑADIR CSS/HTML DE LA HERRAMIENTA.
3. SVG COMPLETO: Reutiliza el código exacto proporcionado en la sección SVG.
4. PRIORIDAD: Referencia Visual > HTML/SVG Real > CSS Verificado > Inferencia.
\`;

    return aplicarFormatoIA(promptEstructurado, iaModelo, precision);
}`;

code = code.replace(regex, replacement);
fs.writeFileSync('prompt-builder.js', code);
console.log("Successfully replaced construirPrompt with the ultimate noise-free structure incorporating structural loss auditing.");
