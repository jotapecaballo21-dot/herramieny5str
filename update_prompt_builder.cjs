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
    const typography = new Set();
    const colors = new Set();
    const backgrounds = new Set();
    const shadows = new Set();
    const borders = new Set();
    const transforms = new Set();
    const animations = new Set();
    const pseudoStates = []; // Para almacenar :hover, :focus, etc. si se detectan
    let domHierarchy = '';
    
    let rootSelector = 'NO DETECTADO';
    let rootTag = 'NO DETECTADO';
    let rootId = 'NO DETECTADO';
    let rootClasses = 'NO DETECTADO';
    let rootHTML = 'NO DETECTADO';

    if (rootEl) {
        rootTag = rootEl.tagName || 'NO DETECTADO';
        rootId = rootEl.id ? \`#\${rootEl.id}\` : 'NO DETECTADO';
        rootClasses = rootEl.className && typeof rootEl.className === 'string' ? \`.\${rootEl.className.split(' ').join('.')}\` : 'NO DETECTADO';
        rootSelector = \`\${rootTag.toLowerCase()}\${rootId !== 'NO DETECTADO' ? rootId : ''}\${rootClasses !== 'NO DETECTADO' ? rootClasses : ''}\`;
        
        try { rootHTML = rootEl.outerHTML; } catch(e){}

        const buildHierarchy = (el, depth = 0) => {
            if (!el || !el.tagName) return '';
            let indent = '  '.repeat(depth);
            let tag = el.tagName.toLowerCase();
            let classes = el.className && typeof el.className === 'string' ? el.className : '';
            let str = \`\${indent}<\${tag}\${classes ? ' class="' + classes + '"' : ''}>\n\`;
            Array.from(el.children).forEach(child => {
                str += buildHierarchy(child, depth + 1);
            });
            return str;
        };
        domHierarchy = buildHierarchy(rootEl);

        const safeGetComputed = (el) => {
            try { return window.getComputedStyle(el); } catch(e) { return null; }
        };

        const allEls = [rootEl, ...rootEl.querySelectorAll('*')];
        allEls.forEach(el => {
            let tag = el.tagName;
            if (!tag) return;
            tag = tag.toUpperCase();
            const computed = safeGetComputed(el);
            if (!computed) return;

            let selector = tag.toLowerCase();
            if (el.className && typeof el.className === 'string') selector += '.' + el.className.split(' ')[0];

            // Typografía
            if (computed.fontFamily !== 'none' && computed.fontFamily !== '') typography.add(\`[VERIFICADO] \${selector} -> Font: \${computed.fontFamily}, Size: \${computed.fontSize}, Weight: \${computed.fontWeight}, LineHeight: \${computed.lineHeight}, Spacing: \${computed.letterSpacing}\`);
            // Color
            if (computed.color && computed.color !== 'rgba(0, 0, 0, 0)') colors.add(\`[VERIFICADO] \${selector} -> Color: \${computed.color}\`);
            // Background
            if (computed.backgroundColor && computed.backgroundColor !== 'rgba(0, 0, 0, 0)') backgrounds.add(\`[VERIFICADO] \${selector} -> BgColor: \${computed.backgroundColor}\`);
            if (computed.backgroundImage && computed.backgroundImage !== 'none') backgrounds.add(\`[VERIFICADO] \${selector} -> BgImage: \${computed.backgroundImage}\`);
            // Shadows
            if (computed.boxShadow && computed.boxShadow !== 'none') shadows.add(\`[VERIFICADO] \${selector} -> BoxShadow: \${computed.boxShadow}\`);
            if (computed.filter && computed.filter.includes('drop-shadow')) shadows.add(\`[VERIFICADO] \${selector} -> DropShadow: \${computed.filter}\`);
            // Borders
            if (computed.borderWidth && computed.borderWidth !== '0px') borders.add(\`[VERIFICADO] \${selector} -> Border: \${computed.borderWidth} \${computed.borderStyle} \${computed.borderColor}, Radius: \${computed.borderRadius}\`);
            // Transforms & Animations
            if (computed.transform && computed.transform !== 'none') transforms.add(\`[VERIFICADO] \${selector} -> Transform: \${computed.transform}\`);
            if (computed.animationName && computed.animationName !== 'none') animations.add(\`[VERIFICADO] \${selector} -> Anim: \${computed.animationName} \${computed.animationDuration} \${computed.animationTimingFunction}\`);
            if (computed.transitionProperty && computed.transitionProperty !== 'all') animations.add(\`[VERIFICADO] \${selector} -> Transition: \${computed.transitionProperty} \${computed.transitionDuration}\`);

            // SVGs
            if (tag === 'SVG') {
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                let svgHtml = 'NO DETECTADO';
                try { svgHtml = el.outerHTML; } catch(e){}
                
                let pathsInfo = [];
                el.querySelectorAll('path, circle, rect, line, polygon, polyline, ellipse, g, defs, clipPath, mask, use').forEach(p => {
                    let pTag = p.tagName.toLowerCase();
                    let d = p.getAttribute('d') || '';
                    let f = p.getAttribute('fill') || '';
                    let s = p.getAttribute('stroke') || '';
                    pathsInfo.push(\`<\${pTag}\${d ? ' d="..."' : ''}\${f ? ' fill="' + f + '"' : ''}\${s ? ' stroke="' + s + '"' : ''}>\`);
                });

                svgList.push({
                    selector: selector,
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    viewBox: el.getAttribute('viewBox') || 'NO DETECTADO',
                    fill: computed.fill || el.getAttribute('fill') || 'NO DETECTADO',
                    stroke: computed.stroke || el.getAttribute('stroke') || 'NO DETECTADO',
                    strokeWidth: computed.strokeWidth || el.getAttribute('stroke-width') || 'NO DETECTADO',
                    pathsSummary: pathsInfo.join(', '),
                    outerHTML: svgHtml
                });
            }

            // Imágenes
            if (tag === 'IMG') {
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                imagesList.push({
                    tag: tag,
                    src: el.src || 'NO DETECTADO',
                    srcset: el.srcset || 'NO DETECTADO',
                    alt: el.alt || 'NO DETECTADO',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    naturalWidth: el.naturalWidth || 'NO DETECTADO',
                    naturalHeight: el.naturalHeight || 'NO DETECTADO',
                    objectFit: computed.objectFit || 'NO DETECTADO',
                    objectPosition: computed.objectPosition || 'NO DETECTADO',
                    borderRadius: computed.borderRadius || '0px'
                });
            }

            // Contenedores (ahora capturamos TODO lo que afecte layout, no descartamos "vacíos")
            if (['DIV', 'SECTION', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV', 'ARTICLE', 'UL', 'LI', 'FORM', 'BUTTON', 'A', 'SPAN', 'P', 'LABEL', 'FIELDSET'].includes(tag)) {
                let rect = { width:0, height:0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                containers.push({
                    tag: tag,
                    selector: selector,
                    display: computed.display || 'NO DETECTADO',
                    position: computed.position || 'NO DETECTADO',
                    flexDirection: computed.flexDirection !== 'normal' ? computed.flexDirection : 'NO DETECTADO',
                    justifyContent: computed.justifyContent !== 'normal' ? computed.justifyContent : 'NO DETECTADO',
                    alignItems: computed.alignItems !== 'normal' ? computed.alignItems : 'NO DETECTADO',
                    flexWrap: computed.flexWrap || 'NO DETECTADO',
                    gridTemplateColumns: computed.gridTemplateColumns !== 'none' ? computed.gridTemplateColumns : 'NO DETECTADO',
                    gap: computed.gap !== 'normal' ? computed.gap : 'NO DETECTADO',
                    padding: computed.padding || '0px',
                    margin: computed.margin || '0px',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    overflow: computed.overflow || 'NO DETECTADO'
                });
            }
            
            // Intento de detectar pseudo-estados via clases de framework populares, ya que getComputedStyle pseudo no resuelve :hover sin desencadenador.
            if (el.className && typeof el.className === 'string') {
                if (el.className.includes('hover:')) pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de hover (ej. Tailwind).\`);
                if (el.className.includes('focus:')) pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de focus.\`);
                if (el.className.includes('active:')) pseudoStates.push(\`[INFERIDO] \${selector} contiene clases de active.\`);
            }
        });
    }

    const setToString = (set) => set.size > 0 ? Array.from(set).join('\\n') : '[NO DETECTADO]';
    const arrToString = (arr, mapper) => arr.length > 0 ? arr.map(mapper).join('\\n\\n') : '[NO DETECTADO]';

    let extraContext = '';
    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        extraContext += '\\n\\n[VERIFICADO] DEPENDENCIAS RELEVANTES:\\n' + apiBlock.trim();
    }

    const validaciones = [];
    if (!extraParams.base64Image) validaciones.push('- [REFERENCIA VISUAL NO ADJUNTA] Falta la imagen real del componente. MODO PIXEL PERFECT COMPROMETIDO.');
    if (rootHTML === 'NO DETECTADO') validaciones.push('- [HTML FALTANTE] No se pudo obtener el DOM HTML.');
    if (containers.length === 0) validaciones.push('- [CSS FALTANTE] No se pudo obtener el layout CSS efectivo.');
    if (pseudoStates.length === 0) validaciones.push('- [ESTADOS VISUALES FALTANTES] No se detectaron pseudo-clases explícitas.');

    const promptEstructurado = \`====================================================================
# ADVERTENCIAS DEL PROMPT
====================================================================
\${validaciones.length > 0 ? validaciones.join('\\n') : '✅ Datos básicos recolectados con éxito.'}

====================================================================
# OBJETIVO DE RECONSTRUCCIÓN
====================================================================
Intención: \${intencion}
Instrucción: \${instruccionText}
Fidelidad requerida: \${fidelity}
Explicación: \${explanation}
Riesgo: \${risk}

====================================================================
# A. EVIDENCIA DEL COMPONENTE (DATOS)
====================================================================

## REFERENCIA VISUAL
\${extraParams.base64Image ? '![Referencia Visual](' + extraParams.base64Image + ')\\n[VISUAL] Imagen de referencia adjunta. Prioridad MÁXIMA para validación visual.' : '[REFERENCIA VISUAL NO ADJUNTA]\\n[NO DETECTADO] No se ha proporcionado imagen. Solicita la imagen antes de intentar una reconstrucción pixel-perfect.'}

## ELEMENTO OBJETIVO
[VERIFICADO] Selector: \${rootSelector}
[VERIFICADO] Tag: \${rootTag}
[VERIFICADO] ID: \${rootId}
[VERIFICADO] Clases: \${rootClasses}

## HTML COMPLETO (Estructura y Texto)
[VERIFICADO]
\\\`\\\`\\\`html
\${rootHTML}
\\\`\\\`\\\`

## JERARQUÍA DOM
[VERIFICADO]
\${domHierarchy || '[NO DETECTADO]'}

## LAYOUT Y CONTENEDORES INTERMEDIOS (CSS EFECTIVO)
\${arrToString(containers, c => \`[VERIFICADO] [\${c.tag}] \${c.selector}
  Display: \${c.display} | Position: \${c.position} | Overflow: \${c.overflow}
  Flex/Grid: \${c.display.includes('flex') ? 'Flex ' + c.flexDirection + ' | Justify: ' + c.justifyContent + ' | Align: ' + c.alignItems + ' | Wrap: ' + c.flexWrap : c.display.includes('grid') ? 'Grid Cols: ' + c.gridTemplateColumns : '[NO DETECTADO]'}
  Gap: \${c.gap} | Padding: \${c.padding} | Margin: \${c.margin}
  Size (Computed): \${c.width} x \${c.height}\`)}

## TIPOGRAFÍA (CSS EFECTIVO)
\${setToString(typography)}

## COLORES (CSS EFECTIVO)
\${setToString(colors)}

## FONDOS (CSS EFECTIVO)
\${setToString(backgrounds)}

## BORDES (CSS EFECTIVO)
\${setToString(borders)}

## SOMBRAS Y FILTROS (CSS EFECTIVO)
\${setToString(shadows)}

## IMÁGENES
\${arrToString(imagesList, i => \`[VERIFICADO] [\${i.tag}]
  Src: \${i.src}
  Alt: \${i.alt}
  Natural Size: \${i.naturalWidth} x \${i.naturalHeight} | Rendered: \${i.width} x \${i.height}
  Object Fit: \${i.objectFit} | Position: \${i.objectPosition} | Radius: \${i.borderRadius}\`)}

## SVG (COMPLETOS)
\${arrToString(svgList, s => \`[VERIFICADO] [SVG] \${s.selector}
  Dimensiones: \${s.width} x \${s.height}
  ViewBox: \${s.viewBox}
  Fill Efectivo: \${s.fill} | Stroke Efectivo: \${s.stroke} | Stroke Width: \${s.strokeWidth}
  Nodos Internos: \${s.pathsSummary}
  Código SVG Completo:
\\\`\\\`\\\`html
\${s.outerHTML}
\\\`\\\`\\\`\`)}

## TRANSFORMACIONES (CSS EFECTIVO)
\${setToString(transforms)}

## ANIMACIONES / TRANSICIONES (CSS EFECTIVO)
\${setToString(animations)}

## ESTADOS VISUALES DETECTADOS (HOVER/FOCUS/ACTIVE)
\${pseudoStates.length > 0 ? pseudoStates.join('\\n') : '[NO DETECTADO] Valores exactos de pseudo-clases no extraíbles directamente del computed style.'}

## COMPORTAMIENTO Y EVENTOS
\${extraContext || '[NO DETECTADO] Sin eventos inline detectados.'}

====================================================================
# B. INSTRUCCIONES PARA LA IA
====================================================================

REGLAS CRÍTICAS DE RECONSTRUCCIÓN:
1. NO INVENTAR DATOS: Si un dato aparece como [NO DETECTADO], no asumas valores arbitrarios invasivos. Utiliza la [REFERENCIA VISUAL] para inferir con sutileza o déjalo sin estilizar.
2. REGLA DE CONFLICTOS: Si existe conflicto, la prioridad es:
   Visual (Screenshot) > CSS Efectivo (Computed) > HTML/Atributos > Inferencia.
   Si ves algo en la imagen que no está en el CSS, confía en la imagen pero menciona la discrepancia.
3. ESTADOS: No inventes comportamientos de hover o focus mágicos si no fueron detectados, a menos que el usuario lo solicite.
4. SVG COMPLETO: Reutiliza el código SVG proporcionado de manera exacta. No lo resumas ni uses placeholders como "icono".
5. CONTENEDORES: Mantén la estructura de los contenedores intermedios documentados. No aplanes el DOM si hay contenedores de flex/grid.
\${fidelity === 'Pixel Perfect' ? '\\nMODO PIXEL PERFECT: No inventes valores que no estén respaldados por evidencia. Utiliza la referencia visual y los datos técnicos para reproducir estructura, proporciones, tipografía, colores, espaciado, dimensiones, SVG, imágenes, estados y comportamiento. Si falta la imagen de referencia, DETENTE y solicita la imagen antes de afirmar que la reconstrucción es pixel-perfect.' : ''}

RESTRICCIONES:
- Genera código limpio, funcional y directamente utilizable.
- MANTENER la jerarquía exacta especificada.
- Separar datos de CSS e imágenes estructurales si es aplicable.
\`;

    return aplicarFormatoIA(promptEstructurado, iaModelo, precision);
}`;

code = code.replace(regex, replacement);

fs.writeFileSync('prompt-builder.js', code);
console.log("Successfully replaced construirPrompt");
