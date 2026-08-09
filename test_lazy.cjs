const { JSDOM } = require("jsdom");
const dom = new JSDOM("");
global.window = dom.window;
global.document = dom.window.document;

function crearListaLazy(items, renderFn) {
  const contenedor = document.createElement('div');
  contenedor.style.display = 'flex';
  contenedor.style.flexDirection = 'column';
  contenedor.style.gap = '4px';
  items.slice(0, 100).forEach(item => contenedor.appendChild(renderFn(item)));
  if (items.length > 100) {
    const mas = document.createElement('div');
    mas.textContent = `...y ${items.length - 100} más`;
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
  summary.textContent = `${title} (${count})`;
  details.appendChild(summary);
  details.appendChild(body);
  return details;
}

const items = Array.from({length: 150}, (_, i) => i);
const list = crearListaLazy(items, (item) => {
    const d = document.createElement('div');
    d.textContent = item;
    return d;
});
console.log("Lazy list size:", list.contenedor.children.length);
console.log("Contains 'y 50 más':", list.contenedor.lastElementChild.textContent === '...y 50 más');

const body = document.createElement('div');
const colapsible = seccionColapsable('Título', 150, body, false);
console.log("Colapsible element:", colapsible.tagName);
console.log("Summary text:", colapsible.querySelector('summary').textContent);
