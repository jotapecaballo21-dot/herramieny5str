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

// Test isToolElement via indirect checks or exposing it if possible
// We can test by calling window.CDEPromptBuilder.construirPrompt(..., {targetElement: header})

const result = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: header});

console.log("=== PROMPT RESULT FOR .cde-preview-bar ===");
console.log(result.substring(0, 1500));
console.log("...");

// Also check tool panel
const toolResult = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: toolPanel});
console.log("\n=== PROMPT RESULT FOR tool panel ===");
console.log(toolResult.substring(0, 500));

