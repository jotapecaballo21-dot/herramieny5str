const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

code = code.replace(/            \} else \{\n                \/\/ Not global, not tool, not direct, not descendant -> not determinable\n                eventAudit\.noDeterminables\+\+;\n            \}\n        \}\);\n    \} else \{\n                eventAudit\.noDeterminables\+\+;\n            \}\n        \}\);\n    \} else \{/, `            } else {
                // Not global, not tool, not direct, not descendant -> not determinable
                eventAudit.noDeterminables++;
            }
        });
    } else {`);

fs.writeFileSync('prompt-builder.js', code);
