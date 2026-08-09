const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(/window\.CDEUbicar = function\(el\) \{/, "window.CDEUbicar = function(el) {\n    if (el && el.nodeType === 3) el = el.parentElement;");

fs.writeFileSync('content.js', code);
