const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const target = `    let extraContext = '';
    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        extraContext += '\\n\\n[VERIFICADO] DEPENDENCIAS RELEVANTES:\\n' + apiBlock.trim();
    }`;

const replacement = `    let extraContext = '';
    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        
        // Filtrado inteligente de telemetría y eventos globales
        const filteredBlock = apiBlock.split('\\n').filter(line => {
            const lower = line.toLowerCase();
            // Filtrar ruido de document/window a menos que sea un click (que podría ser un outside click handler)
            if ((lower.includes('window') || lower.includes('document')) && 
                (lower.includes('mousemove') || lower.includes('scroll') || lower.includes('resize') || lower.includes('keydown'))) {
                return false;
            }
            if (lower.includes('google-analytics') || lower.includes('gtag') || lower.includes('fbq') || lower.includes('telemetry') || lower.includes('beacon')) {
                return false;
            }
            return true;
        }).join('\\n');

        extraContext += '\\n\\n[VERIFICADO] EVENTOS Y DEPENDENCIAS DEL COMPONENTE:\\n' + filteredBlock.trim();
    }`;

if (code.includes(target)) {
    code = code.replace(target, replacement);
    fs.writeFileSync('prompt-builder.js', code);
    console.log("Telemetry filtering added!");
} else {
    console.log("Telemetry target not found!");
}
