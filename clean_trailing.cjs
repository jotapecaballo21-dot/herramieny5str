const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

// Find the IIFE closing and cut off anything after it
const iifeClose = '})();';
const lastIndex = code.lastIndexOf(iifeClose);

if (lastIndex !== -1) {
  code = code.substring(0, lastIndex + iifeClose.length) + '\n';
  fs.writeFileSync('content.js', code);
}
