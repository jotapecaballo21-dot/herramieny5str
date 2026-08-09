const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(/  function cerrarPanelCompleto\(\) \{\n    desactivarSelector\(\);/, '  function cerrarPanelCompleto() {\n    desactivarSelector();\n    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();');

fs.writeFileSync('content.js', code);
