const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regexToReplace = /const targetTags = new Set\(containers\.map\(c => c\.tag\.toLowerCase\(\)\)\);[\s\S]*?if \(isDirect\) {/m;

const replacement = `const targetTags = new Set(containers.map(c => c.tag.toLowerCase()));
        const containerSelectors = containers.map(c => c.selector.toLowerCase());
        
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

            if (t === 'window' || t === 'document' || t === 'html' || t === 'body' || t.startsWith('window') || t.startsWith('document')) {
                eventAudit.globalesIrrelevantes++;
                return;
            }

            // Direct check
            let isDirect = false;
            let isDescendant = false;
            
            if (rootLowerId && t.includes(rootLowerId)) isDirect = true;
            else if (rootLowerClass && t.includes(rootLowerClass)) isDirect = true;
            else if (rootLowerTag && t === rootLowerTag) isDirect = true;
            
            if (!isDirect) {
                // Check if it matches any container selector exactly, or contains a container tag
                for (const sel of containerSelectors) {
                    if (t.includes(sel)) { isDescendant = true; break; }
                }
                if (!isDescendant) {
                    for (const tag of targetTags) {
                        if (t.includes(tag)) { isDescendant = true; break; }
                    }
                }
            }
            
            if (isDirect) {`;

code = code.replace(regexToReplace, replacement);

fs.writeFileSync('prompt-builder.js', code);
