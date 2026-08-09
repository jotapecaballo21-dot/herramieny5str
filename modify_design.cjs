const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js.bak', 'utf8');

const layoutComment = '    // 3. Layout (Display / Position / Flex / Grid)';
let idx = code.indexOf(layoutComment);
idx = code.lastIndexOf('    // --------------------------------------------------------------------', idx);

const beforeLayout = code.substring(0, idx);
let afterLayout = code.substring(idx);

// The global search logic is currently at the end of renderTab.
// Let's find "    searchInput.oninput = (e) => {" which should be part of the search logic.
const searchLogicIdx = afterLayout.indexOf('    searchInput.oninput = (e) => {');
if (searchLogicIdx === -1) {
  console.log("Could not find search logic");
  process.exit(1);
}

const sectionsCode = afterLayout.substring(0, searchLogicIdx);
const theRest = afterLayout.substring(searchLogicIdx);

let newSectionsCode = `
    const detailsContainer = document.createElement('div');
    detailsContainer.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
    mainContent.appendChild(detailsContainer);

    let activeRow = null;

    function updateDetailsPanel(nodeObj) {
      detailsContainer.innerHTML = '';
      
      const elHeaderContent = document.createElement('div');
      elHeaderContent.style.cssText = 'display:flex; flex-direction:column; gap:8px;';
      
      const tagText = nodeObj.identification.Tag;
      const idText = nodeObj.identification.ID !== '—' ? nodeObj.identification.ID : '—';
      const classText = nodeObj.identification.Classes !== '—' ? nodeObj.identification.Classes : '—';
      const textNode = nodeObj.domRef && nodeObj.domRef.nodeType === Node.TEXT_NODE;
      let textVisible = '—';
      if (textNode) {
          textVisible = nodeObj.domRef.textContent.trim();
      } else if (nodeObj.domRef && nodeObj.domRef.innerText) {
          textVisible = nodeObj.domRef.innerText.trim();
      }
      if (textVisible.length > 50) textVisible = textVisible.substring(0, 50) + '...';
      
      const depthText = nodeObj.depth;
      const childrenText = nodeObj.children ? nodeObj.children.length : 0;
      const parentText = nodeObj.domRef && nodeObj.domRef.parentElement ? nodeObj.domRef.parentElement.tagName.toUpperCase() : '—';
      const nodeType = textNode ? 'Texto' : 'Elemento HTML';
      const selectorText = nodeObj.identification.Selector;
      const xpathText = nodeObj.identification.XPath || '—';

      const infoMap = {
        'Etiqueta': tagText,
        'ID': idText,
        'Clases': classText,
        'Texto visible': textVisible,
        'Posición (Profundidad)': depthText,
        'Hijos': childrenText,
        'Padre Inmediato': parentText,
        'Tipo de Elemento': nodeType,
        'Selector CSS': selectorText,
        'XPath': xpathText
      };

      const tInfo = renderPropertyTable(infoMap);
      if (tInfo) elHeaderContent.appendChild(tInfo);
      
      detailsContainer.appendChild(createSectionCard('sec-selected', '🎯', 'Elemento Seleccionado', elHeaderContent));

      const currentNode = nodeObj;
      const el = nodeObj.domRef || document.body;
      
      // --- Start of original sections ---
      ${sectionsCode.replace(/rootNode/g, 'currentNode').replace(/mainContent\.appendChild\(/g, 'detailsContainer.appendChild(')}
      // --- End of original sections ---
    }
`;

let updatedBeforeLayout = beforeLayout.replace(
  "itemRow.onclick = () => triggerLocate(nodeObj.domRef);",
  "itemRow.onclick = () => { triggerLocate(nodeObj.domRef); updateDetailsPanel(nodeObj); if(activeRow) { activeRow.style.background = 'transparent'; } itemRow.style.background = '#e2e8f0'; activeRow = itemRow; };"
);

let finalSectionsCode = newSectionsCode;
finalSectionsCode += '\\n    updateDetailsPanel(snapshot.root);\\n\\n';

fs.writeFileSync('design-snapshot.js', updatedBeforeLayout + finalSectionsCode + theRest);
console.log("Modification applied.");
