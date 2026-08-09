const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

code = code.replace(
  /if \(el\.className && typeof el\.className === 'string'\) \{/,
  `
        let clsTool = el.className;
        if (clsTool && typeof clsTool !== 'string' && clsTool.baseVal !== undefined) clsTool = clsTool.baseVal;
        if (clsTool && typeof clsTool === 'string') {
`
);
// replace classes -> clsTool
code = code.replace(
  /const classes = el\.className\.split\(\/\\s\+\/\);/,
  `const classes = clsTool.split(/\\s+/);`
);

fs.writeFileSync('prompt-builder.js', code);
