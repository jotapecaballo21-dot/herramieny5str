const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

const regexAnalizarElemento = /async function analizarElemento\(el\) \{[\s\S]*?\} catch \(e\) \{/m;

const replacementAnalizarElemento = `async function analizarElemento(el) {
    await mostrarPanelCargando();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await asegurarRecoveryCSS();
    try {
      const datos = datosCompletos(el);
      const css = generarCSS('mi-elemento', datos);
      await mostrarPanelElemento(datos, css, el);
      
      if (window.CDEWorkspace) {
        if (esIcono(el)) {
          const svg = el && el.tagName && el.tagName.toLowerCase() === 'svg' ? el : (el && el.querySelector ? el.querySelector('svg') : null);
          window.CDEWorkspace.guardarExtraccion({ tipo: 'icono', markup: svg ? svg.outerHTML : '' }, { titulo: 'Ícono SVG' });
        } else if (esGrupoDeBloques(el)) {
          const hijos = Array.from(el.children);
          const grupo = hijos.map((li, i) => {
            const datosHijo = datosCompletos(li);
            return { ...datosHijo, nombre: \`bloque-\${i + 1}\`, css: generarCSS(\`bloque-\${i + 1}\`, datosHijo) };
          });
          window.CDEWorkspace.guardarExtraccion({ tipo: 'grupo', elementos: grupo }, { titulo: 'Grupo de bloques' });
        } else {
          window.CDEWorkspace.guardarExtraccion({ tipo: 'elemento', datos, css }, { titulo: datos.etiqueta });
        }
      }
    } catch (e) {`;

code = code.replace(regexAnalizarElemento, replacementAnalizarElemento);
fs.writeFileSync('content.js', code);
