const fs = require('fs');
const code = fs.readFileSync('design-snapshot.js', 'utf8');

let depth = 0;
let lines = code.split('\n');
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  for (let j = 0; j < line.length; j++) {
    if (line[j] === '{') depth++;
    if (line[j] === '}') depth--;
  }
  if (line.includes('return {') && line.includes('capturar: capturar')) {
    console.log(`Depth at return is ${depth}`);
  }
}
