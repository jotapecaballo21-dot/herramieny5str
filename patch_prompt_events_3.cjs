const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regexToReplace = /\[AUDITORÍA DE EVENTOS\][\s\S]*?Eventos incluidos en Prompt IA: \${eventAudit\.relevantes}`}/;

const replacement = `[AUDITORÍA DE EVENTOS]
\${eventAudit.status || \`Eventos totales detectados en la página: \${eventAudit.totales}
Eventos directamente relacionados con el componente: \${eventAudit.relevantes}
Eventos de descendientes: \${eventAudit.descendientes}
Eventos delegados relevantes: \${eventAudit.delegados}
Eventos globales irrelevantes: \${eventAudit.globalesIrrelevantes}
Eventos pertenecientes a la herramienta: \${eventAudit.herramienta}
Eventos no determinables: \${eventAudit.noDeterminables}
Eventos incluidos en el Prompt IA: \${eventAudit.relevantes + eventAudit.descendientes + eventAudit.delegados}
Eventos excluidos: \${eventAudit.globalesIrrelevantes + eventAudit.herramienta + eventAudit.noDeterminables}\`}`;

code = code.replace(regexToReplace, replacement);

fs.writeFileSync('prompt-builder.js', code);
