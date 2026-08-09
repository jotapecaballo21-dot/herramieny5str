const fs = require('fs');
let code = fs.readFileSync('background.js', 'utf8');

code = code.replace(
  /chrome\.tabs\.captureVisibleTab\(null, \{format: 'png'\}, \(dataUrl\) => \{/,
  `chrome.tabs.captureVisibleTab({format: 'png'}, (dataUrl) => {`
);

fs.writeFileSync('background.js', code);
