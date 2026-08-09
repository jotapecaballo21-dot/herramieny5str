const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;

const code = fs.readFileSync('content.js', 'utf8');

const html = `
<!DOCTYPE html>
<html>
<head></head>
<body>
    <div id="wrapper">
        <header class="cde-preview-bar" id="my-header">
            <h1>🎯 Copiador de Diseño Exacto</h1>
        </header>
    </div>
</body>
</html>
`;

const dom = new JSDOM(html);
const document = dom.window.document;
const window = dom.window;
global.window = window;
global.document = document;
global.chrome = {
    runtime: {
        onMessage: { addListener: () => {} },
        sendMessage: () => {}
    }
};

window.CDEApiInspector = {
    obtenerCapturas: () => [
        { dominio: 'api.example.com', req: { url: 'https://api.example.com/v1/data', method: 'GET' }, res: { status: 200 } },
        { dominio: 'analytics.example.com', req: { url: 'https://analytics.example.com/track', method: 'POST' }, res: { status: 200 } }
    ]
};

// Evaluate the patched content.js
eval(code);

console.log("content.js loaded successfully without syntax errors.");

