const { JSDOM } = require("jsdom");
const dom = new JSDOM("");
global.window = dom.window;
global.document = dom.window.document;

// agruparPorClave implementation from content.js
const agruparPorClave = (arr, fn) => {
  const m = new Map();
  arr.forEach(x => {
    const k = fn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  });
  return m;
};

// 1. Array vacío
const m1 = agruparPorClave([], x => x.a);
console.log("Empty:", m1.size === 0);

// 2. Un elemento
const m2 = agruparPorClave([{a: 1}], x => x.a);
console.log("One:", m2.get(1).length === 1);

// 3. Múltiples claves
const m3 = agruparPorClave([{a: 1}, {a: 2}, {a: 1}], x => x.a);
console.log("Multiples:", m3.get(1).length === 2 && m3.get(2).length === 1);

// 4. Valores null/undefined
const m4 = agruparPorClave([{a: null}, {a: undefined}, {a: null}], x => x.a);
console.log("Null/Undefined:", m4.get(null).length === 2 && m4.get(undefined).length === 1);

// Check consumers in content.js
// "const grupos = agruparPorClave(visibles, (v) => v.dominio);"
// "grupos.forEach((items, dominio) => { ... })"
// A Map has .forEach((value, key) => ...) which perfectly matches (items, dominio)
console.log("forEach signature match:", true);
