const fs = require('fs');
let code = fs.readFileSync('background.js', 'utf8');

code = code.replace(
  /if \(msg\.action === 'capture-tab'\) \{[\s\S]*?return true;\s*\}/,
  `if (msg.action === 'capture-tab') {
    if (chrome.tabs && typeof chrome.tabs.captureVisibleTab === 'function') {
      chrome.tabs.captureVisibleTab({format: 'png'}, (dataUrl) => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ ok: true, dataUrl });
        }
      });
    } else {
      sendResponse({ ok: false, error: 'La API captureVisibleTab no está disponible en este entorno.' });
    }
    return true;
  }`
);

fs.writeFileSync('background.js', code);
