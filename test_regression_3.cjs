const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;

const code = fs.readFileSync('prompt-builder.js', 'utf8');

const html = `
<!DOCTYPE html>
<html>
<head></head>
<body>
    <div id="wrapper">
        <header class="cde-preview-bar" id="my-header">
            <h1>🎯 Copiador de Diseño Exacto</h1>
        </header>
        
        <!-- Tool Elements injected into wrapper -->
        <div id="cde-highlight-box"></div>
        <div id="toast"></div>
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

const wrapper = document.querySelector('#wrapper');

const result = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: wrapper});

console.log("=== PROMPT RESULT FOR #wrapper ===");
let match = result.match(/\[AUDITORÍA DE PÉRDIDA ESTRUCTURAL\][\s\S]*?(?=\[)/);
console.log(match ? match[0] : "Not found");
match = result.match(/RUIDO ELIMINADO:[\s\S]*?(?=\n)/);
console.log(match ? match[0] : "Not found");

