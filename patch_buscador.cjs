const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

const replacement = `
  function crearBuscadorLocal(placeholder, callback) {
    const contenedor = document.createElement('div');
    contenedor.className = 'search-bar';
    contenedor.innerHTML = \`
      <span class="search-icon" aria-hidden="true">🔎</span>
      <input type="text" class="search-input" placeholder="\${escapeHtml(placeholder)}" aria-label="\${escapeHtml(placeholder)}">
      <button type="button" class="search-clear" aria-label="Limpiar filtro" hidden>✕</button>
    \`;
    const input = contenedor.querySelector('.search-input');
    const btnLimpiar = contenedor.querySelector('.search-clear');

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      btnLimpiar.hidden = q.length === 0;
      callback(q);
    });

    btnLimpiar.addEventListener('click', () => {
      input.value = '';
      btnLimpiar.hidden = true;
      callback('');
      input.focus();
    });

    return contenedor;
  }

  // Construye el contenido completo de la pestaña "API"`;

code = code.replace(/\/\/ Construye el contenido completo de la pestaña "API"/, replacement);
fs.writeFileSync('content.js', code);
