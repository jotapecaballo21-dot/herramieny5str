const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

code = code.replace(
  /rootClasses = rootEl\.className && typeof rootEl\.className === 'string' \? `\.\$\{rootEl\.className\.trim\(\)\.split\(\/\\s\+\/\)\.join\('\.'\)\}` : '\[NO DETECTADO\]';/,
  `
  let clsName = rootEl.className;
  if (clsName && typeof clsName !== 'string' && clsName.baseVal !== undefined) {
      clsName = clsName.baseVal;
  }
  rootClasses = clsName && typeof clsName === 'string' ? \`.\${clsName.trim().split(/\\s+/).join('.')}\` : '[NO DETECTADO]';
  if (rootClasses === '.') rootClasses = '[NO DETECTADO]';
  `
);

fs.writeFileSync('prompt-builder.js', code);
