const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regexToReplace = /let extraContext = '';[\s\S]*?if \(!hasVisualReference\) validaciones\.push/;

const replacement = `let extraContext = '';
    let hasRelevantEvents = false;

    // Nueva Auditoría de Eventos
    let eventAudit = {
        totales: 0,
        relevantes: 0,
        globalesIrrelevantes: 0,
        herramienta: 0,
        noDeterminables: 0,
        descendientes: 0,
        delegados: 0
    };
    
    let relevantEventsList = [];

    if (extraParams.rawEvents && Array.isArray(extraParams.rawEvents)) {
        eventAudit.totales = extraParams.rawEvents.length;
        
        const targetTags = new Set(containers.map(c => c.tag.toLowerCase()));
        targetTags.add(rootTag.toLowerCase());

        extraParams.rawEvents.forEach(evt => {
            if (!evt || !evt.objetivo) return;
            const t = evt.objetivo.toLowerCase();
            
            if (t.includes('cde-') || t.includes('tab-btn') || t.includes('skeleton') || t.includes('panel')) {
                eventAudit.herramienta++;
                return;
            }

            if (t.includes('window') || t.includes('document') || t === 'html' || t === 'body') {
                eventAudit.globalesIrrelevantes++;
                return;
            }

            // Direct check
            let isRelevant = false;
            if (rootClasses !== '[NO DETECTADO]') {
                const clsList = rootClasses.replace('.', '').split('.');
                for (const cls of clsList) {
                    if (cls && t.includes(cls)) isRelevant = true;
                }
            }
            if (!isRelevant && rootId !== '[NO DETECTADO]') {
                if (t.includes(rootId.replace('#', '').toLowerCase())) isRelevant = true;
            }
            for (const tag of targetTags) {
                if (t.includes(tag)) isRelevant = true;
            }
            
            if (isRelevant) {
                eventAudit.relevantes++;
                relevantEventsList.push(\`Evento: \${evt.tipoEvento}\\nObjetivo: \${evt.objetivo}\\nCategoría: \${evt.categoria || 'interacción'}\\nTipo: DIRECTO_O_DESCENDIENTE\`);
            } else {
                eventAudit.noDeterminables++;
            }
        });
    } else {
        eventAudit.status = "[ANÁLISIS DE EVENTOS NO DISPONIBLE]";
    }

    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        
        const lines = apiBlock.split('\\n');
        let inEventsSection = false;
        let insideEventJson = false;
        let filteredLines = [];
        
        for (const line of lines) {
            if (line.includes('Listeners de eventos DOM:')) {
                inEventsSection = true;
                continue;
            }
            if (inEventsSection && line.startsWith('\`\`\`json')) {
                insideEventJson = true;
                continue;
            }
            if (inEventsSection && insideEventJson && line.startsWith('\`\`\`')) {
                insideEventJson = false;
                inEventsSection = false;
                continue;
            }
            if (!inEventsSection && !insideEventJson) {
                const lower = line.toLowerCase();
                if (lower.includes('google-analytics') || lower.includes('gtag') || lower.includes('telemetry')) {
                    stats.ruidoEliminado++;
                    continue;
                }
                filteredLines.push(line);
            }
        }
        
        const otherApis = filteredLines.join('\\n').trim();
        if (otherApis || relevantEventsList.length > 0) {
            hasRelevantEvents = true;
            extraContext = (relevantEventsList.length > 0 ? \`[VERIFICADO] EVENTOS RELACIONADOS:\\n\${relevantEventsList.join('\\n\\n')}\\n\\n\` : '') + 
                           (otherApis ? \`[VERIFICADO] APIs / ALMACENAMIENTO:\\n\${otherApis}\` : '');
        }
    }

    const hasVisualReference = !!extraParams.base64Image;
    const isPixelPerfectBlocked = fidelity.includes('Pixel Perfect') && !hasVisualReference;

    const validaciones = [];
    if (!hasVisualReference) validaciones.push(`;

code = code.replace(regexToReplace, replacement);

fs.writeFileSync('prompt-builder.js', code);
