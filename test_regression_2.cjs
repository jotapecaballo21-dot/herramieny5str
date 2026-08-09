const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;

const code = fs.readFileSync('prompt-builder.js', 'utf8');

const html = `
<!DOCTYPE html>
<html>
<head></head>
<body>
    <header class="cde-preview-bar" id="my-header">
        <h1>🎯 Copiador de Diseño Exacto</h1>
        <svg viewBox="0 0 100 100"><path d="M10 10 H 90 V 90 H 10 Z" fill="red"/></svg>
        <img src="test.jpg" width="100" height="100">
        <div class="cde-inner-block">Inner block</div>
    </header>
    
    <!-- Tool Elements -->
    <div id="cde-highlight-box"></div>
    <div id="cde-panel-host">
        <div class="cde-panel-inner">Panel content</div>
    </div>
</body>
</html>
`;

const dom = new JSDOM(html);
const document = dom.window.document;
const window = dom.window;
global.window = window;
global.document = document;

// Mock context generator 
window.CDEContextGenerator = {};

// Load prompt builder
eval(code);

const header = document.querySelector('header');
const toolPanel = document.querySelector('#cde-panel-host');

const result = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: header});

console.log("=== PROMPT RESULT FOR .cde-preview-bar ===");
let match = result.match(/\[AUDITORÍA DE PÉRDIDA ESTRUCTURAL\][\s\S]*?(?=\[)/);
console.log(match ? match[0] : "Not found");
match = result.match(/RECURSOS ENCONTRADOS:[\s\S]*?(?=\n)/);
console.log(match ? match[0] : "Not found");

const toolResult = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: toolPanel});
console.log("\n=== PROMPT RESULT FOR tool panel ===");
match = toolResult.match(/\[AUDITORÍA DE PÉRDIDA ESTRUCTURAL\][\s\S]*?(?=\[)/);
console.log(match ? match[0] : "Not found");
match = toolResult.match(/RUIDO ELIMINADO:[\s\S]*?(?=\n)/);
console.log(match ? match[0] : "Not found");

