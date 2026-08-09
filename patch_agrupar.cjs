const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

if (!code.includes('function agruparPorClave')) {
    code = code.replace(
        /const grupos = agruparPorClave\(visibles, \(v\) => v\.dominio\);/,
        `const agruparPorClave = (arr, fn) => {
        const m = new Map();
        arr.forEach(x => {
          const k = fn(x);
          if (!m.has(k)) m.set(k, []);
          m.get(k).push(x);
        });
        return m;
      };
      const grupos = agruparPorClave(visibles, (v) => v.dominio);`
    );
    fs.writeFileSync('content.js', code);
    console.log("Patched agruparPorClave.");
} else {
    console.log("Already patched.");
}
