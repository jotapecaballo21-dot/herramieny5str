(() => {
  if (window.CDEPromptBuilder) return;

  const OBJETIVOS = {
    // CATEGORÍA: TRANSFERENCIA EXACTA DE DISEÑO (AI CONTEXT STUDIO)
    'transferir_tipografia': {
      titulo: '🔤 Transferir exactamente esta tipografía',
      descripcion: 'Sustituir la tipografía existente del proyecto por la configuración tipográfica exacta del componente inspeccionado.',
      categoria: 'Transferencia Exacta',
      prompt: `Voy a proporcionarte la configuración tipográfica completa de un componente de referencia.

Quiero que utilices esta información para reemplazar la tipografía existente de mi proyecto.

No quiero una aproximación.

Quiero reproducir exactamente la apariencia visual de la referencia.

### RESTRICCIONES DE TRANSFERENCIA TIPOGRÁFICA ###
No cambies absolutamente nada más.
No modifiques:
HTML, estructura, padding, margin, display, grid, flex, colores externos, bordes, sombras, eventos, SVG, imágenes
Únicamente reemplaza toda la configuración tipográfica.

### RESULTADO ESPERADO ###
La tipografía del proyecto final debe ser visualmente indistinguible de la referencia.`
    },
    'transferir_tamano': {
      titulo: '📐 Transferir exactamente este tamaño',
      descripcion: 'Modificar la geometría, dimensiones y espaciados de un componente existente para coincidir exactamente con la referencia.',
      categoria: 'Transferencia Exacta',
      prompt: `Voy a proporcionarte las dimensiones y propiedades de geometría exactas de un componente de referencia.

Quiero conservar todo el diseño actual.

Únicamente modifica la geometría del componente para que coincida exactamente con la referencia.

### RESTRICCIONES DE GEOMETRÍA Y TAMAÑO ###
No cambies fuentes, colores de texto, colores de fondo, imágenes, eventos ni HTML. Únicamente modifica la geometría, tamaño y posiciones.

### RESULTADO ESPERADO ###
Las dimensiones, márgenes y geometría del componente final deben ser visualmente idénticos a la referencia.`
    },
    'transferir_estilo_visual': {
      titulo: '🎨 Transferir exactamente este estilo visual',
      descripcion: 'Copiar colores, fondos, gradientes, sombras, bordes y efectos visuales de la referencia sin alterar HTML o contenido.',
      categoria: 'Transferencia Exacta',
      prompt: `Voy a proporcionarte la especificación del estilo visual completo de un componente de referencia.

Quiero que apliques este estilo visual a un componente existente de mi proyecto.

No modifiques: contenido, eventos, HTML ni texto.

Únicamente reemplaza el estilo visual (colores, fondos, sombras, bordes y efectos).

### RESULTADO ESPERADO ###
El acabado visual, colores y efectos del componente final deben ser idénticos a la referencia.`
    },
    'transferir_clonar_componente': {
      titulo: '✨ Clonar completamente este componente',
      descripcion: 'Especificación técnica completa 1:1 para transferir un componente entero (HTML, CSS, tipografía, imágenes, SVG, layout) sin simplificaciones.',
      categoria: 'Transferencia Exacta',
      prompt: `Voy a proporcionarte la especificación técnica completa de un componente de referencia.

Quiero que modifiques un componente existente de mi proyecto para que sea visualmente idéntico.

No quiero una recreación aproximada.

No quiero reinterpretaciones.

No quiero simplificaciones.

Quiero una transferencia exacta.

### RESTRICCIONES STRICTAS DE CLONACIÓN ###
No optimices.
No simplifiques.
No cambies la arquitectura.
No elimines nodos.
No sustituyas componentes.
Respeta toda la jerarquía.
Respeta cada dimensión.
Respeta cada fuente.
Respeta cada color.
Respeta cada imagen.
Respeta cada SVG.
Respeta todos los espacios.
Respeta cada borde.
Respeta cada sombra.

### RESULTADO ESPERADO ###
El componente resultante debe ser visualmente indistinguible del componente de referencia.`
    },
    'copiar_funcionalidad_bloque': {
      titulo: '🧩 Copiar la funcionalidad completa de este bloque',
      descripcion: 'Especificación funcional 1:1 de 25 puntos para recrear exactamente la lógica, eventos, estados, jerarquía y comportamiento interactivo del bloque.',
      categoria: 'Transferencia Exacta',
      prompt: `Analiza la siguiente especificación y reemplaza el bloque existente por uno que funcione exactamente igual.

No inventes comportamientos.

Respeta toda la lógica detectada.

Si algún dato no existe, no lo inventes.

Replica el funcionamiento completo del componente.

### INSTRUCCIONES STRICTAS DE RECONSTRUCCIÓN DE FUNCIONALIDAD ###
Usa toda la información proporcionada para reconstruir este componente con un comportamiento idéntico al original. No simplifiques ninguna parte. Respeta exactamente la jerarquía, los eventos, la lógica, los estados, las transiciones, las relaciones entre nodos y el flujo funcional. Si algún comportamiento depende de otros componentes, recrea también esa interacción. El objetivo es obtener un clon funcional del componente, no solo una copia visual.`
    },

    // CATEGORÍAS GENERALES Y DE MAQUETACIÓN
    'reconstruir': {
      titulo: '🎯 Reconstruir Exactamente',
      descripcion: 'Reconstruir el componente o sitio web completo con precisión píxel por píxel.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Tu objetivo principal es RECONSTRUIR de forma fiel y exacta (1:1) el siguiente componente o sitio web. Genera código modular, limpio, completamente funcional y responsive, manteniendo los mismos estilos, espaciados, fuentes, colores y estructura visual identificados en el contexto.'
    },
    'clonar': {
      titulo: '✨ Clonar Componente',
      descripcion: 'Clonar el diseño visual y el comportamiento de la interfaz.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Crea una réplica clonada exacta del diseño visual de la interfaz. Implementa los mismos estados interactivos (hover, active, focus), animaciones, transiciones y adaptaciones responsive identificadas en el contexto.'
    },
    'responsive': {
      titulo: '📱 Versión Responsive',
      descripcion: 'Crear una versión responsive adaptable a móviles, tablets y monitores ultra-wide.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Diseña y genera la versión responsive perfecta para este componente/sitio. Garantiza que funcione impecablemente en pantallas móviles (320px+), tablets (768px+) y monitores desktop (1280px+), ajustando flex/grid, fuentes y paddings según los breakpoints especificados.'
    },
    'crear_componente': {
      titulo: '🧩 Componente Reutilizable',
      descripcion: 'Extraer y aislar un componente independiente y desacoplado.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Extrae del contexto un componente independiente, encapsulado y totalmente reutilizable. Define sus props, tipos TypeScript, estado interno y manejadores de eventos necesarios.'
    },

    // MIGRACIÓN
    'migrar_react': {
      titulo: '⚛️ Migrar React',
      descripcion: 'Convertir el componente/sitio a React con componentes funcionales y Hooks.',
      categoria: 'Migración',
      prompt: 'Convierte este código/contexto a un componente funcional limpio de React con TypeScript. Utiliza React Hooks (useState, useEffect, useMemo) para gestionar el estado y la interactividad.'
    },
    'migrar_vue': {
      titulo: '💚 Migrar Vue 3',
      descripcion: 'Convertir a Vue 3 usando Composition API y <script setup>.',
      categoria: 'Migración',
      prompt: 'Migra este componente/sitio a Vue 3 utilizando Single File Components (.vue), Composition API y <script setup> con TypeScript y CSS scoped.'
    },
    'migrar_angular': {
      titulo: '🅰️ Migrar Angular',
      descripcion: 'Convertir a componentes Angular modernos con standalone components.',
      categoria: 'Migración',
      prompt: 'Transforma este componente a un Standalone Component de Angular con TypeScript, TypeScript interfaces, RxJS si aplica y estilos aislados.'
    },
    'migrar_svelte': {
      titulo: '🔥 Migrar Svelte',
      descripcion: 'Convertir a Svelte 5 / SvelteKit con componentes reactivos.',
      categoria: 'Migración',
      prompt: 'Migra este código a un componente Svelte (.svelte) aprovechando su sintaxis concisa, reactividad nativa y bloque de estilos encapsulados.'
    },
    'convertir_tailwind': {
      titulo: '🎨 Convertir Tailwind',
      descripcion: 'Convertir CSS nativo e inline a clases de utilidad de Tailwind CSS v3/v4.',
      categoria: 'Migración',
      prompt: 'Convierte todo el CSS nativo e inline proporcionado a clases de utilidad exactas de Tailwind CSS. Mantén exactamente las mismas dimensiones, colores, tipografía, bordes y comportamiento responsive.'
    },
    'convertir_bootstrap': {
      titulo: '🅱️ Convertir Bootstrap',
      descripcion: 'Convertir CSS nativo a clases de utilidad e interfaz Bootstrap 5.',
      categoria: 'Migración',
      prompt: 'Transforma la maquetación CSS a componentes y clases del sistema Grid y utilidades de Bootstrap 5.'
    },

    // ANÁLISIS & REFACTORIZACIÓN
    'explicar': {
      titulo: '🧠 Explicar Arquitectura',
      descripcion: 'Explicar la arquitectura, lógica de funcionamiento y flujo de datos.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Analiza detalladamente la información técnica proporcionada y explica la arquitectura general del sistema, patrones de diseño empleados, flujo de datos entre componentes, librerías detectadas y decisiones de maquetación.'
    },
    'optimizar': {
      titulo: '⚡ Optimizar Performance',
      descripcion: 'Optimizar rendimiento de carga, CSS, JavaScript y red.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Revisa las reglas CSS, estructura DOM, eventos y llamadas a APIs para identificar cuellos de botella de rendimiento. Proporciona soluciones concretas para reducir re-renders, eliminar CSS redundante y mejorar las métricas de Core Web Vitals.'
    },
    'refactorizar': {
      titulo: '🛠️ Refactorizar Código',
      descripcion: 'Refactorizar para mejorar legibilidad, mantenibilidad y buenas prácticas.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Propón una refactorización integral del código para mejorar su legibilidad, modularidad y mantenibilidad, aplicando principios SOLID, patrones de diseño modernos y eliminación de código duplicado.'
    },
    'buscar_errores': {
      titulo: '🔍 Buscar Errores',
      descripcion: 'Efectuar un análisis exhaustivo para detectar posibles fallos en el código.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Realiza una revisión técnica minuciosa para encontrar posibles errores de sintaxis, discrepancias de especificación CSS, referencias nulas, memory leaks o problemas en el DOM.'
    },
    'corregir_bugs': {
      titulo: '🐛 Corregir Bugs',
      descripcion: 'Detectar y solucionar fallos de lógica, condiciones de carrera e inconsistencias.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Realiza un análisis exhaustivo para detectar posibles errores de ejecución, fugas de memoria, condiciones de carrera en peticiones asíncronas, o fallos en el manejo de estados de la interfaz. Proporciona el código corregido.'
    },
    'analizar_ux': {
      titulo: '🧪 Analizar UX',
      descripcion: 'Evaluar usabilidad, heurísticas de Nielsen y flujo de usuario.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Efectúa un análisis de Usabilidad y UX basado en las 10 heurísticas de Nielsen. Evalúa la visibilidad del estado del sistema, el control del usuario, la consistencia y proporciona recomendaciones concretas.'
    },
    'analizar_ui': {
      titulo: '🎨 Analizar UI',
      descripcion: 'Evaluar jerarquía visual, espaciados, contraste y alineación.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Realiza un análisis detallado del diseño de interfaz (UI). Revisa la jerarquía tipográfica, la consistencia en el uso de colores y sombras, la alineación en la rejilla y los espacios negativos.'
    },

    // CALIDAD, AUDITORÍA & TOKENS
    'accesible': {
      titulo: '♿ Versión Accesible (A11y)',
      descripcion: 'Asegurar cumplimiento estricto de accesibilidad WCAG 2.1 AA.',
      categoria: 'Calidad & Documentación',
      prompt: 'Audita y refactoriza el componente para garantizar el cumplimiento de WCAG 2.1 AA. Añade roles ARIA adecuados, etiquetas para lectores de pantalla, navegación completa por teclado e indicadores de foco visuales.'
    },
    'optimizar_seo': {
      titulo: '🔎 Optimizar SEO',
      descripcion: 'Mejorar estructura semántica HTML5, metadatos y OpenGraph.',
      categoria: 'Calidad & Documentación',
      prompt: 'Optimiza la estructura semántica HTML5 (header, main, nav, article, section, footer), las etiquetas meta, OpenGraph, JSON-LD estructurado y los atributos alt para mejorar el posicionamiento en motores de búsqueda.'
    },
    'optimizar_performance': {
      titulo: '🚀 Optimizar Performance',
      descripcion: 'Reducir tamaño del bundle, re-renders y optimizar repintado CSS.',
      categoria: 'Calidad & Documentación',
      prompt: 'Identifica y corrige cuellos de botella de rendimiento, elimina propiedades CSS costosas para el compositor (por ejemplo, blur/box-shadow en scroll), implementa lazy-loading en imágenes/SVGs y refactoriza la lógica de re-renders.'
    },
    'storybook': {
      titulo: '📚 Generar Storybook',
      descripcion: 'Crear historias de Storybook (.stories.tsx) con controles e interacciones.',
      categoria: 'Calidad & Documentación',
      prompt: 'Genera las historias de Storybook para este componente usando Component Story Format (CSF 3.0) en TypeScript, definiendo variantes (default, active, disabled, dark mode) y controles interactivos (argTypes).'
    },
    'doc_tecnica': {
      titulo: '📑 Documentación Técnica',
      descripcion: 'Generar especificación técnica de arquitectura, dependencias y APIs.',
      categoria: 'Calidad & Documentación',
      prompt: 'Genera un documento de arquitectura técnica profesional detallando la jerarquía de componentes, contratos de props, tipos TypeScript, flujo de eventos y variables CSS utilizadas.'
    },
    'readme': {
      titulo: '📄 Generar README',
      descripcion: 'Generar README.md listo para repositorio GitHub.',
      categoria: 'Calidad & Documentación',
      prompt: 'Crea un archivo README.md completo para el repositorio en GitHub con insignias, instrucciones de instalación, ejemplos de uso de código, guía de contribución y licencia.'
    },
    'documentar': {
      titulo: '📝 Documentar & README',
      descripcion: 'Generar documentación técnica exhaustiva y un README.md profesional.',
      categoria: 'Calidad & Documentación',
      prompt: 'Escribe un README.md profesional y una documentación técnica detallada que describa la instalación, estructura de archivos, componentes principales, APIs consumidas y variables de entorno del proyecto.'
    },
    'consistencia_visual': {
      titulo: '👁️ Consistencia Visual',
      descripcion: 'Verificar alineación con el sistema de diseño y tokens de diseño.',
      categoria: 'Calidad & Documentación',
      prompt: 'Analiza la consistencia visual del componente respecto a un Design System. Identifica colores o fuentes fuera de la paleta estándar, paddings/márgenes inconsistentes y propone la estandarización mediante Design Tokens.'
    },

    // NUEVOS OBJETIVOS TÉCNICOS (MEJORA AVANZADA ENRICHED SET)
    'reemplazar_fuente': {
      titulo: '🔤 Reemplazar Fuente',
      descripcion: 'Reemplazar la fuente tipográfica de un componente por la especificación extraída.',
      categoria: 'Transferencia Exacta',
      prompt: 'Reemplaza la fuente tipográfica existente del componente por la tipografía especificada en el contexto sin alterar ningún otro aspecto visual ni estructural.'
    },
    'clonar_bloque': {
      titulo: '🧩 Clonar Bloque',
      descripcion: 'Clonar un bloque completo de interfaz con la máxima precisión.',
      categoria: 'Transferencia Exacta',
      prompt: 'Clona este bloque de interfaz de manera exacta, replicando su HTML, CSS, fuentes, espaciados y comportamiento interactivo sin omitir ningún detalle.'
    },
    'modificar_tamano': {
      titulo: '📐 Modificar Tamaño',
      descripcion: 'Ajustar dimensiones y geometría para coincidir exactamente con la referencia.',
      categoria: 'Transferencia Exacta',
      prompt: 'Ajusta las dimensiones, anchos, alturas, paddings y márgenes del componente para que coincidan exactamente con la geometría de la referencia.'
    },
    'recrear_exactamente': {
      titulo: '👑 Recrear Exactamente',
      descripcion: 'Recreación milimétrica punto por punto.',
      categoria: 'Transferencia Exacta',
      prompt: 'Recrea milimétricamente el bloque inspeccionado. No omitas ninguna propiedad CSS, respeta todos los valores exactos y entrega código listo para usar.'
    },
    'mejorar_responsive': {
      titulo: '📱 Mejorar Responsive',
      descripcion: 'Optimizar la adaptación fluida en móviles, tablets y escritorios.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Optimiza la adaptabilidad responsive del componente para que se ajuste fluidamente en pantallas móviles, tablets y monitores de alta resolución.'
    },
    'convertir_css_modules': {
      titulo: '📦 Convertir CSS Modules',
      descripcion: 'Convertir estilos a CSS Modules (.module.css) encapsulados.',
      categoria: 'Migración',
      prompt: 'Transforma los estilos del componente a CSS Modules (.module.css), encapsulando adecuadamente los nombres de clase e importándolos de forma segura.'
    },
    'crear_componente_editable': {
      titulo: '📝 Crear Componente Editable',
      descripcion: 'Crear versión con props y variables editables/configurables.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Transforma este bloque en un componente totalmente configurable donde textos, colores, imágenes y enlaces puedan ser pasados como props o variables.'
    },
    'reparar_diferencias': {
      titulo: '🛠️ Reparar Diferencias',
      descripcion: 'Corregir inconsistencias visuales respecto al diseño de referencia.',
      categoria: 'Análisis & Refactorización',
      prompt: 'Analiza las diferencias entre el diseño actual y la referencia especificada y aplica los ajustes necesarios en el CSS/HTML para reparar cualquier desalineación.'
    },
    'fusionar_diseno': {
      titulo: '🔀 Fusionar con otro Diseño',
      descripcion: 'Combinar la estructura existente con los estilos de la referencia.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Combina la estructura de datos/HTML del componente existente con la identidad de estilo visual, paleta de colores y tipografía de la referencia.'
    },
    'extraer_diseno': {
      titulo: '🎨 Extraer Diseño (Design Tokens)',
      descripcion: 'Extraer únicamente el sistema de tokens visuales.',
      categoria: 'Calidad & Documentación',
      prompt: 'Extrae todos los tokens de diseño (colores, fuentes, espaciados, bordes, sombras y radios) en un formato estructurado de variables CSS o JSON.'
    },
    'crear_variante': {
      titulo: '✨ Crear Variante',
      descripcion: 'Generar una variante visual (Dark, Light, Primary, Accent).',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Crea una variante estética del componente conservando su layout pero ajustando la paleta de colores para ofrecer una versión alternativa limpia.'
    },
    'copiar_comportamiento': {
      titulo: '⚡ Copiar Comportamiento',
      descripcion: 'Replicar la lógica interactiva y estados (hover, active, focus, clicks).',
      categoria: 'Transferencia Exacta',
      prompt: 'Replica exactamente la lógica interactiva del bloque: estados hover, active, focus, animaciones de entrada, eventos de click y transiciones.'
    },
    'copiar_estructura': {
      titulo: '🏛️ Copiar Estructura DOM',
      descripcion: 'Replicar únicamente la jerarquía de etiquetas y clases HTML.',
      categoria: 'Transferencia Exacta',
      prompt: 'Replica con exactitud la jerarquía semántica HTML y estructura de clases del bloque original sin alterar las etiquetas ni el orden de nodos.'
    },
    'copiar_estilos': {
      titulo: '🎨 Copiar Estilos CSS',
      descripcion: 'Extraer y aplicar la hoja de estilos CSS completa.',
      categoria: 'Transferencia Exacta',
      prompt: 'Extrae y genera la hoja de estilos CSS completa y limpia para vestir este componente con la apariencia exacta de la referencia.'
    },
    'crear_version_editable': {
      titulo: '✏️ Crear Versión Editable',
      descripcion: 'Convertir contenido fijo en campos editables en vivo.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Convierte todos los textos e imágenes estáticas del bloque en elementos editables en tiempo real con atributos contenteditable o campos de formulario.'
    },
    'crear_version_responsive': {
      titulo: '📲 Crear Versión Mobile First',
      descripcion: 'Generar maquetación responsive orientada primero a dispositivos móviles.',
      categoria: 'Reconstrucción & Clonación',
      prompt: 'Genera una arquitectura mobile-first para este componente utilizando media queries progresivas (min-width) para escalar limpiamente a desktop.'
    }
  };

  // Aliases para compatibilidad
  const ACCIONES = {};
  Object.keys(OBJETIVOS).forEach(k => {
    ACCIONES[k] = OBJETIVOS[k].prompt;
  });
  ACCIONES['explicar_arquitectura'] = OBJETIVOS['explicar'].prompt;
  ACCIONES['optimizar_css'] = OBJETIVOS['optimizar'].prompt;
  ACCIONES['optimizar_js'] = OBJETIVOS['optimizar'].prompt;
  ACCIONES['migrar'] = OBJETIVOS['migrar_react'].prompt;
  ACCIONES['convertir'] = OBJETIVOS['convertir_tailwind'].prompt;
  ACCIONES['crear_componentes'] = OBJETIVOS['crear_componente'].prompt;
  ACCIONES['generar_readme'] = OBJETIVOS['readme'].prompt;
  ACCIONES['detectar_errores'] = OBJETIVOS['buscar_errores'].prompt;

  function obtenerInstruccionesAI(_nivelDetalle) {
    return `### ⚠️ INSTRUCCIONES OBLIGATORIAS PARA LA IA (RESTRICCIONES) ###
1. **Fidelidad Estructural:** No cambies la jerarquía de componentes ni la estructura HTML/DOM a menos que se solicite explícitamente.
2. **Dimensiones y Tamaños:** Respeta los tamaños, proporciones, paddings y márgenes calculados en las variables y estilos CSS.
3. **Paleta y Tipografía:** Utiliza únicamente los colores, variables CSS y fuentes especificadas en el contexto. No inventes tonos ni fuentes adicionales.
4. **Jerarquía Visual:** Mantén el peso tipográfico, contrastes y jerarquía de encabezados.
5. **Accesibilidad:** Mantén los roles ARIA, labels, atributos alt y foco por teclado existentes.
6. **No Inventar Estilos:** Basate en las reglas CSS reales capturadas. Si falta una propiedad, utiliza valores nativos compatibles.
7. **Código Limpio:** Entrega código modular, limpio, completamente funcional y sin placeholders inconclusos.`;
  }

  function aplicarFormatoIA(promptBase, iaModelo, nivelDetalle = 'Normal') {
    let prefijo;
    let sufijo;

    const instruccionDetalle = nivelDetalle === 'Ingeniería inversa'
      ? 'Aplica un nivel de precisión de INGENIERÍA INVERSA EXACTA (1:1), respetando píxel por píxel el layout, fuentes, colores, variables CSS y jerarquía DOM.'
      : nivelDetalle === 'Ultra'
      ? 'Aplica un análisis ULTRA EXHAUSTIVO considerando todas las métricas de red, almacenamiento, eventos e interfaz.'
      : nivelDetalle === 'Completo'
      ? 'Aplica un análisis COMPLETO cubriendo arquitectura, componentes, CSS y lógica.'
      : nivelDetalle === 'Compacto'
      ? 'Aplica un análisis COMPACTO centrándote en lo esencial.'
      : nivelDetalle === 'Minimal'
      ? 'Sé ultra sintético, directo y sin introducciones.'
      : 'Sé conciso, estructurado y directo en tu respuesta.';

    const aiConstraints = obtenerInstruccionesAI(nivelDetalle);

    switch (iaModelo) {
      case 'Claude':
        prefijo = `<system_instruction>
Eres Claude, un asistente de IA de Anthropic experto en ingeniería de software y desarrollo frontend senior.
${instruccionDetalle}
Analiza el contexto técnico en la etiqueta <contexto> y ejecuta la instrucción en <instruccion> siguiendo estrictamente las restricciones en <restricciones>.
</system_instruction>

<instruccion>
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}
</instruccion>

<restricciones>
${aiConstraints}
</restricciones>

<contexto>
`;
        sufijo = `\n</contexto>`;
        break;

      case 'ChatGPT':
        prefijo = `### ROL Y SISTEMA ###
Actúa como un Desarrollador Frontend Senior y Arquitecto Web de élite de OpenAI.
${instruccionDetalle}

### OBJETIVO DE LA TAREA ###
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

${aiConstraints}

### CONTEXTO TÉCNICO DEL PROYECTO ###
`;
        sufijo = `\n\n### INSTRUCCIONES DE SALIDA ###\nResponde en formato Markdown limpio con bloques de código explícitos y tipados.`;
        break;

      case 'Gemini':
        prefijo = `--- SYSTEM DIRECTIVE (GOOGLE GEMINI) ---
Eres un experto de clase mundial en análisis de sistemas web e ingeniería inversa de UI.
${instruccionDetalle}

--- TAREA PRINCIPAL ---
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

${aiConstraints}

--- DATOS Y CONTEXTO TÉCNICO ---
`;
        sufijo = `\n--- FIN DE CONTEXTO ---`;
        break;

      case 'Copilot':
        prefijo = `// GitHub Copilot - Rol: Frontend Engineer
// ${instruccionDetalle}
// Tarea: ${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

/* RESTRICCIONES DE CÓDIGO
${aiConstraints.replace(/###/g, '')}
*/

/* CONTEXTO TÉCNICO DE LA BASE DE CÓDIGO */
`;
        sufijo = `\n/* Genera código limpio, tipado, modular y listo para producción */`;
        break;

      case 'DeepSeek':
        prefijo = `<thinking>
Analiza profundamente la estructura del código, posibles casos de borde, rendimiento y fidelidad de reconstrucción antes de generar la respuesta.
</thinking>

[SYSTEM ROLE: DeepSeek Senior Fullstack Engineer & Code Auditor]
${instruccionDetalle}

[SOLICITUD]:
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

[RESTRICCIONES]:
${aiConstraints}

[CONTEXTO DE CÓDIGO TÉCNICO]:
`;
        sufijo = `\n[RESPUESTA ESTRUCTURADA REQUERIDA]`;
        break;

      case 'Qwen':
        prefijo = `# SYSTEM ROLE: Qwen Advanced Software Architecture Assistant
${instruccionDetalle}

## INSTRUCTION:
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

## CONSTRAINTS:
${aiConstraints}

## TECHNICAL CONTEXT:
`;
        sufijo = `\n\n## OUTPUT FORMAT:\nProvide modular files with clear paths and clean code structure.`;
        break;

      case 'Llama':
        prefijo = `[INST] <<SYS>>
Eres Meta Llama 3.1, un asistente especializado en programación de alto rendimiento.
${instruccionDetalle}

${aiConstraints}
<</SYS>>

SOLICITUD:
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

CONTEXTO TÉCNICO:
`;
        sufijo = `\n[/INST]`;
        break;

      case 'Grok':
        prefijo = `*** GROK SYSTEM PROMPT ***
Role: High-speed, elite Frontend Developer & Context Architect.
${instruccionDetalle}

TASK:
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

${aiConstraints}

TECHNICAL CONTEXT:
`;
        sufijo = `\n*** END OF CONTEXT ***`;
        break;

      case 'Mistral':
        prefijo = `<s>[INST] Eres Mistral AI, un modelo experto en codificación y maquetación web.
${instruccionDetalle}

SOLICITUD:
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

${aiConstraints}

CONTEXTO TÉCNICO:
`;
        sufijo = ` [/INST]</s>`;
        break;

      default: // Genérico
        prefijo = `### INSTRUCCIÓN DEL SISTEMA ###
Por favor, utiliza la siguiente información técnica del proyecto para procesar mi solicitud.
${instruccionDetalle}

### OBJETIVO ###
${promptBase.split('\n\n### CONTEXTO TÉCNICO ###')[0]}

${aiConstraints}

### CONTEXTO TÉCNICO DEL PROYECTO ###
`;
        sufijo = ``;
        break;
    }

    const contenidoContexto = promptBase.includes('### CONTEXTO TÉCNICO ###')
      ? promptBase.split('### CONTEXTO TÉCNICO ###')[1]
      : promptBase;

    return `${prefijo}${contenidoContexto}${sufijo}`;
  }

  function construirPrompt(opciones, contexto, intencion = 'reconstruir', iaModelo = 'Genérico', nivelDetalle = 'Profesional', extraParams = {}) {
    const rootEl = extraParams.targetElement || (typeof document !== 'undefined' ? document.body : null);
    
    const precision = extraParams.precisionLevel || nivelDetalle || 'Profesional';
    const fidelity = extraParams.fidelityLevel || 'Pixel Perfect';
    const explanation = extraParams.explanationLevel || 'Solo ejecutar';
    const risk = extraParams.riskLevel || 'No modificar nada fuera del bloque';
    
    let instruccionText = OBJETIVOS[intencion]?.prompt || ACCIONES[intencion] || intencion || 'Reconstruir bloque con fidelidad 1:1.';

    const textos = [];
    const imagenes = [];
    const contenedores = [];
    const colores = new Set();
    const fuentes = new Set();
    let domHierarchy = '';

    function getSelector(el) {
        if (!el || !el.tagName) return '';
        let sel = el.tagName.toLowerCase();
        if (el.id) sel += '#' + el.id;
        if (el.className && typeof el.className === 'string') {
            sel += '.' + el.className.trim().replace(/\s+/g, '.');
        }
        return sel;
    }

    if (rootEl && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        const elements = [rootEl, ...rootEl.querySelectorAll('*')];
        let depthMap = new Map();
        depthMap.set(rootEl, 0);

        elements.forEach(el => {
            if (el !== rootEl) {
                depthMap.set(el, (depthMap.get(el.parentElement) || 0) + 1);
            }
            const depth = depthMap.get(el) || 0;
            const computed = window.getComputedStyle(el);
            const tag = el.tagName.toUpperCase();
            const selector = getSelector(el);
            
            domHierarchy += '  '.repeat(depth) + (depth === 0 ? '' : '├── ') + tag + (el.id ? '#' + el.id : '') + '\n';

            ['color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderBottomColor'].forEach(prop => {
                const val = computed[prop];
                if(val && val !== 'rgba(0, 0, 0, 0)' && val !== 'transparent') {
                    colores.add(val + ' (Origen: CSS Computed, Confianza: Confirmada)');
                }
            });
            
            if(computed.fontFamily) {
                fuentes.add(computed.fontFamily + ' (Weight: ' + computed.fontWeight + ') (Origen: CSS Computed)');
            }
            
            if(['IMG', 'SVG', 'PICTURE', 'CANVAS'].includes(tag) || (computed.backgroundImage && computed.backgroundImage !== 'none')) {
                let src = el.src || el.currentSrc || (tag === 'SVG' ? 'SVG Inline' : 'RECURSO NO RECUPERABLE');
                let isBg = false;
                if (computed.backgroundImage && computed.backgroundImage !== 'none' && tag !== 'IMG') {
                    src = computed.backgroundImage;
                    isBg = true;
                }
                const rect = el.getBoundingClientRect();
                imagenes.push({
                    tipo: isBg ? 'Background Image' : tag,
                    src: src,
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    objectFit: computed.objectFit || 'NO DETERMINADO',
                    objectPosition: computed.objectPosition || 'NO DETERMINADO',
                    borderRadius: computed.borderRadius || '0px',
                    opacity: computed.opacity || '1',
                    zIndex: computed.zIndex || 'auto',
                    selector: selector,
                    filter: computed.filter !== 'none' ? computed.filter : 'NO DETERMINADO',
                    boxShadow: computed.boxShadow !== 'none' ? computed.boxShadow : 'NO DETERMINADO'
                });
            }
            
            let hasDirectText = false;
            let exactText = '';
            for(let child of el.childNodes) {
                if(child.nodeType === Node.TEXT_NODE) {
                    const txt = child.textContent.trim();
                    if (txt.length > 0) {
                        hasDirectText = true;
                        exactText += txt + ' ';
                    }
                }
            }
            if (hasDirectText) {
                exactText = exactText.trim();
                const rect = el.getBoundingClientRect();
                textos.push({
                    contenido: exactText,
                    tag: tag,
                    selector: selector,
                    fontFamily: computed.fontFamily,
                    fontSize: computed.fontSize,
                    fontWeight: computed.fontWeight,
                    fontStyle: computed.fontStyle,
                    lineHeight: computed.lineHeight,
                    letterSpacing: computed.letterSpacing,
                    color: computed.color,
                    textAlign: computed.textAlign,
                    textTransform: computed.textTransform,
                    whiteSpace: computed.whiteSpace,
                    display: computed.display,
                    padding: computed.padding,
                    margin: computed.margin,
                    x: rect.x + 'px',
                    y: rect.y + 'px',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    origen: 'DOM y CSS Computed',
                    confianza: 'Confirmada'
                });
            }
            
            if(['DIV', 'SECTION', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV', 'ARTICLE', 'UL', 'LI', 'FORM', 'BUTTON', 'A'].includes(tag)) {
                const rect = el.getBoundingClientRect();
                contenedores.push({
                    tag: tag,
                    selector: selector,
                    display: computed.display,
                    position: computed.position,
                    flexDirection: computed.flexDirection !== 'normal' ? computed.flexDirection : 'N/A',
                    justifyContent: computed.justifyContent !== 'normal' ? computed.justifyContent : 'N/A',
                    alignItems: computed.alignItems !== 'normal' ? computed.alignItems : 'N/A',
                    gridTemplateColumns: computed.gridTemplateColumns !== 'none' ? computed.gridTemplateColumns : 'N/A',
                    gap: computed.gap !== 'normal' ? computed.gap : 'N/A',
                    padding: computed.padding,
                    margin: computed.margin,
                    background: computed.background !== 'none' ? computed.background : 'NO DETERMINADO',
                    border: computed.border !== 'none' ? computed.border : 'NO DETERMINADO',
                    borderRadius: computed.borderRadius,
                    boxShadow: computed.boxShadow !== 'none' ? computed.boxShadow : 'NO DETERMINADO',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    zIndex: computed.zIndex
                });
            }
        });
    }

    // Extracción de datos útiles del contexto antiguo para no perder APIs, Eventos, etc.
    let datosAdicionales = '';
    if (contexto) {
        if (contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
            const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
            datosAdicionales += '\n\n### APIs, EVENTOS Y STORAGE ORIGINALES ###\n' + apiBlock.trim();
        }
        if (contexto.includes('### 🔍 SEO, Meta Etiquetas & Auditoría Técnica')) {
            const seoBlock = contexto.split('### 🔍 SEO, Meta Etiquetas & Auditoría Técnica')[1].split('###')[0];
            datosAdicionales += '\n\n### SEO, PERFORMANCE Y A11Y ORIGINALES ###\n' + seoBlock.trim();
        }
    }

    const arrayToMd = (arr, mapper) => arr.length > 0 ? arr.map(mapper).join('\n\n') : 'NO DETERMINADO';
    
    const prompt17Capitulos = `====================================================================
1. OBJETIVO
====================================================================
Intención: ${intencion}
Instrucción: ${instruccionText}
Fidelidad requerida: ${fidelity}
Explicación: ${explanation}
Riesgo: ${risk}

====================================================================
2. REFERENCIA VISUAL
====================================================================
Utiliza la imagen proporcionada como referencia visual primaria.
La IA debe utilizar la imagen proporcionada como referencia visual directa para reconstruir el elemento.
No asumas que las descripciones textuales representan perfectamente la imagen.
No inventes elementos que no aparecen.
No afirmes que una propiedad visual existe si no fue realmente detectada en la referencia.

====================================================================
3. INSTRUCCIONES DE RECONSTRUCCIÓN
====================================================================
- Reconstruye primero la composición general y después los detalles.
- Utiliza los datos de esta especificación técnica como fuente de verdad complementaria a la imagen.
- NO agregues elementos que no estén en la referencia.
- NO modifiques clases ni atributos a menos que sea estrictamente necesario.

====================================================================
4. ESTRUCTURA JERÁRQUICA
====================================================================
Jerarquía DOM extraída (Padres e Hijos):
${domHierarchy || 'Jerarquía no disponible'}

====================================================================
5. CONTENEDORES
====================================================================
${arrayToMd(contenedores, c => `[Contenedor ${c.tag}] (${c.selector})
- Width/Height: ${c.width} x ${c.height}
- Display: ${c.display}
- Flex/Grid: ${c.display.includes('flex') ? `Flex ${c.flexDirection} | Justify: ${c.justifyContent} | Align: ${c.alignItems}` : c.display.includes('grid') ? `Grid Cols: ${c.gridTemplateColumns}` : 'N/A'}
- Gap: ${c.gap}
- Padding: ${c.padding} | Margin: ${c.margin}
- Background: ${c.background}
- Border: ${c.border} | Radius: ${c.borderRadius}
- Box Shadow: ${c.boxShadow}
- Position: ${c.position} | Z-Index: ${c.zIndex}`)}

====================================================================
6. IMÁGENES
====================================================================
${arrayToMd(imagenes, i => `[Imagen: ${i.tipo}] (${i.selector})
- Origen/Src: ${i.src}
- Dimensiones Mostradas: ${i.width} x ${i.height}
- Object Fit: ${i.objectFit} | Object Position: ${i.objectPosition}
- Border Radius: ${i.borderRadius}
- Opacity: ${i.opacity} | Filter: ${i.filter}
- Shadow: ${i.boxShadow}`)}

====================================================================
7. TEXTOS INDIVIDUALES
====================================================================
${arrayToMd(textos, t => `[Texto] "${t.contenido}"
- Selector: ${t.selector}
- Font: ${t.fontFamily}
- Size/Weight/Style: ${t.fontSize} | ${t.fontWeight} | ${t.fontStyle}
- Line Height: ${t.lineHeight} | Letter Spacing: ${t.letterSpacing}
- Color: ${t.color}
- Align/Transform: ${t.textAlign} | ${t.textTransform}
- Box: Width ${t.width} x Height ${t.height} | Padding: ${t.padding} | Margin: ${t.margin}
- Origen: ${t.origen} | Confianza: ${t.confianza}`)}

====================================================================
8. TIPOGRAFÍAS
====================================================================
Fuentes Computadas:
${fuentes.size > 0 ? Array.from(fuentes).map(f => '- ' + f).join('\n') : 'NO DETERMINADO'}

====================================================================
9. COLORES
====================================================================
Colores Activos:
${colores.size > 0 ? Array.from(colores).map(c => '- ' + c).join('\n') : 'NO DETERMINADO'}

====================================================================
10. ESPACIADOS
====================================================================
Consultar la sección 5 (Contenedores) y 7 (Textos Individuales) para ver márgenes (Margin), rellenos (Padding) y separaciones (Gap) exactas de cada elemento.

====================================================================
11. BORDES Y SOMBRAS
====================================================================
Consultar la sección 5 (Contenedores) para los valores exactos de Border, Border Radius y Box Shadow confirmados desde el CSS computado.

====================================================================
12. LAYOUT
====================================================================
- El modelo estructural predominante se describe en la sección de Contenedores.
- Prestar atención a la estructura DOM para preservar la alineación y el apilamiento (Z-index).

====================================================================
13. RESPONSIVE
====================================================================
El contexto extraído pertenece a una vista particular. Si se requiere responsive, basarse en el comportamiento Flex/Grid o deducir las transformaciones móviles a partir de los quiebres lógicos de los contenedores.

====================================================================
14. ANIMACIONES
====================================================================
Transiciones o keyframes detectados en elementos iterativos. Mantener las pseudo-clases :hover nativas que alteran color, background o transformaciones.

====================================================================
15. ASSETS
====================================================================
Activos visuales externos (imágenes, iconos, SVGs) listados en la sección 6.
Si alguna URL es 'RECURSO NO RECUPERABLE', utiliza marcadores de posición de las mismas proporciones.${datosAdicionales}

====================================================================
16. RESTRICCIONES
====================================================================
- NO agrupar textos visualmente diferentes.
- NO contradecir propiedades visuales observadas.
- MANTENER la jerarquía exacta especificada.
- NO omitir información de la imagen de referencia.

====================================================================
17. VALIDACIÓN FINAL
====================================================================
[ ] No hay contradicciones visuales vs dom.
[ ] No hay información duplicada.
[ ] Textos e Imágenes están individualizados de sus contenedores.
[ ] Dimensiones y Colores tienen un origen claro.
[ ] La imagen original se indica como referencia de máxima prioridad.
`

    return aplicarFormatoIA(prompt17Capitulos, iaModelo, precision);
}
window.CDEPromptBuilder = {
    OBJETIVOS,
    ACCIONES,
    construirPrompt,
    aplicarFormatoIA,
    obtenerInstruccionesAI
  };
})();
