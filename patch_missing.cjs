const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

const missingFuncs = `
  function mensajeNoDisponible(texto) {
    const div = document.createElement('div');
    div.style.padding = '20px';
    div.style.color = '#888';
    div.style.textAlign = 'center';
    div.textContent = texto || 'Esta información no está disponible.';
    return div;
  }
  function renderDashboardTecnico() { return mensajeNoDisponible('Dashboard Técnico en desarrollo.'); }
  function renderExplorerCSS() { return mensajeNoDisponible('Explorador CSS en desarrollo.'); }
  function renderExplorerFuentes() { return mensajeNoDisponible('Explorador de Fuentes en desarrollo.'); }
  function renderExplorerSVG() { return mensajeNoDisponible('Explorador SVG en desarrollo.'); }
  function renderExplorerRecursos() { return mensajeNoDisponible('Explorador de Recursos en desarrollo.'); }
  function renderExplorerStorage() { return mensajeNoDisponible('Explorador de Almacenamiento en desarrollo.'); }
  function renderExplorerGlobals() { return mensajeNoDisponible('Explorador de Globals en desarrollo.'); }

  function crearListaLazy(items, renderFn) {
    const contenedor = document.createElement('div');
    contenedor.style.display = 'flex';
    contenedor.style.flexDirection = 'column';
    contenedor.style.gap = '4px';
    items.slice(0, 100).forEach(item => contenedor.appendChild(renderFn(item)));
    if (items.length > 100) {
      const mas = document.createElement('div');
      mas.textContent = \`...y \${items.length - 100} más\`;
      mas.style.fontSize = '11px';
      mas.style.color = '#888';
      contenedor.appendChild(mas);
    }
    return { contenedor };
  }

  function seccionColapsable(title, count, body, open) {
    const details = document.createElement('details');
    if (open) details.open = true;
    const summary = document.createElement('summary');
    summary.style.cursor = 'pointer';
    summary.style.fontWeight = 'bold';
    summary.style.marginBottom = '8px';
    summary.textContent = \`\${title} (\${count})\`;
    details.appendChild(summary);
    details.appendChild(body);
    return details;
  }
`;

if (!code.includes('function mensajeNoDisponible(texto)')) {
    code = code.replace('(() => {', '(() => {\\n' + missingFuncs);
    fs.writeFileSync('content.js', code);
    console.log("Patched missing functions.");
} else {
    console.log("Already patched.");
}
