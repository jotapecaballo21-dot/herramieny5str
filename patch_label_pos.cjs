const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

code = code.replace(
  /label\.textContent = `\$\{tag\}\$\{id\}\$\{cls\} \$\{Math\.round\(r\.width\)\}x\$\{Math\.round\(r\.height\)\}`;/g,
  `label.textContent = \`\${tag}\${id}\${cls} \${Math.round(r.width)}x\${Math.round(r.height)}\`;
      if (r.top < 24) {
        label.style.top = '0px';
        label.style.left = '0px';
        label.style.borderRadius = '0 0 4px 0';
      } else {
        label.style.top = '-24px';
        label.style.left = '-2px';
        label.style.borderRadius = '4px 4px 0 0';
      }`
);

fs.writeFileSync('content.js', code);
