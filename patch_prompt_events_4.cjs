const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regexToReplace = /if \(extraParams\.rawEvents && Array\.isArray\(extraParams\.rawEvents\)\) {[\s\S]*?} else {/m;

const replacement = `if (extraParams.rawEvents && Array.isArray(extraParams.rawEvents)) {
        eventAudit.totales = extraParams.rawEvents.length;
        
        const targetTags = new Set(containers.map(c => c.tag.toLowerCase()));
        
        const rootLowerClass = rootClasses !== '[NO DETECTADO]' ? rootClasses.replace('.', '').toLowerCase() : '';
        const rootLowerId = rootId !== '[NO DETECTADO]' ? rootId.replace('#', '').toLowerCase() : '';
        const rootLowerTag = rootTag !== '[NO DETECTADO]' ? rootTag.toLowerCase() : '';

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
            let isDirect = false;
            let isDescendant = false;
            
            if (rootLowerId && t.includes(rootLowerId)) isDirect = true;
            else if (rootLowerClass && t.includes(rootLowerClass)) isDirect = true;
            else if (rootLowerTag && t === rootLowerTag) isDirect = true;
            else if (targetTags.has(t)) isDescendant = true;
            
            if (isDirect) {
                eventAudit.relevantes++;
                relevantEventsList.push(\`Evento: \${evt.tipoEvento}\\nElemento: \${evt.objetivo}\\nTipo: DIRECTO\\nCategoría: \${evt.categoria || 'interacción'}\`);
            } else if (isDescendant) {
                eventAudit.descendientes++;
                relevantEventsList.push(\`Evento: \${evt.tipoEvento}\\nElemento: \${evt.objetivo}\\nTipo: DESCENDIENTE\\nCategoría: \${evt.categoria || 'interacción'}\`);
            } else {
                // Not global, not tool, not direct, not descendant -> not determinable
                eventAudit.noDeterminables++;
            }
        });
    } else {`;

code = code.replace(regexToReplace, replacement);

fs.writeFileSync('prompt-builder.js', code);
