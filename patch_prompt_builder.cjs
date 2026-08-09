const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

code = code.replace(
    /const isToolElement = \(el\) => \{[\s\S]*?return false;\s*\};/,
`const isToolElement = (el) => {
        if (!el) return false;
        if (el.nodeType !== 1) return false; // Only check Elements
        
        const toolIds = [
            'cde-highlight-box',
            'cde-highlight-label',
            'cde-indicador-flotante',
            'cde-panel-host',
            'cde-main-flotante',
            'toast'
        ];
        
        if (el.id && typeof el.id === 'string' && toolIds.includes(el.id)) return true;

        let parent = el.parentElement;
        while (parent) {
            if (parent.id && typeof parent.id === 'string' && toolIds.includes(parent.id)) return true;
            parent = parent.parentElement;
        }

        return false;
    };`
);

code = code.replace(
    /const toolNodes = clone\.querySelectorAll\('\[id\^="cde-"\], \[class\*=" cde-"\], \[class\^="cde-"\]'\);/,
    `const toolNodes = clone.querySelectorAll('#cde-highlight-box, #cde-highlight-label, #cde-indicador-flotante, #cde-panel-host, #cde-main-flotante, #toast');`
);

fs.writeFileSync('prompt-builder.js', code);
