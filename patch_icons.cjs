const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(/    'Resumen': '📄',\n/g, '');
code = code.replace(/    'CSS \(todos\)': '🎨',\n/g, '');
code = code.replace(/    'JSON \(todos\)': '\{ \}',\n/g, '');

fs.writeFileSync('content.js', code);
