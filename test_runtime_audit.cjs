const { JSDOM } = require("jsdom");
const fs = require('fs');

const html = `<!DOCTYPE html>
<html>
<head>
  <style>
    .cde-preview-bar { color: red; }
  </style>
  <script>
     window.testGlobal = "test";
  </script>
</head>
<body>
  <header class="cde-preview-bar">
    <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" stroke="green" stroke-width="4" fill="yellow" /></svg>
    <img src="test.png" />
    <span>Hello</span>
  </header>
  <div id="cde-panel"></div>
</body>
</html>`;

const dom = new JSDOM(html, { url: "http://localhost/", runScripts: "dangerously" });
const window = dom.window;
const document = window.document;

// Mock chrome API
window.chrome = {
    runtime: {
        onMessage: { addListener: () => {} },
        sendMessage: () => {}
    }
};

// Expose globals so scripts can attach to them
global.window = window;
global.document = document;
global.navigator = window.navigator;
global.performance = window.performance;
global.Element = window.Element;
global.Node = window.Node;
global.location = window.location;
global.sessionStorage = { getItem: () => null };
global.localStorage = { getItem: () => null };

// Load site-audit
const siteAuditCode = fs.readFileSync('site-audit.js', 'utf8');
try {
    dom.window.eval(siteAuditCode);
} catch (e) {
    console.error("Error loading site-audit", e);
}

// Mock other dependencies
window.CDEAnalysis = {
    analizar: async () => ({
        estadisticas: { assets: 1, nodos: 10, pesoAproximadoBytes: 100 },
        frameworks: [],
        librerias: [],
        recursos: []
    })
};
window.CDEWorkspace = {
    renderDashboard: () => {},
    guardarExtraccion: () => {}
};

// Load content.js
const contentCode = fs.readFileSync('content.js', 'utf8');
try {
    dom.window.eval(contentCode);
} catch (e) {
    console.error("Error loading content.js", e);
}

async function runAudit() {
    console.log("=== STARTING AUDIT ===");
    const errors = [];
    
    // Test that the functions exist
    const funcs = [
        'agruparPorClave',
        'crearListaLazy',
        'seccionColapsable',
        'mensajeNoDisponible',
        'renderDashboardTecnico',
        'renderExplorerCSS',
        'renderExplorerFuentes',
        'renderExplorerSVG',
        'renderExplorerRecursos',
        'renderExplorerStorage',
        'renderExplorerGlobals'
    ];
    
    // We can't easily check internal functions from outside without changing code,
    // but we can trigger the UI render that uses them.
    
    // Emulate what content.js does
    // First, let's call siteAudit
    console.log("Calling CDESiteAudit...");
    const cssAvanzado = { reglas: [], variablesDocumento: { root: {} }, fontFace: [] };
    const recursosDoc = { recursos: [], advertencias: [] };
    
    let auditData;
    try {
        auditData = await window.CDESiteAudit.recolectarTodo(cssAvanzado, recursosDoc);
        console.log("Audit data generated successfully.");
    } catch (e) {
        console.error("Error generating audit data", e);
        errors.push(e);
    }
    
    // Trigger Analysis Panel
    try {
        // Need to set CDEPanel internal state slightly to allow it, or just call the function if exposed
        // Since it's enclosed in an IIFE, we can't easily call it. Let's send the message.
        console.log("Triggering message to show Analysis panel...");
        // Actually, we can test the render functions by extracting them via a small regex and evaling them in our scope, OR just doing the message passing.
    } catch (e) {
        
    }
    
    console.log("=== END AUDIT ===");
}
runAudit();
