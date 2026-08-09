const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js', 'utf8');

const regex = /        animations: \{[\s\S]*?\},/m;
const match = code.match(regex);

if (match) {
  const replacement = match[0] + `
        accessibility: isElement ? {
          'Role': domNode.getAttribute('role') || '—',
          'Aria-Label': domNode.getAttribute('aria-label') || '—',
          'Aria-Labelledby': domNode.getAttribute('aria-labelledby') || '—',
          'Aria-Describedby': domNode.getAttribute('aria-describedby') || '—',
          'Aria-Hidden': domNode.getAttribute('aria-hidden') || '—',
          'Aria-Expanded': domNode.getAttribute('aria-expanded') || '—',
          'Tabindex': domNode.getAttribute('tabindex') || '—',
          'Title': domNode.getAttribute('title') || '—',
          'Alt': domNode.getAttribute('alt') || '—'
        } : null,`;
  code = code.replace(regex, replacement);
  fs.writeFileSync('design-snapshot.js', code);
  console.log("A11y props added");
} else {
  console.log("Could not find animations block to append to");
}
