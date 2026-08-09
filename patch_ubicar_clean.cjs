const fs = require('fs');
let code = fs.readFileSync('content.js', 'utf8');

// First, remove the previously injected window.CDEUbicar block at the end
code = code.replace(/  let activeHighlight = null;\n  let activeHighlightObserver = null;\n  window\.CDEUbicar = function[\s\S]+?  };\n/g, '');

// Now inject inside the IIFE, just before `initBotonFlotante();})();`
const ubicarImpl = `
  let activeHighlight = null;
  let activeHighlightObserver = null;

  window.CDEUbicar = function(el) {
    if (!el || !el.getBoundingClientRect) return;
    
    // Smooth scroll to the element
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Clear previous highlight
    if (activeHighlight) {
      activeHighlight.remove();
      activeHighlight = null;
    }
    if (activeHighlightObserver) {
      window.removeEventListener('scroll', activeHighlightObserver, true);
      window.removeEventListener('resize', activeHighlightObserver, true);
      activeHighlightObserver = null;
    }

    // Create highlight overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed; z-index:2147483647; pointer-events:none; border:2px solid #3b82f6; background:rgba(59, 130, 246, 0.1); box-sizing:border-box; transition:all 0.1s ease-out;';
    
    // Create label
    const label = document.createElement('div');
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    const id = el.id ? '#' + el.id : '';
    const cls = typeof el.className === 'string' && el.className ? '.' + el.className.split(' ').join('.') : '';
    const rect = el.getBoundingClientRect();
    
    label.textContent = \`\${tag}\${id}\${cls} \${Math.round(rect.width)}x\${Math.round(rect.height)}\`;
    label.style.cssText = 'position:absolute; top:-24px; left:-2px; background:#3b82f6; color:#fff; font-size:11px; font-family:monospace; padding:2px 6px; border-radius:4px 4px 0 0; white-space:nowrap; max-width:90vw; overflow:hidden; text-overflow:ellipsis;';
    
    overlay.appendChild(label);
    document.documentElement.appendChild(overlay);
    activeHighlight = overlay;

    // Update position
    const updatePosition = () => {
      if (!el.isConnected) {
        if (activeHighlight) activeHighlight.remove();
        if (activeHighlightObserver) {
          window.removeEventListener('scroll', activeHighlightObserver, true);
          window.removeEventListener('resize', activeHighlightObserver, true);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      overlay.style.top = r.top + 'px';
      overlay.style.left = r.left + 'px';
      overlay.style.width = r.width + 'px';
      overlay.style.height = r.height + 'px';
      label.textContent = \`\${tag}\${id}\${cls} \${Math.round(r.width)}x\${Math.round(r.height)}\`;
    };
    
    updatePosition();
    
    activeHighlightObserver = () => {
      requestAnimationFrame(updatePosition);
    };
    
    window.addEventListener('scroll', activeHighlightObserver, true);
    window.addEventListener('resize', activeHighlightObserver, true);
  };

  window.CDEUbicar.limpiar = function() {
    if (activeHighlight) {
      activeHighlight.remove();
      activeHighlight = null;
    }
    if (activeHighlightObserver) {
      window.removeEventListener('scroll', activeHighlightObserver, true);
      window.removeEventListener('resize', activeHighlightObserver, true);
      activeHighlightObserver = null;
    }
  };
`;

code = code.replace(/  initBotonFlotante\(\);\n\}\)\(\);/g, ubicarImpl + '\n  initBotonFlotante();\n})();');

fs.writeFileSync('content.js', code);
