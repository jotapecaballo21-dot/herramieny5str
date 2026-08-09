const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(
  /function activarSelector\(\) \{\n    if \(picking\) return;\n    picking = true;/,
  "function activarSelector() {\n    if (picking) return;\n    picking = true;\n    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();"
);

fs.writeFileSync('content.js', code);
