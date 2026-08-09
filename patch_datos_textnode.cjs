const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(
  /const s = contexto \? contexto\.getComputedCacheado\(el\) : getComputedStyle\(el\);/,
  `const s = el.nodeType === 1 ? (contexto ? contexto.getComputedCacheado(el) : getComputedStyle(el)) : (contexto ? contexto.getComputedCacheado(el.parentElement || document.body) : getComputedStyle(el.parentElement || document.body));`
);

fs.writeFileSync('content.js', code);
