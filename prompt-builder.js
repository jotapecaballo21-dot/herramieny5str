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
    const instruccionDetalle = nivelDetalle === 'Ingeniería inversa'
      ? 'Aplica un nivel de precisión de INGENIERÍA INVERSA EXACTA (1:1).'
      : nivelDetalle === 'Ultra'
      ? 'Aplica un análisis ULTRA EXHAUSTIVO.'
      : 'Sé conciso, estructurado y directo en tu respuesta.';

    const aiConstraints = obtenerInstruccionesAI(nivelDetalle);
    
    // El promptBase ya viene formateado correctamente. Solo añadimos wrappers según modelo.
    let finalPrompt = '';

    if (iaModelo === 'Claude') {
        finalPrompt = `<system_instruction>
Eres Claude, experto en ingeniería de software y desarrollo frontend senior. ${instruccionDetalle}
Sigue estrictamente las restricciones en <restricciones>.
</system_instruction>

<restricciones>
${aiConstraints}
</restricciones>

<contexto_y_tarea>
${promptBase}
</contexto_y_tarea>`;
    } else if (iaModelo === 'ChatGPT') {
        finalPrompt = `Eres ChatGPT, un desarrollador frontend senior. ${instruccionDetalle}
RESTRICCIONES:
${aiConstraints}

--- TAREA Y CONTEXTO ---
${promptBase}`;
    } else if (iaModelo === 'Gemini') {
        finalPrompt = `Actúa como Google Gemini, experto en frontend. ${instruccionDetalle}
Restricciones a seguir obligatoriamente:
${aiConstraints}

[TAREA Y CONTEXTO]
${promptBase}`;
    } else {
        finalPrompt = `INSTRUCCIONES DE SISTEMA: ${instruccionDetalle}
${aiConstraints}

${promptBase}`;
    }

    return finalPrompt;
  }

  function construirPrompt(opciones, contexto, intencion = 'reconstruir', iaModelo = 'Genérico', nivelDetalle = 'Profesional', extraParams = {}) {
    const rootEl = extraParams.targetElement || (typeof document !== 'undefined' ? document.body : null);
    
    const precision = extraParams.precisionLevel || nivelDetalle || 'Profesional';
    const fidelity = extraParams.fidelityLevel || 'Pixel Perfect';
    const explanation = extraParams.explanationLevel || 'Solo ejecutar';
    const risk = extraParams.riskLevel || 'No modificar nada fuera del bloque';
    
    let instruccionText = OBJETIVOS[intencion]?.prompt || ACCIONES[intencion] || intencion || 'Reconstruir bloque con fidelidad 1:1.';

    const svgList = [];
    const imagesList = [];
    const containers = [];
    
    // Using objects instead of sets to prevent duplicates based on selector/property
    const typography = {};
    const colors = {};
    const backgrounds = {};
    const shadows = {};
    const borders = {};
    const transforms = {};
    const animations = {};
    const pseudoStates = []; 
    const responsiveRules = new Set();
    const spacings = {};
    
    let domHierarchy = '';
    
    let rootSelector = '[NO DETECTADO]';
    let rootTag = '[NO DETECTADO]';
    let rootId = '[NO DETECTADO]';
    let rootClasses = '[NO DETECTADO]';
    let rootHTML = '[NO DETECTADO]';

    // Viewport context
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    let currentBreakpoint = 'Mobile';
    if (viewportWidth >= 1024) currentBreakpoint = 'Desktop';
    else if (viewportWidth >= 768) currentBreakpoint = 'Tablet';

    let stats = {
        ruidoEliminado: 0,
        datosVerificados: 0,
        datosInferidos: 0,
        recursos: 0,
        svgs: 0,
        imagenes: 0,
        eventosRelevantes: 0
    };
    
    let nodosOriginales = 0;
    let nodosIncluidos = 0;

    const isToolElement = (el) => {
        if (!el) return false;
        if (el.nodeType !== 1) return false; // Only check Elements
        
        const toolIds = [
            'cde-highlight-box',
            'cde-highlight-label',
            'cde-indicador-flotante',
            'cde-panel-host',
            'cde-main-flotante',
            'toast'
        ];
        
        if (el.id && typeof el.id === 'string' && toolIds.includes(el.id)) return true;

        let parent = el.parentElement;
        while (parent) {
            if (parent.id && typeof parent.id === 'string' && toolIds.includes(parent.id)) return true;
            parent = parent.parentElement;
        }

        return false;
    };

    if (rootEl && !isToolElement(rootEl)) {
        rootTag = rootEl.tagName || '[NO DETECTADO]';
        rootId = rootEl.id ? `#${rootEl.id}` : '[NO DETECTADO]';
        
  let clsName = rootEl.className;
  if (clsName && typeof clsName !== 'string' && clsName.baseVal !== undefined) {
      clsName = clsName.baseVal;
  }
  rootClasses = clsName && typeof clsName === 'string' ? `.${clsName.trim().split(/\s+/).join('.')}` : '[NO DETECTADO]';
  if (rootClasses === '.') rootClasses = '[NO DETECTADO]';
  
        rootSelector = `${rootTag.toLowerCase()}${rootId !== '[NO DETECTADO]' ? rootId : ''}${rootClasses !== '[NO DETECTADO]' ? rootClasses : ''}`;
        
        const allElsRaw = [rootEl];
        if (rootEl.querySelectorAll) {
            try {
                allElsRaw.push(...rootEl.querySelectorAll('*'));
            } catch(e) {}
        }
        nodosOriginales = allElsRaw.length;

        try { 
            const clone = rootEl.cloneNode(true);
            const toolNodes = clone.querySelectorAll('#cde-highlight-box, #cde-highlight-label, #cde-indicador-flotante, #cde-panel-host, #cde-main-flotante, #toast');
            stats.ruidoEliminado += toolNodes.length;
            toolNodes.forEach(n => n.remove());
            rootHTML = clone.outerHTML || clone.textContent || '[NO DETECTADO]'; 
        } catch(e){}

        const buildHierarchy = (el, depth = 0) => {
            if (!el || !el.tagName || isToolElement(el)) return '';
            let indent = '  '.repeat(depth);
            let tag = el.tagName.toLowerCase();
            let classes = el.className && typeof el.className === 'string' ? el.className.trim().replace(/\s+/g, '.') : '';
            let id = el.id ? '#' + el.id : '';
            let str = `${indent}${tag}${id}${classes ? '.' + classes : ''}\n`;
            Array.from(el.children).forEach(child => {
                str += buildHierarchy(child, depth + 1);
            });
            return str;
        };
        domHierarchy = buildHierarchy(rootEl);

        const safeGetComputed = (el) => {
            try { return window.getComputedStyle(el); } catch(e) { return null; }
        };

        allElsRaw.forEach(el => {
            if (isToolElement(el)) {
                stats.ruidoEliminado++;
                return;
            }
            nodosIncluidos++;
            let tag = el.tagName;
            if (!tag) return;
            tag = tag.toUpperCase();
            const computed = safeGetComputed(el);
            if (!computed) return;

            let selector = tag.toLowerCase();
            if (el.id) selector += '#' + el.id;
            else if (el.className && typeof el.className === 'string') selector += '.' + el.className.trim().split(/\s+/)[0];

            // Helper to add unique verified properties
            const addVerified = (store, key, val) => {
                if (!store[selector]) store[selector] = new Set();
                const strVal = `${key}: ${val}`;
                if (!store[selector].has(strVal)) {
                    store[selector].add(strVal);
                    stats.datosVerificados++;
                }
            };

            // Typografía
            if (computed.fontFamily !== 'none' && computed.fontFamily !== '') {
                addVerified(typography, 'Font', computed.fontFamily);
                addVerified(typography, 'Size', computed.fontSize);
                addVerified(typography, 'Weight', computed.fontWeight);
                if(computed.lineHeight !== 'normal') addVerified(typography, 'LineHeight', computed.lineHeight);
                if(computed.letterSpacing !== 'normal') addVerified(typography, 'Spacing', computed.letterSpacing);
            }
            // Color
            if (computed.color && computed.color !== 'rgba(0, 0, 0, 0)') addVerified(colors, 'Color', computed.color);
            // Background
            if (computed.backgroundColor && computed.backgroundColor !== 'rgba(0, 0, 0, 0)') addVerified(backgrounds, 'BgColor', computed.backgroundColor);
            if (computed.backgroundImage && computed.backgroundImage !== 'none') addVerified(backgrounds, 'BgImage', computed.backgroundImage);
            // Shadows
            if (computed.boxShadow && computed.boxShadow !== 'none') addVerified(shadows, 'BoxShadow', computed.boxShadow);
            if (computed.filter && computed.filter.includes('drop-shadow')) addVerified(shadows, 'DropShadow', computed.filter);
            // Borders
            if (computed.borderWidth && computed.borderWidth !== '0px') addVerified(borders, 'Border', `${computed.borderWidth} ${computed.borderStyle} ${computed.borderColor}`);
            if (computed.borderRadius && computed.borderRadius !== '0px') addVerified(borders, 'Radius', computed.borderRadius);
            // Spacings
            if (computed.padding && computed.padding !== '0px') addVerified(spacings, 'Padding', computed.padding);
            if (computed.margin && computed.margin !== '0px') addVerified(spacings, 'Margin', computed.margin);
            if (computed.gap && computed.gap !== 'normal') addVerified(spacings, 'Gap', computed.gap);
            // Transforms & Animations
            if (computed.transform && computed.transform !== 'none') addVerified(transforms, 'Transform', computed.transform);
            if (computed.animationName && computed.animationName !== 'none') addVerified(animations, 'Anim', `${computed.animationName} ${computed.animationDuration} ${computed.animationTimingFunction}`);
            if (computed.transitionProperty && computed.transitionProperty !== 'all') addVerified(animations, 'Transition', `${computed.transitionProperty} ${computed.transitionDuration}`);

            // SVGs
            if (tag === 'SVG') {
                stats.svgs++;
                stats.recursos++;
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                let svgHtml = '[NO DETECTADO]';
                try { 
                    const sClone = el.cloneNode(true);
                    sClone.querySelectorAll('[id^="cde-"], [class*=" cde-"], [class^="cde-"]').forEach(n => n.remove());
                    svgHtml = sClone.outerHTML; 
                } catch(e){}
                
                svgList.push({
                    selector: selector,
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    viewBox: el.getAttribute('viewBox') || '[NO DETECTADO]',
                    fill: computed.fill || el.getAttribute('fill') || '[NO DETECTADO]',
                    stroke: computed.stroke || el.getAttribute('stroke') || '[NO DETECTADO]',
                    strokeWidth: computed.strokeWidth || el.getAttribute('stroke-width') || '[NO DETECTADO]',
                    outerHTML: svgHtml
                });
            }

            // Imágenes
            if (tag === 'IMG') {
                stats.imagenes++;
                stats.recursos++;
                let rect = { width: 0, height: 0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                imagesList.push({
                    tag: tag,
                    src: el.src || '[NO DETECTADO]',
                    srcset: el.srcset || '[NO DETECTADO]',
                    alt: el.alt || '[NO DETECTADO]',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    naturalWidth: el.naturalWidth || '[NO DETECTADO]',
                    naturalHeight: el.naturalHeight || '[NO DETECTADO]',
                    objectFit: computed.objectFit || '[NO DETECTADO]',
                    objectPosition: computed.objectPosition || '[NO DETECTADO]',
                    borderRadius: computed.borderRadius || '0px'
                });
            }

            // Contenedores (capturamos TODO lo que afecte layout)
            if (['DIV', 'SECTION', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV', 'ARTICLE', 'UL', 'LI', 'FORM', 'BUTTON', 'A', 'SPAN', 'P', 'LABEL', 'FIELDSET', 'INPUT'].includes(tag)) {
                let rect = { width:0, height:0 };
                try { rect = el.getBoundingClientRect(); } catch(e){}
                containers.push({
                    tag: tag,
                    selector: selector,
                    display: computed.display || '[NO DETECTADO]',
                    position: computed.position || '[NO DETECTADO]',
                    flexDirection: computed.flexDirection !== 'normal' ? computed.flexDirection : '[NO DETECTADO]',
                    justifyContent: computed.justifyContent !== 'normal' ? computed.justifyContent : '[NO DETECTADO]',
                    alignItems: computed.alignItems !== 'normal' ? computed.alignItems : '[NO DETECTADO]',
                    flexWrap: computed.flexWrap !== 'nowrap' ? computed.flexWrap : '[NO DETECTADO]',
                    gridTemplateColumns: computed.gridTemplateColumns !== 'none' ? computed.gridTemplateColumns : '[NO DETECTADO]',
                    width: rect.width + 'px',
                    height: rect.height + 'px',
                    overflow: computed.overflow || '[NO DETECTADO]'
                });
            }
            
            // Pseudo-states via classes or explicit rules (inferred)
            if (el.className && typeof el.className === 'string') {
                const cn = el.className;
                if (cn.includes('hover:')) { pseudoStates.push(`[INFERIDO] ${selector} contiene clases de :hover.`); stats.datosInferidos++; }
                if (cn.includes('focus:')) { pseudoStates.push(`[INFERIDO] ${selector} contiene clases de :focus.`); stats.datosInferidos++; }
                if (cn.includes('active:')) { pseudoStates.push(`[INFERIDO] ${selector} contiene clases de :active.`); stats.datosInferidos++; }
                if (cn.includes('disabled')) { pseudoStates.push(`[INFERIDO] ${selector} contiene clases de :disabled.`); stats.datosInferidos++; }
            }
            
            // Responsive Rules
            if (el.className && typeof el.className === 'string') {
                const cn = el.className;
                if (cn.includes('sm:')) { responsiveRules.add('[INFERIDO] Breakpoint sm: detectado.'); stats.datosInferidos++; }
                if (cn.includes('md:')) { responsiveRules.add('[INFERIDO] Breakpoint md: detectado.'); stats.datosInferidos++; }
                if (cn.includes('lg:')) { responsiveRules.add('[INFERIDO] Breakpoint lg: detectado.'); stats.datosInferidos++; }
                if (cn.includes('xl:')) { responsiveRules.add('[INFERIDO] Breakpoint xl: detectado.'); stats.datosInferidos++; }
            }
            if (computed.width && (computed.width.includes('%') || computed.width.includes('vw'))) {
                responsiveRules.add(`[VERIFICADO] ${selector} usa anchos fluidos (${computed.width}).`);
                stats.datosVerificados++;
            }
        });
    }

    const mapStoreToString = (store) => {
        let lines = [];
        for (const [selector, set] of Object.entries(store)) {
            if (set.size > 0) lines.push(`[VERIFICADO] ${selector} -> ${Array.from(set).join(' | ')}`);
        }
        return lines.length > 0 ? lines.join('\n') : '[NO DETECTADO]';
    };

    const arrToString = (arr, mapper) => arr.length > 0 ? arr.map(mapper).join('\n\n') : '[NO DETECTADO]';

    let extraContext = '';
    let hasRelevantEvents = false;

    // Nueva Auditoría de Eventos
    let eventAudit = {
        totales: 0,
        relevantes: 0,
        globalesIrrelevantes: 0,
        herramienta: 0,
        noDeterminables: 0,
        descendientes: 0,
        delegados: 0
    };
    
    let relevantEventsList = [];

    if (extraParams.rawEvents && Array.isArray(extraParams.rawEvents)) {
        eventAudit.totales = extraParams.rawEvents.length;
        
        const targetTags = new Set(containers.map(c => c.tag.toLowerCase()));
        const containerSelectors = containers.map(c => c.selector.toLowerCase());
        
        const rootLowerClass = rootClasses !== '[NO DETECTADO]' ? rootClasses.replace('.', '').toLowerCase() : '';
        const rootLowerId = rootId !== '[NO DETECTADO]' ? rootId.replace('#', '').toLowerCase() : '';
        const rootLowerTag = rootTag !== '[NO DETECTADO]' ? rootTag.toLowerCase() : '';

        extraParams.rawEvents.forEach(evt => {
            if (!evt || !evt.objetivo) return;
            const t = evt.objetivo.toLowerCase();
            
            if (t.includes('cde-') || t.includes('tab-btn') || t.includes('skeleton') || t.includes('panel')) {
                eventAudit.herramienta++;
                return;
            }

            if (t === 'window' || t === 'document' || t === 'html' || t === 'body' || t.startsWith('window') || t.startsWith('document')) {
                eventAudit.globalesIrrelevantes++;
                return;
            }

            // Direct check
            let isDirect = false;
            let isDescendant = false;
            
            if (rootLowerId && t.includes(rootLowerId)) isDirect = true;
            else if (rootLowerClass && t.includes(rootLowerClass)) isDirect = true;
            else if (rootLowerTag && t === rootLowerTag) isDirect = true;
            
            if (!isDirect) {
                // Check if it matches any container selector exactly, or contains a container tag
                for (const sel of containerSelectors) {
                    if (t.includes(sel)) { isDescendant = true; break; }
                }
                if (!isDescendant) {
                    for (const tag of targetTags) {
                        if (t.includes(tag)) { isDescendant = true; break; }
                    }
                }
            }
            
            if (isDirect) {
                eventAudit.relevantes++;
                relevantEventsList.push(`Evento: ${evt.tipoEvento}\nElemento: ${evt.objetivo}\nTipo: DIRECTO\nCategoría: ${evt.categoria || 'interacción'}`);
            } else if (isDescendant) {
                eventAudit.descendientes++;
                relevantEventsList.push(`Evento: ${evt.tipoEvento}\nElemento: ${evt.objetivo}\nTipo: DESCENDIENTE\nCategoría: ${evt.categoria || 'interacción'}`);
            } else {
                // Not global, not tool, not direct, not descendant -> not determinable
                eventAudit.noDeterminables++;
            }
        });
    } else {
        eventAudit.status = "[ANÁLISIS DE EVENTOS NO DISPONIBLE]";
    }

    if (contexto && contexto.includes('### 🌐 APIs, Eventos & Almacenamiento')) {
        const apiBlock = contexto.split('### 🌐 APIs, Eventos & Almacenamiento')[1].split('###')[0];
        
        const lines = apiBlock.split('\n');
        let inEventsSection = false;
        let insideEventJson = false;
        let filteredLines = [];
        
        for (const line of lines) {
            if (line.includes('Listeners de eventos DOM:')) {
                inEventsSection = true;
                continue;
            }
            if (inEventsSection && line.startsWith('```json')) {
                insideEventJson = true;
                continue;
            }
            if (inEventsSection && insideEventJson && line.startsWith('```')) {
                insideEventJson = false;
                inEventsSection = false;
                continue;
            }
            if (!inEventsSection && !insideEventJson) {
                const lower = line.toLowerCase();
                if (lower.includes('google-analytics') || lower.includes('gtag') || lower.includes('telemetry')) {
                    stats.ruidoEliminado++;
                    continue;
                }
                filteredLines.push(line);
            }
        }
        
        const otherApis = filteredLines.join('\n').trim();
        if (otherApis || relevantEventsList.length > 0) {
            hasRelevantEvents = true;
            extraContext = (relevantEventsList.length > 0 ? `[VERIFICADO] EVENTOS RELACIONADOS:\n${relevantEventsList.join('\n\n')}\n\n` : '') + 
                           (otherApis ? `[VERIFICADO] APIs / ALMACENAMIENTO:\n${otherApis}` : '');
        }
    }

    const hasVisualReference = !!extraParams.base64Image;
    const isPixelPerfectBlocked = fidelity.includes('Pixel Perfect') && !hasVisualReference;

    const validaciones = [];
    if (!hasVisualReference) validaciones.push('- [REFERENCIA VISUAL FALTANTE] No hay imagen real del componente. MODO PIXEL PERFECT BLOQUEADO.');
    if (rootHTML === '[NO DETECTADO]') validaciones.push('- [HTML FALTANTE] No se pudo obtener el DOM HTML.');
    if (containers.length === 0) validaciones.push('- [CSS FALTANTE] No se pudo obtener el layout CSS efectivo.');
    if (pseudoStates.length === 0) validaciones.push('- [ESTADOS VISUALES FALTANTES] No se detectaron pseudo-clases explícitas.');

    const promptEstructurado = `====================================================================
# A. ESTADO DE VALIDACIÓN (Auditoría Automática)
====================================================================
RUIDO ELIMINADO: ${stats.ruidoEliminado} elementos/datos globales irrelevantes
DATOS VERIFICADOS: ${stats.datosVerificados} propiedades exactas extraídas
DATOS INFERIDOS: ${stats.datosInferidos} inferencias lógicas
RECURSOS ENCONTRADOS: ${stats.recursos} (SVG: ${stats.svgs}, Imágenes: ${stats.imagenes})
EVENTOS RELEVANTES: ${stats.eventosRelevantes}

[AUDITORÍA DE PÉRDIDA ESTRUCTURAL]
Nodos originales: ${nodosOriginales}
Nodos incluidos: ${nodosIncluidos}
${nodosOriginales > nodosIncluidos ? `ADVERTENCIA: ${nodosOriginales - nodosIncluidos} nodos fueron excluidos del prompt (posible ruido o CSS de herramienta).` : 'Nodos excluidos: 0'}

[AUDITORÍA DE EVENTOS]
${eventAudit.status || `Eventos totales detectados en la página: ${eventAudit.totales}
Eventos directamente relacionados con el componente: ${eventAudit.relevantes}
Eventos de descendientes: ${eventAudit.descendientes}
Eventos delegados relevantes: ${eventAudit.delegados}
Eventos globales irrelevantes: ${eventAudit.globalesIrrelevantes}
Eventos pertenecientes a la herramienta: ${eventAudit.herramienta}
Eventos no determinables: ${eventAudit.noDeterminables}
Eventos incluidos en el Prompt IA: ${eventAudit.relevantes + eventAudit.descendientes + eventAudit.delegados}
Eventos excluidos: ${eventAudit.globalesIrrelevantes + eventAudit.herramienta + eventAudit.noDeterminables}`}

${validaciones.length > 0 ? validaciones.join('\n') : '✅ Auditoría: Captura de datos exitosa y limpia de ruido.'}

====================================================================
# B. REFERENCIA VISUAL
====================================================================
${hasVisualReference ? '![Referencia Visual](' + extraParams.base64Image + ')\n[VISUALMENTE VERIFICADO] Imagen de referencia adjunta. Prioridad absoluta 1 para validación visual.' : '[REFERENCIA VISUAL NO ADJUNTA]\n[NO DETECTADO] No se ha proporcionado imagen real del componente. NO INVENTES diseño visual sin evidencia.'}

====================================================================
# C. COMPONENTE OBJETIVO
====================================================================
Selector Raíz: ${rootSelector}
ID: ${rootId}
Clases Raíz: ${rootClasses}

====================================================================
# D. HTML / DOM
====================================================================
[JERARQUÍA COMPACTA]
${domHierarchy || '[NO DETECTADO]'}

[HTML REAL VERIFICADO]
\`\`\`html
${rootHTML}
\`\`\`

====================================================================
# E. SVG
====================================================================
${arrToString(svgList, s => `[VERIFICADO] ${s.selector}
  Dimensiones: ${s.width} x ${s.height}
  ViewBox: ${s.viewBox} | Fill: ${s.fill} | Stroke: ${s.stroke} | StrokeWidth: ${s.strokeWidth}
  [CÓDIGO SVG COMPLETO - NO RESUMIR]:
\`\`\`html
${s.outerHTML}
\`\`\``)}

====================================================================
# F. IMÁGENES Y RECURSOS
====================================================================
${arrToString(imagesList, i => `[VERIFICADO] ${i.tag}
  Src: ${i.src}
  Alt: ${i.alt}
  Renderizado: ${i.width} x ${i.height} (Natural: ${i.naturalWidth} x ${i.naturalHeight})
  Object Fit: ${i.objectFit} | Position: ${i.objectPosition} | Radius: ${i.borderRadius}`)}

====================================================================
# G. LAYOUT
====================================================================
${arrToString(containers, c => {
    let props = [];
    if (c.display !== '[NO DETECTADO]') props.push(`Display: ${c.display}`);
    if (c.position !== '[NO DETECTADO]' && c.position !== 'static') props.push(`Position: ${c.position}`);
    if (c.display.includes('flex')) props.push(`Flex: ${c.flexDirection} | Justify: ${c.justifyContent} | Align: ${c.alignItems} | Wrap: ${c.flexWrap}`);
    if (c.display.includes('grid')) props.push(`Grid Cols: ${c.gridTemplateColumns}`);
    if (c.overflow !== '[NO DETECTADO]' && c.overflow !== 'visible') props.push(`Overflow: ${c.overflow}`);
    if (props.length === 0) return null;
    return `[VERIFICADO] ${c.selector}\n  ${props.join(' \n  ')} \n  Rendered Size: ${c.width} x ${c.height}`;
}).split('\n\n').filter(Boolean).join('\n\n') || '[NO DETECTADO]'}

====================================================================
# H. TIPOGRAFÍA
====================================================================
${mapStoreToString(typography)}

====================================================================
# I. COLORES
====================================================================
${mapStoreToString(colors)}
${mapStoreToString(backgrounds)}

====================================================================
# J. ESPACIADOS
====================================================================
${mapStoreToString(spacings)}

====================================================================
# K. BORDES / SOMBRAS / EFECTOS
====================================================================
${mapStoreToString(borders)}
${mapStoreToString(shadows)}
${mapStoreToString(transforms)}
${mapStoreToString(animations)}

====================================================================
# L. ESTADOS VISUALES
====================================================================
${pseudoStates.length > 0 ? pseudoStates.join('\n') : '[NO DETECTADO]'}

====================================================================
# M. RESPONSIVE / VIEWPORT
====================================================================
[CONTEXTO DE CAPTURA]
Viewport Original: ${viewportWidth}px x ${viewportHeight}px
DPR: ${dpr}
Breakpoint Inferido: ${currentBreakpoint}

[REGLAS FLUIDAS / BREAKPOINTS]
${responsiveRules.size > 0 ? Array.from(responsiveRules).join('\n') : '[NO DETECTADO]'}

====================================================================
# N. ACCESIBILIDAD
====================================================================
[INFERIDO] Analizar HTML provisto para atributos aria-*, roles y tabIndex.

====================================================================
# O. COMPORTAMIENTO RELEVANTE
====================================================================
${hasRelevantEvents ? extraContext : (eventAudit.totales > 0 ? '[VERIFICADO] No se detectaron listeners directamente asociados al componente seleccionado.\nLos eventos globales de la página fueron excluidos por no tener relación demostrable con el componente.' : '[NO EXISTEN EVENTOS RELEVANTES] O el análisis de eventos no estuvo disponible.')}

====================================================================
# P. RESTRICCIONES DE RECONSTRUCCIÓN
====================================================================
Intención: ${intencion}
Instrucción: ${instruccionText}
Fidelidad Requerida: ${isPixelPerfectBlocked ? 'ALTA (Pixel Perfect BLOQUEADO: No hay referencia visual adjunta. No asumas dimensiones mágicas.)' : fidelity}
Explicación: ${explanation}
Riesgo: ${risk}

1. NO INVENTAR DATOS: Si algo aparece como [NO DETECTADO], no asumas valores.
2. NO AÑADIR CSS/HTML DE LA HERRAMIENTA.
3. SVG COMPLETO: Reutiliza el código exacto proporcionado en la sección SVG.
4. PRIORIDAD: Referencia Visual > HTML/SVG Real > CSS Verificado > Inferencia.
`;

    return aplicarFormatoIA(promptEstructurado, iaModelo, precision);
}

window.CDEPromptBuilder = {
    OBJETIVOS,
    ACCIONES,
    construirPrompt,
    aplicarFormatoIA,
    obtenerInstruccionesAI
  };
})();
