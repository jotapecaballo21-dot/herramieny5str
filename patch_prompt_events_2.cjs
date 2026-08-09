const fs = require('fs');
let code = fs.readFileSync('prompt-builder.js', 'utf8');

const regexToReplace = /\[AUDITORÍA DE PÉRDIDA ESTRUCTURAL\][\s\S]*?'Nodos excluidos: 0'}/;

const replacement = `[AUDITORÍA DE PÉRDIDA ESTRUCTURAL]
Nodos originales: \${nodosOriginales}
Nodos incluidos: \${nodosIncluidos}
\${nodosOriginales > nodosIncluidos ? \`ADVERTENCIA: \${nodosOriginales - nodosIncluidos} nodos fueron excluidos del prompt (posible ruido o CSS de herramienta).\` : 'Nodos excluidos: 0'}

[AUDITORÍA DE EVENTOS]
\${eventAudit.status || \`Eventos totales detectados: \${eventAudit.totales}
Eventos directamente relacionados/descendientes: \${eventAudit.relevantes}
Eventos globales irrelevantes (excluidos): \${eventAudit.globalesIrrelevantes}
Eventos de herramienta (excluidos): \${eventAudit.herramienta}
Eventos no determinables (excluidos): \${eventAudit.noDeterminables}
Eventos incluidos en Prompt IA: \${eventAudit.relevantes}\`}`;

code = code.replace(regexToReplace, replacement);

const regexBehavior = /\${hasRelevantEvents \? `\[VERIFICADO\] EVENTOS ASOCIADOS:\\n\${extraContext}` : '\[NO DETECTADO\] No se detectaron listeners directos en el componente o sus descendientes \(se excluyó telemetría y eventos globales\)\.'}/;

const replacementBehavior = `\${hasRelevantEvents ? extraContext : (eventAudit.totales > 0 ? '[VERIFICADO] No se detectaron listeners directamente asociados al componente seleccionado.\\nLos eventos globales de la página fueron excluidos por no tener relación demostrable con el componente.' : '[NO EXISTEN EVENTOS RELEVANTES] O el análisis de eventos no estuvo disponible.')}`;

code = code.replace(regexBehavior, replacementBehavior);

fs.writeFileSync('prompt-builder.js', code);
