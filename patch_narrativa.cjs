const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js', 'utf8');

const target = `    const narrativa = generarNarrativaExplicativaIA(el, snapshot);`;

const replacement = `    const narrativa = (window.CDEPromptBuilder && window.CDEPromptBuilder.construirPrompt) ? 
        window.CDEPromptBuilder.construirPrompt({}, '', 'reconstruir', 'Genérico', 'Profesional', { targetElement: el }) 
        : generarNarrativaExplicativaIA(el, snapshot);`;

if (code.includes(target)) {
    code = code.replace(target, replacement);
    fs.writeFileSync('design-snapshot.js', code);
    console.log("Patched narrativa to use CDEPromptBuilder!");
} else {
    console.log("Narrativa target not found!");
}
