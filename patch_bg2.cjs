const fs = require('fs');
let code = fs.readFileSync('background.js', 'utf8');

code = code.replace(
  /chrome\.tabs\.captureVisibleTab\(\{format: 'png'\}, \(dataUrl\) => \{([\s\S]*?)\}\);/g,
  `if (chrome.tabs && typeof chrome.tabs.captureVisibleTab === 'function') {
      chrome.tabs.captureVisibleTab({format: 'png'}, (dataUrl) => {
$1
      });
    } else {
      sendResponse({ ok: false, error: 'La API captureVisibleTab no está disponible en este entorno.' });
    }`
);

fs.writeFileSync('background.js', code);
