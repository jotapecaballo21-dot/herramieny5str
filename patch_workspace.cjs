const fs = require('fs');
let code = fs.readFileSync('ai-workspace.js', 'utf8');

code = code.replace(
    /const extraParams = {/,
    "const extraParams = {\n        rawEvents: globalDatos ? globalDatos.eventos : null,"
);

fs.writeFileSync('ai-workspace.js', code);
