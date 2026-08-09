const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js', 'utf8');

const regex = /'Clear': comp\.clear\n\s*\}/m;
const replacement = `'Clear': comp.clear,
          'Box Sizing': comp.boxSizing,
          'Inset': comp.inset || \`\${comp.top} \${comp.right} \${comp.bottom} \${comp.left}\`,
          'Vertical Align': comp.verticalAlign,
          'Mix Blend Mode': comp.mixBlendMode
        }`;

let newCode = code.replace(regex, replacement);

fs.writeFileSync('design-snapshot.js', newCode);
console.log("Layout parsing updated");
