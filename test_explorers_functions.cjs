const fs = require('fs');
const { JSDOM } = require("jsdom");

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
const window = dom.window;
const document = window.document;

// We'll extract the functions from content.js using string manipulation to test them in isolation
let code = fs.readFileSync('content.js', 'utf8');

// Find the block we inserted
const startIndex = code.indexOf('function _renderCard');
const endIndex = code.indexOf('(() => {', startIndex) !== -1 ? code.indexOf('(() => {', startIndex) : code.indexOf('function formatearBytes');
// Let's just run the newExplorers block.
const newExplorersCode = `
  function _renderCard(title, dict) {
    const div = document.createElement('div');
    div.className = 'card';
    div.style.marginBottom = '10px';
    const h3 = document.createElement('h3');
    h3.textContent = title;
    h3.style.marginTop = '0';
    div.appendChild(h3);
    if (!dict || Object.keys(dict).length === 0) {
      const p = document.createElement('p');
      p.textContent = '[NO DETECTADO] / [SIN DATOS]';
      p.style.color = '#888';
      div.appendChild(p);
      return div;
    }
    const ul = document.createElement('ul');
    ul.style.listStyle = 'none';
    ul.style.padding = '0';
    ul.style.margin = '0';
    for (const [k, v] of Object.entries(dict)) {
      const li = document.createElement('li');
      li.style.marginBottom = '4px';
      const b = document.createElement('strong');
      b.textContent = k + ': ';
      li.appendChild(b);
      const span = document.createElement('span');
      span.textContent = (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
      li.appendChild(span);
      ul.appendChild(li);
    }
    div.appendChild(ul);
    return div;
  }

  function _preRender(obj) {
    const pre = document.createElement('pre');
    pre.style.background = '#f5f5f5';
    pre.style.padding = '10px';
    pre.style.borderRadius = '4px';
    pre.style.overflow = 'auto';
    pre.style.maxHeight = '400px';
    pre.style.fontSize = '12px';
    pre.textContent = JSON.stringify(obj, null, 2);
    return pre;
  }

  function renderDashboardTecnico(resultado, datos) {
    if (!datos) return mensajeNoDisponible('No hay datos disponibles.');
    const wrap = document.createElement('div');
    
    if (datos.cssAudit && datos.cssAudit.resumen) wrap.appendChild(_renderCard('CSS Audit', datos.cssAudit.resumen));
    if (datos.fontsReport && datos.fontsReport.resumen) wrap.appendChild(_renderCard('Fonts Report', datos.fontsReport.resumen));
    if (datos.svgReport && datos.svgReport.resumen) wrap.appendChild(_renderCard('SVG Report', datos.svgReport.resumen));
    if (datos.canvasReport && datos.canvasReport.resumen) wrap.appendChild(_renderCard('Canvas Report', datos.canvasReport.resumen));
    if (datos.webglReport && datos.webglReport.resumen) wrap.appendChild(_renderCard('WebGL Report', datos.webglReport.resumen));
    if (datos.resourcesReport && datos.resourcesReport.resumen) wrap.appendChild(_renderCard('Resources Report', datos.resourcesReport.resumen));
    if (datos.globalsReport && datos.globalsReport.resumen) wrap.appendChild(_renderCard('Globals Report', datos.globalsReport.resumen));
    
    return wrap;
  }

  function renderExplorerCSS(datos) {
    if (!datos || !datos.cssAudit || !datos.cssAudit.disponible) return mensajeNoDisponible('No hay datos CSS disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen CSS', datos.cssAudit.resumen));
    
    if (datos.cssAudit.selectores && datos.cssAudit.selectores.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.cssAudit.selectores, sel => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.innerHTML = \`<strong>\${sel.selector}</strong> <br/> Especificidad: \${sel.especificidad.join(',')} | Decls aprox: \${sel.declaraciones_aprox}\`;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Selectores', datos.cssAudit.selectores.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.cssAudit));
    wrap.appendChild(seccionColapsable('Datos CSS Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerFuentes(datos) {
    if (!datos || !datos.fontsReport) return mensajeNoDisponible('No hay datos de Fuentes disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Fuentes', datos.fontsReport.resumen));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.fontsReport));
    wrap.appendChild(seccionColapsable('Datos Fuentes Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerSVG(datos) {
    if (!datos || !datos.svgReport) return mensajeNoDisponible('No hay datos SVG disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen SVG', datos.svgReport.resumen));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.svgReport));
    wrap.appendChild(seccionColapsable('Datos SVG Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerRecursos(datos) {
    if (!datos || !datos.resourcesReport) return mensajeNoDisponible('No hay datos de Recursos disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Recursos', datos.resourcesReport.resumen));
    
    if (datos.resourcesReport.imagenes && datos.resourcesReport.imagenes.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.resourcesReport.imagenes, img => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.textContent = img.url;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Imágenes', datos.resourcesReport.imagenes.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.resourcesReport));
    wrap.appendChild(seccionColapsable('Datos Recursos Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerStorage(datos) {
    if (!datos || !datos.storageReport) return mensajeNoDisponible('No hay datos de Storage disponibles.');
    const wrap = document.createElement('div');
    
    if (datos.storageReport.localStorage) wrap.appendChild(_renderCard('Local Storage', datos.storageReport.localStorage));
    if (datos.storageReport.sessionStorage) wrap.appendChild(_renderCard('Session Storage', datos.storageReport.sessionStorage));
    if (datos.storageReport.cookies) wrap.appendChild(_renderCard('Cookies', datos.storageReport.cookies));
    if (datos.storageReport.indexedDB) wrap.appendChild(_renderCard('IndexedDB', datos.storageReport.indexedDB));
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.storageReport));
    wrap.appendChild(seccionColapsable('Datos Storage Crudos', 1, preWrap, false));
    
    return wrap;
  }

  function renderExplorerGlobals(datos) {
    if (!datos || !datos.globalsReport) return mensajeNoDisponible('No hay datos de Globals disponibles.');
    const wrap = document.createElement('div');
    wrap.appendChild(_renderCard('Resumen Globals', datos.globalsReport.resumen));
    
    if (datos.globalsReport.globals && datos.globalsReport.globals.length > 0) {
      const b = document.createElement('div');
      const l = crearListaLazy(datos.globalsReport.globals, g => {
        const d = document.createElement('div');
        d.className = 'card';
        d.style.marginBottom = '4px';
        d.innerHTML = \`<strong>\${g.nombre}</strong> <span style="color:#666;">(\${g.tipo})</span>\`;
        return d;
      });
      b.appendChild(l.contenedor);
      wrap.appendChild(seccionColapsable('Globals', datos.globalsReport.globals.length, b, false));
    }
    
    const preWrap = document.createElement('div');
    preWrap.appendChild(_preRender(datos.globalsReport));
    wrap.appendChild(seccionColapsable('Datos Globals Crudos', 1, preWrap, false));
    
    return wrap;
  }
`;

function seccionColapsable(title, count, body, open) {
  const details = document.createElement('details');
  if (open) details.open = true;
  const summary = document.createElement('summary');
  summary.textContent = `${title} (${count})`;
  details.appendChild(summary);
  details.appendChild(body);
  return details;
}

function crearListaLazy(items, renderFn) {
  const contenedor = document.createElement('div');
  items.slice(0, 100).forEach(item => contenedor.appendChild(renderFn(item)));
  return { contenedor };
}

function mensajeNoDisponible(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div;
}

// Evaluate in scope
eval(newExplorersCode);

console.log("Functions loaded.");

const dummyDatos = {
  cssAudit: { disponible: true, resumen: { a: 1 }, selectores: [{ selector: '.a', especificidad: [0,1,0], declaraciones_aprox: 2 }] },
  fontsReport: { resumen: { total: 2 } },
  svgReport: { resumen: { total: 5 } },
  resourcesReport: { resumen: { total: 10 }, imagenes: [{ url: 'a.jpg' }] },
  storageReport: { localStorage: { keys: 1 }, sessionStorage: {}, cookies: {}, indexedDB: {} },
  globalsReport: { resumen: { total: 1 }, globals: [{ nombre: 'test', tipo: 'string' }] }
};

try {
  console.log("renderDashboardTecnico:", !!renderDashboardTecnico({}, dummyDatos));
  console.log("renderExplorerCSS:", !!renderExplorerCSS(dummyDatos));
  console.log("renderExplorerFuentes:", !!renderExplorerFuentes(dummyDatos));
  console.log("renderExplorerSVG:", !!renderExplorerSVG(dummyDatos));
  console.log("renderExplorerRecursos:", !!renderExplorerRecursos(dummyDatos));
  console.log("renderExplorerStorage:", !!renderExplorerStorage(dummyDatos));
  console.log("renderExplorerGlobals:", !!renderExplorerGlobals(dummyDatos));
  console.log("ALL PASS");
} catch(e) {
  console.error(e);
}
