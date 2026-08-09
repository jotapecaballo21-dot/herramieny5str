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
        <!-- 1. Bloque legítimo con clase cde-* -->
        <header class="cde-preview-bar" id="my-header">
            <h1>🎯 Copiador de Diseño Exacto</h1>
            <!-- 3. Elementos SVG e Imágenes -->
            <svg viewBox="0 0 100 100"><path d="M10 10 H 90 V 90 H 10 Z" fill="red"/></svg>
            <img src="test.jpg" width="100" height="100" alt="Test Image">
            <div class="cde-inner-block">Inner block</div>
            <div class="deep">
                <div class="deeper">
                    <span class="deepest cde-test-class">Deep text</span>
                </div>
            </div>
        </header>
        
        <main id="main-content">
            <p>Some other content</p>
        </main>
        
        <!-- 2. UI real del Inspector -->
        <div id="cde-highlight-box"></div>
        <div id="cde-panel-host">
            <div class="cde-panel-inner">Panel content</div>
        </div>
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

window.CDEContextGenerator = {};

eval(code);

const header = document.querySelector('header');
const toolPanel = document.querySelector('#cde-panel-host');
const main = document.querySelector('main');
const wrapper = document.querySelector('#wrapper');

const results = [];

function check(testName, element, expectedNodosIncluidosMin, expectedExcluidos, expectedSvgs, expectedImages) {
    const result = window.CDEPromptBuilder.construirPrompt({}, "", "reconstruir", "Genérico", "Profesional", {targetElement: element});
    
    let nodosOriginales = 0, nodosIncluidos = 0, nodosExcluidos = 0, svgs = 0, imagenes = 0;
    
    const structMatch = result.match(/Nodos originales: (\d+)\nNodos incluidos: (\d+)\n(?:ADVERTENCIA: (\d+) nodos|Nodos excluidos: (\d+))/);
    if (structMatch) {
        nodosOriginales = parseInt(structMatch[1]);
        nodosIncluidos = parseInt(structMatch[2]);
        nodosExcluidos = structMatch[3] ? parseInt(structMatch[3]) : parseInt(structMatch[4]);
    }

    const recMatch = result.match(/RECURSOS ENCONTRADOS: \d+ \(SVG: (\d+), Imágenes: (\d+)\)/);
    if (recMatch) {
        svgs = parseInt(recMatch[1]);
        imagenes = parseInt(recMatch[2]);
    }
    
    const pass = nodosIncluidos >= expectedNodosIncluidosMin && nodosExcluidos === expectedExcluidos && svgs === expectedSvgs && imagenes === expectedImages;
    results.push({ testName, pass, nodosOriginales, nodosIncluidos, nodosExcluidos, svgs, imagenes, resultStr: result });
}

// Test 1: cde-preview-bar
check("cde-preview-bar legítimo", header, 8, 0, 1, 1);

// Test 2: Tool UI (cde-panel-host)
check("UI real de la herramienta", toolPanel, 0, 0, 0, 0);

// Test 3: Wrapper containing both legitimate and tool UI
check("Wrapper con sitio y herramienta", wrapper, 10, 4, 1, 1); // 4 tool nodes: highlight-box, panel-host, panel-inner, toast

console.log("=== REPORTE DE AUDITORÍA ===");
results.forEach(r => {
    console.log(`\nPrueba: ${r.testName}`);
    console.log(`PASS: ${r.pass}`);
    console.log(`Nodos Originales: ${r.nodosOriginales}, Incluidos: ${r.nodosIncluidos}, Excluidos: ${r.nodosExcluidos}`);
    console.log(`SVG: ${r.svgs}, Imágenes: ${r.imagenes}`);
    if (!r.pass) {
        console.log("Salida truncada:");
        console.log(r.resultStr.substring(0, 500));
    }
});

