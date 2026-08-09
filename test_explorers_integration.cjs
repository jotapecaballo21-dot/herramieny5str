const fs = require('fs');
const { JSDOM } = require("jsdom");
const code = fs.readFileSync('content.js', 'utf8');

const html = `<!DOCTYPE html><html><head></head><body><div id="cde-panel"></div></body></html>`;
const dom = new JSDOM(html);
global.window = dom.window;
global.document = dom.window.document;
global.chrome = { runtime: { onMessage: { addListener: () => {} }, sendMessage: () => {} } };

try {
    eval(code);
    console.log("No syntax errors after patch.");
} catch(e) {
    console.error("Eval error", e);
}
