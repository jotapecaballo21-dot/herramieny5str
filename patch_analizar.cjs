const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(
  /async function analizarElemento\(el\) \{\n    await mostrarPanelCargando\(\);/,
  "async function analizarElemento(el) {\n    if(window.CDEUbicar && window.CDEUbicar.limpiar) window.CDEUbicar.limpiar();\n    await mostrarPanelCargando();"
);

fs.writeFileSync('content.js', code);
