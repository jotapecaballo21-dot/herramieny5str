const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js', 'utf8');

const regex = /        mediaProps: \(\(\) => \{\n[\s\S]*?\n        \}\)\(\),/m;

const replacement = `        mediaProps: (() => {
          if (!isElement) return null;
          const isSvgElement = tag === 'SVG' || (domNode.closest && domNode.closest('svg'));
          const hasBgImage = comp.backgroundImage && comp.backgroundImage !== 'none' && comp.backgroundImage !== 'initial';
          if (['IMG', 'PICTURE', 'SOURCE', 'VIDEO', 'CANVAS'].includes(tag) || isSvgElement || hasBgImage) {
            const props = {};
            if (['IMG', 'PICTURE', 'SOURCE'].includes(tag) || tag === 'VIDEO' || tag === 'CANVAS') {
              props['Src'] = domNode.src || domNode.currentSrc || '—';
              if (domNode.srcset) props['Srcset'] = domNode.srcset;
              if (domNode.sizes) props['Sizes'] = domNode.sizes;
              props['Alt'] = domNode.alt || '—';
              props['Loading'] = domNode.loading || '—';
              props['Decoding'] = domNode.decoding || '—';
              props['Natural Width'] = domNode.naturalWidth ? \`\${domNode.naturalWidth}px\` : '—';
              props['Natural Height'] = domNode.naturalHeight ? \`\${domNode.naturalHeight}px\` : '—';
              props['Object Fit'] = comp.objectFit;
              props['Object Position'] = comp.objectPosition;
              props['Aspect Ratio'] = comp.aspectRatio;
              if (!props['Src'] || props['Src'] === '—') {
                props['Advertencia'] = 'Imagen detectada pero recurso no recuperable (sin src)';
              }
            }
            if (hasBgImage) {
              props['Background Image'] = comp.backgroundImage;
              props['Background Size'] = comp.backgroundSize;
              props['Background Position'] = comp.backgroundPosition;
              props['Background Repeat'] = comp.backgroundRepeat;
            }
            if (isSvgElement) {
              props['ViewBox (SVG)'] = domNode.getAttribute('viewBox') || '—';
              props['Fill (SVG)'] = domNode.getAttribute('fill') || comp.fill;
              props['Stroke (SVG)'] = domNode.getAttribute('stroke') || comp.stroke;
              props['Stroke Width'] = domNode.getAttribute('stroke-width') || comp.strokeWidth;
              props['SVG Width'] = domNode.getAttribute('width') || '—';
              props['SVG Height'] = domNode.getAttribute('height') || '—';
              if (tag === 'PATH') props['Path Data (d)'] = domNode.getAttribute('d') || '—';
              if (tag === 'CIRCLE') { props['cx'] = domNode.getAttribute('cx'); props['cy'] = domNode.getAttribute('cy'); props['r'] = domNode.getAttribute('r'); }
              if (tag === 'RECT') { props['x'] = domNode.getAttribute('x'); props['y'] = domNode.getAttribute('y'); props['rx'] = domNode.getAttribute('rx'); props['ry'] = domNode.getAttribute('ry'); }
            }
            return props;
          }
          return null;
        })(),`;

let newCode = code.replace(regex, replacement);
fs.writeFileSync('design-snapshot.js', newCode);
console.log("Media parsing updated");
