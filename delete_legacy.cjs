const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

// Find and remove mostrarPanelIcono
const iconoRegex = /\/\/ ---------- PANEL: ÍCONO ----------\n\s*async function mostrarPanelIcono\(svg\) \{[\s\S]*?\/\/ ---------- PANEL: ELEMENTO ÚNICO \(texto o bloque\) ----------/;
if (iconoRegex.test(code)) {
    code = code.replace(iconoRegex, '// ---------- PANEL: ELEMENTO ÚNICO (texto o bloque) ----------');
}

// Find and remove mostrarPanelGrupo
const grupoRegex = /\/\/ ---------- PANEL: GRUPO DE BLOQUES ----------\n\s*async function mostrarPanelGrupo\(grupo\) \{[\s\S]*?\/\/ ---------- PANEL: ANÁLISIS DE PÁGINA \(Ronda 14\) ----------/;
if (grupoRegex.test(code)) {
    code = code.replace(grupoRegex, '// ---------- PANEL: ANÁLISIS DE PÁGINA (Ronda 14) ----------');
}

fs.writeFileSync('content.js', code);
